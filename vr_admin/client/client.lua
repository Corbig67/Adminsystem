--[[ ═══════════════════════════════════════════════════════════════════════════
     vr_admin · CLIENT
     Blocks: core · menu & NUI · duty · noclip · nametags · teleport & effects ·
             spectate · warn · team chat · tickets
     ═══════════════════════════════════════════════════════════════════════════ ]]

local okEsx, esx = pcall(function() return exports['es_extended']:getSharedObject() end)
ESX = okEsx and esx or nil

function _L(key, ...)
    local set = Locales[Config.Locale] or Locales.en
    local text = set[key] or Locales.en[key] or key
    if select('#', ...) > 0 then
        local ok, out = pcall(string.format, text, ...)
        if ok then return out end
    end
    return text
end

local me = nil            -- profile from the server (perms, rank …) while staff
local menuOpen, uiMode = false, nil   -- nil | 'admin' | 'ticket' | 'warn'
local tools = { noclip = false, nametags = false }

local function has(perm)
    if not me then return false end
    for _, p in ipairs(me.perms or {}) do if p == '*' or p == perm then return true end end
    return false
end

local function notify(msg, kind)
    if GetResourceState('pulse_hud') == 'started' then
        local ok = pcall(function() exports.pulse_hud:Notify({ type = kind or 'info', text = msg }) end)
        if ok then return end
    end
    if ESX then ESX.ShowNotification(msg) end
end
RegisterNetEvent('vr_admin:notify', notify)

local function onDuty() return LocalPlayer.state.vrDuty == true end

-- ═══════════════════════════════════════════════════════════════ MENU & NUI
local function focus(on)
    SetNuiFocus(on, on)
    SetNuiFocusKeepInput(false)
end

local function closeUi()
    if uiMode == 'admin' then TriggerServerEvent('vr_admin:viewer', nil) end
    menuOpen, uiMode = false, nil
    focus(false)
    SendNUIMessage({ action = 'close' })
end

local function openMenu()
    if menuOpen then return closeUi() end
    ESX.TriggerServerCallback('vr_admin:open', function(profile)
        if not profile then return notify(_L('no_permission'), 'error') end
        me = profile
        menuOpen, uiMode = true, 'admin'
        focus(true)
        SendNUIMessage({ action = 'open', data = {
            me = profile, locale = Config.Locale, accent = Config.Accent, logo = Config.Logo,
            server = Config.ServerName, tools = tools, categories = Config.Tickets.Categories,
            accounts = Config.Tickets.RefundAccounts,
        } })
    end)
end

RegisterCommand(Config.Commands.Menu, openMenu, false)
if Config.Commands.MenuKey ~= '' then
    RegisterKeyMapping(Config.Commands.Menu, _L('key_menu'), 'keyboard', Config.Commands.MenuKey)
end

RegisterNUICallback('close', function(_, cb) closeUi() cb({ ok = true }) end)

-- every menu request goes to the server (it checks the permission again)
RegisterNUICallback('req', function(d, cb)
    ESX.TriggerServerCallback('vr_admin:req', function(res)
        cb(res or { ok = false, error = _L('error') })
    end, d.name, d.data)
end)

RegisterNUICallback('viewer', function(d, cb)
    TriggerServerEvent('vr_admin:viewer', d)
    cb({ ok = true })
end)

-- tools from the menu
RegisterNUICallback('tool', function(d, cb)
    if d.name == 'noclip' then ExecuteCommand(Config.Commands.Noclip)
    elseif d.name == 'nametags' then ExecuteCommand(Config.Commands.Nametags) end
    cb({ ok = true, tools = tools })
end)

RegisterNetEvent('vr_admin:push', function(channel, kind, data)
    if uiMode == 'admin' then SendNUIMessage({ action = 'push', data = { channel = channel, kind = kind, data = data } }) end
end)

RegisterNetEvent('vr_admin:groupChanged', function()
    me = nil
    if uiMode == 'admin' then closeUi() end
end)

