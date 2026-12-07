# Verbindlicher Design- und Grafikbrief

> Abgelöst für die Grafik: Der Kiosk zeichnet Avataaars über DiceBear 11.2.0, lokal in der Anwendung. Die Abschnitte zur eigenen 400×400-Produktion und zu den fehlenden SVG-Dateien gelten nicht mehr. Verbindlich für Varianten und Lücken ist `AVATAAARS-MAPPING.md`. Shop, Konten, Käufe, Rabatte und Administration bleiben.

## 1. Gestaltungsrichtung

Freundlich, erwachsen und spielerisch. Runde, klar erkennbare 2D-Porträts; Kopf und Torso bleiben sichtbar. Flächige Farben, sparsame Schatten, einheitliche dunkle Kontur. Keine fotorealistischen Gesichter, keine 3D-Pipeline. Die eigene Illustration erhält einen eigenen Stil und Namen; „Bitmoji“ dient hier nur als Vergleich für die Personalisierung.

Die HTML-Referenz ist für Aufbau und Verhalten verbindlich. Die einfachen Avatarformen darin sind austauschbare technische Muster, nicht das finale Qualitätsziel.

## 2. Oberfläche

| Token | Wert |
| --- | --- |
| Seitenfläche | `#F6F5F1` |
| Karten | `#FFFFFF` |
| Haupttext | `#232326` |
| Sekundärtext | `#64646F` |
| Akzent | `#6851D8` |
| Akzentfläche | `#EEE9FF` |
| Kohlefläche | `#F8E8B4` |
| Erfolg | `#24634A` auf `#E4F3EA` |
| Rabatt | `#A32E39` auf `#FFE7E8` |
| Rahmen | `#DEDEE5` |
| Kartenradius | `20px` |
| Buttonradius | `12px` |
| Schriften | Systemschrift; keine externe Schrift nötig |
| Abstände | Raster `4, 8, 12, 16, 24, 32, 48px` |

Bestehendes App-Design hat Vorrang bei Schrift und globalen Farben. Struktur, Zustände und Reihenfolge bleiben erhalten. Hauptaktionen haben ausgefüllte Akzentflächen, Nebenaktionen neutrale Rahmen. Fokus gut sichtbar mit 3px Akzentkontur. Ziele mindestens 44×44px. Zustände immer mit Text, nicht nur mit Farbe auszeichnen.

Desktop ab 1024px: maximal 1280px Gesamtbreite, links ca. 320px Avatarvorschau, rechts Kategorien und drei Karten pro Reihe. Tablet: zwei Karten pro Reihe. Mobil unter 640px: Vorschau oben, kompakter Avatar, horizontal scrollbare Kategorien, zwei Karten soweit jede mindestens 150px breit bleibt, sonst eine. Kein horizontaler Seitenüberlauf.

Karte: Vorschau auf farbiger Fläche → Status/Rabatt → Name → kurze Beschreibung → Preis → Aktion. Vorschau zeigt den Artikel auf dem aktuellen Avatar; Hautfarben dürfen zusätzlich einen Farbfächer zeigen. Auswahl wird mit „Anprobe“ bezeichnet; Besitz mit „In deinem Besitz“; tatsächliche Auswahl mit „Angelegt“.

## 3. Kategorien in exakt dieser Reihenfolge

| Kategorie | Unterfilter in dieser Reihenfolge | Kostenlose Basis | Bezahlte Extras |
| --- | --- | --- | --- |
| Haut | Hautton | vollständige natürliche Palette, mindestens die 10 definierten Töne | Blau, Grün, später Fantasiefarben |
| Körper | Körperform | gerade, schmal, breit | zunächst keine |
| Gesicht | Augenfarbe, Gesichtsausdruck | Braun, Dunkelbraun, Blau, Grün, Grau; freundlich, neutral, lächelnd | z. B. Sternenaugen als besondere Augenform später |
| Frisuren | Frisur, Haarfarbe | kahl, kurz, Bob, lang, Locken; natürliche Haarfarben | zusätzliche aufwendige Styles und Fantasiefarben |
| Bärte | Bartform, Bartfarbe | kein Bart, Stoppeln, Schnurrbart, Vollbart; natürliche Bartfarben | besondere Formen/Farben |
| Kopfbedeckung | Art, Farbe | ohne, schlichter Hijab und neutrale Grundfarben | Kappe, Mütze, saisonale Designs |
| Oberteil | Oberteil, Farbe | T-Shirt mit neutralen Grundfarben | Hoodie, Collegejacke, saisonale Designs |
| Accessoires | Brille, Ohrringe, Piercing | jeweils ohne, schlichte Brille | runde Brille, kleine Hoops, Nasenring |
| Hintergrund | Farbe, Muster | sechs einfarbige Hintergründe | Konfetti, Sternenmuster |

