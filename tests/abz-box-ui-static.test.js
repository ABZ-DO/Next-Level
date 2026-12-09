const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const app = fs.readFileSync('js/app.js', 'utf8');
const section = app.slice(app.indexOf('function initSocial()'), app.indexOf('function showModuleStatsLive()'));

test('browser-only ABZ-Box lists eligible names, waits when empty, and books its local reward once', async () => {
  const date = '2026-12-09';
  const elements = {
    abzBoxBtn: {}, abzBoxInfo: {}, abzBoxCard: {}, socialActivityStatus: {},
    socialActivityList: { replaceChildren(...children) { this.children = children; } }
  };
  const calls = [];
  const rewards = [];
  let activeNames = [];
  let sentToday = false;
  const ctx = vm.createContext({
    state: { name: 'Test' }, kioskSigningOut: false, kioskNeedsPin: false, kioskAccount: null,
    document: {
      hidden: false, getElementById: (id) => elements[id], addEventListener() {},
      createElement: () => ({})
    },
    Date: { now: () => Date.parse(`${date}T12:00Z`) },
    setInterval() {}, setTimeout() {}, render() {}, saveState() {}, showToast() {},
    nlUsesDirectFirebase: () => true,
    awardXp: (xp, { kohle }) => rewards.push([xp, kohle]),
    kioskApi: () => assert.fail('No account API is available in static mode'),
    firebaseDirectAbzBox: async (name, day, method) => {
      assert.equal(name, 'Test');
      assert.equal(day, date);
      calls.push(method);
      const sent = method === 'POST' && !sentToday && activeNames.length > 0;
      if (sent) sentToday = true;
      return { date, sentToday, sent, gifts: 0, count: sent ? activeNames.length : 0, activeNames };
    }
  });
  ctx.window = ctx;
  const run = (source) => vm.runInContext(source, ctx);
  run(section);
  await run('initSocial(); abzBoxRefresh');
  assert.equal(elements.abzBoxBtn.disabled, true);
  assert.match(elements.abzBoxInfo.textContent, /außer dir noch niemand aktiv/);
  await run('sendAbzBox()');
  assert.deepEqual(calls, ['GET']);
  assert.deepEqual(rewards, []);

  activeNames = ['Alex', 'Sam'];
  await run('pollAbzBox()');
  assert.equal(elements.abzBoxBtn.disabled, false);
  assert.deepEqual(elements.socialActivityList.children.map((item) => item.textContent), activeNames);
  await run('sendAbzBox()');
  assert.deepEqual(rewards, [[50, 10]]);
  assert.equal(elements.abzBoxCard.hidden, true);
  assert.equal(elements.socialActivityList.hidden, false);
  await run('pollAbzBox()');
  assert.deepEqual(rewards, [[50, 10]]);
});
