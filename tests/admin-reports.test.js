const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

function loadScript(file, globals = {}) {
  const context = vm.createContext(globals);
  context.window = context;
  const run = (script) => vm.runInContext(script, context);
  run(readFileSync(join(__dirname, '../js', file), 'utf8'));
  return run;
}

test('timeline pages keep timestamp ties and obey the selected date range', async () => {
  const entries = [
    { key: 'a', ts: 9 }, { key: 'b', ts: 10 }, { key: 'c', ts: 10 },
    { key: 'd', ts: 10 }, { key: 'e', ts: 11 }, { key: 'f', ts: 12 }
  ];
  const run = loadScript('firebase-api.js', {
    NLSecurity: { isSuper: () => true, sanitizeTimelineItem: (row) => row },
    _db: {
      ref(path) {
        assert.equal(path, 'timeline');
        let rows = entries;
        const query = {
          orderByChild(key) { assert.equal(key, 'ts'); return query; },
          startAt(ts) { rows = rows.filter((row) => row.ts >= ts); return query; },
          endAt(ts, key) {
            rows = rows.filter((row) => row.ts < ts || (row.ts === ts && (!key || row.key <= key)));
            return query;
          },
          limitToLast(limit) { rows = rows.slice(-limit); return query; },
          async once() {
            return { forEach: (callback) => rows.forEach((row) => callback({ key: row.key, val: () => row })) };
          }
        };
        return query;
      }
    }
  });
  const plain = (value) => JSON.parse(JSON.stringify(value));
  const first = await run('firebaseGetTimeline({ limit: 2, from: 10, to: 11 })');
  assert.deepEqual(plain(first.items.map((row) => row.key)), ['e', 'd']);
  assert.deepEqual(plain(first.cursor), { key: 'd', ts: 10 });
  const older = await run('firebaseGetTimeline({ limit: 2, from: 10, to: 11, cursor: { key: "d", ts: 10 } })');
  assert.deepEqual(plain(older.items.map((row) => row.key)), ['c', 'b']);
  assert.equal(older.cursor, null);
});

test('timeline text, nickname, type and XP filters combine', () => {
  const run = loadScript('admin-reports.js');
  const result = run(`
    tlFilterEntries([
      {name:'Anna', title:'Daily gewonnen', type:'challenge', xp:20},
      {name:'Anna', title:'Daily offen', type:'challenge', xp:0},
      {name:'Ben', title:'Daily gewonnen', type:'challenge', xp:20},
      {name:'Anna', title:'Daily abgeschlossen', type:'challenge', xp:20}
    ], {text:'daily', name:'anna', type:'challenge', xp:'earned', order:'oldest'}).map(row=>row.title).join(',')
  `);
  assert.equal(result, 'Daily abgeschlossen,Daily gewonnen');
});

test('survey percentages exclude unanswered options and count older “Etwas anderes” responses', () => {
  const run = loadScript('admin-reports.js');
  const result = run(`
    surveyDistribution([
      {answers:{q4:'❓ Etwas anderes (bitte ausführen)'}},
      {answers:{q4:'Challenges'}},
      {answers:{q4:'❓ Etwas anderes'}},
      {answers:{}}
    ], {id:'q4', type:'radio', options:['Challenges','❓ Etwas anderes']})
  `);
  assert.equal(result.count, 3);
  assert.equal(result.options[1].count, 2);
  assert.equal(result.average, null);
});
