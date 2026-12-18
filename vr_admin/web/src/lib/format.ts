import { getLocale, t } from './i18n'

const pad = (n: number) => (n < 10 ? '0' : '') + n
export const toDate = (v?: number | null) => (v == null ? null : new Date(v < 1e12 ? v * 1000 : v))
export function date(v?: number | null) {
  const d = toDate(v)
  return d ? `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}` : '–'
}
export function time(v?: number | null) { const d = toDate(v); return d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '' }
export function ago(v?: number | null) {
  const d = toDate(v)
  if (!d) return '–'
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000)
  if (s < 60) return t('ago_now')
  if (s < 3600) return t('ago_min', { n: Math.floor(s / 60) })
  if (s < 86400) return t('ago_hour', { n: Math.floor(s / 3600) })
  const days = Math.floor(s / 86400)
  return t(days === 1 ? 'ago_day' : 'ago_days', { n: days })
}
export const money = (n?: number) => Number(n || 0).toLocaleString(getLocale() === 'en' ? 'en-US' : 'de-DE') + ' $'
export const initial = (s?: string) => String(s || '?').trim().slice(0, 1).toUpperCase()
export const pingClass = (p: number) => (p < 80 ? 'ping-good' : p < 160 ? 'ping-mid' : 'ping-bad')
export const cleanText = (s?: string) => String(s || '').replace(/\*\*/g, '').replace(/<@\d+>/g, '').replace(/`/g, '')

/** px at 1080p → scales with the screen like the CSS (for inline styles) */
export const u = (n: number) => `calc(var(--u) * ${n})`
