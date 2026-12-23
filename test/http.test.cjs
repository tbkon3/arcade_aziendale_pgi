'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
const { spawn } = require('node:child_process'),
  { once } = require('node:events');
const { createInterface } = require('node:readline');
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'vdu-http-'));
const env = {
  ...process.env,
  CLUB_DATA: dir,
  CLUB_HOST: '127.0.0.1',
  CLUB_PORT: '0',
  CLUB_KEY: '',
  CLUB_CERT: '',
  CLUB_ORIGIN: '',
};
let server, origin, bootstrap, invite;
async function start() {
  server = spawn(process.execPath, ['--no-warnings', path.join(__dirname, '../server.cjs')], {
    env,
    stdio: ['ignore', 'pipe', 'inherit'],
    windowsHide: true,
  });
  const lines = createInterface({ input: server.stdout });
  for await (const line of lines) {
    const value = line.split(' | ').at(-1);
    if (line.startsWith('Vendicatori')) origin = value;
    if (line.startsWith('Primo')) bootstrap = value;
    if (line.startsWith('Invito')) {
      invite = value;
      break;
    }
  }
  assert.ok(origin && invite);
}
async function stop() {
  if (!server || server.exitCode !== null) return;
  const exit = once(server, 'exit');
  server.kill();
  await exit;
  server = null;
}
function call(route, cookie = '', data) {
  return fetch(origin + route, {
    method: data ? 'POST' : 'GET',
    headers: { cookie, origin, 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined,
  });
}
async function api(route, cookie, data) {
  const r = await call('/api/' + route, cookie, data);
  assert.equal(r.status, 200, route);
  return r.json();
}
const jar = [];
async function connect(route, cookie) {
  const res = await call('/api/' + route, cookie);
  assert.equal(res.status, 200);
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = '';
  const next = async () => {
    while (!text.includes('\n\n')) {
      const packet = await reader.read();
      assert.ok(!packet.done);
      text += packet.value;
    }
    const pos = text.indexOf('\n\n'),
      value = JSON.parse(text.slice(6, pos));
    text = text.slice(pos + 2);
    return value;
  };
  const first = await next();
  return { next, conn: first.conn, close: () => reader.cancel() };
}
test(
  'HTTP e SQLite: 30 sessioni, 15 partite, inviti, privacy e riavvio',
  { timeout: 45000 },
  async () => {
    await start();
    assert.equal((await call('/api/state')).status, 401);
    assert.equal((await call('/ufficio/colleghi.js')).status, 401);
    assert.equal((await call('/dati/club.sqlite', '')).status, 401);
    for (let i = 0; i < 30; i++) {
      const r = await call('/api/signup', '', {
        name: 'Prova' + i,
        password: 'password-test',
        avatar: i % 13,
        code: i ? invite : bootstrap,
      });
      assert.equal(r.status, 200);
      jar.push(r.headers.get('set-cookie').split(';')[0]);
    }
    assert.equal((await call('/dati/club.sqlite', jar[0])).status, 404);
    assert.equal((await call('/club-inviti.json', jar[0])).status, 404);
    const defaults = (await api('state', jar[0])).keys;
    const custom = { ...defaults, punch: 'KeyC', dash: 'KeyX', special2: 'KeyV' };
    await api('manage', jar[1], { action: 'keys', keys: custom, uid: 1 });
    assert.deepEqual((await api('stages', jar[1])).keys, custom);
    assert.deepEqual((await api('state', jar[0])).keys, defaults);
    assert.equal((await api('state', jar[1])).invite, undefined);
    for (const keys of [
      null,
      {},
      { ...custom, ult: custom.punch },
      { ...custom, left: 'KeyP' },
      { ...custom, extra: 'KeyY' },
    ]) {
      assert.equal((await call('/api/manage', jar[1], { action: 'keys', keys })).status, 400);
    }
    assert.equal(
      (await call('/api/manage', jar[2], { action: 'create', kind: 'ko', name: 'Test' })).status,
      403,
    );
    assert.equal((await api('state', jar[0])).rumbleWait, 15);
    assert.equal((await call('/api/manage', jar[1], { action: 'rumbleWait', seconds: 10 })).status, 403);
    await api('manage', jar[0], { action: 'rumbleWait', seconds: 10 });
    const { tid } = await api('manage', jar[0], { action: 'create', name: 'Test 30', kind: 'ko' });
    for (let i = 0; i < 2; i++) await api('manage', jar[i], { action: 'enroll', id: tid });
    await api('manage', jar[0], { action: 'begin', id: tid });
    const get = async () => (await api('state?id=' + tid, jar[0])).events[0];
    const mid = (await get()).matches[0].id;
    assert.equal((await api('turn', jar[0])).ready.id, mid);
    assert.equal((await api('turn', jar[2])).ready, null);
    assert.equal((await call('/api/live/' + mid, jar[2])).status, 403);
    const feeds = [];
    for (let i = 0; i < 30; i += 2) {
      const room = i ? (await api('new', jar[i], { kind: 'duel' })).room : mid;
      for (let j = 0; j < 2; j++) {
        const cookie = jar[i + j],
          feed = await connect('live/' + room, cookie);
        feeds.push(feed);
        await api('play', cookie, { room, action: 'pick', pick: j, conn: feed.conn });
      }
    }
    assert.equal((await api('state', jar[0])).live.length, 15);
    const spectator = await connect('watch/' + mid, jar[2]);
    await Promise.all(
      [...feeds, spectator].map(async (f) => {
        let count = 0;
        while (count < 12) {
          if (Array.isArray(await f.next())) count++;
        }
      }),
    );
    assert.equal((await call('/api/play', jar[2], { room: mid, action: 'leave' })).status, 409);
    await api('play', jar[0], { room: mid, action: 'leave', conn: feeds[0].conn });
    assert.equal((await get()).phase, 'done');
    await Promise.all([...feeds, spectator].map((f) => f.close().catch(() => {})));
    const saved = (await get()).champion;
    assert.equal((await api('turn', jar[0])).ready, null);
    const originalInvite = invite,
      firstCode = bootstrap;
    await stop();
    invite = bootstrap = undefined;
    await start();
    assert.ok(originalInvite === invite && !bootstrap);
    assert.equal(
      (
        await call('/api/signup', '', {
          name: 'SecondAdmin',
          password: 'password-test',
          avatar: 0,
          code: firstCode,
        })
      ).status,
      403,
    );
    assert.deepEqual((await api('state', jar[1])).keys, custom);
    assert.deepEqual((await api('stages', jar[2])).keys, defaults);
    assert.equal((await get()).champion, saved);
    assert.equal((await get()).awards.podium[0].id, saved);
    assert.equal((await api('state', jar[1])).rumbleWait, 10);
    assert.equal((await api('state', jar[1])).totals.wins, 1);
    await api('logout', jar[1], {});
    assert.equal((await call('/api/state', jar[1])).status, 401);
  },
);
test.after(async () => {
  await stop();
  for (const f of ['club.sqlite', 'club.sqlite-shm', 'club.sqlite-wal']) {
    const file = path.join(dir, f);
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
  fs.rmdirSync(dir);
});
