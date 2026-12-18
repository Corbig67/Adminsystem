import { Avatar } from '../components/Avatar'
import { useState } from 'react'
import { useNuiEvent } from '../lib/nui'
import { t } from '../lib/i18n'
import { addTeamMsg } from '../lib/teamchat'
import type { TeamMsg } from '../types'

/** Team chat lines in game (no focus), fade out after 10 s */
export function TeamFeed() {
  const [lines, setLines] = useState<(TeamMsg & { key: number; out?: boolean })[]>([])
  useNuiEvent<TeamMsg>('teamchat', (m) => {
    addTeamMsg(m)
    const key = Date.now() + Math.random()
    setLines((l) => [...l.slice(-5), { ...m, key }])
    setTimeout(() => setLines((l) => l.map((x) => (x.key === key ? { ...x, out: true } : x))), 10000)
    setTimeout(() => setLines((l) => l.filter((x) => x.key !== key)), 10600)
  })
  return (
    <div className="tc-feed" aria-live="polite">
      {lines.map((m) => (
        <div key={m.key} className={'tc-line' + (m.out ? ' out' : '')} style={{ borderLeftColor: m.color || 'var(--accent)' }}>
          <Avatar src={m.avatar} name={m.name} size="xs" /><span className="tag" style={{ color: m.color || 'var(--accent)' }}>{t('teamchat')}, {m.rank}</span><b>{m.name}:</b> {m.msg}
        </div>
      ))}
    </div>
  )
}
