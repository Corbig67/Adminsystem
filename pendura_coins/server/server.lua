--[[ ═══════════════════════════════════════════════════════════════════════════
     PENDURA COINS · SERVER
     Coins live in their own table (pendura_coins). They are not an item and not an
     ESX account, so no other script can steal, drop or search them. Every change
     goes through Coins.Add / Coins.Remove below and is written to pendura_coins_log.
     ═══════════════════════════════════════════════════════════════════════════ ]]

local ESX = exports['es_extended']:getSharedObject()
local RES = GetCurrentResourceName()

Coins = {}

local function fmt(n)
    local s = tostring(math.floor(tonumber(n) or 0))
    local out = s:reverse():gsub('(%d%d%d)', '%1.'):reverse()
    return (out:gsub('^%.', ''))
end

-- ═══════════════════════════════════════════════════════════════ DATABASE
CreateThread(function()
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `pendura_coins` (
            `identifier` VARCHAR(80) NOT NULL,
            `balance`    INT UNSIGNED NOT NULL DEFAULT 0,
            `spent`      INT UNSIGNED NOT NULL DEFAULT 0,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`identifier`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `pendura_coins_log` (
            `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `identifier` VARCHAR(80) NOT NULL,
            `amount`     INT NOT NULL,
            `balance`    INT UNSIGNED NOT NULL,
            `action`     VARCHAR(20) NOT NULL,
            `detail`     VARCHAR(120) DEFAULT NULL,
            `plate`      VARCHAR(12) DEFAULT NULL,
            `actor`      VARCHAR(100) DEFAULT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `identifier` (`identifier`),
            KEY `action_detail` (`action`, `detail`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])
end)

-- ═══════════════════════════════════════════════════════════════ IDENTIFIERS
--- The key a player's coins are stored under (Config.Owner).
function Coins.Key(src)
    src = tonumber(src)
    if not src then return nil end
    if Config.Owner == 'character' then
        local xPlayer = ESX.GetPlayerFromId(src)
        return xPlayer and xPlayer.identifier or nil
    end
    local lic = GetPlayerIdentifierByType(src, 'license')
    return lic
end

local function playerName(src)
    local xPlayer = ESX.GetPlayerFromId(src)
    local char = xPlayer and xPlayer.getName and xPlayer.getName() or nil
    local name = GetPlayerName(src) or ('#' .. tostring(src))
    if char and char ~= '' and char ~= name then return ('%s (%s)'):format(char, name) end
    return name
end

-- online player whose key matches (to push the new balance)
local function onlineByKey(key)
    for _, id in ipairs(GetPlayers()) do
        if Coins.Key(id) == key then return tonumber(id) end
    end
end

-- ═══════════════════════════════════════════════════════════════ CORE
function Coins.Get(key)
    if not key then return 0 end
    return MySQL.scalar.await('SELECT balance FROM pendura_coins WHERE identifier = ?', { key }) or 0
end

local function getRow(key)
    return MySQL.single.await('SELECT balance, spent FROM pendura_coins WHERE identifier = ?', { key })
        or { balance = 0, spent = 0 }
end

local function log(key, amount, balance, action, detail, plate, actor)
    MySQL.insert.await('INSERT INTO pendura_coins_log (identifier, amount, balance, action, detail, plate, actor) VALUES (?, ?, ?, ?, ?, ?, ?)',
        { key, amount, balance, action, detail and tostring(detail):sub(1, 120) or nil, plate, actor and tostring(actor):sub(1, 100) or nil })
end

local function push(key, balance)
    local src = onlineByKey(key)
    if src then TriggerClientEvent('pendura_coins:balance', src, balance) end
end

--- Adds coins. Returns the new balance or nil.
function Coins.Add(key, amount, action, detail, actor)
    amount = math.floor(tonumber(amount) or 0)
    if not key or amount <= 0 then return nil end
    MySQL.query.await('INSERT INTO pendura_coins (identifier, balance) VALUES (?, ?) ON DUPLICATE KEY UPDATE balance = balance + VALUES(balance)',
        { key, amount })
    local balance = Coins.Get(key)
    log(key, amount, balance, action or 'add', detail, nil, actor)
    push(key, balance)
    return balance
end

--- Takes coins only if the balance is high enough (one atomic UPDATE, safe against double clicks).
--- Returns the new balance, or nil when there were not enough coins.
function Coins.Remove(key, amount, action, detail, actor, plate, countAsSpent)
    amount = math.floor(tonumber(amount) or 0)
    if not key or amount <= 0 then return nil end
    local changed = MySQL.update.await(
        'UPDATE pendura_coins SET balance = balance - ?, spent = spent + ? WHERE identifier = ? AND balance >= ?',
        { amount, countAsSpent and amount or 0, key, amount })
    if (changed or 0) < 1 then return nil end
    local balance = Coins.Get(key)
    log(key, -amount, balance, action or 'remove', detail, plate, actor)
    push(key, balance)
    return balance
end

-- server-side exports for other resources (there are NO client events that change coins)
exports('GetCoins',    function(src) return Coins.Get(Coins.Key(src)) end)
exports('AddCoins',    function(src, amount, reason) return Coins.Add(Coins.Key(src), amount, 'script', reason, GetInvokingResource()) end)
exports('RemoveCoins', function(src, amount, reason) return Coins.Remove(Coins.Key(src), amount, 'script', reason, GetInvokingResource()) end)
exports('GetCoinsByIdentifier', function(identifier) return Coins.Get(identifier) end)
exports('AddCoinsByIdentifier', function(identifier, amount, reason) return Coins.Add(identifier, amount, 'script', reason, GetInvokingResource()) end)

-- ═══════════════════════════════════════════════════════════════ WEBHOOKS
local function webhook(kind, title, text)
    local url = ServerConfig.Webhooks[kind]
    if not url or url == '' then return end
    PerformHttpRequest(url, function() end, 'POST', json.encode({
        username = ServerConfig.WebhookName,
        embeds = { { title = title, description = text, color = ServerConfig.WebhookColor,
            footer = { text = Config.ServerName }, timestamp = os.date('!%Y-%m-%dT%H:%M:%SZ') } },
    }), { ['Content-Type'] = 'application/json' })
end

local function idList(src)
    local out = {}
    for _, t in ipairs({ 'license', 'discord', 'fivem' }) do
        local v = GetPlayerIdentifierByType(src, t)
        if v then out[#out + 1] = '`' .. v .. '`' end
    end
    return table.concat(out, ' · ')
end

-- ═══════════════════════════════════════════════════════════════ CATALOG
local Catalog, CatalogList = {}, {}
for i, v in ipairs(Config.Vehicles) do
    v.model = tostring(v.model):lower()
    v.type = v.type or 'car'
    v.order = i
    Catalog[v.model] = v
    CatalogList[#CatalogList + 1] = v
end

local function soldCount(model)
    return MySQL.scalar.await("SELECT COUNT(*) FROM pendura_coins_log WHERE action = 'buy' AND detail = ?", { model }) or 0
end

local function ownsModel(key, model)
    return (MySQL.scalar.await("SELECT COUNT(*) FROM pendura_coins_log WHERE identifier = ? AND action = 'buy' AND detail = ?", { key, model }) or 0) > 0
end

local function catalogFor(key)
    local sold, mine = {}, {}
    local rows = MySQL.query.await("SELECT detail, COUNT(*) AS n, SUM(identifier = ?) AS mine FROM pendura_coins_log WHERE action = 'buy' GROUP BY detail", { key }) or {}
    for _, r in ipairs(rows) do sold[r.detail] = tonumber(r.n) or 0; mine[r.detail] = tonumber(r.mine) or 0 end
    local out = {}
    for _, v in ipairs(CatalogList) do
        local left = v.stock and math.max(0, v.stock - (sold[v.model] or 0)) or nil
        out[#out + 1] = {
            model = v.model, label = v.label, brand = v.brand, category = v.category, price = v.price,
            tag = v.tag, image = v.image, once = v.once == true, stock = v.stock, left = left,
            owned = mine[v.model] or 0,
        }
    end
    return out
end

local function history(key)
    local rows = MySQL.query.await('SELECT amount, balance, action, detail, plate, UNIX_TIMESTAMP(created_at) AS t FROM pendura_coins_log WHERE identifier = ? ORDER BY id DESC LIMIT 50', { key }) or {}
    for _, r in ipairs(rows) do
        if r.action == 'buy' then
            local v = Catalog[r.detail]
            r.label = v and v.label or r.detail
        end
    end
    return rows
end

-- ═══════════════════════════════════════════════════════════════ PLATES
local function randomPlate()
    local out = {}
    for c in Config.Garage.PlateFormat:gmatch('.') do
        if c == 'A' then out[#out + 1] = string.char(math.random(65, 90))
        elseif c == '#' then out[#out + 1] = tostring(math.random(0, 9))
        else out[#out + 1] = c end
    end
    return table.concat(out):sub(1, 8):upper()
end

local function freePlate()
    for _ = 1, 40 do
        local p = randomPlate()
        local taken = MySQL.scalar.await(('SELECT 1 FROM `%s` WHERE plate = ? LIMIT 1'):format(Config.Garage.Table), { p })
        if not taken then return p end
    end
end

-- ═══════════════════════════════════════════════════════════════ SHOP
local busy, lastBuy = {}, {}

ESX.RegisterServerCallback('pendura_coins:open', function(src, cb)
    local key = Coins.Key(src)
    if not key then return cb(nil) end
    local row = getRow(key)
    cb({
        balance = row.balance, spent = row.spent,
        vehicles = catalogFor(key),
        history = history(key),
    })
end)

ESX.RegisterServerCallback('pendura_coins:history', function(src, cb)
    local key = Coins.Key(src)
    cb(key and history(key) or {})
end)

local function fail(cb, key, ...)
    cb({ ok = false, error = _L(key, ...) })
end

ESX.RegisterServerCallback('pendura_coins:buy', function(src, cb, model)
    local xPlayer = ESX.GetPlayerFromId(src)
    local key = Coins.Key(src)
    if not xPlayer or not key then return fail(cb, 'buy_failed') end

    model = type(model) == 'string' and model:lower() or ''
    local v = Catalog[model]
    if not v then return fail(cb, 'unknown_vehicle') end

    -- one purchase at a time per player
    if busy[src] or (lastBuy[src] and os.time() - lastBuy[src] < ServerConfig.BuyCooldown) then
        return fail(cb, 'cooldown')
    end
    busy[src] = true

    local ok, res = pcall(function()
        if v.once and ownsModel(key, model) then return { ok = false, error = _L('already_owned') } end
        if v.stock and soldCount(model) >= v.stock then return { ok = false, error = _L('sold_out') } end

        local plate = freePlate()
        if not plate then return { ok = false, error = _L('buy_failed') } end

        -- 1) take the coins (only succeeds when the balance is high enough)
        local balance = Coins.Remove(key, v.price, 'buy', model, playerName(src), plate, true)
        if not balance then
            return { ok = false, error = _L('not_enough', fmt(v.price - Coins.Get(key))) }
        end

        -- 2) put the vehicle into the garage – on failure the coins go back
        local cols, vals = { 'owner', 'plate', 'vehicle' }, { xPlayer.identifier, plate,
            json.encode({ model = GetHashKey(model), plate = plate }) }
        if Config.Garage.Columns.type then cols[#cols + 1] = 'type'; vals[#vals + 1] = v.type end
        if Config.Garage.Columns.stored then cols[#cols + 1] = 'stored'; vals[#vals + 1] = Config.Garage.Stored and 1 or 0 end
        if Config.Garage.Parking then cols[#cols + 1] = 'parking'; vals[#vals + 1] = Config.Garage.Parking end
        local marks = ('?, '):rep(#cols):sub(1, -3)
        local inserted = pcall(MySQL.insert.await,
            ('INSERT INTO `%s` (`%s`) VALUES (%s)'):format(Config.Garage.Table, table.concat(cols, '`, `'), marks), vals)

        if not inserted then
            -- refund without counting it as spent; remove the purchase row so stock/once stay correct
            MySQL.update.await('UPDATE pendura_coins SET balance = balance + ?, spent = GREATEST(spent - ?, 0) WHERE identifier = ?', { v.price, v.price, key })
            MySQL.update.await("DELETE FROM pendura_coins_log WHERE identifier = ? AND action = 'buy' AND plate = ?", { key, plate })
            local back = Coins.Get(key)
            log(key, 0, back, 'refund', model, plate, 'system')
            push(key, back)
            print(('^1[%s] Fahrzeug %s konnte nicht in %s gespeichert werden – Coins zurückgebucht. Stimmen die Spalten in Config.Garage?^7')
                :format(RES, model, Config.Garage.Table))
            return { ok = false, error = _L('buy_failed') }
        end

        webhook('Purchases', _L('log_buy_title'),
            _L('log_buy', playerName(src), v.label, fmt(v.price), plate, fmt(balance), idList(src)))
        TriggerClientEvent('pendura_coins:notify', src, _L('bought', v.label, plate), 'success')
        return { ok = true, balance = balance, plate = plate, label = v.label }
    end)

    busy[src] = nil
    lastBuy[src] = os.time()
    if not ok then
        print(('^1[%s] Fehler beim Kauf: %s^7'):format(RES, tostring(res)))
        return fail(cb, 'buy_failed')
    end
    cb(res)
end)

AddEventHandler('playerDropped', function()
    busy[source], lastBuy[source] = nil, nil
end)

-- ═══════════════════════════════════════════════════════════════ COMMANDS
local function isAdmin(src)
    if src == 0 then return true end
    if IsPlayerAceAllowed(src, RES .. '.admin') then return true end
    local xPlayer = ESX.GetPlayerFromId(src)
    local group = xPlayer and xPlayer.getGroup and xPlayer.getGroup()
    for _, g in ipairs(ServerConfig.AdminGroups) do
        if g == group then return true end
    end
    return false
end

local function reply(src, msg, kind)
    if src == 0 then print(('[%s] %s'):format(RES, msg))
    else TriggerClientEvent('pendura_coins:notify', src, msg, kind or 'info') end
end

local function parseAmount(v)
    local n = math.floor(tonumber(v) or 0)
    if n < 1 or n > ServerConfig.MaxAmount then return nil end
    return n
end

if Config.Commands.Balance and Config.Commands.Balance ~= '' then
    RegisterCommand(Config.Commands.Balance, function(src)
        if src == 0 then return end
        reply(src, _L('balance', fmt(Coins.Get(Coins.Key(src)))))
    end, false)
end

local function adminChange(src, args, remove)
    local cmd = remove and ServerConfig.AdminCommands.Remove or ServerConfig.AdminCommands.Give
    if not isAdmin(src) then return reply(src, _L('no_permission'), 'error') end
    local target, amount = tonumber(args[1]), parseAmount(args[2])
    if not target or not args[2] then return reply(src, _L('usage_amount', cmd), 'error') end
    if not amount then return reply(src, _L('bad_amount', fmt(ServerConfig.MaxAmount)), 'error') end
    local key = GetPlayerName(target) and Coins.Key(target)
    if not key then return reply(src, _L('player_offline', target), 'error') end
    local note = table.concat(args, ' ', 3)
    if note == '' then note = nil end
    local admin = src == 0 and 'Konsole' or playerName(src)

    local balance
    if remove then
        balance = Coins.Remove(key, amount, 'admin', note, admin)
        if not balance then return reply(src, _L('admin_remove_low', playerName(target), fmt(Coins.Get(key))), 'error') end
        reply(target, _L('removed', fmt(amount)), 'error')
        reply(src, _L('admin_removed', fmt(amount), playerName(target), fmt(balance)), 'success')
    else
        balance = Coins.Add(key, amount, 'admin', note, admin)
        reply(target, _L('received', fmt(amount)), 'success')
        reply(src, _L('admin_gave', fmt(amount), playerName(target), fmt(balance)), 'success')
    end
    webhook('Admin', _L('log_admin_title'),
        _L('log_admin', admin, remove and '-' or '+', fmt(amount), playerName(target), fmt(balance), note or '–', idList(target)))
end

RegisterCommand(ServerConfig.AdminCommands.Give,   function(src, args) adminChange(src, args, false) end, false)
RegisterCommand(ServerConfig.AdminCommands.Remove, function(src, args) adminChange(src, args, true) end, false)

RegisterCommand(ServerConfig.AdminCommands.Info, function(src, args)
    if not isAdmin(src) then return reply(src, _L('no_permission'), 'error') end
    local target = tonumber(args[1])
    if not target then return reply(src, _L('usage_info', ServerConfig.AdminCommands.Info), 'error') end
    local key = GetPlayerName(target) and Coins.Key(target)
    if not key then return reply(src, _L('player_offline', target), 'error') end
    local row = getRow(key)
    reply(src, _L('admin_info', playerName(target), fmt(row.balance), fmt(row.spent)))
end, false)

-- Console / Tebex: addcoins <id|identifier> <amount> [note] – console only
RegisterCommand(ServerConfig.ConsoleCommand, function(src, args)
    if src ~= 0 then return reply(src, _L('no_permission'), 'error') end
    local target, amount = args[1], parseAmount(args[2])
    if not target or not amount then
        return print(('[%s] Benutzung: %s <ID oder Identifier> <Anzahl> [Notiz]'):format(RES, ServerConfig.ConsoleCommand))
    end
    local key, who
    if tonumber(target) then
        key = GetPlayerName(tonumber(target)) and Coins.Key(tonumber(target))
        who = key and playerName(tonumber(target))
        if not key then return print(('[%s] Spieler %s ist nicht online – nutze die license:… statt der ID.'):format(RES, target)) end
    else
        key, who = target, target
    end
    local note = table.concat(args, ' ', 3)
    if note == '' then note = 'Tebex' end
    local balance = Coins.Add(key, amount, 'topup', note, 'Konsole')
    local online = onlineByKey(key)
    if online then reply(online, _L('received', fmt(amount)), 'success') end
    print(('[%s] %s Coins an %s gegeben. Neuer Stand: %s.'):format(RES, fmt(amount), who, fmt(balance)))
    webhook('Admin', _L('log_admin_title'),
        _L('log_admin', 'Konsole', '+', fmt(amount), who, fmt(balance), note, online and idList(online) or ('`' .. key .. '`')))
end, true)

CreateThread(function()
    Wait(500)
    print(('^2[%s] gestartet · %d Fahrzeuge im Shop · Coins pro %s^7')
        :format(RES, #CatalogList, Config.Owner == 'character' and 'Charakter' or 'Rockstar-Account'))
end)

-- balance for HUDs (LocalPlayer.state.coins) right after login
AddEventHandler('esx:playerLoaded', function(src)
    local key = Coins.Key(src)
    if key then TriggerClientEvent('pendura_coins:balance', src, Coins.Get(key)) end
end)
