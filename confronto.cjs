'use strict';
// Eseguire come processo separato. Non apre il database e non salva statistiche.
const { duel, roster } = require('./motore.cjs');
const init = duel(0, 1, 77);
const Bot = new init.constructor(init.f1.ch, init.f2.ch, { mode: 'cpu' }).f2.ctrl.constructor;
const runs = Number(process.argv[2] ?? 12),
  start = Number(process.argv[3] ?? 342);
if (
  !Number.isSafeInteger(runs) ||
  runs < 1 ||
  runs > 1000 ||
  !Number.isSafeInteger(start) ||
  start < 0 ||
  start > 1e9
)
  throw Error('Indicare da 1 a 1000 prove per livello e un seme positivo.');
// Tre stili comuni a tutti. Lo stesso giocatore mantiene le decisioni a lati invertiti.
let seed;
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
function driver(iteration, id) {
  let state = (iteration + 103) * 10607 + id * 3263;
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  let move = {},
    next = 0;
  const pace = iteration % 3;
  return {
    get(me, opp, g) {
      if (g.time < next) return move;
      next = g.time + 5 + Math.floor(rand() * 7);
      const x = opp.x - me.x,
        d = Math.abs(x),
        toward = x > 0 ? 'right' : 'left',
        away = x > 0 ? 'left' : 'right';
      const reaction = rand(),
        type = rand(),
        adv = rand();
      const danger =
        (opp.state === 'attack' && d < 180) ||
        g.projectiles.some(
          (p) => p.owner !== me && Math.abs(p.x - me.x) < 240 && (p.x - me.x) * p.vx <= 0,
        );
      const o = (move = {});
      if (
        me.meter >= 100 &&
        adv < 0.65 &&
        !['ko', 'down', 'getup', 'ult', 'ultPrep'].includes(opp.state)
      )
        o.ult = true;
      else if (danger && reaction < [0.18, 0.55, 0.35][pace]) o.block = true;
      else if (opp.state === 'ult' && reaction < 0.3) o.up = true;
      else if (d > 145) {
        if (me.cool === 0 && type < [0.15, 0.22, 0.52][pace]) o.special = true;
        if (adv < 0.8) o[toward] = true;
        else if (adv < 0.87) o[away] = true;
        if (reaction < 0.085) o.up = true;
      } else {
        if (adv < 0.6) o[toward] = true;
        const sp = [0.12, 0.19, 0.34][pace];
        if (type < sp && me.cool <= 0) o.special = true;
        else if (type < 0.58) o.punch = true;
        else if (type < 0.94) o.kick = true;
        else o.block = true;
      }
      return o;
    },
  };
}
function simulate(left, right, iteration, level) {
  seed = ((iteration + 1) * 597161 + (left + right) * 2029 + Math.min(left, right) * 3361) >>> 0;
  const g = duel(left, right, seed, { wins: 1, hp: 1000, seconds: 99 });

  g.f1.ctrl = level < 0 ? driver(iteration, left) : new Bot(level);
  g.f2.ctrl = level < 0 ? driver(iteration, right) : new Bot(level);
  g.phase = 'fight';
  while (g.phase !== 'roundEnd' && g.time < 15000) {
    g.advance();
    if (
      g.time % 60 === 0 &&
      ![g.f1, g.f2].every(
        (f) =>
          [f.x, f.y, f.hp, f.meter].every(Number.isFinite) &&
          f.meter >= 0 &&
          f.meter <= 100 &&
          f.hp >= 0 &&
          f.hp <= 1000,
      )
    )
      throw Error([left, right, iteration, g.time]);
  }
  if (g.phase !== 'roundEnd') throw Error('timeout ' + left + ',' + right + ',' + iteration);

  return g.winner?.side ?? -1;
}
const results = roster.map((c) => ({ personaggio: c.name }));
for (const [level, label] of [
  [-1, 'comune'],
  [0, 'facile'],
  [1, 'normale'],
  [2, 'difficile'],
]) {
  const wins = roster.map(() => 0);
  const count = level < 0 ? runs * 3 : runs;
  for (let i = 0; i < count; i++) {
    const iteration = start + i + Math.max(0, level) * runs;
    for (let a = 0; a < roster.length; a++)
      for (let b = 0; b < roster.length; b++)
        if (a !== b) {
          const w = simulate(a, b, iteration, level);
          wins[a] += w === 0 ? 1 : w < 0 ? 0.5 : 0;
          wins[b] += w === 1 ? 1 : w < 0 ? 0.5 : 0;
        }
  }
  results.forEach((v, i) => {
    v[label] = +((100 * wins[i]) / (2 * count * (roster.length - 1))).toFixed(1);
  });
}
console.table(results);
