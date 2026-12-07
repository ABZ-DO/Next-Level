# Avataaars-Zuordnung

Stand: DiceBear `@dicebear/core` **11.2.0** und `@dicebear/styles` **11.2.0**, Stildefinition `avataaars.json`. Die Variantennamen sind aus `OptionsDescriptor` dieser Installation gelesen, nicht aus einer älteren API.

Avatare werden in der Anwendung mit `Style` und `Avatar` erzeugt. Die HTTP-Bild-API von DiceBear wird nicht aufgerufen.

Lizenz: Avataaars von Pablo Stanley, frei für private und kommerzielle Nutzung, https://avataaars.com/ . Der DiceBear-Code steht unter MIT.

Der eigene 400×400-Grafikbaukasten und die Liste der fehlenden SVG-Dateien sind abgelöst. Sie sind kein Blocker mehr.

## Was der Stil wirklich hat

Komponenten: `accessories`, `clothes`, `clothesGraphic`, `eyebrows`, `eyes`, `facialHair`, `mouth`, `nose`, `top`.

Farbkanäle: `skin`, `hair`, `facialHair`, `hat`, `clothes`, `accessories`. Dazu die Core-Option `backgroundColor` mit `backgroundColorFill` `solid`, `linear` oder `radial`.

Jede Komponente hat `…Variant` und `…Probability` von 0 bis 100. Eine einzelne Variante wird als ein Wert übergeben. Mehrere Werte in einer Liste würden über den Seed ausgewählt. Das macht der Kiosk nicht.

`nose` hat nur `default`.

## Gewünschtes Merkmal

| Wunsch | Tatsächliche Option | Varianten | Einschränkung |
| --- | --- | --- | --- |
| Natürliche Hauttöne und Fantasiefarben | `skinColor` | kein Enum, freier Farbwert | Die zehn Hauttöne und Blau/Grün sind Shopfarben, keine Avataaars-Namen. |
| Körperform gerade/schmal/breit | — | — | Nicht vorhanden. Der Körper ist eine feste Silhouette. Kein Auswahlfeld. |
| Irisfarbe | — | — | Nicht vorhanden. `eyes` sind Formen, keine Farben. |
| Augenform | `eyesVariant` | closed, cry, default, eyeRoll, happy, hearts, side, squint, surprised, wink, winkWacky, xDizzy | Im Shop als Augenform, nicht als Augenfarbe. |
| Augenbrauen | `eyebrowsVariant` | angry, angryNatural, default, defaultNatural, flatNatural, frownNatural, raisedExcited, raisedExcitedNatural, sadConcerned, sadConcernedNatural, unibrowNatural, upDown, upDownNatural | — |
| Gesichtsausdruck | `mouthVariant` | concerned, default, disbelief, eating, grimace, sad, screamOpen, serious, smile, tongue, twinkle, vomit | — |
| Frisur | `topVariant` | bigHair, bob, bun, curly, curvy, dreads, dreads01, dreads02, frida, frizzle, fro, froBand, longButNotTooLong, miaWallace, shaggy, shaggyMullet, shavedSides, shortCurly, shortFlat, shortRound, shortWaved, sides, straight01, straight02, straightAndStrand, theCaesar, theCaesarAndSidePart | Dieselbe Komponente wie Kopfbedeckung. |
| Ohne Deckhaar | `topProbability` 0 | — | Keine Variante namens „bald“. |
| Haarfarbe | `hairColor` | freier Farbwert | Shoppalette, kein Farb-Enum. |
| Bartform | `facialHairVariant` und `facialHairProbability` | beardLight, beardMajestic, beardMedium, moustacheFancy, moustacheMagnum | „Kein Bart“ ist Probability 0, keine eigene Variante. |
| Bartfarbe | `facialHairColor` | freier Farbwert | Shoppalette. |
| Kopfbedeckung | `topVariant` | hat, hijab, turban, winterHat1, winterHat02, winterHat03, winterHat04 | Ersetzt in der Ansicht die Frisur. Die Frisur bleibt gespeichert und kommt ohne Kopfbedeckung zurück. |
| Farbe der Kopfbedeckung | `hatColor` | freier Farbwert | Wirkt auf die Hut-Varianten, geprüft an `hijab`. |
| Oberteil | `clothesVariant` | blazerAndShirt, blazerAndSweater, collarAndSweater, graphicShirt, hoodie, overall, shirtCrewNeck, shirtScoopNeck, shirtVNeck | Nicht pro Körperform gezeichnet. |
| Motiv auf dem Shirt | `clothesGraphicVariant` | bat, bear, cumbia, deer, diamond, hola, pizza, resist, skull, skullOutline | Nur sinnvoll bei `graphicShirt`. Im Shop kein eigenes Feld, Probability bleibt 0. |
| Oberteilfarbe | `clothesColor` | freier Farbwert | Shoppalette Weiß, Marine, Grau. |
| Brille | `accessoriesVariant` | eyepatch, kurt, prescription01, prescription02, round, sunglasses, wayfarers | „Ohne“ ist `accessoriesProbability` 0. |
| Ohrringe | — | — | Nicht vorhanden. Kein Auswahlfeld. |
| Piercing | — | — | Nicht vorhanden. Kein Auswahlfeld. |
| Hintergrundfarbe | `backgroundColor` | freier Farbwert, Füllung `solid` | Sechs Shopfarben. |
| Muster wie Konfetti | — | — | Kein Muster-Enum. `backgroundColorFill` kann solid, linear oder radial sein. Konfetti wird nicht angeboten. |

