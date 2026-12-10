# Was Anmeldung und Datenzugriffe absichert

## Aktueller Stand im Projekt

- Ein Azubi meldet sich beim Kontoserver mit Nickname und PIN an. Der Browser erhält einen Sitzungscookie, nicht den PIN. Der Server stellt daraus ein Firebase-Token für genau dieses Konto aus.
- Die Oberfläche hat eine Adminrolle. Die bisherigen beiden Zugänge sind aus Kompatibilität noch gültig, verleihen aber dieselben Rechte. Die Azubi-Vorschau ändert die Ansicht und ist kein Ersatz für die Prüfungen im Server und in Firebase.
- Kontostände, Käufe und die offenen Gutschriften der ABZ-Box sind nicht direkt über die Datenbankverbindung des Browsers zugänglich. Der Server schreibt diese Bereiche. Bonuscodes werden erst nach erfolgreicher Kontogutschrift als eingelöst gezeigt.
- Ein Widerruf entfernt den Bestenlisteneintrag und bleibt am Konto gespeichert. Wer nicht teilnimmt, kann die Liste nicht über die normale Spieler-Sitzung lesen.
- Ältere Spielbelohnungen werden noch teilweise vom Browser angestoßen. Die neue Kontoprüfung macht daraus keinen vollständig serverseitig kontrollierten Spielstand. Die echten Nutzungsdaten und die produktiv aktiven Regeln wurden nicht geprüft oder geändert.

Für Start und Bereitstellung gilt [Weiterarbeit](WEITERARBEIT.md). Die folgende ältere Bestandsaufnahme ist nur als Hintergrund zur Ein-Datei-Fassung erhalten; ihre Angaben zum damaligen Zustand sind keine aktuellen Betriebsanweisungen.

## Ältere Bestandsaufnahme gegenüber der Ein-Datei-Fassung

Geprüft wurde der aktuelle Quellstand in diesem Ordner, nicht `next_level_v8.9.3.html`. Die produktiven Firebase-Regeln, Hosting-Header und die Datenbank wurden nicht gelesen und nicht angefasst. Ob die laufende Datenbank offen ist, ist damit nicht belegt.

Die bisherigen Admin-Passwörter aus der alten Datei gelten als offengelegt. Sie wurden aus dem Quelltext entfernt und funktionieren nicht mehr. Wer sie woanders wiederverwendet hat, muss sie dort ändern. Ein gemeinsames Master-Passwort gibt es nicht mehr.

## Befunde

