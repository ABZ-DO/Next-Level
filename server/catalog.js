/**
 * Kiosk-Katalog auf DiceBear Avataaars 11.2.0.
 * Variantennamen stammen aus avataaars.json. Farbwerte sind eigene Shopfarben
 * für die Farbkanäle skin, hair, facialHair, hat, clothes und backgroundColor.
 */
const UNLOCK_XP = 1860;
const STYLE_VERSION = '11.2.0';

const CATEGORIES = [
  { id: 'skin', label: 'Haut', hint: 'Natürliche Hauttöne gehören dir. Von Anfang an.', groups: [{ slot: 'skinColor', label: 'Hautton' }] },
  { id: 'body', label: 'Körper', hint: 'Der Torso bleibt sichtbar. Hier wählst du, was die Figur am Oberkörper trägt.', groups: [{ slot: 'clothes', label: 'Schnitt' }] },
  { id: 'face', label: 'Gesicht', hint: 'Avataaars kennt Augenform, Brauen und Mund, keine Irisfarbe.', groups: [{ slot: 'eyes', label: 'Augenform' }, { slot: 'eyebrows', label: 'Augenbrauen' }, { slot: 'mouth', label: 'Mund' }] },
  { id: 'hair', label: 'Frisuren', hint: 'Frisur und Haarfarbe. Eine Kopfbedeckung ersetzt die Frisur nur in der Ansicht.', groups: [{ slot: 'hairStyle', label: 'Frisur' }, { slot: 'hairColor', label: 'Haarfarbe' }] },
  { id: 'beard', label: 'Bärte', hint: 'Bartform und Bartfarbe.', groups: [{ slot: 'beardStyle', label: 'Bartform' }, { slot: 'beardColor', label: 'Bartfarbe' }] },
  { id: 'headwear', label: 'Kopfbedeckung', hint: 'Hut, Hijab und Mützen sind Frisur-Varianten. Die gewählte Frisur bleibt gespeichert.', groups: [{ slot: 'headwearStyle', label: 'Art' }, { slot: 'headwearColor', label: 'Farbe' }] },
  { id: 'top', label: 'Oberteil', hint: 'Farbe und Motiv. Motive passen auf das Basisshirt und das Shirt mit Motiv; der Schnitt sitzt unter Körper.', groups: [{ slot: 'clothesColor', label: 'Farbe' }, { slot: 'clothesGraphic', label: 'Motiv' }] },
  { id: 'accessory', label: 'Accessoires', hint: 'Brillen, Ohrringe und Piercings. Kappen und Mützen findest du unter Kopfbedeckung.', groups: [{ slot: 'glasses', label: 'Brille' }, { slot: 'jewelry', label: 'Schmuck' }] },
  { id: 'costume', label: 'Kostüme', hint: 'Saisonale Kostüme. Ein Kostüm liegt über Bart, Kleidung oder Kopfbedeckung, die Auswahl darunter bleibt gespeichert. Die einzelne Weihnachtsmütze gibt es unter Kopfbedeckung.', groups: [{ slot: 'costume', label: 'Kostüm' }] },
  { id: 'frame', label: 'Rahmen', hint: 'Rahmen um deinen Avatar: Jahreszeiten, Gold und Glow.', groups: [{ slot: 'frame', label: 'Rahmen' }] },
  { id: 'title', label: 'Titel', hint: 'Saisonale Titel. Der gespeicherte Titel steht neben deinem Nickname.', groups: [{ slot: 'title', label: 'Titel' }] },
  { id: 'background', label: 'Hintergrund', hint: 'Einfarbiger Hintergrund.', groups: [{ slot: 'backgroundColor', label: 'Farbe' }] }
];

