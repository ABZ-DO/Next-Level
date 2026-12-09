const test = require('node:test');
const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const { rtdbStore } = require('../server/rtdb-store');
const { NL_ENDSPURT_DEFAULT } = require('../js/endspurt-config');

const source = readFileSync('js/extras.js', 'utf8');
const plain = (value) => JSON.parse(JSON.stringify(value));
const noop = () => {};

function setup({ admin = false, reduced = false, database = false } = {}) {
  const saves = [], grants = [], timers = [], leaving = new Set(), clicks = {};
  let confirmations = 0, fireworks = 0, focusCount = 0, remote = null;
  const button = { setAttribute: (name, value) => { clicks[name] = value; } };
  const grid = {
    innerHTML: '',
    contains: (element) => element === button,
    querySelector: (selector) => grid.innerHTML.includes(selector.slice(1)) ? grid.firstElementChild : null,
    firstElementChild: { classList: { add: (value) => leaving.add(value) }, querySelector: () => button }
  };
  const fields = {
    endspurtGrid: grid, endspurtProgress: {}, endspurtFill: {}, endspurtGoal: {}, endspurtGear: {},
    endspurtAdmin: { hidden: true }, endspurtAdminList: {}, endspurtNote: {},
    endspurtSceneTitle: { focus: () => { focusCount++; } },
    'tab-endspurt': { classList: { contains: () => true } },
    endspurtEditorTitle: {}, esTitle: { focus: noop }, esDesc: {}, esXp: {}, esOrder: {}, esDeleteBtn: {}
  };
  const context = vm.createContext({
    crypto: webcrypto,
    document: { addEventListener: noop, getElementById: (id) => fields[id], activeElement: null },
    matchMedia: () => ({ matches: reduced }),
    confirm: () => { confirmations++; return true; },
    CODES: [], SPECIAL_BADGES: [], ABZ_CODE_HASHES: [], STALKER_CODE_HASHES: [],
    state: { name: 'Test', unlockedBadges: [], unlockedAchievements: [], logbuch: [], x: { endspurt: { open: true, done: {} } } },
    NLSecurity: {
      esc: (value) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])),
      isAdmin: () => admin
    },
    setTimeout: (callback, delay) => timers.push({ callback, delay }), setInterval: noop,
    saveState: () => saves.push(plain(context.state)), render: noop, showToast: noop, openModal: noop, closeModal: noop,
    showAdminPane: noop, _showLevelUpModalNow: noop, openSettings: noop, confirmResetAll: noop,
    checkRankUp: () => [], checkAchievements: () => [], scheduleModals: noop, processModalQueue: noop,
    _modalQueue: [], _modalBusy: false, fireBigConfetti: () => { fireworks++; },
    rewardLabel: (xp, kohle) => `${xp} XP / ${kohle} Kohle`,
    addLogbuchEntry: (entry) => context.state.logbuch.push(entry),
    claimConfiguredReward: async (kind, id, xp) => {
      grants.push({ xp, kind, id });
      return { xp, kohle: 0 };
    },
    awardXp: (xp, options) => {
      if (xp > 0) grants.push({ xp, ...options });
      return { xp, kohle: 0 };
    }
  });
  if (database) context.firebase = { database: () => ({
    ref(path) {
      assert.equal(path, 'endspurt/items');
      return { async transaction(fn) {
        remote = plain(fn(remote));
        return { committed: true, snapshot: { val: () => remote } };
      } };
    }
  }) };
  context.window = context;
  const run = (expression) => vm.runInContext(expression, context);
  run(readFileSync('js/endspurt-config.js', 'utf8'));
  run(source);
  return {
    run, context, fields, grid, button, saves, grants, timers, clicks, leaving,
    confirmations: () => confirmations, fireworks: () => fireworks, focuses: () => focusCount, remote: () => remote
  };
}

