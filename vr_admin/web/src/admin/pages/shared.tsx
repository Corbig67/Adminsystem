import { Icon } from '../../components/Icon'
import { ago, cleanText } from '../../lib/format'
import type { FeedEntry, PlayerRow } from '../../types'

export const CAT_ICON: Record<string, string> = {
  Bans: 'ban', Warns: 'alert', Kicks: 'boot', Teleport: 'goto', Revive: 'heart', Money: 'cash', Weapons: 'gun', Jobs: 'brief',
  Tickets: 'ticket', Refunds: 'refund', Aduty: 'shield', Noclip: 'noclip', Console: 'terminal', Server: 'server', Resources: 'box',
  Announce: 'megaphone', Whitelist: 'list', Groups: 'crown', Security: 'lock',
}

export function FeedItem({ f }: { f: FeedEntry }) {
  return (
    <div className="feed-item">
      <span className="ic"><Icon name={CAT_ICON[f.category] || 'info'} /></span>
      <div style={{ minWidth: 0, flex: 1 }}><b>{f.title}</b><p>{cleanText(f.text)}</p></div>
      <time>{ago(f.time)}</time>
    </div>
  )
}

export function Rank({ p }: { p: Pick<PlayerRow, 'groupLabel' | 'groupColor' | 'group'> }) {
  return p.groupLabel
    ? <span className="rank" style={{ color: p.groupColor || 'var(--accent)' }}>{p.groupLabel}</span>
    : <span className="muted">{p.group || 'user'}</span>
}

export function Search({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="search grow">
      <Icon name="search" />
      <input className="input" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string][] }) {
  return (
    <div className="tabs" role="tablist">
      {items.map(([k, label]) => (
        <button key={k} role="tab" aria-selected={value === k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>{label}</button>
      ))}
    </div>
  )
}
