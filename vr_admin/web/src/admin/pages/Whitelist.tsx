import { useEffect, useState } from 'react'
import { req, useNuiEvent } from '../../lib/nui'
import { t } from '../../lib/i18n'
import { ago, u } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { Empty, Loading, useAutoFocus, useFeedback } from '../../components/Feedback'
import { useAdmin } from '../context'
import { Tabs } from './shared'
import type { Push, WlEntry } from '../../types'

type Status = WlEntry['status']
export function Whitelist() {
  const { me, setBadge } = useAdmin()
  const fb = useFeedback()
  const [list, setList] = useState<WlEntry[] | null>(null)
  const [f, setF] = useState<Status>('pending')
  const load = () => req<WlEntry[]>('whitelist').then((l) => { setList(l); setBadge('whitelist', l.filter((x) => x.status === 'pending').length) }).catch(fb.fail)
  useEffect(() => { load() }, [])
  useNuiEvent<Push>('push', (p) => { if (p.channel === 'whitelist') load() })
  if (!list) return <Loading />
  const count = (s: Status) => list.filter((x) => x.status === s).length
  const act = (w: WlEntry, a: 'accepted' | 'denied' | 'remove') =>
    (a === 'remove' ? req('wlRemove', { identifier: w.identifier }) : req('wlSet', { identifier: w.identifier, status: a, name: w.name }))
      .then(() => { fb.toast(t('done'), 'ok'); load() }).catch(fb.fail)
  const add = () => fb.modal<{ identifier: string; name: string }>({
    title: t('wl_add'), text: t('wl_add_hint'), ok: t('accept'), okClass: 'ok', body: (set) => <AddFields set={set} />,
    validate: (v) => (/^\w+:\w+$/.test((v as { identifier?: string })?.identifier || '') ? null : t('wl_invalid_id')),
  }).then((v) => { if (v) req('wlSet', { identifier: v.identifier, name: v.name || v.identifier, status: 'accepted' }).then(() => { fb.toast(t('done'), 'ok'); load() }).catch(fb.fail) })
  const rows = list.filter((w) => w.status === f)
  return (
    <>
      {!me.whitelist && <div className="restart-bar"><Icon name="info" />{t('wl_disabled_hint')}</div>}
      <div className="toolbar">
        <Tabs value={f} onChange={setF} items={(['pending', 'accepted', 'denied'] as Status[]).map((s) => [s, `${t('wl_' + s)} (${count(s)})`])} />
        <span className="sp" /><button className="btn primary" onClick={add}><Icon name="plus" />{t('wl_add')}</button>
      </div>
      <div className="card wl">
        <div className="tr head-row"><span>{t('col_name')}</span><span>Identifier</span><span>Status</span><span>{t('updated')}</span><span /></div>
        {rows.length ? rows.map((w) => (
          <div className="tr" key={w.identifier}>
            <div className="name"><b>{w.name}</b><small>{w.added_by || ''}</small></div>
            <code className="muted mono" style={{ fontSize: u(12) }}>{w.identifier}</code>
            <span className={'pill ' + (w.status === 'accepted' ? 'ok' : w.status === 'denied' ? 'bad' : 'warn')}>{t('wl_' + w.status)}</span>
            <span className="muted">{ago(w.updated)}</span>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              {w.status !== 'accepted' && <button className="btn sm ok" onClick={() => act(w, 'accepted')}>{t('accept')}</button>}
              {w.status === 'pending' && <button className="btn sm bad" onClick={() => act(w, 'denied')}>{t('deny')}</button>}
              {w.status !== 'pending' && <button className="btn sm" onClick={() => act(w, 'remove')}>{t('remove')}</button>}
            </div>
          </div>
        )) : <Empty text={t('wl_empty')} icon="list" />}
      </div>
    </>
  )
}
function AddFields({ set }: { set: (v: unknown) => void }) {
  const [identifier, setId] = useState('')
  const [name, setName] = useState('')
  const ref = useAutoFocus<HTMLInputElement>()
  useEffect(() => { set({ identifier: identifier.trim(), name: name.trim() }) }, [identifier, name])
  return (
    <>
      <div className="field"><span className="label">Identifier</span><input ref={ref} className="input mono" placeholder="discord:123456789012345678" value={identifier} onChange={(e) => setId(e.target.value)} /></div>
      <div className="field"><span className="label">{t('col_name')}</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
    </>
  )
}
