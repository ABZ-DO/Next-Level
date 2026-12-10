const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { test } = require('node:test');
const vm = require('node:vm');
const { createAbzBox } = require('../server/abz-box');
const { createApp } = require('../server/http');
const { createKioskService } = require('../server/kiosk-service');

function accountStore(gameStore) {
  const accounts = new Map();
  return {
    ...gameStore,
    async listAccounts() { return structuredClone([...accounts.values()]); },
    async get(name) { return structuredClone(accounts.get(name) || null); },
    async put(name, account) { accounts.set(name, structuredClone(account)); }
  };
}

function setup(initialTime = '2026-03-28T22:59:59Z') {
  let time = Date.parse(initialTime);
  let version = 0;
  const rows = new Map();
  const accounts = new Map();
  const archived = new Set();
  const attempts = [];
  const balance = (name) => {
    if (!accounts.has(name)) accounts.set(name, { xp: 0, kohle: 0, grants: new Set() });
    return accounts.get(name);
  };
  const store = {
    async listAccounts() {
      return [...accounts.keys()].map((name) => ({ name }));
    },
    async listLeaderboard(includeArchive) {
      return includeArchive ? [...archived].map((name) => ({ name, isArchived: true })) : [];
    },
    async gameGet(path) {
      return structuredClone(rows.get(path) || null);
    },
    async gameTransaction(path, update) {
      for (;;) {
        const readVersion = version;
        const previous = await this.gameGet(path);
        const next = update(previous);
        if (next === undefined) return previous;
        await Promise.resolve(); // Let concurrent requests contend for the same commit.
        if (readVersion !== version) continue;
        rows.set(path, structuredClone(next));
        version++;
        return structuredClone(next);
      }
    }
  };
  const creditActivity = async (name, grant) => {
    const account = balance(name);
    attempts.push({ name, ...grant });
    if (account.error === 'before') throw new Error('Temporary write error');
    if (!account.grants.has(grant.id)) {
      account.grants.add(grant.id);
      account.xp += grant.xp;
      account.kohle += grant.kohle;
    }
    if (account.error === 'after') throw new Error('Lost write acknowledgement');
    return { name, xp: account.xp, totalXP: account.xp, kohle: account.kohle };
  };
  const worker = () => createAbzBox(store, { now: () => time, creditActivity });
  return { store, worker, balance, attempts, archived, accounts,
    now: () => time, setTime: (value) => { time = Date.parse(value); } };
}

test('one atomic send across workers; snapshot uses account presence, not leaderboard participation', async () => {
  const { worker, balance } = setup();
  const box = worker();
  const optedOut = 'TN.A';
  const optedIn = 'TN_A'; // Distinct names even when older Firebase keys would collide.
  balance(optedOut).lbOptOut = true;
  balance(optedIn).lbOptOut = false;
  balance('Not active').lbOptOut = false;
  balance('Sender');
  balance('constructor');
  await Promise.all([box.status(optedOut), box.activity(optedIn), box.activity('constructor')]);
  const sends = await Promise.all(Array.from({ length: 10 }, () => worker().send('Sender')));
  assert.equal(sends.filter((result) => result.sent).length, 1);
  assert.ok(sends.every((result) => result.sentToday && result.count === 3 && result.gifts === 0));
  assert.deepEqual(new Set(sends[0].activeNames), new Set([optedOut, optedIn, 'constructor']));
  assert.equal((await box.status('Sender')).sentToday, true);
  assert.deepEqual([balance('Sender').xp, balance('Sender').kohle], [50, 10]);

  for (const recipient of [optedOut, optedIn, 'constructor']) {
    const [first, second] = await Promise.all([box.status(recipient), worker().status(recipient)]);
    assert.equal(first.gifts, 1);
    assert.equal(second.gifts, 1);
    assert.deepEqual([balance(recipient).xp, balance(recipient).kohle], [10, 10]);
    assert.equal(balance(recipient).grants.size, 1);
  }
  assert.equal((await box.status('Not active')).gifts, 0);
  assert.equal((await box.send('Sender')).count, 3);
  assert.equal(balance('Not active').xp, 0);
});

