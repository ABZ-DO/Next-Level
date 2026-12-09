const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '../js/kiosk.js'), 'utf8');

function kioskPage() {
  const ctx = vm.createContext({
    state: { name: 'Testkonto', prestige: 1 },
    document: { addEventListener() {}, getElementById() {} },
    addEventListener() {},
    defaultAvatar: () => ({ skinColor: 'skin-natural-03', clothes: 'top-tee' })
  });
  ctx.window = ctx;
  const run = (code) => vm.runInContext(code, ctx);
  run(source);
  run(`
    let account = { avatar: defaultAvatar(), avatarVersion: 1, serverTime: 1, kohle: 100, kioskUnlockedAt: 1 };
    renderKiosk = () => {};
    renderKioskDraft = () => {};
    refreshKioskTryCards = () => {};
    applyKioskAccount(account);
  `);
  return run;
}

test('a late account response keeps the try-on draft while updating the wallet', () => {
  const run = kioskPage();
  run(`
    tryKioskItem({ id: 'skin-blue', slot: 'skinColor' });
    applyKioskAccount({ ...account, kohle: 110, serverTime: 2 });
  `);
  assert.equal(run('kioskDraft.skinColor'), 'skin-blue');
  assert.equal(run('state.avatar.skinColor'), 'skin-natural-03');
  assert.equal(run('state.kohle'), 110);
  run('applyKioskAccount(account)');
  assert.equal(run('state.kohle'), 110);
  assert.equal(run('kioskDraft.skinColor'), 'skin-blue');
});

test('new saved avatars are merged with local edits and explicit save ends the draft', () => {
  const run = kioskPage();
  run(`
    tryKioskItem({ id: 'skin-blue', slot: 'skinColor' });
    const remote = { ...account, avatar: { ...account.avatar, clothes: 'top-hoodie' }, avatarVersion: 2, serverTime: 2 };
    applyKioskAccount(remote);
  `);
  assert.equal(run('kioskDraft.clothes'), 'top-hoodie');
  assert.equal(run('kioskDraft.skinColor'), 'skin-blue');
  assert.equal(run('draftDirty()'), true);
  run('applyKioskAccount({ ...remote, avatar: kioskDraft, avatarVersion: 3, serverTime: 3 }, { acceptSavedAvatar: true })');
  assert.equal(run('draftDirty()'), false);
  assert.equal(run('state.avatar.skinColor'), 'skin-blue');
});

test('saving an unchanged unlock response does not trigger a progress request loop', async () => {
  const run = kioskPage();
  run(`
    let requests = 0;
    let reply;
    kioskApi = () => { requests++; return new Promise((resolve) => { reply = resolve; }); };
    function saveState({ syncKiosk = true } = {}) { if (syncKiosk) markKioskUnlock(); }
    account = { ...account, kioskUnlockedAt: 0 };
    applyKioskAccount(account);
    markKioskUnlock();
    markKioskUnlock();
    reply({ ...account, kohle: 120, serverTime: 2 });
  `);
  await new Promise(setImmediate);
  assert.equal(run('requests'), 1);
  assert.equal(run('kioskProgressPending'), '');
  assert.equal(run('state.kohle'), 120);
});

test('a saved prestige advances the current run but keeps lifetime XP and ignores older snapshots', () => {
  const run = kioskPage();
  run(`
    state.xp = 5510;
    state.totalXP = 11000;
    applyKioskAccount({ ...account, prestige: 2, xp: 0, totalXP: 10810, serverTime: 3 }, { syncProgress: true });
    applyKioskAccount({ ...account, prestige: 1, xp: 5510, serverTime: 2 });
  `);
  assert.equal(run('state.prestige'), 2);
  assert.equal(run('state.xp'), 0);
  assert.equal(run('state.totalXP'), 11000);
});

test('an existing account used without a local save restores progress even when its admin revision is zero', () => {
  const run = kioskPage();
  run(`
    state.prestige = 0;
    state.xp = 0;
    state.totalXP = 0;
    applyKioskAccount({ ...account, xp: 450, totalXP: 450, prestige: 0, adminRevision: 0, serverTime: 2 },
      { syncProgress: true, freshLogin: true });
  `);
  assert.equal(run('state.xp'), 450);
  assert.equal(run('state.totalXP'), 450);
});

test('prestige waits for earlier XP requests before asking the server to reset rank XP', async () => {
  const run = kioskPage();
  const advanced = run(`
    const calls = [];
    let finishGrant;
    kioskApi = (_, __, body) => {
      calls.push(body.kind);
      if (body.kind === 'play') return new Promise((resolve) => { finishGrant = resolve; });
      return Promise.resolve({ prestige: 2 });
    };
    kioskNoteKohle({ kind: 'play', xp: 100, id: 'test-grant' });
    saveAccountPrestige(2);
  `);
  assert.equal(run('calls.join()'), 'play');
  run('finishGrant(account)');
  assert.equal((await advanced).prestige, 2);
  assert.equal(run('calls.join()'), 'play,prestige');
});
