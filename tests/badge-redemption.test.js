const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createHash } = require('node:crypto');
const { createApp } = require('../server/http');
const { rtdbStore } = require('../server/rtdb-store');

const clock = Date.parse('2026-12-09T17:00:00Z');
const hash = (value) => createHash('sha256').update(value).digest('hex');
const badgeId = 'c_lauf';
const code = 'LAUF-ABCDEFGHIJ';
const codeHash = hash(code);
const rowPath = `badgeSettings/${badgeId}/single/${codeHash}`;
const claimPath = `gameState/badgeRedemptions/${codeHash}`;

function fakeRtdb() {
  const data = {};
  const parts = (path) => path.split('/').filter(Boolean);
  const get = (path) => structuredClone(parts(path).reduce((obj, key) => obj?.[key], data) ?? null);
  function set(path, value) {
    const keys = parts(path);
    const last = keys.pop();
    const obj = keys.reduce((obj, key) => obj[key] ||= {}, data);
    if (value === null) delete obj[last];
    else obj[last] = structuredClone(value);
  }
  const faults = [];
  function failIfRequested(path, phase, next, current) {
    const i = faults.findIndex((fault) => fault(path, phase, next, current));
    if (i !== -1) {
      faults.splice(i, 1);
      throw Object.assign(new Error('RTDB'), { code: 'RTDB', status: 502 });
    }
  }
  const ref = (path = '') => ({
    child: (key) => ref(`${path}/${key}`),
    get: async () => ({ val: () => get(path) }),
    set: async (value) => set(path, value),
    remove: async () => set(path, null),
    async transaction(update) {
      const current = get(path);
      // Force the SDK's cold-cache path: undefined aborts before the server
      // is involved, otherwise a non-empty remote value triggers a retry.
      const local = update(null);
      if (local === undefined) return { committed: false, snapshot: { val: () => null } };
      const next = current === null ? local : update(structuredClone(current));
      failIfRequested(path, 'before', next, current);
      if (next !== undefined) set(path, next);
      failIfRequested(path, 'after', next, current);
      const result = get(path);
      return { committed: next !== undefined, snapshot: { val: () => result } };
    }
  });
  return { ref, get, set, faults };
}

async function fixture(t) {
  const db = fakeRtdb();
  db.set('config/boost', { xp: 2.5, kohle: 3 });
  db.set(`badgeSettings/${badgeId}`, {
    custom: true, name: 'Lauf', permaOff: true, xp: 81, kohle: 19, single: { [codeHash]: { ts: 15, used: false } }
  });
  const app = createApp({ store: rtdbStore(db), now: () => clock, adminToken: 'test-admin' });
  const server = http.createServer(app.handle);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  async function send(path, { method = 'POST', cookie, body, origin = true, admin = false } = {}) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(origin ? { 'x-nl-request': '1' } : {}),
        ...(cookie ? { cookie } : {}),
        ...(admin ? { 'x-kiosk-admin': 'test-admin' } : {})
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return {
      status: response.status, data: await response.json(),
      cookie: response.headers.get('set-cookie')?.split(';')[0] || cookie
    };
  }
  const login = async (name) => {
    const response = await send('/session', { body: { name, pin: '3826' } });
    assert.equal(response.status, 200);
    return response.cookie;
  };
  const redeem = (cookie, body = { code, badgeId }, headers = {}) => send('/me/badge-code', { cookie, body, ...headers });
  return { db, send, login, redeem };
}

test('only a PIN session and matching plaintext can redeem; legacy used stays final', async (t) => {
  const { db, login, redeem, send } = await fixture(t);
  assert.equal((await redeem()).status, 401);
  const cookie = await login('Anna');
  assert.equal((await redeem(cookie, undefined, { origin: false })).status, 403);
  assert.equal((await redeem(cookie, { badgeId, hash: codeHash })).status, 400);
  assert.equal((await redeem(cookie, { badgeId, code: codeHash })).status, 404);
  assert.equal((await redeem(cookie, { badgeId: 'c_other', code })).status, 404);
  assert.equal(db.get(claimPath), null);
  db.set(rowPath, { ts: 15, used: true, usedBy: 'Anna', usedAt: 16 });
  assert.equal((await redeem(cookie)).data.code, 'BADGE_USED');
  const duplicateRoute = await send('/me/kohle', { cookie, body: { kind: 'badge', badgeId, id: codeHash, xp: 81 } });
  assert.equal(duplicateRoute.status, 400);
  assert.deepEqual(db.get(rowPath), { ts: 15, used: true, usedBy: 'Anna', usedAt: 16 });
  assert.equal(db.get('accounts/Anna/xp'), 0);
});

test('several simultaneous submissions give one account one exact boosted credit', async (t) => {
  const { db, login, redeem } = await fixture(t);
  const [anna, lena] = await Promise.all([login('Anna'), login('Lena')]);
  const candidates = [[anna, 'Anna'], [lena, 'Lena'], [anna, 'Anna'], [lena, 'Lena']];
  const results = await Promise.all(candidates.map(([cookie]) =>
    redeem(cookie, { code: ' ' + code.toLowerCase() + ' ', badgeId, name: 'untrusted', xp: 5000, kohle: 5000 })));
  const winner = db.get(rowPath).usedBy;
  for (const [i, reply] of results.entries()) {
    if (candidates[i][1] === winner) {
      assert.equal(reply.status, 200);
      assert.deepEqual([reply.data.redemption.xp, reply.data.redemption.kohle], [203, 57]);
      assert.deepEqual([reply.data.account.xp, reply.data.account.kohle], [203, 57]);
      assert.equal(reply.data.redemption.hash, codeHash);
      assert.equal(reply.data.account.name, winner);
    } else {
      assert.equal(reply.status, 409);
      assert.equal(reply.data.code, 'BADGE_USED');
    }
  }
  assert.equal(db.get(`accounts/${winner}/accountActivityXP`), 203);
  assert.equal(db.get(`accounts/${winner}/accountActivityKohle`), 57);
  assert.equal(db.get(`accounts/${winner === 'Anna' ? 'Lena' : 'Anna'}/xp`), 0);
  assert.equal(db.get(rowPath).usedAt, clock);
});

