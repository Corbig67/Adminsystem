fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'pendura_coins'
author 'Pendura Roleplay'
description 'Coins – premium currency (not stealable) and coin shop for import vehicles'
version '1.0.0'

shared_scripts {
    'config.lua',
    'locales/de.lua',
    'locales/en.lua',
}

server_scripts {
    '@oxmysql/lib/MySQL.lua',
    'config_server.lua',
    'server/server.lua',
}

client_scripts {
    'client/client.lua',
}

ui_page 'html/index.html'

files {
    'html/index.html',
    'html/script.js',
    'html/style.css',
    'html/assets/*',
    'html/img/*',
    'html/img/vehicles/*',
}

dependencies {
    'es_extended',
    'oxmysql',
}

escrow_ignore {
    'config.lua',
    'config_server.lua',
    'locales/*.lua',
}
