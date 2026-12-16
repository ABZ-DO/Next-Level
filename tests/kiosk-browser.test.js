const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { webcrypto } = require('node:crypto');
const vm = require('node:vm');
const app = readFileSync('js/app.js', 'utf8');

function fixture() {
  let catalog = { 'skin-blue': { basePrice: 100 } };
  const writes = [];
  const gear = { hidden: true };
  const headerAvatar = {};
  const confirm = { focus() {} };
  const controls = { kioskGearBtn: gear, profilePicCircle: headerAvatar, kioskBuyConfirm: confirm };
  const access = { read: true, write: true };
  const context = vm.createContext({
    state: { name: 'Kiosk-Test', prestige: 1, kohle: 300, x: {} },
    document: { addEventListener() {}, getElementById(id) { return controls[id]; } },
    localStorage: { getItem() { return null; } },
    crypto: webcrypto,
    writes,
    gear,
    headerAvatar,
    confirm,
    access,
    _db: { ref: (path) => {
      assert.equal(path, 'kioskCatalog');
      return {
        once: async () => {
          if (!access.read) throw new Error('Permission denied');
          return { val: () => structuredClone(catalog) };
        },
        child: (id) => ({
          async transaction(update, complete, applyLocally) {
            assert.equal(complete, undefined);
            assert.equal(applyLocally, false);
            if (!access.write) throw Object.assign(new Error('Permission denied'), { code: 'PERMISSION_DENIED' });
            const result = update(catalog[id]);
            if (result === undefined) return { committed: false };
            const value = structuredClone(result);
            catalog = { ...catalog, [id]: value };
            writes.push({ id, value });
            return { committed: true, snapshot: { val: () => structuredClone(value) } };
          }
        })
      };
    } },
    nlNetworkDeadline: (work) => work,
    addEventListener() {},
    nlUsesDirectFirebase: () => true,
    showToast() {},
    fetch: () => assert.fail('The browser shop must not use the account server')
  });
  context.window = context;
  const run = (source) => vm.runInContext(source, context);
  for (const file of ['avatar-catalog', 'avatar-renderer', 'kiosk-browser', 'kiosk']) {
    run(readFileSync(`js/${file}.js`, 'utf8'));
  }
  for (const fn of ['renderHeaderAvatar', 'leaderboardEntryWithSavedAvatar']) {
    run(app.match(new RegExp(`function ${fn}\\([^]*?\\n\\}`))[0]);
  }
  run(app.match(/const ACHIEVEMENTS = \[[\s\S]*?\n\];/)[0]);
  run(`
    const saved = [];
    const shared = [];
    const unlocks = [];
    let admin = false;
    let preview = false;
    window.NLSecurity = { isAdmin: () => admin };
    function nlAdminView() { return admin && !preview; }
    let failSave = false;
    state.avatar = defaultAvatar();
    state.unlockedAchievements = [];
    kioskDraft = cloneAvatar(state.avatar);
    const previousLeaderboardRow = { name: state.name, avatar: cloneAvatar(state.avatar) };
    let leaderboardRow = previousLeaderboardRow;
    renderAvatar = (control, avatar) => { control.avatar = cloneAvatar(avatar); };
    function renderLiveLeaderboard() { leaderboardRow = leaderboardEntryWithSavedAvatar(previousLeaderboardRow); }
    kioskApi = () => { throw new Error('PIN API must not be used by the browser shop'); };
    renderKiosk = () => {};
    function saveState() {
      if (failSave) throw new Error('Browser storage is full');
      saved.push(JSON.parse(JSON.stringify(state)));
    }
    function checkAchievements({ ids }) {
      return ACHIEVEMENTS.filter((entry) => ids.includes(entry.id) && entry.check(state) &&
        !state.unlockedAchievements.some((achievement) => achievement.id === entry.id))
        .map((entry) => {
          state.unlockedAchievements.push({ id: entry.id });
          return entry;
        });
    }
    function scheduleModals(_ranks, achievements) { unlocks.push(...achievements.map(({ id }) => id)); }
    function nlAfterPurchase(item, price, sharing) { shared.push({ id: item.id, price, sharing }); }
    function pick() { kioskBuyOffer = kioskItem('skin-blue'); kioskBuyId = 'skin-blue'; }
  `);
  return run;
}

