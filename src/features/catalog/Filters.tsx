import { useEffect, useState } from 'react'
import type { Paginated, Nft } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export const CATEGORY_LABELS: Record<string, string> = {
  'arte-digital': 'Arte digital', fotografia: 'Fotografia', musica: 'Musica', 'arte-3d': 'Arte 3D',
  colecionaveis: 'Colecionaveis', generativa: 'Generativa', jogos: 'Jogos', assinaturas: 'Assinaturas', utilidade: 'Utilidade',
}
export const NETWORK_LABELS: Record<string, string> = { ethereum: 'Ethereum', polygon: 'Polygon', solana: 'Solana' }

interface Props {
  facets?: Paginated<Nft>['facets']
  categories: string[]
  networks: string[]
  minPrice?: string
  maxPrice?: string
  onToggle: (kind: 'category' | 'network', value: string) => void
  onPrice: (min?: string, max?: string) => void
  onClear: () => void
}

export function Filters({ facets, categories, networks, minPrice, maxPrice, onToggle, onPrice, onClear }: Props) {
  const [min, setMin] = useState(minPrice ?? '')
  const [max, setMax] = useState(maxPrice ?? '')
  useEffect(() => { setMin(minPrice ?? ''); setMax(maxPrice ?? '') }, [minPrice, maxPrice])
  const priceOk = (v: string) => v === '' || /^\d+(\.\d+)?$/.test(v)
  const invalid = !priceOk(min) || !priceOk(max)

  const group = (title: string, labels: Record<string, string>, kind: 'category' | 'network', selected: string[]) => (
    <fieldset className="space-y-1">
      <legend className="mb-2 text-base font-bold">{title}</legend>
      {Object.entries(labels).map(([value, label]) => (
        <label key={value} className="flex cursor-pointer items-center justify-between gap-2 py-1 text-sm text-muted">
          <span className="flex items-center gap-2">
            <input type="checkbox" checked={selected.includes(value)} onChange={() => onToggle(kind, value)} className="h-4 w-4 accent-[#d08b4e]" />
            {label}
          </span>
          <span className="text-copper">({facets?.[kind][value] ?? 0})</span>
        </label>
      ))}
    </fieldset>
  )

  return (
    <form aria-label="Filtros" className="space-y-6 rounded-md bg-surface p-4" onSubmit={(e) => e.preventDefault()}>
      {group('Colecoes', CATEGORY_LABELS, 'category', categories)}
      <fieldset className="space-y-2">
        <legend className="mb-2 text-base font-bold">Faixa de preco (ETH)</legend>
        <div className="flex gap-2">
          <div className="flex-1">
            <label htmlFor="min-price" className="sr-only">Preco minimo</label>
            <Input id="min-price" inputMode="decimal" placeholder="0.02" value={min} onChange={(e) => setMin(e.target.value)} aria-invalid={!priceOk(min)} />
          </div>
          <div className="flex-1">
            <label htmlFor="max-price" className="sr-only">Preco maximo</label>
            <Input id="max-price" inputMode="decimal" placeholder="12.30" value={max} onChange={(e) => setMax(e.target.value)} aria-invalid={!priceOk(max)} />
          </div>
        </div>
        {invalid && <p role="alert" className="text-xs text-danger">Use numeros decimais, ex.: 1.5</p>}
        <Button size="sm" disabled={invalid} onClick={() => onPrice(min || undefined, max || undefined)}>Aplicar</Button>
      </fieldset>
      {group('Rede', NETWORK_LABELS, 'network', networks)}
      <Button variant="outline" size="sm" onClick={onClear}>Limpar filtros</Button>
    </form>
  )
}
