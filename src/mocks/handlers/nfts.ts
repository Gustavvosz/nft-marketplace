import { http, HttpResponse } from 'msw'
import type { Category, Network, Nft, NftSort, NftTab, Paginated } from '@/api/types'
import { eth } from '@/lib/money'
import { getDb } from '../db'
import { errorResponse, gate } from '../helpers'
import { getScenario } from '../scenarios'

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const list = (v: string | null) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : [])

function count<T extends string>(items: Nft[], pick: (n: Nft) => T): Record<string, number> {
  const out: Record<string, number> = {}
  for (const n of items) out[pick(n)] = (out[pick(n)] ?? 0) + 1
  return out
}

export const nftHandlers = [
  http.get('/api/nfts', async ({ request }) => {
    const url = new URL(request.url)
    const p = url.searchParams
    const q = (p.get('q') ?? '').trim()
    const scenario = getScenario()
    const early = await gate({
      catalog: true,
      // fora de ordem: consultas mais curtas (anteriores) respondem DEPOIS das mais longas
      extraDelay: scenario.outOfOrder ? Math.max(0, 1500 - q.length * 400) : 0,
    })
    if (early) return early

    const tab = (p.get('tab') ?? 'all') as NftTab
    const sort = (p.get('sort') ?? 'recent') as NftSort
    const categories = list(p.get('category')) as Category[]
    const networks = list(p.get('network')) as Network[]
    const minPrice = p.get('minPrice')
    const maxPrice = p.get('maxPrice')
    const pageSize = Math.min(48, Math.max(1, Number(p.get('pageSize')) || 9))
    const page = Math.max(1, Number(p.get('page')) || 1)

    const db = await getDb()
    let base = [...db.nfts]
    if (scenario.empty) base = []

    if (tab === 'new') base = [...base].sort((a, b) => b.listedAt.localeCompare(a.listedAt)).slice(0, 12)
    if (tab === 'trending') base = [...base].sort((a, b) => b.ratingCount - a.ratingCount).slice(0, 12)

    if (q) {
      const nq = norm(q)
      base = base.filter((n) =>
        [n.name, n.tokenId, n.collection, ...n.attributes].some((f) => norm(f).includes(nq)),
      )
    }
    if (minPrice) base = base.filter((n) => eth(n.priceEth).gte(eth(minPrice)))
    if (maxPrice) base = base.filter((n) => eth(n.priceEth).lte(eth(maxPrice)))

    const facets = {
      category: count(base, (n) => n.category),
      network: count(base, (n) => n.network),
    }

    let filtered = base
    if (categories.length) filtered = filtered.filter((n) => categories.includes(n.category))
    if (networks.length) filtered = filtered.filter((n) => networks.includes(n.network))

    filtered = [...filtered].sort((a, b) => {
      if (sort === 'price-asc') return eth(a.priceEth).comparedTo(eth(b.priceEth))
      if (sort === 'price-desc') return eth(b.priceEth).comparedTo(eth(a.priceEth))
      if (sort === 'name') return a.name.localeCompare(b.name)
      return b.listedAt.localeCompare(a.listedAt)
    })

    const total = filtered.length
    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const body: Paginated<Nft> = {
      items: filtered.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      total,
      totalPages,
      facets,
    }
    return HttpResponse.json(body)
  }),

  http.get('/api/nfts/:id', async ({ params }) => {
    const early = await gate({ catalog: true })
    if (early) return early
    const db = await getDb()
    const nft = db.nfts.find((n) => n.id === params.id)
    if (!nft) return errorResponse(404, 'NOT_FOUND', 'NFT nao encontrado')
    return HttpResponse.json(nft)
  }),
]
