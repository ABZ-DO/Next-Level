const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createServer } = require('node:http');
const vm = require('node:vm');
const { createApp } = require('../server/http');

const source = fs.readFileSync(require.resolve('../js/extras.js'), 'utf8');

function setup(iso = '2027-01-01T10:00:00Z') {
  const noop = () => {};
  const reads = [];
  const requests = [];
  const elements = { statsLock: {}, statsOpen: { hidden: true }, statsLockText: {} };
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [iso])); }
    static now() { return new Date(iso).getTime(); }
  }
  const context = vm.createContext({
    Date: Clock,
    document: { addEventListener: noop, getElementById: (id) => elements[id], querySelectorAll: () => [] },
    setTimeout: () => 1,
    setInterval: noop,
    clearTimeout: noop,
    CODES: [],
    EASTER_BADGES: [],
    ACHIEVEMENTS: [],
    SECRET_ACHIEVEMENT: { id: 'secret' },
    COOKIE_ACHIEVEMENT: { id: 'cookie' },
    PAUSE_ACHIEVEMENT: { id: 'pause' },
    NLSecurity: { isAdmin: () => context.admin },
    state: { name: 'Spieler' },
    getCurrentRank: () => context.rank,
    showAdminPane: noop, _showLevelUpModalNow: noop, openSettings: noop, confirmResetAll: noop,
    firebase: {
      database: () => ({
        ref(path) {
          reads.push(path);
          return { once: async () => ({ val: () => context.progress }) };
        }
      })
    },
    fetch: async (path, options) => {
      requests.push([path, options.cache, options.credentials, options.headers['x-nl-request']]);
      return { ok: true, json: async () => context.accounts };
    },
    KOHLE_ICON: 'Kohle'
  });
  context.window = context;
  context.rank = { level: 5, name: 'Sachbearbeiter' };
  const run = (expression) => vm.runInContext(expression, context);
  run(source);
  const data = (expression) => JSON.parse(JSON.stringify(run(expression)));
  return { context, elements, run, data, reads, requests };
}

test('the rank gate respects preview, keeps earned access through Prestige and skips locked reads', async () => {
  const { context, elements, run, reads, requests } = setup();
  context.rank = { level: 4, name: 'Aktenflüsterer' };
  await run('nlLoadStats()');
  assert.equal(elements.statsLock.hidden, false);
  assert.equal(elements.statsOpen.hidden, true);
  assert.match(elements.statsLockText.textContent, /Rang 5.*Rang 4/);
  assert.deepEqual(reads, []);
  assert.deepEqual(requests, []);

  context.admin = true;
  assert.equal(run('nlStatsOpen()'), true);
  context.state.adminPreview = true;
  assert.equal(run('nlStatsOpen()'), false);
  context.rank.level = 5;
  assert.equal(run('nlStatsOpen()'), true);
  context.rank.level = 1;
  context.state.prestige = 1;
  assert.equal(run('nlStatsOpen()'), true);
});

test('account count uses the aggregate alone and filters registration dates across the new year', async () => {
  const { context, run, data, reads, requests } = setup();
  context.progress = { a: {}, b: {}, c: {}, d: {}, e: {}, f: {} };
  context.accounts = { total: 5, byDay: { '2025-03-01': 1, '2026-12-31': 2, '2027-01-01': 1 } };
  await run('Promise.all([nlLoadStats(), nlLoadStats()])');
  assert.deepEqual(reads, ['stats']);
  assert.deepEqual(requests, [['/api/stats/accounts', 'no-store', 'same-origin', '1']]);
  const card = (filter) => data(`nlStatsAccountCard(nlStatsRange('${filter}'))`);
  assert.deepEqual(card('all'), [5, 'Konten gesamt']);
  assert.deepEqual(card('week'), [3, 'Neue Konten im Zeitraum']);
  assert.deepEqual(card('today'), [1, 'Neue Konten im Zeitraum']);
  assert.equal(card('month')[0], 1);
  assert.equal(card('year')[0], 1);
  assert.equal(card('lastYear')[0], 2);
});

