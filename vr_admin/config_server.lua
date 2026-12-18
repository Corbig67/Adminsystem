--[[ ═══════════════════════════════════════════════════════════════════════════
     vr_admin · SERVER CONFIG (never sent to players)
     This file stays readable after obfuscation / escrow.
     ═══════════════════════════════════════════════════════════════════════════ ]]

ServerConfig = {}

---------------------------------------------------------------- Database
ServerConfig.Database = {
    Table      = 'vr_admin',   -- created automatically on start
    UsersTable = 'users',      -- ESX player table
}

---------------------------------------------------------------- Discord webhooks
-- Empty category → 'Default'. If Default is empty too, the webhook from the in-game settings is used.
ServerConfig.Webhooks = {
    Default   = '',
    Aduty     = '',
    Noclip    = '',
    Bans      = '',
    Warns     = '',
    Kicks     = '',
    Teleport  = '',
    Revive    = '',
    Jobs      = '',
    Groups    = '',   -- Discord role sync runs
    Money     = '',
    Weapons   = '',
    Tickets   = '',
    Refunds   = '',
    Factions  = '',
    Announce  = '',
    Server    = '',
    Resources = '',
    Security  = '',   -- calls without permission (possible cheaters)
    Connect   = '',   -- only if set: every join + combat logs
    Kills     = '',   -- only if set: every kill
    Console   = '',   -- commands from the live console
    Whitelist = '',   -- new whitelist requests
    TeamChat  = '',   -- only if set: every team chat message
}

ServerConfig.WebhookSettings = {
    BotName         = 'Admin',
    Avatar          = '',
    Footer          = 'vr_admin',
    ShowIdentifiers = true,     -- license & Discord of the admin in the webhook
    Colors = {
        Default = 0xDCD923, Bans = 0xE5484D, Warns = 0xF2A33A, Kicks = 0xF2A33A, Aduty = 0x3FD37A,
        Tickets = 0x3E63DD, Refunds = 0x2F9E44, Money = 0xFFC857, Security = 0xFF0000, Server = 0x8E4EC6,
    },
}

---------------------------------------------------------------- Security
ServerConfig.Security = {
    RateLimit          = 25,     -- max. menu requests per second & player
    ProtectHigherRanks = true,   -- nobody can ban, kick or bring staff of equal or higher rank
    LogExploits        = true,   -- calls without permission → webhook 'Security'
    DropOnExploit      = false,  -- … and kick the player
}

-- Save values from "Management → Settings" in the menu (they override the config)
ServerConfig.AllowIngameSettings = true

---------------------------------------------------------------- Bans from txAdmin
-- Bans made in txAdmin are copied into the menu (Bans → txAdmin) with the same identifiers and hardware IDs.
ServerConfig.TxAdmin = {
    ImportBans    = true,   -- txAdmin ban → also a ban in the menu (admin shows as "Name (txAdmin)")
    MirrorRevokes = true,   -- ban lifted in txAdmin → lifted in the menu too

    --[[ txAdmin account (recommended)
         With an account the menu logs into the txAdmin web panel itself and reads ALL bans from there:
         also old ones, offline bans and bans made while this resource was not running.
         Unbanning a txAdmin ban in the menu then also lifts it in txAdmin.

         Best practice: create a separate admin in txAdmin → Admins → "Add Admin", e.g. "adminmenu",
         set a password and give it only the permission "Ban Players" (players.ban).
         This file is never sent to players.                                                          ]]
    Api = {
        Enabled    = false,
        Url        = 'http://127.0.0.1:40120',   -- txAdmin address as seen from the server (usually 127.0.0.1 + txAdmin port)
        Username   = '',
        Password   = '',
        Interval   = 3,       -- minutes between two automatic checks
        ImportOld  = true,    -- first check also takes over bans that existed before (false = only new ones)
        RevokeInTx = true,    -- unban of a txAdmin ban in the menu → also lifted in txAdmin
    },
}

---------------------------------------------------------------- Bans from the anticheat (ElectronAC)
--[[ When ElectronAC bans someone, the ban is taken over by the menu:
       a ban with admin "Anticheat" and a readable reason ("Anti Noclip") is created (Bans → Anticheat),
       ElectronAC's own ban is lifted (exports.ElectronAC:removeBan), its original reason is kept as detail.
     How it is noticed (ElectronAC has no "player banned" event):
       - a player leaves the server  → exports.ElectronAC:getPlayerBans(identifiers) is checked
       - a player connects           → same check (catches bans made while vr_admin was stopped)
     Own scripts / Electron security rules can also report a ban directly:
       exports.vr_admin:AnticheatBan(source, reason, details)   or   TriggerEvent('vr_admin:anticheatBan', source, reason, details) ]]
