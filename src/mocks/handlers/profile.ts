import { http, HttpResponse } from 'msw'
import type { PasswordChangeInput, ProfileUpdateInput } from '@/api/types'
import { hashPassword } from '../crypto'
import { persist } from '../db'
import { authenticate, errorResponse, gate, isResponse, toPublicUser } from '../helpers'

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const profileHandlers = [
  http.get('/api/profile', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    return HttpResponse.json(toPublicUser(auth.user))
  }),

  http.put('/api/profile', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    const b = (await request.json()) as ProfileUpdateInput
    const errors: Record<string, string> = {}
    if (!b.displayName?.trim()) errors.displayName = 'Informe o nome de exibicao'
    if (!b.username || b.username.trim().length < 3) errors.username = 'Informe ao menos 3 caracteres'
    if (!emailRe.test(b.email ?? '')) errors.email = 'E-mail invalido'
    if (!b.ensName?.trim()) errors.ensName = 'Informe o nome ENS'
    if (!b.walletNickname?.trim()) errors.walletNickname = 'Informe o apelido da carteira'
    if (typeof b.avatarUrl === 'string' && b.avatarUrl.length > 300_000) errors.avatarUrl = 'Imagem muito grande (maximo 200 KB)'
    if (Object.keys(errors).length) return errorResponse(422, 'VALIDATION_ERROR', 'Dados invalidos', errors)

    const others = auth.db.users.filter((u) => u.id !== auth.user.id)
    const conflict: Record<string, string> = {}
    if (others.some((u) => u.email.toLowerCase() === b.email.toLowerCase())) conflict.email = 'E-mail ja cadastrado'
    if (others.some((u) => u.username.toLowerCase() === b.username.toLowerCase())) conflict.username = 'Nome de usuario ja em uso'
    if (Object.keys(conflict).length) return errorResponse(409, 'CONFLICT', 'Cadastro em conflito', conflict)

    Object.assign(auth.user, {
      displayName: b.displayName.trim(),
      username: b.username.trim(),
      email: b.email.trim(),
      ensName: b.ensName.trim(),
      walletNickname: b.walletNickname.trim(),
      avatarUrl: b.avatarUrl === undefined ? auth.user.avatarUrl : b.avatarUrl,
    })
    persist()
    return HttpResponse.json(toPublicUser(auth.user))
  }),

  http.put('/api/profile/password', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    const b = (await request.json()) as PasswordChangeInput
    const errors: Record<string, string> = {}
    if ((await hashPassword(b.currentPassword ?? '')) !== auth.user.passwordHash) errors.currentPassword = 'Senha atual incorreta'
    if (!b.newPassword || b.newPassword.length < 8 || !/\d/.test(b.newPassword) || !/[a-zA-Z]/.test(b.newPassword)) {
      errors.newPassword = 'Minimo de 8 caracteres, com letras e numeros'
    }
    if (b.newPassword !== b.confirmPassword) errors.confirmPassword = 'As senhas nao conferem'
    if (Object.keys(errors).length) return errorResponse(422, 'VALIDATION_ERROR', 'Dados invalidos', errors)
    auth.user.passwordHash = await hashPassword(b.newPassword)
    persist()
    return new HttpResponse(null, { status: 204 })
  }),
]
