const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash, webcrypto } = require('node:crypto');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const { badgeDefaults } = require('../server/badge-defaults');
const { badgeReward } = require('../server/badge-redemption');

const source = readFileSync('js/extras.js', 'utf8');
const app = readFileSync('js/app.js', 'utf8');
const processCodeSource = app.match(/^function processCode\([\s\S]*?^}/m)[0];
const sha256 = (value) => createHash('sha256').update(value, 'utf8').digest('hex');
const json = (value) => JSON.parse(JSON.stringify(value));

function setup() {
  const noop = () => {};
  const fields = {};
  const grants = [];
  const writes = [];
  const snapshots = [];
  const feedback = [];
  const floats = [];
  let admin = true;
  const builtin = { bid: 'b_legacy', hash: sha256('Original-Permacode'), xp: 75, badge: { name: 'Beispiel', emoji: '🏅', desc: '' } };
  const context = vm.createContext({
    crypto: webcrypto,
    document: { addEventListener: noop, getElementById: (id) => fields[id] },
    firebase: { database: () => ({ ref: () => ({ update: async (patch) => writes.push(json(patch)) }) }) },
    CODES: [builtin], SPECIAL_BADGES: [], ABZ_CODE_HASHES: [], STALKER_CODE_HASHES: [],
    state: { name: 'Test', usedCodes: [], unlockedBadges: [], unlockedAchievements: [], logbuch: [] },
    NLSecurity: { esc: String, isAdmin: () => admin, sha256, safeEmoji: (emoji) => emoji },
    showToast: (msg) => feedback.push(msg), openModal: noop, closeModal: noop, saveState: noop, render: noop, setTimeout: noop, setInterval: noop,
    showAdminPane: noop, _showLevelUpModalNow: noop, openSettings: noop, confirmResetAll: noop, fireBigConfetti: noop,
    confirm: () => true, checkRankUp: () => [], checkAchievements: () => [],
    scheduleModals: noop, processModalQueue: noop, _modalQueue: [], _modalBusy: false,
    kioskPendingGrants: new Set(), kioskSigningOut: false,
    applyKioskAccount: (snapshot) => snapshots.push(snapshot),
    spawnXPFloat: (xp, kohle) => floats.push([xp, kohle]),
    rewardLabel: (xp, kohle) => `+${xp} XP / +${kohle ?? Math.floor(xp / 10)} Kohle`,
    addLogbuchEntry: (entry) => context.state.logbuch.push(entry),
    claimConfiguredReward: async (kind, id, xp) => {
      grants.push({ xp, kind, grantId: 'endspurt-' + id });
      return { xp, kohle: Math.floor(xp / 10) };
    },
    awardXp: (xp, options) => {
      grants.push({ xp, ...options });
      return { xp, kohle: options.kohle ?? Math.floor(xp / 10) };
    }
  });
  context.window = context;
  const run = (code) => vm.runInContext(code, context);
  run(readFileSync('js/endspurt-config.js', 'utf8'));
  run(source);
  const badgeFields = (perma, original = '', off = false) => Object.assign(fields, {
    beName: { value: 'Neues Abzeichen' }, beEmoji: { value: '🎯' }, beDesc: { value: 'Ein Test' },
    beXp: { value: '40' }, beKohle: { value: '' }, beSecret: { checked: true },
    bePerma: { value: perma, getAttribute: () => original }, bePermaOff: { checked: off }
  });
  return { context, run, fields, grants, writes, snapshots, feedback, floats, badgeFields, setAdmin: (value) => { admin = value; } };
}

test('all recovered permacodes match the shipped badge hashes, including mixed case', () => {
  const { permacodes, hashes } = badgeDefaults({});
  const builtIn = vm.runInNewContext(app.match(/const CODES = \[[\s\S]*?\n\];/)[0] + '\nCODES');
  const recovered = Object.keys(permacodes).filter((id) => /^b_[a-f0-9]{16}$/.test(id));
  assert.equal(recovered.length, 29);
  for (const id of recovered) {
    const expected = builtIn.find((entry) => 'b_' + entry.hash.slice(0, 16) === id && entry.badge);
    assert.ok(expected, id);
    assert.equal(sha256(permacodes[id]), expected.hash);
    assert.equal(hashes[id], expected.hash);
  }
  const extra = badgeDefaults({ b_hochecker: ' Via-Checker ' });
  assert.equal(extra.permacodes.b_hochecker, 'Via-Checker');
  assert.equal(extra.hashes.b_hochecker, sha256('Via-Checker'));
});

