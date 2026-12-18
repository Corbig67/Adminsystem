/* vr_admin · pages.js – all menu pages except tickets (tickets.js) */
(function () {
    'use strict';
    var V = window.VR, S = V.S, esc = V.esc, icon = V.icon, req = V.req;

    function loading(root) { root.innerHTML = '<div class="loading"><span class="spin"></span>' + T('loading') + '</div>'; }
    function empty(text, ic) { return '<div class="empty">' + icon(ic || 'info') + esc(text) + '</div>'; }
    function pingClass(p) { return p < 80 ? 'ping-good' : p < 160 ? 'ping-mid' : 'ping-bad'; }
    function rankPill(p) { return p.groupLabel ? '<span class="rank" style="color:' + esc(p.groupColor || 'var(--accent)') + '">' + esc(p.groupLabel) + '</span>' : '<span class="muted">' + esc(p.group || 'user') + '</span>'; }

    var CAT_ICON = { Bans: 'ban', Warns: 'alert', Kicks: 'boot', Teleport: 'goto', Revive: 'heart', Money: 'cash', Weapons: 'gun',
        Jobs: 'brief', Tickets: 'ticket', Refunds: 'refund', Aduty: 'shield', Noclip: 'noclip', Console: 'terminal', Server: 'server',
        Resources: 'box', Announce: 'megaphone', Whitelist: 'list', Groups: 'crown', Security: 'lock' };

    function feedItem(f) {
        return '<div class="feed-item"><span class="ic">' + icon(CAT_ICON[f.category] || 'info') + '</span><div style="min-width:0;flex:1">' +
            '<b>' + esc(f.title) + '</b><p>' + esc(String(f.text || '').replace(/\*\*/g, '').replace(/<@\d+>/g, '')) + '</p></div><time>' + V.ago(f.time) + '</time></div>';
    }

    // ================================================================ DASHBOARD
    V.page('dashboard', {
        perm: 'menu', icon: 'dash', group: 'overview',
        render: function (root) {
            loading(root);
            var self = this;
            req('dashboard').then(function (d) {
                self.root = root;
                var html = '';
                if (d.restart) html += '<div class="restart-bar">' + icon('alert') + T('restart_planned', { time: V.date(d.restart.at), reason: d.restart.reason }) + '</div>';
                html += '<div class="stats">' +
                    '<div class="card stat hl">' + icon('users') + '<span class="label">' + T('st_players') + '</span><b data-live="players">' + d.players + '<small>/ ' + d.maxPlayers + '</small></b></div>' +
                    '<div class="card stat">' + icon('shield') + '<span class="label">' + T('st_staff') + '</span><b>' + d.staff + '<small>' + T('st_on_duty', { n: d.duty }) + '</small></b></div>' +
                    '<div class="card stat">' + icon('ticket') + '<span class="label">' + T('st_tickets') + '</span><b>' + d.tickets + '<small>' + T('st_refunds', { n: d.refunds }) + '</small></b></div>' +
                    '<div class="card stat">' + icon('ban') + '<span class="label">' + T('st_bans') + '</span><b>' + d.bans + '<small>' + T('st_warns_today', { n: d.warnsToday }) + '</small></b></div>' +
                    '</div>';
                html += '<div class="dash"><div class="card"><div class="card-h"><h3>' + T('recent_actions') + '</h3><span class="sp"></span><small>' + T('live') + '</small></div>' +
                    '<div class="feed" id="dashFeed">' + ((d.feed || []).length ? d.feed.map(feedItem).join('') : empty(T('no_actions'))) + '</div></div>' +
                    '<div class="card"><div class="card-h"><h3>' + T('online_staff') + '</h3></div><div class="list" id="dashStaff"></div></div></div>';
                if (d.whitelistPending) V.badge('whitelist', d.whitelistPending);
                if (d.tickets) V.badge('tickets', d.tickets);
                root.innerHTML = html;
                self.staff();
                if (!S.players.length && V.has('players')) req('players').then(function (l) { S.players = l; self.staff(); }).catch(function () {});
            }).catch(function (e) { root.innerHTML = empty(e.message, 'alert'); });
        },
        staff: function () {
            var el = document.getElementById('dashStaff'); if (!el) return;
            var staff = S.players.filter(function (p) { return p.groupLabel; }).sort(function (a, b) { return b.level - a.level; });
            el.innerHTML = staff.length ? staff.map(function (p) {
                return '<div class="tr" style="grid-template-columns:44px 1fr auto"><span class="idb">' + p.id + '</span><div class="name"><b>' + esc(p.name) + '</b>' + rankPill(p) + '</div>' +
                    (p.duty ? '<span class="pill ok"><i class="dot"></i>' + T('duty') + '</span>' : '<span class="pill">' + T('off_duty') + '</span>') + '</div>';
            }).join('') : empty(T('no_staff'), 'shield');
            var live = document.querySelector('[data-live=players]');
            if (live && S.players.length) live.firstChild.nodeValue = S.players.length;
        },
        push: function (ch, kind, data) {
            if (ch === 'players') this.staff();
            if (ch === 'logs' && kind === 'feed') {
                var f = document.getElementById('dashFeed');
                if (f) { if (f.querySelector('.empty')) f.innerHTML = ''; f.insertAdjacentHTML('afterbegin', feedItem(data)); }
            }
        }
    });

    // ================================================================ PLAYERS
    var Players = {
        sel: null, detail: null, q: '',
        render: function (root) {
            var self = this;
            root.innerHTML = '<div class="players card"><div class="card-b" style="padding-bottom:0"><div class="toolbar">' +
                '<label class="search grow">' + icon('search') + '<input class="input" id="pq" placeholder="' + T('search_players') + '" value="' + esc(this.q) + '"></label>' +
                '<span class="pill acc" id="pcount"></span></div></div>' +
                '<div class="tr head-row"><span>ID</span><span>' + T('col_name') + '</span><span>' + T('col_job') + '</span><span>' + T('col_rank') + '</span><span>Ping</span><span>' + T('col_duty') + '</span></div>' +
                '<div class="list-wrap" id="plist"></div></div><div class="drawer card" id="pdrawer"></div>';
            root.querySelector('#pq').addEventListener('input', function () { self.q = this.value.toLowerCase(); self.list(); });
            root.querySelector('#plist').addEventListener('click', function (e) {
                var r = e.target.closest('[data-id]'); if (!r) return;
                self.select(Number(r.dataset.id));
            });
            root.querySelector('#pdrawer').addEventListener('click', function (e) { self.action(e); });
            if (S.players.length) this.list();
            req('players').then(function (list) { S.players = list; self.list(); }).catch(V.fail);
            this.drawer();
        },
        list: function () {
            var el = document.getElementById('plist'); if (!el) return;
            var q = this.q, sel = this.sel;
            var rows = S.players.filter(function (p) {
                return !q || String(p.id) === q || (p.name || '').toLowerCase().indexOf(q) !== -1 || (p.char || '').toLowerCase().indexOf(q) !== -1 ||
                    (p.jobLabel || '').toLowerCase().indexOf(q) !== -1;
            });
            document.getElementById('pcount').textContent = T('n_online', { n: S.players.length });
            el.innerHTML = rows.length ? rows.map(function (p) {
                return '<div class="tr click' + (p.id === sel ? ' sel' : '') + '" data-id="' + p.id + '"><span class="idb">' + p.id + '</span>' +
                    '<div class="name"><b>' + esc(p.name) + '</b><small>' + esc(p.char || '–') + '</small></div>' +
                    '<div class="name"><b>' + esc(p.jobLabel || '–') + '</b><small>' + esc(p.grade || '') + '</small></div>' +
                    '<div>' + rankPill(p) + '</div><span class="' + pingClass(p.ping) + '">' + p.ping + '</span>' +
                    '<span>' + (p.duty ? '<span class="pill ok"><i class="dot"></i></span>' : '<span class="muted">–</span>') + '</span></div>';
            }).join('') : empty(T('no_players'), 'users');
        },
        select: function (id) {
            var self = this;
            this.sel = id; this.detail = null;
            this.list(); this.drawer(true);
            req('player', { id: id }).then(function (d) { if (self.sel === id) { self.detail = d; self.drawer(); } }).catch(function (e) { V.fail(e); self.sel = null; self.drawer(); });
        },
        drawer: function (busy) {
            var el = document.getElementById('pdrawer'); if (!el) return;
            if (!this.sel) { el.innerHTML = empty(T('pick_player'), 'user'); return; }
            if (busy || !this.detail) { loading(el); return; }
            var d = this.detail, A = [];
            function a(key, ic, perm, cls) { if (V.has(perm)) A.push('<button class="act ' + (cls || '') + '" data-a="' + key + '">' + icon(ic) + T('a_' + key) + '</button>'); }
            a('goto', 'goto', 'teleport'); a('bring', 'bring', 'teleport'); a('back', 'back', 'teleport');
            a('revive', 'heart', 'revive'); a('heal', 'plus', 'heal'); a('freeze', 'snow', 'freeze');
            a('spectate', 'eye', 'spectate'); a('money', 'cash', 'money'); a('weapon', 'gun', 'weapons');
            a('job', 'brief', 'jobs'); a('warn', 'alert', 'warn', 'bad'); a('kick', 'boot', 'kick', 'bad'); a('ban', 'ban', 'ban', 'bad');
            var ids = d.identifiers || {};
            var accounts = (d.accounts || []).map(function (x) { return '<div><span class="label">' + esc(x.label || x.name) + '</span><b>' + V.money(x.money) + '</b></div>'; }).join('');
            el.innerHTML = '<div class="pd-head"><span class="pd-av">' + esc(V.initials(d.name)) + '</span><div style="min-width:0;flex:1"><b>' + esc(d.name) + ' <span class="idb">#' + d.id + '</span></b>' +
                '<small>' + esc(d.char || '–') + ' · ' + esc(d.jobLabel || '–') + ' (' + esc(d.grade || '') + ')</small><div style="margin-top:4px">' + rankPill(d) + '</div></div>' +
                '<button class="icon-btn" data-a="refresh" title="' + T('refresh') + '">' + icon('refresh') + '</button></div>' +
                '<div class="scroll"><div class="kv"><div><span class="label">' + T('health') + '</span><b>' + Math.max(0, d.health - 100) + '%</b></div>' +
                '<div><span class="label">' + T('armour') + '</span><b>' + d.armour + '%</b></div><div><span class="label">Ping</span><b class="' + pingClass(d.ping) + '">' + d.ping + '</b></div>' + accounts + '</div>' +
                '<div class="label" style="margin-bottom:8px">' + T('actions') + '</div><div class="acts">' + A.join('') + '</div>' +
                '<div class="label" style="margin-bottom:8px">' + T('warnings') + ' (' + (d.warns || []).length + ')</div>' +
                ((d.warns || []).length ? d.warns.map(function (w) {
                    return '<div class="warn-item"><p>' + esc(w.reason) + '<small>' + esc(w.admin) + ' · ' + V.date(w.created) + '</small></p>' +
                        (V.has('ban') ? '<button class="icon-btn danger" data-a="delwarn" data-w="' + w.id + '">' + icon('trash') + '</button>' : '') + '</div>';
                }).join('') : '<p class="muted" style="margin-bottom:14px">' + T('no_warnings') + '</p>') +
                '<div class="label" style="margin:14px 0 6px">' + T('identifiers') + '</div><div class="ids">' +
                Object.keys(ids).map(function (k) { return '<div><span>' + esc(k) + '</span><code>' + esc(String(ids[k]).replace(/^\w+:/, '')) + '</code></div>'; }).join('') + '</div></div>';
        },
        action: function (e) {
            var b = e.target.closest('[data-a]'); if (!b) return;
            var self = this, d = this.detail, a = b.dataset.a, id = this.sel;
            if (!d) return;
            var done = function (msg) { return function () { V.toast(msg || T('done'), 'ok'); }; };
            switch (a) {
                case 'refresh': return this.select(id);
                case 'goto': case 'bring': case 'back': case 'revive': case 'heal': case 'spectate':
                    return req(a, { id: id }).then(done(T('done_' + a, { name: d.name }))).catch(V.fail);
                case 'freeze':
                    return req('freeze', { id: id }).then(function (r) { V.toast(T(r.frozen ? 'done_freeze' : 'done_unfreeze', { name: d.name }), 'ok'); }).catch(V.fail);
                case 'delwarn':
                    return V.modal({ title: T('delete_warning'), text: T('delete_warning_q'), ok: T('delete'), okClass: 'bad' }).then(function (ok) {
                        if (ok) req('deleteWarn', { id: Number(b.dataset.w) }).then(function () { self.select(id); }).catch(V.fail);
                    });
                case 'kick':
                    return V.modal({ title: T('a_kick') + ' · ' + d.name, body: '<div class="field"><span class="label">' + T('reason') + '</span><input class="input" id="mReason"></div>',
                        ok: T('a_kick'), okClass: 'bad', collect: function (r) { return { reason: r.querySelector('#mReason').value }; } })
                        .then(function (v) { if (v) req('kick', { id: id, reason: v.reason }).then(done(T('done_kick', { name: d.name }))).catch(V.fail); });
                case 'warn':
                    return V.modal({ title: T('a_warn') + ' · ' + d.name, text: T('warn_hint'), body: '<div class="field"><span class="label">' + T('reason') + '</span><textarea class="textarea" id="mReason"></textarea></div>',
                        ok: T('a_warn'), okClass: 'warn', collect: function (r) { var v = r.querySelector('#mReason').value.trim(); if (!v) throw new Error(T('reason_required')); return v; } })
                        .then(function (v) { if (v) req('warn', { id: id, reason: v }).then(function (r) { V.toast(T('done_warn', { name: d.name, n: r.count }), 'ok'); self.select(id); }).catch(V.fail); });
                case 'ban': return this.banModal(d);
                case 'money': return this.moneyModal(d);
                case 'weapon': return this.weaponModal(d);
                case 'job': return this.jobModal(d);
            }
        },
        banModal: function (d) {
            var P = [[1, '1h'], [6, '6h'], [24, '1d'], [72, '3d'], [168, '7d'], [720, '30d'], [0, T('permanent')]];
            V.modal({
                title: T('a_ban') + ' · ' + d.name, ok: T('a_ban'), okClass: 'bad',
                body: '<div class="field"><span class="label">' + T('reason') + '</span><textarea class="textarea" id="mReason"></textarea></div>' +
                    '<span class="label">' + T('duration') + '</span><div class="presets" id="mDur" style="margin-top:6px">' +
                    P.map(function (p, i) { return '<button data-h="' + p[0] + '" class="' + (i === 2 ? 'on' : '') + '">' + p[1] + '</button>'; }).join('') + '</div>' +
                    '<div class="field"><span class="label">' + T('custom_hours') + '</span><input class="input" id="mHours" type="number" min="0" placeholder="24"></div>',
                onOpen: function (r) {
                    r.querySelector('#mDur').addEventListener('click', function (e) {
                        var b = e.target.closest('[data-h]'); if (!b) return;
                        r.querySelectorAll('#mDur button').forEach(function (x) { x.classList.toggle('on', x === b); });
                        r.querySelector('#mHours').value = '';
                    });
                },
                collect: function (r) {
                    var reason = r.querySelector('#mReason').value.trim();
                    if (!reason) throw new Error(T('reason_required'));
                    var custom = r.querySelector('#mHours').value;
                    var hours = custom !== '' ? Number(custom) : Number(r.querySelector('#mDur .on').dataset.h);
                    return { reason: reason, hours: hours };
                }
            }).then(function (v) { if (v) req('ban', { id: d.id, reason: v.reason, hours: v.hours }).then(function () { V.toast(T('done_ban', { name: d.name }), 'ok'); }).catch(V.fail); });
        },
        moneyModal: function (d) {
            var accs = (d.accounts || []).map(function (a) { return '<option value="' + esc(a.name) + '">' + esc(a.label || a.name) + '</option>'; }).join('');
            V.modal({
                title: T('a_money') + ' · ' + d.name, ok: T('confirm'),
                body: '<div class="row"><div class="field grow"><span class="label">' + T('account') + '</span><select class="select" id="mAcc">' + accs + '</select></div>' +
                    '<div class="field grow"><span class="label">' + T('amount') + '</span><input class="input" id="mAmount" type="number" min="1" placeholder="5000"></div></div>' +
                    '<div class="tabs" id="mMode"><button class="on" data-mode="add">' + T('give') + '</button><button data-mode="remove">' + T('take') + '</button></div>',
                onOpen: function (r) { r.querySelector('#mMode').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; r.querySelectorAll('#mMode button').forEach(function (x) { x.classList.toggle('on', x === b); }); }); },
                collect: function (r) {
                    var amount = Number(r.querySelector('#mAmount').value);
                    if (!(amount > 0)) throw new Error(T('invalid_amount'));
                    return { account: r.querySelector('#mAcc').value, amount: amount, mode: r.querySelector('#mMode .on').dataset.mode };
                }
            }).then(function (v) { if (v) req('money', { id: d.id, account: v.account, amount: v.amount, mode: v.mode }).then(function () { V.toast(T('done'), 'ok'); Players.select(d.id); }).catch(V.fail); });
        },
        weaponModal: function (d) {
            var W = ['WEAPON_PISTOL', 'WEAPON_COMBATPISTOL', 'WEAPON_PISTOL50', 'WEAPON_SMG', 'WEAPON_CARBINERIFLE', 'WEAPON_ASSAULTRIFLE', 'WEAPON_PUMPSHOTGUN', 'WEAPON_STUNGUN', 'WEAPON_NIGHTSTICK', 'WEAPON_KNIFE', 'WEAPON_BAT', 'WEAPON_FLASHLIGHT'];
            V.modal({
                title: T('a_weapon') + ' · ' + d.name, ok: T('give'),
                body: '<div class="field"><span class="label">' + T('weapon') + '</span><input class="input mono" id="mWeapon" list="mWl" placeholder="WEAPON_PISTOL"><datalist id="mWl">' +
                    W.map(function (w) { return '<option value="' + w + '">'; }).join('') + '</datalist></div>' +
                    '<div class="field"><span class="label">' + T('ammo') + '</span><input class="input" id="mAmmo" type="number" min="0" value="100"></div>',
                collect: function (r) {
                    var w = r.querySelector('#mWeapon').value.trim().toUpperCase();
                    if (!/^WEAPON_[A-Z0-9_]+$/.test(w)) throw new Error(T('invalid_weapon'));
                    return { weapon: w, ammo: Number(r.querySelector('#mAmmo').value) || 0 };
                }
            }).then(function (v) { if (v) req('weapon', { id: d.id, weapon: v.weapon, ammo: v.ammo }).then(function () { V.toast(T('done'), 'ok'); }).catch(V.fail); });
        },
        jobModal: function (d) {
            req('jobs').then(function (jobs) {
                var opts = jobs.map(function (j) { return '<option value="' + esc(j.name) + '"' + (j.name === d.job ? ' selected' : '') + '>' + esc(j.label) + '</option>'; }).join('');
                V.modal({
                    title: T('a_job') + ' · ' + d.name, ok: T('confirm'),
                    body: '<div class="row"><div class="field grow"><span class="label">' + T('job') + '</span><select class="select" id="mJob">' + opts + '</select></div>' +
                        '<div class="field grow"><span class="label">' + T('grade') + '</span><select class="select" id="mGrade"></select></div></div>',
                    onOpen: function (r) {
                        var fill = function () {
                            var j = jobs.filter(function (x) { return x.name === r.querySelector('#mJob').value; })[0];
                            r.querySelector('#mGrade').innerHTML = (j ? j.grades : []).map(function (g) { return '<option value="' + g.grade + '">' + g.grade + ' · ' + esc(g.label) + '</option>'; }).join('');
                        };
                        r.querySelector('#mJob').addEventListener('change', fill); fill();
                    },
                    collect: function (r) { return { job: r.querySelector('#mJob').value, grade: Number(r.querySelector('#mGrade').value) }; }
                }).then(function (v) { if (v) req('setjob', { id: d.id, job: v.job, grade: v.grade }).then(function () { V.toast(T('done'), 'ok'); Players.select(d.id); }).catch(V.fail); });
            }).catch(V.fail);
        }
    };
    V.page('players', {
        perm: 'players', icon: 'users', group: 'manage', split: true,
        render: function (root) { Players.render(root); },
        push: function (ch) {
            if (ch !== 'players') return;
            Players.list();
            if (Players.sel && !S.players.some(function (p) { return p.id === Players.sel; })) { Players.sel = null; Players.detail = null; Players.drawer(); }
        }
    });

    // ================================================================ TICKETS (tickets.js)
    V.page('tickets', {
        perm: 'tickets', icon: 'ticket', group: 'manage', split: true,
        render: function (root) { V.badge('tickets', 0); window.StaffTickets.render(root); },
        push: function (ch) { if (ch === 'tickets') window.StaffTickets.refresh(); }
    });

    // ================================================================ FACTIONS
    V.page('factions', {
        perm: 'factions', icon: 'flag', group: 'manage',
        render: function (root) {
            var self = this;
            loading(root);
            req('factions').then(function (list) {
                self.list = list;
                root.innerHTML = '<div class="toolbar"><label class="search grow">' + icon('search') + '<input class="input" id="fq" placeholder="' + T('search_factions') + '"></label></div>' +
                    '<div class="fac-grid" id="fgrid"></div><div id="fmembers" style="margin-top:18px"></div>';
                self.grid('');
                root.querySelector('#fq').addEventListener('input', function () { self.grid(this.value.toLowerCase()); });
                root.querySelector('#fgrid').addEventListener('click', function (e) { var c = e.target.closest('[data-job]'); if (c) self.members(c.dataset.job); });
                root.querySelector('#fmembers').addEventListener('click', function (e) {
                    var b = e.target.closest('[data-goto]'); if (b) req('goto', { id: Number(b.dataset.goto) }).then(function () { V.toast(T('done'), 'ok'); }).catch(V.fail);
                });
            }).catch(function (e) { root.innerHTML = empty(e.message, 'alert'); });
        },
        grid: function (q) {
            var sel = this.sel;
            document.getElementById('fgrid').innerHTML = this.list.filter(function (f) { return !q || f.label.toLowerCase().indexOf(q) !== -1 || f.name.indexOf(q) !== -1; }).map(function (f) {
                return '<div class="card fac' + (f.name === sel ? ' sel' : '') + '" data-job="' + esc(f.name) + '"><span class="cnt">' + f.online.length + '</span><b>' + esc(f.label) + '</b><small>' + esc(f.name) + ' · ' + T('n_grades', { n: f.grades }) + '</small></div>';
            }).join('') || empty(T('no_factions'), 'flag');
        },
        members: function (name) {
            this.sel = name;
            this.grid((document.getElementById('fq').value || '').toLowerCase());
            var f = this.list.filter(function (x) { return x.name === name; })[0]; if (!f) return;
            document.getElementById('fmembers').innerHTML = '<div class="card"><div class="card-h"><h3>' + esc(f.label) + '</h3><small>' + T('n_online', { n: f.online.length }) + '</small></div>' +
                (f.online.length ? f.online.map(function (m) {
                    return '<div class="tr" style="grid-template-columns:52px 1fr 1fr 90px 90px"><span class="idb">' + m.id + '</span><div class="name"><b>' + esc(m.name) + '</b><small>' + esc(m.char || '') + '</small></div>' +
                        '<span>' + esc(m.grade) + '</span><span>' + (m.duty ? '<span class="pill ok">' + T('duty') + '</span>' : '') + '</span>' +
                        (V.has('teleport') ? '<button class="btn sm" data-goto="' + m.id + '">' + icon('goto') + T('a_goto') + '</button>' : '<span></span>') + '</div>';
                }).join('') : empty(T('nobody_online'), 'users')) + '</div>';
        }
    });

    // ================================================================ BANS
    V.page('bans', {
        perm: 'ban', icon: 'ban', group: 'manage',
        render: function (root) {
            var self = this;
            loading(root);
            req('bans').then(function (list) {
                self.data = list;
                root.innerHTML = '<div class="toolbar"><label class="search grow">' + icon('search') + '<input class="input" id="bq" placeholder="' + T('search_bans') + '"></label>' +
                    '<div class="tabs" id="bf"><button class="on" data-f="active">' + T('active') + '</button><button data-f="all">' + T('all') + '</button></div></div>' +
                    '<div class="card bans"><div class="tr head-row"><span>ID</span><span>' + T('col_name') + '</span><span>' + T('reason') + '</span><span>Admin</span><span>' + T('until') + '</span><span></span></div><div id="blist"></div></div>';
                var f = 'active', q = '';
                var draw = function () {
                    var rows = self.data.filter(function (b) { return (f === 'all' || b.active) && (!q || (b.name || '').toLowerCase().indexOf(q) !== -1 || String(b.id) === q || (b.reason || '').toLowerCase().indexOf(q) !== -1); });
                    document.getElementById('blist').innerHTML = rows.length ? rows.map(function (b) {
                        return '<div class="tr"><span class="idb">#' + b.id + '</span><div class="name"><b>' + esc(b.name) + '</b><small>' + V.date(b.created) + '</small></div><span>' + esc(b.reason) + '</span>' +
                            '<span>' + esc(b.admin) + '</span><span>' + (b.expires ? V.date(b.expires) : '<span class="pill bad">' + T('permanent') + '</span>') + '</span>' +
                            (b.active && V.has('unban') ? '<button class="btn sm ok" data-unban="' + b.id + '">' + T('unban') + '</button>' : '<span class="pill">' + (b.active ? T('active') : T('expired')) + '</span>') + '</div>';
                    }).join('') : empty(T('no_bans'), 'ban');
                };
                draw();
                root.querySelector('#bq').addEventListener('input', function () { q = this.value.toLowerCase(); draw(); });
                root.querySelector('#bf').addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (!b) return; f = b.dataset.f; root.querySelectorAll('#bf button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); });
                root.querySelector('#blist').addEventListener('click', function (e) {
                    var b = e.target.closest('[data-unban]'); if (!b) return;
                    V.modal({ title: T('unban'), text: T('unban_q', { id: b.dataset.unban }), ok: T('unban'), okClass: 'ok' }).then(function (ok) {
                        if (ok) req('unban', { id: Number(b.dataset.unban) }).then(function () { V.toast(T('done'), 'ok'); V.go('bans'); }).catch(V.fail);
                    });
                });
            }).catch(function (e) { root.innerHTML = empty(e.message, 'alert'); });
        }
    });

    // ================================================================ WHITELIST
    V.page('whitelist', {
        perm: 'whitelist', icon: 'list', group: 'manage',
        render: function (root) {
            var self = this; this.root = root; this.f = this.f || 'pending';
            loading(root);
            req('whitelist').then(function (list) {
                self.data = list;
                var counts = { pending: 0, accepted: 0, denied: 0 };
                list.forEach(function (w) { counts[w.status] = (counts[w.status] || 0) + 1; });
                V.badge('whitelist', counts.pending);
                root.innerHTML = (S.me.whitelist ? '' : '<div class="restart-bar">' + icon('info') + T('wl_disabled_hint') + '</div>') +
                    '<div class="toolbar"><div class="tabs" id="wf">' + ['pending', 'accepted', 'denied'].map(function (k) {
                        return '<button data-f="' + k + '" class="' + (self.f === k ? 'on' : '') + '">' + T('wl_' + k) + ' (' + counts[k] + ')</button>';
                    }).join('') + '</div><span class="sp"></span><button class="btn primary" data-add>' + icon('plus') + T('wl_add') + '</button></div>' +
                    '<div class="card wl"><div class="tr head-row"><span>' + T('col_name') + '</span><span>Identifier</span><span>Status</span><span>' + T('updated') + '</span><span></span></div><div id="wlist"></div></div>';
                self.draw();
                root.querySelector('#wf').addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (!b) return; self.f = b.dataset.f; root.querySelectorAll('#wf button').forEach(function (x) { x.classList.toggle('on', x === b); }); self.draw(); });
                root.addEventListener('click', function (e) {
                    var b = e.target.closest('[data-wl],[data-add]'); if (!b) return;
                    if (b.dataset.add !== undefined) return self.add();
                    var id = b.dataset.id, act = b.dataset.wl;
                    var p = act === 'remove' ? req('wlRemove', { identifier: id }) : req('wlSet', { identifier: id, status: act, name: b.dataset.name });
                    p.then(function () { V.toast(T('done'), 'ok'); V.go('whitelist'); }).catch(V.fail);
                });
            }).catch(function (e) { root.innerHTML = empty(e.message, 'alert'); });
        },
        draw: function () {
            var f = this.f;
            var rows = this.data.filter(function (w) { return w.status === f; });
            document.getElementById('wlist').innerHTML = rows.length ? rows.map(function (w) {
                var cls = w.status === 'accepted' ? 'ok' : w.status === 'denied' ? 'bad' : 'warn';
                var btns = (w.status !== 'accepted' ? '<button class="btn sm ok" data-wl="accepted" data-id="' + esc(w.identifier) + '" data-name="' + esc(w.name) + '">' + T('accept') + '</button>' : '') +
                    (w.status === 'pending' ? '<button class="btn sm bad" data-wl="denied" data-id="' + esc(w.identifier) + '" data-name="' + esc(w.name) + '">' + T('deny') + '</button>' : '') +
                    (w.status !== 'pending' ? '<button class="btn sm" data-wl="remove" data-id="' + esc(w.identifier) + '">' + T('remove') + '</button>' : '');
                return '<div class="tr"><div class="name"><b>' + esc(w.name) + '</b><small>' + esc(w.added_by || '') + '</small></div><code class="muted mono" style="font-size:11.5px">' + esc(w.identifier) + '</code>' +
                    '<span class="pill ' + cls + '">' + T('wl_' + w.status) + '</span><span class="muted">' + V.ago(w.updated) + '</span><div class="row" style="justify-content:flex-end">' + btns + '</div></div>';
            }).join('') : empty(T('wl_empty'), 'list');
        },
        add: function () {
            V.modal({
                title: T('wl_add'), text: T('wl_add_hint'), ok: T('accept'), okClass: 'ok',
                body: '<div class="field"><span class="label">Identifier</span><input class="input mono" id="mId" placeholder="discord:123456789012345678"></div>' +
                    '<div class="field"><span class="label">' + T('col_name') + '</span><input class="input" id="mName"></div>',
                collect: function (r) {
                    var id = r.querySelector('#mId').value.trim();
                    if (!/^\w+:\w+$/.test(id)) throw new Error(T('wl_invalid_id'));
                    return { identifier: id, name: r.querySelector('#mName').value.trim() || id };
                }
            }).then(function (v) { if (v) req('wlSet', { identifier: v.identifier, name: v.name, status: 'accepted' }).then(function () { V.toast(T('done'), 'ok'); V.go('whitelist'); }).catch(V.fail); });
        },
        push: function (ch) { if (ch === 'whitelist') V.go('whitelist'); }
    });

    // ================================================================ TEAM CHAT
    var tcHistory = [];
    window.addEventListener('message', function (e) {
        if (!e.data || e.data.action !== 'teamchat') return;
        var d = e.data.data;
        tcHistory.push(d); if (tcHistory.length > 100) tcHistory.shift();
        // in-game feed (no focus)
        var line = document.createElement('div');
        line.className = 'tc-line';
        line.style.borderLeftColor = d.color || 'var(--accent)';
        line.innerHTML = '<span class="tag" style="color:' + esc(d.color || 'var(--accent)') + '">' + T('teamchat') + ' · ' + esc(d.rank) + '</span><b>' + esc(d.name) + ':</b> ' + esc(d.msg);
        var feed = document.getElementById('tcFeed');
        feed.appendChild(line);
        while (feed.children.length > 6) feed.firstChild.remove();
        setTimeout(function () { line.classList.add('out'); setTimeout(function () { line.remove(); }, 600); }, 10000);
        if (S.open && S.page === 'teamchat') tcDraw();
    });
    function tcDraw() {
        var el = document.getElementById('tcThread'); if (!el) return;
        el.innerHTML = tcHistory.length ? tcHistory.map(function (m) {
            return '<div class="tc-msg"><time>' + V.time(m.time) + '</time><span class="rank" style="color:' + esc(m.color) + '">' + esc(m.rank) + '</span> <b>' + esc(m.name) + '</b>: ' + esc(m.msg) + '</div>';
        }).join('') : empty(T('tc_empty'), 'chat');
        el.scrollTop = el.scrollHeight;
    }
    V.page('teamchat', {
        perm: 'teamchat', icon: 'chat', group: 'team',
        render: function (root) {
            root.innerHTML = '<div class="tc-page"><div class="thread" id="tcThread"></div><div class="reply" style="padding:12px 0 0;border:0">' +
                '<input class="input" id="tcIn" maxlength="300" placeholder="' + T('tc_placeholder') + '"><button class="btn primary" id="tcSend">' + icon('send') + T('send') + '</button></div></div>';
            tcDraw();
            var send = function () {
                var inp = document.getElementById('tcIn'), v = inp.value.trim(); if (!v) return;
                inp.value = '';
                req('teamchat', { msg: v }).catch(V.fail);
            };
            root.querySelector('#tcSend').addEventListener('click', send);
            root.querySelector('#tcIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); });
        }
    });

    // ================================================================ SERVER (announce, restart, maintenance, settings)
    V.page('server', {
        perm: 'announce|restart|settings', icon: 'server', group: 'server',
        render: function (root) {
            var html = '<div class="srv">';
            if (V.has('announce')) html += '<div class="card"><div class="card-h">' + icon('megaphone') + '<h3>' + T('announce') + '</h3></div><div class="card-b">' +
                '<div class="field"><span class="label">' + T('title') + '</span><input class="input" id="anTitle" maxlength="80" placeholder="' + T('announce_title_ph') + '"></div>' +
                '<div class="field"><span class="label">' + T('text') + '</span><textarea class="textarea" id="anText" maxlength="500"></textarea></div>' +
                '<div class="row"><div class="field grow"><span class="label">' + T('seconds') + '</span><input class="input" id="anDur" type="number" min="4" max="60" value="10"></div>' +
                '<button class="btn primary" id="anSend" style="margin-top:8px">' + icon('send') + T('send') + '</button></div></div></div>';
            if (V.has('restart')) html += '<div class="card"><div class="card-h">' + icon('refresh') + '<h3>' + T('restart') + '</h3></div><div class="card-b">' +
                '<div id="rsState"></div><div class="row"><div class="field grow"><span class="label">' + T('minutes') + '</span><input class="input" id="rsMin" type="number" min="1" max="120" value="10"></div>' +
                '<div class="field grow" style="flex:2"><span class="label">' + T('reason') + '</span><input class="input" id="rsReason" placeholder="' + T('restart_reason_ph') + '"></div></div>' +
                '<div class="row"><button class="btn warn" id="rsGo">' + T('restart_schedule') + '</button><button class="btn" id="rsCancel">' + T('restart_cancel') + '</button></div></div></div>';
            if (V.has('settings')) html += '<div class="card"><div class="card-h">' + icon('wrench') + '<h3>' + T('settings') + '</h3></div><div class="card-b" id="setBox"><div class="loading"><span class="spin"></span></div></div></div>';
            html += '</div>';
            root.innerHTML = html;
            var st = S.me.restart;
            var rs = root.querySelector('#rsState');
            if (rs) rs.innerHTML = st ? '<div class="restart-bar">' + icon('alert') + T('restart_planned', { time: V.date(st.at), reason: st.reason }) + '</div>' : '';
            if (V.has('announce')) root.querySelector('#anSend').addEventListener('click', function () {
                req('announce', { title: root.querySelector('#anTitle').value, text: root.querySelector('#anText').value, duration: Number(root.querySelector('#anDur').value) })
                    .then(function () { V.toast(T('announce_sent'), 'ok'); root.querySelector('#anTitle').value = ''; root.querySelector('#anText').value = ''; }).catch(V.fail);
            });
            if (V.has('restart')) {
                root.querySelector('#rsGo').addEventListener('click', function () {
                    var min = Number(root.querySelector('#rsMin').value);
                    V.modal({ title: T('restart'), text: T('restart_q', { n: min }), ok: T('restart_schedule'), okClass: 'warn' }).then(function (ok) {
                        if (ok) req('restart', { minutes: min, reason: root.querySelector('#rsReason').value }).then(function (r) {
                            S.me.restart = { at: r.at, reason: root.querySelector('#rsReason').value }; V.toast(T('done'), 'ok'); V.go('server');
                        }).catch(V.fail);
                    });
                });
                root.querySelector('#rsCancel').addEventListener('click', function () {
                    req('restartCancel').then(function () { S.me.restart = null; V.toast(T('done'), 'ok'); V.go('server'); }).catch(V.fail);
                });
            }
            if (V.has('settings')) this.settings(root.querySelector('#setBox'));
        },
        settings: function (box) {
            req('settings').then(function (s) {
                box.innerHTML = '<div class="toggle-row"><p><b>' + T('maintenance') + '</b><small>' + T('maintenance_hint') + '</small></p><button class="toggle ' + (s.maintenance ? 'on' : '') + '" data-set="maintenance"></button></div>' +
                    '<div class="toggle-row"><p><b>' + T('page_whitelist') + '</b><small>' + T('whitelist_hint') + '</small></p><button class="toggle ' + (s.whitelist ? 'on' : '') + '" data-set="whitelist"></button></div>' +
                    '<div class="field" style="margin-top:12px"><span class="label">' + T('webhook') + '</span><input class="input mono" id="setHook" value="' + esc(s.webhook) + '" placeholder="https://discord.com/api/webhooks/…"' + (s.ingame ? '' : ' disabled') + '></div>' +
                    '<button class="btn primary" id="setSave"' + (s.ingame ? '' : ' disabled') + '>' + T('save') + '</button>';
                box.addEventListener('click', function (e) {
                    var t = e.target.closest('[data-set]');
                    if (t) {
                        var on = !t.classList.contains('on');
                        req(t.dataset.set === 'maintenance' ? 'maintenance' : 'wlToggle', { enabled: on }).then(function () {
                            t.classList.toggle('on', on);
                            if (t.dataset.set === 'maintenance') S.me.maintenance = on; else { S.me.whitelist = on; V.nav(); }
                            V.toast(T('done'), 'ok');
                        }).catch(V.fail);
                    }
                    if (e.target.closest('#setSave')) req('saveSettings', { webhook: box.querySelector('#setHook').value.trim() }).then(function () { V.toast(T('saved'), 'ok'); }).catch(V.fail);
                });
            }).catch(function (e) { box.innerHTML = empty(e.message, 'alert'); });
        }
    });

    // ================================================================ RESOURCES
    V.page('resources', {
        perm: 'resources', icon: 'box', group: 'server',
        render: function (root) {
            var self = this;
            loading(root);
            req('resources').then(function (list) {
                self.data = list;
                root.innerHTML = '<div class="toolbar"><label class="search grow">' + icon('search') + '<input class="input" id="rq" placeholder="' + T('search_resources') + '"></label>' +
                    '<span class="pill acc">' + T('n_started', { n: list.filter(function (r) { return r.state === 'started'; }).length, total: list.length }) + '</span></div>' +
                    '<div class="card res"><div class="tr head-row"><span>' + T('col_name') + '</span><span>Status</span><span>' + T('author') + '</span><span></span></div><div id="rlist"></div></div>';
                var q = '';
                var draw = function () {
                    document.getElementById('rlist').innerHTML = self.data.filter(function (r) { return !q || r.name.toLowerCase().indexOf(q) !== -1; }).map(function (r) {
                        var started = r.state === 'started';
                        return '<div class="tr"><div class="name"><b>' + (r.protected ? icon('lock', 'muted') : '') + esc(r.name) + '</b><small>' + esc(r.version || '') + '</small></div>' +
                            '<span class="pill ' + (started ? 'ok' : r.state === 'stopped' ? '' : 'warn') + '">' + esc(r.state) + '</span><span class="muted">' + esc(r.author || '') + '</span>' +
                            '<div class="row" style="justify-content:flex-end">' +
                            (started ? '<button class="btn sm" data-r="restart" data-n="' + esc(r.name) + '"' + (r.protected ? ' disabled' : '') + '>' + icon('refresh') + T('restart_short') + '</button>' +
                                '<button class="btn sm bad" data-r="stop" data-n="' + esc(r.name) + '"' + (r.protected ? ' disabled' : '') + '>' + icon('stop') + T('stop') + '</button>'
                                : '<button class="btn sm ok" data-r="start" data-n="' + esc(r.name) + '">' + icon('play') + T('start') + '</button>') + '</div></div>';
                    }).join('') || empty(T('nothing_found'), 'box');
                };
                draw();
                root.querySelector('#rq').addEventListener('input', function () { q = this.value.toLowerCase(); draw(); });
                root.querySelector('#rlist').addEventListener('click', function (e) {
                    var b = e.target.closest('[data-r]'); if (!b) return;
                    b.disabled = true;
                    req('resource', { name: b.dataset.n, action: b.dataset.r }).then(function (r) {
                        self.data.forEach(function (x) { if (x.name === b.dataset.n) x.state = r.state; });
                        V.toast(T('done') + ' · ' + b.dataset.n, 'ok'); draw();
                    }).catch(function (e) { b.disabled = false; V.fail(e); });
                });
            }).catch(function (e) { root.innerHTML = empty(e.message, 'alert'); });
        }
    });

    // ================================================================ LIVE CONSOLE (Highteam): actions + console
    V.page('console', {
        perm: 'console', icon: 'terminal', group: 'server', split: true,
        tab: 'console', history: [], hpos: -1,
        render: function (root) {
            var self = this;
            root.innerHTML = '<div class="console"><div class="toolbar"><div class="tabs" id="ctabs"><button data-t="actions">' + T('tab_actions') + '</button><button data-t="console">' + T('tab_console') + '</button></div>' +
                '<span class="sp"></span><label class="row muted" style="gap:8px;font-size:12px"><button class="toggle on" id="cAuto"></button>' + T('autoscroll') + '</label></div>' +
                '<div class="term" id="term"></div><div class="term-in" id="tin"><input class="input" id="cIn" placeholder="' + T('console_placeholder') + '" spellcheck="false" autocomplete="off">' +
                '<button class="btn primary" id="cRun">' + icon('play') + T('run') + '</button></div></div>';
            root.querySelector('#ctabs').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b) self.show(b.dataset.t); });
            root.querySelector('#cAuto').addEventListener('click', function () { this.classList.toggle('on'); });
            var run = function () {
                var inp = root.querySelector('#cIn'), cmd = inp.value.trim(); if (!cmd) return;
                self.history.unshift(cmd); self.hpos = -1; inp.value = '';
                self.line({ c: '>', m: cmd, cls: 'cmd' });
                req('exec', { command: cmd }).catch(function (e) { self.line({ c: '!', m: e.message, cls: 'err' }); });
            };
            root.querySelector('#cRun').addEventListener('click', run);
            root.querySelector('#cIn').addEventListener('keydown', function (e) {
                if (e.key === 'Enter') return run();
                if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    self.hpos = Math.max(-1, Math.min(self.history.length - 1, self.hpos + (e.key === 'ArrowUp' ? 1 : -1)));
                    this.value = self.hpos >= 0 ? self.history[self.hpos] : '';
                }
            });
            req('console').then(function (d) { self.lines = d.lines || []; self.feed = d.feed || []; self.show(self.tab); }).catch(function (e) {
                document.getElementById('term').innerHTML = '<div class="err">' + esc(e.message) + '</div>';
            });
        },
        show: function (tab) {
            this.tab = tab;
            document.querySelectorAll('#ctabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === tab); });
            document.getElementById('tin').hidden = tab !== 'console';
            var term = document.getElementById('term');
            term.innerHTML = '';
            if (tab === 'console') (this.lines || []).forEach(this.line.bind(this));
            else term.innerHTML = (this.feed || []).length ? this.feed.map(function (f) {
                return '<div><span class="ch">[' + V.time(f.time) + ']</span><b>' + esc(f.category) + '</b> · ' + esc(f.title) + ' – ' + esc(String(f.text || '').replace(/\*\*/g, '').replace(/\n/g, ' · ')) + '</div>';
            }).join('') : empty(T('no_actions'));
        },
        line: function (l) {
            if (this.tab !== 'console') return;
            var term = document.getElementById('term'); if (!term) return;
            var d = document.createElement('div');
            if (l.cls) d.className = l.cls;
            d.innerHTML = '<span class="ch">' + esc(l.c || '') + '</span>' + esc(String(l.m || '').replace(/\^\d/g, '').replace(/\n$/, ''));
            term.appendChild(d);
            while (term.children.length > 600) term.firstChild.remove();
            if (document.getElementById('cAuto').classList.contains('on')) term.scrollTop = term.scrollHeight;
        },
        push: function (ch, kind, data) {
            if (ch === 'console' && kind === 'lines') {
                var self = this;
                (data || []).forEach(function (l) { (self.lines = self.lines || []).push(l); self.line(l); });
                if (this.lines && this.lines.length > 600) this.lines.splice(0, this.lines.length - 600);
            }
            if (ch === 'logs' && kind === 'feed') {
                (this.feed = this.feed || []).unshift(data);
                if (this.tab === 'actions') this.show('actions');
            }
        }
    });

    // ================================================================ LOGS
    V.page('logs', {
        perm: 'logs', icon: 'log', group: 'server',
        render: function (root) {
            var cats = ['', 'Aduty', 'Noclip', 'Bans', 'Warns', 'Kicks', 'Teleport', 'Revive', 'Money', 'Weapons', 'Jobs', 'Groups', 'Tickets', 'Refunds', 'Whitelist', 'Announce', 'Server', 'Resources', 'Console', 'Security'];
            root.innerHTML = '<div class="toolbar"><select class="select" id="lcat" style="width:220px">' + cats.map(function (c) { return '<option value="' + c + '">' + (c || T('all_categories')) + '</option>'; }).join('') + '</select>' +
                '<label class="search grow">' + icon('search') + '<input class="input" id="lq" placeholder="' + T('search') + '"></label></div>' +
                '<div class="card logs"><div class="tr head-row"><span>' + T('time') + '</span><span>' + T('category') + '</span><span>Admin</span><span>' + T('text') + '</span></div><div id="llist"></div></div>';
            var data = [], q = '';
            var draw = function () {
                document.getElementById('llist').innerHTML = data.filter(function (l) { return !q || ((l.text || '') + (l.admin || '') + (l.target || '')).toLowerCase().indexOf(q) !== -1; }).map(function (l) {
                    return '<div class="tr"><span class="muted">' + V.date(l.created) + '</span><span class="pill acc">' + esc(l.category) + '</span><span>' + esc(l.admin || '–') + '</span><span style="white-space:pre-line">' + esc(String(l.text || '').replace(/\*\*/g, '')) + '</span></div>';
                }).join('') || empty(T('no_logs'), 'log');
            };
            var load = function () {
                document.getElementById('llist').innerHTML = '<div class="loading"><span class="spin"></span></div>';
                req('logs', { category: root.querySelector('#lcat').value }).then(function (l) { data = l; draw(); }).catch(V.fail);
            };
            root.querySelector('#lcat').addEventListener('change', load);
            root.querySelector('#lq').addEventListener('input', function () { q = this.value.toLowerCase(); draw(); });
            load();
        }
    });
})();
