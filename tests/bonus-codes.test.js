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
const customScript = readFileSync(join(__dirname, '../js/custom-reward-codes.js'), 'utf8');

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

function element(tag) {
  const node = {
    tag, childNodes: [], hidden: false,
    append(...children) { this.childNodes.push(...children.flatMap((child) => child?.tag === '#fragment' ? child.childNodes : [child])); },
    replaceChildren(...children) { this.childNodes = []; this.append(...children); },
    contains(child) { return this.childNodes.includes(child); },
    setAttribute() {},
    focus() { this.focused = true; },
    set textContent(value) { this.replaceChildren(value); },
    get textContent() { return this.childNodes.map((child) => child?.textContent ?? child).join(''); }
  };
  return node;
}

function rewardAdminFixture({ direct = false, ...overrides } = {}) {
  const nodes = {
    rewardCount: element('p'), rewardHistory: element('div'), rewardResult: element('div'),
    rewardMsg: { value: 'Danke' }, adminPaneRewards: { hidden: true },
    adminCustomRewardForm: { hidden: false },
    adminCustomRewardModal: { classList: { contains: () => false } },
    customRewardResult: element('p'), customRewardSave: element('button'), customRewardCopy: element('button'),
    customRewardAudience: { value: 'all' }, customRewardEffect: { value: 'amount' },
    customRewardCode: { value: '' }, customRewardTotal: { value: '1' },
    customRewardXp: { value: '0' }, customRewardKohle: { value: '5000' }, customRewardMessage: { value: 'Manuell' }
  };
  const context = vm.createContext({
    document: {
      getElementById: (id) => nodes[id],
      querySelectorAll: () => [],
      createElement: element,
      createDocumentFragment: () => element('#fragment')
    },
    confirm: () => true,
    nlAdminView: () => true,
    nlUsesDirectFirebase: () => direct,
    nlNum: String,
    nlWhen: String,
    showToast: assert.fail,
    ...overrides
  });
  vm.runInContext(bonusScript + customScript, context);
  return { context, nodes };
}

test('the tab offers presets and exactly one manual entry, reusing the custom reward form', () => {
  const views = readFileSync(join(__dirname, '../views/tabs/admin.html'), 'utf8');
  const pane = views.split('id="adminPaneRewards"')[1].split('</section>')[0];
  assert.equal(Array.from(pane.matchAll(/openCustomRewardCode\(false\)/g)).length, 1);
  assert.match(pane, /id="rewardSets"/);
  assert.match(pane, /id="rewardHistory"/);
  assert.doesNotMatch(pane, /rewardXp|rewardKohle|customRewardAdminCard|letzten 100/);
  const modal = readFileSync(join(__dirname, '../views/modals/admin-user-editor.html'), 'utf8');
  for (const id of ['customRewardCode', 'customRewardXp', 'customRewardKohle', 'customRewardAudience', 'customRewardTarget',
    'customRewardBoostMinutes', 'customRewardTotal', 'customRewardPerUser', 'customRewardMessage']) {
    assert.match(modal, new RegExp(`id="${id}"`));
  }
});

test('hosted history paginates all rows and only deletes on request', async () => {
  const rows = Array.from({ length: 102 }, (_, index) => {
    const code = oldCode(index + 100);
    return { code, hash: hashOf(code), xp: 25, kohle: 5, ts: index, used: false, pending: index === 1 };
  });
  const calls = [];
  const { context: ctx, nodes } = rewardAdminFixture({
    kioskAdminApi: async (path, method, body) => {
      calls.push({ path, method, body: body && { ...body } });
      if (method === 'DELETE') rows.splice(rows.findIndex(({ hash }) => path.endsWith(hash)), 1);
      return method === 'POST' ? rows[0] : rows;
    }
  });
  await ctx.nlLoadRewards();
  const history = nodes.rewardHistory;
  const pager = () => history.childNodes[0].childNodes;
  const items = () => history.childNodes[1].childNodes;
  assert.match(nodes.rewardCount.textContent, /^102 Codes · 101 offen/);
  assert.equal(items().length, 10);
  assert.equal(items()[1].childNodes[2].textContent, 'Kopieren', 'pending code cannot be deleted');
  for (let i = 0; i < 10; i++) pager()[2].onclick();
  assert.match(pager()[1].textContent, /Seite 11 von 11/);
  assert.equal(pager()[2].disabled, true);
  assert.equal(items().length, 2);
  assert.match(items()[1].textContent, new RegExp(rows[101].code));
  assert.equal(calls.length, 1, 'turning pages uses the loaded history snapshot');
  const { hash } = rows[101];
  await items()[1].childNodes[2].childNodes[1].onclick();
  assert.match(pager()[1].textContent, /101–101 von 101/);
  assert.equal(items().length, 1);
  assert.deepEqual(calls, [
    { path: '/api/admin/bonus-codes', method: 'GET', body: undefined },
    { path: `/api/admin/bonus-codes/${hash}`, method: 'DELETE', body: undefined },
    { path: '/api/admin/bonus-codes', method: 'GET', body: undefined }
  ]);
});

