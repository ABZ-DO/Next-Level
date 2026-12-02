# data

`challenges.csv` ist die lokale Challenge-Tabelle (Semikolon, UTF-8).

Spalten: `Bereich`, `Titel`, `Beschreibung`, `XP`, `Code`, `Badge_Emoji`, `Modul`, `Aktiv`.

Bereiche in der Datei: `personal_daily`, `personal_weekly`, `modul_daily`, `modul_weekly`.

Die laufende App liest diese Datei nicht. `syncChallengesFromSheets()` in `js/app.js` holt vier veröffentlichte Google-Sheets-Tabs. Die Datei liegt hier, damit Rohdaten nicht neben `index.html` im Projektroot stehen. Inhalt und Zeilen sind gegenüber der früheren Datei im Root unverändert.
