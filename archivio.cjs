'use strict';
const fs = require('node:fs'),
  path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { randomBytes } = require('node:crypto');
const T = require('./tornei.cjs');
const { check, integer } = T;
const code = () => randomBytes(10).toString('hex').toUpperCase();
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
 CREATE TABLE IF NOT EXISTS audit(at INTEGER,uid INTEGER,action TEXT,target TEXT);`);
// Query costanti, riutilizzate anche durante gli incontri a 60 Hz.
const prepared = new Map();
function query(sql) {
  if (!prepared.has(sql)) prepared.set(sql, db.prepare(sql));
  return prepared.get(sql);
}
const get = (k) => query('SELECT v FROM config WHERE k=?').get(k)?.v;
const put = (k, v) => query('INSERT OR REPLACE INTO config VALUES(?,?)').run(k, v);
if (!get('invite')) put('invite', code());
if (!get('bootstrap') && !query('SELECT 1 FROM users WHERE admin=1').get()) put('bootstrap', code());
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
function record(match, uid, title, result, won) {
  query('INSERT OR IGNORE INTO history VALUES(?,?,?,?,?,?)').run(
    match,
    uid,
    title,
    result,
    Number(won),
    Date.now(),
  );
}
const waitSeconds = () => Number(get('rumbleWait') ?? 15);
function person(id) {
  return query('SELECT id,name,avatar FROM users WHERE id=?').get(id);
}
function awards(t) {
  if (t.phase !== 'done') return null;
  return { name: t.name, podium: T.podium(t).map(({ place, id }) => ({ place, ...person(id) })) };
}
function official(id, score, reason, admin = 0) {
  const t = structuredClone(tournaments.get(index.get(id)));
  check(t, 'Torneo inesistente.', 404);
  const m = t.matches.find((m) => m.id === id);
  T.finish(t, m, score, reason);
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
      );
    });
    if (admin) audit(admin, 'forfeit', id);
  });
  return awards(t);
}
function admin(u) {
  check(u.admin, 'Operazione riservata agli amministratori.', 403);
}
function action(u, b) {
  const uid = u.id;
  if (b.action === 'profile') {
    const name = nickname(b.name);
    check(integer(b.avatar, 0, 12), 'Avatar non disponibile.');
    check(
      !query('SELECT 1 FROM users WHERE name=? AND id<>?').get(name, uid),
      'Soprannome già presente.',
    );
    query('UPDATE users SET name=?,avatar=? WHERE id=?').run(name, b.avatar, uid);
    return {};
  }
  if (!['enroll', 'withdraw'].includes(b.action)) admin(u);
  if (b.action === 'rumbleWait') {
    check(integer(b.seconds, 1, 120), 'Scegli un numero intero da 1 a 120 secondi.');
    transaction(() => {
      put('rumbleWait', String(b.seconds));
      audit(uid, b.action, String(b.seconds));
    });
    return {};
  }
  if (b.action === 'invite') {
    put('invite', code());
    audit(uid, 'invite', '');
    return {};
  }
  if (b.action === 'create') {
    const t = T.create(b);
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
      const { name, kind, size, pass, limit } = T.create(b);
      check(limit >= t.players.length, 'La capienza è inferiore al numero degli iscritti.');
      Object.assign(t, { name, kind, size, pass, limit });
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
function summary(u, active, id) {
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
              matches: matches.map((m) => ({ ...m, live: active(m.id) })),
              awards: awards(t),
              tables: groups.map((_, j) => T.standings(t, j + 1)),
            }
          : {};
      return { ...meta, mine: mine.map((m) => m.id), ...extra };
    });
  return {
    me: u,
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
