'use strict';
const fs = require('node:fs'),
  path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { randomBytes } = require('node:crypto');
const T = require('./tornei.cjs');
const Tasti = require('./public/tasti.js');
const { check, integer } = T;
const code = () => randomBytes(10).toString('hex').toUpperCase();
const fixed = privateCodes();
const folder = process.env.CLUB_DATA || path.join(__dirname, 'dati');
fs.mkdirSync(folder, { recursive: true });
const db = new DatabaseSync(path.join(folder, 'club.sqlite'));
db.exec(`PRAGMA journal_mode=WAL;
 PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS config(k TEXT PRIMARY KEY,v TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,avatar INTEGER,pass TEXT,salt TEXT,admin INTEGER,created INTEGER);
 CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,uid INTEGER REFERENCES users(id),expires INTEGER);
 CREATE INDEX IF NOT EXISTS by_uid ON sessions(uid);
 CREATE TABLE IF NOT EXISTS tournaments(id TEXT PRIMARY KEY,doc TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS history(match TEXT,uid INTEGER REFERENCES users(id),title TEXT,result TEXT,won INTEGER,at INTEGER,PRIMARY KEY(match,uid));
 CREATE INDEX IF NOT EXISTS history_by_uid ON history(uid,at);
 CREATE TABLE IF NOT EXISTS match_stats(match TEXT,uid INTEGER REFERENCES users(id),mode TEXT,doc TEXT,at INTEGER,PRIMARY KEY(match,uid));
 CREATE INDEX IF NOT EXISTS stats_by_uid ON match_stats(uid,mode);
 CREATE TABLE IF NOT EXISTS audit(at INTEGER,uid INTEGER,action TEXT,target TEXT);`);
// Query costanti, riutilizzate anche durante gli incontri a 60 Hz.
const prepared = new Map();
function query(sql) {
  if (!prepared.has(sql)) prepared.set(sql, db.prepare(sql));
  return prepared.get(sql);
}
const get = (k) => query('SELECT v FROM config WHERE k=?').get(k)?.v;
const put = (k, v) => query('INSERT OR REPLACE INTO config VALUES(?,?)').run(k, v);
function privateCodes() {
  const file = path.join(__dirname, 'club-inviti.json');
  if (!fs.existsSync(file)) return {};
  try {
    const config = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    const valid = (value) => typeof value === 'string' && /^[A-F0-9]{20}$/.test(value);
    if (valid(config.invite) && valid(config.bootstrap) && config.invite !== config.bootstrap)
      return config;
  } catch {
    // Un errore di parsing potrebbe mostrare i codici nei log.
  }
  throw new Error(
    'Controlla club-inviti.json. Servono due codici esadecimali distinti di 20 caratteri maiuscoli.',
  );
}
transaction(() => {
  const invite = fixed.invite || get('invite') || code();
  // Il valore vuoto registra l'uso del codice anche dopo un aggiornamento.
  const consumed = get('bootstrap') === '' || query('SELECT 1 FROM users WHERE admin=1').get();
  const first = consumed ? '' : fixed.bootstrap || get('bootstrap') || code();
  if (get('invite') !== invite) put('invite', invite);
  if (get('bootstrap') !== first) put('bootstrap', first);
});
function transaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const a = fn();
    db.exec('COMMIT');
    return a;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
const { account, logout, auth, nickname } = require('./accessi.cjs')({ query, get, put, transaction });
const tournaments = new Map(
  query('SELECT * FROM tournaments ORDER BY rowid DESC')
    .all()
    .map((row) => [row.id, JSON.parse(row.doc)]),
);
const index = new Map();
for (const t of tournaments.values()) for (const m of t.matches) index.set(m.id, t.id);
function save(t, after = () => {}) {
  transaction(() => {
    query('INSERT OR REPLACE INTO tournaments VALUES(?,?)').run(t.id, JSON.stringify(t));
    after();
  });
  tournaments.set(t.id, t);
  for (const m of t.matches) index.set(m.id, t.id);
}
function getMatch(id) {
  const t = tournaments.get(index.get(id));
  if (!t) return null;
  return { t, m: t.matches.find((x) => x.id === id) };
}
function audit(uid, action, target) {
  query('INSERT INTO audit VALUES(?,?,?,?)').run(Date.now(), uid, action, target);
}

