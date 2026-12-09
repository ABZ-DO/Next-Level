const { createHash } = require('node:crypto');

function firebaseSessionStore(database) {
  const root = () => database.ref('accountSessions');
  // Store a digest rather than a key that could itself be sent as a cookie.
  const digest = (token) => createHash('sha256').update(token).digest('hex');
  const ref = (token) => root().child(digest(token));
  async function run(work) {
    try {
      return await work();
    } catch (error) {
      console.error('[Next Level] Sitzungen:', error.code || error.name);
      throw Object.assign(new Error('RTDB'), { status: 502, code: 'RTDB' });
    }
  }
  async function removeMatches(query, except) {
    const snapshot = await query.get();
    const updates = {};
    snapshot.forEach((row) => {
      if (row.key !== except) updates[row.key] = null;
    });
    if (Object.keys(updates).length) await root().update(updates);
  }

  return {
    get: (token) => run(async () => (await ref(token).get()).val()),
    set: (token, session) => run(() => ref(token).set(session)),
    remove: (token) => run(() => ref(token).remove()),
    rename: (token, oldName, nextName) => run(async () => {
      const session = ref(token);
      await session.get();
      await session.transaction((current) =>
        current?.name === oldName ? { ...current, name: nextName } : current, undefined, false);
    }),
    revoke: (name, except) => run(() =>
      removeMatches(root().orderByChild('name').equalTo(name), except ? digest(except) : null)),
    prune: (cutoff) => run(() =>
      removeMatches(root().orderByChild('expiresAt').endAt(cutoff).limitToFirst(100), null))
  };
}

module.exports = { firebaseSessionStore };
