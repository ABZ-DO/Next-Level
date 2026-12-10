# Checkliste, Stand der Prüfung

Das ist die Übergabe für die Weiterarbeit. Jeder geprüfte Bereich steht hier in normaler Sprache: was schon geht, was noch fehlt, und wo man im Projekt nachschaut.

Stand: 9. Dezember 2026. Die Beschreibung bezieht sich auf den Projektcode. Sie sagt nicht, welche Fassung bereits im laufenden System eingerichtet ist.

## Überblick

1. **Kohle und Kiosk** — Die Käufe und Ausgaben hängen am Konto. Die Grafik unterstützt keine Augenfarbe und keine Hintergrundmuster.
2. **Daily und Weekly Challenges** — Aufgabenpool, Aktiv-Schalter und Sammelkarten sind im Projekt. Die eingecheckten Regeln müssen mit der passenden Server-Version ausgerollt werden.
3. **Tempo** — Große Weichzeichner und Daueranimationen sind aus der normalen Ansicht entfernt. Die gefühlte Geschwindigkeit auf anderen Geräten ist noch nicht geprüft.
4. **PIN und Abmelden** — Eine Anmeldung bleibt bis zu 24 Stunden gültig. Im Profilmenü kann man sich abmelden, ohne den Spielstand zu löschen.
5. **Bestenliste** — Freiwillige Teilnahme, Podest, 15 Plätze je Seite und Detailprofil.
6. **Saisonartikel** — Artikel können feste Angebotszeiträume bekommen.
7. **Avatar-Generator** — Basislook in den Einstellungen, weitere Teile im Kiosk.
8. **News und Socials** — Zwei getrennte Bereiche. Eine News kann oben angepinnt werden.
9. **ABZ-Box** — Ein Geschenk pro Berliner Kalendertag an die heute aktiven Personen.
10. **Admin-Modus und Azubi-Ansicht** — Die Vorschau ändert die Ansicht, nicht die Anmeldung.
11. **ABZeichen und Endspurt** — Abzeichen verwalten, Codes vergeben und Endspurt-Kacheln pflegen.
12. **Boosts und Bonus-Codes** — Globale Faktoren oder eine feste einmalige Belohnung.
13. **Events** — Die Jahresübersicht ist noch ein Platzhalter.
14. **Statistik** — Kontenzahl unabhängig von der Bestenliste; Zeitfilter nach Berliner Kalender.

---

## 1. Kohle und Kiosk

**Kurz:** Der Shop ist angebunden, und die vier Lücken aus der ersten Prüfung sind geschlossen. Ein paar Grenzen bleiben, weil die Figur und die Tagesbelohnungen so gebaut sind.

Kohle bekommt man mit der Erfahrung. Im Kiosk gibt man sie für das Aussehen des Avatars aus. Namen, Texte, Preise, Sichtbarkeit und Rabatte stellt ein Admin ein. Vor Rang 7 (Stempel-Profi, 1860 Erfahrungspunkte) ist der Kiosk mit einem Schloss zu. Beim Freischalten kommt ein Fenster mit „YEAHH!“, „Alles klar!“ und „Zum Shop“.

### Was jetzt stimmt

Normale Belohnungen geben ohne Boost eine Kohle pro zehn XP, abgerundet. Der Server rechnet mit getrennten Boost-Faktoren. Bei bearbeiteten ABZeichen kann ein Admin eine andere Summe festlegen. ABZ-Box und Bonuscodes zahlen dagegen die feste Belohnung aus, die bei ihnen steht.

Den Basislook wählt man bei der Registrierung. In den Einstellungen steht der gespeicherte Avatar nur zur Ansicht. Nach der Freischaltung des Kiosks kann man das Aussehen dort ändern und weitere Teile kaufen.

**Alle Artikel** zeigt die Kategorien zusammen, verteilt auf mehrere Seiten. Darunter fallen zum Beispiel Haut, Frisuren, Bärte, Kleidung, Schmuck und Titel. **Angebote** und **Mein Besitz** sind eigene Ansichten. Der Filter „Angebote“ enthält nur reduzierte Artikel. Mit **Anprobieren** landet ein Teil erst einmal auf der Vorschau, ohne sofort Kohle auszugeben.

Die zehn natürlichen Hauttöne sowie eine Grundauswahl an Frisuren und Bärten stehen im Katalog zur Verfügung. Für **1, 5 und 10 Käufe** und für **100, 1.000 und 10.000 ausgegebene Kohle** gibt es Achievements. Für die Kaufanzahl zählt nur ein vom Konto bestätigter Kauf, kein altes Inventar oder Startteil. Bei den Ausgaben bleiben ältere bekannte Summen erhalten.

