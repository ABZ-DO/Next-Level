const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const app = readFileSync('js/app.js', 'utf8');
const leaderboard = readFileSync('js/leaderboard.js', 'utf8');
const view = readFileSync('views/onboarding.html', 'utf8');
const block = (source, start, end) => source.slice(source.indexOf(start), source.indexOf(end));

test('the first paint hides onboarding and registration offers PIN submission and the standard skin', () => {
  assert.match(view, /<div id="onboarding" class="hidden">/);
  const pin = block(view, 'id="obStepSetPin"', 'id="obStepCode"');
  assert.match(pin, /<form onsubmit="[^"]*obSaveWizardPin\(\)"/);
  assert.match(pin, /type="submit"[^>]*>Weiter/);
  assert.match(app, /skin-natural-03', 'Hautton 03 \(Standard\)'/);
  const registration = block(app, 'async function obFinishNew', 'function obEnterApp');
  assert.match(registration, /grantStarterRewards\(\)/);
  assert.doesNotMatch(registration, /recordAvatarCreation\(/);
});

test('rarity color thresholds use the exact fraction and tooltip uses the sample size', () => {
  const state = {};
  const context = vm.createContext({ state, NLSecurity: {
    sha256: (value) => createHash('sha256').update(value).digest('hex')
  } });
  vm.runInContext(block(app, 'function getRarityClass', 'function computeRarityFromEntries'), context);
  const run = (source) => vm.runInContext(source, context);
  assert.equal(run('[100, 80, 79.9, 60, 59.9, 40, 39.9, 20, 19.9, 0].map(getRarityClass).join()'),
    'rarity-very-common,rarity-very-common,rarity-common,rarity-common,rarity-uncommon,rarity-uncommon,rarity-rare,rarity-rare,rarity-very-rare,rarity-very-rare');
  run(`liveRarityAggregate = { achievement: { total: 9, counts: { [rarityAwardKey('achievement','secret')]: 2 } } };`);
  assert.equal(run("showcaseRarity('secret').className"), 'rarity-rare');
  assert.match(run("showcaseRarity('secret').tooltip"), /2 von 9/);
});

test('showcase hover suppresses secret achievement descriptions, including old rows with no secret flag', () => {
  const context = vm.createContext({
    getAchById: (id) => id === 'secret' ? { desc: 'Spoiler', isSpecialSecret: true } : { desc: 'Beschreibbar' }
  });
  vm.runInContext(block(leaderboard, 'function lbShowcaseDescription', 'function lbPublicHighlights'), context);
  assert.equal(context.lbShowcaseDescription({ id: 'secret' }), '');
  assert.equal(context.lbShowcaseDescription({ id: 'unknown', secret: true }), '');
  assert.equal(context.lbShowcaseDescription({ id: 'public' }), 'Beschreibbar');
});
