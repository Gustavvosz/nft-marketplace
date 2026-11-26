import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { api } from '@/api/endpoints'
import type { AuthResponse } from '@/api/types'
import { clearGuestCart, getGuestCart } from '@/lib/guestCart'
import { setSession } from '@/lib/session'

export function useAuthSuccess() {
  const qc = useQueryClient()
  const router = useRouter()
  return async (auth: AuthResponse, redirect?: string) => {
    qc.clear() // troca de usuario: nada do usuario anterior pode permanecer
    setSession(auth)
    const guest = getGuestCart()
    if (guest.items.length) {
      try {
        await api.mergeCart(guest.items)
        if (guest.couponCode) await api.applyCoupon(guest.couponCode).catch(() => undefined)
      } catch { /* mantem o carrinho do usuario */ }
      clearGuestCart()
    }
    router.history.push(redirect && redirect.startsWith('/') ? redirect : '/')
  }
}
