import { Avatar } from '../../components/Avatar'
import { useEffect, useState } from 'react'
import { req } from '../../lib/nui'
import { t } from '../../lib/i18n'
import { date, money, pingClass, u } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { Empty, Loading, useAutoFocus, useFeedback } from '../../components/Feedback'
import { useAdmin } from '../context'
import { Rank, Search, Tabs } from './shared'
import type { Job, PlayerDetail, PlayerRow } from '../../types'

export function Players() {
  const { players, setPlayers } = useAdmin()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<number | null>(null)

  useEffect(() => { req<PlayerRow[]>('players').then(setPlayers).catch(() => {}) }, [])
  // selected player left the server
  useEffect(() => { if (sel && players.length && !players.some((p) => p.id === sel)) setSel(null) }, [players, sel])

  const ql = q.toLowerCase()
  const rows = players.filter((p) => !ql || String(p.id) === ql || [p.name, p.char, p.jobLabel].some((x) => (x || '').toLowerCase().includes(ql)))

  return (
    <>
      <div className="players card">
        <div className="card-b" style={{ paddingBottom: 0 }}>
          <div className="toolbar">
            <Search value={q} onChange={setQ} placeholder={t('search_players')} />
            <span className="pill acc">{t('n_online', { n: players.length })}</span>
          </div>
        </div>
        <div className="tr head-row"><span>ID</span><span>{t('col_name')}</span><span>{t('col_job')}</span><span>{t('col_rank')}</span><span>Ping</span><span>{t('col_duty')}</span></div>
        <div className="list-wrap">
          {rows.length ? rows.map((p) => (
            <div key={p.id} className={'tr click' + (p.id === sel ? ' sel' : '')} onClick={() => setSel(p.id)} role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') setSel(p.id) }}>
              <span className="idb">{p.id}</span>
              <div className="who"><Avatar src={p.avatar} name={p.name} /><div className="name"><b>{p.name}</b><small>{p.char || '–'}</small></div></div>
              <div className="name"><b>{p.jobLabel || '–'}</b><small>{p.grade}</small></div>
              <div><Rank p={p} /></div>
              <span className={pingClass(p.ping)}>{p.ping}</span>
              <span>{p.duty ? <span className="pill ok"><i className="dot" /></span> : <span className="muted">–</span>}</span>
            </div>
          )) : <Empty text={t('no_players')} icon="users" />}
        </div>
      </div>
      <div className="drawer card">{sel ? <Drawer id={sel} key={sel} /> : <Empty text={t('pick_player')} icon="user" />}</div>
    </>
  )
}

