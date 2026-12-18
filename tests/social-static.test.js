const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('js/extras.js', 'utf8');
const snapshot = (value) => ({ val: () => value });
const copy = (value) => JSON.parse(JSON.stringify(value));

function setup({ direct, serve, auth } = {}) {
  const noop = () => {};
  const callbacks = new Map();
  const subscriptions = [];
  const calls = [];
  const writes = [];
  const updates = [];
  const saves = [];
  const toasts = [];
  const button = () => ({ classList: { toggle: noop } });
  const elements = {
    newsFeed: {},
    socialFeed: { querySelectorAll: () => [] },
    shareStreakBtn: button(),
    shareXpBtn: button(),
    sharePrestigeBtn: button()
  };
  let date = new Date(2026, 6, 14, 12).getTime();
  let nextId = 0;
  let writeError = null;
  let authChanged;
  let currentUser = null;
  const firebase = {
    database: () => ({ ref: (path = '') => ({
      on(event, receive, cancel) {
        assert.equal(event, 'value');
        subscriptions.push(path);
        callbacks.set(path, { receive, cancel });
      },
      off(event, receive) {
        assert.equal(event, 'value');
        assert.equal(callbacks.get(path)?.receive, receive);
        callbacks.delete(path);
      },
      async set(value) {
        if (writeError) throw writeError;
        writes.push({ path, value: copy(value) });
      },
      async update(changes) {
        assert.equal(path, '');
        updates.push(copy(changes));
      }
    }) })
  };
  if (auth) firebase.auth = () => ({
    currentUser,
    onAuthStateChanged(callback) { authChanged = callback; }
  });
  const context = vm.createContext({
    firebase,
    Date: class extends Date {
      static now() { return date; }
      constructor(...args) { super(...(args.length ? args : [date])); }
    },
    document: {
      addEventListener: noop,
      getElementById: (id) => elements[id],
      querySelectorAll: () => []
    },
    setInterval: noop, setTimeout: noop, switchTab: noop,
    showToast: (text) => toasts.push(text),
    showAdminPane: noop, _showLevelUpModalNow: noop, openSettings: noop, confirmResetAll: noop,
    CODES: [], NLSecurity: { esc: String, isAdmin: () => false },
    state: { name: 'Eva.Test', streakFactor: 4, totalXP: 123 },
    getCurrentRank: () => ({ icon: '⭐', name: 'Rang A' }),
    nextPostId: () => ++nextId,
    saveState: (options) => saves.push({ options: copy(options), shares: copy(context.state.x.shares) }),
    nlSyncFirebaseSession: () => assert.fail('Social should not request a Firebase session in these modes'),
    kioskApi: async (path, method, body) => {
      calls.push({ path, method, body: body && copy(body) });
      assert.ok(serve, 'The static feed has no account API');
      return serve(method, body);
    }
  });
  if (direct !== undefined) context.nlUsesDirectFirebase = typeof direct === 'function' ? direct : () => direct;
  context.window = context;
  const run = (code) => vm.runInContext(code, context);
  run(source);
  run('nlRenderRail = () => {}; nlPostKey = () => "post" + nextPostId();');

  return {
    context, run, elements, calls, writes, updates, saves, toasts, subscriptions, callbacks,
    changeUser(user) { currentUser = user; authChanged(user); },
    emit(path, value) { callbacks.get(path).receive(snapshot(value)); },
    deny(path) {
      const { cancel } = callbacks.get(path);
      callbacks.delete(path);
      cancel(new Error('PERMISSION_DENIED'));
    },
    failWrites(on) { writeError = on ? new Error('PERMISSION_DENIED') : null; },
    nextDay() { date += 86_400_000; }
  };
}

