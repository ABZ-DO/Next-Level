# Next Level

Web-App für das Ausbildungszentrum. Onboarding, Challenges, Ränge, Abzeichen, Bestenliste und Admin laufen in einer Seite.

## Start

Mit Node.js ab Version 22: `npm ci`, `npm test` und `npm start`. Dann `http://127.0.0.1:8780` öffnen. Die Tests laufen ohne Zugangsdaten.

Für GitHub Pages genügt ein Push. Lokal startet derselbe Browsermodus ohne Firebase-Admin-Zugang automatisch. Der Kiosk liest seine Angebote aus Firebase; Käufe, Kohle und Avatar bleiben im Browser. PIN-Anmeldung, geräteübergreifende Käufe und Kiosk-Verwaltung brauchen den Kontoserver. Mehr unter [Bereitstellung](docs/WEITERARBEIT.md#bereitstellung).

Nach Änderungen unter `views/` das Bundle neu erzeugen:

```text
python tools/build-views.py
```

## Ordner

| Pfad | Rolle |
| --- | --- |
| `index.html` | Hülle der Seite, etwa 30 Zeilen |
| `views/` | Markup, ein Bereich pro Datei, Reihenfolge in `views/manifest.json` |
| `css/` | Layout, eine Datei pro Bereich |
| `js/views-bundle.js` | Markup, gebaut aus `views/` |
| `js/firebase-config.js` | Firebase-Projekt und Datenbankverbindung |
| `js/firebase-api.js` | Bestenliste, Archiv, Umfrage, Timeline |
| `js/app.js` | Spiellogik, Challenges, Ränge, Admin |
| `data/challenges.csv` | Lokale Challenge-Tabelle, wird zur Laufzeit nicht geladen |
| `docs/` | Erklärung dieser Struktur |

Einstieg und nächste Schritte: [docs/WEITERARBEIT.md](docs/WEITERARBEIT.md). Wie die Funktionen im Alltag bedient werden, steht in [docs/KIOSK-PRUEFUNG.md](docs/KIOSK-PRUEFUNG.md).
