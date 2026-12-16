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
  ['security', 'app', 'leaderboard', 'admin-reports', 'extras'].forEach((script) => run(fs.readFileSync(`js/${script}.js`, 'utf8')));
  Object.assign(ctx, {
    renderLiveLeaderboard: noop, nlRenderTimeline: noop, nlRenderExtras: noop, nlAdminUnlockKiosk: noop, nlDropBadgeAdmin: noop,
    awardXp: (xp) => ({ xp, kohle: 10 }), addLogbuchEntry: noop,
    scheduleModals: (ranks, achs) => events.push(...achs.map(({ id }) => id)),
    _fbKey: (name) => name
  });
  run(`state.name = 'Anna'; state.lbToggles = 9;`);
  return { ctx, elements, run, events, classes, savedState: () => saved };
}

test('secret achievements are selectable and show the same rarity without exposing descriptions', () => {
  const { ctx, run, elements } = appFixture();
  elements.vitrineWrap = { style: {} };
  elements.vitrineRow = {};
  run(fs.readFileSync('js/firebase-api.js', 'utf8'));
  run(`
    state.unlockedAchievements = [{ id: 'erwischt' }];
    state.showcase = ['erwischt', 'cookie_clicker'];
    const earned = { version: 1, achievement: [rarityAwardKey('achievement', 'erwischt')] };
    const locked = { version: 1 };
    liveRarityAggregate = nlAggregateRarity({ earned: { rarity: earned },
      locked1: { rarity: locked }, locked2: { rarity: locked }, locked3: { rarity: locked },
      locked4: { rarity: locked }, legacy: { a: { s: [123] } } });
    renderVitrine();
  `);
  assert.match(run('achievementShowcaseButton(SECRET_ACHIEVEMENT, true)'), /aria-pressed="true"/);
  assert.equal(run('achievementShowcaseButton(COOKIE_ACHIEVEMENT, false)'), '');
  const publicEntry = run('leaderboardScorePayload(state)');
  assert.equal(publicEntry.showcase.length, 1);
  assert.equal(publicEntry.showcase[0].id, 'erwischt');
  assert.equal(Object.hasOwn(publicEntry.showcase[0], 'desc'), false);
  for (const html of [elements.vitrineRow.innerHTML, ctx.lbShowcaseIcons(publicEntry),
    ctx.lbHighlightList(publicEntry.showcase)]) {
    assert.match(html, /rarity-rare/);
    assert.match(html, /1 von 5 ausgewerteten Profilen/);
    assert.doesNotMatch(html, /Mogeln|Cookie Clicker/);
  }
  assert.deepEqual(JSON.parse(run('JSON.stringify([80, 79.9, 60, 59.9, 40, 39.9, 20, 19.9].map(getRarityClass))')), [
    'rarity-very-common', 'rarity-common', 'rarity-common', 'rarity-uncommon',
    'rarity-uncommon', 'rarity-rare', 'rarity-rare', 'rarity-very-rare'
  ]);
});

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
        return { committed: true };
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

test('the first ranking page counts its three cards toward the 20 players', () => {
  const entries = Array.from({ length: 41 }, (_, i) => ({ rank: i + 1 }));
  const first = context.lbPageOf(entries, 1, false);
  assert.equal(first.totalPages, 3);
  assert.deepEqual(Array.from(first.leaders, ({ rank }) => rank), [1, 2, 3]);
  assert.equal(first.rows.length, 17);
  assert.equal(first.rows.at(-1).rank, 20);
  const second = context.lbPageOf(entries, 2, false);
  assert.equal(second.leaders.length, 0);
  assert.equal(second.rows.length, 20);
  assert.equal(second.rows[0].rank, 21);
  const last = context.lbPageOf(entries, 99, false);
  assert.equal(last.page, 3);
  assert.equal(last.rows[0].rank, 41);
  const search = context.lbPageOf(entries.slice(12, 38), 1, true);
  assert.equal(search.leaders.length, 0);
  assert.equal(search.rows.length, 20);
  assert.equal(search.rows[0].rank, 13, 'search preserves the actual rank');
});