## Shop

Kostenlos und geschützt (`isCore`): Hautton 01–10, Himmelblau und Mintgrün nicht, Basisfrisuren kurz (`shortFlat`), Bob, lang (`longButNotTooLong`), Locken (`curly`), ohne Deckhaar, natürliche Haar- und Bartfarben, kein Bart, Stoppeln (`beardLight`), Vollbart (`beardMedium`), Schnurrbart (`moustacheFancy`), ohne Kopfbedeckung, Hijab, T-Shirt (`shirtCrewNeck`), Kleiderfarben, ohne Brille, schlichte Brille (`prescription01`), Augen `default` und `happy`, Brauen `default`, Mund `default`, `serious` und `smile`, sechs Hintergründe.

Kaufbar zu den bisherigen Preisen: Himmelblau und Mintgrün 120, Feierabend-Cap (`hat`) 180, Wintermütze (`winterHat1`) 200, Hoodie 250.

Weitere vorhandene Varianten sind im Katalog mit Preis 0 und ohne `isCore`. Sie sind anlegbar, aber kein geschütztes Basismerkmal.

## Alte Kontodaten

Kompatible IDs bleiben: `skin-natural-01` … `10`, `skin-blue`, `skin-green`, `hair-short`, `hair-bob`, `hair-long`, `hair-curls`, `hair-black` und die übrigen Haarfarben, `beard-none`, `beard-stubble`, `beard-full`, `beard-moustache`, Bartfarben, `headwear-none`, `headwear-hijab`, `headwear-cap`, `headwear-beanie`, Kopffarben, `top-tee`, `top-hoodie`, Kleiderfarben, `glasses-none`, `glasses-basic`, `bg-cream`, `bg-lilac`, `bg-navy`, `bg-slate`, `bg-sage`, `bg-sand`.

Beim Lesen eines Avatars mit `schemaVersion` 1:

| Bisher | Wird angezeigt als | Grund |
| --- | --- | --- |
| `hair-bald` | `hair-none` | keine Glatzen-Variante, nur `topProbability` 0 |
| `expr-friendly` | Mund `smile`, Augen `happy` | — |
| `expr-neutral` | Mund `default` | — |
| `expr-smile` | Mund `smile` | — |
| `eyes-brown`, `eyes-dark`, `eyes-blue`, `eyes-green`, `eyes-gray` | Augen `default` | das waren Farben, Avataaars hat keine Irisfarbe |

Nicht anlegbar und nicht still ersetzt, der Besitz bleibt stehen: `earrings-hoops`, `piercing-ring`, `background-confetti`, `body-straight`, `body-slim`, `body-broad` und jede andere ID, die nicht mehr im Katalog ist. Kohle und die Liste `owned` werden dabei nicht gelöscht.

Jedes Konto bekommt einmal einen Seed `nl-` plus 16 Hexzeichen. Er hängt nicht am Namen. Dieselbe Auswahl mit demselben Seed ergibt denselben Avatar.
