import { useEffect, useMemo, useState } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/api/endpoints'
import { isApiError } from '@/api/http'
import type { Category, Network, NftListParams, NftSort, NftTab } from '@/api/types'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useCart } from '@/features/cart/useCart'
import { Filters } from '@/features/catalog/Filters'
import { NftCard } from '@/features/catalog/NftCard'
import { useFavorites } from '@/features/favorites/useFavorites'
import { announce } from '@/lib/announce'

interface CatalogSearch {
  q?: string; tab?: NftTab; category?: string; network?: string
  minPrice?: string; maxPrice?: string; sort?: NftSort; page?: number
}
const TABS: NftTab[] = ['new', 'trending']
const SORTS: NftSort[] = ['price-asc', 'price-desc', 'name']
// o parser de URL converte "42" em numero; garantimos string de volta
const str = (v: unknown): string | undefined => (v === undefined || v === null || v === '' ? undefined : String(v))
const split = (v?: string) => (v ? v.split(',').filter(Boolean) : [])

export const Route = createFileRoute('/')({
  validateSearch: (s: Record<string, unknown>): CatalogSearch => ({
    q: str(s.q),
    tab: TABS.includes(s.tab as NftTab) ? (s.tab as NftTab) : undefined,
    category: str(s.category),
    network: str(s.network),
    minPrice: str(s.minPrice),
    maxPrice: str(s.maxPrice),
    sort: SORTS.includes(s.sort as NftSort) ? (s.sort as NftSort) : undefined,
    page: Number(s.page) > 1 ? Math.floor(Number(s.page)) : undefined,
  }),
  component: CatalogPage,
})

function GridSkeleton() {
  return (
    <ul aria-hidden="true" className="grid grid-cols-2 gap-4 lg:grid-cols-3">
      {Array.from({ length: 9 }, (_, i) => (
        <li key={i} className="flex flex-col gap-2 rounded-md bg-surface p-3">
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
        </li>
      ))}
    </ul>
  )
}