ServerConfig.Anticheat = {
    Enabled  = true,
    Resource = 'ElectronAC',     -- folder name of the anticheat (exports are always called on "ElectronAC")
    Admin    = 'Anticheat',      -- shown as admin of these bans
    Replace  = true,             -- lift ElectronAC's own ban after taking it over
    Hours    = 0,                -- 0 = permanent
    CheckDelay = 1500,           -- ms after a player left before ElectronAC is asked (ban must be saved first)

    -- words in the ElectronAC reason → reason in the menu (first match wins, checked lower case)
    Detections = {
        { 'noclip', 'Anti Noclip' },         { 'godmode', 'Anti Godmode' },       { 'god mode', 'Anti Godmode' },
        { 'invisible', 'Anti Invisible' },   { 'teleport', 'Anti Teleport' },     { 'speed', 'Anti Speedhack' },
        { 'freecam', 'Anti Freecam' },       { 'spectat', 'Anti Spectate' },      { 'aimbot', 'Anti Aimbot' },
        { 'silent', 'Anti Silent Aim' },     { 'weapon', 'Anti Weapon Spawn' },   { 'explosion', 'Anti Explosion' },
        { 'vehicle', 'Anti Vehicle Spawn' }, { 'ped', 'Anti Ped Spawn' },         { 'object', 'Anti Object Spawn' },
        { 'inject', 'Anti Injection' },      { 'menu', 'Anti Mod-Menü' },         { 'executor', 'Anti Executor' },
        { 'resource', 'Anti Resource Stop' },{ 'event', 'Anti Event Trigger' },   { 'blacklist', 'Anti Blacklist' },
    },
    DefaultReason = 'Anticheat',
}

---------------------------------------------------------------- Bans
ServerConfig.Bans = {
    UseTokens          = true,          -- also ban hardware tokens
    ExtendIdentifiers  = true,          -- automatically add new identifiers of a banned player
    IgnoreIdentifiers  = { 'ip' },      -- never ban these identifier types
    DateFormat         = '%d.%m.%Y %H:%M',
    -- Message shown to banned players. nil = text from the locale (ban_message).
    -- Placeholders: {server} {reason} {expires} {id} {admin}
    Message = nil,
}

ServerConfig.Maintenance = {
    Message = nil,   -- nil = text from the locale (maintenance_message)
}

---------------------------------------------------------------- Discord role sync
--[[ Bot setup:
       1. https://discord.com/developers/applications → New Application → Bot → copy the token
       2. OAuth2 → URL Generator → scope "bot" → open the link → invite the bot to your Discord
       3. Discord: Settings → Advanced → Developer Mode on → right-click server/role → "Copy ID"
     The token belongs HERE on purpose (config_server.lua is never sent to players).

     Staff permissions come ONLY from this sync: a player's Discord role decides their ESX group,
     the group decides their menu permissions (Config.Groups in config.lua). ]]
ServerConfig.Discord = {
    Enabled  = false,
    BotToken = '',                     -- bot token (keep it secret!)
    GuildId  = '',                     -- ID of your Discord server
    Invite   = 'discord.gg/yourserver',

    RequireDiscord = true,    -- no join without a linked Discord account
    RequireMember  = true,    -- only members of your Discord may join
    BlockOnError   = false,   -- Discord unreachable: true = block the join · false = skip the step

    -- Role → ESX group. Top to bottom: the FIRST matching role wins (put the highest first).
    SyncGroups   = true,
    Groups = {
        -- { role = '111111111111111111', group = 'superadmin' },
        -- { role = '222222222222222222', group = 'admin' },
        -- { role = '333333333333333333', group = 'support' },
    },
    DefaultGroup = 'user',    -- no matching role → this group
    --[[ StrictGroups:
           true  = Discord ALWAYS decides. Losing the role means losing the group on the next sync.
           false = only groups from the list above (+ DefaultGroup) are managed; other groups set
                   by other scripts are kept. ]]
    StrictGroups = true,
    KeepGroupIfNotMember = true,   -- player left the Discord → leave their group untouched
    ResyncMinutes = 10,            -- re-check online players every X minutes (0 = only on join)
}

---------------------------------------------------------------- Whitelist (replaces the txAdmin whitelist)
-- Set the txAdmin whitelist to "Disabled", otherwise both check.
ServerConfig.Whitelist = {
    Enabled     = false,  -- true = new "Whitelist" page in the menu + check while connecting
    StaffBypass = true,   -- staff (groups from Config.Groups) always get in
    Roles = {             -- these Discord roles are whitelisted automatically
        -- '444444444444444444',
    },
    Requests = true,      -- non-whitelisted players create a request that staff accept in the menu
    DeniedCooldownHours = 24,   -- after a denial, a new request only after X hours
}

---------------------------------------------------------------- Queue
ServerConfig.Queue = {
    Enabled = false,
    --[[ Hierarchy: top to bottom = who gets in first. The highest matching entry counts.
           role      = Discord role ID
           group     = ESX group (from the Discord sync)
           staff     = true → all staff (groups from Config.Groups)
           booster   = true → Discord server boosters (detected automatically, no role ID needed)
           reconnect = true → players who left within the last ReconnectMinutes (crash) ]]
    Priority = {
        { staff = true,     label = 'Staff' },
        { booster = true,   label = 'Server Booster' },
        -- { role = '555555555555555555', label = 'VIP' },
        { reconnect = true, label = 'Reconnect' },
    },
    ReconnectMinutes = 5,
    ReserveSeconds   = 180,   -- a slot stays reserved this long while someone is loading
}