test('the unconfigured checklist covers the nine farewell topics; only the invitations are optional', () => {
  const { run } = setup();
  const items = plain(run('nlEndspurtItems()'));
  const expected = [
    ['feedback', /Abschlussrunde.*schriftlich.*Freitext/],
    ['fussball', /WhatsApp.*Freunde.*genug.*Halle/],
    ['eigentum', /Deko.*Sideboards.*Garderoben.*Geräte.*Kabel.*Headset-Dongles.*ZAK.*Pfandflaschen.*Postzimmer/],
    ['schluessel', /beide Schlüssel.*Schlösser.*Garderoben.*Sideboards.*Rollcontainer.*Büro- und Spindschlüssel.*Transponder.*letzten Tag.*Unterschrift/],
    ['zeiterfassung', /alle eingetragenen Zeiten.*Korrekturen.*Ausbildenden.*DU.*Urlaub.*Gleitzeit/],
    ['kueche', /Lebensmittel.*Kühlschrank.*Küche.*für andere.*beschrifte/],
    ['arbeitsplatz', /Schreibtisch.*Maus.*Tastatur.*Papierkorb.*blaue Tonne.*Postzimmer.*Deckel.*gelben und blauen/],
    ['uebergabe', /offene Fälle.*Wissen.*Azubis.*Modulhandbuch/i],
    ['datenzugriff', /Arbeitsdokumente.*Desktop.*persönlichen Ordner auf T:.*Gleitzeit.*Beihilfe.*PCs.*Desktop.*Postfachberechtigungen/]
  ];
  assert.deepEqual(items.map((item) => item.id), expected.map(([id]) => id));
  assert.deepEqual(items.filter((item) => item.optional).map(({ id, xp }) => [id, xp]), [['feedback', 0], ['fussball', 0]]);
  items.forEach((item, index) => assert.match(item.desc, expected[index][1]));
});

test('the tab waits for the server and never replaces an intentional configuration', () => {
  const { run, grid, context } = setup({ database: true });
  run(`nlRenderEndspurt(); nlEndspurtDone('feedback')`);
  assert.match(grid.innerHTML, /wird geladen/);
  assert.deepEqual(context.state.x.endspurt.done, {});
  run(`_nlEndspurtRemote = { only: { title: 'Unsere Liste & Termine', order: 1 }, e1: NL_ENDSPURT_DEFAULT.e1 }; nlRenderEndspurt()`);
  assert.match(grid.innerHTML, /Unsere Liste &amp; Termine/);
  assert.doesNotMatch(grid.innerHTML, /Feedback|Platzhalter/);
  run('_nlEndspurtRemote = { _configured: true }; nlRenderEndspurt()');
  assert.match(grid.innerHTML, /Checkliste ist leer/);
  assert.doesNotMatch(grid.innerHTML, /Endspurt gemeistert|data-endspurt-advance/);
  run('_nlEndspurtRemote = null; nlRenderEndspurt()');
  assert.match(grid.innerHTML, /Feedback zur Abschlussrunde/);
});

test('the legacy Firebase placeholders show the farewell mail, and the account store accepts its rewards', async () => {
  const { run, grid, grants } = setup();
  run('_nlEndspurtRemote = { ...NL_ENDSPURT_DEFAULT }; nlRenderEndspurt()');
  assert.match(grid.innerHTML, /Feedback zur Abschlussrunde/);
  await run("nlEndspurtDone('feedback')");
  assert.match(grid.innerHTML, /ZAK-Fußball/);
  await run("nlEndspurtDone('fussball')");
  assert.match(grid.innerHTML, /Persönliche Sachen mitnehmen/);
  await run("nlEndspurtDone('eigentum')");
  assert.match(grid.innerHTML, /Schlüssel und Transponder prüfen/);
  assert.deepEqual(grants, [{ kind: 'endspurt', id: 'eigentum', xp: 50 }]);

  let remote = { ...NL_ENDSPURT_DEFAULT };
  const store = rtdbStore({ ref(path) {
    assert.equal(path, 'endspurt/items');
    return { get: async () => ({ val: () => remote }) };
  } });
  assert.equal((await store.getEndspurtItem('eigentum')).xp, 50);
  assert.equal(await store.getEndspurtItem('e1'), null);
  remote = { ...remote, e1: { title: 'Echte Aufgabe', xp: 750 } };
  assert.equal((await store.getEndspurtItem('e1')).xp, 750);
  assert.equal(await store.getEndspurtItem('eigentum'), null);
  remote = { _configured: true };
  assert.equal(await store.getEndspurtItem('eigentum'), null);
});

