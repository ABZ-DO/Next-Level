const assert = require('node:assert/strict');
const { createHash, webcrypto, scryptSync } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

const app = readFileSync('js/app.js', 'utf8');
const data = readFileSync('js/firebase-api.js', 'utf8');
const pinClient = readFileSync('js/firebase-pin.js', 'utf8');
const sha256 = (name) => createHash('sha256').update(name).digest('hex');
const block = (source, start, end) => source.slice(source.indexOf(start), source.indexOf(end));
const script = block(data, 'function _fbKey', 'window.firebaseLeaveLeaderboard') +
  pinClient +
  block(app, 'async function obDirectNameStatus', 'async function obClaimNo') +
  block(app, 'function obGoToPin', 'let obPromiseCopyStage') +
  block(app, 'async function obFinishNew', 'const _obAvatarAchievements');

function fixture(name, { direct = true, rows = {}, response = { exists: false }, saved = false } = {}) {
  const reads = [];
  const calls = [];
  const elements = new Map();
  const lookup = (id) => {
    if (!elements.has(id)) elements.set(id, {
      value: name, textContent: '', focus() {},
      classList: { add() {}, remove() {} }
    });
    return elements.get(id);
  };
  const context = vm.createContext({
    crypto: webcrypto, TextEncoder, TextDecoder, btoa, atob,
    NLSecurity: {
      sha256, cleanName: (text) => text.trim(), clip: (text, max) => text.slice(0, max),
      sanitizeAvatar: () => null,
      num: (value, min, max, fallback) => value == null ? fallback : Math.min(max, Math.max(min, Number(value)))
    },
    MODULE_ABBR: { Digital: 'D' }, PRESTIGE_CONFIG: [{}, {}],
    _db: { ref(path) { return {
      child: (field) => this.ref(path + '/' + field),
      async once() {
        reads.push(path);
        if (rows[path] instanceof Error) throw rows[path];
        return { val: () => rows[path] ?? null };
      },
      async transaction(update) {
        const current = rows[path] ?? null;
        const first = update(null);
        const next = current ? update(current) : first;
        rows[path] = next;
        return { snapshot: { val: () => next } };
      }
    }; } },
    _obName: name, _obClaim: null, _obPin: '', _obPinPurpose: 'new', _obDirectPinSaving: false, _obSelectedGender: 'divers',
    _obSelectedModule: 'Digital', _obDraft: {}, _obAvatarAchievements: [], kioskNeedsPin: false,
    state: { name: '' },
    document: { getElementById: lookup }, localStorage: { getItem: () => saved },
    accountSaveKey: (nickname) => nickname,
    nlUsesDirectFirebase: () => direct,
    lookupAccountName: async () => {
      if (response instanceof Error) throw response;
      return response;
    },
    openAccountSession: async (...args) => { calls.push(['session', ...args]); return 'ok'; },
    obShowStep: (step) => calls.push(step),
    obEnterApp: () => calls.push('app'),
    defaultAvatar: () => ({}), grantStarterRewards() {}, recordAvatarCreation: () => []
  });
  context.window = context;
  vm.runInContext(script, context);
  return { context, reads, calls, lookup };
}

test('Firebase identifies old account keys and opens the PIN form without reading PIN data', async () => {
  const name = 'Alex. Test';
  for (const key of ['Alex%2E%20Test', 'nl~' + sha256(name)]) {
    const { context, reads, calls, lookup } = fixture(name, { rows: { [`accounts/${key}/name`]: name } });
    await context.obSubmitName();
    assert.deepEqual(calls, ['pin']);
    assert.match(lookup('obPinLead').textContent, /„Alex\. Test“/);
    assert.ok(reads.filter((path) => path.startsWith('accounts/')).every((path) => path.endsWith('/name')));
  }
});

test('an existing browser-only profile can set up its PIN; an unknown nickname starts registration', async () => {
  const fresh = fixture('Alex');
  await fresh.context.obSubmitName();
  assert.deepEqual(fresh.calls, ['module']);
  const local = fixture('Alex', { saved: true });
  await local.context.obSubmitName();
  assert.deepEqual(local.calls, ['setpin']);
});

test('lookup failures do not fall through to registration', async () => {
  const error = new Error('offline');
  for (const config of [{ rows: { 'accounts/Alex/name': error } }, { direct: false, response: error }, { direct: false, response: {} }]) {
    const { context, calls, lookup } = fixture('Alex', config);
    await context.obSubmitName();
    assert.deepEqual(calls, []);
    assert.match(lookup('nameErr').textContent, /gerade nicht geprüft/);
  }
});

test('an existing hosted PIN account goes straight to the PIN form', async () => {
  const { context, calls, lookup } = fixture('Alex', { direct: false, response: { exists: true, pinSet: true } });
  await context.obSubmitName();
  assert.deepEqual(calls, ['pin']);
  assert.match(lookup('obPinLead').textContent, /„Alex“/);
});

test('a hosted new account still requires a PIN before the final registration step', async () => {
  const { context, calls } = fixture('Alex', { direct: false });
  await context.obSubmitName();
  await context.obFinishNew();
  assert.deepEqual(calls, ['module', 'setpin']);
});

test('Firebase rechecks that a nickname is free before creating the browser profile', async () => {
  const rows = {};
  const { context, calls } = fixture('Alex', { rows });
  await context.obSubmitName();
  context._obPin = '1234';
  rows['accounts/Alex/name'] = 'Alex';
  assert.equal(await context.obFinishNew(), undefined);
  assert.deepEqual(calls, ['module', 'pin']);
  assert.equal(context.state.name, '');
});

