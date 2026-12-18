import { Avatar } from '../components/Avatar'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { fetchNui, req, useNuiEvent } from '../lib/nui'
import { setLocale, t } from '../lib/i18n'
import { setAccent } from '../lib/theme'
import { initial } from '../lib/format'
import { sfx } from '../lib/sound'
import { Icon } from '../components/Icon'
import { useFeedback } from '../components/Feedback'
import { AdminCtx, hasPerm, type PageName } from './context'
import type { Me, OpenData, PlayerRow, Push } from '../types'
import { Dashboard } from './pages/Dashboard'
import { Players } from './pages/Players'
import { StaffTickets } from './pages/Tickets'
import { Factions } from './pages/Factions'
import { Bans } from './pages/Bans'
import { Whitelist } from './pages/Whitelist'
import { TeamChat } from './pages/TeamChat'
import { Server } from './pages/Server'
import { Resources } from './pages/Resources'
import { Console } from './pages/Console'
import { Logs } from './pages/Logs'

type PageDef = { name: PageName; perm: string; icon: string; group: string; split?: boolean; render: () => ReactNode }
const PAGES: PageDef[] = [
  { name: 'dashboard', perm: 'menu', icon: 'dash', group: 'overview', render: () => <Dashboard /> },
  { name: 'players', perm: 'players', icon: 'users', group: 'manage', split: true, render: () => <Players /> },
  { name: 'tickets', perm: 'tickets', icon: 'ticket', group: 'manage', split: true, render: () => <StaffTickets /> },
  { name: 'factions', perm: 'factions', icon: 'flag', group: 'manage', render: () => <Factions /> },
  { name: 'bans', perm: 'ban', icon: 'ban', group: 'manage', render: () => <Bans /> },
  { name: 'whitelist', perm: 'whitelist', icon: 'list', group: 'manage', render: () => <Whitelist /> },
  { name: 'teamchat', perm: 'teamchat', icon: 'chat', group: 'team', render: () => <TeamChat /> },
  { name: 'server', perm: 'announce|restart|settings', icon: 'server', group: 'server', render: () => <Server /> },
  { name: 'resources', perm: 'resources', icon: 'box', group: 'server', render: () => <Resources /> },
  { name: 'console', perm: 'console', icon: 'terminal', group: 'server', split: true, render: () => <Console /> },
  { name: 'logs', perm: 'logs', icon: 'log', group: 'server', render: () => <Logs /> },
]

export function AdminApp() {
  const fb = useFeedback()
  const [visible, setVisible] = useState(false)
  const [data, setData] = useState<OpenData | null>(null)
  const [me, setMe] = useState<Me | null>(null)
  const [players, setPlayers] = useState<PlayerRow[]>([])
  const [page, setPage] = useState<PageName>('dashboard')
  const [badges, setBadges] = useState<Partial<Record<PageName, number | string>>>({})
  const [tools, setTools] = useState({ noclip: false, nametags: false })
  const [logoOk, setLogoOk] = useState(true)

  const allowed = useMemo(() => PAGES.filter((p) => hasPerm(me, p.perm)), [me])

  useNuiEvent<OpenData>('open', (d) => {
    setLocale(d.locale)
    setAccent(d.accent)
    setData(d); setMe(d.me); setTools(d.tools || { noclip: false, nametags: false })
    setLogoOk(true)
    setVisible(true)
    sfx.click()
    setPage((cur) => (PAGES.some((p) => p.name === cur && hasPerm(d.me, p.perm)) ? cur : 'dashboard'))
  })
  useNuiEvent('close', () => setVisible(false))
  useNuiEvent<{ duty: boolean }>('duty', (d) => setMe((m) => (m ? { ...m, duty: d.duty } : m)))
  useNuiEvent<Push>('push', (p) => {
    if (p.channel === 'players' && p.kind === 'list') setPlayers(p.data as PlayerRow[])
    if (p.channel === 'tickets' && page !== 'tickets') setBadges((b) => ({ ...b, tickets: '•' }))
  })

  // tell the server which page is open (live updates only go to open pages)
  useEffect(() => {
    if (visible) fetchNui('viewer', { page, console: page === 'console' })
  }, [visible, page])

  const close = () => { setVisible(false); fetchNui('close') }
  useEffect(() => {
    if (!visible) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (fb.modalOpen) return fb.closeModal()
      close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!visible || !data || !me) return null
  const current = allowed.find((p) => p.name === page) ?? allowed[0]
  const has = (perm: string) => hasPerm(me, perm)
  const go = (p: PageName) => { sfx.click(); setPage(p); if (p === 'tickets') setBadges((b) => ({ ...b, tickets: 0 })) }
  const [brandName, ...rest] = (data.server || 'SERVER').split(' ')

  const duty = () => req<{ duty: boolean }>('aduty').then((d) => { setMe({ ...me, duty: d.duty }); fb.toast(t(d.duty ? 'duty_on' : 'duty_off'), 'ok') }).catch(fb.fail)
  const tool = (name: 'noclip' | 'nametags') => fetchNui('tool', { name }).then(() => setTools((x) => ({ ...x, [name]: !x[name] })))

  let group = ''
  return (
    <AdminCtx.Provider value={{ data, me, setMe, players, setPlayers, has, go, setBadge: (p, n) => setBadges((b) => ({ ...b, [p]: n })) }}>
      <section className="win" aria-label={t('admin_menu')}>
        <aside className="side">
          <div className="brand">
            <span className="logo">
              {data.logo && logoOk ? <img src={data.logo} alt="" onError={() => setLogoOk(false)} /> : <b>{initial(data.server)}</b>}
            </span>
            <div className="brand-txt"><b>{brandName}</b><small>{[...rest, t('admin_menu')].join(' ')}</small></div>
          </div>
          <nav className="nav">
            {allowed.map((p) => {
              const head = p.group !== group ? <div className="nav-group" key={'g' + p.group}>{t('group_' + p.group)}</div> : null
              group = p.group
              const b = badges[p.name]
              return [head, (
                <button key={p.name} className={current.name === p.name ? 'on' : ''} onClick={() => go(p.name)} aria-current={current.name === p.name}>
                  <Icon name={p.icon} /><span>{t('page_' + p.name)}</span>
                  {b ? <span className="badge">{b}</span> : null}
                </button>
              )]
            })}
          </nav>
          <div className="me">
            <Avatar src={me.avatar} name={me.name} size="md" />
            <div><b>{me.name}</b><small style={{ color: me.color || 'var(--accent)' }}>{me.rank || me.group}</small></div>
          </div>
        </aside>
        <main className="main">
          <header className="head">
            <div className="head-title"><h1>{t('page_' + current.name)}</h1><small>{t('sub_' + current.name)}</small></div>
            <span className="sp" />
            <div className="quick">
              {has('aduty') && <button className={'chip' + (me.duty ? ' on ok' : '')} onClick={duty}><i />{t(me.duty ? 'duty_on' : 'duty_off')}</button>}
              {has('noclip') && <button className={'chip' + (tools.noclip ? ' on' : '')} onClick={() => tool('noclip')}><Icon name="noclip" />Noclip</button>}
              {has('nametags') && <button className={'chip' + (tools.nametags ? ' on' : '')} onClick={() => tool('nametags')}><Icon name="tag" />Nametags</button>}
            </div>
            <button className="icon-btn" onClick={close} aria-label={t('cancel')} title="ESC"><Icon name="x" /></button>
          </header>
          <div className="content">
            <div className={'page' + (current.split ? ' split' : '')} key={current.name}>{current.render()}</div>
          </div>
        </main>
      </section>
    </AdminCtx.Provider>
  )
}
