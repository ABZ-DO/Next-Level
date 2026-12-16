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
  const saves = [], grants = [], timers = [], focuses = [];
  let fireworks = 0, remote = null;
  const grid = { innerHTML: '' };
  const fields = {
    endspurtGrid: grid, endspurtProgress: {}, endspurtFill: {}, endspurtGoal: {}, endspurtGear: {},
    endspurtAdmin: { hidden: true }, endspurtAdminList: {}, endspurtNote: {},
    endspurtHero: { dataset: {} }, endspurtTitle: {}, endspurtLaunch: {}, endspurtBoard: {},
    endspurtTasks: { focus: () => focuses.push('tasks') }, endspurtConfirmTask: {},
    endspurtConfirmCancel: { focus: () => focuses.push('cancel') },
    'tab-endspurt': { classList: { contains: () => true } },
    endspurtEditorTitle: {}, esTitle: { focus: noop }, esDesc: {}, esXp: {}, esOrder: {}, esDeleteBtn: {}
  };
  const context = vm.createContext({
    crypto: webcrypto,
    document: { addEventListener: noop, getElementById: (id) => fields[id], activeElement: null },
    matchMedia: () => ({ matches: reduced }),
    confirm: () => true,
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
    run, context, fields, grid, saves, grants, timers, focuses,
    fireworks: () => fireworks, remote: () => remote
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
  run(`_nlEndspurtRemote = { only: { title: 'Unsere Liste & Termine', order: 1 }, e1: NL_ENDSPURT_DEFAULT.e1 }; nlStartEndspurt()`);
  assert.match(grid.innerHTML, /Unsere Liste &amp; Termine/);
  assert.doesNotMatch(grid.innerHTML, /Feedback|Platzhalter/);
  run('_nlEndspurtRemote = { _configured: true }; nlRenderEndspurt()');
  assert.match(grid.innerHTML, /Checkliste ist leer/);
  assert.doesNotMatch(grid.innerHTML, /Endspurt gemeistert|endspurt-check/);
  run('_nlEndspurtRemote = null; nlRenderEndspurt()');
  assert.match(grid.innerHTML, /Feedback zur Abschlussrunde/);
});

test('the legacy Firebase placeholders show the farewell mail, and the account store accepts its rewards', async () => {
  const { run, grid, grants } = setup();
  run('_nlEndspurtRemote = { ...NL_ENDSPURT_DEFAULT }; nlStartEndspurt()');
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

test('the start is saved and all cards can be checked in either order without duplicate rewards', async () => {
  const { run, context, grid, fields, saves, grants, timers, fireworks, focuses } = setup();
  run(`_nlEndspurtRemote = {
    invite: { title: 'Einladung', desc: 'Optionaler Hinweis', optional: true, order: 1 },
    task: { title: 'Aufgabe', desc: 'To-do', xp: 40, order: 2 }
  }; nlRenderEndspurt()`);
  assert.equal(fields.endspurtBoard.hidden, true);
  assert.equal(fields.endspurtLaunch.hidden, false);
  await run("nlEndspurtDone('task')");
  assert.equal(saves.length, 0);
  run('nlStartEndspurt(); nlStartEndspurt()');
  assert.equal(saves.length, 1);
  assert.ok(saves[0].x.endspurt.startedAt > 0);
  assert.deepEqual(focuses, ['tasks']);
  assert.equal(fields.endspurtLaunch.hidden, true);
  assert.match(grid.innerHTML, /Einladung.*Gelesen.*Aufgabe.*Abhaken/s);
  await Promise.all([run("nlEndspurtDone('task')"), run("nlEndspurtDone('task')")]);
  assert.ok(context.state.x.endspurt.done.task > 0);
  assert.equal(context.state.x.endspurt.done.invite, undefined);
  assert.equal(fields.endspurtProgress.textContent, '1 von 2 abgehakt');
  assert.match(grid.innerHTML, /Einladung.*Erledigt.*Aufgabe/s);
  await run("nlEndspurtDone('invite')");
  assert.equal(timers.length, 1);
  timers.shift().callback();
  assert.equal(fields.endspurtHero.dataset.phase, 'finished');
  assert.match(grid.innerHTML, /Einladung.*Aufgabe/s);
  assert.equal(fields.endspurtProgress.textContent, '2 von 2 abgehakt');
  assert.equal(fireworks(), 2);
  assert.deepEqual(grants.map((grant) => grant.xp), [40, 150]);
});

test('reduced motion goes straight to the finale without a timer or fireworks and retains saved dates', async () => {
  const { run, context, fields, grid, timers, grants, fireworks } = setup({ reduced: true });
  const original = Date.UTC(2025, 4, 17, 12);
  context.state.x.endspurt.done.first = original;
  run(`_nlEndspurtRemote = {
    first: { title: 'Schon erledigt', order: 1 },
    last: { title: 'Noch offen', order: 2, optional: true }
  }; nlRenderEndspurt()`);
  assert.match(grid.innerHTML, /Schon erledigt.*Noch offen/s);
  await run(`nlEndspurtDone('last')`);
  assert.equal(fields.endspurtTitle.textContent, 'Endspurt gemeistert!');
  assert.equal(context.state.x.endspurt.done.first, original);
  assert.equal(timers.length, 0);
  assert.equal(fireworks(), 0);
  assert.deepEqual(grants.map((grant) => grant.xp), [150]);
});

test('a failed Endspurt reward leaves the same step available for retry', async () => {
  const { run, context, grid } = setup();
  run(`_nlEndspurtRemote = { one: { title: 'Offener Punkt', xp: 750 } }; nlStartEndspurt()`);
  context.claimConfiguredReward = async () => null;
  await run(`nlEndspurtDone('one')`);
  assert.equal(context.state.x.endspurt.done.one, undefined);
  assert.match(grid.innerHTML, /Offener Punkt/);
  context.claimConfiguredReward = async () => ({ xp: 750, kohle: 75 });
  await run(`nlEndspurtDone('one')`);
  assert.ok(context.state.x.endspurt.done.one > 0);
  assert.equal(context.state.logbuch[0].reward, '750 XP / 75 Kohle');
});

test('Endspurt cards require confirmation and cancelling or changing profile does not pay', async () => {
  const { run, context, grid, fields, grants, focuses } = setup();
  run(`_nlEndspurtRemote = {
    one: { title: 'Eine Aufgabe', xp: 50, order: 1 },
    two: { title: 'Zweite Aufgabe', xp: 50, order: 2 }
  }; nlStartEndspurt()`);
  assert.match(grid.innerHTML, /nlAskEndspurtDone\('one'\)/);
  run("nlAskEndspurtDone('one')");
  assert.match(fields.endspurtConfirmTask.textContent, /Eine Aufgabe/);
  assert.equal(focuses.at(-1), 'cancel');
  run('nlCloseEndspurtConfirm()');
  await run('nlConfirmEndspurtDone()');
  run("nlAskEndspurtDone('one'); state.name = 'Andere Person'");
  await run('nlConfirmEndspurtDone()');
  assert.equal(context.state.x.endspurt.done.one, undefined);
  assert.deepEqual(grants, []);
  await run("nlAskEndspurtDone('one'); nlConfirmEndspurtDone()");
  await run('nlConfirmEndspurtDone()');
  assert.ok(context.state.x.endspurt.done.one);
  assert.deepEqual(grants, [{ kind: 'endspurt', id: 'one', xp: 50 }]);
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
