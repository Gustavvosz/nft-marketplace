import { io } from 'socket.io-client'
import type { QueryClient } from '@tanstack/react-query'
import type { Nft, NftUpdatedEvent, Order, OrderUpdatedEvent, Paginated, Quote } from '@/api/types'
import { announce, setRealtimeOnline } from './announce'

/** Inicia o cliente Socket.IO. Retorna a funcao que libera listeners e fecha a conexao. */
export function startRealtime(qc: QueryClient, token: string | null, userId: string | null): () => void {
  const seen = new Set<string>()
  const socket = io({ path: `${import.meta.env.BASE_URL}socket.io/`, transports: ['websocket'], reconnectionDelay: 500, reconnectionDelayMax: 3000 })
  let first = true

  socket.on('connect', () => {
    setRealtimeOnline(true)
    socket.emit('session:auth', token ?? '')
    if (!first) {
      // reconciliacao com a API REST apos reconexao
      void qc.invalidateQueries()
    }
    first = false
  })
  socket.on('disconnect', () => setRealtimeOnline(false))
  socket.on('connect_error', () => setRealtimeOnline(false))

  socket.on('nft.updated', (e: NftUpdatedEvent) => {
    if (seen.has(e.eventId)) return // duplicata
    seen.add(e.eventId)
    let changed = false
    const patch = (n: Nft): Nft => {
      if (n.id !== e.resourceId || e.version <= n.version) return n // evento antigo ou repetido
      changed = true
      return { ...n, priceEth: e.priceEth, originalPriceEth: e.originalPriceEth, editions: e.editions, version: e.version }
    }
    qc.setQueriesData<Paginated<Nft>>({ queryKey: ['nfts'] }, (old) => (old ? { ...old, items: old.items.map(patch) } : old))
    qc.setQueryData<Nft>(['nft', e.resourceId], (old) => (old ? patch(old) : old))
    if (!changed) return
    const inQuote = qc
      .getQueriesData<Quote>({ queryKey: ['quote'] })
      .some(([, q]) => q?.lines.some((l) => l.nftId === e.resourceId))
    void qc.invalidateQueries({ queryKey: ['quote'] })
    if (inQuote) announce('Preco ou disponibilidade de um item do carrinho foi atualizado.', 'info')
  })

  socket.on('order.updated', (e: OrderUpdatedEvent) => {
    if (!userId || e.userId !== userId) return // evento de outra sessao
    if (seen.has(e.eventId)) return
    seen.add(e.eventId)
    const key = ['u', userId, 'order', e.resourceId]
    const old = qc.getQueryData<Order>(key)
    if (old && e.version <= old.version) return
    if (old) {
      qc.setQueryData<Order>(key, { ...old, status: e.status, txHash: e.txHash, declineReason: e.declineReason, version: e.version })
    } else {
      void qc.invalidateQueries({ queryKey: key })
    }
    void qc.invalidateQueries({ queryKey: ['u', userId, 'cart'] })
    void qc.invalidateQueries({ queryKey: ['u', userId, 'orders'] })
    if (e.status === 'confirmed') announce('Pedido confirmado.', 'success')
    if (e.status === 'declined') announce('Pedido recusado.', 'error')
  })

  return () => {
    socket.off()
    socket.disconnect()
    seen.clear()
  }
}
