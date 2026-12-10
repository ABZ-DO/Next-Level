# Architektur

Next Level läuft im Browsermodus mit Firebase oder optional mit einem kleinen Kontoserver. Nicht alles wird am selben Ort gespeichert:

- **Browser:** `state` in `js/app.js` enthält den lokalen Spielstand sowie Einstellungen wie Theme und Tab-Ansicht.
- **Kiosk im Browsermodus:** `js/kiosk-browser.js` liest und verwaltet den gemeinsamen Katalog unter `kioskCatalog` direkt in der Realtime Database. Guthaben, Käufe und Avatar bleiben im Browser. Die eingesetzten Datenbankregeln bestimmen, was der Browser lesen und schreiben darf.
- **Nickname und PIN im Browsermodus:** `js/firebase-pin.js` liest und legt PIN-Konten direkt in der Realtime Database an. Neue PIN-Konten speichern ihre Profildaten verschlüsselt unter `browserAccounts`. Ältere Konten unter `accounts` werden über ihren bestehenden Kontoschlüssel und die bisherige PIN erkannt, sofern die eingesetzten Datenbankregeln den Zugriff erlauben. Liegt nur ein aktiver Bestenlisteneintrag vor, kann der Nickname nach Bestätigung einen PIN bekommen; dabei werden nur die öffentlichen Eckdaten übernommen. Der laufende Spielstand bleibt browserlokal.
- **Eigene Belohnungscodes im Browsermodus:** `js/custom-reward-codes.js` speichert in Firebase den Hash und die Einlösebedingungen, keinen Klartext. Die Admin-Übersicht liest die Einlösungen unter `customRewardCodes`; lesbare Codes bleiben im Browser, ältere bekannte Codes können dort erneut zugeordnet werden. Die Gutschrift oder der befristete XP-/Kohle-Boost erfolgt im lokalen Spielstand. Bei überlappenden Boosts gilt je Währung der stärkste Faktor; Sofortbelohnungen aus diesen Codes werden nicht multipliziert. Die Funktion benötigt Lese- und Transaktionszugriff auf den Pfad und ändert keine Berechtigungen.
- **Optionaler Kontoserver:** `server/http.js` prüft die Anmeldung. `server/kiosk-service.js` verarbeitet XP, Kohle, Besitz und Avatar und speichert Konten, Gutschriften und Shop-Daten in der Realtime Database.
- **Gemeinsame Ansichten:** Bestenliste, News, Socials, Abzeichen-Einstellungen und Statistik nutzen die Firebase-Verbindung im Browser. Der PIN-Kontoserver gibt dafür ein Firebase-Token aus. `database.rules.json` legt fest, was diese Sitzung lesen und schreiben darf.

Challenges kommen aus dem freigegebenen Challenge-Pool in Firebase. `data/challenges.csv` dient als Vorlage für die Modulaufgaben; die Seite zieht ihre aktuellen Zuteilungen nicht aus einer Google-Tabelle.

## Oberfläche

`index.html` ist nur die Hülle. `js/views-bundle.js` setzt den Body aus den Dateien in `views/manifest.json` zusammen. Die Bausteine stehen in dieser Reihenfolge:

- `views/activity-bar.html`, `onboarding.html`, `intro.html`
- `views/modals/` — ein Dialog pro Datei (Level und Prestige gemeinsam in `progression.html`)
- `views/header.html`
- `views/layout/` — Raster öffnen, Fortschrittsspalte, Tab-Leiste, Rangspalte, Raster schließen
- `views/tabs/` — Codes, Abzeichen, Challenges, Achievements, Logbuch, Dev-Log, Bestenliste, Umfrage, Timeline, Benutzerverwaltung, Backup
- `views/footer.html` inklusive Toast

Buttons rufen weiter Funktionen aus `js/app.js` per `onclick` auf. Die Verwaltung der Reihenfolge steht in [views/README.md](../views/README.md).

## Aussehen (`css/`)

Dieselben Regeln wie früher, nur auf Dateien verteilt. Die Reihenfolge in `index.html` ist die Kaskade. Die Zuordnung steht in [css/README.md](../css/README.md).

## Eine Änderung finden

- **Avatar, Kiosk, Saison:** `js/kiosk.js`, `server/catalog.js`, `server/kiosk-service.js`.
- **Social, News, ABZeichen, Endspurt, Boost, Statistik:** `js/extras.js`.
- **ABZ-Box:** Anzeige in `views/tabs/social.html`, Client in `js/app.js`, Tageslogik in `server/abz-box.js`.
- **Bonuscode:** Formular in der Admin-Konsole, Einlösung in `js/extras.js`, Prüfung und Vergabe in `server/bonus-codes.js`. Reservierung und Kontogutschrift lassen sich bei Fehlern mit denselben Kennungen erneut versuchen.
- **Bestenliste und Admin-Profile:** `js/firebase-api.js`, `js/leaderboard.js`, `js/app.js`. Beim Widerruf entfernt der Kontoserver den Eintrag und speichert die Entscheidung am Konto.
- **Anmeldung:** `server/http.js`, `js/auth.js`, `js/security.js`. Die zwei bisherigen Admin-Zugänge werden beim Prüfen noch akzeptiert, haben aber dieselbe Rolle.

## Spiellogik (`js/app.js`)

Abschnitte im bisherigen Zuschnitt:

| Abschnitt | Inhalt |
| --- | --- |
| 0–3 | Konstanten, Ränge, Prestige, Codes |
| Spezial-Abzeichen, 4–6 | Sammel-Badges, persönliche Challenges, Easter Badges, Achievements |
| 7–13 | Zustand, Speichern, Init, Onboarding, Intro, Tastatur, Modal-Warteschlange |
| 14 | Google-Sheets-Sync der vier Challenge-Bereiche |
| 15–20 | Theme, Logbuch, Hilfen, Titel, Rang, Modul-Kürzel |
| 21 | `DOMContentLoaded` ruft `init()` |
| 22–28 | Render für Hauptansicht, Streak, Ränge, Challenges, Office Map, Activity Bar |
| 29–34 | Tageswechsel, Achievements, Code einlösen, Galerien, Vitrine, Umfrage |
| 35–39 | Logbuch, Seltenheit, Bestenliste, Admin-Detail, Tabs, Dev-Log |
| 40–48 | Einstellungen, Titel, Prestige, Admin, Reset, Disclaimer, Backup, Easter Egg, Toast |