Kein „Alle“-Filter. Erster Besuch öffnet **Haut → Hautton**. Farbwahl bleibt unabhängig von der Form. Accessoires haben drei getrennte Slots; eine Brille darf mit Ohrringen und einem Nasenring kombiniert werden. „Ohne“ kostet immer null und kann nie entfernt werden.

Die großzügige kostenlose Grundausstattung ist eine Produktentscheidung dieses Konzepts. Insbesondere Körperform und natürliche Hauttöne werden nicht monetarisiert. Bereits vor Shopfreischaltung besitzt der Nutzer die Basismerkmale; der Editor wird erst nach Freischaltung zugänglich. Ein initialer Avatar entsteht bei Registrierung aus kostenlosen Merkmalen. Falls schon ein Onboarding existiert, kann dort die natürliche Hautfarbe kostenlos gewählt werden.

## 4. SVG-Vertrag für alle Illustrationen

**Zeichenfläche:** 400×400. Jedes exportierte Teil behält `viewBox="0 0 400 400"`, auch ein kleiner Ohrring. Transparenter Hintergrund, außer bei der Hintergrundebene. Kein automatischer Zuschnitt auf den sichtbaren Pfad. Keine externen Bilder, Schriften, Skripte oder verlinkten Ressourcen.

**Ankerpunkte:** Gesicht mittig bei x=200; Oberkopf y=66; Augenlinie y=160; linke/rechte Iris x=169/231; Nase x=200/y=187; Mundlinie y=211; Kinn y=242; Hals zwischen y=232 und 279; Schulterlinie y≈287; Oberkörper endet y=400. Kopf und Gesicht bleiben bei allen Körperformen unverändert. Konturen 4px mit runden Enden/Verbindungen. Die genauen Gesichtsformen der finalen Illustration dürfen künstlerisch variieren, aber alle Bausteine müssen dann gemeinsam aktualisiert werden.

| Zeichenreihenfolge hinten → vorne | Inhalt |
| --- | --- |
| 10 | Hintergrundfarbe und Muster |
| 20 | Haare hinten |
| 30 | Kopfbedeckung hinten |
| 40 | Torso und Hals |
| 50 | Oberteil, passend zum Körper |
| 60 | Kopf und Ohren |
| 70 | Augenweiß, Iris, Pupillen, Brauen, Nase, Mund |
| 80 | Bart |
| 90 | Haare vorne |
| 100 | Kopfbedeckung vorne |
| 110 | Brille, Ohrringe, Nasenring |

Ein Artikel darf mehrere Zeichenebenen liefern, z. B. langes Haar vorn/hinten. Die Layers werden global nach obiger Reihenfolge zusammengesetzt, nicht einfach pro Artikel hintereinander.

**Farben:** Illustrator liefert klare Gruppen für `skin`, `hair`, `beard`, `iris`, `headwear`, `top`, `accessory`, `background`. In der technischen SVG kennzeichnen `data-color="skin"` usw. die einzufärbenden Formen. Cursor übernimmt diese Marker beim Build in kontrollierte SVG-Komponenten. Ein zweiter Schattenpfad darf mit Schwarz und `opacity="0.12"` über der Grundfarbe liegen. Keine globale Ersetzung aller Hexwerte: Zähne, Augenweiß und Konturen müssen unverändert bleiben.

Farben funktionieren bei Inline-SVG über definierte Attribute oder CSS-Variablen. Ein SVG, das nur über `<img src>` eingebunden ist, erbt die Farbvariablen der Seite nicht automatisch. Für diesen Editor werden geprüfte lokale SVG-Komponenten verwendet.

