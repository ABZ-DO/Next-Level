const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const app = readFileSync('js/app.js', 'utf8');
const challenges = readFileSync('js/challenges.js', 'utf8');
const day = '2026-12-16';
const week = '2026-W51';
const noop = () => {};
const copy = (value) => JSON.parse(JSON.stringify(value));

function fixture({ state = {}, pool = [], now = day + 'T09:00:00Z' } = {}) {
  const saves = [];
  const elements = {};
  const grants = [];
  const logs = [];
  for (const id of ['challengePlace', 'challengePlace-zak', 'challengePlace-mobil', 'challengeLoading', 'dailyTitle', 'dailyDoneArea']) {
    elements[id] = {
      hidden: true, style: {}, attributes: {},
      setAttribute(name, value) { this.attributes[name] = value; },
      classList: { toggle: noop }
    };
  }
  const context = vm.createContext({
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return Date.parse(now); }
    },
    document: { getElementById: (id) => elements[id], querySelectorAll: () => [] },
    state: {
      name: 'Test.Account', module: 'Digital',
      dailyDone: {}, weeklyDone: {}, modulDailyDone: {}, modulWeeklyDone: {},
      streakFactor: 0, streakTotalFreezes: 3, streakFreezesUsed: 0,
      schoolDays: {}, absences: [], ...copy(state)
    },
    pool, _pendingChallengeType: '',
    DAILY_CHALLENGES: [{ title: 'Legacy Daily' }], DAILY_XP: 75,
    _setEl: (id, value) => { if (elements[id]) elements[id].textContent = value; },
    saveState: () => saves.push(copy(context.state)), render: () => run('renderChallenges()'),
    getCurrentRank: () => ({}), renderStreak: noop, updateActivityBar: noop,
    kohleFromXp: (xp) => Math.floor(xp / 10),
    checkAchievements: () => [], checkRankUp: () => [], scheduleModals: noop,
    addLogbuchEntry: (entry) => logs.push(entry), rewardLabel: (xp) => `${xp} XP`,
    pulseActivityBar: noop, _showCodeFeedback: noop, closeChallengeConfirm: noop, showToast: noop,
    generatePersonalChallengeCode: () => 'valid',
    awardXp: (xp) => ({ xp, kohle: 0 }),
    claimConfiguredReward: async (kind, id, xp, slot) => {
      grants.push({ kind, id, xp, slot });
      return { xp, kohle: 0 };
    }
  });
  context.window = context;
  const run = (source) => vm.runInContext(source, context);
  const functions = ['getTodayStr', 'getWeekKey', 'stringSeed', 'dateSeed', 'isSchoolOrAbsenceDay',
    'processHistory', 'applyDailyHistory', 'recordPersonalDailyDone', '_handleDailyChallengeCode',
    '_completeModulChallengeByCode', 'confirmChallengeDone'];
  run(`let _lastRank; ${app.match(/^const gameCalendar = .+;$/m)[0]}`);
  for (const name of functions) {
    run(app.match(new RegExp(`^(?:async )?function ${name}\\([\\s\\S]*?\\n\\}`, 'm'))[0]);
  }
  run(challenges);
  run('challengePool = pool.map(normalizeChallenge); challengePoolReady = true;');
  return {
    run, context, elements, saves, grants, logs,
    state: context.state, setNow: (value) => { now = value; }
  };
}

const entry = (id, details = {}) => ({ id, title: id, xp: 30, ...details });
const legacyAssignment = (overrides = {}) => ({
  day, place: 'zak', dailyId: 'zak-only', dailyStamp: day,
  weeklyId: 'weekly-zak', weeklyStamp: week, ...overrides
});

test('switching keeps the original and the eligible mobile alternate across repeated choices and reload', () => {
  const pool = [
    entry('zak-only'), entry('mobile-a', { mobile: true }), entry('mobile-b', { mobile: true }),
    entry('inactive', { mobile: true, active: false }), entry('wrong-day', { mobile: true, weekdays: [4] }),
    entry('weekly-zak', { category: 'personal-weekly' }), entry('weekly-mobile', { category: 'personal-weekly', mobile: true }),
    entry('module-mobile', { category: 'modul-daily', module: 'Finanzen', mobile: true })
  ];
  const first = fixture({ pool, state: { challengeAssign: legacyAssignment() } });
  first.run("chooseChallengePlace('mobil')");
  const alternate = first.state.challengeAssign.dailyId;
  assert.ok(['mobile-a', 'mobile-b'].includes(alternate));
  assert.equal(first.state.challengeAssign.weeklyId, 'weekly-zak');
  assert.equal(first.elements.challengePlace.hidden, false);
  assert.equal(first.elements['challengePlace-mobil'].attributes['aria-pressed'], 'true');
  assert.equal(first.elements['challengePlace-zak'].attributes['aria-pressed'], 'false');
  const restored = fixture({ pool: pool.toReversed(), state: first.saves.at(-1) });
  for (let i = 0; i < 3; i++) {
    restored.run("chooseChallengePlace('zak')");
    assert.equal(restored.state.challengeAssign.dailyId, 'zak-only');
    restored.run("chooseChallengePlace('mobil')");
    assert.equal(restored.state.challengeAssign.dailyId, alternate);
    assert.equal(restored.state.challengeAssign.weeklyId, 'weekly-zak');
  }
});

