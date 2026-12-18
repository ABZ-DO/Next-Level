/**
 * Ein Avataaars-Renderer für Profil, Navigation, Listen und den Kiosk.
 * Die Grafik kommt aus @dicebear/styles 11.2.0, nicht aus eigenen Zeichnungen.
 * Avataaars: Pablo Stanley, https://avataaars.com/ — frei für private und kommerzielle Nutzung.
 */
function defaultAvatar() {
  return {
    schemaVersion: 2,
    assetVersion: 1,
    style: 'avataaars',
    styleVersion: '11.2.0',
    seed: 'nl-avataaars',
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
}

/**
 * Eigene Zusätze über der Avataaars-Grafik (Zeichenfläche 280 × 280).
 * Avataaars selbst kennt weder Ohrringe noch Piercings oder Hasenohren.
 */
const NL_AVATAR_OVERLAYS = {
  bunny:
    '<g><ellipse cx="108" cy="40" rx="15" ry="42" fill="#f4f1ea" transform="rotate(-10 108 40)"/>' +
    '<ellipse cx="108" cy="42" rx="7" ry="30" fill="#f6b6c8" transform="rotate(-10 108 42)"/>' +
    '<ellipse cx="172" cy="40" rx="15" ry="42" fill="#f4f1ea" transform="rotate(10 172 40)"/>' +
    '<ellipse cx="172" cy="42" rx="7" ry="30" fill="#f6b6c8" transform="rotate(10 172 42)"/></g>',
  earring: '<circle cx="194" cy="147" r="4.5" fill="#e8b93c" stroke="#9a7416" stroke-width="1"/>',
  hoops:
    '<g fill="none" stroke="#e8b93c" stroke-width="3"><circle cx="86" cy="153" r="8"/><circle cx="194" cy="153" r="8"/></g>',
  nose: '<circle cx="147" cy="139" r="4" fill="none" stroke="#f2f5f8" stroke-width="2.4"/>',
  brow:
    '<g><line x1="171" y1="107" x2="179" y2="95" stroke="#f2f5f8" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="171" cy="107" r="3" fill="#f2f5f8"/><circle cx="179" cy="95" r="3" fill="#f2f5f8"/></g>'
};

function renderSpec(id) {
  return (typeof NL_AVATAR_RENDER !== 'undefined' && NL_AVATAR_RENDER[id]) || null;
}

function avatarOptions(avatar) {
  const look = { ...defaultAvatar(), ...(avatar || {}) };
  if (look.eyeColor === 'eyes-blue' || look.expression === 'expr-friendly') look.eyes = look.eyes || 'eyes-happy';
  if (!look.eyes && look.eyeColor) look.eyes = 'eyes-default';
  if (!look.mouth && look.expression === 'expr-neutral') look.mouth = 'mouth-default';
  if (!look.mouth && look.expression === 'expr-smile') look.mouth = 'mouth-smile';
  if (!look.clothes && look.topStyle) look.clothes = look.topStyle;
  if (!look.clothesColor && look.topColor) look.clothesColor = look.topColor;
  if (look.hairStyle === 'hair-bald') look.hairStyle = 'hair-none';
  const options = {
    seed: look.seed || 'nl-avataaars',
    size: 280,
    idRandomization: true,
    backgroundColorFill: 'solid',
    clothesGraphicProbability: 0
  };
  const slots = [
    'skinColor',
    'hairColor',
    'eyes',
    'eyebrows',
    'mouth',
    'beardStyle',
    'beardColor',
    'clothes',
    'clothesColor',
    'clothesGraphic',
    'glasses',
    'backgroundColor',
    'headwearColor'
  ];
  slots.forEach((slot) => {
    const spec = renderSpec(look[slot]);
    if (spec) Object.assign(options, spec);
  });
  // Das Basisshirt trägt Aufdrucke ohne einen zusätzlichen Shopartikel.
  if (options.clothesGraphicProbability > 0) {
    if (look.clothes === 'top-tee') options.clothesVariant = 'graphicShirt';
    if (options.clothesVariant === 'graphicShirt' && look.clothesColor === 'top-color-white') {
      // Der Aufdruck ist weiß; der Kontrast gehört zur Darstellung, nicht zum Einkauf.
      options.clothesColor = renderSpec('top-color-navy')?.clothesColor || '1e3a6e';
    }
  }
  const hat = renderSpec(look.headwearStyle);
  const hair = renderSpec(look.hairStyle);
  if (hat && hat.topVariant) Object.assign(options, hat);
  else if (hair) Object.assign(options, hair);
  // Das Kostüm kommt zuletzt und überschreibt Bart, Kleidung oder Kopfbedeckung.
  const costume = renderSpec(look.costume);
  if (costume) {
    Object.keys(costume).forEach((key) => {
      if (key !== 'overlay' && key !== 'frame') options[key] = costume[key];
    });
  }
  const tint = String(look.beardTint || '').replace('#', '').toLowerCase();
  if (/^[0-9a-f]{6}$/.test(tint) && (look.costume === 'costume-santa-beard' || look.costume === 'costume-santa')) {
    options.facialHairColor = tint;
    options.facialHairProbability = 100;
    options.facialHairVariant = options.facialHairVariant || 'beardMajestic';
  }
  return options;
}

/** Zusätze, die nicht aus DiceBear kommen: SVG-Auflagen und der Rahmen. */
function avatarExtras(avatar) {
  const look = avatar || {};
  const overlays = [];
  ['costume', 'jewelry'].forEach((slot) => {
    const spec = renderSpec(look[slot]);
    if (spec && spec.overlay && NL_AVATAR_OVERLAYS[spec.overlay]) overlays.push(NL_AVATAR_OVERLAYS[spec.overlay]);
  });
  const frame = renderSpec(look.frame);
  return { overlays, frame: frame && frame.frame ? frame.frame : '' };
}

function renderAvatar(el, avatar) {
  if (!el || !globalThis.NLDicebear) return;
  try {
    let svg = NLDicebear.render(avatarOptions(avatar));
    if (/<script|foreignObject|\son[a-z]+\s*=/i.test(svg)) return;
    const extras = avatarExtras(avatar);
    if (extras.overlays.length) svg = svg.replace(/<\/svg>\s*$/, extras.overlays.join('') + '</svg>');
    el.innerHTML = svg;
    if (extras.frame) el.dataset.frame = extras.frame;
    else delete el.dataset.frame;
  } catch (error) {
    el.textContent = '';
  }
}
