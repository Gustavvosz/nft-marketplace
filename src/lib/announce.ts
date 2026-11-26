import { createStore, useStore } from './store'

export interface Notice { id: number; message: string; tone: 'info' | 'error' | 'success' }

const notices = createStore<Notice[]>([])
let seq = 0

export function announce(message: string, tone: Notice['tone'] = 'info') {
  const n: Notice = { id: ++seq, message, tone }
  notices.set((prev) => [...prev.slice(-2), n])
  setTimeout(() => notices.set((prev) => prev.filter((x) => x.id !== n.id)), 6000)
}
export const useNotices = () => useStore(notices)

const realtime = createStore<boolean>(true)
export const setRealtimeOnline = (v: boolean) => realtime.set(v)
export const useRealtimeOnline = () => useStore(realtime)
