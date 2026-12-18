/* vr_admin · mock.js – browser test only (index.html opened directly). Does nothing in FiveM. */
(function () {
    'use strict';
    var V = window.VR;
    if (!V.IS_BROWSER) return;
    document.body.classList.add('dev');

    var now = Math.floor(Date.now() / 1000), H = 3600, DAY = 86400;
    var JOBS = [
        { name: 'police', label: 'LSPD', grades: [{ grade: 0, label: 'Cadet' }, { grade: 1, label: 'Officer' }, { grade: 2, label: 'Sergeant' }, { grade: 3, label: 'Lieutenant' }, { grade: 4, label: 'Chief' }] },
        { name: 'ambulance', label: 'EMS', grades: [{ grade: 0, label: 'Praktikant' }, { grade: 1, label: 'Sanitäter' }, { grade: 2, label: 'Notarzt' }, { grade: 3, label: 'Chefarzt' }] },
        { name: 'mechanic', label: 'LS Customs', grades: [{ grade: 0, label: 'Azubi' }, { grade: 1, label: 'Mechaniker' }, { grade: 2, label: 'Chef' }] },
        { name: 'taxi', label: 'Downtown Cab Co.', grades: [{ grade: 0, label: 'Fahrer' }, { grade: 1, label: 'Chef' }] },
        { name: 'vagos', label: 'Los Santos Vagos', grades: [{ grade: 0, label: 'Member' }, { grade: 1, label: 'OG' }, { grade: 2, label: 'Boss' }] },
        { name: 'unemployed', label: 'Arbeitslos', grades: [{ grade: 0, label: 'Bürger' }] }
    ];
    var G = { projektleitung: ['Projektleitung', '#E5484D', 100], admin: ['Admin', '#9D5BFF', 70], moderator: ['Moderator', '#3E63DD', 50], support: ['Support', '#3FD37A', 30] };
    var raw = [
        [1, 'Noah', 'Noah Becker', 'projektleitung', 'police', 4, 28, true], [3, 'Kxra', 'Mila Hart', 'admin', 'unemployed', 0, 41, true],
        [7, 'LennoxTV', 'Lenny Graf', 'user', 'police', 1, 63], [8, 'vynn', 'Vincent Moore', 'user', 'vagos', 2, 88], [11, 'Jxnas', 'Jonas Weber', 'support', 'ambulance', 1, 35, false],
        [12, 'emmaa', 'Emma Krüger', 'user', 'ambulance', 2, 52], [14, 'TheRealMax', 'Max Engel', 'user', 'mechanic', 1, 140], [15, 'Hanna_W', 'Hanna Wolf', 'user', 'taxi', 0, 71],
        [17, 'Paul.exe', 'Paul Winter', 'user', 'unemployed', 0, 210], [18, 'JoeyWave', 'Joey Brandt', 'moderator', 'police', 3, 46, true], [21, 'Kemal_RP', 'Kemal Aydin', 'user', 'vagos', 0, 95],
        [22, 'leaa', 'Lea Vogt', 'user', 'mechanic', 0, 58], [25, 'finn', 'Finn Brandt', 'user', 'taxi', 1, 77], [26, 'Sara P', 'Sara Pohl', 'user', 'unemployed', 0, 102]
    ];
    function job(n) { return JOBS.filter(function (j) { return j.name === n; })[0]; }
    var players = raw.map(function (r) {
        var j = job(r[4]), g = G[r[3]];
        return { id: r[0], name: r[1], char: r[2], group: r[3], groupLabel: g && g[0], groupColor: g && g[1], level: g ? g[2] : 0, job: r[4], jobLabel: j.label,
            grade: j.grades[r[5]].label, ping: r[6], duty: !!r[7], money: 1200 + r[0] * 333, bank: 14000 + r[0] * 2711, discord: '3021' + r[0] + '88012345' };
    });
    var feed = [
        { category: 'Bans', title: 'Spieler gebannt', text: '**Admin:** Kxra (ID 3)\n**Spieler:** Modder123\n**Grund:** Modmenü', time: now - 300 },
        { category: 'Refunds', title: 'Rückerstattung', text: 'Noah hat Ticket #41 (emmaa) genehmigt.', time: now - 900 },
        { category: 'Teleport', title: 'Spieler geholt', text: 'JoeyWave hat Paul.exe geholt.', time: now - 1500 },
        { category: 'Aduty', title: 'Admin-Dienst', text: 'Kxra ist in den Dienst gegangen.', time: now - 2400 },
        { category: 'Warns', title: 'Verwarnung', text: '**Spieler:** TheRealMax\n**Grund:** Fail-RP an der Bank', time: now - 4000 },
        { category: 'Console', title: 'Konsolen-Befehl', text: 'Noah\n`ensure pulse_hud`', time: now - 7200 }
    ];
    var tickets = [
        { id: 44, identifier: 'char1:a', name: 'Hanna_W', category: 'refund', text: 'Bin beim Server-Restart gestorben und habe meine Sachen verloren. Hatte 2 Verbandskästen und eine Pistole dabei.', status: 'open',
          refund: { money: 4500, account: 'money', items: [{ name: 'bandage', amount: 2 }, { name: 'phone', amount: 1 }], weapons: 'WEAPON_PISTOL' }, refundStatus: 'pending', created: now - 1800, updated: now - 1800, online: 15, messages: [] },
        { id: 43, identifier: 'char1:b', name: 'Paul.exe', category: 'report', text: 'Spieler ID 21 hat mich ohne RP am Würfelpark überfahren.', status: 'claimed', claimedBy: 'JoeyWave', refundStatus: 'none',
          created: now - 5400, updated: now - 1200, online: 17, messages: [{ author: 'JoeyWave', staff: 1, text: 'Danke für die Meldung, ich schaue mir das an. Hast du einen Clip?', created: now - 1200 }] },
        { id: 42, identifier: 'char1:c', name: 'leaa', category: 'bug', text: 'Die Garage am Würfelpark lädt meine Fahrzeuge nicht.', status: 'open', refundStatus: 'none', created: now - 9000, updated: now - 9000, online: 22, messages: [] }
    ];
    var bans = [
        { id: 31, name: 'Modder123', reason: 'Modmenü (Godmode, Teleport)', admin: 'Kxra', created: now - 300, expires: null, active: true },
        { id: 30, name: 'xXTrollXx', reason: 'Massen-RDM am Legion Square', admin: 'JoeyWave', created: now - 2 * DAY, expires: now + 5 * DAY, active: true },
        { id: 27, name: 'Bennyy', reason: 'Beleidigung im Support', admin: 'Noah', created: now - 20 * DAY, expires: now - 13 * DAY, active: false }
    ];
    var wl = [
        { identifier: 'discord:302199884455661122', name: 'NewPlayer_Tom', status: 'pending', added_by: null, updated: now - 600 },
        { identifier: 'discord:302199884455661199', name: 'Ayla', status: 'pending', added_by: null, updated: now - 3600 },
        { identifier: 'discord:302199884455660001', name: 'Kxra', status: 'accepted', added_by: 'Noah', updated: now - 30 * DAY }
    ];
    var resources = ['es_extended', 'oxmysql', 'pulse_admin', 'pulse_core', 'pulse_hud', 'pulse_inventory', 'pulse_loadingscreen', 'pulse_copnet', 'pulse_drohnen', 'pma-voice', 'esx_garage', 'esx_vehicleshop', 'chat', 'spawnmanager', 'monitor']
        .map(function (n, i) { return { name: n, state: i === 10 ? 'stopped' : 'started', protected: ['es_extended', 'oxmysql', 'chat', 'spawnmanager', 'monitor', 'pulse_admin'].indexOf(n) !== -1, version: '1.' + (i % 4) + '.0', author: n.indexOf('pulse') === 0 ? 'Corbig' : '' }; });
    var consoleLines = [
        { c: 'citizen-server-impl', m: 'Server license key authentication succeeded. Welcome!' },
        { c: 'resources', m: 'Found 214 resources.' },
        { c: 'script:pulse_core', m: '[pulse_core] gestartet · ESX ok · Datenbank ok' },
        { c: 'script:vr_admin', m: '[vr_admin] started · ESX ok · database ok · 5 groups' },
        { c: 'svadhesive', m: 'Authenticating server license key...' }
    ];
    var me = { id: 1, name: 'Noah', group: 'projektleitung', rank: 'Projektleitung', color: '#E5484D', level: 100, perms: ['*'], duty: true, whitelist: true, maintenance: false, console: true, restart: null };

    function ok(d) { return { ok: true, data: d }; }
    function bad(e) { return { ok: false, error: e }; }
    window.__mock = function (name, d) {
        if (name === 'ticket') {
            if (d.name === 'mine') return ok(tickets.slice(0, 2));
            if (d.name === 'create') return d.data.text && d.data.text.length >= 5 ? ok({ id: 45 }) : bad('Bitte beschreib dein Anliegen etwas genauer.');
            return ok(true);
        }
        if (name !== 'req') return { ok: true };
        var a = d.name, x = d.data || {};
        switch (a) {
            case 'dashboard': return ok({ players: players.length, maxPlayers: 128, staff: 4, duty: 3, tickets: 3, refunds: 1, bans: 2, warnsToday: 4, whitelistPending: 2, feed: feed, restart: me.restart });
            case 'players': return ok(players);
            case 'player': {
                var p = players.filter(function (q) { return q.id === x.id; })[0];
                if (!p) return bad('Der Spieler ist nicht mehr online.');
                return ok(Object.assign({}, p, { health: 176, armour: 40, identifier: 'char1:abc', identifiers: { license: 'license:7c1f4e2d9a8b6c5d4e3f', discord: 'discord:' + p.discord, fivem: 'fivem:1180' + p.id, steam: 'steam:110000112ab' + p.id },
                    accounts: [{ name: 'money', label: 'Bargeld', money: p.money }, { name: 'bank', label: 'Bank', money: p.bank }, { name: 'black_money', label: 'Schwarzgeld', money: 0 }],
                    warns: p.id === 14 ? [{ id: 9, reason: 'Fail-RP an der Bank', admin: 'JoeyWave', created: now - 4000 }, { id: 4, reason: 'Powergaming', admin: 'Kxra', created: now - 9 * DAY }] : [] }));
            }
            case 'jobs': return ok(JOBS);
            case 'factions': return ok(JOBS.map(function (j) {
                var on = players.filter(function (p) { return p.job === j.name; }).map(function (p) { return { id: p.id, name: p.name, char: p.char, grade: p.grade, duty: p.duty }; });
                return { name: j.name, label: j.label, grades: j.grades.length, online: on };
            }).sort(function (a, b) { return b.online.length - a.online.length; }));
            case 'tickets': return ok(tickets.filter(function (t) { return x.filter === 'closed' ? t.status === 'closed' : t.status !== 'closed'; }));
            case 'ticket': return ok(tickets.filter(function (t) { return t.id === x.id; })[0]);
            case 'refund': { var t = tickets.filter(function (q) { return q.id === x.id; })[0]; t.refundStatus = x.approve ? 'paid' : 'declined'; return ok({ status: t.refundStatus }); }
            case 'ticketReply': { var tt = tickets.filter(function (q) { return q.id === x.id; })[0]; tt.messages.push({ author: 'Noah', staff: 1, text: x.text, created: Math.floor(Date.now() / 1000) }); tt.status = 'claimed'; return ok(true); }
            case 'bans': return ok(bans);
            case 'whitelist': return ok(wl);
            case 'resources': return ok(resources);
            case 'resource': return ok({ state: x.action === 'stop' ? 'stopped' : 'started' });
            case 'console': return ok({ lines: consoleLines, feed: feed });
            case 'exec': return /^(add_principal|add_ace|quit|exec)/.test(x.command) ? bad('Der Befehl "' + x.command.split(' ')[0] + '" ist gesperrt.') : ok(true);
            case 'logs': return ok(feed.map(function (f, i) { return { id: i, category: f.category, admin: 'Noah', text: f.title + ': ' + f.text, created: f.time }; }));
            case 'settings': return ok({ webhook: '', maintenance: false, whitelist: true, ingame: true });
            case 'aduty': me.duty = !me.duty; return ok({ duty: me.duty });
            case 'restart': me.restart = { at: now + x.minutes * 60, reason: x.reason || 'Geplanter Neustart' }; return ok({ at: me.restart.at });
            case 'restartCancel': me.restart = null; return ok(true);
            case 'warn': return ok({ count: 3 });
            case 'freeze': return ok({ frozen: true });
            case 'teamchat': setTimeout(function () { window.postMessage({ action: 'teamchat', data: { name: 'Noah', id: 1, rank: 'Projektleitung', color: '#E5484D', msg: x.msg, time: Math.floor(Date.now() / 1000) } }, '*'); }, 100); return ok(true);
            default: return ok(true);
        }
    };

    var bar = document.createElement('div');
    bar.className = 'testbar';
    bar.innerHTML = '<b>Browser-Test (nur im Browser sichtbar)</b><button data-t="admin">Admin-Menü</button><button data-t="ticket">Ticket (Spieler)</button>' +
        '<button data-t="warn">Verwarnung</button><button data-t="tc">Teamchat</button><button data-t="en">English</button><button data-t="hide">Leiste aus</button>';
    document.body.appendChild(bar);
    var locale = 'de';
    function send(m) { window.postMessage(m, '*'); }
    function openAdmin() { send({ action: 'open', data: { me: me, locale: locale, accent: '#9D5BFF', logo: 'img/logo.png', server: 'Pulse RP', tools: { noclip: false, nametags: true }, categories: ['question', 'bug', 'report', 'refund'], accounts: ['money', 'bank', 'black_money'] } }); }
    bar.addEventListener('click', function (e) {
        var t = e.target.dataset.t; if (!t) return;
        if (t === 'admin') openAdmin();
        if (t === 'ticket') send({ action: 'ticket', data: { tickets: tickets.slice(0, 2), locale: locale, accent: '#9D5BFF', server: 'Pulse RP', categories: ['question', 'bug', 'report', 'refund'], accounts: ['money', 'bank', 'black_money'] } });
        if (t === 'warn') send({ action: 'warn', data: { reason: 'Fail-RP: Du hast die Geiselnahme ignoriert und bist einfach weggefahren.', admin: 'JoeyWave', count: 2, delay: 5, locale: locale, accent: '#9D5BFF', server: 'Pulse RP' } });
        if (t === 'tc') send({ action: 'teamchat', data: { name: 'JoeyWave', id: 18, rank: 'Moderator', color: '#3E63DD', msg: 'Kann jemand zur Bank kommen? Verdacht auf Modder.', time: Math.floor(Date.now() / 1000) } });
        if (t === 'en') { locale = locale === 'de' ? 'en' : 'de'; e.target.textContent = locale === 'de' ? 'English' : 'Deutsch'; }
        if (t === 'hide') bar.remove();
    });
    // live list simulation: ping changes every 3 s
    setInterval(function () {
        players.forEach(function (p) { p.ping = Math.max(15, p.ping + Math.round((Math.random() - .5) * 20)); });
        send({ action: 'push', data: { channel: 'players', kind: 'list', data: players } });
    }, 3000);
    if (location.search.indexOf('open') !== -1) setTimeout(openAdmin, 50);
})();
