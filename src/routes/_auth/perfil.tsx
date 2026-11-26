import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/endpoints'
import { isApiError } from '@/api/http'
import type { PasswordChangeInput, ProfileUpdateInput } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { announce } from '@/lib/announce'
import { updateSessionUser } from '@/lib/session'

export const Route = createFileRoute('/_auth/perfil')({ component: ProfilePage })

function ProfilePage() {
  const qc = useQueryClient()
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => api.profile() })
  const [form, setForm] = useState<ProfileUpdateInput>({
    displayName: '', username: '', email: '', ensName: '', walletNickname: '', avatarUrl: null,
  })
  const [password, setPassword] = useState<PasswordChangeInput>({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (profile.data) setForm({
      displayName: profile.data.displayName,
      username: profile.data.username,
      email: profile.data.email,
      ensName: profile.data.ensName,
      walletNickname: profile.data.walletNickname,
      avatarUrl: profile.data.avatarUrl,
    })
  }, [profile.data])

  const saveProfile = useMutation({
    mutationFn: api.updateProfile,
    onSuccess: (user) => {
      updateSessionUser(user)
      void qc.invalidateQueries({ queryKey: ['profile'] })
      announce('Perfil atualizado.', 'success')
      setErrors({})
    },
    onError: (error) => {
      if (isApiError(error)) setErrors(error.fieldErrors ?? {})
      announce(isApiError(error) ? error.message : 'Nao foi possivel atualizar o perfil.', 'error')
    },
  })

  const changePassword = useMutation({
    mutationFn: api.changePassword,
    onSuccess: () => {
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setErrors({})
      announce('Senha alterada.', 'success')
    },
    onError: (error) => {
      if (isApiError(error)) setErrors(error.fieldErrors ?? {})
      announce(isApiError(error) ? error.message : 'Nao foi possivel alterar a senha.', 'error')
    },
  })

  function submitProfile(event: FormEvent) {
    event.preventDefault()
    saveProfile.mutate(form)
  }

  function submitPassword(event: FormEvent) {
    event.preventDefault()
    changePassword.mutate(password)
  }

  function chooseAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > 200_000) {
      setErrors({ avatarUrl: 'Imagem muito grande (maximo 200 KB)' })
      return
    }
    const reader = new FileReader()
    reader.onload = () => setForm((prev) => ({ ...prev, avatarUrl: String(reader.result) }))
    reader.readAsDataURL(file)
  }

  if (profile.isLoading) return <div className="space-y-4"><Skeleton className="h-12 w-48" /><Skeleton className="h-96 w-full" /></div>
  if (profile.isError) return (
    <div role="alert" className="rounded-md border border-danger p-6">
      <p>Nao foi possivel carregar o perfil.</p><Button className="mt-3" onClick={() => profile.refetch()}>Tentar novamente</Button>
    </div>
  )

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Perfil do colecionador</h1>
      <form onSubmit={submitProfile} noValidate className="grid gap-4 rounded-md bg-surface p-4 md:grid-cols-2">
        <div className="md:col-span-2 flex items-center gap-4">
          {form.avatarUrl ? <img src={form.avatarUrl} alt="Avatar do perfil" width={80} height={80} className="h-20 w-20 rounded-full object-cover" /> : <div className="h-20 w-20 rounded-full bg-surface-2" />}
          <label className="text-sm">Avatar
            <Input type="file" accept="image/*" onChange={chooseAvatar} className="mt-1" />
          </label>
        </div>
        {(['displayName', 'username', 'email', 'ensName', 'walletNickname'] as const).map((key) => (
          <label key={key} className="block text-sm capitalize">
            {key === 'displayName' ? 'Nome de exibicao' : key === 'ensName' ? 'ENS' : key === 'walletNickname' ? 'Apelido da carteira' : key === 'username' ? 'Nome de usuario' : 'E-mail'}
            <Input type={key === 'email' ? 'email' : 'text'} value={form[key]} onChange={(event) => setForm((prev) => ({ ...prev, [key]: event.target.value }))} aria-invalid={!!errors[key]} />
            {errors[key] && <span role="alert" className="mt-1 block text-xs text-danger">{errors[key]}</span>}
          </label>
        ))}
        {errors.avatarUrl && <p role="alert" className="md:col-span-2 text-xs text-danger">{errors.avatarUrl}</p>}
        <div className="md:col-span-2"><Button type="submit" disabled={saveProfile.isPending}>{saveProfile.isPending ? 'Salvando...' : 'Salvar perfil'}</Button></div>
      </form>

      <form onSubmit={submitPassword} noValidate className="grid gap-4 rounded-md bg-surface p-4 md:grid-cols-3">
        <h2 className="md:col-span-3 font-bold">Alterar senha</h2>
        {([
          ['currentPassword', 'Senha atual'],
          ['newPassword', 'Nova senha'],
          ['confirmPassword', 'Confirmar senha'],
        ] as const).map(([key, label]) => (
          <label key={key} className="block text-sm">{label}
            <Input type="password" value={password[key]} onChange={(event) => setPassword((prev) => ({ ...prev, [key]: event.target.value }))} aria-invalid={!!errors[key]} />
            {errors[key] && <span role="alert" className="mt-1 block text-xs text-danger">{errors[key]}</span>}
          </label>
        ))}
        <div className="md:col-span-3"><Button type="submit" variant="outline" disabled={changePassword.isPending}>Alterar senha</Button></div>
      </form>
    </div>
  )
}
