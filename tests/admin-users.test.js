const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { webcrypto } = require('node:crypto');
const vm = require('node:vm');

function fixture() {
  const rows = new Map();
  const reads = [];
  const writes = [];
  const context = vm.createContext({
    TextEncoder, TextDecoder, btoa, atob, crypto: webcrypto,
    document: { getElementById: () => null },
    state: { name: 'Admin' }, admin: true, direct: true,
    nlUsesDirectFirebase: () => context.direct,
    MODULE_ABBR: { Finanzen: 'FIN' }, getModuleAbbr: () => 'FIN',
    RANKS_FEMALE: [{ xp: 0, name: 'Start' }, { xp: 20, name: 'Aufstieg' }],
    _db: {
      ref(path) {
        return {
          async once() {
            reads.push(path);
            return { val: () => rows.get(path) ?? null };
          },
          async transaction(update) {
            const value = update(rows.get(path) ?? null);
            if (value === undefined) return { committed: false };
            rows.set(path, value);
            writes.push(path);
            return { committed: true, snapshot: { val: () => value } };
          }
        };
      }
    }
  });
  context.window = context;
  const run = (script) => vm.runInContext(script, context);
  for (const file of ['security', 'firebase-api', 'firebase-pin', 'admin-reports', 'leaderboard']) {
    run(readFileSync(`js/${file}.js`, 'utf8'));
  }
  context.NLSecurity.isAdmin = () => context.admin;
  return { context, run, rows, reads, writes };
}

test('direct edit updates only an existing exact-name board row, preserving dates and wallet', async () => {
  const { context, run, rows, writes } = fixture();
  const path = 'leaderboard/A_B';
  const original = { name: 'A.B', xp: 5, totalXP: 110, kohle: 3, updated: Date.parse('2026-03-19T13:22Z'), avatar: { seed: 'known' } };
  rows.set(path, original);
  await assert.rejects(run("firebaseEditBoardUser({name: 'A_B', module: 'Finanzen'})"), { code: 'NO_BOARD' });
  assert.equal(writes.length, 0);

  await run("firebaseEditBoardUser({name: 'A.B', module: 'Finanzen'})");
  await run("firebaseEditBoardUser({name: 'A.B', xpDelta: 20})");
  const { adminEdits, ...updated } = rows.get(path);
  assert.deepEqual(updated, { ...original, moduleFull: 'Finanzen', module: 'FIN', xp: 25, totalXP: 130, rank: 'Aufstieg' });
  assert.deepEqual({ ...adminEdits }, { revision: 2, xp: 20, totalXP: 20, moduleRevision: 1, module: 'Finanzen' });
  await run("firebaseEditBoardUser({name: 'A.B', xpDelta: -50})");
  assert.deepEqual([rows.get(path).xp, rows.get(path).totalXP], [0, 80]);

  context.state.adminPreview = true;
  await assert.rejects(run("firebaseEditBoardUser({name: 'A.B', xpDelta: 20})"), { code: 'ADMIN' });
  context.state.adminPreview = false;
  rows.delete(path);
  await assert.rejects(run("firebaseEditBoardUser({name: 'A.B', xpDelta: 20})"), { code: 'NO_BOARD' });
  assert.equal(rows.has(path), false);
  assert.equal(writes.length, 3);
});

test('a later browser upload preserves admin corrections and awards them only once per profile', async () => {
  const { context, run, rows } = fixture();
  const path = 'leaderboard/Anna';
  rows.set(path, { name: 'Anna', xp: 30, totalXP: 30 });
  await run("firebaseEditBoardUser({name: 'Anna', xpDelta: 20})");
  await run("firebaseEditBoardUser({name: 'Anna', module: 'Finanzen'})");
  context.player = { name: 'Anna', xp: 35, totalXP: 35, lbConsent: true };
  assert.equal(await run('firebaseUploadScore(player)'), true);
  assert.equal(rows.get(path).xp, 55);
  assert.equal(context.player.module, 'Finanzen');
  assert.equal(await run('firebaseUploadScore(player)'), true);
  assert.equal(rows.get(path).xp, 55);
  rows.delete(path); // Ended and later renewed leaderboard participation.
  assert.equal(await run('firebaseUploadScore(player)'), true);
  await run("firebaseEditBoardUser({name: 'Anna', xpDelta: -10})");
  assert.equal(await run('firebaseUploadScore(player)'), true);
  assert.equal(context.player.xp, 45);
});

