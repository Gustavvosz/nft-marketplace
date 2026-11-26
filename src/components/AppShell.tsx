import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import { LogIn, LogOut, Search, ShoppingCart, User } from 'lucide-react'
import { api } from '@/api/endpoints'
import { isApiError } from '@/api/http'
import { Announcer } from '@/components/Announcer'
import { buttonVariants } from '@/components/ui/button'
import { useCart } from '@/features/cart/useCart'
import { announce } from '@/lib/announce'
import { startRealtime } from '@/lib/realtime'
import { ackExpired, clearSession, useSession } from '@/lib/session'

const PRIVATE = ['/pagamento', '/perfil', '/carteiras', '/pedido']

/** Conecta o Socket.IO conforme a sessao; libera listeners ao trocar/encerrar. */
function RealtimeBridge() {
  const qc = useQueryClient()
  const { token, user } = useSession()
  const uid = user?.id ?? null
  useEffect(() => startRealtime(qc, token, uid), [qc, token, uid])
  return null
}

/** Recupera a sessao no refresh e trata expiracao preservando o contexto. */
function SessionGuard() {
  const qc = useQueryClient()
  const router = useRouter()
  const s = useSession()
  const check = useQuery({ queryKey: ['session', s.token], queryFn: () => api.session(), enabled: !!s.token, retry: false, staleTime: 60_000 })

  useEffect(() => {
    if (check.error && isApiError(check.error) && check.error.status === 401) clearSession(true)
  }, [check.error])

  useEffect(() => {
    if (!s.expired) return
    qc.clear()
    const { pathname, href } = router.state.location
    ackExpired()
    if (PRIVATE.some((p) => pathname.startsWith(p))) {
      void router.navigate({ to: '/login', search: { redirect: href, expired: true } })
    } else {
      announce('Sua sessao expirou. Entre novamente para continuar.', 'info')
    }
  }, [s.expired, qc, router])
  return null
}

function Header() {
  const { user } = useSession()
  const { count } = useCart()
  const qc = useQueryClient()
  const navigate = useNavigate()

  async function logout() {
    try { await api.logout() } catch { /* sessao local e encerrada mesmo assim */ }
    clearSession()
    qc.clear()
    void navigate({ to: '/' })
  }

  const disabled = 'cursor-not-allowed text-muted/60'
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-8">
        <Link to="/" className="text-sm font-bold tracking-[0.25em]">KURIO</Link>
        <nav aria-label="Principal" className="order-3 flex w-full justify-center gap-6 text-sm md:order-none md:w-auto md:gap-8">
          <Link to="/" activeOptions={{ exact: true }} activeProps={{ className: 'text-copper-strong underline underline-offset-8' }}>Inicio</Link>
          <Link to="/" hash="catalogo">Mercado</Link>
          <span aria-disabled="true" title="Em breve" className={disabled}>Criadores</span>
          <span aria-disabled="true" title="Em breve" className={disabled}>Aprenda</span>
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/" hash="busca" aria-label="Buscar NFTs" className="flex h-10 w-10 items-center justify-center"><Search size={20} aria-hidden="true" /></Link>
          <Link to="/carrinho" aria-label={`Carrinho, ${count} ${count === 1 ? 'item' : 'itens'}`} className="relative flex h-10 w-10 items-center justify-center">
            <ShoppingCart size={20} aria-hidden="true" />
            {count > 0 && <span className="absolute right-0 top-0 rounded-full bg-copper px-1.5 text-[10px] font-bold text-bg">{count}</span>}
          </Link>
          {user ? (
            <>
              <Link to="/perfil" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                <User size={16} aria-hidden="true" />
                <span className="max-w-[8rem] truncate">{user.displayName}</span>
              </Link>
              <button type="button" onClick={logout} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                <LogOut size={16} aria-hidden="true" /> Sair
              </button>
            </>
          ) : (
            <Link to="/login" className={buttonVariants({ size: 'sm' })}>
              <LogIn size={16} aria-hidden="true" /> Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="mt-16 border-t border-border bg-surface">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-2 px-4 py-8 text-sm text-muted md:flex-row md:justify-between md:px-8">
        <p className="font-bold tracking-[0.25em] text-text">KURIO</p>
        <p>Feito para colecionadores, criadores e cultura</p>
        <p>contato@email.com</p>
        <p>© 2026 Kurio. Propriedade digital para todos.</p>
      </div>
    </footer>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-copper focus:px-3 focus:py-2 focus:text-bg">
        Ir para o conteudo
      </a>
      <RealtimeBridge />
      <SessionGuard />
      <Header />
      <main id="conteudo" className="mx-auto w-full max-w-[1280px] px-4 py-6 md:px-8">{children}</main>
      <Footer />
      <Announcer />
    </>
  )
}
