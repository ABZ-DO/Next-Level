const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');

function setup() {
  const noop = () => {};
  const shareButton = () => ({ classList: { toggle: noop } });
  const toasts = [];
  const elements = {
    socialFeed: { querySelectorAll: () => [] },
    newsFeed: {},
    newsGear: { hidden: true },
    newsText: { value: '', focus: noop },
    newsPinned: {},
    newsSaveBtn: {},
    shareStreakBtn: shareButton(),
    shareXpBtn: shareButton(),
    sharePrestigeBtn: shareButton()
  };
  const context = vm.createContext({
    document: { addEventListener: noop, getElementById: (id) => elements[id], querySelectorAll: () => [] },
    setInterval: noop, setTimeout: noop, showToast: (text) => toasts.push(text), openModal: noop, closeModal: noop,
    confirm: () => true, CODES: [],
    NLSecurity: { esc: String, isAdmin: () => true, sha256: (value) => createHash('sha256').update(value).digest('hex') },
    state: { name: 'Test', streakFactor: 4, totalXP: 123 },
    getCurrentRank: () => ({ name: 'Rang A', icon: '⭐' }), _setEl: (id, value) => { elements[id] = value; },
    showAdminPane: noop, _showLevelUpModalNow: noop, openSettings: noop, confirmResetAll: noop
  });
  context.window = context;
  const run = (source) => vm.runInContext(source, context);
  run(fs.readFileSync('js/extras.js', 'utf8'));
  run('nlRenderRail = () => {}; nlPostKey = () => "created";');
  return { context, elements, run, toasts };
}

test('one pinned news entry precedes newer news, and community filters never change news', () => {
  const { run, elements } = setup();
  run(`renderSocialFeed({ yours: { name: 'Test', text: 'Mein Beitrag', ts: 30 },
    theirs: { name: 'Anders', text: 'Anderer Beitrag', ts: 25 } });`);
  run(`renderNewsFeed({ newer: { text: 'Neue Nachricht', ts: 20 }, older: { text: 'Alte Nachricht', ts: 10 },
    _pinned: { key: 'older' } });`);
  const html = elements.newsFeed.innerHTML;
  assert.ok(html.indexOf('Alte Nachricht') < html.indexOf('Neue Nachricht'));
  assert.equal((html.match(/Alte Nachricht/g) || []).length, 1);
  assert.equal((html.match(/📌 Angepinnt/g) || []).length, 1);
  assert.doesNotMatch(html, /Mein Beitrag|Anderer Beitrag/);
  assert.doesNotMatch(elements.socialFeed.innerHTML, /Alte Nachricht|Angepinnt/);
  assert.match(elements.socialFeed.innerHTML, /Anderer Beitrag/);
  assert.equal(elements.newsGear.hidden, false);
  assert.match(html, /News bearbeiten|News löschen/);

  run('nlSetFeedFilter("mine");');
  assert.match(elements.socialFeed.innerHTML, /Mein Beitrag/);
  assert.doesNotMatch(elements.socialFeed.innerHTML, /Anderer Beitrag/);
  assert.equal(elements.newsFeed.innerHTML, html);

  run('state.adminPreview = true; renderNewsFeed({ _pinned: { key: "missing" } });');
  assert.match(elements.newsFeed.innerHTML, /Noch keine News/);
  assert.equal(elements.newsGear.hidden, true);
});

test('publishing a pin sets a single pointer, and unpinning respects a concurrent replacement', async () => {
  const { context, run, elements } = setup();
  let patch;
  let current = { key: 'other' };
  const ref = {
    async update(changes) { patch = JSON.parse(JSON.stringify(changes)); },
    child(path) {
      assert.equal(path, '_pinned');
      return { async transaction(fn) { const result = fn(current); if (result !== undefined) current = result; } };
    }
  };
  context.firebase = { database: () => ({ ref: (path) => { assert.equal(path, 'news'); return ref; } }) };
  run('openNewsEditor()');
  elements.newsText.value = 'Aktuell';
  elements.newsPinned.checked = true;
  await run('saveNews()');
  assert.deepEqual(patch._pinned, { key: 'created' });
  assert.equal(patch.created.text, 'Aktuell');

  run(`renderNewsFeed({ older: { text: 'Alt', ts: 10 }, _pinned: { key: 'older' } }); openNewsEditor('older');`);
  assert.equal(elements.newsPinned.checked, true);
  elements.newsPinned.checked = false;
  await run('saveNews()');
  assert.deepEqual(Object.keys(patch).sort(), ['older/edited', 'older/text'], 'editing does not replace existing reactions');
  assert.deepEqual(current, { key: 'other' }, 'A newer pin must not be removed');
  current = { key: 'older' };
  await run('saveNews()');
  assert.equal(current, null, 'The same pin can be removed');
});