test('static news and social subscribe immediately and render initial and live content without an account server', () => {
  const client = setup({ direct: true });
  client.run('nlBindSocialFeeds(); switchTab("social"); nlBindSocialFeeds();');
  assert.deepEqual(client.subscriptions, ['news', 'social']);

  client.emit('news', { pin: { text: 'Öffentliche News' } });
  client.emit('social', { initial: { name: 'Eva.Test', text: 'Erster Beitrag' } });
  assert.match(client.elements.newsFeed.innerHTML, /Öffentliche News/);
  assert.match(client.elements.socialFeed.innerHTML, /Erster Beitrag/);
  assert.match(client.elements.socialFeed.innerHTML, /is-mine/);
  client.emit('social', { next: { name: 'Taylor', text: 'Live aktualisiert' } });
  assert.match(client.elements.socialFeed.innerHTML, /Live aktualisiert/);
  assert.doesNotMatch(client.elements.socialFeed.innerHTML, /Erster Beitrag/);

  client.deny('social');
  assert.doesNotMatch(client.elements.socialFeed.innerHTML, /Live aktualisiert/);
  client.run('switchTab("social")');
  assert.deepEqual(client.subscriptions, ['news', 'social', 'social']);
  assert.deepEqual(client.calls, []);
});

test('static daily progress uses legacy named posts and persists once per local day only after a successful write', async () => {
  const client = setup({ direct: true });
  client.run('state.x = { shares: { xp: nlDateKey() } }; nlRenderShareButtons()');
  assert.equal(client.elements.shareXpBtn.disabled, true);
  await client.run('shareMyXp()');
  await client.run('nlShareOnce("invalid", "no post")');
  assert.deepEqual(client.writes, []);

  client.failWrites(true);
  await client.run('shareMyStreak()');
  assert.equal(client.elements.shareStreakBtn.disabled, false);
  assert.deepEqual(client.saves, []);
  assert.match(client.toasts.at(-1), /nicht geteilt/);

  client.failWrites(false);
  await Promise.all([client.run('shareMyStreak()'), client.run('shareMyStreak()')]);
  assert.deepEqual(client.writes, [{
    path: 'social/post2',
    value: { name: 'Eva.Test', kind: 'streak', text: '🔥 Streak: 4 Tage.', ts: new Date(2026, 6, 14, 12).getTime() }
  }]);
  assert.deepEqual(client.saves, [{
    options: { syncKiosk: false }, shares: { xp: '2026-07-14', streak: '2026-07-14' }
  }]);
  assert.equal(client.elements.shareStreakBtn.disabled, true);
  await client.run('shareMyStreak()');
  assert.equal(client.writes.length, 1);
  assert.match(client.toasts.at(-1), /schon geteilt/);

  client.nextDay();
  await client.run('shareMyStreak()');
  assert.equal(client.writes.length, 2);
  assert.equal(client.saves.at(-1).shares.streak, '2026-07-15');
  assert.deepEqual(client.calls, []);
});

test('static normal posts and named reactions keep the existing Firebase payload and validation', async () => {
  const client = setup({ direct: true });
  const result = await client.run('shareSocial("x".repeat(170))');
  assert.equal(result, true);
  assert.deepEqual(client.writes.map(({ path, value }) => [path, value.name, value.kind, value.text.length]), [
    ['social/post1', 'Eva.Test', 'share', 160]
  ]);
  assert.equal(Object.hasOwn(client.writes[0].value, 'uid'), false);

  client.run('nlBindSocialFeeds()');
  client.emit('social', { post1: { ...client.writes[0].value, hearts: { Eva_Test: true } }, deleted: { deleted: true } });
  await client.run('reactSocial("bad/key", 2); reactSocial("deleted", 2); reactSocial("post1", 99)');
  assert.deepEqual(client.updates, []);
  await client.run('reactSocial("post1", 2)');
  assert.deepEqual(client.updates, [{ 'social/post1/reactions/Eva_Test': '🎉', 'social/post1/hearts/Eva_Test': null }]);

  client.run('state.name = ""');
  assert.equal(await client.run('shareSocial("unauthorized")'), false);
  await client.run('reactSocial("post1", 2)');
  assert.equal(client.writes.length, 1);
  assert.equal(client.updates.length, 1);
  assert.deepEqual(client.calls, []);
});

