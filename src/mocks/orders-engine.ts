import type { Order } from '@/api/types'
import { getDb, persist, type Db } from './db'
import { applyNftPatch, publishOrder } from './events'
import { getScenario } from './scenarios'

export const SETTLE_MS = 1500

function fakeTxHash(id: string): string {
  let h = 2166136261
  let out = ''
  for (let i = 0; out.length < 64; i++) {
    h = Math.imul(h ^ (id.charCodeAt(i % id.length) + i), 16777619) >>> 0
    out += h.toString(16).padStart(8, '0')
  }
  return `0x${out.slice(0, 64)}`
}

/** Pedido pendente vira confirmado/recusado (estados terminais). Idempotente. */
export function settleIfDue(db: Db, order: Order): Order {
  if (order.status !== 'pending') return order
  if (Date.now() - new Date(order.createdAt).getTime() < SETTLE_MS) return order

  const userId = db.orderOwners[order.id]
  order.version += 1
  order.updatedAt = new Date().toISOString()

  if (getScenario().paymentDeclined) {
    order.status = 'declined'
    order.declineReason = 'Pagamento recusado pela carteira'
  } else {
    order.status = 'confirmed'
    order.txHash = fakeTxHash(order.id)
    // remove do carrinho so o que foi comprado
    const cart = db.carts[userId]
    if (cart) {
      for (const line of order.lines) {
        const it = cart.items.find((i) => i.nftId === line.nftId && i.editionId === line.editionId)
        if (it) it.quantity -= line.quantity
      }
      cart.items = cart.items.filter((i) => i.quantity > 0)
      cart.version += 1
    }
    // baixa de estoque (edicao aberta nao baixa)
    for (const line of order.lines) {
      const nft = db.nfts.find((n) => n.id === line.nftId)
      const ed = nft?.editions.find((e) => e.id === line.editionId)
      if (nft && ed && ed.available < 999) {
        applyNftPatch(db, nft.id, { editionAvailable: { [ed.id]: Math.max(0, ed.available - line.quantity) } })
      }
    }
  }
  persist()
  publishOrder(db, order)
  return order
}

export function scheduleSettle(orderId: string) {
  setTimeout(async () => {
    const db = await getDb()
    const order = db.orders.find((o) => o.id === orderId)
    if (order) settleIfDue(db, order)
  }, SETTLE_MS + 30)
}
