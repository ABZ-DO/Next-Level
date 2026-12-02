# Ordnerstruktur

Eine statische Seite. Der Browser lädt `index.html` und zieht CSS und JavaScript in fester Reihenfolge nach. `js/views-bundle.js` wird mit `python tools/build-views.py` aus `views/` erzeugt, damit die Seite auch per Doppelklick öffnet.

```text
Next-Level/
├── index.html                 Shell, etwa 30 Zeilen
├── README.md
├── css/
│   ├── README.md
│   ├── base.css
│   ├── activity-bar.css
│   ├── onboarding.css
│   ├── intro.css
│   ├── frame.css
│   ├── progress.css
│   ├── tabs.css
│   ├── badges.css
│   ├── achievements.css
│   ├── challenges.css
│   ├── leaderboard.css
│   ├── admin.css
│   ├── modals.css
│   ├── settings.css
│   └── utilities.css
├── js/
│   ├── README.md
│   ├── views-bundle.js         Markup, gebaut aus views/
│   ├── firebase-config.js
│   ├── firebase-api.js
│   └── app.js
├── views/
│   ├── README.md
│   ├── manifest.json          Reihenfolge der Bausteine
│   ├── activity-bar.html
│   ├── onboarding.html
│   ├── intro.html
│   ├── header.html
│   ├── footer.html
│   ├── layout/                Raster, Spalten, Tab-Leiste
│   ├── tabs/                  ein Tab pro Datei
│   └── modals/                ein Dialog pro Datei
├── tools/
│   └── build-views.py         schreibt js/views-bundle.js neu
├── data/
│   ├── README.md
│   └── challenges.csv
└── docs/
    ├── ORDNERSTRUKTUR.md
    └── ARCHITEKTUR.md
```

## Was woher kommt

| Jetzt | Vorher in `index.html` |
| --- | --- |
| `css/` | der `<style>`-Block, eine Datei pro Bereich |
| `js/firebase-config.js` | erstes Inline-Skript nach den Firebase-SDKs |
| `js/firebase-api.js` | zweites Inline-Skript (Bestenliste, Archiv, Umfrage, Timeline) |
| `index.html` | Dokumenthülle: Kopf, Bibliotheken, zwei Skripte |
| `views/` | das frühere Body-Markup, aufgeteilt nach Bereich |
| `js/views-bundle.js` | dieselben Bausteine als Skript, damit die Seite auch per Doppelklick lädt |
| `tools/build-views.py` | schreibt `js/views-bundle.js` neu, nachdem eine Datei unter `views/` geändert wurde |
| `js/app.js` | das große Skript, das früher hinter `</html>` stand |
| `data/challenges.csv` | `challenges.csv` im Projektroot |

Der Hinweis „JavaScript folgt in Teil 2A und 2B“ steht als HTML-Kommentar direkt über `<script src="js/app.js">`.

## Ladereihenfolge

Die Reihenfolge in `index.html` ist verbindlich:

1. Schriftarten und Canvas-Confetti
2. die CSS-Dateien unter `css/`, in der Reihenfolge aus `index.html`
3. Firebase App und Realtime Database (CDN)
4. `js/firebase-config.js` legt `firebaseConfig` und `_db` an
5. `js/firebase-api.js` hängt die Funktionen an `window` (`firebaseUploadScore`, `firebaseSubscribeLeaderboard`, …)
6. `js/views-bundle.js` schreibt die Bausteine aus `views/` an den Anfang von `<body>`
7. `js/app.js`

Die Skripte sind klassische Skripte, keine Module. `const` und `function` bleiben dadurch global, und die `onclick`-Handler im HTML finden ihre Funktionen. `defer` oder `type="module"` würde diese Kette brechen.

`js/views-bundle.js` ist fertig, bevor `js/app.js` startet. `app.js` liest beim Laden schon Knoten wie `prestigeLvlBadge`, den Badge-Bereich und das Admin-Panel. Die Reihenfolge in `views/manifest.json` ist die Reihenfolge im DOM. `DOMContentLoaded` startet danach `init()`.

## Daten

Laufende Challenges kommen aus vier veröffentlichten Google-Sheets-Tabs. Die Adressen stehen in `js/app.js` bei `CSV_PERSONAL_DAILY`, `CSV_PERSONAL_WEEKLY`, `CSV_MODUL_DAILY` und `CSV_MODUL_WEEKLY`.

`data/challenges.csv` ist die lokale Tabelle im Projekt. Die App ruft diese Datei nicht auf. Sie wurde nur verschoben, Inhalt unverändert.
