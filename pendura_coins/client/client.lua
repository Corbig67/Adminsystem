--[[ PENDURA COINS · CLIENT
     Only opens the shop and forwards clicks. Prices, balance and the garage entry
     are handled on the server; nothing here can change coins. ]]

ESX = exports['es_extended']:getSharedObject()

local open = false

local function notify(msg, kind) Config.Notify(msg, kind) end
RegisterNetEvent('pendura_coins:notify', notify)

-- vehicle stats for the cards (read from the game files, 0–1)
local statCache = {}
local function stats(model)
    if statCache[model] then return statCache[model] end
    local hash = GetHashKey(model)
    if not IsModelInCdimage(hash) or not IsModelAVehicle(hash) then return nil end
    local s = {
        speed = math.floor(GetVehicleModelEstimatedMaxSpeed(hash) * 3.6 + 0.5),         -- km/h
        accel = GetVehicleModelAcceleration(hash),                                         -- ~0.1–0.6
        brake = GetVehicleModelMaxBraking(hash),                                           -- ~0.3–1.5
        seats = GetVehicleModelNumberOfSeats(hash),
        class = GetVehicleClassFromName(hash),
    }
    statCache[model] = s
    return s
end

local function image(v)
    if v.image and v.image ~= '' then return v.image end
    return nil
end

local function openShop()
    if open then return end
    ESX.TriggerServerCallback('pendura_coins:open', function(data)
        if not data then return end
        local cats = {}
        for i, c in ipairs(Config.Categories) do cats[i] = { id = c.id, label = c.label } end
        for _, v in ipairs(data.vehicles) do
            v.stats = stats(v.model)
            v.image = image(v)
        end
        open = true
        SetNuiFocus(true, true)
        SendNUIMessage({ action = 'open', data = {
            balance = data.balance, spent = data.spent,
            vehicles = data.vehicles, categories = cats, history = data.history,
            locale = Config.Locale, serverName = Config.ServerName, logo = Config.Logo,
            accent = Config.Accent, sounds = Config.Sounds, imageUrl = Config.ImageUrl,
        } })
    end)
end

local function closeShop()
    if not open then return end
    open = false
    SetNuiFocus(false, false)
    SendNUIMessage({ action = 'close' })
end

RegisterCommand(Config.Commands.Shop, openShop, false)
if Config.Commands.Key and Config.Commands.Key ~= '' then
    RegisterKeyMapping(Config.Commands.Shop, 'Coinshop öffnen', 'keyboard', Config.Commands.Key)
end

RegisterNUICallback('close', function(_, cb) closeShop(); cb({}) end)

RegisterNUICallback('buy', function(data, cb)
    if not open or type(data) ~= 'table' or type(data.model) ~= 'string' then return cb({ ok = false }) end
    ESX.TriggerServerCallback('pendura_coins:buy', function(res) cb(res or { ok = false }) end, data.model)
end)

RegisterNUICallback('history', function(_, cb)
    ESX.TriggerServerCallback('pendura_coins:history', function(rows) cb(rows or {}) end)
end)

RegisterNetEvent('pendura_coins:balance', function(balance)
    LocalPlayer.state:set('coins', balance, false)   -- for HUDs: LocalPlayer.state.coins
    if open then SendNUIMessage({ action = 'balance', data = balance }) end
end)

exports('IsOpen', function() return open end)
exports('Open', openShop)

AddEventHandler('onResourceStop', function(res)
    if res == GetCurrentResourceName() and open then SetNuiFocus(false, false) end
end)
