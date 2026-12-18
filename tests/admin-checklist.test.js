const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const source = (name) => readFileSync(require.resolve('../' + name), 'utf8');
const extras = source('js/extras.js');
const bonusScript = extras.split('Bonus-Codes ============================== */')[1].split('/* ============================== Endspurt')[0];

function node() {
  return {
    children: [], textContent: '', hidden: false,
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    contains(child) { return this.children.includes(child); },
    setAttribute() {},
    focus() { this.focused = true; },
    querySelector() { return this.button ||= node(); },
    querySelectorAll() { return []; }
  };
}

function runScripts(globals, ...scripts) {
  const context = vm.createContext(globals);
  context.window = context;
  const run = (expression) => vm.runInContext(expression, context);
  scripts.forEach(run);
  return { context, run };
}

test('hosted bonus history paginates the real response envelope and clamps after a refresh', async () => {
  const elements = { rewardHistory: node(), rewardCount: node(), rewardResult: node(), rewardMsg: { value: 'Danke' } };
  const list = elements.rewardHistory;
  let rows = Array.from({ length: 102 }, (_, index) => ({
    code: `Code-${index}`, hash: index.toString(16).padStart(64, '0'),
    xp: 25, kohle: 5, ts: 1000 - index, pending: index === 1, used: index === 2, usedBy: '<Name>'
  }));
  const calls = [];
  const { context, run } = runScripts({
    state: {}, nlAdmin: () => true,
    document: { getElementById: (id) => elements[id], createElement: node },
    kioskAdminApi: async (path, method, data) => {
      calls.push([path, method, data && { ...data }]);
      return method === 'POST' ? { code: 'NEW', xp: 50, kohle: 10 } : { rows };
    },
    nlEsc: String, nlNum: String, nlWhen: String, confirm: () => true
  }, bonusScript);

  await run('nlLoadRewards()');
  const cards = () => list.children.at(-1).children;
  const codeOf = (card) => card.children[0].children[0].textContent;
  const next = () => list.children[0].children[2];
  assert.equal(cards().length, 10);
  assert.equal(codeOf(cards()[0]), 'Code-0');
  assert.equal(cards()[0].children[2].children.length, 2);
  assert.equal(cards()[1].children[2].children.length, 1, 'pending code cannot be deleted');
  assert.match(cards()[2].children[0].children[1].textContent, /<Name>/);
  assert.match(elements.rewardCount.textContent, /^100 Codes · 98 offen · 1 eingelöst/);
  for (let i = 0; i < 9; i++) next().onclick();
  assert.equal(next().disabled, true);
  assert.equal(codeOf(cards().at(-1)), 'Code-99');
  assert.equal(calls.length, 1, 'only a refresh should fetch again');

  rows = rows.slice(0, 12);
  await run('nlLoadRewards()');
  assert.equal(codeOf(cards()[0]), 'Code-10');
  await run("nlMakeReward('M')");
  assert.deepEqual(calls[2], ['/api/admin/bonus-codes', 'POST', { set: 'M', msg: 'Danke' }]);
  assert.equal(codeOf(cards()[0]), 'Code-0');
  context.state.adminPreview = true;
  next().onclick();
  assert.equal(codeOf(cards()[0]), 'Code-0');
});

test('direct bonus presets and history never invoke the hosted account API', async () => {
  const seen = [];
  const { run } = runScripts({
    state: {}, nlAdmin: () => true, nlUsesDirectFirebase: () => true,
    nlDb: () => 'firebase-db',
    document: { getElementById: (id) => id === 'rewardHistory' ? {} : null },
    kioskAdminApi: () => assert.fail('Unexpected hosted request'),
    nlCreatePresetReward: async (db, preset) => {
      seen.push([db, preset.id, preset.xp, preset.kohle]);
      return { ...preset, code: 'BONUS_LOCAL' };
    },
    nlLoadCustomRewardHistory: () => seen.push('history')
  }, bonusScript);
  await run("nlMakeReward('XXL')");
  assert.deepEqual(seen, [['firebase-db', 'XXL', 500, 100], 'history']);
});

test('the single manual bonus form keeps independent amounts and refreshes the same history', async () => {
  const elements = Object.fromEntries([
    'adminCustomRewardForm', 'customRewardAudience', 'customRewardResult', 'customRewardSave', 'customRewardCopy',
    'customRewardTotal', 'customRewardCode', 'customRewardXp', 'customRewardKohle', 'customRewardMessage', 'adminPaneRewards',
    'adminCustomRewardModal'
  ].map((id) => [id, { ...node(), value: '', classList: { contains: () => false } }]));
  elements.customRewardXp.value = '0';
  elements.customRewardKohle.value = '5000';
  elements.customRewardMessage.value = 'Danke';
  const calls = [];
  const { run } = runScripts({
    document: { getElementById: (id) => elements[id] },
    nlUsesDirectFirebase: () => false,
    nlAdminView: () => true,
    NL_REWARDS_API: '/api/admin/bonus-codes',
    kioskAdminApi: async (path, method, data) => {
      calls.push([path, method, { ...data }]);
      return { code: 'BONUS-MANUAL' };
    },
    nlLoadRewards: (resetPage) => calls.push(['reload', resetPage])
  }, source('js/custom-reward-codes.js'));
  await run('saveCustomRewardCode()');
  assert.deepEqual(calls, [
    ['/api/admin/bonus-codes', 'POST', { xp: 0, kohle: 5000, msg: 'Danke' }],
    ['reload', true]
  ]);
  assert.match(elements.customRewardResult.textContent, /BONUS-MANUAL/);
  assert.equal(elements.customRewardCopy.hidden, false);
});

