# Arbeitsauftrag an Cursor: Avatar und Kiosk technisch umsetzen

> Grafik-Nachtrag: Eigene Zeichnungen und der 400×400-Baukasten sind durch Avataaars (DiceBear 11.2.0, lokal) ersetzt. „30 finale Zeichnungen fehlen“ ist kein Blocker. Die Zuordnung steht in `AVATAAARS-MAPPING.md`.

Lies dieses Dokument vollständig und implementiere es im vorhandenen Projekt. Produkt- und Designentscheidungen sind vorbereitet. Deine Aufgabe ist die technische Umsetzung, nicht ein neuer Entwurf. Die Dateien in `docs/avatar-kiosk/` gehören zum Auftrag.

## Arbeitsweise

1. Lies zuerst die geltenden Projektanweisungen. Untersuche Framework, Authentifizierung, Rollen, Navigation, Profil, Fortschritt, Kohle-Konto, Datenbank, API und Tests. Melde kurz, welche vorhandenen Module du verwendest.
2. Halte dich an den vorhandenen Stack. HTML/CSS/JavaScript bezeichnet die Weboberfläche; bei bestehendem TypeScript/React/Vue usw. nutze die vorhandene Architektur. Führe für dieses Feature kein neues Frontend-Framework ein.
3. Implementiere eigenständig in nachvollziehbaren Schritten. Frag nur nach echten Blockern, z. B. widersprüchlicher Rangberechnung. Prüfe davor den Code. Frage nicht erneut nach bereits festgelegten Farben, Kategorien oder Texten.
4. Verändere keine fremden uncommitteten Änderungen. Keine zerstörerischen Datenmigrationen, Produktionsdeployments oder Veröffentlichung ohne Auftrag. Implementierung, lokale Migrationen und Tests gehören zum Auftrag.
5. Berichte zwischendurch knapp über Erkenntnisse und offene Probleme. Beende die Arbeit nicht bei einem Plan oder Gerüst. Schließe alle im Projekt ausführbaren Schritte ab.
6. Verwende `DESIGN-UND-ASSETS.md` und `kiosk-vorschau.html` als Designvertrag. Die HTML-Demo ist keine Produktionsarchitektur. Ihre lokalen Demo-Daten und Platzhalterrollen dürfen nicht als Sicherheitsmodell übernommen werden.
7. Zeichne keine vermeintlich finalen Avatarillustrationen als Ersatz für fehlende Assets. Nutze das technische Muster nur eindeutig als Entwicklungsplatzhalter. Implementiere die komplette Asset-Schnittstelle und liste exakt, welche finalen Dateien fehlen. Fehlende Grafiken blockieren keinen anderen technischen Schritt, aber die visuelle Produktionsabnahme.

## A. Abgrenzung und feste Regeln

- Eigene 2D-SVG-Avatare mit Kopf und Torso; kein Nutzer-Profilbild-Upload mehr.
- Neuer Haupttab **Kiosk**. Text: **„Gib Kohle für Cosmetics aus und gestalte deinen Avatar.“**
- Profil-Einstellung **„Profilbild“** in **„Avatar“** ändern. Daneben exakt: **„Deinen Avatar kannst du personalisieren, sobald du den Kiosk freigeschaltet hast!“** Nach Freischaltung zusätzlich Button „Avatar gestalten“ anbieten.
- Begriffe „Rang“ und „Level“ in der Anfrage bezeichnen vorläufig denselben Fortschrittsschritt 7. Prüfe das Datenmodell. Wenn es getrennte Systeme sind und der Rang „Stempel-Profi“ nicht eindeutig zuordenbar ist, frage gezielt nach; niemals beide Werte willkürlich mischen.
- Freischaltung ab Prestige 0 Rang 7. Höheres Prestige behält Zugang. Lege ein dauerhaftes `kioskUnlockedAt` an. Ein Prestige-Reset darf den Kiosk nicht wieder sperren.
- Einmaliges Popup beim erstmaligen Erreichen: Titel **„YEAHH! Kiosk freigeschaltet! 🎉“**, Text **„Ab jetzt kannst du Kohle für Cosmetics ausgeben und deinen Avatar gestalten.“**, Buttons **„Alles klar!“** und **„Zum Shop“**. Beide bestätigen die Meldung; „Zum Shop“ navigiert zusätzlich in den Kiosk.
- Vorher Schloss im Tab. Öffnen zeigt eine zugängliche Sperransicht mit **„Ab Rang 7: Stempel-Profi“**, aktuellem Fortschritt und ohne aktive Kauf-/Editoraktionen. Kein lediglich optisch ausgegrauter kaufbarer Shop.
- Basismerkmale sind ab Kontoerstellung im Besitz. Personalisierung über den Kiosk ist bis Freischaltung gesperrt. Kein Bezahlen für natürliche Hauttöne/Körperformen.
- Nach Freischaltung kein neuer Sperrzustand durch später geänderte Rangnamen. Für ältere berechtigte Konten einmalig Freischaltung backfillen, Meldung bis Bestätigung pending halten.

