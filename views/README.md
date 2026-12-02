# views

Das Markup der Seite. `index.html` enthält es nicht mehr. `js/views-bundle.js` setzt die Dateien aus `manifest.json` in den `<body>`.

Nach einer Änderung an einer HTML-Datei das Bundle neu bauen, sonst sieht der Browser den alten Stand:

```text
python tools/build-views.py
```

Jede Datei ist ein Ausschnitt, kein eigenes HTML-Dokument. Öffnende und schließende Stücke des Rasters liegen absichtlich getrennt:

| Datei | Rolle |
| --- | --- |
| `layout/main-open.html` | öffnet `.main-grid` |
| `layout/column-progress.html` | Spalte Fortschritt, Streak, Office Map |
| `layout/tabs-open.html` | öffnet Spalte 2, die Kachel und die Tab-Leiste |
| `tabs/*.html` | je ein Tab-Panel |
| `layout/tabs-close.html` | schließt Kachel und Spalte 2 |
| `layout/column-ranks.html` | Rang-Übersicht |
| `layout/main-close.html` | schließt `.main-grid` |

Neue Fläche: Datei anlegen, in `manifest.json` an die passende Stelle setzen. Die Nachbardateien müssen das umschließende Element weiter öffnen und schließen. `app.js` sucht die bisherigen `id`s, die bleiben in ihrer Datei.
