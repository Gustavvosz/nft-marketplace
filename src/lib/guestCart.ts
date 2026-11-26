import type { Cart, CartItem } from '@/api/types'
import { createStore, useStore } from './store'

const KEY = 'kurio-guest-cart'
const EMPTY: Cart = { items: [], couponCode: null, version: 0 }

function load(): Cart {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Cart
  } catch { /* ignora */ }
  return EMPTY
}
export const guestCartStore = createStore<Cart>(load())
guestCartStore.subscribe(() => {
  try { localStorage.setItem(KEY, JSON.stringify(guestCartStore.get())) } catch { /* ignora */ }
})
export const useGuestCart = () => useStore(guestCartStore)
export const getGuestCart = () => guestCartStore.get()

function commit(items: CartItem[], couponCode: string | null): Cart {
  const next: Cart = { items, couponCode, version: guestCartStore.get().version + 1 }
  guestCartStore.set(next)
  return next
}
export function guestAdd(item: CartItem): Cart {
  const c = guestCartStore.get()
  const found = c.items.find((i) => i.nftId === item.nftId && i.editionId === item.editionId)
  const items = found
    ? c.items.map((i) => (i === found ? { ...i, quantity: i.quantity + item.quantity } : i))
    : [...c.items, item]
  return commit(items, c.couponCode)
}
export function guestSetQty(nftId: string, editionId: string, quantity: number): Cart {
  const c = guestCartStore.get()
  return commit(c.items.map((i) => (i.nftId === nftId && i.editionId === editionId ? { ...i, quantity } : i)), c.couponCode)
}
export function guestRemove(nftId: string, editionId: string): Cart {
  const c = guestCartStore.get()
  return commit(c.items.filter((i) => !(i.nftId === nftId && i.editionId === editionId)), c.couponCode)
}
export function guestSetCoupon(code: string | null): Cart {
  const c = guestCartStore.get()
  return commit(c.items, code)
}
export function clearGuestCart() {
  guestCartStore.set({ ...EMPTY })
}
