const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { isDeepStrictEqual } = require('node:util');
const vm = require('node:vm');

const source = readFileSync(require.resolve('../js/firebase-api.js'), 'utf8');
const date = '2026-10-25';
const now = Date.parse(date + 'T22:59:30Z');
const dayPath = 'abzbox/' + date;
const denied = () => Object.assign(new Error('Permission denied'), { code: 'PERMISSION_DENIED' });
const snapshot = (value) => ({
  val: () => structuredClone(value),
  forEach: (callback) => {
    for (const child of Object.values(value || {})) callback(snapshot(child));
  }
});

function fixture({ leaderboard = {}, day, direct = true, cold = false } = {}) {
  const rows = new Map(Object.entries(day ? { [date]: structuredClone(day) } : {}));
  const deny = new Set();
  const reads = [];
  const transactions = [];
  const writes = [];
  let time = now;
  const document = { visibilityState: 'visible' };
  const read = (path) => {
    if (path === 'leaderboard') return leaderboard;
    const [root, dateKey, branch, key] = path.split('/');
    assert.equal(root, 'abzbox', `unexpected Firebase path: ${path}`);
    return branch ? rows.get(dateKey)?.[branch]?.[key] ?? null : rows.get(dateKey) ?? null;
  };
  const db = {
    ref(path) {
      return {
        async once(event) {
          assert.equal(event, 'value');
          reads.push(path);
          if (deny.has(path)) throw denied();
          return snapshot(read(path));
        },
        async transaction(update, completion, applyLocally) {
          assert.equal(completion, undefined);
          assert.equal(applyLocally, false);
          transactions.push(path);
          if (deny.has(path)) throw denied();
          let previous = structuredClone(cold && path === dayPath ? null : read(path));
          // Model an optimistic RTDB retry when another caller updates the day.
          for (;;) {
            const next = structuredClone(update(previous));
            if (next === undefined) return { committed: false, snapshot: snapshot(previous) };
            await Promise.resolve();
            const latest = read(path);
            if (!isDeepStrictEqual(previous, latest)) {
              previous = structuredClone(latest);
              continue;
            }
            if (!isDeepStrictEqual(previous, next)) {
              const [, dateKey, branch, key] = path.split('/');
              if (branch) {
                assert.equal(branch, 'presence');
                const day = rows.get(dateKey) || {};
                day.presence = { ...day.presence, [key]: next };
                rows.set(dateKey, day);
              } else rows.set(dateKey, next);
              writes.push(path);
            }
            return { committed: true, snapshot: snapshot(next) };
          }
        }
      };
    }
  };
  const context = {
    window: {},
    document,
    _db: db,
    Date: { now: () => time },
    nlUsesDirectFirebase: () => direct,
    nlSyncFirebaseSession: () => assert.fail('Direct ABZ should not open an account session'),
    kioskApi: () => assert.fail('Direct ABZ should not call the account API')
  };
  vm.runInNewContext(source, context);
  return {
    reads, transactions, writes, deny, document, read,
    tick: (ms) => { time += ms; },
    async request(name, method = 'GET', day = date) {
      return structuredClone(await context.window.firebaseDirectAbzBox(name, day, method));
    }
  };
}

test('direct GET reads legacy status and merges Berlin-day board and ABZ-only presence', async () => {
  const client = fixture({
    leaderboard: {
      Eva_Test: { name: 'Eva.Test', updated: now },
      Bert: { name: 'Bert', updated: Date.parse('2026-10-24T22:00:00Z') },
      old: { name: 'Old', updated: Date.parse('2026-10-24T21:59:59Z') },
      future: { name: 'Future', updated: Date.parse('2026-10-25T23:00:00Z') }
    },
    day: {
      senders: { Eva_Test: { name: 'Eva.Test', ts: now, recipients: 5 } },
      gifts: { Eva_Test: 2 },
      presence: { NoBoard: 'NoBoard', Bert: 'Bert', other: 'WrongKey' }
    }
  });
  assert.deepEqual(await client.request('Eva.Test'), {
    date, sentToday: true, sent: false, gifts: 2, activeNames: ['Bert', 'NoBoard'], count: 5
  });
  assert.deepEqual(client.reads, ['leaderboard', dayPath]);
  assert.deepEqual(client.transactions, []);
});

