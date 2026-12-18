import { useEffect, useState } from 'react'
import { req } from '../../lib/nui'
import { t } from '../../lib/i18n'
import { date } from '../../lib/format'
import { Empty, Loading, useFeedback } from '../../components/Feedback'
import { useAdmin } from '../context'
import { Search, Tabs } from './shared'
import type { Ban } from '../../types'

export function Bans() {
  const { has } = useAdmin()
  const fb = useFeedback()
  const [list, setList] = useState<Ban[] | null>(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [f, setF] = useState<'active' | 'all'>('active')
  const load = () => req<Ban[]>('bans').then(setList).catch((e) => setErr(e.message))
  useEffect(() => { load() }, [])
  if (err) return <Empty text={err} icon="alert" />
  if (!list) return <Loading />
  const ql = q.toLowerCase()
  const rows = list.filter((b) => (f === 'all' || b.active) && (!ql || String(b.id) === ql || (b.name || '').toLowerCase().includes(ql) || (b.reason || '').toLowerCase().includes(ql)))
  const unban = (b: Ban) => fb.modal({ title: t('unban'), text: t('unban_q', { id: b.id }), ok: t('unban'), okClass: 'ok' })
    .then((ok) => { if (ok) req('unban', { id: b.id }).then(() => { fb.toast(t('done'), 'ok'); load() }).catch(fb.fail) })
  return (
    <>
      <div className="toolbar"><Search value={q} onChange={setQ} placeholder={t('search_bans')} /><Tabs value={f} onChange={setF} items={[['active', t('active')], ['all', t('all')]]} /></div>
      <div className="card bans">
        <div className="tr head-row"><span>ID</span><span>{t('col_name')}</span><span>{t('reason')}</span><span>Admin</span><span>{t('until')}</span><span /></div>
        {rows.length ? rows.map((b) => (
          <div className="tr" key={b.id}>
            <span className="idb">#{b.id}</span>
            <div className="name"><b>{b.name}</b><small>{date(b.created)}</small></div>
            <span>{b.reason}</span><span>{b.admin}</span>
            <span>{b.expires ? date(b.expires) : <span className="pill bad">{t('permanent')}</span>}</span>
            {b.active && has('unban') ? <button className="btn sm ok" onClick={() => unban(b)}>{t('unban')}</button> : <span className="pill">{b.active ? t('active') : t('expired')}</span>}
          </div>
        )) : <Empty text={t('no_bans')} icon="ban" />}
      </div>
    </>
  )
}
