import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/endpoints'
import { announce } from '@/lib/announce'
import { useSession } from '@/lib/session'

/** Favoritos com atualizacao otimista e rollback em caso de falha. */
export function useFavorites() {
  const { user } = useSession()
  const uid = user?.id ?? null
  const qc = useQueryClient()
  const key = ['u', uid, 'favorites']
  const query = useQuery({ queryKey: key, queryFn: () => api.favorites(), enabled: !!uid })
  const ids = query.data ?? []

  const mutation = useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) => (on ? api.addFavorite(id) : api.removeFavorite(id)),
    onMutate: async ({ id, on }) => {
      await qc.cancelQueries({ queryKey: key })
      const prev = qc.getQueryData<string[]>(key) ?? []
      qc.setQueryData<string[]>(key, on ? [...new Set([...prev, id])] : prev.filter((x) => x !== id))
      return { prev }
    },
    onError: (_e, _v, ctx) => {
      qc.setQueryData(key, ctx?.prev ?? [])
      announce('Nao foi possivel atualizar os favoritos. Tente novamente.', 'error')
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  })

  return {
    uid,
    isFavorite: (id: string) => ids.includes(id),
    toggle: (id: string) => mutation.mutate({ id, on: !ids.includes(id) }),
  }
}
