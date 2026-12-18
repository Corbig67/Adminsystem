/* vr_admin · tickets.js – staff tickets & refunds, player ticket window, warn screen */
(function () {
    'use strict';
    var V = window.VR, S = V.S, esc = V.esc, icon = V.icon, req = V.req;
    var CAT_ICON = { question: 'question', bug: 'bug', report: 'flag', refund: 'refund' };
    var STATUS_CLS = { open: 'warn', claimed: 'acc', closed: '' };
    var REFUND_CLS = { pending: 'warn', approved: 'acc', paid: 'ok', declined: 'bad' };

    function refundBox(r, status, actions) {
        if (!r) return '';
        var items = [];
        if (r.money > 0) items.push(V.money(r.money) + ' (' + esc(r.account) + ')');
        (r.items || []).forEach(function (it) { items.push(it.amount + '× ' + esc(it.name)); });
        if (r.weapons) items.push(esc(r.weapons));
        return '<div class="refund"><div class="row"><b>' + icon('refund') + '</b><b>' + T('refund') + '</b><span class="sp"></span><span class="pill ' + (REFUND_CLS[status] || '') + '">' + T('rf_' + status) + '</span></div>' +
            '<ul>' + (items.length ? items.map(function (i) { return '<li>' + i + '</li>'; }).join('') : '<li>–</li>') + '</ul>' + (actions || '') + '</div>';
    }
    function thread(t) {
        var msgs = [{ author: t.name, staff: 0, text: t.text, created: t.created }].concat(t.messages || []);
        return msgs.map(function (m) {
            return '<div class="msg' + (m.staff ? ' staff' : '') + '"><small>' + esc(m.author) + ' · ' + V.date(m.created) + '</small>' + esc(m.text) + '</div>';
        }).join('');
    }

    // ================================================================ STAFF
    var Staff = {
        filter: 'open', sel: null, list: [],
        render: function (root) {
            var self = this;
            this.root = root;
            root.innerHTML = '<div class="tk-list card"><div class="card-b" style="padding-bottom:10px"><div class="tabs" id="tkf">' +
                '<button data-f="open" class="' + (this.filter === 'open' ? 'on' : '') + '">' + T('tk_open') + '</button>' +
                '<button data-f="closed" class="' + (this.filter === 'closed' ? 'on' : '') + '">' + T('tk_closed') + '</button></div></div>' +
                '<div class="list-wrap" id="tklist"></div></div><div class="tk-detail card" id="tkdetail"></div>';
            root.querySelector('#tkf').addEventListener('click', function (e) {
                var b = e.target.closest('[data-f]'); if (!b) return;
                self.filter = b.dataset.f; self.sel = null;
                root.querySelectorAll('#tkf button').forEach(function (x) { x.classList.toggle('on', x === b); });
                self.refresh();
            });
            root.querySelector('#tklist').addEventListener('click', function (e) { var r = e.target.closest('[data-id]'); if (r) self.open(Number(r.dataset.id)); });
            root.querySelector('#tkdetail').addEventListener('click', function (e) { self.action(e); });
            this.refresh();
        },
        refresh: function () {
            var self = this;
            if (!document.getElementById('tklist')) return;
            req('tickets', { filter: this.filter }).then(function (list) {
                self.list = list;
                self.drawList();
                if (self.sel) self.open(self.sel, true); else self.drawDetail(null);
            }).catch(V.fail);
        },
        drawList: function () {
            var sel = this.sel;
            document.getElementById('tklist').innerHTML = this.list.length ? this.list.map(function (t) {
                return '<div class="tk-item' + (t.id === sel ? ' sel' : '') + '" data-id="' + t.id + '"><div class="top">' + icon(CAT_ICON[t.category] || 'ticket') +
                    '<b>#' + t.id + ' · ' + esc(t.name) + '</b><span class="sp"></span>' +
                    (t.refund ? '<span class="pill ' + (REFUND_CLS[t.refundStatus] || '') + '">' + T('rf_' + t.refundStatus) + '</span>' : '') +
                    '<span class="pill ' + (STATUS_CLS[t.status] || '') + '">' + T('ts_' + t.status) + '</span></div>' +
                    '<p>' + esc(t.text) + '</p><p style="margin-top:4px;font-size:11px">' + T('cat_' + t.category) + ' · ' + V.ago(t.updated) + (t.claimedBy ? ' · ' + esc(t.claimedBy) : '') + (t.online ? ' · <span class="ping-good">online</span>' : '') + '</p></div>';
            }).join('') : '<div class="empty">' + icon('ticket') + T('tk_empty') + '</div>';
        },
        open: function (id, quiet) {
            var self = this;
            this.sel = id;
            this.drawList();
            if (!quiet) document.getElementById('tkdetail').innerHTML = '<div class="loading"><span class="spin"></span></div>';
            req('ticket', { id: id }).then(function (t) { if (self.sel === id) self.drawDetail(t); }).catch(V.fail);
        },
        drawDetail: function (t) {
            var el = document.getElementById('tkdetail'); if (!el) return;
            this.t = t;
            if (!t) { el.innerHTML = '<div class="empty">' + icon('ticket') + T('tk_pick') + '</div>'; return; }
            var refundActions = (t.refundStatus === 'pending' || t.refundStatus === 'approved') && V.has('refunds')
                ? '<div class="row"><button class="btn ok" data-tk="approve">' + icon('check') + T('rf_approve') + '</button><button class="btn bad" data-tk="decline">' + T('rf_decline') + '</button>' +
                  '<span class="muted" style="font-size:12px">' + (t.online ? T('rf_now') : T('rf_later')) + '</span></div>' : '';
            el.innerHTML = '<div class="card-h">' + icon(CAT_ICON[t.category] || 'ticket') + '<div><h3>#' + t.id + ' · ' + esc(t.name) + '</h3><small>' + T('cat_' + t.category) + ' · ' + V.date(t.created) + '</small></div>' +
                '<span class="sp"></span><span class="pill ' + (STATUS_CLS[t.status] || '') + '">' + T('ts_' + t.status) + '</span>' +
                (t.status === 'open' ? '<button class="btn sm" data-tk="claim">' + T('tk_claim') + '</button>' : '') +
                (t.status !== 'closed' ? '<button class="btn sm bad" data-tk="close">' + T('tk_close') + '</button>' : '') +
                (t.online && V.has('teleport') ? '<button class="btn sm" data-tk="goto">' + icon('goto') + T('a_goto') + '</button>' : '') + '</div>' +
                '<div class="thread" id="tkthread">' + thread(t) + '</div>' + refundBox(t.refund, t.refundStatus, refundActions) +
                (t.status !== 'closed' ? '<div class="reply"><input class="input" id="tkreply" maxlength="1000" placeholder="' + T('tk_reply_ph') + '"><button class="btn primary" data-tk="reply">' + icon('send') + T('send') + '</button></div>' : '');
            var th = document.getElementById('tkthread'); th.scrollTop = th.scrollHeight;
            var inp = document.getElementById('tkreply');
            if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') el.querySelector('[data-tk=reply]').click(); });
        },
        action: function (e) {
            var b = e.target.closest('[data-tk]'); if (!b || !this.t) return;
            var self = this, t = this.t, a = b.dataset.tk;
            var after = function () { self.refresh(); };
            if (a === 'reply') {
                var v = document.getElementById('tkreply').value.trim(); if (!v) return;
                return req('ticketReply', { id: t.id, text: v }).then(after).catch(V.fail);
            }
            if (a === 'claim') return req('ticketClaim', { id: t.id }).then(after).catch(V.fail);
            if (a === 'close') return req('ticketClose', { id: t.id }).then(function () { self.sel = null; after(); }).catch(V.fail);
            if (a === 'goto') return req('goto', { id: t.online }).then(function () { V.toast(T('done'), 'ok'); }).catch(V.fail);
            if (a === 'approve' || a === 'decline') {
                V.modal({ title: T(a === 'approve' ? 'rf_approve' : 'rf_decline'), text: T(a === 'approve' ? 'rf_approve_q' : 'rf_decline_q'),
                    ok: T(a === 'approve' ? 'rf_approve' : 'rf_decline'), okClass: a === 'approve' ? 'ok' : 'bad' }).then(function (ok) {
                    if (!ok) return;
                    req('refund', { id: t.id, approve: a === 'approve' }).then(function (r) { V.toast(T('rf_' + r.status), 'ok'); after(); }).catch(V.fail);
                });
            }
        }
    };
    window.StaffTickets = { render: function (r) { Staff.render(r); }, refresh: function () { Staff.refresh(); } };

    // ================================================================ PLAYER WINDOW
    var P = { open: false, tab: 'new', cat: 'question', data: null };
    var win = document.getElementById('ticket');

    function pcall(name, data) {
        return V.post('ticket', { name: name, data: data || {} }).then(function (r) {
            if (!r || r.ok === false) throw new Error((r && r.error) || T('error'));
            return r.data;
        });
    }

    function pRender() {
        var d = P.data;
        win.innerHTML = '<div class="tw-head"><span class="logo"><b>' + icon('ticket') + '</b></span><div><h1>' + T('support') + '</h1><small class="muted">' + esc(d.server) + '</small></div>' +
            '<span class="sp"></span><div class="tabs" id="ptabs"><button data-t="new" class="' + (P.tab === 'new' ? 'on' : '') + '">' + T('tk_new') + '</button>' +
            '<button data-t="mine" class="' + (P.tab === 'mine' ? 'on' : '') + '">' + T('tk_mine') + ' (' + (d.tickets || []).length + ')</button></div>' +
            '<button class="icon-btn" data-p="close">' + icon('x') + '</button></div><div class="tw-body" id="pbody"></div>';
        P.tab === 'new' ? pNew() : pMine();
    }

    function pNew() {
        var d = P.data, pre = d.prefill || {};
        if (pre.category) P.cat = pre.category;
        var body = document.getElementById('pbody');
        body.innerHTML = '<span class="label">' + T('category') + '</span><div class="cats" id="pcats" style="margin-top:8px">' + (d.categories || []).map(function (c) {
            return '<button data-c="' + c + '" class="' + (P.cat === c ? 'on' : '') + '">' + icon(CAT_ICON[c] || 'ticket') + T('cat_' + c) + '</button>';
        }).join('') + '</div><div class="field"><span class="label">' + T('tk_text') + '</span><textarea class="textarea" id="ptext" maxlength="2000" style="min-height:130px" placeholder="' + T('tk_text_ph') + '">' + esc(pre.text || '') + '</textarea></div>' +
            '<div id="prefund"></div><button class="btn primary block" data-p="send" style="height:42px;margin-top:6px">' + icon('send') + T('tk_send') + '</button>';
        d.prefill = null;
        pRefundFields();
    }

    function pRefundFields() {
        var el = document.getElementById('prefund'); if (!el) return;
        if (P.cat !== 'refund') { el.innerHTML = ''; return; }
        el.innerHTML = '<div class="card" style="padding:14px;margin-bottom:12px"><span class="label">' + T('refund') + '</span><p class="muted" style="margin:4px 0 12px;font-size:12px">' + T('rf_hint') + '</p>' +
            '<div class="row"><div class="field grow"><span class="label">' + T('amount') + '</span><input class="input" id="rfMoney" type="number" min="0" placeholder="0"></div>' +
            '<div class="field grow"><span class="label">' + T('account') + '</span><select class="select" id="rfAcc">' + (P.data.accounts || []).map(function (a) { return '<option value="' + esc(a) + '">' + esc(a) + '</option>'; }).join('') + '</select></div></div>' +
            '<span class="label">' + T('items') + '</span><div class="item-rows" id="rfItems" style="margin:6px 0 6px"></div><button class="btn sm" data-p="additem">' + icon('plus') + T('rf_add_item') + '</button>' +
            '<div class="field" style="margin-top:12px"><span class="label">' + T('weapons') + '</span><input class="input mono" id="rfWeapons" placeholder="WEAPON_PISTOL, WEAPON_KNIFE"></div></div>';
        pAddItem();
    }
    function pAddItem() {
        var box = document.getElementById('rfItems'); if (!box || box.children.length >= 20) return;
        box.insertAdjacentHTML('beforeend', '<div class="row"><input class="input grow" data-in="name" placeholder="' + T('item_name') + '"><input class="input" data-in="amount" type="number" min="1" placeholder="1" style="width:90px">' +
            '<button class="icon-btn danger" data-p="delitem">' + icon('trash') + '</button></div>');
    }

    function pMine() {
        var body = document.getElementById('pbody'), list = P.data.tickets || [];
        body.innerHTML = list.length ? list.map(function (t) {
            return '<div class="card my-tk"><div class="card-h">' + icon(CAT_ICON[t.category] || 'ticket') + '<h3>#' + t.id + ' · ' + T('cat_' + t.category) + '</h3><span class="sp"></span>' +
                '<span class="pill ' + (STATUS_CLS[t.status] || '') + '">' + T('ts_' + t.status) + '</span></div><div class="thread" style="max-height:260px">' + thread(t) + '</div>' +
                refundBox(t.refund, t.refundStatus) +
                (t.status !== 'closed' ? '<div class="reply"><input class="input" data-reply="' + t.id + '" maxlength="1000" placeholder="' + T('tk_reply_ph') + '"><button class="btn primary" data-p="reply" data-id="' + t.id + '">' + icon('send') + '</button></div>' : '') + '</div>';
        }).join('') : '<div class="empty">' + icon('ticket') + T('tk_none') + '</div>';
    }

    function pReload(tab) {
        pcall('mine').then(function (list) { P.data.tickets = list; P.tab = tab || P.tab; pRender(); }).catch(V.fail);
    }

    win.addEventListener('click', function (e) {
        var c = e.target.closest('[data-c]');
        if (c) { P.cat = c.dataset.c; win.querySelectorAll('#pcats button').forEach(function (x) { x.classList.toggle('on', x === c); }); pRefundFields(); return; }
        var t = e.target.closest('#ptabs [data-t]');
        if (t) { P.tab = t.dataset.t; pRender(); return; }
        var b = e.target.closest('[data-p]'); if (!b) return;
        switch (b.dataset.p) {
            case 'close': return Tickets.close(false);
            case 'additem': return pAddItem();
            case 'delitem': return b.parentNode.remove();
            case 'reply': {
                var inp = win.querySelector('[data-reply="' + b.dataset.id + '"]'), v = inp.value.trim(); if (!v) return;
                return pcall('reply', { id: Number(b.dataset.id), text: v }).then(function () { pReload('mine'); }).catch(V.fail);
            }
            case 'send': {
                var data = { category: P.cat, text: document.getElementById('ptext').value.trim() };
                if (P.cat === 'refund') {
                    var items = [];
                    win.querySelectorAll('#rfItems .row').forEach(function (r) {
                        var n = r.querySelector('[data-in=name]').value.trim(), a = Number(r.querySelector('[data-in=amount]').value) || 0;
                        if (n && a > 0) items.push({ name: n, amount: a });
                    });
                    data.refund = { money: Number(document.getElementById('rfMoney').value) || 0, account: document.getElementById('rfAcc').value,
                        items: items, weapons: document.getElementById('rfWeapons').value.trim() };
                }
                b.disabled = true;
                return pcall('create', data).then(function (r) { V.toast(T('tk_sent', { id: r.id }), 'ok'); pReload('mine'); })
                    .catch(function (err) { b.disabled = false; V.fail(err); });
            }
        }
    });

    var Tickets = {
        isOpen: function () { return P.open; },
        close: function (fromLua) {
            if (!P.open) return;
            P.open = false; win.hidden = true;
            if (!fromLua) V.post('close');
        }
    };
    window.Tickets = Tickets;

    // ================================================================ WARN SCREEN
    var warnEl = document.getElementById('warn');
    function showWarn(d) {
        setLocale(d.locale || 'de');
        V.setAccent(d.accent);
        var left = Math.max(0, Number(d.delay) || 5);
        warnEl.innerHTML = '<div class="warn-box"><div class="warn-ic">' + icon('alert') + '</div><h1>' + T('warn_title') + '</h1><div class="sub">' + esc(d.server || '') + '</div>' +
            '<div class="warn-reason">' + esc(d.reason) + '</div><div class="warn-meta"><span>' + T('warn_by') + ' <b>' + esc(d.admin) + '</b></span><span>' + T('warn_count') + ' <b>#' + d.count + '</b></span></div>' +
            '<button class="btn warn" id="warnOk" disabled></button></div>';
        warnEl.hidden = false;
        var btn = document.getElementById('warnOk');
        var tick = function () {
            if (left > 0) { btn.textContent = T('warn_ok_in', { n: left }); left--; setTimeout(tick, 1000); }
            else { btn.disabled = false; btn.textContent = T('warn_ok'); }
        };
        tick();
        btn.addEventListener('click', function () { warnEl.hidden = true; warnEl.innerHTML = ''; V.post('warnAck'); });
    }

    // ================================================================ messages
    addEventListener('message', function (e) {
        var m = e.data || {};
        if (m.action === 'ticket') {
            var d = m.data || {};
            setLocale(d.locale || 'de'); V.setAccent(d.accent);
            P.data = d; P.open = true; P.tab = d.prefill ? 'new' : (P.tab || 'new');
            win.hidden = false;
            pRender();
        }
        if (m.action === 'warn') showWarn(m.data || {});
    });
})();
