/**
 * Kontoavatar pro eindeutigem Namen.
 * Die Sitzung nennt den Namen. Der Aufrufer darf keine andere Konto-ID mitgeben.
 */
const { scryptSync, randomBytes, timingSafeEqual } = require('crypto');
const { BY_ID, DEFAULT_AVATAR, STARTER_AVATAR_CHOICES, UNLOCK_XP, CATEGORIES, ITEMS, migrateAvatar } = require('./catalog');
const AVATAR_GENDERS = new Set(['male', 'female', 'divers']);
const KIOSK_ACHIEVEMENTS = ['avatar_anlegen', 'buy_1', 'buy_5', 'buy_10', 'spend_100', 'spend_1k', 'spend_10k'];
const SPEND_KOHLE = { spend_100: 100, spend_1k: 1000, spend_10k: 2500 };

function purchasedIdsOf(account) {
  return Object.keys(account.owned || {}).filter((id) => !!account.owned[id]?.purchaseId);
}

function kohleSpentOf(account) {
  if (Number.isSafeInteger(account.totalKohleSpent) && account.totalKohleSpent >= 0) return account.totalKohleSpent;
  return Object.values(account.purchases || {}).reduce((sum, purchase) => sum + (Number(purchase?.result?.price) || 0), 0);
}

function spendAchievementEarned(account, id) {
  const need = SPEND_KOHLE[id];
  if (!need) return true;
  return purchasedIdsOf(account).length > 0 && kohleSpentOf(account) >= need;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function fail(status, code, extra) {
  const error = new Error(code);
  error.status = status;
  error.code = code;
  Object.assign(error, extra || {});
  return error;
}

function discountIsActive(discount, nowMs) {
  if (!discount) return false;
  if (discount.permanent) return true;
  const start = Date.parse(discount.startsAt);
  const end = Date.parse(discount.endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
  return start <= nowMs && nowMs < end;
}

function finalPrice(basePrice, activePercent) {
  const base = Math.trunc(Number(basePrice));
  const percent = Math.trunc(Number(activePercent) || 0);
  if (base < 0 || percent < 0 || percent > 100) throw fail(400, 'PRICE');
  return Math.floor((base * (100 - percent) + 50) / 100);
}

function offerOf(item, nowMs) {
  const discount = item.discount || null;
  const active = item.isCore ? false : discountIsActive(discount, nowMs);
  const percent = active ? discount.percent : 0;
  let price = item.isCore ? 0 : finalPrice(item.basePrice, percent);
  // Ein Rabatt unter 100 % macht ein Teil nie kostenlos, auch nicht durch Rundung bei kleinen Preisen.
  if (!item.isCore && item.basePrice > 0 && percent > 0 && percent < 100) price = Math.max(1, price);
  return {
    id: item.id,
    category: item.category,
    slot: item.slot,
    name: item.name,
    description: item.description,
    icon: item.icon || '',
    basePrice: item.basePrice,
    price,
    isCore: item.isCore,
    isVisible: item.isVisible,
    hex: item.hex,
    render: item.render,
    percent: item.isCore ? 0 : percent,
    permanent: !!(active && discount && discount.permanent),
    endsAt: active && discount && !discount.permanent ? discount.endsAt : null,
    ...(item.season ? { season: { name: item.season.name, endsAt: item.season.endsAt } } : {}),
    version: item.version
  };
}

function blankAccount(nowMs) {
  return {
    kohle: 0,
    kohleMigrated: false,
    xp: 0,
    totalXP: 0,
    prestige: 0,
    totalKohleSpent: 0,
    accountActivityXP: 0,
    accountActivityKohle: 0,
    kioskUnlockedAt: null,
    kioskUnlockAcknowledgedAt: null,
    owned: {},
    avatar: null,
    avatarVersion: 0,
    purchases: {},
    grants: {},
    grantDay: '',
    grantDayXp: 0,
    discounts: {},
    pinHash: null,
    updatedAt: nowMs
  };
}

function baseAvatar() {
  return { ...clone(DEFAULT_AVATAR), version: 1, updatedAt: 0 };
}

function applyStarterAvatar(account, input, nowMs) {
  const draft = input?.starterAvatar;
  if (!draft || typeof draft !== 'object' || Array.isArray(draft)) return;
  for (const [slot, choices] of Object.entries(STARTER_AVATAR_CHOICES)) {
    const id = draft[slot];
    if (id === undefined || id === DEFAULT_AVATAR[slot]) continue;
    if (!choices.includes(id) || BY_ID[id]?.slot !== slot) throw fail(400, 'STARTER_AVATAR');
    account.avatar[slot] = id;
    if (!BY_ID[id].isCore) account.owned[id] = { acquiredAt: nowMs, source: 'starter' };
  }
}

function owns(account, id) {
  const item = BY_ID[id];
  return !!(item && (item.isCore || item.basePrice === 0 || account.owned[id]));
}

function eligible(account) {
  return account.prestige >= 1 || account.xp >= UNLOCK_XP || !!account.kioskUnlockedAt;
}

function applyProgress(account, input, nowMs) {
  // XP und Prestige kommen nicht aus dem Browser. Der Server hebt sie nur über geprüfte Gutschriften an.
  const clientRevision = Math.max(0, Math.trunc(Number(input && input.adminRevision) || 0));
  if ((account.adminRevision || 0) > clientRevision) return;
  if ((account.xp >= UNLOCK_XP || account.prestige >= 1) && !account.kioskUnlockedAt) {
    account.kioskUnlockedAt = nowMs;
  }
}

function ensureAvatar(account, nowMs) {
  const current = account.avatar;
  const ready = current && current.schemaVersion === 2 && current.style === 'avataaars';
  if (!ready) {
    account.avatar = migrateAvatar(current);
    account.avatar.updatedAt = nowMs;
    account.avatarVersion = Math.max(1, account.avatarVersion || 1);
  }
  // Später ergänzte Slots (Schmuck, Kostüm, Rahmen, Titel) bei bestehenden Avataren auffüllen.
  for (const slot of Object.keys(DEFAULT_AVATAR)) {
    if (BY_ID[DEFAULT_AVATAR[slot]]?.slot === slot && BY_ID[account.avatar[slot]]?.slot !== slot) {
      account.avatar[slot] = DEFAULT_AVATAR[slot];
    } else if (account.avatar[slot] === undefined) account.avatar[slot] = DEFAULT_AVATAR[slot];
  }
  if (!/^nl-[a-f0-9]{16}$/.test(account.avatar.seed || '')) {
    account.avatar.seed = 'nl-' + randomBytes(8).toString('hex');
  }
  return !ready;
}

function normalizePin(value) {
  const pin = String(value || '').trim();
  if (!pin) return '';
  if (!/^\d{4,8}$/.test(pin)) throw fail(400, 'PIN_FORMAT');
  return pin;
}

function hashPin(pin) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(pin, salt, 32).toString('hex');
  return salt + ':' + hash;
}

function pinMatches(stored, pin) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2 || !pin) return false;
  const actual = scryptSync(pin, parts[0], 32);
  const expected = Buffer.from(parts[1], 'hex');
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