/** Eigene Zusätze: Sie zeichnet der Renderer über die Avataaars-Grafik, nicht DiceBear. */
const JEWELRY = [
  ['jewelry-earring', 'Ohrstecker', 'Ein goldener Stecker.', 120, 'earring'],
  ['jewelry-hoops', 'Creolen', 'Zwei goldene Ringe.', 150, 'hoops'],
  ['jewelry-nose', 'Nasenpiercing', 'Kleiner silberner Ring.', 150, 'nose'],
  ['jewelry-brow', 'Augenbrauenpiercing', 'Silberner Stab an der Braue.', 150, 'brow']
];
const COSTUMES = [
  ['costume-santa-beard', 'Weihnachtsmannbart', 'Mächtiger Bart. Nach dem Kauf färbst du ihn mit dem Farbwähler.', 2500, { facialHairVariant: 'beardMajestic', facialHairProbability: 100, facialHairColor: 'f4f1ea' }],
  ['costume-santa-suit', 'Weihnachtsmannanzug', 'Rot mit weißem Kragen.', 300, { clothesVariant: 'collarAndSweater', clothesProbability: 100, clothesColor: 'c4302b' }],
  ['costume-santa', 'Weihnachtsmann komplett', 'Mütze, Bart und Anzug in einem.', 600, { topVariant: 'winterHat03', topProbability: 100, hatColor: 'c4302b', facialHairVariant: 'beardMajestic', facialHairProbability: 100, facialHairColor: 'f4f1ea', clothesVariant: 'collarAndSweater', clothesProbability: 100, clothesColor: 'c4302b' }],
  ['costume-bunny', 'Osterhasenohren', 'Zwei lange Ohren für die Osterzeit.', 250, { overlay: 'bunny' }]
];
const FRAMES = [
  ['frame-spring', 'Frühlingsrahmen', 'Zartes Grün und Rosa.', 200, 'spring'],
  ['frame-summer', 'Sommerrahmen', 'Sonnengelb und Orange.', 200, 'summer'],
  ['frame-autumn', 'Herbstrahmen', 'Rostrot und Bernstein.', 200, 'autumn'],
  ['frame-winter', 'Winterrahmen', 'Eisblau und Weiß.', 200, 'winter'],
  ['frame-gold', 'Goldrand', 'Schlichter goldener Ring.', 300, 'gold'],
  ['frame-glow', 'Glow', 'Leuchtet in deiner Prestige-Farbe.', 350, 'glow']
];
const TITLES = [
  ['title-spring', 'Der/Die Blühende', 'Titel für den Frühling.', 400],
  ['title-summer', 'Der/Die Sonnige', 'Titel für den Sommer.', 400],
  ['title-autumn', 'Der/Die Herbstliche', 'Titel für den Herbst.', 400],
  ['title-winter', 'Der/Die Frostige', 'Titel für den Winter.', 400]
];

