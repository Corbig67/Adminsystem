/* Browser test only: answers the NUI callbacks with realistic data and shows a small test bar.
   In FiveM (GetParentResourceName exists) none of this runs. */
import { useEffect, useState } from 'react'

const isBrowser = !window.GetParentResourceName
const now = () => Math.floor(Date.now() / 1000)
const DAY = 86400
const SERVER = 'Pendura Roleplay'
const ACCENT = '#DCD923'

const JOBS = [
  { name: 'police', label: 'LSPD', grades: ['Cadet', 'Officer', 'Sergeant', 'Lieutenant', 'Chief'] },
  { name: 'ambulance', label: 'EMS', grades: ['Praktikant', 'Sanitäter', 'Notarzt', 'Chefarzt'] },
  { name: 'mechanic', label: 'LS Customs', grades: ['Azubi', 'Mechaniker', 'Chef'] },
  { name: 'taxi', label: 'Downtown Cab Co.', grades: ['Fahrer', 'Chef'] },
  { name: 'vagos', label: 'Los Santos Vagos', grades: ['Member', 'OG', 'Boss'] },
  { name: 'unemployed', label: 'Arbeitslos', grades: ['Bürger'] },
].map((j) => ({ ...j, grades: j.grades.map((label, grade) => ({ grade, label })) }))
const G: Record<string, [string, string, number]> = {
  projektleitung: ['Projektleitung', '#F0564F', 100], admin: ['Admin', '#C9CED6', 70], moderator: ['Moderator', '#6EA8FF', 50], support: ['Support', '#5BD38A', 30],
}
const RAW: [number, string, string, string, string, number, number, boolean?][] = [
  [1, 'Noah', 'Noah Becker', 'projektleitung', 'police', 4, 28, true], [3, 'Kxra', 'Mila Hart', 'admin', 'unemployed', 0, 41, true],
  [7, 'LennoxTV', 'Lenny Graf', 'user', 'police', 1, 63], [8, 'vynn', 'Vincent Moore', 'user', 'vagos', 2, 88], [11, 'Jxnas', 'Jonas Weber', 'support', 'ambulance', 1, 35, false],
  [12, 'emmaa', 'Emma Krüger', 'user', 'ambulance', 2, 52], [14, 'TheRealMax', 'Max Engel', 'user', 'mechanic', 1, 140], [15, 'Hanna_W', 'Hanna Wolf', 'user', 'taxi', 0, 71],
  [17, 'Paul.exe', 'Paul Winter', 'user', 'unemployed', 0, 210], [18, 'JoeyWave', 'Joey Brandt', 'moderator', 'police', 3, 46, true], [21, 'Kemal_RP', 'Kemal Aydin', 'user', 'vagos', 0, 95],
  [22, 'leaa', 'Lea Vogt', 'user', 'mechanic', 0, 58], [25, 'finn', 'Finn Brandt', 'user', 'taxi', 1, 77], [26, 'Sara P', 'Sara Pohl', 'user', 'unemployed', 0, 102],
]
const job = (n: string) => JOBS.find((j) => j.name === n)!
/** stand-in for Discord profile pictures (real ones come from cdn.discordapp.com) */
const pic = (h: number, letter: string) => 'data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},70%,58%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360},70%,32%)"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/><circle cx="32" cy="25" r="11" fill="rgba(255,255,255,.85)"/><path d="M12 60c3-13 11-19 20-19s17 6 20 19z" fill="rgba(255,255,255,.85)"/><text x="50" y="58" font-size="13" font-family="Arial" font-weight="700" fill="rgba(0,0,0,.35)">${letter}</text></svg>`)
const WITH_PIC: Record<number, number> = { 1: 52, 3: 300, 7: 200, 11: 140, 12: 330, 14: 20, 18: 215, 22: 270, 25: 90 }
const players = RAW.map(([id, name, char, group, jobName, grade, ping, duty]) => {
  const j = job(jobName), g = G[group]
  return { id, name, char, group, groupLabel: g?.[0], groupColor: g?.[1], level: g?.[2] ?? 0, job: jobName, jobLabel: j.label,
    grade: j.grades[grade].label, ping, duty: !!duty, money: 1200 + id * 333, bank: 14000 + id * 2711, discord: `3021${id}88012345`,
    avatar: WITH_PIC[id] != null ? pic(WITH_PIC[id], name[0]) : null }
})
const feed = [
  { category: 'Bans', title: 'Spieler gebannt', text: '**Admin:** Kxra (ID 3)\n**Spieler:** Modder123\n**Grund:** Modmenü', time: now() - 300 },
  { category: 'Refunds', title: 'Rückerstattung', text: 'Noah hat Ticket #41 (emmaa) genehmigt.', time: now() - 900 },
  { category: 'Teleport', title: 'Spieler geholt', text: 'JoeyWave hat Paul.exe geholt.', time: now() - 1500 },
  { category: 'Aduty', title: 'Admin-Dienst', text: 'Kxra ist in den Dienst gegangen.', time: now() - 2400 },
  { category: 'Warns', title: 'Verwarnung', text: '**Spieler:** TheRealMax\n**Grund:** Fail-RP an der Bank', time: now() - 4000 },
  { category: 'Console', title: 'Konsolen-Befehl', text: 'Noah\n`ensure pulse_hud`', time: now() - 7200 },
]
type Msg = { author: string; staff: number; text: string; created: number }
const tickets: { id: number; status: string; refundStatus: string; messages: Msg[]; [k: string]: unknown }[] = [
  { id: 44, name: 'Hanna_W', category: 'refund', text: 'Bin beim Server-Restart gestorben und habe meine Sachen verloren. Hatte 2 Verbandskästen und eine Pistole dabei.', status: 'open',
    refund: { money: 4500, account: 'money', items: [{ name: 'bandage', amount: 2 }, { name: 'phone', amount: 1 }], weapons: 'WEAPON_PISTOL' }, refundStatus: 'pending', created: now() - 1800, updated: now() - 1800, online: 15, messages: [] },
  { id: 43, name: 'Paul.exe', category: 'report', text: 'Spieler ID 21 hat mich ohne RP am Würfelpark überfahren.', status: 'claimed', claimedBy: 'JoeyWave', refundStatus: 'none',
    created: now() - 5400, updated: now() - 1200, online: 17, messages: [{ author: 'JoeyWave', staff: 1, text: 'Danke für die Meldung, ich schaue mir das an. Hast du einen Clip?', created: now() - 1200 }] },
  { id: 42, name: 'leaa', category: 'bug', text: 'Die Garage am Würfelpark lädt meine Fahrzeuge nicht.', status: 'open', refundStatus: 'none', created: now() - 9000, updated: now() - 9000, online: 22, messages: [] },
]
const bans = [
  { id: 33, name: 'xX_Nightcore', reason: 'Anti Noclip', admin: 'Anticheat', created: now() - 120, expires: null, active: true, source: 'anticheat', details: 'ElectronAC: NoClip detected (distance 48.2m in 0.4s)' },
  { id: 32, name: 'DerBlauePeter', reason: 'Massen-RDM am Würfelpark', admin: 'Noah (txAdmin)', created: now() - 1800, expires: now() + 3 * DAY, active: true, source: 'txadmin', ref: 'BAAA-1234', details: '3 Tage' },
  { id: 31, name: 'Modder123', reason: 'Anti Godmode', admin: 'Anticheat', created: now() - 300, expires: null, active: true, source: 'anticheat', details: 'ElectronAC: Godmode (health not decreasing)' },
  { id: 30, name: 'xXTrollXx', reason: 'Massen-RDM am Legion Square', admin: 'JoeyWave', created: now() - 2 * DAY, expires: now() + 5 * DAY, active: true, source: 'menu' },
  { id: 27, name: 'Bennyy', reason: 'Beleidigung im Support', admin: 'Noah', created: now() - 20 * DAY, expires: now() - 13 * DAY, active: false, source: 'menu' },
]
const wl = [
  { identifier: 'discord:302199884455661122', name: 'NewPlayer_Tom', status: 'pending', added_by: null, updated: now() - 600 },
  { identifier: 'discord:302199884455661199', name: 'Ayla', status: 'pending', added_by: null, updated: now() - 3600 },
  { identifier: 'discord:302199884455660001', name: 'Kxra', status: 'accepted', added_by: 'Noah', updated: now() - 30 * DAY },
]
const PROTECTED = ['es_extended', 'oxmysql', 'chat', 'spawnmanager', 'monitor', 'pulse_admin']
const resources = ['es_extended', 'oxmysql', 'pulse_admin', 'pulse_core', 'pulse_hud', 'pulse_inventory', 'pulse_loadingscreen', 'pulse_copnet', 'pulse_drohnen', 'pma-voice', 'esx_garage', 'esx_vehicleshop', 'chat', 'spawnmanager', 'monitor']
  .map((name, i) => ({ name, state: i === 10 ? 'stopped' : 'started', protected: PROTECTED.includes(name), version: `1.${i % 4}.0`, author: name.startsWith('pulse') ? 'Corbig' : '' }))
