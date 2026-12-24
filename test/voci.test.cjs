'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
const src = (name) => fs.readFileSync(path.join(__dirname, '../public/js/' + name + '.js'), 'utf8');
const voices = new Function(src('doppiaggio') + '\nreturn DOPPIAGGIO')();
const { duel } = require('../motore.cjs');
test('Tutti i 14 lottatori e gli annunci hanno clip locali', () => {
  const female = new Set(['lescio', 'mutinelli', 'papa', 'baldo']);
  const unique = new Set();
  const has = (id, text) => {
    const encoded = voices[id].lines[text];
    assert.ok(encoded?.length > 3000, id + ' · ' + text);
    assert.equal(Buffer.from(encoded, 'base64').toString('ascii', 0, 3), 'ID3');
    assert.ok(!unique.has(encoded));
    unique.add(encoded);
  };
  for (let i = 0; i < 14; i++) {
    const ch = duel(i, 0, 1).f1.ch;
    assert.equal(voices[ch.id].sex, female.has(ch.id) ? 'f' : 'm');
    for (const cue of ['pick', 'taunt', 'ult', 'win']) has(ch.id, ch.lines[cue]);
    has('ref', ch.name + ' vince!');
  }
  const elisa = duel(2, 0, 1).f1.ch;
  has('lescio', elisa.lines.special);
  has('lescio', elisa.lines.closeCall);
  assert.equal(elisa.lines.ult, 'Facciamo una call per organizzare la call!');
  assert.ok(!Object.keys(voices.lescio.lines).some((text) => /hai un minuto/i.test(text)));
  has('salsa', 'CONSEGNA VELOCIRAPTOR!');
  const barbara = voices.mutinelli.lines;
  for (const name of [
    'Daniel',
    'Maurizio',
    'Elisa',
    'Andrea',
    'Barbara',
    'Edoardo',
    'Luca',
    'Gianni',
    'Naila',
    'Genny',
    'Stefan',
    'Pierluigi',
    'Marcus',
    'Daniele',
  ]) {
    has('mutinelli', name + ', hai un minuto?');
  }
  assert.ok(barbara['Visto? Un attimo!']);
  assert.ok(voices.cassano.lines['Budget azzerato, come sempre.']);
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
  assert.equal(unique.size, 97);
});

test('La chiamata pronuncia il nome del rivale anche nel duello speculare, per entrambi i lati', () => {
  const names = [
    'Daniel',
    'Maurizio',
    'Elisa',
    'Andrea',
    'Barbara',
    'Edoardo',
    'Luca',
    'Gianni',
    'Naila',
    'Genny',
    'Stefan',
    'Pierluigi',
    'Marcus',
    'Daniele',
  ];
  for (const [i, name] of names.entries()) {
    for (const right of [false, true]) {
      const g = duel(right ? i : 4, right ? 4 : i, 100);
      const f = right ? g.f2 : g.f1;
      g.startCine(f);
      assert.equal(f.bubble.text, name + ', hai un minuto?');
    }
  }
});

test('Il muletto conserva la propria battuta e il velociraptor ha un annuncio dedicato', () => {
  const g = duel(7, 1, 1);
  for (const ride of [true, false, true]) {
    g.f1.raptor = ride;
    g.startCine(g.f1);
    assert.equal(g.f1.bubble.text, ride ? 'CONSEGNA VELOCIRAPTOR!' : 'Largo! Consegna al volo!');
  }
});
test('In rissa Barbara nomina il primo bersaglio effettivo, anche se ha indice zero', () => {
  const actors = Array.from({ length: 14 }, (_, i) => duel(i, 0, 1).f1.ch);
  const script = fs.readFileSync(path.join(__dirname, '../public/rissa.js'), 'utf8');
  const view = new Function('COLLEGHI', 'Caos', script + '\nreturn RissaView')(actors, {
    start: () => ({}),
  });
  const roster = [{ pick: 12 }, { pick: 4 }, { pick: 6 }];
  const first = (events, id = 1) =>
    view.prototype.superEvent.call({ roster, effects: [], s: { events } }, 1, 400, 300, 1, 0, id);
  const event = [1, 'ult', 1, 400, 300, 1];
  const hit = [2, 'hit', 0, 330, 300, 160, 1];
  assert.equal(first([event, hit, [3, 'hit', 2, 530, 300, 160, 1]]).target.id, 'olivari');
  assert.equal(first([event]).target, undefined);
  assert.equal(first([event, [2, 'hit', 2, 580, 300, 21]]).target, undefined);
  assert.equal(first([event, [2, 'hit', 0, 320, 300, 160, 2]]).target, undefined);
  assert.equal(first([event, hit], 9).target, undefined);
});

test('Le 14 entrate hanno animazioni e battute diverse', () => {
  const script = (name) => fs.readFileSync(path.join(__dirname, '../public/' + name + '.js'), 'utf8');
  const entrances = new Function(script('entrate') + '\nreturn Entrate')();
  const actors = Array.from({ length: 14 }, (_, i) => duel(i, 0, 1).f1.ch);
  assert.equal(new Set(actors.map((ch) => ch.lines.pick)).size, 14);
  assert.ok(entrances.ritardo(actors[2], () => 0.049999));
  assert.ok(!entrances.ritardo(actors[2], () => 0.05));
  for (const actor of actors) if (actor.id !== 'lescio') assert.ok(!entrances.ritardo(actor, () => 0));
  assert.equal(new Set(actors.map((ch) => entrances.routines[ch.id].join('/'))).size, 14);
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
  const pending = snd.say('Mi sentite?', { actor: { id: 'lescio' } });
  snd.toggleMute();
  waits[2]('tardi');
  await pending;
  assert.deepEqual(starts, ['via']);
});
