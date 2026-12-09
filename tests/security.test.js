const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { keyForName, collidingNames, redeemCode } = require('../functions/redeem');

const context = { globalThis: {}, TextEncoder, Uint8Array, Uint32Array, DataView, atob, btoa };
vm.runInNewContext(fs.readFileSync('js/security.js', 'utf8'), context);
const S = context.globalThis.NLSecurity;

assert.strictEqual(S.esc('<img src=x onerror=alert(1)>').includes('<'), false);
assert.strictEqual(S.esc('Tom & "Ann"').includes('&amp;'), true);

const bad = S.validateImport({ name: 'Ada', xp: 10, _isAdmin: true });
assert.strictEqual(bad.ok, false);

const huge = S.validateImport({ name: 'Ada', xp: 10, logbuch: new Array(501).fill({}) });
assert.strictEqual(huge.ok, false);

const ok = S.validateImport({ name: 'Ada Lovelace', xp: 100, totalXP: 100, gender: 'female' });
assert.strictEqual(ok.ok, true);
assert.strictEqual(ok.value.kohle, 10);
assert.strictEqual(ok.value.uid, undefined);

const modern = Date.parse('2026-01-15T12:34:56Z');
const dates = S.sanitizeLeaderEntry({
  name: 'Ada', updated: modern, firstLogin: 1e12, lastCodeTs: modern / 1000,
  lastLoginAt: '2026-01-15T12:34:56Z', createdAt: 'kein Datum', badges: 0
});
assert.strictEqual(dates.updated, modern);
assert.strictEqual(dates.lastCodeTs, modern);
assert.strictEqual(dates.lastLoginAt, modern);
assert.strictEqual(dates.firstLogin, undefined);
assert.strictEqual(dates.createdAt, undefined);
assert.strictEqual(dates.badges, 0);

assert.strictEqual(keyForName('A.B'), keyForName('A_B'));
assert.strictEqual(keyForName('A#B'), keyForName('A_B'));
const clashes = collidingNames(['A.B', 'A_B', 'Klar']);
assert.strictEqual(clashes.length, 1);
assert.deepStrictEqual(clashes[0].sort(), ['A.B', 'A_B']);

const catalog = [{ hash: 'abc', xp: 100 }];
assert.strictEqual(redeemCode({ code: 'x', hash: 'abc', used: [], catalog }).ok, true);
assert.strictEqual(
  redeemCode({ code: 'x', hash: 'abc', used: ['abc'], catalog }).reason,
  'duplicate'
);
assert.strictEqual(redeemCode({ code: 'x', hash: 'nope', used: [], catalog }).reason, 'unknown');
assert.strictEqual(
  redeemCode({ code: 'x', hash: 'abc', used: [], catalog: [{ hash: 'abc', xp: 1.5 }] }).reason,
  'reward'
);

const avatar = S.sanitizeAvatar({
  character: 'char-azubi',
  skin: '<script>',
  eyes: 'eyes-brown',
  hair: 'hair-black'
});
assert.strictEqual(avatar.skin, '');
assert.strictEqual(avatar.character, 'char-azubi');

// Sitzungsmerker für den Adminmodus: Werte aus dem Quelltext dürfen ihn nicht öffnen.
{
  const kept = new Map();
  const sessionStorage = {
    getItem: (key) => (kept.has(key) ? kept.get(key) : null),
    setItem: (key, value) => kept.set(key, String(value)),
    removeItem: (key) => kept.delete(key)
  };
  const ctx = { globalThis: { sessionStorage }, TextEncoder, Uint8Array, Uint32Array, DataView, atob, btoa };
  const source = fs.readFileSync('js/security.js', 'utf8');
  vm.runInNewContext(source, ctx);
  const K = ctx.globalThis.NLSecurity;
  assert.strictEqual(K.restoreAdmin(), '');
  assert.strictEqual(K.tryAdminCode('falscher-code'), '');
  assert.strictEqual(kept.size, 0);
  const published = source.match(/'[0-9a-f]{64}'/g).map((item) => item.slice(1, -1));
  assert.ok(published.length >= 4);
  ['1', 'true', 'admin', ...published, ...published.map((item) => K.sha256(item))].forEach((forged) => {
    kept.set('nlAdminKeep', forged);
    assert.strictEqual(K.restoreAdmin(), '');
    assert.strictEqual(K.isAdmin(), false);
    assert.strictEqual(kept.has('nlAdminKeep'), false);
  });
}

console.log('security checks passed');
