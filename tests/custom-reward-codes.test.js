const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

const source = readFileSync('js/custom-reward-codes.js', 'utf8');
const extras = readFileSync('js/extras.js', 'utf8');
const app = readFileSync('js/app.js', 'utf8');
const boostFactors = extras.slice(extras.indexOf('let _nlBoost ='), extras.indexOf('function nlFactorText'));
const sha256 = (text) => createHash('sha256').update(text).digest('hex');
const rewardPath = (code) => 'customRewardCodes/' + sha256(code);
const terms = { xp: 125, kohle: 34, target: '', total: 3, perUser: 2 };

function fixture() {
  const rows = new Map();
  const storage = new Map();
  const snapshot = (value) => ({ val: () => value, exists: () => value != null });
  let txError;
  const db = {
    ref(path) {
      return {
        async once() { return snapshot(rows.get(path) ?? null); },
        async transaction(update) {
          if (txError) throw txError;
          const current = rows.get(path) ?? null;
          const first = update(null); // cold compat SDK cache
          const next = current == null ? first : update(current);
          if (next === undefined) return { committed: false, snapshot: snapshot(current) };
          if (next != null) rows.set(path, next);
          return { committed: true, snapshot: snapshot(next) };
        }
      };
    }
  };
  const feedback = [];
  const state = { name: 'Anna', x: {}, xp: 0, kohle: 0 };
  const context = vm.createContext({
    db, state, admin: true, direct: true, CODES: [], NL_BASE_CODES: [],
    localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    NLSecurity: { sha256, isAdminCode: (code) => code === 'ADMIN-EXAMPLE', cleanName: (name) => name.trim().slice(0, 40) },
    nlAdminView: () => context.admin,
    nlUsesDirectFirebase: () => context.direct,
    nlReservedHashes: () => new Set([sha256('KNOWN-BADGE')]),
    nlPermaReserved: (code) => code.startsWith('BONUS-'),
    nlLegacySettings: () => ({}),
    nlNetworkDeadline: (promise) => promise,
    nlDb: () => db,
    nlX: () => state.x,
    nlRandom: () => 'synthetic-claim',
    nlFeedback: (_, type, text) => feedback.push([type, text]),
    saveState: () => {},
    rewardLabel: (xp, kohle) => `${xp} XP / ${kohle} Kohle`,
    awardXp: (xp, options) => {
      assert.equal(options.noBoost, true);
      state.xp += xp;
      state.kohle += options.kohle;
    },
    addLogbuchEntry() {}, checkAchievements: () => [], checkRankUp: () => [],
    render() {}, scheduleModals() {}, _modalBusy: false, processModalQueue() {}
  });
  vm.runInContext(source + '\n' + boostFactors, context);
  return {
    context, rows, state, feedback, storage,
    setTxError: (error) => { txError = error; },
    create: (code, options = terms) => context.nlCreateCustomReward(db, code, options),
    claim: (code, player, claim) => context.nlClaimCustomReward(db.ref(rewardPath(code)), sha256(player), claim)
  };
}

test('a bonus code created in browser mode can be entered in the main Codes tab', async () => {
  const { context, create, feedback, state } = fixture();
  await create('TEAM-2026');
  const input = { value: 'team-2026' };
  let redeeming;
  const redeem = context.nlRedeemCustomReward;
  context.nlRedeemCustomReward = (...args) => { redeeming = redeem(...args); };
  Object.assign(context, {
    document: { getElementById: (id) => id === 'codeInput' ? input : {} },
    MAX_XP: 5360, ABZ_CODE_HASHES: [], STALKER_CODE_HASHES: [], SPECIAL_BADGES: [],
    _showCodeFeedback: () => assert.fail('The created bonus code should be recognized')
  });
  context.NLSecurity.isAdmin = () => false;
  context.NLSecurity.tryAdminCode = () => false;
  vm.runInContext(app.slice(app.indexOf('function redeemCode()'), app.indexOf('function processCode(')), context);
  context.redeemCode();
  assert.ok(redeeming);
  await redeeming;
  assert.deepEqual([state.xp, state.kohle, input.value], [125, 34, '']);
  assert.equal(feedback.at(-1)[0], 'success');
});

