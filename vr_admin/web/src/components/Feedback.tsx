import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { t } from '../lib/i18n'
import { sfx } from '../lib/sound'

/* ------------------------------------------------------------------ toasts */
type Toast = { id: number; msg: string; type: 'ok' | 'error' | 'info'; out?: boolean }
type ModalOpts = {
  title: string; text?: string; ok?: string; okClass?: string
  body?: (set: (v: unknown) => void) => ReactNode      // renders fields, reports values via set()
  validate?: (v: unknown) => string | null             // error text or null
}
type Ctx = {
  toast: (msg: string, type?: Toast['type']) => void
  fail: (e: unknown) => void
  modal: <T = unknown>(o: ModalOpts) => Promise<T | null>
  modalOpen: boolean
  closeModal: () => void
}
const FeedbackCtx = createContext<Ctx>(null as unknown as Ctx)
export const useFeedback = () => useContext(FeedbackCtx)

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [m, setM] = useState<{ o: ModalOpts; resolve: (v: unknown) => void } | null>(null)
  const value = useRef<unknown>(true)
  const seq = useRef(0)

  const toast = useCallback((msg: string, type: Toast['type'] = 'info') => {
    const id = ++seq.current
    setToasts((l) => [...l, { id, msg, type }])
    if (type === 'error') sfx.error()
    setTimeout(() => setToasts((l) => l.map((x) => (x.id === id ? { ...x, out: true } : x))), 3400)
    setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), 3700)
  }, [])
  const fail = useCallback((e: unknown) => toast(e instanceof Error ? e.message : String(e), 'error'), [toast])

  const modal = useCallback(<T,>(o: ModalOpts) => new Promise<T | null>((resolve) => {
    value.current = o.body ? undefined : true      // confirm-only dialogs resolve with true
    setM({ o, resolve: resolve as (v: unknown) => void })
  }), [])
  const finish = (v: unknown) => { if (m) { m.resolve(v); setM(null) } }
  const confirm = () => {
    if (!m) return
    const err = m.o.validate ? m.o.validate(value.current) : null
    if (err) return toast(err, 'error')
    sfx.click()
    finish(value.current ?? '')
  }

  return (
    <FeedbackCtx.Provider value={{ toast, fail, modal, modalOpen: !!m, closeModal: () => finish(null) }}>
      {children}
      {m && (
        <div className="modal-layer" onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') confirm() }}>
          <div className="modal" role="dialog" aria-modal="true">
            <h2>{m.o.title}</h2>
            {m.o.text && <p className="modal-text">{m.o.text}</p>}
            {m.o.body?.((v) => { value.current = v })}
            <div className="foot">
              <button className="btn" onClick={() => finish(null)}>{t('cancel')}</button>
              <button className={'btn ' + (m.o.okClass || 'primary')} onClick={confirm}>{m.o.ok || t('confirm')}</button>
            </div>
          </div>
        </div>
      )}
      <div className="toasts">
        {toasts.map((x) => (
          <div key={x.id} className={'toast ' + x.type + (x.out ? ' out' : '')}>
            <Icon name={x.type === 'ok' ? 'check' : x.type === 'error' ? 'alert' : 'info'} />
            <span>{x.msg}</span>
          </div>
        ))}
      </div>
    </FeedbackCtx.Provider>
  )
}

/* ------------------------------------------------------------------ small shared pieces */
export const Loading = () => <div className="loading"><span className="spin" />{t('loading')}</div>
export const Empty = ({ text, icon = 'info' }: { text: string; icon?: string }) => <div className="empty"><Icon name={icon} />{text}</div>

/** autofocus the first field of a modal */
export function useAutoFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => { setTimeout(() => ref.current?.focus(), 40) }, [])
  return ref
}