test('deleting pinned news removes its pointer when it still refers to that item', async () => {
  const { context, run } = setup();
  const rows = { old: { text: 'Alt', ts: 10 }, _pinned: { key: 'old' } };
  context.firebase = { database: () => ({ ref: () => ({
    child: (key) => ({
      async remove() { delete rows[key]; },
      async transaction(fn) { if (fn(rows[key]) === null) delete rows[key]; }
    })
  }) }) };
  run(`renderNewsFeed(${JSON.stringify(rows)});`);
  await run('deleteNews("old")');
  assert.deepEqual(rows, {});
});

test('public news subscribes immediately, and private community content is cleared on account sign-out', () => {
  const { context, elements, run } = setup();
  const callbacks = new Map();
  let currentUser = null;
  let authChanged;
  context.firebase = {
    auth: () => ({ currentUser, onAuthStateChanged: (fn) => { authChanged = fn; } }),
    database: () => ({ ref: (path) => ({
      on: (event, fn) => { callbacks.set(path, fn); },
      off: (event, fn) => {
        assert.equal(callbacks.get(path), fn);
        callbacks.delete(path);
      }
    }) })
  };
  run('nlBindSocialFeeds();');
  callbacks.get('news')({ val: () => ({ notice: { text: 'Öffentliche News' } }) });
  assert.match(elements.newsFeed.innerHTML, /Öffentliche News/);
  assert.equal(callbacks.has('social'), false);

  currentUser = { uid: 'uid' };
  authChanged(currentUser);
  callbacks.get('social')({ val: () => ({ post: { name: 'Test', text: 'Privater Beitrag' } }) });
  assert.match(elements.socialFeed.innerHTML, /Privater Beitrag/);
  currentUser = null;
  authChanged(null);
  assert.equal(callbacks.has('social'), false);
  assert.doesNotMatch(elements.socialFeed.innerHTML, /Privater Beitrag/);
  assert.match(elements.newsFeed.innerHTML, /Öffentliche News/);
});

function sharedSocial(now = Date.parse('2026-07-14T21:59:30Z')) {
  const rows = new Map();
  const commits = [];
  let failTransactions = false;
  const snapshot = (value) => ({ exists: () => value != null, val: () => value });
  const patch = (path, changes) => {
    for (const [fieldPath, value] of Object.entries(changes)) {
      const [, key, ...fields] = [path, fieldPath].filter(Boolean).join('/').split('/');
      let row = rows.get(key);
      for (const part of fields.slice(0, -1)) row = row[part] ||= {};
      if (value === null) delete row[fields.at(-1)];
      else row[fields.at(-1)] = value;
    }
  };
  function install(client, uid = 'nl_' + 'a'.repeat(64), offset = 0) {
    client.context.Date = class extends Date {
      static now() { return now - offset; }
      constructor(...args) { super(...(args.length ? args : [now - offset])); }
    };
    client.context.firebase = {
      auth: () => ({ currentUser: { uid } }),
      database: () => ({
        ref(path = '') {
          if (path === '.info/serverTimeOffset') return { on: (event, fn) => fn(snapshot(offset)) };
          if (path) assert.match(path, /^social\/[A-Za-z0-9_-]+$/);
          const key = path.slice('social/'.length);
          return {
            once: async () => snapshot(rows.get(key)),
            transaction: async (fn) => {
              if (failTransactions) throw new Error('offline');
              const next = fn(rows.get(key) || null);
              if (next === undefined) return { committed: false };
              rows.set(key, JSON.parse(JSON.stringify(next)));
              commits.push(key);
              return { committed: true };
            },
            set: async (value) => rows.set(key, JSON.parse(JSON.stringify(value))),
            update: async (changes) => patch(path, changes),
            remove: async () => rows.delete(key)
          };
        }
      })
    };
    sync(client);
  }
  function sync(client) {
    client.run(`renderSocialFeed(${JSON.stringify(Object.fromEntries(rows))});`);
  }
  return { rows, commits, install, sync, setTime: (value) => { now = Date.parse(value); }, fail: (on) => { failTransactions = on; } };
}

