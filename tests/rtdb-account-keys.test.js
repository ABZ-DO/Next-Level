const test = require('node:test');
const assert = require('node:assert/strict');
const { rtdbStore } = require('../server/rtdb-store');

function fakeDatabase(records) {
  const ref = (path = '') => ({
    child: (key) => ref(path ? `${path}/${key}` : key),
    get: async () => ({ val: () => path === 'accounts'
      ? Object.fromEntries([...records].map(([key, value]) => [key.slice('accounts/'.length), value]))
      : records.get(path) || null }),
    set: async (value) => records.set(path, value),
    remove: async () => records.delete(path)
  });
  return { ref };
}

test('Firebase SDK keeps preexisting REST account names and updates their original data', async () => {
  const records = new Map([
    ['accounts/Lea Müller', { name: 'Lea Müller', kohle: 17 }],
    ['accounts/Mia%20Meier', { name: 'Mia Meier', kohle: 29 }]
  ]);
  const store = rtdbStore(fakeDatabase(records));
  assert.equal((await store.get('Lea Müller')).kohle, 17);
  assert.equal((await store.get('Mia Meier')).kohle, 29);
  assert.equal(await store.resolveAccountKey('Mia Meier'), 'Mia%20Meier');
  await store.put('Mia Meier', { name: 'Mia Meier', kohle: 32 });
  assert.equal(records.has('accounts/Mia Meier'), false);
  assert.equal(records.get('accounts/Mia%20Meier').kohle, 32);
  assert.equal(await store.get('Mia%20Meier'), null);
});
