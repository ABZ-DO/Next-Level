const http = require('http');
const assert = require('assert');
const { createApp } = require('../server/http');
const { createKioskService } = require('../server/kiosk-service');
const { discountIsActive, finalPrice } = require('../server/kiosk-service');

function memoryStore() {
  const data = new Map();
  return {
    async get(name) {
      return data.has(name) ? JSON.parse(JSON.stringify(data.get(name))) : null;
    },
    async put(name, account) {
      data.set(name, JSON.parse(JSON.stringify(account)));
    },
    async remove(name) {
      data.delete(name);
    }
  };
}

function start(store) {
  const app = createApp({ store, adminToken: 'admin-test-token', now: () => 1_700_000_000_000 });
  const server = http.createServer(app.handle);
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function call(port, method, path, { cookie, body, admin, desk } = {}) {
  const response = await fetch('http://127.0.0.1:' + port + path, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-nl-request': '1',
      ...(cookie ? { cookie } : {}),
      ...(admin ? { 'x-kiosk-admin': 'admin-test-token' } : {}),
      ...(desk ? { 'x-nl-admin': '1' } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const setCookie = response.headers.get('set-cookie') || '';
  const token = (setCookie.match(/nl_session=([a-f0-9]{48})/) || [])[1] || '';
  return { status: response.status, body: await response.json(), cookie: token ? 'nl_session=' + token : cookie || '' };
}

(async () => {
  assert.strictEqual(finalPrice(250, 20), 200);
  assert.strictEqual(finalPrice(100, 100), 0);
  assert.strictEqual(discountIsActive({ permanent: true }, 10), true);
  assert.strictEqual(discountIsActive({ startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2026-01-02T00:00:00.000Z' }, Date.parse('2026-01-01T00:00:00.000Z')), true);
  assert.strictEqual(discountIsActive({ startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2026-01-02T00:00:00.000Z' }, Date.parse('2026-01-02T00:00:00.000Z')), false);
  assert.strictEqual(discountIsActive({ startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2026-01-02T00:00:00.000Z' }, Date.parse('2025-12-31T23:59:59.999Z')), false);

  const migrateStore = memoryStore();
  const migrate = createKioskService(migrateStore, { now: () => 10 });
  await migrate.open('Alt', { seedKohle: 20, xp: 0, prestige: 0 });
  const old = await migrateStore.get('Alt');
  old.avatar = {
    schemaVersion: 1,
    skinColor: 'skin-natural-05',
    hairStyle: 'hair-curls',
    hairColor: 'hair-red',
    eyeColor: 'eyes-blue',
    expression: 'expr-friendly',
    beardStyle: 'beard-none',
    beardColor: 'beard-black',
    headwearStyle: 'headwear-hijab',
    headwearColor: 'headwear-color-black',
    topStyle: 'top-hoodie',
    clothes: 'top-tee',
    glasses: 'glasses-basic',
    earrings: 'earrings-hoops',
    backgroundColor: 'bg-sage'
  };
  old.xp = 1860;
  old.owned = { 'earrings-hoops': { acquiredAt: 1, purchaseId: 'old' }, 'skin-blue': { acquiredAt: 1, purchaseId: 'blue' } };
  await migrateStore.put('Alt', old);
  const migrated = await migrate.open('Alt', { seedKohle: 0, xp: 0, prestige: 0 });
  assert.strictEqual(migrated.avatar.style, 'avataaars');
  assert.strictEqual(migrated.avatar.skinColor, 'skin-natural-05');
  assert.strictEqual(migrated.avatar.hairStyle, 'hair-curls');
  assert.strictEqual(migrated.avatar.eyes, 'eyes-happy');
  assert.strictEqual(migrated.avatar.headwearStyle, 'headwear-hijab');
  assert.strictEqual(migrated.avatar.clothes, 'top-hoodie');
  assert.strictEqual(migrated.kohle, 20);
  assert.ok(migrated.ownedIds.includes('earrings-hoops'));
  assert.ok(migrated.ownedIds.includes('skin-blue'));
  let forgedCode = '';
  try {
    await migrate.saveAvatar('Alt', {
      expectedVersion: migrated.avatarVersion,
      avatar: { ...migrated.avatar, skinColor: 'skin-nope' }
    });
  } catch (error) {
    forgedCode = error.code;
  }
  assert.strictEqual(forgedCode, 'SLOT');
  const store = memoryStore();
  const { server, port } = await start(store);
  try {
    const locked = await call(port, 'POST', '/api/session', {
      body: { name: 'Ada', seedKohle: 500, xp: 1240, prestige: 0 }
    });
    assert.strictEqual(locked.status, 200);
    assert.strictEqual(locked.body.kioskUnlockedAt, null);
    assert.strictEqual(locked.body.avatar.skinColor, 'skin-natural-03');
    const denied = await call(port, 'PUT', '/api/me/avatar', {
      cookie: locked.cookie,
      body: { expectedVersion: 1, avatar: { ...locked.body.avatar, skinColor: 'skin-blue' } }
    });
    assert.strictEqual(denied.status, 403);

    const ada = await call(port, 'POST', '/api/session', {
      body: { name: 'Ada', seedKohle: 999999, xp: 1860, prestige: 0 }
    });
    assert.strictEqual(ada.body.kohle, 500, 'Kohle darf beim zweiten Öffnen nicht neu gesetzt werden');
    assert.ok(ada.body.kioskUnlockedAt);
    assert.strictEqual(ada.body.showUnlockPopup, true);
    const ack = await call(port, 'POST', '/api/me/kiosk-unlock/acknowledge', { cookie: ada.cookie });
    assert.strictEqual(ack.body.showUnlockPopup, false);
    const again = await call(port, 'GET', '/api/me/kiosk', { cookie: ada.cookie });
    assert.strictEqual(again.body.showUnlockPopup, false);

    const otherBrowser = await call(port, 'POST', '/api/session', { body: { name: 'Ada', seedKohle: 1, xp: 0, prestige: 0 } });
    assert.strictEqual(otherBrowser.body.avatar.skinColor, 'skin-natural-03');
    assert.strictEqual(otherBrowser.body.kohle, 500);
    assert.strictEqual(otherBrowser.body.kioskUnlockAcknowledgedAt, ack.body.kioskUnlockAcknowledgedAt);

    const draft = { ...ada.body.avatar, skinColor: 'skin-blue' };
    const rejected = await call(port, 'PUT', '/api/me/avatar', {
      cookie: ada.cookie,
      body: { expectedVersion: ada.body.avatarVersion, avatar: draft }
    });
    assert.strictEqual(rejected.status, 403);
    const still = await call(port, 'GET', '/api/me/kiosk', { cookie: ada.cookie });
    assert.strictEqual(still.body.avatar.skinColor, 'skin-natural-03');

    const bea = await call(port, 'POST', '/api/session', {
      body: { name: 'Bea', seedKohle: 10, xp: 1860, prestige: 0 }
    });
    const poor = await call(port, 'POST', '/api/kiosk/purchases', {
      cookie: bea.cookie,
      body: { cosmeticId: 'top-hoodie', expectedPrice: 250, catalogVersion: 1, idempotencyKey: 'buy-hoodie-01' }
    });
    assert.strictEqual(poor.status, 402);
    assert.strictEqual((await call(port, 'GET', '/api/me/kiosk', { cookie: bea.cookie })).body.kohle, 10);

    const bought = await call(port, 'POST', '/api/kiosk/purchases', {
      cookie: ada.cookie,
      body: { cosmeticId: 'skin-blue', expectedPrice: 120, catalogVersion: 1, idempotencyKey: 'buy-blue-001' }
    });
    assert.strictEqual(bought.status, 200);
    assert.strictEqual(bought.body.account.kohle, 380);
    const replay = await call(port, 'POST', '/api/kiosk/purchases', {
      cookie: ada.cookie,
      body: { cosmeticId: 'skin-blue', expectedPrice: 120, catalogVersion: 1, idempotencyKey: 'buy-blue-001' }
    });
    assert.strictEqual(replay.body.account.kohle, 380);
    const mismatch = await call(port, 'POST', '/api/kiosk/purchases', {
      cookie: ada.cookie,
      body: { cosmeticId: 'skin-green', expectedPrice: 120, catalogVersion: 1, idempotencyKey: 'buy-blue-001' }
    });
    assert.strictEqual(mismatch.status, 409);

    const changed = await call(port, 'POST', '/api/kiosk/purchases', {
      cookie: ada.cookie,
      body: { cosmeticId: 'top-hoodie', expectedPrice: 1, catalogVersion: 1, idempotencyKey: 'buy-hoodie-price' }
    });
    assert.strictEqual(changed.body.code, 'PRICE_CHANGED');

    const saved = await call(port, 'PUT', '/api/me/avatar', {
      cookie: ada.cookie,
      body: { expectedVersion: 1, avatar: { ...ada.body.avatar, skinColor: 'skin-blue' } }
    });
    assert.strictEqual(saved.status, 200);
    assert.strictEqual(saved.body.avatar.skinColor, 'skin-blue');
    const stale = await call(port, 'PUT', '/api/me/avatar', {
      cookie: otherBrowser.cookie,
      body: { expectedVersion: 1, avatar: { ...ada.body.avatar, skinColor: 'skin-natural-01' } }
    });
    assert.strictEqual(stale.status, 409);

    const grace = await call(port, 'POST', '/api/session', { body: { name: 'Grace', seedKohle: 40, xp: 0, prestige: 1 } });
    assert.ok(grace.body.kioskUnlockedAt);
    assert.strictEqual(grace.body.avatar.skinColor, 'skin-natural-03');
    assert.notStrictEqual(grace.cookie, ada.cookie);
    const graceRead = await call(port, 'GET', '/api/me/kiosk', { cookie: grace.cookie });
    assert.strictEqual(graceRead.body.kohle, 40);
    const adaAfter = await call(port, 'GET', '/api/me/kiosk', { cookie: ada.cookie });
    assert.strictEqual(adaAfter.body.avatar.skinColor, 'skin-blue');
    assert.strictEqual(adaAfter.body.kohle, 380);

    const ended = await call(port, 'POST', '/api/session/end', { cookie: ada.cookie });
    assert.strictEqual(ended.status, 200);
    const afterEnd = await call(port, 'GET', '/api/me/kiosk', { cookie: ada.cookie });
    assert.strictEqual(afterEnd.status, 401);
    const returned = await call(port, 'POST', '/api/session', { body: { name: 'Ada', seedKohle: 0, xp: 0, prestige: 0 } });
    assert.strictEqual(returned.body.avatar.skinColor, 'skin-blue');
    assert.strictEqual(returned.body.kohle, 380);

    const spoof = await call(port, 'PUT', '/api/me/avatar', {
      cookie: grace.cookie,
      body: { name: 'Ada', expectedVersion: 1, avatar: grace.body.avatar }
    });
    assert.notStrictEqual(spoof.body.avatar && spoof.body.avatar.skinColor, 'skin-blue');

    const core = await call(port, 'PUT', '/api/admin/cosmetics/skin-natural-01/discount', {
      cookie: returned.cookie,
      admin: true,
      body: { permanent: true, percent: 50 }
    });
    assert.strictEqual(core.status, 403);
    const noAdmin = await call(port, 'PUT', '/api/admin/cosmetics/skin-blue/discount', {
      cookie: returned.cookie,
      body: { permanent: true, percent: 50 }
    });
    assert.strictEqual(noAdmin.status, 403);

    const created = await call(port, 'POST', '/api/session', {
      body: { name: 'Pin User', pin: '1234', seedKohle: 15, xp: 0, prestige: 0 }
    });
    assert.strictEqual(created.status, 200);
    assert.strictEqual(created.body.pinHash, undefined);
    assert.strictEqual(created.body.pinSet, true);
    const missingPin = await call(port, 'POST', '/api/session', { body: { name: 'Pin User', seedKohle: 999 } });
    assert.strictEqual(missingPin.status, 401);
    assert.strictEqual(missingPin.body.code, 'PIN_REQUIRED');
    assert.strictEqual(missingPin.cookie, '');
    const wrongPin = await call(port, 'POST', '/api/session', { body: { name: 'Pin User', pin: '0000' } });
    assert.strictEqual(wrongPin.status, 401);
    assert.strictEqual(wrongPin.body.code, 'PIN_WRONG');
    const rightPin = await call(port, 'POST', '/api/session', { body: { name: 'Pin User', pin: '1234', seedKohle: 999 } });
    assert.strictEqual(rightPin.status, 200);
    assert.strictEqual(rightPin.body.kohle, 15);
    const changeDenied = await call(port, 'POST', '/api/me/pin', {
      cookie: rightPin.cookie,
      body: { pin: '5678' }
    });
    assert.strictEqual(changeDenied.status, 401);
    const pinChanged = await call(port, 'POST', '/api/me/pin', {
      cookie: rightPin.cookie,
      body: { pin: '5678', oldPin: '1234' }
    });
    assert.strictEqual(pinChanged.status, 200);
    const withNew = await call(port, 'POST', '/api/session', { body: { name: 'Pin User', pin: '5678' } });
    assert.strictEqual(withNew.status, 200);

    const openName = await call(port, 'POST', '/api/session', {
      body: { name: 'Offen', seedKohle: 8, xp: 0, prestige: 0 }
    });
    assert.strictEqual(openName.status, 200);
    const stillOpen = await call(port, 'POST', '/api/session', {
      body: { name: 'Offen', pin: '9999', seedKohle: 1000 }
    });
    assert.strictEqual(stillOpen.status, 200);
    assert.strictEqual(stillOpen.body.pinSet, false);
    assert.strictEqual(stillOpen.body.kohle, 8);
    const badFormat = await call(port, 'POST', '/api/session', { body: { name: 'Neu Mit Pin', pin: '12' } });
    assert.strictEqual(badFormat.status, 400);
    assert.strictEqual(badFormat.body.code, 'PIN_FORMAT');

    const lookup = await call(port, 'POST', '/api/session/lookup', { body: { name: 'Karim Abu-Samra' } });
    assert.strictEqual(lookup.body.exists, false);
    await call(port, 'POST', '/api/session', { body: { name: 'Karim Abu-Samra', seedKohle: 0, xp: 0, prestige: 0 } });
    const taken = await call(port, 'POST', '/api/session/lookup', { body: { name: 'Karim Abu-Samra' } });
    assert.strictEqual(taken.body.exists, true);
    assert.strictEqual(taken.body.pinSet, false);
    const suggestion = await call(port, 'POST', '/api/session/suggest', { body: { name: 'Karim Abu-Samra' } });
    assert.strictEqual(suggestion.body.suggestion, 'kaabu001');

    const ranked = await call(port, 'POST', '/api/session', {
      body: { name: 'Rang', seedKohle: 0, xp: 1240, prestige: 0 }
    });
    assert.strictEqual(ranked.body.kioskUnlockedAt, null);
    const progressed = await call(port, 'POST', '/api/me/progress', {
      cookie: ranked.cookie,
      body: { xp: 1860, prestige: 0 }
    });
    assert.strictEqual(progressed.status, 200);
    assert.ok(progressed.body.kioskUnlockedAt);
    assert.strictEqual(progressed.body.xp, 1860);
    const managed = await call(port, 'POST', '/api/admin/users', {
      desk: true,
      body: { name: 'Rang', xpDelta: -100, module: 'Digital', resetPin: true, makeCode: true, codeXp: 40 }
    });
    assert.strictEqual(managed.status, 200);
    assert.strictEqual(managed.body.xp, 1760);
    assert.strictEqual(managed.body.module, 'Digital');
    assert.match(managed.body.pin, /^\d{4}$/);
    assert.match(managed.body.code, /^NL[A-F0-9]{8}$/);
    const nameTaken = await call(port, 'POST', '/api/admin/users', {
      desk: true,
      body: { name: 'Rang', nextName: 'Pin User' }
    });
    assert.strictEqual(nameTaken.status, 409);
    const redeemed = await call(port, 'POST', '/api/me/personal-code', {
      cookie: ranked.cookie,
      body: { code: managed.body.code }
    });
    assert.strictEqual(redeemed.status, 200);
    assert.strictEqual(redeemed.body.granted, 40);
    assert.strictEqual(redeemed.body.xp, 1800);
    const removed = await call(port, 'POST', '/api/me/account/delete', { cookie: ranked.cookie });
    assert.strictEqual(removed.status, 200);
    const gone = await call(port, 'POST', '/api/session/lookup', { body: { name: 'Rang' } });
    assert.strictEqual(gone.body.exists, false);

    console.log('kiosk account checks passed');
  } finally {
    server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