test('GitHub Pages shop buys once at the Firebase price and saves the equipped avatar without a PIN API', async () => {
  const run = fixture();
  assert.equal(run('isKioskUnlocked()'), true);
  await run('pick(); confirmKioskBuy()'); // The Firebase price changed from the displayed default.
  assert.equal(run('state.kohle'), 300);
  await run('saveKioskSharePreference(false)');
  await run('pick(); confirmKioskBuy()');
  assert.equal(run('saved.at(-1).kohle'), 200);
  assert.equal(run('saved.at(-1).totalKohleSpent'), 100);
  assert.equal(run('saved.at(-1).kioskPurchasedIds.join()'), 'skin-blue');
  assert.equal(run('saved.at(-1).ownedCosmetics.join()'), 'skin-blue');
  assert.equal(run('shared[0].sharing'), false);
  assert.equal(run('state.avatar.skinColor'), 'skin-natural-03');
  await run('saveKioskAvatar()');
  assert.equal(run('saved.at(-1).avatar.skinColor'), 'skin-blue');
  assert.equal(run('headerAvatar.avatar.skinColor'), 'skin-blue');
  assert.equal(run('leaderboardRow.avatar.skinColor'), 'skin-blue');
  assert.equal(run("unlocks.includes('avatar_anlegen')"), false);
  await run('pick(); confirmKioskBuy()');
  assert.equal(run('state.kohle'), 200);
  assert.equal(run('shared.length'), 1);
  assert.equal(run('kioskAccount'), null);
});

test('switching from an owned suit to a motif costs only the motif and clears the pending purchase', async () => {
  const run = fixture();
  await run('refreshBrowserKioskCatalog()');
  run(`
    state.avatar = { ...defaultAvatar(), clothes: 'clothes-blazer-shirt', costume: 'costume-santa-suit' };
    state.ownedCosmetics = ['clothes-blazer-shirt', 'costume-santa-suit'];
    kioskDraft = cloneAvatar(state.avatar);
    kioskCategory = 'body'; kioskSlot = '';
    const bodyCards = kioskMatchingItems(kioskShopAccount());
    kioskCategory = 'top'; kioskSlot = 'clothesGraphic';
    const motifCards = kioskMatchingItems(kioskShopAccount());
    tryKioskItem(kioskItem('graphic-pizza'));
  `);
  assert.equal(run("bodyCards.some((entry) => entry.id === 'clothes-blazer-shirt')"), true);
  assert.equal(run("motifCards.some((entry) => entry.id === 'graphic-pizza')"), true);
  assert.equal(run("draftUnowned().map((slot) => kioskDraft[slot]).join()"), 'graphic-pizza');
  assert.equal(run('state.avatar.clothes'), 'clothes-blazer-shirt');
  assert.equal(run('kioskDraft.clothes'), 'top-tee');
  assert.equal(run('kioskDraft.costume'), 'costume-none');
  assert.equal(run('kioskDraft.clothesColor'), 'top-color-white');
  assert.equal(run('avatarOptions(kioskDraft).clothesVariant'), 'graphicShirt');
  assert.equal(run('avatarOptions(kioskDraft).clothesGraphicVariant'), 'pizza');
  assert.equal(run('avatarOptions(kioskDraft).clothesColor'), '1e3a6e');
  await run("openKioskBuy('graphic-pizza'); Promise.all([confirmKioskBuy(), confirmKioskBuy()])");
  assert.equal(run('state.kohle'), 265);
  assert.equal(run('state.totalKohleSpent'), 35);
  assert.equal(run('draftUnowned().length'), 0);
  assert.equal(run('shared.length'), 1);
  await run("kioskBuyOffer = kioskItem('graphic-pizza'); confirmKioskBuy()");
  assert.equal(run('state.kohle'), 265);
  await run('saveKioskAvatar()');
  assert.equal(run('saved.at(-1).avatar.clothesGraphic'), 'graphic-pizza');
  assert.equal(run('saved.at(-1).avatar.clothes'), 'top-tee');
  assert.equal(run('saved.at(-1).avatar.clothesColor'), 'top-color-white');
  assert.equal(run("unlocks.includes('avatar_anlegen')"), false);
});

test('a motif in an older purchase record can be equipped even if the owned list is missing it', async () => {
  const run = fixture();
  run("state.kioskPurchasedIds = ['graphic-pizza']; openKioskBuy('graphic-pizza'); tryKioskItem(kioskItem('graphic-pizza'))");
  assert.equal(run('kioskBuyOffer'), null);
  assert.equal(run('draftUnowned().length'), 0);
  await run('saveKioskAvatar()');
  assert.equal(run('state.kohle'), 300);
  assert.equal(run('state.avatar.clothesGraphic'), 'graphic-pizza');
});

