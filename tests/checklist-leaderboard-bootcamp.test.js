const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { createContext, runInContext } = require('node:vm');
const { createApp } = require('../server/http');

function fixture() {
  const nodes = {};
  const noOp = () => {};
  const ctx = createContext({
    TextEncoder, atob, btoa, queueMicrotask,
    document: { addEventListener: noOp, getElementById: (id) => nodes[id] || null },
    setTimeout: noOp, setInterval: noOp
  });
  ctx.window = ctx;
  const run = (code) => runInContext(code, ctx);
  for (const script of ['security', 'app', 'leaderboard', 'firebase-api']) {
    run(readFileSync(`js/${script}.js`, 'utf8'));
  }
  return { ctx, nodes, run, noOp };
}

test('a live page shows 20 players including the podium, preserving ranks and search', () => {
  const { ctx, nodes, run, noOp } = fixture();
  Object.assign(nodes, {
    'tab-leaderboard': { classList: { contains: () => true } },
    lbTableWrap: {}, lbPodium: {},
    lbConsentTools: { querySelectorAll: () => [], querySelector: () => ({}) },
    lbFilterRow: {}, lbViewIntro: {}, lbFindMe: {}, lbSearch: { value: '' }, lbCount: {}
  });
  ctx.renderLeaderboardResults = (wrap, podium, roster, rows) => {
    ctx.rendered = JSON.parse(JSON.stringify([roster, rows]));
  };
  ctx.showLeaderboardPages = noOp;
  run(`state.name = 'Spieler 25'; state.lbConsent = true;
    _lbLiveData = Array.from({ length: 44 }, (_, i) => ({ name: 'Spieler ' + (i + 1), totalXP: 1000 - i }));
    renderLiveLeaderboard();`);
  assert.deepEqual(ctx.rendered[0].map((row) => row.rank), [1, 2, 3]);
  assert.deepEqual(ctx.rendered[1].map((row) => row.rank), Array.from({ length: 17 }, (_, i) => 4 + i));
  run('setLeaderboardPage(2);');
  assert.deepEqual(ctx.rendered[0].map((row) => row.rank), [1, 2, 3]);
  assert.deepEqual(ctx.rendered[1].map((row) => row.rank), Array.from({ length: 20 }, (_, i) => 21 + i));
  run('setLeaderboardPage(3);');
  assert.deepEqual(ctx.rendered[1].map((row) => row.rank), [41, 42, 43, 44]);
  nodes.lbSearch.value = 'spieler 25';
  run('searchLeaderboard();');
  assert.deepEqual(ctx.rendered[0], []);
  assert.deepEqual(ctx.rendered[1].map((row) => row.rank), [25]);
});

