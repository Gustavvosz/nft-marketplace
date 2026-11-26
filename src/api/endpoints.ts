import { http } from './http'
import type {
  AuthResponse, Cart, CartItem, CreateOrderInput, LoginInput, Nft, NftListParams, Order,
  Paginated, PasswordChangeInput, ProfileUpdateInput, Quote, RegisterInput, User, Wallet, WalletInput,
} from './types'

function listParams(p: NftListParams) {
  const out: Record<string, string | number> = {}
  if (p.q) out.q = p.q
  if (p.tab && p.tab !== 'all') out.tab = p.tab
  if (p.category?.length) out.category = p.category.join(',')
  if (p.network?.length) out.network = p.network.join(',')
  if (p.minPrice) out.minPrice = p.minPrice
  if (p.maxPrice) out.maxPrice = p.maxPrice
  if (p.sort && p.sort !== 'recent') out.sort = p.sort
  if (p.page && p.page > 1) out.page = p.page
  if (p.pageSize) out.pageSize = p.pageSize
  return out
}

export const api = {
  register: (b: RegisterInput) => http.post<AuthResponse>('/auth/register', b).then((r) => r.data),
  login: (b: LoginInput) => http.post<AuthResponse>('/auth/login', b).then((r) => r.data),
  session: () => http.get<AuthResponse>('/auth/session').then((r) => r.data),
  logout: () => http.post('/auth/logout').then(() => undefined),

  listNfts: (p: NftListParams, signal?: AbortSignal) =>
    http.get<Paginated<Nft>>('/nfts', { params: listParams(p), signal }).then((r) => r.data),
  getNft: (id: string, signal?: AbortSignal) => http.get<Nft>(`/nfts/${id}`, { signal }).then((r) => r.data),

  favorites: () => http.get<string[]>('/favorites').then((r) => r.data),
  addFavorite: (id: string) => http.put<string[]>(`/favorites/${id}`).then((r) => r.data),
  removeFavorite: (id: string) => http.delete<string[]>(`/favorites/${id}`).then((r) => r.data),

  cart: () => http.get<Cart>('/cart').then((r) => r.data),
  addCartItem: (i: CartItem) => http.post<Cart>('/cart/items', i).then((r) => r.data),
  setCartQty: (nftId: string, editionId: string, quantity: number) =>
    http.patch<Cart>(`/cart/items/${nftId}/${editionId}`, { quantity }).then((r) => r.data),
  removeCartItem: (nftId: string, editionId: string) =>
    http.delete<Cart>(`/cart/items/${nftId}/${editionId}`).then((r) => r.data),
  applyCoupon: (code: string) => http.put<Cart>('/cart/coupon', { code }).then((r) => r.data),
  removeCoupon: () => http.delete<Cart>('/cart/coupon').then((r) => r.data),
  mergeCart: (items: CartItem[]) => http.post<Cart>('/cart/merge', { items }).then((r) => r.data),
  quote: (items: CartItem[], couponCode: string | null, signal?: AbortSignal) =>
    http.post<Quote>('/quote', { items, couponCode }, { signal }).then((r) => r.data),

  createOrder: (input: CreateOrderInput, idempotencyKey: string) =>
    http.post<Order>('/orders', input, { headers: { 'Idempotency-Key': idempotencyKey }, timeout: 6000 }).then((r) => r.data),
  getOrders: (signal?: AbortSignal) => http.get<Order[]>('/orders', { signal }).then((r) => r.data),
  getOrder: (id: string, signal?: AbortSignal) => http.get<Order>(`/orders/${id}`, { signal }).then((r) => r.data),

  profile: () => http.get<User>('/profile').then((r) => r.data),
  updateProfile: (b: ProfileUpdateInput) => http.put<User>('/profile', b).then((r) => r.data),
  changePassword: (b: PasswordChangeInput) => http.put('/profile/password', b).then(() => undefined),

  wallets: () => http.get<Wallet[]>('/wallets').then((r) => r.data),
  createWallet: (b: WalletInput & { role: Wallet['role'] }) => http.post<Wallet>('/wallets', b).then((r) => r.data),
  updateWallet: (id: string, b: WalletInput) => http.put<Wallet>(`/wallets/${id}`, b).then((r) => r.data),
}
