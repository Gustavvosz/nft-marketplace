import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/endpoints'
import { ApiError } from '@/api/http'
import type { Cart, CartItem } from '@/api/types'
import {
  guestAdd, guestRemove, guestSetCoupon, guestSetQty, guestCartStore, useGuestCart,
} from '@/lib/guestCart'
import { useSession } from '@/lib/session'

const EMPTY: Cart = { items: [], couponCode: null, version: 0 }

export function useCart() {
  const { user } = useSession()
  const uid = user?.id ?? null
  const qc = useQueryClient()
  const guest = useGuestCart()
  const key = ['u', uid, 'cart']
  const query = useQuery({ queryKey: key, queryFn: () => api.cart(), enabled: !!uid })
  const cart: Cart = uid ? (query.data ?? EMPTY) : guest
  const sync = (c: Cart) => {
    if (uid) qc.setQueryData(key, c)
  }

  const add = useMutation({
    mutationFn: (i: CartItem) => (uid ? api.addCartItem(i) : Promise.resolve(guestAdd(i))),
    onSuccess: sync,
  })
  const setQty = useMutation({
    mutationFn: (v: { nftId: string; editionId: string; quantity: number }) =>
      uid ? api.setCartQty(v.nftId, v.editionId, v.quantity) : Promise.resolve(guestSetQty(v.nftId, v.editionId, v.quantity)),
    onSuccess: sync,
  })
  const remove = useMutation({
    mutationFn: (v: { nftId: string; editionId: string }) =>
      uid ? api.removeCartItem(v.nftId, v.editionId) : Promise.resolve(guestRemove(v.nftId, v.editionId)),
    onSuccess: sync,
  })
  const applyCoupon = useMutation({
    mutationFn: async (raw: string) => {
      const code = raw.trim().toUpperCase()
      if (uid) return api.applyCoupon(code)
      const q = await api.quote(guestCartStore.get().items, code)
      const bad = q.issues.find((i) => i.code === 'COUPON_INVALID' || i.code === 'COUPON_EXPIRED')
      if (bad) throw new ApiError(422, { code: 'VALIDATION_ERROR', message: bad.message, fieldErrors: { code: bad.message } })
      return guestSetCoupon(code)
    },
    onSuccess: sync,
  })
  const removeCoupon = useMutation({
    mutationFn: () => (uid ? api.removeCoupon() : Promise.resolve(guestSetCoupon(null))),
    onSuccess: sync,
  })

  const count = cart.items.reduce((n, i) => n + i.quantity, 0)
  return { uid, cart, count, isLoading: !!uid && query.isLoading, isError: !!uid && query.isError, refetch: query.refetch, add, setQty, remove, applyCoupon, removeCoupon }
}

export function useQuote(cart: Cart, uid: string | null) {
  return useQuery({
    queryKey: ['quote', uid ?? 'guest', JSON.stringify(cart.items), cart.couponCode],
    queryFn: ({ signal }) => api.quote(cart.items, cart.couponCode, signal),
    enabled: cart.items.length > 0,
    placeholderData: keepPreviousData,
  })
}
