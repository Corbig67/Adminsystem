import { createContext, useContext } from 'react'
import type { Me, OpenData, PlayerRow } from '../types'

export type PageName = 'dashboard' | 'players' | 'tickets' | 'factions' | 'bans' | 'whitelist' | 'teamchat' | 'server' | 'resources' | 'console' | 'logs'

export type AdminState = {
  data: OpenData
  me: Me
  setMe: (m: Me) => void
  players: PlayerRow[]
  setPlayers: (l: PlayerRow[]) => void
  has: (perm: string) => boolean
  go: (p: PageName) => void
  setBadge: (p: PageName, n: number | string) => void
}
export const AdminCtx = createContext<AdminState>(null as unknown as AdminState)
export const useAdmin = () => useContext(AdminCtx)

export function hasPerm(me: Me | null, perm: string) {
  const p = me?.perms ?? []
  return perm.split('|').some((x) => p.includes('*') || p.includes(x))
}
