--[[ PENDURA COINS · SERVER CONFIG (never sent to players) ]]

ServerConfig = {}

-- ESX groups that may use /givecoins, /removecoins, /coinsinfo. ACE works too:
--   add_ace group.admin pendura_coins.admin allow
ServerConfig.AdminGroups = { 'projektleitung' }

ServerConfig.AdminCommands = {
    Give   = 'givecoins',     -- /givecoins [id] [amount]
    Remove = 'removecoins',   -- /removecoins [id] [amount]
    Info   = 'coinsinfo',     -- /coinsinfo [id]
}

--[[ Console / Tebex command:  addcoins <target> <amount> [note]
     target = server id of an online player, or an identifier (license:…, or char1:… with Config.Owner = 'character').
     Tebex (FiveM): add a "game server command" to the package, e.g.
         addcoins {sid} 1000 Tebex
     and tick "Require player to be online". Coins arrive at once.            ]]
ServerConfig.ConsoleCommand = 'addcoins'

ServerConfig.MaxAmount   = 1000000      -- max coins per single command
ServerConfig.BuyCooldown = 3            -- seconds between two purchases of the same player

-- Discord logs (empty = off)
ServerConfig.Webhooks = {
    Purchases = '',
    Admin     = '',     -- /givecoins, /removecoins, addcoins
}
ServerConfig.WebhookName  = 'Pendura Coins'
ServerConfig.WebhookColor = 0xDCD923