-- ═══════════════════════════════════════════════════════════════ DUTY
RegisterNetEvent('vr_admin:duty', function(duty)
    local ped = PlayerPedId()
    if Config.Aduty.GodMode then SetEntityInvincible(ped, duty) end
    if uiMode == 'admin' then SendNUIMessage({ action = 'duty', data = { duty = duty } }) end
end)

-- respawn / ped change keeps god mode while on duty
CreateThread(function()
    local last = 0
    while true do
        Wait(2000)
        local ped = PlayerPedId()
        if ped ~= last then
            last = ped
            if Config.Aduty.GodMode and onDuty() then SetEntityInvincible(ped, true) end
        end
    end
end)

RegisterNetEvent('vr_admin:forceOff', function(which)
    if (which == 'noclip' or which == 'all') and tools.noclip then ExecuteCommand(Config.Commands.Noclip) end
    if (which == 'nametags' or which == 'all') and tools.nametags then tools.nametags = false end
end)

local function toolAllowed(tool)
    if not me then
        -- profile needed for the permission check (cheap, once)
        local p = promise.new()
        ESX.TriggerServerCallback('vr_admin:open', function(profile) p:resolve(profile or false) end)
        me = Citizen.Await(p) or nil
    end
    if not has(tool) then notify(_L('no_permission'), 'error') return false end
    if Config.Aduty.RequireForTools and not onDuty() then notify(_L('duty_required'), 'error') return false end
    return true
end

