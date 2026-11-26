import { createRootRoute, Link, Outlet } from '@tanstack/react-router'
import { AppShell } from '@/components/AppShell'
import { Button, buttonVariants } from '@/components/ui/button'

function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-bold">Pagina nao encontrada</h1>
      <p className="mt-2 text-muted">O endereco acessado nao existe.</p>
      <Link to="/" className={`${buttonVariants()} mt-6`}>Voltar ao inicio</Link>
    </div>
  )
}

export const Route = createRootRoute({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
  notFoundComponent: () => (
    <AppShell>
      <NotFound />
    </AppShell>
  ),
  errorComponent: ({ error, reset }) => (
    <AppShell>
      <div role="alert" className="py-20 text-center">
        <h1 className="text-2xl font-bold">Algo deu errado</h1>
        <p className="mt-2 text-muted">{error instanceof Error ? error.message : 'Erro inesperado'}</p>
        <Button className="mt-6" onClick={reset}>Tentar novamente</Button>
      </div>
    </AppShell>
  ),
})