const SKIN = [
  ['01', 'f6ddc8'], ['02', 'efc7a5'], ['03', 'dfad85'], ['04', 'cf956b'], ['05', 'bb7e55'],
  ['06', 'a66b47'], ['07', '8d5539'], ['08', '73442f'], ['09', '583426'], ['10', '3e281f']
];
const HAIR_COLORS = [
  ['black', 'Schwarz', '25232b'], ['dark', 'Dunkelbraun', '493124'], ['brown', 'Braun', '79543a'],
  ['blonde', 'Blond', 'd6b371'], ['red', 'Rot', 'a64f32'], ['gray', 'Grau', '9b9b9b'], ['white', 'Weiß', 'e6e3dd']
];
const HAIR_VARIANTS = [
  'bigHair', 'bob', 'bun', 'curly', 'curvy', 'dreads', 'dreads01', 'dreads02', 'frida', 'frizzle', 'fro', 'froBand',
  'longButNotTooLong', 'miaWallace', 'shaggy', 'shaggyMullet', 'shavedSides', 'shortCurly', 'shortFlat', 'shortRound',
  'shortWaved', 'sides', 'straight01', 'straight02', 'straightAndStrand', 'theCaesar', 'theCaesarAndSidePart'
];
const CORE_HAIR = { shortFlat: 'hair-short', bob: 'hair-bob', longButNotTooLong: 'hair-long', curly: 'hair-curls' };
// Anzeigenamen für die Varianten von Avataaars. Ohne Eintrag stünde der englische Bezeichner im Kiosk.
const HAIR_NAMES = {
  bigHair: 'Löwenmähne', bob: 'Bob', bun: 'Dutt', curly: 'Locken', curvy: 'Lange Wellen', dreads: 'Dreads lang',
  dreads01: 'Dreads kurz', dreads02: 'Dreads kurz 2', frida: 'Frida', frizzle: 'Krause Tolle', fro: 'Afro',
  froBand: 'Afro mit Haarband', longButNotTooLong: 'Lang', miaWallace: 'Pagenkopf', shaggy: 'Zottelig',
  shaggyMullet: 'Vokuhila', shavedSides: 'Sidecut', shortCurly: 'Kurze Locken', shortFlat: 'Kurz',
  shortRound: 'Kurz und rund', shortWaved: 'Kurze Wellen', sides: 'Haarkranz', straight01: 'Lang und glatt',
  straight02: 'Glatt mit Scheitel', straightAndStrand: 'Glatt mit Strähne', theCaesar: 'Caesar',
  theCaesarAndSidePart: 'Caesar mit Scheitel'
};
const EYE_NAMES = {
  closed: 'Geschlossen', cry: 'Tränchen', default: 'Standard', eyeRoll: 'Augenrollen', happy: 'Freundlich',
  hearts: 'Herzaugen', side: 'Seitenblick', squint: 'Zusammengekniffen', surprised: 'Überrascht', wink: 'Zwinkern',
  winkWacky: 'Verrücktes Zwinkern', xDizzy: 'Schwindelig'
};
const BROW_NAMES = {
  angry: 'Wütend', angryNatural: 'Wütend, natürlich', default: 'Standard', defaultNatural: 'Natürlich',
  flatNatural: 'Gerade', frownNatural: 'Stirnrunzeln', raisedExcited: 'Hochgezogen',
  raisedExcitedNatural: 'Hochgezogen, natürlich', sadConcerned: 'Besorgt', sadConcernedNatural: 'Besorgt, natürlich',
  unibrowNatural: 'Monobraue', upDown: 'Skeptisch', upDownNatural: 'Skeptisch, natürlich'
};
const MOUTH_NAMES = {
  concerned: 'Besorgt', default: 'Neutral', disbelief: 'Ungläubig', eating: 'Mampfend', grimace: 'Grimasse',
  sad: 'Traurig', screamOpen: 'Schrei', serious: 'Ernst', smile: 'Lächelnd', tongue: 'Zunge raus',
  twinkle: 'Schmunzeln', vomit: 'Übel'
};
const HATS = [
  ['headwear-hijab', 'hijab', 'Schlichter Hijab', 'Dein Look, dein Stil.', 0, true],
  ['headwear-cap', 'hat', 'Feierabend-Cap', 'Lässig durch den Tag.', 180, false],
  ['headwear-beanie', 'winterHat1', 'Wintermütze', 'Warm ums Köpfchen.', 200, false],
  ['headwear-turban', 'turban', 'Turban', '', 0, false],
  ['headwear-winter-02', 'winterHat02', 'Strickmütze', '', 0, false],
  ['headwear-winter-03', 'winterHat03', 'Zipfelmütze', '', 0, false],
  ['headwear-winter-04', 'winterHat04', 'Mütze mit Katzenohren', '', 0, false],
  ['headwear-xmas', 'winterHat03', 'Weihnachtsmütze', 'Festlich auf dem Kopf — nur in der Weihnachtszeit.', 300, false]
];
const CLOTHES = [
  ['top-tee', 'shirtCrewNeck', 'T-Shirt', 'Schlichtes Oberteil.', 0, true],
  ['top-hoodie', 'hoodie', 'Feierabend-Hoodie', 'Gemütlich steht dir.', 250, false],
  ['clothes-blazer-shirt', 'blazerAndShirt', 'Blazer mit Hemd', '', 0, false],
  ['clothes-blazer-sweater', 'blazerAndSweater', 'Blazer mit Pullover', '', 0, false],
  ['clothes-collar-sweater', 'collarAndSweater', 'Pullover mit Kragen', '', 0, false],
  ['clothes-graphic', 'graphicShirt', 'Shirt mit Motiv', '', 0, false],
  ['clothes-overall', 'overall', 'Latzhose', '', 0, false],
  ['clothes-scoop', 'shirtScoopNeck', 'Shirt mit Rundausschnitt', '', 0, false],
  ['clothes-v', 'shirtVNeck', 'Shirt mit V-Ausschnitt', '', 0, false]
];
// Der Renderer zeichnet diese Aufdrucke auf dem Basisshirt und dem „Shirt mit Motiv“.
const SHIRT_GRAPHICS = [
  ['bat', 'Fledermaus'], ['bear', 'Bär'], ['cumbia', 'Cumbia'], ['deer', 'Hirsch'], ['diamond', 'Diamant'],
  ['hola', 'Hola'], ['pizza', 'Pizza'], ['resist', 'Resist'], ['skull', 'Totenkopf'], ['skullOutline', 'Totenkopf-Umriss']
];
const GLASSES = [
  ['glasses-basic', 'prescription01', 'Schlichte Brille', 'Klare Sicht.', true],
  ['glasses-round', 'round', 'Runde Brille', '', false],
  ['glasses-kurt', 'kurt', 'Ovale Sonnenbrille', '', false],
  ['glasses-prescription-02', 'prescription02', 'Eckige Brille', '', false],
  ['glasses-sunglasses', 'sunglasses', 'Sonnenbrille', '', false],
  ['glasses-wayfarers', 'wayfarers', 'Wayfarer', '', false],
  ['glasses-eyepatch', 'eyepatch', 'Augenklappe', '', false]
];
const EYES = ['closed', 'cry', 'default', 'eyeRoll', 'happy', 'hearts', 'side', 'squint', 'surprised', 'wink', 'winkWacky', 'xDizzy'];
const EYEBROWS = ['angry', 'angryNatural', 'default', 'defaultNatural', 'flatNatural', 'frownNatural', 'raisedExcited', 'raisedExcitedNatural', 'sadConcerned', 'sadConcernedNatural', 'unibrowNatural', 'upDown', 'upDownNatural'];
const MOUTHS = ['concerned', 'default', 'disbelief', 'eating', 'grimace', 'sad', 'screamOpen', 'serious', 'smile', 'tongue', 'twinkle', 'vomit'];
const BEARDS = [
  ['beard-stubble', 'beardLight', 'Stoppeln', true],
  ['beard-full', 'beardMedium', 'Vollbart', true],
  ['beard-moustache', 'moustacheFancy', 'Schnurrbart', true],
  ['beard-majestic', 'beardMajestic', 'Rauschebart', false],
  ['beard-magnum', 'moustacheMagnum', 'Magnum-Schnauzer', false]
];

