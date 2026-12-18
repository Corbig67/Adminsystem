# Changelog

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
