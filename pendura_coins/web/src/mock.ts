import type { BuyResult, OpenData, Vehicle } from './types'

const s = (speed: number, accel: number, brake: number, seats = 2, cls = 7) => ({ speed, accel, brake, seats, class: cls })
const vehicles: Vehicle[] = [
  { model: 'zentorno', label: 'Zentorno', brand: 'Pegassi', category: 'super', price: 2500, tag: 'Beliebt', once: false, owned: 1, stats: s(253, .38, 1.0) },
  { model: 't20', label: 'T20', brand: 'Progen', category: 'super', price: 2800, once: false, owned: 0, stats: s(256, .37, 1.05) },
  { model: 'krieger', label: 'Krieger', brand: 'Benefactor', category: 'super', price: 3400, tag: 'Neu', once: false, owned: 0, stats: s(262, .41, 1.2) },
  { model: 'emerus', label: 'Emerus', brand: 'Progen', category: 'super', price: 3100, once: false, owned: 0, stats: s(258, .4, 1.15) },
  { model: 'comet6', label: 'Comet S2', brand: 'Pfister', category: 'sport', price: 1600, once: false, owned: 0, stats: s(236, .33, .95, 2, 6) },
  { model: 'jugular', label: 'Jugular', brand: 'Ocelot', category: 'sport', price: 1400, once: false, owned: 0, stats: s(231, .32, .9, 4, 6) },
  { model: 'sultanrs', label: 'Sultan RS', brand: 'Karin', category: 'sport', price: 1200, once: false, owned: 0, stats: s(224, .3, .85, 4, 6) },
  { model: 'dominator7', label: 'Dominator ASP', brand: 'Vapid', category: 'muscle', price: 1100, once: false, owned: 0, stats: s(222, .31, .7, 2, 4) },
  { model: 'gauntlet4', label: 'Gauntlet Hellfire', brand: 'Bravado', category: 'muscle', price: 1300, once: false, owned: 0, stats: s(229, .34, .72, 2, 4) },
  { model: 'baller7', label: 'Baller ST', brand: 'Gallivanter', category: 'suv', price: 1500, once: false, owned: 0, stats: s(205, .25, .6, 4, 2) },
  { model: 'patriot3', label: 'Patriot Mil-Spec', brand: 'Mammoth', category: 'suv', price: 1700, tag: 'Limitiert', once: false, stock: 25, left: 3, owned: 0, stats: s(180, .2, .55, 4, 2) },
  { model: 'shinobi', label: 'Shinobi', brand: 'Nagasaki', category: 'bikes', price: 900, once: true, owned: 0, stats: s(241, .45, 1.1, 2, 8) },
  { model: 'hakuchou2', label: 'Hakuchou Drag', brand: 'Shitzu', category: 'bikes', price: 1000, once: false, owned: 0, stats: s(248, .47, 1.0, 2, 8) },
]

const now = Math.floor(Date.now() / 1000)
let balance = 2650

export const mockOpen: OpenData = {
  balance, spent: 2500, vehicles,
  categories: [
    { id: 'super', label: 'Supersportwagen' }, { id: 'sport', label: 'Sportwagen' }, { id: 'muscle', label: 'Muscle' },
    { id: 'suv', label: 'SUV & Offroad' }, { id: 'bikes', label: 'Motorräder' },
  ],
  history: [
    { amount: -2500, balance: 650, action: 'buy', detail: 'zentorno', label: 'Zentorno', plate: 'PDR 4821', t: now - 3600 * 26 },
    { amount: 2000, balance: 3150, action: 'topup', detail: 'Tebex', t: now - 3600 * 27 },
    { amount: 150, balance: 1150, action: 'admin', detail: 'Event-Gewinn', t: now - 3600 * 24 * 6 },
    { amount: 1000, balance: 1000, action: 'topup', detail: 'Tebex', t: now - 3600 * 24 * 9 },
  ],
  locale: 'de', serverName: 'Pendura Roleplay', logo: 'img/logo.png', accent: '#DCD923', sounds: true,
  imageUrl: 'https://docs.fivem.net/vehicles/%s.webp',
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function mockNui(event: string, data: unknown): Promise<unknown> {
  if (event === 'buy') {
    await wait(700)
    const v = vehicles.find((x) => x.model === (data as { model: string }).model)
    if (!v) return { ok: false, error: 'Dieses Fahrzeug gibt es im Shop nicht.' } satisfies BuyResult
    if (balance < v.price) return { ok: false, error: `Dir fehlen ${v.price - balance} Coins.` } satisfies BuyResult
    balance -= v.price
    const plate = 'PDR ' + String(Math.floor(1000 + Math.random() * 8999))
    mockOpen.history.unshift({ amount: -v.price, balance, action: 'buy', detail: v.model, label: v.label, plate, t: Math.floor(Date.now() / 1000) })
    return { ok: true, balance, plate, label: v.label } satisfies BuyResult
  }
  if (event === 'history') return mockOpen.history
  return {}
}
