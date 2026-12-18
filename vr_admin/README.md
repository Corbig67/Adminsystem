# vr_admin 2.3 · Admin-Menü für ESX · Pendura Roleplay

Admin-Menü mit Live-Spielerliste, Tickets & Rückerstattungen, Teamchat, Highteam-Live-Konsole,
Whitelist, Discord-Rollen-Sync, Connect-Karte mit Checkpoints und Warteschlange.

## Einbauen

1. Ordner `vr_admin` nach `resources/` legen (auf dem Server darf er auch `pulse_admin` heißen).
2. `server.cfg` – nach `oxmysql` und `es_extended`:
   ```
   ensure vr_admin
   add_ace resource.vr_admin command allow      # nötig für Live-Konsole und Ressourcen-Steuerung
   ```
3. Datenbank: die Tabellen (`vr_admin_bans`, `_warns`, `_tickets`, `_ticket_msgs`, `_whitelist`, `_logs`,
   `_settings`) werden beim Start automatisch angelegt.
4. Logo: `web/public/img/logo.png` (quadratisch, transparent) – wird beim Build nach `html/img/` kopiert.
   Für einen schnellen Tausch ohne Build reicht es auch, `html/img/logo.png` zu ersetzen.
5. Einstellungen: `config.lua` (Rechte, Befehle, Noclip, Nametags) und `config_server.lua`
   (Discord-Bot, Webhooks, Whitelist, Warteschlange, Konsole – wird nie an Spieler geschickt).

## Rechte

Die ESX-Gruppe entscheidet, was jemand im Menü darf (`Config.Groups`). Mit dem Discord-Sync kommt die
Gruppe automatisch aus der Discord-Rolle (`ServerConfig.Discord.Groups`). Höhere Ränge sind geschützt:
niemand kann Teammitglieder mit gleichem oder höherem Rang bannen, kicken oder holen.

## Befehle & Tasten

| Befehl | Taste | Wer | Funktion |
|---|---|---|---|
| `/admin` | F10 | Team | Admin-Menü |
| `/aduty` | – | Team | Admin-Dienst an/aus (God-Mode, Dienst-Tag über dem Kopf) |
| `/noclip` | F2 | Team (im Dienst) | Noclip, komplett unsichtbar · Mausrad = Tempo, Shift schnell, Alt langsam |
| `/nametags` | – | Team (im Dienst) | `ID [Gruppe] Name [Job] (Rang)` über allen Spielern |
| `/atc Text` | – | Team | Teamchat (nicht `/tc` – den nutzt schon die HUD) |
| `/support` | – | alle | Ticket erstellen / eigene Tickets ansehen und antworten |
| `/report Text` | – | alle | Schnelle Meldung (öffnet ein Ticket) |

Spieler können die Tasten unter *Einstellungen → Tastenbelegung → FiveM* ändern.

## Menü-Seiten

- **Dashboard** – Spieler, Team im Dienst, offene Tickets, Bans, letzte Aktionen live
- **Spieler** – Live-Liste (aktualisiert sich alle 3 s), Detail mit Leben, Weste, Konten, Identifiern, Verwarnungen
  und Aktionen: Hingehen, Holen, Zurück, Revive, Heilen, Einfrieren, Zuschauen, Geld, Waffe, Job, Verwarnen, Kicken, Bannen
- **Tickets** – Fragen, Bugs, Meldungen, Rückerstattungen. Genehmigte Rückerstattungen werden **automatisch ausgezahlt**
  (Spieler offline → beim nächsten Login)
- **Fraktionen** – alle Jobs mit den Mitgliedern, die gerade online sind
- **Bans** – aktive und abgelaufene Bans, entbannen
- **Whitelist** – Anfragen annehmen/ablehnen, manuell hinzufügen
- **Teamchat**, **Server** (Ankündigung über die HUD, geplanter Neustart mit Countdown, Wartungsmodus, Whitelist an/aus, Webhook),
  **Ressourcen** (start/stop/restart, geschützte gesperrt), **Konsole** (Highteam: Tabs *Aktionen* und *Konsole*), **Logs**

## Discord-Profilbilder

Neben jedem Spieler und unten neben dir steht das Discord-Profilbild. Dafür reicht der Bot-Token in
`ServerConfig.Discord.BotToken` (der Sync muss nicht an sein). Bilder werden 6 Stunden zwischengespeichert.
Ohne Token oder ohne verknüpften Discord steht dort der Anfangsbuchstabe.

## Bans aus ElectronAC und txAdmin

Die Ban-Seite hat vier Bereiche: **Alle**, **Admin-Menü**, **Anticheat**, **txAdmin**.