test('hosted presets and the shared manual form preserve the existing API payloads', async () => {
  const calls = [];
  const { context, nodes } = rewardAdminFixture({
    kioskAdminApi: async (path, method, body) => {
      if (method === 'GET') return [];
      calls.push({ path, method, body: { ...body } });
      return { code: oldCode(calls.length), xp: 50, kohle: 10 };
    }
  });
  await context.nlMakeReward('M');
  assert.match(nodes.rewardResult.textContent, new RegExp(oldCode(1)));
  await context.saveCustomRewardCode();
  assert.match(nodes.customRewardResult.textContent, new RegExp(oldCode(2)));
  assert.deepEqual(calls, [
    { path: '/api/admin/bonus-codes', method: 'POST', body: { set: 'M', msg: 'Danke' } },
    { path: '/api/admin/bonus-codes', method: 'POST', body: { xp: 0, kohle: 5000, msg: 'Manuell' } }
  ]);
});

test('direct tab creates presets and pages Firebase history without the hosted API', async () => {
  const rows = Object.fromEntries(Array.from({ length: 101 }, (_, index) => [
    hashOf(`OLD-${index}`), { xp: 50, kohle: 0, target: '', total: 1, perUser: 1, used: 0, createdAt: index }
  ]));
  const storage = new Map();
  const db = { ref(path) {
    return {
      async once() {
        if (path.startsWith('rewardCodes/')) throw Object.assign(new Error(), { code: 'PERMISSION_DENIED' });
        return { val: () => path === 'customRewardCodes' ? rows : null };
      },
      async transaction(update) {
        assert.match(path, /^customRewardCodes\//);
        const key = path.split('/')[1];
        const row = update(rows[key] ?? null);
        if (row === undefined) return { committed: false };
        rows[key] = row;
        return { committed: true };
      }
    };
  } };
  const { context, nodes } = rewardAdminFixture({
    direct: true,
    CODES: [], NL_BASE_CODES: [],
    NLSecurity: { sha256: hashOf, isAdminCode: () => false },
    localStorage: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    nlDb: () => db,
    nlRandom: () => 'AXXX123ABCDE',
    nlReservedHashes: () => new Set(),
    nlLegacySettings: () => ({}),
    nlPermaReserved: (code) => code.startsWith('BONUS-'),
    nlNetworkDeadline: (promise) => promise,
    kioskAdminApi: () => assert.fail('direct Firebase must not call the hosted API')
  });
  context.nlRememberCustomRewardCode('OLD-0', '');
  await context.nlMakeReward('L');
  const code = 'BONUS_AXXX123ABCDE';
  const row = rows[hashOf(code)];
  assert.deepEqual([row.xp, row.kohle, row.total, row.perUser], [100, 25, 1, 1]);
  assert.match(nodes.rewardResult.textContent, new RegExp(code));
  assert.equal(context.nlKnownCustomRewardCode(hashOf(code)).code, code);
  assert.match(nodes.rewardCount.textContent, /^102 Codes · 102 offen/);
  const history = nodes.rewardHistory;
  assert.match(history.textContent, new RegExp(code));
  for (let i = 0; i < 10; i++) history.childNodes[0].childNodes[2].onclick();
  assert.match(history.textContent, /Seite 11 von 11/);
  assert.match(history.textContent, /OLD-0/);
  assert.doesNotMatch(history.textContent, new RegExp(code));
});
