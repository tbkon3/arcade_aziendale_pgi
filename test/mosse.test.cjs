'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { duel, step, roster } = require('../motore.cjs');
const turn = require('../public/scenari.js');

function superMove(index, right, guard = false) {
  const opp = (index + 2) % roster.length;
  const g = duel(right ? opp : index, right ? index : opp, 991);
  g.phase = 'fight';
  g.f1.x = 290;
  g.f2.x = 935;
  const [actor, target] = right ? [g.f2, g.f1] : [g.f1, g.f2];
  actor.meter = 100;
  for (let i = 0; i < 390; i++) {
    const input = (i === 2 ? 128 : 0) | (guard && i < 4 ? 4 : 0);
    step(g, right ? 0 : input, right ? input : 0);
  }
  assert.equal(actor.stats.ults, 1);
  assert.ok(Number.isFinite(target.hp) && target.hp < 1000);
  assert.ok(!['ult', 'ultPrep'].includes(actor.state));
  return { hp: target.hp, raptor: actor.raptor };
}
test('Ogni personaggio ha uno scenario e una super utilizzabile da entrambi i lati', () => {
  assert.equal(turn.count, roster.length);
  for (let i = 0; i < roster.length; i++)
    assert.deepEqual(superMove(i, false), superMove(i, true), roster[i].name);
});
test('Salsa può partire in parata e scegliere il muletto a parità di danni', () => {
  for (const right of [false, true]) {
    const bike = superMove(7, right),
      fork = superMove(7, right, true);
    assert.equal(bike.raptor, true);
    assert.equal(fork.raptor, false);
    assert.equal(fork.hp, bike.hp);
  }
});
