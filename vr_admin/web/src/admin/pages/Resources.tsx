import { u } from '../../lib/format'
import { useEffect, useState } from 'react'
import { req } from '../../lib/nui'
import { t } from '../../lib/i18n'
import { Icon } from '../../components/Icon'
import { Empty, Loading, useFeedback } from '../../components/Feedback'
import { Search } from './shared'
import type { Resource } from '../../types'

export function Resources() {
  const fb = useFeedback()
  const [list, setList] = useState<Resource[] | null>(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  useEffect(() => { req<Resource[]>('resources').then(setList).catch((e) => setErr(e.message)) }, [])
  if (err) return <Empty text={err} icon="alert" />
  if (!list) return <Loading />
  const act = (r: Resource, action: string) => {
    setBusy(r.name)
    req<{ state: string }>('resource', { name: r.name, action })
      .then((x) => { setList(list.map((y) => (y.name === r.name ? { ...y, state: x.state } : y))); fb.toast(`${t('done')}: ${r.name}`, 'ok') })
      .catch(fb.fail).finally(() => setBusy(null))
  }
  const ql = q.toLowerCase()
  const rows = list.filter((r) => !ql || r.name.toLowerCase().includes(ql))
  return (
    <>
      <div className="toolbar"><Search value={q} onChange={setQ} placeholder={t('search_resources')} />
        <span className="pill acc">{t('n_started', { n: list.filter((r) => r.state === 'started').length, total: list.length })}</span></div>
      <div className="card res">
        <div className="tr head-row"><span>{t('col_name')}</span><span>Status</span><span>{t('author')}</span><span /></div>
        {rows.length ? rows.map((r) => {
          const started = r.state === 'started'
          return (
            <div className="tr" key={r.name}>
              <div className="name"><b style={{ display: 'flex', gap: u(6), alignItems: 'center' }}>{r.protected && <Icon name="lock" className="muted" />}{r.name}</b><small>{r.version}</small></div>
              <span className={'pill ' + (started ? 'ok' : r.state === 'stopped' ? '' : 'warn')}>{r.state}</span>
              <span className="muted">{r.author}</span>
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                {started ? (
                  <>
                    <button className="btn sm" disabled={r.protected || busy === r.name} onClick={() => act(r, 'restart')}><Icon name="refresh" />{t('restart_short')}</button>
                    <button className="btn sm bad" disabled={r.protected || busy === r.name} onClick={() => act(r, 'stop')}><Icon name="stop" />{t('stop')}</button>
                  </>
                ) : <button className="btn sm ok" disabled={busy === r.name} onClick={() => act(r, 'start')}><Icon name="play" />{t('start')}</button>}
              </div>
            </div>
          )
        }) : <Empty text={t('nothing_found')} icon="box" />}
      </div>
    </>
  )
}
