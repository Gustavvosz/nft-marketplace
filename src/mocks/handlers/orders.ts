import { http, HttpResponse, delay } from 'msw'
import type { CreateOrderInput, Order } from '@/api/types'
import { nextId, persist, type Db } from '../db'
import { applyNftPatch } from '../events'
import { authenticate, errorResponse, gate, isResponse } from '../helpers'
import { scheduleSettle, settleIfDue } from '../orders-engine'
import { computeQuote } from '../quote'
import { getScenario } from '../scenarios'

/** Dispara (uma unica vez por banco) a mudanca do cenario ativo antes de cotar. */
function applyCheckoutScenario(db: Db, firstNftId: string, firstEditionId: string) {
  const s = getScenario()
  const nft = db.nfts.find((n) => n.id === firstNftId)
  if (!nft) return
  if (s.priceChangeAtCheckout && !db.firedFlags['price-change']) {
    db.firedFlags['price-change'] = true
    const next = (Number(nft.priceEth) + 0.1).toFixed(2)
    applyNftPatch(db, nft.id, { priceEth: next })
  }
  if (s.soldOutAtCheckout && !db.firedFlags['sold-out']) {
    db.firedFlags['sold-out'] = true
    applyNftPatch(db, nft.id, { editionAvailable: { [firstEditionId]: 0 } })
  }
}

export const orderHandlers = [
  http.post('/api/orders', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    const { db, user } = auth

    const key = request.headers.get('Idempotency-Key')
    if (!key) return errorResponse(422, 'VALIDATION_ERROR', 'Idempotency-Key obrigatoria')
    const body = (await request.json()) as CreateOrderInput
    const fingerprint = JSON.stringify([body.quoteId, body.walletId, body.walletType, body.network, body.note ?? ''])
    const recKey = `${user.id}:${key}`

    const existing = db.idempotency[recKey]
    if (existing) {
      if (existing.fingerprint !== fingerprint) {
        return errorResponse(409, 'CONFLICT', 'Chave de idempotencia reutilizada com conteudo diferente')
      }
      const order = db.orders.find((o) => o.id === existing.orderId)
      if (order) return HttpResponse.json(settleIfDue(db, order), { status: 200 })
    }

    const wallet = (db.wallets[user.id] ?? []).find((w) => w.id === body.walletId)
    if (!wallet) return errorResponse(422, 'VALIDATION_ERROR', 'Carteira invalida', { walletId: 'Selecione uma carteira cadastrada' })

    const cart = db.carts[user.id]
    if (!cart || cart.items.length === 0) return errorResponse(409, 'CONFLICT', 'Carrinho vazio')

    applyCheckoutScenario(db, cart.items[0].nftId, cart.items[0].editionId)
    const quote = computeQuote(db, cart.items, cart.couponCode)
    if (quote.quoteId !== body.quoteId || !quote.valid) {
      return HttpResponse.json(
        {
          code: 'CONFLICT',
          message: quote.valid ? 'Preco ou disponibilidade mudou. Revise e confirme novamente.' : 'Itens indisponiveis no carrinho',
          details: { reason: quote.valid ? 'QUOTE_CHANGED' : 'QUOTE_INVALID', quote },
        },
        { status: 409 },
      )
    }

    const now = new Date().toISOString()
    const order: Order = {
      id: nextId(db, 'ord'),
      status: 'pending',
      version: 1,
      txHash: null,
      createdAt: now,
      updatedAt: now,
      walletType: body.walletType,
      network: body.network,
      lines: quote.lines.map((l) => ({
        nftId: l.nftId, editionId: l.editionId, name: l.name, tokenId: l.tokenId, image: l.image,
        quantity: l.quantity, unitPriceEth: l.unitPriceEth, lineTotalEth: l.lineTotalEth,
      })),
      subtotalEth: quote.subtotalEth,
      discountEth: quote.discountEth,
      networkFeeEth: quote.networkFeeEth,
      totalEth: quote.totalEth,
    }
    db.orders.push(order)
    db.orderOwners[order.id] = user.id
    db.idempotency[recKey] = { fingerprint, orderId: order.id }
    persist()
    scheduleSettle(order.id)

    // pedido ja criado, mas a resposta nunca chega: o cliente recupera pela mesma chave
    if (getScenario().orderTimeoutAfterCreate && !db.firedFlags['order-timeout']) {
      db.firedFlags['order-timeout'] = true
      persist()
      await delay('infinite')
    }
    return HttpResponse.json(order, { status: 201 })
  }),

  http.get('/api/orders', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    const mine = auth.db.orders.filter((o) => auth.db.orderOwners[o.id] === auth.user.id)
    return HttpResponse.json(mine.map((o) => settleIfDue(auth.db, o)))
  }),

  http.get('/api/orders/:id', async ({ request, params }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    const order = auth.db.orders.find((o) => o.id === params.id)
    if (!order) return errorResponse(404, 'NOT_FOUND', 'Pedido nao encontrado')
    if (auth.db.orderOwners[order.id] !== auth.user.id) return errorResponse(403, 'FORBIDDEN', 'Sem permissao para este pedido')
    return HttpResponse.json(settleIfDue(auth.db, order))
  }),
]
