// GitHub Pages hat keine Konto-API. Nur der öffentliche Katalog kommt hier aus
// Firebase; Guthaben, Besitz und Avatar bleiben im vorhandenen Browser-Spielstand.

let kioskBrowserConfig = {};
let kioskBrowserCatalogCache;
let kioskBrowserReading;
let kioskBrowserLoaded = false;

const kioskAvatarSlotsById = new Map(NL_KIOSK_DEFAULT.items.map(({ id, slot }) => [id, slot]));

// Saved profiles and leaderboard rows may have empty or legacy slots after sanitization.
// Fill them without rewriting the saved look or accidentally using the try-on draft.
function normalizeKioskAvatar(avatar) {
  const next = defaultAvatar();
  if (!avatar) return next;
  const legacy = {
    hairStyle: avatar.hairStyle === 'hair-bald' ? 'hair-none' : '',
    eyes: avatar.expression === 'expr-friendly' ? 'eyes-happy' : '',
    mouth: { 'expr-neutral': 'mouth-default', 'expr-friendly': 'mouth-smile', 'expr-smile': 'mouth-smile' }[avatar.expression],
    clothes: avatar.topStyle,
    clothesColor: avatar.topColor
  };
  for (const slot of Object.keys(next)) {
    if (kioskAvatarSlotsById.get(avatar[slot]) === slot) next[slot] = avatar[slot];
    else if (kioskAvatarSlotsById.get(legacy[slot]) === slot) next[slot] = legacy[slot];
  }
  if (typeof avatar.seed === 'string' && /^nl-[a-z0-9-]{1,40}$/.test(avatar.seed)) next.seed = avatar.seed;
  const tint = String(avatar.beardTint || '').replace('#', '').toLowerCase();
  if (/^[0-9a-f]{6}$/.test(tint)) next.beardTint = tint;
  return next;
}

function kioskBrowserCatalog(now = Date.now()) {
  if (kioskBrowserCatalogCache && now >= kioskBrowserCatalogCache.serverTime &&
      (!kioskBrowserCatalogCache.nextAvailabilityAt || now < kioskBrowserCatalogCache.nextAvailabilityAt)) {
    return kioskBrowserCatalogCache;
  }
  const { items, categories } = NL_KIOSK_DEFAULT;
  let nextAvailabilityAt = null;
  function windowActive(window) {
    const start = Date.parse(window?.startsAt);
    const end = Date.parse(window?.endsAt);
    if (!Number.isFinite(start) || !(end > start)) return false;
    for (const time of [start, end]) {
      if (time > now && (nextAvailabilityAt === null || time < nextAvailabilityAt)) nextAvailabilityAt = time;
    }
    return start <= now && now < end;
  }
  const catalogItems = items.map((item) => {
    const config = kioskBrowserConfig[item.id] || {};
    const priced = !item.isCore && item.basePrice > 0;
    const discount = priced && config.discount;
    const active = discount && (discount.permanent === true || windowActive(discount));
    const percent = active && Number.isInteger(discount.percent) && discount.percent > 0 && discount.percent < 100
      ? discount.percent : 0;
    const basePrice = priced && Number.isInteger(config.basePrice) && config.basePrice >= 1 && config.basePrice <= 100000
      ? config.basePrice : item.basePrice;
    const assignment = priced && config.season;
    const season = assignment?.eventId
      ? (/^season-[a-f0-9]{16}$/.test(assignment.eventId) && kioskBrowserConfig[assignment.eventId]) || {}
      : assignment;
    return {
      ...item,
      name: typeof config.name === 'string' && config.name.trim() ? config.name.trim().slice(0, 60) : item.name,
      description: typeof config.description === 'string' ? config.description.slice(0, 160) : item.description,
      icon: typeof config.icon === 'string' ? config.icon.slice(0, 8) : '',
      basePrice,
      price: percent ? Math.max(1, Math.floor((basePrice * (100 - percent) + 50) / 100)) : basePrice,
      percent,
      isVisible: item.isVisible && (item.isCore || config.isVisible !== false) && (!season || windowActive(season)),
      endsAt: percent && !discount.permanent ? discount.endsAt : null,
      ...(season ? { season: { endsAt: season.endsAt } } : {})
    };
  });
  kioskBrowserCatalogCache = { categories, items: catalogItems, nextAvailabilityAt, serverTime: now };
  return kioskBrowserCatalogCache;
}

function refreshBrowserKioskCatalog() {
  if (kioskBrowserReading) return kioskBrowserReading;
  kioskBrowserReading = Promise.resolve().then(() =>
    nlNetworkDeadline(_db.ref('kioskCatalog').once('value'), 3000)
  ).then((snapshot) => {
    kioskBrowserConfig = snapshot.val() || {};
    kioskBrowserCatalogCache = null;
    return true;
  }).catch(() => false).finally(() => {
    kioskBrowserLoaded = true;
    kioskBrowserReading = null;
  });
  return kioskBrowserReading;
}

function persistBrowserKiosk(fields) {
  const previous = Object.fromEntries(Object.keys(fields).map((key) => [key, state[key]]));
  Object.assign(state, fields);
  try {
    saveState({ syncKiosk: false });
  } catch (error) {
    Object.assign(state, previous);
    throw error;
  }
}
