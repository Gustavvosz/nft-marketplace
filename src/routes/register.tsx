import { useState, type FormEvent } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { api } from '@/api/endpoints'
import { isApiError } from '@/api/http'
import { TextField } from '@/components/TextField'
import { Button } from '@/components/ui/button'
import { useAuthSuccess } from '@/features/auth/useAuthSuccess'

export const Route = createFileRoute('/register')({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof s.redirect === 'string' && s.redirect.startsWith('/') ? s.redirect : undefined,
  }),
  component: RegisterPage,
})

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function RegisterPage() {
  const search = Route.useSearch()
  const onAuth = useAuthSuccess()
  const [f, setF] = useState({ username: '', email: '', password: '', confirmPassword: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: e.target.value }))

  const m = useMutation({
    mutationFn: api.register,
    onSuccess: (a) => onAuth(a, search.redirect),
    onError: (e) => {
      if (isApiError(e)) {
        setErrors(e.fieldErrors ?? {})
        setFormError(e.fieldErrors ? '' : e.message)
      } else setFormError('Falha inesperada. Tente novamente.')
    },
  })

  function submit(ev: FormEvent) {
    ev.preventDefault()
    const next: Record<string, string> = {}
    if (f.username.trim().length < 3) next.username = 'Informe ao menos 3 caracteres'
    if (!emailRe.test(f.email)) next.email = 'Informe um e-mail valido'
    if (f.password.length < 8 || !/\d/.test(f.password) || !/[a-zA-Z]/.test(f.password)) next.password = 'Minimo de 8 caracteres, com letras e numeros'
    if (f.password !== f.confirmPassword) next.confirmPassword = 'As senhas nao conferem'
    setErrors(next)
    setFormError('')
    if (Object.keys(next).length === 0) m.mutate(f)
  }

  return (
    <div className="mx-auto w-full max-w-md py-10">
      <h1 className="mb-6 text-center text-xl font-bold">Criar perfil de colecionador</h1>
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextField label="Nome de usuario" autoComplete="username" value={f.username} onChange={set('username')} error={errors.username} required />
        <TextField label="E-mail" type="email" autoComplete="email" value={f.email} onChange={set('email')} error={errors.email} required />
        <TextField label="Senha" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} error={errors.password} required />
        <TextField label="Confirmar senha" type="password" autoComplete="new-password" value={f.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} required />
        {formError && <p role="alert" className="text-sm text-danger">{formError}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={m.isPending}>{m.isPending ? 'Criando...' : 'Criar perfil'}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Ja tem uma conta? <Link to="/login" search={{ redirect: search.redirect }} className="text-copper underline">Entre</Link>
      </p>
    </div>
  )
}