test('initial mobile choice uses the Berlin weekday, and an eligible assignment survives changing places', () => {
  const monday = entry('monday', { mobile: true, weekdays: [1] });
  const sunday = entry('sunday', { mobile: true, weekdays: [0] });
  const { run, state } = fixture({
    now: '2026-03-29T22:30:00Z',
    pool: [monday, sunday, entry('onsite')]
  });
  run("chooseChallengePlace('mobil')");
  assert.equal(state.challengeAssign.day, '2026-03-30');
  assert.equal(state.challengeAssign.dailyId, 'monday');
  run("chooseChallengePlace('zak'); chooseChallengePlace('mobil')");
  assert.equal(state.challengeAssign.dailyId, 'monday');
  assert.equal(state.challengeAssign.dailyContexts.daily.zak.id, 'monday');
});

test('an original mobile-compatible Daily is unchanged; a completed onsite Daily also stays assigned', () => {
  for (const [mobile, completed] of [[true, false], [false, true]]) {
    const { run, state } = fixture({
      pool: [entry('zak-only', { mobile }), entry('replacement', { mobile: true })],
      state: { challengeAssign: legacyAssignment(), dailyDone: { [day]: completed } }
    });
    run("chooseChallengePlace('mobil')");
    assert.equal(state.challengeAssign.dailyId, 'zak-only');
  }
});

test('order quiz state returns with its original assignment and no mobile challenge does not permit a fallback claim', async () => {
  const { run, state, elements, grants } = fixture({
    pool: [entry('zak-only', { kind: 'quiz', quizType: 'order', quizOptions: ['one', 'two', 'three'] })],
    state: { challengeAssign: legacyAssignment({ dailyOrder: [2, 0, 1] }) }
  });
  run(`moveQuizRow('daily', 0, 1); chooseChallengePlace('mobil')`);
  assert.equal(state.challengeAssign.dailyId, '');
  assert.equal(elements.dailyDoneArea.style.display, 'none');
  await run(`_pendingChallengeType = 'daily'; confirmChallengeDone()`);
  assert.deepEqual(grants, []);
  run("chooseChallengePlace('zak')");
  assert.deepEqual(copy(state.challengeAssign.dailyOrder), [0, 2, 1]);
});

test('completion locks location until the reward finishes and leaves the completed assignment intact', async () => {
  const { run, context, state, elements, logs } = fixture({
    pool: [entry('zak-only'), entry('mobile', { mobile: true })],
    state: { challengeAssign: legacyAssignment(), activityHistoryThrough: '2026-12-15', streakFactor: 4 }
  });
  let release;
  context.claimConfiguredReward = () => new Promise((resolve) => { release = resolve; });
  const completion = run(`_pendingChallengeType = 'daily'; confirmChallengeDone()`);
  assert.equal(elements['challengePlace-mobil'].disabled, true);
  run("chooseChallengePlace('mobil')");
  assert.equal(state.challengeAssign.place, 'zak');
  release({ xp: 30, kohle: 3 });
  await completion;
  run("chooseChallengePlace('mobil')");
  assert.equal(elements['challengePlace-mobil'].disabled, false);
  assert.equal(state.dailyDone[day], true);
  assert.equal(state.challengeAssign.dailyId, 'zak-only');
  assert.equal(state.streakFactor, 5);
  assert.equal(state.streakFreezesUsed, 0);
  assert.equal(logs[0].title, 'zak-only');
});

test('switching clears the previous module code, and pending code redemption protects the assignment', async () => {
  const { run, context, state } = fixture({
    pool: [entry('module-zak', { category: 'modul-daily', code: 'z' })],
    state: { challengeAssign: legacyAssignment({ modulDailyId: 'module-zak', modulDailyStamp: day }) }
  });
  run('renderChallenges()');
  assert.equal(state._pendingChallenges.dailyModulCode, 'z');
  run("chooseChallengePlace('mobil')");
  assert.equal(state._pendingChallenges.dailyModulCode, '');
  run("chooseChallengePlace('zak')");
  assert.equal(state._pendingChallenges.dailyModulCode, 'z');
  let release;
  context.claimConfiguredReward = () => new Promise((resolve) => { release = resolve; });
  const completion = run("_completeModulChallengeByCode('daily', null, null)");
  run("chooseChallengePlace('mobil')");
  assert.equal(state.challengeAssign.place, 'zak');
  release({ xp: 30, kohle: 3 });
  await completion;
  run("chooseChallengePlace('mobil')");
  assert.equal(state.challengeAssign.place, 'mobil');
  assert.equal(state.modulDailyDone[day], true);
  assert.equal(state.challengeAssign.modulDailyId, 'module-zak');
});

