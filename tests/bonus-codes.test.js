const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const { createBonusCodes } = require('../server/bonus-codes');
const { createKioskService } = require('../server/kiosk-service');

const hashOf = (code) => createHash('sha256').update(code).digest('hex');
const oldCode = (number) => `BONUS-${number.toString(32).toUpperCase().padStart(8, 'A').replaceAll('0', 'Y').replaceAll('1', 'Z')}`;
const extras = readFileSync(join(__dirname, '../js/extras.js'), 'utf8');
const bonusScript = extras.split('Bonus-Codes ============================== */')[1].split('/* ============================== Endspurt')[0];

function fixture(legacy = { codes: {}, plain: {} }) {
  const rows = new Map();
  const accounts = new Map();
  const grants = new Map();
  const store = {
    async gameGet(path) {
      if (path !== 'bonusCodes') return rows.get(path) || null;
      return Object.fromEntries([...rows].map(([key, value]) => [key.split('/')[1], value]));
    },
    async gameTransaction(path, update) {
      const current = rows.get(path) || null;
      const next = update(current);
      if (next === undefined) return current;
      rows.set(path, next);
      return next;
    },
    async getLegacyRewards() { return legacy; }
  };
  const credit = async (name, { id, xp, kohle }) => {
    const account = accounts.get(name) || { name, xp: 0, kohle: 0 };
    const key = `${name}:${id}`;
    if (!grants.has(key)) {
      account.xp += xp;
      account.kohle += kohle;
      accounts.set(name, account);
      grants.set(key, { xp, kohle });
    }
    return { ...account };
  };
  const service = (creditActivity = credit) => createBonusCodes(store, { now: () => 12345, creditActivity });
  return { store, service, credit, accounts, grants };
}

test('all five presets use fixed amounts and custom amounts are validated exactly', async () => {
  const { service, grants } = fixture();
  const bonus = service();
  for (const [set, xp, kohle] of [['S', 25, 5], ['M', 50, 10], ['L', 100, 25], ['XL', 250, 50], ['XXL', 500, 100]]) {
    const row = await bonus.create({ set });
    assert.match(row.code, /^BONUS-[A-Z2-9]{8}$/);
    assert.equal(row.hash, hashOf(row.code));
    assert.equal(row.set, set);
    const result = await bonus.redeem('A', row.code);
    assert.deepEqual([result.xp, result.kohle], [xp, kohle]);
    assert.deepEqual(grants.get(`A:bonus:${row.hash}`), { xp, kohle });
  }
  const coal = await bonus.create({ xp: 0, kohle: 5000, msg: '  Danke <sehr>!  ' });
  assert.deepEqual(await bonus.redeem('B', ` ${coal.code.toLowerCase()} `), {
    account: { name: 'B', xp: 0, kohle: 5000 }, xp: 0, kohle: 5000, msg: 'Danke sehr!'
  });
  const xpOnly = await bonus.create({ xp: 5000, kohle: 0 });
  assert.deepEqual(await bonus.redeem('B', xpOnly.code), {
    account: { name: 'B', xp: 5000, kohle: 5000 }, xp: 5000, kohle: 0, msg: ''
  });
  for (const invalid of [{ xp: 0, kohle: 0 }, { xp: 5001, kohle: 0 }, { xp: 50, kohle: -1 }, { xp: 50.5, kohle: 1 },
    { xp: '50', kohle: 1 }, { xp: null, kohle: 1 }, { xp: 0 }, { set: 'S', xp: 26 }, { set: 'XXL', kohle: 0 }]) {
    await assert.rejects(() => bonus.create(invalid), { status: 400, code: 'BONUS_AMOUNT' });
  }
  await assert.rejects(() => bonus.create({ set: 'toString' }), { status: 400, code: 'BONUS_SET' });
  await assert.rejects(() => bonus.create({ set: 'XL', msg: {} }), { status: 400, code: 'BONUS_MESSAGE' });
  await assert.rejects(() => bonus.redeem('B', 'not-a-code'), { status: 400, code: 'BONUS_CODE' });
  await assert.rejects(() => bonus.remove('../other'), { status: 400, code: 'BONUS_HASH' });
});

test('real account credit pays the exact bonus above the general grant cap without consulting boosts', async () => {
  const { store, service } = fixture();
  const accounts = new Map();
  Object.assign(store, {
    async get(name) { return structuredClone(accounts.get(name) || null); },
    async put(name, account) { accounts.set(name, structuredClone(account)); },
    async updateAccount(name, update) {
      const account = update(await store.get(name));
      await store.put(name, account);
      return account;
    },
    async getConfig() { return {}; },
    getBoost: () => assert.fail('trusted bonus must ignore boosts')
  });
  const kiosk = createKioskService(store, { now: () => 12345 });
  const initial = await kiosk.open('A', {});
  const bonus = service(kiosk.creditActivity);
  const code = await bonus.create({ xp: 5000, kohle: 1 });
  const first = await bonus.redeem('A', code.code);
  const duplicate = await bonus.redeem('A', code.code);
  assert.equal(first.account.xp, initial.xp + 5000);
  assert.equal(first.account.kohle, initial.kohle + 1);
  assert.equal(duplicate.account.xp, first.account.xp);
  assert.equal(duplicate.account.kohle, first.account.kohle);
});

