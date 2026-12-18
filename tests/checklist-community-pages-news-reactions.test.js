const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const source = readFileSync('js/extras.js', 'utf8').split('/* ============================== Social und News ============================== */')[1]
  .split('/* ============================== Boost ============================== */')[0];
const clone = (value) => JSON.parse(JSON.stringify(value));
const digest = (name) => createHash('sha256').update(name).digest('hex');
const accountUid = (name) => `nl_${digest(name)}`;

function setup({ direct = true, name = 'Eva', user = null, database = null, sync = () => true } = {}) {
  const noop = () => {};
  const toast = [];
  const events = {};
  const doc = {};
  const focusable = () => {
    const node = { focus() { doc.activeElement = node; } };
    return node;
  };
  const previous = focusable();
  const next = focusable();
  const activeFilter = focusable();
  const status = {};
  const pager = {
    contains: (element) => element === previous || element === next || element === status,
    querySelector: (selector) => ({
      '[data-page-step="-1"]': previous, '[data-page-step="1"]': next, '.social-page-status': status
    })[selector]
  };
  const elements = {
    socialFeedPager: pager, socialFeed: { querySelectorAll: () => [] }, newsFeed: {},
    newsText: { focus: noop }, newsPinScope: {}, newsSaveBtn: {}
  };
  Object.assign(doc, {
    addEventListener: (event, fn) => { events[event] = fn; },
    getElementById: (id) => elements[id],
    querySelector: () => activeFilter,
    querySelectorAll: () => []
  });
  let onAuth;
  const context = vm.createContext({
    firebase: { auth: () => ({ currentUser: user, onAuthStateChanged: (fn) => { onAuth = fn; } }) },
    document: doc,
    state: { name, x: {} },
    setInterval: noop, setTimeout: noop,
    nlUsesDirectFirebase: () => direct, nlSyncFirebaseSession: () => sync(),
    nlDb: () => database, nlDateKey: () => '2026-01-01', nlWhen: () => '',
    nlEsc: String, nlKey: String, nlAdmin: () => false, nlAdminView: () => true,
    NLSecurity: { sha256: digest },
    getCurrentRank: () => ({ name: 'Rang', icon: '⭐' }),
    showToast: (message) => toast.push(message),
    openModal: noop, closeModal: noop
  });
  const run = (code) => vm.runInContext(code, context);
  run(source);
  run('nlRenderRail = () => {}; nlRenderShareButtons = () => {};');
  const social = (items) => run(`renderSocialFeed(${JSON.stringify(items)})`);
  const news = (items) => run(`renderNewsFeed(${JSON.stringify(items)})`);
  const changeUser = (value) => { user = value; onAuth?.(value); };
  return {
    run, social, news, changeUser, elements, doc, events, previous, next, activeFilter, status, toast,
    state: context.state
  };
}

function communityPosts() {
  // Deliberately reverse arrival order and give each pair the same timestamp.
  return Object.fromEntries(Array.from({ length: 76 }, (_, i) => {
    const id = String(i).padStart(3, '0');
    return [`p_${id}`, { name: i % 2 ? 'Eva' : 'Tom', text: `Beitrag ${id}`, ts: 1_700_000_000_000 + Math.floor(i / 2) }];
  }));
}

const postIds = (html) => Array.from(html.matchAll(/Beitrag (\d{3})/g), (match) => Number(match[1]));

test('checklist: Community pages reach older posts, stay independent of News and clamp after deletions', () => {
  const client = setup();
  const { elements, previous, next, status, run, doc } = client;
  const posts = communityPosts();
  client.news({ old: { text: 'Angepinnt', ts: 1 }, latest: { text: 'Neueste News', ts: 2 }, _pinned: { key: 'old' } });
  const initialNews = elements.newsFeed.innerHTML;
  client.social({ ...posts, tombstone: { text: 'deleted', name: 'Eva', deleted: true } });
  assert.equal(status.textContent, 'Seite 1 von 7');
  assert.equal(previous.disabled, true);
  assert.equal(next.disabled, false);

  const ids = [];
  for (let page = 1; page <= 7; page++) {
    assert.equal(status.textContent, `Seite ${page} von 7`);
    const current = postIds(elements.socialFeed.innerHTML);
    assert.ok(current.length <= 12, 'a page never appends posts from the previous page');
    ids.push(...current);
    if (page < 7) {
      next.focus();
      run('nlMoveFeedPage(1)');
    }
  }
  assert.deepEqual(ids, Array.from({ length: 76 }, (_, i) => 75 - i));
  assert.equal(next.disabled, true);
  assert.equal(doc.activeElement, previous, 'focus survives landing on the final page');
  assert.equal(elements.newsFeed.innerHTML, initialNews);

  client.social(Object.fromEntries(Object.entries(posts).slice(0, 15)));
  assert.equal(status.textContent, 'Seite 2 von 2');
  assert.deepEqual(postIds(elements.socialFeed.innerHTML), [2, 1, 0]);
  client.social({});
  assert.equal(elements.socialFeedPager.hidden, true);
  assert.equal(doc.activeElement, client.activeFilter, 'disappearing pager returns focus to the filter');
  assert.equal(elements.newsFeed.innerHTML, initialNews);
});

