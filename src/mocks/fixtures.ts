import type { Category, Network, Nft, Wallet } from '@/api/types'

export const IMAGES = {
  emerald: `${import.meta.env.BASE_URL}images/emerald-ape.png`,
  sage: `${import.meta.env.BASE_URL}images/sage-nomad.png`,
  ivory: `${import.meta.env.BASE_URL}images/ivory-baron.png`,
  golden: `${import.meta.env.BASE_URL}images/golden-beat.png`,
}

/** Credenciais ficticias (documentar no README). */
export const SEED_USERS = [
  { id: 'u1', username: 'ana', displayName: 'Ana Souza', email: 'ana@kurio.dev', password: 'Kurio@123', ensName: 'ana', walletNickname: 'Principal', avatarUrl: null },
  { id: 'u2', username: 'bruno', displayName: 'Bruno Lima', email: 'bruno@kurio.dev', password: 'Kurio@456', ensName: 'bruno', walletNickname: 'Reserva', avatarUrl: null },
] as const

export const SEED_WALLETS: Record<string, Wallet[]> = {
  u1: [
    { id: 'w1', role: 'primary', nickname: 'Principal', displayName: 'Ana Souza', profileName: 'ana', network: 'ethereum', address: '0xA91F00000000000000000000000000000000E82C', type: 'metamask', ensName: 'ana.eth', referralCode: 'KURIO10', email: 'ana@kurio.dev' },
    { id: 'w2', role: 'secondary', nickname: 'Reserva', displayName: 'Ana Souza', profileName: 'ana', network: 'polygon', address: 'nova.kurio.eth', type: 'coinbase', ensName: 'nova.kurio.eth', referralCode: 'KURIO10', email: 'ana@kurio.dev' },
  ],
  u2: [
    { id: 'w3', role: 'primary', nickname: 'Principal', displayName: 'Bruno Lima', profileName: 'bruno', network: 'ethereum', address: '0xB77C00000000000000000000000000000000D41A', type: 'walletconnect', ensName: 'bruno.eth', referralCode: 'KURIO10', email: 'bruno@kurio.dev' },
  ],
}

export const COUPONS: Record<string, { type: 'percent' | 'fixed'; value: string; expired?: boolean }> = {
  KURIO10: { type: 'percent', value: '10' },
  GENESIS: { type: 'fixed', value: '0.50' },
  VELHO: { type: 'percent', value: '20', expired: true },
}

export const NETWORK_FEE_ETH = '0.016'

function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CATEGORIES: Category[] = ['arte-digital','fotografia','musica','arte-3d','colecionaveis','generativa','jogos','assinaturas','utilidade']
const NETWORKS: Network[] = ['ethereum','polygon','solana']

interface Base { name: string; token: number; price: string; old?: string; rare?: boolean; img: string; stock: number }
const BASE: Base[] = [
  { name: 'Emerald Ape', token: 42, price: '1.19', img: IMAGES.emerald, stock: 50 },
  { name: 'Sage Nomad', token: 9, price: '1.69', img: IMAGES.sage, stock: 50 },
  { name: 'Neon Vessel', token: 552, price: '1.99', old: '2.29', rare: true, img: IMAGES.emerald, stock: 20 },
  { name: 'Cosmic Bloom', token: 118, price: '1.29', img: IMAGES.sage, stock: 50 },
  { name: 'Violet Nomad', token: 314, price: '1.39', img: IMAGES.sage, stock: 50 },
  { name: 'Ivory Baron', token: 88, price: '1.79', img: IMAGES.ivory, stock: 50 },
  { name: 'Golden Beat', token: 207, price: '0.99', img: IMAGES.golden, stock: 50 },
  { name: 'Golden Frequency', token: 71, price: '0.59', img: IMAGES.golden, stock: 50 },
  { name: 'Golden Signal', token: 160, price: '0.39', img: IMAGES.golden, stock: 50 },
]
const WORDS_A = ['Amber','Lunar','Onyx','Solar','Velvet','Coral','Cedar','Opal','Rustic','Pixel']
const WORDS_B = ['Ape','Nomad','Baron','Beat','Bloom','Signal','Vessel','Echo','Muse','Drift']
const IMG_LIST = Object.values(IMAGES)

export function buildNfts(): Nft[] {
  const rng = mulberry32(20260729)
  const out: Nft[] = []
  const total = 36
  for (let i = 0; i < total; i++) {
    const base = BASE[i]
    const token = base ? base.token : Math.floor(rng() * 900) + 100
    const name = base ? base.name : `${WORDS_A[Math.floor(rng() * 10)]} ${WORDS_B[Math.floor(rng() * 10)]}`
    const price = base ? base.price : (0.1 + rng() * 4.9).toFixed(2)
    const stock = base ? base.stock : 5 + Math.floor(rng() * 45)
    const image = base ? base.img : IMG_LIST[Math.floor(rng() * IMG_LIST.length)]
    const rare = base ? !!base.rare : rng() > 0.85
    const tokenId = `#${String(token).padStart(4, '0')}`
    out.push({
      id: `nft-${i + 1}`,
      tokenId,
      name: `${name} ${tokenId}`,
      collection: 'Kurio Apes',
      description: 'Um colecionavel digital finalizado a mao da colecao Kurio Editions, verificado na Ethereum, com arte desbloqueavel e acesso para colecionadores.',
      priceEth: price,
      originalPriceEth: base?.old,
      images: [image, image, image, image],
      category: CATEGORIES[i % CATEGORIES.length],
      network: NETWORKS[i % NETWORKS.length],
      rare,
      rating: Math.round((4 + rng()) * 10) / 10,
      ratingCount: 5 + Math.floor(rng() * 40),
      attributes: rare ? ['Oculos', 'Esmeralda', 'Raro'] : ['Oculos', 'Esmeralda'],
      editions: [
        { id: 'ed-1-1', label: '1/1', available: i % 7 === 0 ? 0 : 1 },
        { id: 'ed-1-10', label: '1/10', available: Math.min(10, stock) },
        { id: 'ed-1-50', label: '1/50', available: stock },
        { id: 'ed-open', label: 'ABERTA', available: 999 },
      ],
      version: 1,
      listedAt: new Date(Date.UTC(2026, 6, 29) - i * 3_600_000).toISOString(),
    })
  }
  return out
}
