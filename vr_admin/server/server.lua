--[[ ═══════════════════════════════════════════════════════════════════════════
     vr_admin · SERVER
     Blocks: core · logs · database · players · actions · bans · warns · tickets ·
             discord · whitelist · console · resources · server · team chat · events
     Every request from the menu is checked here again – the UI alone grants nothing.
     ═══════════════════════════════════════════════════════════════════════════ ]]

local okEsx, esx = pcall(function() return exports['es_extended']:getSharedObject() end)
ESX = okEsx and esx or nil
if not ESX then print('^1[vr_admin] ESX not found – start es_extended before vr_admin.^7') end

VR = {}                         -- shared with server/connect.lua
local RES = GetCurrentResourceName()
local T = ServerConfig.Database.Table
local SC = ServerConfig

function _L(key, ...)
    local set = Locales[Config.Locale] or Locales.en
    local text = set[key] or Locales.en[key] or key
    if select('#', ...) > 0 then
        local ok, out = pcall(string.format, text, ...)
        if ok then return out end
    end
    return text
end

-- ═══════════════════════════════════════════════════════════════ CORE
do
    -- permission sets per group
    for _, g in pairs(Config.Groups) do
        g.set = {}
        for _, p in ipairs(g.perms or {}) do g.set[p] = true end
    end

    function VR.Group(src)
        local xPlayer = ESX and ESX.GetPlayerFromId(src)
        return xPlayer and xPlayer.getGroup() or 'user'
    end

    function VR.GroupDef(src) return Config.Groups[VR.Group(src)] end
    function VR.IsStaff(src) return src == 0 or VR.GroupDef(src) ~= nil end
    function VR.Level(src)
        if src == 0 then return 1000 end
        local g = VR.GroupDef(src)
        return g and g.level or 0
    end

    function VR.Has(src, perm)
        if src == 0 then return true end
        local g = VR.GroupDef(src)
        return g ~= nil and (g.set['*'] or g.set[perm]) == true
    end

    function VR.Perms(src)
        local g = VR.GroupDef(src)
        if not g then return {} end
        if g.set['*'] then return { '*' } end
        return g.perms
    end

    --- may src act on target? (ProtectHigherRanks)
    function VR.Above(src, target)
        if not SC.Security.ProtectHigherRanks or src == 0 or src == target then return true end
        return VR.Level(src) > VR.Level(target)
    end

    function VR.Notify(src, msg, kind)
        TriggerClientEvent('vr_admin:notify', src, msg, kind or 'info')
    end

    function VR.Name(src)
        return GetPlayerName(src) or ('#' .. tostring(src))
    end

    function VR.Ids(src)
        local out = {}
        for _, id in ipairs(GetPlayerIdentifiers(src)) do
            local kind = id:match('^(%w+):')
            if kind then out[kind] = id end
        end
        return out
    end

    function VR.Identifier(src)
        local xPlayer = ESX and ESX.GetPlayerFromId(src)
        if xPlayer then return xPlayer.identifier end
        return VR.Ids(src).license
    end

    function VR.Online()
        local list = {}
        for _, id in ipairs(GetPlayers()) do list[#list + 1] = tonumber(id) end
        return list
    end

    function VR.StaffOnline(perm)
        local list = {}
        for _, id in ipairs(VR.Online()) do
            if VR.Has(id, perm or 'menu') then list[#list + 1] = id end
        end
        return list
    end

    function VR.FindByIdentifier(identifier)
        if not ESX then return nil end
        local xPlayer = ESX.GetPlayerFromIdentifier(identifier)
        return xPlayer and xPlayer.source
    end

    function VR.Fmt(ts)
        if not ts then return _L('never') end
        return os.date(SC.Bans.DateFormat, ts)
    end

    -- rate limit per player and second
    local hits = {}
    function VR.Limited(src)
        local now = os.time()
        local h = hits[src]
        if not h or h.t ~= now then hits[src] = { t = now, n = 1 } return false end
        h.n = h.n + 1
        return h.n > SC.Security.RateLimit
    end
    AddEventHandler('playerDropped', function() hits[source] = nil end)

    --- call without permission → log, optional drop
    function VR.Exploit(src, what)
        if SC.Security.LogExploits then
            VR.Log('Security', _L('log_exploit_title'), _L('log_exploit', VR.Who(src), what), nil, src)
        end
        if SC.Security.DropOnExploit then DropPlayer(src, _L('exploit_kick')) end
    end
end

-- ═══════════════════════════════════════════════════════════════ LOGS & WEBHOOKS
do
    local feed = {}        -- last actions for the dashboard / console "actions" tab

    function VR.Who(src)
        if not src or src == 0 then return _L('console') end
        local ids = VR.Ids(src)
        local s = ('%s (ID %d)'):format(VR.Name(src), src)
        if SC.WebhookSettings.ShowIdentifiers then
            s = s .. ('\n%s%s'):format(ids.license or '', ids.discord and (' · <@' .. ids.discord:sub(9) .. '>') or '')
        end
        return s
    end

    local function webhook(category)
        local url = SC.Webhooks[category]
        if url and url ~= '' then return url end
        url = SC.Webhooks.Default
        if url and url ~= '' then return url end
        return VR.Settings and VR.Settings.webhook or nil
    end

    function VR.Webhook(category, title, text)
        local url = webhook(category)
        if not url or url == '' then return end
        local W = SC.WebhookSettings
        PerformHttpRequest(url, function() end, 'POST', json.encode({
            username = W.BotName, avatar_url = W.Avatar ~= '' and W.Avatar or nil,
            embeds = { {
                title = title, description = text,
                color = W.Colors[category] or W.Colors.Default,
                footer = { text = W.Footer .. ' · ' .. category },
                timestamp = os.date('!%Y-%m-%dT%H:%M:%SZ'),
            } },
        }), { ['Content-Type'] = 'application/json' })
    end

    --- category, title, text, admin src, target src
    function VR.Log(category, title, text, admin, target)
        local entry = {
            category = category, title = title, text = text, time = os.time(),
            admin = admin and admin ~= 0 and VR.Name(admin) or (admin == 0 and _L('console') or nil),
            target = target and VR.Name(target) or nil,
        }
        table.insert(feed, 1, entry)
        if #feed > 200 then feed[#feed] = nil end
        if VR.DBReady then
            MySQL.insert(('INSERT INTO `%s_logs` (category, admin, target, text, created) VALUES (?, ?, ?, ?, ?)'):format(T),
                { category, entry.admin, entry.target, title .. ': ' .. text:gsub('\n.*', ''), entry.time })
        end
        VR.Webhook(category, title, text)
        VR.Push('logs', 'feed', entry)
    end

    function VR.Feed() return feed end
end

-- ═══════════════════════════════════════════════════════════════ DATABASE & SETTINGS
do
    VR.DBReady = false
    VR.Settings = { maintenance = false, webhook = '' }

    MySQL.ready(function()
        local ok, err = pcall(function()
            MySQL.query.await(([[CREATE TABLE IF NOT EXISTS `%s_bans` (
                `id` INT NOT NULL AUTO_INCREMENT, `name` VARCHAR(64), `identifiers` LONGTEXT NOT NULL, `tokens` LONGTEXT,
                `reason` VARCHAR(255), `admin` VARCHAR(64), `created` INT NOT NULL, `expires` INT NULL,
                `active` TINYINT(1) NOT NULL DEFAULT 1, PRIMARY KEY (`id`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4]]):format(T))
            MySQL.query.await(([[CREATE TABLE IF NOT EXISTS `%s_warns` (
                `id` INT NOT NULL AUTO_INCREMENT, `identifier` VARCHAR(80) NOT NULL, `name` VARCHAR(64), `reason` VARCHAR(255),
                `admin` VARCHAR(64), `created` INT NOT NULL, PRIMARY KEY (`id`), KEY `identifier` (`identifier`))
                ENGINE=InnoDB DEFAULT CHARSET=utf8mb4]]):format(T))
            MySQL.query.await(([[CREATE TABLE IF NOT EXISTS `%s_tickets` (
                `id` INT NOT NULL AUTO_INCREMENT, `identifier` VARCHAR(80) NOT NULL, `name` VARCHAR(64), `category` VARCHAR(20),
                `text` TEXT, `status` VARCHAR(10) NOT NULL DEFAULT 'open', `claimed_by` VARCHAR(64),
                `refund` LONGTEXT NULL, `refund_status` VARCHAR(10) NOT NULL DEFAULT 'none',
                `created` INT NOT NULL, `updated` INT NOT NULL, PRIMARY KEY (`id`), KEY `identifier` (`identifier`))
                ENGINE=InnoDB DEFAULT CHARSET=utf8mb4]]):format(T))
            MySQL.query.await(([[CREATE TABLE IF NOT EXISTS `%s_ticket_msgs` (
                `id` INT NOT NULL AUTO_INCREMENT, `ticket_id` INT NOT NULL, `author` VARCHAR(64), `staff` TINYINT(1) NOT NULL DEFAULT 0,
                `text` TEXT, `created` INT NOT NULL, PRIMARY KEY (`id`), KEY `ticket_id` (`ticket_id`))
                ENGINE=InnoDB DEFAULT CHARSET=utf8mb4]]):format(T))
            MySQL.query.await(([[CREATE TABLE IF NOT EXISTS `%s_whitelist` (
                `identifier` VARCHAR(80) NOT NULL, `name` VARCHAR(64), `status` VARCHAR(10) NOT NULL DEFAULT 'pending',
                `added_by` VARCHAR(64), `created` INT NOT NULL, `updated` INT NOT NULL, PRIMARY KEY (`identifier`))
                ENGINE=InnoDB DEFAULT CHARSET=utf8mb4]]):format(T))
            MySQL.query.await(([[CREATE TABLE IF NOT EXISTS `%s_logs` (
                `id` INT NOT NULL AUTO_INCREMENT, `category` VARCHAR(20), `admin` VARCHAR(64), `target` VARCHAR(64),
                `text` TEXT, `created` INT NOT NULL, PRIMARY KEY (`id`), KEY `created` (`created`))
                ENGINE=InnoDB DEFAULT CHARSET=utf8mb4]]):format(T))
            MySQL.query.await(([[CREATE TABLE IF NOT EXISTS `%s_settings` (
                `k` VARCHAR(40) NOT NULL, `v` LONGTEXT, PRIMARY KEY (`k`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4]]):format(T))
        end)
        if not ok then
            print('^1[vr_admin] Could not create the database tables: ' .. tostring(err) .. '^7')
            return
        end
        -- columns added in 2.2 (where the ban came from); errors = column already exists
        for _, col in ipairs({
            "`source` VARCHAR(20) NOT NULL DEFAULT 'menu'", '`ref` VARCHAR(64) NULL', '`details` TEXT NULL',
        }) do
            pcall(MySQL.query.await, ('ALTER TABLE `%s_bans` ADD COLUMN %s'):format(T, col))
        end
        VR.DBReady = true
        if SC.AllowIngameSettings then
            for _, r in ipairs(MySQL.query.await(('SELECT k, v FROM `%s_settings`'):format(T)) or {}) do
                local okDec, v = pcall(json.decode, r.v)
                if okDec then VR.Settings[r.k] = v end
            end
        end
        if VR.LoadBans then VR.LoadBans() end
        print(('^2[vr_admin] started · ESX %s · database ok · %d groups^7'):format(ESX and 'ok' or '^1missing^2',
            (function() local n = 0 for _ in pairs(Config.Groups) do n = n + 1 end return n end)()))
    end)

    function VR.SaveSetting(k, v)
        VR.Settings[k] = v
        if not SC.AllowIngameSettings or not VR.DBReady then return end
        MySQL.insert(('INSERT INTO `%s_settings` (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)'):format(T),
            { k, json.encode(v) })
    end
end

-- ═══════════════════════════════════════════════════════════════ PUSH (live updates to open menus)
do
    local viewers = {}     -- [src] = { page = 'players', console = bool }

    RegisterNetEvent('vr_admin:viewer', function(state)
        local src = source
        if not VR.Has(src, 'menu') then viewers[src] = nil return end
        if type(state) ~= 'table' then viewers[src] = nil return end
        viewers[src] = { page = tostring(state.page or ''), console = state.console == true and VR.Has(src, 'console') }
        if state.page == 'players' or state.page == 'dashboard' then VR.PushPlayers(src) end
    end)
    AddEventHandler('playerDropped', function() viewers[source] = nil end)

    --- channel: 'players' | 'logs' | 'console' | 'tickets' | 'whitelist'
    function VR.Push(channel, kind, data)
        for src, v in pairs(viewers) do
            local want = channel == 'players' or channel == 'tickets' or channel == 'whitelist'
                or (channel == 'logs' and VR.Has(src, 'logs'))
                or (channel == 'console' and v.console)
            if want then TriggerClientEvent('vr_admin:push', src, channel, kind, data) end
        end
    end

    function VR.Viewers() return viewers end
end

-- ═══════════════════════════════════════════════════════════════ PLAYERS (list, nametag data)
do
    local function jobInfo(xPlayer)
        local j = xPlayer and xPlayer.job
        if not j then return '', '', '' end
        return j.name, j.label or j.name, j.grade_label or tostring(j.grade or '')
    end

    --- data for the nametags of a player (statebag, read by every client)
    function VR.UpdateTag(src)
        local xPlayer = ESX and ESX.GetPlayerFromId(src)
        local g = VR.GroupDef(src)
        local _, jobLabel, gradeLabel = jobInfo(xPlayer)
        local p = Player(src)
        if not p or not p.state then return end
        p.state:set('vrTag', {
            n = VR.Name(src),
            g = VR.Group(src), gl = g and g.label or nil, gc = g and g.color or nil,
            j = jobLabel, jg = gradeLabel,
        }, true)
    end

    local function entry(src)
        local xPlayer = ESX and ESX.GetPlayerFromId(src)
        local g = VR.GroupDef(src)
        local jobName, jobLabel, gradeLabel = jobInfo(xPlayer)
        local ids = VR.Ids(src)
        local money, bank = 0, 0
        if xPlayer then
            money = xPlayer.getMoney and xPlayer.getMoney() or 0
            local acc = xPlayer.getAccount and xPlayer.getAccount('bank')
            bank = acc and acc.money or 0
        end
        return {
            id = src, name = VR.Name(src),
            char = xPlayer and xPlayer.getName and xPlayer.getName() or nil,
            group = VR.Group(src), groupLabel = g and g.label or nil, groupColor = g and g.color or nil,
            level = g and g.level or 0,
            job = jobName, jobLabel = jobLabel, grade = gradeLabel,
            ping = GetPlayerPing(src), duty = Player(src).state.vrDuty == true,
            money = money, bank = bank,
            discord = ids.discord and ids.discord:sub(9) or nil,
            avatar = ids.discord and VR.Avatar(ids.discord:sub(9)) or nil,
        }
    end

    function VR.PlayerList()
        local list = {}
        for _, src in ipairs(VR.Online()) do list[#list + 1] = entry(src) end
        table.sort(list, function(a, b) return a.id < b.id end)
        return list
    end

    function VR.PushPlayers(only)
        local list = VR.PlayerList()
        if only then TriggerClientEvent('vr_admin:push', only, 'players', 'list', list) return end
        VR.Push('players', 'list', list)
    end

    -- live list: only while someone has the menu open
    CreateThread(function()
        while true do
            Wait(math.max(1, Config.PlayerListRefresh) * 1000)
            if next(VR.Viewers()) then VR.PushPlayers() end
        end
    end)

    function VR.PlayerEntry(src) return entry(src) end
end

-- ═══════════════════════════════════════════════════════════════ BANS
do
    local bans = {}    -- active bans in memory: { id, ids = {set}, tokens = {set}, reason, admin, expires, name }

    local function toSet(list)
        local s = {}
        for _, v in ipairs(list or {}) do s[v] = true end
        return s
    end

    function VR.LoadBans()
        bans = {}
        local now = os.time()
        for _, r in ipairs(MySQL.query.await(('SELECT * FROM `%s_bans` WHERE active = 1'):format(T)) or {}) do
            if not r.expires or r.expires > now then
                local okI, ids = pcall(json.decode, r.identifiers or '[]')
                local okT, tokens = pcall(json.decode, r.tokens or '[]')
                bans[#bans + 1] = { id = r.id, name = r.name, reason = r.reason, admin = r.admin, expires = r.expires,
                    created = r.created, source = r.source or 'menu', ref = r.ref,
                    ids = toSet(okI and ids or {}), tokens = toSet(okT and tokens or {}),
                    idList = okI and ids or {}, tokenList = okT and tokens or {} }
            end
        end
    end

    local function ignored(id)
        local kind = id:match('^(%w+):')
        return TableHas(SC.Bans.IgnoreIdentifiers, kind)
    end

    --- identifiers + tokens of a connected / connecting player
    function VR.Fingerprint(src)
        local ids, tokens = {}, {}
        for _, id in ipairs(GetPlayerIdentifiers(src)) do
            if not ignored(id) then ids[#ids + 1] = id end
        end
        if SC.Bans.UseTokens then
            for i = 0, GetNumPlayerTokens(src) - 1 do tokens[#tokens + 1] = GetPlayerToken(src, i) end
        end
        return ids, tokens
    end

    --- active ban matching identifiers / tokens, or nil
    function VR.FindBan(ids, tokens)
        local now = os.time()
        for i = #bans, 1, -1 do
            local b = bans[i]
            if b.expires and b.expires <= now then
                table.remove(bans, i)
            else
                for _, id in ipairs(ids) do if b.ids[id] then return b end end
                for _, t in ipairs(tokens or {}) do if b.tokens[t] then return b end end
            end
        end
        return nil
    end

    --- banned player connects with new identifiers → add them to the ban
    function VR.ExtendBan(b, ids, tokens)
        if not SC.Bans.ExtendIdentifiers then return end
        local changed = false
        for _, id in ipairs(ids) do if not b.ids[id] then b.ids[id] = true b.idList[#b.idList + 1] = id changed = true end end
        for _, t in ipairs(tokens or {}) do if not b.tokens[t] then b.tokens[t] = true b.tokenList[#b.tokenList + 1] = t changed = true end end
        if changed then
            MySQL.update(('UPDATE `%s_bans` SET identifiers = ?, tokens = ? WHERE id = ?'):format(T),
                { json.encode(b.idList), json.encode(b.tokenList), b.id })
        end
    end

    function VR.BanMessage(b)
        local msg = SC.Bans.Message or _L('ban_message')
        local rep = {
            server = Config.ServerName, reason = b.reason or '-', id = tostring(b.id), admin = b.admin or '-',
            expires = b.expires and VR.Fmt(b.expires) or _L('permanent'),
        }
        return (msg:gsub('{(%w+)}', function(k) return rep[k] or ('{' .. k .. '}') end))
    end

    --[[ Core of every ban (menu, txAdmin, anticheat).
         o = { name, ids, tokens, reason, admin (name), expires (unix | nil), source ('menu'|'txadmin'|'anticheat'),
               ref (txAdmin action id …), details } ]]
    function VR.CreateBan(o)
        local now = os.time()
        local ids, tokens = {}, {}
        for _, id in ipairs(o.ids or {}) do if not ignored(id) then ids[#ids + 1] = id end end
        for _, tk in ipairs(o.tokens or {}) do tokens[#tokens + 1] = tk end
        local id = MySQL.insert.await(('INSERT INTO `%s_bans` (name, identifiers, tokens, reason, admin, created, expires, source, ref, details) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'):format(T),
            { o.name, json.encode(ids), json.encode(tokens), o.reason, o.admin, now, o.expires, o.source or 'menu', o.ref, o.details })
        local b = { id = id, name = o.name, reason = o.reason, admin = o.admin, expires = o.expires, created = now,
            source = o.source or 'menu', ref = o.ref, ids = toSet(ids), tokens = toSet(tokens), idList = ids, tokenList = tokens }
        bans[#bans + 1] = b
        VR.Push('players', 'bans', true)
        return b
    end

    --- menu ban of an online player · hours = 0 → permanent
    function VR.Ban(admin, target, reason, hours)
        local ids, tokens = VR.Fingerprint(target)
        local expires = (hours and hours > 0) and (os.time() + math.floor(hours * 3600)) or nil
        local b = VR.CreateBan({ name = VR.Name(target), ids = ids, tokens = tokens, reason = reason,
            admin = admin == 0 and _L('console') or VR.Name(admin), expires = expires, source = 'menu' })
        VR.Log('Bans', _L('log_ban_title'), _L('log_ban', VR.Who(admin), VR.Who(target), reason,
            expires and VR.Fmt(expires) or _L('permanent')), admin, target)
        DropPlayer(target, VR.BanMessage(b))
        return b
    end

    --- already banned (same identifiers / tokens, still active)?
    function VR.HasActiveBan(ids, tokens) return VR.FindBan(ids or {}, tokens or {}) end

    function VR.BanById(banId)
        for _, b in ipairs(bans) do if b.id == banId then return b end end
    end

    --- fromTx = the unban came from txAdmin itself (do not send it back)
    function VR.Unban(admin, banId, quiet, fromTx)
        local b = VR.BanById(banId)
        if not fromTx and VR.TxRevoke then
            local row = MySQL.single.await(('SELECT source, ref, active FROM `%s_bans` WHERE id = ?'):format(T), { banId })
            if row and row.source == 'txadmin' and row.ref and row.active == 1 then
                CreateThread(function() VR.TxRevoke(row.ref, admin) end)
            end
        end
        MySQL.update.await(('UPDATE `%s_bans` SET active = 0 WHERE id = ?'):format(T), { banId })
        for i = #bans, 1, -1 do if bans[i].id == banId then table.remove(bans, i) end end
        if not quiet then VR.Log('Bans', _L('log_unban_title'), _L('log_unban', VR.Who(admin), banId), admin) end
        return b
    end

    function VR.BanList()
        local out = {}
        for _, r in ipairs(MySQL.query.await(('SELECT id, name, reason, admin, created, expires, active, source, ref, details FROM `%s_bans` ORDER BY id DESC LIMIT 500'):format(T)) or {}) do
            local expired = r.expires and r.expires <= os.time()
            out[#out + 1] = { id = r.id, name = r.name, reason = r.reason, admin = r.admin, created = r.created,
                expires = r.expires, active = r.active == 1 and not expired, source = r.source or 'menu', ref = r.ref, details = r.details }
        end
        return out
    end
end

-- ═══════════════════════════════════════════════════════════════ EXTERNAL BANS (txAdmin, anticheat)
do
    local AC, TX = SC.Anticheat, SC.TxAdmin

    --- creates the ban unless the player is already banned → ban | nil
    local function takeOver(o, logTitle, logText)
        if VR.HasActiveBan(o.ids, o.tokens) then return nil end
        local b = VR.CreateBan(o)
        VR.Log('Bans', logTitle, logText)
        return b
    end

    --- readable reason from the anticheat text ("NoClip detected" → "Anti Noclip")
    function VR.DetectionReason(text)
        local low = tostring(text or ''):lower()
        for _, d in ipairs(AC.Detections or {}) do
            if low:find(d[1], 1, true) then return d[2] end
        end
        return AC.DefaultReason
    end

    ---------------------------------------------------------------- anticheat (ElectronAC)
    local function acRunning() return AC.Enabled and GetResourceState(AC.Resource) == 'started' end
    local function hours() return (AC.Hours or 0) > 0 and os.time() + AC.Hours * 3600 or nil end

    --- ElectronAC ban records for these identifiers (exports are always called on "ElectronAC")
    local function electronBans(ids)
        if not acRunning() or #ids == 0 then return {} end
        local ok, list = pcall(function() return exports['ElectronAC']:getPlayerBans(ids) end)
        if not ok then print('^1[vr_admin] ElectronAC getPlayerBans: ' .. tostring(list) .. '^7') return {} end
        return type(list) == 'table' and list or {}
    end

    local function removeElectronBan(banId)
        if not AC.Replace or not banId then return end
        local ok, err = pcall(function() exports['ElectronAC']:removeBan(tostring(banId)) end)
        if not ok then print('^1[vr_admin] ElectronAC removeBan ' .. tostring(banId) .. ': ' .. tostring(err) .. '^7') end
    end

    --[[ Takes over every ElectronAC ban of these identifiers → our ban (new or already existing) | nil
         name / ids / tokens describe the player (online or just left). ]]
    function VR.TakeOverAnticheat(name, ids, tokens, src)
        local result = nil
        for _, rec in ipairs(electronBans(ids)) do
            local raw = tostring(rec.reason or '')
            local det = rec.details and tostring(rec.details) or nil
            local allIds = {}
            for _, id in ipairs(ids) do allIds[#allIds + 1] = id end
            for _, id in ipairs(type(rec.identifiers) == 'table' and rec.identifiers or {}) do
                if type(id) == 'string' and not TableHas(allIds, id) then allIds[#allIds + 1] = id end
            end
            local label = VR.DetectionReason(raw .. ' ' .. (det or ''))
            local b = takeOver({ name = rec.name or name, ids = allIds, tokens = tokens, reason = label, admin = AC.Admin,
                expires = hours(), source = 'anticheat', ref = rec.banId and tostring(rec.banId) or nil,
                details = (raw ~= '' and raw or nil) and (raw .. (det and (' · ' .. det) or '')) or det },
                _L('log_ac_title'), _L('log_ac', src and VR.Who(src) or tostring(rec.name or name), label, raw .. (det and (' · ' .. det) or '')))
            result = result or b or VR.HasActiveBan(allIds, tokens)
            removeElectronBan(rec.banId)
        end
        return result
    end

    -- left the server → did ElectronAC ban him?
    AddEventHandler('playerDropped', function()
        if not acRunning() then return end
        local src = source
        local name = VR.Name(src)
        local ids, tokens = VR.Fingerprint(src)
        SetTimeout(AC.CheckDelay or 1500, function() VR.TakeOverAnticheat(name, ids, tokens) end)
    end)

    -- direct report from own scripts / Electron security rules ("Trigger event")
    local function anticheatBan(src, reason, details)
        src = tonumber(src)
        if not AC.Enabled or not src or not GetPlayerName(src) then return false end
        local raw = tostring(reason or '')
        local det = details ~= nil and (type(details) == 'table' and json.encode(details) or tostring(details)) or nil
        local ids, tokens = VR.Fingerprint(src)
        local label = VR.DetectionReason(raw .. ' ' .. (det or ''))
        local b = takeOver({ name = VR.Name(src), ids = ids, tokens = tokens, reason = label, admin = AC.Admin, expires = hours(),
            source = 'anticheat', details = raw ~= '' and (raw .. (det and (' · ' .. det) or '')) or det },
            _L('log_ac_title'), _L('log_ac', VR.Who(src), label, raw)) or VR.HasActiveBan(ids, tokens)
        for _, rec in ipairs(electronBans(ids)) do removeElectronBan(rec.banId) end
        if b then DropPlayer(src, VR.BanMessage(b)) end
        return b ~= nil
    end
    exports('AnticheatBan', anticheatBan)
    AddEventHandler('vr_admin:anticheatBan', function(src, reason, details) anticheatBan(src, reason, details) end)   -- server only

    ---------------------------------------------------------------- txAdmin
    AddEventHandler('txAdmin:events:playerBanned', function(e)
        if not TX.ImportBans or type(e) ~= 'table' then return end
        local ids, tokens = {}, {}
        for _, id in ipairs(e.targetIds or {}) do ids[#ids + 1] = id end
        for _, hw in ipairs(e.targetHwids or {}) do tokens[#tokens + 1] = hw end
        local net = tonumber(e.targetNetId)
        if net and GetPlayerName(net) then   -- online: take everything we can see too
            local fi, ft = VR.Fingerprint(net)
            for _, id in ipairs(fi) do if not TableHas(ids, id) then ids[#ids + 1] = id end end
            for _, tk in ipairs(ft) do if not TableHas(tokens, tk) then tokens[#tokens + 1] = tk end end
        end
        if #ids == 0 and #tokens == 0 then return end
        local exp = tonumber(e.expiration)
        if exp and exp > 1e12 then exp = math.floor(exp / 1000) end
        local admin = tostring(e.author or 'txAdmin') .. ' (txAdmin)'
        local name = tostring(e.targetName or '?')
        print(('[%s] txAdmin-Ban empfangen: %s (%s)'):format(RES, name, tostring(e.actionId)))
        takeOver({ name = name, ids = ids, tokens = tokens, reason = tostring(e.reason or '-'), admin = admin,
            expires = exp, source = 'txadmin', ref = e.actionId and tostring(e.actionId) or nil,
            details = e.durationTranslated and tostring(e.durationTranslated) or nil },
            _L('log_tx_title'), _L('log_tx', name, tostring(e.reason or '-'), admin, exp and VR.Fmt(exp) or _L('permanent')))
    end)

    AddEventHandler('txAdmin:events:actionRevoked', function(e)
        if not TX.MirrorRevokes or type(e) ~= 'table' or e.actionType ~= 'ban' or not e.actionId then return end
        for _, r in ipairs(MySQL.query.await(('SELECT id FROM `%s_bans` WHERE source = \'txadmin\' AND ref = ? AND active = 1'):format(T), { tostring(e.actionId) }) or {}) do
            VR.Unban(0, r.id, true, true)
            VR.Log('Bans', _L('log_unban_title'), _L('log_tx_revoked', r.id, tostring(e.revokedBy or 'txAdmin')))
        end
    end)

    ---------------------------------------------------------------- txAdmin web API (account in config_server.lua)
    local API = TX.Api or {}
    local api = { cookie = nil, csrf = nil, blockedUntil = 0, ok = false, error = nil, lastSync = nil,
        imported = 0, lifted = 0, running = false, skipped = {} }

    local function urlenc(v)
        return (tostring(v):gsub('[^%w%-_%.~]', function(c) return ('%%%02X'):format(c:byte()) end))
    end

    local function request(method, path, body)
        local headers = { ['Content-Type'] = 'application/json', ['Accept'] = 'application/json' }
        if api.cookie then headers['Cookie'] = api.cookie end
        if api.csrf then headers['X-TxAdmin-CsrfToken'] = api.csrf end
        local p = promise.new()
        PerformHttpRequest((API.Url or ''):gsub('/+$', '') .. path, function(status, text, hdrs)
            p:resolve({ status = tonumber(status) or 0, body = text, headers = hdrs or {} })
        end, method, body and json.encode(body) or '', headers)
        local r = Citizen.Await(p)
        local ok, data = pcall(json.decode, r.body or '')
        r.data = (ok and type(data) == 'table') and data or nil
        return r
    end

    --- session cookie "txa:sess:<hash>=<uuid>" from the login answer
    local function sessionCookie(hdrs)
        for k, v in pairs(hdrs) do
            if tostring(k):lower() == 'set-cookie' then
                local lines = type(v) == 'table' and v or { tostring(v) }
                for _, line in ipairs(lines) do
                    local c = tostring(line):match('(txa:sess[^=;,%s]*=[%w%-]+)')
                    if c then return c end
                end
            end
        end
    end

    local function fail(msg)
        api.ok, api.error = false, msg
        print(('^1[%s] txAdmin: %s^7'):format(RES, msg))
        return false
    end

    local function login()
        if os.time() < api.blockedUntil then return false end
        if (API.Username or '') == '' or (API.Password or '') == '' then
            return fail(_L('tx_api_no_account'))
        end
        api.cookie, api.csrf = nil, nil
        local r = request('POST', '/auth/password', { username = API.Username, password = API.Password })
        if r.status == 0 then
            api.blockedUntil = os.time() + 60
            return fail(_L('tx_api_unreachable', API.Url))
        end
        if not r.data then
            api.blockedUntil = os.time() + 300
            return fail(_L('tx_api_bad_answer', r.status))
        end
        if r.data.error then
            local e = tostring(r.data.error)
            -- wrong password: wait 15 min so txAdmin does not block the login for everyone
            api.blockedUntil = os.time() + ((e:find('Wrong') or e:find('Too many')) and 900 or 300)
            return fail(_L('tx_api_login_failed', e))
        end
        api.cookie, api.csrf = sessionCookie(r.headers), r.data.csrfToken
        if not api.cookie or not api.csrf then
            api.blockedUntil = os.time() + 300
            return fail(_L('tx_api_no_session'))
        end
        api.ok, api.error, api.admin = true, nil, r.data.name or API.Username
        local perms = r.data.permissions or {}
        api.canBan = TableHas(perms, 'all_permissions') or TableHas(perms, 'players.ban')
        print(('^2[%s] txAdmin: angemeldet als %s%s^7'):format(RES, api.admin, api.canBan and '' or (' – ' .. _L('tx_api_no_ban_perm'))))
        return true
    end

    --- request with session; logs in again when txAdmin ended the session
    local function call(method, path, body)
        if not api.cookie and not login() then return nil end
        local r = request(method, path, body)
        if r.data and r.data.logout then
            if not login() then return nil end
            r = request(method, path, body)
        end
        if r.status == 0 then fail(_L('tx_api_unreachable', API.Url)); return nil end
        return r
    end

    local function knownTxBans()
        local out = {}
        for _, r in ipairs(MySQL.query.await(('SELECT id, ref, active FROM `%s_bans` WHERE source = \'txadmin\' AND ref IS NOT NULL'):format(T)) or {}) do
            out[r.ref] = r
        end
        return out
    end

    --- import one txAdmin ban action (full data incl. identifiers)
    local function importAction(id)
        local r = call('GET', '/history/action?id=' .. urlenc(id))
        local a = r and r.data and r.data.action
        if type(a) ~= 'table' or a.type ~= 'ban' then return false end
        local ids, tokens = {}, {}
        for _, x in ipairs(a.ids or {}) do ids[#ids + 1] = x end
        for _, x in ipairs(a.hwids or {}) do tokens[#tokens + 1] = x end
        if #ids == 0 and #tokens == 0 then return false end
        local exp = tonumber(a.expiration)
        if exp and exp > 1e12 then exp = math.floor(exp / 1000) end
        local name = type(a.playerName) == 'string' and a.playerName or _L('tx_ids_only')
        local admin = tostring(a.author or 'txAdmin') .. ' (txAdmin)'
        if VR.HasActiveBan(ids, tokens) then return false end
        local b = VR.CreateBan({ name = name, ids = ids, tokens = tokens, reason = tostring(a.reason or '-'), admin = admin,
            expires = exp, source = 'txadmin', ref = tostring(a.id) })
        VR.Log('Bans', _L('log_tx_title'), _L('log_tx', name, tostring(a.reason or '-'), admin, exp and VR.Fmt(exp) or _L('permanent')))
        return b ~= nil
    end

    --- reads every ban from txAdmin, takes over new ones, lifts ours when revoked there
    function VR.TxSync()
        if not API.Enabled then return false, _L('tx_api_off') end
        if api.running then return false, _L('tx_api_running') end
        api.running = true
        local ok, done, result = pcall(function()
            local known = knownTxBans()
            local baseline = GetResourceKvpInt('vr_tx_baseline')
            if baseline == 0 then
                baseline = API.ImportOld and 1 or os.time()
                SetResourceKvpInt('vr_tx_baseline', baseline)
            end
            local imported, lifted, pages, offTs, offId = 0, 0, 0, nil, nil
            repeat
                local q = '/history/search?sortingKey=timestamp&sortingDesc=true&filterbyType=ban'
                if offTs then q = q .. '&offsetParam=' .. offTs .. '&offsetActionId=' .. urlenc(offId) end
                local r = call('GET', q)
                if not r then return false end
                if not r.data or type(r.data.history) ~= 'table' then
                    fail(_L('tx_api_bad_answer', r.status) .. (r.data and r.data.error and (' · ' .. tostring(r.data.error)) or ''))
                    return false
                end
                for _, a in ipairs(r.data.history) do
                    local k = known[a.id]
                    if a.isRevoked or a.banExpiration == 'expired' then
                        if k and k.active == 1 and a.isRevoked and TX.MirrorRevokes then
                            VR.Unban(0, k.id, true, true)
                            VR.Log('Bans', _L('log_unban_title'), _L('log_tx_revoked', k.id, 'txAdmin'))
                            lifted = lifted + 1
                        end
                    elseif not k and not api.skipped[a.id] and (tonumber(a.timestamp) or 0) >= baseline then
                        if importAction(a.id) then imported = imported + 1 else api.skipped[a.id] = true end
                    end
                    offTs, offId = a.timestamp, a.id
                end
                pages = pages + 1
            until r.data.hasReachedEnd or pages >= 50
            api.ok, api.error, api.lastSync = true, nil, os.time()
            api.imported, api.lifted = api.imported + imported, api.lifted + lifted
            if imported > 0 or lifted > 0 then
                print(('^2[%s] txAdmin-Abgleich: %d Bans übernommen, %d aufgehoben^7'):format(RES, imported, lifted))
            end
            return true, { imported = imported, lifted = lifted }
        end)
        api.running = false
        if not ok then fail(tostring(done)); return false, api.error end
        if not done then return false, api.error or _L('tx_api_bad_answer', '?') end
        return true, result
    end

    --- unban in the menu → revoke in txAdmin
    function VR.TxRevoke(actionId, admin)
        if not API.Enabled or not API.RevokeInTx then return end
        local r = call('POST', '/history/revokeAction', { actionId = actionId })
        if r and r.data and r.data.error then
            print(('^3[%s] txAdmin: Ban %s konnte nicht aufgehoben werden: %s^7'):format(RES, actionId, tostring(r.data.error)))
        elseif r then
            VR.Log('Bans', _L('log_unban_title'), _L('log_tx_revoked_by_menu', actionId, VR.Who(admin)))
        end
    end

    function VR.TxStatus()
        return { enabled = API.Enabled == true, ok = api.ok, error = api.error, admin = api.admin, canBan = api.canBan,
            lastSync = api.lastSync, imported = api.imported, lifted = api.lifted, url = API.Url, interval = API.Interval }
    end

    if API.Enabled then
        CreateThread(function()
            Wait(8000)
            while true do
                VR.TxSync()
                Wait(math.max(1, tonumber(API.Interval) or 3) * 60000)
            end
        end)
    end

    -- console: vr_txsync → check now and print the result
    RegisterCommand('vr_txsync', function(src)
        if src ~= 0 then return end
        CreateThread(function()
            local ok, res = VR.TxSync()
            if ok then print(('[%s] txAdmin-Abgleich ok: %d übernommen, %d aufgehoben'):format(RES, res.imported, res.lifted))
            else print(('[%s] txAdmin-Abgleich fehlgeschlagen: %s'):format(RES, tostring(res))) end
        end)
    end, true)
end

-- ═══════════════════════════════════════════════════════════════ WARNS
do
    local counts = {}   -- [identifier] = n (cache for the player list)

    function VR.Warn(admin, target, reason)
        local identifier = VR.Identifier(target)
        local adminName = admin == 0 and _L('console') or VR.Name(admin)
        MySQL.insert.await(('INSERT INTO `%s_warns` (identifier, name, reason, admin, created) VALUES (?, ?, ?, ?, ?)'):format(T),
            { identifier, VR.Name(target), reason, adminName, os.time() })
        local n = MySQL.scalar.await(('SELECT COUNT(*) FROM `%s_warns` WHERE identifier = ?'):format(T), { identifier }) or 1
        counts[identifier] = n
        TriggerClientEvent('vr_admin:warn', target, { reason = reason, admin = adminName, count = n, delay = Config.Warn.AcknowledgeDelay })
        VR.Log('Warns', _L('log_warn_title'), _L('log_warn', VR.Who(admin), VR.Who(target), reason, n), admin, target)
        return n
    end

    function VR.WarnList(identifier)
        return MySQL.query.await(('SELECT id, reason, admin, created FROM `%s_warns` WHERE identifier = ? ORDER BY id DESC'):format(T), { identifier }) or {}
    end

    function VR.DeleteWarn(admin, id)
        MySQL.update.await(('DELETE FROM `%s_warns` WHERE id = ?'):format(T), { id })
        VR.Log('Warns', _L('log_warn_delete_title'), _L('log_warn_delete', VR.Who(admin), id), admin)
    end

    RegisterNetEvent('vr_admin:warnAck', function()
        VR.Log('Warns', _L('log_warn_ack_title'), _L('log_warn_ack', VR.Who(source)), nil, source)
    end)
end

-- ═══════════════════════════════════════════════════════════════ TICKETS & REFUNDS
do
    local function ticketRow(r)
        local refund
        if r.refund then local ok, v = pcall(json.decode, r.refund) refund = ok and v or nil end
        return { id = r.id, identifier = r.identifier, name = r.name, category = r.category, text = r.text,
            status = r.status, claimedBy = r.claimed_by, refund = refund, refundStatus = r.refund_status,
            created = r.created, updated = r.updated, online = VR.FindByIdentifier(r.identifier) }
    end

    function VR.TicketList(filter)
        local where = filter == 'closed' and "status = 'closed'" or "status <> 'closed'"
        local out = {}
        for _, r in ipairs(MySQL.query.await(('SELECT * FROM `%s_tickets` WHERE %s ORDER BY updated DESC LIMIT 200'):format(T, where)) or {}) do
            out[#out + 1] = ticketRow(r)
        end
        return out
    end

    function VR.Ticket(id)
        local r = MySQL.single.await(('SELECT * FROM `%s_tickets` WHERE id = ?'):format(T), { id })
        if not r then return nil end
        local t = ticketRow(r)
        t.messages = MySQL.query.await(('SELECT author, staff, text, created FROM `%s_ticket_msgs` WHERE ticket_id = ? ORDER BY id'):format(T), { id }) or {}
        return t
    end

    local function addMsg(id, author, staff, text)
        MySQL.insert.await(('INSERT INTO `%s_ticket_msgs` (ticket_id, author, staff, text, created) VALUES (?, ?, ?, ?, ?)'):format(T),
            { id, author, staff and 1 or 0, text, os.time() })
        MySQL.update.await(('UPDATE `%s_tickets` SET updated = ? WHERE id = ?'):format(T), { os.time(), id })
    end

    local function notifyStaff(msg)
        for _, s in ipairs(VR.StaffOnline('tickets')) do VR.Notify(s, msg, 'info') end
        VR.Push('tickets', 'changed', true)
    end

    --- refund from the form → clean table
    local function cleanRefund(d)
        if type(d) ~= 'table' then return nil end
        local items = {}
        for _, it in ipairs(type(d.items) == 'table' and d.items or {}) do
            local name = tostring(it.name or ''):sub(1, 50)
            local amount = math.floor(tonumber(it.amount) or 0)
            if name ~= '' and amount > 0 then items[#items + 1] = { name = name, amount = math.min(amount, 1000) } end
            if #items >= 20 then break end
        end
        local account = TableHas(Config.Tickets.RefundAccounts, d.account) and d.account or 'money'
        return { money = math.max(0, math.min(10000000, math.floor(tonumber(d.money) or 0))), account = account,
            items = items, weapons = tostring(d.weapons or ''):sub(1, 300) }
    end

    -- player side --------------------------------------------------------------
    function VR.CreateTicket(src, d)
        if type(d) ~= 'table' then return false, _L('invalid') end
        local identifier = VR.Identifier(src)
        local category = TableHas(Config.Tickets.Categories, d.category) and d.category or 'question'
        local text = tostring(d.text or ''):sub(1, 2000)
        if #text < 5 then return false, _L('ticket_too_short') end
        local open = MySQL.scalar.await(('SELECT COUNT(*) FROM `%s_tickets` WHERE identifier = ? AND status <> \'closed\''):format(T), { identifier }) or 0
        if open >= Config.Tickets.MaxOpenPerPlayer then return false, _L('ticket_limit', Config.Tickets.MaxOpenPerPlayer) end
        local refund = category == 'refund' and cleanRefund(d.refund) or nil
        local now = os.time()
        local id = MySQL.insert.await(('INSERT INTO `%s_tickets` (identifier, name, category, text, refund, refund_status, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'):format(T),
            { identifier, VR.Name(src), category, text, refund and json.encode(refund) or nil, refund and 'pending' or 'none', now, now })
        notifyStaff(_L('ticket_new_staff', id, VR.Name(src), _L('cat_' .. category)))
        VR.Log(refund and 'Refunds' or 'Tickets', _L('log_ticket_title'), _L('log_ticket', VR.Who(src), id, _L('cat_' .. category), text), nil, src)
        return true, { id = id }
    end

    function VR.MyTickets(src)
        local out = {}
        for _, r in ipairs(MySQL.query.await(('SELECT * FROM `%s_tickets` WHERE identifier = ? ORDER BY updated DESC LIMIT 20'):format(T), { VR.Identifier(src) }) or {}) do
            local t = ticketRow(r)
            t.messages = MySQL.query.await(('SELECT author, staff, text, created FROM `%s_ticket_msgs` WHERE ticket_id = ? ORDER BY id'):format(T), { t.id }) or {}
            out[#out + 1] = t
        end
        return out
    end

    function VR.PlayerReply(src, id, text)
        text = tostring(text or ''):sub(1, 1000)
        if #text < 1 then return false, _L('invalid') end
        local r = MySQL.single.await(('SELECT identifier, status FROM `%s_tickets` WHERE id = ?'):format(T), { id })
        if not r or r.identifier ~= VR.Identifier(src) then return false, _L('invalid') end
        if r.status == 'closed' then return false, _L('ticket_closed') end
        addMsg(id, VR.Name(src), false, text)
        notifyStaff(_L('ticket_reply_staff', id, VR.Name(src)))
        return true
    end

    -- staff side ---------------------------------------------------------------
    function VR.StaffReply(src, id, text)
        text = tostring(text or ''):sub(1, 1000)
        if #text < 1 then return false, _L('invalid') end
        local t = VR.Ticket(id)
        if not t then return false, _L('invalid') end
        addMsg(id, VR.Name(src), true, text)
        if t.status == 'open' then
            MySQL.update.await(('UPDATE `%s_tickets` SET status = \'claimed\', claimed_by = ? WHERE id = ?'):format(T), { VR.Name(src), id })
        end
        if t.online then VR.Notify(t.online, _L('ticket_reply_player', id), 'info') end
        VR.Push('tickets', 'changed', true)
        return true
    end

    function VR.SetTicketStatus(src, id, status)
        if status == 'claimed' then
            MySQL.update.await(('UPDATE `%s_tickets` SET status = \'claimed\', claimed_by = ?, updated = ? WHERE id = ?'):format(T), { VR.Name(src), os.time(), id })
        else
            MySQL.update.await(('UPDATE `%s_tickets` SET status = \'closed\', updated = ? WHERE id = ?'):format(T), { os.time(), id })
            local t = VR.Ticket(id)
            if t and t.online then VR.Notify(t.online, _L('ticket_closed_player', id), 'info') end
        end
        VR.Log('Tickets', _L('log_ticket_status_title'), _L('log_ticket_status', VR.Who(src), id, _L('status_' .. status)), src)
        VR.Push('tickets', 'changed', true)
        return true
    end

    --- pay an approved refund (player must be online)
    local function payout(t, xPlayer)
        local ok, res = pcall(SC.RefundPayout, xPlayer, t.refund)
        if not ok or res == false then
            print('^1[vr_admin] refund payout failed: ' .. tostring(res) .. '^7')
            return false
        end
        MySQL.update.await(('UPDATE `%s_tickets` SET refund_status = \'paid\', updated = ? WHERE id = ?'):format(T), { os.time(), t.id })
        VR.Notify(xPlayer.source, _L('refund_paid', t.id), 'success')
        return true
    end

    function VR.RefundDecision(src, id, approve)
        local t = VR.Ticket(id)
        if not t or not t.refund or (t.refundStatus ~= 'pending' and t.refundStatus ~= 'approved') then return false, _L('invalid') end
        if not approve then
            MySQL.update.await(('UPDATE `%s_tickets` SET refund_status = \'declined\', updated = ? WHERE id = ?'):format(T), { os.time(), id })
            addMsg(id, VR.Name(src), true, _L('refund_declined_msg'))
            if t.online then VR.Notify(t.online, _L('refund_declined', id), 'error') end
            VR.Log('Refunds', _L('log_refund_title'), _L('log_refund_declined', VR.Who(src), id, t.name), src)
            VR.Push('tickets', 'changed', true)
            return true, { status = 'declined' }
        end
        MySQL.update.await(('UPDATE `%s_tickets` SET refund_status = \'approved\', updated = ? WHERE id = ?'):format(T), { os.time(), id })
        addMsg(id, VR.Name(src), true, _L('refund_approved_msg'))
        local status = 'approved'
        local xPlayer = t.online and ESX.GetPlayerFromId(t.online)
        if xPlayer and payout(t, xPlayer) then status = 'paid' end
        VR.Log('Refunds', _L('log_refund_title'), _L('log_refund_approved', VR.Who(src), id, t.name,
            json.encode(t.refund), status == 'paid' and _L('refund_now') or _L('refund_later')), src)
        VR.Push('tickets', 'changed', true)
        return true, { status = status }
    end

    -- approved while offline → pay on the next login
    function VR.PayPendingRefunds(src)
        local xPlayer = ESX.GetPlayerFromId(src)
        if not xPlayer or not VR.DBReady then return end
        for _, r in ipairs(MySQL.query.await(('SELECT * FROM `%s_tickets` WHERE identifier = ? AND refund_status = \'approved\''):format(T), { xPlayer.identifier }) or {}) do
            payout(ticketRow(r), xPlayer)
        end
    end
end

-- ═══════════════════════════════════════════════════════════════ DISCORD (roles, boosters, group sync)
do
    local D = SC.Discord
    local cache = {}   -- [discordId] = { t, ok, member }

    --- member of the guild → callback(ok, member|nil, err)   member = { roles = {...}, booster = bool }
    function VR.DiscordMember(discordId, cb)
        if not D.Enabled or D.BotToken == '' or D.GuildId == '' then return cb(false, nil, 'disabled') end
        local c = cache[discordId]
        if c and os.time() - c.t < 60 then return cb(c.ok, c.member, c.err) end
        PerformHttpRequest(('https://discord.com/api/v10/guilds/%s/members/%s'):format(D.GuildId, discordId), function(status, body)
            local ok, member, err = false, nil, nil
            if status == 200 then
                local okDec, data = pcall(json.decode, body or '')
                if okDec and data then
                    ok, member = true, { roles = data.roles or {}, booster = data.premium_since ~= nil }
                end
            elseif status == 404 then
                ok = true                     -- request worked, not a member
            else
                err = 'http ' .. tostring(status)
            end
            cache[discordId] = { t = os.time(), ok = ok, member = member, err = err }
            cb(ok, member, err)
        end, 'GET', '', { Authorization = 'Bot ' .. D.BotToken })
    end

    --[[ Discord profile pictures (bot token only, the guild is not needed).
         Fetched once per player, kept 6 h. Without a token every player shows the initial instead. ]]
    local avatars, pending = {}, {}   -- [discordId] = { url | false, t }
    function VR.Avatar(discordId)
        if not discordId then return nil end
        local c = avatars[discordId]
        if c and os.time() - c.t < 6 * 3600 then return c.url or nil end
        if D.BotToken == '' or pending[discordId] then return c and c.url or nil end
        pending[discordId] = true
        PerformHttpRequest(('https://discord.com/api/v10/users/%s'):format(discordId), function(status, body)
            pending[discordId] = nil
            local url = false
            if status == 200 then
                local okDec, u = pcall(json.decode, body or '')
                if okDec and u then
                    if u.avatar then
                        local ext = tostring(u.avatar):sub(1, 2) == 'a_' and 'gif' or 'png'
                        url = ('https://cdn.discordapp.com/avatars/%s/%s.%s?size=128'):format(discordId, u.avatar, ext)
                    else
                        -- default Discord avatar (new username system: (id >> 22) % 6)
                        local n = tonumber(discordId:sub(1, 15)) or 0
                        url = ('https://cdn.discordapp.com/embed/avatars/%d.png'):format(n % 6)
                    end
                end
            end
            avatars[discordId] = { url = url, t = os.time() }
        end, 'GET', '', { Authorization = 'Bot ' .. D.BotToken })
        return c and c.url or nil
    end

    function VR.DiscordMemberAwait(discordId)
        local p = promise.new()
        VR.DiscordMember(discordId, function(ok, member, err) p:resolve({ ok, member, err }) end)
        return table.unpack(Citizen.Await(p))
    end

    --- group from roles (first match), or DefaultGroup
    function VR.GroupFromRoles(roles)
        local set = {}
        for _, r in ipairs(roles or {}) do set[r] = true end
        for _, m in ipairs(D.Groups) do
            if set[m.role] then return m.group end
        end
        return D.DefaultGroup
    end

    local managed = {}
    for _, m in ipairs(D.Groups) do managed[m.group] = true end
    managed[D.DefaultGroup] = true

    function VR.SyncGroup(src)
        if not D.Enabled or not D.SyncGroups or not ESX then return end
        local xPlayer = ESX.GetPlayerFromId(src)
        local discord = VR.Ids(src).discord
        if not xPlayer or not discord then return end
        VR.DiscordMember(discord:sub(9), function(ok, member)
            if not ok then return end
            if not member and D.KeepGroupIfNotMember then return end
            local want = VR.GroupFromRoles(member and member.roles or {})
            local have = xPlayer.getGroup()
            if have == want then return end
            if not D.StrictGroups and not managed[have] then return end   -- set by another script
            xPlayer.setGroup(want)
            VR.UpdateTag(src)
            TriggerClientEvent('vr_admin:groupChanged', src)
            VR.Log('Groups', _L('log_group_title'), _L('log_group', VR.Who(src), have, want), nil, src)
        end)
    end

    if D.Enabled and D.SyncGroups and (D.ResyncMinutes or 0) > 0 then
        CreateThread(function()
            while true do
                Wait(D.ResyncMinutes * 60000)
                for _, src in ipairs(VR.Online()) do VR.SyncGroup(src) Wait(250) end
            end
        end)
    end
end

-- ═══════════════════════════════════════════════════════════════ WHITELIST
do
    local W = SC.Whitelist

    function VR.WhitelistEnabled()
        if VR.Settings.whitelist ~= nil then return VR.Settings.whitelist == true end
        return W.Enabled
    end

    --- status for a list of identifiers: 'accepted' | 'pending' | 'denied' | nil, row
    function VR.WhitelistStatus(ids)
        for _, id in ipairs(ids) do
            local r = MySQL.single.await(('SELECT * FROM `%s_whitelist` WHERE identifier = ?'):format(T), { id })
            if r then return r.status, r end
        end
        return nil
    end

    function VR.WhitelistRequest(identifier, name)
        local now = os.time()
        MySQL.insert.await(('INSERT INTO `%s_whitelist` (identifier, name, status, created, updated) VALUES (?, ?, \'pending\', ?, ?) ON DUPLICATE KEY UPDATE status = \'pending\', name = VALUES(name), updated = VALUES(updated)'):format(T),
            { identifier, name, now, now })
        VR.Log('Whitelist', _L('log_wl_request_title'), _L('log_wl_request', name, identifier))
        for _, s in ipairs(VR.StaffOnline('whitelist')) do VR.Notify(s, _L('wl_new_staff', name), 'info') end
        VR.Push('whitelist', 'changed', true)
    end

    function VR.WhitelistSet(admin, identifier, status, name)
        local now = os.time()
        MySQL.insert.await(('INSERT INTO `%s_whitelist` (identifier, name, status, added_by, created, updated) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE status = VALUES(status), added_by = VALUES(added_by), updated = VALUES(updated)'):format(T),
            { identifier, name or identifier, status, VR.Name(admin), now, now })
        VR.Log('Whitelist', _L('log_wl_title'), _L('log_wl', VR.Who(admin), identifier, _L('wl_status_' .. status)), admin)
        VR.Push('whitelist', 'changed', true)
    end

    function VR.WhitelistRemove(admin, identifier)
        MySQL.update.await(('DELETE FROM `%s_whitelist` WHERE identifier = ?'):format(T), { identifier })
        VR.Log('Whitelist', _L('log_wl_title'), _L('log_wl', VR.Who(admin), identifier, _L('wl_status_removed')), admin)
        VR.Push('whitelist', 'changed', true)
    end

    function VR.WhitelistList()
        return MySQL.query.await(('SELECT * FROM `%s_whitelist` ORDER BY FIELD(status, \'pending\', \'accepted\', \'denied\'), updated DESC LIMIT 500'):format(T)) or {}
    end
end

-- ═══════════════════════════════════════════════════════════════ LIVE CONSOLE
do
    local C = SC.Console
    local lines, pending = {}, {}

    local function mask(s)
        if not C.MaskIPs then return s end
        return (s:gsub('%d+%.%d+%.%d+%.%d+', 'x.x.x.x'))
    end

    if C.Enabled then
        RegisterConsoleListener(function(channel, message)
            message = mask(tostring(message or ''))
            if message == '' then return end
            local line = { c = channel, m = message, t = os.time() }
            lines[#lines + 1] = line
            if #lines > C.MaxLines then table.remove(lines, 1) end
            pending[#pending + 1] = line
        end)
        -- batched push (max. 4x per second, only to staff on the console page)
        CreateThread(function()
            while true do
                Wait(250)
                if #pending > 0 then
                    local batch = pending
                    pending = {}
                    VR.Push('console', 'lines', batch)
                end
            end
        end)
    end

    function VR.ConsoleLines() return lines end

    local protected = {}
    for _, r in ipairs(SC.ProtectedResources) do protected[r:lower()] = true end
    protected[RES:lower()] = true

    --- allowed? → true | false, reason
    function VR.CommandAllowed(cmd)
        cmd = tostring(cmd or ''):gsub('^%s+', ''):gsub('%s+$', '')
        if cmd == '' then return false, _L('console_empty') end
        if cmd:find(';', 1, true) or cmd:find('\n', 1, true) then return false, _L('console_multi') end
        local first = cmd:match('^(%S+)'):lower()
        if #C.Whitelist > 0 then
            local okW = false
            for _, w in ipairs(C.Whitelist) do if w:lower() == first then okW = true break end end
            if not okW then return false, _L('console_not_whitelisted', first) end
        end
        for _, b in ipairs(C.Blacklist) do
            if b:lower() == first then return false, _L('console_blocked', first) end
        end
        for _, pat in ipairs(C.BlacklistPatterns) do
            if first:find(pat) then return false, _L('console_blocked', first) end
        end
        if first == 'stop' or first == 'restart' or first == 'ensure' then
            local target = (cmd:match('^%S+%s+(%S+)') or ''):lower()
            if protected[target] then return false, _L('resource_protected', target) end
        end
        return true, cmd
    end

    function VR.Exec(src, cmd)
        local ok, res = VR.CommandAllowed(cmd)
        if not ok then
            VR.Log('Console', _L('log_console_blocked_title'), _L('log_console', VR.Who(src), tostring(cmd)), src)
            return false, res
        end
        if C.LogCommands then VR.Log('Console', _L('log_console_title'), _L('log_console', VR.Who(src), res), src) end
        ExecuteCommand(res)
        return true
    end

    function VR.IsProtected(name) return protected[tostring(name):lower()] == true end
end

-- ═══════════════════════════════════════════════════════════════ RESTART & ANNOUNCE
do
    local restartAt, restartReason = nil, nil

    function VR.Announce(admin, title, text, duration)
        local A = SC.Announce
        if not A.Enabled then return false, _L('announce_off') end
        if A.HudResource ~= '' and GetResourceState(A.HudResource) ~= 'started' then
            return false, _L('announce_no_hud', A.HudResource)
        end
        title = tostring(title or ''):sub(1, 80)
        text = tostring(text or ''):sub(1, 500)
        if title == '' then return false, _L('invalid') end
        A.Send(title, text, math.max(4, math.min(60, tonumber(duration) or 10)) * 1000, admin and admin ~= 0 and VR.Name(admin) or nil)
        VR.Log('Announce', _L('log_announce_title'), _L('log_announce', VR.Who(admin), title, text), admin)
        return true
    end

    function VR.ScheduleRestart(admin, minutes, reason)
        minutes = math.max(1, math.min(120, math.floor(tonumber(minutes) or 5)))
        restartAt = os.time() + minutes * 60
        restartReason = tostring(reason or ''):sub(1, 100)
        if restartReason == '' then restartReason = _L('restart_default_reason') end
        local token = restartAt
        VR.Log('Server', _L('log_restart_title'), _L('log_restart', VR.Who(admin), minutes, restartReason), admin)
        CreateThread(function()
            local announced = {}
            while restartAt == token do
                local left = restartAt - os.time()
                if left <= 0 then
                    SC.Restart(restartReason)
                    restartAt = nil
                    return
                end
                for _, s in ipairs(Config.Restart.Countdown) do
                    if left <= s and not announced[s] then
                        announced[s] = true
                        local txt = s >= 60 and _L('restart_in_min', math.floor(s / 60)) or _L('restart_in_sec', s)
                        pcall(SC.Announce.Send, _L('restart_title'), txt .. ' · ' .. restartReason, 10000, nil)
                        TriggerClientEvent('chat:addMessage', -1, { args = { Config.ServerName, txt .. ' · ' .. restartReason } })
                    end
                end
                Wait(1000)
            end
        end)
        return true, { at = restartAt }
    end

    function VR.CancelRestart(admin)
        if not restartAt then return false, _L('restart_none') end
        restartAt = nil
        pcall(SC.Announce.Send, _L('restart_title'), _L('restart_cancelled'), 8000, nil)
        VR.Log('Server', _L('log_restart_title'), _L('log_restart_cancel', VR.Who(admin)), admin)
        return true
    end

    function VR.RestartState() return restartAt and { at = restartAt, reason = restartReason } or nil end
end

-- ═══════════════════════════════════════════════════════════════ TEAM CHAT
do
    function VR.TeamChat(src, msg)
        msg = tostring(msg or ''):gsub('^%s+', ''):sub(1, 300)
        if msg == '' then return false end
        local g = VR.GroupDef(src)
        local discord = VR.Ids(src).discord
        local data = { name = VR.Name(src), id = src, rank = g and g.label or '', color = g and g.color or Config.Accent,
            avatar = discord and VR.Avatar(discord:sub(9)) or nil,
            msg = msg, time = os.time() }
        for _, s in ipairs(VR.StaffOnline('teamchat')) do TriggerClientEvent('vr_admin:teamchat', s, data) end
        if SC.Webhooks.TeamChat ~= '' then VR.Webhook('TeamChat', _L('log_teamchat_title'), ('**%s:** %s'):format(VR.Name(src), msg)) end
        return true
    end

    if Config.Commands.TeamChat ~= '' then
        RegisterCommand(Config.Commands.TeamChat, function(src, args)
            if src == 0 then return end
            if not VR.Has(src, 'teamchat') then return VR.Notify(src, _L('no_permission'), 'error') end
            VR.TeamChat(src, table.concat(args, ' '))
        end, false)
    end
end

-- ═══════════════════════════════════════════════════════════════ ACTIONS (menu requests)
do
    local A = {}       -- name = { perm, fn(src, data) → ok, result|error }
    local backPos = {} -- [src] = vector3 before the last teleport

    local function target(d)
        local t = tonumber(type(d) == 'table' and d.id or nil)
        if not t or not GetPlayerName(t) then return nil end
        return t
    end
    local function protectedTarget(src, t)
        if not VR.Above(src, t) then return _L('higher_rank') end
    end
    local function coords(src)
        local ped = GetPlayerPed(src)
        return ped ~= 0 and GetEntityCoords(ped) or nil
    end

    -- ----------------------------------------------------------------- profile / dashboard
    A.me = { 'menu', function(src)
        local g = VR.GroupDef(src)
        local discord = VR.Ids(src).discord
        return true, { id = src, name = VR.Name(src), group = VR.Group(src), rank = g and g.label, color = g and g.color,
            avatar = discord and VR.Avatar(discord:sub(9)) or nil,
            level = g and g.level or 0, perms = VR.Perms(src), duty = Player(src).state.vrDuty == true,
            whitelist = VR.WhitelistEnabled(), maintenance = VR.Settings.maintenance == true,
            console = SC.Console.Enabled, restart = VR.RestartState() }
    end }

    A.dashboard = { 'menu', function()
        local staff, duty = 0, 0
        for _, s in ipairs(VR.Online()) do
            if VR.IsStaff(s) then staff = staff + 1 end
            if Player(s).state.vrDuty then duty = duty + 1 end
        end
        local openTickets = MySQL.scalar.await(('SELECT COUNT(*) FROM `%s_tickets` WHERE status <> \'closed\''):format(T)) or 0
        local refunds = MySQL.scalar.await(('SELECT COUNT(*) FROM `%s_tickets` WHERE refund_status = \'pending\''):format(T)) or 0
        local bans = MySQL.scalar.await(('SELECT COUNT(*) FROM `%s_bans` WHERE active = 1 AND (expires IS NULL OR expires > ?)'):format(T), { os.time() }) or 0
        local warns = MySQL.scalar.await(('SELECT COUNT(*) FROM `%s_warns` WHERE created > ?'):format(T), { os.time() - 86400 }) or 0
        local pendingWl = VR.WhitelistEnabled() and (MySQL.scalar.await(('SELECT COUNT(*) FROM `%s_whitelist` WHERE status = \'pending\''):format(T)) or 0) or nil
        return true, { players = #VR.Online(), maxPlayers = GetConvarInt('sv_maxclients', 48), staff = staff, duty = duty,
            tickets = openTickets, refunds = refunds, bans = bans, warnsToday = warns, whitelistPending = pendingWl,
            feed = (function() local f, o = VR.Feed(), {} for i = 1, math.min(30, #f) do o[i] = f[i] end return o end)(), restart = VR.RestartState() }
    end }

    -- ----------------------------------------------------------------- players
    A.players = { 'players', function() return true, VR.PlayerList() end }

    A.player = { 'players', function(src, d)
        local t = target(d)
        if not t then return false, _L('player_offline') end
        local e = VR.PlayerEntry(t)
        local ids = VR.Ids(t)
        e.identifiers = VR.Has(src, 'ban') and ids or { discord = ids.discord }
        e.identifier = VR.Identifier(t)
        e.warns = VR.WarnList(e.identifier)
        local xPlayer = ESX.GetPlayerFromId(t)
        if xPlayer then
            local acc = {}
            for _, a in ipairs(xPlayer.getAccounts and xPlayer.getAccounts() or {}) do acc[#acc + 1] = { name = a.name, label = a.label, money = a.money } end
            e.accounts = acc
        end
        local ped = GetPlayerPed(t)
        e.health = ped ~= 0 and GetEntityHealth(ped) or 0
        e.armour = ped ~= 0 and GetPedArmour(ped) or 0
        return true, e
    end }

    -- ----------------------------------------------------------------- teleport
    A["goto"] = { 'teleport', function(src, d)
        local t = target(d)
        if not t then return false, _L('player_offline') end
        backPos[src] = coords(src)
        local c = coords(t)
        if not c then return false, _L('player_offline') end
        TriggerClientEvent('vr_admin:teleport', src, c)
        VR.Log('Teleport', _L('log_goto_title'), _L('log_goto', VR.Who(src), VR.Who(t)), src, t)
        return true
    end }
    A.bring = { 'teleport', function(src, d)
        local t = target(d)
        if not t then return false, _L('player_offline') end
        local err = protectedTarget(src, t) if err then return false, err end
        backPos[t] = coords(t)
        TriggerClientEvent('vr_admin:teleport', t, coords(src))
        VR.Log('Teleport', _L('log_bring_title'), _L('log_bring', VR.Who(src), VR.Who(t)), src, t)
        return true
    end }
    A.back = { 'teleport', function(src, d)
        local t = target(d) or src
        local pos = backPos[t]
        if not pos then return false, _L('no_back_pos') end
        backPos[t] = nil
        TriggerClientEvent('vr_admin:teleport', t, pos)
        return true
    end }
    A.tpm = { 'teleport', function(src) TriggerClientEvent('vr_admin:tpm', src) return true end }
    AddEventHandler('playerDropped', function() backPos[source] = nil end)

    -- ----------------------------------------------------------------- revive / heal / freeze / spectate
    A.revive = { 'revive', function(src, d)
        local t = target(d)
        if not t then return false, _L('player_offline') end
        SC.Revive(t)
        VR.Log('Revive', _L('log_revive_title'), _L('log_revive', VR.Who(src), VR.Who(t)), src, t)
        return true
    end }
    A.heal = { 'heal', function(src, d)
        local t = target(d)
        if not t then return false, _L('player_offline') end
        TriggerClientEvent('vr_admin:heal', t)
        VR.Log('Revive', _L('log_heal_title'), _L('log_heal', VR.Who(src), VR.Who(t)), src, t)
        return true
    end }
    A.freeze = { 'freeze', function(src, d)
        local t = target(d)
        if not t then return false, _L('player_offline') end
        local err = protectedTarget(src, t) if err then return false, err end
        local frozen = not (Player(t).state.vrFrozen == true)
        Player(t).state:set('vrFrozen', frozen, true)
        TriggerClientEvent('vr_admin:freeze', t, frozen)
        VR.Log('Teleport', _L('log_freeze_title'), _L(frozen and 'log_freeze' or 'log_unfreeze', VR.Who(src), VR.Who(t)), src, t)
        return true, { frozen = frozen }
    end }
    A.spectate = { 'spectate', function(src, d)
        local t = target(d)
        if not t or t == src then return false, _L('player_offline') end
        local err = protectedTarget(src, t) if err then return false, err end
        TriggerClientEvent('vr_admin:spectate', src, t, coords(t))
        VR.Log('Teleport', _L('log_spectate_title'), _L('log_spectate', VR.Who(src), VR.Who(t)), src, t)
        return true
    end }

    -- ----------------------------------------------------------------- kick / warn / ban
    local function reasonOf(d)
        local r = tostring(type(d) == 'table' and d.reason or ''):gsub('^%s+', ''):sub(1, 250)
        return r ~= '' and r or nil
    end
    A.kick = { 'kick', function(src, d)
        local t = target(d)
        if not t then return false, _L('player_offline') end
        local err = protectedTarget(src, t) if err then return false, err end
        local reason = reasonOf(d) or _L('no_reason')
        VR.Log('Kicks', _L('log_kick_title'), _L('log_kick', VR.Who(src), VR.Who(t), reason), src, t)
        DropPlayer(t, _L('kick_message', Config.ServerName, reason, VR.Name(src)))
        return true
    end }
    A.warn = { 'warn', function(src, d)
        local t = target(d)
        if not t then return false, _L('player_offline') end
        local err = protectedTarget(src, t) if err then return false, err end
        local reason = reasonOf(d)
        if not reason then return false, _L('reason_required') end
        return true, { count = VR.Warn(src, t, reason) }
    end }
    A.deleteWarn = { 'ban', function(src, d)
        local id = tonumber(d and d.id)
        if not id then return false, _L('invalid') end
        VR.DeleteWarn(src, id)
        return true
    end }
    A.ban = { 'ban', function(src, d)
        local t = target(d)
        if not t then return false, _L('player_offline') end
        local err = protectedTarget(src, t) if err then return false, err end
        local reason = reasonOf(d)
        if not reason then return false, _L('reason_required') end
        local hours = math.max(0, tonumber(d.hours) or 0)
        VR.Ban(src, t, reason, hours)
        return true
    end }
    A.bans = { 'ban', function() return true, VR.BanList() end }
    A.txstatus = { 'ban', function() return true, VR.TxStatus() end }
    A.txsync = { 'ban', function()
        local ok, res = VR.TxSync()
        if not ok then return false, res end
        return true, { status = VR.TxStatus(), imported = res.imported, lifted = res.lifted }
    end }
    A.unban = { 'unban', function(src, d)
        local id = tonumber(d and d.id)
        if not id then return false, _L('invalid') end
        VR.Unban(src, id)
        return true
    end }

    -- ----------------------------------------------------------------- money / weapons / jobs
    A.money = { 'money', function(src, d)
        local t = target(d)
        local xPlayer = t and ESX.GetPlayerFromId(t)
        if not xPlayer then return false, _L('player_offline') end
        local amount = math.floor(tonumber(d.amount) or 0)
        local account = tostring(d.account or 'money')
        if amount <= 0 or amount > 100000000 then return false, _L('invalid_amount') end
        if not xPlayer.getAccount(account) then return false, _L('invalid') end
        if d.mode == 'remove' then xPlayer.removeAccountMoney(account, amount) else xPlayer.addAccountMoney(account, amount) end
        VR.Log('Money', _L('log_money_title'), _L(d.mode == 'remove' and 'log_money_remove' or 'log_money_add',
            VR.Who(src), amount, account, VR.Who(t)), src, t)
        return true
    end }
    A.weapon = { 'weapons', function(src, d)
        local t = target(d)
        local xPlayer = t and ESX.GetPlayerFromId(t)
        if not xPlayer then return false, _L('player_offline') end
        local weapon = tostring(d.weapon or ''):upper()
        if not weapon:match('^WEAPON_[%w_]+$') then return false, _L('invalid_weapon') end
        local ammo = math.max(0, math.min(1000, math.floor(tonumber(d.ammo) or 100)))
        local ok = pcall(SC.GiveWeapon, xPlayer, weapon, ammo)
        if not ok then return false, _L('invalid_weapon') end
        VR.Log('Weapons', _L('log_weapon_title'), _L('log_weapon', VR.Who(src), weapon, ammo, VR.Who(t)), src, t)
        return true
    end }
    A.jobs = { 'jobs', function()
        local out = {}
        for name, j in pairs(ESX.GetJobs() or {}) do
            local grades = {}
            for g, gd in pairs(j.grades or {}) do grades[#grades + 1] = { grade = tonumber(g), label = gd.label } end
            table.sort(grades, function(a, b) return a.grade < b.grade end)
            out[#out + 1] = { name = name, label = j.label, grades = grades }
        end
        table.sort(out, function(a, b) return a.label < b.label end)
        return true, out
    end }
    A.setjob = { 'jobs', function(src, d)
        local t = target(d)
        local xPlayer = t and ESX.GetPlayerFromId(t)
        if not xPlayer then return false, _L('player_offline') end
        local job, grade = tostring(d.job or ''), tonumber(d.grade) or 0
        if not ESX.DoesJobExist(job, grade) then return false, _L('invalid_job') end
        xPlayer.setJob(job, grade)
        VR.Log('Jobs', _L('log_job_title'), _L('log_job', VR.Who(src), VR.Who(t), job, grade), src, t)
        return true
    end }
    A.factions = { 'factions', function()
        local jobs = ESX.GetJobs() or {}
        local members = {}
        for _, s in ipairs(VR.Online()) do
            local x = ESX.GetPlayerFromId(s)
            if x and x.job then
                members[x.job.name] = members[x.job.name] or {}
                local dc = VR.Ids(s).discord
                table.insert(members[x.job.name], { id = s, name = VR.Name(s), char = x.getName and x.getName() or nil,
                    avatar = dc and VR.Avatar(dc:sub(9)) or nil,
                    grade = x.job.grade_label or x.job.grade, duty = Player(s).state.vrDuty == true })
            end
        end
        local out = {}
        for name, j in pairs(jobs) do
            local n = 0
            for _ in pairs(j.grades or {}) do n = n + 1 end
            out[#out + 1] = { name = name, label = j.label, grades = n, online = members[name] or {} }
        end
        table.sort(out, function(a, b) return #a.online > #b.online or (#a.online == #b.online and a.label < b.label) end)
        return true, out
    end }

    -- ----------------------------------------------------------------- tickets
    A.tickets = { 'tickets', function(_, d) return true, VR.TicketList(d and d.filter) end }
    A.ticket = { 'tickets', function(_, d)
        local t = VR.Ticket(tonumber(d and d.id) or 0)
        if not t then return false, _L('invalid') end
        return true, t
    end }
    A.ticketReply = { 'tickets', function(src, d) return VR.StaffReply(src, tonumber(d.id) or 0, d.text) end }
    A.ticketClaim = { 'tickets', function(src, d) return VR.SetTicketStatus(src, tonumber(d.id) or 0, 'claimed') end }
    A.ticketClose = { 'tickets', function(src, d) return VR.SetTicketStatus(src, tonumber(d.id) or 0, 'closed') end }
    A.refund = { 'refunds', function(src, d) return VR.RefundDecision(src, tonumber(d.id) or 0, d.approve == true) end }

    -- ----------------------------------------------------------------- whitelist
    A.whitelist = { 'whitelist', function() return true, VR.WhitelistList() end }
    A.wlSet = { 'whitelist', function(src, d)
        local id = tostring(d.identifier or '')
        if not id:match('^%w+:%w+$') then return false, _L('wl_invalid_id') end
        local status = d.status == 'denied' and 'denied' or 'accepted'
        VR.WhitelistSet(src, id, status, d.name)
        return true
    end }
    A.wlRemove = { 'whitelist', function(src, d)
        VR.WhitelistRemove(src, tostring(d.identifier or ''))
        return true
    end }
    A.wlToggle = { 'settings', function(src, d)
        VR.SaveSetting('whitelist', d.enabled == true)
        VR.Log('Whitelist', _L('log_wl_title'), _L('log_wl_toggle', VR.Who(src), d.enabled and 'ON' or 'OFF'), src)
        return true
    end }

    -- ----------------------------------------------------------------- server
    A.announce = { 'announce', function(src, d) return VR.Announce(src, d.title, d.text, d.duration) end }
    A.restart = { 'restart', function(src, d) return VR.ScheduleRestart(src, d.minutes, d.reason) end }
    A.restartCancel = { 'restart', function(src) return VR.CancelRestart(src) end }
    A.maintenance = { 'settings', function(src, d)
        VR.SaveSetting('maintenance', d.enabled == true)
        VR.Log('Server', _L('log_maintenance_title'), _L('log_maintenance', VR.Who(src), d.enabled and 'ON' or 'OFF'), src)
        return true
    end }
    A.settings = { 'settings', function() return true, { webhook = VR.Settings.webhook or '', maintenance = VR.Settings.maintenance == true,
        whitelist = VR.WhitelistEnabled(), ingame = SC.AllowIngameSettings } end }
    A.saveSettings = { 'settings', function(src, d)
        if not SC.AllowIngameSettings then return false, _L('settings_locked') end
        local hook = tostring(d.webhook or '')
        if hook ~= '' and not hook:match('^https://discord%.com/api/webhooks/') and not hook:match('^https://discordapp%.com/api/webhooks/') then
            return false, _L('invalid_webhook')
        end
        VR.SaveSetting('webhook', hook)
        VR.Log('Server', _L('log_settings_title'), _L('log_settings', VR.Who(src)), src)
        return true
    end }
    A.logs = { 'logs', function(_, d)
        local cat = d and d.category
        local rows
        if cat and cat ~= '' then
            rows = MySQL.query.await(('SELECT * FROM `%s_logs` WHERE category = ? ORDER BY id DESC LIMIT 300'):format(T), { cat })
        else
            rows = MySQL.query.await(('SELECT * FROM `%s_logs` ORDER BY id DESC LIMIT 300'):format(T))
        end
        return true, rows or {}
    end }

    -- ----------------------------------------------------------------- resources
    A.resources = { 'resources', function()
        local out = {}
        for i = 0, GetNumResources() - 1 do
            local name = GetResourceByFindIndex(i)
            if name then
                out[#out + 1] = { name = name, state = GetResourceState(name), protected = VR.IsProtected(name),
                    version = GetResourceMetadata(name, 'version', 0), author = GetResourceMetadata(name, 'author', 0) }
            end
        end
        table.sort(out, function(a, b) return a.name:lower() < b.name:lower() end)
        return true, out
    end }
    A.resource = { 'resources', function(src, d)
        local name, action = tostring(d.name or ''), tostring(d.action or '')
        if GetResourceState(name) == 'missing' then return false, _L('invalid') end
        if VR.IsProtected(name) and action ~= 'start' then return false, _L('resource_protected', name) end
        if action == 'start' then StartResource(name)
        elseif action == 'stop' then StopResource(name)
        elseif action == 'restart' then StopResource(name) StartResource(name)
        else return false, _L('invalid') end
        VR.Log('Resources', _L('log_resource_title'), _L('log_resource', VR.Who(src), action, name), src)
        return true, { state = GetResourceState(name) }
    end }

    -- ----------------------------------------------------------------- console (Highteam)
    A.console = { 'console', function()
        if not SC.Console.Enabled then return false, _L('console_off') end
        return true, { lines = VR.ConsoleLines(), feed = VR.Feed() }
    end }
    A.exec = { 'console', function(src, d)
        if not SC.Console.Enabled then return false, _L('console_off') end
        return VR.Exec(src, d.command)
    end }

    -- ----------------------------------------------------------------- team chat & duty
    A.teamchat = { 'teamchat', function(src, d) return VR.TeamChat(src, d.msg) end }
    A.aduty = { 'aduty', function(src) return true, { duty = VR.ToggleDuty(src) } end }

    -- ----------------------------------------------------------------- dispatcher
    ESX.RegisterServerCallback('vr_admin:req', function(src, cb, name, data)
        local a = A[name]
        if not a then return cb({ ok = false, error = _L('invalid') }) end
        if VR.Limited(src) then return cb({ ok = false, error = _L('rate_limited') }) end
        if not VR.Has(src, a[1]) then
            VR.Exploit(src, name)
            return cb({ ok = false, error = _L('no_permission') })
        end
        if not VR.DBReady then return cb({ ok = false, error = _L('db_not_ready') }) end
        local okCall, ok, res = pcall(a[2], src, type(data) == 'table' and data or {})
        if not okCall then
            print(('^1[vr_admin] %s: %s^7'):format(name, tostring(ok)))
            return cb({ ok = false, error = _L('error') })
        end
        if ok then cb({ ok = true, data = res }) else cb({ ok = false, error = res or _L('error') }) end
    end)

    -- player ticket requests (no staff rights needed)
    ESX.RegisterServerCallback('vr_admin:ticket', function(src, cb, name, data)
        if VR.Limited(src) or not VR.DBReady then return cb({ ok = false, error = _L('error') }) end
        data = type(data) == 'table' and data or {}
        local okCall, ok, res = pcall(function()
            if name == 'mine' then return true, VR.MyTickets(src) end
            if name == 'create' then return VR.CreateTicket(src, data) end
            if name == 'reply' then return VR.PlayerReply(src, tonumber(data.id) or 0, data.text) end
            return false, _L('invalid')
        end)
        if not okCall then print('^1[vr_admin] ticket: ' .. tostring(ok) .. '^7') return cb({ ok = false, error = _L('error') }) end
        cb(ok and { ok = true, data = res } or { ok = false, error = res })
    end)

    -- menu opens (client asks, server decides)
    ESX.RegisterServerCallback('vr_admin:open', function(src, cb)
        if not VR.Has(src, 'menu') then return cb(nil) end
        local _, me = A.me[2](src)
        cb(me)
    end)
end

-- ═══════════════════════════════════════════════════════════════ DUTY, NOCLIP, COMMANDS
do
    function VR.ToggleDuty(src)
        local duty = not (Player(src).state.vrDuty == true)
        Player(src).state:set('vrDuty', duty, true)
        TriggerClientEvent('vr_admin:duty', src, duty)
        VR.Log('Aduty', _L('log_aduty_title'), _L(duty and 'log_aduty_on' or 'log_aduty_off', VR.Who(src)), src)
        return duty
    end

    RegisterCommand(Config.Commands.Aduty, function(src)
        if src == 0 then return end
        if not VR.Has(src, 'aduty') then return VR.Notify(src, _L('no_permission'), 'error') end
        local duty = VR.ToggleDuty(src)
        VR.Notify(src, duty and _L('duty_on') or _L('duty_off'), duty and 'success' or 'info')
    end, false)

    -- noclip / nametags are switched on the client; the server checks and logs
    RegisterNetEvent('vr_admin:tool', function(tool, state)
        local src = source
        if tool ~= 'noclip' and tool ~= 'nametags' then return end
        if not VR.Has(src, tool) or (Config.Aduty.RequireForTools and state and not Player(src).state.vrDuty) then
            VR.Exploit(src, tool)
            TriggerClientEvent('vr_admin:forceOff', src, tool)
            return
        end
        if tool == 'noclip' then
            VR.Log('Noclip', _L('log_noclip_title'), _L(state and 'log_noclip_on' or 'log_noclip_off', VR.Who(src)), src)
        end
    end)

    -- leaving duty → tools off
    AddStateBagChangeHandler('vrDuty', nil, function(bagName, _, value)
        if value then return end
        local src = GetPlayerFromStateBagName(bagName)
        if src and src > 0 then TriggerClientEvent('vr_admin:forceOff', src, 'all') end
    end)
end

-- ═══════════════════════════════════════════════════════════════ ESX EVENTS & LOGS
do
    AddEventHandler('esx:playerLoaded', function(src)
        local dc = VR.Ids(src).discord
        if dc then VR.Avatar(dc:sub(9)) end
        VR.UpdateTag(src)
        VR.SyncGroup(src)
        SetTimeout(5000, function() VR.PayPendingRefunds(src) end)
        if next(VR.Viewers()) then VR.PushPlayers() end
    end)
    AddEventHandler('esx:setJob', function(src) VR.UpdateTag(src) end)

    -- tags for everyone already online (resource restart)
    CreateThread(function()
        Wait(2000)
        for _, src in ipairs(VR.Online()) do
            VR.UpdateTag(src)
            local dc = VR.Ids(src).discord
            if dc then VR.Avatar(dc:sub(9)) Wait(150) end
        end
    end)

    AddEventHandler('playerDropped', function(reason)
        local src = source
        if SC.Webhooks.Connect ~= '' then
            local c = (function() local ped = GetPlayerPed(src) return ped ~= 0 and GetEntityCoords(ped) or nil end)()
            VR.Webhook('Connect', _L('log_drop_title'), _L('log_drop', VR.Who(src), tostring(reason),
                c and ('%.1f, %.1f, %.1f'):format(c.x, c.y, c.z) or '-'))
        end
        if VR.RememberDrop then VR.RememberDrop(src) end
        if next(VR.Viewers()) then SetTimeout(500, function() VR.PushPlayers() end) end
    end)

    RegisterNetEvent('esx:onPlayerDeath', function(data)
        if SC.Webhooks.Kills == '' then return end
        local src = source
        local killer = type(data) == 'table' and tonumber(data.killerServerId)
        if killer and killer > 0 and GetPlayerName(killer) then
            VR.Webhook('Kills', _L('log_kill_title'), _L('log_kill', VR.Who(killer), VR.Who(src), tostring(data.deathCause or '?')))
        else
            VR.Webhook('Kills', _L('log_kill_title'), _L('log_death', VR.Who(src)))
        end
    end)
end

function TableHas(t, v)
    for _, x in ipairs(t or {}) do if x == v then return true end end
    return false
end