**Körper/Kleidung:** Drei Körperformen (`straight`, `slim`, `broad`), jeweils dasselbe Gesicht und derselbe Halsansatz. Jedes Oberteil benötigt drei passende Zeichnungen. Nicht einfach den ganzen Avatar horizontal strecken: Das würde Gesicht und Haare verzerren.

**Kopfbedeckung:** Hijab blendet Haarvorder- und Haarrückseite aus. Die konfigurierte Frisur bleibt gespeichert und erscheint nach Abnehmen wieder. Kappe/Mütze verwenden nur kompatible Haarvarianten. Fehlt bei einer Frisur die Hat-Variante, wird der Haarvorderteil vorübergehend ausgeblendet; keine kostenpflichtige neue Frisur automatisch setzen. Ohrringe unter langem Haar/Hijab können visuell verdeckt sein; Auswahl bleibt gespeichert. Bei Hi­jab/Kragen die Überlappung am Hals gemeinsam prüfen.

**Gesicht:** Irisfarbe nur auf die Iris anwenden. Gesichtsausdrücke dürfen Augen-/Brauen-/Mundformen verändern; verdeckte Iris bleibt konfiguriert. Keine automatische Kopplung von Haut, Haarfarbe oder Bartfarbe.

## 5. Konkrete Arbeitsschritte im Grafikprogramm

1. Importiere `avatar-master.svg`. Erstelle eine Master-Zeichenfläche 400×400 und Hilfslinien für die Ankerpunkte. Diese Hilfslinien nicht exportieren.
2. Zeichne einen hochwertigen Basisavatar über den technischen Formen. Zeige Kopf, Hals, Ohren und ein schlichtes T-Shirt. Prüfe ihn als Quadrat und Kreis bei 32, 48, 96 und 400px.
3. Erstelle getrennte Komponenten/Gruppen gemäß Layer-Tabelle. Kopiere die Master-Zeichenfläche pro Variante, damit alle Teile exakt am selben Platz bleiben.
4. Zeichne zuerst kurz/Bob/lang/Locken, drei Ausdrücke, vier Bartzustände und das T-Shirt. Alle Teile zunächst neutral einfärben; Farben kommen aus Tokens.
5. Lege schmale und breite Torsoformen an. Zeichne die Oberteile jeweils passend. Gesicht und Haarpositionen unverändert lassen.
6. Zeichne Hijab, Kappe und Mütze mit den definierten Abdeckungsregeln. Teste mit jeder Frisur. Liefere Haar-Hat-Varianten, wenn Haare sichtbar bleiben sollen.
7. Zeichne Brille, Hoops und Nasenring auf derselben Zeichenfläche. Nichts einzeln zentrieren oder auf Objektgröße exportieren.
8. Exportiere pro Asset die gesamte transparente 400×400-Zeichenfläche als SVG. Dafür nur die betreffende Ebene sichtbar lassen; Hilfslinien, andere Körperteile und Hintergrund ausblenden. Bei Hintergrund-Assets bleibt natürlich deren Hintergrund sichtbar. Nicht den kompletten zusammengesetzten Avatar als einzelne Frisur exportieren. Benenne nach untenstehendem Schema. Speichere die editierbare Quelldatei separat.
9. Übergib SVGs, Kontaktbogen mit allen Varianten und die Liste der Farbgruppen. Cursor übernimmt Normalisierung, Prefixing der SVG-IDs und Manifest-Anbindung.
10. Prüfe Kontaktbogen und Kombinationsmatrix gemeinsam: alle natürlichen Hauttöne, alle Körper×Oberteil-Paare, alle Haar×Kopfbedeckung-Paare, Bart×Ausdruck, Accessoires bei kleinen Profilbildern.

**Wenn du nicht zeichnen möchtest:** Beauftrage genau diesen Basissatz oder starte ausdrücklich mit Avataaars. Ein anderes Kit muss zuerst auf seine tatsächlichen Komponenten geprüft werden; die hier definierten Koordinaten gelten für den eigenen Baukasten, nicht automatisch für heruntergeladene Fremdassets. Cursor soll keine Fremdgrafiken blind in diese Geometrie legen.

