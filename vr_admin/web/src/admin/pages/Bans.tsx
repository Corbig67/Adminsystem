import { useEffect, useState } from 'react'
import { req, useNuiEvent } from '../../lib/nui'
import { t } from '../../lib/i18n'
import { date, time } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { Empty, Loading, useFeedback } from '../../components/Feedback'
import { useAdmin } from '../context'
import { Search, Tabs } from './shared'
import type { Ban, BanSource, Push } from '../../types'

type Area = 'all' | BanSource
type TxStatus = { enabled: boolean; ok: boolean; error?: string; admin?: string; canBan?: boolean; lastSync?: number; imported: number; lifted: number }
const SRC_ICON: Record<BanSource, string> = { menu: 'shield', anticheat: 'lock', txadmin: 'server' }

/** Bans – split by where they came from: admin menu, anticheat, txAdmin */
export function Bans() {
  const { has } = useAdmin()
  const fb = useFeedback()
  const [list, setList] = useState<Ban[] | null>(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [area, setArea] = useState<Area>('all')
  const [onlyActive, setOnlyActive] = useState(true)
  const [tx, setTx] = useState<TxStatus | null>(null)
  const [syncing, setSyncing] = useState(false)
  const load = () => req<Ban[]>('bans').then(setList).catch((e) => setErr(e.message))
  const loadTx = () => req<TxStatus>('txstatus').then(setTx).catch(() => {})
  useEffect(() => { load(); loadTx() }, [])
  useNuiEvent<Push>('push', (p) => { if (p.channel === 'players' && p.kind === 'bans') load() })   // new ban (e.g. from the anticheat)
  if (err) return <Empty text={err} icon="alert" />
  if (!list) return <Loading />

  const count = (a: Area) => list.filter((b) => b.active && (a === 'all' || b.source === a)).length
  const ql = q.toLowerCase()
  const rows = list.filter((b) => (area === 'all' || b.source === area) && (!onlyActive || b.active) &&
    (!ql || String(b.id) === ql || [b.name, b.reason, b.admin, b.details].some((x) => (x || '').toLowerCase().includes(ql))))

  const txLinked = !!(tx?.enabled && tx.ok && tx.canBan)
  const unban = (b: Ban) => fb.modal({
    title: t('unban'), text: t(b.source === 'txadmin' ? (txLinked ? 'unban_tx_sync_q' : 'unban_tx_q') : 'unban_q', { id: b.id }), ok: t('unban'), okClass: 'ok',
  }).then((ok) => { if (ok) req('unban', { id: b.id }).then(() => { fb.toast(t('done'), 'ok'); load() }).catch(fb.fail) })

  const sync = () => {
    setSyncing(true)
    req<{ status: TxStatus; imported: number; lifted: number }>('txsync')
      .then((r) => { setTx(r.status); fb.toast(t('tx_synced', { n: r.imported, l: r.lifted }), 'ok'); load() })
      .catch((e) => { fb.fail(e); loadTx() })
      .finally(() => setSyncing(false))
  }

  return (
    <>
      <div className="toolbar">
        <Tabs value={area} onChange={setArea} items={(['all', 'menu', 'anticheat', 'txadmin'] as Area[]).map((a) => [a, `${t('src_' + a)} (${count(a)})`])} />
        <span className="sp" />
        <Tabs value={onlyActive ? 'active' : 'all'} onChange={(v) => setOnlyActive(v === 'active')} items={[['active', t('active')], ['all', t('all')]]} />
      </div>
      {area === 'anticheat' && <div className="ac-hint"><Icon name="lock" /><p>{t('ac_hint')}</p></div>}
      {area === 'txadmin' && (tx?.enabled ? (
        <div className={'tx-box' + (tx.ok ? '' : ' bad')}>
          <Icon name={tx.ok ? 'server' : 'alert'} />
          <div>
            <b>{tx.ok ? t('tx_ok', { admin: tx.admin || '?' }) : t('tx_err')}</b>
            <p>{tx.ok ? (tx.lastSync ? t('tx_last', { t: time(tx.lastSync), n: tx.imported, l: tx.lifted }) : t('tx_never')) : tx.error}</p>
            {tx.ok && tx.canBan === false && <p className="warn-line">{t('tx_noperm')}</p>}
          </div>
          <span className="sp" />
          {has('ban') && <button className="btn sm" disabled={syncing} onClick={sync}><Icon name="refresh" />{t('tx_sync')}</button>}
        </div>
      ) : <div className="ac-hint" style={{ background: 'rgba(110, 168, 255, .07)', borderColor: 'rgba(110, 168, 255, .25)' }}><Icon name="server" /><p>{tx ? t('tx_off') : t('tx_hint')}</p></div>)}
      <div className="toolbar"><Search value={q} onChange={setQ} placeholder={t('search_bans')} /></div>
      <div className="card bans">
        <div className="tr head-row"><span>ID</span><span>{t('col_name')}</span><span>{area === 'anticheat' ? t('detection') : t('reason')}</span><span>Admin</span><span>{t('until')}</span><span /></div>
        {rows.length ? rows.map((b) => (
          <div className="tr" key={b.id}>
            <span className="idb">#{b.id}</span>
            <div className="name"><b>{b.name}</b><small>{date(b.created)}</small></div>
            <div style={{ minWidth: 0 }}>
              <span>{b.reason}</span>
              {b.details && <span className="ban-detail" title={b.details}>{b.details}</span>}
            </div>
            <span className={'src ' + b.source}><Icon name={SRC_ICON[b.source] || 'shield'} />{b.admin}</span>
            <span>{b.expires ? date(b.expires) : <span className="pill bad">{t('permanent')}</span>}</span>
            {b.active && has('unban') ? <button className="btn sm ok" onClick={() => unban(b)}>{t('unban')}</button>
              : <span className="pill">{b.active ? t('active') : t('expired')}</span>}
          </div>
        )) : <Empty text={area === 'anticheat' ? t('no_ac_bans') : t('no_bans')} icon={area === 'anticheat' ? 'lock' : 'ban'} />}
      </div>
    </>
  )
}