test('direct PIN replacement requires the current PIN and preserves the encrypted profile', async () => {
  const { context, run, rows, writes } = fixture();
  const profile = { name: 'Anna', module: 'Finanzen', xp: 110, kah: { kept: true }, createdAt: 1_779_991_000_000 };
  context.profile = profile;
  await run("nlWriteBrowserAccount(profile, '1234')");
  const path = 'browserAccounts/' + context.NLSecurity.sha256('Anna');
  const original = rows.get(path);
  await assert.rejects(run("firebaseReplaceDirectUserPin('Anna', '4321', '5678')"), { code: 'PIN_WRONG' });
  assert.equal(rows.get(path), original);
  await assert.rejects(run("firebaseReplaceDirectUserPin('Ben', '1234', '5678')"), { code: 'NO_ACCOUNT' });
  await run("firebaseReplaceDirectUserPin('Anna', '1234', '5678')");
  await assert.rejects(run("nlReadDirectPinProfile('Anna', '1234')"), { code: 'PIN_WRONG' });
  assert.deepEqual(JSON.parse(JSON.stringify(await run("nlReadDirectPinProfile('Anna', '5678')"))), profile);
  assert.equal(writes.length, 2);
});

test('registration is separate from known activity, with Berlin minute precision and no fictional history', () => {
  const { context, run } = fixture();
  context.updated = Date.parse('2026-01-03T22:04:59Z');
  context.created = Date.parse('2025-12-01T10:27Z');
  const result = run("adminUserDates({ updated, firstOpenTs: created, firstLogin: 1e12 })");
  assert.equal(result.registeredAt, null);
  assert.equal(result.lastActiveAt, context.updated);
  assert.equal(run("adminUserDateLabel(adminUserDates({ updated }, { createdAt: created }).registeredAt)"), '01.12.2025, 11:27');
  assert.equal(run('adminUserDateLabel(updated)'), '03.01.2026, 23:04');
  assert.equal(run('adminUserDates({ firstLogin: created, isTestUser: true }).registeredAt'), null);
});

test('admin profile merges known legacy and analytics metrics without inventing a Kohle balance', async () => {
  const { context, run, rows, reads } = fixture();
  rows.set('leaderboard/Anna', { name: 'Anna', xp: 120, totalXP: 120, _admin: { dailyCount: 2, introCompleted: false } });
  rows.set('stats/' + context.NLSecurity.sha256('Anna').slice(0, 32), {
    base: { kohle: 5, spent: 4 }, days: { '2026-03-19': { kohle: 8, spent: 0 } }
  });
  context.firebaseGetDirectAdminAccountActivity = async () => null;
  context.firebaseGetProfileUnlocks = async () => ({ badges: ['Ein Abzeichen'] });
  context.kioskAdminApi = () => assert.fail('Direct mode must not call the account server');
  const data = await run("loadAdminProfileData({ name: 'Anna' })");
  assert.equal(data.incomplete, false);
  assert.equal(data.entry.kohle, undefined);
  assert.equal(data.entry.earnedKohle, 13);
  assert.equal(data.entry.spentKohle, 4);
  context.details = data;
  const html = run('lbAdminContent(details.entry, details.history)');
  assert.match(html, /<dt>Kohle<\/dt><dd>–<\/dd>/);
  assert.match(html, /<dt>Daily gesamt<\/dt><dd>2<\/dd>/);
  assert.match(html, /<dt>Intro abgeschlossen<\/dt><dd>Nein<\/dd>/);
  assert.match(html, /Ein Abzeichen/);
  assert.match(run("lbAdminContent(adminProfileData({name: 'Anna', kohle: 0}))"), /<dt>Kohle<\/dt><dd>0<\/dd>/);
  context.state.adminPreview = true;
  assert.equal(await run("loadAdminProfileData({ name: 'Anna' })"), null);
  assert.equal(reads.length, 2);
});

test('user management opens the shared profile and renders separate sortable date columns', async () => {
  const { context, run } = fixture();
  const list = {};
  context.document = {
    addEventListener() {},
    getElementById: (id) => id === 'userMgmtList' ? list : null
  };
  run(readFileSync('js/app.js', 'utf8'));
  const seen = [];
  context.openLeaderboardProfile = (entry) => seen.push(entry.name);
  run(`_umUsersCache = [
    { name: 'Anna', xp: 100, updated: Date.parse('2026-03-19T13:22Z'), firstOpenTs: Date.parse('2026-03-18T12:09Z') },
    { name: 'Ben', xp: 10, createdAt: Date.parse('2026-03-02T18:24Z') }
  ]; _renderUserMgmtTable();`);
  assert.match(list.innerHTML, /Zuletzt aktiv.*[\s\S]*Erstanmeldung/);
  assert.match(list.innerHTML, /19\.03\.2026, 14:22[\s\S]*Unbekannt/);
  assert.match(list.innerHTML, /02\.03\.2026, 19:24/);
  assert.doesNotMatch(list.innerHTML, /18\.03\.2026/);
  await run("umOpenUserDetail('Anna')");
  context.kioskAdminApi = () => assert.fail('Direct mode must not contact the account server');
  context.firebaseEditBoardUser = ({ name, xpDelta }) => { assert.equal(xpDelta, 10); return name; };
  assert.equal(await run("adminUserRequest({ name: 'Anna', xpDelta: 10 })"), 'Anna');
  run('state.adminPreview = true');
  await run("umOpenUserDetail('Ben')");
  assert.deepEqual(seen, ['Anna']);
});