test('only registered, nonarchived daily presence counts, and an empty send does not consume the day', async () => {
  const { worker, store, balance, accounts, archived, attempts } = setup();
  for (const name of ['Sender', 'Archived', 'Removed', 'Not active', 'Zoe', 'Alex']) balance(name);
  const box = worker();
  await Promise.all([box.activity('Archived'), box.activity('Removed')]);
  archived.add('Archived'); // Archiving after a visit still removes eligibility.
  accounts.delete('Removed');

  assert.deepEqual((await box.status('Sender')).activeNames, []);
  const empty = await box.send('Sender');
  assert.deepEqual(empty, {
    date: '2026-03-28', sentToday: false, gifts: 0, count: 0, activeNames: [],
    pending: 0, rewardPending: false, account: null, sent: false, noRecipients: true
  });
  const node = await store.gameGet('abzBox');
  assert.equal(node.sends, undefined);
  assert.equal(node.gifts, undefined);
  assert.deepEqual(node.pending, {});
  assert.equal(attempts.length, 0);

  await box.activity('Zoe');
  await Promise.all([box.activity('Alex'), worker().status(' Alex ')]);
  assert.deepEqual((await box.status('Sender')).activeNames, ['Alex', 'Zoe']);
  const sent = await box.send('Sender');
  assert.equal(sent.sent, true);
  assert.equal(sent.count, 2);
  assert.equal(sent.noRecipients, undefined);
  assert.deepEqual(sent.activeNames, ['Alex', 'Zoe']);
  archived.add('Alex');
  archived.add('Zoe');
  const replay = await box.send('Sender');
  assert.equal(replay.sent, false);
  assert.equal(replay.sentToday, true);
  assert.equal(replay.count, 2);
  assert.equal(replay.noRecipients, undefined);
  assert.deepEqual(replay.activeNames, []);
  assert.equal((await box.status('Alex')).gifts, 1);
  assert.equal(balance('Archived').xp, 0);
});

test('Berlin midnight resets presence and send limits, including after the DST transition', async () => {
  const { worker, balance, setTime } = setup();
  for (const name of ['Yesterday', 'Sender']) balance(name);
  const box = worker();
  await box.activity('Yesterday');
  const first = await box.send('Sender');
  assert.equal(first.date, '2026-03-28');
  assert.equal(first.sent, true);
  setTime('2026-03-28T23:00:00Z');
  const second = await box.send('Sender');
  assert.equal(second.date, '2026-03-29');
  assert.equal(second.sent, false);
  assert.equal(second.count, 0);
  assert.equal(second.noRecipients, true);
  assert.deepEqual(second.activeNames, []);
  await box.activity('Yesterday');
  assert.equal((await box.send('Sender')).sent, true);
  setTime('2026-03-29T21:59:59Z');
  assert.equal((await box.send('Sender')).sent, false);
  setTime('2026-03-29T22:00:00Z');
  const third = await box.send('Sender');
  assert.equal(third.date, '2026-03-30');
  assert.equal(third.sent, false);
  assert.equal(third.noRecipients, true);
});

test('failed sender and recipient credit retries same grants even across midnight', async () => {
  const { worker, balance, attempts, setTime } = setup();
  const box = worker();
  await box.activity('Recipient');
  balance('Sender').error = 'before';
  balance('Recipient').error = 'after';
  const send = await box.send('Sender');
  assert.equal(send.sent, true);
  assert.equal(send.rewardPending, true);
  assert.equal(send.pending, 1);
  assert.equal(balance('Sender').xp, 0);
  const firstGift = await box.status('Recipient');
  assert.equal(firstGift.gifts, 1);
  assert.equal(firstGift.pending, 1);
  assert.equal(balance('Recipient').xp, 10);
  setTime('2026-03-28T23:00:00Z');
  balance('Sender').error = null;
  balance('Recipient').error = null;
  const sender = await worker().send('Sender');
  const recipient = await worker().status('Recipient');
  assert.equal(sender.noRecipients, true);
  assert.equal(sender.sentToday, false);
  assert.equal(sender.pending, 0);
  assert.equal(recipient.gifts, 0);
  assert.equal(recipient.pending, 0);
  assert.deepEqual([sender.account.xp, sender.account.kohle], [50, 10]);
  assert.deepEqual([recipient.account.xp, recipient.account.kohle], [10, 10]);
  assert.equal(attempts.length, 4);
  assert.equal(attempts[0].id, attempts[2].id);
  assert.equal(attempts[1].id, attempts[3].id);
  await Promise.all([box.status('Recipient'), box.status('Sender')]);
  assert.equal(attempts.length, 4);
});

