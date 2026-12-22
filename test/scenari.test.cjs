'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const scenarioPerTurno = require('../public/scenari.js');

function sequence(rule, stages, picks = [3, 5], count = 4, seed = 97) {
  return Array.from({ length: count }, (_, i) => scenarioPerTurno(rule, stages, picks, seed, i));
}

test('Scenari fissi, alternati, personali e prima scelta in duello e rissa', () => {
  for (let i = 0; i < 14; i++) assert.deepEqual(sequence(String(i), [8, 9]), [i, i, i, i]);
  assert.deepEqual(sequence('alternate', [0, 12]), [0, 12, 0, 12]);
  assert.deepEqual(sequence('alternate', [7, -1, 0], [1, 2, 3]), [7, 2, 0, 7]);
  assert.deepEqual(sequence('alternate', []), [3, 5, 3, 5]);
  assert.deepEqual(sequence('character', [8, 9]), [3, 5, 3, 5]);
  assert.deepEqual(sequence('first', [0, 12]), [0, 0, 0, 0]);
  assert.deepEqual(sequence('first', [-1, 12]), [3, 3, 3, 3]);
});

test('Il sorteggio è ripetibile, cambia a ogni turno e distingue la scelta casuale del singolo', () => {
  for (const seed of [0, 97, 0xffffffff]) {
    const cycle = sequence('random', [0, 12], [4, 5], 14, seed);
    assert.deepEqual(new Set(cycle), new Set(Array.from({ length: 14 }, (_, i) => i)));
    assert.deepEqual(cycle, sequence('random', [], [11, 0], 14, seed));
    const a = sequence('alternate', [-2, 12], [4, 5], 4, seed);
    assert.ok(Number.isInteger(a[0]) && a[0] >= 0 && a[0] <= 13);
    assert.deepEqual(a, [a[0], 12, a[0], 12]);
    assert.deepEqual(sequence('first', [-2, 12], [4, 5], 4, seed), Array(4).fill(a[0]));
  }
});

// Come negli altri test di rete, l'archivio del club è esclusivo di questo processo.
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'vdu-scenari-'));
process.env.CLUB_DATA = dir;
let S = require('../archivio.cjs');
let R = require('../stanze.cjs');
let admin, player;
const set = (user, stageRules) => S.action(user, { action: 'stageRules', stageRules }).stageRules;
const cup = { name: 'Coppa scenari', kind: 'ko' };

test.before(async () => {
  async function register(name, code) {
    const key = await S.auth({ name, code, avatar: 1, password: 'scenografie!' }, true);
    return S.account('club=' + key);
  }
  admin = await register('Admin', S.get('bootstrap'));
  player = await register('Collega', S.get('invite'));
});
test.afterEach(() => {
  for (const room of R.rooms.values()) R.teardown(room);
});
test.after(() => {
  S.close();
  fs.rmSync(dir, { recursive: true });
});

test('Solo gli admin cambiano le regole e un errore annulla l’intera modifica', () => {
  const initial = S.stageRules();
  assert.deepEqual(initial, {
    cpu: 'alternate',
    local: 'alternate',
    duel: 'alternate',
    rumble: 'alternate',
    tournament: 'alternate',
  });
  assert.throws(() => set(player, { duel: 'first' }), { status: 403 });
  for (const bad of [null, [], {}, { online: 'first' }])
    assert.throws(() => set(admin, bad), { status: 400 });
  for (const duel of [null, 0, '01', '14', '-1', 'inherit', 'altro'])
    assert.throws(() => set(admin, { cpu: '0', duel }), { status: 400 });
  assert.deepEqual(S.stageRules(), initial);
  assert.throws(() => S.action(admin, { ...cup, action: 'create', stageRule: '14' }), { status: 400 });
});

test('Le modifiche parziali e la regola del torneo sopravvivono alla riapertura di SQLite', () => {
  const rules = { cpu: '0', local: 'character', duel: 'first', rumble: 'random', tournament: '12' };
  set(admin, { ...rules, duel: 'alternate' });
  assert.deepEqual(set(admin, { duel: 'first' }), rules);
  const { tid } = S.action(admin, { ...cup, action: 'create', stageRule: '7' });
  S.close();
  delete require.cache[require.resolve('../archivio.cjs')];
  delete require.cache[require.resolve('../stanze.cjs')];
  S = require('../archivio.cjs');
  R = require('../stanze.cjs');
  assert.deepEqual(S.summary(player, R.active, tid).stageRules, rules);
  assert.equal(S.tournaments.get(tid).stageRule, '7');
});

