const { createHash, randomBytes, randomUUID } = require('node:crypto');

const ROOT = 'bonusCodes';
const CODE = /^BONUS-[A-Z2-9]{8}$/;
const HASH = /^[a-f0-9]{64}$/;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SETS = new Map([
  ['S', { xp: 25, kohle: 5 }],
  ['M', { xp: 50, kohle: 10 }],
  ['L', { xp: 100, kohle: 25 }],
  ['XL', { xp: 250, kohle: 50 }],
  ['XXL', { xp: 500, kohle: 100 }]
]);

function fail(status, code) {
  return Object.assign(new Error(code), { status, code });
}

function hashOf(code) {
  return createHash('sha256').update(code).digest('hex');
}

function amount(value) {
  return Number.isInteger(value) && value >= 0 && value <= 5000;
}

function message(value) {
  return value == null ? '' : value.replace(/[<>\u0000-\u001f\u007f]/g, '').trim().slice(0, 240);
}

function timestamp(value) {
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

function legacyRow(hash, { codes, plain }) {
  const row = codes && Object.hasOwn(codes, hash) ? codes[hash] : null;
  if (!row || typeof row !== 'object') return null;
  const code = plain && Object.hasOwn(plain, hash) ? plain[hash] : '';
  return {
    code: typeof code === 'string' && CODE.test(code) && hashOf(code) === hash ? code : '',
    xp: amount(row.xp) ? row.xp : 0,
    kohle: amount(row.kohle) ? row.kohle : 0,
    msg: typeof row.msg === 'string' ? message(row.msg) : '',
    set: SETS.has(row.set) ? row.set : '',
    ts: timestamp(row.ts),
    used: row.used === true,
    usedBy: row.used === true && typeof row.usedBy === 'string' ? row.usedBy : '',
    usedAt: row.used === true ? timestamp(row.usedAt) : 0
  };
}

function adminRow(hash, row) {
  return {
    hash, code: row.code, xp: row.xp, kohle: row.kohle, msg: row.msg, set: row.set, ts: row.ts, used: row.used,
    ...(row.used ? { usedBy: row.usedBy, usedAt: row.usedAt } : {}),
    ...(!row.used && row.claim ? { pending: true } : {})
  };
}

function createBonusCodes(store, { now = Date.now, creditActivity }) {
  async function create(body) {
    const set = body?.set ?? '';
    if (set !== '' && !SETS.has(set)) throw fail(400, 'BONUS_SET');
    const preset = SETS.get(set);
    const xp = body?.xp === undefined ? preset?.xp : body.xp;
    const kohle = body?.kohle === undefined ? preset?.kohle : body.kohle;
    if (!amount(xp) || !amount(kohle) || (!xp && !kohle) || (preset && (xp !== preset.xp || kohle !== preset.kohle))) {
      throw fail(400, 'BONUS_AMOUNT');
    }
    if (body?.msg != null && typeof body.msg !== 'string') throw fail(400, 'BONUS_MESSAGE');
    const legacy = await store.getLegacyRewards();
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = 'BONUS-' + Array.from(randomBytes(8), (byte) => ALPHABET[byte % ALPHABET.length]).join('');
      const hash = hashOf(code);
      if (legacy.codes && Object.hasOwn(legacy.codes, hash)) continue;
      const row = { code, xp, kohle, msg: message(body?.msg), set, ts: now(), used: false, creationId: randomUUID() };
      const saved = await store.gameTransaction(`${ROOT}/${hash}`, (current) => current == null ? row : undefined);
      if (saved?.creationId === row.creationId) return adminRow(hash, saved);
    }
    throw fail(503, 'BONUS_RETRY');
  }

  async function list() {
    const [privateCodes, legacy] = await Promise.all([store.gameGet(ROOT), store.getLegacyRewards()]);
    const privateRows = privateCodes || {};
    const hashes = new Set([...Object.keys(privateRows), ...Object.keys(legacy.codes || {})]);
    return [...hashes].filter((hash) => HASH.test(hash))
      .map((hash) => {
        const row = Object.hasOwn(privateRows, hash) ? privateRows[hash] : legacyRow(hash, legacy);
        return row && !row.deleted ? adminRow(hash, row) : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.ts - a.ts || a.hash.localeCompare(b.hash));
  }

  async function findLegacy(path, hash) {
    return (await store.gameGet(path)) == null ? legacyRow(hash, await store.getLegacyRewards()) : null;
  }

  async function remove(hash) {
    if (typeof hash !== 'string' || !HASH.test(hash)) throw fail(400, 'BONUS_HASH');
    const path = `${ROOT}/${hash}`;
    const legacy = await findLegacy(path, hash);
    const saved = await store.gameTransaction(path, (current) => {
      const row = current ?? legacy;
      if (!row || row.deleted || row.used || row.claim) return undefined;
      // The private tombstone prevents an old record from being imported again.
      return { deleted: true };
    });
    if (saved?.deleted) return { ok: true };
    if (saved?.used || legacy?.used) throw fail(409, 'BONUS_USED');
    if (saved?.claim) throw fail(409, 'BONUS_PENDING');
    throw fail(404, 'BONUS_UNKNOWN');
  }

  async function redeem(name, input) {
    const code = typeof input === 'string' ? input.trim().toUpperCase() : '';
    if (!CODE.test(code)) throw fail(400, 'BONUS_CODE');
    if (typeof name !== 'string' || !name) throw fail(401, 'SESSION');
    const hash = hashOf(code);
    const path = `${ROOT}/${hash}`;
    const legacy = await findLegacy(path, hash);
    const reserved = await store.gameTransaction(path, (current) => {
      const row = current ?? legacy;
      if (!row || row.deleted || row.used || row.claim || (!row.xp && !row.kohle)) return undefined;
      return { ...row, claim: name };
    });
    if (reserved?.deleted || (!reserved && !legacy)) throw fail(404, 'BONUS_UNKNOWN');
    if (reserved?.claim !== name) {
      if (reserved?.used || reserved?.claim || legacy?.used) throw fail(409, 'BONUS_USED');
      throw fail(404, 'BONUS_UNKNOWN');
    }

    // Both the account grant and the status change can be retried after an ambiguous failure.
    // The reservation must stay with this account even if the credit request throws.
    const { xp, kohle, msg } = reserved;
    const account = await creditActivity(name, { id: `bonus:${hash}`, xp, kohle });
    if (!reserved.used) {
      const usedAt = now();
      const finished = await store.gameTransaction(path, (current) => {
        if (current?.claim !== name || current.used) return undefined;
        return { ...current, used: true, usedBy: name, usedAt };
      });
      if (!finished?.used || finished.claim !== name) throw fail(503, 'BONUS_RETRY');
    }
    return { account, xp, kohle, msg };
  }

  return { create, list, remove, redeem };
}

module.exports = { createBonusCodes };
