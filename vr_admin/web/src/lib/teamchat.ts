import { useSyncExternalStore } from 'react'
import type { TeamMsg } from '../types'

/* Team chat history (shared by the in-game feed and the menu page) */
let history: TeamMsg[] = []
const subs = new Set<() => void>()
export function addTeamMsg(m: TeamMsg) {
  history = [...history.slice(-99), m]
  subs.forEach((f) => f())
}
export function useTeamHistory() {
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => history)
}
