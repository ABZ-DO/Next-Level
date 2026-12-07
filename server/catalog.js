/**
 * Kiosk-Katalog auf DiceBear Avataaars 11.2.0.
 * Variantennamen stammen aus avataaars.json. Farbwerte sind eigene Shopfarben
 * für die Farbkanäle skin, hair, facialHair, hat, clothes und backgroundColor.
 */
const UNLOCK_XP = 1860;
const STYLE_VERSION = '11.2.0';

const CATEGORIES = [
  { id: 'skin', label: 'Haut', hint: 'Natürliche Hauttöne gehören dir. Von Anfang an.', groups: [{ slot: 'skinColor', label: 'Hautton' }] },
  { id: 'face', label: 'Gesicht', hint: 'Avataaars kennt Augenform, Brauen und Mund, keine Irisfarbe.', groups: [{ slot: 'eyes', label: 'Augenform' }, { slot: 'eyebrows', label: 'Augenbrauen' }, { slot: 'mouth', label: 'Mund' }] },
  { id: 'hair', label: 'Frisuren', hint: 'Frisur und Haarfarbe. Eine Kopfbedeckung ersetzt die Frisur nur in der Ansicht.', groups: [{ slot: 'hairStyle', label: 'Frisur' }, { slot: 'hairColor', label: 'Haarfarbe' }] },
  { id: 'beard', label: 'Bärte', hint: 'Bartform und Bartfarbe.', groups: [{ slot: 'beardStyle', label: 'Bartform' }, { slot: 'beardColor', label: 'Bartfarbe' }] },
  { id: 'headwear', label: 'Kopfbedeckung', hint: 'Hut, Hijab und Mützen sind Frisur-Varianten. Die gewählte Frisur bleibt gespeichert.', groups: [{ slot: 'headwearStyle', label: 'Art' }, { slot: 'headwearColor', label: 'Farbe' }] },
  { id: 'top', label: 'Oberteil', hint: 'Kleidung aus Avataaars. Die Körperform ist dort fest.', groups: [{ slot: 'clothes', label: 'Oberteil' }, { slot: 'clothesColor', label: 'Farbe' }] },
  { id: 'accessory', label: 'Accessoires', hint: 'Nur Brillen und ähnliche Accessoires. Ohrringe und Piercings gibt es nicht.', groups: [{ slot: 'glasses', label: 'Brille' }] },
  { id: 'background', label: 'Hintergrund', hint: 'Einfarbiger Hintergrund.', groups: [{ slot: 'backgroundColor', label: 'Farbe' }] }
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
const HATS = [
  ['headwear-hijab', 'hijab', 'Schlichter Hijab', 'Dein Look, dein Stil.', 0, true],
  ['headwear-cap', 'hat', 'Feierabend-Cap', 'Lässig durch den Tag.', 180, false],
  ['headwear-beanie', 'winterHat1', 'Wintermütze', 'Warm ums Köpfchen.', 200, false],
  ['headwear-turban', 'turban', 'turban', 'Avataaars-Variante turban.', 0, false],
  ['headwear-winter-02', 'winterHat02', 'winterHat02', 'Avataaars-Variante winterHat02.', 0, false],
  ['headwear-winter-03', 'winterHat03', 'winterHat03', 'Avataaars-Variante winterHat03.', 0, false],
  ['headwear-winter-04', 'winterHat04', 'winterHat04', 'Avataaars-Variante winterHat04.', 0, false],
  ['headwear-xmas', 'winterHat04', 'Weihnachtsmütze', 'Festlich auf dem Kopf — nur in der Weihnachtszeit.', 300, false]
];
const CLOTHES = [
  ['top-tee', 'shirtCrewNeck', 'T-Shirt', 'Schlichtes Oberteil.', 0, true],
  ['top-hoodie', 'hoodie', 'Feierabend-Hoodie', 'Gemütlich steht dir.', 250, false],
  ['clothes-blazer-shirt', 'blazerAndShirt', 'blazerAndShirt', 'Avataaars-Variante blazerAndShirt.', 0, false],
  ['clothes-blazer-sweater', 'blazerAndSweater', 'blazerAndSweater', 'Avataaars-Variante blazerAndSweater.', 0, false],
  ['clothes-collar-sweater', 'collarAndSweater', 'collarAndSweater', 'Avataaars-Variante collarAndSweater.', 0, false],
  ['clothes-graphic', 'graphicShirt', 'graphicShirt', 'Avataaars-Variante graphicShirt.', 0, false],
  ['clothes-overall', 'overall', 'overall', 'Avataaars-Variante overall.', 0, false],
  ['clothes-scoop', 'shirtScoopNeck', 'shirtScoopNeck', 'Avataaars-Variante shirtScoopNeck.', 0, false],
  ['clothes-v', 'shirtVNeck', 'shirtVNeck', 'Avataaars-Variante shirtVNeck.', 0, false]
];
const GLASSES = [
  ['glasses-basic', 'prescription01', 'Schlichte Brille', 'Klare Sicht.', true],
  ['glasses-round', 'round', 'round', 'Avataaars-Variante round.', false],
  ['glasses-kurt', 'kurt', 'kurt', 'Avataaars-Variante kurt.', false],
  ['glasses-prescription-02', 'prescription02', 'prescription02', 'Avataaars-Variante prescription02.', false],
  ['glasses-sunglasses', 'sunglasses', 'sunglasses', 'Avataaars-Variante sunglasses.', false],
  ['glasses-wayfarers', 'wayfarers', 'wayfarers', 'Avataaars-Variante wayfarers.', false],
  ['glasses-eyepatch', 'eyepatch', 'eyepatch', 'Avataaars-Variante eyepatch.', false]
];
const EYES = ['closed', 'cry', 'default', 'eyeRoll', 'happy', 'hearts', 'side', 'squint', 'surprised', 'wink', 'winkWacky', 'xDizzy'];
const EYEBROWS = ['angry', 'angryNatural', 'default', 'defaultNatural', 'flatNatural', 'frownNatural', 'raisedExcited', 'raisedExcitedNatural', 'sadConcerned', 'sadConcernedNatural', 'unibrowNatural', 'upDown', 'upDownNatural'];
const MOUTHS = ['concerned', 'default', 'disbelief', 'eating', 'grimace', 'sad', 'screamOpen', 'serious', 'smile', 'tongue', 'twinkle', 'vomit'];
const BEARDS = [
  ['beard-stubble', 'beardLight', 'Stoppeln', true],
  ['beard-full', 'beardMedium', 'Vollbart', true],
  ['beard-moustache', 'moustacheFancy', 'Schnurrbart', true],
  ['beard-majestic', 'beardMajestic', 'beardMajestic', false],
  ['beard-magnum', 'moustacheMagnum', 'moustacheMagnum', false]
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

  item({ id: 'hair-none', category: 'hair', slot: 'hairStyle', name: 'Ohne Deckhaar', description: 'Keine Frisur, über topProbability 0.', isCore: true, render: { topProbability: 0 } }),
  ...HAIR_VARIANTS.map((variant) => item({
    id: CORE_HAIR[variant] || 'hair-' + variant.toLowerCase(),
    category: 'hair',
    slot: 'hairStyle',
    name: CORE_HAIR[variant] === 'hair-short' ? 'Kurz' : CORE_HAIR[variant] === 'hair-bob' ? 'Bob' : CORE_HAIR[variant] === 'hair-long' ? 'Lang' : CORE_HAIR[variant] === 'hair-curls' ? 'Locken' : variant,
    description: CORE_HAIR[variant] ? 'Basisfrisur.' : 'Avataaars-Variante ' + variant + '.',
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

  item({ id: 'beard-none', category: 'beard', slot: 'beardStyle', name: 'Kein Bart', description: 'facialHairProbability 0.', isCore: true, render: { facialHairProbability: 0 } }),
  ...BEARDS.map(([id, variant, name, core]) => item({
    id, category: 'beard', slot: 'beardStyle', name, description: core ? 'Basisbart.' : 'Avataaars-Variante ' + variant + '.', isCore: core,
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
  item({ id: 'headwear-color-navy', category: 'headwear', slot: 'headwearColor', name: 'Marine', description: 'Farbe des Kanals hat.', isCore: true, render: { hatColor: '1e3a6e' } }),
  item({ id: 'headwear-color-black', category: 'headwear', slot: 'headwearColor', name: 'Schwarz', description: 'Farbe des Kanals hat.', isCore: true, render: { hatColor: '25232b' } }),
  item({ id: 'headwear-color-white', category: 'headwear', slot: 'headwearColor', name: 'Weiß', description: 'Farbe des Kanals hat.', isCore: true, render: { hatColor: 'f4f1ea' } }),
  item({ id: 'headwear-color-sand', category: 'headwear', slot: 'headwearColor', name: 'Sand', description: 'Farbe des Kanals hat.', isCore: true, render: { hatColor: 'd6b371' } }),
  item({ id: 'headwear-color-red', category: 'headwear', slot: 'headwearColor', name: 'Weihnachtsrot', description: 'Festlicher Farbton für die Weihnachtsmütze.', isCore: true, render: { hatColor: 'c4302b' } }),

  ...CLOTHES.map(([id, variant, name, description, price, core]) => item({
    id, category: 'top', slot: 'clothes', name, description, basePrice: price, isCore: core, render: { clothesVariant: variant, clothesProbability: 100 }
  })),
  item({ id: 'top-color-white', category: 'top', slot: 'clothesColor', name: 'Weiß', description: 'Farbe des Kanals clothes.', isCore: true, render: { clothesColor: 'ffffff' } }),
  item({ id: 'top-color-navy', category: 'top', slot: 'clothesColor', name: 'Marine', description: 'Farbe des Kanals clothes.', isCore: true, render: { clothesColor: '1e3a6e' } }),
  item({ id: 'top-color-gray', category: 'top', slot: 'clothesColor', name: 'Grau', description: 'Farbe des Kanals clothes.', isCore: true, render: { clothesColor: '9b9b9b' } }),

  item({ id: 'glasses-none', category: 'accessory', slot: 'glasses', name: 'Ohne Brille', description: 'accessoriesProbability 0.', isCore: true, render: { accessoriesProbability: 0 } }),
  ...GLASSES.map(([id, variant, name, description, core]) => item({
    id, category: 'accessory', slot: 'glasses', name, description, isCore: core,
    render: { accessoriesVariant: variant, accessoriesProbability: 100, accessoriesColor: '262e33' }
  })),

  ...EYES.map((variant) => item({
    id: 'eyes-' + variant.toLowerCase(), category: 'face', slot: 'eyes', name: variant === 'default' ? 'Standard' : variant === 'happy' ? 'Freundlich' : variant,
    description: variant === 'default' || variant === 'happy' ? 'Basis-Augenform.' : 'Avataaars-Variante ' + variant + '.',
    isCore: variant === 'default' || variant === 'happy',
    render: { eyesVariant: variant, eyesProbability: 100 }
  })),
  ...EYEBROWS.map((variant) => item({
    id: 'brows-' + variant.toLowerCase(), category: 'face', slot: 'eyebrows', name: variant === 'default' ? 'Standard' : variant,
    description: 'Avataaars-Variante ' + variant + '.',
    isCore: variant === 'default',
    render: { eyebrowsVariant: variant, eyebrowsProbability: 100 }
  })),
  ...MOUTHS.map((variant) => item({
    id: 'mouth-' + variant, category: 'face', slot: 'mouth', name: variant === 'smile' ? 'Lächelnd' : variant === 'default' ? 'Neutral' : variant === 'serious' ? 'Ernst' : variant,
    description: 'Avataaars-Variante ' + variant + '.',
    isCore: variant === 'smile' || variant === 'default' || variant === 'serious',
    render: { mouthVariant: variant, mouthProbability: 100 }
  })),

  item({ id: 'bg-gray', category: 'background', slot: 'backgroundColor', name: 'Hellgrau', description: 'Heller Grund, die Figur bleibt gut sichtbar.', isCore: true, render: { backgroundColor: 'e4e4e8' } }),
  item({ id: 'bg-cream', category: 'background', slot: 'backgroundColor', name: 'Creme', description: 'Heller Grund.', isCore: true, render: { backgroundColor: 'f6f5f1' } }),
  item({ id: 'bg-lilac', category: 'background', slot: 'backgroundColor', name: 'Flieder', description: 'Sanftes Lila.', isCore: true, render: { backgroundColor: 'e6e0f6' } }),
  item({ id: 'bg-navy', category: 'background', slot: 'backgroundColor', name: 'Nachtblau', description: 'Ruhiger Grund.', isCore: true, render: { backgroundColor: '152038' } }),
  item({ id: 'bg-slate', category: 'background', slot: 'backgroundColor', name: 'Schiefer', description: 'Kühles Grau.', isCore: true, render: { backgroundColor: '2a3a55' } }),
  item({ id: 'bg-sage', category: 'background', slot: 'backgroundColor', name: 'Salbei', description: 'Ruhiges Grün.', isCore: true, render: { backgroundColor: 'e4f3ea' } }),
  item({ id: 'bg-sand', category: 'background', slot: 'backgroundColor', name: 'Sand', description: 'Warmes Beige.', isCore: true, render: { backgroundColor: 'f8e8b4' } })
];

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
  glasses: 'glasses-none',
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
  return encodeURIComponent(cleanAccountName(name));
}

function migrateAvatar(avatar) {
  const next = { ...DEFAULT_AVATAR, seed: avatar && avatar.seed ? avatar.seed : '' };
  if (!avatar || typeof avatar !== 'object') return next;
  if (avatar.schemaVersion === 2 && avatar.style === 'avataaars') {
    for (const slot of Object.keys(DEFAULT_AVATAR)) {
      if (BY_ID[avatar[slot]] && BY_ID[avatar[slot]].slot === slot) next[slot] = avatar[slot];
    }
    if (typeof avatar.seed === 'string') next.seed = avatar.seed;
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
  LEGACY_EQUIPPED,
  cleanAccountName,
  accountKey,
  migrateAvatar
};