Kaufen prüft der Server: Preis, Kontostand, ob das Teil sichtbar ist. Freischalten geht nicht mehr, indem der Browser einfach „1860 Erfahrungspunkte“ oder „5 Millionen Kohle“ meldet. Die Nutzer-Verwaltung nimmt keine bloße Kennung mehr an, sondern denselben Admin-Nachweis wie das Zahnrad.

Ein Admin kommt auch unter Rang 7 in den Kiosk. Die Adminansicht schaltet ihn für diese Ansicht frei, nicht dauerhaft am Konto. Beim Wechsel in die Azubi-Ansicht gilt die normale Ranggrenze wieder.

### Was noch eine Grenze hat

Das Gesicht hat Augenform, Brauen und Mund, aber keine Augenfarbe. Das kommt von der Figur (Avataaars), nicht von einem vergessenen Filter. Der Hintergrund hat Farben, keine Muster.

Nicht jede alte Spielaktion wird serverseitig ausgewertet. Für gewöhnliche Spielbelohnungen gibt es weiterhin Grenzen auf die Basis-XP. Serververwaltete Bonuscodes und ABZ-Box-Gutschriften werden getrennt geprüft und gehen nicht vom Tageslimit der Spielbelohnungen ab.

Wer schon ein Konto auf dem Server hat, behält die dort gespeicherte Kohle. Ein neues Konto startet bei null. Der alte Trick, beim ersten Öffnen einen Startbestand mitzuschicken, gilt nicht mehr.

### Wo nachschauen

- Hinweis in den Einstellungen: `views/modals/settings.html`
- Filter Haut, Körper, Angebote und Mein Besitz: `js/kiosk.js` und `views/tabs/kiosk.html`
- Welche Teile es gibt und was sie kosten: `server/catalog.js`
- Kohle, Tagesgrenze, Schloss: `server/kiosk-service.js` und `server/http.js`
- Popup beim Freischalten: `views/footer.html`
- Admin-Fenster: `views/modals/kiosk-admin.html`
- Tests: `tests/kiosk-account.test.js`

---

## 2. Daily und Weekly Challenges

**Kurz:** Das Zahnrad im Tab Challenges ersetzt die Google-Tabelle. Die drei offenen Punkte aus der ersten Prüfung sind jetzt erledigt: Die echte Aufgabenliste steckt im Pool, die Regeln für das gemeinsame Speichern sind geschrieben, und „Aktiv“ ist der goldene Schalter. Dazu sehen die Karten jetzt aus wie schlichte Sammelkarten.

Wer den Tab an einem Tag zum ersten Mal öffnet, beantwortet „Im ZAK“ oder „Mobil“. Danach zieht die Seite aus den aktiven Challenges eine zufällige Aufgabe. Eine Wochenaufgabe bleibt die ganze Woche stehen, auch wenn man am nächsten Tag den anderen Ort wählt.

### Was jetzt stimmt

Admins sehen im Tab Challenges ein Zahnrad, wie bei den anderen Verwaltungsseiten. Dahinter liegt der Challenge-Pool: Liste, Suche, Filter, „Neue Challenge“ und Bearbeiten.

Der Pool kennt jetzt die echte Liste. Übernommen sind die persönlichen Challenges aus der alten Seite (Hallo Tschüüüüüüüss!, Stiftehalter, Fensterplatz, Putzi Putzi, Chaos-Killer, Herzensmensch, Pausenbuddy, Toooooor!!) und die Modul-Aufgaben aus `data/challenges.csv` mit ihren Codes und Modulen (POD-001 bis DW-001). In der gemeinsamen Datenbank liegen damit 45 Einträge. Ein Browser, der noch die allererste Beispielliste gespeichert hat, tauscht sie beim nächsten Laden automatisch gegen die gewachsene Liste. Selbst angelegte Einträge bleiben dabei immer erhalten.

Die Regeln in `database.rules.json` erlauben das Lesen des Pools. Schreiben dürfen nur Admins; jeder Eintrag wird auf Form und Größe geprüft. In der Zuteilungsanzeige darf die Seite eine kurze Kennung für die aktuelle Aufgabe speichern. Welche Fassung der Regeln auf dem laufenden System aktiv ist, wurde hier nicht geprüft.

