const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const context = vm.createContext({ TextEncoder, atob, btoa,
  document: { getElementById: () => null },
  getAchById: (id) => id === 'promise' ? { name: 'Ehrensache!' } : null
});
vm.runInContext(fs.readFileSync('js/security.js', 'utf8'), context);
vm.runInContext(fs.readFileSync('js/leaderboard.js', 'utf8'), context);

test('admin ranking keeps last login separate from the score timestamp', () => {
  const updated = new Date(2026, 2, 1, 10).getTime();
  const html = context.lbAdminContent({ updated, lastLoginAt: 1e12 });
  assert.match(html, /<dt>Letzter Login<\/dt><dd>–<\/dd>/);
  assert.match(html, /<dt>Stand aktualisiert<\/dt><dd>1\.3\.2026/);
  assert.doesNotMatch(html, /2001/);
});

test('admin ranking uses existing totals when full award names are missing', () => {
  const html = context.lbAdminContent({ badges: 7, allBadges: [], achievements: 3, allAchievements: 'invalid' },
    { badges: ['Ein Abzeichen'], achievements: ['Ehrensache!'] });
  assert.match(html, /Abzeichen · 7/);
  assert.match(html, /Achievements · 3/);
  assert.match(html, /<li>Ein Abzeichen<\/li>/);
  assert.match(html, /<li>Ehrensache!<\/li>/);
});

test('admin ranking distinguishes unknown awards from confirmed zero or an exact list', () => {
  const html = context.lbAdminContent({ allAchievements: ['promise'], badges: 0 });
  assert.match(html, /Titel · unbekannt/);
  assert.match(html, /Abzeichen · 0/);
  assert.match(html, /Achievements · 1/);
  assert.match(html, /<li>Ehrensache!<\/li>/);
  assert.match(context.lbAdminContent({ badges: 0 }, { badges: ['Ein Abzeichen'] }), /Abzeichen · Stand unklar/);
});

test('the ranking displays at most three showcase items and accepts older entries without a showcase', () => {
  const entry = { showcase: ['Eins', 'Zwei', 'Drei', 'Vier'].map((name) => ({ name, emoji: '⭐' })) };
  const html = context.lbShowcaseIcons(entry);
  assert.equal((html.match(/data-lb-showcase=/g) || []).length, 3);
  assert.match(html, /aria-label="Drei"/);
  assert.doesNotMatch(html, /Vier/);
  assert.equal(context.lbShowcaseIcons({ name: 'Älteres Profil' }), '');
});

function appFixture() {
  const noop = () => {};
  const classes = new Set();
  const modal = {
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; }
  };
  const button = () => ({ attrs: {}, focus() { this.focused = true; }, setAttribute(key, value) { this.attrs[key] = value; } });
  const elements = {
    lbLeaveDialog: modal,
    lbLeaveBtn: button(),
    lbStayBtn: button(),
    lbLeaveError: {},
    lbAcceptBtn: button(),
    lbAcceptError: {},
    lbParticipationSwitch: button(),
    lbSearch: { value: 'alter Filter' },
    adminNavRow: {},
    timelineTabBtn: {},
    adminViewToggle: button(),
    adminModePill: {},
    userMenuAdmin: {}
  };
  let saved;
  const events = [];
  const ctx = vm.createContext({
    TextEncoder, atob, btoa,
    document: {
      addEventListener: noop,
      getElementById: (id) => elements[id],
      body: { classList: {
        contains: (name) => classes.has(name),
        toggle: (name, value) => value ? classes.add(name) : classes.delete(name)
      } }
    },
    setTimeout: noop,
    setInterval: noop,
    localStorage: { getItem: () => null, setItem: (key, value) => { saved = JSON.parse(value); } }
  });
  ctx.window = ctx;
  const run = (script) => vm.runInContext(script, ctx);
  ['security', 'app', 'leaderboard', 'extras'].forEach((script) => run(fs.readFileSync(`js/${script}.js`, 'utf8')));
  Object.assign(ctx, {
    renderLiveLeaderboard: noop, nlRenderTimeline: noop, nlRenderExtras: noop, nlAdminUnlockKiosk: noop, nlDropBadgeAdmin: noop,
    awardXp: (xp) => ({ xp, kohle: 10 }), addLogbuchEntry: noop,
    scheduleModals: (ranks, achs) => events.push(...achs.map(({ id }) => id)),
    _fbKey: (name) => name
  });
  run(`state.name = 'Anna'; state.lbToggles = 9;`);
  return { ctx, elements, run, events, classes, savedState: () => saved };
}