test('checklist: changing filter or identity resets the page; live updates preserve an in-range page', () => {
  const { social, run, elements, status, state } = setup();
  const posts = communityPosts();
  social(posts);
  run('nlMoveFeedPage(1); nlMoveFeedPage(1)');
  social({ ...posts, p_999: { name: 'Eva', text: 'Beitrag 999', ts: 1_800_000_000_000 } });
  assert.equal(status.textContent, 'Seite 3 von 7');
  run('nlSetFeedFilter("mine")');
  assert.equal(status.textContent, 'Seite 1 von 4');
  assert.deepEqual(postIds(elements.socialFeed.innerHTML), [999, 75, 73, 71, 69, 67, 65, 63, 61, 59, 57, 55]);
  run('nlMoveFeedPage(1)');
  state.name = 'Tom';
  run('nlRenderTimeline()');
  assert.equal(status.textContent, 'Seite 1 von 4');
  assert.deepEqual(postIds(elements.socialFeed.innerHTML), [74, 72, 70, 68, 66, 64, 62, 60, 58, 56, 54, 52]);
  run('nlMoveFeedPage(1); nlSetFeedFilter("all")');
  assert.equal(status.textContent, 'Seite 1 von 7');
});

test('checklist: the three share categories can be shown on their own', () => {
  const { social, run, elements } = setup();
  social({
    streak: { name: 'Eva', text: 'Streak-Beitrag', kind: 'streak', ts: 30 },
    xp: { name: 'Tom', text: 'XP-Beitrag', kind: 'xp', ts: 20 },
    prestige: { name: 'Eva', text: 'Prestige-Beitrag', kind: 'prestige', ts: 10 },
    other: { name: 'Tom', text: 'Kiosk-Beitrag', kind: 'kiosk', ts: 5 }
  });
  assert.match(elements.socialFeed.innerHTML, /Streak-Beitrag/);
  assert.match(elements.socialFeed.innerHTML, /Kiosk-Beitrag/);
  run('nlSetFeedKind("streak")');
  assert.match(elements.socialFeed.innerHTML, /Streak-Beitrag/);
  assert.doesNotMatch(elements.socialFeed.innerHTML, /XP-Beitrag|Prestige-Beitrag|Kiosk-Beitrag/);
  run('nlSetFeedKind("xp"); nlSetFeedFilter("mine")');
  assert.match(elements.socialFeed.innerHTML, /Keine Beiträge in dieser Kategorie|Du hast in dieser Kategorie/);
  run('nlSetFeedKind("prestige")');
  assert.match(elements.socialFeed.innerHTML, /Prestige-Beitrag/);
  assert.doesNotMatch(elements.socialFeed.innerHTML, /Streak-Beitrag|XP-Beitrag/);
  run('nlSetFeedFilter("all"); nlSetFeedKind("all")');
  assert.match(elements.socialFeed.innerHTML, /Kiosk-Beitrag/);
});

function newsBackend() {
  const rows = { entry: { text: 'News alt', ts: 42 }, _pinned: { key: 'entry' } };
  const transactions = [];
  const patches = [];
  const listeners = new Map();
  let fail = false;
  const db = {
    ref(path) {
      return {
        on(event, receive) { listeners.set(path, receive); },
        off() { listeners.delete(path); },
        async transaction(fn) {
          assert.match(path, /^news\/entry\/reactions\/[A-Za-z0-9_-]+$/);
          if (fail) throw fail instanceof Error ? fail : new Error('denied');
          const uid = path.split('/').at(-1);
          const reactions = rows.entry.reactions ||= {};
          const value = fn(reactions[uid] ?? null);
          if (value === null) delete reactions[uid];
          else reactions[uid] = value;
          transactions.push({ uid, value });
        },
        async update(changes) {
          assert.equal(path, 'news');
          patches.push(clone(changes));
          for (const [part, value] of Object.entries(changes)) {
            const [key, field] = part.split('/');
            if (field) rows[key][field] = value;
            else rows[key] = value;
          }
        }
      };
    }
  };
  return { db, rows, transactions, patches, listeners, failNext: (on) => { fail = on; } };
}

