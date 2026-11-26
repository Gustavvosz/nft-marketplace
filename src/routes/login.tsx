import { useState, type FormEvent } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { api } from '@/api/endpoints'
import { isApiError } from '@/api/http'
import { TextField } from '@/components/TextField'
import { Button } from '@/components/ui/button'
import { useAuthSuccess } from '@/features/auth/useAuthSuccess'

export const Route = createFileRoute('/login')({
  validateSearch: (s: Record<string, unknown>): { redirect?: string; expired?: boolean } => ({
    redirect: typeof s.redirect === 'string' && s.redirect.startsWith('/') ? s.redirect : undefined,
    expired: s.expired === true || s.expired === 'true' ? true : undefined,
  }),
  component: LoginPage,
})

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function LoginPage() {
  const search = Route.useSearch()
  const onAuth = useAuthSuccess()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')

  const m = useMutation({
    mutationFn: api.login,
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
    if (!emailRe.test(email)) next.email = 'Informe um e-mail valido'
    if (!password) next.password = 'Informe a senha'
    setErrors(next)
    setFormError('')
    if (Object.keys(next).length === 0) m.mutate({ email, password })
  }

  return (
    <div className="mx-auto w-full max-w-md py-10">
      <h1 className="mb-6 text-center text-xl font-bold">Entrar</h1>
      {search.expired && <p role="alert" className="mb-4 rounded-md border border-copper bg-surface p-3 text-sm">Sua sessao expirou. Entre novamente para continuar.</p>}
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextField label="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} placeholder="contato@email.com" />
        <TextField label="Senha" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        {formError && <p role="alert" className="text-sm text-danger">{formError}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={m.isPending}>{m.isPending ? 'Entrando...' : 'Entrar'}</Button>
      </form>
      <p className="mt-4 text-center text-xs text-muted">Credenciais de demonstracao: ana@kurio.dev / Kurio@123</p>
      <div className="mt-6 space-y-2">
        <Button variant="outline" className="w-full" disabled title="Em breve" aria-disabled="true">Continuar com Google (em breve)</Button>
        <Button variant="outline" className="w-full" disabled title="Em breve" aria-disabled="true">Continuar com Facebook (em breve)</Button>
      </div>
      <p className="mt-6 text-center text-sm text-muted">
        Novo na Kurio? <Link to="/register" search={{ redirect: search.redirect }} className="text-copper underline">Crie uma conta</Link>
      </p>
    </div>
  )
}