function uniStem(name) {
  const letters = (part) =>
    part
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z]/g, '');
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .map(letters)
    .filter(Boolean);
  if (!parts.length) return 'user';
  if (parts.length === 1) return parts[0].slice(0, 5) || 'user';
  return (parts[0].slice(0, 2) + parts[parts.length - 1].slice(0, 3) || 'user').slice(0, 12);
}

function accountExists(account) {
  return !!(account.kohleMigrated || account.avatar || account.pinHash);
}

function seedKohle(account) {
  if (account.kohleMigrated) return;
  account.kohle = 0;
  account.kohleMigrated = true;
}

const GRANT_MAX = 500;
const GRANT_DAY_CAP = 1500;
const PRESTIGE_XP = 5360;
const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' });

function dayKey(nowMs) {
  return new Date(nowMs).toISOString().slice(0, 10);
}

function weekKey(nowMs) {
  const date = new Date(localDay.format(nowMs) + 'T00:00:00Z');
  const thursday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  thursday.setUTCDate(thursday.getUTCDate() + 4 - (thursday.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((thursday - yearStart) / 86400000 + 1) / 7);
  return thursday.getUTCFullYear() + '-W' + String(week).padStart(2, '0');
}

function boostFactor(value) {
  const factor = Number(value);
  return Number.isFinite(factor) && factor >= 0.1 && factor <= 10 ? factor : 1;
}

/** Unabhängige Faktoren auf die Basisbelohnung; Beträge kommen nicht aus einem Kohle-Feld im Browser. */
function resolveGrant(body, nowMs, boost, badge, configured) {
  const kind = String((body && body.kind) || '');
  const xp = Math.trunc(Number(body && body.xp) || 0);
  const id = String((body && body.id) || '');
  const coalOf = (value) => Math.floor(value / 10);
  const reward = (key, base = xp, coal = coalOf(base)) => ({
    id: key,
    base,
    xp: base > 0 ? Math.max(1, Math.round(base * boostFactor(boost?.xp))) : 0,
    kohle: Math.round(coal * boostFactor(boost?.kohle))
  });
  if (kind === 'endspurt' || (kind === 'challenge' && body.slot)) {
    const challenge = kind === 'challenge';
    const slots = { daily: 'personal-daily', weekly: 'personal-weekly', modulDaily: 'modul-daily', modulWeekly: 'modul-weekly' };
    if (challenge && (!Object.hasOwn(slots, body.slot) || (configured && configured.category !== slots[body.slot]))) return null;
    if (!/^[A-Za-z0-9_-]{1,60}$/.test(id)) return null;
    const max = challenge ? 5000 : 1000;
    const base = configured ? configured.xp : xp;
    if (!Number.isInteger(base) || base < 0 || base > (configured ? max : GRANT_MAX)) return null;
    if (!challenge) return { ...reward('play:endspurt-' + id, base), direct: true, trusted: !!configured };
    const period = body.slot === 'weekly' || body.slot === 'modulWeekly' ? weekKey(nowMs) : localDay.format(nowMs);
    const legacy = body.slot === 'daily' || body.slot === 'weekly'
      ? ['play:' + body.slot + '-' + period] : [];
    return { ...reward(body.slot + ':' + period, base), direct: true, trusted: !!configured, legacy };
  }
  if (kind === 'daily' && xp === 75) return reward('daily:' + localDay.format(nowMs));
  if (kind === 'weekly' && xp === 250) return reward('weekly:' + weekKey(nowMs));
  if (kind === 'survey' && xp === 200) return reward('survey');
  if (kind === 'prestige' && xp === 0 && /^[1-5]$/.test(id)) return { id: 'prestige:' + id, prestige: Number(id) };
  if (kind === 'badge' && /^[A-Za-z0-9_-]{1,100}$/.test(body.badgeId || '') &&
      id === body.badgeId && !/^[a-f0-9]{64}$/i.test(id)) {
    if (badge?.deleted) return null;
    const catalog = require('./badge-redemption').badgeBase(body.badgeId, badge, false);
    const fromSetting = (field, max) => badge && Number.isInteger(badge[field]) && badge[field] >= 0 && badge[field] <= max
      ? badge[field] : null;
    const base = fromSetting('xp', 5000) ?? catalog?.xp ?? Math.min(GRANT_MAX, Math.max(0, xp));
    const kohle = fromSetting('kohle', 5000) ?? catalog?.kohle ?? coalOf(base);
    return reward('badge:' + id, base, kohle);
  }
  if (kind === 'revoke' && xp >= 1 && xp <= GRANT_MAX && /^[A-Za-z0-9:_-]{4,80}$/.test(id)) {
    return { id: 'revoke:' + id, xp, kohle: coalOf(xp), revoke: true };
  }
  if (
    (kind === 'code' || kind === 'achievement' || kind === 'easter' || kind === 'challenge' || kind === 'play') &&
    xp >= 1 &&
    xp <= GRANT_MAX &&
    /^[A-Za-z0-9:_-]{4,80}$/.test(id)
  ) {
    return reward(kind + ':' + id);
  }
  return null;
}

function rememberUnlock(account, nowMs) {
  if ((account.xp >= UNLOCK_XP || account.prestige >= 1) && !account.kioskUnlockedAt) {
    account.kioskUnlockedAt = nowMs;
  }
}

function applyGrant(account, grant, nowMs, { trusted = false } = {}) {
  if (!account.grants) account.grants = {};
  if (grant.revoke) {
    if (account.grants[grant.id]) return;
    account.xp = Math.max(0, (account.xp || 0) - grant.xp);
    account.totalXP = Math.max(account.xp, account.totalXP - grant.xp);
    account.kohle = Math.max(0, (account.kohle || 0) - grant.kohle);
    account.grants[grant.id] = { xp: grant.xp, kohle: grant.kohle, revoked: true };
    return;
  }
  if (account.grants[grant.id]) return;
  if (grant.prestige) {
    if ((account.xp || 0) < PRESTIGE_XP || grant.prestige !== (account.prestige || 0) + 1) throw fail(403, 'PRESTIGE');
    account.prestige = grant.prestige;
    account.xp = 0;
    account.grants[grant.id] = { xp: 0, kohle: 0 };
    rememberUnlock(account, nowMs);
    return;
  }
  if (!trusted) {
    const day = localDay.format(nowMs);
    const base = grant.base ?? grant.xp;
    if (account.grantDay !== day) {
      account.grantDay = day;
      account.grantDayXp = 0;
    }
    if ((account.grantDayXp || 0) + Math.min(base, GRANT_DAY_CAP) > GRANT_DAY_CAP) throw fail(429, 'CAP');
    account.grantDayXp += Math.min(base, GRANT_DAY_CAP);
  }
  if (trusted) {
    account.accountActivityXP = (account.accountActivityXP || 0) + grant.xp;
    account.accountActivityKohle = (account.accountActivityKohle || 0) + grant.kohle;
  }
  account.xp = Math.min(5000000, (account.xp || 0) + grant.xp);
  account.totalXP = Math.min(5000000, account.totalXP + grant.xp);
  account.kohle = Math.min(5000000, (account.kohle || 0) + grant.kohle);
  account.grants[grant.id] = { xp: grant.xp, kohle: grant.kohle };
  rememberUnlock(account, nowMs);
}

function publicAccount(account, nowMs) {
  return {
    name: account.name,
    kohle: account.kohle,
    xp: account.xp,
    totalXP: account.totalXP,
    prestige: account.prestige,
    createdAt: account.createdAt || null,
    lastLoginAt: account.lastLoginAt || null,
    module: account.module || '',
    gender: account.gender || null,
    avatarGender: account.avatarGender || null,
    avatarCreated: !!account.avatarCreated,
    avatarStandardSaved: account.avatarStandardSaved === true,
    leaderboardConsent: typeof account.leaderboardConsent === 'boolean' ? account.leaderboardConsent : null,
    lbToggles: Number.isSafeInteger(account.lbToggles) ? account.lbToggles : null,
    undercoverUnlocked: !!account.grants?.['achievement:ach-undercover'],
    shareKiosk: typeof account.shareKiosk === 'boolean' ? account.shareKiosk : null,
    kioskAchievementIds: KIOSK_ACHIEVEMENTS.filter((id) =>
      account.grants?.['achievement:ach-' + id] && spendAchievementEarned(account, id)),
    accountActivityXP: account.accountActivityXP || 0,
    accountActivityKohle: account.accountActivityKohle || 0,
    adminRevision: account.adminRevision || 0,
    kioskUnlockedAt: account.kioskUnlockedAt,
    kioskUnlockAcknowledgedAt: account.kioskUnlockAcknowledgedAt,
    showUnlockPopup: !!(account.kioskUnlockedAt && !account.kioskUnlockAcknowledgedAt),
    ownedIds: Object.keys(account.owned || {}),
    purchasedIds: purchasedIdsOf(account),
    totalKohleSpent: kohleSpentOf(account),
    coreIds: ITEMS.filter((entry) => entry.isCore).map((entry) => entry.id),
    avatar: clone(account.avatar),
    avatarVersion: account.avatarVersion,
    serverTime: nowMs,
    accountVersion: account.accountVersion || 0
  };
}

function leaderboardProfile(account, input, nowMs) {
  const text = (value, limit) => typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f<>]/g, '').slice(0, limit) : '';
  const stat = (value) => Math.max(0, Math.min(5000000, Math.trunc(Number(value) || 0)));
  return {
    name: account.name, xp: stat(account.xp), totalXP: stat(account.totalXP),
    prestige: stat(account.prestige), gender: AVATAR_GENDERS.has(account.gender) ? account.gender : 'female',
    avatar: account.avatar || null, updated: nowMs,
    ...Object.fromEntries(['rank', 'module', 'moduleFull', 'activeTitle', 'activeTitleId', 'titlePos']
      .map((key) => [key, text(input[key], 80)])),
    ...Object.fromEntries(['badges', 'achievements', 'streakFactor', 'streakMax', 'activityPos', 'streakCount',
      'weeklyCount', 'officeMapStreak', 'officeMapTotal'].map((key) => [key, stat(input[key])])),
    showcase: Array.isArray(input.showcase) ? input.showcase.slice(0, 3).filter((item) => item?.id && item?.name)
      .map((item) => ({ id: text(item.id, 80), emoji: text(item.emoji, 16), name: text(item.name, 80), ...(item.secret === true ? { secret: true } : {}) })) : []
  };
}

