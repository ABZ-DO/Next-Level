# Ordnerstruktur

Die Seite besteht aus HTML, CSS und JavaScript. Für Anmeldung, Konto und gemeinsame Funktionen läuft zusätzlich der Node-Server. Wie man ihn startet, steht in [Weiterarbeit](WEITERARBEIT.md).

```text
Next-Level/
├── index.html                 Hülle und Ladereihenfolge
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
│   ├── auth.js                Firebase-Sitzung des Kontos
│   ├── app.js                 Spielablauf und Oberfläche
│   ├── extras.js              Social, Admin-Werkzeuge und Statistik
│   └── kiosk.js               Avatar und Shop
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
├── server/                    Kontoserver, Shop, ABZ-Box und Bonuscodes
├── tests/                     Laufbar mit npm test, ohne Firebase-Zugang
├── database.rules.json       Zugriffsregeln für die Realtime Database
├── data/
│   ├── README.md
│   └── challenges.csv         Vorlage für Modul-Challenges
└── docs/
    ├── WEITERARBEIT.md         Einstieg, Tests und offene Inhalte
    ├── KIOSK-PRUEFUNG.md       Funktionsübersicht aus Nutzerperspektive
    └── ARCHITEKTUR.md          Anmeldung, Daten und Spiellogik
```

## Was woher kommt

| Jetzt | Vorher in `index.html` |
| --- | --- |
| `css/` | der `<style>`-Block, eine Datei pro Bereich |
| `js/firebase-config.js` | erstes Inline-Skript nach den Firebase-SDKs |
| `js/firebase-api.js` | zweites Inline-Skript (Bestenliste, Archiv, Umfrage, Timeline) |
| `index.html` | Dokumenthülle: Kopf, Bibliotheken, zwei Skripte |
| `views/` | das frühere Body-Markup, aufgeteilt nach Bereich |
| `js/views-bundle.js` | dieselben Bausteine als generiertes Skript; Änderungen gehören nach `views/` |
| `tools/build-views.py` | schreibt `js/views-bundle.js` neu, nachdem eine Datei unter `views/` geändert wurde |
| `js/app.js` | das große Skript, das früher hinter `</html>` stand |
| `data/challenges.csv` | `challenges.csv` im Projektroot |

## Ladereihenfolge

Die Reihenfolge in `index.html` ist verbindlich:

1. Schriftarten und Canvas-Confetti
2. die CSS-Dateien unter `css/`, in der Reihenfolge aus `index.html`
3. Firebase App, Authentication und Realtime Database (CDN)
4. `js/firebase-config.js` legt `firebaseConfig` und `_db` an
5. `js/security.js`, `js/auth.js` und `js/firebase-api.js` kümmern sich um Nutzeridentität und Datenzugriffe
6. `js/views-bundle.js` schreibt die Bausteine aus `views/` an den Anfang von `<body>`
7. `js/app.js` und die Fachskripte für Avatar, Kiosk, Challenges, Bestenliste und Extras

Die Skripte sind klassische Skripte, keine Module. `const` und `function` bleiben dadurch global, und die `onclick`-Handler im HTML finden ihre Funktionen. `defer` oder `type="module"` würde diese Kette brechen.

`js/views-bundle.js` ist fertig, bevor `js/app.js` startet. `app.js` liest beim Laden schon Knoten wie `prestigeLvlBadge`, den Badge-Bereich und das Admin-Panel. Die Reihenfolge in `views/manifest.json` ist die Reihenfolge im DOM. `DOMContentLoaded` startet danach `init()`.

## Daten

Laufende Challenges kommen aus dem gemeinsamen Challenge-Pool in Firebase. Die alten Google-Sheets-Konstanten stehen noch in `js/app.js`, sind aber nicht die Quelle der neuen Challenge-Karten.

`data/challenges.csv` ist die Vorlage für die Modulaufgaben. `server/catalog.js` enthält die Teile, die man beim Avatar anprobieren und im Kiosk kaufen kann.