test('simultaneous devices share each manual kind once per Berlin day, even with clock skew', async () => {
  const shared = sharedSocial();
  const desktop = setup();
  const phone = setup();
  shared.install(desktop);
  shared.install(phone, undefined, -90_000);

  await Promise.all([desktop.run('shareMyStreak()'), phone.run('shareMyStreak()')]);
  assert.equal(shared.commits.length, 1);
  assert.match(shared.commits[0], /^d_nl_a{64}_2026-07-14_streak$/);
  assert.equal(desktop.toasts[0], 'Geteilt.');
  assert.match(phone.toasts[0], /schon geteilt/);
  assert.equal(phone.elements.shareStreakBtn.disabled, true);
  assert.equal(phone.elements.shareXpBtn.disabled, false);

  await desktop.run('shareMyXp()');
  await phone.run('shareMyPrestige()');
  assert.deepEqual([...shared.rows.values()].map(({ kind }) => kind), ['streak', 'xp', 'prestige']);
  const laptop = setup();
  shared.install(laptop);
  assert.equal(laptop.elements.shareXpBtn.disabled, true);
  assert.equal(laptop.elements.sharePrestigeBtn.disabled, true);
  assert.match(laptop.elements.socialFeed.innerHTML, /reactSocial\('d_nl_a{64}_2026-07-14_streak',/);

  shared.setTime('2026-07-14T22:00:30Z');
  await desktop.run('shareMyStreak()');
  assert.equal(shared.commits.length, 4);
  assert.match(shared.commits[3], /_2026-07-15_streak$/);
});

test('a failed share is retryable; reactions work on the daily key and deleting clears content without reopening the slot', async () => {
  const shared = sharedSocial();
  const client = setup();
  shared.install(client);
  shared.fail(true);
  await client.run('shareMyStreak()');
  assert.equal(client.elements.shareStreakBtn.disabled, false);
  assert.match(client.toasts.at(-1), /nicht geteilt/);

  shared.fail(false);
  await client.run('shareMyStreak()');
  const [key] = shared.commits;
  shared.sync(client);
  await client.run(`reactSocial("${key}", 2)`);
  assert.equal(shared.rows.get(key).reactions.Test, '🎉');
  shared.sync(client);
  await client.run(`reactSocial("${key}", 2)`);
  assert.equal(shared.rows.get(key).reactions.Test, undefined);
  await client.run(`deleteSocialPost("${key}")`);
  assert.equal(shared.rows.get(key).deleted, true);
  assert.equal(shared.rows.get(key).text, undefined);

  const other = setup();
  shared.install(other);
  assert.doesNotMatch(other.elements.socialFeed.innerHTML, /Streak: 4 Tage/);
  assert.equal(other.elements.shareStreakBtn.disabled, true);
  await other.run('shareMyStreak()');
  assert.equal(shared.commits.length, 1);
});

test('Kiosk and achievement-popup shares still create normal feed posts', async () => {
  const shared = sharedSocial();
  const client = setup();
  shared.install(client);
  client.elements.achievementShareBtn = { hidden: false };
  client.run('nlTrackSpent = () => {}; nlAfterPurchase({ name: "Hut" }, 10);');
  assert.equal(shared.rows.get('created').kind, 'kiosk');
  assert.equal(shared.rows.get('created').text, '🛍️ Neu aus dem Kiosk: Hut');
  await client.run('nlPostKey = () => "popup"; shareModalProgress();');
  assert.equal(shared.rows.get('popup').kind, 'unlock');
  assert.equal(client.elements.achievementShareBtnStatus, '✓ Im Social-Feed geteilt');
  assert.equal(shared.commits.length, 0);
});