„Aktiv“ ist jetzt derselbe goldene Schalter wie in den Einstellungen, kein Häkchen mehr.

Die Challenges stehen auf modernen Sammelkarten, angelehnt an Spotify Wrapped: oben ein rundes, abstraktes Motiv mit seitlicher Daily- oder Weekly-Kennung, darunter Titel, Aufgabe und eine Leiste für XP und Belohnungen. Die Verläufe greifen das Blau der Seite auf; Modul-Karten haben warme Goldakzente. Auf schmalen Bildschirmen stehen die Karten untereinander. Fertige Karten tragen den Stempel „✓ Erledigt“.

Pro Challenge gibt es Titel, Beschreibung und einen Hinweis. Der Hinweis ist ein Knopf auf der Karte. Die Maus oder die Tastatur zeigt den Text darunter.

Die Art ist Aufgabe oder Quiz. Die Kategorie ist Persönlich Daily, Persönlich Weekly, Modul Daily oder Modul Weekly. Modul-Aufgaben können auf ein Modul begrenzt sein und einen Bestätigungscode haben.

Wenn ein Bestätigungscode nötig ist, erscheint nach „Ja, erledigt!“ die Illustration zur Codeübergabe über dem Hinweis. Sie ploppt einmal kurz auf; bei reduzierter Bewegung steht das Bild sofort da. Der Kontoserver liest die XP aus der gespeicherten Challenge; bei einem Verbindungsfehler bleibt die Aufgabe für einen neuen Versuch offen.

„Auch mobil möglich“ entscheidet, wer die Aufgabe bekommt. Ohne Haken nur Personen im ZAK. Mit Haken auch Personen, die Mobil wählen. Klingt der Text nach einer Aufgabe vor Ort, warnt das Formular und fragt vor dem Speichern noch einmal.

Wochentage stehen im Standard auf „Alle“. Sonst lassen sich einzelne Tage an- und abwählen. Ein inaktiver Eintrag wird niemandem zugeteilt.

Quiz gibt es als Single Choice, Multiple Choice und Reihenfolge. Die richtigen Antworten beginnen im Formular mit einem Stern. Bei der Reihenfolge ist die Zeilenfolge die richtige Chronologie, die Spielerin sieht die Zeilen gemischt und sortiert sie mit Pfeilen.

In der Liste steht bei einer Challenge, die heute oder diese Woche schon jemandem liegt, „Heute zugeteilt“ oder „Diese Woche zugeteilt“, plus die Zahl der Personen. Der Filter „Nur gerade zugeteilt“ zeigt nur diese.

### Was noch fehlt

Die Regel-Datei muss noch ausgerollt werden (`firebase deploy --only database`), damit Datei und laufende Datenbank dasselbe sagen.

Bei einer früheren Prüfung fiel ein Eintrag namens „TESTTEST“ auf. Falls er im gemeinsamen Pool noch existiert, kann ihn ein Admin über das Zahnrad löschen.

Damit eine Pool-Änderung für alle speichert, muss die Firebase-Sitzung die Adminrolle erkennen. Ohne die bestätigte Anmeldung bleibt die Änderung auf dem einen Browser, und die Seite zeigt das an.

### Was noch eine Grenze hat

Die richtige Quiz-Antwort liegt mit im Pool, und der Pool liegt im Browser. Wer die gespeicherten Daten anschaut, sieht die Lösung.

Die Zuteilungsmeldung („wer hat heute welche Challenge“) darf ohne Anmeldung geschrieben werden. Das ist bewusst so, weil sich Azubis nicht anmelden. Die Regeln begrenzen sie auf eine kurze Kennung, mehr Schaden ist dort nicht möglich.

Der alte Google-Abruf steht noch in `js/app.js`, wird beim Öffnen aber nicht mehr benutzt. Die Knöpfe, die eine Modul-Challenge für einen Admin zurücksetzen, rufen diesen alten Abruf noch auf.

### Wo nachschauen

- Tab, Karten und Hinweis-Knopf: `views/tabs/challenges.html` und `css/challenges.css`
- Zahnrad-Fenster und Aktiv-Schalter: `views/footer.html`, ab dem Block Challenge-Pool
- Pool, Zuteilung, Quiz, Formular, Austausch der alten Beispielliste: `js/challenges.js`
- Wer heute welche Challenge hat: `js/extras.js`, die Funktionen zur Zuteilung
- Regeln für Pool und Zuteilung: `database.rules.json`

