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
    glasses: 'glasses-none',
    backgroundColor: 'bg-gray'
  };
}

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
    'glasses',
    'backgroundColor',
    'headwearColor'
  ];
  slots.forEach((slot) => {
    const spec = renderSpec(look[slot]);
    if (spec) Object.assign(options, spec);
  });
  const hat = renderSpec(look.headwearStyle);
  const hair = renderSpec(look.hairStyle);
  if (hat && hat.topVariant) Object.assign(options, hat);
  else if (hair) Object.assign(options, hair);
  return options;
}

function renderAvatar(el, avatar) {
  if (!el || !globalThis.NLDicebear) return;
  try {
    const svg = NLDicebear.render(avatarOptions(avatar));
    if (/<script|foreignObject|\son[a-z]+\s*=/i.test(svg)) return;
    el.innerHTML = svg;
  } catch (error) {
    el.textContent = '';
  }
}
