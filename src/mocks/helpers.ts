import { HttpResponse, delay } from 'msw'
import type { ApiErrorCode } from '@/api/http'
import type { AuthResponse, User } from '@/api/types'
import { getDb, nextId, persist, type Db, type DbUser, type Session } from './db'
import { counters, getScenario, type Scenario } from './scenarios'

export const isResponse = (v: unknown): v is Response => v instanceof Response

export function errorResponse(
  status: number,
  code: ApiErrorCode,
  message: string,
  fieldErrors?: Record<string, string>,
) {
  return HttpResponse.json({ code, message, fieldErrors }, { status })
}

function nextLatency(s: Scenario): number {
  counters.requests += 1
  const span = s.latency.max - s.latency.min
  if (span <= 0) return s.latency.min
  // deterministico: mesma sequencia de requisicoes => mesmas latencias
  return s.latency.min + ((counters.requests * 7919) % (span + 1))
}

/** Aplica o cenario ativo (offline, latencia, timeout, erro HTTP). Retorna Response para interromper o handler. */
export async function gate(opts: { catalog?: boolean; extraDelay?: number } = {}): Promise<Response | null> {
  const s = getScenario()
  if (s.offline) return HttpResponse.error()
  const ms = nextLatency(s) + (opts.extraDelay ?? 0)
  if (s.hang) await delay('infinite')
  if (ms > 0) await delay(ms)
  if (opts.catalog && s.catalogError && counters.catalogFailures < s.catalogError.failFirst) {
    counters.catalogFailures += 1
    return errorResponse(s.catalogError.status, s.catalogError.code, 'Falha simulada no catalogo')
  }
  return null
}

export function toPublicUser(u: DbUser): User {
  const { passwordHash: _hash, ...user } = u
  void _hash
  return user
}

export function createSession(db: Db, userId: string): Session {
  const session: Session = {
    token: crypto.randomUUID(),
    userId,
    expiresAt: new Date(Date.now() + getScenario().sessionTtlMs).toISOString(),
  }
  db.sessions.push(session)
  return session
}

export function toAuthResponse(user: DbUser, session: Session): AuthResponse {
  return { user: toPublicUser(user), accessToken: session.token, expiresAt: session.expiresAt }
}

export async function authenticate(
  request: Request,
): Promise<{ db: Db; user: DbUser; session: Session } | Response> {
  const db = await getDb()
  const header = request.headers.get('Authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  const session = token ? db.sessions.find((s) => s.token === token) : undefined
  if (!session) return errorResponse(401, 'UNAUTHENTICATED', 'Faca login para continuar')
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    db.sessions = db.sessions.filter((s) => s.token !== token)
    persist()
    return errorResponse(401, 'SESSION_EXPIRED', 'Sua sessao expirou. Entre novamente.')
  }
  const user = db.users.find((u) => u.id === session.userId)
  if (!user) return errorResponse(401, 'UNAUTHENTICATED', 'Sessao invalida')
  return { db, user, session }
}

export { nextId }