---

## 3. Tempo (Scrollen, Tabs, Fenster und Hover)

**Kurz:** Ein vereinfachter Hover reichte nicht. Im Challenge-Tab waren sieben sichtbare Flächen mit Weichzeichner aktiv, und der Fortschrittsbalken animierte auch im Leerlauf. Beides ist aus der Hauptansicht entfernt.

### Was jetzt stimmt

Kopfzeile, Navigation und Kacheln haben eine feste Hintergrundfarbe. Leuchteffekte bei Prestige und hohen Streaks sind statisch. Tabs blenden nicht mehr ein. Die Challenges werden beim Öffnen nicht doppelt gezeichnet, gleichzeitig gestartete Abrufe werden zusammengefasst, und ein unverändertes Quiz behält seine Eingaben.

Die normalen Popup-Hintergründe haben keinen Weichzeichner mehr. Kurze Rückmeldungen wie Konfetti und der XP-Hinweis bleiben.

### Was noch eine Grenze hat

Im Browser waren nach der Änderung keine sichtbaren Weichzeichner auf Kopfzeile, Navigation und Kacheln und keine Daueranimationen im Challenge-Tab aktiv. Das ist keine Messung der Bildrate auf anderen Geräten.

### Wo nachschauen

- Knöpfe, Kopfzeile und Kacheln: `css/frame.css`
- Navigation und Tabs: `css/tabs.css`
- Fortschritt, Prestige und Streak: `css/progress.css`, `css/utilities.css`
- Fenster ohne Weichzeichner: `css/modals.css`, `css/onboarding.css`, `css/intro.css`

---

## 4. PIN und Abmelden

Nach richtiger PIN-Eingabe merkt sich der Browser die Anmeldung 24 Stunden. Neu laden startet die Frist nicht neu. Der PIN selbst wird nicht im Browser gespeichert. Im Menü unter dem eigenen Namen gibt es **Abmelden**. Das beendet die Sitzung; der Spielstand bleibt auf dem Gerät. Konten ohne PIN melden sich mit „Weiter“ wieder an.

Der lokale Kontoserver hält die Sitzungen im Arbeitsspeicher. Wenn er neu gestartet wird, muss man sich erneut anmelden. Eine PIN-Änderung beendet ältere Sitzungen für dieses Konto.

**Wo nachschauen:** `server/http.js`, `js/kiosk.js`, `views/header.html`, `tests/kiosk-account.test.js`.

---

## 5. Bestenliste

Die drei XP-stärksten Personen stehen auf dem Podest. Darunter folgen pro Seite bis zu 15 weitere Plätze. Bei der Nickname-Suche behält ein Treffer seinen Rang. In einem Modul-Filter gilt die Rangfolge für das gewählte Modul.

Bis zu drei mit dem Stern gewählte Vitrinen-Achievements sind direkt am Namen sichtbar, auf dem Podest und in der Tabelle. Zeigen, Antippen oder Fokussieren erklärt das jeweilige Achievement. Das Auge öffnet das Profil mit Vitrine, XP, Kohle und weiteren Zahlen. Die Admin-Details sind weiterhin separat sichtbar. Unveränderte Zeilen bleiben bei Live-Updates stehen und das Auge schrumpft beim Klicken nicht.

Die Liste ist freiwillig: Erst **Zustimmen & weiter zur Bestenliste** erlaubt die Veröffentlichung. Zustimmung und Profileintrag werden gemeinsam gespeichert. Der Schalter öffnet beim Austritt eine Bestätigung. Danach erscheint wieder die Einwilligung; Spielstand und Konto bleiben erhalten. Zehn tatsächlich gespeicherte Wechsel geben **Undercover**. Der Zähler liegt am Konto, nicht am Browser.

**Wo nachschauen:** `views/tabs/leaderboard.html`, `js/leaderboard.js`, `js/app.js`, `css/leaderboard.css`, `css/badges.css`.

## 6. Saisonartikel

Im Kiosk-Zahnrad unter **Saison-Events** ein Event mit Name, Beginn und Ende speichern. Unter **Artikel → Saisonale Verfügbarkeit** anschließend das Event wählen. Ein Event kann mehreren Artikeln zugeordnet werden. Alternativ hat ein Artikel seinen eigenen Zeitraum. Das Zeitfenster startet zum eingetragenen Beginn und endet zur eingetragenen Endzeit, jeweils in der Ortszeit der Person, die es einstellt.