| Thema | Ursache im alten Stand | Im aktuellen Code | Ausnutzung | Priorität | Verifikation |
| --- | --- | --- | --- | --- | --- |
| Admin-Passwörter im Quelltext | Base64-Passwörter, clientseitig geprüft | Methode entfernt. Rechte nur noch, wenn das Firebase-ID-Token `admin` oder `super` trägt | Nur wer ein solches Konto hat | hoch | Unit-Test prüft, dass der Import privilegierte Felder ablehnt. Anmeldung gegen Firebase wurde nicht ausgeführt |
| Client-Flags als Rechte | `state._isAdmin` und sichtbares Panel | Die Oberfläche fragt `NLSecurity.isAdmin()`. Das Flag setzt nur der Token-Listener. Schreiben in die Datenbank erzwingen die Regeln nach dem Deploy | Die Oberfläche lässt sich in der Konsole weiter vortäuschen. Die neuen Regeln lehnen den Schreibzugriff ab, sobald sie aktiv sind | hoch | Regeln nicht gegen den Emulator oder die Produktion geprüft |
| Firebase ohne Auth | Client schreibt und liest ohne Konto | `database.rules.json` verweigert standardmäßig. Lesen der Bestenliste und Schreiben von Profil, Archiv, Umfrage, Timeline und Kiosk sind getrennt und an `auth` gebunden. Timeline-Schreiben ist für Clients gesperrt | Wirkt erst nach `firebase deploy`. Der heutige Betrieb kann noch andere Regeln haben | hoch | nicht deployed, nicht emuliert |
| Name als Schlüssel | `_fbKey` fällt verschiedene Namen zusammen | Neue Profilpfade sind `users/{uid}`. Die alte Bestenliste bleibt namenbasiert, bis migriert wird. `functions/redeem.js` erkennt Kollisionen und führt sie nicht zusammen | Kollisionen in Altdaten bleiben, bis jemand sie auflöst | hoch | Unit-Test für `A.B` und `A_B` ausgeführt |
| Spielstand aus dem Browser | XP kommt aus localStorage und wird hochgeladen | XP wird weiterhin im Browser berechnet und in die alte Bestenliste geschrieben. Die neuen Regeln verbieten dieses Schreiben. Eine Cloud Function, die Punkte vergibt, ist nicht deployt | Solange die alten Regeln aktiv sind, bleibt der Client die Quelle der Punkte | hoch | nicht behoben. Bewusst nicht als „sicher“ markiert |
| Codes im Client | Klartext oder Base64 | Nur noch SHA-256 im Client. Die Einlösung prüft der Browser. Servermodul `redeemCode` existiert und ist getestet, aber nicht angeschlossen | Wer die Hashes hat, kann kurze Codes weiter raten | hoch | Modul testet doppelte Einlösung. Der Spielclient nutzt es noch nicht |
| XSS | HTML-Strings mit Namen und Texten | Ausgabe der genannten Listen läuft über `NLSecurity.esc` oder `textContent`. Statische Vorlagen mit festen Texten bleiben | Ein übersehener Einsetzungsweg bleibt möglich | hoch | Ein XSS-String wird im Unit-Test escaped. Kein Browser-Test aller Wege in diesem Durchgang |
| Inline-Handler aus Namen | `onclick` mit ersetztem Apostroph | Neue Tabellen nutzen `data-user` und `addEventListener` nicht überall. Ältere feste `onclick` in den HTML-Bausteinen sind noch da | Betrifft vor allem feste Buttons, nicht mehr den Namen im Attribut | mittel | nicht vollständig entfernt |
| Profilbilder | MIME-Typ, danach beliebiges `src` | Upload ist entfernt. Avatar ist eine feste SVG-Zeichnung aus erlaubten IDs. Alte Bildwerte laufen weiter durch `safePicValue` | Alte Datensätze können noch eine Data-URL tragen | mittel | Unit-Test verwirft `<script>` als Hautfarbe |
| Import | fast nur `name` geprüft | `validateImport` lehnt Rollenfelder, ungültige XP und zu lange Listen ab, bevor der Zustand ersetzt wird | Ein gültiger Import kann den lokalen Spielstand weiter überschreiben. Er ist nicht signiert | mittel | Unit-Test ausgeführt |
| Private Felder in der Bestenliste | Nutzungs- und Abwesenheitsdaten im selben Knoten | Diese Felder werden nicht mehr mitgeschrieben. XP und Rang stehen weiter im öffentlichen Knoten | Wer den Knoten lesen darf, sieht weiter Punkte und Modul | mittel | nicht gegen eine laufende Datenbank geprüft |
| Archiv nur im Browser | Seite ersetzt HTML nach dem Laden | Regeln: Archiv schreiben nur mit `admin`-Claim. Der Client sperrt die Seite weiterhin erst nach dem Lesen | Nach dem Deploy kann ein gesperrtes Konto nicht selbst zurückschreiben, wenn die Identität die UID ist. Der alte Namen-Pfad ist noch im Client | mittel | nicht emuliert |
| Getrennte Schreibvorgänge | Archivieren ist lesen, schreiben, löschen | Nicht in eine Transaktion überführt | Zwei gleichzeitige Admins können sich überschreiben | mittel | nicht getestet |
| Ganze Timeline laden | `once('value')` auf alles | Abfrage ist `orderByChild('ts').limitToLast`, höchstens 200. Index steht in den Regeln | Wirkt, wenn die Regeln aktiv sind und `ts` indexiert ist | mittel | nicht gegen Firebase ausgeführt |
| Erfolg vor dem Speichern | Umfrage belohnt auch bei Fehler | Nicht in diesem Durchgang geändert | Belohnung kann lokal entstehen, obwohl Firebase ablehnt | mittel | offen |
| CDN ohne SRI | Fonts, Confetti, Firebase | Unverändert. Version 10.12.0 wurde nicht gegen eine Schwachstellenliste geprüft | Lieferkettenrisiko, kein nachgewiesener Exploit | niedrig | offen |
| CSP und SSO | keine Header, keine Konten | Hosting-Header für `nosniff`, Referrer, Frame und Sensoren liegen in `firebase.json`. Eine CSP ohne `unsafe-inline` würde die bestehenden `onclick` blockieren und ist deshalb nicht gesetzt. SSO und MFA sind in der Konsole zu aktivieren, nicht im Quelltext | Produktive Header dieser Umgebung sind unbekannt | mittel | Header nicht ausgeliefert |

## Tests

Ausgeführt wurde `node tests/security.test.js` auf diesem Rechner. Der Test deckt Escaping, Import-Ablehnung, Namenskollision, doppelte Code-Einlösung und Avatar-IDs ab. Nicht ausgeführt: Firebase-Emulator, Produktion, Browser, parallele Schreibvorgänge.

## Historische Notizen zur Bereitstellung

1. Authentication in der Firebase-Konsole aktivieren. Für den Behördenbetrieb SAML oder OIDC des Hauses verwenden und MFA für privilegierte Konten erzwingen. E-Mail und Passwort sind nur ein persönliches Konto, kein Master-Passwort.
2. Für die erste Admin-Person per Admin SDK setzen: `admin: true` und für die Timeline zusätzlich `super: true`. Dafür ist ein Dienstkonto nötig. Ein solches Geheimnis liegt nicht im Repository.
3. Erst danach `firebase deploy --only database,hosting`. Vorher bleiben die bisher in Firebase liegenden Regeln unverändert, weil dieser Arbeitsstand sie nicht hochlädt.
4. Alte Bestenlisten-Schlüssel mit `collidingNames` aus `functions/redeem.js` prüfen. Gleiche Schlüssel nicht automatisch zusammenlegen.
5. Alte Codes aus der Base64-Fassung als bekannt behandeln und vor einem produktiven Einsatz auswechseln.
6. Punkte, Archiv und Timeline gelten erst als verlässlich, wenn eine Cloud Function sie schreibt. Die liegt nicht bereit. Bis dahin bleibt der Browser die Quelle der XP, auch wenn die neuen Regeln dieses Schreiben ablehnen.

## Offen

- Keine serverseitige Neuberechnung von XP, Kohle, Abzeichen und Achievements.
- Keine angeschlossene Code-Prüfung, obwohl `redeemCode` im Modul existiert.
- Keine Transaktion für Archivieren und Reaktivieren.
- Keine strikte CSP, solange die HTML-Bausteine `onclick` enthalten.
- Produktive Regeln, Header, SSO, MFA und die Datenbank wurden nicht geprüft.
- Hosting-Freigabe, Aufbewahrung und Datenschutz sind organisatorisch zu klären. Dieser Stand behauptet keine Rechtskonformität.