test('concurrent users cannot take a reserved code; history waits for credit', async () => {
  const { service, credit, accounts, grants } = fixture();
  let markStarted;
  const started = new Promise((resolve) => { markStarted = resolve; });
  let release;
  const blocked = new Promise((resolve) => { release = resolve; });
  const first = service(async (...args) => {
    markStarted();
    await blocked;
    return credit(...args);
  });
  const second = service();
  const row = await first.create({ xp: 5000, kohle: 5000 });
  const pending = first.redeem('A', row.code);
  await started;
  try {
    assert.equal((await second.list())[0].used, false);
    assert.equal((await second.list())[0].pending, true);
    await assert.rejects(() => second.redeem('B', row.code), { status: 409, code: 'BONUS_USED' });
    await assert.rejects(() => second.remove(row.hash), { status: 409, code: 'BONUS_PENDING' });
    assert.equal(accounts.size, 0);
  } finally {
    release();
  }
  assert.deepEqual((await pending).account, { name: 'A', xp: 5000, kohle: 5000 });
  const [finished] = await first.list();
  assert.deepEqual([finished.used, finished.usedBy, finished.usedAt, finished.pending], [true, 'A', 12345, undefined]);
  await assert.rejects(() => first.remove(row.hash), { status: 409, code: 'BONUS_USED' });
  assert.equal(grants.size, 1);
});

test('a failed attempt before credit and a lost credit response can both be retried', async () => {
  const { service, credit, accounts, grants } = fixture();
  const bonus = service();
  const row = await bonus.create({ xp: 37, kohle: 5000 });
  const before = service(async () => { throw new Error('Credit is unavailable'); });
  await assert.rejects(() => before.redeem('A', row.code), /unavailable/);
  assert.equal((await bonus.list())[0].used, false);
  assert.equal(accounts.size, 0);
  const after = service(async (...args) => {
    await credit(...args);
    throw new Error('Credit response was lost');
  });
  await assert.rejects(() => after.redeem('A', row.code), /response was lost/);
  await assert.rejects(() => bonus.redeem('B', row.code), { code: 'BONUS_USED' });
  assert.equal((await bonus.list())[0].used, false);
  for (const retry of await Promise.all([bonus.redeem('A', row.code), bonus.redeem('A', row.code)])) {
    assert.deepEqual(retry.account, { name: 'A', xp: 37, kohle: 5000 });
  }
  assert.equal(grants.size, 1);
  assert.equal((await bonus.list())[0].used, true);
  assert.deepEqual((await bonus.redeem('A', row.code)).account, { name: 'A', xp: 37, kohle: 5000 });
});

test('retry completes a failed status write without a second credit', async () => {
  const { store, service, grants } = fixture();
  const bonus = service();
  const row = await bonus.create({ set: 'XXL' });
  const original = store.gameTransaction;
  store.gameTransaction = (path, update) => original(path, (current) => {
    const next = update(current);
    if (next?.used) throw new Error('Status write failed');
    return next;
  });
  await assert.rejects(() => bonus.redeem('A', row.code), /Status write failed/);
  assert.equal(grants.size, 1);
  assert.equal((await bonus.list())[0].used, false);
  store.gameTransaction = original;
  assert.deepEqual((await bonus.redeem('A', row.code)).account, { name: 'A', xp: 500, kohle: 100 });
  assert.equal(grants.size, 1);
  assert.equal((await bonus.list())[0].used, true);
});

test('legacy records, including open records outside the UI window, coexist with new codes', async () => {
  const legacy = { codes: {}, plain: {} };
  for (let ts = 2; ts <= 105; ts++) {
    const code = oldCode(ts);
    const hash = hashOf(code);
    legacy.codes[hash] = { xp: 0, kohle: 5000, msg: 'Alte Nachricht', ts, used: false };
    // A code does not need its original admin copy to be redeemable.
    if (ts !== 2) legacy.plain[hash] = code;
  }
  const deletedHash = hashOf(oldCode(3));
  const usedHash = hashOf(oldCode(4));
  Object.assign(legacy.codes[usedHash], { used: true, usedBy: 'A', usedAt: 123 });
  const { store, service } = fixture(legacy);
  const bonus = service();
  await bonus.create({ set: 'S' });
  const rows = await bonus.list();
  assert.equal(rows.length, 105);
  assert.equal(rows.at(-1).code, '');
  assert.equal(await store.gameGet(`bonusCodes/${hashOf(oldCode(2))}`), null);
  assert.deepEqual(await bonus.redeem('A', oldCode(2)), {
    account: { name: 'A', xp: 0, kohle: 5000 }, xp: 0, kohle: 5000, msg: 'Alte Nachricht'
  });
  await assert.rejects(() => bonus.redeem('A', oldCode(4)), { code: 'BONUS_USED' });
  assert.deepEqual(await bonus.remove(deletedHash), { ok: true });
  assert.equal((await bonus.list()).some((row) => row.hash === deletedHash), false);
  await assert.rejects(() => bonus.redeem('A', oldCode(3)), { code: 'BONUS_UNKNOWN' });
  assert.equal(legacy.codes[deletedHash].used, false, 'legacy source is not modified');
});

