'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
const src = (name) => fs.readFileSync(path.join(__dirname, '../public/js/' + name + '.js'), 'utf8');
const voices = new Function(src('doppiaggio') + '\nreturn DOPPIAGGIO')();
const { duel } = require('../motore.cjs');
test('Tutti i 13 lottatori e gli annunci hanno clip locali', () => {
  const female = new Set(['lescio', 'mutinelli', 'papa', 'baldo']);
  const unique = new Set();
  const has = (id, text) => {
    const encoded = voices[id].lines[text];
    assert.ok(encoded?.length > 3000, id + ' · ' + text);
    assert.equal(Buffer.from(encoded, 'base64').toString('ascii', 0, 3), 'ID3');
    assert.ok(!unique.has(encoded));
    unique.add(encoded);
  };
  for (let i = 0; i < 13; i++) {
    const ch = duel(i, 0, 1).f1.ch;
    assert.equal(voices[ch.id].sex, female.has(ch.id) ? 'f' : 'm');
    for (const cue of ['pick', 'taunt', 'ult', 'win']) has(ch.id, ch.lines[cue]);
    has('ref', ch.name + ' vince!');
  }
  has('lescio', 'Hai un minuto?');
  for (const line of [
    'Sberla!',
    'K.O.!',
    'Pareggio!',
    'Tempo scaduto!',
    'Round finale!',
    'Round uno',
    'Round due',
    'Round tre',
    'Round quattro',
    'Round cinque',
  ])
    has('ref', line);
  assert.equal(unique.size, 76);
});
test('Le 13 entrate hanno animazioni e battute diverse', () => {
  const script = (name) => fs.readFileSync(path.join(__dirname, '../public/' + name + '.js'), 'utf8');
  const entrances = new Function(script('entrate') + '\nreturn Entrate')();
  const actors = Array.from({ length: 13 }, (_, i) => duel(i, 0, 1).f1.ch);
  assert.equal(new Set(actors.map((ch) => ch.lines.pick)).size, 13);
  assert.equal(new Set(actors.map((ch) => entrances.routines[ch.id].join('/'))).size, 13);
});
test('Gli effetti scadono e non alterano lo stato fisico del duello', () => {
  const source = fs.readFileSync(path.join(__dirname, '../public/reazioni.js'), 'utf8');
  const Reactions = new Function(
    'Entrate',
    'reduced',
    'gold',
    'cyan',
    'cream',
    'GROUND',
    source + '\nreturn Reazioni',
  )({ routines: { schmid: ['service', 'tennis'] } }, false, 'gold', 'cyan', 'cream', 625);
  const g = duel(0, 1, 1);
  const r = new Reactions();
  g.phase = 'fight';
  const physical = () => [g.f1.hp, g.f2.hp, g.f1.x, g.f2.x, g.timer, g.hitstop, g.seed];
  const before = physical();
  r.hit(g, g.f1, g.f2, 500, 310, true, false, 65);
  g.time += 2;
  r.hit(g, g.f1, g.f2, 500, 310, true, false, 65);
  assert.equal(r.impacts.length, 1);
  g.time += 110;
  r.update(g);
  assert.equal(r.impacts.length, 0);
  assert.deepEqual(physical(), before);
});
test('Una decodifica tardiva non copre la voce successiva. Muto e riconnessione silenziano la voce', async () => {
  const waits = [],
    starts = [],
    stops = [];
  const gain = () => ({ gain: { setTargetAtTime() {} }, connect() {}, disconnect() {} });
  class Context {
    state = 'running';
    currentTime = 1;
    sampleRate = 24000;
    createGain = gain;
    createDynamicsCompressor() {
      return { threshold: {}, ratio: {}, connect() {} };
    }
    createBuffer() {
      return { getChannelData: () => new Float32Array(2) };
    }
    decodeAudioData() {
      return new Promise((ok) => waits.push(ok));
    }
    createBufferSource() {
      return {
        start() {
          starts.push(this.buffer);
        },
        connect() {},
        disconnect() {},
        stop() {
          stops.push(this.buffer);
        },
      };
    }
  }
  const snd = new Function('window', 'DOPPIAGGIO', src('audio') + '\nreturn Snd')(
    { AudioContext: Context },
    voices,
  );
  snd.init();
  const first = snd.say('Round uno'),
    next = snd.say('Sberla!');
  waits[1]('via');
  await next;
  waits[0]('vecchio');
  await first;
  assert.deepEqual(starts, ['via']);
  snd.toggleMute();
  assert.deepEqual(stops, ['via']);
  await snd.say('K.O.!');
  snd.toggleMute();
  snd.setQuiet(true);
  await snd.say('K.O.!');
  snd.setQuiet(false);
  assert.equal(waits.length, 2);
  const pending = snd.say('Hai un minuto?', { actor: { id: 'lescio' } });
  snd.toggleMute();
  waits[2]('tardi');
  await pending;
  assert.deepEqual(starts, ['via']);
});
