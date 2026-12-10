const http = require('http');
const assert = require('assert');
const { createApp } = require('../server/http');
const { createKioskService } = require('../server/kiosk-service');
const { discountIsActive, finalPrice } = require('../server/kiosk-service');

function memoryStore() {
  const data = new Map();
  const config = {};
  return {
    config,
    async get(name) {
      return data.has(name) ? JSON.parse(JSON.stringify(data.get(name))) : null;
    },
    async put(name, account) {
      data.set(name, JSON.parse(JSON.stringify(account)));
    },
    async remove(name) {
      data.delete(name);
    },
    async getConfig() {
      return JSON.parse(JSON.stringify(config));
    },
    async putConfigItem(id, value) {
      config[id] = JSON.parse(JSON.stringify(value));
    }
  };
}

// Adminnachweis nur für den Test: ein erfundener Code, nicht der echte. Der Server kennt allein den Abdruck des Merkers.
const sha = (text) => require('crypto').createHash('sha256').update(text, 'utf8').digest('hex');
const TEST_PROOF = sha('nl-keep:nur-fuer-den-pruefstand');
const TEST_KEEP = sha(TEST_PROOF);
const TEST_SUPER_PROOF = sha('nl-keep:erweiterter-pruefstand');
const NOW = 1_700_000_000_000;
let clock = NOW;
let sessionClock = NOW;

