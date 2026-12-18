import type { HistoryRow } from '../types'
import { nf, t } from '../locale'
import { Coin } from './Coin'
import { Icon } from './Icon'

function text(r: HistoryRow) {
  switch (r.action) {
    case 'buy': return t('h_buy', { v: r.label ?? r.detail ?? '' })
    case 'topup': return t('h_topup')
    case 'refund': return t('h_refund', { v: r.detail ?? '' })
    case 'admin': return r.amount < 0 ? t('h_admin_minus') : t('h_admin')
    default: return t('h_script')
  }
}
const icon = (r: HistoryRow) => (r.action === 'buy' ? 'car' : r.action === 'topup' ? 'plus' : r.action === 'refund' ? 'refund' : 'crown')
const date = (s: number) => new Date(s * 1000).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export function History({ rows }: { rows: HistoryRow[] }) {
  if (!rows.length) return <div className="empty"><Icon name="history" /><p>{t('no_history')}</p></div>
  return (
    <div className="hist">
      {rows.map((r, i) => (
        <div className="hrow" key={i}>
          <span className={'hicon ' + (r.amount < 0 ? 'minus' : 'plus')}><Icon name={icon(r)} /></span>
          <div className="htext">
            <b>{text(r)}</b>
            <span>
              {date(r.t)}
              {r.plate && <> · {t('plate')} <em className="plate-sm">{r.plate}</em></>}
              {r.action !== 'buy' && r.detail && r.action !== 'refund' && <> · {r.detail}</>}
            </span>
          </div>
          <div className={'hamount ' + (r.amount < 0 ? 'minus' : 'plus')}>
            {r.amount > 0 ? '+' : r.amount < 0 ? '−' : ''}{nf(Math.abs(r.amount))}<Coin />
          </div>
          <div className="hbal">{nf(r.balance)}</div>
        </div>
      ))}
    </div>
  )
}
