const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const app = readFileSync('js/app.js', 'utf8');
const challenges = readFileSync('js/challenges.js', 'utf8');
const day = '2026-12-16';
const noop = () => {};
const task = (extra = {}) => ({ category: 'personal-daily', title: 'Aufgabe', xp: 30, ...extra });

function fixture({ now = day + 'T09:00:00Z', state = {}, remote = {} } = {}) {
  const saved = new Map();
  const elements = {};
  const document = { getElementById: (id) => elements[id], querySelectorAll: () => [], visibilityState: 'visible' };
  for (const id of ['challengePlace', 'challengePlace-zak', 'challengePlace-mobil']) {
    elements[id] = { attrs: {}, setAttribute(name, value) { this.attrs[name] = value; } };
  }
  const context = vm.createContext({
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return Date.parse(now); }
    },
    document,
    localStorage: { getItem: (key) => saved.get(key), setItem: (key, value) => saved.set(key, value) },
    firebase: {
      database: () => ({ ref: () => ({ once: async () => ({ val: () => remote }) }) })
    },
    state: {
      name: 'Testperson', dailyDone: {}, schoolDays: {}, absences: [],
      streakFactor: 0, streakCount: 0, streakTotalFreezes: 3, streakFreezesUsed: 0, x: {},
      ...state
    },
    _pendingChallengeType: null,
    _setEl: noop, closeChallengeConfirm: noop, confirmChallengeDone: noop,
    renderStreak: noop, updateActivityBar: noop, getCurrentRank: () => ({}), openModal: noop,
    leaderboardLeavePending: () => false, migrateStoredSecrets: (value) => value
  });
  context.window = context;
  const run = (source) => vm.runInContext(source, context);
  run(`let _lastRank, _resetting = false; ${app.match(/^const gameCalendar = .+;$/m)[0]}`);
  for (const name of ['getTodayStr', 'getWeekKey', 'stringSeed', 'isSchoolOrAbsenceDay', 'persistableState',
    'saveState', 'loadState', 'processHistory', 'applyDailyHistory', 'refreshDailyHistory', 'recordPersonalDailyDone']) {
    run(app.match(new RegExp(`^function ${name}\\([\\s\\S]*?\\n\\}`, 'm'))[0]);
  }
  run(challenges);
  return {
    context, run, elements, document, saved,
    get state() { return context.state; },
    setNow(date) { now = date + 'T09:00:00Z'; }
  };
}

test('Firebase keys identify mobile tasks, including records without an embedded ID', async () => {
  const f = fixture({
    now: '2026-03-29T22:30:00Z', // Monday in Berlin, but still Sunday in UTC.
    state: { challengeAssign: { day: '2026-03-30', place: 'mobil', dailyStamp: '2026-03-30', dailyId: '' } },
    remote: {
      sunday: task({ mobile: true, weekdays: [0] }),
      monday: task({ mobile: true, weekdays: [1], desc: 'Räume deinen Schreibtisch zu Hause auf.' }),
      disabled: task({ mobile: true, active: false, weekdays: [1] })
    }
  });
  await f.run('loadChallengePool()');
  assert.equal(f.state.challengeAssign.dailyId, 'monday');
  assert.equal(JSON.parse(f.saved.get('nlv6')).challengeAssign.dailyId, 'monday');
});

test('legacy on-site assignment survives mobile selection before the pool has loaded', async () => {
  const remote = { original: task(), alpha: task({ mobile: true }), beta: task({ mobile: true }) };
  const initial = () => ({ challengeAssign: { day, place: 'zak', dailyStamp: day, dailyId: 'original' } });
  const f = fixture({ state: initial(), remote });
  f.run("chooseChallengePlace('mobil')");
  await f.run('loadChallengePool()');
  const alternate = f.state.challengeAssign.dailyId;
  assert.ok(['alpha', 'beta'].includes(alternate));
  assert.equal(f.elements['challengePlace-mobil'].attrs['aria-pressed'], 'true');
  assert.equal(f.elements.challengePlace.hidden, false);

  f.run('loadState()');
  f.run("chooseChallengePlace('zak')");
  assert.equal(f.state.challengeAssign.dailyId, 'original');
  f.run("chooseChallengePlace('mobil')");
  assert.equal(f.state.challengeAssign.dailyId, alternate);

  const fresh = fixture({ remote: Object.fromEntries(Object.entries(remote).reverse()), state: initial() });
  await fresh.run('loadChallengePool()');
  fresh.run("chooseChallengePlace('mobil')");
  assert.equal(fresh.state.challengeAssign.dailyId, alternate, 'pool order does not affect a fresh draw');
});