test('a legacy browser avatar saves a changed standard part, updating the header and own leaderboard row after commit', async () => {
  const run = fixture();
  run(`
    state.avatar = { skinColor: 'skin-natural-03', hairStyle: 'hair-bald', eyes: '', expression: 'expr-neutral' };
    state.avatarCreated = true; // Older onboarding set this; it must not earn the shop achievement.
    kioskDraft = cloneAvatar(kioskShopAccount().avatar);
    renderHeaderAvatar();
    tryKioskItem(kioskItem('skin-natural-10'));
  `);
  assert.equal(run('headerAvatar.avatar.skinColor'), 'skin-natural-03');
  assert.equal(run('leaderboardRow.avatar.skinColor'), 'skin-natural-03');
  assert.equal(run('draftUnowned().length'), 0);
  await run('failSave = true; saveKioskAvatar()');
  assert.equal(run('state.avatar.skinColor'), 'skin-natural-03');
  assert.equal(run('state.x.kioskStandardAvatarSaved'), undefined);
  assert.equal(run('unlocks.length'), 0);
  await run('failSave = false; saveKioskAvatar()');
  assert.equal(run('state.avatar.hairStyle'), 'hair-none');
  assert.equal(run('state.avatar.mouth'), 'mouth-default');
  assert.equal(run('state.avatar.eyes'), 'eyes-default');
  assert.equal(run('headerAvatar.avatar.skinColor'), 'skin-natural-10');
  assert.equal(run('leaderboardRow.avatar.skinColor'), 'skin-natural-10');
  assert.equal(run('saved.at(-1).avatar.skinColor'), 'skin-natural-10');
  assert.equal(run('unlocks.join()'), 'avatar_anlegen');
  await run("tryKioskItem(kioskItem('skin-natural-03')); saveKioskAvatar()");
  assert.equal(run('unlocks.join()'), 'avatar_anlegen');
});

test('catalog categories contain every configured slot; Haut includes natural and fantasy colors', () => {
  const run = fixture();
  assert.equal(run(`
    kioskCategory = 'skin';
    const allSkin = kioskMatchingItems(kioskShopAccount());
    allSkin.length === 16 && allSkin.filter((item) => item.isCore).length === 10 &&
      allSkin.every((item) => item.slot === 'skinColor')
  `), true);
  assert.equal(run(`const auditCatalog = kioskShopAccount().catalog;
    auditCatalog.items.every((item) => auditCatalog.categories.some(({ id, groups }) =>
      id === item.category && groups.some(({ slot }) => slot === item.slot)
    ))`), true);
  assert.equal(run(`kioskShopAccount().catalog.categories.every((category) => {
    kioskCategory = category.id;
    kioskSlot = '';
    const entries = kioskMatchingItems(kioskShopAccount());
    return entries.every(({ slot }) => category.groups.some((group) => group.slot === slot)) &&
      category.groups.every(({ slot }) => entries.some((entry) => entry.slot === slot));
  })`), true);
  assert.equal(run(`
    kioskCategory = 'face'; kioskSlot = 'mouth';
    const mouths = kioskMatchingItems(kioskShopAccount());
    mouths.length > 0 && mouths.every((item) => item.slot === 'mouth')
  `), true);
});

test('the budget filter uses the current sale price and keeps owned parts that cost nothing to equip', () => {
  const run = fixture();
  const selection = (code) => run(`${code}
    kioskMatchingItems(kioskShopAccount()).map((entry) => entry.id).filter((id) => !id.startsWith('skin-natural')).join()`);
  assert.equal(selection(`
    kioskCategory = 'skin'; kioskBudgetOnly = true; state.kohle = 60;
    kioskBrowserConfig['skin-blue'] = { discount: { percent: 50, permanent: true } };
  `), 'skin-blue');
  assert.equal(selection('state.kohle = 59;'), '');
  assert.equal(selection("state.ownedCosmetics = ['skin-green'];"), 'skin-green');
  assert.equal(selection('state.kohle = 60; kioskOffersOnly = true;'), 'skin-blue');
  assert.equal(run("openKioskBuy('skin-blue'); confirm.disabled"), false);
  assert.equal(run("state.kohle = 59; openKioskBuy('skin-blue'); confirm.disabled"), true);
  assert.equal(run("state.kohle = 60; openKioskBuy('skin-blue'); confirm.disabled"), false);
});

test('funds, browser save failure, and rank restrictions do not charge or grant an item', async () => {
  const run = fixture();
  await run('refreshBrowserKioskCatalog()');
  await run('state.kohle = 50; pick(); confirmKioskBuy()');
  assert.equal(run('state.kohle'), 50);
  await run('state.kohle = 300; failSave = true; pick(); confirmKioskBuy()');
  assert.equal(run('state.kohle'), 300);
  assert.equal(run('kioskOwns("skin-blue")'), false);
  await run('state.prestige = 0; failSave = false; pick(); confirmKioskBuy()');
  assert.equal(run('state.kohle'), 300);
  assert.equal(run('saved.length'), 0);
});