test('all shipped single-code badge amounts and eligibility match the browser catalog', () => {
  const builtIn = vm.runInNewContext(app.match(/const CODES = \[[\s\S]*?\n\];/)[0] + '\nCODES');
  const extra = vm.runInNewContext(source.match(/const NL_NEW_BADGES = \[[\s\S]*?\n\];/)[0] + '\nNL_NEW_BADGES');
  for (const code of [...builtIn, ...extra]) {
    const id = code.bid || 'b_' + code.hash.slice(0, 16);
    const expected = code.completionOnly ? null : code.xp;
    assert.equal(badgeReward(id, {}, null, true)?.xp ?? null, expected, id);
    assert.equal(badgeReward(id, {}, null, false)?.xp ?? null, code.adminOnly ? null : expected, id);
  }
});

test('only an admin sees a default or override that matches the current permacode hash', () => {
  const { run, setAdmin } = setup();
  run(`_nlBadgeDefaults.b_legacy = 'Original-Permacode'; _nlBadgeAdmin.b_legacy = { permacode: 'stale' }`);
  assert.equal(run("nlBadgePermacode(nlBaseBadge('b_legacy'))"), 'Original-Permacode');
  run(`_nlBadgeSettings.b_legacy = { permaHash: NLSecurity.sha256('Override'), secret: true }; nlApplyBadgeSettings()`);
  assert.equal(run("CODES.find((code) => code.bid === 'b_legacy').secret"), true);
  assert.equal(run("nlBadgePermacode(CODES[0])"), '');
  run(`_nlBadgeAdmin.b_legacy.permacode = 'Override'`);
  assert.equal(run("nlBadgePermacode(CODES[0])"), 'Override');
  setAdmin(false);
  assert.equal(run("nlBadgePermacode(CODES[0])"), '');
});

test('new badge gets an actual permacode in one write, and removing it keeps one-time codes intact', async () => {
  const { run, fields, writes, badgeFields } = setup();
  badgeFields('');
  fields.beName.value = 'Bonus';
  run(`_nlEditId = 'c_newbadge'; _nlEditNew = true`);
  await run('nlSaveBadge()');
  const [created] = writes;
  const code = created['badgeAdmin/c_newbadge/permacode'];
  assert.match(code, /^ABZ-[A-Z2-9]{10}$/);
  assert.equal(created['badgeSettings/c_newbadge/permaHash'], sha256(code));
  assert.equal(created['badgeSettings/c_newbadge/secret'], true);

  badgeFields('', code, true);
  await run('nlSaveBadge()');
  const [, removed] = writes;
  assert.equal(removed['badgeSettings/c_newbadge/permaOff'], true);
  assert.equal(removed['badgeSettings/c_newbadge/permaHash'], null);
  assert.equal(removed['badgeAdmin/c_newbadge/permacode'], null);
  assert.ok(Object.keys(removed).every((key) => !key.includes('/single')));
});

test('editing metadata never deletes the active code when its plaintext was unavailable', async () => {
  const { run, badgeFields, writes } = setup();
  badgeFields('');
  run(`_nlEditId = 'b_legacy'; _nlBadgeSettings.b_legacy = { permaHash: NLSecurity.sha256('private') };`);
  await run('nlSaveBadge()');
  assert.ok(Object.hasOwn(writes[0], 'badgeSettings/b_legacy/name'));
  assert.ok(!Object.hasOwn(writes[0], 'badgeSettings/b_legacy/permaHash'));
  assert.ok(!Object.hasOwn(writes[0], 'badgeAdmin/b_legacy/permacode'));
});

