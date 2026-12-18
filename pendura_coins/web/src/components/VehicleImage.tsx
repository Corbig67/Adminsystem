import { useEffect, useState } from 'react'
import type { Vehicle } from '../types'

/** Picture chain: own image → html/img/vehicles/<model>.png → image URL → silhouette. */
export function VehicleImage({ v, imageUrl, className }: { v: Vehicle; imageUrl?: string; className?: string }) {
  const sources = [v.image, `img/vehicles/${v.model}.png`, imageUrl ? imageUrl.replace('%s', v.model) : undefined]
    .filter((x): x is string => !!x)
  const [i, setI] = useState(0)
  useEffect(() => setI(0), [v.model])
  if (i >= sources.length) {
    return (
      <svg className={'veh-ph ' + (className ?? '')} viewBox="0 0 240 100" aria-hidden="true">
        <path d="M18 70c0-9 4-13 14-15l28-6c10-12 24-20 46-20h34c20 0 34 8 48 20l24 4c10 2 14 7 14 17v6H18z" />
        <circle cx="66" cy="74" r="13" /><circle cx="180" cy="74" r="13" />
      </svg>
    )
  }
  return <img className={'veh ' + (className ?? '')} src={sources[i]} alt="" draggable={false} onError={() => setI((n) => n + 1)} />
}
