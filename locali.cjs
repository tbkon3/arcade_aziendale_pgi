'use strict';
// Le dirette locali replicano esclusivamente gli input. Non assegnano vittorie.
const { check, id, integer } = require('./tornei.cjs');
const live = require('./dirette.cjs');
const sessions = new Map();
function stop(r) {
  sessions.delete(r.id);
  live.closeViewers(r, { type: 'notice', text: 'Trasmissione conclusa.' });
}
function command(u, b) {
  if (b.action === 'open') {
    check(
      ['cpu', 'local'].includes(b.mode) &&
        integer(b.a, 0, 13) &&
        integer(b.b, 0, 13) &&
        integer(b.seed, 0, 4294967295),
      'Dati del duello non validi.',
    );
    const stages = b.stages ?? [-1, -1];
    check(
      Array.isArray(stages) && stages.length === 2 && stages.every((n) => integer(n, -2, 13)),
      'Scenari non validi.',
    );
    const stageRule = require('./archivio.cjs').validRule(b.stageRule ?? 'alternate');
    for (const r of sessions.values()) if (r.uid === u.id) stop(r);
    const key = id();
    const players = [
      {
        uid: u.id,
        name: u.name,
        pick: b.a,
        ...(b.a === 13 && require('./archivio.cjs').my8(u.id).live ? { live: true } : {}),
      },
      { uid: 0, name: b.mode === 'cpu' ? 'Computer' : 'Giocatore 2', pick: b.b },
    ];
    sessions.set(key, {
      id: key,
      uid: u.id,
      kind: 'duel',
      members: [],
      viewers: new Set(),
      stamp: Date.now(),
      log: [],
      count: 0,
      start: {
        type: 'begin',
        kind: 'duel',
        mode: b.mode,
        stages,
        stageRule,
        seed: b.seed,
        guard: !!b.guard,
        players,
      },
      status: 'play',
      score: [0, 0],
      label: b.mode === 'cpu' ? 'Allenamento contro il PC' : 'Stessa tastiera',
    });
    return { id: key };
  }
  const r = sessions.get(b.id);
  check(r && r.uid === u.id, 'Diretta terminata.', 409);
  if (b.action === 'stop') {
    stop(r);
    return {};
  }
  check(
    b.action === 'frames' &&
      Array.isArray(b.batch) &&
      b.batch.length <= 100 &&
      b.batch.every((n) => integer(n, 0, 262143)),
    'Sequenza non valida.',
  );
  check(
    Array.isArray(b.score) && b.score.length === 2 && b.score.every((n) => integer(n, 0, 2)),
    'Punteggio non valido.',
  );
  if (r.count + b.batch.length > 30000) {
    stop(r);
    return { closed: true };
  }
  r.stamp = Date.now();
  r.score = b.score;
  if (!!b.pause !== r.pause) {
    r.pause = !!b.pause;
    live.broadcast(r, { type: 'hold', value: r.pause ? 'Pausa caffè' : '' });
  }
  for (const v of b.batch) {
    const a = v & 511,
      d = v >> 9,
      last = r.log.at(-1);
    if (last && last[0] === a && last[1] === d) last[2]++;
    else r.log.push([a, d, 1]);
    r.count++;
  }
  if (b.batch.length) live.broadcast(r, { type: 'batch', batch: b.batch });
  if (b.done) {
    live.closeViewers(r, { type: 'end', reason: 'local', score: r.score, players: r.start.players });
    sessions.delete(r.id);
  }
  return { viewers: r.viewers.size };
}
function list() {
  return [...sessions.values()].map((r) => ({
    id: r.id,
    people: r.start.players,
    kind: 'duel',
    label: r.label,
    viewers: r.viewers.size,
    score: r.score,
    paused: r.pause,
  }));
}
setInterval(() => {
  for (const r of sessions.values()) if (Date.now() - r.stamp > 12000) stop(r);
}, 3000).unref();
module.exports = { list, command, sessions };
