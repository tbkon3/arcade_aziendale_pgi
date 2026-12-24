'use strict';
const { randomBytes, randomInt } = require('node:crypto');
const id = () => randomBytes(12).toString('hex');
function check(ok, msg, status = 400) {
  if (!ok) throw Object.assign(Error(msg), { status });
}
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const defaults = {
  wins: 2,
  groupWins: 0,
  semiWins: 0,
  finalWins: 0,
  seconds: 99,
  hp: 1000,
  startMeter: 0,
  reconnect: 60,
  carry: true,
  autoBlock: true,
  mirror: true,
  spectators: true,
  seeded: false,
  returnGames: false,
};
function settings(input = {}) {
  check(
    input &&
      typeof input === 'object' &&
      !Array.isArray(input) &&
      Object.keys(input).every((k) => Object.hasOwn(defaults, k)),
    'Regole del torneo non valide.',
  );
  const rules = { ...defaults, ...input };
  for (const [key, min, max] of [
    ['wins', 1, 5],
    ['groupWins', 0, 5],
    ['semiWins', 0, 5],
    ['finalWins', 0, 5],
    ['seconds', 15, 99],
    ['hp', 500, 2000],
    ['startMeter', 0, 100],
    ['reconnect', 10, 180],
  ])
    check(
      integer(rules[key], min, max),
      'Controlla round, durata, vita, super e tempo di riconnessione.',
    );
  for (const key of Object.keys(defaults))
    if (typeof defaults[key] === 'boolean')
      check(typeof rules[key] === 'boolean', 'Opzione del torneo non valida.');
  return rules;
}
function rulesFor(t, m) {
  const rules = { ...defaults, ...t.rules };
  const remaining = m.group ? null : t.matches.at(-1).round - m.round;
  const override = m.group
    ? rules.groupWins
    : remaining === 0
      ? rules.finalWins
      : remaining === 1
        ? rules.semiWins
        : 0;
  return { ...rules, wins: override || rules.wins };
}
function walkover(wins, first) {
  return first ? [wins, 0] : [0, wins];
}
function create({ name, kind, size = 4, pass = 2, limit = 32, rules }) {
  check(
    typeof name === 'string' && name.trim().length >= 2 && name.length <= 56,
    'Dai al torneo un nome da 2 a 56 caratteri.',
  );
  check(['ko', 'groups'].includes(kind) && integer(limit, 2, 64), 'Controlla formula e capienza.');
  if (kind === 'groups')
    check(
      integer(size, 2, 12) && integer(pass, 1, size - 1) && limit > pass,
      'Scegli da 2 a 12 per girone e meno qualificati dei posti.',
    );
  return {
    id: id(),
    rules: settings(rules),
    name: name.trim(),
    kind,
    limit,
    size,
    pass,
    players: [],
    groups: [],
    matches: [],
    phase: 'open',
    created: Date.now(),
    champion: null,
  };
}
function enroll(t, u, on) {
  check(t.phase === 'open', 'Le iscrizioni sono chiuse.');
  if (!on) {
    t.players = t.players.filter((p) => p !== u);
    return;
  }
  check(t.players.length < t.limit, 'Torneo al completo.');
  check(!t.players.includes(u), 'Iscrizione già presente.');
  t.players.push(u);
}
function match(t, group, round, index, a, b) {
  const m = { id: id(), group, round, index, a, b, state: 'waiting', winner: null, score: null };
  t.matches.push(m);
  return m;
}
function begin(t) {
  check(t.phase === 'open', 'Il torneo è già partito.');
  const list = t.rules?.seeded ? t.players.slice() : shuffle(t.players);
  check(list.length >= 2, 'Servono almeno due iscritti.');
  if (t.kind === 'ko') {
    bracket(t, list);
    return;
  }
  const n = Math.ceil(list.length / t.size);
  check(
    Math.floor(list.length / n) >= t.pass && t.pass * n >= 2 && list.length > n * t.pass,
    'Troppi qualificati o meno di due finalisti. Cambia la dimensione dei gironi o il numero di qualificati.',
  );
  t.groups = Array.from({ length: n }, (_, i) => list.filter((_, k) => k % n === i));
  t.phase = 'groups';
  t.groups.forEach((g, gi) => {
    const start = t.matches.length;
    const a = g.slice();
    if (a.length % 2) a.push(null);
    for (let r = 1; r < a.length; r++) {
      for (let i = 0; i < a.length / 2; i++) {
        const l = a[i],
          h = a[a.length - 1 - i];
        if (l && h) match(t, gi + 1, r, i, ...(r % 2 ? [h, l] : [l, h]));
      }
      a.splice(1, 0, a.pop());
    }
    if (t.rules?.returnGames)
      for (const m of t.matches.slice(start))
        match(t, gi + 1, m.round + a.length - 1, m.index, m.b, m.a);
  });
  advance(t);
}
function standings(t, gi) {
  const members = t.groups[gi - 1],
    stats = new Map(members.map((p, i) => [p, { id: p, w: 0, l: 0, d: 0, seed: i, h: 0 }]));
  const done = t.matches.filter((m) => m.group === gi && m.state === 'done');
  for (const m of done) {
    const a = stats.get(m.a),
      b = stats.get(m.b);
    (m.winner === m.a ? a : b).w++;
    (m.winner === m.a ? b : a).l++;
    const delta = m.score[0] - m.score[1];
    a.d += delta;
    b.d -= delta;
  }
  // A parità di vittorie contano solo gli scontri fra i pari merito.
  for (const m of done) if (stats.get(m.a).w === stats.get(m.b).w) stats.get(m.winner).h++;
  return [...stats.values()].sort((a, b) => b.w - a.w || b.h - a.h || b.d - a.d || a.seed - b.seed);
}
function bracket(t, entrants) {
  t.phase = 'ko';
  let order = [1, 2],
    r = 1;
  while (order.length < entrants.length) {
    const sum = order.length * 2 + 1;
    order = order.flatMap((x) => [x, sum - x]);
  }
  let previous = [];
  for (let n = order.length; n > 1; n /= 2, r++) {
    const current = [];
    for (let i = 0; i < n; i += 2) {
      const m = match(t, 0, r, i / 2, null, null);
      current.push(m);
      if (r === 1) {
        m.a = entrants[order[i] - 1];
        m.b = entrants[order[i + 1] - 1] || null;
        if (!m.b) {
          m.winner = m.a;
          m.state = 'bye';
        } else m.state = 'ready';
      } else m.from = [previous[i].id, previous[i + 1].id];
    }
    previous = current;
  }
  advance(t);
}
function advance(t) {
  if (t.phase === 'groups') {
    const pending = t.matches.filter((m) => m.group && m.state !== 'done');
    if (pending.length) {
      const busy = new Set();
      for (const m of pending) {
        if (!busy.has(m.a) && !busy.has(m.b)) m.state = 'ready';
        busy.add(m.a);
        busy.add(m.b);
      }
      return;
    }
    const tables = t.groups.map((_, i) => standings(t, i + 1)),
      seeds = [];
    for (let rank = 0; rank < t.pass; rank++) for (const g of tables) seeds.push(g[rank].id);
    bracket(t, seeds);
    return;
  }
  const byId = new Map(t.matches.map((m) => [m.id, m]));
  for (const m of t.matches)
    if (m.from && m.state === 'waiting') {
      [m.a, m.b] = m.from.map((k) => byId.get(k).winner);
      if (m.a && m.b) m.state = 'ready';
    }
  const last = t.matches.at(-1);
  if (last.winner) {
    t.phase = 'done';
    t.champion = last.winner;
    t.ended = Date.now();
  }
}
function finish(t, m, score, reason = 'played') {
  check(['ko', 'groups'].includes(t.phase) && m?.state === 'ready', 'Partita non disponibile.', 409);
  const wins = rulesFor(t, m).wins;
  check(
    Array.isArray(score) &&
      score.length === 2 &&
      score.every((n) => integer(n, 0, wins)) &&
      Math.max(...score) === wins &&
      score[0] !== score[1],
    'Risultato non valido.',
  );
  m.state = 'done';
  m.winner = score[0] > score[1] ? m.a : m.b;
  m.score = score;
  m.reason = reason;
  m.ended = Date.now();
  advance(t);
}
// Ricavato dal tabellone anche per i tornei archiviati prima dell'introduzione del podio.
function podium(t) {
  if (t.phase !== 'done') return [];
  const final = t.matches.at(-1);
  const loser = (m) => (m.winner === m.a ? m.b : m.a);
  const bronze = final.from
    ? t.matches.filter((m) => final.from.includes(m.id) && m.state === 'done').map(loser)
    : t.groups.map((_, i) => standings(t, i + 1)[t.pass]?.id).filter(Boolean);
  return [
    { place: 1, id: final.winner },
    { place: 2, id: loser(final) },
    ...bronze.map((id) => ({ place: 3, id })),
  ];
}
module.exports = {
  rulesFor,
  walkover,
  podium,
  id,
  check,
  integer,
  shuffle,
  create,
  enroll,
  begin,
  standings,
  finish,
};