function CatalogPage() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/' })
  const fav = useFavorites()
  const { add } = useCart()

  const categories = split(search.category)
  const networks = split(search.network)
  const params: NftListParams = useMemo(() => ({
    q: search.q, tab: search.tab ?? 'all', category: categories as Category[], network: networks as Network[],
    minPrice: search.minPrice, maxPrice: search.maxPrice, sort: search.sort ?? 'recent', page: search.page ?? 1, pageSize: 9,
  }), [search]) // eslint-disable-line

  const query = useQuery({ queryKey: ['nfts', params], queryFn: ({ signal }) => api.listNfts(params, signal) })

  // filtros/ordenacao/busca mudam a URL e reiniciam a paginacao (page fica indefinido)
  const update = (patch: Partial<CatalogSearch>, replace = false) =>
    navigate({ search: (prev) => ({ ...prev, ...patch, page: patch.page }), replace })

  const [text, setText] = useState(search.q ?? '')
  useEffect(() => setText(search.q ?? ''), [search.q])
  useEffect(() => {
    const t = setTimeout(() => {
      if ((search.q ?? '') !== text.trim()) update({ q: text.trim() || undefined }, true)
    }, 350)
    return () => clearTimeout(t)
  }, [text]) // eslint-disable-line

  const toggle = (kind: 'category' | 'network', value: string) => {
    const cur = kind === 'category' ? categories : networks
    const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value]
    update({ [kind]: next.length ? next.join(',') : undefined })
  }
  const clear = () => { setText(''); void navigate({ search: {} }) }

  function requireLogin() {
    void navigate({ to: '/login', search: { redirect: '/' } })
  }
  const data = query.data
  const tabBtn = (tab: NftTab | undefined, label: string) => {
    const active = (search.tab ?? undefined) === tab
    return (
      <button key={label} type="button" aria-pressed={active} onClick={() => update({ tab })} className={`pb-1 text-sm ${active ? 'border-b-2 border-copper text-copper-strong' : 'text-text'}`}>
        {label}
      </button>
    )
  }

  return (
    <div className="space-y-10">
      <section aria-labelledby="hero" className="grid items-center gap-6 rounded-md bg-surface p-6 md:grid-cols-2 md:p-10">
        <div className="space-y-4">
          <p className="text-xs text-muted">Bem-vindo a Kurio</p>
          <h1 id="hero" className="text-3xl font-bold leading-tight md:text-4xl">SEJA DONO DO FUTURO DA ARTE DIGITAL</h1>
          <p className="text-sm text-muted">Descubra NFTs selecionados de criadores emergentes e consagrados. Colecione arte digital rara.</p>
          <Link to="/" hash="catalogo" className={buttonVariants()}>EXPLORAR</Link>
        </div>
        <img src={`${import.meta.env.BASE_URL}images/emerald-ape.png`} alt="Emerald Ape, macaco de oculos e jaqueta verde" width={480} height={480} fetchPriority="high" className="mx-auto aspect-square w-full max-w-[420px] rounded-xl object-cover" />
      </section>

      <div id="catalogo" className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <Filters
          facets={data?.facets} categories={categories} networks={networks} minPrice={search.minPrice} maxPrice={search.maxPrice}
          onToggle={toggle} onPrice={(min, max) => update({ minPrice: min, maxPrice: max })} onClear={clear}
        />
        <section aria-label="Catalogo de NFTs" aria-busy={query.isFetching}>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div className="flex gap-5">{tabBtn(undefined, 'Todos os NFTs')}{tabBtn('new', 'Novos lancamentos')}{tabBtn('trending', 'Em alta')}</div>
            <div className="flex items-center gap-2">
              <label htmlFor="sort" className="text-sm text-muted">Ordenar por:</label>
              <select id="sort" value={search.sort ?? 'recent'} onChange={(e) => update({ sort: e.target.value === 'recent' ? undefined : (e.target.value as NftSort) })} className="h-10 rounded-md border border-border bg-bg px-2 text-sm">
                <option value="recent">Listados recentemente</option>
                <option value="price-asc">Menor preco</option>
                <option value="price-desc">Maior preco</option>
                <option value="name">Nome</option>
              </select>
            </div>
          </div>
          <div className="mb-4">
            <label htmlFor="busca" className="sr-only">Buscar NFTs</label>
            <Input id="busca" type="search" placeholder="Explorar colecoes" value={text} onChange={(e) => setText(e.target.value)} />
          </div>

          {query.isLoading ? (
            <GridSkeleton />
          ) : query.isError ? (
            <div role="alert" className="rounded-md border border-danger p-6 text-center">
              <p className="font-bold">Nao foi possivel carregar o catalogo.</p>
              <p className="mt-1 text-sm text-muted">{isApiError(query.error) ? query.error.message : 'Erro inesperado'}</p>
              <Button className="mt-4" onClick={() => query.refetch()}>Tentar novamente</Button>
            </div>
          ) : data && data.items.length === 0 ? (
            <div className="rounded-md bg-surface p-8 text-center">
              <p className="font-bold">Nenhum NFT encontrado</p>
              <p className="mt-1 text-sm text-muted">Ajuste a busca ou os filtros.</p>
              <Button className="mt-4" variant="outline" onClick={clear}>Limpar filtros</Button>
            </div>
          ) : (
            <>
              <p className="mb-3 text-xs text-muted" role="status">{data?.total} NFTs{query.isFetching ? ' · atualizando...' : ''}</p>
              <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                {data?.items.map((nft, i) => (
                  <NftCard
                    key={nft.id} nft={nft} priority={i < 3} favorite={fav.isFavorite(nft.id)}
                    onToggleFavorite={() => (fav.uid ? fav.toggle(nft.id) : requireLogin())}
                    onAdd={() => {
                      const ed = nft.editions.find((e) => e.id === 'ed-1-50' && e.available > 0) ?? nft.editions.find((e) => e.available > 0)
                      if (!ed) return
                      add.mutate({ nftId: nft.id, editionId: ed.id, quantity: 1 }, {
                        onSuccess: () => announce(`${nft.name} adicionado ao carrinho.`, 'success'),
                        onError: (e) => announce(isApiError(e) ? e.message : 'Nao foi possivel adicionar.', 'error'),
                      })
                    }}
                  />
                ))}
              </ul>
              {data && data.totalPages > 1 && (
                <nav aria-label="Paginacao" className="mt-6 flex justify-end gap-2">
                  {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((p) => (
                    <button key={p} type="button" aria-current={p === data.page ? 'page' : undefined} aria-label={`Pagina ${p}`} onClick={() => update({ page: p > 1 ? p : undefined })} className={`h-9 w-9 rounded-md border text-sm ${p === data.page ? 'border-copper bg-copper text-bg' : 'border-border'}`}>
                      {p}
                    </button>
                  ))}
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
