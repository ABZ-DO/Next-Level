# Weiterarbeit an Next Level

Neu im Projekt? Die [Funktionsübersicht](KIOSK-PRUEFUNG.md) erklärt, was Azubis und Admins sehen und was man wo einstellen kann. Die [Architektur](ARCHITEKTUR.md) zeigt, wo die Daten landen.

## Lokal anfangen

1. Node.js ab Version 22 verwenden. Im Projektordner `npm ci` und dann `npm test` ausführen. Die Tests brauchen keine Zugangsdaten und schreiben nicht in die laufende Datenbank.
2. `npm start` starten und `http://127.0.0.1:8780` öffnen. Ohne Firebase-Admin-Zugang startet automatisch derselbe Browsermodus wie auf GitHub Pages; `?firebase=direct` erzwingt diesen Modus auch mit vorhandenem Zugang. Der Kiosk verwendet den Browser-Spielstand für Guthaben, Käufe und Avatar. Fehlt die Verbindung zum Firebase-Katalog, erscheint das mitgelieferte Standardsortiment. Die Browser-PIN und Firebase-Bonuscodes nutzen die vorhandenen Direkt-Pfade. Ein serverseitiges PIN-Konto mit zentralem Kontostand ist ein anderer Modus.
3. Für einen Test mit echten Anmeldungen eine **separate Firebase-Testumgebung** nehmen. Server (`GCLOUD_PROJECT`, `KIOSK_DATABASE_URL`), Browser-Konfiguration (`js/firebase-config.js`) und Datenbankregeln müssen auf dieselbe Umgebung zeigen. Der Server braucht Firebase-Admin-Zugang über Application Default Credentials. Wenn ein Dienstkontoschlüssel verwendet wird, liegt die Datei außerhalb des Projekts; `GOOGLE_APPLICATION_CREDENTIALS` verweist darauf. Ohne Schlüssel braucht die laufende Serveridentität die Berechtigung, Firebase-Token zu signieren.
4. HTML in `views/` bearbeiten. Danach `python tools/build-views.py` ausführen, damit die Änderungen im Browser ankommen. Bei Änderungen am Avatar-Katalog zusätzlich `npm run build:avatar`.

## Kurzer Durchlauf vor der Freigabe