test('static leaderboard joins, subscribes and leaves directly in Firebase without a PIN API', async () => {
  const { ctx, run, elements, savedState } = appFixture();
  const rows = new Map([['Archiv', { name: 'Archiv', xp: 100 }]]);
  let subscribed = 0;
  const unsorted = () => ({ forEach: (fn) => [...rows.values()].forEach((value) => fn({ val: () => value })) });
  ctx.nlUsesDirectFirebase = () => true;
  ctx.firebase = { auth: () => ({ currentUser: null }) };
  ctx.kioskApi = () => { throw new Error('GitHub Pages has no API'); };
  ctx.nlSyncFirebaseSession = async () => true;
  ctx._db = { ref(path) {
    if (path === 'leaderboard') return {
      on(event, success) { subscribed++; success(unsorted()); },
      off() {},
      once: async () => unsorted()
    };
    if (path === 'archiv') return { once: async () => ({ forEach() {} }) };
    const key = path.split('/')[1];
    return {
      once: async () => ({ val: () => rows.get(key) || null }),
      async transaction(update) {
        const next = update(rows.get(key) || null);
        if (next === undefined) return { committed: false };
        if (next === null) rows.delete(key);
        else rows.set(key, next);
        return { committed: true, snapshot: { val: () => next } };
      }
    };
  } };
  run(fs.readFileSync('js/firebase-api.js', 'utf8'));
  await run('acceptLeaderboard()');
  assert.equal(subscribed, 1);
  assert.equal(rows.get('Anna').name, 'Anna');
  assert.equal(savedState().lbConsent, true);
  assert.equal((await run('window.firebaseGetAllUsersIncludeArchiv()')).some((row) => row.name === 'Anna'), true);

  elements.lbLeaveDialog.showModal();
  await run('leaveLeaderboard()');
  assert.equal(rows.has('Anna'), false);
  assert.equal(savedState().lbOptOut, true);
  assert.equal(run('canViewLeaderboardProfiles()'), false);
});

test('consent uses the requested copy and a keyboard-operable participation switch', () => {
  const html = fs.readFileSync('views/tabs/leaderboard.html', 'utf8');
  assert.ok(html.includes('In der Bestenliste werden deine Fortschritte mit denen der anderen Teilnehmer*innen geranked. Du kannst die Teilnahme an der Bestenliste jederzeit widerrufen, siehst dann aber auch nicht den Fortschritt der anderen Spieler*innen.'));
  assert.match(html, /Zustimmen &amp; weiter zur Bestenliste/);
  assert.match(html, /<button[^>]+role="switch"[^>]+aria-checked="true"[^>]+aria-controls="lbLeaveDialog"/);
});

test('the tenth confirmed participation change persists Undercover and queues its popup once', async () => {
  const { ctx, elements, run, events, savedState } = appFixture();
  let release;
  let publications = 0;
  ctx.firebaseUploadScore = () => {
    publications++;
    return publications === 1 ? new Promise((resolve) => { release = resolve; }) : Promise.resolve(true);
  };
  const pending = run('acceptLeaderboard()');
  await run('acceptLeaderboard()');
  assert.equal(publications, 1);
  assert.equal(elements.lbAcceptBtn.disabled, true);
  assert.equal(run('leaderboardParticipates()'), false);
  release(true);
  await pending;
  assert.equal(savedState().lbToggles, 10);
  assert.equal(savedState().lbConsent, true);
  assert.equal(savedState().lbOptOut, false);
  assert.ok(savedState().unlockedAchievements.some(({ id }) => id === 'undercover'));
  assert.deepEqual(events.filter((id) => id === 'undercover'), ['undercover']);
  assert.equal(elements.lbParticipationSwitch.focused, true);
});

test('publishing failed consent keeps the ranking closed and reports a retryable error', async () => {
  const { ctx, elements, run, events } = appFixture();
  ctx.firebaseUploadScore = async () => false;
  await run('acceptLeaderboard()');
  assert.equal(elements.lbAcceptError.hidden, false);
  assert.equal(elements.lbAcceptBtn.disabled, false);
  assert.equal(run('leaderboardParticipates()'), false);
  assert.equal(run('state.lbToggles'), 9);
  assert.deepEqual(events, []);
});

test('ranking listens only with participation or active Admin view, and discards private cached results on preview', () => {
  const { ctx, run } = appFixture();
  let receive;
  let disconnected = 0;
  ctx.firebaseSubscribeLeaderboard = (callback) => { receive = callback; };
  ctx.firebaseDisconnectLeaderboard = () => { disconnected++; };
  run('initLiveLeaderboard()');
  assert.equal(receive, undefined);
  ctx.NLSecurity.isAdmin = () => true;
  run('initLiveLeaderboard()');
  receive([{ name: 'Ben', xp: 80 }]);
  assert.equal(run('_lbLiveData[0].name'), 'Ben');
  run('toggleAdminPreview()');
  assert.equal(disconnected, 1);
  assert.equal(run('_lbLiveData.length'), 0);
  receive([{ name: 'Ben', xp: 80 }]);
  assert.equal(run('_lbLiveData.length'), 0, 'a stale listener must not repopulate the ranking');
});

