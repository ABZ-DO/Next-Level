const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const { BY_ID, CATEGORIES, DEFAULT_AVATAR, ITEMS } = require('../server/catalog');
const { createKioskService } = require('../server/kiosk-service');

const read = (file) => readFileSync(join(__dirname, '..', file), 'utf8');
const source = read('js/kiosk.js');
const app = read('js/app.js');
const settings = read('views/modals/settings.html');
const onboarding = read('views/onboarding.html');
const plain = (value) => JSON.parse(JSON.stringify(value));
const achievements = vm.runInNewContext(app.match(/const ACHIEVEMENTS = \[[\s\S]*?\n\];/)[0] + '\nACHIEVEMENTS');

function kioskPage({ locked = true, withSettings = false } = {}) {
  const controls = new Map(Array.from(settings.matchAll(/\bid="([^"]+)"/g), ([, id]) => [id, {
    replaceChildren(...options) { this.options = options; }
  }]));
  const snapshot = {
    name: 'Testkonto',
    avatar: { ...DEFAULT_AVATAR, seed: 'nl-0123456789abcdef', glasses: 'glasses-basic' },
    avatarVersion: 1,
    coreIds: ITEMS.filter((item) => item.isCore).map((item) => item.id),
    ownedIds: ['glasses-basic', 'hair-bob'],
    purchasedIds: [],
    totalKohleSpent: 0,
    kohle: 250,
    serverTime: 1,
    accountVersion: 1,
    kioskUnlockedAt: locked ? null : 1,
    catalog: { categories: CATEGORIES, items: ITEMS, nextBoundary: null }
  };
  const savedStates = [];
  const modals = [];
  const checks = [];
  const toasts = [];
  const state = { name: snapshot.name, avatar: snapshot.avatar, gender: 'male', unlockedAchievements: [] };
  const ctx = vm.createContext({
    state, snapshot,
    addEventListener() {},
    document: {
      addEventListener() {},
      getElementById(id) { return withSettings ? controls.get(id) : undefined; },
      createElement() { return {}; }
    },
    defaultAvatar: () => ({ ...DEFAULT_AVATAR }),
    checkAchievements({ ids }) {
      checks.push(plain(ids));
      return Array.from(ids).filter((id) => !state.unlockedAchievements.some((entry) => entry.id === id) &&
        achievements.find((item) => item.id === id)?.check(state))
        .map((id) => {
          state.unlockedAchievements.push({ id, ts: 1 });
          return { id };
        });
    },
    saveState(arg) { savedStates.push({ ...plain(arg), state: plain(state) }); },
    renderAvatar(node, avatar) { node.avatar = plain(avatar); },
    scheduleModals(_ranks, achievements) { modals.push(...achievements.map((achievement) => achievement.id)); },
    showToast(message) { toasts.push(message); }
  });
  ctx.window = ctx;
  const run = (code) => vm.runInContext(code, ctx);
  run(source);
  run('renderKiosk = () => {}; scheduleKioskAvailability = () => {}; applyKioskAccount(snapshot);');
  return { run, ctx, controls, state, savedStates, modals, checks, toasts, snapshot };
}

test('settings shows only the saved avatar and disables the nickname; onboarding still offers divers', () => {
  const { run, controls, state } = kioskPage({ withSettings: true });
  assert.equal(controls.has('settingsAvatarGenerator'), false);
  assert.equal(controls.has('settingsAvatarEdit'), false);
  assert.match(settings, /id="settingsNameInput"[^>]*\bdisabled\b/);
  assert.match(onboarding, /id="obGenderD"[^>]+obSelectGender\('divers'\)/);
  assert.match(settings, /id="genderOptD"/);
  run(`kioskDraft = { ...kioskDraft, backgroundColor: 'bg-lilac' }; renderSettingsAvatarCorner()`);
  assert.deepEqual(controls.get('settingsProfilePic').avatar, plain(state.avatar));
  assert.notEqual(controls.get('settingsProfilePic').avatar.backgroundColor, 'bg-lilac');
});