test('independent sends produce distinct gift credits for the same recipient', async () => {
  const { worker, balance } = setup();
  for (const name of ['Recipient', 'Sender A', 'Sender B']) balance(name);
  const box = worker();
  await box.activity('Recipient');
  await Promise.all([worker().send('Sender A'), worker().send('Sender B')]);
  const status = await box.status('Recipient');
  assert.equal(status.gifts, 2);
  assert.deepEqual([balance('Recipient').xp, balance('Recipient').kohle], [20, 20]);
  assert.equal(balance('Recipient').grants.size, 2);
});

test('ABZ rewards use the trusted account path even at the player XP cap', async () => {
  const { store, now } = setup();
  const accounts = accountStore(store);
  const service = createKioskService(accounts, { now });
  const box = createAbzBox(accounts, { now, creditActivity: service.creditActivity });
  for (const name of ['Sender', 'Recipient']) {
    await service.open(name, {});
    for (let i = 0; i < 3; i++) await service.credit(name, { kind: 'play', id: 'earn-' + i, xp: 500 });
    await assert.rejects(service.credit(name, { kind: 'play', id: 'earn-more', xp: 10 }), { code: 'CAP' });
  }
  const baseline = (await service.read('Sender')).kohle;
  await box.status('Recipient');
  const { account: sender } = await box.send('Sender');
  const { account: recipient } = await box.status('Recipient');
  assert.deepEqual([sender.xp, sender.totalXP, sender.kohle], [1550, 1550, baseline + 10]);
  assert.deepEqual([recipient.xp, recipient.totalXP, recipient.kohle], [1510, 1510, baseline + 10]);
  assert.equal((await service.read('Sender')).accountActivityXP, 50);
  assert.equal((await service.read('Recipient')).accountActivityXP, 10);
  await assert.rejects(service.credit('Sender', { kind: 'play', id: 'earn-more', xp: 10 }), { code: 'CAP' });
});

test('authenticated ABZ routes return the authoritative account even after delivery is complete', async (t) => {
  const { store, now } = setup();
  const app = createApp({ store: accountStore(store), now, adminKeep: [] });
  const server = createServer(app.handle);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const request = (path, method, cookie, body, guarded = true) => fetch(
    `http://127.0.0.1:${server.address().port}${path}`,
    {
      method,
      headers: {
        'content-type': 'application/json',
        ...(guarded ? { 'x-nl-request': '1' } : {}),
        ...(cookie ? { cookie } : {})
      },
      body: body && JSON.stringify(body)
    }
  );
  const login = async (name) => {
    const response = await request('/api/session', 'POST', null, { name });
    assert.equal(response.status, 200);
    return response.headers.get('set-cookie').split(';')[0];
  };
  const path = '/api/me/abz-box';
  for (const method of ['GET', 'POST']) assert.equal((await request(path, method)).status, 401);
  const sender = await login('Sender');
  const empty = await (await request(path, 'POST', sender)).json();
  assert.equal(empty.sent, false);
  assert.equal(empty.sentToday, false);
  assert.equal(empty.count, 0);
  assert.equal(empty.noRecipients, true);
  assert.deepEqual(empty.activeNames, []);
  assert.equal(empty.account.accountActivityXP, 0);
  const recipient = await login('Recipient');
  assert.equal((await request(path, 'GET', recipient, null, false)).status, 403);
  const recipientStatus = await request(path, 'GET', recipient);
  assert.equal(recipientStatus.status, 200);
  assert.deepEqual((await recipientStatus.json()).activeNames, ['Sender']);

  const sent = await (await request(path, 'POST', sender)).json();
  assert.equal(sent.sent, true);
  assert.equal(sent.count, 1);
  assert.deepEqual(sent.activeNames, ['Recipient']);
  assert.equal(sent.account.name, 'Sender');
  assert.equal(sent.account.accountActivityXP, 50);
  const gift = await (await request(path, 'GET', recipient)).json();
  assert.equal(gift.gifts, 1);
  assert.equal(gift.account.name, 'Recipient');
  assert.equal(gift.account.accountActivityXP, 10);
  const retry = await (await request(path, 'GET', recipient)).json();
  assert.equal(retry.gifts, 1);
  assert.equal(retry.account.accountActivityXP, 10);
});

