import { useState, type FormEvent } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useQueries } from '@tanstack/react-query'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { api } from '@/api/endpoints'
import { isApiError } from '@/api/http'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useCart, useQuote } from '@/features/cart/useCart'
import { fmtEthUnit } from '@/lib/format'
import { announce } from '@/lib/announce'

export const Route = createFileRoute('/carrinho')({ component: CartPage })

function CartPage() {
  const cartState = useCart()
  const { cart, uid, isLoading, isError, refetch, setQty, remove, applyCoupon, removeCoupon } = cartState
  const quote = useQuote(cart, uid)
  const [coupon, setCoupon] = useState(cart.couponCode ?? '')
  const nftQueries = useQueries({
    queries: cart.items.map((item) => ({
      queryKey: ['nft', item.nftId],
      queryFn: ({ signal }: { signal: AbortSignal }) => api.getNft(item.nftId, signal),
    })),
  })

  const submitCoupon = (event: FormEvent) => {
    event.preventDefault()
    applyCoupon.mutate(coupon, {
      onSuccess: () => announce('Cupom aplicado.', 'success'),
      onError: (error) => announce(isApiError(error) ? error.message : 'Nao foi possivel aplicar o cupom.', 'error'),
    })
  }

  if (isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]" aria-busy="true" aria-label="Carregando carrinho">
        <div className="space-y-3">{[0, 1].map((i) => <Skeleton key={i} className="h-32 w-full" />)}</div>
        <Skeleton className="h-72 w-full" />
      </div>
    )
  }
  if (isError) {
    return (
      <div role="alert" className="rounded-md border border-danger p-6 text-center">
        <p>Nao foi possivel carregar o carrinho.</p>
        <Button className="mt-4" onClick={() => refetch()}>Tentar novamente</Button>
      </div>
    )
  }
  if (cart.items.length === 0) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-bold">Seu carrinho esta vazio</h1>
        <Link to="/" hash="catalogo" className={`${buttonVariants()} mt-6`}>Explorar NFTs</Link>
      </div>
    )
  }

  const data = quote.data
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Carrinho de NFTs</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section aria-label="Itens do carrinho" className="space-y-3" aria-busy={quote.isFetching}>
          {cart.items.map((item, index) => {
            const nftQuery = nftQueries[index]
            const nft = nftQuery?.data
            const edition = nft?.editions.find((e) => e.id === item.editionId)
            const max = edition?.available ?? 999
            return (
              <article key={`${item.nftId}-${item.editionId}`} className="grid grid-cols-[96px_1fr] gap-4 rounded-md bg-surface p-3 sm:grid-cols-[120px_1fr_auto]">
                {nftQuery?.isLoading ? <Skeleton className="aspect-square w-full" /> : nft ? (
                  <img src={nft.images[0]} alt="" width={120} height={120} className="aspect-square w-full rounded-md object-cover" />
                ) : <div className="aspect-square rounded-md bg-surface-2" />}
                <div className="space-y-2">
                  <h2 className="font-bold">{nft?.name ?? 'NFT'}</h2>
                  <p className="text-xs text-muted">Edicao {edition?.label ?? item.editionId}</p>
                  {nft && <p className="font-bold text-copper-strong">{fmtEthUnit(nft.priceEth)}</p>}
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" aria-label="Diminuir quantidade" disabled={item.quantity <= 1 || setQty.isPending} onClick={() => setQty.mutate({ nftId: item.nftId, editionId: item.editionId, quantity: item.quantity - 1 })}>
                      <Minus size={16} aria-hidden="true" />
                    </Button>
                    <output aria-label="Quantidade" className="w-8 text-center">{item.quantity}</output>
                    <Button variant="outline" size="icon" aria-label="Aumentar quantidade" disabled={item.quantity >= max || setQty.isPending} onClick={() => setQty.mutate({ nftId: item.nftId, editionId: item.editionId, quantity: item.quantity + 1 })}>
                      <Plus size={16} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
                <Button variant="ghost" size="icon" aria-label={`Remover ${nft?.name ?? 'item'}`} onClick={() => remove.mutate({ nftId: item.nftId, editionId: item.editionId })}>
                  <Trash2 size={18} aria-hidden="true" />
                </Button>
              </article>
            )
          })}
        </section>

        <aside className="h-fit space-y-4 rounded-md bg-surface p-4">
          <h2 className="font-bold">Resumo</h2>
          {quote.isLoading ? <div className="space-y-2"><Skeleton className="h-5 w-full" /><Skeleton className="h-5 w-full" /><Skeleton className="h-8 w-full" /></div> : quote.isError ? (
            <div role="alert" className="text-sm text-danger">
              <p>Nao foi possivel cotar o carrinho.</p>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => quote.refetch()}>Tentar novamente</Button>
            </div>
          ) : data && (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{fmtEthUnit(data.subtotalEth)}</dd></div>
              <div className="flex justify-between"><dt>Desconto</dt><dd>- {fmtEthUnit(data.discountEth)}</dd></div>
              <div className="flex justify-between"><dt>Taxa de rede</dt><dd>{fmtEthUnit(data.networkFeeEth)}</dd></div>
              <div className="flex justify-between border-t border-border pt-3 text-base font-bold"><dt>Total</dt><dd className="text-copper-strong">{fmtEthUnit(data.totalEth)}</dd></div>
            </dl>
          )}
          {data?.issues.map((issue) => <p key={`${issue.code}-${issue.nftId ?? ''}`} role="alert" className="text-xs text-danger">{issue.message}</p>)}

          <form onSubmit={submitCoupon} className="space-y-2">
            <label htmlFor="coupon" className="text-sm">Cupom</label>
            <div className="flex gap-2">
              <Input id="coupon" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="KURIO10" />
              <Button type="submit" disabled={applyCoupon.isPending}>Aplicar</Button>
            </div>
          </form>
          {cart.couponCode && (
            <Button variant="outline" size="sm" onClick={() => { setCoupon(''); removeCoupon.mutate(undefined, { onSuccess: () => announce('Cupom removido.', 'info') }) }}>Remover cupom</Button>
          )}
          {uid ? (
            data?.valid ? (
              <Link to="/pagamento" className={`${buttonVariants({ size: 'lg' })} w-full`}>Ir para pagamento</Link>
            ) : (
              <Button size="lg" className="w-full" disabled>Ir para pagamento</Button>
            )
          ) : (
            <Link to="/login" search={{ redirect: '/pagamento' }} className={`${buttonVariants({ size: 'lg' })} w-full`}>Entrar para pagar</Link>
          )}
        </aside>
      </div>
    </div>
  )
}
