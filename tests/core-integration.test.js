const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createHash } = require('node:crypto');
const { createApp } = require('../server/http');

const clock = Date.parse('2026-12-09T17:00:00Z');
const sha = (text) => createHash('sha256').update(text).digest('hex');
const proof = sha('nl-keep:fixture-admin');

async function fixture(t) {
  const accounts = new Map();
  const state = new Map();
  const visible = new Map();
  const socials = new Map();
  const store = {
    get: async (name) => structuredClone(accounts.get(name) || null),
    put: async (name, value) => accounts.set(name, structuredClone(value)),
    listAccounts: async () => [...accounts.values()],
    getBoost: async () => ({ xp: 2, kohle: 3 }),
    getBadgeSetting: async () => ({ xp: 80, kohle: 99 }),
    getChallenge: async (id) => (id === 'pd-custom' ? { xp: 1200, category: 'personal-daily' } :
      id === 'pw-zero' ? { xp: 0, category: 'personal-weekly' } : null),
    getEndspurtItem: async (id) => id === 'e-mail' ? { xp: 750 } : null,
    gameGet: async (path) => {
      if (state.has(path)) return structuredClone(state.get(path));
      const entries = [...state].filter(([key]) => key.startsWith(path + '/'))
        .map(([key, value]) => [key.slice(path.length + 1), value]);
      return entries.length ? structuredClone(Object.fromEntries(entries)) : null;
    },
    getLegacyRewards: async () => ({ codes: {}, plain: {} }),
    gameTransaction: async (path, update) => {
      const previous = state.get(path) || null;
      const next = update(structuredClone(previous));
      if (next !== undefined) state.set(path, structuredClone(next));
      return structuredClone(next ?? previous);
    },
    setLeaderboardConsent: async (name, value, version, lbToggles, profile) => {
      const account = accounts.get(name);
      account.leaderboardConsent = value;
      account.accountVersion = version;
      account.lbToggles = lbToggles;
      if (!value) visible.delete(name);
      if (value && profile) visible.set(name, profile);
      return !!(value && profile);
    },
    listLeaderboard: async () => [...visible.values()],
    listSocial: async () => Object.fromEntries(socials),
    publishSocial: async (key, post) => {
      if (socials.has(key)) return false;
      socials.set(key, post);
      return true;
    }
  };
  const app = createApp({
    store, now: () => clock, sessionNow: () => clock, adminKeep: [sha(proof)],
    createFirebaseToken: async (uid, claims) => JSON.stringify({ uid, claims })
  });
  const server = http.createServer(app.handle);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  async function send(path, { method = 'GET', body, cookie, admin = false } = {}) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
      method,
      headers: { 'x-nl-request': '1', 'content-type': 'application/json',
        ...(cookie ? { cookie } : {}), ...(admin ? { 'x-nl-admin-proof': proof } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: response.status, data: await response.json(),
      cookie: response.headers.get('set-cookie')?.split(';')[0] || cookie };
  }
  const login = (name) => send('/session', { method: 'POST', body: { name, pin: '3826' } });
  return { send, login, visible };
}

test('Firebase player identity comes from the PIN session and either legacy proof gets one admin role', async (t) => {
  const { send, login } = await fixture(t);
  assert.equal((await send('/me/firebase-token?name=Alice')).status, 401);
  const { cookie } = await login('Anna');
  const auth = await send('/me/firebase-token?name=Alice', { cookie });
  const normal = JSON.parse(auth.data.token);
  assert.equal(normal.claims.nlName, 'Anna');
  assert.equal(normal.claims.nlStatsKey, sha('Anna').slice(0, 32));
  assert.equal(auth.data.expiresAt, clock + 24 * 60 * 60 * 1000);
  assert.equal(normal.claims.admin, undefined);
  const elevated = await send('/me/firebase-token', { cookie, admin: true });
  assert.equal(JSON.parse(elevated.data.token).claims.admin, true);
  const hashes = await send('/badge-defaults');
  assert.match(hashes.data.hashes.b_hochecker, /^[a-f0-9]{64}$/);
  assert.equal(hashes.data.permacodes, undefined);
  assert.equal((await send('/admin/badge-defaults', { cookie })).status, 403);
  const contents = await send('/admin/badge-defaults', { cookie, admin: true });
  assert.equal(sha(contents.data.permacodes.b_c005b972c2ef993c), 'c005b972c2ef993ccfee1c06fb8fd6718879b03d7fdf1209a6c3ff96fe81a040');
});