function item(entry) {
  return { description: '', basePrice: 0, isVisible: true, isCore: false, version: 1, render: {}, ...entry };
}

const ITEMS = [
  ...SKIN.map(([index, hex]) => item({
    id: 'skin-natural-' + index,
    category: 'skin',
    slot: 'skinColor',
    name: 'Hautton ' + index,
    description: 'Dein natürlicher Look.',
    isCore: true,
    render: { skinColor: hex }
  })),
  item({ id: 'skin-blue', category: 'skin', slot: 'skinColor', name: 'Himmelblau', description: 'Ein bisschen außerirdisch.', basePrice: 120, render: { skinColor: '74bce3' } }),
  item({ id: 'skin-green', category: 'skin', slot: 'skinColor', name: 'Mintgrün', description: 'Frischer Farbwechsel.', basePrice: 120, render: { skinColor: '83c8ac' } }),
  item({ id: 'skin-purple', category: 'skin', slot: 'skinColor', name: 'Lavendel', description: 'Fantasy-Farbe für mutige Looks.', basePrice: 150, render: { skinColor: 'b89dff' } }),
  item({ id: 'skin-pink', category: 'skin', slot: 'skinColor', name: 'Rosé', description: 'Zart und auffällig.', basePrice: 150, render: { skinColor: 'ffb3c6' } }),
  item({ id: 'skin-gold', category: 'skin', slot: 'skinColor', name: 'Gold', description: 'Glanz und Gloria.', basePrice: 200, render: { skinColor: 'f1c13b' } }),
  item({ id: 'skin-teal', category: 'skin', slot: 'skinColor', name: 'Petrol', description: 'Kühles Türkis.', basePrice: 150, render: { skinColor: '3fb5a7' } }),

  item({ id: 'hair-none', category: 'hair', slot: 'hairStyle', name: 'Ohne Haare', description: 'Glatze.', isCore: true, render: { topProbability: 0 } }),
  ...HAIR_VARIANTS.map((variant) => item({
    id: CORE_HAIR[variant] || 'hair-' + variant.toLowerCase(),
    category: 'hair',
    slot: 'hairStyle',
    name: HAIR_NAMES[variant] || variant,
    description: CORE_HAIR[variant] ? 'Basisfrisur.' : '',
    isCore: !!CORE_HAIR[variant],
    render: { topVariant: variant, topProbability: 100 }
  })),
  ...HAIR_COLORS.map(([id, name, hex]) => item({
    id: 'hair-' + id, category: 'hair', slot: 'hairColor', name, description: name + 'e Haare.', isCore: true, render: { hairColor: hex }
  })),
  // Fantasy-Haarfarben (freischaltbar im Kiosk)
  item({ id: 'hair-pink', category: 'hair', slot: 'hairColor', name: 'Pink', description: 'Knallige Farbe für mutige Looks.', basePrice: 150, render: { hairColor: 'ff5ea8' } }),
  item({ id: 'hair-blue', category: 'hair', slot: 'hairColor', name: 'Elektroblau', description: 'Signalfarbe für Einzigartige.', basePrice: 150, render: { hairColor: '2fb4ff' } }),
  item({ id: 'hair-purple', category: 'hair', slot: 'hairColor', name: 'Lila', description: 'Königlicher Farbton.', basePrice: 150, render: { hairColor: '9a4df2' } }),
  item({ id: 'hair-mint', category: 'hair', slot: 'hairColor', name: 'Mint', description: 'Frisch und auffällig.', basePrice: 150, render: { hairColor: '7ee6c3' } }),

  item({ id: 'beard-none', category: 'beard', slot: 'beardStyle', name: 'Kein Bart', description: 'Glatt rasiert.', isCore: true, render: { facialHairProbability: 0 } }),
  ...BEARDS.map(([id, variant, name, core]) => item({
    id, category: 'beard', slot: 'beardStyle', name, description: core ? 'Basisbart.' : '', isCore: core,
    render: { facialHairVariant: variant, facialHairProbability: 100 }
  })),
  ...HAIR_COLORS.map(([id, name, hex]) => item({
    id: 'beard-' + id, category: 'beard', slot: 'beardColor', name, description: name + 'er Bart.', isCore: true, render: { facialHairColor: hex }
  })),

  item({ id: 'headwear-none', category: 'headwear', slot: 'headwearStyle', name: 'Ohne', description: 'Die gespeicherte Frisur bleibt sichtbar.', isCore: true, render: {} }),
  ...HATS.map(([id, variant, name, description, price, core]) => item({
    id, category: 'headwear', slot: 'headwearStyle', name, description, basePrice: price, isCore: core,
    render: { topVariant: variant, topProbability: 100 }
  })),
  item({ id: 'headwear-color-navy', category: 'headwear', slot: 'headwearColor', name: 'Marine', description: 'Farbe für Mützen und Caps.', isCore: true, render: { hatColor: '1e3a6e' } }),
  item({ id: 'headwear-color-black', category: 'headwear', slot: 'headwearColor', name: 'Schwarz', description: 'Farbe für Mützen und Caps.', isCore: true, render: { hatColor: '25232b' } }),
  item({ id: 'headwear-color-white', category: 'headwear', slot: 'headwearColor', name: 'Weiß', description: 'Farbe für Mützen und Caps.', isCore: true, render: { hatColor: 'f4f1ea' } }),
  item({ id: 'headwear-color-sand', category: 'headwear', slot: 'headwearColor', name: 'Sand', description: 'Farbe für Mützen und Caps.', isCore: true, render: { hatColor: 'd6b371' } }),
  item({ id: 'headwear-color-red', category: 'headwear', slot: 'headwearColor', name: 'Weihnachtsrot', description: 'Festlicher Farbton für die Weihnachtsmütze.', isCore: true, render: { hatColor: 'c4302b' } }),

  ...CLOTHES.map(([id, variant, name, description, price, core]) => item({
    id, category: 'body', slot: 'clothes', name, description, basePrice: price, isCore: core, render: { clothesVariant: variant, clothesProbability: 100 }
  })),
  item({ id: 'top-color-white', category: 'top', slot: 'clothesColor', name: 'Weiß', description: 'Farbe fürs Oberteil.', isCore: true, render: { clothesColor: 'ffffff' } }),
  item({ id: 'top-color-navy', category: 'top', slot: 'clothesColor', name: 'Marine', description: 'Farbe fürs Oberteil.', isCore: true, render: { clothesColor: '1e3a6e' } }),
  item({ id: 'top-color-gray', category: 'top', slot: 'clothesColor', name: 'Grau', description: 'Farbe fürs Oberteil.', isCore: true, render: { clothesColor: '9b9b9b' } }),
  item({ id: 'graphic-none', category: 'top', slot: 'clothesGraphic', name: 'Ohne Motiv', description: 'Kein Aufdruck.', isCore: true, render: { clothesGraphicProbability: 0 } }),
  ...SHIRT_GRAPHICS.map(([variant, name]) => item({
    id: 'graphic-' + variant.toLowerCase(), category: 'top', slot: 'clothesGraphic', name,
    render: { clothesGraphicVariant: variant, clothesGraphicProbability: 100 }
  })),

  item({ id: 'glasses-none', category: 'accessory', slot: 'glasses', name: 'Ohne Brille', description: 'Kein Gestell.', isCore: true, render: { accessoriesProbability: 0 } }),
  ...GLASSES.map(([id, variant, name, description, core]) => item({
    id, category: 'accessory', slot: 'glasses', name, description, isCore: core,
    render: { accessoriesVariant: variant, accessoriesProbability: 100, accessoriesColor: '262e33' }
  })),

  ...EYES.map((variant) => item({
    id: 'eyes-' + variant.toLowerCase(), category: 'face', slot: 'eyes', name: EYE_NAMES[variant] || variant,
    description: variant === 'default' || variant === 'happy' ? 'Basis-Augenform.' : '',
    isCore: variant === 'default' || variant === 'happy',
    render: { eyesVariant: variant, eyesProbability: 100 }
  })),
  ...EYEBROWS.map((variant) => item({
    id: 'brows-' + variant.toLowerCase(), category: 'face', slot: 'eyebrows', name: BROW_NAMES[variant] || variant,
    description: '',
    isCore: variant === 'default',
    render: { eyebrowsVariant: variant, eyebrowsProbability: 100 }
  })),
  ...MOUTHS.map((variant) => item({
    id: 'mouth-' + variant, category: 'face', slot: 'mouth', name: MOUTH_NAMES[variant] || variant,
    description: '',
    isCore: variant === 'smile' || variant === 'default' || variant === 'serious',
    render: { mouthVariant: variant, mouthProbability: 100 }
  })),

  item({ id: 'jewelry-none', category: 'accessory', slot: 'jewelry', name: 'Ohne Schmuck', description: 'Kein Schmuck.', isCore: true, render: {} }),
  ...JEWELRY.map(([id, name, description, price, overlay]) => item({
    id, category: 'accessory', slot: 'jewelry', name, description, basePrice: price, render: { overlay }
  })),
  item({ id: 'costume-none', category: 'costume', slot: 'costume', name: 'Ohne Kostüm', description: 'Dein normaler Look.', isCore: true, render: {} }),
  ...COSTUMES.map(([id, name, description, price, render]) => item({
    id, category: 'costume', slot: 'costume', name, description, basePrice: price, render
  })),
  item({ id: 'frame-none', category: 'frame', slot: 'frame', name: 'Ohne Rahmen', description: 'Kein Rahmen.', isCore: true, render: {} }),
  ...FRAMES.map(([id, name, description, price, frame]) => item({
    id, category: 'frame', slot: 'frame', name, description, basePrice: price, render: { frame }
  })),
  item({ id: 'title-none', category: 'title', slot: 'title', name: 'Kein Kiosk-Titel', description: 'Titel aus Achievements bleiben wählbar.', isCore: true, render: {} }),
  ...TITLES.map(([id, name, description, price]) => item({
    id, category: 'title', slot: 'title', name, description, basePrice: price, render: {}
  })),

  item({ id: 'bg-gray', category: 'background', slot: 'backgroundColor', name: 'Hellgrau', description: 'Heller Grund, die Figur bleibt gut sichtbar.', isCore: true, render: { backgroundColor: 'e4e4e8' } }),
  item({ id: 'bg-cream', category: 'background', slot: 'backgroundColor', name: 'Creme', description: 'Heller Grund.', isCore: true, render: { backgroundColor: 'f6f5f1' } }),
  item({ id: 'bg-lilac', category: 'background', slot: 'backgroundColor', name: 'Flieder', description: 'Sanftes Lila.', isCore: true, render: { backgroundColor: 'e6e0f6' } }),
  item({ id: 'bg-navy', category: 'background', slot: 'backgroundColor', name: 'Nachtblau', description: 'Ruhiger Grund.', isCore: true, render: { backgroundColor: '152038' } }),
  item({ id: 'bg-slate', category: 'background', slot: 'backgroundColor', name: 'Schiefer', description: 'Kühles Grau.', isCore: true, render: { backgroundColor: '2a3a55' } }),
  item({ id: 'bg-sage', category: 'background', slot: 'backgroundColor', name: 'Salbei', description: 'Ruhiges Grün.', isCore: true, render: { backgroundColor: 'e4f3ea' } }),
  item({ id: 'bg-sand', category: 'background', slot: 'backgroundColor', name: 'Sand', description: 'Warmes Beige.', isCore: true, render: { backgroundColor: 'f8e8b4' } })
];