test('a divers starter and a redesigned look both save on a locked account', async () => {
  const accounts = new Map();
  const service = createKioskService({
    async get(name) { return accounts.has(name) ? plain(accounts.get(name)) : null; },
    async put(name, data) { accounts.set(name, plain(data)); }
  }, { now: () => 1_790_000_000_000 });
  const created = await service.open('Avatar-Test', {
    pin: '1234', gender: 'divers', starterAvatar: { hairStyle: 'hair-bob', skinColor: 'skin-natural-08' }
  });
  assert.equal(created.gender, 'divers');
  assert.equal(created.avatarGender, 'divers');
  assert.equal(created.avatarCreated, true);
  assert.equal(created.kioskUnlockedAt, null);
  assert.ok(created.ownedIds.includes('hair-bob'));
  assert.deepEqual(created.purchasedIds, []);

  const edited = await service.saveAvatar('Avatar-Test', {
    expectedVersion: created.avatarVersion,
    avatar: {
      ...created.avatar, hairStyle: 'hair-straight02', hairColor: 'hair-red',
      beardStyle: 'beard-moustache', beardColor: 'beard-red'
    },
    avatarGender: 'female'
  });
  assert.equal(edited.gender, 'divers');
  assert.equal(edited.avatarGender, 'female');
  assert.equal(edited.avatar.hairStyle, 'hair-straight02');
  assert.equal(edited.avatar.beardStyle, 'beard-moustache');
  assert.deepEqual(edited.purchasedIds, []);
  assert.equal(edited.totalKohleSpent, 0);
});

test('settings keeps the selected radio in sync and restores it when account saving fails', async () => {
  const { run, state, controls, toasts } = kioskPage({ withSettings: true });
  const radios = Object.fromEntries(['F', 'M', 'D'].map((suffix) => {
    const radio = {};
    Object.assign(controls.get('genderOpt' + suffix), { classList: { toggle() {} }, querySelector: () => radio });
    return [suffix, radio];
  }));
  run(app.slice(app.indexOf('let settingsGenderSaving'), app.indexOf('function selectFont(')));
  await run("selectGender('male', false)");
  assert.equal(radios.M.checked, true);

  run(`kioskApi = async () => { throw new Error('offline'); }`);
  await run("selectGender('divers')");
  assert.equal(radios.M.checked, true);
  assert.equal(radios.D.checked, false);
  assert.equal(radios.D.disabled, false);
  assert.match(toasts.at(-1), /Anrede konnte nicht gespeichert werden/);

  run(`kioskApi = async (_path, _method, body) => ({
    ...snapshot, gender: body.gender, avatarGender: 'male', serverTime: 2, accountVersion: 2
  })`);
  const saved = run("selectGender('divers')");
  assert.equal(radios.D.disabled, true);
  await run("selectGender('female')");
  await saved;
  assert.equal(state.gender, 'divers');
  assert.equal(radios.D.checked, true);
  assert.equal(radios.D.disabled, false);
  assert.equal(state.avatarGender, 'male');
});

test('an inventory with only legacy entries and starter items earns no purchase achievement', () => {
  const { run, state, modals } = kioskPage();
  run(`
    state.ownedCosmetics = ['old-id', 'hair-bob'];
    applyKioskAccount({ ...snapshot, accountVersion: 2, ownedIds: ['hair-bob'], purchasedIds: [] });
    checkAchievements({ ids: ['buy_1', 'buy_5', 'buy_10'] });
  `);
  assert.deepEqual(plain(state.kioskPurchasedIds), []);
  assert.deepEqual(plain(state.unlockedAchievements), []);
  assert.deepEqual(modals, []);
});

test('history adds purchases, not starter items, and never regresses a legacy save', () => {
  const { run, state, checks, savedStates } = kioskPage();
  run(`
    state.ownedCosmetics = ['old-id', 'old-id'];
    state.totalKohleSpent = 500;
    applyKioskAccount({ ...snapshot, serverTime: 2, accountVersion: 2, totalKohleSpent: 200,
      purchasedIds: ['skin-blue'], ownedIds: ['skin-blue', 'hair-bob'] });
    applyKioskAccount({ ...snapshot, serverTime: 3, accountVersion: 1, totalKohleSpent: 10 });
  `);
  assert.deepEqual(plain(state.ownedCosmetics), ['old-id', 'skin-blue']);
  assert.equal(state.totalKohleSpent, 500);
  assert.equal(checks.length, 1);
  assert.equal(savedStates.at(-1).syncKiosk, false);
  assert.deepEqual(plain(state.unlockedAchievements).map((ach) => ach.id), ['buy_1', 'spend_100']);
});

