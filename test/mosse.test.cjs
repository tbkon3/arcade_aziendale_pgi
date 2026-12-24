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

test('La battuta di fine super ha spazio al primo KO e resta al podio al secondo', () => {
  for (const id of [1, 4])
    for (const wins of [0, 1]) {
      const g = duel(id, 12, 17);
      g.phase = 'fight';
      g.f1.x = 270;
      g.f2.x = 900;
      g.f1.meter = 100;
      g.f1.wins = wins;
      g.f2.hp = 10;
      for (let i = 0; i < 800 && g.phase !== 'roundEnd'; i++) step(g, i === 2 ? 128 : 0, 0);
      assert.equal(g.phase, 'roundEnd');
      assert.equal(g.f1.wins, wins + 1);
      assert.equal(g.voceFinale === g.f1, !wins);
      assert.equal(g.f1.bubble.text, g.f1.ch.lines.win);
    }
});

test('Il minutino mantiene nove colpi agli angoli, senza lasciare Barbara sospesa', () => {
  for (const right of [true, false]) {
    const g = duel(right ? 12 : 4, right ? 4 : 12, 73);
    g.phase = 'fight';
    const attacker = right ? g.f2 : g.f1,
      target = right ? g.f1 : g.f2;
    attacker.x = 640;
    target.x = right ? 61 : 1219;
    attacker.meter = 100;
    for (let i = 0; i < 380; i++) {
      const m = i === 2 ? 128 : 0;
      step(g, right ? 0 : m, right ? m : 0);
      assert.ok(attacker.x > 0 && attacker.x < 1280 && Number.isFinite(attacker.y));
    }
    assert.equal(attacker.stats.maxCombo, 9);
    assert.equal(target.hp, 744);
    assert.equal(attacker.noGrav, false);
    assert.equal(attacker.grounded, true);
    assert.equal(g.props.length, 0);
  }
});

test('Lescio conserva la super delle call e usa la nuova battuta solo con la speciale', () => {
  for (const right of [false, true])
    for (const [x, expected] of [
      [405, 928],
      [920, 936],
      [1190, 944],
    ])
      for (const mask of [64, 128]) {
        const g = duel(right ? 7 : 2, right ? 2 : 7, 9);
        const [actor, target] = right ? [g.f2, g.f1] : [g.f1, g.f2];
        g.phase = 'fight';
        actor.x = right ? 1010 : 270;
        target.x = right ? 1280 - x : x;
        actor.meter = 100;
        const lines = new Set();
        for (let i = 0; i < 430; i++) {
          const input = i === 2 ? mask : 0;
          step(g, right ? 0 : input, right ? input : 0);
          if (actor.bubble) lines.add(actor.bubble.text);
        }
        assert.equal(target.hp, mask === 64 ? expected : 915);
        assert.equal(actor.ch.ultName, 'LA CALL PER ORGANIZZARE LA CALL');
        assert.equal(actor.ch.specialName, 'Ero nell’altra call!');
        assert.equal(lines.has(actor.ch.lines.special), mask === 64);
        assert.equal(lines.has(actor.ch.lines.closeCall), mask === 64);
        assert.equal(lines.has(actor.ch.lines.ult), mask === 128);
        assert.equal(g.props.length, 0);
      }
});

test('Valanga e bilancio arrivano integri agli angoli, a sinistra e a destra', () => {
  for (const id of [1, 9])
    for (const right of [false, true])
      for (const distance of [210, 565]) {
        const g = duel(right ? 12 : id, right ? id : 12, 73);
        g.phase = 'fight';
        const [actor, target] = right ? [g.f2, g.f1] : [g.f1, g.f2];
        actor.x = 640;
        target.x = 640 + (right ? -distance : distance);
        actor.meter = 100;
        let first;
        for (let i = 0; i < 395; i++) {
          const m = i === 2 ? 128 : 0;
          step(g, right ? 0 : m, right ? m : 0);
          if (first === undefined && target.hp < 1000) first = actor.ultT;
        }
        assert.equal(target.hp, id === 1 ? 780 : 725);
        assert.equal(actor.stats.maxCombo, id === 1 ? 1 : 14);
        if (id === 1) assert.equal(first, 76);
        assert.equal(g.props.length, 0);
      }
});
test('Da uno a cinque round vinti, durata, vita e super a inizio round', () => {
  for (const wins of [1, 2, 3, 4, 5]) {
    const g = duel(0, 1, 16, {
      wins,
      hp: 725,
      seconds: 15,
      startMeter: 63,
      carry: false,
      autoBlock: false,
    });
    assert.equal(g.autoBlock, false);
    for (let n = 0; n < wins; n++) {
      assert.equal(g.timer, 15);
      assert.equal(g.f1.hp, 725);
      assert.equal(g.f2.meter, 63);
      g.f2.meter = 0;
      g.phase = 'fight';
      g.endRoundWith(g.f1);
      for (let i = 0; i < 126 && g.phase === 'roundEnd'; i++) step(g, 0, 0);
      assert.equal(g.phase, n === wins - 1 ? 'over' : 'intro');
    }
  }
});

test('Spareggio a tempo scaduto riproducibile, indipendente dai punti precedenti e senza vantaggio fisso al primo', () => {
  const winners = [];
  for (const seed of [17, 1350, 3200, 12700]) {
    const both = [0, 99000].map((score) => {
      const g = duel(1, 2, seed);
      g.f1.score = score;
      g.startRound();
      g.phase = 'timeup';
      g.phaseT = 99;
      step(g, 0, 0);
      return g.winner.side;
    });
    assert.equal(...both);
    winners.push(both[0]);
  }
  assert.equal(new Set(winners).size, 2);
});
