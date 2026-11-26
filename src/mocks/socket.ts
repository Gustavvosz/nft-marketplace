import { ws } from 'msw'
import { toSocketIo } from '@mswjs/socket.io-binding'
import type { NftUpdatedEvent, OrderUpdatedEvent } from '@/api/types'
import { getDb } from './db'

const link = ws.link('*/socket.io/')

interface Conn {
  io: ReturnType<typeof toSocketIo>
  userId: string | null
  close: () => void
}
const conns = new Set<Conn>()

export const socketHandlers = [
  link.addEventListener('connection', (connection) => {
    const io = toSocketIo(connection)
    const conn: Conn = { io, userId: null, close: () => connection.client.close() }
    conns.add(conn)

    io.client.on('session:auth', async (event) => {
      const [token] = event.data as [string]
      const db = await getDb()
      const s = db.sessions.find((x) => x.token === token)
      const valid = !!s && new Date(s.expiresAt).getTime() > Date.now()
      conn.userId = valid ? s!.userId : null
      io.client.emit('session:ready', { userId: conn.userId })
    })

    connection.client.addEventListener('close', () => conns.delete(conn))
  }),
]

export function broadcastNft(e: NftUpdatedEvent) {
  for (const c of conns) c.io.client.emit('nft.updated', e)
}
export function broadcastOrder(userId: string, e: OrderUpdatedEvent) {
  for (const c of conns) if (c.userId === userId) c.io.client.emit('order.updated', e)
}
export function dropConnections() {
  for (const c of [...conns]) c.close()
  conns.clear()
}