test('two first-time claims on a legacy code share the same private reservation', async () => {
  const code = oldCode(5);
  const hash = hashOf(code);
  const { service, grants } = fixture({ codes: { [hash]: { xp: 5, kohle: 1, used: false } }, plain: {} });
  const results = await Promise.allSettled([service().redeem('A', code), service().redeem('B', code)]);
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(results.find((result) => result.status === 'rejected').reason.code, 'BONUS_USED');
  assert.equal(grants.size, 1);
});

test('client uses the account response and records successful retries only once', async () => {
  const account = { name: 'A', xp: 5225, kohle: 10 };
  const apiCalls = [];
  const applied = [];
  const log = [];
  const ctx = vm.createContext({
    state: { name: 'A', x: {} },
    kioskPendingGrants: new Set(),
    kioskSigningOut: false,
    kioskApi: async (...args) => {
      apiCalls.push(args);
      return { account, xp: 5000, kohle: 0, msg: 'Danke!' };
    },
    nlX: () => ctx.state.x,
    NLSecurity: { sha256: hashOf },
    applyKioskAccount: (snapshot, options) => applied.push([snapshot, options.syncProgress]),
    awardXp: () => assert.fail('reward XP was already granted by the account server'),
    nlBoost: () => assert.fail('bonus amounts must not be boosted'),
    spawnXPFloat() {},
    nlTrackGain: () => assert.fail('stats read account grant deltas when the account snapshot is applied'),
    addLogbuchEntry: (entry) => log.push(entry),
    nlFeedback() {},
    checkAchievements: () => [],
    checkRankUp: () => [],
    saveState() {},
    render() {},
    _modalQueue: [],
    _modalBusy: false,
    scheduleModals() {},
    processModalQueue() {}
  });
  vm.runInContext(bonusScript, ctx);
  const code = oldCode(2);
  const input = { value: code.toLowerCase() };
  await ctx.nlRedeemReward(code, null, input);
  await ctx.nlRedeemReward(code, null, input);
  assert.equal(input.value, '');
  assert.equal(apiCalls.length, 2);
  assert.deepEqual(apiCalls[0].slice(0, 2), ['/api/me/bonus-code', 'POST']);
  assert.equal(apiCalls[0][2].code, code);
  assert.deepEqual(applied, [[account, true], [account, true]]);
  assert.equal(log.length, 1);
  assert.equal(log[0].reward, '+5000 XP');
  assert.equal(ctx._modalQueue.length, 1);
});

test('admin history keeps only 100 codes across pages and only deletes on request', async () => {
  function node() {
    return {
      children: [], textContent: '',
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      contains(child) { return this.children.includes(child); },
      setAttribute() {},
      focus() {},
      querySelector() { return null; }
    };
  }
  const nodes = {
    rewardCount: node(),
    rewardHistory: node(),
    rewardXp: { value: '0' },
    rewardKohle: { value: '5000' },
    rewardMsg: { value: 'Danke' }
  };
  const rows = Array.from({ length: 102 }, (_, index) => {
    const code = oldCode(index + 100);
    return { code, hash: hashOf(code), xp: 25, kohle: 5, ts: 102 - index, used: false, pending: index === 1 };
  });
  const calls = [];
  const ctx = vm.createContext({
    document: { getElementById: (id) => nodes[id], createElement: node },
    confirm: () => true,
    kioskAdminApi: async (path, method, body) => {
      calls.push({ path, method, body: body && { ...body } });
      return method === 'POST' ? rows[0] : rows;
    },
    nlAdmin: () => true,
    nlEsc: String,
    nlNum: String,
    nlWhen: String,
    showToast: assert.fail
  });
  vm.runInContext(bonusScript, ctx);
  await ctx.nlLoadRewards();
  assert.match(nodes.rewardCount.textContent, /^100 Codes · 99 offen/);
  const cards = () => nodes.rewardHistory.children.at(-1).children;
  assert.equal(cards()[1].children[2].children.length, 1, 'a pending code has no delete action');
  for (let i = 0; i < 9; i++) nodes.rewardHistory.children[0].children[2].onclick();
  assert.equal(cards().at(-1).children[0].children[0].textContent, rows[99].code);
  assert.equal(nodes.rewardHistory.children[0].children[2].disabled, true);
  await ctx.nlMakeReward('M');
  await ctx.nlDeleteReward(rows[0].hash);
  assert.deepEqual(calls, [
    { path: '/api/admin/bonus-codes', method: 'GET', body: undefined },
    { path: '/api/admin/bonus-codes', method: 'POST', body: { set: 'M', msg: 'Danke' } },
    { path: '/api/admin/bonus-codes', method: 'GET', body: undefined },
    { path: `/api/admin/bonus-codes/${rows[0].hash}`, method: 'DELETE', body: undefined },
    { path: '/api/admin/bonus-codes', method: 'GET', body: undefined }
  ]);
});