test('Firebase season and discount windows are applied at their boundaries', () => {
  const run = fixture();
  run(`
    const start = Date.UTC(2026, 11, 18);
    const end = start + 3600000;
    const range = { startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString() };
    kioskBrowserConfig['season-0123456789abcdef'] = range;
    kioskBrowserConfig['skin-blue'] = {
      season: { eventId: 'season-0123456789abcdef' }, discount: { ...range, percent: 30 }
    };
    function item(time) { return kioskBrowserCatalog(time).items.find((offer) => offer.id === 'skin-blue'); }
  `);
  assert.equal(run('item(start - 1).isVisible'), false);
  assert.equal(run('item(start).isVisible'), true);
  assert.equal(run('item(start).price'), 84);
  assert.equal(run('item(end).isVisible'), false);
  assert.equal(run('item(end).price'), 120);
});

test('Firebase mode shows the gear only in admin view and manages cosmetics without an account API', async () => {
  const run = fixture();
  assert.equal(run('updateKioskGear(); gear.hidden'), true);
  assert.throws(() => run("kioskAdminRequest('list')"), { code: 'ADMIN' });
  assert.equal(run('admin = true; updateKioskGear(); gear.hidden'), false);

  const data = await run("kioskAdminRequest('list')");
  const original = data.items.find((item) => item.id === 'skin-blue');
  assert.equal(original.basePrice, 100);
  assert.equal(original.changed, true);
  const saved = await run(`kioskAdminRequest('saveItem', 'skin-blue', {
    name: 'Blau & Gold', description: 'Neu', icon: '🌟', isVisible: false,
    basePrice: 151, discount: { percent: 50, permanent: true }
  })`);
  assert.equal(saved.price, 76);
  assert.equal(saved.discountActive, true);
  assert.equal(saved.name, 'Blau & Gold');
  assert.equal(saved.isVisible, false);
  assert.equal(run('kioskBrowserCatalog().items.find(item => item.id === "skin-blue").price'), 76);
  const reset = await run("kioskAdminRequest('resetItem', 'skin-blue')");
  assert.equal(reset.basePrice, original.defaults.basePrice);
  assert.equal(reset.name, original.defaults.name);
  assert.equal(reset.changed, false);
  assert.equal(reset.version, saved.version + 1);
  assert.deepEqual(run('writes.map(row => row.id).join()'), 'skin-blue,skin-blue');
  assert.equal(run('preview = true; updateKioskGear(); gear.hidden'), true);
  assert.throws(() => run("kioskAdminRequest('resetItem', 'skin-blue')"), { code: 'ADMIN' });
});

test('Firebase mode stores, assigns and edits season events; denied writes leave the catalog intact', async () => {
  const run = fixture();
  const created = await run(`admin = true; kioskAdminRequest('saveSeason', '', {
    name: 'Winterfest', startsAt: '2026-12-18T00:00:00.000Z', endsAt: '2026-12-20T00:00:00.000Z'
  })`);
  assert.match(created.savedSeasonId, /^season-[a-f0-9]{16}$/);
  assert.equal(created.seasons[0].name, 'Winterfest');
  const id = JSON.stringify(created.savedSeasonId);
  const input = `{ name: 'Winterblau', description: '', basePrice: 100, season: { eventId: ${id} } }`;
  const saved = await run(`kioskAdminRequest('saveItem', 'skin-blue', ${input})`);
  assert.equal(saved.season.eventId, created.savedSeasonId);
  assert.equal(run(`kioskBrowserCatalog(Date.parse('2026-12-18T00:00:00Z')).items.find(item => item.id === 'skin-blue').isVisible`), true);
  await run(`kioskAdminRequest('saveSeason', ${id}, {
    name: 'Winterfest später', startsAt: '2026-12-19T00:00:00.000Z', endsAt: '2026-12-20T00:00:00.000Z'
  })`);
  assert.equal(run(`kioskBrowserCatalog(Date.parse('2026-12-18T00:00:00Z')).items.find(item => item.id === 'skin-blue').isVisible`), false);

  await assert.rejects(run("kioskAdminRequest('saveItem', 'skin-blue', { name: 'Ungültig', basePrice: 0 })"), { code: 'PRICE' });
  await assert.rejects(run("access.write = false; kioskAdminRequest('resetItem', 'skin-blue')"), { code: 'PERMISSION_DENIED' });
  assert.match(run("kioskAdminError({code:'PERMISSION_DENIED'})"), /Firebase/);
  assert.equal(run('writes.length'), 3);
  await assert.rejects(run("access.read = false; kioskAdminRequest('list')"), { code: 'RTDB_READ' });
  assert.equal(run("kioskBrowserAdminList().items.find(item => item.id === 'skin-blue').name"), 'Winterblau');
});
