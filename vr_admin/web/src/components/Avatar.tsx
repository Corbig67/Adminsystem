import { useState } from 'react'
import { initial } from '../lib/format'

/** Discord profile picture – falls back to the first letter when there is none or it fails to load */
export function Avatar({ src, name, size = 'sm' }: { src?: string | null; name?: string; size?: 'xs' | 'sm' | 'md' | 'lg' }) {
  const [broken, setBroken] = useState<string | null>(null)
  const show = src && broken !== src
  return (
    <span className={'avatar ' + size + (show ? ' img' : '')} aria-hidden="true">
      {show ? <img src={src} alt="" loading="lazy" onError={() => setBroken(src)} /> : initial(name)}
    </span>
  )
}
