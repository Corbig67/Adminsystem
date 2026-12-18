import { useEffect, useState } from 'react'
import { req } from '../../lib/nui'
import { t } from '../../lib/i18n'
import { cleanText, date, u } from '../../lib/format'
import { Empty, Loading, useFeedback } from '../../components/Feedback'
import { Search } from './shared'
import type { LogRow } from '../../types'

const CATS = ['', 'Aduty', 'Noclip', 'Bans', 'Warns', 'Kicks', 'Teleport', 'Revive', 'Money', 'Weapons', 'Jobs', 'Groups', 'Tickets', 'Refunds', 'Whitelist', 'Announce', 'Server', 'Resources', 'Console', 'Security']
export function Logs() {
  const fb = useFeedback()
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [rows, setRows] = useState<LogRow[] | null>(null)
  useEffect(() => { setRows(null); req<LogRow[]>('logs', { category: cat }).then(setRows).catch(fb.fail) }, [cat])
  const ql = q.toLowerCase()
  const shown = (rows || []).filter((l) => !ql || `${l.text}${l.admin}${l.target}`.toLowerCase().includes(ql))
  return (
    <>
      <div className="toolbar">
        <select className="select" style={{ width: u(220) }} value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t('category')}>
          {CATS.map((c) => <option key={c} value={c}>{c || t('all_categories')}</option>)}
        </select>
        <Search value={q} onChange={setQ} placeholder={t('search')} />
      </div>
      <div className="card logs">
        <div className="tr head-row"><span>{t('time')}</span><span>{t('category')}</span><span>Admin</span><span>{t('text')}</span></div>
        {!rows ? <Loading /> : shown.length ? shown.map((l) => (
          <div className="tr" key={l.id}>
            <span className="muted">{date(l.created)}</span><span><span className="pill acc">{l.category}</span></span>
            <span>{l.admin || '–'}</span><span style={{ whiteSpace: 'pre-line' }}>{cleanText(l.text)}</span>
          </div>
        )) : <Empty text={t('no_logs')} icon="log" />}
      </div>
    </>
  )
}