test('authenticated staff can load the hosted account aggregate without a player PIN session', async (t) => {
  const { context, run } = setup();
  context.admin = true;
  const staffHeaders = { 'x-nl-request': '1', authorization: 'Bearer staff-fixture' };
  context.nlCloudAdminHeaders = async () => staffHeaders;
  context.fetch = async (_, { headers }) => {
    assert.equal(headers, staffHeaders);
    return { ok: true, json: async () => ({ total: 1, byDay: { '2027-01-01': 1 } }) };
  };
  assert.equal((await run('nlLoadStatsAccounts()')).total, 1);

  const app = createApp({
    store: { listAccounts: async () => [{ name: 'Nicht Teil der Antwort', kohleMigrated: true, createdAt: Date.parse('2027-01-01T10:00Z') }] },
    verifyFirebaseToken: async (token) => ({ admin: token === 'staff-fixture' })
  });
  const server = createServer(app.handle);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/api/stats/accounts`;
  const denied = await fetch(url, { headers: { ...staffHeaders, authorization: 'Bearer ordinary-fixture' } });
  assert.equal(denied.status, 401);
  const allowed = await fetch(url, { headers: staffHeaders });
  assert.equal(allowed.status, 200);
  assert.deepEqual(await allowed.json(), { total: 1, byDay: { '2027-01-01': 1 } });
});

test('missing or malformed account responses never masquerade as a zero or a player estimate', async () => {
  const { context, elements, run, data } = setup();
  const number = {};
  const description = {};
  const children = Array.from({ length: 6 }, (_, index) => ({
    querySelector: (selector) => index ? {} : selector === '.stats-card-value' ? number : description
  }));
  context.document.hidden = true;
  elements.statsCards = { children, querySelectorAll: () => children };
  context.progress = { a: { base: { xp: 10 } } };
  const card = () => data('nlStatsAccountCard(nlStatsRange("all"))');
  assert.deepEqual(card(), [null, 'Kontenzahl wird geladen…']);

  context.fetch = async () => { throw new Error('offline'); };
  await run('nlLoadStats()');
  assert.deepEqual(card(), [null, 'Kontenzahl derzeit nicht verfügbar']);
  assert.equal(number.textContent, '—');
  assert.match(description.textContent, /nicht verfügbar/);
  assert.equal(run('nlAggregate("all").total.xp'), 10);

  context.fetch = async () => ({ ok: true, json: async () => ({ total: 7, byDay: { '2026-02-31': 7 } }) });
  await run('nlLoadStats()');
  assert.deepEqual(card(), [null, 'Kontenzahl derzeit nicht verfügbar']);

  context.fetch = async () => ({ ok: true, json: async () => ({ total: 0, byDay: {} }) });
  context.firebase = { database() { throw new Error('permissions'); } };
  await run('nlLoadStats()');
  assert.deepEqual(card(), [0, 'Konten gesamt']);
  assert.equal(number.textContent, '0');
  assert.equal(run('_nlStatsNodes'), null);
});

test('Berlin calendar observes midnight, Monday weeks and leap years', () => {
  const { data } = setup('2024-04-07T22:30:00Z');
  const week = data('nlStatsRange("week")');
  assert.deepEqual([week.from, week.to, week.through], ['2024-04-08', '2024-04-14', '2024-04-08']);
  const feb = data('nlStatsRange("month", new Date("2024-02-29T15:00:00Z"))');
  assert.equal(feb.to, '2024-02-29');
  const eastern = data(`nlStatsRange('today', new Date('2026-12-31T23:00:00Z'))`);
  assert.equal(eastern.from, '2027-01-01');
});

test('keeps older monthly totals and undated legacy balances without putting them in a dated filter', () => {
  const { context, run, data } = setup();
  context.progress = [{
    base: { xp: 100, kohle: 10, spent: 4 },
    days: {
      '2024-01-02': { xp: 25, kohle: 2, spent: 1 },
      '2026-12-31': { xp: 10, kohle: 1 },
      '2027-01-01': { xp: 15, spent: 2 },
      '2027-01-02': { xp: 500 },
      '2026-02-31': { xp: 500 }
    },
    b: { n: [0, Date.parse('2026-12-31T22:59:59Z'), Date.parse('2026-12-31T23:00:00Z')] },
    a: { s: { 3: Date.parse('2024-01-02T00:00:00Z') } }
  }];
  run('_nlStatsNodes = progress');
  const all = data('nlAggregate("all")');
  assert.deepEqual([all.total.xp, all.total.kohle, all.total.spent, all.total.bN, all.total.aS], [150, 13, 7, 3, 1]);
  assert.deepEqual(all.buckets.filter((bucket) => bucket.xp).map(({ label, xp }) => [label, xp]),
    [['Vorher', 100], ['Älter', 25], ['Dez 26', 10], ['Jan 27', 15]]);
  const today = data('nlAggregate("today").total');
  assert.deepEqual([today.xp, today.spent, today.baseXp, today.bN, today.aS], [15, 2, 0, 1, 0]);
  const lastYear = data('nlAggregate("lastYear").total');
  assert.deepEqual([lastYear.xp, lastYear.bN], [10, 1]);
});

test('an initial purchase does not double-count spending and existing daily history is retained', () => {
  const { context, run, data } = setup();
  Object.assign(context.state, { totalXP: 110, kohle: 20, totalKohleSpent: 12, x: {
    days: { '2026-12-31': { xp: 10, kohle: 2, spent: 3 } }
  } });
  run('nlTrackSpent(9); nlTrackGain(5, 1)');
  const stat = data('state.x');
  assert.deepEqual([stat.base.xp, stat.base.kohle, stat.base.spent], [100, 30, 0]);
  assert.deepEqual(stat.days, {
    '2026-12-31': { xp: 10, kohle: 2, spent: 3 },
    '2027-01-01': { xp: 5, kohle: 1, spent: 9 }
  });
});

test('statistics upload uses one account key, preserves older days and marks the replaced legacy record', async () => {
  const { context, run } = setup();
  const writes = [];
  const legacy = 'aaaaaaaaaaaaaaaa';
  const key = 'b'.repeat(32);
  context.state.x = { statsKey: legacy, days: { '2026-12-09': { xp: 80, kohle: 7, spent: 5 } } };
  context.NLSecurity.sha256 = () => 'b'.repeat(64);
  let record = { days: { '2026-12-08': { xp: 50, kohle: 5, spent: 0 } } };
  context.firebase = { database: () => ({
    ref(path) {
      return { transaction: async (update) => {
        assert.equal(path, 'stats/' + key);
        record = update(record);
        assert.equal(Object.hasOwn(record, 'name'), false);
        writes.push(path);
      } };
    }
  }) };
  await run('nlUploadStats()');
  context.state.x.days = { '2026-12-09': { xp: 10, kohle: 1, spent: 0 } };
  await run('nlUploadStats()');
  assert.deepEqual(writes, ['stats/' + key, 'stats/' + key]);
  assert.equal(record.previousKey, legacy);
  assert.equal(record.days['2026-12-08'].xp, 50);
  assert.equal(record.days['2026-12-09'].xp, 80);
});
