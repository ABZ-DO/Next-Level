const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const source = readFileSync('js/auth.js', 'utf8');

function fixture(initialUser, reply, location) {
  const requests = [];
  const signedIn = [];
  const player = { uid: 'nl_' + 'a'.repeat(64) };
  const auth = {
    currentUser: initialUser,
    onAuthStateChanged(callback) { queueMicrotask(callback); return () => {}; },
    async setPersistence() {},
    async signInWithCustomToken(token) {
      signedIn.push(token);
      this.currentUser = player;
      return { user: player };
    },
    async signOut() { this.currentUser = null; }
  };
  const getAuth = Object.assign(() => auth, { Auth: { Persistence: { NONE: 'none' } } });
  const ctx = vm.createContext({
    firebase: { auth: getAuth }, kioskAccount: { name: 'Anna' }, kioskName: 'Anna',
    setTimeout() {}, clearTimeout() {}, console, requests, signedIn, location, URLSearchParams,
    fetch: async (path, options) => {
      requests.push({ path, ...options });
      return reply || { ok: true, json: async () => ({ token: 'player-ticket', expiresAt: Date.now() + 10000 }) };
    }
  });
  ctx.window = ctx;
  const run = (script) => vm.runInContext(script, ctx);
  run(source);
  return { run, auth, player, requests, signedIn };
}

test('a PIN user gets player claims even when a staff Firebase login was already present', async () => {
  const { run, auth, player, requests, signedIn } = fixture({ uid: 'staff-user', getIdToken: async () => 'staff-token' });
  assert.equal(await run('nlSyncFirebaseSession()'), true);
  assert.deepEqual(auth.currentUser, player);
  assert.equal(requests[0].headers.authorization, 'Bearer staff-token');
  assert.deepEqual(signedIn, ['player-ticket']);
  assert.equal(await run('nlSyncFirebaseSession()'), true);
  assert.equal(requests.length, 1, 'reuses its authenticated player session');
});

test('a static HTML reply points to the missing account API', async () => {
  const { run, signedIn } = fixture(null, { ok: true, status: 200, json: async () => { throw new Error('not JSON'); } });
  assert.equal(await run('nlSyncFirebaseSession()'), false);
  assert.match(run('nlFirebaseFailureMessage()'), /nicht mit dem Next-Level-Kontoserver verbunden/);
  assert.deepEqual(signedIn, []);
});

test('GitHub Pages and the local direct preview do not request a server token', async () => {
  for (const host of ['https://abz-do.github.io/Next-Level/', 'http://127.0.0.1:8780/?firebase=direct']) {
    const { run, auth, requests, signedIn } = fixture(null, null, new URL(host));
    assert.equal(run('nlUsesDirectFirebase()'), true);
    assert.equal(await run('nlSyncFirebaseSession()'), true);
    assert.equal(auth.currentUser, null);
    assert.deepEqual(requests, []);
    assert.deepEqual(signedIn, []);
  }
  const { run, requests } = fixture(null, null, new URL('https://next-level-abz.web.app/?firebase=direct'));
  assert.equal(run('nlUsesDirectFirebase()'), false);
  assert.equal(await run('nlSyncFirebaseSession()'), true);
  assert.equal(requests.length, 1, 'a public server does not accept a query parameter to switch modes');
});

test('a local preview without Admin credentials uses the direct mode without a query flag', async () => {
  const { run, requests } = fixture(null, null, new URL('http://127.0.0.1:8780/'));
  run('document = { querySelector: () => ({ content: "direct" }) };');
  assert.equal(run('nlUsesDirectFirebase()'), true);
  assert.equal(await run('nlSyncFirebaseSession()'), true);
  assert.equal(requests.length, 0);
});
