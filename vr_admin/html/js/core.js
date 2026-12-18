/* vr_admin · core.js
   NUI bridge, state, router, icons, toasts, modal, formatting.
   Lua → UI:  { action: 'open'|'close'|'push'|'duty'|'warn'|'teamchat'|'ticket', data }
   UI → Lua:  req {name, data} (all menu requests), viewer, tool, close, warnAck, ticket */
(function () {
    'use strict';

    var IS_BROWSER = typeof window.GetParentResourceName !== 'function';
    var RES = IS_BROWSER ? 'vr_admin' : window.GetParentResourceName();
    var $ = function (id) { return document.getElementById(id); };

    // ---------------------------------------------------------------- NUI
    function post(name, data) {
        if (IS_BROWSER) return Promise.resolve(window.__mock ? window.__mock(name, data || {}) : { ok: true });
        return fetch('https://' + RES + '/' + name, {
            method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify(data || {})
        }).then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: T('error') }; });
    }
    /** menu request → Promise(data), rejects with an Error(text) */
    function req(name, data) {
        return post('req', { name: name, data: data || {} }).then(function (r) {
            if (!r || r.ok === false) throw new Error((r && r.error) || T('error'));
            return r.data;
        });
    }

    // ---------------------------------------------------------------- icons (24 grid, stroke)
    var P = {
        x: '<path d="M6 6l12 12M18 6L6 18"/>',
        dash: '<rect x="3.5" y="3.5" width="7" height="8" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="5" rx="1.5"/><rect x="13.5" y="11.5" width="7" height="9" rx="1.5"/><rect x="3.5" y="14.5" width="7" height="6" rx="1.5"/>',
        users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.9-3.2 3.2-5 6-5s5.1 1.8 6 5"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8M17.5 14.7c1.6.6 2.8 2.3 3.4 4.8"/>',
        user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5"/>',
        ticket: '<path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V14a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
        shield: '<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z"/>',
        ban: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
        list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
        terminal: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M7 9.5l3 2.5-3 2.5M12.5 15h4.5"/>',
        box: '<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',
        server: '<rect x="3.5" y="4" width="17" height="7" rx="1.5"/><rect x="3.5" y="13" width="17" height="7" rx="1.5"/><path d="M7 7.5h.01M7 16.5h.01"/>',
        log: '<path d="M6 3.5h9l3 3v14H6z"/><path d="M9 10h6M9 13.5h6M9 17h4"/>',
        chat: '<path d="M4 5.5h16v10H9l-5 4z"/>',
        flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
        search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
        goto: '<path d="M5 12h12M13 7l5 5-5 5"/>',
        bring: '<path d="M19 12H7M11 7l-5 5 5 5"/>',
        back: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 6 6"/>',
        heart: '<path d="M12 20S3.5 14.5 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8C20.5 14.5 12 20 12 20z"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
        eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
        boot: '<path d="M9 4v8l-5 4v4h16v-3l-6-2V4z"/>',
        alert: '<path d="M12 3.5L21.5 20h-19z"/><path d="M12 10v4.5M12 17.3v.01"/>',
        cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
        gun: '<path d="M3 8h13l2 4h3v3h-5l-1.5-2H10l-1 4H6l1-4H3z"/>',
        brief: '<rect x="3.5" y="7" width="17" height="12" rx="2"/><path d="M9 7V5h6v2M3.5 12h17"/>',
        check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
        info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8v.01"/>',
        play: '<path d="M7 5l12 7-12 7z"/>',
        stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
        refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>',
        lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
        trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
        send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
        megaphone: '<path d="M4 10v4h3l8 4V6L7 10z"/><path d="M18 9.5a3.5 3.5 0 0 1 0 5"/>',
        wrench: '<path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 1-2-2z"/>',
        bug: '<rect x="7" y="8" width="10" height="12" rx="5"/><path d="M9 8V6a3 3 0 0 1 6 0v2M3 13h4M17 13h4M4 7l3 2M20 7l-3 2M4 19l3-2M20 19l-3-2"/>',
        question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>',
        refund: '<path d="M4 12a8 8 0 1 0 2.3-5.7M4 5v5h5"/><path d="M12 8v8M9.5 10.2c0-1 1.1-1.7 2.5-1.7s2.5.7 2.5 1.7-1.1 1.4-2.5 1.8-2.5.8-2.5 1.8 1.1 1.7 2.5 1.7 2.5-.7 2.5-1.7"/>',
        noclip: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
        tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
        crown: '<path d="M3 17l1.6-9 4.3 4L12 5l3.1 7 4.3-4L21 17z"/><path d="M3 20h18"/>'
    };
    function icon(n, cls) {
        return '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || '') + '</svg>';
    }

    // ---------------------------------------------------------------- formatting
    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function toDate(v) { return v == null ? null : new Date(v < 1e12 ? v * 1000 : v); }
    function date(v) { var d = toDate(v); return d ? pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) : '–'; }
    function time(v) { var d = toDate(v); return d ? pad(d.getHours()) + ':' + pad(d.getMinutes()) : ''; }
    function ago(v) {
        var d = toDate(v); if (!d) return '–';
        var s = Math.max(0, (Date.now() - d.getTime()) / 1000);
        if (s < 60) return T('ago_now');
        if (s < 3600) return T('ago_min', { n: Math.floor(s / 60) });
        if (s < 86400) return T('ago_hour', { n: Math.floor(s / 3600) });
        var days = Math.floor(s / 86400);
        return T(days === 1 ? 'ago_day' : 'ago_days', { n: days });
    }
    function money(n) { return Number(n || 0).toLocaleString(S.locale === 'en' ? 'en-US' : 'de-DE') + ' $'; }
    function initials(name) { return String(name || '?').trim().slice(0, 1).toUpperCase(); }

    // ---------------------------------------------------------------- state
    var S = {
        open: false, me: null, page: null, locale: 'de', server: 'SERVER', accent: '#9D5BFF',
        tools: { noclip: false, nametags: false }, players: [], categories: [], accounts: []
    };
    function has(perm) {
        var p = (S.me && S.me.perms) || [];
        return p.indexOf('*') !== -1 || p.indexOf(perm) !== -1;
    }

    function setAccent(hex) {
        var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
        if (!m) return;
        document.documentElement.style.setProperty('--accent', '#' + m[1] + m[2] + m[3]);
        document.documentElement.style.setProperty('--accent-rgb', parseInt(m[1], 16) + ', ' + parseInt(m[2], 16) + ', ' + parseInt(m[3], 16));
    }

    // ---------------------------------------------------------------- scaling (design at 1920x1080)
    function scale() { document.documentElement.style.setProperty('--s', Math.min(innerWidth / 1920, innerHeight / 1080).toFixed(4)); }
    addEventListener('resize', scale); scale();

    // ---------------------------------------------------------------- toasts
    function toast(msg, type) {
        var el = document.createElement('div');
        el.className = 'toast ' + (type || 'info');
        el.innerHTML = icon(type === 'ok' ? 'check' : type === 'error' ? 'alert' : 'info') + '<span></span>';
        el.querySelector('span').textContent = msg;
        $('toasts').appendChild(el);
        setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 300); }, 3400);
    }
    function fail(e) { toast(e && e.message ? e.message : String(e), 'error'); }

    // ---------------------------------------------------------------- modal
    var modalResolve = null;
    /** opts: { title, text, body (html), ok, okClass, onOpen(root), collect(root) → value | throws Error } */
    function modal(opts) {
        return new Promise(function (resolve) {
            var layer = $('modal');
            layer.innerHTML = '<div class="modal"><h2>' + esc(opts.title) + '</h2>' + (opts.text ? '<p>' + esc(opts.text) + '</p>' : '') +
                (opts.body || '') + '<div class="foot"><button class="btn" data-m="no">' + T('cancel') + '</button>' +
                '<button class="btn ' + (opts.okClass || 'primary') + '" data-m="ok">' + esc(opts.ok || T('confirm')) + '</button></div></div>';
            layer.classList.add('on');
            modalResolve = resolve;
            var root = layer.querySelector('.modal');
            if (opts.onOpen) opts.onOpen(root);
            var first = root.querySelector('input, textarea, select');
            if (first) setTimeout(function () { first.focus(); }, 50);
            root.addEventListener('click', function (e) {
                var b = e.target.closest('[data-m]'); if (!b) return;
                if (b.dataset.m === 'no') return closeModal(null);
                try { closeModal(opts.collect ? opts.collect(root) : true); } catch (err) { toast(err.message, 'error'); }
            });
            root.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') root.querySelector('[data-m=ok]').click();
            });
        });
    }
    function closeModal(v) {
        var layer = $('modal');
        layer.classList.remove('on'); layer.innerHTML = '';
        if (modalResolve) { var r = modalResolve; modalResolve = null; r(v); }
    }
    function modalOpen() { return $('modal').classList.contains('on'); }

    // ---------------------------------------------------------------- router
    var PAGES = {};      // name → { perm, icon, group, render(root), push?(kind, data), leave?() }
    var ORDER = [];
    function page(name, def) { PAGES[name] = def; ORDER.push(name); }

    function nav() {
        var html = '', group = null;
        ORDER.forEach(function (n) {
            var p = PAGES[n];
            if (p.perm && !p.perm.split('|').some(has)) return;
            if (p.hidden && p.hidden()) return;
            if (p.group !== group) { group = p.group; html += '<div class="nav-group">' + T('group_' + group) + '</div>'; }
            html += '<button data-page="' + n + '" class="' + (S.page === n ? 'on' : '') + '">' + icon(p.icon) + '<span>' + T('page_' + n) + '</span>' +
                '<span class="badge" data-badge="' + n + '" hidden></span></button>';
        });
        $('nav').innerHTML = html;
    }
    function badge(name, n) {
        var el = document.querySelector('[data-badge="' + name + '"]');
        if (!el) return;
        el.textContent = n; el.hidden = !n;
    }

    function go(name) {
        var p = PAGES[name]; if (!p) return;
        if (S.page && PAGES[S.page] && PAGES[S.page].leave) PAGES[S.page].leave();
        S.page = name;
        document.querySelectorAll('#nav button').forEach(function (b) { b.classList.toggle('on', b.dataset.page === name); });
        $('pageTitle').textContent = T('page_' + name);
        $('pageSub').textContent = T('sub_' + name);
        var root = document.createElement('div');
        root.className = 'page' + (p.split ? ' split' : '');
        var c = $('content'); c.innerHTML = ''; c.appendChild(root);
        post('viewer', { page: name, console: name === 'console' });
        p.render(root);
    }
    $('nav').addEventListener('click', function (e) {
        var b = e.target.closest('button[data-page]'); if (!b || b.dataset.page === S.page) return;
        go(b.dataset.page);
    });

    // ---------------------------------------------------------------- header (me, quick toggles)
    function renderMe() {
        var m = S.me || {};
        $('me').innerHTML = '<span class="av">' + esc(initials(m.name)) + '</span><div><b>' + esc(m.name) + '</b>' +
            '<small style="color:' + esc(m.color || 'var(--accent)') + '">' + esc(m.rank || m.group || '') + '</small></div>';
        var q = '';
        if (has('aduty')) q += '<button class="chip ' + (m.duty ? 'on ok' : '') + '" data-q="aduty"><i></i>' + T(m.duty ? 'duty_on' : 'duty_off') + '</button>';
        if (has('noclip')) q += '<button class="chip ' + (S.tools.noclip ? 'on' : '') + '" data-q="noclip">' + icon('noclip') + 'Noclip</button>';
        if (has('nametags')) q += '<button class="chip ' + (S.tools.nametags ? 'on' : '') + '" data-q="nametags">' + icon('tag') + 'Nametags</button>';
        $('quick').innerHTML = q;
    }
    $('quick').addEventListener('click', function (e) {
        var b = e.target.closest('[data-q]'); if (!b) return;
        var q = b.dataset.q;
        if (q === 'aduty') {
            req('aduty').then(function (d) { S.me.duty = d.duty; renderMe(); toast(T(d.duty ? 'duty_on' : 'duty_off'), 'ok'); }).catch(fail);
        } else {
            post('tool', { name: q }).then(function () { S.tools[q] = !S.tools[q]; renderMe(); });
        }
    });

    // ---------------------------------------------------------------- open / close
    function logo(src) {
        var el = $('logo');
        el.innerHTML = '<b>' + esc(initials(S.server)) + '</b>';
        if (!src) return;
        var img = new Image();
        img.onload = function () { el.innerHTML = ''; el.appendChild(img); };
        img.src = src;
    }

    function open(d) {
        S.me = d.me; S.locale = d.locale || 'de'; S.server = d.server || 'SERVER';
        S.tools = d.tools || S.tools; S.categories = d.categories || []; S.accounts = d.accounts || [];
        setLocale(S.locale);
        setAccent(d.accent);
        $('serverName').textContent = S.server;
        logo(d.logo);
        renderMe();
        S.open = true;
        nav();
        $('admin').hidden = false;
        go(S.page && PAGES[S.page] && (!PAGES[S.page].perm || PAGES[S.page].perm.split('|').some(has)) ? S.page : 'dashboard');
    }
    function close(fromLua) {
        if (!S.open) return;
        S.open = false;
        closeModal(null);
        if (S.page && PAGES[S.page] && PAGES[S.page].leave) PAGES[S.page].leave();
        $('admin').hidden = true;
        if (!fromLua) post('close');
    }
    document.querySelector('.head [data-act=close]').innerHTML = icon('x');
    document.querySelector('.head [data-act=close]').addEventListener('click', function () { close(false); });

    addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        if (modalOpen()) return closeModal(null);
        if (S.open) close(false);
        else if (window.Tickets && window.Tickets.isOpen()) window.Tickets.close(false);
    });

    // ---------------------------------------------------------------- messages from Lua
    addEventListener('message', function (e) {
        var m = e.data || {}, d = m.data || {};
        switch (m.action) {
            case 'open': open(d); break;
            case 'close': close(true); if (window.Tickets) window.Tickets.close(true); break;
            case 'duty': if (S.me) { S.me.duty = d.duty; renderMe(); } break;
            case 'push':
                if (d.channel === 'players' && d.kind === 'list') S.players = d.data || [];
                if (d.channel === 'tickets') badge('tickets', '•');
                if (S.open && S.page && PAGES[S.page].push) PAGES[S.page].push(d.channel, d.kind, d.data);
                break;
        }
    });

    window.VR = {
        IS_BROWSER: IS_BROWSER, $: $, post: post, req: req, icon: icon, esc: esc, date: date, time: time, ago: ago, money: money,
        initials: initials, S: S, has: has, toast: toast, fail: fail, modal: modal, closeModal: closeModal, page: page, go: go,
        nav: nav, badge: badge, setAccent: setAccent, renderMe: renderMe
    };
})();
