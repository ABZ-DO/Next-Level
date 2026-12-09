const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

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
  for (const file of ['avatar-catalog', 'avatar-renderer', 'kiosk-browser', 'kiosk']) {
    run(readFileSync(`js/${file}.js`, 'utf8'));
  }
  run(`
    const saved = [];
    const shared = [];
    let failSave = false;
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
