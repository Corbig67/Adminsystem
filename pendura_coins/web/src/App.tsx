import { useEffect, useMemo, useRef, useState } from 'react'
import type { BuyResult, HistoryRow, OpenData, Vehicle } from './types'
import { debugData, fetchNui, useNuiEvent } from './lib/nui'
import { setSound, sfx } from './lib/sound'
import { nf, setLocale, t } from './locale'
import { mockOpen } from './mock'
import { Coin } from './components/Coin'
import { Icon } from './components/Icon'
import { History } from './components/History'
import { blocked, Showcase, type Limits } from './components/Showcase'
import { VehicleImage } from './components/VehicleImage'

type Sort = 'default' | 'price_up' | 'price_down' | 'name'
type Modal = { kind: 'confirm'; v: Vehicle } | { kind: 'busy'; v: Vehicle } | { kind: 'done'; v: Vehicle; plate: string } | null

const CAT_ICON: Record<string, string> = { super: 'flame', sport: 'bolt', muscle: 'speed', suv: 'mountain', bikes: 'bike' }

function hexToRgb(hex?: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? '')
  if (!m) return null
  const n = parseInt(m[1], 16)
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`
}

export function App() {
  const [data, setData] = useState<OpenData | null>(null)
  const [balance, setBalance] = useState(0)
  const [spent, setSpent] = useState(0)
  const [cat, setCat] = useState<string>('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<Sort>('default')
  const [sel, setSel] = useState<string | null>(null)
  const [modal, setModal] = useState<Modal>(null)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryRow[]>([])
  const searchRef = useRef<HTMLInputElement>(null)

  useNuiEvent<OpenData>('open', (d) => {
    setLocale(d.locale)
    setSound(d.sounds !== false)
    const rgb = hexToRgb(d.accent)
    if (rgb) { document.documentElement.style.setProperty('--accent', d.accent!); document.documentElement.style.setProperty('--accent-rgb', rgb) }
    setData(d); setBalance(d.balance); setSpent(d.spent ?? 0); setHistory(d.history ?? [])
    setCat('all'); setQ(''); setModal(null); setError(null)
    setSel((cur) => (cur && d.vehicles.some((v) => v.model === cur) ? cur : d.vehicles[0]?.model ?? null))
  })
  useNuiEvent('close', () => setData(null))
  useNuiEvent<number>('balance', (b) => setBalance(b))

  useEffect(() => { debugData([{ action: 'open', data: mockOpen }]) }, [])

  const close = () => { setData(null); fetchNui('close') }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !data) return
      if (modal && modal.kind !== 'busy') setModal(null)
      else if (!modal) close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const vehicles = data?.vehicles ?? []
  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const v of vehicles) c[v.category] = (c[v.category] ?? 0) + 1
    return c
  }, [vehicles])

  const limits: Limits = useMemo(() => ({
    speed: Math.max(1, ...vehicles.map((v) => v.stats?.speed ?? 0)),
    accel: Math.max(0.01, ...vehicles.map((v) => v.stats?.accel ?? 0)),
    brake: Math.max(0.01, ...vehicles.map((v) => v.stats?.brake ?? 0)),
  }), [vehicles])

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const out = vehicles.filter((v) =>
      (cat === 'all' || v.category === cat) &&
      (!needle || `${v.label} ${v.brand ?? ''} ${v.model}`.toLowerCase().includes(needle)))
    if (sort === 'price_up') out.sort((a, b) => a.price - b.price)
    if (sort === 'price_down') out.sort((a, b) => b.price - a.price)
    if (sort === 'name') out.sort((a, b) => a.label.localeCompare(b.label))
    return out
  }, [vehicles, cat, q, sort])

  const selected = vehicles.find((v) => v.model === sel) ?? null

  if (!data) return null

  const pickCat = (id: string) => {
    sfx.click(); setCat(id)
    if (id === 'history') { fetchNui<HistoryRow[]>('history').then((r) => Array.isArray(r) && setHistory(r)); return }
    const first = vehicles.find((v) => id === 'all' || v.category === id)
    if (first && (!selected || (id !== 'all' && selected.category !== id))) setSel(first.model)
  }

  const buy = async (v: Vehicle) => {
    setModal({ kind: 'busy', v }); setError(null)
    const r = await fetchNui<BuyResult>('buy', { model: v.model })
    if (r?.ok) {
      sfx.ok()
      if (typeof r.balance === 'number') setBalance(r.balance)
      setSpent((n) => n + v.price)
      setData((d) => d && { ...d, vehicles: d.vehicles.map((x) => x.model === v.model
        ? { ...x, owned: x.owned + 1, left: x.left != null ? Math.max(0, x.left - 1) : x.left } : x) })
      setModal({ kind: 'done', v, plate: r.plate ?? '' })
    } else {
      sfx.error(); setModal({ kind: 'confirm', v }); setError(r?.error || t('failed'))
    }
  }

  const sorts: Sort[] = ['default', 'price_up', 'price_down', 'name']
  const sortLabel: Record<Sort, string> = { default: t('sort_default'), price_up: t('sort_price_up'), price_down: t('sort_price_down'), name: t('sort_name') }

  return (
    <div className="win" role="dialog" aria-label={t('shop')}>
      {/* ───────── sidebar */}
      <nav className="side">
        <div className="brand">
          <img src={data.logo || 'img/logo.png'} alt="" onError={(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')} />
          <div><b>{t('shop')}</b><span>{data.serverName}</span></div>
        </div>

        <div className="wallet">
          <span className="wallet-label">{t('balance')}</span>
          <div className="wallet-sum"><Coin /><b>{nf(balance)}</b></div>
          <span className="wallet-sub">{t('spent', { n: nf(spent) })}</span>
        </div>

        <div className="nav">
          <button className={'nav-i' + (cat === 'all' ? ' on' : '')} onClick={() => pickCat('all')}>
            <Icon name="grid" /><span>{t('all')}</span><em>{vehicles.length}</em>
          </button>
          {data.categories.map((c) => (
            <button key={c.id} className={'nav-i' + (cat === c.id ? ' on' : '')} onClick={() => pickCat(c.id)}>
              <Icon name={CAT_ICON[c.id] ?? 'car'} /><span>{c.label}</span><em>{counts[c.id] ?? 0}</em>
            </button>
          ))}
          <div className="sp" />
          <button className={'nav-i' + (cat === 'history' ? ' on' : '')} onClick={() => pickCat('history')}>
            <Icon name="history" /><span>{t('history')}</span>
          </button>
        </div>
      </nav>

      {/* ───────── main */}
      {cat === 'history' ? (
        <main className="main">
          <header className="top"><h1 className="h1">{t('history')}</h1><div className="sp" />
            <button className="x" onClick={close} aria-label={t('close')}><Icon name="x" /></button></header>
          <History rows={history} />
        </main>
      ) : (
        <>
          <main className="main">
            <header className="top">
              <label className="search">
                <Icon name="search" />
                <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} spellCheck={false} />
                {q && <button onClick={() => { setQ(''); searchRef.current?.focus() }} aria-label={t('close')}><Icon name="x" /></button>}
              </label>
              <div className="sort">
                <Icon name="sort" />
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                  {sorts.map((s) => <option key={s} value={s}>{sortLabel[s]}</option>)}
                </select>
              </div>
            </header>

            {list.length === 0 ? (
              <div className="empty"><Icon name="car" /><p>{q ? t('empty_search', { q }) : t('empty_cat')}</p></div>
            ) : (
              <div className="grid">
                {list.map((v) => {
                  const why = blocked(v, balance)
                  return (
                    <button key={v.model} className={'card' + (sel === v.model ? ' on' : '') + (why ? ' dim' : '')}
                      onClick={() => { sfx.click(); setSel(v.model) }} onDoubleClick={() => !why && setModal({ kind: 'confirm', v })}>
                      {v.tag && <span className="card-tag">{v.tag}</span>}
                      {v.owned > 0 && <span className="card-owned" title={t('owned', { n: v.owned })}><Icon name="check" /></span>}
                      <VehicleImage v={v} imageUrl={data.imageUrl} className="card-img" />
                      <div className="card-foot">
                        <div className="card-name"><span>{v.brand}</span><b>{v.label}</b></div>
                        <div className="card-price"><Coin />{nf(v.price)}</div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
            <footer className="foot">{t('esc')}</footer>
          </main>

          <Showcase v={selected} balance={balance} limits={limits} imageUrl={data.imageUrl}
            onBuy={(v) => { sfx.click(); setError(null); setModal({ kind: 'confirm', v }) }} />
          <button className="x x-float" onClick={close} aria-label={t('close')}><Icon name="x" /></button>
        </>
      )}

      {/* ───────── modal */}
      {modal && (
        <div className="veil" onMouseDown={(e) => e.target === e.currentTarget && modal.kind === 'confirm' && setModal(null)}>
          {modal.kind === 'done' ? (
            <div className="modal done">
              <VehicleImage v={modal.v} imageUrl={data.imageUrl} className="modal-car" />
              <h3>{t('done_title', { v: modal.v.label })}</h3>
              <p>{t('done_text')}</p>
              <div className="plate"><span>{t('plate')}</span><b>{modal.plate}</b></div>
              <button className="btn-buy" autoFocus onClick={() => setModal(null)}>{t('done')}</button>
            </div>
          ) : (
            <div className="modal">
              <h3>{t('confirm_title', { v: modal.v.label })}</h3>
              <p>{t('confirm_text', { p: nf(modal.v.price), r: nf(Math.max(0, balance - modal.v.price)) })}</p>
              {error && <p className="err"><Icon name="alert" />{error}</p>}
              <div className="row">
                <button className="btn-ghost" disabled={modal.kind === 'busy'} onClick={() => setModal(null)}>{t('cancel')}</button>
                <button className="btn-buy" autoFocus disabled={modal.kind === 'busy' || !!blocked(modal.v, balance)} onClick={() => buy(modal.v)}>
                  {modal.kind === 'busy' ? t('buying') : t('confirm')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