test('changing the form of address persists across sessions without changing the saved avatar', async (t) => {
  const { send, login } = await fixture(t);
  const created = await send('/session', {
    method: 'POST', body: { name: 'Anna', pin: '3826', gender: 'female', starterAvatar: { hairStyle: 'hair-bob' } }
  });
  assert.equal(created.data.avatarGender, 'female');
  const progress = (gender, cookie = created.cookie) => send('/me/progress', {
    method: 'POST', cookie, body: { gender, avatarGender: 'male', xp: 9999 }
  });
  assert.equal((await progress('male', null)).status, 401);
  const changed = await progress('divers');
  assert.equal(changed.status, 200);
  assert.equal(changed.data.gender, 'divers');
  assert.equal(changed.data.xp, created.data.xp);
  assert.deepEqual(changed.data.avatar, created.data.avatar);
  assert.equal((await progress('invalid')).data.gender, 'divers');
  const reopened = await login('Anna');
  assert.equal(reopened.data.gender, 'divers');
  assert.equal(reopened.data.avatarGender, 'female');
  assert.deepEqual(reopened.data.avatar, created.data.avatar);
});

test('normal boosts run independently; individual bonus and ABZ amounts stay fixed', async (t) => {
  const { send, login } = await fixture(t);
  const { cookie } = await login('Anna');
  const basic = await send('/me/kohle', { method: 'POST', cookie, body: { kind: 'daily', xp: 75, kohle: 900 } });
  assert.deepEqual([basic.data.xp, basic.data.kohle], [150, 21]);
  const badge = await send('/me/kohle', {
    method: 'POST', cookie, body: { kind: 'badge', id: 'b_edited', badgeId: 'b_edited', xp: 1, kohle: 1 }
  });
  assert.deepEqual([badge.data.xp, badge.data.kohle], [310, 318]);
  const create = await send('/admin/bonus-codes', { method: 'POST', admin: true, body: { xp: 90, kohle: 97, msg: 'Danke' } });
  assert.equal(create.status, 200);
  const redeemed = await send('/me/bonus-code', { method: 'POST', cookie, body: { code: create.data.code } });
  assert.deepEqual([redeemed.data.account.xp, redeemed.data.account.kohle, redeemed.data.msg], [400, 415, 'Danke']);
  const { cookie: recipient } = await login('Ben');
  await send('/me/abz-box', { cookie: recipient });
  const gift = await send('/me/abz-box', { method: 'POST', cookie });
  assert.deepEqual([gift.data.account.xp, gift.data.account.kohle], [450, 425]);
});

test('withdrawal removes the ranking row and persists for a second session; statistics still count the account', async (t) => {
  const { send, login, visible } = await fixture(t);
  const { cookie } = await login('Anna');
  const consent = (cookie, participate, options) => send('/me/leaderboard-consent', {
    method: 'POST', cookie, body: { participate, ...options }
  });
  const profile = { name: 'wrong', xp: 50000, rank: 'Praktikum', showcase: [{ id: 'welcome', emoji: '🌱', name: 'Willkommen' }] };
  assert.equal((await send('/me/leaderboard', { cookie })).status, 403);
  const join = await consent(cookie, true, { legacyToggles: 8, profile });
  assert.equal(join.data.leaderboardConsent, true);
  assert.equal(join.data.published, true);
  assert.equal(visible.get('Anna').name, 'Anna');
  assert.equal(visible.get('Anna').xp, 0);
  assert.equal(visible.get('Anna').showcase[0].name, 'Willkommen');
  assert.equal((await send('/me/leaderboard', { cookie })).data.rows[0].name, 'Anna');
  assert.equal(join.data.lbToggles, 9);
  const other = await login('Anna');
  assert.equal(other.data.lbToggles, 9);
  assert.equal((await consent(other.cookie, true, { legacyToggles: 100, profile })).data.lbToggles, 9);
  const leave = await consent(other.cookie, false);
  assert.equal(leave.data.leaderboardConsent, false);
  assert.equal(leave.data.lbToggles, 10);
  assert.equal(visible.has('Anna'), false);
  assert.equal((await send('/me/leaderboard', { cookie: other.cookie })).status, 403);
  assert.equal((await login('Anna')).data.lbToggles, 10);
  assert.equal((await consent(cookie, false)).data.lbToggles, 10);
  assert.deepEqual((await send('/stats/accounts', { cookie })).data, { total: 1, byDay: { '2026-12-09': 1 } });
});