## 6. Dateinamen und Produktionsumfang

```text
avatar/v1/body/straight.svg
avatar/v1/body/slim.svg
avatar/v1/body/broad.svg
avatar/v1/head/base.svg
avatar/v1/face/friendly.svg
avatar/v1/face/neutral.svg
avatar/v1/face/smile.svg
avatar/v1/hair/short.front.svg
avatar/v1/hair/bob.front.svg
avatar/v1/hair/bob.back.svg
avatar/v1/hair/long.front.svg
avatar/v1/hair/long.back.svg
avatar/v1/hair/curls.front.svg
avatar/v1/beard/stubble.svg
avatar/v1/beard/moustache.svg
avatar/v1/beard/full.svg
avatar/v1/headwear/hijab.front.svg
avatar/v1/headwear/hijab.back.svg
avatar/v1/headwear/cap.front.svg
avatar/v1/headwear/beanie.front.svg
avatar/v1/top/tee.straight.svg
avatar/v1/top/tee.slim.svg
avatar/v1/top/tee.broad.svg
avatar/v1/top/hoodie.straight.svg
avatar/v1/top/hoodie.slim.svg
avatar/v1/top/hoodie.broad.svg
avatar/v1/accessory/glasses.basic.svg
avatar/v1/accessory/earrings.hoops.svg
avatar/v1/accessory/piercing.ring.svg
avatar/v1/background/confetti.svg
```

„Keine Haare“, „kein Bart“ und „ohne Kopfbedeckung/Accessoire“ brauchen keine SVG-Datei. Einfarbige Hintergründe und Farbpaletten sind Daten, keine separaten Illustrationen. Die oben aufgezählten 29 Dateien bilden den ersten finalen Grafiksatz; weitere Shopartikel erst veröffentlichen, wenn ihre Dateien vorhanden und geprüft sind. Dies sind **zu produzierende Assets**, keine Behauptung, dass sie bereits im Paket enthalten sind.

Natürliche Hautpalette, unverkäuflich: `#F6DDC8`, `#EFC7A5`, `#DFAD85`, `#CF956B`, `#BB7E55`, `#A66B47`, `#8D5539`, `#73442F`, `#583426`, `#3E281F`. Namen in der UI: „Hautton 01“ bis „Hautton 10“, nicht wertend. Fantasie: Blau `#74BCE3`, Grün `#83C8AC`.

Natürliche Haar-/Bartpalette: Schwarz `#25232B`, Dunkelbraun `#493124`, Braun `#79543A`, Blond `#D6B371`, Rot `#A64F32`, Grau `#9B9B9B`, Weiß `#E6E3DD`. Jede Farbe separat für Haare und Bart auswählbar.

## 7. Artikel und Preise für den Start

| ID | Name | Beschreibung | Kohle | Basis |
| --- | --- | --- | ---: | --- |
| skin-natural-01 … skin-natural-10 | Hautton 01 … 10 | Dein natürlicher Look. | 0 | ja |
| skin-blue | Himmelblau | Ein bisschen außerirdisch. | 120 | nein |
| skin-green | Mintgrün | Frischer Farbwechsel. | 120 | nein |
| headwear-hijab | Schlichter Hijab | Dein Look, dein Stil. | 0 | ja |
| headwear-cap | Feierabend-Cap | Lässig durch den Tag. | 180 | nein |
| headwear-beanie | Wintermütze | Warm ums Köpfchen. | 200 | nein |
| top-hoodie | Feierabend-Hoodie | Gemütlich steht dir. | 250 | nein |
| earrings-hoops | Kleine Hoops | Ein kleines Extra. | 160 | nein |
| piercing-ring | Nasenring | Ein feines Statement. | 140 | nein |
| background-confetti | Konfetti | Jeder Tag ein Anlass. | 100 | nein |

Alle übrigen unter „Kostenlose Basis“ genannten Merkmale ebenfalls als geschützte kostenlose Einträge anlegen. Preise sind ganzzahlige Kohle. Keine zufälligen Käufe, keine Lootboxen. Die HTML-Referenz enthält nur einen kleinen Ausschnitt des Katalogs.