test('a lost account commit response leaves the public code open, locked and retryable', async (t) => {
  const { db, login, redeem, send } = await fixture(t);
  const anna = await login('Anna');
  const lena = await login('Lena');
  db.faults.push((path, phase, next) => path === 'accounts/Anna' && phase === 'after' && next?.badgeSingleReceipts);
  assert.equal((await redeem(anna)).status, 502);
  assert.equal(db.get(rowPath).used, false);
  assert.equal(db.get('accounts/Anna/xp'), 203);
  assert.equal((await redeem(lena)).data.code, 'BADGE_USED');

  db.set('config/boost', { xp: 9, kohle: 9 });
  db.set(`badgeSettings/${badgeId}/xp`, 91);
  const otherDevice = await login('Anna');
  const reply = await redeem(otherDevice);
  assert.equal(reply.status, 200);
  assert.deepEqual([reply.data.redemption.xp, reply.data.redemption.kohle, reply.data.account.xp], [203, 57, 203]);
  assert.equal(db.get(rowPath).used, true);

  // Renaming carries the same account identity and recorded reward; reusing
  // the old nickname must not give the new account access to this code.
  const rename = await send('/session/rename', { cookie: otherDevice, body: { name: 'Anna Neu' } });
  assert.equal(rename.status, 200);
  db.set(rowPath, null);
  const renamed = await redeem(otherDevice, { code });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.data.account.name, 'Anna Neu');
  assert.equal(db.get(rowPath), null);
  assert.equal((await redeem(await login('Anna'), { code })).data.code, 'BADGE_USED');
});

test('a pre-credit or public finalization failure can be retried without a second grant', async (t) => {
  const { db, login, redeem } = await fixture(t);
  const cookie = await login('Anna');
  db.faults.push((path, phase, next) => path === 'accounts/Anna' && phase === 'before' && next?.badgeSingleReceipts);
  assert.equal((await redeem(cookie)).status, 502);
  assert.equal(db.get(rowPath).used, false);
  assert.equal(db.get('accounts/Anna/xp'), 0);
  db.faults.push((path, phase) => path === rowPath && phase === 'before');
  assert.equal((await redeem(cookie)).status, 502);
  assert.equal(db.get(rowPath).used, false);
  assert.equal(db.get('accounts/Anna/xp'), 203);
  assert.equal((await redeem(cookie)).status, 200);
  assert.equal(db.get(rowPath).used, true);
  assert.equal(db.get('accounts/Anna/xp'), 203);
});

test('only repeatable badges can award different single codes to the same account', async (t) => {
  const { db, login, redeem } = await fixture(t);
  const anna = await login('Anna');
  const lena = await login('Lena');
  assert.equal((await redeem(anna)).status, 200);
  const other = 'SECOND';
  const path = `badgeSettings/${badgeId}/single/${hash(other)}`;
  db.set(path, { ts: 30, used: false });
  assert.equal((await redeem(anna, { code: other, badgeId })).data.code, 'BADGE_OWNED');
  assert.equal(db.get(path).used, false);
  assert.equal((await redeem(lena, { code: other, badgeId })).status, 200);

  const repeat = 'b_freiwillig';
  const codes = ['frei eins', 'Frei Zwei'];
  db.set(`badgeSettings/${repeat}`, {
    single: { [hash(codes[0].toUpperCase())]: { ts: 1, used: false }, [hash(codes[1])]: { ts: 2, used: false } }
  });
  const first = await redeem(anna, { code: codes[0], badgeId: repeat });
  const second = await redeem(anna, { code: codes[1], badgeId: repeat });
  const replay = await redeem(anna, { code: codes[0], badgeId: repeat });
  assert.deepEqual([first.data.redemption.count, second.data.redemption.count, replay.data.redemption.count], [1, 2, 2]);
  assert.deepEqual([replay.data.account.xp, replay.data.account.kohle], [203 + 2 * 188, 57 + 2 * 21]);
});

test('completion-only and admin badges enforce server policy, including after reservation', async (t) => {
  const { db, login, redeem } = await fixture(t);
  const anna = await login('Anna');
  const secret = 'TEST-ABCDEFGHIJ';
  const entry = { single: { [hash(secret)]: { ts: 15, used: false } } };
  const adminId = 'b_4a44dc15364204a8';
  db.set('badgeSettings/b_endspurt', entry);
  db.set(`badgeSettings/${adminId}`, entry);
  assert.equal((await redeem(anna, { code: secret, badgeId: 'b_endspurt' }, { admin: true })).status, 404);
  assert.equal((await redeem(anna, { code: secret, badgeId: adminId })).status, 404);
  const admin = await redeem(anna, { code: secret, badgeId: adminId }, { admin: true });
  assert.equal(admin.status, 200);
  assert.equal(admin.data.redemption.xp, 125000);
  assert.equal((await redeem(anna, { code: secret, badgeId: adminId })).status, 404);
});