Außerhalb des Zeitfensters ist der Artikel nicht im Sortiment und der Server lehnt neue Käufe ab. Bereits gekaufte Artikel bleiben unter **Mein Besitz** verfügbar. Basisteile bleiben dauerhaft verfügbar.

## 7. Avatar-Generator

Bei der Registrierung lässt sich der Basislook mit männlich, weiblich oder divers erstellen. Beim ersten gespeicherten Avatar gibt es ein Achievement. In den Einstellungen sind der Avatar und der Nickname nur zur Ansicht. Die Anrede bleibt eine eigene Einstellung. Im Kiosk lässt sich der Avatar anpassen; eine Kopfbedeckung oder ein Kostüm kann die Frisur verdecken, ohne sie zu löschen.

Profil, Navigation, Listen und Kiosk verwenden dieselbe Avataaars-Grafik von DiceBear. Schmuck oder Kostüme können eigene kleine Ergänzungen haben. Der Katalog legt fest, welche Teile es gibt und was sie kosten.

**Wo nachschauen:** `views/modals/settings.html`, `js/kiosk.js`, `js/avatar-renderer.js`, `server/catalog.js`, `tests/kiosk-draft.test.js`, `tests/kiosk-account.test.js`.

## 8. News und Socials

Der Tab stellt den **Social-Feed** in den Mittelpunkt. **News** stehen als eigener Bereich daneben; auf dem Handy verbinden Sprunglinks beide Bereiche. Über das News-Zahnrad können Admins Mitteilungen schreiben, bearbeiten, löschen und eine davon anpinnen.

Im Feed stehen geteilte ABZeichen, Achievements, Rang- und Prestigeaufstiege. Den aktuellen Streak, die Gesamt-XP und Prestige plus Rang kann man je einmal pro Berliner Kalendertag teilen. Pro Beitrag kann man mit einem Emoji reagieren. Kiosk-Käufe werden nur geteilt, wenn das Konto es erlaubt – auch auf einem zweiten Gerät.

**Wo nachschauen:** `views/tabs/social.html`, `views/modals/extras.html`, in `js/extras.js` die Abschnitte zu Social und News, `tests/news-pin.test.js`.

## 9. ABZ-Box

Der Knopf steht in **Socials**. Pro Berliner Kalendertag kann ein Konto einmal an alle anderen verschenken, die an diesem Tag schon angemeldet und aktiv waren. Der Absender erhält 50 XP und 10 Kohle, jede empfangende Person 10 XP und 10 Kohle. Die Teilnahme an der Bestenliste ist dafür nicht nötig. Nach dem Senden verschwindet die Karte und kommt am nächsten Tag wieder.

Der Kontoserver merkt sich den Versand und offene Gutschriften. Ein erneuter Statusabruf kann eine ausstehende Gutschrift nachholen, ohne dieselbe Box nochmals gutzuschreiben.

**Wo nachschauen:** `views/tabs/social.html`, `js/app.js` bei `sendAbzBox`, `server/abz-box.js`, `server/http.js`.

## 10. Admin-Modus und Azubi-Ansicht

Der **Admin-Modus** ist die Anmeldung für Verwaltungsfunktionen. Das Auge in der Kopfzeile wechselt in die **Azubi-Ansicht**: Die Admin-Leiste und Verwaltungsaktionen in den Ansichten verschwinden, und Schlösser richten sich wieder nach dem Stand des Kontos. Das Auge führt zurück, ohne den Admin-Code erneut einzugeben. **Admin-Modus beenden** ist der eigene Schritt zum Abmelden von der Verwaltung.

Die Vorschau ist keine Berechtigungsprüfung. Ein Admin-Endpunkt muss den Nachweis weiterhin prüfen, auch wenn sein Knopf gerade unsichtbar ist.

**Wo nachschauen:** `views/header.html`, `js/app.js` bei `toggleAdminPreview`, `js/extras.js` bei `nlAdminView` und `nlAdminChanged`, `server/admin-proof.js`.

## 11. ABZeichen, Permacodes und Endspurt

Im Zahnrad bei den **ABZeichen** verwalten Admins Namen, Beschreibung, XP, Kohle und Codes. Das durchgestrichene Auge kennzeichnet geheime ABZeichen. Ein Permacode funktioniert für mehrere Personen. Einmalcodes lassen sich erzeugen und auflisten. Schlägt die Gutschrift fehl, kann dasselbe Konto die Einlösung fortsetzen; als verbraucht gilt der Code erst nach der Gutschrift. Beim Kohlefeld bedeutet leer „wie üblich“ und 0 „keine Kohle“.

