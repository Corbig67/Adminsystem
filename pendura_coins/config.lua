--[[ ═══════════════════════════════════════════════════════════════════════════
     PENDURA COINS · CONFIG (players can read this file – secrets go in config_server.lua)

     Coins are a premium currency, bought with real money (e.g. through Tebex).
     They are NOT an item and NOT an ESX account: no inventory, robbery, search or
     drop script can touch them. Only this resource changes them, on the server.
     ═══════════════════════════════════════════════════════════════════════════ ]]

Config = {}

Config.Locale     = 'de'                 -- 'de' or 'en'
Config.ServerName = 'Pendura Roleplay'
Config.Accent     = '#DCD923'            -- accent colour of the shop
Config.Logo       = 'img/logo.png'       -- html/img/logo.png
Config.Sounds     = true

-- Who owns the coins
--   'license'   = the Rockstar account: all characters share one balance (recommended for real money)
--   'character' = every ESX character has its own balance
Config.Owner = 'license'

Config.Commands = {
    Shop    = 'coinshop',   -- opens the shop
    Key     = 'F9',         -- key for the shop ('' = command only, players can change it in the GTA settings)
    Balance = 'coins',      -- shows your coin balance in a notification ('' = off)
}

-- Where bought vehicles go (ESX owned_vehicles)
Config.Garage = {
    Table      = 'owned_vehicles',
    Stored     = true,           -- true = the vehicle waits in the garage
    Parking    = false,          -- e.g. 'legion' for esx_garage / jg-advancedgarages, false = column not set
    PlateFormat = 'PDR ####',    -- A = letter, # = digit, everything else stays (max. 8 characters)
    Columns    = { type = true, stored = true },  -- set false if your owned_vehicles has no such column
}

-- Vehicle pictures: 1. Vehicle.image  2. html/img/vehicles/<model>.png  3. this URL (works for GTA vehicles)
Config.ImageUrl = 'https://docs.fivem.net/vehicles/%s.webp'

Config.Categories = {
    { id = 'super',  label = 'Supersportwagen' },
    { id = 'sport',  label = 'Sportwagen' },
    { id = 'muscle', label = 'Muscle' },
    { id = 'suv',    label = 'SUV & Offroad' },
    { id = 'bikes',  label = 'Motorräder' },
}

--[[ Import vehicles
     model     spawn name (addon cars: the name from their vehicles.meta)
     label     shown name          brand  manufacturer (optional)
     category  id from Config.Categories
     price     in coins
     type      'car' (default), 'bike' counts as car in ESX garages, 'boat', 'airplane', 'helicopter'
     tag       small badge, e.g. 'Neu' or 'Limitiert' (optional)
     stock     how many can be sold in total (optional, nil = unlimited)
     once      true = every player can buy this model only once
     image     own picture URL or 'img/vehicles/xyz.png' (optional)                                  ]]
Config.Vehicles = {
    { model = 'zentorno',  label = 'Zentorno',      brand = 'Pegassi',   category = 'super',  price = 2500, tag = 'Beliebt' },
    { model = 't20',       label = 'T20',           brand = 'Progen',    category = 'super',  price = 2800 },
    { model = 'krieger',   label = 'Krieger',       brand = 'Benefactor',category = 'super',  price = 3400, tag = 'Neu' },
    { model = 'emerus',    label = 'Emerus',        brand = 'Progen',    category = 'super',  price = 3100 },
    { model = 'comet6',    label = 'Comet S2',      brand = 'Pfister',   category = 'sport',  price = 1600 },
    { model = 'jugular',   label = 'Jugular',       brand = 'Ocelot',    category = 'sport',  price = 1400 },
    { model = 'sultanrs',  label = 'Sultan RS',     brand = 'Karin',     category = 'sport',  price = 1200 },
    { model = 'dominator7',label = 'Dominator ASP', brand = 'Vapid',     category = 'muscle', price = 1100 },
    { model = 'gauntlet4', label = 'Gauntlet Hellfire', brand = 'Bravado', category = 'muscle', price = 1300 },
    { model = 'baller7',   label = 'Baller ST',     brand = 'Gallivanter', category = 'suv',  price = 1500 },
    { model = 'patriot3',  label = 'Patriot Mil-Spec', brand = 'Mammoth', category = 'suv',   price = 1700, stock = 25, tag = 'Limitiert' },
    { model = 'shinobi',   label = 'Shinobi',       brand = 'Nagasaki',  category = 'bikes',  price = 900,  type = 'car' },
    { model = 'hakuchou2', label = 'Hakuchou Drag', brand = 'Shitzu',    category = 'bikes',  price = 1000, type = 'car' },
}

-- Notification (client). Replace the body with your own notify if you like,
-- e.g. exports['my_notify']:Show(msg, kind, 5000)
Config.Notify = function(msg, kind)
    if ESX then ESX.ShowNotification(msg) else print(msg) end
end

function _L(key, ...)
    local set = Locales[Config.Locale] or Locales.en
    local s = set[key] or Locales.en[key] or key
    if select('#', ...) > 0 then return s:format(...) end
    return s
end
