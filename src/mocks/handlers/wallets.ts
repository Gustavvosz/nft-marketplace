import { http, HttpResponse } from 'msw'
import type { Wallet, WalletInput } from '@/api/types'
import { nextId, persist } from '../db'
import { authenticate, errorResponse, gate, isResponse } from '../helpers'

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const addrRe = /^0x[a-fA-F0-9]{40}$/
const ensRe = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.eth$/i

function validate(b: Partial<WalletInput>): Record<string, string> {
  const e: Record<string, string> = {}
  if (!b.displayName?.trim()) e.displayName = 'Informe o nome de exibicao'
  if (!b.nickname?.trim()) e.nickname = 'Informe o apelido da carteira'
  if (!b.profileName?.trim()) e.profileName = 'Informe o nome do perfil'
  if (!b.network) e.network = 'Selecione uma rede'
  if (!b.type) e.type = 'Selecione uma carteira'
  if (!b.address || !(addrRe.test(b.address) || ensRe.test(b.address))) e.address = 'Informe um endereco 0x valido ou nome .eth'
  if (!emailRe.test(b.email ?? '')) e.email = 'E-mail invalido'
  if (!b.ensName?.trim()) e.ensName = 'Informe o nome ENS'
  return e
}

export const walletHandlers = [
  http.get('/api/wallets', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    return HttpResponse.json(auth.db.wallets[auth.user.id] ?? [])
  }),

  http.post('/api/wallets', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    const b = (await request.json()) as WalletInput & { role: Wallet['role'] }
    const errors = validate(b)
    if (b.role !== 'primary' && b.role !== 'secondary') errors.role = 'Tipo de carteira invalido'
    if (Object.keys(errors).length) return errorResponse(422, 'VALIDATION_ERROR', 'Dados invalidos', errors)
    const list = (auth.db.wallets[auth.user.id] ??= [])
    if (list.some((w) => w.role === b.role)) return errorResponse(409, 'CONFLICT', 'Ja existe uma carteira deste tipo', { role: 'Edite a carteira existente' })
    if (list.some((w) => w.address.toLowerCase() === b.address.toLowerCase())) {
      return errorResponse(409, 'CONFLICT', 'Endereco ja cadastrado', { address: 'Endereco ja cadastrado' })
    }
    const wallet: Wallet = { ...b, id: nextId(auth.db, 'w'), role: b.role }
    list.push(wallet)
    persist()
    return HttpResponse.json(wallet, { status: 201 })
  }),

  http.put('/api/wallets/:id', async ({ request, params }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    const list = auth.db.wallets[auth.user.id] ?? []
    const wallet = list.find((w) => w.id === params.id)
    if (!wallet) return errorResponse(404, 'NOT_FOUND', 'Carteira nao encontrada')
    const b = (await request.json()) as WalletInput
    const errors = validate(b)
    if (Object.keys(errors).length) return errorResponse(422, 'VALIDATION_ERROR', 'Dados invalidos', errors)
    if (list.some((w) => w.id !== wallet.id && w.address.toLowerCase() === b.address.toLowerCase())) {
      return errorResponse(409, 'CONFLICT', 'Endereco ja cadastrado', { address: 'Endereco ja cadastrado' })
    }
    Object.assign(wallet, b)
    persist()
    return HttpResponse.json(wallet)
  }),
]
