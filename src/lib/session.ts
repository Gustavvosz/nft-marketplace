import type { AuthResponse, User } from '@/api/types'
import { setAccessToken, setSessionExpiredHandler } from '@/api/http'
import { createStore, useStore } from './store'

const KEY = 'kurio-session'

export interface SessionState {
  user: User | null
  token: string | null
  expiresAt: string | null
  expired: boolean
}
const EMPTY: SessionState = { user: null, token: null, expiresAt: null, expired: false }

function load(): SessionState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...(JSON.parse(raw) as Omit<SessionState, 'expired'>), expired: false }
  } catch { /* ignora */ }
  return EMPTY
}
function save(s: SessionState) {
  try {
    if (s.token) localStorage.setItem(KEY, JSON.stringify({ user: s.user, token: s.token, expiresAt: s.expiresAt }))
    else localStorage.removeItem(KEY)
  } catch { /* ignora */ }
}

export const sessionStore = createStore<SessionState>(load())
setAccessToken(sessionStore.get().token)

export const getSession = () => sessionStore.get()
export const useSession = () => useStore(sessionStore)

export function setSession(a: AuthResponse) {
  const s: SessionState = { user: a.user, token: a.accessToken, expiresAt: a.expiresAt, expired: false }
  setAccessToken(s.token)
  save(s)
  sessionStore.set(s)
}
export function updateSessionUser(user: User) {
  sessionStore.set((p) => {
    const s = { ...p, user }
    save(s)
    return s
  })
}
export function clearSession(expired = false) {
  setAccessToken(null)
  save(EMPTY)
  sessionStore.set({ ...EMPTY, expired })
}
export function ackExpired() {
  sessionStore.set((p) => ({ ...p, expired: false }))
}

setSessionExpiredHandler(() => clearSession(true))
