import { useState, type FormEvent } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '@/api/endpoints'
import { ApiError, isApiError } from '@/api/http'
import type { Network, WalletType } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useCart, useQuote } from '@/features/cart/useCart'
import { announce } from '@/lib/announce'
import { fmtEthUnit } from '@/lib/format'
import { useSession } from '@/lib/session'

export const Route = createFileRoute('/_auth/pagamento')({ component: PaymentPage })

function PaymentPage() {
  const navigate = useNavigate()
  const { user } = useSession()
  const cartState = useCart()
  const { cart, uid } = cartState
  const quote = useQuote(cart, uid)
  const wallets = useQuery({ queryKey: ['u', uid, 'wallets'], queryFn: () => api.wallets(), enabled: !!uid })
  const [displayName, setDisplayName] = useState(user?.displayName ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [walletId, setWalletId] = useState('')
  const [network, setNetwork] = useState<Network>('ethereum')
  const [walletType, setWalletType] = useState<WalletType>('metamask')
  const [connected, setConnected] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [idempotencyKey] = useState(() => crypto.randomUUID())

  const create = useMutation({
    mutationFn: async () => {
      const quoteData = quote.data
      if (!quoteData?.valid) throw new ApiError(409, { code: 'CONFLICT', message: 'Revise o carrinho antes de confirmar' })
      const input = { quoteId: quoteData.quoteId, walletId, walletType, network }
      try {
        return await api.createOrder(input, idempotencyKey)
      } catch (error) {
        if (isApiError(error) && error.code === 'TIMEOUT') {
          return api.createOrder(input, idempotencyKey)
        }
        throw error
      }
    },
    onSuccess: (order) => {
      announce('Pedido criado.', 'success')
      void navigate({ to: '/pedido/$id', params: { id: order.id } })
    },
    onError: (error) => {
      if (isApiError(error) && error.status === 409) {
        announce('Preco ou disponibilidade mudou. Revise a cotacao antes de confirmar novamente.', 'error')
        void quote.refetch()
      } else {
        announce(isApiError(error) ? error.message : 'Nao foi possivel enviar o pedido.', 'error')
      }
    },
  })

  if (cart.items.length === 0) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-bold">Carrinho vazio</h1>
        <Link to="/" hash="catalogo" className="mt-6 inline-flex h-10 items-center rounded-md bg-copper px-4 text-sm font-bold text-bg">Voltar ao mercado</Link>
      </div>
    )
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!displayName.trim()) next.displayName = 'Informe o nome'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'E-mail invalido'
    if (!walletId) next.walletId = 'Selecione uma carteira'
    if (!connected) next.connected = 'Conecte a carteira'
    if (!quote.data?.valid) next.quote = 'A cotacao precisa ser revisada'
    setErrors(next)
    if (!Object.keys(next).length) create.mutate()
  }

  const selectedWallet = wallets.data?.find((wallet) => wallet.id === walletId)

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <form onSubmit={submit} noValidate className="space-y-6">
        <h1 className="text-2xl font-bold">Pagamento</h1>
        <fieldset className="space-y-3 rounded-md bg-surface p-4">
          <legend className="font-bold">Dados do colecionador</legend>
          <label className="block text-sm">Nome
            <Input value={displayName} onChange={(event) => setDisplayName(event.target.value)} aria-invalid={!!errors.displayName} />
          </label>
          {errors.displayName && <p role="alert" className="text-xs text-danger">{errors.displayName}</p>}
          <label className="block text-sm">E-mail
            <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} aria-invalid={!!errors.email} />
          </label>
          {errors.email && <p role="alert" className="text-xs text-danger">{errors.email}</p>}
        </fieldset>

        <fieldset className="space-y-3 rounded-md bg-surface p-4">
          <legend className="font-bold">Carteira e rede</legend>
          {wallets.isLoading ? <Skeleton className="h-10 w-full" /> : (
            <label className="block text-sm">Carteira
              <select className="h-11 w-full rounded-md border border-border bg-bg px-3" value={walletId} onChange={(event) => {
                const wallet = wallets.data?.find((item) => item.id === event.target.value)
                setWalletId(event.target.value)
                if (wallet) {
                  setNetwork(wallet.network)
                  setWalletType(wallet.type)
                  setConnected(false)
                }
              }} aria-invalid={!!errors.walletId}>
                <option value="">Selecione</option>
                {wallets.data?.map((wallet) => <option key={wallet.id} value={wallet.id}>{wallet.nickname} - {wallet.network}</option>)}
              </select>
            </label>
          )}
          {errors.walletId && <p role="alert" className="text-xs text-danger">{errors.walletId}</p>}
          <label className="block text-sm">Rede
            <select className="h-11 w-full rounded-md border border-border bg-bg px-3" value={network} onChange={(event) => setNetwork(event.target.value as Network)}>
              <option value="ethereum">Ethereum</option>
              <option value="polygon">Polygon</option>
              <option value="solana">Solana</option>
            </select>
          </label>
          {selectedWallet && <p className="text-xs text-muted">Carteira selecionada: {selectedWallet.displayName}</p>}
          <Button type="button" variant="outline" onClick={() => setConnected(true)} disabled={!walletId}>{connected ? 'Carteira conectada' : 'Simular conexao'}</Button>
          {errors.connected && <p role="alert" className="text-xs text-danger">{errors.connected}</p>}
        </fieldset>

        {errors.quote && <p role="alert" className="text-sm text-danger">{errors.quote}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={create.isPending || !quote.data?.valid}>
          {create.isPending ? 'Enviando pedido...' : 'Confirmar pagamento'}
        </Button>
      </form>

      <aside className="h-fit rounded-md bg-surface p-4" aria-busy={quote.isFetching}>
        <h2 className="font-bold">Revisao do pedido</h2>
        {quote.isLoading ? <Skeleton className="mt-4 h-40 w-full" /> : quote.data && (
          <dl className="mt-4 space-y-2 text-sm">
            {quote.data.lines.map((line) => (
              <div key={`${line.nftId}-${line.editionId}`} className="flex justify-between gap-3"><dt>{line.name} x{line.quantity}</dt><dd>{fmtEthUnit(line.lineTotalEth)}</dd></div>
            ))}
            <div className="flex justify-between border-t border-border pt-3"><dt>Subtotal</dt><dd>{fmtEthUnit(quote.data.subtotalEth)}</dd></div>
            <div className="flex justify-between"><dt>Desconto</dt><dd>- {fmtEthUnit(quote.data.discountEth)}</dd></div>
            <div className="flex justify-between"><dt>Taxa</dt><dd>{fmtEthUnit(quote.data.networkFeeEth)}</dd></div>
            <div className="flex justify-between border-t border-border pt-3 text-base font-bold"><dt>Total</dt><dd className="text-copper-strong">{fmtEthUnit(quote.data.totalEth)}</dd></div>
          </dl>
        )}
      </aside>
    </div>
  )
}
