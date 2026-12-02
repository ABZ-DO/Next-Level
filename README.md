# Next Level

Web-App für das Ausbildungszentrum. Onboarding, Challenges, Ränge, Abzeichen, Bestenliste und Admin laufen in einer Seite.

Der Code lag vorher komplett in `index.html`. Jetzt ist er nach Aufgabe getrennt. Verhalten, Texte und Funktionen sind dieselben.

## Start

`index.html` im Browser öffnen. Das Markup kommt aus `js/views-bundle.js` und braucht dafür keinen Webserver.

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

Details stehen in [docs/ORDNERSTRUKTUR.md](docs/ORDNERSTRUKTUR.md) und [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md).
