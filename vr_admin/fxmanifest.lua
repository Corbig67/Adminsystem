fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'vr_admin'
description 'Admin menu · team chat · live console · whitelist · Discord role sync · connect card · queue'
author 'Corbig'
version '2.2.0'

dependencies {
    'es_extended',
    'oxmysql',
}

shared_scripts {
    'config.lua',
    'locales/de.lua',
    'locales/en.lua',
}

server_scripts {
    '@oxmysql/lib/MySQL.lua',
    'config_server.lua',
    'server/server.lua',
    'server/connect.lua',
}

client_scripts {
    'client/client.lua',
}

ui_page 'html/index.html'

files {
    -- built from web/ (React + TypeScript + Vite): cd web && npm install && npm run build
    'html/index.html',
    'html/script.js',
    'html/style.css',
    'html/assets/*',
    'html/img/*',
}

-- Stays readable after escrow / obfuscation (buyers edit these)
escrow_ignore {
    'config.lua',
    'config_server.lua',
    'locales/*.lua',
}
