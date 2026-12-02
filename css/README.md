# css

Das Layout, aufgeteilt in der ursprünglichen Reihenfolge. `index.html` bindet die Dateien nacheinander im `<head>` ein. Diese Reihenfolge ist die Kaskade: eine spätere Datei darf eine frühere überschreiben, andersherum nicht.

| Datei | Inhalt |
| --- | --- |
| `base.css` | Variablen, Hell-Modus, Reset |
| `activity-bar.css` | Aktivitätsleiste |
| `onboarding.css` | Onboarding |
| `intro.css` | Intro-Modal |
| `frame.css` | Eingaben, Buttons, Header, Layout, Kacheln |
| `progress.css` | XP, Streak, Office Map, Ränge |
| `tabs.css` | Tab-Leiste und Code-Eingabe |
| `badges.css` | Abzeichen |
| `achievements.css` | Achievements |
| `challenges.css` | Challenges und Logbuch |
| `leaderboard.css` | Bestenliste |
| `admin.css` | Backup und Admin |
| `modals.css` | Dialoge und Info-Fenster |
| `settings.css` | Einstellungen, plus die Dev-Log-Zeilen, die im Original direkt davor standen |
| `utilities.css` | Toast, XP-Float, Hilfsklassen |

Selektor und Werte sind unverändert. Eine neue Regel kommt in die Datei des Bereichs, an die Stelle, die sie in der Kaskade haben soll.
