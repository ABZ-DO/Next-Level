// Im Browsermodus liegt der gemeinsame Katalog in Firebase. Guthaben, Besitz
// und Avatar bleiben im vorhandenen Browser-Spielstand.

let kioskBrowserConfig = {};
let kioskBrowserCatalogCache;
let kioskBrowserReading;
let kioskBrowserLoaded = false;
let kioskBrowserWriteVersion = 0;

const KIOSK_BROWSER_SEASON_ID = /^season-[a-f0-9]{16}$/;
const KIOSK_BROWSER_SLOTS = new Map(NL_KIOSK_DEFAULT.items.map(({ id, slot }) => [id, slot]));

// Older saves can have missing, empty, or legacy slots. Normalize them before
// comparing a draft or checking ownership, without changing the saved state.
function kioskBrowserAvatar(avatar) {
  const next = defaultAvatar();
  if (!avatar) return next;
  const legacy = {
    hairStyle: avatar.hairStyle === 'hair-bald' ? 'hair-none' : '',
    eyes: avatar.expression === 'expr-friendly' ? 'eyes-happy' : '',
    mouth: avatar.expression === 'expr-neutral' ? 'mouth-default' : '',
    clothes: avatar.topStyle,
    clothesColor: avatar.topColor
  };
  for (const slot of Object.keys(next)) {
    if (KIOSK_BROWSER_SLOTS.get(avatar[slot]) === slot) next[slot] = avatar[slot];
    else if (KIOSK_BROWSER_SLOTS.get(legacy[slot]) === slot) next[slot] = legacy[slot];
  }
  if (typeof avatar.seed === 'string' && /^nl-[a-z0-9-]{1,40}$/.test(avatar.seed)) next.seed = avatar.seed;
  return next;
}

function kioskBrowserText(value, max) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max) : '';
}

