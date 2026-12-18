import { useEffect, useState } from 'react'
import { req } from '../../lib/nui'
import { t } from '../../lib/i18n'
import { date, u } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { Loading, useFeedback } from '../../components/Feedback'
import { useAdmin } from '../context'

type Settings = { webhook: string; maintenance: boolean; whitelist: boolean; ingame: boolean }

export function Server() {
  const { has, me, setMe } = useAdmin()
  const fb = useFeedback()
  const [an, setAn] = useState({ title: '', text: '', duration: 10 })
  const [rs, setRs] = useState({ minutes: 10, reason: '' })
  const [st, setSt] = useState<Settings | null>(null)
  useEffect(() => { if (has('settings')) req<Settings>('settings').then(setSt).catch(fb.fail) }, [])

  const announce = () => req('announce', an).then(() => { fb.toast(t('announce_sent'), 'ok'); setAn({ ...an, title: '', text: '' }) }).catch(fb.fail)
  const restart = () => fb.modal({ title: t('restart'), text: t('restart_q', { n: rs.minutes }), ok: t('restart_schedule'), okClass: 'warn' })
    .then((ok) => { if (ok) req<{ at: number }>('restart', rs).then((r) => { setMe({ ...me, restart: { at: r.at, reason: rs.reason || t('restart_short') } }); fb.toast(t('done'), 'ok') }).catch(fb.fail) })
  const cancel = () => req('restartCancel').then(() => { setMe({ ...me, restart: null }); fb.toast(t('done'), 'ok') }).catch(fb.fail)
  const toggle = (key: 'maintenance' | 'whitelist') => {
    if (!st) return
    const on = !st[key]
    req(key === 'maintenance' ? 'maintenance' : 'wlToggle', { enabled: on }).then(() => {
      setSt({ ...st, [key]: on }); setMe({ ...me, [key]: on }); fb.toast(t('done'), 'ok')
    }).catch(fb.fail)
  }

  return (
    <div className="srv">
      {has('announce') && (
        <div className="card">
          <div className="card-h"><Icon name="megaphone" /><h3>{t('announce')}</h3></div>
          <div className="card-b">
            <div className="field"><span className="label">{t('title')}</span><input className="input" maxLength={80} placeholder={t('announce_title_ph')} value={an.title} onChange={(e) => setAn({ ...an, title: e.target.value })} /></div>
            <div className="field"><span className="label">{t('text')}</span><textarea className="textarea" maxLength={500} value={an.text} onChange={(e) => setAn({ ...an, text: e.target.value })} /></div>
            <div className="row">
              <div className="field grow"><span className="label">{t('seconds')}</span><input className="input" type="number" min={4} max={60} value={an.duration} onChange={(e) => setAn({ ...an, duration: Number(e.target.value) })} /></div>
              <button className="btn primary" style={{ marginTop: u(8) }} onClick={announce} disabled={!an.title.trim()}><Icon name="send" />{t('send')}</button>
            </div>
          </div>
        </div>
      )}
      {has('restart') && (
        <div className="card">
          <div className="card-h"><Icon name="refresh" /><h3>{t('restart')}</h3></div>
          <div className="card-b">
            {me.restart && <div className="restart-bar"><Icon name="alert" />{t('restart_planned', { time: date(me.restart.at), reason: me.restart.reason })}</div>}
            <div className="row">
              <div className="field grow"><span className="label">{t('minutes')}</span><input className="input" type="number" min={1} max={120} value={rs.minutes} onChange={(e) => setRs({ ...rs, minutes: Number(e.target.value) })} /></div>
              <div className="field grow" style={{ flex: 2 }}><span className="label">{t('reason')}</span><input className="input" placeholder={t('restart_reason_ph')} value={rs.reason} onChange={(e) => setRs({ ...rs, reason: e.target.value })} /></div>
            </div>
            <div className="row"><button className="btn warn" onClick={restart}>{t('restart_schedule')}</button><button className="btn" onClick={cancel} disabled={!me.restart}>{t('restart_cancel')}</button></div>
          </div>
        </div>
      )}
      {has('settings') && (
        <div className="card">
          <div className="card-h"><Icon name="wrench" /><h3>{t('settings')}</h3></div>
          <div className="card-b">
            {!st ? <Loading /> : (
              <>
                <div className="toggle-row"><p><b>{t('maintenance')}</b><small>{t('maintenance_hint')}</small></p>
                  <button className={'toggle' + (st.maintenance ? ' on' : '')} role="switch" aria-checked={st.maintenance} aria-label={t('maintenance')} onClick={() => toggle('maintenance')} /></div>
                <div className="toggle-row"><p><b>{t('page_whitelist')}</b><small>{t('whitelist_hint')}</small></p>
                  <button className={'toggle' + (st.whitelist ? ' on' : '')} role="switch" aria-checked={st.whitelist} aria-label={t('page_whitelist')} onClick={() => toggle('whitelist')} /></div>
                <div className="field" style={{ marginTop: u(12) }}><span className="label">{t('webhook')}</span>
                  <input className="input mono" disabled={!st.ingame} placeholder="https://discord.com/api/webhooks/…" value={st.webhook} onChange={(e) => setSt({ ...st, webhook: e.target.value })} /></div>
                <button className="btn primary" disabled={!st.ingame} onClick={() => req('saveSettings', { webhook: st.webhook.trim() }).then(() => fb.toast(t('saved'), 'ok')).catch(fb.fail)}>{t('save')}</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
