import type { ApiErrorCode } from '@/api/http'

export interface Scenario {
  id: string
  label: string
  latency: { min: number; max: number }
  outOfOrder: boolean
  empty: boolean
  offline: boolean
  hang: boolean
  catalogError: { status: number; code: ApiErrorCode; failFirst: number } | null
  sessionTtlMs: number
  failFavorites: boolean
  priceChangeAtCheckout: boolean
  soldOutAtCheckout: boolean
  orderTimeoutAfterCreate: boolean
  paymentDeclined: boolean
}

const BASE: Omit<Scenario, 'id' | 'label'> = {
  latency: { min: 150, max: 400 },
  outOfOrder: false,
  empty: false,
  offline: false,
  hang: false,
  catalogError: null,
  sessionTtlMs: 30 * 60 * 1000,
  failFavorites: false,
  priceChangeAtCheckout: false,
  soldOutAtCheckout: false,
  orderTimeoutAfterCreate: false,
  paymentDeclined: false,
}

const make = (id: string, label: string, patch: Partial<Scenario> = {}): Scenario => ({
  ...BASE,
  id,
  label,
  ...patch,
})

export const SCENARIOS: Record<string, Scenario> = Object.fromEntries(
  [
    make('default', 'Padrao (latencia leve)'),
    make('fast', 'Rapido (sem latencia, para testes)', { latency: { min: 0, max: 0 } }),
    make('slow', 'Lento (2,5s a 3,5s)', { latency: { min: 2500, max: 3500 } }),
    make('variable', 'Latencia variavel', { latency: { min: 50, max: 1800 } }),
    make('out-of-order', 'Respostas fora de ordem', { outOfOrder: true, latency: { min: 0, max: 0 } }),
    make('empty', 'Resultado vazio', { empty: true }),
    make('offline', 'Sem conexao', { offline: true }),
    make('timeout', 'Timeout (nao responde)', { hang: true }),
    make('server-error', 'Erro 500 no catalogo (recupera apos 2 falhas)', {
      catalogError: { status: 500, code: 'TRANSIENT', failFirst: 2 },
    }),
    make('forbidden', 'Erro 403 no catalogo', {
      catalogError: { status: 403, code: 'FORBIDDEN', failFirst: 999999 },
    }),
    make('session-expired', 'Sessao expira em 8s', { sessionTtlMs: 8000 }),
    make('favorites-fail', 'Favoritos falham', { failFavorites: true }),
    make('price-change', 'Preco muda no checkout', { priceChangeAtCheckout: true }),
    make('sold-out', 'Edicao esgota no checkout', { soldOutAtCheckout: true }),
    make('order-timeout', 'Timeout apos criar pedido', { orderTimeoutAfterCreate: true }),
    make('payment-declined', 'Pagamento recusado', { paymentDeclined: true }),
  ].map((s) => [s.id, s] as const),
)

const KEY = 'kurio-mock-scenario'
export const counters = { requests: 0, catalogFailures: 0 }
let current: Scenario = SCENARIOS.default

export function getScenario(): Scenario {
  return current
}

export function setScenario(id: string): Scenario {
  current = SCENARIOS[id] ?? SCENARIOS.default
  counters.requests = 0
  counters.catalogFailures = 0
  try { localStorage.setItem(KEY, current.id) } catch { /* sem storage */ }
  return current
}

export function initScenarioFromUrl() {
  let id: string | null = null
  try {
    id = new URLSearchParams(location.search).get('scenario') ?? localStorage.getItem(KEY)
  } catch { /* ignora */ }
  if (id) setScenario(id)
}