test('single code requests send plaintext to the account API and present the exact receipt once', async () => {
  const { run, context, grants, snapshots, feedback, floats } = setup();
  const hash = sha256('ONE-TIME');
  const requests = [];
  const account = { name: 'Test', xp: 141, kohle: 31 };
  run(processCodeSource);
  context.kioskApi = async (...args) => {
    requests.push(json(args));
    if (requests.length === 1) throw new Error('lost response');
    return { account, redemption: { badgeId: 'b_legacy', hash, xp: 141, kohle: 31, count: 0, ts: 15 } };
  };
  run(`_nlBadgeSettings.b_legacy = { permaOff: true, single: { '${hash}': { used: false } } }; nlApplyBadgeSettings();`);
  assert.equal(run("CODES[0].hash"), 'off:b_legacy');
  await run("nlRedeemSingle('One-Time', 'b_legacy')");
  assert.equal(context.state.usedCodes.length, 0);
  assert.match(feedback[0], /noch einmal/);
  run(`_nlBadgeSettings.b_legacy.single['${hash}'].used = true`);
  await run("nlRedeemSingle('One-Time', 'b_legacy')");
  await run("nlRedeemSingle('One-Time', 'b_legacy')");
  assert.deepEqual(requests, Array(3).fill(['/api/me/badge-code', 'POST', { code: 'One-Time', badgeId: 'b_legacy' }]));
  assert.deepEqual(snapshots, [account, account]);
  assert.equal(grants.length, 0);
  assert.deepEqual(json(context.state.usedCodes), [{ hash, ts: 15 }]);
  assert.equal(context.state.logbuch[0].reward, '+141 XP / +31 Kohle');
  assert.equal(context._modalQueue[0].badge.xp, 141);
  assert.deepEqual(floats, [[141, 31]]);
});

test('repeatable receipt merges account count with legacy progress and preserves the follow-up badge', async () => {
  const { run, context, grants } = setup();
  run(processCodeSource);
  run(`nlApplyBadgeSettings(); nlX().counts = { b_freiwillig: 3 };`);
  const repeat = async (count) => {
    context.kioskApi = async () => ({
      account: { name: 'Test' },
      redemption: { badgeId: 'b_freiwillig', hash: sha256('code' + count), xp: 110, kohle: 20, count, ts: count }
    });
    await run(`nlRedeemSingle('code${count}', 'b_freiwillig')`);
  };
  await repeat(1);
  await repeat(2);
  await repeat(2);
  assert.equal(run("nlX().counts.b_freiwillig"), 5);
  assert.deepEqual(Array.from(context.state.unlockedBadges, (badge) => badge.bid), ['b_freiwillig', 'b_freiwillig5']);
  assert.equal(context.state.usedCodes.length, 2);
  assert.equal(context.state.logbuch[1].typeLabel, 'Abzeichen (erneut)');
  assert.equal(context.state.logbuch[1].reward, '+110 XP / +20 Kohle');
  assert.deepEqual(grants.map(({ grantId }) => grantId), ['b_freiwillig5']);
});

test('Instagram confirmation cannot bypass a disabled, changed or deleted permacode', () => {
  const ctx = { state: { usedCodes: [] }, CODES: [], calls: [], showToast() {}, document: { getElementById() {} } };
  ctx.processCode = (code) => ctx.calls.push(code);
  vm.createContext(ctx);
  vm.runInContext(app.slice(app.indexOf('const INSTA_CODE_HASH'), app.indexOf('function initSocial()')), ctx);
  vm.runInContext('CODES.push({ hash: INSTA_CODE_HASH, baseHash: INSTA_CODE_HASH }); confirmInstaFollow()', ctx);
  assert.equal(ctx.calls.length, 1);
  for (const hash of ['off:b_insta', sha256('REPLACEMENT')]) {
    ctx.CODES[0].hash = hash;
    assert.equal(vm.runInContext('instaBadgeDone()', ctx), true);
    vm.runInContext('confirmInstaFollow()', ctx);
  }
  ctx.CODES.length = 0;
  vm.runInContext('confirmInstaFollow()', ctx);
  assert.equal(ctx.calls.length, 1);
});

