import { Avatar } from '../../components/Avatar'
import { u } from '../../lib/format'
import { useEffect, useState } from 'react'
import { req } from '../../lib/nui'
import { t } from '../../lib/i18n'
import { Icon } from '../../components/Icon'
import { Empty, Loading, useFeedback } from '../../components/Feedback'
import { useAdmin } from '../context'
import { Search } from './shared'
import type { Faction } from '../../types'

export function Factions() {
  const { has } = useAdmin()
  const fb = useFeedback()
  const [list, setList] = useState<Faction[] | null>(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<string | null>(null)
  useEffect(() => { req<Faction[]>('factions').then(setList).catch((e) => setErr(e.message)) }, [])
  if (err) return <Empty text={err} icon="alert" />
  if (!list) return <Loading />
  const ql = q.toLowerCase()
  const shown = list.filter((f) => !ql || f.label.toLowerCase().includes(ql) || f.name.includes(ql))
  const f = list.find((x) => x.name === sel)
  return (
    <>
      <div className="toolbar"><Search value={q} onChange={setQ} placeholder={t('search_factions')} /></div>
      <div className="fac-grid">
        {shown.length ? shown.map((x) => (
          <button key={x.name} className={'card fac' + (x.name === sel ? ' sel' : '')} onClick={() => setSel(x.name)} style={{ textAlign: 'left' }}>
            <span className="cnt">{x.online.length}</span><b>{x.label}</b><small>{x.name}, {t('n_grades', { n: x.grades })}</small>
          </button>
        )) : <Empty text={t('no_factions')} icon="flag" />}
      </div>
      {f && (
        <div className="card" style={{ marginTop: u(18) }}>
          <div className="card-h"><h3>{f.label}</h3><small>{t('n_online', { n: f.online.length })}</small></div>
          {f.online.length ? f.online.map((m) => (
            <div className="tr" key={m.id} style={{ gridTemplateColumns: `${u(52)} 1fr 1fr ${u(90)} ${u(110)}` }}>
              <span className="idb">{m.id}</span>
              <div className="who"><Avatar src={m.avatar} name={m.name} /><div className="name"><b>{m.name}</b><small>{m.char}</small></div></div>
              <span>{m.grade}</span>
              <span>{m.duty && <span className="pill ok">{t('duty')}</span>}</span>
              {has('teleport') ? <button className="btn sm" onClick={() => req('goto', { id: m.id }).then(() => fb.toast(t('done'), 'ok')).catch(fb.fail)}><Icon name="goto" />{t('a_goto')}</button> : <span />}
            </div>
          )) : <Empty text={t('nobody_online')} icon="users" />}
        </div>
      )}
    </>
  )
}
