'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Rissa = require('../rissa.cjs');
const { roster } = require('../motore.cjs');
const { superMove } = require('../public/formato-rissa.js');

const players = (n) =>
  Array.from({ length: n }, (_, i) => ({ uid: i + 1, name: 'Collega ' + (i + 1), pick: i }));
const format = (extra) =>
  Rissa.formatFor({ format: { lan: 5, bots: 3, empty: 'skip', groupSize: 0, ...extra } });

test('Posti, ondate e bot rifiutano dati incoerenti', () => {
  for (const invalid of [
    { lan: 0 },
    { lan: 12 },
    { lan: 1, bots: 0 },
    { lan: '3' },
    { bots: -1 },
    { bots: 1.5 },
    { groupSize: 1 },
    { groupSize: 9 },
    { empty: 'unknown' },
    { picks: [6, 6] },
    { picks: [14] },
    { picks: [0, 1, 2, 3] },
    { picks: '2' },
    { picks: [null] },
    { listed: 'no' },
  ]) {
    assert.throws(() => format(invalid), { status: 400 });
  }
});
test('Ogni formazione da 2 a 14 ha personaggi unici e ingressi sul ring', () => {
  for (let n = 2; n <= roster.length; n++) {
    for (let size = 2; size <= n; size++) {
      const game = new Rissa(
        players(1),
        false,
        format({ lan: 1, bots: n - 1, groupSize: size === n ? 0 : size }),
      );
      assert.equal(new Set(game.people.map((f) => f.pick)).size, n);
      const spots = new Set();
      game.order.forEach((f, i) => {
        assert.equal(f.enter, Math.floor(i / size) * 45);
        assert.ok(f.x >= 65 && f.x <= 1215 && f.y >= 278 && f.y <= 618);
        spots.add([f.enter, f.x, f.y].join('/'));
      });
      assert.equal(spots.size, n);
    }
  }
});
test('Bot scelti, sorteggio e rimpiazzi rispettano tutti i posti dei colleghi', () => {
  for (const empty of ['skip', 'fill']) {
    for (let j = 0; j < 20; j++) {
      const g = new Rissa(players(3), true, format({ empty, picks: [13, 7], groupSize: 3 }));
      const n = empty === 'skip' ? 6 : 8;
      assert.equal(g.people.length, n);
      assert.deepEqual(
        g.people.slice(3, 5).map((f) => f.pick),
        [13, 7],
      );
      assert.equal(new Set(g.people.map((p) => p.pick)).size, n);
      const counts = g.counts();
      assert.equal(counts.lan + counts.bots, 3);
      assert.equal(counts.waiting, n - 3);
      g.time = 540;
      assert.deepEqual(g.counts(), { lan: 3, bots: n - 3, waiting: 0, out: 0 });
      g.out(g.people[0]);
      assert.deepEqual(g.snapshot().counts, { lan: 2, bots: n - 3, waiting: 0, out: 1 });
    }
  }
});
function strike(offsets, modify = () => {}, pick = 0) {
  const seats = players(offsets.length + 1);
  seats.forEach((p, i) => (p.pick = (pick + i) % roster.length));
  const g = new Rissa(seats, false, format({ lan: seats.length, bots: 0 }));
  g.time = 300;
  const inputs = new Map();
  for (const [i, f] of g.people.entries()) {
    const [dx, dy] = i ? offsets[i - 1] : [0, 0];
    f.x = 640 + dx;
    f.y = 440 + dy;
    f.mp = 100;
    inputs.set(f.uid, i ? 0 : 128);
  }
  modify(g.people, inputs);
  g.tick(inputs);
  return g;
}
test('Tutte le 14 super colpiscono davanti, dietro e nelle corsie adiacenti con danno decrescente', () => {
  const offsets = [
    [95, 0],
    [-95, 0],
    [0, 80],
    [0, -80],
    [-225, 0],
    [300, 0],
    [-301, 0],
    [0, 168],
  ];
  for (let i = 0; i < roster.length; i++) {
    const g = strike(offsets, () => {}, i);
    assert.deepEqual(
      g.people.slice(1).map((f) => 500 - f.hp),
      [160, 160, 160, 160, 130, 100, 0, 0],
      roster[i].name,
    );
    assert.equal(g.people[0].mp, 0);
    const hits = g.events.filter((e) => e[1] === 'hit' && e[6] === 0);
    assert.equal(hits.length, 6);
    for (let n = 0; n < 12; n++) g.tick(new Map(g.people.map((p) => [p.uid, 0])));
    assert.equal(g.people[1].hp, 340);
  }
});
test('La super supera guardia e recupero dopo il pugno. Scudo, scatto e tregua fra super proteggono', () => {
  const g = strike(
    [
      [90, 0],
      [-90, 0],
      [0, 80],
      [0, -80],
      [145, 0],
    ],
    ([, guard, hurt, spawn, dash, other], inputs) => {
      inputs.set(guard.uid, 256);
      hurt.inv = 20;
      spawn.enter = 285;
      dash.protected = dash.inv = 12;
      other.protected = other.inv = 20;
    },
  );
  assert.deepEqual(
    g.people.slice(1).map((f) => f.hp),
    [340, 340, 500, 500, 500],
  );
  assert.equal(superMove.close, 160);
});
test('La super di un bot fa meno danni e la protezione contro una seconda super scade', () => {
  const g = strike([[90, 0]]);
  const [a, b] = g.people;
  a.uid = 0;
  g.hit(a, b, 160, 20);
  assert.equal(b.hp, 340);
  for (let j = 0; j < 25; j++)
    g.tick(
      new Map([
        [0, 0],
        [b.uid, 0],
      ]),
    );
  assert.equal(b.protected, 0);
  a.action = 'ult';
  g.hit(a, b, 160, 20);
  assert.equal(b.hp, 225);
});

test('Guardia, scatto e super simultanei proteggono indipendentemente dallo slot', () => {
  for (const index of [0, 1])
    for (const [attack, defense, damage] of [
      [16, 256, 4],
      [128, 512, 0],
      [128, 128, 0],
    ]) {
      const g = new Rissa(players(2), false, format({ lan: 2, bots: 0 }));
      g.time = 300;
      const a = g.people[index],
        b = g.people[1 - index];
      Object.assign(a, { x: 520, y: 440, mp: 100 });
      Object.assign(b, { x: 620, y: 440, mp: 100 });
      g.tick(
        new Map([
          [a.uid, attack],
          [b.uid, defense],
        ]),
      );
      assert.equal(b.hp, 500 - damage);
      if (defense === 128) {
        assert.equal(a.ults, 1);
        assert.equal(b.ults, 1);
        assert.equal(a.hp, 500);
      }
    }
});
test('Una doppia eliminazione al bordo chiude la rissa senza punti vita negativi', () => {
  const g = new Rissa(players(2), false, format({ lan: 2, bots: 0 }));
  g.time = 8000;
  for (const f of g.people) Object.assign(f, { hp: 3, x: f.i ? 1100 : 120 });
  g.tick(
    new Map([
      [1, 0],
      [2, 0],
    ]),
  );
  assert.equal(g.finished, true);
  assert.deepEqual(
    g.people.map((f) => f.hp),
    [0, 0],
  );
  assert.equal(new Set(g.ranking).size, 2);
});