---------------------------------------------------------------- Connect card (shown in the FiveM connect window)
-- Logo & server name at the top of the window come from FiveM itself (sv_hostname / load_server_icon).
ServerConfig.Connect = {
    UseCard   = true,                -- false = plain text instead of the card
    Title     = nil,                 -- name bottom left · nil = Config.ServerName
    StepDelay = 450,                 -- ms per checkpoint (so the loading is visible)
    FailDelay = 3500,                -- ms the red X stays before the player is disconnected
    DoneDelay = 700,
    -- Checkpoint "player name"
    NameMinLength    = 2,
    NameMaxLength    = 32,
    BlockedNameWords = {},           -- e.g. { 'admin', 'support' } – names containing these words are refused
    -- Custom icons as URL (empty = built-in icons): ok, fail, load (animated), wait, skip
    Icons = {},
}

---------------------------------------------------------------- Live console (Highteam, permission 'console')
-- Requires in server.cfg:  add_ace resource.vr_admin command allow
ServerConfig.Console = {
    Enabled     = true,
    MaxLines    = 400,      -- lines kept by the server
    MaskIPs     = true,     -- show IP addresses in the output as x.x.x.x
    LogCommands = true,     -- every command → dashboard + webhook 'Console'

    -- Blocked commands (first word, case-insensitive)
    Blacklist = {
        'add_ace', 'remove_ace', 'add_principal', 'remove_principal',   -- permissions
        'exec', 'vstr',                                                  -- run files / variables
        'quit',                                                          -- stop the server
        'set', 'sets', 'setr', 'seta', 'toggle', 'cycle', 'reset',       -- change convars
        'rcon_password',
    },
    -- Blocked if the first word matches one of these Lua patterns
    BlacklistPatterns = { '^sv_', '^rcon', '^endpoint_', '^txa', '^set' },

    -- Optional: ONLY allow these commands (empty = everything except the blacklist)
    Whitelist = {},
    -- Example: Whitelist = { 'status', 'restart', 'ensure', 'start', 'stop', 'refresh', 'say' },
}
-- ";" (several commands) is always blocked, as are stop/restart/ensure on protected resources (below).

-- Resources that cannot be stopped / restarted from the menu
ServerConfig.ProtectedResources = { 'es_extended', 'oxmysql', 'monitor', 'sessionmanager', 'spawnmanager', 'mapmanager', 'chat' }

---------------------------------------------------------------- Announcements (HUD)
ServerConfig.Announce = {
    Enabled     = true,
    HudResource = 'pulse_hud',   -- announcements only while this resource runs ('' = always)
    Send = function(title, text, duration, admin)
        TriggerEvent('hud:announce', -1, { title = title, text = text ~= '' and text or nil, duration = duration, author = admin })
    end,
}

---------------------------------------------------------------- Framework hooks
-- Revive (admin menu → revive)
ServerConfig.Revive = function(targetId)
    TriggerClientEvent('esx_ambulancejob:revive', targetId)
end

-- Give weapon · for ox_inventory:  exports.ox_inventory:AddItem(xPlayer.source, weapon, 1, { ammo = ammo })
ServerConfig.GiveWeapon = function(xPlayer, weapon, ammo)
    xPlayer.addWeapon(weapon, ammo)
end

-- Refund payout · refund = { money, account, items = { { name, amount } }, weapons }
-- Items are matched by item name OR label. Return false = failed.
ServerConfig.RefundPayout = function(xPlayer, refund)
    if refund.money > 0 then xPlayer.addAccountMoney(refund.account or 'money', refund.money) end
    -- Weapons: every WEAPON_XYZ in the weapons field is given (with 100 ammo)
    for weapon in tostring(refund.weapons or ''):upper():gmatch('WEAPON_[%w_]+') do
        pcall(ServerConfig.GiveWeapon, xPlayer, weapon, 100)
    end
    for _, it in ipairs(refund.items) do
        local name = it.name
        if not ESX.GetItemLabel(name) then
            for itemName, item in pairs(ESX.Items or {}) do
                if item.label and item.label:lower() == name:lower() then name = itemName break end
            end
        end
        if ESX.GetItemLabel(name) then xPlayer.addInventoryItem(name, it.amount) end
    end
    return true
end

-- Server restart after the countdown (txAdmin restarts the server afterwards)
ServerConfig.Restart = function(reason)
    for _, src in ipairs(GetPlayers()) do DropPlayer(src, reason) end
    SetTimeout(3000, function() ExecuteCommand('quit "' .. reason:gsub('"', '') .. '"') end)
end