test('checklist: public News show counts without a profile and guests cannot react', async () => {
  const backend = newsBackend();
  backend.rows.entry.reactions = { someoneElse: '👍' };
  const client = setup({ name: '', database: backend.db });
  client.run('nlBindSocialFeeds()');
  backend.listeners.get('news')({ val: () => backend.rows });
  assert.match(client.elements.newsFeed.innerHTML, /class="react-count" role="img" aria-label="Daumen hoch: 1"/);
  assert.doesNotMatch(client.elements.newsFeed.innerHTML, /reactNews\(|someoneElse/);
  await client.run('reactNews("entry", 1)');
  client.changeUser({ uid: 'guest', isAnonymous: true });
  await client.run('reactNews("entry", 1)');
  assert.deepEqual(backend.transactions, []);
});

test('checklist: the PIN profile in direct mode can set, replace and remove one reaction without a second login', async () => {
  const backend = newsBackend();
  backend.rows.entry.reactions = { someoneElse: '👍' };
  const makeClient = () => setup({ database: backend.db, sync: () => assert.fail('direct Firebase must not request a PIN token') });
  const client = makeClient();
  const otherDevice = makeClient();
  const uid = accountUid('Eva');
  client.news(backend.rows);
  assert.match(client.elements.newsFeed.innerHTML, /id="news-reactions-entry"/);
  await client.run('reactNews("_pinned", 1); reactNews("entry", "1"); reactNews("entry/child", 1)');
  assert.deepEqual(backend.transactions, []);
  await client.run('reactNews("entry", 1)');
  otherDevice.news(backend.rows);
  assert.match(otherDevice.elements.newsFeed.innerHTML, /reactNews\('entry',1\)" aria-pressed="true"/);
  await otherDevice.run('reactNews("entry", 2)');
  assert.deepEqual(backend.rows.entry.reactions, { someoneElse: '👍', [uid]: '🎉' });
  client.news(backend.rows);
  assert.match(client.elements.newsFeed.innerHTML, /reactNews\('entry',2\)" aria-pressed="true" aria-label="Jubel: 1"/);
  await client.run('reactNews("entry", 2)');
  assert.deepEqual(backend.rows.entry.reactions, { someoneElse: '👍' });
  assert.deepEqual(backend.transactions.map(({ uid }) => uid), Array(3).fill(uid));
});

test('checklist: a direct Firebase rules denial reports the failed write without asking for an email', async () => {
  const backend = newsBackend();
  const client = setup({ database: backend.db });
  client.news(backend.rows);
  backend.failNext(Object.assign(new Error('Permission denied'), { code: 'PERMISSION_DENIED' }));
  await client.run('reactNews("entry", 1)');
  assert.match(client.toast.at(-1), /Firebase erlaubt hier noch keine/);
  assert.deepEqual(backend.transactions, []);
  backend.failNext(false);
  await client.run('reactNews("entry", 1)');
  assert.deepEqual(backend.transactions, [{ uid: accountUid('Eva'), value: '👍' }]);
});

test('checklist: PIN reactions use the refreshed account UID; edits preserve concurrent and existing reactions', async () => {
  const backend = newsBackend();
  const uid = accountUid('Eva');
  let syncs = 0;
  const client = setup({
    direct: false, database: backend.db,
    sync: () => { syncs++; client.changeUser({ uid }); return true; }
  });
  client.news(backend.rows);
  client.run('openNewsEditor("entry")');
  backend.rows.entry.reactions = { concurrent: '👏' };
  await Promise.all([client.run('reactNews("entry", 3)'), client.run('reactNews("entry", 3)')]);
  assert.equal(syncs, 1, 'overlapping clicks share one pending operation');
  assert.deepEqual(backend.transactions, [{ uid, value: '🔥' }]);

  client.elements.newsText.value = 'News geändert';
  await client.run('saveNews()');
  assert.deepEqual(Object.keys(backend.patches[0]).sort(), ['entry/edited', 'entry/text']);
  assert.equal(backend.rows.entry.ts, 42);
  assert.deepEqual(backend.rows.entry.reactions, { concurrent: '👏', [uid]: '🔥' });
  assert.deepEqual(backend.rows._pinned, { key: 'entry' });
  client.news(backend.rows);
  assert.match(client.elements.newsFeed.innerHTML, /News geändert/);
  assert.match(client.elements.newsFeed.innerHTML, /reactNews\('entry',3\)" aria-pressed="true" aria-label="Feuer: 1"/);
  assert.match(client.elements.newsFeed.innerHTML, /reactNews\('entry',5\)" aria-pressed="false" aria-label="Applaus: 1"/);
});

test('checklist: PIN reactions reject stale sessions and release failed transactions for retry', async () => {
  const backend = newsBackend();
  let done;
  let sync = () => new Promise((resolve) => { done = resolve; });
  const client = setup({ direct: false, database: backend.db, sync: () => sync() });
  client.news(backend.rows);
  const stale = client.run('reactNews("entry", 0)');
  client.state.name = 'Tom';
  client.changeUser({ uid: accountUid('Eva') });
  done(true);
  await stale;

  sync = () => true;
  await client.run('reactNews("entry", 0)');
  assert.deepEqual(backend.transactions, [], 'old Firebase UID cannot write for a new selected account');
  client.changeUser({ uid: accountUid('Tom') });
  backend.failNext(true);
  await client.run('reactNews("entry", 0)');
  assert.match(client.toast.at(-1), /nicht gespeichert/);
  backend.failNext(false);
  await client.run('reactNews("entry", 0)');
  assert.deepEqual(backend.transactions, [{ uid: accountUid('Tom'), value: '♥️' }]);
});