test('purchase uses the charged price and does not count replay or a server total twice', async () => {
  const { run, state } = kioskPage({ locked: false });
  run(`
    state.totalKohleSpent = 500;
    const displayedOffer = { ...kioskItem('skin-blue'), price: 60 };
    kioskBuyOffer = displayedOffer;
    const purchaseAccount = { ...snapshot, accountVersion: 2, serverTime: 2, totalKohleSpent: 560,
      ownedIds: ['hair-bob', 'skin-blue'], purchasedIds: ['skin-blue'] };
    kioskApi = () => {
      applyKioskAccount(purchaseAccount); // another request observes the purchase before its own response
      return Promise.resolve({ account: purchaseAccount, price: 60 });
    };
  `);
  await run('confirmKioskBuy()');
  assert.equal(state.totalKohleSpent, 560);
  assert.deepEqual(plain(state.ownedCosmetics), ['skin-blue']);
  run(`
    kioskBuyOffer = displayedOffer;
    kioskApi = () => Promise.resolve({ account: purchaseAccount, price: 60, replay: true });
  `);
  await run('confirmKioskBuy()');
  assert.equal(state.totalKohleSpent, 560);
});

test('server-granted kiosk achievements restore without rewarding twice', () => {
  const { run, state, modals } = kioskPage();
  run(`
    applyKioskAccount({ ...snapshot, accountVersion: 2, serverTime: 2, totalKohleSpent: 200,
      purchasedIds: ['hair-bob'], kioskAchievementIds: ['buy_1', 'avatar_anlegen', 'unknown'], avatarGender: 'divers' });
  `);
  assert.deepEqual(modals, ['spend_100']);
  assert.deepEqual(plain(state.unlockedAchievements).map((achievement) => achievement.id), ['buy_1', 'avatar_anlegen', 'spend_100']);
  assert.equal(state.avatarCreated, true);
  assert.equal(state.avatarGender, 'divers');
  assert.deepEqual(plain(run("checkAchievements({ ids: ['avatar_anlegen'] })")), []);
});

test('a PIN account earns Gesicht zeigen only after a changed free part is confirmed by the shop', async () => {
  const { run, state, modals, snapshot } = kioskPage({ locked: false, withSettings: true });
  run(`
    applyKioskAccount({ ...snapshot, avatarCreated: true, ownedIds: [...snapshot.ownedIds, 'skin-blue'] });
    const put = (_path, _method, body) => Promise.resolve({
      ...kioskAccount, avatar: body.avatar, avatarVersion: body.expectedVersion + 1,
      accountVersion: kioskAccount.accountVersion + 1
    });
    kioskApi = () => { throw new Error('Unchanged avatar was sent'); };
  `);
  assert.deepEqual(plain(run("checkAchievements({ ids: ['avatar_anlegen'] })")), [],
    'the legacy account flag from registration is not eligible');
  await run('saveKioskAvatar()');
  await run("kioskApi = put; tryKioskItem(kioskItem('skin-blue')); saveKioskAvatar()");
  assert.equal(state.avatar.skinColor, 'skin-blue');
  assert.deepEqual(modals, []);
  await run(`
    kioskApi = () => Promise.reject(Object.assign(new Error('Conflict'), { code: 'VERSION' }));
    tryKioskItem(kioskItem('skin-natural-01')); saveKioskAvatar();
  `);
  assert.equal(state.avatar.skinColor, 'skin-blue');
  assert.deepEqual(modals, []);
  await run('kioskApi = put; saveKioskAvatar()');
  assert.equal(state.avatar.skinColor, 'skin-natural-01');
  assert.deepEqual(modals, ['avatar_anlegen']);
  await run("tryKioskItem(kioskItem('skin-natural-10')); saveKioskAvatar()");
  assert.deepEqual(modals, ['avatar_anlegen']);
  assert.equal(state.unlockedAchievements.find((item) => item.id === 'avatar_anlegen').ts, 1);
  assert.equal(snapshot.avatar.skinColor, DEFAULT_AVATAR.skinColor);
});

test('the default skin is selectable in onboarding and Gesicht zeigen is grouped with shop achievements', () => {
  const skinPicker = app.match(/\{ slot: 'skinColor', label: 'Hautton', options: \[.*\] \}/)[0];
  assert.ok(skinPicker.includes(`'${DEFAULT_AVATAR.skinColor}'`));
  const avatar = achievements.findIndex((entry) => entry.id === 'avatar_anlegen');
  assert.equal(achievements[avatar].name, 'Gesicht zeigen');
  assert.equal(achievements[avatar].group, achievements[avatar + 1].group);
  assert.equal(achievements[avatar + 1].id, 'buy_1');
  assert.ok(avatar > achievements.findLastIndex((item) => item.group === 'office_map'));
});
