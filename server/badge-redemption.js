const { createHash, randomUUID } = require('node:crypto');
const { boostFactor } = require('./kiosk-service');

// Server authority for shipped badge rewards; the catalog parity test checks
// these against the browser catalog. Admin-only test badges have separate defaults.
const BUILT_IN_XP = new Map(Object.entries({
  b_23b51a2c71130c4a: 100, b_14a98fc275811654: 50, b_e4cc394642e4f715: 50,
  b_7e472cab1b843e1b: 75, b_54971f9f1dbc4342: 100, b_3ac4bc3cafb2f028: 75,
  b_44093600f9dd4a16: 100, b_ba565a1e75933020: 0, b_a62fb0f43a69ac4d: 50,
  b_cf0817b538273a39: 50, b_f3e70d7f1938386f: 50, b_c005b972c2ef993c: 50,
  b_d3fd1199ceff2988: 100, b_eea1ccfbdcc515be: 75, b_eef19d7062c18c87: 100,
  b_dc3db299a1fde345: 200, b_4466aadd0339b824: 150, b_d36eb40e2047e10d: 100,
  b_a8b558cf89293672: 150, b_b7e9dfd85731e0ea: 150, b_6ad3c8eb669dfc6c: 50,
  b_95c1d6fbb9bfa46f: 100,
  b_freiwillig: 75, b_freiwillig5: 200, b_homeoffice: 50, b_hochecker: 50,
  b_selfie: 75, b_toilette: 50
}));
const ADMIN_XP = new Map(Object.entries({
  b_6b86b273ff34fce1: 50, b_d4735e3a265e16ee: 100, b_4e07408562bedb8b: 200,
  b_4b227777d4dd1fc6: 500, b_ef2d127de37b942b: 2000, b_e7f6c011776e8db7: 5000,
  b_7902699be42c8a8e: 10000, b_2c624232cdd22177: 20000, b_19581e27de7ced00: 30000,
  b_4a44dc15364204a8: 50000
}));
const BUILT_IN_KOHLE = new Map(Object.entries({
  b_95c1d6fbb9bfa46f: 125
}));
const BADGE_ID = /^(?:b_[a-z0-9_]{1,60}|c_[a-z0-9]{4,20})$/;
const CUSTOM_ID = /^c_[a-z0-9]{4,20}$/;

const fail = (status, code) => Object.assign(new Error(code), { status, code });
const hashOf = (text) => createHash('sha256').update(text).digest('hex');
const clip = (value, limit) => typeof value === 'string'
  ? value.replace(/[<>\u0000-\u001f\u007f]/g, '').trim().slice(0, limit) : '';
const amount = (value, max, fallback) => Number.isFinite(value)
  ? Math.max(0, Math.min(max, Math.trunc(value))) : fallback;

function badgeBase(id, setting, admin = false) {
  if (setting?.deleted || (ADMIN_XP.has(id) && !admin)) return null;
  const customName = CUSTOM_ID.test(id) && setting?.custom === true && clip(setting?.name, 80);
  const base = BUILT_IN_XP.get(id) ?? (admin ? ADMIN_XP.get(id) : null) ?? (customName ? 50 : null);
  if (base === null) return null;
  const xp = amount(setting?.xp, Math.max(5000, base), base);
  const kohle = amount(setting?.kohle, 5000, BUILT_IN_KOHLE.get(id) ?? Math.floor(xp / 10));
  return {
    xp, kohle,
    repeatable: id === 'b_freiwillig',
    ...(ADMIN_XP.has(id) ? { adminOnly: true } : {}),
    ...(customName ? { badge: { name: customName, emoji: clip(setting.emoji, 8) || '🏅', desc: clip(setting.desc, 240) } } : {})
  };
}

function badgeReward(id, setting, boost, admin = false) {
  if (!setting || setting.deleted || (ADMIN_XP.has(id) && !admin)) return null;
  const base = badgeBase(id, setting, admin);
  if (!base) return null;
  return {
    ...base,
    xp: base.xp > 0 ? Math.max(1, Math.round(base.xp * boostFactor(boost?.xp))) : 0,
    kohle: Math.round(base.kohle * boostFactor(boost?.kohle))
  };
}

function createBadgeRedemption(store, service) {
  async function redeem(name, body, admin = false) {
    const code = typeof body?.code === 'string' ? body.code.trim() : '';
    const requested = body?.badgeId;
    if (!code || code.length > 64 || /[\u0000-\u001f\u007f]/.test(code) ||
        (requested !== undefined && (typeof requested !== 'string' || !BADGE_ID.test(requested)))) {
      throw fail(400, 'BADGE_CODE');
    }

    // The old browser used the uppercase hash first, then the original case.
    const hashes = [...new Set([hashOf(code.toUpperCase()), hashOf(code)])];
    const setting = requested ? await store.getBadgeSetting(requested) : null;
    let hash = hashes.find((key) => Object.hasOwn(setting?.single || {}, key));
    let claim = null;
    if (hash) {
      claim = await store.getBadgeRedemption(hash);
    } else {
      for (const key of hashes) {
        claim = await store.getBadgeRedemption(key);
        if (claim) { hash = key; break; }
      }
    }
    if (claim && requested && claim.badgeId !== requested) throw fail(409, 'BADGE_USED');

    let candidate;
    if (!claim) {
      const entry = hash && setting.single[hash];
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw fail(404, 'BADGE_UNKNOWN');
      if (entry.used) throw fail(409, 'BADGE_USED'); // Historical redemptions cannot be replayed.
      const boost = typeof store.getBoost === 'function' ? await store.getBoost() : null;
      const reward = badgeReward(requested, setting, boost, admin);
      if (!reward) throw fail(404, 'BADGE_UNKNOWN');
      candidate = { ...reward, badgeId: requested, issuedAt: entry.ts ?? 0, nonce: randomUUID() };
    }

    if (claim?.adminOnly && !admin) throw fail(404, 'BADGE_UNKNOWN');
    const owner = await service.badgeRedemptionAccount(name);
    if (!claim) {
      claim = await store.updateBadgeRedemption(hash, (current) => current == null ? { ...candidate, owner } : undefined);
    }
    if (!claim || claim.owner !== owner || (requested && claim.badgeId !== requested)) throw fail(409, 'BADGE_USED');

    let result;
    try {
      result = await service.creditSingleBadge(name, hash, claim);
    } catch (error) {
      if (error.code === 'BADGE_OWNED') {
        // A definitive account refusal means this code was never credited.
        // Only release this specific reservation; ambiguous failures stay locked.
        await store.updateBadgeRedemption(hash, (current) => current?.nonce === claim.nonce ? null : undefined);
      }
      throw error;
    }
    await store.markBadgeSingleUsed(claim.badgeId, hash, claim.issuedAt, name, result.redemption.ts);
    return result;
  }

  return { redeem };
}

module.exports = { createBadgeRedemption, badgeReward, badgeBase };