test('player rows and the eye dialog show faces and prestige without exposing the wallet', () => {
  const { nodes, run } = fixture();
  run(`state.name = 'Anna'; state.lbConsent = true;`);
  const entry = `{ name: 'Anna', prestige: 2, totalXP: 500, badges: 4, kohle: 9876 }`;
  const table = run(`lbRowsMarkup([{ entry: ${entry}, rank: 4 }])`);
  const headings = [...table.matchAll(/<th scope="col">([^<]+)<\/th>/g)].map(([, heading]) => heading);
  assert.deepEqual(headings, ['Platz', 'Bild', 'Name', 'Prestige', 'XP', 'ABZeichen']);
  assert.match(table, /lb-row-avatar lb-face" data-lb-face/);
  assert.match(table, /Prestige 2 · Silber/);
  assert.doesNotMatch(table, /Kohle|9\.876/);
  const dialog = { querySelector: () => null, showModal() { this.open = true; } };
  nodes.lbProfile = dialog;
  run(`openLeaderboardProfile(${entry});`);
  assert.equal(dialog.open, true);
  assert.match(dialog.innerHTML, /lb-profile-hero" data-prestige="2"/);
  assert.match(dialog.innerHTML, /lb-profile-avatar lb-face/);
  assert.doesNotMatch(dialog.innerHTML, /Kohle|9\.876/);
  assert.match(run('lbAdminContent({ kohle: 0 })'), /<dt>Kohle<\/dt><dd>0<\/dd>/);
  assert.match(run('lbAdminContent({ totalXP: 9999 })'), /<dt>Kohle<\/dt><dd>–<\/dd>/);
  assert.equal(run(`Object.hasOwn(leaderboardScorePayload(${entry}), 'kohle')`), false);
});

test('Bootcamp limits access by badge or admin view without requiring leaderboard consent', () => {
  const { ctx, run } = fixture();
  run(`state.name = 'Anna'; state.lbConsent = false;`);
  assert.equal(run('lbBootcampAccess()'), '');
  run(`state.unlockedBadges = [{ bid: 'different-badge', name: 'Bootcamp-Überlebende/r' }];`);
  assert.equal(run('lbBootcampAccess()'), '');
  run(`state.unlockedBadges = [{ name: 'Bootcamp-Überlebende/r' }];`);
  assert.equal(run('lbBootcampAccess()'), 'member:Anna');
  run(`state.unlockedBadges = [{ bid: LB_BOOTCAMP_BADGE, name: 'Umbenannt' }];`);
  assert.equal(run('lbBootcampAccess()'), 'member:Anna');
  ctx.NLSecurity.isAdmin = () => true;
  run(`state.unlockedBadges = [];`);
  assert.equal(run('lbBootcampAccess()'), 'admin:Anna');
  run(`state.adminPreview = true;`);
  assert.equal(run('lbBootcampAccess()'), '');
});

test('Bootcamp opens as a separate view from the consent screen and returns to it', () => {
  const { ctx, nodes, run } = fixture();
  for (const id of ['lbTableWrap', 'lbPodium', 'lbConsent', 'lbConsentTools', 'lbBootcampBtn', 'lbBootcampGateBtn', 'lbBootcampBack', 'lbBootcamp',
    'lbBootcampForm', 'lbBootcampSave', 'lbBootcampSearch', 'lbBootcampRows', 'lbBootcampReload', 'lbBootcampAdd', 'lbBootcampStatus']) {
    nodes[id] = { contains: () => false, reset() {}, replaceChildren() {}, value: '' };
  }
  nodes['tab-leaderboard'] = { classList: { contains: () => true } };
  ctx.lbConnectBootcamp = () => Promise.resolve();
  run(`state.name = 'Anna'; state.lbConsent = false; state.unlockedBadges = [{ bid: LB_BOOTCAMP_BADGE }];
    renderLiveLeaderboard();`);
  assert.equal(nodes.lbBootcampGateBtn.hidden, false);
  assert.equal(nodes.lbBootcamp.hidden, true);
  run(`filterLeaderboardLive('__bootcamp__');`);
  assert.equal(nodes.lbConsent.hidden, true);
  assert.equal(nodes.lbConsentTools.hidden, true);
  assert.equal(nodes.lbBootcamp.hidden, false);
  assert.equal(nodes.lbBootcampBack.hidden, false);
  run(`filterLeaderboardLive('all');`);
  assert.equal(nodes.lbConsent.hidden, false);
  assert.equal(nodes.lbBootcamp.hidden, true);
});

test('Bootcamp validates durations and real dates and searches team names without re-ranking', () => {
  const { ctx, run } = fixture();
  assert.equal(run(`lbBootcampSeconds('1:02:30')`), 3750);
  assert.equal(run(`lbBootcampSeconds('12:34')`), 754);
  assert.equal(run(`lbBootcampSeconds('1:62:12')`), null);
  assert.equal(run(`lbBootcampSeconds('0:00')`), null);
  assert.equal(run(`lbBootcampDuration(3750)`), '1:02:30');
  ctx.records = {
    a: { team: 'Team Blau', seconds: 30, date: '2026-03-19', tips: 0 },
    b: { team: 'Team Rot', seconds: 29, date: '2026-03-19', tips: 3 },
    c: { team: 'Team Grün', seconds: 30, date: '2026-03-19', tips: 0 },
    d: { team: '<Blau>', seconds: 40, date: '2026-03-19', tips: 2 },
    e: { team: 'Invalid', seconds: 20, date: '2026-02-31', tips: 0 },
    f: { team: 'Invalid', seconds: 20, date: '2026-03-01', tips: -1 }
  };
  const json = (expression) => JSON.parse(run(`JSON.stringify(${expression})`));
  assert.deepEqual(json('lbRankBootcamp(records).map((row) => [row.id, row.rank])'), [['b', 1], ['a', 2], ['c', 2], ['d', 4]]);
  assert.deepEqual(json(`lbRankBootcamp(records, ' BlAU ').map((row) => row.rank)`), [2, 4]);
  const html = run(`lbBootcampRowsMarkup(lbRankBootcamp(records, 'Blau'), false)`);
  assert.match(html, /&lt;Blau&gt;/);
  assert.doesNotMatch(html, /<Blau>|data-bootcamp-action/);
  assert.match(run(`lbBootcampRowsMarkup(lbRankBootcamp(records), true)`), /data-bootcamp-action="delete"/);
});

test('Bootcamp CRUD writes only admin changes to the independent ranking path', async () => {
  const { ctx, nodes, run, noOp } = fixture();
  const rows = {};
  const form = {
    dataset: {},
    elements: { teamName: { value: 'Boot Team' }, duration: { value: '12:34' }, date: { value: '2026-06-30' }, tips: { value: '2' } }
  };
  Object.assign(nodes, {
    lbBootcampSearch: { value: '' }, lbBootcampRows: {}, lbBootcampReload: {}, lbBootcampSave: {},
    lbBootcampAdd: { focus: noOp }, lbBootcampStatus: {}, lbBootcampError: {}
  });
  ctx.NLSecurity.isAdmin = () => true;
  ctx.confirm = () => true;
  ctx.form = form;
  ctx.rows = rows;
  ctx.nlSyncFirebaseSession = async () => true;
  const child = (key) => ({
    key, async set(data) { rows[key] = data; }, async remove() { delete rows[key]; },
    async transaction(update) {
      const next = update(rows[key]);
      if (next === undefined) return { committed: false };
      rows[key] = next;
      return { committed: true };
    }
  });
  ctx._db = { ref(path) { assert.equal(path, 'bootcampLeaderboard'); return { child, push: () => child('-example') }; } };
  run(`state.name = 'Anna'; lbBootcampState = { access: lbBootcampAccess(), records: rows };`);
  await run(`lbWriteBootcamp(form, 'save', '')`);
  assert.deepEqual(JSON.parse(JSON.stringify(rows['-example'])), { team: 'Boot Team', seconds: 754, date: '2026-06-30', tips: 2 });
  assert.equal(form.hidden, true);
  form.elements.duration.value = '01:01';
  await run(`lbWriteBootcamp(form, 'save', '-example')`);
  assert.equal(rows['-example'].seconds, 61);
  run('state.adminPreview = true;');
  await run(`lbWriteBootcamp(form, 'delete', '-example')`);
  assert.ok(rows['-example']);
  run('state.adminPreview = false;');
  await run(`lbWriteBootcamp(form, 'delete', '-example')`);
  assert.equal(rows['-example'], undefined);
});

test('the public HTTP snapshot omits legacy wallet values and admins can read the real account balance', async (t) => {
  const token = 'a'.repeat(48);
  const store = {
    get: async () => ({ name: 'Anna', kohleMigrated: true, leaderboardConsent: true, kohle: 123, createdAt: 1234, avatar: null }),
    listLeaderboard: async () => [{ name: 'Anna', xp: 432, kohle: 700 }],
    adminLeaderboardProfile: async (name) => ({
      row: { name, kohle: 700 }, history: { badges: ['Bootcamp-Überlebende/r'] }, incomplete: false
    })
  };
  const app = createApp({
    store, adminToken: 'test-admin', adminKeep: [],
    sessionStore: { get: async () => ({ name: 'Anna', expiresAt: Date.now() + 30000 }) }
  });
  const server = createServer(app.handle);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const snapshot = await fetch(`${base}/api/me/leaderboard`, { headers: { cookie: `nl_session=${token}`, 'x-nl-request': '1' } });
  assert.equal(snapshot.status, 200);
  assert.deepEqual(await snapshot.json(), { rows: [{ name: 'Anna', xp: 432 }] });
  const activity = `${base}/api/admin/account-activity?name=Anna&include=wallet`;
  assert.equal((await fetch(activity)).status, 403);
  const headers = { 'x-kiosk-admin': 'test-admin', 'x-nl-request': '1' };
  const authorized = await fetch(activity, { headers });
  assert.equal(authorized.status, 200);
  assert.equal((await authorized.json()).kohle, 123);
  const profile = `${base}/api/admin/leaderboard-profile?name=Anna`;
  assert.equal((await fetch(profile)).status, 403);
  const details = await (await fetch(profile, { headers })).json();
  assert.equal(details.dates.kohle, 123);
  assert.deepEqual(details.history.badges, ['Bootcamp-Überlebende/r']);
});

test('hosted details use admin API sources without requiring browser access to Firebase', async () => {
  const { ctx, run } = fixture();
  run(readFileSync('js/admin-reports.js', 'utf8'));
  ctx.NLSecurity.isAdmin = () => true;
  ctx.nlUsesDirectFirebase = () => false;
  ctx._db = { ref() { assert.fail('API success should not need Firebase access in the browser'); } };
  ctx.kioskAdminApi = async (path) => {
    assert.equal(path, '/api/admin/leaderboard-profile?name=Anna');
    return {
      row: { name: 'Anna', xp: 55, kohle: 100 }, dates: { kohle: 0 },
      history: { badges: ['Erfolg'] }, incomplete: false
    };
  };
  const details = await run(`loadAdminProfileData({ name: 'Anna', xp: 55 })`);
  assert.equal(details.incomplete, false);
  assert.equal(details.entry.kohle, 0);
  assert.equal(details.entry.lastLoginAt, undefined);
  assert.deepEqual(details.history.badges, ['Erfolg']);
});

test('ordinary admins can read matching direct unlock history without inventing code timestamps', async () => {
  const { ctx, run } = fixture();
  ctx.NLSecurity.isAdmin = () => true;
  ctx.NLSecurity.isSuper = () => false;
  const timestamp = Date.parse('2026-03-19T10:00:00Z');
  ctx._db = { ref(path) {
    assert.equal(path, 'timeline');
    return {
      orderByChild(field) { assert.equal(field, 'name'); return this; },
      equalTo(name) { assert.equal(name, 'Anna'); return this; },
      limitToLast(limit) { assert.equal(limit, 300); return this; },
      async once() {
        return { forEach(fn) {
          fn({ val: () => ({ name: 'Anna', type: 'badge', title: 'Echt', ts: timestamp }) });
          fn({ val: () => ({ name: 'Ben', type: 'achievement', title: 'Fremd', ts: timestamp }) });
        } };
      }
    };
  } };
  const data = await run(`firebaseGetProfileUnlocks('Anna')`);
  assert.deepEqual(Array.from(data.badges), ['Echt']);
  assert.deepEqual(Array.from(data.achievements), []);
  assert.equal(data.latestActivity, timestamp);
  assert.equal(data.lastCodeTs, null);
});
