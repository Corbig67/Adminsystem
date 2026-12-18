import { u } from '../lib/format'
import { useEffect, useState } from 'react'
import { fetchNui, ticketReq, useNuiEvent } from '../lib/nui'
import { setLocale, t } from '../lib/i18n'
import { setAccent } from '../lib/theme'
import { Icon } from '../components/Icon'
import { Empty, useFeedback } from '../components/Feedback'
import { CAT_ICON, RefundBox, STATUS_CLS, Thread } from '../admin/pages/Tickets'
import { Tabs } from '../admin/pages/shared'
import type { Ticket, TicketData } from '../types'

type Item = { name: string; amount: string }

/** Player window: create a ticket (incl. refund) and follow own tickets */
export function TicketWindow() {
  const fb = useFeedback()
  const [d, setD] = useState<TicketData | null>(null)
  const [tab, setTab] = useState<'new' | 'mine'>('new')
  const [cat, setCat] = useState('question')
  const [text, setText] = useState('')
  const [rf, setRf] = useState({ money: '', account: 'money', weapons: '' })
  const [items, setItems] = useState<Item[]>([{ name: '', amount: '' }])
  const [busy, setBusy] = useState(false)

  useNuiEvent<TicketData>('ticket', (x) => {
    setLocale(x.locale); setAccent(x.accent)
    setD(x)
    setRf((r) => ({ ...r, account: x.accounts?.[0] || 'money' }))
    if (x.prefill) { setTab('new'); setCat(x.prefill.category || 'question'); setText(x.prefill.text || '') }
  })
  useNuiEvent('close', () => setD(null))
  const close = () => { setD(null); fetchNui('close') }
  useEffect(() => {
    if (!d) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !fb.modalOpen) close() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  if (!d) return null

  const reload = (to?: 'mine') => ticketReq<Ticket[]>('mine').then((tickets) => { setD({ ...d, tickets, prefill: undefined }); if (to) setTab(to) }).catch(fb.fail)
  const send = () => {
    const data: Record<string, unknown> = { category: cat, text: text.trim() }
    if (cat === 'refund') data.refund = {
      money: Number(rf.money) || 0, account: rf.account, weapons: rf.weapons.trim(),
      items: items.filter((i) => i.name.trim() && Number(i.amount) > 0).map((i) => ({ name: i.name.trim(), amount: Number(i.amount) })),
    }
    setBusy(true)
    ticketReq<{ id: number }>('create', data)
      .then((r) => { fb.toast(t('tk_sent', { id: r.id }), 'ok'); setText(''); setItems([{ name: '', amount: '' }]); reload('mine') })
      .catch(fb.fail).finally(() => setBusy(false))
  }

  return (
    <section className="win small" aria-label={t('support')}>
      <div className="tw-head">
        <span className="logo"><b><Icon name="ticket" /></b></span>
        <div><h1>{t('support')}</h1><small className="muted">{d.server}</small></div>
        <span className="sp" />
        <Tabs value={tab} onChange={setTab} items={[['new', t('tk_new')], ['mine', `${t('tk_mine')} (${d.tickets.length})`]]} />
        <button className="icon-btn" onClick={close} aria-label={t('cancel')}><Icon name="x" /></button>
      </div>
      <div className="tw-body">
        {tab === 'new' ? (
          <>
            <span className="label">{t('category')}</span>
            <div className="cats" style={{ marginTop: u(8) }}>
              {d.categories.map((c) => (
                <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)} aria-pressed={cat === c}><Icon name={CAT_ICON[c] || 'ticket'} />{t('cat_' + c)}</button>
              ))}
            </div>
            <div className="field"><span className="label">{t('tk_text')}</span>
              <textarea className="textarea" maxLength={2000} style={{ minHeight: u(130) }} placeholder={t('tk_text_ph')} value={text} onChange={(e) => setText(e.target.value)} autoFocus /></div>
            {cat === 'refund' && (
              <div className="card" style={{ padding: u(14), marginBottom: u(12) }}>
                <span className="label">{t('refund')}</span>
                <p className="muted" style={{ margin: `${u(4)} 0 ${u(12)}`, fontSize: u(12.5) }}>{t('rf_hint')}</p>
                <div className="row">
                  <div className="field grow"><span className="label">{t('amount')}</span><input className="input" type="number" min={0} placeholder="0" value={rf.money} onChange={(e) => setRf({ ...rf, money: e.target.value })} /></div>
                  <div className="field grow"><span className="label">{t('account')}</span>
                    <select className="select" value={rf.account} onChange={(e) => setRf({ ...rf, account: e.target.value })}>{d.accounts.map((a) => <option key={a} value={a}>{a}</option>)}</select></div>
                </div>
                <span className="label">{t('items')}</span>
                <div className="item-rows" style={{ margin: `${u(6)} 0` }}>
                  {items.map((it, i) => (
                    <div className="row" key={i}>
                      <input className="input grow" placeholder={t('item_name')} value={it.name} onChange={(e) => setItems(items.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
                      <input className="input" type="number" min={1} placeholder="1" style={{ width: u(90) }} value={it.amount} onChange={(e) => setItems(items.map((x, k) => (k === i ? { ...x, amount: e.target.value } : x)))} />
                      <button className="icon-btn danger" aria-label={t('remove')} onClick={() => setItems(items.filter((_, k) => k !== i))}><Icon name="trash" /></button>
                    </div>
                  ))}
                </div>
                <button className="btn sm" disabled={items.length >= 20} onClick={() => setItems([...items, { name: '', amount: '' }])}><Icon name="plus" />{t('rf_add_item')}</button>
                <div className="field" style={{ marginTop: u(12) }}><span className="label">{t('weapons')}</span>
                  <input className="input mono" placeholder="WEAPON_PISTOL, WEAPON_KNIFE" value={rf.weapons} onChange={(e) => setRf({ ...rf, weapons: e.target.value })} /></div>
              </div>
            )}
            <div className="tw-send"><button className="btn primary block" style={{ height: u(44) }} disabled={busy || text.trim().length < 5} onClick={send}><Icon name="send" />{t('tk_send')}</button></div>
          </>
        ) : d.tickets.length ? d.tickets.map((tk) => <MyTicket key={tk.id} tk={tk} onReply={() => reload()} />) : <Empty text={t('tk_none')} icon="ticket" />}
      </div>
    </section>
  )
}

function MyTicket({ tk, onReply }: { tk: Ticket; onReply: () => void }) {
  const fb = useFeedback()
  const [msg, setMsg] = useState('')
  const send = () => { const v = msg.trim(); if (!v) return; ticketReq('reply', { id: tk.id, text: v }).then(() => { setMsg(''); onReply() }).catch(fb.fail) }
  return (
    <div className="card my-tk">
      <div className="card-h"><Icon name={CAT_ICON[tk.category] || 'ticket'} /><h3>#{tk.id} {t('cat_' + tk.category)}</h3><span className="sp" /><span className={'pill ' + (STATUS_CLS[tk.status] || '')}>{t('ts_' + tk.status)}</span></div>
      <div style={{ maxHeight: u(260), display: 'flex', flexDirection: 'column' }}><Thread tk={tk} /></div>
      <RefundBox r={tk.refund} status={tk.refundStatus} />
      {tk.status !== 'closed' && (
        <div className="reply">
          <input className="input" maxLength={1000} placeholder={t('tk_reply_ph')} value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') send() }} />
          <button className="btn primary" onClick={send} aria-label={t('send')}><Icon name="send" /></button>
        </div>
      )}
    </div>
  )
}
