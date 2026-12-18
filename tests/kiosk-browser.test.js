const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const { CATEGORIES, ITEMS } = require('../server/catalog');
const { createKioskService } = require('../server/kiosk-service');
const app = readFileSync('js/app.js', 'utf8');

function fixture() {
  const context = vm.createContext({
    state: { name: 'Kiosk-Test', prestige: 1, kohle: 300, x: {} },
    document: { addEventListener() {}, getElementById() {} },
    localStorage: { getItem() { return null; } },
    _db: { ref: (path) => {
      assert.equal(path, 'kioskCatalog');
      return { once: async () => ({ val: () => ({ 'skin-blue': { basePrice: 100 } }) }) };
    } },
    nlNetworkDeadline: (work) => work,
    addEventListener() {},
    nlUsesDirectFirebase: () => true,
    showToast() {}
  });
  context.window = context;
  const run = (source) => vm.runInContext(source, context);
  for (const file of ['security', 'avatar-catalog', 'avatar-renderer', 'kiosk-browser', 'kiosk']) {
    run(readFileSync(`js/${file}.js`, 'utf8'));
  }
  run(`
    const saved = [];
    const shared = [];
    let failSave = false;
    const header = {};
    const podium = [];
    const avatarUnlocks = [];
    state.avatar = defaultAvatar();
    kioskDraft = cloneAvatar(state.avatar);
    kioskApi = () => { throw new Error('PIN API must not be used by the browser shop'); };
    renderKiosk = () => {};
    function saveState() {
      if (failSave) throw new Error('Browser storage is full');
      saved.push(JSON.parse(JSON.stringify(state)));
    }
    function nlAfterPurchase(item, price, sharing) { shared.push({ id: item.id, price, sharing }); }
    function pick() { kioskBuyOffer = kioskItem('skin-blue'); kioskBuyId = 'skin-blue'; }
    function render() { header.avatar = normalizeSavedKioskAvatar(state.avatar); }
    function syncOwnLeaderboardAvatar() { podium.push(normalizeSavedKioskAvatar(state.avatar)); }
    function checkAchievements({ ids }) {
      if (!ids.includes('avatar_anlegen') || !state.x?.kioskStandardAvatarSaved || avatarUnlocks.length) return [];
      avatarUnlocks.push('avatar_anlegen');
      return [{ id: 'avatar_anlegen' }];
    }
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
  await run('pick(); confirmKioskBuy()');
  assert.equal(run('state.kohle'), 200);
  assert.equal(run('shared.length'), 1);
  assert.equal(run('kioskAccount'), null);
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

test('a partial older browser avatar survives an explicit save and reload, but a try-on and failed save stay private', async () => {
  const run = fixture();
  run(`
    state.avatar = NLSecurity.sanitizeAvatar({ schemaVersion: 2, style: 'avataaars', hairStyle: 'hair-long' });
    kioskDraft = cloneAvatar(kioskShopAccount().avatar);
    state.avatarCreated = true; // Onboarding was already completed.
    render();
    tryKioskItem(kioskItem('skin-natural-08'));
  `);
  assert.equal(run('header.avatar.skinColor'), 'skin-natural-03');
  assert.equal(run('saved.length + podium.length + avatarUnlocks.length'), 0);
  await run('failSave = true; saveKioskAvatar()');
  assert.equal(run('avatarUnlocks.length'), 0);
  assert.equal(run('state.x.kioskStandardAvatarSaved'), undefined);
  assert.equal(run('kioskDraft.skinColor'), 'skin-natural-08');
  await run('failSave = false; saveKioskAvatar()');
  assert.equal(run('saved.at(-1).avatar.skinColor'), 'skin-natural-08');
  assert.equal(run('header.avatar.skinColor'), 'skin-natural-08');
  assert.equal(run('podium.at(-1).skinColor'), 'skin-natural-08');
  assert.equal(run('avatarUnlocks.length'), 1);
  run(`
    state.avatar = NLSecurity.sanitizeAvatar(JSON.parse(JSON.stringify(saved.at(-1).avatar)));
    kioskDraft = cloneAvatar(kioskShopAccount().avatar);
    render();
  `);
  assert.equal(run('draftDirty()'), false);
  assert.equal(run('header.avatar.skinColor'), 'skin-natural-08');
  assert.equal(run('header.avatar.hairStyle'), 'hair-long');
  await run('saveKioskAvatar()');
  assert.equal(run('podium.length'), 1);
});

test('only an opted-in avatar save publishes the saved look through the live leaderboard uploader', async () => {
  const run = fixture();
  run(readFileSync('js/firebase-api.js', 'utf8'));
  run(app.match(/function saveState\(\{[\s\S]*?\n\}/)[0]);
  run(`
    const uploads = [];
    const upload = window.firebaseUploadScore;
    let storage;
    let row = { name: state.name };
    let writes = 0;
    let _resetting = false;
    window.firebaseUploadScore = (st) => {
      const request = upload(st);
      uploads.push(request);
      return request;
    };
    localStorage.setItem = (key, raw) => { storage = JSON.parse(raw); };
    function persistableState() { return JSON.stringify(state); }
    function leaderboardLeavePending() { return false; }
    _db.ref = () => ({
      once: async () => ({ val: () => row }),
      async transaction(update) { row = update(row); writes++; return { committed: true }; }
    });
    tryKioskItem(kioskItem('skin-natural-04'));
  `);
  assert.equal(run('uploads.length'), 0);
  await run('saveKioskAvatar(); Promise.all(uploads)');
  assert.equal(run('storage.avatar.skinColor'), 'skin-natural-04');
  assert.equal(run('writes'), 0);
  await run(`
    state.lbConsent = true;
    tryKioskItem(kioskItem('skin-natural-05'));
    saveKioskAvatar();
    Promise.all(uploads);
  `);
  assert.equal(run('row.avatar.skinColor'), 'skin-natural-05');
  assert.equal(run('writes'), 1);
});

test('a purchased graphic saves without a second purchase and does not qualify via the automatic free shirt', async () => {
  const run = fixture();
  run(`
    const graphic = kioskShopAccount().catalog.items.find((item) => item.slot === 'clothesGraphic' && item.basePrice > 0);
    state.ownedCosmetics = [graphic.id];
    state.avatar.clothes = 'top-hoodie';
    kioskDraft = cloneAvatar(state.avatar);
    kioskDraft = kioskLookWith(graphic);
  `);
  await run('saveKioskAvatar()');
  assert.equal(run('state.avatar.clothes'), 'top-tee');
  assert.equal(run('state.avatar.clothesGraphic'), run('graphic.id'));
  assert.equal(run('state.avatar.clothesColor'), 'top-color-white');
  assert.equal(run('avatarOptions(state.avatar).clothesColor'), '1e3a6e');
  assert.equal(run('state.ownedCosmetics.length'), 1);
  assert.equal(run('avatarUnlocks.length'), 0);
});

test('both catalogs place all fantasy tones under Haut; budget uses the live discounted price and resets the page', async () => {
  const run = fixture();
  const config = { 'skin-blue': { discount: { permanent: true, percent: 50 } } };
  const service = createKioskService({ async get() {}, async put() {}, async getConfig() { return config; } }, { now: Date.now });
  const pin = await service.open('Palette');
  run(`
    const grid = {
      set textContent(_) { this.cards = []; },
      appendChild(card) { this.cards.push(card); },
      querySelectorAll() { return []; }
    };
    const pager = {};
    const toggle = { classList: { toggle() {} }, setAttribute(key, value) { this[key] = value; } };
    document.createElement = () => ({
      classList: { add() {}, toggle() {} }, dataset: {}, addEventListener() {}, appendChild() {}, append() {}, setAttribute() {}
    });
    document.getElementById = (id) => ({ kioskGrid: grid, kioskPages: pager, kioskBudgetOnly: toggle }[id]);
    kioskBrowserConfig['skin-blue'] = { discount: { permanent: true, percent: 50 } };
    kioskBrowserCatalogCache = null;
    function displayedIds() { return grid.cards.map((card) => card.dataset.cosmeticId); }
    function skinShelf() {
      kioskCategory = 'skin'; kioskSlot = 'skinColor'; kioskPage = 2;
      renderKioskCards();
      return displayedIds().join(',');
    }
  `);
  const expectedColors = ITEMS.filter((item) => item.category === 'skin').map((item) => item.id);
  assert.equal(CATEGORIES.find((category) => category.id === 'skin').groups[0].slot, 'skinColor');
  assert.equal(run('kioskPage = 2; renderKioskCards(); displayedIds().includes("skin-teal")'), true);
  assert.equal(run('skinShelf()'), expectedColors.join(','));
  assert.equal(run('pager.hidden'), true);
  assert.equal(run('kioskPage'), 1);
  assert.equal(run("state.kohle = 60; kioskPage = 3; setKioskBudgetOnly(true); toggle['aria-pressed']"), 'true');
  assert.equal(run('kioskPage'), 1);
  assert.equal(run('grid.cards.map((card) => card.dataset.cosmeticId).join(",")'), expectedColors.slice(0, 11).join(','));
  run(`nlUsesDirectFirebase = () => false; kioskAccount = ${JSON.stringify(pin)}; kioskBudgetOnly = false;`);
  assert.equal(run('skinShelf()'), expectedColors.join(','));
  assert.equal(run(`kioskAccount.kohle = 60; kioskAccount.ownedIds = ['skin-teal']; setKioskBudgetOnly(true); displayedIds().join(',')`),
    [...expectedColors.slice(0, 11), 'skin-teal'].join(','));
  assert.match(app, /id: 'avatar_anlegen',\s+group: 'misc'/);
});
