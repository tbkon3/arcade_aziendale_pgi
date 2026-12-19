'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const T = require('../tornei.cjs');
function event(n, kind = 'ko', size = 4, pass = 2) {
  const t = T.create({ kind, name: 'Coffee Cup', limit: 64, size, pass });
  for (let i = 1; i <= n; i++) T.enroll(t, i, true);
  T.begin(t);
  return t;
}
function run(t) {
  let rounds = 0;
  while (!t.champion) {
    const next = t.matches.filter((m) => m.state === 'ready'),
      players = next.flatMap((m) => [m.a, m.b]);
    assert.ok(next.length > 0 && rounds++ < 100);
    assert.equal(new Set(players).size, players.length);
    for (const [i, m] of next.entries()) T.finish(t, m, i % 2 ? [1, 2] : [2, 0]);
  }
  assert.equal(t.phase, 'done');
  assert.ok(t.players.includes(t.champion));
  assert.equal(new Set(t.matches.map((m) => m.id)).size, t.matches.length);
  assert.ok(t.matches.every((m) => m.winner));
  assert.throws(() => T.finish(t, t.matches[0], [2, 1]));
}
test('Eliminazione diretta da 2 a 64 iscritti, posti liberi e risultati duplicati', () => {
  for (let n = 2; n <= 64; n++) {
    const t = event(n);
    run(t);
    assert.equal(t.matches.filter((m) => m.state === 'done').length, n - 1);
  }
});
test('Sola andata, un solo match per volta per persona, passaggio al tabellone', () => {
  for (let n = 4; n <= 36; n++)
    for (const [size, pass] of [
      [4, 2],
      [5, 2],
      [3, 1],
      [6, 3],
    ]) {
      if (Math.ceil(n / size) * pass >= n || Math.ceil(n / size) * pass < 2) continue;
      const t = event(n, 'groups', size, pass);
      const pairs = t.matches.map((m) => [m.a, m.b].sort().join('-'));
      assert.equal(new Set(pairs).size, pairs.length);
      assert.equal(
        pairs.length,
        t.groups.reduce((s, g) => s + (g.length * (g.length - 1)) / 2, 0),
      );
      run(t);
      const expected = t.groups.flatMap((_, i) =>
        T.standings(t, i + 1)
          .slice(0, pass)
          .map((s) => s.id),
      );
      const actual = t.matches
        .filter((m) => !m.group && m.round === 1)
        .flatMap((m) => [m.a, m.b])
        .filter(Boolean);
      assert.deepEqual(actual.sort(), expected.sort());
    }
});
test('Podio per la finale, le semifinali con passaggi gratuiti e il terzo posto condiviso', () => {
  for (const n of [2, 3, 4, 5, 8, 13, 64]) {
    const t = event(n);
    assert.deepEqual(T.podium(t), []);
    run(t);
    const podium = T.podium(t),
      final = t.matches.at(-1);
    assert.equal(podium.length, Math.min(n, 4));
    assert.equal(podium[0].id, t.champion);
    assert.equal(podium[1].id, final.winner === final.a ? final.b : final.a);
    assert.equal(new Set(podium.map((p) => p.id)).size, podium.length);
    for (const { place, id } of podium.slice(2)) {
      assert.equal(place, 3);
      assert.ok(
        t.matches.some(
          (m) =>
            final.from.includes(m.id) &&
            m.state === 'done' &&
            [m.a, m.b].includes(id) &&
            m.winner !== id,
        ),
      );
    }
  }
});
test('Con due qualificati il bronzo va ai primi esclusi dei gironi', () => {
  for (const [n, size, pass] of [
    [4, 4, 2],
    [6, 3, 1],
  ]) {
    const t = event(n, 'groups', size, pass);
    run(t);
    assert.deepEqual(
      T.podium(t).slice(2),
      t.groups.map((_, i) => ({ place: 3, id: T.standings(t, i + 1)[pass].id })),
    );
  }
});
test('Pari merito, vittorie negli scontri diretti e differenza round', () => {
  const t = { groups: [[1, 2, 3, 4]], matches: [] };
  function result(a, b, y) {
    t.matches.push({ a, b, winner: a, score: [2, y], group: 1, state: 'done' });
  }
  result(1, 2, 1);
  result(1, 3, 1);
  result(4, 1, 0);
  result(2, 3, 0);
  result(2, 4, 0);
  result(3, 4, 1);
  assert.deepEqual(
    T.standings(t, 1).map((s) => s.id),
    [1, 2, 3, 4],
  );
  t.groups = [[1, 2, 3]];
  t.matches = [];
  result(1, 2, 0);
  result(2, 3, 1);
  result(3, 1, 1);
  assert.deepEqual(
    T.standings(t, 1).map((s) => s.id),
    [1, 3, 2],
  );
});
test('Configurazioni impossibili e modifiche fuori tempo', () => {
  assert.throws(() => event(2, 'groups', 4, 2));
  assert.throws(() => event(3, 'groups', 3, 1));
  const t = event(6);
  assert.throws(() => T.enroll(t, 7, true));
  assert.throws(() => T.finish(t, t.matches.at(-1), [2, 0]));
  assert.throws(() =>
    T.finish(
      t,
      t.matches.find((m) => m.state === 'ready'),
      [2, 2],
    ),
  );
});
