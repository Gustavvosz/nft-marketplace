import { http, HttpResponse } from 'msw'
import type { Cart, CartItem } from '@/api/types'
import { COUPONS } from '../fixtures'
import { persist, type Db } from '../db'
import { authenticate, errorResponse, gate, isResponse } from '../helpers'
import { computeQuote } from '../quote'

function getCart(db: Db, userId: string): Cart {
  if (!db.carts[userId]) db.carts[userId] = { items: [], couponCode: null, version: 0 }
  return db.carts[userId]
}

function maxFor(db: Db, nftId: string, editionId: string): number | null {
  const nft = db.nfts.find((n) => n.id === nftId)
  const ed = nft?.editions.find((e) => e.id === editionId)
  return ed ? ed.available : null
}

const validQty = (q: unknown): q is number => typeof q === 'number' && Number.isInteger(q) && q >= 1

export const cartHandlers = [
  http.get('/api/cart', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    return HttpResponse.json(getCart(auth.db, auth.user.id))
  }),

  http.post('/api/cart/items', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    const body = (await request.json()) as CartItem
    if (!validQty(body.quantity)) return errorResponse(422, 'VALIDATION_ERROR', 'Quantidade invalida', { quantity: 'Use um numero inteiro maior que zero' })
    const max = maxFor(auth.db, body.nftId, body.editionId)
    if (max === null) return errorResponse(404, 'NOT_FOUND', 'NFT ou edicao nao encontrado')
    const cart = getCart(auth.db, auth.user.id)
    const existing = cart.items.find((i) => i.nftId === body.nftId && i.editionId === body.editionId)
    const next = (existing?.quantity ?? 0) + body.quantity
    if (max === 0) return errorResponse(409, 'CONFLICT', 'Edicao esgotada', undefined)
    if (next > max) return HttpResponse.json({ code: 'CONFLICT', message: `Limite de ${max} unidades`, details: { max } }, { status: 409 })
    if (existing) existing.quantity = next
    else cart.items.push({ nftId: body.nftId, editionId: body.editionId, quantity: body.quantity })
    cart.version += 1
    persist()
    return HttpResponse.json(cart)
  }),

  http.patch('/api/cart/items/:nftId/:editionId', async ({ request, params }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    const { quantity } = (await request.json()) as { quantity: number }
    if (!validQty(quantity)) return errorResponse(422, 'VALIDATION_ERROR', 'Quantidade invalida', { quantity: 'Use um numero inteiro maior que zero' })
    const cart = getCart(auth.db, auth.user.id)
    const item = cart.items.find((i) => i.nftId === params.nftId && i.editionId === params.editionId)
    if (!item) return errorResponse(404, 'NOT_FOUND', 'Item nao esta no carrinho')
    const max = maxFor(auth.db, item.nftId, item.editionId) ?? 0
    if (quantity > max) return HttpResponse.json({ code: 'CONFLICT', message: `Limite de ${max} unidades`, details: { max } }, { status: 409 })
    item.quantity = quantity
    cart.version += 1
    persist()
    return HttpResponse.json(cart)
  }),

  http.delete('/api/cart/items/:nftId/:editionId', async ({ request, params }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    const cart = getCart(auth.db, auth.user.id)
    cart.items = cart.items.filter((i) => !(i.nftId === params.nftId && i.editionId === params.editionId))
    cart.version += 1
    persist()
    return HttpResponse.json(cart)
  }),

  http.put('/api/cart/coupon', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    const { code } = (await request.json()) as { code: string }
    const c = COUPONS[(code ?? '').trim().toUpperCase()]
    if (!c) return errorResponse(422, 'VALIDATION_ERROR', 'Cupom invalido', { code: 'Cupom invalido' })
    if (c.expired) return errorResponse(422, 'VALIDATION_ERROR', 'Cupom expirado', { code: 'Cupom expirado' })
    const cart = getCart(auth.db, auth.user.id)
    cart.couponCode = code.trim().toUpperCase()
    cart.version += 1
    persist()
    return HttpResponse.json(cart)
  }),

  http.delete('/api/cart/coupon', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    const cart = getCart(auth.db, auth.user.id)
    cart.couponCode = null
    cart.version += 1
    persist()
    return HttpResponse.json(cart)
  }),

  // junta o carrinho do visitante ao autenticar
  http.post('/api/cart/merge', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    const { items } = (await request.json()) as { items: CartItem[] }
    const cart = getCart(auth.db, auth.user.id)
    for (const it of items ?? []) {
      const max = maxFor(auth.db, it.nftId, it.editionId)
      if (!max || !validQty(it.quantity)) continue
      const existing = cart.items.find((i) => i.nftId === it.nftId && i.editionId === it.editionId)
      const next = Math.min(max, (existing?.quantity ?? 0) + it.quantity)
      if (existing) existing.quantity = next
      else cart.items.push({ nftId: it.nftId, editionId: it.editionId, quantity: next })
    }
    cart.version += 1
    persist()
    return HttpResponse.json(cart)
  }),

  // cotacao sem estado: serve visitante e usuario autenticado
  http.post('/api/quote', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const db = (await import('../db')).getDb
    const { items, couponCode } = (await request.json()) as { items: CartItem[]; couponCode?: string | null }
    return HttpResponse.json(computeQuote(await db(), items ?? [], couponCode ?? null))
  }),
]