function start(store) {
  const app = createApp({ store, adminToken: 'admin-test-token', adminKeep: [TEST_KEEP, sha(TEST_SUPER_PROOF)],
    now: () => clock, sessionNow: () => sessionClock });
  const server = http.createServer(app.handle);
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function call(port, method, path, { cookie, body, admin, desk, proof } = {}) {
  const response = await fetch('http://127.0.0.1:' + port + path, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-nl-request': '1',
      ...(cookie ? { cookie } : {}),
      ...(admin ? { 'x-kiosk-admin': 'admin-test-token' } : {}),
      ...(desk ? { 'x-nl-admin': '1' } : {}),
      ...(proof ? { 'x-nl-admin-proof': proof } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const setCookie = response.headers.get('set-cookie') || '';
  const token = (setCookie.match(/nl_session=([a-f0-9]{48})/) || [])[1] || '';
  return { status: response.status, body: await response.json(), setCookie, cookie: token ? 'nl_session=' + token : cookie || '' };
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
  assert.strictEqual(migrated.kohle, 0);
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
  async function earn(cookie, xp) {
    let left = xp;
    let n = 0;
    while (left > 0) {
      const step = Math.min(500, left);
      const result = await call(port, 'POST', '/api/me/kohle', {
        cookie,
        body: { kind: 'play', id: 't' + n + 'd' + clock, xp: step, kohle: 999999 }
      });
      if (result.body && result.body.code === 'CAP') {
        clock += 86400000;
        continue;
      }
      assert.strictEqual(result.status, 200, JSON.stringify(result.body));
      left -= step;
      n += 1;
    }
  }
  try {
    const starterLook = { hairStyle: 'hair-bob', hairColor: 'hair-blonde', skinColor: 'skin-natural-03', mouth: 'mouth-serious', beardStyle: 'beard-none' };
    const createdLook = await call(port, 'POST', '/api/session', { body: { name: 'Avatar-Test', pin: '1234', starterAvatar: starterLook } });
    assert.strictEqual(createdLook.status, 200);
    for (const [slot, id] of Object.entries(starterLook)) assert.strictEqual(createdLook.body.avatar[slot], id);
    assert.strictEqual(createdLook.body.kioskUnlockedAt, null);
    assert.ok(createdLook.body.ownedIds.includes('hair-bob'));
    const activityPath = '/api/admin/account-activity?name=Avatar-Test';
    const authenticated = { proof: TEST_SUPER_PROOF };
    assert.strictEqual((await call(port, 'GET', activityPath, { cookie: createdLook.cookie })).status, 403);
    assert.deepStrictEqual((await call(port, 'GET', activityPath, { proof: TEST_PROOF })).body, { createdAt: NOW, lastLoginAt: NOW });
    assert.deepStrictEqual((await call(port, 'GET', activityPath, authenticated)).body, { createdAt: NOW, lastLoginAt: NOW });
    clock = NOW + 1000;
    const resumedLook = await call(port, 'POST', '/api/session', { cookie: createdLook.cookie, body: { name: 'Avatar-Test' } });
    assert.strictEqual(resumedLook.body.resumed, true);
    assert.strictEqual(resumedLook.body.lastLoginAt, NOW);
    const rejectedLook = await call(port, 'POST', '/api/session', { body: { name: 'Avatar-Test', pin: '4321' } });
    assert.strictEqual(rejectedLook.status, 401);
    assert.strictEqual((await call(port, 'GET', activityPath, authenticated)).body.lastLoginAt, NOW);
    const changeLook = await call(port, 'PUT', '/api/me/avatar', {
      cookie: createdLook.cookie,
      body: { expectedVersion: createdLook.body.avatarVersion, avatar: { ...createdLook.body.avatar, hairStyle: 'hair-long' } }
    });
    assert.strictEqual(changeLook.status, 200, 'Basic hair and equipped starter items can be saved before the kiosk opens');
    await call(port, 'POST', '/api/session/end', { cookie: createdLook.cookie });
    const existingLook = await call(port, 'POST', '/api/session', {
      body: { name: 'Avatar-Test', pin: '1234', starterAvatar: { hairStyle: 'hair-curls' } }
    });
    assert.strictEqual(existingLook.body.avatar.hairStyle, 'hair-long', 'Logging in must never overwrite a saved avatar with another starter draft');
    assert.ok(!existingLook.body.ownedIds.includes('hair-curls'));
    assert.deepStrictEqual((await call(port, 'GET', activityPath, authenticated)).body, { createdAt: NOW, lastLoginAt: NOW + 1000 });
    clock = NOW;
    const invalidLook = await call(port, 'POST', '/api/session', {
      body: { name: 'Avatar-Invalid', pin: '1234', starterAvatar: { hairStyle: 'costume-bunny' } }
    });
    assert.strictEqual(invalidLook.body.code, 'STARTER_AVATAR');
    assert.strictEqual(await store.get('Avatar-Invalid'), null);

    const starter = await call(port, 'POST', '/api/session', { body: { name: 'Prestige-Test', pin: '1234' } });
    const advance = (cookie) => call(port, 'POST', '/api/me/kohle', { cookie, body: { kind: 'prestige', id: '1', xp: 0 } });
    assert.strictEqual((await advance(starter.cookie)).status, 403);
    // Older accounts had no stored lifetime total.
    const legacy = await store.get('Prestige-Test');
    delete legacy.totalXP;
    legacy.xp = 5480;
    await store.put('Prestige-Test', legacy);
    const promoted = await advance(starter.cookie);
    assert.strictEqual(promoted.status, 200);
    assert.strictEqual(promoted.body.prestige, 1);
    assert.strictEqual(promoted.body.xp, 0);
    assert.strictEqual(promoted.body.totalXP, 5480);
    assert.strictEqual((await advance(starter.cookie)).body.totalXP, 5480, 'Replaying a committed promotion must be harmless');
    await call(port, 'POST', '/api/session/end', { cookie: starter.cookie });
    const signedInAgain = await call(port, 'POST', '/api/session', { body: { name: 'Prestige-Test', pin: '1234' } });
    assert.strictEqual(signedInAgain.body.prestige, 1);
    assert.strictEqual(signedInAgain.body.totalXP, 5480);

    const locked = await call(port, 'POST', '/api/session', {
      body: { name: 'Ada', seedKohle: 500, xp: 1240, prestige: 0 }
    });
    assert.strictEqual(locked.status, 200);
    assert.strictEqual(locked.body.kohle, 0, 'Der Browser darf keinen Startbestand setzen');
    assert.strictEqual(locked.body.xp, 0);
    assert.strictEqual(locked.body.kioskUnlockedAt, null);
    assert.strictEqual(locked.body.avatar.skinColor, 'skin-natural-03');
    const denied = await call(port, 'PUT', '/api/me/avatar', {
      cookie: locked.cookie,
      body: { expectedVersion: 1, avatar: { ...locked.body.avatar, skinColor: 'skin-blue' } }
    });
    assert.strictEqual(denied.status, 403);
    const minted = await call(port, 'POST', '/api/me/kohle', {
      cookie: locked.cookie,
      body: { kind: 'play', id: 'minttest01', xp: 10, kohle: 999 }
    });
    assert.strictEqual(minted.status, 200);
    assert.strictEqual(minted.body.kohle, 1, 'Mitgeschickte Kohle zählt nicht, nur 10 XP = 1 Kohle');
    await earn(locked.cookie, 4990);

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
    assert.strictEqual(bea.body.kioskUnlockedAt, null);
    assert.strictEqual((await call(port, 'POST', '/api/admin/users', { proof: TEST_PROOF, body: { name: 'Bea', unlockKiosk: true } })).status, 200);
    await earn(bea.cookie, 100);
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
    assert.strictEqual(grace.body.kioskUnlockedAt, null);
    assert.strictEqual(grace.body.avatar.skinColor, 'skin-natural-03');
    assert.notStrictEqual(grace.cookie, ada.cookie);
    const graceRead = await call(port, 'GET', '/api/me/kiosk', { cookie: grace.cookie });
    assert.strictEqual(graceRead.body.kohle, 0);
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
    assert.strictEqual(rightPin.body.kohle, 0);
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
    assert.notStrictEqual(pinChanged.cookie, rightPin.cookie);
    assert.strictEqual((await call(port, 'GET', '/api/me/kiosk', { cookie: rightPin.cookie })).status, 401);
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
    assert.strictEqual(stillOpen.body.kohle, 0);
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

    // Adminmodus: Kiosk ohne Rang 7 öffnen, der Spielstand bleibt wie er ist.
    const desk = await call(port, 'POST', '/api/session', { body: { name: 'Pult', seedKohle: 0, xp: 50, prestige: 0 } });
    assert.strictEqual(desk.body.kioskUnlockedAt, null);
    assert.strictEqual(desk.body.xp, 0);
    const paidHair = desk.body.catalog.items.find((entry) => entry.id === 'hair-curvy');
    assert.strictEqual(paidHair.basePrice, 45);
    assert.strictEqual(paidHair.isCore, false);
    assert.strictEqual(paidHair.name, 'Lange Wellen');
    const unpaid = await call(port, 'PUT', '/api/me/avatar', {
      cookie: desk.cookie,
      body: { expectedVersion: desk.body.avatarVersion, avatar: { ...desk.body.avatar, hairStyle: 'hair-curvy' } }
    });
    assert.strictEqual(unpaid.status, 403);
    const freeSaved = await call(port, 'PUT', '/api/me/avatar', {
      cookie: desk.cookie,
      body: { expectedVersion: desk.body.avatarVersion, avatar: { ...desk.body.avatar, hairStyle: 'hair-none' } }
    });
    assert.strictEqual(freeSaved.status, 200);
    assert.strictEqual(freeSaved.body.avatar.hairStyle, 'hair-none');
    assert.strictEqual(desk.body.avatar.clothesGraphic, 'graphic-none');
    const motif = await call(port, 'PUT', '/api/me/avatar', {
      cookie: desk.cookie,
      body: {
        expectedVersion: freeSaved.body.avatarVersion,
        avatar: { ...freeSaved.body.avatar, clothes: 'clothes-graphic', clothesGraphic: 'graphic-pizza' }
      }
    });
    assert.strictEqual(motif.status, 403);
    // Der Katalog deckt jede Variante der mitgelieferten Avataaars-Bibliothek ab (die Nase hat nur eine Form).
    {
      const bundle = require('fs').readFileSync('js/vendor/dicebear-avataaars.js', 'utf8');
      const parts = [...bundle.matchAll(/(\w+): \{ width: [\d.]+, height: [\d.]+, (?:probability: \d+, )?variants: \{/g)];
      const library = {};
      for (const hit of bundle.matchAll(/(\w+): \{ elements: \[/g)) {
        const part = parts.filter((entry) => entry.index < hit.index).pop();
        if (part) (library[part[1]] = library[part[1]] || []).push(hit[1]);
      }
      assert.deepStrictEqual(
        Object.keys(library).sort(),
        ['accessories', 'clothes', 'clothesGraphic', 'eyebrows', 'eyes', 'facialHair', 'mouth', 'nose', 'top']
      );
      const used = {};
      desk.body.catalog.items.forEach((entry) => {
        Object.keys(entry.render || {}).forEach((key) => {
          if (!key.endsWith('Variant')) return;
          const part = key.slice(0, -'Variant'.length);
          (used[part] = used[part] || new Set()).add(entry.render[key]);
        });
      });
      Object.keys(library).forEach((part) => {
        if (part === 'nose') return;
        const missing = library[part].filter((variant) => !(used[part] && used[part].has(variant)));
        assert.deepStrictEqual(missing, [], 'Im Katalog fehlt aus ' + part + ': ' + missing.join(', '));
        const unknown = [...used[part]].filter((variant) => !library[part].includes(variant));
        assert.deepStrictEqual(unknown, [], 'Katalog nennt unbekannte Variante in ' + part + ': ' + unknown.join(', '));
      });
    }
    assert.ok(desk.body.catalog.items.every((entry) => !/Avataaars|Probability|Kanals/.test(entry.name + entry.description)));
    const noDesk = await call(port, 'POST', '/api/admin/users', { body: { name: 'Pult', unlockKiosk: true } });
    assert.notStrictEqual(noDesk.status, 200);
    const opened = await call(port, 'POST', '/api/admin/users', { proof: TEST_PROOF, body: { name: 'Pult', unlockKiosk: true } });
    assert.strictEqual(opened.status, 200);
    assert.ok(opened.body.kioskUnlockedAt);
    assert.strictEqual(opened.body.showUnlockPopup, false);
    const deskRead = await call(port, 'GET', '/api/me/kiosk', { cookie: desk.cookie });
    assert.ok(deskRead.body.kioskUnlockedAt);
    assert.strictEqual(deskRead.body.xp, 0);
    assert.ok(deskRead.body.catalog.items.some((entry) => entry.slot === 'frame'));
    assert.ok(deskRead.body.catalog.items.some((entry) => entry.slot === 'costume'));
    assert.strictEqual(deskRead.body.avatar.title, 'title-none');

    const ranked = await call(port, 'POST', '/api/session', {
      body: { name: 'Rang', seedKohle: 0, xp: 1240, prestige: 0 }
    });
    assert.strictEqual(ranked.body.kioskUnlockedAt, null);
    const progressed = await call(port, 'POST', '/api/me/progress', {
      cookie: ranked.cookie,
      body: { xp: 1860, prestige: 0 }
    });
    assert.strictEqual(progressed.status, 200);
    assert.strictEqual(progressed.body.kioskUnlockedAt, null);
    assert.strictEqual(progressed.body.xp, 0);
    await earn(ranked.cookie, 1860);
    const rankedUp = await call(port, 'GET', '/api/me/kiosk', { cookie: ranked.cookie });
    assert.ok(rankedUp.body.kioskUnlockedAt);
    assert.strictEqual(rankedUp.body.xp, 1860);
    const managed = await call(port, 'POST', '/api/admin/users', {
      proof: TEST_PROOF,
      body: { name: 'Rang', xpDelta: -100, module: 'Digital', resetPin: true, makeCode: true, codeXp: 40 }
    });
    assert.strictEqual(managed.status, 200);
    assert.strictEqual(managed.body.xp, 1760);
    assert.strictEqual(managed.body.module, 'Digital');
    assert.match(managed.body.pin, /^\d{4}$/);
    assert.match(managed.body.code, /^NL[A-F0-9]{8}$/);
    assert.strictEqual((await call(port, 'GET', '/api/me/kiosk', { cookie: ranked.cookie })).status, 401);
    const rankedRelogin = await call(port, 'POST', '/api/session', { body: { name: 'Rang', pin: managed.body.pin } });
    assert.strictEqual(rankedRelogin.status, 200);
    const nameTaken = await call(port, 'POST', '/api/admin/users', {
      proof: TEST_PROOF,
      body: { name: 'Rang', nextName: 'Pin User' }
    });
    assert.strictEqual(nameTaken.status, 409);
    const redeemed = await call(port, 'POST', '/api/me/personal-code', {
      cookie: rankedRelogin.cookie,
      body: { code: managed.body.code }
    });
    assert.strictEqual(redeemed.status, 200);
    assert.strictEqual(redeemed.body.granted, 40);
    assert.strictEqual(redeemed.body.xp, 1800);
    const removed = await call(port, 'POST', '/api/me/account/delete', { cookie: rankedRelogin.cookie });
    assert.strictEqual(removed.status, 200);
    const gone = await call(port, 'POST', '/api/session/lookup', { body: { name: 'Rang' } });
    assert.strictEqual(gone.body.exists, false);

    // ---------- Kiosk-Verwaltung ----------
    // Ohne Adminnachweis bleibt sie zu. Der veröffentlichte Abdruck selbst öffnet sie auch nicht.
    assert.strictEqual((await call(port, 'GET', '/api/admin/kiosk')).status, 403);
    assert.strictEqual((await call(port, 'GET', '/api/admin/kiosk', { proof: sha('geraten') })).status, 403);
    assert.strictEqual((await call(port, 'GET', '/api/admin/kiosk', { proof: TEST_KEEP })).status, 403);
    assert.strictEqual((await call(port, 'GET', '/api/admin/kiosk', { desk: true })).status, 403);
    assert.strictEqual(
      (await call(port, 'PUT', '/api/admin/kiosk/top-hoodie', { body: { name: 'Gratis', basePrice: 1 } })).status,
      403
    );
    const board = await call(port, 'GET', '/api/admin/kiosk', { proof: TEST_PROOF });
    assert.strictEqual(board.status, 200);
    assert.ok(board.body.items.length > 100);
    const hoodieBefore = board.body.items.find((entry) => entry.id === 'top-hoodie');
    assert.strictEqual(hoodieBefore.basePrice, 250);
    assert.strictEqual(hoodieBefore.priced, true);
    assert.strictEqual(hoodieBefore.changed, false);
    assert.strictEqual(board.body.items.find((entry) => entry.id === 'hair-curvy').priced, true);
    assert.strictEqual(board.body.items.find((entry) => entry.id === 'hair-curvy').basePrice, 45);
    assert.ok(board.body.categories.some((entry) => entry.id === 'body' && entry.label === 'Körper'));

    const shopper = await call(port, 'POST', '/api/session', {
      body: { name: 'Kundin', seedKohle: 1000, xp: 1860, prestige: 0 }
    });
    assert.strictEqual(shopper.body.kohle, 0);
    await earn(shopper.cookie, 10000);
    const iso = (offsetMs) => new Date(clock + offsetMs).toISOString();
    const edited = await call(port, 'PUT', '/api/admin/kiosk/top-hoodie', {
      proof: TEST_PROOF,
      body: {
        name: 'Kuschel-Hoodie',
        description: 'Neu im Regal.',
        icon: '🧥',
        basePrice: 300,
        isVisible: true,
        discount: { percent: 20, startsAt: iso(-3600000), endsAt: iso(3600000) }
      }
    });
    assert.strictEqual(edited.status, 200);
    assert.strictEqual(edited.body.price, 240);
    assert.strictEqual(edited.body.discountActive, true);
    assert.strictEqual(edited.body.changed, true);
    assert.strictEqual(store.config['top-hoodie'].basePrice, 300);
    const shop = await call(port, 'GET', '/api/me/kiosk', { cookie: shopper.cookie });
    const hoodieShop = shop.body.catalog.items.find((entry) => entry.id === 'top-hoodie');
    assert.strictEqual(hoodieShop.name, 'Kuschel-Hoodie');
    assert.strictEqual(hoodieShop.description, 'Neu im Regal.');
    assert.strictEqual(hoodieShop.icon, '🧥');
    assert.strictEqual(hoodieShop.basePrice, 300);
    assert.strictEqual(hoodieShop.price, 240);
    assert.strictEqual(hoodieShop.percent, 20);
    assert.strictEqual(hoodieShop.endsAt, iso(3600000));
    assert.strictEqual(hoodieShop.version, 2);
    // Wer noch den alten Preis im Fenster hat, kauft nicht zum alten Preis.
    const oldPrice = await call(port, 'POST', '/api/kiosk/purchases', {
      cookie: shopper.cookie,
      body: { cosmeticId: 'top-hoodie', expectedPrice: 250, catalogVersion: 1, idempotencyKey: 'buy-hoodie-alt' }
    });
    assert.strictEqual(oldPrice.status, 409);
    assert.strictEqual(oldPrice.body.code, 'PRICE_CHANGED');
    assert.strictEqual(oldPrice.body.offer.price, 240);
    const newPrice = await call(port, 'POST', '/api/kiosk/purchases', {
      cookie: shopper.cookie,
      body: { cosmeticId: 'top-hoodie', expectedPrice: 240, catalogVersion: 2, idempotencyKey: 'buy-hoodie-neu' }
    });
    assert.strictEqual(newPrice.status, 200);
    assert.strictEqual(newPrice.body.account.kohle, 760);

    // Ein Angebot, das erst später beginnt, senkt den Preis noch nicht.
    const later = await call(port, 'PUT', '/api/admin/kiosk/skin-green', {
      proof: TEST_PROOF,
      body: { name: 'Mintgrün', description: 'Frischer Farbwechsel.', basePrice: 120, isVisible: true, discount: { percent: 50, startsAt: iso(3600000), endsAt: iso(7200000) } }
    });
    assert.strictEqual(later.body.price, 120);
    assert.strictEqual(later.body.discountActive, false);
    assert.strictEqual(later.body.discount.percent, 50);
    // Dauerhaft und klein: Rundung macht ein Teil nicht kostenlos.
    const tiny = await call(port, 'PUT', '/api/admin/kiosk/skin-gold', {
      proof: TEST_PROOF,
      body: { name: 'Gold', description: 'Glanz und Gloria.', basePrice: 1, isVisible: true, discount: { percent: 99, permanent: true } }
    });
    assert.strictEqual(tiny.body.price, 1);

    // Ungültige Eingaben ändern nichts.
    const bad = async (id, body) => (await call(port, 'PUT', '/api/admin/kiosk/' + id, { proof: TEST_PROOF, body })).body.code;
    assert.strictEqual(await bad('skin-blue', { name: '', basePrice: 120 }), 'NAME');
    assert.strictEqual(await bad('skin-blue', { name: 'Blau', basePrice: 0 }), 'PRICE');
    assert.strictEqual(await bad('skin-blue', { name: 'Blau', basePrice: 120, icon: '<b>' }), 'ICON');
    assert.strictEqual(await bad('skin-blue', { name: 'Blau', basePrice: 120, discount: { percent: 100, permanent: true } }), 'DISCOUNT');
    assert.strictEqual(
      await bad('skin-blue', { name: 'Blau', basePrice: 120, discount: { percent: 10, startsAt: iso(5000), endsAt: iso(1000) } }),
      'DISCOUNT'
    );
    assert.strictEqual(await bad('gibt-es-nicht', { name: 'Nichts' }), 'UNKNOWN');
    assert.strictEqual(store.config['skin-blue'], undefined);
    const tidy = await call(port, 'PUT', '/api/admin/kiosk/skin-blue', {
      proof: TEST_PROOF,
      body: { name: '<b>Blau</b>', description: 'Ein bisschen außerirdisch.', basePrice: 120, isVisible: true }
    });
    assert.ok(!/[<>]/.test(tidy.body.name));

    // Ausblenden: aus dem Regal, nicht kaufbar. Wer es schon besitzt, behält es in der Auswahl.
    const hidden = await call(port, 'PUT', '/api/admin/kiosk/skin-pink', {
      proof: TEST_PROOF,
      body: { name: 'Rosé', description: 'Zart und auffällig.', basePrice: 150, isVisible: false }
    });
    assert.strictEqual(hidden.body.isVisible, false);
    const shopHidden = await call(port, 'GET', '/api/me/kiosk', { cookie: shopper.cookie });
    assert.ok(!shopHidden.body.catalog.items.some((entry) => entry.id === 'skin-pink'));
    const buyHidden = await call(port, 'POST', '/api/kiosk/purchases', {
      cookie: shopper.cookie,
      body: { cosmeticId: 'skin-pink', expectedPrice: 150, catalogVersion: 2, idempotencyKey: 'buy-pink-aus' }
    });
    assert.strictEqual(buyHidden.status, 403);
    assert.strictEqual(buyHidden.body.code, 'HIDDEN');
    await call(port, 'PUT', '/api/admin/kiosk/top-hoodie', {
      proof: TEST_PROOF,
      body: { name: 'Kuschel-Hoodie', description: 'Neu im Regal.', basePrice: 300, isVisible: false }
    });
    const ownerView = await call(port, 'GET', '/api/me/kiosk', { cookie: shopper.cookie });
    assert.ok(ownerView.body.catalog.items.some((entry) => entry.id === 'top-hoodie'));
    const strangerView = await call(port, 'GET', '/api/me/kiosk', { cookie: bea.cookie });
    assert.ok(!strangerView.body.catalog.items.some((entry) => entry.id === 'top-hoodie'));
    // Gekauftes Teil ausgeblendet: Wer es trägt, sieht es weiter, sonst niemand.
    await earn(desk.cookie, 500);
    const deskNow = await call(port, 'GET', '/api/me/kiosk', { cookie: desk.cookie });
    const boughtHair = await call(port, 'POST', '/api/kiosk/purchases', {
      cookie: desk.cookie,
      body: { cosmeticId: 'hair-curvy', expectedPrice: 45, catalogVersion: 1, idempotencyKey: 'buy-curvy-01' }
    });
    assert.strictEqual(boughtHair.status, 200);
    const worn = await call(port, 'PUT', '/api/me/avatar', {
      cookie: desk.cookie,
      body: { expectedVersion: deskNow.body.avatarVersion, avatar: { ...deskNow.body.avatar, hairStyle: 'hair-curvy' } }
    });
    assert.strictEqual(worn.status, 200);
    await call(port, 'PUT', '/api/admin/kiosk/hair-curvy', {
      proof: TEST_PROOF,
      body: { name: 'Lange Wellen', description: '', basePrice: 45, isVisible: false }
    });
    assert.ok((await call(port, 'GET', '/api/me/kiosk', { cookie: desk.cookie })).body.catalog.items.some((entry) => entry.id === 'hair-curvy'));
    assert.ok(!(await call(port, 'GET', '/api/me/kiosk', { cookie: bea.cookie })).body.catalog.items.some((entry) => entry.id === 'hair-curvy'));

    // Basisteile: Name ja, Preis, Rabatt und Ausblenden nein.
    const coreEdit = await call(port, 'PUT', '/api/admin/kiosk/skin-natural-01', {
      proof: TEST_PROOF,
      body: { name: 'Hell', description: 'Dein natürlicher Look.', basePrice: 50, isVisible: false, discount: { percent: 50, permanent: true } }
    });
    assert.strictEqual(coreEdit.status, 200);
    assert.strictEqual(coreEdit.body.name, 'Hell');
    assert.strictEqual(coreEdit.body.basePrice, 0);
    assert.strictEqual(coreEdit.body.isVisible, true);
    assert.strictEqual(coreEdit.body.discount, null);

    // Zurücksetzen bringt den Auslieferungsstand zurück, die Version zählt weiter.
    const reset = await call(port, 'DELETE', '/api/admin/kiosk/top-hoodie', { proof: TEST_PROOF });
    assert.strictEqual(reset.status, 200);
    assert.strictEqual(reset.body.name, 'Feierabend-Hoodie');
    assert.strictEqual(reset.body.basePrice, 250);
    assert.strictEqual(reset.body.isVisible, true);
    assert.strictEqual(reset.body.changed, false);
    assert.strictEqual(reset.body.version, 4);

    // Ein fremder Eintrag in der Datenbank bringt weder Fantasiepreise noch Markup in den Kiosk.
    store.config['frame-gold'] = { rev: 1, basePrice: -5, name: '<script>x</script>', discount: { percent: 500, permanent: true } };
    store.config['skin-natural-02'] = { rev: 1, basePrice: 999, isVisible: false };
    const fresh = createKioskService(store, { now: () => NOW });
    const freshItems = (await fresh.adminCatalog()).items;
    const frame = freshItems.find((entry) => entry.id === 'frame-gold');
    assert.strictEqual(frame.basePrice, 300);
    assert.strictEqual(frame.price, 300);
    assert.ok(!/[<>]/.test(frame.name));
    const coreSkin = freshItems.find((entry) => entry.id === 'skin-natural-02');
    assert.strictEqual(coreSkin.basePrice, 0);
    assert.strictEqual(coreSkin.isVisible, true);

    // Saison-Events sind wiederverwendbar. Artikel können stattdessen ihren eigenen Zeitraum haben.
    const seasonStart = clock + 1000;
    const seasonEnd = clock + 4000;
    const window = (start, end) => ({ startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString() });
    const seasonBody = { name: 'Winterfest', ...window(seasonStart, seasonEnd) };
    const seasonPath = '/api/admin/kiosk/seasons';
    const proof = TEST_PROOF;
    assert.strictEqual((await call(port, 'POST', seasonPath, { body: seasonBody })).status, 403);
    assert.strictEqual((await call(port, 'POST', seasonPath, { proof, body: { ...seasonBody, endsAt: seasonBody.startsAt } })).body.code, 'SEASON_WINDOW');
    const posted = await call(port, 'POST', seasonPath, { proof, body: seasonBody });
    assert.strictEqual(posted.status, 200);
    const eventId = posted.body.savedSeasonId;
    assert.match(eventId, /^season-[a-f0-9]{16}$/);
    assert.deepStrictEqual((await fresh.adminCatalog()).seasons, [{ id: eventId, ...seasonBody }]);
    const put = (id, season) => call(port, 'PUT', '/api/admin/kiosk/' + id, {
      proof, body: { name: id, basePrice: 40, isVisible: true, ...(season === undefined ? {} : { season }) }
    });
    assert.strictEqual((await put('skin-blue', { eventId: 'season-0000000000000000' })).body.code, 'SEASON_EVENT');
    assert.strictEqual((await put('skin-natural-01', { eventId })).body.code, 'CORE');
    const linked = await put('skin-blue', { eventId });
    assert.deepStrictEqual(linked.body.season, { eventId });
    await put('skin-green', { eventId });
    await put('frame-gold', window(seasonStart + 1000, seasonEnd + 1000));
    const preserved = await put('skin-blue');
    assert.deepStrictEqual(preserved.body.season, { eventId }, 'An older editor must not remove scheduling by omission');
    const version = preserved.body.version;
    const shelf = async (cookie) => (await call(port, 'GET', '/api/me/kiosk', { cookie })).body.catalog;
    const buyBlue = (cookie, idempotencyKey) => call(port, 'POST', '/api/kiosk/purchases', {
      cookie, body: { cosmeticId: 'skin-blue', expectedPrice: 40, catalogVersion: version, idempotencyKey }
    });
    const has = (catalog, id) => catalog.items.find((item) => item.id === id);
    const before = await shelf(shopper.cookie);
    assert.ok(!has(before, 'skin-blue') && !has(before, 'skin-green') && !has(before, 'frame-gold'));
    assert.strictEqual(before.nextAvailabilityAt, seasonStart);
    assert.strictEqual((await buyBlue(shopper.cookie, 'winter-buy-denied')).body.code, 'SEASON_CLOSED');
    clock = seasonStart;
    const during = await shelf(shopper.cookie);
    assert.deepStrictEqual(has(during, 'skin-blue').season, { name: 'Winterfest', endsAt: seasonBody.endsAt });
    assert.ok(has(during, 'skin-green') && !has(during, 'frame-gold'));
    assert.strictEqual((await buyBlue(shopper.cookie, 'winter-buy-first')).status, 200);
    const shortened = await call(port, 'PUT', `${seasonPath}/${eventId}`, {
      proof, body: { name: 'Winterfest – kurz', ...window(seasonStart, seasonStart + 1000) }
    });
    assert.strictEqual(shortened.status, 200);
    clock = seasonStart + 1000;
    const after = await shelf(shopper.cookie);
    assert.strictEqual(has(after, 'skin-blue').isVisible, false, 'A purchased item remains in the payload for My Collection');
    assert.ok(!has(after, 'skin-green') && has(after, 'frame-gold'));
    assert.ok(!has(await shelf(desk.cookie), 'skin-blue'));
    assert.strictEqual((await buyBlue(desk.cookie, 'winter-buy-expired')).body.code, 'SEASON_CLOSED');
    assert.strictEqual((await buyBlue(shopper.cookie, 'winter-buy-first')).body.replay, true);
    const profile = await call(port, 'GET', '/api/me/kiosk', { cookie: shopper.cookie });
    assert.strictEqual((await call(port, 'PUT', '/api/me/avatar', {
      cookie: shopper.cookie, body: { expectedVersion: profile.body.avatarVersion, avatar: { ...profile.body.avatar, skinColor: 'skin-blue' } }
    })).status, 200, 'Purchased seasonal cosmetics remain equipable');
    assert.strictEqual((await put('skin-green', null)).body.season, null);
    assert.ok(has(await shelf(shopper.cookie), 'skin-green'));

    // Der Server liest die Abdrücke aus js/security.js. Dort stehen genau zwei, und sie öffnen selbst nichts.
    {
      const { readKeepHashes, proofMatches } = require('../server/admin-proof');
      const keep = readKeepHashes();
      assert.strictEqual(keep.length, 2);
      keep.forEach((hash) => assert.strictEqual(proofMatches(hash, keep), false));
      assert.strictEqual(proofMatches(TEST_PROOF, keep), false);
      assert.strictEqual(proofMatches(TEST_PROOF, [TEST_KEEP]), true);
      assert.strictEqual(proofMatches('', [TEST_KEEP]), false);
    }

    const day = 24 * 60 * 60 * 1000;
    const sessionStart = sessionClock;
    const remembered = await call(port, 'POST', '/api/session', { body: { name: 'Session Beispiel', pin: '6258' } });
    assert.match(remembered.setCookie, /HttpOnly; SameSite=Lax; Path=\/; Max-Age=86400/);
    const otherPin = await call(port, 'POST', '/api/session', { cookie: remembered.cookie, body: { name: 'Pin User' } });
    assert.strictEqual(otherPin.body.code, 'PIN_REQUIRED');
    sessionClock = sessionStart + day - 1;
    const resumed = await call(port, 'POST', '/api/session', { cookie: remembered.cookie, body: { name: 'Session Beispiel' } });
    assert.strictEqual(resumed.status, 200);
    assert.strictEqual(resumed.body.resumed, true);
    assert.strictEqual(resumed.body.pinSet, true);
    assert.strictEqual(resumed.setCookie, '');
    sessionClock = sessionStart + day;
    assert.strictEqual((await call(port, 'GET', '/api/me/kiosk', { cookie: remembered.cookie })).status, 401);
    assert.strictEqual((await call(port, 'POST', '/api/session', { cookie: remembered.cookie, body: { name: 'Session Beispiel' } })).body.code, 'PIN_REQUIRED');
    console.log('kiosk account checks passed');
  } finally {
    server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