Im Katalog stehen Instagram-Insider, Technik-Check, Zusatzaufgaben, erstes Homeoffice, Home Office Checker, Erinnerungsselfie und Toilettenumfrage. Instagram läuft per Selbstbestätigung. Für die fünfte Zusatzaufgabe zählen die Einmalcodes; die anderen Aktionen werden dort bestätigt, wo der Code vergeben wird. Die Next-Level-Seite überprüft keine externen Instagram-Konten, Fotos oder Umfrageantworten.

Der Code **Endspurt** öffnet das Finale. Die Standardliste enthält neun Stationen aus der Abschiedsmail. Es erscheint immer nur der aktuelle offene Punkt. Feedback und Fußballgruppe sind Einladungen: Lesen und weiter reicht. Die übrigen Punkte geben bei Bestätigung XP. Sind alle Stationen abgehakt, erscheint das Finale mit dem ABZeichen **Endspurt gemeistert**. Admins können die Liste über das Zahnrad pflegen; bereits individuell konfigurierte Listen werden nicht überschrieben.

**Wo nachschauen:** `js/extras.js` in den Abschnitten zu Abzeichen und Endspurt, `js/app.js`, `views/modals/extras.html`, `views/tabs/endspurt.html`, `tests/badge-endspurt.test.js`.

## 12. Boosts und Bonus-Codes

In der Admin-Konsole lässt sich ein **Boost** mit getrennten Faktoren für XP und Kohle einschalten und mit dem Wert 1 wieder beenden. Die Seite zeigt aktive Faktoren oben an. Beim Einschalten kann zusätzlich eine News erscheinen.

**Bonus-Codes** haben feste Beträge und werden nicht geboostet. Die Admin-Konsole bietet fünf Größen von S bis XXL sowie eigene Beträge von 0 bis 5.000 XP und Kohle und einen optionalen Text. Die Historie zeigt die letzten 100 Codes; ältere offene Codes bleiben einlösbar. Ein Fehler während der Kontogutschrift lässt sich mit demselben Konto erneut versuchen, ohne dass derselbe Code zweimal auszahlt.

**Wo nachschauen:** `js/extras.js` in den Abschnitten Boost und Bonus-Codes, `js/app.js` bei den persönlichen Codes, `server/http.js`, `tests/bonus-codes.test.js`.

## 13. Events

Der Tab **Events** kündigt die Games aus der Jahresübersicht an, enthält aber noch keinen Kalender, keine Spiele und keine Anmeldung. Nicht mit den bereits verfügbaren Saison-Events im Kiosk verwechseln (Abschnitt 6).

**Wo nachschauen:** `views/tabs/events.html`.

## 14. Statistik

Ab Rang 5 ist der Tab offen. Ein Prestige-Neustart schließt ihn nicht wieder. In der Adminansicht ist er sofort offen; beim Umschalten auf die Azubi-Ansicht gilt der normale Rang.

**Alle** zählt die vorhandenen Konten, auch wenn sie in der Bestenliste nie sichtbar waren oder die Teilnahme beendet haben. **Heute**, **Diese Woche**, **Dieser Monat**, **Dieses Jahr** und **Letztes Jahr** zählen neue Konten mit bekanntem Registrierungsdatum. Die Woche beginnt am Montag; für die Grenzen gilt Berliner Ortszeit. Konten ohne Datum stehen nur in der Gesamtzahl. Liefert der Kontoserver keine Zahl, steht dort ein Strich mit Hinweis statt einer Schätzung aus der Bestenliste.

XP, Kohle, ABZeichen und Achievements kommen getrennt davon aus der bisherigen Spielstatistik. Ältere XP- und Kohle-Bestände ohne Tagesdatum stehen unter **Alle → Vorher**. Im selben Filter fasst **Älter** datierte Werte vor den letzten 18 Einzelmonaten zusammen. ABZeichen und Achievements ohne Datum zählen nur unter **Alle**. Fehlende Tagesdaten lassen sich nicht im Nachhinein verlässlich auf einzelne Tage verteilen.

**Wo nachschauen:** `views/tabs/stats.html`, `js/extras.js` im Abschnitt Statistik, `GET /api/stats/accounts` in `server/http.js`, `tests/statistics.test.js`.

Für Start, Tests und offene Prüfungen: [Weiterarbeit](WEITERARBEIT.md).