test('a direct share times out, releases its button, and retries the same Firebase post', async () => {
  const client = setup({ direct: true });
  let first = true;
  client.context.nlNetworkDeadline = async (promise) => {
    await promise;
    if (first) {
      first = false;
      throw Object.assign(new Error('TIMEOUT'), { code: 'TIMEOUT' });
    }
  };
  await client.run('shareMyStreak()');
  assert.equal(client.elements.shareStreakBtn.disabled, false);
  assert.match(client.toasts.at(-1), /antwortet gerade nicht/);
  assert.equal(client.saves.length, 0);

  await client.run('shareMyStreak()');
  assert.equal(client.elements.shareStreakBtn.disabled, true);
  assert.deepEqual(client.writes.map(({ path }) => path), ['social/post1', 'social/post1']);
  assert.equal(client.saves.length, 1);
});

for (const direct of [false, undefined]) {
  test(`account mode keeps auth-bound reads and API GET/POST (mode helper ${direct === undefined ? 'absent' : 'false'})`, async () => {
    let rejectPost = false;
    const client = setup({
      direct, auth: true,
      serve(method, body) {
        if (method === 'GET') return { items: { old: { name: 'Taylor', text: 'Per Konto gelesen' } } };
        if (rejectPost) throw Object.assign(new Error('SESSION'), { code: 'SESSION' });
        return { posted: true, key: body.kind, day: '2026-07-14', post: { ...body, name: 'Eva.Test' } };
      }
    });
    client.run('state.x = { shares: { xp: "2026-07-14" } }; nlBindSocialFeeds()');
    assert.deepEqual(client.subscriptions, ['news']);
    client.changeUser({ uid: 'uid' });
    client.emit('social', { live: { name: 'Taylor', text: 'Privater Firebase-Beitrag' } });
    assert.match(client.elements.socialFeed.innerHTML, /Privater Firebase-Beitrag/);
    client.changeUser(null);
    assert.equal(client.callbacks.has('social'), false);
    assert.doesNotMatch(client.elements.socialFeed.innerHTML, /Privater Firebase-Beitrag/);

    await client.run('nlRefreshAccountSocial()');
    assert.match(client.elements.socialFeed.innerHTML, /Per Konto gelesen/);
    assert.equal(client.elements.shareXpBtn.disabled, false, 'local daily state must not gate account posts');
    assert.equal(await client.run('shareSocial("Neuer Rang", "rank")'), true);
    await client.run('shareMyXp()');
    rejectPost = true;
    assert.equal(await client.run('shareSocial("Nicht berechtigt", "rank")'), false);
    assert.match(client.toasts.at(-1), /PIN/);
    assert.match(client.elements.socialFeed.innerHTML, /Gesamt-XP: 123/);
    assert.deepEqual(client.calls, [
      { path: '/api/social', method: 'GET', body: undefined },
      { path: '/api/social', method: 'POST', body: { text: 'Neuer Rang', kind: 'rank' } },
      { path: '/api/social', method: 'POST', body: { text: '⚡ Gesamt-XP: 123', kind: 'xp' } },
      { path: '/api/social', method: 'POST', body: { text: 'Nicht berechtigt', kind: 'rank' } }
    ]);
    assert.deepEqual(client.writes, []);
    assert.deepEqual(client.saves, []);
  });
}

test('a later direct-mode confirmation starts the listener after an unavailable account read', async () => {
  let direct = false;
  const client = setup({
    direct: () => direct,
    serve() {
      direct = true;
      throw Object.assign(new Error('NOT_FOUND'), { code: 'NOT_FOUND' });
    }
  });
  client.run('nlBindSocialFeeds()');
  assert.deepEqual(client.subscriptions, ['news']);
  await client.run('nlRefreshAccountSocial()');
  client.emit('social', { direct: { name: 'Taylor', text: 'Firebase nach Bestätigung' } });
  assert.match(client.elements.socialFeed.innerHTML, /Firebase nach Bestätigung/);
  client.run('switchTab("social")');
  assert.equal(client.calls.length, 1);
  assert.deepEqual(client.subscriptions, ['news', 'social']);
});