## B. Oberfläche und Zustände

Exakte Kategorien: Haut, Körper, Gesicht, Frisuren, Bärte, Kopfbedeckung, Oberteil, Accessoires, Hintergrund. Kein „Alle“. Initial Haut → Hautton. Unterfilter und Paletten stehen im Designbrief.

Links Desktop-Avatar mit sichtbarem Torso und Label „Dein Avatar“. Rechts Karten. Kontostand im Kopfbereich; Adminzahnrad nur bei echter Adminrolle. Responsive Maße und Farben gemäß Designbrief, in das bestehende Designsystem eingebunden.

Trenne strikt:

- `savedAvatar`: serverseitig gespeicherter Profilavatar.
- `draftAvatar`: Anprobe einschließlich noch nicht besessener Artikel.
- `ownedCosmeticIds`: serverseitig belegter Besitz; geschützte Basiseinträge gelten als kostenlos vorhanden.

Kartenaktion „Anprobieren“ ändert nur den Draft. Nicht automatisch kaufen oder speichern. Bei mehreren probierten Artikeln zeigt die Vorschau alle offenen Käufe. Aktionen: „Zurücksetzen“ stellt `savedAvatar` wieder her, „Avatar speichern“ wird nur bei ausschließlich besessenen, kompatiblen Teilen aktiv. Offene Artikel einzeln über „Kaufen“ bestätigen; kein stiller Sammelkauf. Nach Kauf ist das Teil im Besitz, aber erst „Avatar speichern“ aktualisiert das Profil. Aktionszustände müssen diesen Unterschied sichtbar machen.

Kaufdialog: Name, Vorschau, aktueller Preis, Kontostand vorher/nachher, „Für … Kohle kaufen“, „Abbrechen“. Bei zu wenig Kohle Meldung und gesperrte Bestätigung. Erfolgreicher Kauf aktualisiert Besitz und Saldo aus der Serverantwort. Netzwerkfehler verändern kein lokales Guthaben endgültig. Während Requests Buttons gegen Doppelklick sperren; Server trotzdem idempotent implementieren.

Ein Schalter **„Mein Besitz“** schränkt innerhalb der gewählten Kategorie auf eigene Artikel ein. Das ist kein zusätzlicher Kategorienfilter „Alle“. Im Besitz befindliche saisonal ausgeblendete Artikel bleiben dort verfügbar. Standardkatalog zeigt nur aktive Angebote sowie Basisartikel.

Lade-, Leer-, Fehler- und Retryzustände vorsehen. Dialoge mit Fokusmanagement, Escape, Rückkehr zum Auslöser. Native Buttons, beschriftete Inputs, Tastaturbedienung und Screenreader-Status für Käufe. `prefers-reduced-motion` respektieren. Bei ungültigem SVG/Asset fallback auf sicheren Basisavatar; nicht die ganze Seite abstürzen lassen.

## C. Grafik- und Renderingvertrag

