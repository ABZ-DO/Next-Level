# Architektur

Eine Seite. Zustand liegt in `state` in `js/app.js`, wird im Browser gespeichert und bei jedem Speichern zusätzlich nach Firebase geschrieben.

```text
index.html
  css/                     Aussehen, eine Datei pro Bereich
  js/firebase-config.js    Verbindung
  js/firebase-api.js       Lesen und Schreiben in der Realtime Database
  js/views-bundle.js       Markup aus views/
  js/app.js                Regeln, Oberfläche, Admin
        │
        ├── Google Sheets   Challenge-Texte (vier CSV-Tabs)
        └── Firebase RTDB   Bestenliste, Archiv, Umfrage, Timeline
```

`data/challenges.csv` hängt nicht an diesem Ablauf.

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

## Firebase

`js/firebase-config.js` initialisiert die App und setzt `_db`.

`js/firebase-api.js` stellt diese Funktionen bereit:

- `firebaseUploadScore`, `firebaseSubscribeLeaderboard`, `firebaseGetAllUsers`, `firebaseDeleteUser`
- `firebaseSetInactive`, `firebaseReactivateUser`, `firebaseGetArchivUsers`, `firebaseGetAllUsersIncludeArchiv`
- `firebaseSaveUmfrage`, `firebaseDeleteUmfrage`, `firebaseGetUmfrage`
- `firebaseLogTimeline`, `firebaseTestTimelineWrite`, `firebaseGetTimeline`
- `firebaseCreateTestUser`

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
