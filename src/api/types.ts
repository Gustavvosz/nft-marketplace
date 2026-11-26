import type { EthString } from '@/lib/money'

export type Network = 'ethereum' | 'polygon' | 'solana'
export type WalletType = 'metamask' | 'walletconnect' | 'coinbase'
export type Category =
  | 'arte-digital' | 'fotografia' | 'musica' | 'arte-3d' | 'colecionaveis'
  | 'generativa' | 'jogos' | 'assinaturas' | 'utilidade'
export type NftTab = 'all' | 'new' | 'trending'
export type NftSort = 'recent' | 'price-asc' | 'price-desc' | 'name'

export interface Edition {
  id: string
  label: string // "1/1", "1/10", "1/50", "ABERTA"
  available: number
}

export interface Nft {
  id: string
  tokenId: string // "#0042"
  name: string
  collection: string
  description: string
  priceEth: EthString
  originalPriceEth?: EthString
  images: string[]
  category: Category
  network: Network
  rare: boolean
  rating: number
  ratingCount: number
  attributes: string[]
  editions: Edition[]
  version: number // incrementa a cada alteracao (eventos socket)
  listedAt: string
}

export interface NftListParams {
  q?: string
  tab?: NftTab
  category?: Category[]
  network?: Network[]
  minPrice?: EthString
  maxPrice?: EthString
  sort?: NftSort
  page?: number
  pageSize?: number
}

export interface Paginated<T> {
  items: T[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  facets: { category: Record<string, number>; network: Record<string, number> }
}

export interface User {
  id: string
  username: string
  displayName: string
  email: string
  ensName: string
  walletNickname: string
  avatarUrl: string | null
}

export interface AuthResponse {
  user: User
  accessToken: string
  expiresAt: string
}

export interface RegisterInput {
  username: string
  email: string
  password: string
  confirmPassword: string
}
export interface LoginInput { email: string; password: string }

export interface ProfileUpdateInput {
  displayName: string
  username: string
  email: string
  ensName: string
  walletNickname: string
  avatarUrl?: string | null
}
export interface PasswordChangeInput {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export interface CartItem {
  nftId: string
  editionId: string
  quantity: number
}
export interface Cart {
  items: CartItem[]
  couponCode: string | null
  version: number
}

export type QuoteIssueCode =
  | 'PRICE_CHANGED' | 'OUT_OF_STOCK' | 'QUANTITY_EXCEEDED'
  | 'COUPON_INVALID' | 'COUPON_EXPIRED' | 'NFT_REMOVED'

export interface QuoteIssue {
  code: QuoteIssueCode
  nftId?: string
  message: string
}
export interface QuoteLine {
  nftId: string
  editionId: string
  name: string
  tokenId: string
  image: string
  quantity: number
  maxQuantity: number
  unitPriceEth: EthString
  lineTotalEth: EthString
}
export interface Quote {
  quoteId: string
  version: number
  lines: QuoteLine[]
  couponCode: string | null
  subtotalEth: EthString
  discountEth: EthString
  networkFeeEth: EthString
  totalEth: EthString
  issues: QuoteIssue[]
  valid: boolean
}

export interface Wallet {
  id: string
  role: 'primary' | 'secondary'
  nickname: string
  displayName: string
  profileName: string
  network: Network
  address: string
  type: WalletType
  ensName: string
  referralCode: string
  email: string
}
export type WalletInput = Omit<Wallet, 'id' | 'role'>

export type OrderStatus = 'pending' | 'confirmed' | 'declined'
export interface OrderLine {
  nftId: string
  editionId: string
  name: string
  tokenId: string
  image: string
  quantity: number
  unitPriceEth: EthString
  lineTotalEth: EthString
}
export interface Order {
  id: string
  status: OrderStatus
  version: number
  txHash: string | null
  createdAt: string
  updatedAt: string
  walletType: WalletType
  network: Network
  lines: OrderLine[]
  subtotalEth: EthString
  discountEth: EthString
  networkFeeEth: EthString
  totalEth: EthString
  declineReason?: string
}
export interface CreateOrderInput {
  quoteId: string
  walletId: string
  walletType: WalletType
  network: Network
  note?: string
}

/** Eventos Socket.IO */
export interface NftUpdatedEvent {
  eventId: string
  resource: 'nft'
  resourceId: string
  version: number
  priceEth: EthString
  originalPriceEth?: EthString
  editions: Edition[]
}
export interface OrderUpdatedEvent {
  eventId: string
  resource: 'order'
  resourceId: string
  userId: string
  version: number
  status: OrderStatus
  txHash: string | null
  declineReason?: string
}
