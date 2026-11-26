import type { Nft, NftUpdatedEvent, Order, OrderUpdatedEvent } from '@/api/types'
import { getDb, persist, type Db } from './db'
import { broadcastNft, broadcastOrder } from './socket'

let seq = 0
const eventId = () => `evt-${Date.now()}-${++seq}`
let lastNftEvent: NftUpdatedEvent | null = null

export function buildNftEvent(nft: Nft): NftUpdatedEvent {
  return {
    eventId: eventId(),
    resource: 'nft',
    resourceId: nft.id,
    version: nft.version,
    priceEth: nft.priceEth,
    originalPriceEth: nft.originalPriceEth,
    editions: nft.editions,
  }
}

export interface NftPatch {
  priceEth?: string
  originalPriceEth?: string | null
  editionAvailable?: Record<string, number>
}

/** Altera o NFT no banco, incrementa a versao e publica nft.updated. Fonte unica para REST e socket. */
export function applyNftPatch(db: Db, nftId: string, patch: NftPatch): NftUpdatedEvent | null {
  const nft = db.nfts.find((n) => n.id === nftId)
  if (!nft) return null
  if (patch.priceEth) nft.priceEth = patch.priceEth
  if (patch.originalPriceEth !== undefined) nft.originalPriceEth = patch.originalPriceEth ?? undefined
  if (patch.editionAvailable) {
    for (const ed of nft.editions) {
      if (ed.id in patch.editionAvailable) ed.available = patch.editionAvailable[ed.id]
    }
  }
  nft.version += 1
  persist()
  const e = buildNftEvent(nft)
  lastNftEvent = e
  broadcastNft(e)
  return e
}

export async function updateNft(nftId: string, patch: NftPatch) {
  return applyNftPatch(await getDb(), nftId, patch)
}

/** Reenvia o ultimo evento (duplicata). */
export function duplicateLastNftEvent() {
  if (lastNftEvent) broadcastNft(lastNftEvent)
}

/** Envia evento antigo (versao menor, preco diferente) que o cliente deve ignorar. */
export async function emitStaleNftEvent(nftId: string) {
  const db = await getDb()
  const nft = db.nfts.find((n) => n.id === nftId)
  if (!nft) return
  broadcastNft({
    eventId: eventId(),
    resource: 'nft',
    resourceId: nft.id,
    version: Math.max(0, nft.version - 1),
    priceEth: '9.99',
    editions: nft.editions,
  })
}

export function publishOrder(db: Db, order: Order) {
  const userId = db.orderOwners[order.id]
  if (!userId) return
  const e: OrderUpdatedEvent = {
    eventId: eventId(),
    resource: 'order',
    resourceId: order.id,
    userId,
    version: order.version,
    status: order.status,
    txHash: order.txHash,
    declineReason: order.declineReason,
  }
  broadcastOrder(userId, e)
}
