'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'party-pgi-'));
process.env.CLUB_DATA = dir;
const S = require('../archivio.cjs'),
  R = require('../stanze.cjs'),
  P = require('../party.cjs');
const Rissa = require('../rissa.cjs');
const { EventEmitter } = require('node:events');
class Feed extends EventEmitter {
  writeHead() {}
  write(s) {
    const v = JSON.parse(s.slice(6));
    if (v.type === 'begin') this.begin = v;
    if (v.type === 'end') this.endMsg = v;
  }
  end() {
    this.writableEnded = true;
  }
}
after(() => {
  S.close();
  fs.rmSync(dir, { recursive: true, force: true });
});
const users = [];
function display() {
  const cookie = 'pgi_tv=' + P.openTV();
  return P.display(cookie);
}
function connect(key, u) {
  const feed = new Feed();
  R.attach(key, u, feed);
  return feed;
}
function simulate(r, n = 20000) {
  let time = performance.now() + 4000;
  while (n-- > 0 && R.active(r.id)) R.tick(r, (time += 17));
}
test('Party · accesso con invito e 14 telefoni, secondo schermo e gestione della sala', async (t) => {
  for (let i = 0; i < 15; i++) {
    const k = await S.auth(
      {
        name: 'Player' + i,
        password: 'Cioccolato24',
        avatar: i % 14,
        code: S.get(i ? 'invite' : 'bootstrap'),
      },
      true,
    );
    users.push(S.account('club=' + k));
  }
  const [a, b, c] = users;
  const d = display(),
    pin = d.pin;
  assert.match(P.qrPath(d, 'http://127.0.0.1:8787'), /^<svg/);
  assert.throws(() => P.command(b, { action: 'pair', pin }), /amministratori/);
  const { code } = P.command(a, { action: 'pair', pin });
  const call = (i, action, rest = {}) => P.command(users[i], { code, action, ...rest });
  const program = (mode, params = {}) =>
    call(0, 'program', { mode, level: 1, batch: 0, wait: 2, bots: 0, fun: true, ...params });
  const pick = (i, who = i) => call(i, 'pick', { pick: who, stage: -1, ready: true });
  assert.throws(() => P.command(a, { action: 'pair', pin }), /utilizzato/);
  const mirror = display();
  P.command(a, { action: 'pair', pin: mirror.pin, mirror: code });
  assert.equal(P.tvState(mirror).code, code);
  const isolated = display();
  P.command(a, { action: 'pair', pin: isolated.pin });
  assert.notEqual(P.tvState(isolated).code, code);
  call(0, 'join');
  await t.test('La regia si trasferisce. I comandi personali rimangono nel profilo', () => {
    call(1, 'join');
    assert.throws(() => call(1, 'start'), /regia/);
    call(0, 'host', { to: b.id });
    assert.throws(() => program('cpu'), /regia/);
    call(1, 'host', { to: a.id });
    const pad = { left: true, stick: false, vibrate: true, size: 90, offset: 8 };
    S.action(a, { action: 'pad', pad });
    assert.deepEqual(call(0, 'join').pad, pad);
    assert.notDeepEqual(call(1, 'join').pad, pad);
    assert.throws(() => S.action(a, { action: 'pad', pad: { ...pad, size: 280 } }));
  });
  await t.test('14 umani in partita, 15° in curva, ingresso riservato e due TV in sola lettura', () => {
    program('rumble');
    for (let i = 0; i < 15; i++) call(i, 'join');
    for (let i = 0; i < 14; i++) pick(i);
    assert.throws(() => pick(14, 0), /turno/);
    assert.throws(() => pick(2, 1), /scelto/);
    assert.equal(call(0, 'sync').clock, null);
    assert.ok(call(0, 'start').clock > 0);
    call(0, 'cancel');
    for (let i = 0; i < 14; i++) pick(i);
    const id = call(0, 'now').game,
      r = R.rooms.get(id);
    assert.throws(() => connect(id, users[14]), /riservato/);
    for (let i = 13; i >= 0; i--) connect(id, users[i]);
    const tv = new Feed();
    P.watch(d, id, tv);
    P.watch(mirror, id, new Feed());
    assert.throws(() => P.watch(isolated, id, new Feed()));
    assert.equal(tv.begin.players.length, 14);
    assert.equal(tv.begin.players[0].uid, a.id);
    assert.equal(r.viewers.size, 2);
    assert.throws(() => call(0, 'vote', { value: 'rush' }));
    call(14, 'vote', { value: 'cake' });
    call(14, 'vote', { value: 'rush' });
    assert.equal(P.tvState(d).vote.count, 1);
    call(0, 'find');
    assert.throws(() => call(0, 'find'));
    r.game.out(r.game.people[1]);
    call(1, 'react', { value: 1 });
    assert.equal(P.tvState(d).signals.at(-1).type, 'react');
    d.hall.nextVote = 0;
    P.sweep();
    assert.ok(r.game.rush);
    for (const f of r.game.people.slice(2)) r.game.out(f);
    simulate(r, 10);
    assert.equal(tv.endMsg.ranking.length, 14);
    assert.equal(P.tvState(d).live, null);
    for (let i = 14; i >= 2; i--) call(i, 'leave');
  });
  await t.test('Re della collina, vittoria per rinuncia e rotazione della coda', () => {
    program('king');
    call(2, 'join');
    pick(0);
    pick(1);
    P.sweep();
    assert.equal(P.tvState(d).clock, 4);
    const id = call(0, 'now').game;
    connect(id, a);
    connect(id, b);
    const r = R.rooms.get(id);
    R.command(id, b, { action: 'leave', conn: r.members[1].conn });
    const state = P.tvState(d);
    assert.equal(state.streak.uid, a.id);
    assert.equal(state.people[1].uid, c.id);
    call(2, 'leave');
  });
  await t.test('Il PC può terminare la partita e salvare l’allenamento', () => {
    program('cpu');
    pick(0);
    const id = call(0, 'now').game;
    const player = connect(id, a);
    simulate(R.rooms.get(id), 30000);
    assert.equal(player.endMsg.score[1], 2);
    assert.equal(S.profile(a.id).modes.cpu.played, 1);
  });
  await t.test('Rissa a ondate, bot riservati e scelta casuale allo zero', () => {
    program('rumble', { bots: 2, batch: 2 });
    call(0, 'bots', { picks: [2, 3] });
    assert.throws(() => pick(1, 2));
    pick(0);
    call(0, 'start');
    d.hall.clock = Date.now() - 1;
    P.sweep();
    const r = R.rooms.get(d.hall.game);
    connect(r.id, a);
    connect(r.id, b);
    assert.ok(r.start.waves);
    assert.equal(new Set(r.start.roster.map((p) => p.pick)).size, 4);
    R.teardown(r);
  });
  await t.test('Una TV non può mostrare un torneo privato', () => {
    const tid = S.action(a, {
      action: 'create',
      kind: 'ko',
      name: 'Riservato',
      rules: { spectators: false },
    }).tid;
    for (const u of [a, b]) S.action(u, { action: 'enroll', id: tid });
    S.action(a, { action: 'begin', id: tid });
    assert.throws(() => program('cup', { tid }), /spettatori/);
  });
});
test('Squadre · nessun fuoco amico, vittoria condivisa e boss più resistente', () => {
  const prepare = (variant, bots) =>
    new Rissa(
      [
        { uid: 1, pick: 1, team: 0 },
        { uid: 2, pick: 2, team: 0 },
      ],
      false,
      { variant, bots, lan: 2, empty: 'wait', picks: [], groupSize: 0 },
    );
  const g = prepare('teams', 2);
  g.time = 500;
  const [a, b, c, d] = g.people;
  g.hit(a, b, 100, 2);
  assert.equal(b.hp, 500);
  g.hit(a, c, 100, 2);
  assert.equal(c.hp, 400);
  g.out(c);
  g.out(d);
  g.tick(new Map());
  assert.ok(g.finished);
  assert.equal(g.winningTeam, 0);
  const boss = prepare('boss', 1).people.at(-1);
  assert.ok(boss.boss && boss.maxHp > 1000);
});
