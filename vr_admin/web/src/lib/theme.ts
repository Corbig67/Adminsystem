/** Config.Accent (hex) → --accent / --accent-rgb */
export function setAccent(hex?: string) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '')
  if (!m) return
  const root = document.documentElement.style
  root.setProperty('--accent', '#' + m[1] + m[2] + m[3])
  root.setProperty('--accent-rgb', `${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}`)
}
