export type Stats = { speed: number; accel: number; brake: number; seats: number; class: number }

export type Vehicle = {
  model: string
  label: string
  brand?: string
  category: string
  price: number
  tag?: string
  image?: string
  once: boolean
  stock?: number
  left?: number
  owned: number
  stats?: Stats
}

export type Category = { id: string; label: string }

export type HistoryRow = {
  amount: number
  balance: number
  action: 'buy' | 'admin' | 'topup' | 'refund' | 'script' | 'remove' | 'add'
  detail?: string
  plate?: string
  label?: string
  t: number
}

/** Lua → UI `open` */
export type OpenData = {
  balance: number
  spent: number
  vehicles: Vehicle[]
  categories: Category[]
  history: HistoryRow[]
  locale?: 'de' | 'en'
  serverName?: string
  logo?: string
  accent?: string
  sounds?: boolean
  imageUrl?: string
}

/** UI → Lua `buy` answer */
export type BuyResult = { ok: boolean; error?: string; balance?: number; plate?: string; label?: string }