function kioskBrowserIcon(value) {
  const icon = typeof value === 'string' ? value.trim() : '';
  return icon.length <= 8 && !/[<>&"'`\u0000-\u001f\u007f]/.test(icon) ? icon : '';
}

function kioskBrowserWindow(raw) {
  if (typeof raw?.startsAt !== 'string' || typeof raw?.endsAt !== 'string') return null;
  const start = Date.parse(raw?.startsAt);
  const end = Date.parse(raw?.endsAt);
  return Number.isFinite(start) && end > start
    ? { startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString() } : null;
}

function kioskBrowserDiscount(raw) {
  const percent = raw?.percent;
  if (!Number.isInteger(percent) || percent < 1 || percent > 99) return null;
  if (raw.permanent === true) return { percent, permanent: true };
  const window = kioskBrowserWindow(raw);
  return window ? { percent, permanent: false, ...window } : null;
}

function kioskBrowserAssignment(raw) {
  return typeof raw?.eventId === 'string' && KIOSK_BROWSER_SEASON_ID.test(raw.eventId)
    ? { eventId: raw.eventId } : kioskBrowserWindow(raw);
}

function kioskBrowserEvent(id, raw) {
  const name = kioskBrowserText(raw?.name, 60);
  const window = kioskBrowserWindow(raw);
  return name && window ? { id, name, ...window } : null;
}

function kioskBrowserRevision(raw) {
  return Number.isInteger(raw?.rev) && raw.rev > 0 ? Math.min(raw.rev, 1000000000) : 0;
}

function kioskBrowserAdminItem(item, now, trackWindow = () => {}) {
  const config = kioskBrowserConfig[item.id] || {};
  const priced = !item.isCore && item.basePrice > 0;
  const discount = priced ? kioskBrowserDiscount(config.discount) : null;
  const season = priced ? kioskBrowserAssignment(config.season) : null;
  const eventWindow = season?.eventId ? kioskBrowserWindow(kioskBrowserConfig[season.eventId]) : season;
  const windowActive = (window) => {
    if (!window) return false;
    const start = Date.parse(window.startsAt);
    const end = Date.parse(window.endsAt);
    trackWindow(start, end);
    return start <= now && now < end;
  };
  const discountActive = !!discount && (discount.permanent || windowActive(discount));
  const seasonActive = windowActive(eventWindow);
  const basePrice = priced && Number.isInteger(config.basePrice) && config.basePrice >= 1 && config.basePrice <= 100000
    ? config.basePrice : item.basePrice;
  const name = kioskBrowserText(config.name, 60) || item.name;
  const description = typeof config.description === 'string' ? kioskBrowserText(config.description, 160) : item.description;
  const icon = kioskBrowserIcon(config.icon);
  const hidden = !item.isCore && config.isVisible === false;
  const percent = discountActive ? discount.percent : 0;
  return {
    ...item, name, description, icon, basePrice, priced, percent, discountActive, seasonActive, discount, season,
    price: percent ? Math.max(1, Math.floor((basePrice * (100 - percent) + 50) / 100)) : basePrice,
    isVisible: item.isVisible && !hidden,
    endsAt: percent && !discount.permanent ? discount.endsAt : null,
    version: item.version + kioskBrowserRevision(config),
    changed: !!(name !== item.name || description !== item.description || icon || hidden || basePrice !== item.basePrice || discount || season),
    defaults: { name: item.name, description: item.description, basePrice: item.basePrice }
  };
}

function kioskBrowserCatalog(now = Date.now()) {
  if (kioskBrowserCatalogCache && now >= kioskBrowserCatalogCache.serverTime &&
      (!kioskBrowserCatalogCache.nextAvailabilityAt || now < kioskBrowserCatalogCache.nextAvailabilityAt)) {
    return kioskBrowserCatalogCache;
  }
  const { items, categories } = NL_KIOSK_DEFAULT;
  let nextAvailabilityAt = null;
  function trackWindow(start, end) {
    for (const time of [start, end]) {
      if (time > now && (nextAvailabilityAt === null || time < nextAvailabilityAt)) nextAvailabilityAt = time;
    }
  }
  const catalogItems = items.map((item) => {
    const offer = kioskBrowserAdminItem(item, now, trackWindow);
    const season = offer.season?.eventId ? kioskBrowserConfig[offer.season.eventId] : offer.season;
    return {
      ...offer,
      isVisible: offer.isVisible && (!offer.season || offer.seasonActive),
      season: offer.season ? { endsAt: kioskBrowserWindow(season)?.endsAt || null } : null
    };
  });
  kioskBrowserCatalogCache = { categories, items: catalogItems, nextAvailabilityAt, serverTime: now };
  return kioskBrowserCatalogCache;
}

function refreshBrowserKioskCatalog() {
  if (kioskBrowserReading) return kioskBrowserReading;
  const version = kioskBrowserWriteVersion;
  kioskBrowserReading = Promise.resolve().then(() =>
    nlNetworkDeadline(_db.ref('kioskCatalog').once('value'), 3000)
  ).then((snapshot) => {
    if (version === kioskBrowserWriteVersion) {
      kioskBrowserConfig = snapshot.val() || {};
      kioskBrowserCatalogCache = null;
    }
    return true;
  }).catch(() => false).finally(() => {
    kioskBrowserLoaded = true;
    kioskBrowserReading = null;
  });
  return kioskBrowserReading;
}

function kioskBrowserAdminFail(code) {
  return Object.assign(new Error(code), { code });
}

function kioskBrowserAdminList() {
  const now = Date.now();
  return {
    categories: NL_KIOSK_DEFAULT.categories,
    items: NL_KIOSK_DEFAULT.items.map((item) => kioskBrowserAdminItem(item, now)),
    seasons: Object.keys(kioskBrowserConfig).filter((id) => KIOSK_BROWSER_SEASON_ID.test(id))
      .map((id) => kioskBrowserEvent(id, kioskBrowserConfig[id])).filter(Boolean)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.name.localeCompare(b.name, 'de'))
  };
}