/* ---------- Kiosk-Verwaltung: Einstellungen je Cosmetic, gelten für alle Konten ---------- */

const CONFIG_TTL_MS = 15000;
const PRICE_MAX = 100000;

function cleanText(value, max) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, max);
}

/** Kurzes Emoji als Icon. Alles, was nach Markup aussieht, fällt weg. */
function cleanIcon(value) {
  const icon = String(value === undefined || value === null ? '' : value).trim();
  if (!icon || icon.length > 8 || /[<>&"'`\u0000-\u001F\u007F]/.test(icon)) return '';
  return icon;
}

function cleanDiscount(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const percent = Math.trunc(Number(raw.percent));
  if (!(percent >= 1 && percent <= 99)) return null;
  if (raw.permanent) return { percent, permanent: true };
  const start = Date.parse(raw.startsAt);
  const end = Date.parse(raw.endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return { percent, permanent: false, startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString() };
}

/** Preis und Rabatt gibt es nur für Teile, die im Auslieferungsstand etwas kosten. */
function isPriced(item) {
  return !item.isCore && item.basePrice > 0;
}

const SEASON_KEY = /^season-[a-f0-9]{16}$/;

function cleanSeasonWindow(raw) {
  const { startsAt, endsAt } = raw || {};
  const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  if (typeof startsAt !== 'string' || typeof endsAt !== 'string' || !iso.test(startsAt) || !iso.test(endsAt)) return null;
  const start = Date.parse(startsAt);
  const end = Date.parse(endsAt);
  return Number.isFinite(start) && Number.isFinite(end) && end > start &&
    new Date(start).toISOString() === startsAt && new Date(end).toISOString() === endsAt ? { startsAt, endsAt } : null;
}

function cleanSeasonAssignment(raw) {
  if (typeof raw?.eventId === 'string' && SEASON_KEY.test(raw.eventId)) return { eventId: raw.eventId };
  return cleanSeasonWindow(raw);
}

/**
 * Gespeicherte Einstellung auf das Erlaubte kürzen. Läuft auch beim Lesen aus der Datenbank,
 * damit ein fremder Eintrag dort weder Preise unter 1 noch Markup in den Kiosk bringt.
 */
function cleanOverride(item, raw) {
  if (!raw || typeof raw !== 'object') return null;
  const next = { rev: Math.max(0, Math.min(1000000000, Math.trunc(Number(raw.rev) || 0))) };
  const name = cleanText(raw.name, 60);
  if (name) next.name = name;
  if (typeof raw.description === 'string') next.description = cleanText(raw.description, 160);
  const icon = cleanIcon(raw.icon);
  if (icon) next.icon = icon;
  if (!item.isCore && raw.isVisible === false) next.isVisible = false;
  if (isPriced(item)) {
    const price = Math.trunc(Number(raw.basePrice));
    if (price >= 1 && price <= PRICE_MAX) next.basePrice = price;
    const discount = cleanDiscount(raw.discount);
    if (discount) next.discount = discount;
    const season = cleanSeasonAssignment(raw.season);
    if (season) next.season = season;
  }
  const updatedAt = Math.trunc(Number(raw.updatedAt) || 0);
  if (updatedAt > 0) next.updatedAt = updatedAt;
  return next;
}

function cleanConfig(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const id of Object.keys(raw)) {
    if (SEASON_KEY.test(id)) {
      const name = cleanText(raw[id]?.name, 60);
      const window = cleanSeasonWindow(raw[id]);
      if (name && window) out[id] = { id, name, ...window };
      continue;
    }
    const item = BY_ID[id];
    if (!item) continue;
    const entry = cleanOverride(item, raw[id]);
    if (entry) out[id] = entry;
  }
  return out;
}

/** Katalogeintrag mit den Einstellungen aus der Verwaltung. Jede Änderung zählt die Version hoch. */
function effectiveItem(item, config) {
  const set = config && config[item.id];
  if (!set) return item;
  const next = { ...item, version: item.version + (set.rev || 0) };
  if (set.name) next.name = set.name;
  if (set.description !== undefined) next.description = set.description;
  if (set.icon) next.icon = set.icon;
  if (set.isVisible === false) next.isVisible = false;
  if (set.basePrice) next.basePrice = set.basePrice;
  if (set.discount) next.discount = set.discount;
  if (set.season) {
    next.season = set.season.eventId
      ? config[set.season.eventId] || { name: 'Saisonartikel', startsAt: null, endsAt: null }
      : { name: 'Saisonartikel', ...set.season };
  }
  return next;
}

function seasonalItem(item, nowMs) {
  if (!item.season) return item;
  return { ...item, isVisible: item.isVisible && discountIsActive(item.season, nowMs) };
}

function catalogPayload(account, nowMs, config) {
  const discounts = account.discounts || {};
  const avatar = account.avatar || {};
  let nextAvailabilityAt = null;
  const items = ITEMS.map((entry) => {
    const item = effectiveItem(entry, config);
    const discount = discounts[entry.id] || item.discount || null;
    for (const window of item.isVisible ? [item.season, discount] : []) {
      for (const time of [Date.parse(window?.startsAt), Date.parse(window?.endsAt)]) {
        if (time > nowMs && (nextAvailabilityAt === null || time < nextAvailabilityAt)) nextAvailabilityAt = time;
      }
    }
    return offerOf({ ...seasonalItem(item, nowMs), discount }, nowMs);
  }).filter((entry) => entry.isVisible || entry.isCore || !!account.owned[entry.id] || avatar[entry.slot] === entry.id);
  return {
    serverTime: nowMs,
    nextAvailabilityAt,
    categories: CATEGORIES,
    items
  };
}

function adminItem(entry, config, nowMs) {
  const set = (config && config[entry.id]) || null;
  const item = effectiveItem(entry, config);
  const offer = offerOf({ ...item, discount: item.discount || null }, nowMs);
  return {
    id: entry.id,
    category: entry.category,
    slot: entry.slot,
    isCore: entry.isCore,
    priced: isPriced(entry),
    name: item.name,
    description: item.description,
    icon: item.icon || '',
    basePrice: item.basePrice,
    isVisible: item.isVisible,
    season: set?.season || null,
    seasonActive: !!item.season && discountIsActive(item.season, nowMs),
    discount: item.discount || null,
    discountActive: offer.percent > 0,
    price: offer.price,
    version: item.version,
    changed: !!set && Object.keys(set).some((key) => key !== 'rev' && key !== 'updatedAt'),
    defaults: { name: entry.name, description: entry.description, basePrice: entry.basePrice }
  };
}

const REWARD_CLAMP = 5000000;
const BADGE_SYNC_ID = /^(?:b_[a-z0-9_]{1,60}|c_[a-z0-9]{4,20})$/;
const ACH_SYNC_ID = /^[a-z0-9_]{1,40}$/;
const BIRTHDAY_BADGE = 'b_d3fd1199ceff2988';

function clampReward(value) {
  return Math.max(0, Math.min(REWARD_CLAMP, Math.trunc(Number(value) || 0)));
}

function rewardIdList(value, pattern) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id) => typeof id === 'string' && pattern.test(id)))].slice(0, 80);
}

