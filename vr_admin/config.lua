--[[ ═══════════════════════════════════════════════════════════════════════════
     vr_admin · CONFIG (shared – players can read this file, no secrets here!)
     Secrets (bot token, webhooks) belong in config_server.lua.
     ═══════════════════════════════════════════════════════════════════════════ ]]

Config = {}

Config.Locale     = 'de'          -- 'de' or 'en'
Config.ServerName = 'Pendura Roleplay'
Config.Accent     = '#DCD923'     -- menu accent colour (Pendura foil yellow)
Config.Logo       = 'img/logo.png' -- your logo: web/public/img/logo.png (square, transparent), copied to html/img/ on build

---------------------------------------------------------------- Commands & keys
Config.Commands = {
    Menu     = 'admin',     -- open the admin menu
    MenuKey  = 'F10',       -- '' = no key
    Aduty    = 'aduty',
    Noclip   = 'noclip',
    NoclipKey = 'F2',
    Nametags = 'nametags',
    TeamChat = 'atc',       -- team chat ('' = off). Not 'tc': the HUD already uses /tc
    Ticket   = 'support',   -- players: create / view tickets
    Report   = 'report',    -- players: short report (creates a ticket)
}

--[[ ───────────────────────────────────────────────────────────────────────────
     GROUPS & PERMISSIONS
     The ESX group of a player decides what they can do in the menu.
     With the Discord sync (config_server.lua) the group comes from the Discord role.

       level  higher = more power. Staff can only act on players with a LOWER level
              (kick, ban, bring …) if ProtectHigherRanks is on.
       label  shown in the menu and on the duty nametag
       color  rank colour (nametag, team chat)
       perms  list of permissions, '*' = everything

     Permissions:
       menu         open the menu
       aduty        go on duty         noclip      noclip          nametags   see all nametags
       players      player list        teleport    goto/bring/back revive     revive
       heal         heal               freeze      freeze          spectate   spectate
       kick         kick               warn        warn            ban        ban
       unban        lift bans          money       give/take money weapons    give weapons
       jobs         set job            factions    factions page   tickets    tickets
       refunds      approve refunds    announce    announcements   teamchat   team chat
       resources    start/stop resources            restart    server restart
       console      live console (Highteam)         whitelist  whitelist page
       logs         logs               settings    menu settings / maintenance
     ─────────────────────────────────────────────────────────────────────────── ]]
Config.Groups = {
    projektleitung = { level = 100, label = 'Projektleitung', color = '#F0564F', perms = { '*' } },
    superadmin     = { level = 90,  label = 'Superadmin',     color = '#FF7A45', perms = { '*' } },
    admin = {
        level = 70, label = 'Admin', color = '#C9CED6',
        perms = { 'menu', 'aduty', 'noclip', 'nametags', 'players', 'teleport', 'revive', 'heal', 'freeze',
                  'spectate', 'kick', 'warn', 'ban', 'unban', 'money', 'weapons', 'jobs', 'factions',
                  'tickets', 'refunds', 'announce', 'teamchat', 'whitelist', 'logs', 'resources' },
    },
    moderator = {
        level = 50, label = 'Moderator', color = '#6EA8FF',
        perms = { 'menu', 'aduty', 'noclip', 'nametags', 'players', 'teleport', 'revive', 'heal', 'freeze',
                  'spectate', 'kick', 'warn', 'ban', 'tickets', 'refunds', 'teamchat', 'whitelist', 'logs' },
    },
    support = {
        level = 30, label = 'Support', color = '#5BD38A',
        perms = { 'menu', 'aduty', 'noclip', 'players', 'teleport', 'revive', 'heal', 'freeze', 'spectate',
                  'warn', 'tickets', 'teamchat' },
    },
}

---------------------------------------------------------------- Duty
Config.Aduty = {
    RequireForTools = true,   -- noclip / nametags only while on duty
    GodMode         = true,   -- invincible while on duty
    DutyTag         = true,   -- on duty: tag above the head that every player sees (name / ID / rank)
}

---------------------------------------------------------------- Noclip
Config.Noclip = {
    Speeds    = { 0.5, 1.5, 4.0, 10.0 },   -- mouse wheel switches, Shift = fast, Alt = slow
    Invisible = true,                      -- fully invisible for everyone else (ped, weapon, vehicle)
}

---------------------------------------------------------------- Nametags
Config.Nametags = {
    Distance     = 40.0,
    -- Staff view (toggle /nametags):  ID [group] FiveM-Name [job] (grade)
    -- Player view (duty tag):         FiveM-Name / ID / rank
    TalkingColor = '#3FD37A',
}

---------------------------------------------------------------- Live player list
Config.PlayerListRefresh = 3   -- seconds between updates while the menu is open

---------------------------------------------------------------- Restart
Config.Restart = {
    Countdown = { 600, 300, 120, 60, 30, 10 },   -- announcements before the restart (seconds left)
}

---------------------------------------------------------------- Warnings
Config.Warn = {
    AcknowledgeDelay = 5,   -- seconds before "Understood" can be pressed
}

---------------------------------------------------------------- Tickets
Config.Tickets = {
    Categories = { 'question', 'bug', 'report', 'refund' },
    MaxOpenPerPlayer = 3,
    RefundAccounts = { 'money', 'bank', 'black_money' },
}
