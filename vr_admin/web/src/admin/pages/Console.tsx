import { useEffect, useRef, useState } from 'react'
import { req, useNuiEvent } from '../../lib/nui'
import { t } from '../../lib/i18n'
import { cleanText, time, u } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { Empty } from '../../components/Feedback'
import { Tabs } from './shared'
import type { ConsoleLine, FeedEntry, Push } from '../../types'

const MAX = 600
export function Console() {
  const [tab, setTab] = useState<'actions' | 'console'>('console')
  const [lines, setLines] = useState<ConsoleLine[]>([])
  const [feed, setFeed] = useState<FeedEntry[]>([])
  const [err, setErr] = useState('')
  const [cmd, setCmd] = useState('')
  const [auto, setAuto] = useState(true)
  const hist = useRef<string[]>([])
  const hpos = useRef(-1)
  const term = useRef<HTMLDivElement>(null)

  useEffect(() => { req<{ lines: ConsoleLine[]; feed: FeedEntry[] }>('console').then((d) => { setLines(d.lines || []); setFeed(d.feed || []) }).catch((e) => setErr(e.message)) }, [])
  useNuiEvent<Push>('push', (p) => {
    if (p.channel === 'console' && p.kind === 'lines') setLines((l) => [...l, ...(p.data as ConsoleLine[])].slice(-MAX))
    if (p.channel === 'logs' && p.kind === 'feed') setFeed((f) => [p.data as FeedEntry, ...f].slice(0, 200))
  })
  useEffect(() => { if (auto && term.current) term.current.scrollTop = term.current.scrollHeight }, [lines, tab, auto])

  const run = () => {
    const c = cmd.trim(); if (!c) return
    hist.current.unshift(c); hpos.current = -1; setCmd('')
    setLines((l) => [...l, { c: '>', m: c, cls: 'cmd' }])
    req('exec', { command: c }).catch((e) => setLines((l) => [...l, { c: '!', m: e.message, cls: 'err' }]))
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') return run()
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      hpos.current = Math.max(-1, Math.min(hist.current.length - 1, hpos.current + (e.key === 'ArrowUp' ? 1 : -1)))
      setCmd(hpos.current >= 0 ? hist.current[hpos.current] : '')
    }
  }

  return (
    <div className="console">
      <div className="toolbar">
        <Tabs value={tab} onChange={setTab} items={[['actions', t('tab_actions')], ['console', t('tab_console')]]} />
        <span className="sp" />
        <label className="row muted" style={{ gap: u(8), fontSize: u(12.5) }}>
          <button className={'toggle' + (auto ? ' on' : '')} role="switch" aria-checked={auto} onClick={() => setAuto(!auto)} />{t('autoscroll')}
        </label>
      </div>
      <div className="term" ref={term}>
        {err ? <div className="err">{err}</div> : tab === 'console'
          ? lines.map((l, i) => <div key={i} className={l.cls}><span className="ch">{l.c}</span>{String(l.m || '').replace(/\^\d/g, '').replace(/\n$/, '')}</div>)
          : feed.length ? feed.map((f, i) => <div key={i}><span className="ch">[{time(f.time)}]</span><b>{f.category}</b>: {f.title}. {cleanText(f.text).replace(/\n/g, ', ')}</div>)
            : <Empty text={t('no_actions')} />}
      </div>
      {tab === 'console' && (
        <div className="term-in">
          <input className="input" placeholder={t('console_placeholder')} spellCheck={false} autoComplete="off" value={cmd} onChange={(e) => setCmd(e.target.value)} onKeyDown={onKey} />
          <button className="btn primary" onClick={run}><Icon name="play" />{t('run')}</button>
        </div>
      )}
    </div>
  )
}