test('custom code creation is atomic and case-insensitive; a duplicate never overwrites the original', async () => {
  const { rows, create } = fixture();
  const created = await Promise.allSettled([create(' team-2026 '), create('TEAM-2026', { ...terms, xp: 999 })]);
  assert.equal(created[0].value, 'TEAM-2026');
  assert.equal(created[1].reason.code, 'DUPLICATE');
  assert.equal(rows.size, 1);
  const row = rows.get(rewardPath('TEAM-2026'));
  assert.equal(row.xp, 125);
  assert.equal(row.used, 0);
  assert.equal(row.code, 'TEAM-2026');
});

test('custom codes refuse collisions with existing code families and reject invalid inputs', async () => {
  const { context, rows, create } = fixture();
  rows.set('badgeSettings', { sample: { permaHash: sha256('BADGE-2026'), single: { [sha256('SINGLE-1')]: true } } });
  rows.set('challengePool', { sample: { code: 'Modul-2026' } });
  rows.set('rewardCodes/' + sha256('LEGACY-1'), { xp: 10 });
  for (const code of ['KNOWN-BADGE', 'badge-2026', 'SINGLE-1', 'modul-2026', 'LEGACY-1', 'BONUS-SAMPLE', 'ADMIN-EXAMPLE']) {
    await assert.rejects(create(code), { code: 'DUPLICATE' });
  }
  await assert.rejects(create('NO SPACES'), { code: 'FORMAT' });
  await assert.rejects(create('AMOUNT-1', { ...terms, xp: 0, kohle: 0 }), { code: 'AMOUNT' });
  await assert.rejects(create('LIMIT-1', { ...terms, perUser: 4 }), { code: 'LIMIT' });
  context.admin = false;
  await assert.rejects(create('TEAM-2026'), { code: 'ADMIN' });
  assert.equal(rows.size, 3);
});

test('redemptions enforce per-nickname and global limits and replay without a new debit', async () => {
  const { rows, create, claim } = fixture();
  await create('TEAM-2026');
  assert.equal((await claim('TEAM-2026', 'A', 'a1')).xp, 125);
  await claim('TEAM-2026', 'A', 'a2');
  await assert.rejects(claim('TEAM-2026', 'A', 'a3'), { code: 'USED' });
  const last = await Promise.allSettled([claim('TEAM-2026', 'B', 'b1'), claim('TEAM-2026', 'C', 'c1')]);
  assert.equal(last.filter((item) => item.status === 'fulfilled').length, 1);
  assert.equal(last.find((item) => item.status === 'rejected').reason.code, 'USED');
  assert.equal((await claim('TEAM-2026', 'A', 'a1')).kohle, 34);
  assert.equal(rows.get(rewardPath('TEAM-2026')).used, 3);
  await assert.rejects(claim('UNKNOWN-1', 'B', 'b2'), { code: 'UNKNOWN' });
  assert.equal(rows.size, 1);
});

test('a targeted code rejects another nickname without consuming an attempt', async () => {
  const { rows, create, claim } = fixture();
  await create('PRIVATE-1', { ...terms, target: 'Anna', total: 1, perUser: 1 });
  await assert.rejects(claim('PRIVATE-1', 'anna', 'a1'), { code: 'TARGET' });
  assert.equal(rows.get(rewardPath('PRIVATE-1')).used, 0);
  await claim('PRIVATE-1', 'Anna', 'a2');
  assert.equal(rows.get(rewardPath('PRIVATE-1')).used, 1);
});