test('players have card art and small row avatars, and Kohle only appears in admin markup', () => {
  const { ctx, elements, run } = appFixture();
  const entry = { name: '<Test & Team>', prestige: 2, totalXP: 0, xp: 99, badges: 7, kohle: 7564 };
  const podium = ctx.lbPodiumMarkup([{ entry, rank: 1 }]);
  const rows = ctx.lbRowsMarkup([{ entry, rank: 4 }]);
  assert.match(podium, /class="lb-podium-card lb-rank-1"/);
  assert.match(podium, /lb-card-art" data-lb-face/);
  assert.match(podium, /lb-podium-step[^>]*>1/);
  assert.match(rows, />Platz<\/th><th[^>]+>Bild<\/th><th[^>]+>Name<\/th><th[^>]+>Prestige<\/th>\s*<th[^>]+>XP<\/th><th[^>]+>ABZeichen<\/th>/);
  assert.match(rows, /lb-row-avatar" data-lb-face/);
  assert.match(rows, /<td class="lb-row-xp">99<\/td>/);
  assert.match(rows, /&lt;Test &amp; Team&gt;/);
  assert.doesNotMatch(podium + rows, /Kohle|7\.564/);
  run('state.lbConsent = true;');
  ctx.showProfileFace = (face, row) => { face.profile = row.name; };
  const face = {};
  const content = {};
  const section = { querySelector: () => content, addEventListener() {} };
  elements.lbProfile = {
    showModal() { this.open = true; },
    querySelector(selector) { return selector === '[data-lb-face]' ? face : selector === '.lb-profile-admin' ? section : null; }
  };
  ctx.openLeaderboardProfile(entry);
  assert.equal(face.profile, entry.name);
  assert.match(elements.lbProfile.innerHTML, /lb-card-art/);
  assert.doesNotMatch(elements.lbProfile.innerHTML, /Kohle|7\.564|Erweiterte Admin-Ansicht/);
  ctx.NLSecurity.isAdmin = () => true;
  ctx.openLeaderboardProfile(entry);
  assert.match(elements.lbProfile.innerHTML, /Erweiterte Admin-Ansicht/);
  assert.match(content.innerHTML, /<dt>Kohle<\/dt><dd>7\.564<\/dd>/);
});

function bootcampFixture() {
  const { ctx, elements, run } = appFixture();
  const makeNode = (node = {}) => ({ innerHTML: '', textContent: '', contains: () => false, querySelector: () => null, ...node });
  elements['tab-leaderboard'] = { classList: { contains: () => true } };
  for (const id of ['Panel', 'Gate', 'Results', 'Search', 'Status', 'Retry', 'Admin', 'Table', 'Pages', 'Form', 'Save', 'Cancel', 'AdminStatus', 'Tab']) {
    elements['lbBootcamp' + id] = makeNode();
  }
  elements.lbRankingTabs = makeNode();
  elements.lbPlayersPanel = makeNode();
  elements.lbPlayersTab = makeNode({ setAttribute() {} });
  elements.lbBootcampTab.setAttribute = () => {};
  elements.lbBootcampSearch.value = '';
  elements.lbBootcampForm.reset = () => {};
  let admin = false;
  let serial = 0;
  let unsubscribed = 0;
  const connections = [];
  const rows = new Map([
    ['slow', { team: 'Laufgruppe', seconds: 750, date: '2026-03-01' }],
    ['fast', { team: '<Blitz>', seconds: 65, date: '2026-03-25', tips: 0 }],
    ['bad', { team: 'Ungültig', seconds: 65.5, date: '2026-03-25' }]
  ]);
  const send = (receive) => receive({ forEach: (fn) => rows.forEach((value, key) => fn({ key, val: () => value })) });
  ctx.NLSecurity.isAdmin = () => admin;
  ctx._db = { ref(path) {
    assert.equal(path, 'bootcampLeaderboard');
    return {
      on(event, receive, denied) {
        assert.equal(event, 'value');
        connections.push({ receive, denied });
        send(receive);
      },
      off(event, receive) {
        assert.equal(event, 'value');
        assert.ok(connections.some((item) => item.receive === receive));
        unsubscribed++;
      },
      push() { return { set: async (value) => { rows.set(`new-${++serial}`, value); } }; },
      child(id) {
        return { transaction: async (update) => {
          const value = update(rows.get(id) || null);
          if (value === undefined) return { committed: false };
          if (value === null) rows.delete(id);
          else rows.set(id, value);
          return { committed: true };
        } };
      }
    };
  } };
  run('state.lbConsent = false;');
  return { ctx, elements, run, connections, rows, send, setAdmin: (value) => { admin = value; }, unsubscribed: () => unsubscribed };
}

test('Bootcamp subscribes separately, supports renamed or legacy badges, and clears cached results when access is lost', () => {
  const { ctx, elements, run, connections, send, unsubscribed } = bootcampFixture();
  run('syncBootcampLeaderboard()');
  assert.equal(elements.lbRankingTabs.hidden, true);
  assert.equal(elements.lbBootcampGate.hidden, false);
  assert.equal(connections.length, 0);
  run(`state.unlockedBadges = [{ bid: 'unrelated', name: LB_BOOTCAMP_BADGE }]; syncBootcampLeaderboard();`);
  assert.equal(connections.length, 0);
  run(`state.unlockedBadges = [{ bid: LB_BOOTCAMP_BADGE_ID, name: 'Umbenannt' }]; syncBootcampLeaderboard(); lbSelectRankingTab(true);`);
  assert.equal(connections.length, 1);
  assert.equal(elements.lbBootcampGate.hidden, true);
  assert.equal(elements.lbBootcampResults.hidden, false);
  const html = elements.lbBootcampTable.innerHTML;
  assert.ok(html.indexOf('&lt;Blitz&gt;') < html.indexOf('Laufgruppe'));
  assert.match(html, /class="lb-bootcamp-tips">0</);
  assert.doesNotMatch(html, /Ungültig|Verwalten/);
  elements.lbBootcampSearch.value = 'LAUF';
  ctx.lbRenderBootcamp();
  assert.match(elements.lbBootcampTable.innerHTML, /<td class="lb-row-rank">2<\/td>[\s\S]*Laufgruppe/);
  assert.doesNotMatch(elements.lbBootcampTable.innerHTML, /Blitz/);
  run('state.unlockedBadges = []; syncBootcampLeaderboard();');
  send(connections[0].receive);
  assert.equal(unsubscribed(), 1);
  assert.equal(elements.lbBootcampTable.innerHTML, '');
  assert.equal(elements.lbBootcampSearch.value, '');
  run('state.unlockedBadges = [{ name: LB_BOOTCAMP_BADGE }]; syncBootcampLeaderboard(); lbSelectRankingTab(true);');
  assert.equal(connections.length, 2);
});

test('Bootcamp keeps direct writes admin-only, checks stale edits, and handles denied reads', async () => {
  const { ctx, elements, run, connections, rows, setAdmin } = bootcampFixture();
  setAdmin(true);
  run('syncBootcampLeaderboard(); lbSelectRankingTab(true)');
  const result = { team: 'Neues Team', seconds: 272, date: '2026-12-01', tips: 2 };
  await ctx.lbWriteBootcamp(null, result);
  assert.deepEqual(rows.get('new-1'), result);
  const previous = ctx.lbBootcampResult('new-1', result);
  await ctx.lbWriteBootcamp(previous, { ...result, seconds: 200 });
  assert.equal(rows.get('new-1').seconds, 200);
  await ctx.lbWriteBootcamp(previous, null);
  assert.equal(rows.has('new-1'), true);
  assert.match(elements.lbBootcampAdminStatus.textContent, /hat sich geändert/);
  await ctx.lbWriteBootcamp(ctx.lbBootcampResult('new-1', rows.get('new-1')), null);
  assert.equal(rows.has('new-1'), false);
  run('state.adminPreview = true; syncBootcampLeaderboard()');
  await ctx.lbWriteBootcamp(null, result);
  assert.equal(rows.has('new-2'), false);
  assert.equal(elements.lbBootcampAdmin.hidden, true);
  setAdmin(false);
  run('state.unlockedBadges = [{ name: LB_BOOTCAMP_BADGE }]; syncBootcampLeaderboard(); lbSelectRankingTab(true)');
  connections.at(-1).denied({ code: 'PERMISSION_DENIED' });
  assert.equal(elements.lbBootcampTable.innerHTML, '');
  assert.equal(elements.lbBootcampRetry.hidden, false);
  assert.match(elements.lbBootcampStatus.textContent, /Zugriff.*verweigert/);
});

test('Bootcamp time and calendar dates round-trip and reject malformed entries', () => {
  assert.equal(context.lbBootcampSeconds('65:02'), 3902);
  assert.equal(context.lbBootcampTime(3902), '1:05:02');
  assert.equal(context.lbBootcampSeconds('1:05:02'), 3902);
  assert.equal(context.lbBootcampSeconds('00:00'), 0);
  assert.equal(context.lbBootcampSeconds('2:99'), 0);
  assert.equal(context.lbBootcampSeconds('100:00:00'), 0);
  assert.equal(context.lbBootcampDate('2026-02-29'), '');
  assert.equal(context.lbBootcampDate('2028-02-29'), '2028-02-29');
});
