# Changelog

## 2.3.0
- txAdmin-Account in config_server.lua: das Menü meldet sich im txAdmin-Webpanel an und übernimmt alle txAdmin-Bans
  (auch alte und offline gemachte), hebt im Menü aufgehobene txAdmin-Bans auch in txAdmin auf
- Bans → txAdmin: Verbindungsstatus, letzter Abgleich, Knopf „Jetzt abgleichen"
- Konsolenbefehl vr_txsync, Konsolenmeldung bei jedem empfangenen txAdmin-Ban

## 2.2.0
- Discord-Profilbilder neben allen Spielern, unten neben dem eigenen Namen, im Teamchat und bei Fraktionen
- Bans: neue Bereiche Admin-Menü / Anticheat / txAdmin, jeder Ban merkt sich seine Quelle
- ElectronAC-Banns werden übernommen (Admin „Anticheat", Grund z. B. „Anti Noclip") und bei Electron aufgehoben
- txAdmin-Banns werden übernommen, Aufhebungen in txAdmin werden gespiegelt
- Datenbank: neue Spalten source / ref / details in vr_admin_bans (werden automatisch ergänzt)

## 2.1.0 · Pendura
- Frontend komplett neu in React + TypeScript + Vite (Quellcode in `web/`, Build in `html/`)
- Neues Design passend zum Pendura-Logo: Folien-Gelb, Chrom, Oliv-Rauch, Klingenform für aktive Elemente
- Logo eingebaut, Servername „Pendura Roleplay"
- Alles skaliert mit der Bildschirmhöhe, Fokus per Tastatur sichtbar, reduzierte Bewegung wird respektiert
- Ticket-Fenster: Senden-Knopf bleibt immer sichtbar

## 2.0.0 (Neuaufbau)
Das Admin-Menü wurde nach Verlust der alten Dateien neu aufgebaut, mit allen Funktionen von 2.0:
- Live-Spielerliste, eigenes Verwarnungsfenster, Rückerstattungen werden bei Genehmigung automatisch ausgezahlt
- Rechte nur noch über ESX-Gruppen / Discord-Rollen-Sync (keine Teamrechte-Verwaltung im Menü)
- Highteam-Live-Konsole mit Blacklist und Aktionen-Tab
- Whitelist (ersetzt txAdmin), Discord-Rollen-Sync, Connect-Karte mit 8 Checkpoints, Warteschlange mit Rang-Reihenfolge
- Sprachen Deutsch / Englisch, Config auf Englisch, max. 2 Lua-Dateien pro Ordner, vorbereitet für Escrow
- `config_server.lua` ist identisch zur alten Version (nur `HudResource = 'pulse_hud'` angepasst)