test('the legacy heuristic filter is removed when the admin list opens', () => {
  const f = fixture();
  let removed = false;
  f.context.NLSecurity = { isAdmin: () => true };
  f.elements.chAdminMobile = {
    querySelector(selector) {
      assert.equal(selector, 'option[value="check"]');
      return { remove() { removed = true; } };
    }
  };
  f.run('openChallengeAdmin()');
  assert.equal(removed, true);
});

test('visiting on consecutive days protects the streak without marking the Daily done', () => {
  const f = fixture({ state: { streakFactor: 4, streakCount: 8, streakFreezesUsed: 1 } });
  for (const date of ['2026-12-16', '2026-12-17', '2026-12-18']) {
    f.setNow(date);
    f.run('refreshDailyHistory(); loadState(); refreshDailyHistory()');
    assert.equal(f.state.x.streakLastVisit, date);
    assert.equal(f.state.streakFreezesUsed, 1);
    assert.equal(f.state.streakFactor, 4);
    assert.equal(f.state.streakCount, 8);
    assert.equal(f.state.dailyDone[date], undefined);
  }
});

test('a background tab is not a visit, and a completed day or reload never consumes a freeze', () => {
  const f = fixture({
    now: '2026-12-14T09:00:00Z',
    state: { activityLastProcessed: '2026-12-11', streakFactor: 4, streakCount: 4, activityPos: 20 }
  });
  f.run("recordPersonalDailyDone('2026-12-14'); saveState(); loadState()");
  f.document.visibilityState = 'hidden';
  f.setNow('2026-12-15');
  f.run('refreshDailyHistory()');
  assert.equal(f.state.x.streakLastVisit, '2026-12-14');
  assert.equal(f.state.streakFreezesUsed, 0);

  f.setNow(day);
  f.document.visibilityState = 'visible';
  f.run('refreshDailyHistory(); loadState(); refreshDailyHistory()');
  assert.equal(f.state.activityHistoryThrough, '2026-12-15');
  assert.equal(f.state.streakFreezesUsed, 1);
  assert.equal(f.state.streakFrozen, true);
  assert.equal(f.state.streakFactor, 5);
  assert.equal(f.state.activityPos, 19, 'the completed day was credited exactly once');
  assert.equal(f.run(`recordPersonalDailyDone('${day}')`), true);
  assert.equal(f.run(`recordPersonalDailyDone('${day}')`), false);
  assert.equal(f.state.streakCount, 6);
  assert.equal(f.state.streakFactor, 6);
  assert.equal(f.state.streakFrozen, false);
});

test('catch-up with no freezes left rebuilds from already-completed dates after the break', () => {
  const f = fixture({
    now: '2026-12-18T09:00:00Z',
    state: {
      activityHistoryThrough: '2026-12-15',
      dailyDone: { '2026-12-17': true, '2026-12-18': true },
      streakFactor: 8, streakMax: 10, streakCount: 14, streakTotalFreezes: 0
    }
  });
  f.run('processHistory(); loadState(); processHistory()');
  assert.equal(f.state.streakFactor, 2);
  assert.equal(f.state.streakMax, 10);
  assert.equal(f.state.streakCount, 14);
  assert.equal(f.state.streakFreezesUsed, 0);
  assert.equal(f.state.streakFrozen, false);
});

test('a later completion does not retroactively spend a freeze before a streak started', () => {
  const f = fixture({
    state: {
      activityHistoryThrough: '2026-12-14',
      dailyDone: { [day]: true },
      streakFactor: 1, streakCount: 1
    }
  });
  f.run('processHistory()');
  assert.equal(f.state.streakFreezesUsed, 0);
  assert.equal(f.state.streakFactor, 1);
});