test('only visible status calls publish one day-scoped nickname marker', async () => {
  const client = fixture();
  client.document.visibilityState = 'hidden';
  await client.request('Eva.Test');
  assert.deepEqual(client.transactions, []);

  client.document.visibilityState = 'visible';
  await client.request('Eva.Test');
  await client.request('Eva.Test');
  assert.deepEqual(client.transactions, [dayPath + '/presence/Eva_Test']);
  assert.deepEqual(client.read(dayPath), { presence: { Eva_Test: 'Eva.Test' } });

  client.tick(30_000);
  await assert.rejects(client.request('Eva.Test'), /ABZ_DATE/);
  assert.deepEqual(await client.request('Eva.Test', 'GET', '2026-10-26'), {
    date: '2026-10-26', sentToday: false, sent: false, gifts: 0, activeNames: [], count: 0
  });
  assert.deepEqual(client.read('abzbox/2026-10-26'), { presence: { Eva_Test: 'Eva.Test' } });
});

test('parallel sends have one winner per legacy key and preserve all previous gift data', async () => {
  const legacy = { name: 'Other', recipients: 4, ts: now - 60_000 };
  const client = fixture({
    leaderboard: {
      Eva_Test: { name: 'Eva.Test', updated: now },
      Bert: { name: 'Bert', updated: now }
    },
    day: {
      legacyField: true,
      presence: { Eva_Test: 'Eva/Test', NoBoard: 'NoBoard' },
      gifts: { Eva_Test: 1, Bert: 2, Other: 3 },
      senders: { Other: legacy }
    }
  });
  const [send, duplicate] = await Promise.all([
    client.request('Eva.Test', 'POST'), client.request('Eva.Test', 'POST')
  ]);
  assert.deepEqual(send, {
    date, sentToday: true, sent: true, gifts: 1, activeNames: ['Bert', 'NoBoard'], count: 2
  });
  assert.deepEqual(duplicate, { ...send, sent: false });
  assert.deepEqual(await client.request('Eva/Test', 'POST'), duplicate);
  assert.deepEqual(client.transactions, [dayPath, dayPath, dayPath]);
  assert.deepEqual(client.writes, [dayPath]);
  assert.deepEqual(client.read(dayPath), {
    legacyField: true,
    presence: { Eva_Test: 'Eva/Test', NoBoard: 'NoBoard' },
    gifts: { Eva_Test: 1, Bert: 3, Other: 3, NoBoard: 1 },
    senders: { Other: legacy, Eva_Test: { name: 'Eva.Test', ts: now, recipients: 2 } }
  });
});

test('concurrent sends from different players both increment a shared recipient', async () => {
  const client = fixture({ day: { presence: { Eva: 'Eva', Bert: 'Bert', Taylor: 'Taylor' } } });
  const [eva, bert] = await Promise.all([
    client.request('Eva', 'POST'), client.request('Bert', 'POST')
  ]);
  assert.deepEqual([eva.sent, eva.count, bert.sent, bert.count], [true, 2, true, 2]);
  assert.deepEqual(client.transactions, [dayPath, dayPath]);
  assert.deepEqual(client.read(dayPath).gifts, { Bert: 1, Taylor: 2, Eva: 1 });
});

test('an empty send is not consumed and a cold transaction discovers newer presence', async () => {
  const client = fixture({ cold: true });
  const empty = await client.request('Eva', 'POST');
  assert.deepEqual(empty, { date, sentToday: false, sent: false, gifts: 0, activeNames: [], count: 0 });
  assert.deepEqual(client.writes, []);

  await client.request('Bert');
  assert.deepEqual(await client.request('Eva', 'POST'), {
    date, sentToday: true, sent: true, gifts: 0, activeNames: ['Bert'], count: 1
  });
  assert.deepEqual(client.read(dayPath).gifts, { Bert: 1 });
});

test('optional access failures are isolated; denied day access and invalid calls fail closed', async () => {
  const client = fixture({ day: { presence: { Bert: 'Bert' } } });
  client.deny.add('leaderboard');
  client.deny.add(dayPath + '/presence/Eva');
  assert.deepEqual((await client.request('Eva')).activeNames, ['Bert']);
  assert.equal((await client.request('Eva', 'POST')).sent, true);

  client.deny.add(dayPath);
  await assert.rejects(client.request('Eva'), { code: 'PERMISSION_DENIED' });
  await assert.rejects(client.request('Eva', 'POST'), { code: 'PERMISSION_DENIED' });

  const accountMode = fixture({ direct: false });
  await assert.rejects(accountMode.request('Eva', 'POST'), /ABZ_MODE/);
  const staticMode = fixture();
  await assert.rejects(staticMode.request('Eva', 'PUT'), /ABZ_METHOD/);
  await assert.rejects(staticMode.request('Eva', 'POST', '../accounts'), /ABZ_DATE/);
  await assert.rejects(staticMode.request(' ', 'GET'), /ABZ_NAME/);
  for (const { reads, transactions, writes } of [accountMode, staticMode]) {
    assert.deepEqual([...reads, ...transactions, ...writes], []);
  }
});