const consoleLines = [
  { c: 'citizen-server-impl', m: 'Server license key authentication succeeded. Welcome!' },
  { c: 'resources', m: 'Found 214 resources.' },
  { c: 'script:pulse_core', m: '[pulse_core] gestartet · ESX ok · Datenbank ok' },
  { c: 'script:vr_admin', m: '[vr_admin] started · ESX ok · database ok · 5 groups' },
]
const me = { id: 1, name: 'Noah', group: 'projektleitung', rank: 'Projektleitung', color: '#F0564F', level: 100, perms: ['*'], duty: true, avatar: pic(52, 'N'),
  whitelist: true, maintenance: false, console: true, restart: null as null | { at: number; reason: string } }

const ok = (data: unknown) => ({ ok: true, data })
const bad = (error: string) => ({ ok: false, error })
const post = (action: string, data: unknown) => window.postMessage({ action, data }, '*')

export function mockNui(event: string, d: any): unknown {
  if (event === 'ticket') {
    if (d.name === 'mine') return ok(tickets.slice(0, 2))
    if (d.name === 'create') return d.data?.text?.length >= 5 ? ok({ id: 45 }) : bad('Bitte beschreib dein Anliegen etwas genauer.')
    return ok(true)
  }
  if (event !== 'req') return { ok: true }
  const x = d.data || {}
  switch (d.name) {
    case 'dashboard': return ok({ players: players.length, maxPlayers: 128, staff: 4, duty: 3, tickets: 3, refunds: 1, bans: 2, warnsToday: 4, whitelistPending: 2, feed, restart: me.restart })
    case 'players': return ok(players)
    case 'player': {
      const p = players.find((q) => q.id === x.id)
      if (!p) return bad('Der Spieler ist nicht mehr online.')
      return ok({ ...p, health: 176, armour: 40, identifier: 'char1:abc',
        identifiers: { license: 'license:7c1f4e2d9a8b6c5d4e3f', discord: 'discord:' + p.discord, fivem: 'fivem:1180' + p.id },
        accounts: [{ name: 'money', label: 'Bargeld', money: p.money }, { name: 'bank', label: 'Bank', money: p.bank }, { name: 'black_money', label: 'Schwarzgeld', money: 0 }],
        warns: p.id === 14 ? [{ id: 9, reason: 'Fail-RP an der Bank', admin: 'JoeyWave', created: now() - 4000 }, { id: 4, reason: 'Powergaming', admin: 'Kxra', created: now() - 9 * DAY }] : [] })
    }
    case 'jobs': return ok(JOBS)
    case 'factions': return ok(JOBS.map((j) => ({ name: j.name, label: j.label, grades: j.grades.length,
      online: players.filter((p) => p.job === j.name).map((p) => ({ id: p.id, name: p.name, char: p.char, grade: p.grade, duty: p.duty, avatar: p.avatar })) }))
      .sort((a, b) => b.online.length - a.online.length))
    case 'tickets': return ok(tickets.filter((tk) => (x.filter === 'closed' ? tk.status === 'closed' : tk.status !== 'closed')))
    case 'ticket': return ok(tickets.find((tk) => tk.id === x.id))
    case 'refund': { const tk = tickets.find((q) => q.id === x.id)!; tk.refundStatus = x.approve ? 'paid' : 'declined'; return ok({ status: tk.refundStatus }) }
    case 'ticketReply': { const tk = tickets.find((q) => q.id === x.id)!; tk.messages.push({ author: 'Noah', staff: 1, text: x.text, created: now() }); tk.status = 'claimed'; return ok(true) }
    case 'bans': return ok(bans)
    case 'txstatus': return ok({ enabled: true, ok: true, admin: 'adminmenu', canBan: true, lastSync: Math.floor(Date.now() / 1000) - 95, imported: 4, lifted: 1 })
    case 'txsync': return ok({ status: { enabled: true, ok: true, admin: 'adminmenu', canBan: true, lastSync: Math.floor(Date.now() / 1000), imported: 5, lifted: 1 }, imported: 1, lifted: 0 })
    case 'whitelist': return ok(wl)
    case 'resources': return ok(resources)
    case 'resource': return ok({ state: x.action === 'stop' ? 'stopped' : 'started' })
    case 'console': return ok({ lines: consoleLines, feed })
    case 'exec': return /^(add_principal|add_ace|quit|exec)/.test(x.command) ? bad(`Der Befehl "${x.command.split(' ')[0]}" ist gesperrt.`) : ok(true)
    case 'logs': return ok(feed.map((f, id) => ({ id, category: f.category, admin: 'Noah', text: `${f.title}: ${f.text}`, created: f.time })))
    case 'settings': return ok({ webhook: '', maintenance: false, whitelist: true, ingame: true })
    case 'aduty': me.duty = !me.duty; return ok({ duty: me.duty })
    case 'restart': me.restart = { at: now() + x.minutes * 60, reason: x.reason || 'Geplanter Neustart' }; return ok({ at: me.restart.at })
    case 'restartCancel': me.restart = null; return ok(true)
    case 'warn': return ok({ count: 3 })
    case 'freeze': return ok({ frozen: true })
    case 'teamchat': setTimeout(() => post('teamchat', { name: 'Noah', id: 1, rank: 'Projektleitung', color: '#F0564F', msg: x.msg, time: now(), avatar: me.avatar }), 100); return ok(true)
    default: return ok(true)
  }
}