test('starting the next Daily never charges today or a completed day; a missed day is charged once', () => {
  const { run, state, saves, setNow } = fixture({
    state: {
      activityHistoryThrough: '2026-12-14', dailyDone: { '2026-12-15': true },
      streakFactor: 5, streakCount: 5, activityPos: 25, activityConsecutive: 2
    }
  });
  run('processHistory(); processHistory()');
  assert.equal(state.streakFreezesUsed, 0);
  assert.equal(state.activityPos, 25);
  assert.equal(saves.length, 1);
  setNow('2026-12-18T09:00:00Z');
  run('processHistory(); processHistory()');
  assert.equal(state.streakFreezesUsed, 1);
  assert.equal(state.streakFrozen, true);
  assert.equal(state.streakFactor, 5);
  assert.equal(saves.length, 2);
  run("_handleDailyChallengeCode('valid', null, null)");
  assert.equal(state.streakFreezesUsed, 1);
  assert.equal(state.streakFrozen, false);
  assert.equal(state.streakFactor, 6);
  assert.equal(state.streakCount, 6);
  assert.equal(state.activityPos, 22);
});

test('catch-up skips weekends, school, absence, and days known to have no Daily', () => {
  const { run, state } = fixture({
    now: '2026-12-17T09:00:00Z',
    state: {
      activityHistoryThrough: '2026-12-10', streakFactor: 5, schoolDays: { 5: true },
      absences: [{ from: '2026-12-14', to: '2026-12-14' }],
      challengeAssign: { day, place: 'mobil', dailyStamp: day, dailyId: '' }
    }
  });
  run('processHistory()');
  assert.equal(state.streakFreezesUsed, 1, 'only Tuesday was missed');
  assert.equal(state.streakFactor, 5);
  assert.equal(state.activityHistoryThrough, day);
});

test('each missed eligible day consumes one available freeze; the next miss breaks the streak', () => {
  const { run, state, setNow } = fixture({
    state: { activityHistoryThrough: '2026-12-13', streakFactor: 4, streakTotalFreezes: 2, activityPos: 1 }
  });
  run('processHistory()');
  assert.equal(state.streakFreezesUsed, 2);
  assert.equal(state.streakFactor, 4);
  assert.equal(state.activityPos, 0);
  setNow('2026-12-18T09:00:00Z');
  run('processHistory()');
  assert.equal(state.streakFreezesUsed, 2);
  assert.equal(state.streakFactor, 0);
  assert.equal(state.streakFrozen, false);
});

test('legacy history is never charged twice and opening the app protects an unfinished Daily', async () => {
  const { run, state, setNow } = fixture({
    state: {
      activityLastProcessed: '2026-12-15', streakFactor: 4, streakFreezesUsed: 1, streakFrozen: true,
      challengeAssign: legacyAssignment()
    },
    pool: [entry('zak-only')]
  });
  run('processHistory()');
  assert.equal(state.streakFreezesUsed, 1);
  assert.equal(state.activityHistoryThrough, '2026-12-15');
  setNow('2026-12-17T09:00:00Z');
  state.challengeAssign.day = '2026-12-17';
  state.challengeAssign.dailyStamp = '2026-12-17';
  await run(`_pendingChallengeType = 'daily'; confirmChallengeDone()`);
  assert.equal(state.dailyDone['2026-12-17'], true);
  assert.equal(state.streakFreezesUsed, 1);
  assert.equal(state.streakFactor, 5);
  assert.equal(state.streakFrozen, false);
});

test('an already completed Daily thaws without spending a freeze, even when restoring the same day', () => {
  const { run, state } = fixture({
    state: {
      activityHistoryThrough: '2026-12-15', dailyDone: { [day]: true },
      streakFactor: 5, streakCount: 5, streakFreezesUsed: 2, streakFrozen: true
    }
  });
  run('processHistory(); processHistory()');
  assert.equal(state.streakFrozen, false);
  assert.equal(state.streakFreezesUsed, 2);
  assert.equal(state.streakFactor, 5);
  assert.equal(state.streakCount, 5);
});

test('the default pool has mobile personal Dailies and admin uses only the explicit mobile checkbox', () => {
  const { run } = fixture();
  assert.ok(run(`challengeSeed().some((entry) => entry.category === 'personal-daily' && entry.active && entry.mobile && entry.kind === 'task')`));
  const footer = readFileSync('views/footer.html', 'utf8');
  assert.match(footer, /id="chEditMobile"/);
  assert.doesNotMatch(footer + challenges, /klingt aber nach vor Ort|Mobil prüfen|challengeMobileDoubt/);
});
