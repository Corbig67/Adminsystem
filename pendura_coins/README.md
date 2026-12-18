# pendura_coins · Coins & Coinshop · Pendura Roleplay

Coins sind eine Echtgeld-Währung. Spieler kaufen damit im Coinshop Import-Fahrzeuge.

## Warum Coins nicht geklaut werden können
- Coins sind **kein Item** und **kein ESX-Konto**. Inventar-, Raub-, Durchsuchungs- oder Drop-Scripts kommen nicht an sie heran.
- Sie liegen in einer eigenen Tabelle `pendura_coins`. Geändert werden sie nur auf dem Server, über diese Resource.
- Es gibt **kein Client-Event**, das Coins verändert. Der Client schickt beim Kauf nur das Modell; Preis, Guthaben und Garage prüft der Server.
- Abbuchen passiert in einem einzigen Datenbank-Befehl (`… WHERE balance >= Preis`). Doppelklicks oder zwei gleichzeitige Käufe können nicht ins Minus führen.
- Klappt das Eintragen in die Garage nicht, werden die Coins automatisch zurückgebucht.
- Jede Änderung steht in `pendura_coins_log` (wer, wie viel, warum, neuer Stand).

Standard: Coins gehören dem **Rockstar-Account** (alle Charaktere teilen sich das Guthaben). Umstellen: `Config.Owner = 'character'`.

## Einbauen
1. Ordner nach `resources/` legen, in die `server.cfg` **nach** `es_extended` und `oxmysql`:
   ```
   ensure pendura_coins
   ```
2. Server starten. Die Tabellen werden automatisch angelegt.
3. Fahrzeuge in `config.lua` unter `Config.Vehicles` eintragen (Spawnname, Name, Kategorie, Preis).
4. Optional eigene Bilder: `html/img/vehicles/<spawnname>.png`. Ohne eigenes Bild nimmt der Shop das Bild von docs.fivem.net – das gibt es nur für GTA-Fahrzeuge, für Addon-Autos also eigene Bilder ablegen.

## Befehle
| Befehl | Wer | Was |
|---|---|---|
| `/coinshop` oder **F9** | alle | Shop öffnen |
| `/coins` | alle | eigenes Guthaben anzeigen |
| `/givecoins [ID] [Anzahl] [Grund]` | Admins | Coins geben |
| `/removecoins [ID] [Anzahl] [Grund]` | Admins | Coins abziehen (nicht unter 0) |
| `/coinsinfo [ID]` | Admins | Guthaben und Ausgaben eines Spielers |
| `addcoins <ID oder license:…> <Anzahl> [Notiz]` | nur Server-Konsole / Tebex | Coins gutschreiben, auch offline per license |

Admins = Gruppen in `ServerConfig.AdminGroups` (Standard `projektleitung`) oder ACE `pendura_coins.admin`.

## Tebex
Im Tebex-Paket einen Befehl für den Gameserver anlegen:
```
addcoins {sid} 1000 Tebex
```
und „Spieler muss online sein" anhaken. Die Coins kommen sofort an, der Spieler bekommt eine Meldung.

## Für andere Scripts (nur Server)
```lua
exports.pendura_coins:GetCoins(source)                 -- Guthaben
exports.pendura_coins:AddCoins(source, 500, 'Event')   -- neuer Stand
exports.pendura_coins:RemoveCoins(source, 200, 'Kauf') -- neuer Stand oder nil, wenn zu wenig
exports.pendura_coins:GetCoinsByIdentifier('license:…')
exports.pendura_coins:AddCoinsByIdentifier('license:…', 500, 'Tebex')
```
HUD (Client): `LocalPlayer.state.coins` enthält das aktuelle Guthaben.

## Frontend
React + TypeScript + Vite, Quellcode in `web/`. Fertiger Build liegt in `html/`, der Ordner `web/` muss nicht auf den Server.
Ändern: in `web/` `npm install`, dann `npm run build`.

### NUI-Vertrag
| Richtung | Name | Payload |
|---|---|---|
| Lua → UI | `open` | `{ balance, spent, vehicles: Vehicle[], categories, history, locale, serverName, logo, accent, sounds, imageUrl }` |
| Lua → UI | `balance` | `number` |
| Lua → UI | `close` | – |
| UI → Lua | `buy` | `{ model }` → `{ ok, error?, balance?, plate?, label? }` |
| UI → Lua | `history` | `{}` → `HistoryRow[]` |
| UI → Lua | `close` | `{}` |
