/* Payloads exactly as server/server.lua and client/client.lua send them. */
export type Me = {
  id: number; name: string; group: string; rank?: string; color?: string; level: number; perms: string[]; avatar?: string | null
  duty: boolean; whitelist: boolean; maintenance: boolean; console: boolean; restart: Restart | null
}
export type Restart = { at: number; reason: string }
export type OpenData = {
  me: Me; locale: string; accent?: string; logo?: string; server: string
  tools: { noclip: boolean; nametags: boolean }; categories: string[]; accounts: string[]
}
export type PlayerRow = {
  id: number; name: string; char?: string; group: string; groupLabel?: string; groupColor?: string; level: number
  job?: string; jobLabel?: string; grade?: string; ping: number; duty: boolean; money: number; bank: number; discord?: string
  avatar?: string | null
}
export type Warn = { id: number; reason: string; admin: string; created: number }
export type PlayerDetail = PlayerRow & {
  identifiers: Record<string, string>; identifier: string; warns: Warn[]
  accounts?: { name: string; label?: string; money: number }[]; health: number; armour: number
}
export type FeedEntry = { category: string; title: string; text: string; time: number; admin?: string; target?: string }
export type Dashboard = {
  players: number; maxPlayers: number; staff: number; duty: number; tickets: number; refunds: number
  bans: number; warnsToday: number; whitelistPending?: number | null; feed: FeedEntry[]; restart: Restart | null
}
export type Job = { name: string; label: string; grades: { grade: number; label: string }[] }
export type Faction = { name: string; label: string; grades: number; online: { id: number; name: string; char?: string; grade: string; duty: boolean; avatar?: string | null }[] }
export type BanSource = 'menu' | 'anticheat' | 'txadmin'
export type Ban = {
  id: number; name: string; reason: string; admin: string; created: number; expires: number | null; active: boolean
  source: BanSource; ref?: string | null; details?: string | null
}
export type WlEntry = { identifier: string; name: string; status: 'pending' | 'accepted' | 'denied'; added_by?: string | null; updated: number }
export type Resource = { name: string; state: string; protected: boolean; version?: string; author?: string }
export type LogRow = { id: number; category: string; admin?: string; target?: string; text: string; created: number }
export type ConsoleLine = { c: string; m: string; t?: number; cls?: string }
export type Refund = { money: number; account: string; items: { name: string; amount: number }[]; weapons?: string }
export type TicketMsg = { author: string; staff: number | boolean; text: string; created: number }
export type Ticket = {
  id: number; identifier?: string; name: string; category: string; text: string; status: 'open' | 'claimed' | 'closed'
  claimedBy?: string | null; refund?: Refund | null; refundStatus: 'none' | 'pending' | 'approved' | 'paid' | 'declined'
  created: number; updated: number; online?: number | null; messages?: TicketMsg[]
}
export type TicketData = { tickets: Ticket[]; locale: string; accent?: string; server: string; categories: string[]; accounts: string[]; prefill?: { category?: string; text?: string } }
export type WarnData = { reason: string; admin: string; count: number; delay: number; locale: string; accent?: string; server: string }
export type TeamMsg = { name: string; id: number; rank: string; color: string; msg: string; time: number; avatar?: string | null }
export type Push = { channel: 'players' | 'logs' | 'console' | 'tickets' | 'whitelist'; kind: string; data: unknown }
