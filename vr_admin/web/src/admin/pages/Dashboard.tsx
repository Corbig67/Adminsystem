import { Avatar } from '../../components/Avatar'
import { useEffect, useState } from 'react'
import { req, useNuiEvent } from '../../lib/nui'
import { t } from '../../lib/i18n'
import { date, u } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { Empty, Loading } from '../../components/Feedback'
import { useAdmin } from '../context'
import { FeedItem, Rank } from './shared'
import type { Dashboard as D, FeedEntry, PlayerRow, Push } from '../../types'

export function Dashboard() {
  const { players, setPlayers, has, setBadge } = useAdmin()
  const [d, setD] = useState<D | null>(null)
  const [err, setErr] = useState('')
  const [feed, setFeed] = useState<FeedEntry[]>([])

  useEffect(() => {
    req<D>('dashboard').then((x) => {
      setD(x); setFeed(x.feed || [])
      if (x.whitelistPending) setBadge('whitelist', x.whitelistPending)
      if (x.tickets) setBadge('tickets', x.tickets)
    }).catch((e) => setErr(e.message))
    if (!players.length && has('players')) req<PlayerRow[]>('players').then(setPlayers).catch(() => {})
  }, [])
  useNuiEvent<Push>('push', (p) => { if (p.channel === 'logs' && p.kind === 'feed') setFeed((f) => [p.data as FeedEntry, ...f].slice(0, 30)) })

  if (err) return <Empty text={err} icon="alert" />
  if (!d) return <Loading />
  const staff = players.filter((p) => p.groupLabel).sort((a, b) => b.level - a.level)
  return (
    <>
      {d.restart && <div className="restart-bar"><Icon name="alert" />{t('restart_planned', { time: date(d.restart.at), reason: d.restart.reason })}</div>}
      <div className="stats">
        <div className="card stat hl"><Icon name="users" /><span className="label">{t('st_players')}</span><b>{players.length || d.players}<small>/ {d.maxPlayers}</small></b></div>
        <div className="card stat"><Icon name="shield" /><span className="label">{t('st_staff')}</span><b>{d.staff}<small>{t('st_on_duty', { n: d.duty })}</small></b></div>
        <div className="card stat"><Icon name="ticket" /><span className="label">{t('st_tickets')}</span><b>{d.tickets}<small>{t('st_refunds', { n: d.refunds })}</small></b></div>
        <div className="card stat"><Icon name="ban" /><span className="label">{t('st_bans')}</span><b>{d.bans}<small>{t('st_warns_today', { n: d.warnsToday })}</small></b></div>
      </div>
      <div className="dash">
        <div className="card">
          <div className="card-h"><h3>{t('recent_actions')}</h3><span className="sp" /><small>{t('live')}</small></div>
          <div className="feed">{feed.length ? feed.map((f, i) => <FeedItem key={i + '' + f.time} f={f} />) : <Empty text={t('no_actions')} />}</div>
        </div>
        <div className="card">
          <div className="card-h"><h3>{t('online_staff')}</h3></div>
          <div className="list">
            {staff.length ? staff.map((p) => (
              <div className="tr" key={p.id} style={{ gridTemplateColumns: `${u(44)} 1fr auto` }}>
                <span className="idb">{p.id}</span>
                <div className="who"><Avatar src={p.avatar} name={p.name} /><div className="name"><b>{p.name}</b><Rank p={p} /></div></div>
                {p.duty ? <span className="pill ok"><i className="dot" />{t('duty')}</span> : <span className="pill">{t('off_duty')}</span>}
              </div>
            )) : <Empty text={t('no_staff')} icon="shield" />}
          </div>
        </div>
      </div>
    </>
  )
}