- **Zwei Azubi-Konten:** Bei der Registrierung den Standard-Hautton erneut wählen und die PIN mit Enter bestätigen. „Starter“ kommt nach der Registrierung; „Gesicht zeigen“ erst, wenn im Kiosk ein kostenloses Standard-Teil gespeichert wird, das den Avatar tatsächlich ändert. Danach müssen Kopfzeile und Bestenliste den neuen Avatar zeigen. In den Einstellungen bleiben Avatar und gesperrtes Nickname-Feld sichtbar.
- **Bestenliste und Social:** Mit einem Konto zustimmen und wieder austreten. In einem zweiten Browser mit demselben Konto prüfen, ob der Stand für Undercover erhalten bleibt. Einen Fortschritt zweimal am selben Tag teilen; es ist ein Beitrag je Kategorie möglich. Kiosk-Teilen auf einem Gerät ausschalten, auf dem anderen kaufen und prüfen, dass kein Beitrag entsteht.
- **Kiosk und Admin:** Ein Saison-Event erstellen, einem Artikel zuordnen und den Artikel außerdem von einem Konto mit vorhandenem Kauf öffnen. Zwischen Admin- und Azubi-Ansicht wechseln; der Kiosk darf dadurch nicht dauerhaft freigeschaltet werden.
- **Belohnungen:** Unterschiedliche XP- und Kohle-Boosts testen. Einen Bonuscode mit bewusst ungleichen Beträgen einlösen. Eine ABZ-Box an ein heute aktives Konto ohne Bestenlisten-Teilnahme senden. Der Kontostand ist maßgeblich.
- **Endspurt und ABZeichen:** Mit „Endspurt“ öffnen. Eine Einladung zur Kenntnis nehmen, bei einer Pflichtaufgabe einmal abbrechen und dann bestätigen. Nach einem Neuladen muss der nächste offene Punkt erscheinen. Eine bearbeitete Kachel mit 750 XP testen. Bei einem Abzeichen-Einmalcode muss ein Wiederholungsversuch nach einem Verbindungsfehler dieselbe Buchung fortsetzen.
- **Statistik:** Ein Konto unter Rang 5 und eines ab Rang 5 testen. „Alle“ zählt auch Personen außerhalb der Bestenliste: im Kontomodus aus der Kontoliste, im Browsermodus aus den verfügbaren Firebase-Einträgen. Im Datumsfilter zählen nur bekannte Erstanmeldungen im Zeitraum.
- **Tages-Challenge und Streak:** Mit einem Azubi zwischen „Im ZAK“ und „Mobil“ umschalten. Eine Aufgabe, die an beiden Orten geht, bleibt gleich. Beim Zurückwechseln kommt die vorherige ZAK-Aufgabe wieder. Einen Test über mehrere Tage durchführen: Ein aktiver Tag oder ein abgeschlossener Daily darf keinen Eiswürfel kosten; erst eine echte Lücke darf einen verbrauchen.
- **Ranglisten:** Bei 21 Teilnehmern stehen auf Seite 1 das Podest und 17 weitere Plätze, auf Seite 2 beginnt Platz 21. Die öffentliche Liste zeigt keine Kohle. Bootcamp ist unabhängig von der Teilnahme; sichtbar ist es mit dem Bootcamp-ABZeichen oder als Admin. Zeiteingabe: `MM:SS` oder `H:MM:SS`, Tipps als Anzahl. Gespeichert wird unter `bootcampLeaderboard`.
- **Vitrine und News:** Ein freigeschaltetes geheimes Achievement anheften und in der Player-Card öffnen. Name, Rahmen und Häufigkeit dürfen sichtbar sein, die Beschreibung nicht. Die Häufigkeit zählt nur ausgewertete Profile; der letzte veröffentlichte Stand liegt in `config/rarity`. Ein Emoji pro Next-Level-Profil und News-Beitrag, erneut antippen entfernt es. Für Azubis gibt es keine separate E-Mail-Anmeldung. Im Kontomodus bestätigt der Server die PIN-Sitzung gegenüber Firebase. Auf GitHub Pages nutzt der Browser das gewählte Next-Level-Profil; die dort eingesetzten Regeln müssen das Schreiben unter `news/<Beitrag>/reactions/<Profilschlüssel>` im Browsermodus erlauben. Die strengeren Regeln im Repo sind für den Kontomodus gedacht.
- **News anpinnen:** Im Social-Tab eine News erstellen oder bearbeiten und „Nur oben im Newsfeed“ oder „Oben auf allen Seiten und im Newsfeed“ wählen. Es gibt nur einen Pin. Unter `news/_pinned` steht die Beitrags-ID; `global: true` zeigt die Nachricht zusätzlich unter der Hauptnavigation. Textänderungen erscheinen an beiden Stellen. „Nicht anpinnen“ oder Löschen entfernt den Hinweis. Der Boost über „Aktuelle XP“ ist davon getrennt und lässt sich in der Admin-Konsole im Bereich „Boost“ beenden.
- **Admin-Konsole:** Einen Standardbonus und einen manuellen Code erstellen, dann in der Historie blättern. Mit zwei Konten eine Benutzeraktion testen. „Erstanmeldung“ wird nur angezeigt, wenn dafür ein belegtes Datum vorhanden ist.

## Was noch von außen fehlt

- **Home Office Checker:** Das Abzeichen und sein Code sind vorhanden. Der Checker selbst gehört zu einem anderen Projekt. Dort fehlt noch neben „Regeln“ der Knopf, der nur erscheint, wenn ein Code eingetragen ist.
- **Events:** Der Tab wartet auf die Inhalte der Jahresübersicht. Kiosk-Saison-Events sind davon unabhängig.
- **Alte Permacodes:** Die in der Versionsgeschichte belegten Codes stehen im Admin-Editor vorausgefüllt. Bei alten Codes, von denen nur noch der Hash bekannt ist, bleibt der ursprüngliche Code gültig, auch wenn der Editor ihn nicht anzeigen kann. Admins können den Code ersetzen oder abschalten. Beim Instagram-Abzeichen schaltet beides auch die Selbstbestätigung ab.

## Bereitstellung

Für **GitHub Pages** reicht ein Push auf den dort veröffentlichten Branch. Social, Bestenliste, der lesende Kiosk-Katalog und die ABZ-Box nutzen die direkte Firebase-Verbindung. Der Spielstand samt Kiosk-Käufen, die Gutschriften der ABZ-Box, die Bestenlisten-Zustimmung und der Undercover-Zähler bleiben im jeweiligen Browser. Käufe werden nicht in PIN-Konten übernommen. Die Datenbankregeln müssen den bisherigen Browserzugriff erlauben; für GitHub Pages werden keine Regeln geändert oder veröffentlicht. In beiden Modi zeigt die Box die anderen heute aktiven Personen an. Ohne Empfänger wird der Tagesversand nicht verbraucht.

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