function kioskBrowserItemChanges(item, input) {
  const name = kioskBrowserText(input?.name, 60);
  const description = kioskBrowserText(input?.description, 160);
  const icon = kioskBrowserIcon(input?.icon);
  if (!name) throw kioskBrowserAdminFail('NAME');
  if (typeof input?.icon === 'string' && input.icon.trim() && !icon) throw kioskBrowserAdminFail('ICON');
  const next = {};
  if (name !== item.name) next.name = name;
  if (description !== item.description) next.description = description;
  if (icon) next.icon = icon;
  if (!item.isCore && input.isVisible === false) next.isVisible = false;
  if (!item.isCore && item.basePrice > 0) {
    const price = input.basePrice;
    if (!Number.isInteger(price) || price < 1 || price > 100000) throw kioskBrowserAdminFail('PRICE');
    if (price !== item.basePrice) next.basePrice = price;
    if (input.discount != null) {
      next.discount = kioskBrowserDiscount(input.discount);
      if (!next.discount) throw kioskBrowserAdminFail('DISCOUNT');
    }
    if (input.season != null) {
      next.season = kioskBrowserAssignment(input.season);
      if (!next.season) throw kioskBrowserAdminFail('SEASON_WINDOW');
    }
  } else if (input.season != null) {
    throw kioskBrowserAdminFail('CORE');
  }
  return next;
}

async function kioskBrowserAdminRequest(action, id, input) {
  if (!kioskInBrowser() || !kioskAdminAllowed()) throw kioskBrowserAdminFail('ADMIN');
  const item = NL_KIOSK_DEFAULT.items.find((entry) => entry.id === id);
  let next;
  if (action === 'saveItem' || action === 'resetItem') {
    if (!item) throw kioskBrowserAdminFail('UNKNOWN');
    next = action === 'saveItem' ? kioskBrowserItemChanges(item, input) : {};
  } else if (action === 'saveSeason') {
    if (id && !KIOSK_BROWSER_SEASON_ID.test(id)) throw kioskBrowserAdminFail('SEASON_EVENT');
    const name = kioskBrowserText(input?.name, 60);
    if (!name) throw kioskBrowserAdminFail('NAME');
    const window = kioskBrowserWindow(input);
    if (!window) throw kioskBrowserAdminFail('SEASON_WINDOW');
    next = { name, ...window };
  } else if (action !== 'list') {
    throw kioskBrowserAdminFail('UNKNOWN');
  }

  if (!await refreshBrowserKioskCatalog()) throw kioskBrowserAdminFail('RTDB_READ');
  if (!kioskAdminAllowed()) throw kioskBrowserAdminFail('ADMIN');
  if (action === 'list') return kioskBrowserAdminList();

  const creatingSeason = action === 'saveSeason' && !id;
  if (creatingSeason) {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    id = 'season-' + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  } else if (action === 'saveSeason' && !kioskBrowserEvent(id, kioskBrowserConfig[id])) {
    throw kioskBrowserAdminFail('SEASON_EVENT');
  }
  const eventId = next.season?.eventId;
  if (eventId && !kioskBrowserEvent(eventId, kioskBrowserConfig[eventId])) throw kioskBrowserAdminFail('SEASON_EVENT');

  // Nur den betroffenen Eintrag ändern. Die Transaktion erhöht die Revision
  // auch dann korrekt, wenn derselbe Artikel zwischenzeitlich gespeichert wurde.
  const updatedAt = Date.now();
  const result = await _db.ref('kioskCatalog').child(id).transaction((current) => {
    if (action === 'saveSeason') return creatingSeason && current ? undefined : { id, ...next };
    const preserveSeason = action === 'saveItem' && !Object.hasOwn(input, 'season');
    const season = preserveSeason && kioskBrowserAssignment(current?.season);
    return { ...next, ...(season ? { season } : {}), rev: kioskBrowserRevision(current) + 1, updatedAt };
  }, undefined, false);
  if (!result.committed) throw kioskBrowserAdminFail('RTDB');
  kioskBrowserWriteVersion++;
  kioskBrowserConfig = { ...kioskBrowserConfig, [id]: result.snapshot.val() };
  kioskBrowserCatalogCache = null;
  if (action === 'saveSeason') return { ...kioskBrowserAdminList(), savedSeasonId: id };
  return kioskBrowserAdminItem(item, Date.now());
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