function rewardSeen(value) {
  const out = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const [key, row] of Object.entries(value).slice(0, 160)) {
    if (!/^(?:badge|achievement):[A-Za-z0-9_-]{1,80}$/.test(key)) continue;
    const xp = Math.trunc(Number(row?.xp));
    const kohle = Math.trunc(Number(row?.kohle));
    if ([xp, kohle].every((amount) => Number.isInteger(amount) && amount >= 0 && amount <= 5000)) out[key] = { xp, kohle };
  }
  return out;
}

function paidBadgeReward(account, id) {
  const grant = account.grants?.['badge:' + id];
  if (grant && typeof grant === 'object') return { xp: grant.xp || 0, kohle: grant.kohle || 0 };
  const receipts = Object.values(account.badgeSingleReceipts || {}).filter((row) => row?.badgeId === id);
  if (!receipts.length) return null;
  return receipts.reduce((sum, row) => ({
    xp: sum.xp + (Number(row.xp) || 0), kohle: sum.kohle + (Number(row.kohle) || 0)
  }), { xp: 0, kohle: 0 });
}

function paidAchievementReward(account, id) {
  const grant = account.grants?.['achievement:ach-' + id];
  return grant && typeof grant === 'object' ? { xp: grant.xp || 0, kohle: grant.kohle || 0 } : null;
}

/** Gleicht bereits ausgezahlte Katalogbelohnungen an den aktuellen Wert an. */
function reconcileCatalogRewards(account, entries) {
  if (!account.rewardBases || typeof account.rewardBases !== 'object' || Array.isArray(account.rewardBases)) {
    account.rewardBases = {};
  }
  let xp = 0;
  let kohle = 0;
  for (const entry of entries) {
    const key = entry.kind + ':' + entry.id;
    const target = { xp: entry.xp, kohle: entry.kohle };
    const recorded = account.rewardBases[key];
    let deltaXp = 0;
    let deltaKohle = 0;
    if (recorded && Number.isInteger(recorded.xp) && Number.isInteger(recorded.kohle)) {
      deltaXp = target.xp - recorded.xp;
      deltaKohle = target.kohle - recorded.kohle;
    } else {
      const paid = entry.kind === 'badge' ? paidBadgeReward(account, entry.id) : paidAchievementReward(account, entry.id);
      const seen = entry.seen;
      if (!paid && seen && seen.xp >= target.xp && seen.kohle >= target.kohle) {
        account.rewardBases[key] = target;
        continue;
      }
      if (!paid && !seen && !entry.allowMissing) continue;
      const basis = paid || seen || { xp: 0, kohle: 0 };
      if (entry.cap && target.xp > entry.cap && (basis.xp || 0) >= Math.min(entry.cap, target.xp)) {
        account.rewardBases[key] = target;
        continue;
      }
      deltaXp = Math.max(0, target.xp - (basis.xp || 0));
      deltaKohle = Math.max(0, target.kohle - (basis.kohle || 0));
    }
    account.rewardBases[key] = target;
    if (!deltaXp && !deltaKohle) continue;
    account.xp = clampReward((account.xp || 0) + deltaXp);
    account.totalXP = clampReward((account.totalXP || 0) + deltaXp);
    if (account.totalXP < account.xp) account.totalXP = account.xp;
    account.kohle = clampReward((account.kohle || 0) + deltaKohle);
    xp += deltaXp;
    kohle += deltaKohle;
  }
  return { xp, kohle };
}

