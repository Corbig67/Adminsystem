import { useEffect, useState } from 'react'
import { fetchNui, useNuiEvent } from '../lib/nui'
import { setLocale, t } from '../lib/i18n'
import { setAccent } from '../lib/theme'
import { Icon } from '../components/Icon'
import type { WarnData } from '../types'

/** Fullscreen warning – "Understood" unlocks after the delay */
export function WarnScreen() {
  const [d, setD] = useState<WarnData | null>(null)
  const [left, setLeft] = useState(0)
  useNuiEvent<WarnData>('warn', (x) => { setLocale(x.locale); setAccent(x.accent); setD(x); setLeft(Math.max(0, Number(x.delay) || 5)) })
  useEffect(() => {
    if (!d || left <= 0) return
    const id = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(id)
  }, [d, left])
  if (!d) return null
  return (
    <section id="warn" role="alertdialog" aria-modal="true" aria-labelledby="warnTitle">
      <div className="warn-box">
        <div className="warn-ic"><Icon name="alert" /></div>
        <h1 id="warnTitle">{t('warn_title')}</h1>
        <div className="sub">{d.server}</div>
        <div className="warn-reason">{d.reason}</div>
        <div className="warn-meta"><span>{t('warn_by')} <b>{d.admin}</b></span><span>{t('warn_count')} <b>#{d.count}</b></span></div>
        <button className="btn warn" disabled={left > 0} onClick={() => { setD(null); fetchNui('warnAck') }}>
          {left > 0 ? t('warn_ok_in', { n: left }) : t('warn_ok')}
        </button>
      </div>
    </section>
  )
}