function saveStats(match, uid, stats) {
  query('INSERT OR IGNORE INTO match_stats(match,uid,mode,doc,at) VALUES(?,?,?,?,?)').run(
    match,
    uid,
    stats.mode,
    JSON.stringify(stats),
    Date.now(),
  );
}
function training(u, b) {
  check(integer(b.pick, 0, fighterCount - 1), 'Personaggio non disponibile.');
  check(b.result && typeof b.result === 'object', 'Risultato mancante.');
  const { mode, rounds, against, dmg, ults, blocks, maxCombo, points = 0 } = b.result;
  check(
    ['cpu', 'local'].includes(mode) &&
      integer(rounds, 0, 2) &&
      integer(against, 0, 2) &&
      rounds !== against &&
      Math.max(rounds, against) === 2 &&
      [dmg, ults, blocks, maxCombo, points].every((n) => integer(n, 0, 1000000)),
    'Risultato allenamento non valido.',
  );
  return transaction(() => {
    saveStats(code(), u.id, {
      mode,
      pick: b.pick,
      won: rounds > against,
      rounds,
      against,
      dmg,
      ults,
      blocks,
      maxCombo,
      points,
    });
    return progress(u.id, b.pick);
  });
}
function profile(uid) {
  const summary = () => ({
    played: 0,
    wins: 0,
    rounds: 0,
    against: 0,
    blocks: 0,
    dmg: 0,
    ults: 0,
    maxCombo: 0,
    kills: 0,
    points: 0,
  });
  const modes = {},
    fighters = {},
    trainingFighters = {},
    online = summary(),
    practice = summary(),
    cups = [];
  function add(row, r) {
    row.played++;
    if (r.won) row.wins++;
    for (const k of ['rounds', 'against', 'blocks', 'dmg', 'ults', 'kills', 'points'])
      row[k] += r[k] ?? 0;
    row.maxCombo = Math.max(row.maxCombo, r.maxCombo ?? 0);
  }
  const matches = new Map();
  for (const t of tournaments.values()) {
    if (!t.players.includes(uid) || t.phase === 'open') continue;
    const played = t.matches.filter((m) => m.state === 'done' && [m.a, m.b].includes(uid));
    const total = summary();
    for (const m of played) {
      const seat = Number(m.b === uid);
      const r = {
        mode: 'tournament',
        won: m.winner === uid,
        rounds: m.score[seat],
        against: m.score[1 - seat],
      };
      matches.set(m.id, r);
      add(total, r);
    }
    const group = t.groups.findIndex((g) => g.includes(uid));
    const table = group >= 0 ? T.standings(t, group + 1) : [];
    const place = T.podium(t).find((r) => r.id === uid)?.place;
    cups.push({
      id: t.id,
      name: t.name,
      phase: t.phase,
      place,
      ...total,
      group: group + 1,
      rank: table.findIndex((r) => r.id === uid) + 1,
      standing: table.find((r) => r.id === uid),
    });
  }
  const rows = query(
    'SELECT h.match,h.result,h.won,s.doc FROM history h LEFT JOIN match_stats s ON h.match=s.match AND h.uid=s.uid WHERE h.uid=?',
  ).all(uid);
  for (const h of rows) {
    let r;
    if (h.doc) r = JSON.parse(h.doc);
    else if (matches.has(h.match)) r = matches.get(h.match);
    else {
      const ko = h.result.match(/^\d+° posto · (\d+) KO$/);
      const score = h.result.match(/ · (\d+)–(\d+)$/);
      r = ko
        ? { mode: 'rumble', kills: Number(ko[1]) }
        : { mode: 'duel', rounds: Number(score?.[1] ?? 0), against: Number(score?.[2] ?? 0) };
    }
    r.won = !!h.won;
    add(online, r);
    add((modes[r.mode] ??= summary()), r);
    if (r.pick != null) add((fighters[r.pick] ??= summary()), r);
  }
  for (const row of query("SELECT doc FROM match_stats WHERE uid=? AND mode IN ('cpu','local')").all(
    uid,
  )) {
    const r = JSON.parse(row.doc);
    add(practice, r);
    add((trainingFighters[r.pick] ??= summary()), r);
    add((modes[r.mode] ??= summary()), r);
  }
  return { online, practice, cups, modes, fighters, trainingFighters };
}
function record(match, uid, title, result, won, stats) {
  if (stats) saveStats(match, uid, stats);
  query('INSERT OR IGNORE INTO history VALUES(?,?,?,?,?,?)').run(
    match,
    uid,
    title,
    result,
    Number(won),
    Date.now(),
  );
}
const stageModes = ['cpu', 'local', 'duel', 'rumble', 'tournament'];
function stageRules() {
  const values = JSON.parse(get('stageRules') || '{}');
  return Object.fromEntries(stageModes.map((k) => [k, values[k] ?? 'alternate']));
}
function validRule(value) {
  check(
    ['alternate', 'first', 'character', 'random'].includes(value) ||
      (typeof value === 'string' && /^(?:[0-9]|1[0-3])$/.test(value)),
    'Ambientazione non valida.',
  );
  return value;
}
function tournamentRule(value) {
  return value === undefined || value === 'inherit' ? 'inherit' : validRule(value);
}
const waitSeconds = () => Number(get('rumbleWait') ?? 15);
function person(id) {
  return query('SELECT id,name,avatar FROM users WHERE id=?').get(id);
}
function lineup(m, players = []) {
  return [m.a, m.b].map((uid) => {
    const p = players.find((p) => p.uid === uid);
    return p && integer(p.pick, 0, fighterCount - 1)
      ? { uid, pick: p.pick, live: !!p.live, name: p.name }
      : null;
  });
}
function awards(t) {
  if (t.phase !== 'done') return null;
  return {
    name: t.name,
    podium: T.podium(t).map(({ place, id }) => {
      const match = t.matches.findLast((m) => m.state === 'done' && [m.a, m.b].includes(id));
      const fighter = match?.fighters?.find((p) => p?.uid === id);
      return {
        place,
        ...person(id),
        ...(fighter ? { pick: fighter.pick, live: fighter.live, name: fighter.name } : {}),
      };
    }),
  };
}
function official(id, score, reason, admin = 0, players = [], stats = []) {
  const t = structuredClone(tournaments.get(index.get(id)));
  check(t, 'Torneo inesistente.', 404);
  const m = t.matches.find((m) => m.id === id);
  T.finish(t, m, score, reason);
  m.fighters = lineup(m, players);
  save(t, () => {
    const q = query('SELECT name FROM users WHERE id=?');
    [m.a, m.b].forEach((uid, i) => {
      const opponent = q.get(i ? m.a : m.b).name;
      record(
        id,
        uid,
        t.name,
        opponent + ' · ' + score[i] + '–' + score[1 - i] + (reason === 'played' ? '' : ' a tavolino'),
        uid === m.winner,
        {
          ...stats[i],
          mode: 'tournament',
          pick: m.fighters[i]?.pick,
          rounds: score[i],
          against: score[1 - i],
        },
      );
    });
    if (admin) audit(admin, 'forfeit', id);
  });
  return awards(t);
}
function admin(u) {
  check(u.admin, 'Operazione riservata agli amministratori.', 403);
}
// Ricompensa cosmetica. I punti di allenamento non entrano in risultati o tornei.
// Un traguardo per lottatore, indipendente dal suo ordine nella schermata di scelta.
// Le due chiavi storiche di MY8 restano valide anche per i profili già esistenti.
const my8Pick = 13;
const fighterCount = require('./public/scenari.js').count;
function costumeKey(uid, pick) {
  check(integer(pick, 0, fighterCount - 1), 'Personaggio non disponibile.');
  return pick === my8Pick ? 'my8.' + uid : 'costume.' + uid + '.' + pick;
}
function baseKey(uid, pick) {
  return pick === my8Pick ? 'my8.base.' + uid : costumeKey(uid, pick) + '.base';
}
function reward(uid, pick) {
  const key = costumeKey(uid, pick);
  const count = Number(get(key) || 0);
  return { count, live: count >= 3 && get(baseKey(uid, pick)) !== '1' };
}
const my8 = (uid) => reward(uid, my8Pick);
function costumes(uid) {
  return Array.from({ length: fighterCount }, (_, i) => reward(uid, i));
}
function progress(uid, pick = my8Pick) {
  const current = reward(uid, pick);
  if (current.count >= 3) return current;
  put(costumeKey(uid, pick), String(current.count + 1));
  return reward(uid, pick);
}
function padFor(uid) {
  return JSON.parse(
    get('pad.' + uid) ?? '{"left":false,"stick":true,"vibrate":true,"size":100,"offset":0}',
  );
}
function keysFor(uid) {
  const saved = JSON.parse(get('keys.' + uid) ?? 'null');
  return Tasti.valid(saved) ? saved : Tasti.defaults;
}
function action(u, b) {
  const uid = u.id;
  if (b.action === 'pad') {
    const { left, stick, vibrate, size, offset } = b.pad || {};
    check(
      [left, stick, vibrate].every((x) => typeof x === 'boolean') &&
        integer(size, 75, 120) &&
        integer(offset, -12, 12),
      'Controlla i comandi.',
    );
    put('pad.' + uid, JSON.stringify({ left, stick, vibrate, size, offset }));
    return padFor(uid);
  }
  if (b.action === 'keys') {
    check(Tasti.valid(b.keys), 'Scegli un tasto valido e diverso per ogni comando.');
    put('keys.' + uid, JSON.stringify(b.keys));
    return {};
  }
  if (b.action === 'trainingMy8') return progress(uid);
  if (b.action === 'training') return training(u, b);
  if (b.action === 'costume') {
    const pick = b.pick === undefined ? my8Pick : b.pick;
    check(
      reward(uid, pick).count === 3 && typeof b.live === 'boolean',
      'Completa tre incontri con questo personaggio.',
    );
    put(baseKey(uid, pick), b.live ? '0' : '1');
    return reward(uid, pick);
  }
  if (b.action === 'profile') {
    const name = nickname(b.name);
    check(integer(b.avatar, 0, 13), 'Avatar non disponibile.');
    check(
      !query('SELECT 1 FROM users WHERE name=? AND id<>?').get(name, uid),
      'Soprannome già presente.',
    );
    query('UPDATE users SET name=?,avatar=? WHERE id=?').run(name, b.avatar, uid);
    return {};
  }
  if (!['enroll', 'withdraw'].includes(b.action)) admin(u);
  if (b.action === 'stageRules') {
    const rules = b.stageRules;
    check(
      rules &&
        typeof rules === 'object' &&
        !Array.isArray(rules) &&
        Object.keys(rules).length > 0 &&
        Object.keys(rules).every((k) => stageModes.includes(k)),
      'Modalità non valida.',
    );
    const merged = stageRules();
    for (const mode of Object.keys(rules)) merged[mode] = validRule(rules[mode]);
    transaction(() => {
      put('stageRules', JSON.stringify(merged));
      audit(uid, b.action, JSON.stringify(merged));
    });
    return { stageRules: merged };
  }
  if (b.action === 'rumbleWait') {
    check(integer(b.seconds, 1, 120), 'Scegli un numero intero da 1 a 120 secondi.');
    transaction(() => {
      put('rumbleWait', String(b.seconds));
      audit(uid, b.action, String(b.seconds));
    });
    return {};
  }
  check(b.action !== 'invite', 'Il codice di invito è fisso.', 403);
  if (b.action === 'create') {
    const t = T.create(b);
    t.stageRule = tournamentRule(b.stageRule);
    save(t, () => audit(uid, 'create', t.id));
    return { tid: t.id };
  }
  const t = structuredClone(tournaments.get(b.id));
  check(t, 'Torneo inesistente.', 404);
  switch (b.action) {
    case 'enroll':
    case 'withdraw':
      T.enroll(t, uid, b.action === 'enroll');
      break;
    case 'remove':
      T.enroll(t, b.user, false);
      break;
    case 'edit': {
      check(t.phase === 'open', 'Le iscrizioni sono già chiuse.');
      const { name, kind, size, pass, limit, rules } = T.create({
        ...b,
        rules: b.rules === undefined ? t.rules : b.rules,
      });
      check(limit >= t.players.length, 'La capienza è inferiore al numero degli iscritti.');
      Object.assign(t, {
        name,
        kind,
        size,
        pass,
        limit,
        rules,
        stageRule: tournamentRule(b.stageRule ?? t.stageRule),
      });
      break;
    }
    case 'begin':
      T.begin(t);
      break;
    case 'cancel':
      check(!['cancel', 'done'].includes(t.phase), 'Torneo già chiuso.');
      t.phase = 'cancel';
      break;
    default:
      check(false, 'Operazione sconosciuta.');
  }
  save(t, () => audit(uid, b.action, t.id));
  return { tid: t.id };
}
function summary(u, active, id, playing = () => null) {
  const users = query('SELECT id,name,avatar FROM users ORDER BY name').all();
  const history = query('SELECT * FROM history WHERE uid=? ORDER BY at DESC LIMIT 25').all(u.id);
  const totals = query(
    'SELECT count(*) AS played,coalesce(sum(won),0) AS wins FROM history WHERE uid=?',
  ).get(u.id);
  const events = [...tournaments.values()]
    .sort((a, b) => b.created - a.created)
    .map((t) => {
      const { matches, groups, ...meta } = t;
      const mine = matches.filter(
        (m) => m.state === 'ready' && [m.a, m.b].includes(u.id) && t.phase !== 'cancel',
      );
      const extra =
        id === t.id
          ? {
              matches: matches.map((m) => {
                const live = active(m.id);
                const current = live ? playing(m.id) : null;
                return {
                  ...m,
                  live,
                  target: T.rulesFor(t, m).wins,
                  fighters: current ? lineup(m, current.players) : m.fighters,
                  liveScore: current?.score,
                };
              }),
              awards: awards(t),
              tables: groups.map((_, j) => T.standings(t, j + 1)),
            }
          : {};
      return { ...meta, mine: mine.map((m) => m.id), ...extra };
    });
  return {
    me: u,
    my8: my8(u.id),
    costumes: costumes(u.id),
    keys: keysFor(u.id),
    stageRules: stageRules(),
    rumbleWait: waitSeconds(),
    users,
    events,
    history,
    totals,
    invite: u.admin ? get('invite') : undefined,
  };
}
function turn(uid) {
  for (const t of tournaments.values()) {
    if (t.phase !== 'ko' && t.phase !== 'groups') continue;
    const m = t.matches.find((m) => m.state === 'ready' && (m.a === uid || m.b === uid));
    if (m) return { id: m.id, name: t.name };
  }
  return null;
}
module.exports = {
  padFor,
  awards,
  training,
  keysFor,
  my8,
  reward,
  costumes,
  progress,
  profile,
  stageRules,
  validRule,
  waitSeconds,
  person,
  turn,
  close: () => db.close(),
  get,
  auth,
  logout,
  account,
  action,
  getMatch,
  summary,
  admin,
  official,
  record,
  transaction,
  index,
  tournaments,
};