Implementiere eine zentrale `AvatarRenderer`-Komponente und ein versioniertes Assetmanifest. Renderer wird im Kiosk, Profil, in Listen und sonstigen Avatarstellen wiederverwendet. Kein Zufallsavatar bei jedem Seitenaufruf.

Verwende den 400×400-Vertrag, Ankerpunkte, Farbtokens und Z-Reihenfolge aus dem Designbrief. Kleine Avatare und große Editorvorschau stammen aus derselben Konfiguration. Profilbilder dürfen kreisförmig zugeschnitten werden; die Shopvorschau zeigt den Torso.

Beispiel für einen Geometrieeintrag im Assetmanifest:

```json
{
  "id": "hair-long",
  "version": 1,
  "slot": "hairStyle",
  "layers": [
    { "asset": "avatar/v1/hair/long.back.svg", "z": 20 },
    { "asset": "avatar/v1/hair/long.front.svg", "z": 90 }
  ],
  "colorChannels": ["hair"],
  "headwearMode": "hide-front-when-hat"
}
```

Artikel-ID, Asset-ID und SVG-Dateipfad sind verschiedene Dinge. Preis/Angebot sind Katalogdaten; Formen/Farben und Kompatibilität gehören zum Renderer. Farbeinträge besitzen einen kontrollierten Hexwert und benötigen keine SVG-Datei. Ein Artikel für ein Oberteil besitzt eine Asset-Zuordnung für jede Körperform.

Konfigurationsslots verbindlich: `skinColor`, `bodyShape`, `eyeColor`, `expression`, `hairStyle`, `hairColor`, `beardStyle`, `beardColor`, `headwearStyle`, `headwearColor`, `topStyle`, `topColor`, `glasses`, `earrings`, `piercing`, `backgroundColor`, `backgroundPattern`.

In der gespeicherten Konfiguration stehen freigegebene Katalog-IDs, keine beliebigen SVG-Pfade, HTML-Fragmente oder ungeprüften Farbstrings. Zusätzlich `schemaVersion` und `assetVersion`. Basiswerte sind deterministisch. Ausgeblendete Haare/Accessoires bleiben konfiguriert; Rendering bestimmt nur Sichtbarkeit.

Nur vertrauenswürdige, im Build validierte SVGs inline rendern. Asset-Validierung entfernt/verwirft Skripte, Eventattribute, `foreignObject`, externe Ressourcen und unerlaubte URLs. Prefixe IDs für Masken/Clips/Verläufe pro Avatarinstanz, sodass Vorschaukarten sich nicht gegenseitig beeinflussen. Kein ungeprüftes Admin-SVG via `innerHTML`.

Admin-Iconänderung: Auswahl aus vorhandenen sicheren Vorschaubildern oder administrativer PNG/WebP-Upload über bestehende Medienverwaltung mit Dateityp-/Größenprüfung. Dies ist unabhängig vom abgeschafften Nutzer-Profilfoto-Upload. Der Katalogeditor ist kein Grafikzeichenprogramm; neue Formen kommen als geprüfte Assets in den Renderer.

## D. Datenmodell, an den vorhandenen Stack anzupassen

`cosmetics`:

- `id`, `category`, `slot`, `name` (1–40 Zeichen), `description` (max. 100), `previewAssetId` (optional), `renderSpecId`.
- `basePrice` als nichtnegative ganze Zahl, `isVisible`, `isCore`, `version`, Zeitstempel.
- `isCore=true` erzwingt kostenlos und dauerhaft verfügbar; keine Preis- oder Sichtbarkeitsänderung zu Lasten der Basismerkmale.
- ID und Slot nach Veröffentlichung stabil halten. Bestehende besessene Artikel nicht hart löschen; archivieren.

`cosmetic_discounts`:

- `cosmeticId` eindeutig (für MVP ein Rabatt pro Artikel), `percent` ganzzahlig 1–100, `permanent`, `startsAt`, `endsAt`, `version`.
- Rabatt entfernen ist explizite Aktion. `permanent=true` gilt ab Speicherung bis Entfernung; dann Datumsfelder leer.
- Zeitlich begrenzt: beide UTC-Zeitpunkte erforderlich, `endsAt > startsAt`.