test('only the current item can be acknowledged; progress persists before the exit and focus follows the next scene', async () => {
  const { run, context, grid, button, fields, saves, grants, timers, clicks, leaving, confirmations, fireworks, focuses } = setup();
  run(`_nlEndspurtRemote = {
    invite: { title: 'Einladung', desc: 'Optionaler Hinweis', optional: true, order: 1 },
    task: { title: 'Aufgabe', desc: 'To-do', xp: 40, order: 2 }
  }; nlRenderEndspurt()`);
  assert.match(grid.innerHTML, /Einladung.*Gelesen – weiter/s);
  assert.doesNotMatch(grid.innerHTML, /Aufgabe|XP|Kohle/);
  context.document.activeElement = button;
  run(`nlEndspurtDone('task', true); nlEndspurtDone('invite', true); nlEndspurtDone('invite', true); nlRenderEndspurt()`);
  assert.equal(confirmations(), 0);
  assert.equal(saves.length, 1);
  assert.ok(saves[0].x.endspurt.done.invite > 0);
  assert.equal(saves[0].x.endspurt.done.task, undefined);
  assert.equal(clicks['aria-disabled'], 'true');
  assert.ok(leaving.has('endspurt-leaving'));
  assert.equal(timers.length, 1);
  assert.match(grid.innerHTML, /Einladung/);
  timers.shift().callback();
  assert.match(grid.innerHTML, /Aufgabe/);
  assert.doesNotMatch(grid.innerHTML, /Einladung/);
  assert.equal(fields.endspurtProgress.textContent, '1 von 2 abgehakt');
  assert.equal(focuses(), 1);

  run('nlEndspurtReview(1)');
  assert.match(grid.innerHTML, /Erledigt am.*Einladung.*Zum offenen Punkt/s);
  assert.doesNotMatch(grid.innerHTML, /data-endspurt-advance/);
  await run(`nlEndspurtReview(0); nlEndspurtDone('task', true)`);
  assert.equal(fireworks(), 0);
  timers.shift().callback();
  assert.match(grid.innerHTML, /Ziellinie erreicht.*Endspurt gemeistert/s);
  assert.equal(fields.endspurtProgress.textContent, '2 von 2 abgehakt');
  assert.equal(fireworks(), 1);
  assert.deepEqual(grants.map((grant) => grant.xp), [40, 150]);
});

test('reduced motion goes straight to the finale without a timer or fireworks and retains saved dates', async () => {
  const { run, context, grid, timers, grants, fireworks } = setup({ reduced: true });
  const original = Date.UTC(2025, 4, 17, 12);
  context.state.x.endspurt.done.first = original;
  run(`_nlEndspurtRemote = {
    first: { title: 'Schon erledigt', order: 1 },
    last: { title: 'Noch offen', order: 2, optional: true }
  }; nlRenderEndspurt()`);
  assert.match(grid.innerHTML, /Noch offen/);
  assert.doesNotMatch(grid.innerHTML, /Schon erledigt/);
  await run(`nlEndspurtDone('last', true)`);
  assert.match(grid.innerHTML, /Endspurt gemeistert/);
  assert.equal(context.state.x.endspurt.done.first, original);
  assert.equal(timers.length, 0);
  assert.equal(fireworks(), 0);
  assert.deepEqual(grants.map((grant) => grant.xp), [150]);
});

test('a failed Endspurt reward leaves the same step available for retry', async () => {
  const { run, context, grid } = setup();
  run(`_nlEndspurtRemote = { one: { title: 'Offener Punkt', xp: 750 } }; nlRenderEndspurt()`);
  context.claimConfiguredReward = async () => null;
  await run(`nlEndspurtDone('one')`);
  assert.equal(context.state.x.endspurt.done.one, undefined);
  assert.match(grid.innerHTML, /Offener Punkt/);
  context.claimConfiguredReward = async () => ({ xp: 750, kohle: 75 });
  await run(`nlEndspurtDone('one')`);
  assert.ok(context.state.x.endspurt.done.one > 0);
  assert.equal(context.state.logbuch[0].reward, '750 XP / 75 Kohle');
});

test('Admin can edit, add and delete items while retaining the default data and optional flag', async () => {
  const { run, fields, grid, remote } = setup({ admin: true, database: true });
  run(`nlEndspurtState().open = false; _nlEndspurtRemote = null; nlRenderEndspurt(); openEndspurtEditor('feedback')`);
  assert.equal(grid.hidden, true);
  assert.equal(fields.endspurtAdmin.hidden, false);
  assert.equal(fields.endspurtAdmin.open, true);
  assert.match(fields.endspurtAdminList.innerHTML, /openEndspurtEditor\('feedback'\)/);
  assert.equal(fields.esTitle.value, 'Feedback zur Abschlussrunde');
  fields.esTitle.value = 'Rückmeldung zum Abschied';
  await run('saveEndspurtItem()');
  assert.equal(remote().feedback.title, 'Rückmeldung zum Abschied');
  assert.equal(remote().feedback.optional, true);
  assert.equal(remote()._configured, true);
  assert.equal(Object.keys(remote()).length, 10);

  run(`openEndspurtEditor('')`);
  fields.esTitle.value = 'Ergänzung';
  await run('saveEndspurtItem()');
  const created = Object.keys(remote()).find((id) => remote()[id].title === 'Ergänzung');
  assert.match(created, /^e[a-z0-9]{12}$/);
  run(`openEndspurtEditor('${created}')`);
  await run('deleteEndspurtItem()');
  assert.equal(remote()[created], undefined);
  assert.equal(remote().feedback.title, 'Rückmeldung zum Abschied');
});
