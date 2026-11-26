import { http, HttpResponse } from 'msw'
import type { LoginInput, RegisterInput } from '@/api/types'
import { hashPassword } from '../crypto'
import { getDb, nextId, persist, type DbUser } from '../db'
import {
  authenticate, createSession, errorResponse, gate, isResponse, toAuthResponse,
} from '../helpers'

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const authHandlers = [
  http.post('/api/auth/register', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const body = (await request.json()) as RegisterInput
    const errors: Record<string, string> = {}
    if (!body.username || body.username.trim().length < 3) errors.username = 'Informe ao menos 3 caracteres'
    if (!emailRe.test(body.email ?? '')) errors.email = 'E-mail invalido'
    if (!body.password || body.password.length < 8 || !/\d/.test(body.password) || !/[a-zA-Z]/.test(body.password)) {
      errors.password = 'Minimo de 8 caracteres, com letras e numeros'
    }
    if (body.password !== body.confirmPassword) errors.confirmPassword = 'As senhas nao conferem'
    if (Object.keys(errors).length) return errorResponse(422, 'VALIDATION_ERROR', 'Dados invalidos', errors)

    const db = await getDb()
    const conflict: Record<string, string> = {}
    if (db.users.some((u) => u.email.toLowerCase() === body.email.toLowerCase())) conflict.email = 'E-mail ja cadastrado'
    if (db.users.some((u) => u.username.toLowerCase() === body.username.toLowerCase())) conflict.username = 'Nome de usuario ja em uso'
    if (Object.keys(conflict).length) return errorResponse(409, 'CONFLICT', 'Cadastro em conflito', conflict)

    const username = body.username.trim()
    const user: DbUser = {
      id: nextId(db, 'u'),
      username,
      displayName: username,
      email: body.email.trim(),
      ensName: username.toLowerCase(),
      walletNickname: 'Principal',
      avatarUrl: null,
      passwordHash: await hashPassword(body.password),
    }
    db.users.push(user)
    db.wallets[user.id] = []
    const session = createSession(db, user.id)
    persist()
    return HttpResponse.json(toAuthResponse(user, session), { status: 201 })
  }),

  http.post('/api/auth/login', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const body = (await request.json()) as LoginInput
    const db = await getDb()
    const user = db.users.find((u) => u.email.toLowerCase() === (body.email ?? '').toLowerCase())
    const hash = await hashPassword(body.password ?? '')
    if (!user || user.passwordHash !== hash) {
      return errorResponse(401, 'UNAUTHENTICATED', 'E-mail ou senha invalidos')
    }
    const session = createSession(db, user.id)
    persist()
    return HttpResponse.json(toAuthResponse(user, session))
  }),

  http.get('/api/auth/session', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    return HttpResponse.json(toAuthResponse(auth.user, auth.session))
  }),

  http.post('/api/auth/logout', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const db = await getDb()
    const header = request.headers.get('Authorization') ?? ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    db.sessions = db.sessions.filter((s) => s.token !== token)
    persist()
    return new HttpResponse(null, { status: 204 })
  }),
]