// Die Startauswahl ist etwas größer als die dauerhafte Basisausstattung. Nicht jeder
// Startartikel muss dadurch auch anderen Konten kostenlos zur Verfügung stehen.
const STARTER_AVATAR_CHOICES = {
  skinColor: SKIN.map(([index]) => 'skin-natural-' + index),
  hairStyle: [
    'hair-none', 'hair-short', 'hair-thecaesar', 'hair-shortwaved', 'hair-shortround',
    'hair-bob', 'hair-long', 'hair-curls', 'hair-straight02'
  ],
  hairColor: ['hair-black', 'hair-dark', 'hair-brown', 'hair-blonde', 'hair-red'],
  mouth: ['mouth-smile', 'mouth-default', 'mouth-serious'],
  beardStyle: ['beard-none', 'beard-stubble', 'beard-full', 'beard-moustache'],
  beardColor: ['beard-black', 'beard-dark', 'beard-red']
};
const FREE_IDS = new Set([
  'hair-none', 'hair-short', 'hair-long', 'hair-shortround', 'hair-straight02',
  'hair-black', 'hair-dark', 'hair-red',
  'eyes-default', 'brows-default', 'mouth-smile',
  'beard-none', 'beard-stubble', 'beard-moustache', 'beard-black', 'beard-dark', 'beard-red',
  'headwear-none', 'headwear-color-navy',
  'top-tee', 'top-color-white', 'graphic-none',
  'glasses-none', 'jewelry-none', 'costume-none', 'frame-none', 'title-none',
  'bg-gray'
]);
for (let tone = 1; tone <= 10; tone += 1) FREE_IDS.add('skin-natural-' + String(tone).padStart(2, '0'));
const PRICE_BY_SLOT = {
  skinColor: 120,
  hairStyle: 45,
  hairColor: 30,
  eyes: 20,
  eyebrows: 20,
  mouth: 20,
  beardStyle: 40,
  beardColor: 25,
  headwearStyle: 90,
  headwearColor: 20,
  clothes: 80,
  clothesColor: 20,
  clothesGraphic: 35,
  glasses: 50,
  jewelry: 120,
  costume: 250,
  frame: 200,
  title: 400,
  backgroundColor: 30
};
ITEMS.forEach((entry) => {
  if (FREE_IDS.has(entry.id)) {
    entry.basePrice = 0;
    entry.isCore = true;
    return;
  }
  entry.isCore = false;
  if (!(entry.basePrice > 0)) entry.basePrice = PRICE_BY_SLOT[entry.slot] || 40;
});

