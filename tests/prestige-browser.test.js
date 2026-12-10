const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const app = readFileSync('js/app.js', 'utf8');
const source = app.slice(app.indexOf('let prestigeSaving = null;'), app.indexOf('function celebratePrestige()'));

function fixture(direct = true) {
  const snapshots = [], messages = [], calls = [];
  const button = {};
  const context = vm.createContext({
    state: { name: 'Test', xp: 5360, totalXP: 11000, prestige: 1, kohle: 100 },
    MAX_XP: 5360, PRESTIGE_CONFIG: Array(6),
    document: { getElementById: () => button },
    nlUsesDirectFirebase: () => direct,
    saveState() { snapshots.push(JSON.parse(JSON.stringify(context.state))); },
    closeModal: () => calls.push('close'),
    celebratePrestige: () => calls.push('celebrate'),
    showToast: (message) => messages.push(message),
    saveAccountPrestige: async (level) => { calls.push('api'); return { prestige: level, xp: 0 }; },
    applyKioskAccount: (snapshot) => Object.assign(context.state, snapshot)
  });
  const run = (expression) => vm.runInContext(expression, context);
  run(source);
  return { context, run, snapshots, messages, calls, button };
}

test('Prestige on GitHub Pages saves a single new level before showing the celebration', async () => {
  const { run, snapshots, calls, button } = fixture();
  await run('const first = doPrestige(); if (first !== doPrestige()) throw new Error("duplicate request"); first');
  assert.deepEqual(snapshots, [{ name: 'Test', xp: 0, totalXP: 11000, prestige: 2, kohle: 100 }]);
  assert.deepEqual(calls, ['close', 'celebrate']);
  await run('doPrestige()');
  assert.equal(snapshots.length, 1, 'cannot ascend again with zero current XP');
  assert.equal(button.disabled, false);
  assert.equal(run('prestigeSaving'), null);
});

test('a failed browser save leaves XP and Prestige unchanged and allows retry', async () => {
  const { context, run, calls, messages, button } = fixture();
  const save = context.saveState;
  context.saveState = () => { throw new Error('Storage unavailable'); };
  await run('doPrestige()');
  assert.equal(context.state.prestige, 1);
  assert.equal(context.state.xp, 5360);
  assert.deepEqual(calls, []);
  assert.equal(messages.length, 1);
  assert.equal(button.disabled, false);
  context.saveState = save;
  await run('doPrestige()');
  assert.equal(context.state.prestige, 2);
});

test('connected accounts still wait for the account API and ignore a response after switching accounts', async () => {
  const { context, run, calls } = fixture(false);
  await run('doPrestige()');
  assert.deepEqual(calls, ['api', 'close', 'celebrate']);
  let resolve;
  context.saveAccountPrestige = () => new Promise((done) => { resolve = done; });
  const pending = run('state.xp = MAX_XP; doPrestige()');
  await Promise.resolve();
  run('state = { ...state, name: "Other" }');
  resolve({ prestige: 3, xp: 0 });
  await pending;
  assert.equal(context.state.prestige, 2);
});
