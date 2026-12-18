import { useEffect, useRef } from 'react'
import { mockNui } from '../mock'

declare global { interface Window { GetParentResourceName?: () => string } }

export const isBrowser = !window.GetParentResourceName
const resource = () => (window.GetParentResourceName ? window.GetParentResourceName() : 'pendura_coins')

export async function fetchNui<T = unknown>(event: string, data?: unknown): Promise<T> {
  if (isBrowser) return mockNui(event, data ?? {}) as Promise<T>
  const res = await fetch(`https://${resource()}/${event}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify(data ?? {}),
  })
  return res.json().catch(() => ({}) as T)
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

export function debugData<T>(events: NuiMessage<T>[], delay = 300) {
  if (!isBrowser) return
  for (const ev of events) setTimeout(() => window.postMessage(ev, '*'), delay)
}
