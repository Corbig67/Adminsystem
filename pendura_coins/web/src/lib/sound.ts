let ctx: AudioContext | null = null
export let soundEnabled = true
export function setSound(on: boolean) { soundEnabled = on }

export function tick(freq = 880, dur = 0.04, vol = 0.04, delay = 0) {
  if (!soundEnabled) return
  try {
    ctx ??= new AudioContext()
    const o = ctx.createOscillator(), g = ctx.createGain()
    const t0 = ctx.currentTime + delay
    o.type = 'triangle'; o.frequency.value = freq
    g.gain.setValueAtTime(vol, t0)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + dur)
  } catch { /* no audio */ }
}
export const sfx = {
  click: () => tick(880, 0.04, 0.03),
  ok: () => { tick(660, 0.06, 0.035); tick(990, 0.08, 0.035, 0.06) },
  error: () => tick(220, 0.14, 0.05),
}
