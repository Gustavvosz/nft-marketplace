import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/api/endpoints'
import { isApiError } from '@/api/http'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { fmtEthUnit } from '@/lib/format'

export const Route = createFileRoute('/_auth/pedido/$id')({ component: OrderPage })

function OrderPage() {
  const { id } = Route.useParams()
  const order = useQuery({
    queryKey: ['u', 'order', id],
    queryFn: ({ signal }) => api.getOrder(id, signal),
    refetchInterval: (query) => query.state.data?.status === 'pending' ? 800 : false,
  })

  if (order.isLoading) {
    return <div className="space-y-4"><Skeleton className="h-12 w-64" /><Skeleton className="h-64 w-full" /></div>
  }
  if (order.isError) {
    const notFound = isApiError(order.error) && order.error.status === 404
    return (
      <div role="alert" className="py-16 text-center">
        <h1 className="text-2xl font-bold">{notFound ? 'Pedido nao encontrado' : 'Nao foi possivel carregar o pedido'}</h1>
        <Link to="/" className={`${buttonVariants({ variant: 'outline' })} mt-6`}>Voltar ao inicio</Link>
      </div>
    )
  }
  const data = order.data
  if (!data) return null

  if (data.status === 'pending') {
    return (
      <div role="status" className="mx-auto max-w-xl rounded-md bg-surface p-8 text-center">
        <h1 className="text-2xl font-bold">Pedido pendente</h1>
        <p className="mt-2 text-muted">A carteira esta processando a transacao. Esta pagina sera atualizada automaticamente.</p>
        <Skeleton className="mx-auto mt-6 h-10 w-40" />
      </div>
    )
  }

  if (data.status === 'declined') {
    return (
      <div role="alert" className="mx-auto max-w-xl rounded-md border border-danger bg-surface p-6">
        <h1 className="text-2xl font-bold text-danger">Pagamento recusado</h1>
        <p className="mt-2 text-sm text-muted">{data.declineReason ?? 'A transacao nao foi confirmada.'}</p>
        <p className="mt-4 text-sm">Pedido: {data.id}</p>
        <Link to="/carrinho" className={`${buttonVariants()} mt-6`}>Voltar ao carrinho</Link>
      </div>
    )
  }

  return (
    <article className="mx-auto max-w-2xl space-y-6">
      <header className="rounded-md border border-success bg-surface p-6">
        <p className="text-sm text-success">Pedido confirmado</p>
        <h1 className="mt-1 text-2xl font-bold">Compra concluida</h1>
        <p className="mt-2 text-sm text-muted">Pedido {data.id}</p>
      </header>
      <section className="rounded-md bg-surface p-4">
        <h2 className="font-bold">Itens</h2>
        <div className="mt-3 space-y-3">
          {data.lines.map((line) => (
            <div key={`${line.nftId}-${line.editionId}`} className="grid grid-cols-[64px_1fr_auto] items-center gap-3">
              <img src={line.image} alt="" width={64} height={64} className="aspect-square rounded-md object-cover" />
              <div><p className="text-sm font-bold">{line.name}</p><p className="text-xs text-muted">{line.tokenId} · qtd. {line.quantity}</p></div>
              <p className="text-sm font-bold">{fmtEthUnit(line.lineTotalEth)}</p>
            </div>
          ))}
        </div>
        <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{fmtEthUnit(data.subtotalEth)}</dd></div>
          <div className="flex justify-between"><dt>Desconto</dt><dd>- {fmtEthUnit(data.discountEth)}</dd></div>
          <div className="flex justify-between"><dt>Taxa de rede</dt><dd>{fmtEthUnit(data.networkFeeEth)}</dd></div>
          <div className="flex justify-between border-t border-border pt-3 text-base font-bold"><dt>Total</dt><dd className="text-copper-strong">{fmtEthUnit(data.totalEth)}</dd></div>
        </dl>
      </section>
      <section className="rounded-md bg-surface p-4 text-sm">
        <p><strong>Rede:</strong> {data.network}</p>
        <p className="mt-2 break-all"><strong>Hash da transacao:</strong> {data.txHash ?? '-'}</p>
      </section>
      <div className="flex gap-3">
        <Link to="/" className={buttonVariants()}>Continuar comprando</Link>
        <Button variant="outline" onClick={() => void navigator.clipboard?.writeText(data.txHash ?? '')}>Copiar hash</Button>
      </div>
    </article>
  )
}
