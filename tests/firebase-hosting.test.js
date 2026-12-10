const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../server/http');
const { firebaseSessionStore } = require('../server/session-store');
const { hosting, functions } = require('../firebase.json');
const rules = require('../database.rules.json').rules;

function databaseFixture() {
  const rows = new Map();
  function ref(filters = {}) {
    return {
      child(key) {
        return {
          get: async () => ({ val: () => structuredClone(rows.get(key) ?? null) }),
          set: async (value) => { rows.set(key, structuredClone(value)); },
          remove: async () => { rows.delete(key); },
          transaction: async (update) => {
            const result = update(structuredClone(rows.get(key) ?? null));
            if (result !== null) rows.set(key, result);
          }
        };
      },
      orderByChild: (field) => ref({ field }),
      equalTo: (equal) => ref({ ...filters, equal }),
      endAt: (end) => ref({ ...filters, end }),
      limitToFirst: (limit) => ref({ ...filters, limit }),
      get: async () => ({
        forEach: (callback) => [...rows].filter(([, value]) => {
          const field = value[filters.field];
          return filters.equal !== undefined ? field === filters.equal : field <= filters.end;
        }).slice(0, filters.limit ?? rows.size).forEach(([key]) => callback({ key }))
      }),
      update: async (updates) => {
        for (const [key, value] of Object.entries(updates)) {
          assert.equal(value, null);
          rows.delete(key);
        }
      }
    };
  }
  return { rows, ref: (path) => { assert.equal(path, 'accountSessions'); return ref(); } };
}

async function request(app, method, url, { body = '', cookie = '' } = {}) {
  const result = {};
  const req = {
    method, url, headers: { 'x-nl-request': '1', cookie },
    rawBody: Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))
  };
  const res = {
    writeHead(status, headers) { Object.assign(result, { status, headers }); },
    end(data) { result.data = JSON.parse(data); }
  };
  await app.handle(req, res);
  return result;
}

test('Firebase Hosting routes /api to the exported function and keeps session storage private', () => {
  const { functionId, region } = hosting.rewrites.find((item) => item.source === '/api/**').function;
  assert.equal(functions.runtime, 'nodejs22');
  const handler = require('../server/firebase-entry')[functionId];
  assert.equal(typeof handler, 'function');
  assert.deepEqual(handler.__endpoint.region, [region]);
  assert.equal(rules.accountSessions['.read'], false);
  assert.equal(rules.accountSessions['.write'], false);
});

test('Firebase forwards the PIN cookie and the session survives a new function instance', async () => {
  const database = databaseFixture();
  const accounts = new Map();
  let now = Date.UTC(2026, 11, 9);
  const makeApp = () => createApp({
    hosted: true, sessionStore: firebaseSessionStore(database), sessionNow: () => now,
    store: {
      get: async (name) => structuredClone(accounts.get(name) ?? null),
      put: async (name, account) => accounts.set(name, structuredClone(account)),
      getConfig: async () => ({}),
      listSocial: async () => ({})
    }
  });
  const first = makeApp();
  const login = await request(first, 'POST', '/api/session', { body: { name: 'Hosting-Test', pin: '1234' } });
  assert.equal(login.status, 200);
  assert.match(login.headers['set-cookie'], /^__session=[a-f0-9]{48}; HttpOnly; SameSite=Lax; Path=\/; Max-Age=86400; Secure$/);
  const cookie = login.headers['set-cookie'].split(';')[0];
  assert.equal(database.rows.size, 1);
  assert.equal(database.rows.has(cookie.split('=')[1]), false);

  const second = makeApp();
  assert.equal((await request(second, 'GET', '/api/social')).status, 401);
  assert.equal((await request(second, 'GET', '/api/social', { cookie })).status, 200);
  now += 86_400_000;
  assert.equal((await request(second, 'GET', '/api/social', { cookie })).status, 401);

  const newLogin = await request(second, 'POST', '/api/session', { body: { name: 'Hosting-Test', pin: '1234' } });
  assert.equal(newLogin.status, 200);
  assert.equal(database.rows.size, 1);
  const newCookie = newLogin.headers['set-cookie'].split(';')[0];
  const logout = await request(first, 'POST', '/api/session/end', { cookie: newCookie });
  assert.equal(logout.status, 200);
  assert.match(logout.headers['set-cookie'], /^__session=;.*Max-Age=0; Secure$/);
  assert.equal((await request(second, 'GET', '/api/social', { cookie: newCookie })).status, 401);

  assert.equal((await request(second, 'POST', '/api/session', { body: '{' })).data.code, 'JSON');
  assert.equal((await request(second, 'POST', '/api/session', { body: ' '.repeat(100001) })).status, 413);
});
