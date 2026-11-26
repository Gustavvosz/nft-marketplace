import { useEffect, useState } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Heart, Minus, Plus } from 'lucide-react'
import { api } from '@/api/endpoints'
import { isApiError } from '@/api/http'
import type { Nft } from '@/api/types'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useCart } from '@/features/cart/useCart'
import { useFavorites } from '@/features/favorites/useFavorites'
import { announce } from '@/lib/announce'
import { fmtEthUnit } from '@/lib/format'

export const Route = createFileRoute('/nft/$id')({ component: NftDetail })

const defaultEdition = (n: Nft) => n.editions.find((e) => e.id === 'ed-1-50' && e.available > 0) ?? n.editions.find((e) => e.available > 0) ?? n.editions[0]

function DetailSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-8 md:grid-cols-[1fr_1fr]">
      <Skeleton className="aspect-square w-full" />
      <div className="space-y-4">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-6 w-1/4" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  )
}

function NftDetail() {
  const { id } = Route.useParams()
  const navigate = useNavigate()
  const fav = useFavorites()
  const { add } = useCart()
  const query = useQuery({ queryKey: ['nft', id], queryFn: ({ signal }) => api.getNft(id, signal) })
  const related = useQuery({ queryKey: ['nfts', { pageSize: 6, sort: 'recent', related: true }], queryFn: ({ signal }) => api.listNfts({ pageSize: 6, sort: 'recent' }, signal) })
  const [editionId, setEditionId] = useState<string | null>(null)
  const [qty, setQty] = useState(1)
  const [active, setActive] = useState(0)
  const nft = query.data

  useEffect(() => { if (nft) document.title = `${nft.name} | Kurio` }, [nft])

  if (query.isLoading) return <DetailSkeleton />
  if (query.isError || !nft) {
    const notFound = isApiError(query.error) && query.error.status === 404
    return (
      <div role="alert" className="py-16 text-center">
        <h1 className="text-2xl font-bold">{notFound ? 'NFT nao encontrado' : 'Nao foi possivel carregar o NFT'}</h1>
        <p className="mt-2 text-muted">{notFound ? 'Este NFT nao existe ou foi removido.' : 'Verifique a conexao e tente novamente.'}</p>
        <div className="mt-6 flex justify-center gap-3">
          {!notFound && <Button onClick={() => query.refetch()}>Tentar novamente</Button>}
          <Link to="/" className={buttonVariants({ variant: 'outline' })}>Voltar ao catalogo</Link>
        </div>
      </div>
    )
  }

  const edition = nft.editions.find((e) => e.id === editionId) ?? defaultEdition(nft)
  const max = Math.min(edition.available, 99)
  const q = Math.max(1, Math.min(qty, max || 1))
  const soldOut = edition.available === 0
  const isFav = fav.isFavorite(nft.id)

  function addToCart(thenGo: boolean) {
    add.mutate({ nftId: nft!.id, editionId: edition.id, quantity: q }, {
      onSuccess: () => {
        if (thenGo) void navigate({ to: '/carrinho' })
        else announce(`${nft!.name} adicionado ao carrinho.`, 'success')
      },
      onError: (e) => announce(isApiError(e) ? e.message : 'Nao foi possivel adicionar ao carrinho.', 'error'),
    })
  }

  return (
    <article className="space-y-10">
      <nav aria-label="Trilha" className="text-sm font-bold"><Link to="/">Inicio</Link> / <Link to="/" hash="catalogo">Mercado</Link></nav>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <ul className="flex gap-2 sm:flex-col">
            {nft.images.map((src, i) => (
              <li key={i}>
                <button type="button" onClick={() => setActive(i)} aria-label={`Ver imagem ${i + 1}`} aria-current={i === active} className={`h-16 w-16 overflow-hidden rounded-md border-2 ${i === active ? 'border-copper' : 'border-transparent'}`}>
                  <img src={src} alt="" width={64} height={64} className="h-full w-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
          <img src={nft.images[active]} alt={`${nft.name}, arte digital da colecao ${nft.collection}`} width={600} height={600} fetchPriority="high" className="aspect-square w-full rounded-md bg-surface object-cover" />
        </div>

        <div className="space-y-4">
          <h1 className="text-3xl font-bold">{nft.name}</h1>
          <p className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <span className="text-2xl font-bold text-copper-strong">
              {fmtEthUnit(nft.priceEth)}
              {nft.originalPriceEth && <> <s className="text-base font-normal text-muted"><span className="sr-only">preco anterior </span>{fmtEthUnit(nft.originalPriceEth)}</s></>}
            </span>
            <span className="text-sm text-muted">★ {nft.rating.toFixed(1)} · {nft.ratingCount} avaliacoes de colecionadores</span>
          </p>
          <div><h2 className="font-bold">Sobre este NFT:</h2><p className="mt-1 text-sm text-muted">{nft.description}</p></div>

          <fieldset>
            <legend className="mb-2 font-bold">Edicao:</legend>
            <div role="radiogroup" aria-label="Edicao" className="flex flex-wrap gap-2">
              {nft.editions.map((e) => {
                const on = e.id === edition.id
                const out = e.available === 0
                return (
                  <button key={e.id} type="button" role="radio" aria-checked={on} disabled={out} onClick={() => { setEditionId(e.id); setQty(1) }} className={`rounded-full border px-3 py-1 text-xs ${on ? 'border-copper bg-surface-2 text-copper-strong' : 'border-border'} ${out ? 'line-through opacity-50' : ''}`}>
                    {e.label}{out ? ' (esgotada)' : ''}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center gap-4">
            <div role="group" aria-label="Quantidade" className="flex items-center gap-3">
              <Button variant="outline" size="icon" aria-label="Diminuir quantidade" disabled={q <= 1 || soldOut} onClick={() => setQty(q - 1)}><Minus size={16} aria-hidden="true" /></Button>
              <output aria-live="polite" className="w-8 text-center">{soldOut ? 0 : q}</output>
              <Button variant="outline" size="icon" aria-label="Aumentar quantidade" disabled={q >= max || soldOut} onClick={() => setQty(q + 1)}><Plus size={16} aria-hidden="true" /></Button>
            </div>
            <Button size="lg" disabled={soldOut || add.isPending} onClick={() => addToCart(true)}>COMPRAR</Button>
            <Button size="lg" variant="outline" disabled={soldOut || add.isPending} onClick={() => addToCart(false)}>Adicionar ao carrinho</Button>
            <Button size="lg" variant="outline" aria-pressed={isFav} onClick={() => (fav.uid ? fav.toggle(nft.id) : void navigate({ to: '/login', search: { redirect: `/nft/${nft.id}` } }))}>
              <Heart size={18} aria-hidden="true" className={isFav ? 'fill-copper' : ''} /> {isFav ? 'Favoritado' : 'Favoritar'}
            </Button>
          </div>
          {soldOut && <p role="status" className="text-sm text-danger">Edicao esgotada. Escolha outra edicao.</p>}
          {!soldOut && q >= max && max < 99 && <p role="status" className="text-sm text-muted">Limite de {max} unidades nesta edicao.</p>}

          <dl className="space-y-1 text-sm text-muted">
            <div><dt className="inline">ID do token: </dt><dd className="inline">{nft.tokenId}</dd></div>
            <div><dt className="inline">Colecao: </dt><dd className="inline">{nft.collection}</dd></div>
            <div><dt className="inline">Atributos: </dt><dd className="inline">{nft.attributes.join(', ')}</dd></div>
          </dl>
        </div>
      </div>

      <section aria-labelledby="det">
        <h2 id="det" className="border-b border-border pb-2 font-bold text-copper-strong">Detalhes do NFT</h2>
        <p className="mt-3 text-sm text-muted">{nft.name} e uma obra digital finalizada a mao da colecao Kurio Editions. Cada atributo fica armazenado nos metadados do token e verificado na Ethereum.</p>
      </section>

      <section aria-labelledby="mais">
        <h2 id="mais" className="border-b border-border pb-2 font-bold text-copper-strong">Mais desta colecao</h2>
        {related.isLoading ? (
          <ul aria-hidden="true" className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-5">{Array.from({ length: 5 }, (_, i) => <li key={i}><Skeleton className="aspect-square w-full" /></li>)}</ul>
        ) : (
          <ul className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-5">
            {related.data?.items.filter((n) => n.id !== nft.id).slice(0, 5).map((n) => (
              <li key={n.id} className="space-y-1 rounded-md bg-surface p-2">
                <Link to="/nft/$id" params={{ id: n.id }}>
                  <img src={n.images[0]} alt="" width={240} height={240} loading="lazy" className="aspect-square w-full rounded-md object-cover" />
                  <span className="mt-1 block text-sm">{n.name}</span>
                </Link>
                <span className="text-sm font-bold text-copper-strong">{fmtEthUnit(n.priceEth)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  )
}
