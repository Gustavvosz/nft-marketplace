import { useState, type FormEvent } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/endpoints'
import { isApiError } from '@/api/http'
import type { Network, Wallet, WalletInput, WalletType } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { announce } from '@/lib/announce'

export const Route = createFileRoute('/_auth/carteiras')({ component: WalletsPage })

const EMPTY: WalletInput & { role: Wallet['role'] } = {
  nickname: '', displayName: '', profileName: '', network: 'ethereum', address: '', type: 'metamask',
  ensName: '', referralCode: '', email: '', role: 'primary',
}

function WalletsPage() {
  const qc = useQueryClient()
  const wallets = useQuery({ queryKey: ['wallets'], queryFn: () => api.wallets() })
  const [editing, setEditing] = useState<Wallet | null>(null)
  const [form, setForm] = useState<WalletInput & { role: Wallet['role'] }>(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const save = useMutation({
    mutationFn: () => editing ? api.updateWallet(editing.id, form) : api.createWallet(form),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['wallets'] })
      setEditing(null)
      setForm(EMPTY)
      setErrors({})
      announce(editing ? 'Carteira atualizada.' : 'Carteira cadastrada.', 'success')
    },
    onError: (error) => {
      if (isApiError(error)) setErrors(error.fieldErrors ?? {})
      announce(isApiError(error) ? error.message : 'Nao foi possivel salvar a carteira.', 'error')
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate()
  }

  function edit(wallet: Wallet) {
    setEditing(wallet)
    setForm({
      nickname: wallet.nickname, displayName: wallet.displayName, profileName: wallet.profileName,
      network: wallet.network, address: wallet.address, type: wallet.type, ensName: wallet.ensName,
      referralCode: wallet.referralCode, email: wallet.email, role: wallet.role,
    })
  }

  if (wallets.isLoading) return <Skeleton className="h-96 w-full" />

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
      <section>
        <h1 className="text-2xl font-bold">Carteiras</h1>
        <div className="mt-4 space-y-3">
          {wallets.data?.map((wallet) => (
            <article key={wallet.id} className="rounded-md bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-bold">{wallet.nickname} <span className="text-xs text-muted">({wallet.role})</span></p><p className="mt-1 break-all text-xs text-muted">{wallet.address}</p><p className="mt-1 text-sm">{wallet.network} · {wallet.type}</p></div>
                <Button variant="outline" size="sm" onClick={() => edit(wallet)}>Editar</Button>
              </div>
            </article>
          ))}
          {wallets.isError && <div role="alert" className="text-danger">Nao foi possivel carregar as carteiras. <Button variant="outline" size="sm" onClick={() => wallets.refetch()}>Tentar novamente</Button></div>}
        </div>
      </section>

      <form onSubmit={submit} noValidate className="h-fit space-y-3 rounded-md bg-surface p-4">
        <h2 className="font-bold">{editing ? 'Editar carteira' : 'Cadastrar carteira'}</h2>
        {([
          ['nickname', 'Apelido'],
          ['displayName', 'Nome de exibicao'],
          ['profileName', 'Nome do perfil'],
          ['address', 'Endereco ou ENS'],
          ['ensName', 'Nome ENS'],
          ['referralCode', 'Codigo de indicacao'],
          ['email', 'E-mail'],
        ] as const).map(([key, label]) => (
          <label key={key} className="block text-sm">{label}
            <Input value={form[key]} onChange={(event) => setForm((prev) => ({ ...prev, [key]: event.target.value }))} aria-invalid={!!errors[key]} />
            {errors[key] && <span role="alert" className="mt-1 block text-xs text-danger">{errors[key]}</span>}
          </label>
        ))}
        <label className="block text-sm">Rede
          <select className="h-11 w-full rounded-md border border-border bg-bg px-3" value={form.network} onChange={(event) => setForm((prev) => ({ ...prev, network: event.target.value as Network }))}>
            <option value="ethereum">Ethereum</option><option value="polygon">Polygon</option><option value="solana">Solana</option>
          </select>
        </label>
        <label className="block text-sm">Tipo
          <select className="h-11 w-full rounded-md border border-border bg-bg px-3" value={form.type} onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value as WalletType }))}>
            <option value="metamask">MetaMask</option><option value="walletconnect">WalletConnect</option><option value="coinbase">Coinbase</option>
          </select>
        </label>
        {!editing && (
          <label className="block text-sm">Tipo de carteira
            <select className="h-11 w-full rounded-md border border-border bg-bg px-3" value={form.role} onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value as Wallet['role'] }))}>
              <option value="primary">Principal</option><option value="secondary">Secundaria</option>
            </select>
          </label>
        )}
        {errors.role && <p role="alert" className="text-xs text-danger">{errors.role}</p>}
        <div className="flex gap-2">
          <Button type="submit" disabled={save.isPending}>{save.isPending ? 'Salvando...' : editing ? 'Salvar alteracoes' : 'Cadastrar'}</Button>
          {editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); setForm(EMPTY); setErrors({}) }}>Cancelar</Button>}
        </div>
      </form>
    </div>
  )
}
