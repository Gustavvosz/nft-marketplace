import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { getSession } from '@/lib/session'

/** Rotas privadas: sem sessao, vai para o login e volta ao destino depois. */
export const Route = createFileRoute('/_auth')({
  beforeLoad: ({ location }) => {
    if (!getSession().token) throw redirect({ to: '/login', search: { redirect: location.href } })
  },
  component: () => <Outlet />,
})
