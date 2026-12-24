'use strict';
// Uno spettatore ha soltanto un flusso di lettura. Non esiste un suo posto di gioco.
const { check } = require('./tornei.cjs');
const { entry } = require('./public/formato-rissa.js');
function open(res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'X-Accel-Buffering': 'no',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
  });
}
function write(res, data) {
  if (res.destroyed || res.writableEnded) return;
  if (res.writableLength > 1024 * 1024) {
    res.destroy();
    return;
  }
  res.write(data);
}
const encode = (m) => 'data: ' + JSON.stringify(m) + '\n\n';
function send(res, m) {
  write(res, encode(m));
}
function broadcast(room, m) {
  const data = encode(m);
  for (const p of room.members) if (p.res) write(p.res, data);
  for (const res of room.viewers) write(res, data);
}
function resume(room, res) {
  send(res, { ...room.start, catchup: room.log });
  if (room.kind === 'rumble') send(res, { type: 'arena', ...room.game.snapshot() });
  if (room.pause || room.deadline)
    send(res, {
      type: 'hold',
      value: room.deadline ? 'Riconnessione di un giocatore…' : 'Pausa condivisa',
    });
}
function audience(room) {
  broadcast(room, { type: 'audience', count: room.viewers.size });
}
function watch(room, res) {
  check(room?.status === 'play', 'La diretta è terminata.', 404);
  check(room.official?.rules?.spectators !== false, 'Spettatori disattivati per questo torneo.', 403);
  open(res);
  room.viewers.add(res);
  res.on('close', () => {
    if (room.viewers.delete(res)) audience(room);
  });
  resume(room, res);
  audience(room);
}
function closeViewers(room, m) {
  for (const res of room.viewers) {
    if (m) send(res, m);
    res.end();
  }
  room.viewers.clear();
}
function liveList(rooms) {
  const out = [];
  for (const r of rooms.values()) {
    if (r.status !== 'play' || r.official?.rules?.spectators === false) continue;
    const duel = r.kind === 'duel';
    out.push({
      id: r.id,
      tid: r.official?.tid,
      kind: r.kind,
      viewers: r.viewers.size,
      label:
        r.official?.title ||
        (duel ? 'Duello libero' : 'Rissa · ' + entry(r.format.groupSize, r.game.people.length)),
      counts: duel ? undefined : r.game.counts(),
      connected: duel ? undefined : r.members.filter((p) => p.res).length,
      total: duel ? undefined : r.game.people.length,
      people: r.start.players,
      paused: !!r.deadline || r.pause,
      score: duel ? [r.game.f1.wins, r.game.f2.wins] : null,
      remaining: duel ? undefined : r.game.people.filter((p) => !p.dead).length,
    });
  }
  return out;
}
module.exports = { open, send, broadcast, resume, watch, closeViewers, liveList };
