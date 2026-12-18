import type { Vehicle } from '../types'
import { nf, t } from '../locale'
import { Coin } from './Coin'
import { Icon } from './Icon'
import { VehicleImage } from './VehicleImage'

export type Limits = { speed: number; accel: number; brake: number }

export function blocked(v: Vehicle, balance: number): string | null {
  if (v.left === 0) return t('sold_out')
  if (v.once && v.owned > 0) return t('owned_once')
  if (balance < v.price) return t('missing', { n: nf(v.price - balance) })
  return null
}

function Stat({ label, value, p }: { label: string; value: string; p: number }) {
  return (
    <div className="stat">
      <div className="stat-top"><span>{label}</span><b>{value}</b></div>
      <div className="stat-bar"><i style={{ transform: `scaleX(${Math.max(0.04, Math.min(1, p))})` }} /></div>
    </div>
  )
}

export function Showcase({ v, balance, limits, imageUrl, onBuy }: {
  v: Vehicle | null; balance: number; limits: Limits; imageUrl?: string; onBuy: (v: Vehicle) => void
}) {
  if (!v) return <aside className="show show-empty"><Icon name="car" /><p>{t('pick')}</p></aside>
  const why = blocked(v, balance)
  const st = v.stats
  return (
    <aside className="show" key={v.model}>
      <div className="show-head">
        <span className="show-brand">{v.brand}</span>
        <h2 className="show-name">{v.label}</h2>
        <div className="show-badges">
          {v.tag && <span className="badge foil">{v.tag}</span>}
          {v.left != null && v.left > 0 && <span className="badge">{t('left', { n: v.left })}</span>}
          {v.once && <span className="badge">{t('once')}</span>}
          {v.owned > 0 && <span className="badge ok">{t('owned', { n: v.owned })}</span>}
        </div>
      </div>

      <div className="stage">
        <div className="stage-floor" />
        <VehicleImage v={v} imageUrl={imageUrl} className="stage-car" />
      </div>

      {st && (
        <div className="stats">
          <Stat label={t('top_speed')} value={`${st.speed} ${t('kmh')}`} p={st.speed / limits.speed} />
          <Stat label={t('accel')} value={`${Math.round((st.accel / limits.accel) * 100)}`} p={st.accel / limits.accel} />
          <Stat label={t('brake')} value={`${Math.round((st.brake / limits.brake) * 100)}`} p={st.brake / limits.brake} />
          <div className="stat seats"><span>{t('seats')}</span><b>{st.seats}</b></div>
        </div>
      )}

      <div className="buy">
        <div className="price"><Coin /><b>{nf(v.price)}</b><span>{t('coins')}</span></div>
        <button className="btn-buy" disabled={!!why} onClick={() => onBuy(v)}>
          {why ?? t('buy', { p: nf(v.price) })}
        </button>
        <p className="hint"><Icon name="garage" />{t('garage_hint')}</p>
      </div>
    </aside>
  )
}