- **ElectronAC** (`ServerConfig.Anticheat`): Verlässt ein Spieler den Server, fragt das Menü per
  `exports.ElectronAC:getPlayerBans` nach. Hat Electron ihn gebannt, entsteht ein Ban mit Admin „Anticheat" und
  lesbarem Grund („Anti Noclip", Liste in `Detections`), und der Electron-Ban wird mit `removeBan` aufgehoben.
  Dieselbe Prüfung läuft beim Verbinden. Die Original-Meldung von Electron steht unter dem Grund.
  Eigene Scripts oder Electron-Regeln („Trigger event") können auch direkt melden:
  `exports.vr_admin:AnticheatBan(source, reason, details)`.
- **txAdmin** (`ServerConfig.TxAdmin`): Banns aus txAdmin werden mit Identifiern und Hardware-IDs übernommen
  (Admin „Name (txAdmin)"). Hebt jemand den Ban in txAdmin auf, wird er auch im Menü aufgehoben.
- **txAdmin-Account** (`ServerConfig.TxAdmin.Api`, empfohlen): Mit Benutzername und Passwort meldet sich das Menü
  selbst im txAdmin-Webpanel an und liest alle Bans von dort, auch alte, Offline-Bans und Bans, die gemacht wurden,
  während das Menü nicht lief. Abgleich alle `Interval` Minuten, sofort über „Jetzt abgleichen" im Bereich txAdmin
  oder in der Server-Konsole mit `vr_txsync`. Ein txAdmin-Ban, der im Menü aufgehoben wird, wird dann auch in txAdmin
  aufgehoben. Am besten in txAdmin einen eigenen Admin (z. B. `adminmenu`) nur mit dem Recht „Ban Players" anlegen.
  Ohne Account gilt: Wer einen txAdmin-Ban im Menü aufhebt, muss ihn auch in txAdmin aufheben.

## Verwarnungen

Der Spieler sieht ein Vollbild-Fenster (eigenes Design im txAdmin-Stil) und kann es erst nach
`Config.Warn.AcknowledgeDelay` Sekunden bestätigen.

## Connect-Karte (FiveM-Verbindungsfenster, vor dem Joinen)

Links gelbe Überschrift, aktueller Schritt und Servername. Rechts die Checkpoints:
Connection Secure → Ban-Status → Discord-ID → Spieler-Name → Discord-Rollen → Whitelist → Anfrage zum Connecten → Warteschlange.
Jeder Schritt zeigt ✓, ✗, Ladekreis oder „übersprungen". Eigene Icons: `ServerConfig.Connect.Icons`.

## Live-Konsole (Highteam)

Blacklist in `config_server.lua` (u. a. `add_ace`, `add_principal`, `exec`, `quit`, `set…`, `sv_…`, `rcon…`).
`;` (mehrere Befehle) ist immer gesperrt, ebenso stop/restart/ensure geschützter Ressourcen. IPs werden maskiert.

## Verkaufen / Verschlüsseln

`config.lua`, `config_server.lua` und `locales/*.lua` stehen in `escrow_ignore` und bleiben lesbar.
Sprachen: `Config.Locale = 'de'` oder `'en'`.

## Frontend (React + TypeScript + Vite)

Der Quellcode liegt in `web/`, FiveM lädt nur den fertigen Build aus `html/`
(`index.html`, `script.js`, `style.css`, `assets/`). Der Build liegt schon bei – neu bauen nur nach Änderungen:

```
cd web
npm install
npm run build      # schreibt nach ../html
npm run dev        # Browser-Vorschau mit Testdaten und Testleiste
```

- Akzentfarbe: `Config.Accent` (Standard Pendura-Gelb `#DCD923`), wird beim Öffnen gesetzt.
- Alle Maße skalieren mit der Bildschirmhöhe (`--u`), das CSS wird in px bei 1080p geschrieben.
- Texte: `web/src/lib/i18n.ts` (Deutsch / Englisch).
- Den Ordner `web/node_modules` nicht mit auf den Server laden.

### NUI-Vertrag

| Richtung | Name | Inhalt |
|---|---|---|
| Lua → UI | `open` | `{ me, locale, accent, logo, server, tools, categories, accounts }` |
| Lua → UI | `push` | `{ channel: players\|logs\|console\|tickets\|whitelist, kind, data }` |
| Lua → UI | `duty` · `warn` · `teamchat` · `ticket` · `close` | siehe `web/src/types.ts` |
| UI → Lua | `req` | `{ name, data }` → Antwort `{ ok, data?, error? }` (alle Menü-Aktionen) |
| UI → Lua | `ticket` | `{ name: mine\|create\|reply, data }` |
| UI → Lua | `viewer` · `tool` · `warnAck` · `close` | – |