export function DevBar() {
  const [locale, setLocale] = useState('de')
  const [shown, setShown] = useState(true)
  useEffect(() => {
    if (!isBrowser) return
    const id = setInterval(() => {   // live list: pings change every 3 s
      players.forEach((p) => { p.ping = Math.max(15, p.ping + Math.round((Math.random() - 0.5) * 20)) })
      post('push', { channel: 'players', kind: 'list', data: [...players] })
    }, 3000)
    if (location.search.includes('open')) setTimeout(() => openAdmin('de'), 50)
    return () => clearInterval(id)
  }, [])
  if (!isBrowser || !shown) return null
  const openAdmin = (l: string) => post('open', { me, locale: l, accent: ACCENT, logo: 'img/logo.png', server: SERVER, tools: { noclip: false, nametags: true },
    categories: ['question', 'bug', 'report', 'refund'], accounts: ['money', 'bank', 'black_money'] })
  return (
    <div className="testbar">
      <b>Browser-Test (nur im Browser sichtbar)</b>
      <button data-t="admin" onClick={() => openAdmin(locale)}>Admin-Menü</button>
      <button data-t="ticket" onClick={() => post('ticket', { tickets: tickets.slice(0, 2), locale, accent: ACCENT, server: SERVER, categories: ['question', 'bug', 'report', 'refund'], accounts: ['money', 'bank', 'black_money'] })}>Ticket (Spieler)</button>
      <button data-t="warn" onClick={() => post('warn', { reason: 'Fail-RP: Du hast die Geiselnahme ignoriert und bist einfach weggefahren.', admin: 'JoeyWave', count: 2, delay: 5, locale, accent: ACCENT, server: SERVER })}>Verwarnung</button>
      <button data-t="tc" onClick={() => post('teamchat', { name: 'JoeyWave', id: 18, rank: 'Moderator', color: '#6EA8FF', msg: 'Kann jemand zur Bank kommen? Verdacht auf Modder.', time: now(), avatar: pic(215, 'J') })}>Teamchat</button>
      <button data-t="en" onClick={() => setLocale(locale === 'de' ? 'en' : 'de')}>{locale === 'de' ? 'English' : 'Deutsch'}</button>
      <button onClick={() => setShown(false)}>Leiste aus</button>
    </div>
  )
}
