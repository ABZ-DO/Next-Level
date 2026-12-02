# js

Klassische Skripte, absichtlich ohne `type="module"`, weil HTML-`onclick` und gemeinsame `const`/`function`-Namen eine globale Umgebung brauchen.

| Datei | Wird geladen | Aufgabe |
| --- | --- | --- |
| `firebase-config.js` | im `<head>`, nach den Firebase-CDNs | `firebaseConfig`, `firebase.initializeApp`, `_db` |
| `firebase-api.js` | direkt danach | Bestenliste, Archiv, Umfrage, Timeline |
| `views-bundle.js` | als erstes Skript in `<body>` | setzt das Markup aus `views/` ein |
| `app.js` | direkt danach | gesamte Spiellogik |

`views-bundle.js` muss vor `app.js` durch sein. `app.js` liest beim Start schon Knoten wie `prestigeLvlBadge` und den Badge-Bereich. `init()` startet erst in `DOMContentLoaded`. Die Datei entsteht aus den HTML-Bausteinen mit `python tools/build-views.py`. Ein normales Skript lädt auch, wenn `index.html` per Doppelklick geöffnet wird.

Die Funktionsliste von Firebase und die Abschnitte von `app.js` stehen in [docs/ARCHITEKTUR.md](../docs/ARCHITEKTUR.md). Die Ladereihenfolge steht in [docs/ORDNERSTRUKTUR.md](../docs/ORDNERSTRUKTUR.md).