function createKioskService(store, options) {
  const now = options.now || (() => Date.now());
  const locks = new Map();

  function withName(name, work) {
    const previous = locks.get(name) || Promise.resolve();
    const run = previous.then(work, work);
    locks.set(
      name,
      run.then(
        () => undefined,
        () => undefined
      )
    );
    return run;
  }

  async function load(name) {
    const account = (await store.get(name)) || blankAccount(now());
    account.name = name;
    account.discounts = account.discounts || {};
    account.purchases = account.purchases || {};
    account.owned = account.owned || {};
    // Older accounts did not store their lifetime total. Recover at least the thresholds already reached.
    if (!Number.isFinite(account.totalXP)) {
      account.totalXP = Math.min(5000000, (account.prestige || 0) * PRESTIGE_XP + (account.xp || 0));
    }
    return account;
  }

  async function save(account) {
    account.updatedAt = now();
    account.accountVersion = (account.accountVersion || 0) + 1;
    await store.put(account.name, account);
    return account;
  }

  // Einstellungen aus der Kiosk-Verwaltung. Kurz zwischengespeichert, damit nicht jeder Aufruf doppelt liest.
  let config = {};
  let configAt = 0;
  let configLoading = null;
  let configQueue = Promise.resolve();

  async function loadConfig(force) {
    if (typeof store.getConfig !== 'function') return config;
    if (!force && configAt && Date.now() - configAt < CONFIG_TTL_MS) return config;
    if (!configLoading) {
      configLoading = store
        .getConfig()
        .then(
          (raw) => {
            config = cleanConfig(raw);
            configAt = Date.now();
          },
          () => {
            // Datenbank gerade nicht lesbar: der letzte Stand gilt weiter, in ein paar Sekunden folgt ein neuer Versuch.
            configAt = Date.now() - CONFIG_TTL_MS + 3000;
          }
        )
        .finally(() => {
          configLoading = null;
        });
    }
    await configLoading;
    return config;
  }

  function withConfigWrite(write) {
    const run = configQueue.then(async () => {
      const current = await loadConfig(true);
      return write(current);
    });
    configQueue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  async function saveConfigEntry(current, id, entry) {
    if (typeof store.putConfigItem === 'function') await store.putConfigItem(id, entry);
    config = { ...current, [id]: entry };
    configAt = Date.now();
    return config;
  }

  function writeOverride(id, next, { preserveSeason = false } = {}) {
    return withConfigWrite(async (current) => {
      const previous = current[id];
      const entry = { ...next, rev: (previous?.rev || 0) + 1, updatedAt: now() };
      if (preserveSeason && previous?.season) entry.season = previous.season;
      if (entry.season?.eventId && !current[entry.season.eventId]) throw fail(400, 'SEASON_EVENT');
      return adminItem(BY_ID[id], await saveConfigEntry(current, id, entry), now());
    });
  }

  function adminCatalogPayload(current) {
    const time = now();
    return {
      serverTime: time,
      categories: CATEGORIES,
      seasons: Object.values(current).filter((entry) => entry.id && SEASON_KEY.test(entry.id))
        .sort((a, b) => b.startsAt.localeCompare(a.startsAt) || a.name.localeCompare(b.name, 'de')),
      items: ITEMS.map((entry) => adminItem(entry, current, time))
    };
  }

  return {
    async lookup(name) {
      const account = await store.get(name);
      const exists = !!(account && accountExists(account));
      return { exists, pinSet: !!(exists && account.pinHash) };
    },

    async suggest(name) {
      const stem = uniStem(name);
      for (let n = 1; n <= 999; n += 1) {
        const candidate = stem + String(n).padStart(3, '0');
        const account = await store.get(candidate);
        if (!account || !accountExists(account)) return { suggestion: candidate };
      }
      throw fail(409, 'NO_NAME');
    },

    async setPin(name, pin, oldPin) {
      const raw = String(pin || '').trim();
      if (!/^\d{4,8}$/.test(raw)) throw fail(400, 'PIN_FORMAT');
      return withName(name, async () => {
        const account = await load(name);
        if (!accountExists(account)) throw fail(404, 'NO_ACCOUNT');
        if (account.pinHash && !pinMatches(account.pinHash, String(oldPin || '').trim())) {
          throw fail(401, 'PIN_WRONG');
        }
        account.pinHash = hashPin(raw);
        await save(account);
        return { pinSet: true };
      });
    },

    async open(name, input) {
      return withName(name, async () => {
        const account = await load(name);
        const exists = accountExists(account);
        const rawPin = String((input && input.pin) || '').trim();
        if (exists && account.pinHash) {
          if (!rawPin) throw fail(401, 'PIN_REQUIRED');
          if (!/^\d{4,8}$/.test(rawPin) || !pinMatches(account.pinHash, rawPin)) throw fail(401, 'PIN_WRONG');
        } else if (!exists && rawPin) {
          if (!/^\d{4,8}$/.test(rawPin)) throw fail(400, 'PIN_FORMAT');
          account.pinHash = hashPin(rawPin);
        }
        const created = !exists;
        seedKohle(account, input || {});
        applyProgress(account, input || {}, now());
        ensureAvatar(account, now());
        const loginAt = now();
        if (created) {
          applyStarterAvatar(account, input, loginAt);
          if (AVATAR_GENDERS.has(input?.gender)) {
            account.gender = input.gender;
            account.avatarGender = input.gender;
          }
          account.avatarCreated = !!input?.starterAvatar && typeof input.starterAvatar === 'object' &&
            !Array.isArray(input.starterAvatar);
          account.createdAt = loginAt;
        }
        account.lastLoginAt = loginAt;
        await save(account);
        return {
          created,
          pinSet: !!account.pinHash,
          ...publicAccount(account, now()),
          catalog: catalogPayload(account, now(), await loadConfig())
        };
      });
    },

    async read(name) {
      return withName(name, async () => {
        const account = await load(name);
        if (!account.kohleMigrated && !account.avatar) throw fail(404, 'NO_ACCOUNT');
        return { pinSet: !!account.pinHash, ...publicAccount(account, now()), catalog: catalogPayload(account, now(), await loadConfig()) };
      });
    },

    async progressSnapshot(name) {
      const account = await load(name);
      if (!accountExists(account)) throw fail(404, 'NO_ACCOUNT');
      return publicAccount(account, now());
    },

    async setLeaderboardConsent(name, participate, { legacyToggles, profile } = {}) {
      if (typeof participate !== 'boolean') throw fail(400, 'CONSENT');
      if (typeof store.setLeaderboardConsent !== 'function') throw fail(503, 'CONSENT_UNAVAILABLE');
      return withName(name, async () => {
        const account = await load(name);
        if (!accountExists(account)) throw fail(404, 'NO_ACCOUNT');
        const savedToggles = Number.isSafeInteger(account.lbToggles)
          ? account.lbToggles : Math.max(0, Math.min(10, Math.trunc(Number(legacyToggles) || 0)));
        const lbToggles = savedToggles + Number((account.leaderboardConsent === true) !== participate);
        const accountVersion = (account.accountVersion || 0) + 1;
        const published = await store.setLeaderboardConsent(name, participate, accountVersion, lbToggles,
          participate && profile ? leaderboardProfile(account, profile, now()) : null);
        return { leaderboardConsent: participate, lbToggles, accountVersion, published: published === true };
      });
    },

    async adminAccountActivity(name, includeWallet = false) {
      const account = await store.get(name);
      if (!account || !accountExists(account)) throw fail(404, 'NO_ACCOUNT');
      return {
        createdAt: account.createdAt || null,
        lastLoginAt: account.lastLoginAt || null,
        ...(includeWallet && Number.isSafeInteger(account.kohle) && account.kohle >= 0 ? { kohle: account.kohle } : {})
      };
    },

    async accountStats() {
      if (typeof store.listAccounts !== 'function') throw fail(503, 'STATS_UNAVAILABLE');
      const byDay = {};
      let total = 0;
      for (const account of await store.listAccounts()) {
        if (!account || !accountExists(account)) continue;
        total++;
        if (!(account.createdAt > 0) || !Number.isFinite(account.createdAt)) continue;
        const key = localDay.format(account.createdAt);
        byDay[key] = (byDay[key] || 0) + 1;
      }
      return { total, byDay };
    },

    async accountNames() {
      if (typeof store.listAccounts !== 'function') throw fail(503, 'ACCOUNTS_UNAVAILABLE');
      return (await store.listAccounts()).filter((account) => account && accountExists(account) && account.name)
        .map((account) => account.name);
    },

    async acknowledgeUnlock(name) {
      return withName(name, async () => {
        const account = await load(name);
        if (!account.kioskUnlockedAt) throw fail(403, 'LOCKED');
        if (!account.kioskUnlockAcknowledgedAt) account.kioskUnlockAcknowledgedAt = now();
        await save(account);
        return publicAccount(account, now());
      });
    },

    async purchase(name, body, admin = false) {
      return withName(name, async () => {
        const account = await load(name);
        if (!admin && !eligible(account)) throw fail(403, 'LOCKED');
        const listed = BY_ID[body && body.cosmeticId];
        if (!listed) throw fail(404, 'UNKNOWN');
        // Name, Preis, Sichtbarkeit und Rabatt kommen aus der Kiosk-Verwaltung.
        const item = effectiveItem(listed, await loadConfig());
        const key = String((body && body.idempotencyKey) || '').slice(0, 80);
        if (!/^[A-Za-z0-9_-]{8,80}$/.test(key)) throw fail(400, 'IDEMPOTENCY');
        const previous = account.purchases[key];
        if (previous) {
          if (previous.cosmeticId !== item.id || previous.expectedPrice !== body.expectedPrice) {
            throw fail(409, 'IDEMPOTENCY_MISMATCH');
          }
          return { replay: true, ...previous.result, account: publicAccount(account, now()) };
        }
        if (owns(account, item.id)) {
          return { alreadyOwned: true, account: publicAccount(account, now()) };
        }
        if (!item.isVisible) throw fail(403, 'HIDDEN');
        const time = now();
        if (!seasonalItem(item, time).isVisible) throw fail(403, 'SEASON_CLOSED');
        const offer = offerOf({ ...item, discount: account.discounts[item.id] || item.discount || null }, time);
        if (offer.version !== Math.trunc(Number(body.catalogVersion))) {
          throw fail(409, 'PRICE_CHANGED', { offer });
        }
        if (Math.trunc(Number(body.expectedPrice)) !== offer.price) {
          throw fail(409, 'PRICE_CHANGED', { offer });
        }
        if (account.kohle < offer.price) throw fail(402, 'FUNDS');
        account.kohle -= offer.price;
        account.totalKohleSpent = publicAccount(account, time).totalKohleSpent + offer.price;
        const purchaseId = key;
        account.owned[item.id] = { acquiredAt: now(), purchaseId };
        const result = { cosmeticId: item.id, price: offer.price, purchaseId, kohle: account.kohle };
        account.purchases[key] = { cosmeticId: item.id, expectedPrice: offer.price, result };
        const keys = Object.keys(account.purchases);
        if (keys.length > 40) delete account.purchases[keys[0]];
        await save(account);
        return { ...result, account: publicAccount(account, now()) };
      });
    },

    async saveAvatar(name, body, admin = false) {
      return withName(name, async () => {
        const account = await load(name);
        const incoming = body && body.avatar;
        if (!incoming || incoming.schemaVersion !== 2 || incoming.style !== 'avataaars' || incoming.assetVersion !== 1) {
          throw fail(400, 'SCHEMA');
        }
        const expected = Math.trunc(Number(body.expectedVersion));
        if (expected !== account.avatarVersion) throw fail(409, 'VERSION');
        const next = baseAvatar();
        next.seed = account.avatar && account.avatar.seed ? account.avatar.seed : 'nl-' + randomBytes(8).toString('hex');
        const skip = new Set(['schemaVersion', 'assetVersion', 'style', 'styleVersion', 'seed']);
        let paid = false;
        for (const slot of Object.keys(DEFAULT_AVATAR)) {
          if (skip.has(slot)) continue;
          const id = incoming[slot];
          const item = BY_ID[id];
          if (!item || item.slot !== slot) throw fail(400, 'SLOT');
          if (account.avatar?.[slot] !== id && !owns(account, id)) throw fail(403, 'NOT_OWNED');
          if (item.basePrice > 0 && account.owned[id]?.source !== 'starter' && account.avatar?.[slot] !== id) paid = true;
          next[slot] = id;
        }
        const tint = String(incoming.beardTint || '').replace('#', '').toLowerCase();
        if (/^[0-9a-f]{6}$/.test(tint) && (next.costume === 'costume-santa-beard' || next.costume === 'costume-santa')) {
          next.beardTint = tint;
        }
        if (paid && !admin && !eligible(account)) throw fail(403, 'LOCKED');
        const standard = BY_ID[body.standardPart];
        if ((admin || eligible(account)) && standard?.isCore && standard.basePrice === 0 &&
            next[standard.slot] === standard.id && account.avatar?.[standard.slot] !== standard.id) {
          account.avatarStandardSaved = true;
        }
        next.version = account.avatarVersion + 1;
        next.updatedAt = now();
        account.avatar = next;
        account.avatarVersion = next.version;
        if (AVATAR_GENDERS.has(body.avatarGender)) {
          account.avatarGender = body.avatarGender;
          account.avatarCreated = true;
        }
        await save(account);
        return publicAccount(account, now());
      });
    },

    async reportProgress(name, body) {
      return withName(name, async () => {
        const account = await load(name);
        if (!accountExists(account)) throw fail(404, 'NO_ACCOUNT');
        if (AVATAR_GENDERS.has(body?.gender)) account.gender = body.gender;
        if (typeof body?.shareKiosk === 'boolean' && (body.migrateShareKiosk !== true || account.shareKiosk == null)) {
          account.shareKiosk = body.shareKiosk;
        }
        if (!Number.isSafeInteger(account.lbToggles) && Number.isSafeInteger(body?.migrateLbToggles) && body.migrateLbToggles > 0) {
          account.lbToggles = Math.min(10, body.migrateLbToggles);
        }
        applyProgress(account, body || {}, now());
        await save(account);
        return publicAccount(account, now());
      });
    },

    async syncCatalogRewards(name, body) {
      return withName(name, async () => {
        const account = await load(name);
        if (!accountExists(account)) throw fail(404, 'NO_ACCOUNT');
        const { badgeBase } = require('./badge-redemption');
        const { ACHIEVEMENT_XP } = require('./reward-catalog');
        const seen = rewardSeen(body?.seen);
        const badgeIds = new Set(rewardIdList(body?.badges, BADGE_SYNC_ID));
        for (const key of Object.keys(account.grants || {})) {
          if (key.startsWith('badge:')) badgeIds.add(key.slice(6));
        }
        for (const receipt of Object.values(account.badgeSingleReceipts || {})) {
          if (receipt?.badgeId) badgeIds.add(receipt.badgeId);
        }
        const entries = [];
        for (const id of badgeIds) {
          if (!BADGE_SYNC_ID.test(id)) continue;
          const setting = typeof store.getBadgeSetting === 'function' ? await store.getBadgeSetting(id) : null;
          if (setting?.deleted) continue;
          const base = badgeBase(id, setting, false);
          if (!base) continue;
          entries.push({
            kind: 'badge', id, xp: base.xp, kohle: base.kohle,
            allowMissing: id === BIRTHDAY_BADGE, seen: seen['badge:' + id]
          });
        }
        const achievementIds = new Set(rewardIdList(body?.achievements, ACH_SYNC_ID));
        for (const key of Object.keys(account.grants || {})) {
          if (key.startsWith('achievement:ach-')) achievementIds.add(key.slice('achievement:ach-'.length));
        }
        for (const id of achievementIds) {
          if (!Number.isInteger(ACHIEVEMENT_XP[id])) continue;
          const xp = ACHIEVEMENT_XP[id];
          entries.push({
            kind: 'achievement', id, xp, kohle: Math.floor(xp / 10), cap: 500, seen: seen['achievement:' + id]
          });
        }
        const rewardAdjust = reconcileCatalogRewards(account, entries);
        if (rewardAdjust.xp || rewardAdjust.kohle) account.accountVersion = (account.accountVersion || 0) + 1;
        await save(account);
        return { ...publicAccount(account, now()), rewardAdjust };
      });
    },

    async credit(name, body) {
      return withName(name, async () => {
        const account = await load(name);
        if (!accountExists(account)) throw fail(404, 'NO_ACCOUNT');
        const boost = !['prestige', 'revoke'].includes(body?.kind) && typeof store.getBoost === 'function'
          ? await store.getBoost() : null;
        const badge = body?.kind === 'badge' && /^[A-Za-z0-9_-]{1,100}$/.test(body.badgeId || '') &&
          typeof store.getBadgeSetting === 'function' ? await store.getBadgeSetting(body.badgeId) : null;
        const validId = /^[A-Za-z0-9_-]{1,60}$/.test(body?.id || '');
        const configured = !validId ? null : body.kind === 'endspurt' ? await store.getEndspurtItem?.(body.id) :
          body.kind === 'challenge' && body.slot ? await store.getChallenge?.(body.id) : null;
        const time = now();
        const grant = resolveGrant(body, time, boost, badge, configured);
        if (!grant) throw fail(400, 'CREDIT');
        if (body.kind === 'achievement') {
          const threshold = { 'ach-buy_1': 1, 'ach-buy_5': 5, 'ach-buy_10': 10 }[body.id];
          if (threshold && publicAccount(account, time).purchasedIds.length < threshold) throw fail(403, 'PURCHASE_COUNT');
          if (body.id === 'ach-undercover' && (account.lbToggles || 0) < 10) throw fail(403, 'CONSENT_COUNT');
          if (body.id === 'ach-avatar_anlegen' && !account.avatarStandardSaved && !account.grants?.['achievement:ach-avatar_anlegen']) {
            throw fail(403, 'AVATAR_NOT_SAVED');
          }
          const spendId = String(body.id || '').startsWith('ach-') ? body.id.slice(4) : '';
          if (SPEND_KOHLE[spendId] && !spendAchievementEarned(account, spendId)) throw fail(403, 'SPEND');
        }
        const prior = account.grants?.[grant.id] || grant.legacy?.map((id) => account.grants?.[id]).find(Boolean);
        if (!prior || !grant.direct) {
          applyGrant(account, grant, time, { trusted: grant.trusted === true });
          if (grant.direct && !grant.trusted) {
            account.accountActivityXP = (account.accountActivityXP || 0) + grant.xp;
            account.accountActivityKohle = (account.accountActivityKohle || 0) + grant.kohle;
          }
        }
        await save(account);
        const response = publicAccount(account, now());
        return grant.direct ? { ...response, reward: prior || account.grants[grant.id], replay: !!prior } : response;
      });
    },

    async creditActivity(name, grant) {
      if (!/^[A-Za-z0-9:_.-]{4,160}$/.test(grant?.id || '') ||
          ![grant.xp, grant.kohle].every((value) => Number.isInteger(value) && value >= 0 && value <= 5000)) {
        throw fail(400, 'CREDIT');
      }
      return withName(name, async () => {
        const time = now();
        const apply = (account) => {
          if (!account || !accountExists(account)) throw fail(404, 'NO_ACCOUNT');
          if (account.grants?.[grant.id]) return account;
          if (!Number.isFinite(account.totalXP)) {
            account.totalXP = (account.prestige || 0) * PRESTIGE_XP + (account.xp || 0);
          }
          applyGrant(account, grant, time, { trusted: true });
          account.updatedAt = time;
          account.accountVersion = (account.accountVersion || 0) + 1;
          return account;
        };
        let account;
        if (typeof store.updateAccount === 'function') account = await store.updateAccount(name, apply);
        else {
          account = apply(await store.get(name));
          await store.put(name, account);
        }
        account.owned ||= {};
        return publicAccount(account, time);
      });
    },

    async badgeRedemptionAccount(name) {
      return withName(name, async () => {
        const id = randomBytes(16).toString('hex');
        const identify = (account) => {
          if (!account || !accountExists(account)) throw fail(404, 'NO_ACCOUNT');
          return account.badgeRedemptionId ? undefined : { ...account, badgeRedemptionId: id };
        };
        const account = await store.updateBadgeAccount(name, identify);
        return account.badgeRedemptionId;
      });
    },

    async creditSingleBadge(name, hash, claim) {
      return withName(name, async () => {
        const time = now();
        const account = await store.updateBadgeAccount(name, (current) => {
          if (!current || current.badgeRedemptionId !== claim.owner) throw fail(409, 'BADGE_ACCOUNT');
          if (current.badgeSingleReceipts?.[hash]) return undefined;
          const receipts = current.badgeSingleReceipts ||= {};
          if (!claim.repeatable && (current.grants?.['badge:' + claim.badgeId] ||
              Object.values(receipts).some((receipt) => receipt.badgeId === claim.badgeId))) {
            throw fail(409, 'BADGE_OWNED');
          }
          if (!Number.isFinite(current.totalXP)) {
            current.totalXP = (current.prestige || 0) * PRESTIGE_XP + (current.xp || 0);
          }
          const { xp, kohle, badgeId, badge } = claim;
          applyGrant(current, { id: 'badge-single:' + hash, xp, kohle }, time, { trusted: true });
          receipts[hash] = { hash, badgeId, xp, kohle, ts: time, ...(badge ? { badge } : {}) };
          current.accountVersion = (current.accountVersion || 0) + 1;
          current.updatedAt = time;
          return current;
        });
        const redemption = account?.badgeSingleReceipts?.[hash];
        if (!redemption) throw fail(503, 'BADGE_RETRY');
        const count = claim.repeatable
          ? Object.values(account.badgeSingleReceipts).filter((receipt) => receipt.badgeId === claim.badgeId).length
          : 0;
        return { account: publicAccount({ ...account, owned: account.owned || {} }, time), redemption: { ...redemption, count } };
      });
    },

    async adminManage(body) {
      const name = String((body && body.name) || '').trim();
      if (!name) throw fail(400, 'NAME');
      return withName(name, async () => {
        let account = await load(name);
        if (!accountExists(account)) throw fail(404, 'NO_ACCOUNT');
        const nextName = String((body && body.nextName) || '').trim();
        if (nextName && nextName !== name) {
          const target = await store.get(nextName);
          if (target && accountExists(target)) throw fail(409, 'NAME_TAKEN');
          account.name = nextName;
          await store.put(nextName, account);
          await store.remove(name);
          account = await load(nextName);
        }
        if (body && body.module) account.module = String(body.module).slice(0, 80);
        if (body && body.xpDelta !== undefined && body.xpDelta !== null && body.xpDelta !== '') {
          const delta = Math.max(-5000000, Math.min(5000000, Math.trunc(Number(body.xpDelta) || 0)));
          const before = account.xp || 0;
          account.xp = Math.max(0, Math.min(5000000, (account.xp || 0) + delta));
          account.totalXP = Math.max(account.xp, Math.min(5000000, account.totalXP + account.xp - before));
          if ((account.xp >= UNLOCK_XP || account.prestige >= 1) && !account.kioskUnlockedAt) {
            account.kioskUnlockedAt = now();
          }
        }
        if (body && body.unlockKiosk) {
          // Nur die Freischaltung: Der Spielstand am Gerät bleibt maßgeblich, daher keine neue Revision.
          // Das YEAHH-Fenster bleibt Azubis vorbehalten, die Rang 7 wirklich erreichen.
          if (!account.kioskUnlockedAt) account.kioskUnlockedAt = now();
          if (!account.kioskUnlockAcknowledgedAt) account.kioskUnlockAcknowledgedAt = account.kioskUnlockedAt;
        } else {
          account.adminRevision = (account.adminRevision || 0) + 1;
        }
        let pin = '';
        if (body && body.resetPin) {
          pin = String(1000 + Math.floor(Math.random() * 9000));
          account.pinHash = hashPin(pin);
        }
        let code = '';
        if (body && body.makeCode) {
          const xp = Math.max(1, Math.min(5000, Math.trunc(Number(body.codeXp) || 50)));
          code = 'NL' + randomBytes(4).toString('hex').toUpperCase();
          if (!account.personalCodes) account.personalCodes = {};
          account.personalCodes[code] = { xp, used: false, createdAt: now() };
        }
        await save(account);
        return { ...publicAccount(account, now()), pin, code };
      });
    },

    async redeemPersonalCode(name, code) {
      const token = String(code || '').trim().toUpperCase();
      if (!/^NL[A-F0-9]{8}$/.test(token)) throw fail(404, 'UNKNOWN');
      return withName(name, async () => {
        const account = await load(name);
        const entry = account.personalCodes && account.personalCodes[token];
        if (!entry || entry.used) throw fail(404, 'UNKNOWN');
        entry.used = true;
        account.xp = Math.min(5000000, (account.xp || 0) + entry.xp);
        account.totalXP = Math.min(5000000, account.totalXP + entry.xp);
        account.kohle = Math.min(5000000, (account.kohle || 0) + Math.floor(entry.xp / 10));
        if ((account.xp >= UNLOCK_XP || account.prestige >= 1) && !account.kioskUnlockedAt) {
          account.kioskUnlockedAt = now();
        }
        account.adminRevision = (account.adminRevision || 0) + 1;
        await save(account);
        return { granted: entry.xp, ...publicAccount(account, now()) };
      });
    },

    async deleteAccount(name) {
      return withName(name, async () => {
        await store.remove(name);
        return { ok: true };
      });
    },

    async rename(name, nextName) {
      return withName(name, async () => {
        if (name === nextName) return (await load(name)) && publicAccount(await load(name), now());
        const target = await store.get(nextName);
        if (target && target.kohleMigrated) throw fail(409, 'NAME_TAKEN');
        const account = await load(name);
        if (!account.kohleMigrated) throw fail(404, 'NO_ACCOUNT');
        account.name = nextName;
        await store.put(nextName, account);
        await store.remove(name);
        return publicAccount(account, now());
      });
    },

    async setDiscount(name, cosmeticId, discount, admin) {
      if (!admin) throw fail(403, 'ADMIN');
      const item = BY_ID[cosmeticId];
      if (!item) throw fail(404, 'UNKNOWN');
      if (item.isCore) throw fail(403, 'CORE');
      return withName(name, async () => {
        const account = await load(name);
        account.discounts[cosmeticId] = discount;
        await save(account);
        return offerOf({ ...item, discount }, now());
      });
    },

    /** Kiosk-Verwaltung: alle Cosmetics mit Auslieferungsstand und aktueller Einstellung. */
    async adminCatalog() {
      return adminCatalogPayload(await loadConfig(true));
    },

    async adminSaveSeason(id, body) {
      const name = cleanText(body?.name, 60);
      if (!name) throw fail(400, 'NAME');
      const window = cleanSeasonWindow(body);
      if (!window) throw fail(400, 'SEASON_WINDOW');
      return withConfigWrite(async (current) => {
        if (id !== null && (!SEASON_KEY.test(id) || !current[id])) throw fail(404, 'SEASON_EVENT');
        const key = id || 'season-' + randomBytes(8).toString('hex');
        const updated = await saveConfigEntry(current, key, { id: key, name, ...window });
        return { ...adminCatalogPayload(updated), savedSeasonId: key };
      });
    },

    /** Kiosk-Verwaltung: Name, Beschreibung, Icon, Preis, Sichtbarkeit und Sonderangebot eines Cosmetics. */
    async adminSaveItem(id, body) {
      const item = BY_ID[id];
      if (!item) throw fail(404, 'UNKNOWN');
      const input = body && typeof body === 'object' ? body : {};
      const name = cleanText(input.name, 60);
      if (!name) throw fail(400, 'NAME');
      const description = cleanText(input.description, 160);
      const iconRaw = String(input.icon === undefined || input.icon === null ? '' : input.icon).trim();
      const icon = cleanIcon(iconRaw);
      if (iconRaw && !icon) throw fail(400, 'ICON');
      // Gespeichert wird nur, was vom Auslieferungsstand abweicht.
      const next = {};
      if (name !== item.name) next.name = name;
      if (description !== item.description) next.description = description;
      if (icon) next.icon = icon;
      if (!item.isCore && input.isVisible === false) next.isVisible = false;
      if (isPriced(item)) {
        const price = Math.trunc(Number(input.basePrice));
        if (!(price >= 1 && price <= PRICE_MAX)) throw fail(400, 'PRICE');
        if (price !== item.basePrice) next.basePrice = price;
        if (input.discount) {
          const discount = cleanDiscount(input.discount);
          if (!discount) throw fail(400, 'DISCOUNT');
          next.discount = discount;
        }
        if (input.season != null) {
          const season = cleanSeasonAssignment(input.season);
          if (!season) throw fail(400, 'SEASON_WINDOW');
          next.season = season;
        }
      } else if (input.season != null) {
        throw fail(403, 'CORE');
      }
      return writeOverride(id, next, { preserveSeason: !Object.hasOwn(input, 'season') });
    },

    /** Kiosk-Verwaltung: zurück auf den Auslieferungsstand. */
    async adminResetItem(id) {
      if (!BY_ID[id]) throw fail(404, 'UNKNOWN');
      return writeOverride(id, {});
    }
  };
}

module.exports = {
  createKioskService,
  boostFactor,
  discountIsActive,
  finalPrice,
  blankAccount,
  eligible,
  reconcileCatalogRewards
};
