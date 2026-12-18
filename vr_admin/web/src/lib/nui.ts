import { useEffect, useRef } from 'react'
import { mockNui } from '../mock'

declare global { interface Window { GetParentResourceName?: () => string } }

export const isBrowser = !window.GetParentResourceName
const resource = () => (window.GetParentResourceName ? window.GetParentResourceName() : 'vr_admin')

/** Raw callback to Lua (RegisterNUICallback). In the browser the mock answers. */
export async function fetchNui<T = unknown>(event: string, data?: unknown): Promise<T> {
  if (isBrowser) return mockNui(event, data ?? {}) as T
  const res = await fetch(`https://${resource()}/${event}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify(data ?? {}),
  })
  return res.json().catch(() => ({}) as T)
}

type Reply<T> = { ok: boolean; data?: T; error?: string }

/** Menu request → server (vr_admin:req). Rejects with Error(text) when the server says no. */
export async function req<T = unknown>(name: string, data?: unknown): Promise<T> {
  const r = await fetchNui<Reply<T>>('req', { name, data: data ?? {} })
  if (!r || r.ok === false) throw new Error(r?.error || 'Error')
  return r.data as T
}

/** Player ticket request → server (vr_admin:ticket). */
export async function ticketReq<T = unknown>(name: string, data?: unknown): Promise<T> {
  const r = await fetchNui<Reply<T>>('ticket', { name, data: data ?? {} })
  if (!r || r.ok === false) throw new Error(r?.error || 'Error')
  return r.data as T
}

type NuiMessage<T> = { action: string; data: T }

export function useNuiEvent<T = unknown>(action: string, handler: (data: T) => void) {
  const saved = useRef(handler)
  saved.current = handler
  useEffect(() => {
    const listener = (e: MessageEvent<NuiMessage<T>>) => {
      if (e.data?.action === action) saved.current(e.data.data)
    }
    window.addEventListener('message', listener)
    return () => window.removeEventListener('message', listener)
  }, [action])
}

/** Browser only: simulates Lua messages */
export function debugData<T>(events: NuiMessage<T>[], delay = 300) {
  if (!isBrowser) return
  for (const ev of events) setTimeout(() => window.postMessage(ev, '*'), delay)
}
