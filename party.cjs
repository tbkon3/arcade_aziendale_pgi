'use strict';
const S = require('./archivio.cjs'),
  R = require('./stanze.cjs');
const { randomInt } = require('node:crypto');
const { id, check, integer, shuffle, rulesFor } = require('./tornei.cjs');
const QR = require('./vendor/QRCode');
const displays = new Map(),
  halls = new Map();
const modes = {
  duel: 'Duello',
  cpu: 'Contro il PC',
  king: 'Re della collina',
  rumble: 'Rissa reale',
  teams: 'Guerra tra reparti',
  boss: 'Boss aziendale',
  cup: 'Torneo',
};
const isArena = (h) => ['teams', 'boss', 'rumble'].includes(h.mode);
const cup = (h) => (h.mode === 'cup' ? S.tournaments.get(h.tid) : null);
const validCup = (t) => t && ['ko', 'groups'].includes(t.phase) && t.rules?.spectators !== false;
const next = (h) => cup(h)?.matches.find((m) => m.id === h.match && m.state === 'ready');
function lineup(h) {
  if (h.mode === 'cup') {
    const m = next(h);
    return m ? [m.a, m.b].map((uid) => h.people.find((p) => p.uid === uid)).filter(Boolean) : [];
  }
  return h.people.filter((p) => !p.watch).slice(0, h.mode === 'cpu' ? 1 : isArena(h) ? 14 - h.bots : 2);
}
function codeFor(all) {
  let code;
  do {
    code = String(randomInt(100000, 1000000));
  } while (all.has(code));
  return code;
}
function display(cookie) {
  const token = /(?:^|;\s*)pgi_tv=([a-f0-9]{24})(?:;|$)/.exec(cookie || '')?.[1];
  const d = displays.get(token);
  if (d && d.until > Date.now()) return d;
}
function openTV() {
  check(displays.size < 100, 'Troppe richieste TV.', 429);
  const token = id(),
    pin = codeFor(new Set([...displays.values()].map((d) => d.pin)));
  displays.set(token, { pin, until: Date.now() + 300000 });
  return token;
}
function qrPath(d, origin) {
  const qr = new QR(0, 0);
  qr.addData(origin + '/party?' + (d.hall ? 'code=' + d.hall.code : 'pair=' + d.pin));
  qr.make();
  const w = qr.getModuleCount() + 8;
  let path = '';
  qr.modules.forEach((row, y) =>
    row.forEach((v, x) => {
      if (v) path += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z';
    }),
  );
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
    w +
    ' ' +
    w +
    '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="' +
    path +
    '"/></svg>'
  );
}
function pair(u, b) {
  S.admin(u);
  const d = [...displays.values()].find((x) => x.pin && x.pin === b.pin && x.until > Date.now());
  check(d, 'Codice TV scaduto o già utilizzato.');
  if (b.mirror) {
    d.hall = halls.get(b.mirror);
    check(d.hall, 'Sala inesistente.');
  } else {
    const code = codeFor(halls);
    const name =
      String(b.name || 'Arena PGI')
        .trim()
        .slice(0, 30) || 'Arena PGI';
    d.hall = {
      code,
      name,
      host: u.id,
      mode: 'rumble',
      bots: 2,
      picks: [],
      batch: 0,
      level: 1,
      people: [],
      wait: S.waitSeconds(),
      fun: true,
      signals: [],
      table: new Map(),
      votes: new Map(),
      lastTV: Date.now(),
    };
    halls.set(code, d.hall);
  }
  delete d.pin;
  d.until = Date.now() + 12 * 3600000;
  return { code: d.hall.code };
}
function signal(h, type, p, value) {
  h.signals.push({ key: id(), type, name: p.name, uid: p.uid, value, at: Date.now() });
  h.signals = h.signals.slice(-16);
}
function release(h) {
  h.clock = 0;
  h.message = '';
  for (const p of h.people) p.ready = false;
}
function complete(h, m) {
  h.game = null;
  h.clock = 0;
  h.votes.clear();
  h.signals = [];
  release(h);
  if (m?.type !== 'end') {
    h.message = m?.text || 'Incontro interrotto. Rientrate in sala.';
    return;
  }
  const a = m.ranking ? m.roster[m.ranking[0]] : m.players[Number(m.score[1] > m.score[0])];
  const name =
    m.winningTeam == null
      ? a.name
      : h.mode === 'boss'
        ? m.winningTeam
          ? 'Il boss'
          : 'La squadra'
        : ['Team Arancio', 'Team Blu'][m.winningTeam];
  h.last = { name, pick: a.pick, score: m.score, at: Date.now() };
  for (const [i, p] of m.players.entries()) {
    if (!p.uid) continue;
    const line = h.table.get(p.uid) ?? { wins: 0, played: 0, ults: 0, blocks: 0, dmg: 0, kills: 0 };
    line.name = p.name;
    line.pick = p.pick;
    line.played++;
    const won = m.highlights?.[i]?.won ?? a.uid === p.uid;
    if (won) line.wins++;
    for (const k of ['ults', 'blocks', 'dmg', 'kills']) line[k] += m.highlights?.[i]?.[k] || 0;
    h.table.set(p.uid, line);
  }
  if (h.mode === 'cup' && cup(h)?.phase === 'done')
    h.cue = { name: 'awards', until: Date.now() + 18000, from: Date.now() + 10500 };
  if (h.mode === 'king') {
    h.streak = { uid: a.uid, name, count: h.streak?.uid === a.uid ? h.streak.count + 1 : 1 };
    const loser = m.players.find((p) => p.uid !== a.uid);
    const i = h.people.findIndex((p) => p.uid === loser.uid);
    if (i >= 0) h.people.push(...h.people.splice(i, 1));
  }
  h.match = null;
  if (h.mode === 'cup') for (const q of h.people) q.pick = null;
}
function checkLineup(h, players) {
  check(Date.now() - h.lastTV < 12000, 'Riattiva la TV per giocare.');
  const total = players.length + h.bots;
  check(
    players.length && players.every((p) => Date.now() - p.at < 12000),
    'Manca un telefono. Controlla chi è connesso.',
  );
  if (isArena(h)) {
    check(total >= 2 && total <= 14, 'Aggiungi almeno un avversario.');
    if (h.mode === 'teams') {
      check(total >= 4, 'Servono almeno 4 lottatori, inclusi i bot.');
      check(
        Math.abs(players.reduce((n, p) => n + (p.team ? 1 : -1), 0)) <= h.bots + 1,
        'Bilancia i due reparti o aggiungi bot.',
      );
    }
  } else check(players.length === (h.mode === 'cpu' ? 1 : 2), 'In attesa degli sfidanti.');
  if (h.mode === 'cup') check(validCup(cup(h)) && next(h), 'Incontro non disponibile.');
}
function launch(h) {
  const players = lineup(h);
  checkLineup(h, players);
  const all = shuffle(
    Array.from({ length: 14 }, (_, i) => i).filter(
      (i) => !h.picks.includes(i) && !players.some((p) => i === p.pick),
    ),
  );
  const cast = {
    mode: h.mode,
    title: modes[h.mode],
    match: next(h)?.id,
    finish: (m) => complete(h, m),
    players: players.map((p, slot) => ({
      uid: p.uid,
      name: p.name,
      slot,
      pick: p.pick ?? all.pop(),
      stage: p.stage,
      team: p.team,
    })),
  };
  if (h.mode === 'cpu') cast.cpu = { pick: h.picks[0] ?? all.pop(), level: h.level };
  if (isArena(h)) {
    const total = players.length + h.bots;
    cast.format = {
      lan: players.length,
      bots: h.bots,
      picks: h.picks,
      empty: 'wait',
      groupSize: h.batch >= total ? 0 : h.batch,
    };
  }
  const r = R.reserve(cast);
  h.cue = null;
  h.clock = 0;
  h.game = r.id;
  h.started = Date.now();
  h.message = '';
  h.signals = [];
  h.nextVote = h.started + 16000;
  for (const p of players) {
    p.lastReact = p.lastFind = 0;
  }
}
function chooseMatch(h) {
  const t = cup(h);
  if (!validCup(t)) {
    h.match = null;
    return;
  }
  if (!next(h)) {
    const list = t.matches.filter((m) => m.state === 'ready');
    const m =
      list.find((m) => R.active(m.id)) ||
      list.find((m) => [m.a, m.b].every((uid) => h.people.some((p) => p.uid === uid))) ||
      list[0];
    h.match = m?.id;
    if (m) {
      release(h);
      for (const q of h.people) q.pick = null;
    }
  }
}
function tick(h, now = Date.now()) {
  const r = R.rooms.get(h.game);
  if (r) {
    if (r.status === 'lobby' && now - h.started > 15000)
      R.teardown(r, { type: 'notice', text: 'Manca un controller. Controllate il Wi-Fi e riprovate.' });
    if (r.status === 'play' && h.fun && isArena(h) && now >= h.nextVote) {
      if (h.votes.size) {
        const count = (k) => [...h.votes.values()].filter((v) => v === k).length;
        const effect = shuffle(['coffee', 'cake', 'rush']).sort((a, b) => count(b) - count(a))[0];
        r.game.crowd(effect);
        signal(h, 'event', { name: 'La curva' }, effect);
      }
      h.votes.clear();
      h.nextVote = now + 16000;
    }
    return;
  }
  if (h.game) {
    complete(h);
    return;
  }
  const gone = h.people.filter((p) => now - p.at > 45000);
  if (gone.length) {
    const lostPlayer = lineup(h).some((p) => gone.includes(p));
    h.people = h.people.filter((p) => !gone.includes(p));
    if (lostPlayer) release(h);
  }
  if (h.people.length && !h.people.some((p) => p.uid === h.host)) h.host = h.people[0].uid;
  chooseMatch(h);
  const group = lineup(h);
  if (
    !h.clock &&
    ['cup', 'king'].includes(h.mode) &&
    group.length === 2 &&
    group.every((p) => p.ready) &&
    !R.active(h.match)
  )
    h.clock = now + 4000;
  if (h.clock && now >= h.clock) {
    try {
      launch(h);
    } catch (e) {
      release(h);
      h.message = e.status ? e.message : 'Impossibile aprire la partita.';
      if (!e.status) console.error(e);
    }
  }
}
function program(h, b) {
  const { mode, bots, batch, level, wait, fun } = b;
  check(
    typeof mode === 'string' &&
      Object.hasOwn(modes, mode) &&
      integer(wait, 1, 120) &&
      typeof fun === 'boolean',
    'Configurazione non valida.',
  );
  check(
    integer(level, 0, 2) && integer(bots, 0, 13) && (batch === 0 || integer(batch, 2, 13)),
    'Controlla bot, livello e ondate.',
  );
  if (mode === 'cup')
    check(validCup(S.tournaments.get(b.tid)), 'Scegli un torneo avviato con gli spettatori abilitati.');
  const count = ['cpu', 'boss'].includes(mode) ? 1 : ['rumble', 'teams'].includes(mode) ? bots : 0;
  if (['rumble', 'teams', 'boss'].includes(mode))
    check(
      h.people.filter((p) => !p.watch).length + count <= 14,
      'Troppi bot per i partecipanti presenti.',
    );
  const changed = h.mode !== mode || h.tid !== b.tid;
  Object.assign(h, {
    mode,
    bots: count,
    batch: mode === 'rumble' ? batch : 0,
    level,
    wait,
    fun: mode !== 'cup' && fun,
    tid: mode === 'cup' ? b.tid : undefined,
  });
  h.cue = null;
  if (changed) {
    h.streak = null;
    h.picks = [];
    h.match = null;
    h.last = null;
    h.people.forEach((p, i) => {
      p.pick = null;
      p.team = i % 2;
    });
  } else h.picks = h.picks.slice(0, count);
  release(h);
  chooseMatch(h);
}
function control(h, p, b) {
  const r = R.rooms.get(h.game);
  const players = lineup(h);
  const assigned = r ? r.cast.players.some((q) => q.uid === p.uid) : players.includes(p);
  if (['find', 'react', 'vote'].includes(b.action)) {
    check(r?.status === 'play', 'La partita non è in corso.');
    const f = r.format ? r.game.people.find((f) => f.uid === p.uid) : null;
    if (b.action === 'find') {
      check(f && !f.dead, 'Sei fuori dal ring.');
      check(Date.now() - p.lastFind >= 5000, 'Riprova tra qualche secondo.');
      p.lastFind = Date.now();
      signal(h, 'find', p);
      return;
    }
    check(h.fun && h.mode !== 'cup' && (!assigned || f?.dead), 'Riservato al pubblico.');
    if (b.action === 'vote') {
      check(r.format && ['coffee', 'cake', 'rush'].includes(b.value), 'Votazione non disponibile.');
      h.votes.set(p.uid, b.value);
      return;
    }
    check(integer(b.value, 0, 5) && Date.now() - (p.lastReact || 0) >= 1800, 'Aspetta un istante!');
    signal(h, 'react', p, b.value);
    p.lastReact = Date.now();
    return;
  }
  if (b.action === 'leave') {
    check(
      !r || !assigned || (r.format && r.members.some((q) => q.uid === p.uid && !q.res)),
      'Esci prima dal combattimento.',
    );
    h.people = h.people.filter((q) => q !== p);
    if (p.uid === h.host) h.host = h.people[0]?.uid;
    if (!r && assigned) release(h);
    return;
  }
  if (b.action === 'host') {
    const target = h.people.find((q) => q.uid === b.to);
    check(p.uid === h.host && target, 'Regia non disponibile.', 403);
    h.host = target.uid;
    return;
  }
  check(!r && !R.active(h.match), 'Incontro già avviato.');
  if (b.action === 'watch') {
    check(!h.clock && h.mode !== 'cup', 'Posti bloccati.');
    if (p.watch && isArena(h)) check(players.length + h.bots < 14, 'Posti esauriti.');
    // Rientrando dalla curva ci si rimette in fondo, anche se si era entrati in sala per primi.
    if (p.watch && h.mode === 'king') h.people.push(...h.people.splice(h.people.indexOf(p), 1));
    p.watch = !p.watch;
    p.pick = null;
    p.ready = false;
    return;
  }
  if (b.action === 'pick') {
    check(assigned, 'Attendi il tuo turno.');
    check(integer(b.pick, 0, 13) && integer(b.stage, -2, 13), 'Scelta non valida.');
    if (isArena(h) || (h.mode === 'cup' && !rulesFor(cup(h), next(h)).mirror))
      check(!players.some((q) => q !== p && q.pick === b.pick), 'Personaggio già scelto.');
    check(!h.picks.includes(b.pick), 'Personaggio riservato al PC.');
    p.pick = b.pick;
    p.stage = b.stage;
    p.ready = b.ready === true;
    p.live = S.reward(p.uid, p.pick).live;
    if (h.mode === 'teams' && integer(b.team, 0, 1)) p.team = b.team;
    if (!p.ready && ['king', 'cup'].includes(h.mode)) h.clock = 0;
    return;
  }
  check(h.host === p.uid, 'Solo la regia può farlo.', 403);
  if (b.action === 'cue') {
    check(['table', 'demo', 'auto', 'awards'].includes(b.name), 'Scena non disponibile.');
    check(!h.clock, 'Conto alla rovescia in corso.');
    if (['table', 'awards'].includes(b.name)) check(h.table.size, 'Completa prima un incontro.');
    h.cue = { name: b.name, until: Date.now() + 14000 };
    return;
  }
  if (b.action === 'cancel') {
    release(h);
    return;
  }
  if (b.action === 'start' || b.action === 'now') {
    checkLineup(h, players);
    if (b.action === 'now' || h.mode === 'cup')
      check(
        players.every((q) => q.ready),
        'Aspetta che tutti siano pronti.',
      );
    if (b.action === 'now') launch(h);
    else if (!h.clock) h.clock = Date.now() + h.wait * 1000;
    return;
  }
  check(!h.clock, 'Annulla prima il conto alla rovescia.');
  if (b.action === 'program') return program(h, b);
  if (b.action === 'bots') {
    const picks = require('./rissa.cjs').validatePicks(b.picks, h.bots);
    check(!players.some((q) => picks.includes(q.pick)), 'Ritratto occupato.');
    h.picks = picks;
    return;
  }
  if (b.action === 'match') {
    check(
      validCup(cup(h)) && cup(h).matches.some((m) => m.id === b.match && m.state === 'ready'),
      'Incontro non disponibile.',
    );
    h.match = b.match;
    for (const q of h.people) q.pick = null;
    release(h);
    return;
  }
  if (b.action === 'remove') {
    check(b.to !== p.uid, 'Trasferisci prima la regia.');
    h.people = h.people.filter((q) => q.uid !== b.to);
    if (players.some((q) => q.uid === b.to)) release(h);
    return;
  }
  check(false, 'Azione non disponibile.');
}
function board(t) {
  if (!t) return null;
  const names = new Map();
  function name(id) {
    if (!id) return 'Da definire';
    if (!names.has(id)) names.set(id, S.person(id)?.name || '—');
    return names.get(id);
  }
  return {
    name: t.name,
    phase: t.phase,
    awards: S.awards(t),
    matches: t.matches
      .filter((m) => m.a && m.b)
      .map((m) => ({
        id: m.id,
        a: name(m.a),
        b: name(m.b),
        group: m.group,
        round: m.round,
        state: m.state,
        score: m.score,
        live: R.active(m.id),
      })),
  };
}
function liveId(h) {
  return R.active(h.game) ? h.game : h.match && R.active(h.match) ? h.match : null;
}
function state(h, p) {
  const { code, name, mode, bots, batch, picks, fun, wait, host, level, tid, message, last, streak } = h;
  const players = lineup(h);
  const queue = mode === 'king' ? h.people.filter((q) => !q.watch && !players.includes(q)) : [];
  const live = liveId(h),
    r = R.rooms.get(h.game);
  const tv = !p;
  const audience =
    p &&
    (!r?.cast?.players.some((q) => q.uid === p.uid) ||
      r?.game?.people?.find((f) => f.uid === p.uid)?.dead);
  const player = p && r?.cast?.players.some((q) => q.uid === p.uid);
  const activeStage = cup(h)?.stageRule;
  const rule =
    activeStage && activeStage !== 'inherit'
      ? activeStage
      : S.stageRules()[
          h.mode === 'cup' ? 'tournament' : h.mode === 'cpu' ? 'cpu' : isArena(h) ? 'rumble' : 'duel'
        ];
  return {
    code,
    name,
    mode,
    bots,
    batch,
    picks,
    fun,
    wait,
    host,
    level,
    tid,
    message,
    last,
    streak,
    title: modes[mode],
    rule,
    unique: isArena(h) || !!(next(h) && rulesFor(cup(h), next(h)).mirror === false),
    ...(tv && !live
      ? {
          records: [...h.table.values()].sort((a, b) => b.wins - a.wins || b.dmg - a.dmg),
          cue: h.cue && Date.now() < h.cue.until && Date.now() >= (h.cue.from || 0) ? h.cue.name : null,
        }
      : {}),
    me: p?.uid,
    clock: h.clock ? Math.max(0, Math.ceil((h.clock - Date.now()) / 1000)) : null,
    signals: h.signals.filter((s) => Date.now() - s.at < 3000),
    match: h.match,
    board: !live ? board(cup(h)) : undefined,
    game: h.game,
    live,
    play: player,
    canReact: !!(audience && fun && h.game && live),
    vote:
      live && fun && isArena(h)
        ? {
            seconds: Math.max(0, Math.ceil((h.nextVote - Date.now()) / 1000)),
            count: h.votes.size,
            choice: h.votes.get(p?.uid),
          }
        : null,
    people: h.people.map((q) => ({
      uid: q.uid,
      name: q.name,
      pick: q.pick,
      live: q.live,
      ready: q.ready,
      stage: q.stage,
      team: q.team,
      watch: q.watch,
      slot: players.indexOf(q),
      ...(mode === 'king' && { queue: queue.indexOf(q) + 1 }),
      online: Date.now() - q.at < 12000,
      wins: h.table.get(q.uid)?.wins || 0,
    })),
    ...(tv
      ? {}
      : {
          admin: p.uid === host,
          options:
            p.uid === host && !live
              ? [...S.tournaments.values()].filter(validCup).map((t) => ({ id: t.id, name: t.name }))
              : undefined,
        }),
  };
}
function command(u, b) {
  if (b.action === 'pair') return pair(u, b);
  if (b.action === 'screens') {
    S.admin(u);
    return [...halls.values()].map((h) => ({
      code: h.code,
      name: h.name,
      count: [...displays.values()].filter((d) => d.hall === h).length,
    }));
  }
  const h = halls.get(b.code);
  check(h, 'Sala non trovata. Scansiona di nuovo il QR.', 404);
  if (b.action === 'close') {
    S.admin(u);
    check(!h.game, 'Concludi la partita prima di chiudere la sala.');
    for (const [key, d] of displays) if (d.hall === h) displays.delete(key);
    halls.delete(h.code);
    return {};
  }
  let p = h.people.find((q) => q.uid === u.id);
  if (!p && b.action === 'join') {
    check(h.people.length < 64, 'Sala piena.');
    const n = h.people.filter((q) => !q.watch).length;
    p = {
      uid: u.id,
      name: u.name,
      pick: null,
      stage: -1,
      ready: false,
      team: n % 2,
      // In modalità Re i primi due posti sono già occupati. I nuovi arrivati si accodano.
      watch: h.mode !== 'king' && !!(h.clock || h.game || (isArena(h) && n + h.bots >= 14)),
    };
    h.people.push(p);
    if (!h.host || !h.people.some((q) => q.uid === h.host)) h.host = u.id;
    signal(h, 'join', p);
  }
  check(p, 'Rientra nella sala.', 409);
  p.at = Date.now();
  if (!['join', 'sync'].includes(b.action)) control(h, p, b);
  if (b.action === 'leave') return {};
  return {
    ...state(h, p),
    ...(b.action === 'join'
      ? { pad: S.padFor(u.id), costumes: S.costumes(u.id), keys: S.keysFor(u.id) }
      : {}),
  };
}
function tvState(d) {
  if (!d.hall) return { pin: d.pin };
  d.hall.lastTV = Date.now();
  return state(d.hall);
}
function watch(d, key, res) {
  check(d?.hall && liveId(d.hall) === key, 'Diretta non disponibile.', 403);
  return R.watch(key, res);
}
function sweep() {
  const now = Date.now();
  for (const [k, d] of displays) if (d.until < now) displays.delete(k);
  for (const [k, h] of halls) {
    if (!h.game && ![...displays.values()].some((d) => d.hall === h)) {
      halls.delete(k);
      continue;
    }
    tick(h, now);
  }
}
module.exports = { openTV, display, qrPath, command, tvState, watch, sweep };
