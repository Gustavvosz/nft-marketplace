import type { Cart, Nft, Order, User, Wallet } from '@/api/types'
import { hashPassword } from './crypto'
import { SEED_USERS, SEED_WALLETS, buildNfts } from './fixtures'

export interface DbUser extends User { passwordHash: string }
export interface Session { token: string; userId: string; expiresAt: string }
export interface IdempotencyRecord { fingerprint: string; orderId: string }

export interface Db {
  scenario: string
  nfts: Nft[]
  users: DbUser[]
  sessions: Session[]
  favorites: Record<string, string[]>
  carts: Record<string, Cart> // por userId
  wallets: Record<string, Wallet[]> // por userId
  orders: Order[]
  orderOwners: Record<string, string>
  firedFlags: Record<string, boolean>
  idempotency: Record<string, IdempotencyRecord> // `${userId}:${key}`
  seq: number
}

const KEY = 'kurio-mock-db-v1'
let cache: Db | null = null

async function seed(scenario: string): Promise<Db> {
  const users: DbUser[] = []
  for (const u of SEED_USERS) {
    const { password, ...rest } = u
    users.push({ ...rest, passwordHash: await hashPassword(password) })
  }
  return {
    scenario,
    nfts: buildNfts(),
    users,
    sessions: [],
    favorites: {},
    carts: {},
    wallets: structuredClone(SEED_WALLETS),
    orders: [],
    orderOwners: {},
    firedFlags: {},
    idempotency: {},
    seq: 1,
  }
}

export function persist() {
  if (!cache) return
  try { localStorage.setItem(KEY, JSON.stringify(cache)) } catch { /* sem storage */ }
}

export async function resetDb(scenario = 'default'): Promise<Db> {
  cache = await seed(scenario)
  persist()
  return cache
}

export async function getDb(): Promise<Db> {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) cache = JSON.parse(raw) as Db
    if (cache) {
      cache.orderOwners ??= {}
      cache.firedFlags ??= {}
    }
  } catch { /* ignora */ }
  return cache ?? resetDb()
}

export function nextId(db: Db, prefix: string): string {
  db.seq += 1
  return `${prefix}-${db.seq}`
}

// Outra aba alterou o banco: invalida o cache local.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === KEY) cache = null })
}
