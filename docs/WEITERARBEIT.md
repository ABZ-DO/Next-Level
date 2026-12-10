# Weiterarbeit an Next Level

Neu im Projekt? Die [Funktionsübersicht](KIOSK-PRUEFUNG.md) erklärt, was Azubis und Admins sehen und was man wo einstellen kann. Die [Architektur](ARCHITEKTUR.md) zeigt, wo die Daten landen.

## Lokal anfangen

1. Node.js ab Version 22 verwenden. Im Projektordner `npm ci` und dann `npm test` ausführen. Die Tests brauchen keine Zugangsdaten und schreiben nicht in die laufende Datenbank.
2. `npm start` starten und `http://127.0.0.1:8780` öffnen. Ohne Firebase-Admin-Zugang startet automatisch derselbe Browsermodus wie auf GitHub Pages; `?firebase=direct` erzwingt diesen Modus auch mit vorhandenem Zugang. Der Kiosk verwendet den vorhandenen Browser-Spielstand für Guthaben, Käufe und Avatar. Der Katalog kommt aus Firebase; ohne Verbindung erscheint das mitgelieferte Standardsortiment. In der Adminansicht speichert das Zahnrad direkt unter `kioskCatalog`, wenn die eingesetzten Realtime-Database-Regeln das erlauben. Die UI-Adminrolle blendet die Verwaltung ein; die Datenbankregeln entscheiden unabhängig davon über den Schreibzugriff. PIN-Konten und Bonuscodes brauchen den Kontoserver.
3. Für einen Test mit echten Anmeldungen eine **separate Firebase-Testumgebung** nehmen. Server (`GCLOUD_PROJECT`, `KIOSK_DATABASE_URL`), Browser-Konfiguration (`js/firebase-config.js`) und Datenbankregeln müssen auf dieselbe Umgebung zeigen. Der Server braucht Firebase-Admin-Zugang über Application Default Credentials. Wenn ein Dienstkontoschlüssel verwendet wird, liegt die Datei außerhalb des Projekts; `GOOGLE_APPLICATION_CREDENTIALS` verweist darauf. Ohne Schlüssel braucht die laufende Serveridentität die Berechtigung, Firebase-Token zu signieren.
4. HTML in `views/` bearbeiten. Danach `python tools/build-views.py` ausführen, damit die Änderungen im Browser ankommen. Bei Änderungen am Avatar-Katalog zusätzlich `npm run build:avatar`.

## Kurzer Durchlauf vor der Freigabe

- **Zwei Azubi-Konten:** Den Avatar bei der Registrierung erstellen und das erste Achievement prüfen. In den Einstellungen sind der gespeicherte Avatar und das gesperrte Nickname-Feld zu sehen; Änderungen am Aussehen laufen im Kiosk. „Divers“ als Anrede ändert Ränge und Titel, nicht den Avatar.
- **Bestenliste und Social:** Mit einem Konto zustimmen und wieder austreten. In einem zweiten Browser mit demselben Konto prüfen, ob der Stand für Undercover erhalten bleibt. Einen Fortschritt zweimal am selben Tag teilen; es ist ein Beitrag je Kategorie möglich. Kiosk-Teilen auf einem Gerät ausschalten, auf dem anderen kaufen und prüfen, dass kein Beitrag entsteht.
- **Kiosk und Admin:** Ein Saison-Event erstellen, einem Artikel zuordnen und den Artikel außerdem von einem Konto mit vorhandenem Kauf öffnen. Zwischen Admin- und Azubi-Ansicht wechseln; der Kiosk darf dadurch nicht dauerhaft freigeschaltet werden.
- **Belohnungen:** Unterschiedliche XP- und Kohle-Boosts testen. Einen Bonuscode mit bewusst ungleichen Beträgen einlösen. Eine ABZ-Box an ein heute aktives Konto ohne Bestenlisten-Teilnahme senden. Der Kontostand ist maßgeblich.
- **Endspurt und ABZeichen:** Mit „Endspurt“ öffnen. Eine Einladung zur Kenntnis nehmen, neu laden und beim nächsten offenen Punkt weitermachen. Eine bearbeitete Kachel mit 750 XP testen. Bei einem Abzeichen-Einmalcode muss ein Wiederholungsversuch nach einem Verbindungsfehler dieselbe Buchung fortsetzen.
- **Prestige:** Bei vollen Rang-XP bestätigen und neu laden. Die neue Prestige-Stufe bleibt, Rang-XP starten bei null. Gesamt-XP und Kohle gehen nicht verloren. Im Browsermodus bleibt der Aufstieg auf diesem Gerät.
- **Statistik:** Ein Konto unter Rang 5 und eines ab Rang 5 testen. „Alle“ zählt auch Personen außerhalb der Bestenliste. Im Datumsfilter zählen nur Konten, die sich im Zeitraum registriert haben.

