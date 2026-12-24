'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Tasti = require('../public/tasti.js');

test('Scambio tasti, scorciatoie libere e comandi di sistema riservati', () => {
  const keys = { ...Tasti.defaults };
  assert.ok(Tasti.valid(keys));
  assert.equal(Tasti.assign(keys, 'left', 'ArrowLeft'), 'left2');
  assert.equal(keys.left2, 'KeyA');
  Tasti.assign(keys, 'ult', 'ArrowRight');
  Tasti.assign(keys, 'kick', 'Digit1');
  Tasti.use(keys);
  assert.deepEqual(Tasti.bindings(0, true).right, ['KeyD']);
  assert.deepEqual(Tasti.bindings(1).punch, ['Numpad1']);
  assert.deepEqual(Tasti.bindings(1).kick, ['Numpad2', 'Digit2']);
  for (const reserved of [
    'Escape',
    'Backspace',
    'KeyP',
    'KeyM',
    'Tab',
    'Enter',
    'ControlLeft',
    '<b>',
    null,
  ]) {
    assert.throws(() => Tasti.assign(keys, 'ult', reserved));
    assert.equal(Tasti.valid({ ...keys, punch: reserved }), false);
  }
  Tasti.use();
});

test('Gli input rimappati generano gli stessi bit in LAN e sullo stesso PC', () => {
  const handlers = {};
  const source = fs.readFileSync(path.join(__dirname, '../public/js/input.js'), 'utf8');
  const input = new Function('Tasti', 'addEventListener', 'Element', 'Snd', source + '\nreturn Input;')(
    Tasti,
    (name, fn) => (handlers[name] = fn),
    class {},
    { init() {} },
  );
  const keys = { ...Tasti.defaults, punch: 'KeyC', kick2: 'Digit8', dash: 'KeyX', up: 'KeyB' };
  input.configure(keys);
  const hit = (code) => handlers.keydown({ code, preventDefault() {} });
  hit('KeyC');
  hit('Digit8');
  hit('KeyB');
  hit('KeyX');
  assert.equal(input.sample(), 16 + 8);
  assert.equal(input.sample(1), 32);
  assert.ok(input.held('punch') && input.tap(Tasti.code('dash')));
  input.endFrame();
  assert.equal(input.sample(), 0);
  assert.ok(input.held('punch'));
  handlers.blur();
  hit('KeyJ');
  hit('KeyW');
  hit('Digit2');
  assert.equal(input.sample(), 0);
  assert.equal(input.sample(1), 0);
  input.configure();
});

test('Installazione LAN e aggiornamento di SQLite conservano invito e primo accesso monouso', async (t) => {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'vdu-config-'));
  const conf = path.join(dir, 'club-inviti.json');
  const original = process.env.CLUB_DATA;
  process.env.CLUB_DATA = dir;
  let store;
  t.after(() => {
    store?.close();
    if (original === undefined) delete process.env.CLUB_DATA;
    else process.env.CLUB_DATA = original;
    fs.rmSync(dir, { recursive: true, force: true });
  });
  fs.mkdirSync(path.join(dir, 'public'));
  for (const file of [
    'archivio.cjs',
    'tornei.cjs',
    'accessi.cjs',
    'public/tasti.js',
    'public/scenari.js',
  ]) {
    fs.copyFileSync(path.join(__dirname, '..', file), path.join(dir, file));
  }
  function restart() {
    store?.close();
    store = null;
    const file = path.join(dir, 'archivio.cjs');
    delete require.cache[require.resolve(file)];
    store = require(file);
  }
  restart();
  const previous = store.get('invite');
  restart();
  assert.equal(store.get('invite'), previous);
  const fixed = { invite: 'B'.repeat(20), bootstrap: 'A'.repeat(20) };
  fs.writeFileSync(conf, JSON.stringify(fixed));
  restart();
  assert.equal(store.get('invite'), fixed.invite);
  assert.equal(store.get('bootstrap'), fixed.bootstrap);
  const signup = (code) =>
    store.auth({ code, name: 'Admin', password: 'password-test', avatar: 0 }, true);
  await assert.rejects(signup(previous));
  await signup(fixed.bootstrap);
  restart();
  assert.equal(store.get('bootstrap'), '');
  assert.equal(store.get('invite'), fixed.invite);
  fs.unlinkSync(conf);
  restart();
  assert.equal(store.get('bootstrap'), '');
  assert.equal(store.get('invite'), fixed.invite);
  fs.writeFileSync(conf, JSON.stringify({ ...fixed, bootstrap: fixed.invite }));
  assert.throws(restart, /club-inviti/);
});
