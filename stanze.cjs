'use strict';
const S = require('./archivio.cjs'),
  { check, integer, id, shuffle, rulesFor, walkover } = require('./tornei.cjs');
const { duel, step } = require('./motore.cjs'),
  Rissa = require('./rissa.cjs');
const { randomInt } = require('node:crypto');
const { plan } = require('./public/formato-rissa.js');
const rooms = new Map(),
  seats = new Map();
const Live = require('./dirette.cjs');
const { send, broadcast: all } = Live;
const active = (key) => rooms.get(key)?.status === 'play';
function resolveRule(kind, official) {
  const rules = S.stageRules();
  if (!official) return rules[kind];
  const rule = S.tournaments.get(official.tid)?.stageRule;
  return rule && rule !== 'inherit' ? rule : rules.tournament;
}
function make(key, kind, waves, official) {
  const r = {
    id: key,
    kind,
    waves,
    official,
    // Congela la regola all'apertura della stanza, anche per chi si riconnette.
    stageRule: resolveRule(kind, official),
    status: 'lobby',
    members: [],
    viewers: new Set(),
    stamp: Date.now(),
    pause: false,
  };
  rooms.set(key, r);
  return r;
}
function create(b) {
  check(['duel', 'rumble'].includes(b.kind), 'Scegli una modalità.');
  check(rooms.size < 300, 'Troppe stanze aperte, riprova fra poco.');
  const format = b.kind === 'rumble' ? Rissa.formatFor(b) : undefined;
  const room = make(id(), b.kind, !!format?.groupSize, null);
  room.format = format;
  return { room: room.id };
}
function openRumbles() {
  const list = [];
  for (const r of rooms.values()) {
    if (
      !r.format?.listed ||
      r.status !== 'lobby' ||
      !r.members.length ||
      r.members.length >= r.format.lan
    )
      continue;
    list.push({
      id: r.id,
      host: r.members[0].name,
      format: r.format,
      connected: r.members.length,
      seconds: remaining(r, performance.now()),
    });
  }
  return list;
}
function valid(key, u) {
  const target = S.getMatch(key);
  if (target) {
    const { t, m } = target;
    check(
      !['done', 'cancel'].includes(t.phase) && m.state === 'ready',
      'Questo incontro non è disponibile. Controlla il tabellone.',
      409,
    );
    check(m.a === u.id || m.b === u.id, 'Incontro riservato ai giocatori assegnati.', 403);
    if (!rooms.has(key))
      make(key, 'duel', false, { tid: t.id, title: t.name, a: m.a, b: m.b, rules: rulesFor(t, m) });
  }
  const r = rooms.get(key);
  check(r, 'Stanza scaduta o inesistente.', 404);
  return r;
}
// La sala ha già raccolto le scelte. Riserviamo i posti finché i telefoni aprono il flusso.
function reserve(cast) {
  for (const p of cast.players) check(!seats.has(p.uid), p.name + ' è già in partita.');
  let r;
  if (cast.match) {
    check(
      !rooms.get(cast.match)?.members.length && !rooms.get(cast.match)?.cast,
      'Il match è già aperto.',
    );
    r = valid(cast.match, { id: cast.players[0].uid });
    check(r.official?.rules.spectators !== false, 'Diretta disabilitata per questo torneo.');
  } else {
    r = rooms.get(create({ kind: cast.format ? 'rumble' : 'duel', format: cast.format }).room);
    if (r.format) r.format.variant = cast.mode;
    if (cast.cpu) r.stageRule = S.stageRules().cpu;
  }
  r.cast = cast;
  return r;
}
function refreshLobbyTimers() {
  for (const r of rooms.values())
    if (!r.cast && r.kind === 'rumble' && r.status === 'lobby' && !r.startsAt) lobby(r);
}
function remaining(r, now) {
  return r.startsAt ? Math.max(0, Math.ceil((r.startsAt - now) / 1000)) : null;
}
function countdown(r, now) {
  const seconds = remaining(r, now);
  if (seconds === 0) {
    // Conserva tutte le scelte, anche quelle non confermate.
    const free = shuffle(
      Array.from({ length: 14 }, (_, i) => i).filter(
        (i) => !r.format.picks.includes(i) && !r.members.some((p) => p.pick === i),
      ),
    );
    for (const p of r.members) if (p.pick === null) p.pick = free.pop();
    start(r);
  } else if (seconds !== r.seconds) {
    r.seconds = seconds;
    all(r, { type: 'countdown', seconds });
  }
}
function lobby(r) {
  if (r.cast) return;
  if (r.format) {
    const { needed } = plan(r.format, r.members.length);
    if (!r.members.length || needed) r.startsAt = null;
    if (!r.startsAt) {
      r.duration = S.waitSeconds();
      if (!needed && r.members.some((p) => p.pick !== null))
        r.startsAt = performance.now() + r.duration * 1000;
    }
  }
  r.seconds = remaining(r, performance.now());
  all(r, {
    type: 'lobby',
    format: r.format,
    stageRule: r.stageRule,
    seconds: r.seconds,
    duration: r.duration,
    kind: r.kind,
    waves: r.waves,
    official: r.official,
    people: r.members.map((p) => ({
      uid: p.uid,
      name: p.name,
      pick: p.pick,
      stage: p.stage ?? -1,
      ready: !!p.ready,
      online: !!p.res,
    })),
  });
}
function teardown(r, message) {
  rooms.delete(r.id);
  r.cast?.finish(message);
  Live.closeViewers(r, message || { type: 'notice', text: 'Partita interrotta.' });
  for (const p of r.members) {
    if (seats.get(p.uid) === r.id) seats.delete(p.uid);
    if (p.res) {
      if (message) send(p.res, message);
      p.res.end();
      p.res = null;
    }
  }
}
function abandon(key) {
  const r = rooms.get(key);
  if (r) teardown(r, { type: 'notice', text: 'L’amministratore ha chiuso la partita.' });
}
function disconnect(uid) {
  const r = rooms.get(seats.get(uid));
  const p = r?.members.find((p) => p.uid === uid);
  if (p?.res) p.res.end();
}
function attach(key, u, res) {
  const r = valid(key, u);
  check(
    !seats.get(u.id) || seats.get(u.id) === key,
    'Sei già in un altro incontro in rete. Esci prima da quello.',
    409,
  );
  const reserved = r.cast?.players.find((x) => x.uid === u.id);
  check(!r.cast || reserved, 'Posto riservato alla sala TV.', 403);
  let p = r.members.find((x) => x.uid === u.id);
  if (!p) {
    check(r.status === 'lobby', 'Partita già in corso.');
    check(r.members.length < (r.format?.lan ?? 2), 'Stanza al completo.');
    p = { uid: u.id, name: u.name, pick: null, mask: 0 };
    if (reserved) Object.assign(p, reserved);
    r.members.push(p);
    if (r.cast) r.members.sort((a, b) => a.slot - b.slot);
    if (r.official) r.members.sort((a, b) => (a.uid === r.official.a ? -1 : 1));
  }
  if (p.res) {
    send(p.res, { type: 'notice', text: 'Questa partita è stata aperta in un’altra scheda.' });
    p.res.end();
  }
  p.res = res;
  p.conn = id();
  p.last = -1;
  p.mask = 0;
  p.lost = 0;
  p.at = 0;
  r.stamp = Date.now();
  seats.set(u.id, key);
  Live.open(res);
  send(res, { type: 'hello', uid: u.id, conn: p.conn });
  if (r.cast && r.status === 'lobby') {
    if (r.members.length === r.cast.players.length) start(r);
  } else if (r.status === 'lobby') lobby(r);
  else {
    if (r.format) r.game.online.add(p.uid);
    Live.resume(r, res);
    send(res, { type: 'audience', count: r.viewers.size });
    if (r.kind === 'duel' && r.deadline && r.members.every((x) => x.res)) {
      r.deadline = 0;
      r.next = performance.now() + 350;
      all(r, { type: 'hold', value: r.pause ? 'Pausa condivisa' : '' });
    }
  }
  res.on('close', () => {
    if (p.res !== res) return;
    p.res = null;
    p.lost = Date.now();
    p.mask = 0;
    if (r.status === 'lobby') {
      r.members = r.members.filter((x) => x !== p);
      seats.delete(p.uid);
      lobby(r);
    } else if (r.kind === 'duel') {
      r.pause = false;
      r.deadline = Date.now() + (r.official?.rules.reconnect ?? 60) * 1000;
      all(r, {
        type: 'hold',
        value: `Connessione persa. Attendo il rientro per ${r.official?.rules.reconnect ?? 60} secondi.`,
      });
    } else {
      r.game?.online.delete(p.uid);
      seats.delete(p.uid);
    }
  });
}
function start(r) {
  check(
    r.status === 'lobby' && r.members.every((p) => p.pick !== null && p.res),
    'Manca la conferma di un giocatore.',
  );
  const seed = randomInt(2 ** 32 - 1),
    arena = r.kind === 'rumble';
  check(arena || r.cast?.cpu || r.members.length === 2, 'Attendi l’avversario.');
  r.start = {
    type: 'begin',
    format: r.format,
    stageRule: r.stageRule,
    stages: r.members.map((p) => p.stage ?? -1),
    kind: r.kind,
    seed,
    players: r.members.map((p) => ({
      uid: p.uid,
      name: p.name,
      pick: p.pick,
      ...(S.reward(p.uid, p.pick).live ? { live: true } : {}),
      ...(r.cast ? { slot: p.slot } : {}),
    })),
    official: r.official,
    waves: r.waves,
  };
  if (r.cast) {
    r.start.party = r.cast.mode;
    if (r.cast.cpu) {
      r.start.players.push({ uid: 0, name: 'Computer', pick: r.cast.cpu.pick });
      r.cpuInput = require('./motore.cjs').computer(r.cast.cpu.level);
    }
  }
  r.startsAt = null;
  r.status = 'play';
  r.pause = false;
  r.deadline = 0;
  r.log = [];
  r.roundKey = id();
  if (arena) {
    r.game = new Rissa(r.members, r.waves, r.format);
    r.start.waves = r.game.waves;
    r.start.roster = r.game.people.map(({ uid, name, pick, enter, team, boss, maxHp }) => ({
      uid,
      name,
      pick,
      enter,
      team,
      boss,
      maxHp,
    }));
  } else r.game = duel(r.start.players[0].pick, r.start.players[1].pick, seed, r.official?.rules);
  r.next = performance.now() + (arena ? 0 : 2250);
  all(r, r.start);
  if (arena) all(r, { type: 'arena', ...r.game.snapshot() });
}
function duelStats(f) {
  return { ...f.stats, points: f.score };
}
function end(r, score, reason = 'played') {
  if (r.status !== 'play') return;
  const arena = r.kind === 'rumble',
    ranking = arena ? r.game.ranking : null;
  // Un KO conta per la squadra. Un ritiro o una disconnessione scaduta no.
  const victories = r.members.map((p, i) => {
    if (!arena) return score[i] > score[1 - i];
    if (p.retired) return false;
    return r.game.teamMode ? r.game.people[i].team === r.game.winningTeam : ranking[0] === i;
  });
  let awards;
  const stats = r.start.players.map(({ pick }, i) => {
    if (arena) {
      const { kills, dmg, ults, blocks } = r.game.people[i];
      return { mode: 'rumble', pick, kills, dmg, ults, blocks, place: ranking.indexOf(i) + 1 };
    }
    return {
      mode: 'duel',
      pick,
      ...duelStats(i ? r.game.f2 : r.game.f1),
      rounds: score[i],
      against: score[1 - i],
    };
  });
  if (r.cpuInput) {
    if (reason === 'played')
      S.training(
        { id: r.members[0].uid },
        { pick: r.members[0].pick, result: { ...stats[0], mode: 'cpu' } },
      );
  } else if (r.official) awards = S.official(r.id, score, reason, 0, r.start.players, stats);
  else
    S.transaction(() =>
      r.members.forEach((p, i) => {
        const other = r.members[1 - i];
        S.record(
          r.roundKey,
          p.uid,
          r.cast?.title ?? (arena ? 'Rissa in ufficio' : 'Sfida libera'),
          arena
            ? (p.retired ? 'Ritiro' : ranking.indexOf(i) + 1 + '° posto') +
                ' · ' +
                r.game.people[i].kills +
                ' KO'
            : other.name + ' · ' + score[i] + '–' + score[1 - i],
          victories[i],
          stats[i],
        );
      }),
    );
  if (!r.cpuInput && reason === 'played') {
    for (const p of r.start.players) {
      if (arena && r.members.some((q) => q.uid === p.uid && q.retired)) continue;
      const before = S.reward(p.uid, p.pick);
      const after = S.progress(p.uid, p.pick);
      if (before.count < 3 && after.count === 3) p.unlocked = true;
    }
  }
  const result = {
    type: 'end',
    awards,
    ranking,
    score,
    reason,
    tid: r.official?.tid,
    players: r.start.players,
    roster: r.start.roster,
    winningTeam: arena ? r.game.winningTeam : undefined,
    ...(r.cast
      ? {
          highlights: stats.map(({ ults, blocks, dmg, kills }, i) => ({
            ults,
            blocks,
            dmg,
            kills,
            won: victories[i],
          })),
        }
      : {}),
  };
  if (r.official || r.cast) {
    teardown(r, result);
    return;
  }
  all(r, result);
  Live.closeViewers(r);
  r.status = 'lobby';
  r.stamp = Date.now();
  r.game = null;
  r.log = [];
  // Il pulsante Rivincita reinserisce chi vuole giocare. Chi guarda il podio
  // non deve occupare un posto LAN né essere trascinato nella rissa successiva.
  if (arena) {
    for (const p of r.members) {
      if (seats.get(p.uid) === r.id) seats.delete(p.uid);
      const res = p.res;
      p.res = null;
      res?.end();
    }
    r.members = [];
  }
  r.members = r.members.filter((p) => p.res);
  for (const p of r.members) {
    p.pick = null;
    p.stage = -1;
    p.ready = false;
    p.mask = 0;
  }
  lobby(r);
}
function forfeit(match, score, admin) {
  const r = rooms.get(match);
  const awards = S.official(
    match,
    score,
    'admin',
    admin,
    r?.start?.players,
    r?.game ? [r.game.f1, r.game.f2].map(duelStats) : [],
  );
  if (!r) return;
  const players =
    r.start?.players ??
    [r.official.a, r.official.b].map((uid) => {
      const { name, avatar } = S.person(uid);
      return { uid, name, pick: r.members.find((p) => p.uid === uid)?.pick ?? avatar };
    });
  teardown(r, { type: 'end', tid: r.official.tid, reason: 'admin', players, score, awards });
}
function command(key, u, b) {
  const r = rooms.get(key),
    p = r?.members.find((x) => x.uid === u.id);
  check(p && p.res && b.conn === p.conn, 'Connessione non attiva.', 409);
  if (b.action === 'input') {
    if (r.status !== 'play' || !integer(b.mask, 0, 1023) || !integer(b.n, 0, 1e9) || b.n <= p.last)
      return;
    p.last = b.n;
    p.at = Date.now();
    p.mask = (p.mask & ~(r.kind === 'duel' ? 7 : 271)) | b.mask;
    return;
  }
  check(!r.cast || ['pause', 'leave'].includes(b.action), 'Scelte già chiuse.');
  if (b.action === 'bots') {
    check(
      r.format && r.status === 'lobby' && r.members[0] === p,
      'Solo chi guida la lobby può scegliere i bot.',
      403,
    );
    const picks = Rissa.validatePicks(b.picks, r.format.bots);
    check(!r.members.some((q) => picks.includes(q.pick)), 'Questo personaggio è già di un collega.');
    r.format.picks = picks;
    lobby(r);
    return;
  }
  if (b.action === 'pick') {
    check(r.status === 'lobby' && integer(b.pick, 0, 13), 'Scelta non valida.');
    check(!r.format?.picks.includes(b.pick), 'Personaggio riservato a un bot.');
    check(
      (r.kind !== 'rumble' && r.official?.rules.mirror !== false) ||
        !r.members.some((q) => q !== p && q.pick === b.pick),
      'Personaggio già scelto.',
    );
    check(b.stage === undefined || integer(b.stage, -2, 13), 'Scenario non valido.');
    p.stage = b.stage ?? -1;
    p.pick = b.pick;
    if (r.kind === 'rumble') {
      p.ready = false;
    }
    lobby(r);
    if (r.kind === 'duel' && r.members.length === 2 && r.members.every((p) => p.pick !== null)) start(r);
  } else if (b.action === 'ready') {
    check(
      r.kind === 'rumble' && r.status === 'lobby' && p.pick !== null && typeof b.ready === 'boolean',
      'Scegli prima il personaggio.',
    );
    p.ready = b.ready;
    lobby(r);
  } else if (b.action === 'pause') {
    check(
      r.kind === 'duel' && !r.official && r.status === 'play' && !r.deadline,
      'Pausa non disponibile.',
    );
    r.pause = !r.pause;
    r.next = performance.now();
    all(r, { type: 'hold', value: r.pause ? 'Pausa condivisa' : '' });
  } else if (b.action === 'leave') {
    if (r.status === 'play' && r.kind === 'rumble') {
      r.game.online.delete(p.uid);
      const f = r.game.people.find((f) => f.uid === p.uid);
      if (f && !f.dead) {
        p.retired = true;
        r.game.out(f);
      }
    }
    if (r.status === 'play' && r.kind === 'duel')
      end(r, walkover(r.game.target, r.members[0] !== p), 'resign');
    if (p.res) {
      p.res.end();
      p.res = null;
      seats.delete(u.id);
    }
    if (r.status === 'lobby') {
      r.members = r.members.filter((x) => x !== p);
      lobby(r);
    }
  } else check(false, 'Comando non previsto.');
}
function mask(p, keep) {
  if (!p.res) return 0;
  const v = Date.now() - p.at > 2200 ? 0 : p.mask;
  p.mask &= keep;
  return v;
}
function tick(r, now) {
  if (r.status === 'lobby' && r.startsAt) return countdown(r, now);
  if (r.status !== 'play') return;
  if (r.deadline) {
    if (Date.now() > r.deadline) {
      if (r.members.every((p) => !p.res)) teardown(r);
      else end(r, walkover(r.game.target, r.members[0].res), 'offline');
    }
    return;
  }
  if (r.pause || now < r.next) return;
  r.next = Math.max(r.next + 1000 / 60, now - 80);
  if (r.kind === 'rumble') {
    for (const p of r.members)
      if (!p.res && p.lost && Date.now() - p.lost > 15000) {
        const f = r.game.people.find((f) => f.uid === p.uid);
        if (f && !f.dead) {
          p.retired = true;
          r.game.out(f);
        }
      }
    r.game.tick(new Map(r.members.filter((p) => p.res).map((p) => [p.uid, mask(p, 271)])));
    if (r.game.time % 2 === 0 || r.game.finished) all(r, { type: 'arena', ...r.game.snapshot() });
    if (r.game.finished) end(r);
    return;
  }
  const a = mask(r.members[0], 7),
    b = r.cpuInput ? r.cpuInput(r.game) : mask(r.members[1], 7);
  const last = r.log.at(-1);
  if (last && last[0] === a && last[1] === b) last[2]++;
  else r.log.push([a, b, 1]);
  const score = step(r.game, a, b);
  all(r, [a, b]);
  if (score) end(r, score);
}
function timers() {
  setInterval(() => {
    const now = performance.now();
    for (const r of rooms.values())
      if (r.status === 'play' || r.startsAt)
        try {
          tick(r, now);
        } catch (e) {
          console.error(e);
          teardown(r, {
            type: 'notice',
            text: 'Partita interrotta. Riapri il link per ripetere l’incontro.',
          });
        }
  }, 4).unref();
  setInterval(() => {
    for (const r of rooms.values()) {
      if (!r.members.some((p) => p.res) && r.status === 'lobby' && Date.now() - r.stamp > 1800000) {
        teardown(r);
        continue;
      }
      all(r, { type: 'ping' });
    }
  }, 12000).unref();
}
module.exports = {
  reserve,
  openRumbles,
  forfeit,
  refreshLobbyTimers,
  rooms,
  active,
  playing(key) {
    const room = rooms.get(key);
    if (!room?.official || room.status !== 'play') return;
    return { players: room.start.players, score: [room.game.f1.wins, room.game.f2.wins] };
  },
  disconnect,
  watch: (k, res) => Live.watch(rooms.get(k), res),
  list: () => Live.liveList(rooms),
  create,
  command,
  attach,
  timers,
  abandon,
  teardown,
  tick,
};