## Was noch von außen fehlt

- **Home Office Checker:** Das Abzeichen und sein Code sind vorhanden. Der Checker selbst gehört zu einem anderen Projekt. Dort fehlt noch neben „Regeln“ der Knopf, der nur erscheint, wenn ein Code eingetragen ist.
- **Events:** Der Tab wartet auf die Inhalte der Jahresübersicht. Kiosk-Saison-Events sind davon unabhängig.
- **Abschiedsmail:** Die neun Etappen stehen in `js/endspurt-config.js`. Eine Firebase-Liste mit nur den alten Platzhaltern wird automatisch durch diese Vorlage ersetzt. Eigene oder bewusst geleerte Admin-Listen bleiben erhalten.
- **Alte Permacodes:** Die in der Versionsgeschichte belegten Codes stehen im Admin-Editor vorausgefüllt. Bei alten Codes, von denen nur noch der Hash bekannt ist, bleibt der ursprüngliche Code gültig, auch wenn der Editor ihn nicht anzeigen kann. Admins können den Code ersetzen oder abschalten. Beim Instagram-Abzeichen schaltet beides auch die Selbstbestätigung ab.

## Bereitstellung

Für **GitHub Pages** reicht ein Push auf den dort veröffentlichten Branch. Social, Bestenliste, Kiosk-Katalog samt Verwaltung, die ABZ-Box und die PIN-Anmeldung nutzen die direkte Firebase-Verbindung. Der laufende Spielstand und die Kiosk-Käufe bleiben im jeweiligen Browser. Die Datenbankregeln müssen den Browserzugriff erlauben; für GitHub Pages werden keine Regeln geändert oder veröffentlicht. In beiden Modi zeigt die Box die anderen heute aktiven Personen an. Ohne Empfänger wird der Tagesversand nicht verbraucht.

### Optional: Version mit Kontoserver

Firebase Hosting liefert die App aus und leitet `/api/**` an die Cloud Function `nextLevelApi` weiter. Das ist derselbe Kontoserver wie bei `npm start`. Der Browser braucht keine zweite Adresse, und die PIN-Sitzung bleibt auch nach einem Neustart des Servers bis zu ihrem Ablauf gültig. Firebase Hosting reicht dafür den Cookie `__session` weiter. Lokal bleibt der vorhandene Cookie-Name erhalten.

1. Cloud Functions braucht den **Blaze-Tarif**. Die Person, die deployt, braucht Zugriff auf das Firebase-Projekt. Die Laufzeit-Identität der Funktion braucht Zugriff auf die Realtime Database und `iam.serviceAccounts.signBlob` zum Erstellen der Firebase-Login-Tokens (zum Beispiel über die Rolle „Service Account Token Creator“ auf dem signierenden Dienstkonto). Keine Schlüsseldatei in Git hochladen.
2. Frontend und Server müssen zum gleichen Firebase-Projekt gehören. Zuerst in einer Testumgebung prüfen. Den folgenden Befehl für das eigentliche Projekt erst ausführen, wenn die Datenbankregeln geprüft sind: `database` veröffentlicht die Regeln mit.

   ```text
   npx firebase-tools login
   npx firebase-tools deploy --project next-level-abz --only functions:nextLevelApi,hosting,database
   ```

3. Die App mit Kontoserver läuft dann unter `https://next-level-abz.web.app`. Die im Repo enthaltenen restriktiveren Regeln sind für diese Version gedacht. Nicht einfach für dieselbe Datenbank veröffentlichen, wenn der bisherige GitHub-Pages-Browserzugriff parallel weiterlaufen soll.

Zur Fehlersuche: `/api/me/firebase-token` liefert vor der PIN-Anmeldung `401` mit `SESSION`, danach JSON mit einem Firebase-Token. HTML oder `404` bedeutet, dass die Weiterleitung oder die Funktion fehlt. Für Live-Updates, Reaktionen und News-Verwaltung müssen die Firebase-Datenbankregeln zur Server-Version passen.