const BY_ID = Object.fromEntries(ITEMS.map((entry) => [entry.id, entry]));

const DEFAULT_AVATAR = {
  schemaVersion: 2,
  assetVersion: 1,
  style: 'avataaars',
  styleVersion: STYLE_VERSION,
  seed: '',
  skinColor: 'skin-natural-03',
  hairStyle: 'hair-short',
  hairColor: 'hair-black',
  eyes: 'eyes-default',
  eyebrows: 'brows-default',
  mouth: 'mouth-smile',
  beardStyle: 'beard-none',
  beardColor: 'beard-black',
  headwearStyle: 'headwear-none',
  headwearColor: 'headwear-color-navy',
  clothes: 'top-tee',
  clothesColor: 'top-color-white',
  clothesGraphic: 'graphic-none',
  glasses: 'glasses-none',
  jewelry: 'jewelry-none',
  costume: 'costume-none',
  frame: 'frame-none',
  title: 'title-none',
  backgroundColor: 'bg-gray'
};

const LEGACY_EQUIPPED = {
  'hair-bald': 'hair-none',
  'expr-friendly': 'mouth-smile',
  'expr-neutral': 'mouth-default',
  'expr-smile': 'mouth-smile',
  'eyes-brown': 'eyes-default',
  'eyes-dark': 'eyes-default',
  'eyes-blue': 'eyes-default',
  'eyes-green': 'eyes-default',
  'eyes-gray': 'eyes-default'
};

