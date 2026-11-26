import { http, HttpResponse } from 'msw'
import { persist } from '../db'
import { authenticate, errorResponse, gate, isResponse } from '../helpers'
import { getScenario } from '../scenarios'

export const favoriteHandlers = [
  http.get('/api/favorites', async ({ request }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    return HttpResponse.json(auth.db.favorites[auth.user.id] ?? [])
  }),

  http.put('/api/favorites/:nftId', async ({ request, params }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    if (getScenario().failFavorites) return errorResponse(500, 'TRANSIENT', 'Falha simulada ao favoritar')
    const nftId = String(params.nftId)
    if (!auth.db.nfts.some((n) => n.id === nftId)) return errorResponse(404, 'NOT_FOUND', 'NFT nao encontrado')
    const current = new Set(auth.db.favorites[auth.user.id] ?? [])
    current.add(nftId)
    auth.db.favorites[auth.user.id] = [...current]
    persist()
    return HttpResponse.json(auth.db.favorites[auth.user.id])
  }),

  http.delete('/api/favorites/:nftId', async ({ request, params }) => {
    const early = await gate()
    if (early) return early
    const auth = await authenticate(request)
    if (isResponse(auth)) return auth
    if (getScenario().failFavorites) return errorResponse(500, 'TRANSIENT', 'Falha simulada ao desfavoritar')
    const nftId = String(params.nftId)
    auth.db.favorites[auth.user.id] = (auth.db.favorites[auth.user.id] ?? []).filter((id) => id !== nftId)
    persist()
    return HttpResponse.json(auth.db.favorites[auth.user.id])
  }),
]