test('configured XP and Kohle use server values, preserve zero and can be retried without another credit', async (t) => {
  const { send, login } = await fixture(t);
  const { cookie } = await login('Anna');
  const credit = (body) => send('/me/kohle', { method: 'POST', cookie, body });
  const endspurt = { kind: 'endspurt', id: 'e-mail', xp: 750 };
  const first = await credit(endspurt);
  assert.equal(first.status, 200);
  assert.deepEqual([first.data.reward.xp, first.data.xp, first.data.kohle], [1500, 1500, 225]);
  const replay = await credit(endspurt);
  assert.equal(replay.data.replay, true);
  assert.deepEqual([replay.data.xp, replay.data.kohle], [1500, 225]);
  const daily = await credit({ kind: 'challenge', id: 'pd-custom', slot: 'daily', xp: 900 });
  assert.deepEqual([daily.data.reward.xp, daily.data.reward.kohle, daily.data.xp], [2400, 360, 3900]);
  const zero = await credit({ kind: 'challenge', id: 'pw-zero', slot: 'weekly', xp: 250 });
  assert.deepEqual([zero.data.reward.xp, zero.data.reward.kohle], [0, 0]);
  assert.equal((await credit({ kind: 'endspurt', id: 'missing', xp: 750 })).status, 400);
});

test('the purchase sharing preference survives another session and an older migration does not overwrite it', async (t) => {
  const { send, login } = await fixture(t);
  const first = await login('Anna');
  const set = (cookie, value, migrateShareKiosk) => send('/me/progress', {
    method: 'POST', cookie, body: { shareKiosk: value, migrateShareKiosk }
  });
  assert.equal((await set(first.cookie, false)).data.shareKiosk, false);
  const second = await login('Anna');
  assert.equal(second.data.shareKiosk, false);
  const post = (kind) => send('/social', { method: 'POST', cookie: second.cookie, body: { kind, text: 'Ein neuer Beitrag' } });
  assert.equal((await post('kiosk')).data.skipped, true);
  assert.equal((await set(second.cookie, true, true)).data.shareKiosk, false);
  assert.equal((await set(second.cookie, true)).data.shareKiosk, true);
  assert.equal((await post('kiosk')).data.posted, true);
  assert.equal((await login('Anna')).data.shareKiosk, true);
});

test('Social posts work through the PIN API without Firebase on the client and daily posts share one server slot', async (t) => {
  const { send, login } = await fixture(t);
  const first = await login('Anna');
  const second = await login('Anna');
  const post = (cookie, kind) => send('/social', {
    method: 'POST', cookie, body: { kind, text: 'Mein Fortschritt', name: 'not-the-account', day: 'other-day' }
  });
  const posted = await post(first.cookie, 'xp');
  assert.equal(posted.data.key, `d_nl_${sha('Anna')}_2026-12-09_xp`);
  assert.equal(posted.data.post.name, 'Anna');
  const duplicate = await post(second.cookie, 'xp');
  assert.equal(duplicate.data.posted, false);
  assert.equal((await post(second.cookie, 'streak')).data.posted, true);
  assert.equal((await send('/social')).status, 401);
  assert.equal(Object.keys((await send('/social', { cookie: second.cookie })).data.items).length, 2);
});