const app = readFileSync(require.resolve('../js/app.js'), 'utf8');
const section = app.slice(app.indexOf('function initSocial()'), app.indexOf('function showModuleStatsLive()'));

function page() {
  const elements = { abzBoxBtn: {}, abzBoxInfo: {} };
  const listeners = {};
  const calls = [];
  const accountUpdates = [];
  const timers = [];
  const notifications = [];
  let beginSession;
  const initialTime = Date.parse('2026-03-29T21:59:59.500Z');
  let time = initialTime;
  const ctx = vm.createContext({
    state: { name: 'Active' },
    document: {
      hidden: false,
      getElementById: (id) => elements[id],
      addEventListener: (event, listener) => { listeners[event] = listener; }
    },
    Date: { now: () => time },
    setTimeout: (callback, delay) => timers.push({ callback, delay }),
    setInterval() {},
    kioskOpening: new Promise((resolve) => { beginSession = resolve; }),
    kioskSigningOut: false,
    kioskNeedsPin: false,
    kioskName: '',
    kioskAccount: null,
    kioskApi: async (path, method) => {
      calls.push({ path, method });
      return {
        date: time === initialTime ? '2026-03-29' : '2026-03-30',
        sentToday: method === 'POST', sent: method === 'POST', count: 2, gifts: 1,
        account: { name: 'Active', xp: 60, kohle: 20 }
      };
    },
    applyKioskAccount: (account, options) => accountUpdates.push({ account, options }),
    showToast: (message) => notifications.push(message)
  });
  const run = (source) => vm.runInContext(source, ctx);
  run(section);
  return {
    run, elements, listeners, calls, accountUpdates, timers, notifications,
    moveToNextDay() { time = initialTime + 2000; },
    finishLogin() {
      ctx.kioskName = 'Active';
      ctx.kioskAccount = {};
      ctx.kioskOpening = null;
      beginSession('ok');
    }
  };
}

test('boot waits for the account session; visible polling and sending use only the authenticated API', async () => {
  const client = page();
  const { run, calls, listeners, accountUpdates, elements, timers, notifications } = client;
  run('initSocial()'); // No Firebase global and no leaderboard tab.
  assert.equal(calls.length, 0);
  assert.equal(timers.length, 1);
  assert.ok(timers[0].delay >= 500 && timers[0].delay <= 1500);
  const refresh = run('abzBoxRefresh');
  client.finishLogin();
  await refresh;
  assert.deepEqual(calls, [{ path: '/api/me/abz-box', method: 'GET' }]);
  assert.equal(accountUpdates[0].options.syncProgress, true);
  run('document.hidden = true');
  listeners.visibilitychange();
  assert.equal(calls.length, 1);
  run('document.hidden = false');
  await listeners.visibilitychange();
  await Promise.all([run('sendAbzBox()'), run('sendAbzBox()')]);
  assert.deepEqual(calls.map(({ method }) => method), ['GET', 'GET', 'POST']);
  assert.equal(elements.abzBoxBtn.disabled, true);
  assert.match(elements.abzBoxInfo.textContent, /1 ABZ-Box erhalten/);
  assert.match(notifications.at(-1), /2 TN verschenkt/);
  client.moveToNextDay();
  timers[0].callback();
  await run('abzBoxRefresh');
  assert.equal(calls.at(-1).method, 'GET');
  assert.equal(elements.abzBoxBtn.disabled, false);
});
