import { QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/api/http'

const TRANSIENT = new Set(['TRANSIENT', 'NETWORK', 'TIMEOUT'])

/** Politica: staleTime 30s, 1 retry apenas para falhas transitorias, mutations sem retry (idempotencia e tratada a parte). */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: (count, err) => count < 1 && isApiError(err) && TRANSIENT.has(err.code),
      retryDelay: 600,
    },
    mutations: { retry: 0 },
  },
})