-- ═══════════════════════════════════════════════════════════════ NOCLIP
do
    local N = Config.Noclip
    local speedIdx = 2
    local FORWARD, BACK, LEFT, RIGHT, UP, DOWN = 32, 33, 34, 35, 44, 38    -- W S A D Q E
    local FAST, SLOW, WHEEL_UP, WHEEL_DOWN = 21, 19, 241, 242

    local function setInvisible(ent, ped, on)
        if not N.Invisible then return end
        SetEntityVisible(ent, not on, false)
        if ent ~= ped then SetEntityVisible(ped, not on, false) end
        SetPedCurrentWeaponVisible(ped, not on, true, true, true)   -- weapon in hand too
        if on then SetEntityLocallyVisible(ent) SetEntityAlpha(ent, 120, false)
        else ResetEntityAlpha(ent) ResetEntityAlpha(ped) end
    end

    local function stop(ent, ped)
        FreezeEntityPosition(ent, false)
        SetEntityCollision(ent, true, true)
        SetEntityInvincible(ent, Config.Aduty.GodMode and onDuty() or false)
        setInvisible(ent, ped, false)
        SetEveryoneIgnorePlayer(PlayerId(), false)
    end

    RegisterCommand(Config.Commands.Noclip, function()
        if tools.noclip then
            tools.noclip = false
            TriggerServerEvent('vr_admin:tool', 'noclip', false)
            return
        end
        CreateThread(function()   -- toolAllowed may wait for the server → own thread
            if not toolAllowed('noclip') then return end
            tools.noclip = true
            TriggerServerEvent('vr_admin:tool', 'noclip', true)
            local ped = PlayerPedId()
            local veh = GetVehiclePedIsIn(ped, false)
            local ent = (veh ~= 0 and GetPedInVehicleSeat(veh, -1) == ped) and veh or ped
            FreezeEntityPosition(ent, true)
            SetEntityCollision(ent, false, false)
            SetEntityInvincible(ent, true)
            SetEveryoneIgnorePlayer(PlayerId(), true)
            setInvisible(ent, ped, true)

            while tools.noclip do
                Wait(0)
                if not DoesEntityExist(ent) then break end
                -- hold the invisibility every frame (other scripts reset it)
                if N.Invisible and IsEntityVisible(ent) then setInvisible(ent, ped, true) end

                if IsControlJustPressed(0, WHEEL_UP) then speedIdx = math.min(#N.Speeds, speedIdx + 1) end
                if IsControlJustPressed(0, WHEEL_DOWN) then speedIdx = math.max(1, speedIdx - 1) end
                DisableControlAction(0, WHEEL_UP, true) DisableControlAction(0, WHEEL_DOWN, true)
                local speed = N.Speeds[speedIdx]
                if IsControlPressed(0, FAST) then speed = speed * 3.0 end
                if IsControlPressed(0, SLOW) then speed = speed * 0.25 end

                local rot = GetGameplayCamRot(2)
                SetEntityHeading(ent, rot.z)
                local rx, rz = math.rad(rot.x), math.rad(rot.z)
                local fwd = vector3(-math.sin(rz) * math.abs(math.cos(rx)), math.cos(rz) * math.abs(math.cos(rx)), math.sin(rx))
                local right = vector3(math.cos(rz), math.sin(rz), 0.0)
                local move = vector3(0.0, 0.0, 0.0)
                if IsControlPressed(0, FORWARD) then move = move + fwd end
                if IsControlPressed(0, BACK) then move = move - fwd end
                if IsControlPressed(0, RIGHT) then move = move + right end
                if IsControlPressed(0, LEFT) then move = move - right end
                if IsControlPressed(0, UP) then move = move + vector3(0.0, 0.0, 1.0) end
                if IsControlPressed(0, DOWN) then move = move - vector3(0.0, 0.0, 1.0) end
                if #move > 0.0 then
                    local c = GetEntityCoords(ent) + move * (speed * GetFrameTime() * 10.0)
                    SetEntityCoordsNoOffset(ent, c.x, c.y, c.z, true, true, true)
                end
            end
            stop(ent, ped)
        end)
    end, false)
    if Config.Commands.NoclipKey ~= '' then
        RegisterKeyMapping(Config.Commands.Noclip, _L('key_noclip'), 'keyboard', Config.Commands.NoclipKey)
    end
end

-- ═══════════════════════════════════════════════════════════════ NAMETAGS
--[[ One tag per player, built in ONE place → nothing stacks:
       staff with /nametags on: ID [group] FiveM-Name [job] (grade)   for every player
       everyone:                FiveM-Name / ID / rank                 above staff on duty ]]
do
    local NT = Config.Nametags
    local visible = {}      -- { ped, lines, color }  rebuilt every 300 ms

    RegisterCommand(Config.Commands.Nametags, function()
        if tools.nametags then
            tools.nametags = false
            TriggerServerEvent('vr_admin:tool', 'nametags', false)
            return
        end
        CreateThread(function()   -- toolAllowed may wait for the server → own thread
            if not toolAllowed('nametags') then return end
            tools.nametags = true
            TriggerServerEvent('vr_admin:tool', 'nametags', true)
            notify(_L('nametags_on'), 'info')
        end)
    end, false)

    local function hex(c)
        c = tostring(c or '#ffffff'):gsub('#', '')
        return tonumber(c:sub(1, 2), 16) or 255, tonumber(c:sub(3, 4), 16) or 255, tonumber(c:sub(5, 6), 16) or 255
    end

    CreateThread(function()
        while true do
            local list = {}
            local myPed = PlayerPedId()
            local myPos = GetEntityCoords(myPed)
            for _, pid in ipairs(GetActivePlayers()) do
                local ped = GetPlayerPed(pid)
                if ped ~= myPed or tools.nametags then
                    local d = #(myPos - GetEntityCoords(ped))
                    if d <= NT.Distance then
                        local sid = GetPlayerServerId(pid)
                        local st = Player(sid).state
                        local tag = st.vrTag
                        if tag then
                            if tools.nametags then
                                local jobText = tag.j and tag.j ~= '' and ('[%s] (%s)'):format(tag.j, tag.jg or '') or ''
                                list[#list + 1] = { ped = ped, sid = sid,
                                    text = ('%d [%s] %s %s'):format(sid, tag.g or 'user', tag.n or '?', jobText),
                                    color = tag.gc or '#ffffff' }
                            elseif Config.Aduty.DutyTag and st.vrDuty and ped ~= myPed then
                                list[#list + 1] = { ped = ped, sid = sid,
                                    text = ('%s\n%d · %s'):format(tag.n or '?', sid, tag.gl or ''),
                                    color = tag.gc or Config.Accent }
                            end
                        end
                    end
                end
            end
            visible = list
            Wait(#list > 0 and 300 or 1000)
        end
    end)

    CreateThread(function()
        while true do
            if #visible == 0 then
                Wait(500)
            else
                for i = 1, #visible do
                    local v = visible[i]
                    if DoesEntityExist(v.ped) then
                        local c = GetPedBoneCoords(v.ped, 31086, 0.0, 0.0, 0.0) + vector3(0.0, 0.0, 0.42)
                        local onScreen, x, y = World3dToScreen2d(c.x, c.y, c.z)
                        if onScreen then
                            local r, g, b = hex(NetworkIsPlayerTalking(GetPlayerFromServerId(v.sid)) and NT.TalkingColor or v.color)
                            SetTextScale(0.0, 0.32)
                            SetTextFont(4)
                            SetTextCentre(true)
                            SetTextOutline()
                            SetTextColour(r, g, b, 235)
                            BeginTextCommandDisplayText('STRING')
                            AddTextComponentSubstringPlayerName(v.text)
                            EndTextCommandDisplayText(x, y)
                        end
                    end
                end
                Wait(0)
            end
        end
    end)
end

-- ═══════════════════════════════════════════════════════════════ TELEPORT, HEAL, FREEZE
RegisterNetEvent('vr_admin:teleport', function(c)
    if not c then return end
    local ped = PlayerPedId()
    local ent = GetVehiclePedIsIn(ped, false)
    if ent == 0 or GetPedInVehicleSeat(ent, -1) ~= ped then ent = ped end
    DoScreenFadeOut(200)
    Wait(220)
    RequestCollisionAtCoord(c.x, c.y, c.z)
    SetEntityCoords(ent, c.x, c.y, c.z + 0.5, false, false, false, false)
    local t = GetGameTimer() + 2000
    while not HasCollisionLoadedAroundEntity(ent) and GetGameTimer() < t do Wait(50) end
    DoScreenFadeIn(300)
end)

RegisterNetEvent('vr_admin:tpm', function()
    local blip = GetFirstBlipInfoId(8)
    if not DoesBlipExist(blip) then return notify(_L('no_waypoint'), 'error') end
    local c = GetBlipInfoIdCoord(blip)
    local ped = PlayerPedId()
    for z = 1000.0, 0.0, -25.0 do
        SetEntityCoordsNoOffset(ped, c.x, c.y, z, false, false, false)
        Wait(10)
        local found, ground = GetGroundZFor_3dCoord(c.x, c.y, z, false)
        if found then
            SetEntityCoordsNoOffset(ped, c.x, c.y, ground + 1.0, false, false, false)
            return
        end
    end
end)

RegisterNetEvent('vr_admin:heal', function()
    local ped = PlayerPedId()
    SetEntityHealth(ped, GetEntityMaxHealth(ped))
    ClearPedBloodDamage(ped)
    TriggerEvent('esx_basicneeds:healPlayer')
    notify(_L('healed'), 'success')
end)

RegisterNetEvent('vr_admin:freeze', function(frozen)
    local ped = PlayerPedId()
    FreezeEntityPosition(ped, frozen)
    local veh = GetVehiclePedIsIn(ped, false)
    if veh ~= 0 then FreezeEntityPosition(veh, frozen) end
    notify(frozen and _L('frozen') or _L('unfrozen'), frozen and 'error' or 'info')
end)

-- ═══════════════════════════════════════════════════════════════ SPECTATE
do
    local spectating, backPos = false, nil

    local function stopSpectate()
        local ped = PlayerPedId()
        NetworkSetInSpectatorMode(false, ped)
        if backPos then
            RequestCollisionAtCoord(backPos.x, backPos.y, backPos.z)
            SetEntityCoords(ped, backPos.x, backPos.y, backPos.z - 1.0, false, false, false, false)
        end
        FreezeEntityPosition(ped, false)
        SetEntityVisible(ped, true, false)
        SetEntityCollision(ped, true, true)
        spectating, backPos = false, nil
    end

    RegisterNetEvent('vr_admin:spectate', function(target, c)
        if spectating then stopSpectate() return end
        local ped = PlayerPedId()
        backPos = GetEntityCoords(ped)
        spectating = true
        -- go near the target (invisible, frozen) so its ped exists on this client
        SetEntityVisible(ped, false, false)
        SetEntityCollision(ped, false, false)
        FreezeEntityPosition(ped, true)
        if c then SetEntityCoords(ped, c.x, c.y, c.z - 15.0, false, false, false, false) end
        local tped, t = 0, GetGameTimer() + 4000
        while GetGameTimer() < t do
            local pid = GetPlayerFromServerId(target)
            tped = pid ~= -1 and GetPlayerPed(pid) or 0
            if tped ~= 0 then break end
            Wait(100)
        end
        if tped == 0 then
            stopSpectate()
            return notify(_L('spectate_failed'), 'error')
        end
        NetworkSetInSpectatorMode(true, tped)
        notify(_L('spectate_on'), 'info')
        if uiMode == 'admin' then closeUi() end
        CreateThread(function()
            while spectating do
                Wait(0)
                -- follow below the target so it stays loaded
                local tc = GetEntityCoords(tped)
                SetEntityCoords(ped, tc.x, tc.y, tc.z - 15.0, false, false, false, false)
                BeginTextCommandDisplayHelp('STRING')
                AddTextComponentSubstringPlayerName(_L('spectate_help'))
                EndTextCommandDisplayHelp(0, false, false, -1)
                if IsControlJustPressed(0, 194) or not DoesEntityExist(tped) then   -- Backspace
                    stopSpectate()
                end
            end
        end)
    end)
end

-- ═══════════════════════════════════════════════════════════════ WARN (fullscreen, like txAdmin but own design)
RegisterNetEvent('vr_admin:warn', function(data)
    uiMode = 'warn'
    focus(true)
    SendNUIMessage({ action = 'warn', data = { reason = data.reason, admin = data.admin, count = data.count,
        delay = data.delay or 5, locale = Config.Locale, accent = Config.Accent, server = Config.ServerName } })
end)

RegisterNUICallback('warnAck', function(_, cb)
    TriggerServerEvent('vr_admin:warnAck')
    uiMode = nil
    focus(false)
    cb({ ok = true })
end)

-- ═══════════════════════════════════════════════════════════════ TEAM CHAT (small feed, no focus)
RegisterNetEvent('vr_admin:teamchat', function(data)
    SendNUIMessage({ action = 'teamchat', data = data })
end)

-- ═══════════════════════════════════════════════════════════════ TICKETS (players)
local function openTickets(prefill)
    ESX.TriggerServerCallback('vr_admin:ticket', function(res)
        uiMode = 'ticket'
        focus(true)
        SendNUIMessage({ action = 'ticket', data = { tickets = res and res.data or {}, locale = Config.Locale,
            accent = Config.Accent, server = Config.ServerName, categories = Config.Tickets.Categories,
            accounts = Config.Tickets.RefundAccounts, prefill = prefill } })
    end, 'mine')
end

RegisterCommand(Config.Commands.Ticket, function() openTickets() end, false)
RegisterCommand(Config.Commands.Report, function(_, args)
    openTickets({ category = 'report', text = table.concat(args, ' ') })
end, false)

RegisterNUICallback('ticket', function(d, cb)
    ESX.TriggerServerCallback('vr_admin:ticket', function(res)
        cb(res or { ok = false, error = _L('error') })
    end, d.name, d.data)
end)

-- ═══════════════════════════════════════════════════════════════ CLEANUP
AddEventHandler('onResourceStop', function(res)
    if res ~= GetCurrentResourceName() then return end
    if uiMode then focus(false) end
    tools.noclip, tools.nametags = false, false
end)

TriggerEvent('chat:addSuggestion', '/' .. Config.Commands.Ticket, _L('cmd_ticket'))
TriggerEvent('chat:addSuggestion', '/' .. Config.Commands.Report, _L('cmd_report'), { { name = 'text', help = _L('cmd_report_arg') } })
if Config.Commands.TeamChat ~= '' then
    TriggerEvent('chat:addSuggestion', '/' .. Config.Commands.TeamChat, _L('cmd_teamchat'), { { name = 'text', help = _L('cmd_teamchat_arg') } })
end
