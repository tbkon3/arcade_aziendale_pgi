'use strict';
// L'arbitro usa gli stessi file del browser, senza audio e disegno.
const fs = require('node:fs'),
  path = require('node:path');
const lib = [
  'js/input',
  'js/chars',
  'js/fx',
  'js/fighter',
  'ufficio/colleghi',
  'ufficio/minuto',
  'ufficio/altra-call',
  'ufficio/fiera',
  'ufficio/bilancio',
  'ufficio/ufficio-mosse',
  'ufficio/ufficio-main',
];
const env = {
  Tasti: require('./public/tasti.js'),
  innerWidth: 1280,
  innerHeight: 720,
  window: {},
  document: { getElementById: () => ({ getContext: () => ({}), style: {}, addEventListener() {} }) },
  addEventListener() {},
  Stage: class {
    update() {}
    cheer() {}
    scare() {}
  },
  reduced: false,
  Snd: { say() {}, sfx() {}, music() {} },
  ResultScene: class {},
};
const src = lib
  .map((n) => fs.readFileSync(path.join(__dirname, 'public', n + '.js'), 'utf8'))
  .join('\n');
const { FightScene, COLLEGHI } = new Function(
  ...Object.keys(env),
  src + '\nreturn {FightScene,COLLEGHI}',
)(...Object.values(env));
function duel(a, b, seed, rules) {
  return new FightScene(COLLEGHI[a], COLLEGHI[b], { mode: 'lan', seed, autoBlock: true, rules });
}
function step(g, x, y) {
  g.f1.ctrl.poll(x);
  g.f2.ctrl.poll(y);
  g.advance();
  if (g.phase === 'over') return [g.f1.wins, g.f2.wins];
}
module.exports = { duel, step, roster: COLLEGHI.map((c) => ({ name: c.short, stats: c.stats })) };
