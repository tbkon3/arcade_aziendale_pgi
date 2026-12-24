'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { duel, step, roster } = require('../motore.cjs');

function duelFromSide(id, target, right, gap) {
  const g = duel(right ? target : id, right ? id : target, 991);
  g.phase = 'fight';
  const [a, b] = right ? [g.f2, g.f1] : [g.f1, g.f2];
  b.x = right ? 60 : 1220;
  a.x = b.x + (right ? gap : -gap);
  const play = (attack, guard) => step(g, right ? guard : attack, right ? attack : guard);
  return { a, b, play };
}

test('In angolo le speciali frontali non aggirano la guardia, anche a bruciapelo', () => {
  for (let id = 0; id < roster.length; id++)
    for (let target = 0; target < roster.length; target++) {
      for (const right of [false, true]) {
        const { b, play } = duelFromSide(id, target, right, 90);
        for (let t = 0; t < 300; t++) {
          const hp = b.hp;
          play((t >= 2 && (t - 2) % 5 === 0 ? 64 : 0) | (right ? 1 : 2), 4);
          if (b.hp < hp)
            assert.equal(b.state, 'blockstun', roster[id].name + ' contro ' + roster[target].name);
        }
        assert.ok(b.stats.blocks > 0, roster[id].name);
      }
    }
});

test('Contro il muro si può parare dopo il doppio pugno di Milanovski', () => {
  for (const right of [false, true])
    for (let target = 0; target < roster.length; target++) {
      const { a, b, play } = duelFromSide(10, target, right, 90);
      for (let i = 0; i < 1200; i++) play(i >= 2 && (i - 2) % 5 === 0 ? 16 : 0, i >= 15 ? 4 : 0);
      assert.ok(b.stats.blocks > 0 && b.hp > 0);
      assert.equal(a.stats.maxCombo, 2);
    }
});

test('Onde e slide raggiungono il bersaglio prima del colpo finale anche a fondo schermo', () => {
  for (const [id, damage] of [
    [3, 240],
    [10, 210],
  ])
    for (const right of [false, true])
      for (const gap of [90, 540, 800, 1020, 1160]) {
        const { a, b, play } = duelFromSide(id, 11, right, gap);
        a.meter = 100;
        for (let t = 0; t < 440; t++) play(t === 2 ? 128 : 0, 0);
        assert.equal(a.stats.maxCombo, id === 3 ? 18 : 16);
        assert.equal(1000 - b.hp, damage, roster[id].name + ' a ' + gap);
      }
});

test('Due super simultanee hanno priorità riproducibile, alternata tra i round', () => {
  function first(id, seed, round) {
    const g = duel(id, id, seed);
    g.phase = 'fight';
    g.round = round;
    g.f1.meter = g.f2.meter = 100;
    for (let i = 0; i < 8; i++) step(g, i === 2 ? 128 : 0, i === 2 ? 128 : 0);
    assert.equal(g.f1.meter + g.f2.meter, 100);
    return g.f1.meter === 0;
  }
  for (let id = 0; id < roster.length; id++) {
    const priority = first(id, 1, 1);
    assert.equal(first(id, 1, 1), priority);
    assert.notEqual(first(id, 1, 2), priority);
    assert.notEqual(first(id, 2, 1), priority);
  }
});