test('an admin can fix the exact recipient of an unused code without changing the code or its reward', async () => {
  const { context, rows, create, claim } = fixture();
  const path = rewardPath('CASE-FIX');
  const hash = sha256('CASE-FIX');
  const original = sha256('Mika');
  await create('CASE-FIX', { ...terms, target: 'Mika', total: 1, perUser: 1 });
  const originalRow = rows.get(path);
  await context.nlRetargetCustomReward(context.db, hash, original, 'mika');
  assert.deepEqual({ ...rows.get(path) }, { ...originalRow, target: sha256('mika') });
  await assert.rejects(claim('CASE-FIX', 'Mika', 'old'), { code: 'TARGET' });
  assert.equal((await claim('CASE-FIX', 'mika', 'new')).xp, terms.xp);
  await assert.rejects(context.nlRetargetCustomReward(context.db, hash, sha256('mika'), 'Other'), { code: 'USED' });
  assert.equal(rows.get(path).target, sha256('mika'));
});

test('retargeting rejects stale views, non-admins, and public codes', async () => {
  const { context, rows, create } = fixture();
  const hash = sha256('CASE-FIX');
  await create('CASE-FIX', { ...terms, target: 'Mika', total: 1, perUser: 1 });
  await assert.rejects(context.nlRetargetCustomReward(context.db, hash, sha256('Stale'), 'mika'), { code: 'CHANGED' });
  await create('PUBLIC-1');
  await assert.rejects(context.nlRetargetCustomReward(context.db, sha256('PUBLIC-1'), '', 'Other'), { code: 'CHANGED' });
  context.admin = false;
  await assert.rejects(context.nlRetargetCustomReward(context.db, hash, sha256('Mika'), 'mika'), { code: 'ADMIN' });
  assert.equal(rows.get(rewardPath('CASE-FIX')).target, sha256('Mika'));
});

test('a database or local storage failure can be retried without losing or doubling the reward', async () => {
  const { context, create, feedback, rows, state, setTxError } = fixture();
  await create('TEAM-2026');
  setTxError(new Error('offline'));
  const input = { value: 'team-2026' };
  await context.nlRedeemCustomReward('TEAM-2026', null, input);
  assert.equal(rows.get(rewardPath('TEAM-2026')).used, 0);
  assert.equal(state.xp, 0);
  setTxError(null);
  context.saveState = () => { throw new Error('storage is full'); };
  await context.nlRedeemCustomReward('TEAM-2026', null, input);
  assert.equal(rows.get(rewardPath('TEAM-2026')).used, 1);
  assert.equal(state.xp, 125);
  assert.equal(feedback.at(-1)[0], 'error');
  context.saveState = () => {};
  await context.nlRedeemCustomReward('TEAM-2026', null, input);
  assert.equal(rows.get(rewardPath('TEAM-2026')).used, 1);
  assert.deepEqual([state.xp, state.kohle, input.value, feedback.at(-1)[0]], [125, 34, '', 'success']);
});

test('the history shows only explicitly targeted codes for a nickname, open first, with current availability', async () => {
  const { context, rows, create, claim } = fixture();
  const targeted = { ...terms, total: 1, perUser: 1 };
  await create('TEAM-2026');
  await create('ANNA-USED', { ...targeted, target: 'Anna' });
  await create('ANNA-OPEN', { ...targeted, target: 'Anna' });
  await create('OTHER-OPEN', { ...targeted, target: 'Basti' });
  await claim('ANNA-USED', 'Anna', 'claim-1');
  const data = Object.fromEntries([...rows].map(([path, row]) => [path.split('/')[1], row]));
  data.invalid = { used: 0 };
  const user = context.nlCustomRewardHistoryRows(data, sha256('Anna'));
  assert.deepEqual(Array.from(user, ({ hash, row, active }) => [hash, row.total - row.used, active]), [
    [sha256('ANNA-OPEN'), 1, true], [sha256('ANNA-USED'), 0, false]
  ]);
  assert.equal(context.nlCustomRewardHistoryRows(data).length, 4);
});

