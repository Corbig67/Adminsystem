# vr_admin 2.0 · Admin-Menü für ESX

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
4. Logo: `html/img/logo.png` (quadratisch, transparent).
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