test('a prior Endspurt Achievement migrates with its date and old reward without granting again', () => {
  const { run, context, grants } = setup();
  context.state.unlockedAchievements.push({ id: 'endspurt', ts: 123 });
  context.state.logbuch.push({ type: 'achievement', title: 'Endspurt gemeistert', reward: '+150 XP' });
  context.state.showcase = ['starter', 'endspurt'];
  run('nlMigrateEndspurt(); nlMigrateEndspurt()');
  assert.equal(context.state.unlockedBadges.length, 1);
  assert.equal(context.state.unlockedBadges[0].bid, 'b_endspurt');
  assert.equal(context.state.unlockedBadges[0].ts, 123);
  assert.equal(context.state.x.endspurt.allDone, 123);
  assert.equal(context.state.unlockedAchievements.length, 0);
  assert.deepEqual(json(context.state.showcase), ['starter']);
  assert.equal(context.state.logbuch[0].type, 'badge');
  assert.equal(context.state.logbuch[0].reward, '+150 XP');
  assert.equal(grants.length, 0);
});

test('only the final real checklist item grants the badge; lock, placeholders and repeats grant nothing', async () => {
  const achievements = vm.runInNewContext(app.match(/const ACHIEVEMENTS = \[[\s\S]*?\n\];/)[0] + '\nACHIEVEMENTS');
  assert.equal(achievements.some(({ id }) => id === 'endspurt'), false);
  const { run, context, grants } = setup();
  run(`_nlEndspurtRemote = { ...NL_ENDSPURT_DEFAULT, one: { title: 'Real 1', xp: 40 }, two: { title: 'Real 2', xp: 60 } };`);
  run(`nlEndspurtDone('one'); nlEndspurtState().open = true; nlStartEndspurt(); nlEndspurtDone('e1');`);
  assert.equal(grants.length, 0);
  await run(`nlEndspurtDone('one')`);
  await run(`nlEndspurtDone('one')`);
  assert.equal(context.state.unlockedBadges.length, 0);
  await run(`nlEndspurtDone('two')`);
  await run(`nlEndspurtDone('two'); nlMigrateEndspurt()`);
  assert.equal(context.state.unlockedBadges.length, 1);
  assert.equal(context.state.unlockedBadges[0].bid, 'b_endspurt');
  assert.deepEqual(grants.map(({ xp, grantId }) => [xp, grantId]),
    [[40, 'endspurt-one'], [60, 'endspurt-two'], [150, 'ach-endspurt']]);
});

test('deleting the final configured item keeps the checklist empty and does not restore defaults', async () => {
  const { run, context } = setup();
  let remote = { only: { title: 'Letzter Punkt', xp: 10 } };
  context.firebase = { database: () => ({
    ref(path) {
      assert.equal(path, 'endspurt/items');
      return { async transaction(fn) {
        remote = json(fn(remote));
        return { committed: true, snapshot: { val: () => remote } };
      } };
    }
  }) };
  await run(`_nlEndspurtEdit = 'only'; deleteEndspurtItem()`);
  assert.deepEqual(remote, { _configured: true });
  assert.equal(run('nlEndspurtItems(true).length'), 0);
});

test('a configured checklist can complete after an uncompleted task is removed', async () => {
  const { run, context, fields, grants } = setup();
  fields.endspurtGrid = { querySelector: () => null };
  await run(`_nlEndspurtRemote = { one: { title: 'Real 1', xp: 40 }, two: { title: 'Real 2', xp: 60 } };
    nlEndspurtState().open = true; nlStartEndspurt(); nlEndspurtDone('one');`);
  assert.equal(context.state.unlockedBadges.length, 0);
  run(`delete _nlEndspurtRemote.two; nlRenderEndspurt(); nlRenderEndspurt()`);
  assert.equal(context.state.unlockedBadges.length, 1);
  assert.deepEqual(grants.map(({ xp }) => xp), [40, 150]);
});
