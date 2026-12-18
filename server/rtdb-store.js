/**
 * Speichert Konten in der bestehenden Realtime Database unter accounts/{Name}.
 * Der Name ist der Kontoschlüssel. Es gibt kein E-Mail-Konto.
 */
const { accountKey } = require('./catalog');
const { createHash } = require('node:crypto');

function rtdbStore(database) {
  const accounts = () => database.ref('accounts');
  const gameRef = (path) => database.ref('gameState/' + path);
  const read = async (ref) => (await ref.get()).val();
  async function run(work) {
    try {
      return await work();
    } catch (error) {
      if (error.status && error.code) throw error;
      console.error('[Next Level] Datenbank:', error.message);
      throw Object.assign(new Error('RTDB'), { status: 502, code: 'RTDB' });
    }
  }

  // Firebase may first call a transaction with an empty local cache even
  // immediately after get(). Send a compare-and-set on no-op/refusal paths so
  // Firebase must confirm the value or retry against the actual server state.
  async function badgeTransaction(ref, update) {
    let failure;
    const result = await ref.transaction((current) => {
      try {
        failure = null;
        const next = update(current);
        return next === undefined ? current : next;
      } catch (error) {
        failure = error;
        return current;
      }
    }, undefined, false);
    if (failure) throw failure;
    return result.snapshot.val();
  }

  async function findAccount(name) {
    let key = accountKey(name);
    let ref = accounts().child(key);
    let value = await read(ref);
    if (value && value.name && value.name !== name) {
      key = 'nl~' + createHash('sha256').update(name).digest('hex');
      ref = accounts().child(key);
      value = await read(ref);
    }
    if (value) return { ref, key, value };
    // The old REST URL percent-encoded nicknames. Existing exports can contain
    // either spelling. Only use an encoded record that belongs to this name.
    const encoded = encodeURIComponent(name).replace(/\./g, '%2E');
    if (encoded !== key) {
      const oldRef = accounts().child(encoded);
      const old = await read(oldRef);
      if (old?.name === name) return { ref: oldRef, key: encoded, value: old };
    }
    return { ref, key, value: null };
  }

  return {
    get: (name) => run(async () => (await findAccount(name)).value),
    resolveAccountKey: (name) => run(async () => (await findAccount(name)).key),
    listAccounts: () => run(async () => {
      const raw = (await read(accounts())) || {};
      const unique = new Map();
      for (const [key, record] of Object.entries(raw)) {
        const name = record?.name || key;
        if (!unique.has(name) || key === accountKey(name)) unique.set(name, record);
      }
      return [...unique.values()];
    }),
    put: (name, account) => run(async () => (await findAccount(name)).ref.set(account)),
    remove: (name) => run(async () => (await findAccount(name)).ref.remove()),
    getConfig: () => run(() => read(database.ref('kioskCatalog'))),
    putConfigItem: (id, value) => run(() => database.ref('kioskCatalog').child(id).set(value)),
    getBoost: () => run(() => read(database.ref('config/boost'))),
    getChallenge: (id) => run(() => read(database.ref('challengePool').child(id))),
    getEndspurtItem: (id) => run(() => read(database.ref('endspurt/items').child(id))),
    getBadgeSetting: (id) => run(() => read(database.ref('badgeSettings').child(id))),
    getBadgeRedemption: (hash) => run(() => read(gameRef('badgeRedemptions').child(hash))),
    updateBadgeRedemption: (hash, update) => run(() => badgeTransaction(gameRef('badgeRedemptions').child(hash), update)),
    updateBadgeAccount: (name, update) => run(async () => badgeTransaction((await findAccount(name)).ref, update)),
    markBadgeSingleUsed: (id, hash, issuedAt, usedBy, usedAt) => run(() => {
      const ref = database.ref('badgeSettings').child(id).child('single').child(hash);
      return badgeTransaction(ref, (entry) => {
        // Do not recreate a removed code or overwrite an admin's replacement.
        if (!entry || entry.used || (entry.ts ?? 0) !== issuedAt) return undefined;
        return { ...entry, used: true, usedBy, usedAt };
      });
    }),
    setLeaderboardConsent: (name, value, version, lbToggles, profile) => run(async () => {
      const key = name.replace(/[.#$[\]/]/g, '_');
      const account = await findAccount(name);
      const updates = {
        ['accounts/' + account.key + '/leaderboardConsent']: value,
        ['accounts/' + account.key + '/accountVersion']: version,
        ['accounts/' + account.key + '/lbToggles']: lbToggles
      };
      const row = await read(database.ref('leaderboard').child(key));
      if (!value && row?.name === name) {
        updates['leaderboard/' + key] = null;
      } else if (value && profile) {
        if (row && row.name !== name) throw Object.assign(new Error('BOARD_NAME'), { status: 409, code: 'BOARD_NAME' });
        if (await read(database.ref('archiv').child(key))) {
          throw Object.assign(new Error('BOARD_ARCHIVED'), { status: 409, code: 'BOARD_ARCHIVED' });
        }
        updates['leaderboard/' + key] = { ...row, ...profile };
      }
      await database.ref().update(updates);
      return !!(value && profile);
    }),
    listLeaderboard: (includeArchive) => run(async () => {
      const current = Object.values(await read(database.ref('leaderboard')) || {}).filter((entry) => entry?.name);
      if (!includeArchive) return current;
      const archived = Object.values(await read(database.ref('archiv')) || {}).filter((entry) => entry?.name);
      return [...current, ...archived.map((entry) => ({ ...entry, isArchived: true }))];
    }),
    adminLeaderboardProfile: async (name, { archive = false, test = false } = {}) => {
      const key = name.replace(/[.#$[\]/]/g, '_');
      const statsKey = createHash('sha256').update(name).digest('hex').slice(0, 32);
      const results = await Promise.allSettled([
        run(() => read(database.ref(archive ? 'archiv' : 'leaderboard').child(key))),
        test ? null : run(() => read(database.ref('stats').child(statsKey))),
        test ? null : run(() => read(database.ref('timeline').orderByChild('name').equalTo(name).limitToLast(300)))
      ]);
      const [row, stats, log] = results.map((item) => item.status === 'fulfilled' ? item.value : null);
      const history = log && { badges: [], achievements: [], latestActivity: null, lastCodeTs: null };
      if (history) {
        const badges = new Set();
        const achievements = new Set();
        for (const event of Object.values(log)) {
          if (event?.name !== name) continue;
          const value = Number(event.ts);
          const ts = value > 0 && value < 1e12 ? value * 1000 : value;
          if (Number.isFinite(ts) && ts > 1e12 && ts <= Date.now() + 86400000) {
            history.latestActivity = Math.max(history.latestActivity || 0, ts);
            if (event.type === 'code') history.lastCodeTs = Math.max(history.lastCodeTs || 0, ts);
          }
          const title = typeof event.title === 'string' ? event.title.trim().slice(0, 120) : '';
          if (title && event.type === 'badge') badges.add(title);
          if (title && event.type === 'achievement') achievements.add(title);
        }
        history.badges = [...badges];
        history.achievements = [...achievements];
      }
      return { row: row?.name === name ? row : null, stats, history, incomplete: results.some((item) => item.status === 'rejected') };
    },
    listSocial: () => run(() => read(database.ref('social').orderByChild('ts').limitToLast(180))),
    publishSocial: (key, post) => run(async () => {
      const ref = database.ref('social').child(key);
      if (!post.day) {
        await ref.set(post);
        return true;
      }
      if (await read(ref)) return false;
      return (await ref.transaction((current) => current === null ? post : undefined, undefined, false)).committed;
    }),
    getLegacyRewards: () => run(async () => {
      const [codes, plain] = await Promise.all(['rewardCodes', 'rewardAdmin'].map((path) => read(database.ref(path))));
      return { codes: codes || {}, plain: plain || {} };
    }),
    gameGet: (path) => run(() => read(gameRef(path))),
    gameTransaction: (path, update) => run(async () => {
      const ref = gameRef(path);
      // Populate the local cache first: Firebase may otherwise call update with null for an unread node.
      await ref.get();
      const result = await ref.transaction(update, undefined, false);
      return result.snapshot.val();
    }),
    updateAccount: (name, update) => run(async () => {
      const { ref } = await findAccount(name);
      let failure;
      const result = await ref.transaction((current) => {
        try {
          failure = null;
          return update(current);
        } catch (error) {
          failure = error;
          return undefined;
        }
      }, undefined, false);
      if (failure) throw failure;
      return result.snapshot.val();
    })
  };
}

module.exports = { rtdbStore };