test('Il costume sbloccato dopo tre incontri è personale e non altera lo storico', () => {
  const original = S.summary(player, R.active).totals;
  assert.throws(() => S.action(player, { action: 'costume', live: true }), { status: 400 });
  for (let i = 1; i <= 3; i++)
    assert.deepEqual(S.action(player, { action: 'trainingMy8' }), { count: i, live: i === 3 });
  assert.equal(S.my8(admin.id).count, 0);
  assert.equal(S.action(player, { action: 'costume', live: false }).live, false);
  assert.deepEqual(S.progress(player.id), { count: 3, live: false });
  assert.deepEqual(S.summary(player, R.active).totals, original);
  assert.equal(S.action(player, { action: 'costume', live: true }).live, true);
});
class Feed extends EventEmitter {
  writeHead() {}
  write(s) {
    const message = JSON.parse(s.slice(6));
    if (['hello', 'lobby', 'begin'].includes(message.type)) this[message.type] = message;
  }
  end() {
    this.writableEnded = true;
  }
}
function join(room, user) {
  const feed = new Feed();
  R.attach(room, user, feed);
  feed.pick = (pick, stage) =>
    R.command(room, user, { action: 'pick', pick, stage, conn: feed.hello.conn });
  return feed;
}

for (const rule of ['inherit', 'first']) {
  test('Il torneo ha priorità sul duello libero, anche se G2 arriva prima · ' + rule, () => {
    set(admin, { duel: 'alternate', tournament: '8' });
    const { tid: id } = S.action(admin, { ...cup, action: 'create' });
    S.action(admin, { ...cup, id, action: 'edit', stageRule: rule });
    for (const user of [admin, player]) S.action(user, { id, action: 'enroll' });
    S.action(admin, { id, action: 'begin' });
    assert.throws(() => S.action(admin, { ...cup, id, action: 'edit', stageRule: '5' }), {
      status: 400,
    });
    const match = S.tournaments.get(id).matches[0];
    const [a, b] = match.a === admin.id ? [admin, player] : [player, admin];
    const second = join(match.id, b);
    const expected = rule === 'inherit' ? '8' : rule;
    assert.equal(second.lobby.stageRule, expected);
    second.pick(3, 12);
    set(admin, { tournament: '4' });
    const first = join(match.id, a);
    first.pick(2, 6);
    assert.equal(first.begin.stageRule, expected);
    assert.deepEqual(first.begin.stages, [6, 12]);
    assert.deepEqual(first.begin, second.begin);
    const value = rule === 'inherit' ? 8 : 6;
    assert.deepEqual(sequence(expected, first.begin.stages), Array(4).fill(value));
  });
}

test('Lobby, spettatore e rientro conservano le scelte, la rivincita le azzera', () => {
  set(admin, { duel: 'alternate' });
  const { room } = R.create({ kind: 'duel' });
  const a = join(room, admin),
    b = join(room, player);
  for (const bad of [-3, 14, 1.2, '0', null]) assert.throws(() => a.pick(2, bad), { status: 400 });
  assert.equal(R.rooms.get(room).members[0].pick, null);
  a.pick(2, -2);
  assert.equal(b.lobby.people[0].stage, -2);
  b.pick(7, 0);
  assert.throws(() => a.pick(2, 1), { status: 400 });
  const spec = new Feed();
  R.watch(room, spec);
  spec.emit('close');
  const returningSpec = new Feed();
  R.watch(room, returningSpec);
  a.emit('close');
  const back = join(room, admin);
  for (const feed of [a, b, spec, returningSpec, back]) {
    assert.equal(feed.begin.stageRule, 'alternate');
    assert.deepEqual(feed.begin.stages, [-2, 0]);
    assert.equal(feed.begin.seed, a.begin.seed);
  }
  R.command(room, player, { action: 'leave', conn: b.hello.conn });
  assert.equal(back.lobby.people[0].stage, -1);
});

test('Le dirette PC e locali validano le due scelte e le trasmettono allo spettatore', () => {
  const local = require('../locali.cjs');
  const live = require('../dirette.cjs');
  for (const mode of ['cpu', 'local']) {
    const open = (stages, stageRule = 'alternate') =>
      local.command(admin, { action: 'open', mode, a: 2, b: 4, seed: 56, stages, stageRule });
    for (const bad of [[1], [1, 2, 3], [0, -3], ['1', 8], [2, 14]])
      assert.throws(() => open(bad), { status: 400 });
    assert.throws(() => open([1, 2], 'inherit'), { status: 400 });
    const { id } = open([0, 12]);
    try {
      const spec = new Feed();
      live.watch(local.sessions.get(id), spec);
      assert.equal(spec.begin.stageRule, 'alternate');
      assert.deepEqual(spec.begin.stages, [0, 12]);
      assert.equal(spec.begin.seed, 56);
    } finally {
      local.command(admin, { action: 'stop', id });
    }
  }
});

test('La rissa conserva il timer al cambio di scenario e assegna il personale ai ritardatari', () => {
  set(admin, { rumble: 'alternate' });
  const { room } = R.create({ kind: 'rumble', waves: true });
  const a = join(room, admin),
    b = join(room, player);
  const r = R.rooms.get(room);
  a.pick(6, 0);
  const deadline = r.startsAt;
  a.pick(6, 12);
  assert.equal(r.startsAt, deadline);
  R.tick(r, deadline);
  assert.deepEqual(b.begin.stages, [12, -1]);
  const picks = b.begin.players.map((p) => p.pick);
  assert.deepEqual(sequence(b.begin.stageRule, b.begin.stages, picks), [12, picks[1], 12, picks[1]]);
});