test('cancelled, failed and pending removals do not count as opting out', async () => {
  const { ctx, elements, run, events, savedState } = appFixture();
  let resolve;
  let calls = 0;
  let uploads = 0;
  ctx.firebaseUploadScore = async () => { uploads++; };
  ctx.firebase = { database: () => ({ ref: (path) => {
    assert.equal(path, 'leaderboard/Anna');
    return { remove() { calls++; return calls === 1 ? Promise.reject(new Error('offline')) : new Promise((done) => { resolve = done; }); } };
  } }) };
  run('state.lbConsent = true; confirmLeaderboardLeave();');
  assert.equal(elements.lbLeaveDialog.open, true);
  elements.lbLeaveDialog.close();
  await run('leaveLeaderboard()');
  assert.equal(calls, 0);
  run('confirmLeaderboardLeave()');
  await run('leaveLeaderboard()');
  assert.equal(elements.lbLeaveError.hidden, false);
  assert.equal(run('leaderboardParticipates()'), true);
  assert.equal(run('state.lbToggles'), 9);
  const pending = run('leaveLeaderboard()');
  await run('leaveLeaderboard()');
  run('saveState()');
  assert.equal(uploads, 0, 'score writes must not race with removal');
  assert.equal(savedState().lbOptOut, false, 'unconfirmed opt-out must not persist');
  assert.equal(elements.lbStayBtn.disabled, true);
  assert.equal(calls, 2);
  resolve();
  await pending;
  assert.equal(elements.lbLeaveDialog.open, false);
  assert.equal(elements.lbAcceptBtn.focused, true);
  assert.equal(elements.lbSearch.value, '');
  assert.equal(savedState().lbOptOut, true);
  assert.equal(savedState().lbToggles, 10);
  assert.deepEqual(events.filter((id) => id === 'undercover'), ['undercover']);
});

test('Azubi preview hides admin controls and Social profile privileges without ending Admin mode', () => {
  const { ctx, elements, run, classes } = appFixture();
  const seen = [];
  ctx.NLSecurity.isAdmin = () => true;
  ctx.openLeaderboardProfile = (entry) => seen.push([entry.name, run('lbCanSeeAdminDetails()')]);
  ctx.profileButton = { getAttribute: () => ctx.NLSecurity.packEntry({ name: 'Ben' }) };
  run('nlAdminChanged(); openUserDetailAny(profileButton);');
  assert.equal(elements.adminNavRow.hidden, false);
  assert.equal(elements.timelineTabBtn.hidden, false);
  assert.equal(elements.adminViewToggle.attrs['aria-pressed'], 'false');
  assert.deepEqual(seen, [['Ben', true]]);

  run('toggleAdminPreview(); openUserDetailAny(profileButton);');
  assert.equal(elements.adminNavRow.hidden, true);
  assert.equal(elements.userMenuAdmin.hidden, true);
  assert.equal(elements.adminViewToggle.attrs['aria-pressed'], 'true');
  assert.equal(elements.adminModePill.hidden, false);
  assert.ok(classes.has('admin-preview'));
  assert.equal(run('NLSecurity.isAdmin()'), true);
  assert.deepEqual(seen, [['Ben', true]], 'a nonparticipant in preview cannot open profiles');
  run('state.lbConsent = true; openUserDetailAny(profileButton); toggleAdminPreview();');
  assert.deepEqual(seen, [['Ben', true], ['Ben', false]]);
  assert.equal(elements.adminNavRow.hidden, false);
  assert.equal(elements.userMenuAdmin.hidden, false);
  assert.equal(elements.adminViewToggle.attrs['aria-pressed'], 'false');
});

test('Admin login is attempted before the rank prestige gate', () => {
  const { ctx, elements, run } = appFixture();
  let opened = false;
  ctx.NLSecurity.isAdmin = () => false;
  ctx.NLSecurity.tryAdminCode = (code) => code === 'admin-fixture';
  ctx.openAdminPanel = () => { opened = true; };
  elements.codeInput = { value: 'admin-fixture' };
  run('state.prestige = 0; state.xp = MAX_XP; redeemCode();');
  assert.equal(opened, true);
  assert.equal(elements.codeInput.value, '');
});
