'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict'),
  { EventEmitter } = require('node:events');
const fs = require('node:fs'),
  path = require('node:path');
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'vdu-test-'));
process.env.CLUB_DATA = dir;
const S = require('../archivio.cjs'),
  R = require('../stanze.cjs');
class Feed extends EventEmitter {
  writeHead() {}
  write(s) {
    if (s.startsWith('data: {')) this.last = JSON.parse(s.slice(6));
  }
  end() {
    this.writableEnded = true;
  }
}
const users = [];
async function signup(name, code) {
  const key = await S.auth({ name, avatar: 3, password: 'frappuccino!', code }, true);
  return S.account('club=' + key);
}
function attach(key, u) {
  const res = new Feed();
  R.attach(key, u, res);
  const r = R.rooms.get(key),
    p = r.members.find((p) => p.uid === u.id);
  let n = 0;
  return {
    res,
    send: (action, fields = {}) => R.command(key, u, { action, ...fields, n: ++n, conn: p.conn }),
  };
}
function invite(t, n) {
  for (const u of users.slice(0, n)) S.action(u, { action: 'enroll', id: t });
  S.action(users[0], { action: 'begin', id: t });
}
test('Stanze, registrazione, ruoli e storico persistente', async (t) => {
  await t.test('Invito obbligatorio e stabile, bootstrap monouso e ruoli', async () => {
    const first = S.get('bootstrap'),
      old = S.get('invite');
    await assert.rejects(signup('NoCode', ''));
    users.push(await signup('Admin', first));
    await assert.rejects(signup('Again', first));
    assert.equal(users[0].admin, 1);
    assert.throws(() => S.action(users[0], { action: 'invite' }), /fisso/);
    assert.ok(S.get('invite') === old);
    for (let i = 1; i < 30; i++) users.push(await signup('Collega ' + i, S.get('invite')));
    assert.equal(users[1].admin, 0);
    assert.throws(() => S.action(users[1], { action: 'create', kind: 'ko', name: 'Cup' }));
    await assert.rejects(S.auth({ name: 'Admin', password: 'incorrect' }, false));
  });
  await t.test('Partita ufficiale arbitrata con altre 14 stanze attive e spettatore', () => {
    const tid = S.action(users[0], { action: 'create', kind: 'ko', name: 'Finale' }).tid;
    invite(tid, 2);
    const mid = S.tournaments.get(tid).matches[0].id;
    assert.throws(() => R.attach(mid, users[2], new Feed()));
    const rooms = [];
    for (let i = 0; i < 30; i += 2) {
      const key = i ? R.create({ kind: 'duel' }).room : mid;
      const a = attach(key, users[i]),
        b = attach(key, users[i + 1]);
      a.send('pick', { pick: 0 });
      b.send('pick', { pick: 3 });
      rooms.push({ a, b, key, r: R.rooms.get(key) });
    }
    assert.equal(R.list().length, 15);
    const watcher = new Feed();
    R.watch(mid, watcher);
    assert.equal(rooms[0].r.viewers.size, 1);
    assert.throws(() => R.command(mid, users[3], { action: 'input', mask: 64 }));
    assert.throws(() => rooms[0].a.send('pause'));
    assert.throws(() => rooms[0].a.send('score', { winner: 1 }));
    for (let i = 0; i < 7000 && R.active(mid); i++) {
      for (const room of rooms) {
        if (!R.active(room.key)) continue;
        room.a.send('input', { mask: i % 20 === 1 ? 64 : 0 });
        R.tick(room.r, room.r.next);
      }
    }
    assert.equal(S.tournaments.get(tid).champion, users[0].id);
    assert.equal(watcher.last.type, 'end');
    assert.equal(watcher.last.reason, 'played');
    assert.equal(watcher.last.awards.podium[0].id, users[0].id);
    assert.equal(watcher.last.awards.podium.length, 2);
    assert.throws(() => S.official(mid, [0, 2], 'offline'));
    assert.equal(S.summary(users[0], R.active, tid).history.length, 1);
    assert.equal(S.summary(users[0], R.active, tid).totals.wins, 1);
    for (const { r } of rooms) R.teardown(r);
    const backup = new (require('node:sqlite').DatabaseSync)(path.join(dir, 'club.sqlite'), {
      readOnly: true,
    });
    assert.equal(
      JSON.parse(backup.prepare('SELECT doc FROM tournaments WHERE id=?').get(tid).doc).phase,
      'done',
    );
    backup.close();
  });
  await t.test('Rientro, abbandono e interruzione per perdita della connessione', () => {
    const tid = S.action(users[0], { action: 'create', kind: 'ko', name: 'Ripresa' }).tid;
    invite(tid, 2);
    const mid = S.tournaments.get(tid).matches[0].id;
    const a = attach(mid, users[0]),
      b = attach(mid, users[1]);
    a.send('pick', { pick: 4 });
    b.send('pick', { pick: 3 });
    const r = R.rooms.get(mid);
    for (let i = 0; i < 200; i++) R.tick(r, r.next);
    b.res.emit('close');
    R.tick(r, r.next);
    assert.equal(r.game.time, 200);
    const re = attach(mid, users[1]);
    R.tick(r, r.next);
    assert.equal(r.game.time, 201);
    re.res.emit('close');
    r.deadline = 1;
    R.tick(r, r.next);
    assert.equal(S.tournaments.get(tid).champion, users[0].id);
    assert.equal(a.res.last.reason, 'offline');
  });
  await t.test(
    'La prima scelta avvia 15 s. Un ritardatario senza scelta gioca con un personaggio libero',
    () => {
      const key = R.create({ kind: 'rumble' }).room;
      const a = attach(key, users[0]),
        r = R.rooms.get(key);
      assert.equal(a.res.last.seconds, null);
      assert.throws(() => a.send('ready', { ready: true }));
      const before = performance.now();
      a.send('pick', { pick: 4 });
      const deadline = r.startsAt;
      assert.ok(deadline >= before + 15000 && deadline <= performance.now() + 15000);
      a.send('ready', { ready: true });
      assert.equal(a.res.last.seconds, 15);
      assert.equal(a.res.last.people[0].ready, true);
      const b = attach(key, users[1]);
      a.send('pick', { pick: 6 });
      assert.equal(a.res.last.people[0].ready, false);
      const late = attach(key, users[2]);
      b.send('leave');
      assert.equal(r.startsAt, deadline);
      R.tick(r, deadline - 1);
      assert.equal(late.res.last.seconds, 1);
      assert.equal(r.status, 'lobby');
      R.tick(r, deadline);
      assert.equal(r.status, 'play');
      assert.equal(r.game.people[0].pick, 6);
      assert.equal(r.game.people[1].uid, users[2].id);
      assert.equal(new Set(r.game.people.map((p) => p.pick)).size, 13);
      assert.equal(r.game.time, 0);
      R.teardown(r);
    },
  );
  await t.test('L’attesa della rissa è riservata agli admin e non varia a timer partito', () => {
    const set = (u, seconds) => S.action(u, { action: 'rumbleWait', seconds });
    assert.equal(S.waitSeconds(), 15);
    assert.throws(() => set(users[1], 5));
    for (const n of [0, -5, 2.4, 121, '3']) assert.throws(() => set(users[0], n));
    set(users[0], 7);
    const key = R.create({ kind: 'rumble', waves: true }).room;
    const a = attach(key, users[0]),
      r = R.rooms.get(key);
    assert.equal(a.res.last.duration, 7);
    a.send('pick', { pick: 4 });
    const deadline = r.startsAt;
    set(users[0], 10);
    R.refreshLobbyTimers();
    const b = attach(key, users[1]);
    assert.equal(b.res.last.duration, 7);
    assert.equal(r.startsAt, deadline);
    R.teardown(r);
    set(users[0], 15);
  });
  await t.test('Una lobby vuota cancella il vecchio timer', () => {
    const key = R.create({ kind: 'rumble', waves: true }).room;
    const a = attach(key, users[0]),
      r = R.rooms.get(key);
    a.send('pick', { pick: 3 });
    a.res.emit('close');
    assert.equal(r.startsAt, null);
    const b = attach(key, users[1]);
    assert.equal(b.res.last.seconds, null);
    R.teardown(r);
  });
  await t.test('Quattro secondi di movimento protetto a ogni ingresso e breve tregua tra colpi', () => {
    const Rissa = require('../rissa.cjs');
    const g = new Rissa(
      users.slice(0, 13).map((u, i) => ({ name: u.name, uid: u.id, pick: i })),
      true,
    );
    const inputs = new Map(g.people.map((p) => [p.uid, 0]));
    for (const f of [g.order[0], g.order[6], g.order[12]]) {
      const o = g.order[1];
      g.time = f.enter;
      const x = f.x;
      inputs.set(f.uid, 2 | 16);
      g.tick(inputs);
      assert.ok(f.x > x);
      assert.equal(f.action, '');
      g.time = f.enter + 239;
      g.hit(o, f, 30, 0);
      assert.equal(f.hp, 500);
      g.time++;
      g.hit(o, f, 30, 0);
      g.hit(o, f, 30, 0);
      assert.equal(f.hp, 470);
      inputs.set(f.uid, 0);
    }
  });
  await t.test(
    'La lobby LAN prenota i bot prima del sorteggio e attende tutti solo se richiesto',
    () => {
      const format = { lan: 3, bots: 3, empty: 'wait', listed: true, picks: [13], groupSize: 3 };
      const { room } = R.create({ kind: 'rumble', format });
      const r = R.rooms.get(room),
        a = attach(room, users[0]),
        b = attach(room, users[1]);
      assert.ok(R.openRumbles().some((x) => x.id === room && x.connected === 2));
      a.send('pick', { pick: 4 });
      assert.equal(r.startsAt, null);
      assert.throws(() => b.send('bots', { picks: [6] }), { status: 403 });
      assert.throws(() => a.send('bots', { picks: [4] }));
      assert.throws(() => b.send('pick', { pick: 13 }));
      a.send('bots', { picks: [7, 13] });
      const c = attach(room, users[2]);
      assert.ok(r.startsAt);
      assert.ok(!R.openRumbles().some((x) => x.id === room));
      assert.throws(() => attach(room, users[3]), /completo/);
      c.send('leave');
      assert.equal(r.startsAt, null);
      attach(room, users[2]);
      R.tick(r, r.startsAt);
      assert.equal(r.game.people.length, 6);
      assert.deepEqual(
        r.game.people.slice(3, 5).map((f) => f.pick),
        [7, 13],
      );
      assert.equal(new Set(r.game.people.map((f) => f.pick)).size, 6);
      const sp = new Feed();
      R.watch(room, sp);
      assert.equal(R.list().find((x) => x.id === room).viewers, 1);
      b.res.emit('close');
      assert.equal(r.game.snapshot().online, 2);
      attach(room, users[1]);
      assert.equal(r.game.snapshot().online, 3);
      for (let i = 0; i < 9100 && r.status === 'play'; i++) R.tick(r, r.next);
      assert.equal(sp.last.ranking.length, 6);
      assert.equal(r.members.length, 0);
      attach(room, users[0]);
      assert.deepEqual(r.format.picks, [7, 13]);
      assert.equal(r.members.length, 1);
      const newHost = attach(room, users[1]);
      r.members[0].res.emit('close');
      newHost.send('bots', { picks: [0] });
      assert.deepEqual(r.format.picks, [0]);
      R.teardown(r);
    },
  );
  await t.test('Rissa su invito con zero bot e posti LAN da 2 a 14', () => {
    const { room } = R.create({
      kind: 'rumble',
      format: { lan: 14, bots: 0, empty: 'skip', groupSize: 0 },
    });
    const r = R.rooms.get(room),
      a = attach(room, users[0]);
    a.send('pick', { pick: 13 });
    assert.equal(r.startsAt, null);
    assert.ok(!R.openRumbles().some((x) => x.id === room));
    for (let i = 1; i < 14; i++) attach(room, users[i]);
    R.tick(r, r.startsAt);
    assert.deepEqual(r.game.counts(), { lan: 14, bots: 0, waiting: 0, out: 0 });
    assert.equal(new Set(r.game.people.map((f) => f.pick)).size, 14);
    R.teardown(r);
  });
  for (const waves of [false, true])
    await t.test(waves ? 'Ingressi a coppie' : 'Rissa simultanea', () => {
      const key = R.create({ kind: 'rumble', waves }).room;
      const a = attach(key, users[0]),
        b = attach(key, users[1]);
      a.send('pick', { pick: 1 });
      assert.throws(() => b.send('pick', { pick: 1 }));
      b.send('pick', { pick: 2 });
      assert.throws(() => b.send('begin'));
      a.send('ready', { ready: true });
      const room = R.rooms.get(key);
      R.tick(room, room.startsAt);
      const r = R.rooms.get(key),
        g = r.game;
      assert.equal(new Set(g.people.map((x) => x.pick)).size, 13);
      assert.equal(g.people.filter((p) => g.alive(p)).length, waves ? 2 : 13);
      const spec = new Feed();
      R.watch(key, spec);
      for (let j = 0; j < 9050 && !g.finished; j++) R.tick(r, r.next);
      assert.equal(spec.last.type, 'end');
      assert.equal(new Set(g.ranking).size, 13);
      R.teardown(r);
    });
});
test.after(() => {
  S.close();
  for (const f of ['club.sqlite', 'club.sqlite-shm', 'club.sqlite-wal']) {
    const file = path.join(dir, f);
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
  fs.rmdirSync(dir);
});

test('Costumi separati per tutti i personaggi e statistiche di allenamento isolate', () => {
  const u = users[26],
    other = users[27];
  const first = S.profile(u.id);
  const before = S.costumes(other.id);
  for (let pick = 0; pick < 14; pick++) {
    const reward = S.reward(u.id, pick);
    if (reward.count < 3) assert.throws(() => S.action(u, { action: 'costume', pick, live: true }));
    for (let n = 0; n < 3; n++)
      S.action(u, {
        action: 'training',
        pick,
        result: { mode: 'cpu', rounds: 2, against: 1, ults: 1, dmg: 2000, maxCombo: 8, blocks: 4 },
      });
    assert.deepEqual(S.reward(u.id, pick), { count: 3, live: true });
    S.action(u, { action: 'costume', pick, live: false });
    assert.deepEqual(S.progress(u.id, pick), { count: 3, live: false });
  }
  assert.throws(() => S.action(u, { action: 'training', pick: 1 }));
  for (const pick of [null, '1', -1, 14, 0.5])
    assert.throws(() => S.action(u, { action: 'training', pick }));
  assert.throws(() => S.action(u, { action: 'training', pick: 1, result: { mode: 'duel' } }));
  assert.deepEqual(S.costumes(other.id), before);
  const profile = S.profile(u.id);
  assert.deepEqual(profile.online, first.online);
  assert.equal(profile.practice.played, first.practice.played + 42);
  assert.equal(profile.practice.dmg, first.practice.dmg + 84000);
});
test('Scelte reali, diretta disabilitata, sblocco e punteggio a tavolino coerenti', () => {
  const tid = S.action(users[0], {
    action: 'create',
    kind: 'ko',
    name: 'Partita unica',
    rules: { finalWins: 4, mirror: false, spectators: false, seconds: 45, hp: 1200, startMeter: 80 },
  }).tid;
  invite(tid, 2);
  const mid = S.tournaments.get(tid).matches[0].id;
  const a = attach(mid, users[0]),
    b = attach(mid, users[1]);
  a.send('pick', { pick: 1 });
  assert.throws(() => b.send('pick', { pick: 1 }));
  b.send('pick', { pick: 9 });
  const r = R.rooms.get(mid);
  assert.equal(r.game.target, 4);
  assert.equal(r.game.f1.meter, 80);
  assert.equal(r.game.timer, 45);
  assert.equal(r.game.maxHp, 1200);
  assert.throws(() => R.watch(mid, new Feed()), { status: 403 });
  assert.ok(!R.list().some((m) => m.id === mid));
  const match = () =>
    S.summary(users[2], R.active, tid, R.playing).events.find((t) => t.id === tid).matches[0];
  const live = match();
  assert.ok(live.live);
  assert.deepEqual(live.liveScore, [0, 0]);
  r.game.f1.wins = 1;
  assert.deepEqual(match().liveScore, [1, 0]);
  assert.deepEqual(live.fighters.map((p) => p.pick).sort(), [1, 9]);
  r.game.f1.score = 888;
  const oldPoints = S.profile(live.a).online.points;
  const before = S.reward(users[0].id, 1);
  R.forfeit(mid, [4, 0], users[0].id);
  assert.deepEqual(match().fighters, live.fighters);
  assert.equal(S.profile(live.a).online.points, oldPoints + 888);
  assert.deepEqual(S.reward(users[0].id, 1), before);
  assert.equal(S.profile(live.a).cups.find((c) => c.id === tid).place, 1);
});
