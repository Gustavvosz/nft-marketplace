import { Link } from '@tanstack/react-router'
import { Heart, ShoppingCart } from 'lucide-react'
import type { Nft } from '@/api/types'
import { fmtEthUnit } from '@/lib/format'

interface Props {
  nft: Nft
  priority?: boolean
  favorite: boolean
  onToggleFavorite: () => void
  onAdd: () => void
}

export function NftCard({ nft, priority, favorite, onToggleFavorite, onAdd }: Props) {
  const soldOut = nft.editions.every((e) => e.available === 0)
  return (
    <li className="flex flex-col gap-2 rounded-md bg-surface p-3">
      <div className="relative aspect-square overflow-hidden rounded-md bg-surface-2">
        <Link to="/nft/$id" params={{ id: nft.id }} tabIndex={-1} aria-hidden="true" className="block h-full">
          <img src={nft.images[0]} alt="" width={400} height={400} loading={priority ? 'eager' : 'lazy'} className="h-full w-full object-cover" />
        </Link>
        {nft.rare && <span className="absolute left-0 top-3 bg-copper px-2 py-1 text-xs font-bold text-bg">RARO</span>}
        <div className="absolute bottom-2 right-2 flex gap-2">
          <button type="button" onClick={onToggleFavorite} aria-pressed={favorite} aria-label={favorite ? `Remover ${nft.name} dos favoritos` : `Favoritar ${nft.name}`} className="flex h-9 w-9 items-center justify-center rounded-md bg-bg/90">
            <Heart size={18} aria-hidden="true" className={favorite ? 'fill-copper text-copper' : ''} />
          </button>
          <button type="button" onClick={onAdd} disabled={soldOut} aria-label={`Adicionar ${nft.name} ao carrinho`} className="flex h-9 w-9 items-center justify-center rounded-md bg-bg/90 disabled:opacity-40">
            <ShoppingCart size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <Link to="/nft/$id" params={{ id: nft.id }} className="text-sm hover:underline">{nft.name}</Link>
      <p className="text-sm font-bold text-copper-strong">
        {fmtEthUnit(nft.priceEth)}
        {nft.originalPriceEth && (
          <>
            {' '}
            <s className="font-normal text-muted"><span className="sr-only">preco anterior </span>{fmtEthUnit(nft.originalPriceEth)}</s>
          </>
        )}
        {soldOut && <span className="ml-2 text-xs text-danger">Esgotado</span>}
      </p>
    </li>
  )
}