`user_cosmetics`:

- `userId`, `cosmeticId`, `acquiredAt`, optional `purchaseId`; Unique `(userId, cosmeticId)`.
- Basisbesitz darf beim Lesen abgeleitet werden, wenn das bestehende Modell das besser unterstützt. Er muss überall gleich gelten.

`user_avatar`:

- `userId`, `schemaVersion`, `assetVersion`, Konfiguration aus Slots, `version`, `updatedAt`.
- Optimistische Versionsprüfung verhindert stilles Überschreiben durch einen zweiten Tab.

Bestehendes Konto-/Ledger-Modell wiederverwenden. Zusätzliche Kaufdaten enthalten: Nutzer, Artikel, verbindlichen Endpreis, Währung „Kohle“, Idempotency-Key, Zeitpunkt und Preisversion. Saldoänderung und Kauf bilden eine Transaktion.

Fortschritt enthält dauerhaft `kioskUnlockedAt` und `kioskUnlockAcknowledgedAt` oder gleichwertige bestehende Felder. Einmaligkeit ist accountweit, nicht nur in `localStorage`.

## E. Rabattlogik

Für dieses Konzept ist die **Shop-Zeitzone Europe/Berlin** festgelegt. Adminfeld ausdrücklich damit beschriften. Datumsfelder verwenden nicht stillschweigend die Gerätezeitzone. Speicherung UTC, Ausgabe in Europe/Berlin. Bei nicht existierenden bzw. doppeldeutigen Zeiten zur Sommer-/Winterzeit eine eindeutige Eingabe verlangen bzw. den Offset explizit wählen lassen. Vorhandene etablierte Zeitzonenbibliothek nutzen.

```js
function discountIsActive(discount, nowMs) {
  if (!discount) return false;
  if (discount.permanent) return true;
  return Date.parse(discount.startsAt) <= nowMs
    && nowMs < Date.parse(discount.endsAt);
}

function finalPrice(basePrice, activePercent = 0) {
  // Inputs zuvor validieren; als Ganzzahlen behandeln.
  return Math.floor((basePrice * (100 - activePercent) + 50) / 100);
}
```

Rabatt gilt einschließlich Start, ausschließlich Ende. Auf ganze Kohle kaufmännisch runden. Maximalen Artikelpreis innerhalb des sicheren Ganzzahlbereichs des verwendeten Stacks begrenzen. 100% ergibt 0; Anspruch/Erwerb trotzdem sauber speichern. Ein kostenloser Basisartikel bekommt kein künstliches Sale-Badge.

Nur aktiver Rabatt: ursprünglicher Preis durchgestrichen, Endpreis, Badge „−20 %“. Geplante/abgelaufene Rabatte nur im Admin anzeigen. Zeitlich begrenzt zusätzlich Endzeit, dauerhaft „Dauerhaft reduziert“. Der Server entscheidet über Aktivität und Preis; Serverzeit mit Antworten liefern. Client aktualisiert beim nächsten Grenzzeitpunkt und beim Wiederaktivieren des Tabs. Ein Cronjob darf fürs korrekte Ende nicht notwendig sein.

Ändert sich Preis/Rabatt zwischen Kaufdialog und Kauf, Server antwortet mit `PRICE_CHANGED` und aktuellem Angebot. Dialog aktualisieren und neu bestätigen lassen; nicht unbemerkt mehr abbuchen.

## F. API-Verträge und Autorisierung

Routebezeichnungen bei Bedarf an die App anpassen, Verhalten beibehalten:

| Aktion | Vertrag |
| --- | --- |
| Katalog laden | `GET /api/kiosk/catalog`: aktive Artikel, eigene Artikel getrennt erreichbar, Serverzeit, Freischaltung |
| Besitz laden | `GET /api/me/cosmetics`: eigene IDs und Basisansprüche |
| Kauf | `POST /api/kiosk/purchases`: `cosmeticId`, `expectedPrice`, `catalogVersion`, `idempotencyKey` |
| Avatar lesen/speichern | `GET/PUT /api/me/avatar`; PUT mit Konfiguration und erwarteter Version |
| Popup bestätigen | `POST /api/me/kiosk-unlock/acknowledge`, idempotent |
| Adminliste | `GET /api/admin/cosmetics`, inklusive ausgeblendeter Artikel und Rabattstatus |
| Admin bearbeiten | `PATCH /api/admin/cosmetics/:id`, Rollenprüfung und erwartete Version |
| Rabatt setzen/entfernen | `PUT/DELETE /api/admin/cosmetics/:id/discount`, Rollenprüfung |

Jede Anfrage bestimmt Nutzer und Rolle aus der echten authentifizierten Session. Keine vom Client übermittelte `isAdmin`-Flagge oder Nutzer-ID als Autorisierungsnachweis. Ausgeblendetes Zahnrad reicht nicht. Rechteprüfung, Eingabeprüfung und bestehende CSRF-/Sessionkonventionen serverseitig anwenden.

Kauf innerhalb einer DB-Transaktion:

1. Session und Freischaltung prüfen; wiederholten Idempotency-Key mit identischem Request auf bestehendes Ergebnis auflösen.
2. Katalog-/Rabattdaten und Wallet für konsistente Prüfung sperren oder gleichwertige atomare Mechanik verwenden.
3. Sichtbarkeit, Existenz, Besitz, Serverpreis und erwartete Preisversion prüfen. Ein ausgeblendeter, noch nicht besessener Artikel ist nicht kaufbar.
4. Ausreichendes Guthaben atomar prüfen und abbuchen; Ledger und Besitz schreiben. Unique-Constraint gegen Doppelbesitz.
5. Commit; aktuellen Saldo, Kaufbeleg und Besitz zurückgeben. Fehler → Rollback.

Gleichzeitige Käufe verschiedener Artikel dürfen kein negatives Guthaben erzeugen. Wiederholte Anfragen dürfen nicht mehrfach abbuchen. Bereits besessene Artikel liefern „Bereits in deinem Besitz“ ohne Abbuchung. Idempotency-Key ist nutzerbezogen; Wiederverwendung mit anderem Payload ablehnen.

Avatar-Speichern prüft Freischaltung, jeden Slot, tatsächlichen Besitz, Renderkompatibilität und Schema-/Asset-Version serverseitig. Unbekannte oder nicht besessene IDs zurückweisen. Ein vorhandener saisonaler Artikel bleibt anlegbar, obwohl `isVisible=false`.

Falls das Projekt bisher kein Backend besitzt, baue die Oberfläche gegen einen klaren Servicevertrag und kennzeichne einen etwaigen Mock ausdrücklich als Entwicklung. Behaupte keine echte Absicherung mit Browserdaten. Benenne dann konkret die fehlende Serverinfrastruktur und implementiere den im Projekt ausführbaren Teil vollständig.

## G. Administration

Adminzahnrad neben Kontostand. Übersicht aller Artikel mit Suche, Kategorie, Sichtbarkeitsstatus, Basispreis und Rabattstatus (geplant/aktiv/abgelaufen/dauerhaft). Bearbeitungsformular für Name, Beschreibung, Icon/Vorschau, Preis und Toggle „Im Kiosk anzeigen“.

Rabattbereich: Prozent, „Dauerhaft“, ansonsten „Von“ und „Bis“ mit Datum/Uhrzeit in Europe/Berlin. Zeige den berechneten Endpreis vor dem Speichern. Validierungsfehler unmittelbar am Feld und zusätzlich serverseitig. Ein aktiver Rabatt kann entfernt werden. Bei konkurrierender Änderung Konflikt anzeigen, nicht still überschreiben.