test('hosted roster includes opted-out accounts and distinguishes activity from first login', async () => {
  const list = {};
  const count = {};
  const elements = { userMgmtList: list, userMgmtCount: count };
  const createdAt = Date.parse('2025-12-01T10:27Z');
  const lastLoginAt = Date.parse('2025-12-02T18:43Z');
  const calls = [];
  const { context, run } = runScripts({
    document: { addEventListener() {}, getElementById: (id) => elements[id] || null },
    nlUsesDirectFirebase: () => false,
    firebaseGetAllUsers: async () => [{ name: 'Board Only', xp: 5, firstOpenTs: createdAt, updated: lastLoginAt }],
    firebaseGetArchivUsers: async () => [{ name: 'Archived' }],
    kioskAdminApi: async (path, method, payload) => {
      calls.push([path, method, payload && { ...payload }]);
      if (path.endsWith('account-names')) return { names: ['No Leaderboard', 'Archived'] };
      if (path.endsWith('No%20Leaderboard')) return { createdAt, lastLoginAt };
      if (path.endsWith('/users')) return { name: payload.name };
      throw Object.assign(new Error('NO_ACCOUNT'), { code: 'NO_ACCOUNT' });
    }
  }, source('js/security.js'), source('js/app.js'), source('js/admin-reports.js'));
  context.NLSecurity.isAdmin = () => true;
  await run('loadUserMgmtList()');
  assert.equal(count.textContent, '2 Nutzer');
  assert.match(list.innerHTML, /Zuletzt aktiv[\s\S]*Erstanmeldung/);
  assert.match(list.innerHTML, /No Leaderboard[\s\S]*02\.12\.2025, 19:43[\s\S]*01\.12\.2025, 11:27/);
  assert.doesNotMatch(list.innerHTML, /Archived/);
  assert.match(list.innerHTML, /Board Only[\s\S]*nur Liste[\s\S]*Unbekannt/);
  assert.equal((await run("adminUserRequest({ name: 'No Leaderboard', xpDelta: 25 })")).name, 'No Leaderboard');
  assert.deepEqual(calls.at(-1), ['/api/admin/users', 'POST', { name: 'No Leaderboard', xpDelta: 25 }]);
});

test('direct administration uses only the supported board and PIN operations', async () => {
  const calls = [];
  const { context, run } = runScripts({
    document: { addEventListener() {} },
    nlUsesDirectFirebase: () => true,
    kioskAdminApi: () => assert.fail('Unexpected hosted request'),
    firebaseEditBoardUser: (body) => calls.push({ ...body }),
    firebaseReplaceDirectUserPin: (...args) => calls.push(args)
  }, source('js/security.js'), source('js/app.js'));
  context.NLSecurity.isAdmin = () => true;
  await run("adminUserRequest({ name: 'Ada', module: 'Finanzen' })");
  await run("adminUserRequest({ name: 'Ada', resetPin: true, currentPin: '1234', newPin: '5678' })");
  await assert.rejects(run("adminUserRequest({ name: 'Ada', nextName: 'Ben' })"), { code: 'UNSUPPORTED' });
  assert.deepEqual(calls, [{ name: 'Ada', module: 'Finanzen' }, ['Ada', '1234', '5678']]);
});

test('direct statistics deduplicates replaced records and counts only observed data', async () => {
  const { context, run } = runScripts({
    CODES: [], EASTER_BADGES: [], ACHIEVEMENTS: [], SECRET_ACHIEVEMENT: {}, COOKIE_ACHIEVEMENT: {},
    PAUSE_ACHIEVEMENT: {}, KOHLE_ICON: '', state: {},
    document: { addEventListener() {}, getElementById() {}, querySelectorAll: () => [] },
    setInterval() {}, setTimeout() {}, clearTimeout() {},
    showAdminPane() {}, _showLevelUpModalNow() {}, openSettings() {}, confirmResetAll() {},
    fetch: () => assert.fail('Static Pages has no accounts API'),
    nlUsesDirectFirebase: () => true, getCurrentRank: () => ({ level: 5 }),
    firebase: { database: () => ({
      ref: (path) => {
        assert.equal(path, 'stats');
        return { once: async () => ({ val: () => context.records }) };
      }
    }) }
  }, source('js/security.js'), extras);
  context.records = {
    legacy: { base: { xp: 5 } },
    current: { previousKey: 'legacy', days: { '2025-12-03': { xp: 8 } } },
    undated: { b: { n: [0] } },
    old: { updated: '2025-12-02T23:10:00Z' },
    malformed: 'junk'
  };
  const pair = (expression) => Array.from(run(expression));
  assert.deepEqual(pair('nlStatsAccountCard({ all: true })'), [null, 'Spielerzahl wird geladen…']);
  await run('nlLoadStats()');
  assert.deepEqual(pair('nlStatsAccountCard({ all: true })'), [3, 'Spielstände mit Statistik']);
  assert.deepEqual(pair("nlStatsAccountCard(nlStatsRange('today', new Date('2025-12-03T11:00Z')))"),
    [2, 'Spielstände mit erfasster Aktivität im Zeitraum']);
  context.firebase.database = () => { throw new Error('denied'); };
  await run('nlLoadStats()');
  assert.deepEqual(pair('nlStatsAccountCard({ all: true })'), [null, 'Spielerzahl derzeit nicht verfügbar']);
});
