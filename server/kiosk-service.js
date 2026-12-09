/**
 * Kontoavatar pro eindeutigem Namen.
 * Die Sitzung nennt den Namen. Der Aufrufer darf keine andere Konto-ID mitgeben.
 */
const { scryptSync, randomBytes, timingSafeEqual } = require('crypto');
const { BY_ID, DEFAULT_AVATAR, UNLOCK_XP, CATEGORIES, ITEMS, migrateAvatar } = require('./catalog');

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
    version: item.version
  };
}

function blankAccount(nowMs) {
  return {
    kohle: 0,
    kohleMigrated: false,
    xp: 0,
    prestige: 0,
    kioskUnlockedAt: null,
    kioskUnlockAcknowledgedAt: null,
    owned: {},
    avatar: null,
    avatarVersion: 0,
    purchases: {},
    discounts: {},
    pinHash: null,
    updatedAt: nowMs
  };
}

function baseAvatar() {
  return { ...clone(DEFAULT_AVATAR), version: 1, updatedAt: 0 };
}

function owns(account, id) {
  const item = BY_ID[id];
  return !!(item && (item.isCore || item.basePrice === 0 || account.owned[id]));
}

function eligible(account) {
  return account.prestige >= 1 || account.xp >= UNLOCK_XP || !!account.kioskUnlockedAt;
}

