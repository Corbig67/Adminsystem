--[[ ═══════════════════════════════════════════════════════════════════════════
     vr_admin · CONNECT
     Card in the FiveM connect window (before joining, not a loading screen):
       left:  yellow headline · current step · server name
       right: Connection Secure → Ban status → Discord ID → Player name → Discord roles →
              Whitelist → Connect request → Queue
     ═══════════════════════════════════════════════════════════════════════════ ]]

local SC = ServerConfig
local CC = SC.Connect
local D = SC.Discord
local Q = SC.Queue
local T = SC.Database.Table

-- ═══════════════════════════════════════════════════════════════ ICONS (built in, overridable by URL)
local function svg(s) return 'data:image/svg+xml;base64,' .. (function(data)
    local b = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
    return ((data:gsub('.', function(x)
        local r, byte = '', x:byte()
        for i = 8, 1, -1 do r = r .. (byte % 2 ^ i - byte % 2 ^ (i - 1) > 0 and '1' or '0') end
        return r
    end) .. '0000'):gsub('%d%d%d?%d?%d?%d?', function(x)
        if #x < 6 then return '' end
        local c = 0
        for i = 1, 6 do c = c + (x:sub(i, i) == '1' and 2 ^ (6 - i) or 0) end
        return b:sub(c + 1, c + 1)
    end) .. ({ '', '==', '=' })[#data % 3 + 1])
end)(s) end

local ICONS = {
    ok   = svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#2fbf71"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
    fail = svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#e5484d"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>'),
    load = svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#ffffff33" stroke-width="3"/><path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="#f5c542" stroke-width="3" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.8s" repeatCount="indefinite"/></path></svg>'),
    wait = svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#ffffff40" stroke-width="2.4"/></svg>'),
    skip = svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#ffffff26"/><path d="M8 12h8" stroke="#ffffffb0" stroke-width="2.4" stroke-linecap="round"/></svg>'),
}
for k, url in pairs(CC.Icons or {}) do if url and url ~= '' then ICONS[k] = url end end

-- ═══════════════════════════════════════════════════════════════ CARD
local STEPS = { 'secure', 'ban', 'discord', 'name', 'roles', 'whitelist', 'request', 'queue' }

local function card(state)
    local rows = {}
    for _, key in ipairs(STEPS) do
        local st = state.steps[key] or 'wait'
        local label = state.labels[key] or _L('step_' .. key)
        rows[#rows + 1] = {
            type = 'ColumnSet', spacing = 'Small',
            columns = {
                { type = 'Column', width = 'auto', verticalContentAlignment = 'Center',
                  items = { { type = 'Image', url = ICONS[st], width = '20px', height = '20px' } } },
                { type = 'Column', width = 'stretch', verticalContentAlignment = 'Center',
                  items = { { type = 'TextBlock', text = label, wrap = true,
                      isSubtle = st == 'wait' or st == 'skip', weight = st == 'load' and 'Bolder' or 'Default',
                      color = st == 'fail' and 'Attention' or 'Default' } } },
            },
        }
    end
    return json.encode({
        type = 'AdaptiveCard', version = '1.3',
        ['$schema'] = 'http://adaptivecards.io/schemas/adaptive-card.json',
        body = { {
            type = 'ColumnSet',
            columns = {
                { type = 'Column', width = 'stretch', verticalContentAlignment = 'Center', items = {
                    { type = 'TextBlock', text = state.headline, color = state.failed and 'Attention' or 'Warning',
                      weight = 'Bolder', size = 'ExtraLarge', wrap = true },
                    { type = 'TextBlock', text = state.message, wrap = true, isSubtle = not state.failed, spacing = 'Small' },
                    { type = 'TextBlock', text = CC.Title or Config.ServerName, weight = 'Bolder', size = 'Medium', spacing = 'ExtraLarge' },
                } },
                { type = 'Column', width = 'stretch', items = rows },
            },
        } },
    })
end

local function newState()
    return { steps = {}, labels = {}, headline = _L('connect_headline'), message = _L('connect_wait'), failed = false }
end

local function show(d, state)
    if CC.UseCard then d.presentCard(card(state)) else d.update(state.message) end
end

-- ═══════════════════════════════════════════════════════════════ HELPERS
local function hash(license) return license and license:gsub('^license2?:', '') or nil end

--- ESX group from the users table (also with multicharacter identifiers like char1:xxx)
local function dbGroup(license)
    local h = hash(license)
    if not h or not VR.DBReady then return nil end
    return MySQL.scalar.await(('SELECT `group` FROM `%s` WHERE identifier = ? OR identifier LIKE ? LIMIT 1'):format(SC.Database.UsersTable), { h, '%:' .. h })
end

local recentDrops = {}   -- [license] = time (reconnect priority)
function VR.RememberDrop(src)
    local lic = VR.Ids(src).license
    if lic then recentDrops[lic] = os.time() end
end

local reserved = {}      -- [license] = until (slot kept while loading)
AddEventHandler('playerJoining', function()
    local lic = VR.Ids(source).license
    if lic then reserved[lic] = nil end
end)

local function usedSlots()
    local n, now = #GetPlayers(), os.time()
    for lic, untilT in pairs(reserved) do
        if untilT > now then n = n + 1 else reserved[lic] = nil end
    end
    return n
end

-- ═══════════════════════════════════════════════════════════════ QUEUE
local queue = {}   -- { src, prio, label, joined, released }
local arrivals = 0 -- running number: equal priority = first come, first served

local function sortQueue()
    table.sort(queue, function(a, b)
        if a.prio ~= b.prio then return a.prio < b.prio end
        return a.joined < b.joined
    end)
end

if Q.Enabled then
    CreateThread(function()
        while true do
            Wait(1000)
            -- drop people who closed the window
            for i = #queue, 1, -1 do
                if not GetPlayerName(queue[i].src) then table.remove(queue, i) end
            end
            sortQueue()
            local free = GetConvarInt('sv_maxclients', 48) - usedSlots()
            while free > 0 and #queue > 0 do
                local e = table.remove(queue, 1)
                e.released = true
                free = free - 1
            end
            for i, e in ipairs(queue) do e.pos = i end
        end
    end)
end

local function priority(info)
    for i, p in ipairs(Q.Priority) do
        if (p.staff and info.staff)
            or (p.booster and info.booster)
            or (p.role and info.roleSet[p.role])
            or (p.group and info.group == p.group)
            or (p.reconnect and info.license and recentDrops[info.license]
                and os.time() - recentDrops[info.license] <= Q.ReconnectMinutes * 60) then
            return i, p.label
        end
    end
    return #Q.Priority + 1, nil
end

-- ═══════════════════════════════════════════════════════════════ CONNECTING
AddEventHandler('playerConnecting', function(name, _, d)
    local src = source
    d.defer()
    Wait(0)

    local state = newState()
    local function step(key, st, label)
        state.steps[key] = st
        if label then state.labels[key] = label end
        if st == 'load' then state.message = _L('connect_checking', state.labels[key] or _L('step_' .. key)) end
        show(d, state)
        if st == 'load' and CC.StepDelay > 0 then Wait(CC.StepDelay) end
    end
    local function fail(key, msg)
        state.steps[key] = 'fail'
        state.failed = true
        state.headline = _L('connect_failed')
        state.message = msg
        show(d, state)
        Wait(CC.FailDelay)
        d.done(msg)
    end
    local function skip(key) state.steps[key] = 'skip' end

    show(d, state)

    -- 1 · connection secure
    step('secure', 'load')
    local ids = VR.Ids(src)
    if not ids.license then return fail('secure', _L('connect_no_license')) end
    step('secure', 'ok')

    -- 2 · ban status
    step('ban', 'load')
    local fpIds, fpTokens = VR.Fingerprint(src)
    local ban = VR.FindBan(fpIds, fpTokens)
    if ban then
        VR.ExtendBan(ban, fpIds, fpTokens)
        return fail('ban', VR.BanMessage(ban))
    end
    -- banned by ElectronAC while we did not notice → take it over now
    ban = VR.TakeOverAnticheat and VR.TakeOverAnticheat(name, fpIds, fpTokens)
    if ban then return fail('ban', VR.BanMessage(ban)) end
    step('ban', 'ok')

    -- 3 · Discord ID
    local discord = ids.discord and ids.discord:sub(9) or nil
    if D.Enabled then
        step('discord', 'load')
        if not discord and D.RequireDiscord then return fail('discord', _L('connect_no_discord')) end
        step('discord', discord and 'ok' or 'skip')
    else
        skip('discord')
    end

    -- 4 · player name
    local nameLabel = _L('step_name') .. ' - ' .. name
    step('name', 'load', nameLabel)
    local len = #(name or '')
    if len < CC.NameMinLength or len > CC.NameMaxLength then
        return fail('name', _L('connect_name_length', CC.NameMinLength, CC.NameMaxLength))
    end
    local lower = name:lower()
    for _, w in ipairs(CC.BlockedNameWords) do
        if lower:find(w:lower(), 1, true) then return fail('name', _L('connect_name_blocked', w)) end
    end
    step('name', 'ok', nameLabel)

    -- 5 · Discord roles
    local info = { license = ids.license, roleSet = {}, booster = false, staff = false, group = nil }
    if D.Enabled and discord then
        step('roles', 'load')
        local ok, member, err = VR.DiscordMemberAwait(discord)
        if not ok then
            if D.BlockOnError then return fail('roles', _L('connect_discord_error', tostring(err))) end
            skip('roles')
        elseif not member then
            if D.RequireMember then return fail('roles', _L('connect_not_member', D.Invite)) end
            step('roles', 'ok')
        else
            for _, r in ipairs(member.roles) do info.roleSet[r] = true end
            info.booster = member.booster
            if D.SyncGroups then info.group = VR.GroupFromRoles(member.roles) end
            step('roles', 'ok')
        end
    else
        skip('roles')
    end
    info.group = info.group or dbGroup(ids.license)
    info.staff = info.group ~= nil and Config.Groups[info.group] ~= nil

    -- 6 · whitelist
    if VR.WhitelistEnabled() then
        step('whitelist', 'load')
        local W = SC.Whitelist
        local allowed = W.StaffBypass and info.staff
        if not allowed then
            for _, r in ipairs(W.Roles) do if info.roleSet[r] then allowed = true break end end
        end
        if not allowed then
            local key = discord and ('discord:' .. discord) or ids.license
            local status, row = VR.WhitelistStatus({ key, ids.license })
            if status == 'accepted' then
                allowed = true
            elseif status == 'pending' then
                return fail('whitelist', _L('wl_pending'))
            elseif status == 'denied' and row and os.time() - row.updated < W.DeniedCooldownHours * 3600 then
                return fail('whitelist', _L('wl_denied', math.ceil((W.DeniedCooldownHours * 3600 - (os.time() - row.updated)) / 3600)))
            elseif W.Requests then
                VR.WhitelistRequest(key, name)
                return fail('whitelist', _L('wl_requested'))
            else
                return fail('whitelist', _L('wl_not_listed'))
            end
        end
        step('whitelist', 'ok')
    else
        skip('whitelist')
    end

    -- 7 · connect request (maintenance)
    step('request', 'load')
    if VR.Settings.maintenance and not info.staff then
        return fail('request', SC.Maintenance.Message or _L('maintenance_message'))
    end
    step('request', 'ok')

    -- 8 · queue
    if Q.Enabled then
        step('queue', 'load')
        local free = GetConvarInt('sv_maxclients', 48) - usedSlots()
        if free <= 0 or #queue > 0 then
            local prio, label = priority(info)
            arrivals = arrivals + 1
            local e = { src = src, prio = prio, label = label, joined = arrivals, pos = #queue + 1 }
            queue[#queue + 1] = e
            sortQueue()
            local last = ''
            while not e.released do
                if not GetPlayerName(src) then return end   -- window closed
                local text = _L('queue_pos', e.pos or '?', #queue) .. (label and (' · ' .. label) or '')
                if text ~= last then                        -- own position or queue length changed
                    last = text
                    state.labels.queue = _L('step_queue') .. ' - ' .. text
                    state.message = text
                    show(d, state)
                end
                Wait(500)
            end
        end
        reserved[ids.license] = os.time() + Q.ReserveSeconds
        step('queue', 'ok')
    else
        skip('queue')
    end

    state.headline = _L('connect_done')
    state.message = _L('connect_joining')
    show(d, state)
    Wait(CC.DoneDelay)
    d.done()
end)