Geschützte Basisartikel: Name/Beschreibung/Vorschau dürfen aktualisiert werden, aber kein bezahlter oder versteckter natürlicher Hautton. Preis/Sichtbarkeit im Formular mit erklärendem Hinweis sperren und serverseitig durchsetzen. Änderungen auditieren mit Admin-ID, Zeitpunkt und vorher/nachher.

## H. Bestehende Profile umstellen

Alle aktuellen Avatar-Verbraucher und Foto-Upload-Einstiege finden. Neues Feld/Rendering additiv einführen. Bestehenden Konten einen stabilen Basisavatar zuweisen, ohne Fotos automatisch in gezeichnete Gesichter umzuwandeln. Alte Fotodateien nicht als Nebenwirkung löschen. Upload-Route für normale Nutzer stilllegen bzw. entkoppeln; generische Admin-Medienverwaltung erhalten.

Migrationen wiederholbar und nach Projektstandard ausführen. Eingesetzte Versionen im Lockfile fixieren. Produktionscode darf keine Abhängigkeit von der mitgelieferten HTML-Demodatei haben.

## I. Abnahme – verbindliche Prüffälle

- Prestige 0/Rang 6: Schloss, Sperrseite; direkte Kauf-/Speicher-API ebenfalls gesperrt.
- Prestige 0/Rang 7: Freischaltung und Popup; beide Buttons funktionieren; nach Bestätigung kein erneutes Popup bei Reload/anderem Gerät.
- Prestige 1/Rang 1 bzw. Prestige-Reset nach Freischaltung: Kiosk bleibt offen.
- Einstieg Haut, Reihenfolge exakt, keine „Alle“-Kategorie. Alle natürlichen Hauttöne kostenlos vorhanden.
- Anprobe verändert weder Konto noch gespeicherten Avatar. Zurücksetzen stellt den gespeicherten Zustand her.
- Kaufen: Erfolg, unzureichende Kohle, Doppelklick, Timeout+Retry, parallele Käufe, bereits besessen, Preisänderung.
- Ungekaufte Artikel lassen sich nicht durch manipulierten PUT anlegen; Client kann Kontostand nicht festlegen.
- Zeitrabatt eine Millisekunde vor Start, genau am Start, kurz vor Ende, genau am Ende; dauerhaft; 100%; ungültige Daten; Zeitzonenwechsel/Sommerzeit.
- Adminänderungen nur für Admin, auch bei direktem API-Aufruf. Normale Nutzer sehen kein Zahnrad.
- Versteckter Artikel nicht neu kaufbar; im eigenen Besitz weiter anlegbar.
- Natürlicher Hautton kann auch mit direktem Admin-Request nicht kostenpflichtig oder unsichtbar werden.
- Alle Körper/Oberteil-Kombinationen passen, Hijab verdeckt Haare, nach Abnehmen bleibt Frisur erhalten.
- Brille, Ohrringe und Piercing unabhängig kombinierbar; Augen-/Haar-/Bart-/Kopfbedeckungsfarbe unabhängig.
- Keine kollidierenden SVG-IDs bei vielen Vorschauen; fehlendes Asset hat Fallback.
- Profil und Kiosk zeigen nach Speichern denselben Avatar; zweiter Tab erzeugt bei alten Versionen einen Konflikt.
- Desktop 1440px, Tablet 768px, Mobil 390px/320px: kein Seitenüberlauf; Tastatur, Fokus, Dialoge und reduzierte Bewegung funktionieren.
- Bestehende Tests/Build/Lint bestehen. Neue Tests auf Kauftransaktionen, Zugriff, Rabatte und Freischaltung fokussieren.

## J. Abschlussbericht

Nenne konkret: implementierte Funktionen, geänderte Module, Migrationen, ausgeführte Tests und deren Ergebnis. Trenne technische Fertigstellung von fehlender finaler Illustration. Gib für fehlende Assets eine Dateiliste aus dem Designbrief aus, statt allgemein „Design fehlt“ zu schreiben. Keine erfundenen Testläufe oder Produktionsfreigaben. Beende erst, wenn alle ohne fehlende externe Informationen ausführbaren Schritte erledigt sind.