/* ------------------------------------------------------------------ detail + actions */
function Drawer({ id }: { id: number }) {
  const { has } = useAdmin()
  const fb = useFeedback()
  const [d, setD] = useState<PlayerDetail | null>(null)
  const load = () => req<PlayerDetail>('player', { id }).then(setD).catch(fb.fail)
  useEffect(() => { load() }, [id])
  if (!d) return <Loading />

  const run = (name: string, data: Record<string, unknown>, msg: string, reload = false) =>
    req(name, { id, ...data }).then(() => { fb.toast(msg, 'ok'); if (reload) load() }).catch(fb.fail)

  const simple = (a: string) => run(a, {}, t('done_' + a, { name: d.name }))
  const actions: { key: string; icon: string; perm: string; bad?: boolean; onClick: () => void }[] = [
    { key: 'goto', icon: 'goto', perm: 'teleport', onClick: () => simple('goto') },
    { key: 'bring', icon: 'bring', perm: 'teleport', onClick: () => simple('bring') },
    { key: 'back', icon: 'back', perm: 'teleport', onClick: () => simple('back') },
    { key: 'revive', icon: 'heart', perm: 'revive', onClick: () => simple('revive') },
    { key: 'heal', icon: 'plus', perm: 'heal', onClick: () => simple('heal') },
    { key: 'freeze', icon: 'snow', perm: 'freeze', onClick: () => req<{ frozen: boolean }>('freeze', { id }).then((r) => fb.toast(t(r.frozen ? 'done_freeze' : 'done_unfreeze', { name: d.name }), 'ok')).catch(fb.fail) },
    { key: 'spectate', icon: 'eye', perm: 'spectate', onClick: () => simple('spectate') },
    { key: 'money', icon: 'cash', perm: 'money', onClick: () => moneyModal() },
    { key: 'weapon', icon: 'gun', perm: 'weapons', onClick: () => weaponModal() },
    { key: 'job', icon: 'brief', perm: 'jobs', onClick: () => jobModal() },
    { key: 'warn', icon: 'alert', perm: 'warn', bad: true, onClick: () => warnModal() },
    { key: 'kick', icon: 'boot', perm: 'kick', bad: true, onClick: () => kickModal() },
    { key: 'ban', icon: 'ban', perm: 'ban', bad: true, onClick: () => banModal() },
  ]

  const kickModal = () => fb.modal<string>({ title: t('a_kick') + ': ' + d.name, ok: t('a_kick'), okClass: 'bad', body: (set) => <ReasonField set={set} /> })
    .then((v) => { if (v !== null) run('kick', { reason: v }, t('done_kick', { name: d.name })) })
  const warnModal = () => fb.modal<string>({ title: t('a_warn') + ': ' + d.name, text: t('warn_hint'), ok: t('a_warn'), okClass: 'warn',
    body: (set) => <ReasonField set={set} area />, validate: (v) => (String(v || '').trim() ? null : t('reason_required')) })
    .then((v) => { if (v) req<{ count: number }>('warn', { id, reason: v }).then((r) => { fb.toast(t('done_warn', { name: d.name, n: r.count }), 'ok'); load() }).catch(fb.fail) })
  const banModal = () => fb.modal<{ reason: string; hours: number }>({ title: t('a_ban') + ': ' + d.name, ok: t('a_ban'), okClass: 'bad',
    body: (set) => <BanFields set={set} />, validate: (v) => ((v as { reason?: string })?.reason?.trim() ? null : t('reason_required')) })
    .then((v) => { if (v) run('ban', v, t('done_ban', { name: d.name })) })
  const moneyModal = () => fb.modal<{ account: string; amount: number; mode: string }>({ title: t('a_money') + ': ' + d.name,
    body: (set) => <MoneyFields set={set} accounts={d.accounts || []} />, validate: (v) => ((v as { amount: number })?.amount > 0 ? null : t('invalid_amount')) })
    .then((v) => { if (v) run('money', v, t('done'), true) })
  const weaponModal = () => fb.modal<{ weapon: string; ammo: number }>({ title: t('a_weapon') + ': ' + d.name, ok: t('give'),
    body: (set) => <WeaponFields set={set} />, validate: (v) => (/^WEAPON_[A-Z0-9_]+$/.test((v as { weapon: string })?.weapon || '') ? null : t('invalid_weapon')) })
    .then((v) => { if (v) run('weapon', v, t('done')) })
  const jobModal = () => req<Job[]>('jobs').then((jobs) => fb.modal<{ job: string; grade: number }>({ title: t('a_job') + ': ' + d.name,
    body: (set) => <JobFields set={set} jobs={jobs} current={d.job} /> })
    .then((v) => { if (v) run('setjob', v, t('done'), true) })).catch(fb.fail)
  const delWarn = (wid: number) => fb.modal({ title: t('delete_warning'), text: t('delete_warning_q'), ok: t('delete'), okClass: 'bad' })
    .then((ok) => { if (ok) req('deleteWarn', { id: wid }).then(load).catch(fb.fail) })

  return (
    <>
      <div className="pd-head">
        <Avatar src={d.avatar} name={d.name} size="lg" />
        <div style={{ minWidth: 0, flex: 1 }}>
          <b>{d.name} <span className="idb">#{d.id}</span></b>
          <small>{d.char || '–'}, {d.jobLabel || '–'} ({d.grade})</small>
          <div style={{ marginTop: u(4) }}><Rank p={d} /></div>
        </div>
        <button className="icon-btn" onClick={load} title={t('refresh')} aria-label={t('refresh')}><Icon name="refresh" /></button>
      </div>
      <div className="scroll">
        <div className="kv">
          <div><span className="label">{t('health')}</span><b>{Math.max(0, d.health - 100)}%</b></div>
          <div><span className="label">{t('armour')}</span><b>{d.armour}%</b></div>
          <div><span className="label">Ping</span><b className={pingClass(d.ping)}>{d.ping}</b></div>
          {(d.accounts || []).map((a) => <div key={a.name}><span className="label">{a.label || a.name}</span><b>{money(a.money)}</b></div>)}
        </div>
        <span className="label">{t('actions')}</span>
        <div className="acts">
          {actions.filter((a) => has(a.perm)).map((a) => (
            <button key={a.key} className={'act' + (a.bad ? ' bad' : '')} onClick={a.onClick}><Icon name={a.icon} />{t('a_' + a.key)}</button>
          ))}
        </div>
        <span className="label">{t('warnings')} ({d.warns.length})</span>
        <div style={{ marginTop: u(8) }}>
          {d.warns.length ? d.warns.map((w) => (
            <div className="warn-item" key={w.id}>
              <p>{w.reason}<small>{w.admin}, {date(w.created)}</small></p>
              {has('ban') && <button className="icon-btn danger" onClick={() => delWarn(w.id)} aria-label={t('delete')}><Icon name="trash" /></button>}
            </div>
          )) : <p className="muted" style={{ marginBottom: u(14) }}>{t('no_warnings')}</p>}
        </div>
        <span className="label" style={{ display: 'block', margin: `${u(14)} 0 ${u(6)}` }}>{t('identifiers')}</span>
        <div className="ids">
          {Object.entries(d.identifiers || {}).map(([k, v]) => <div key={k}><span>{k}</span><code>{String(v).replace(/^\w+:/, '')}</code></div>)}
        </div>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ modal fields */
type SetFn = (v: unknown) => void

function ReasonField({ set, area }: { set: SetFn; area?: boolean }) {
  const ref = useAutoFocus<HTMLInputElement & HTMLTextAreaElement>()
  return (
    <div className="field"><span className="label">{t('reason')}</span>
      {area ? <textarea ref={ref} className="textarea" onChange={(e) => set(e.target.value)} />
        : <input ref={ref} className="input" onChange={(e) => set(e.target.value)} />}
    </div>
  )
}

const BAN_PRESETS: [number, string][] = [[1, '1h'], [6, '6h'], [24, '1d'], [72, '3d'], [168, '7d'], [720, '30d'], [0, 'perm']]
function BanFields({ set }: { set: SetFn }) {
  const [reason, setReason] = useState('')
  const [hours, setHours] = useState(24)
  const [custom, setCustom] = useState('')
  const ref = useAutoFocus<HTMLTextAreaElement>()
  useEffect(() => { set({ reason, hours: custom !== '' ? Number(custom) : hours }) }, [reason, hours, custom])
  return (
    <>
      <div className="field"><span className="label">{t('reason')}</span><textarea ref={ref} className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
      <span className="label">{t('duration')}</span>
      <div className="presets" style={{ marginTop: u(6) }}>
        {BAN_PRESETS.map(([h, l]) => (
          <button key={h} className={custom === '' && hours === h ? 'on' : ''} onClick={() => { setHours(h); setCustom('') }}>{l === 'perm' ? t('permanent') : l}</button>
        ))}
      </div>
      <div className="field"><span className="label">{t('custom_hours')}</span><input className="input" type="number" min={0} placeholder="24" value={custom} onChange={(e) => setCustom(e.target.value)} /></div>
    </>
  )
}

function MoneyFields({ set, accounts }: { set: SetFn; accounts: { name: string; label?: string }[] }) {
  const [account, setAccount] = useState(accounts[0]?.name || 'money')
  const [amount, setAmount] = useState('')
  const [mode, setMode] = useState<'add' | 'remove'>('add')
  const ref = useAutoFocus<HTMLInputElement>()
  useEffect(() => { set({ account, amount: Number(amount) || 0, mode }) }, [account, amount, mode])
  return (
    <>
      <div className="row">
        <div className="field grow"><span className="label">{t('account')}</span>
          <select className="select" value={account} onChange={(e) => setAccount(e.target.value)}>
            {accounts.map((a) => <option key={a.name} value={a.name}>{a.label || a.name}</option>)}
          </select></div>
        <div className="field grow"><span className="label">{t('amount')}</span><input ref={ref} className="input" type="number" min={1} placeholder="5000" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
      </div>
      <Tabs value={mode} onChange={setMode} items={[['add', t('give')], ['remove', t('take')]]} />
    </>
  )
}

const WEAPONS = ['WEAPON_PISTOL', 'WEAPON_COMBATPISTOL', 'WEAPON_PISTOL50', 'WEAPON_SMG', 'WEAPON_CARBINERIFLE', 'WEAPON_ASSAULTRIFLE', 'WEAPON_PUMPSHOTGUN', 'WEAPON_STUNGUN', 'WEAPON_NIGHTSTICK', 'WEAPON_KNIFE', 'WEAPON_BAT', 'WEAPON_FLASHLIGHT']
function WeaponFields({ set }: { set: SetFn }) {
  const [weapon, setWeapon] = useState('')
  const [ammo, setAmmo] = useState('100')
  const ref = useAutoFocus<HTMLInputElement>()
  useEffect(() => { set({ weapon: weapon.trim().toUpperCase(), ammo: Number(ammo) || 0 }) }, [weapon, ammo])
  return (
    <>
      <div className="field"><span className="label">{t('weapon')}</span>
        <input ref={ref} className="input mono" list="weaponList" placeholder="WEAPON_PISTOL" value={weapon} onChange={(e) => setWeapon(e.target.value)} />
        <datalist id="weaponList">{WEAPONS.map((w) => <option key={w} value={w} />)}</datalist></div>
      <div className="field"><span className="label">{t('ammo')}</span><input className="input" type="number" min={0} value={ammo} onChange={(e) => setAmmo(e.target.value)} /></div>
    </>
  )
}

function JobFields({ set, jobs, current }: { set: SetFn; jobs: Job[]; current?: string }) {
  const [job, setJob] = useState(current && jobs.some((j) => j.name === current) ? current : jobs[0]?.name || '')
  const grades = jobs.find((j) => j.name === job)?.grades || []
  const [grade, setGrade] = useState(0)
  useEffect(() => { setGrade(grades[0]?.grade ?? 0) }, [job])
  useEffect(() => { set({ job, grade }) }, [job, grade])
  return (
    <div className="row">
      <div className="field grow"><span className="label">{t('job')}</span>
        <select className="select" value={job} onChange={(e) => setJob(e.target.value)}>{jobs.map((j) => <option key={j.name} value={j.name}>{j.label}</option>)}</select></div>
      <div className="field grow"><span className="label">{t('grade')}</span>
        <select className="select" value={grade} onChange={(e) => setGrade(Number(e.target.value))}>{grades.map((g) => <option key={g.grade} value={g.grade}>{g.grade}: {g.label}</option>)}</select></div>
    </div>
  )
}
