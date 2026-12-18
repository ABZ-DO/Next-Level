const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { reconcileCatalogRewards } = require('../server/kiosk-service');
const { badgeBase } = require('../server/badge-redemption');
const { ACHIEVEMENT_XP } = require('../server/reward-catalog');

test('changed badge rewards top up existing grants and zero-reward badges once', () => {
  const account = {
    xp: 50, totalXP: 50, kohle: 5,
    grants: { 'badge:b_datenschutz': { xp: 50, kohle: 5 } }
  };
  const first = reconcileCatalogRewards(account, [
    { kind: 'badge', id: 'b_datenschutz', xp: 250, kohle: 25 },
    { kind: 'badge', id: 'b_d3fd1199ceff2988', xp: 100, kohle: 10, allowMissing: true },
    { kind: 'badge', id: 'b_unowned', xp: 100, kohle: 10 }
  ]);
  assert.deepEqual(first, { xp: 300, kohle: 30 });
  assert.equal(account.xp, 350);
  assert.equal(account.kohle, 35);
  const again = reconcileCatalogRewards(account, [
    { kind: 'badge', id: 'b_datenschutz', xp: 250, kohle: 25 },
    { kind: 'badge', id: 'b_d3fd1199ceff2988', xp: 100, kohle: 10, allowMissing: true }
  ]);
  assert.deepEqual(again, { xp: 0, kohle: 0 });
});

test('a boosted payout is not clawed back when the catalog stays lower', () => {
  const account = { xp: 100, totalXP: 100, kohle: 20, grants: { 'badge:b_boost': { xp: 100, kohle: 20 } } };
  assert.deepEqual(reconcileCatalogRewards(account, [
    { kind: 'badge', id: 'b_boost', xp: 50, kohle: 5 }
  ]), { xp: 0, kohle: 0 });
  assert.equal(account.xp, 100);
});

test('a freshly granted catalog amount is not paid a second time', () => {
  const account = { xp: 100, totalXP: 100, kohle: 10, grants: {} };
  assert.deepEqual(reconcileCatalogRewards(account, [
    { kind: 'badge', id: 'b_new', xp: 100, kohle: 10, seen: { xp: 100, kohle: 10 } }
  ]), { xp: 0, kohle: 0 });
});

test('birthday and Gronkh rewards match the shipped catalog', () => {
  assert.deepEqual(badgeBase('b_d3fd1199ceff2988', null), { xp: 100, kohle: 10, repeatable: false });
  assert.equal(badgeBase('b_95c1d6fbb9bfa46f', null).kohle, 125);
  assert.equal(badgeBase('b_95c1d6fbb9bfa46f', null).xp, 100);
});

test('achievement catalog matches the browser definitions', () => {
  const source = readFileSync('js/app.js', 'utf8');
  const block = source.match(/const ACHIEVEMENTS = \[([\s\S]*?)\n\];/)[1];
  const shipped = Object.fromEntries([...block.matchAll(/id: '([^']+)'[\s\S]*?xp: (\d+)/g)].map((match) => [match[1], Number(match[2])]));
  assert.deepEqual(ACHIEVEMENT_XP, shipped);
});