test('an active board profile without a PIN can keep its nickname and public score', async () => {
  const rows = { 'leaderboard/Alex': { name: 'Alex', xp: 875, totalXP: 1925, kohle: 40, module: 'D', admin: true } };
  const { context, calls, lookup } = fixture('Alex', { rows });
  await context.obSubmitName();
  assert.deepEqual(calls, ['claim']);
  await context.obClaimYes();
  lookup('obNewPin').value = lookup('obNewPinAgain').value = '1234';
  await context.obSaveWizardPin();
  assert.deepEqual(calls, ['claim', 'setpin', ['session', '1234', 'Alex'], 'app']);
  const profile = await context.nlReadDirectPinProfile('Alex', '1234');
  assert.deepEqual([profile.xp, profile.totalXP, profile.kohle, profile.module, profile.admin], [875, 1925, 40, 'Digital', undefined]);
  assert.equal(rows['leaderboard/Alex'].xp, 875);
  const returning = fixture('Alex', { rows });
  await returning.context.obSubmitName();
  assert.deepEqual(returning.calls, ['pin']);
});

test('an archived, test, or conflicting board entry never opens a PIN-setup claim', async () => {
  for (const [name, rows] of [
    ['Alex', { 'archiv/Alex': { name: 'Alex' } }],
    ['Alex', { 'leaderboard/Alex': { name: 'Alex', isTestUser: true } }],
    ['Alex.', { 'leaderboard/Alex_': { name: 'Alex_' } }]
  ]) {
    const { context, calls, lookup } = fixture(name, { rows });
    await context.obSubmitName();
    assert.deepEqual(calls, []);
    assert.match(lookup('nameErr').textContent, /archiviert|vergeben/);
    await assert.rejects(context.nlClaimBoardProfile(name, '1234'), { code: 'BOARD_NOT_ACTIVE' });
  }
});

test('a PIN added during a board claim is requested and never overwritten', async () => {
  const rows = { 'leaderboard/Alex': { name: 'Alex', xp: 875 } };
  const { context, calls, lookup } = fixture('Alex', { rows });
  await context.obSubmitName();
  await context.obClaimYes();
  await context.nlWriteBrowserAccount({ name: 'Alex' }, '2222');
  lookup('obNewPin').value = lookup('obNewPinAgain').value = '1234';
  await context.obSaveWizardPin();
  assert.deepEqual(calls, ['claim', 'setpin', 'pin']);
  assert.equal((await context.nlReadDirectPinProfile('Alex', '2222')).name, 'Alex');
  await assert.rejects(context.nlReadDirectPinProfile('Alex', '1234'), { code: 'PIN_WRONG' });
});

test('new Firebase registration requires a PIN and a fresh browser can look up and verify it', async () => {
  const rows = {};
  const first = fixture('Alex', { rows });
  await first.context.obSubmitName();
  first.context.obGoToPin();
  await first.context.obFinishNew();
  assert.deepEqual(first.calls, ['module', 'setpin', 'setpin']);
  first.lookup('obNewPin').value = first.lookup('obNewPinAgain').value = '1234';
  await first.context.obSaveWizardPin();
  assert.equal(await first.context.obFinishNew(), true);
  const record = rows['browserAccounts/' + sha256('Alex')];
  assert.ok(record.data);
  assert.equal(record.pin, undefined);
  assert.equal(record.name, undefined);
  const second = fixture('Alex', { rows });
  await second.context.obSubmitName();
  assert.deepEqual(second.calls, ['pin']);
  await assert.rejects(second.context.nlReadDirectPinProfile('Alex', '9999'), { code: 'PIN_WRONG' });
  assert.equal((await second.context.nlReadDirectPinProfile('Alex', '1234')).module, 'Digital');
  await assert.rejects(second.context.nlWriteBrowserAccount({ name: 'Alex' }, '2222'), { code: 'NAME_TAKEN' });
  await assert.rejects(second.context.nlSetDirectAccountPin('Alex', '2222', '9999'), { code: 'PIN_WRONG' });
  await second.context.nlSetDirectAccountPin('Alex', '2222', '1234');
  await assert.rejects(second.context.nlReadDirectPinProfile('Alex', '1234'), { code: 'PIN_WRONG' });
  assert.equal((await second.context.nlReadDirectPinProfile('Alex', '2222')).name, 'Alex');
});

test('the browser compatibility build verifies the existing scrypt PIN format', async () => {
  const salt = '1234567890abcdef1234567890abcdef';
  const hash = scryptSync('3456', salt, 32).toString('hex');
  const bundle = readFileSync('js/vendor/scrypt.js').toString('base64');
  const { scryptAsync } = await import('data:text/javascript;base64,' + bundle);
  const { context, reads } = fixture('Alex', { rows: { 'accounts/Alex/name': 'Alex', 'accounts/Alex/pinHash': salt + ':' + hash, 'accounts/Alex/xp': 875 } });
  context.nlLegacyPinDigest = async (pin, input) => Buffer.from(await scryptAsync(pin, input, { N: 16384, r: 8, p: 1, dkLen: 32 })).toString('hex');
  await assert.rejects(context.nlReadDirectPinProfile('Alex', '1234'), { code: 'PIN_WRONG' });
  assert.ok(!reads.includes('accounts/Alex/xp'));
  assert.equal((await context.nlReadDirectPinProfile('Alex', '3456')).xp, 875);
});
