import { useEffect, useRef, useState } from 'react'
import { req, useNuiEvent } from '../../lib/nui'
import { t } from '../../lib/i18n'
import { ago, date, money, u } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { Empty, Loading, useFeedback } from '../../components/Feedback'
import { useAdmin } from '../context'
import { Tabs } from './shared'
import type { Push, Refund, Ticket } from '../../types'

export const CAT_ICON: Record<string, string> = { question: 'question', bug: 'bug', report: 'flag', refund: 'refund' }
export const STATUS_CLS: Record<string, string> = { open: 'warn', claimed: 'acc', closed: '' }
export const REFUND_CLS: Record<string, string> = { pending: 'warn', approved: 'acc', paid: 'ok', declined: 'bad' }

export function RefundBox({ r, status, children }: { r?: Refund | null; status: string; children?: React.ReactNode }) {
  if (!r) return null
  const items: string[] = []
  if (r.money > 0) items.push(`${money(r.money)} (${r.account})`)
  r.items.forEach((it) => items.push(`${it.amount}× ${it.name}`))
  if (r.weapons) items.push(r.weapons)
  return (
    <div className="refund">
      <div className="row"><Icon name="refund" /><b>{t('refund')}</b><span className="sp" /><span className={'pill ' + (REFUND_CLS[status] || '')}>{t('rf_' + status)}</span></div>
      <ul>{items.length ? items.map((i, k) => <li key={k}>{i}</li>) : <li>–</li>}</ul>
      {children}
    </div>
  )
}

export function Thread({ tk }: { tk: Ticket }) {
  const ref = useRef<HTMLDivElement>(null)
  const msgs = [{ author: tk.name, staff: 0, text: tk.text, created: tk.created }, ...(tk.messages || [])]
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight }, [msgs.length])
  return (
    <div className="thread" ref={ref}>
      {msgs.map((m, i) => (
        <div key={i} className={'msg' + (m.staff ? ' staff' : '')}><small>{m.author}, {date(m.created)}</small>{m.text}</div>
      ))}
    </div>
  )
}

export function StaffTickets() {
  const { has } = useAdmin()
  const fb = useFeedback()
  const [filter, setFilter] = useState<'open' | 'closed'>('open')
  const [list, setList] = useState<Ticket[] | null>(null)
  const [sel, setSel] = useState<number | null>(null)
  const [tk, setTk] = useState<Ticket | null>(null)
  const [reply, setReply] = useState('')

  const refresh = () => {
    req<Ticket[]>('tickets', { filter }).then(setList).catch(fb.fail)
    if (sel) req<Ticket>('ticket', { id: sel }).then(setTk).catch(() => {})
  }
  useEffect(() => { setSel(null); setTk(null); req<Ticket[]>('tickets', { filter }).then(setList).catch(fb.fail) }, [filter])
  useNuiEvent<Push>('push', (p) => { if (p.channel === 'tickets') refresh() })

  const open = (id: number) => { setSel(id); setTk(null); req<Ticket>('ticket', { id }).then(setTk).catch(fb.fail) }
  const after = () => refresh()
  const send = () => { const v = reply.trim(); if (!v || !tk) return; setReply(''); req('ticketReply', { id: tk.id, text: v }).then(after).catch(fb.fail) }
  const decide = (approve: boolean) => {
    if (!tk) return
    fb.modal({ title: t(approve ? 'rf_approve' : 'rf_decline'), text: t(approve ? 'rf_approve_q' : 'rf_decline_q'), ok: t(approve ? 'rf_approve' : 'rf_decline'), okClass: approve ? 'ok' : 'bad' })
      .then((ok) => { if (ok) req<{ status: string }>('refund', { id: tk.id, approve }).then((r) => { fb.toast(t('rf_' + r.status), 'ok'); after() }).catch(fb.fail) })
  }

  return (
    <>
      <div className="tk-list card">
        <div className="card-b" style={{ paddingBottom: u(10) }}><Tabs value={filter} onChange={setFilter} items={[['open', t('tk_open')], ['closed', t('tk_closed')]]} /></div>
        <div className="list-wrap">
          {!list ? <Loading /> : list.length ? list.map((x) => (
            <div key={x.id} className={'tk-item' + (x.id === sel ? ' sel' : '')} onClick={() => open(x.id)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') open(x.id) }}>
              <div className="top">
                <Icon name={CAT_ICON[x.category] || 'ticket'} /><b>#{x.id} {x.name}</b><span className="sp" />
                {x.refund && <span className={'pill ' + (REFUND_CLS[x.refundStatus] || '')}>{t('rf_' + x.refundStatus)}</span>}
                <span className={'pill ' + (STATUS_CLS[x.status] || '')}>{t('ts_' + x.status)}</span>
              </div>
              <p>{x.text}</p>
              <p style={{ marginTop: u(4), fontSize: u(11.5) }}>
                {t('cat_' + x.category)}, {ago(x.updated)}{x.claimedBy ? `, ${x.claimedBy}` : ''}{x.online ? <span className="ping-good"> online</span> : null}
              </p>
            </div>
          )) : <Empty text={t('tk_empty')} icon="ticket" />}
        </div>
      </div>
      <div className="tk-detail card">
        {!sel ? <Empty text={t('tk_pick')} icon="ticket" /> : !tk ? <Loading /> : (
          <>
            <div className="card-h">
              <Icon name={CAT_ICON[tk.category] || 'ticket'} />
              <div><h3>#{tk.id} {tk.name}</h3><small>{t('cat_' + tk.category)}, {date(tk.created)}</small></div>
              <span className="sp" />
              <span className={'pill ' + (STATUS_CLS[tk.status] || '')}>{t('ts_' + tk.status)}</span>
              {tk.status === 'open' && <button className="btn sm" onClick={() => req('ticketClaim', { id: tk.id }).then(after).catch(fb.fail)}>{t('tk_claim')}</button>}
              {tk.status !== 'closed' && <button className="btn sm bad" onClick={() => req('ticketClose', { id: tk.id }).then(() => { setSel(null); setTk(null); after() }).catch(fb.fail)}>{t('tk_close')}</button>}
              {tk.online && has('teleport') && <button className="btn sm" onClick={() => req('goto', { id: tk.online }).then(() => fb.toast(t('done'), 'ok')).catch(fb.fail)}><Icon name="goto" />{t('a_goto')}</button>}
            </div>
            <Thread tk={tk} />
            <RefundBox r={tk.refund} status={tk.refundStatus}>
              {(tk.refundStatus === 'pending' || tk.refundStatus === 'approved') && has('refunds') && (
                <div className="row">
                  <button className="btn ok" onClick={() => decide(true)}><Icon name="check" />{t('rf_approve')}</button>
                  <button className="btn bad" onClick={() => decide(false)}>{t('rf_decline')}</button>
                  <span className="muted" style={{ fontSize: u(12.5) }}>{tk.online ? t('rf_now') : t('rf_later')}</span>
                </div>
              )}
            </RefundBox>
            {tk.status !== 'closed' && (
              <div className="reply">
                <input className="input" maxLength={1000} placeholder={t('tk_reply_ph')} value={reply} onChange={(e) => setReply(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') send() }} />
                <button className="btn primary" onClick={send}><Icon name="send" />{t('send')}</button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