function applyProgress(account, input, nowMs) {
  const xp = Math.max(0, Math.min(5000000, Math.trunc(Number(input.xp) || 0)));
  const prestige = Math.max(0, Math.min(5, Math.trunc(Number(input.prestige) || 0)));
  const clientRevision = Math.max(0, Math.trunc(Number(input.adminRevision) || 0));
  const locked = (account.adminRevision || 0) > clientRevision;
  if (!locked) {
    account.xp = Math.max(account.xp || 0, xp);
    account.prestige = Math.max(account.prestige || 0, prestige);
  }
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
    if (account.avatar[slot] === undefined) account.avatar[slot] = DEFAULT_AVATAR[slot];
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

function seedKohle(account, input) {
  if (account.kohleMigrated) return;
  const seed = Math.max(0, Math.min(5000000, Math.trunc(Number(input.seedKohle) || 0)));
  account.kohle = seed;
  account.kohleMigrated = true;
}

function publicAccount(account, nowMs) {
  return {
    name: account.name,
    kohle: account.kohle,
    xp: account.xp,
    prestige: account.prestige,
    module: account.module || '',
    adminRevision: account.adminRevision || 0,
    kioskUnlockedAt: account.kioskUnlockedAt,
    kioskUnlockAcknowledgedAt: account.kioskUnlockAcknowledgedAt,
    showUnlockPopup: !!(account.kioskUnlockedAt && !account.kioskUnlockAcknowledgedAt),
    ownedIds: Object.keys(account.owned),
    coreIds: ITEMS.filter((entry) => entry.isCore).map((entry) => entry.id),
    avatar: clone(account.avatar),
    avatarVersion: account.avatarVersion,
    serverTime: nowMs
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
  }
  const updatedAt = Math.trunc(Number(raw.updatedAt) || 0);
  if (updatedAt > 0) next.updatedAt = updatedAt;
  return next;
}

function cleanConfig(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const id of Object.keys(raw)) {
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
  return next;
}

function catalogPayload(account, nowMs, config) {
  const discounts = account.discounts || {};
  const avatar = account.avatar || {};
  return {
    serverTime: nowMs,
    categories: CATEGORIES,
    items: ITEMS.map((entry) => {
      const item = effectiveItem(entry, config);
      return offerOf({ ...item, discount: discounts[entry.id] || item.discount || null }, nowMs);
    }).filter(
      // Ausgeblendetes sieht nur, wer es gekauft hat oder gerade trägt. Sonst ließe sich der Avatar nicht mehr speichern.
      (entry) => entry.isVisible || entry.isCore || !!account.owned[entry.id] || avatar[entry.slot] === entry.id
    )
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
    discount: item.discount || null,
    discountActive: offer.percent > 0,
    price: offer.price,
    version: item.version,
    changed: !!set && Object.keys(set).some((key) => key !== 'rev' && key !== 'updatedAt'),
    defaults: { name: entry.name, description: entry.description, basePrice: entry.basePrice }
  };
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
    return account;
  }

  async function save(account) {
    account.updatedAt = now();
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

  function writeOverride(id, next) {
    const run = configQueue.then(async () => {
      const current = await loadConfig(true);
      const entry = { ...next, rev: ((current[id] && current[id].rev) || 0) + 1, updatedAt: now() };
      if (typeof store.putConfigItem === 'function') await store.putConfigItem(id, entry);
      config = { ...current, [id]: entry };
      configAt = Date.now();
      return adminItem(BY_ID[id], config, now());
    });
    configQueue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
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
        return { ...publicAccount(account, now()), catalog: catalogPayload(account, now(), await loadConfig()) };
      });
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

    async purchase(name, body) {
      return withName(name, async () => {
        const account = await load(name);
        if (!eligible(account)) throw fail(403, 'LOCKED');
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
        const offer = offerOf({ ...item, discount: account.discounts[item.id] || item.discount || null }, now());
        if (offer.version !== Math.trunc(Number(body.catalogVersion))) {
          throw fail(409, 'PRICE_CHANGED', { offer });
        }
        if (Math.trunc(Number(body.expectedPrice)) !== offer.price) {
          throw fail(409, 'PRICE_CHANGED', { offer });
        }
        if (account.kohle < offer.price) throw fail(402, 'FUNDS');
        account.kohle -= offer.price;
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

    async saveAvatar(name, body) {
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
          if (!owns(account, id)) throw fail(403, 'NOT_OWNED');
          if (item.basePrice > 0) paid = true;
          next[slot] = id;
        }
        if (paid && !eligible(account)) throw fail(403, 'LOCKED');
        next.version = account.avatarVersion + 1;
        next.updatedAt = now();
        account.avatar = next;
        account.avatarVersion = next.version;
        await save(account);
        return publicAccount(account, now());
      });
    },

    async reportProgress(name, body) {
      return withName(name, async () => {
        const account = await load(name);
        if (!accountExists(account)) throw fail(404, 'NO_ACCOUNT');
        applyProgress(account, body || {}, now());
        await save(account);
        return publicAccount(account, now());
      });
    },

    async credit(name, body) {
      return withName(name, async () => {
        const account = await load(name);
        const xp = Math.trunc(Number(body && body.xp));
        const key = String((body && body.idempotencyKey) || '');
        if (xp < 1 || xp > 5000 || !/^[A-Za-z0-9_-]{8,80}$/.test(key)) throw fail(400, 'CREDIT');
        if (account.purchases['credit:' + key]) return publicAccount(account, now());
        const amount =
          body.kohle === undefined
            ? Math.floor(xp / 10)
            : Math.max(-500, Math.min(500, Math.trunc(Number(body.kohle))));
        account.kohle = Math.max(0, Math.min(5000000, account.kohle + amount));
        account.purchases['credit:' + key] = { cosmeticId: '', expectedPrice: amount, result: { kohle: account.kohle } };
        await save(account);
        return publicAccount(account, now());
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
          account.xp = Math.max(0, Math.min(5000000, (account.xp || 0) + delta));
        }
        if (body && body.unlockKiosk) {
          // Nur die Freischaltung: Der Spielstand am Gerät bleibt maßgeblich, daher keine neue Revision.
          if (!account.kioskUnlockedAt) account.kioskUnlockedAt = now();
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
      const current = await loadConfig(true);
      return {
        serverTime: now(),
        categories: CATEGORIES,
        items: ITEMS.map((entry) => adminItem(entry, current, now()))
      };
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
      }
      return writeOverride(id, next);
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
  discountIsActive,
  finalPrice,
  blankAccount,
  eligible
};