function cleanAccountName(name) {
  const value = String(name || '').trim().slice(0, 40);
  if (!value || /[<>]/.test(value)) return '';
  return value;
}

function accountKey(name) {
  const clean = cleanAccountName(name);
  if (!/[.#$[\]/\u0000-\u001f\u007f]/.test(clean) && !clean.startsWith('nl~')) return clean;
  return 'nl~' + require('node:crypto').createHash('sha256').update(clean).digest('hex');
}

function migrateAvatar(avatar) {
  const next = { ...DEFAULT_AVATAR, seed: avatar && avatar.seed ? avatar.seed : '' };
  if (!avatar || typeof avatar !== 'object') return next;
  if (avatar.schemaVersion === 2 && avatar.style === 'avataaars') {
    for (const slot of Object.keys(DEFAULT_AVATAR)) {
      if (BY_ID[avatar[slot]] && BY_ID[avatar[slot]].slot === slot) next[slot] = avatar[slot];
    }
    if (typeof avatar.seed === 'string') next.seed = avatar.seed;
    const tint = String(avatar.beardTint || '').replace('#', '').toLowerCase();
    if (/^[0-9a-f]{6}$/.test(tint)) next.beardTint = tint;
    return next;
  }
  const pick = (value) => {
    if (BY_ID[value]) return value;
    return LEGACY_EQUIPPED[value] || '';
  };
  ['skinColor', 'hairStyle', 'hairColor', 'beardStyle', 'beardColor', 'headwearStyle', 'headwearColor', 'backgroundColor'].forEach((slot) => {
    const mapped = pick(avatar[slot]);
    if (mapped && BY_ID[mapped].slot === slot) next[slot] = mapped;
  });
  if (avatar.topStyle === 'top-hoodie') next.clothes = 'top-hoodie';
  if (avatar.topStyle === 'top-tee') next.clothes = 'top-tee';
  if (BY_ID[avatar.topColor] && avatar.topColor.startsWith('top-color-')) next.clothesColor = avatar.topColor;
  if (avatar.glasses === 'glasses-basic' || avatar.glasses === 'glasses-none') next.glasses = avatar.glasses;
  const mouth = LEGACY_EQUIPPED[avatar.expression];
  if (mouth) next.mouth = mouth;
  if (avatar.expression === 'expr-friendly') next.eyes = 'eyes-happy';
  return next;
}

module.exports = {
  UNLOCK_XP,
  STYLE_VERSION,
  CATEGORIES,
  ITEMS,
  BY_ID,
  DEFAULT_AVATAR,
  STARTER_AVATAR_CHOICES,
  LEGACY_EQUIPPED,
  cleanAccountName,
  accountKey,
  migrateAvatar
};