test('created codes keep their plaintext for the admin history and this browser can still show the original casing', async () => {
  const { context, rows, storage, create } = fixture();
  const hash = sha256('BASTI123');
  await create('basti123', { ...terms, target: 'Basti', total: 1, perUser: 1 });
  assert.equal(context.nlKnownCustomRewardCode(hash), null);
  assert.equal(context.nlRememberCustomRewardCode(' basti123 ', 'Basti'), true);
  assert.equal(context.nlKnownCustomRewardCode(hash).code, 'basti123');
  assert.equal(context.nlKnownCustomRewardCode(sha256('OTHER')), null);
  assert.equal(storage.size, 1);
  assert.equal(rows.size, 1);
  assert.equal(rows.get(rewardPath('BASTI123')).code, 'BASTI123');
  assert.equal(context.nlStoredRewardCode(hash, rows.get(rewardPath('BASTI123'))), 'basti123');
  assert.equal(context.nlStoredRewardCode(hash, { code: 'BASTI123' }), 'basti123');
  context.localStorage = { getItem: () => null, setItem() {} };
  assert.equal(context.nlStoredRewardCode(hash, { code: 'BASTI123' }), 'BASTI123');
});

test('a time boost validates its effect and starts only on redemption without crediting immediate XP', async () => {
  const { context, state, rows, create } = fixture();
  const values = { total: 1, perUser: 1, target: 'Anna', boost: { xp: 20, kohle: 15, minutes: 60 } };
  for (const boost of [{ xp: 10, kohle: 10, minutes: 60 }, { xp: 20.5, kohle: 10, minutes: 60 }, { xp: 20, kohle: 10, minutes: 1441 }]) {
    await assert.rejects(create('XP-BOOST', { ...values, boost }), { code: 'BOOST' });
  }
  await assert.rejects(create('XP-BOOST', { ...values, xp: 25 }), { code: 'BOOST' });
  await create('XP-BOOST', values);
  assert.equal(context.nlBoost().xp, 1);
  const before = Date.now();
  await context.nlRedeemCustomReward('XP-BOOST', null, { value: 'xp-boost' });
  assert.equal(state.xp, 0);
  assert.equal(state.kohle, 0);
  assert.equal(rows.get(rewardPath('XP-BOOST')).used, 1);
  const active = context.nlPersonalRewardBoost(before);
  assert.equal(active.xp, 20);
  assert.equal(active.kohle, 15);
  assert.ok(active.until >= before + 3_600_000);
  assert.equal(context.nlPersonalRewardBoost(active.until).xp, 10);
  const originalUntil = active.until;
  await context.nlRedeemCustomReward('XP-BOOST');
  assert.equal(context.nlPersonalRewardBoost(before).until, originalUntil);
});

test('personal boosts use the best factor per currency and a shorter strong boost falls back on expiry', () => {
  const { context } = fixture();
  const now = Date.now();
  context.nlApplyPersonalRewardBoost({ xp: 20, kohle: 10, minutes: 60 }, now);
  context.nlApplyPersonalRewardBoost({ xp: 30, kohle: 20, minutes: 15 }, now);
  const during = context.nlPersonalRewardBoost(now);
  assert.deepEqual([during.xp, during.kohle, during.until], [30, 20, now + 900_000]);
  const after = context.nlPersonalRewardBoost(now + 900_000);
  assert.deepEqual([after.xp, after.kohle, after.until], [20, 10, now + 3_600_000]);
  vm.runInContext('_nlBoost = { xp: 2, kohle: 4 }', context);
  assert.deepEqual([context.nlBoost().xp, context.nlBoost().kohle], [3, 4]);
  context.direct = false;
  assert.deepEqual([context.nlBoost().xp, context.nlBoost().kohle], [2, 4]);
});
