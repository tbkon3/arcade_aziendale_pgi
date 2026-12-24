'use strict';
const { roster } = require('./motore.cjs');
const { shuffle, check, integer } = require('./tornei.cjs');
const { plan, superMove, waveFrames } = require('./public/formato-rissa.js');
function validatePicks(picks, bots) {
  check(
    Array.isArray(picks) &&
      picks.length <= bots &&
      new Set(picks).size === picks.length &&
      picks.every((i) => integer(i, 0, roster.length - 1)),
    'Scegli un personaggio diverso per ogni bot disponibile.',
  );
  return [...picks];
}
function formatFor(b) {
  // Le vecchie richieste senza formato prevedevano 13 posti, completati da bot.
  if (b.format === undefined)
    return { lan: 13, bots: 0, empty: 'fill', groupSize: b.waves ? 2 : 0, listed: false, picks: [] };
  check(b.format && typeof b.format === 'object' && !Array.isArray(b.format), 'Formato non valido.');
  const { lan, bots, empty, groupSize, listed = false } = b.format;
  const max = roster.length;
  check(
    integer(lan, 1, max) && integer(bots, 0, max - 1) && integer(lan + bots, 2, max),
    'Scegli almeno un posto LAN e da 2 a ' + max + ' lottatori in totale.',
  );
  check(
    ['skip', 'fill', 'wait'].includes(empty) && typeof listed === 'boolean',
    'Controlla le opzioni della lobby.',
  );
  check(
    groupSize === 0 || integer(groupSize, 2, lan + bots - 1),
    'Scegli tutti insieme o un gruppo più piccolo della rissa.',
  );
  return {
    lan,
    bots,
    empty,
    groupSize,
    listed,
    picks: validatePicks(b.format.picks === undefined ? [] : b.format.picks, bots),
  };
}

// Distribuisce anche i gruppi piccoli su tutta la larghezza dell'arena.
function spawn(i, size, wave) {
  const rows = Math.ceil(size / 5);
  const base = Math.floor(size / rows),
    extra = size % rows;
  let row = 0;
  for (; row < rows; row++) {
    const cols = base + Number(row < extra);
    if (i < cols) {
      const gap = cols === 1 ? 0 : Math.min(940 / (cols - 1), cols === 2 ? 720 : 390);
      return {
        x: 640 + (i - (cols - 1) / 2) * gap,
        y: rows === 1 ? (wave === null ? 460 : 330 + (wave % 3) * 130) : 320 + row * (280 / (rows - 1)),
      };
    }
    i -= cols;
  }
}
const minmax = (v, min, max) => Math.max(min, Math.min(v, max));
const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 2.1);
const SHIELD = 4 * 60,
  MAX_HP = 500;
class Rissa {
  static formatFor = formatFor;
  static validatePicks = validatePicks;
  constructor(players, waves, format = formatFor({ waves })) {
    const { cpu, needed, free } = plan(format, players.length);
    check(players.length > 0 && free >= 0 && !needed, 'Attendi i giocatori LAN necessari.');
    const taken = new Set(players.map((p) => p.pick));
    const chosen = format.picks;
    check(
      chosen.every((i) => !taken.has(i)),
      'Personaggio già scelto da un collega.',
    );
    const rest = shuffle(roster.map((_, i) => i).filter((i) => !taken.has(i) && !chosen.includes(i)));
    const all = players
      .map((p) => ({ name: p.name, uid: p.uid, pick: p.pick }))
      .concat(
        chosen
          .concat(rest.slice(0, cpu - chosen.length))
          .map((pick) => ({ name: roster[pick].name, pick, uid: 0 })),
      );
    this.time = 0;
    this.online = new Set(players.map((p) => p.uid));
    this.edge = 0;
    const batch = format.groupSize || all.length;
    this.waves = batch < all.length;
    this.finished = false;
    this.people = all.map((p, i) => ({
      ...p,
      i,
      x: i % 2 ? 1090 : 190,
      y: 280 + (i % 4) * 85,
      hp: MAX_HP,
      pending: 0,
      buffer: 0,
      think: 0,
      mp: 24,
      kills: 0,
      dmg: 0,
      ults: 0,
      blocks: 0,
      dir: i % 2 ? -1 : 1,
      wait: 0,
      stun: 0,
      v: 0,
      guard: false,
      action: '',
      t: 0,
      inv: 0,
      protected: 0,
      dx: 0,
      dy: 0,
      enter: 0,
      dead: 0,
      dash: 0,
    }));
    // Solo la regia server può impostare le varianti Party.
    this.teamMode = ['teams', 'boss'].includes(format.variant);
    if (this.teamMode) {
      const boss = format.variant === 'boss';
      const sides = [0, 0];
      for (const f of this.people) {
        f.team = boss ? Number(!f.uid) : (players[f.i]?.team ?? Number(sides[0] > sides[1]));
        sides[f.team]++;
        if (boss && !f.uid) {
          f.boss = true;
          f.hp = f.maxHp = Math.round(MAX_HP * (1.7 + players.length * 0.9));
          f.mp = 85;
        }
      }
      check(sides.every(Boolean), 'Servono due squadre.');
    }
    this.order = shuffle(this.people);
    this.order.forEach((f, i) => {
      const wave = Math.floor(i / batch);
      f.enter = wave * waveFrames;
      Object.assign(
        f,
        spawn(i % batch, Math.min(batch, all.length - wave * batch), this.waves ? wave : null),
      );
    });
    this.events = [];
    this.serial = 0;
  }
  event(f, type, extra = 0, ...details) {
    this.events.push([++this.serial, type, f.i, Math.round(f.x), Math.round(f.y), extra, ...details]);
    if (this.events.length > 32) this.events.shift();
  }
  crowd(effect) {
    for (const f of this.people.filter((p) => this.alive(p))) {
      if (effect === 'coffee') f.mp = Math.min(100, f.mp + 40);
      if (effect === 'cake') f.hp = Math.min(f.maxHp || MAX_HP, f.hp + 65);
      if (effect === 'rush') this.rush = this.time + 360;
    }
  }
  alive(f) {
    return !f.dead && this.time >= f.enter;
  }
  counts() {
    const counts = { lan: 0, bots: 0, waiting: 0, out: 0 };
    for (const f of this.people) {
      if (f.dead) counts.out++;
      else if (this.time < f.enter) counts.waiting++;
      else if (f.uid) counts.lan++;
      else counts.bots++;
    }
    return counts;
  }
  hit(a, b, base, force) {
    const ultimate = a.action === 'ult';
    // La super attraversa una parata e la tregua dei colpi normali.
    // Scudo d'ingresso, scatto e recupero dopo una super restano validi.
    if ((ultimate ? b.protected : b.inv) > 0 || b.dead || this.time < b.enter + SHIELD) return;
    const guarded = b.guard && !ultimate;
    if (this.teamMode && a.team === b.team) return;
    const power = Math.round(
      base * (a.boss ? 1.55 : a.uid ? 1 : ultimate ? 0.72 : 0.82) * (guarded ? 0.15 : 1),
    );
    a.dmg += Math.min(power, b.hp);
    if (guarded) b.blocks++;
    b.hp = Math.max(0, b.hp - power);
    b.mp = Math.min(100, b.mp + Math.ceil(power * 0.29));
    b.v = Math.sign(b.x - a.x || a.dir) * force * (guarded ? 0.35 : 1);
    b.stun = guarded ? 2 : 6;
    if (!guarded) {
      b.inv = 25;
      if (ultimate) b.protected = b.inv;
      b.action = 'hit';
      b.t = 7;
    }
    if (a.action !== 'ult') a.mp = Math.min(100, a.mp + Math.ceil(power * 0.52));
    if (ultimate) this.event(b, 'hit', power, a.i);
    else this.event(b, guarded ? 'block' : 'hit', power);
    if (b.hp <= 0) this.out(b, a);
  }
  out(b, a) {
    b.dead = this.time + 1;
    this.event(b, 'out', a ? a.i : -1);
    if (a) {
      a.kills++;
      a.hp = Math.min(a.maxHp || MAX_HP, a.hp + 50);
    }
  }
  ai(f, target) {
    if (!target) return 0;
    const d = dist(f, target),
      x = target.x - f.x,
      y = target.y - f.y;
    let mask = 0;
    if (Math.abs(x) > 75) mask |= x > 0 ? 2 : 1;
    if (Math.abs(y) > 19) mask |= y > 0 ? 4 : 8;
    // Una sola decisione per intervallo, indipendente dagli altri bot.
    if (this.time >= f.think && !f.stun && !f.wait) {
      if (f.mp >= 100 && d < 192) mask |= 128;
      else if (d < 117) mask |= Math.random() < 0.54 ? 16 : 32;
      else if (d < 280 && Math.abs(y) < 39 && Math.random() < 0.22) mask |= 64;
      f.think = this.time + (mask & 240 ? 48 + Math.floor(Math.random() * 35) : 14);
    }
    if (d < 150 && (this.time + f.i * 41) % 190 < 20 && !(mask & 240)) mask |= 256;
    return mask;
  }
  tick(inputs) {
    const time = ++this.time;

    const active = this.people.filter((f) => this.alive(f));
    this.edge = minmax((time - 4500) * 0.112, 0, 555);
    // Aggiorna prima tutti i timer. Anche chi entra per ultimo è già al sicuro.
    const pressure = new Map();
    const attacks = [];
    for (const f of active) {
      if (time === Math.max(1, f.enter)) {
        f.think = time + SHIELD + 18 + Math.floor(Math.random() * 40);
        this.event(f, 'in');
      }
      for (const k of ['t', 'wait', 'dash', 'inv', 'protected', 'stun', 'buffer']) if (f[k] > 0) f[k]--;
      if (!f.t) f.action = '';
    }
    for (const f of active) {
      if (f.dead) continue;
      const shield = time < f.enter + SHIELD,
        human = inputs.has(f.uid);
      const near = active
        .filter((o) => o !== f && !o.dead && (!this.teamMode || o.team !== f.team))
        .sort((a, b) => dist(f, a) - dist(f, b));
      let mask = inputs.get(f.uid) ?? 0;
      if (!human && !shield) {
        const target = near.find((o) => time >= o.enter + SHIELD && (pressure.get(o) || 0) < 2);
        if (target) {
          pressure.set(target, (pressure.get(target) || 0) + 1);
          mask = this.ai(f, target);
        }
      }
      // Memorizza per un istante i colpi premuti a fine animazione.
      if (human && !shield && mask & 240) {
        f.pending = mask & 240;
        f.buffer = 9;
      }
      if (human && f.buffer) mask |= f.pending;
      const dx = Number(!!(mask & 2)) - Number(!!(mask & 1)),
        dy = Number(!!(mask & 4)) - Number(!!(mask & 8));
      f.guard = !f.stun && !f.wait && !!(mask & 256);
      const v =
        (3.75 + roster[f.pick].stats.velocita * 0.23) *
        (f.guard ? 0.48 : f.wait ? 0.67 : 1) *
        (human || f.boss ? 1 : 0.64) *
        (this.rush > time ? 1.42 : 1) *
        (dx && dy ? Math.SQRT1_2 : 1);
      f.dx = f.stun ? 0 : dx * v;
      f.dy = f.stun ? 0 : dy * v * 0.64;
      if (!f.stun) {
        if (dx) f.dir = dx;
        else if (near.length && !f.wait) f.dir = near[0].x >= f.x ? 1 : -1;
        if (mask & 512 && !f.dash) {
          f.dash = 65;
          f.inv = Math.max(f.inv, 17);
          f.protected = Math.max(f.protected, 17);
          f.v = f.dir * 24;
          this.event(f, 'dash');
        }
      }
      f.x += f.dx + f.v;
      f.v *= 0.8;
      f.y += f.dy;
      for (const o of near)
        if (
          time >= o.enter + SHIELD &&
          !shield &&
          Math.abs(o.y - f.y) < 36 &&
          Math.abs(o.x - f.x) < 76
        ) {
          const dir = Math.sign(f.x - o.x) || (f.i > o.i ? 1 : -1);
          f.x += dir * 2.7;
          f.y += Math.sign(f.y - o.y || dir) * 1.3;
        }
      f.x = minmax(f.x, 65, 1215);
      f.y = minmax(f.y, 278, 618);
      if (this.edge > 0 && (f.x < this.edge || f.x > 1280 - this.edge) && time % 9 === 0) {
        f.hp = Math.max(0, f.hp - 11);
        if (f.hp <= 0) {
          this.out(f);
          continue;
        }
      }
      if (shield || f.wait || f.guard || f.stun) continue;
      const type =
        mask & 128 && f.mp >= 100
          ? 'ult'
          : mask & 64
            ? 'special'
            : mask & 32
              ? 'kick'
              : mask & 16
                ? 'punch'
                : null;
      if (!type) continue;
      const [length, range, width, damage, force] = {
        punch: [21, 132, 48, 25, 5],
        kick: [32, 159, 52, 36, 10],
        special: [56, 310 + roster[f.pick].stats.gittata * 16, 52, 39, 12],
        ult: [50, superMove.radius, superMove.radius / superMove.depth, superMove.close, 20],
      }[type];
      f.buffer = 0;
      if (!dx && human) {
        const aim = near.find(
          (o) => time >= o.enter + SHIELD && Math.abs(o.y - f.y) < width && Math.abs(o.x - f.x) <= range,
        );
        if (aim) f.dir = aim.x >= f.x ? 1 : -1;
      }
      f.action = type;
      f.t = Math.min(length, 18);
      f.wait = f.boss ? Math.ceil(length * 0.68) : length;
      if (type === 'ult') {
        f.mp = 0;
        f.ults++;
        f.protected = f.inv = 25;
      }
      this.event(f, type, f.dir);
      attacks.push({ f, type, range, width, damage, force });
    }
    // Parate, scatti e invulnerabilità devono valere per tutti nello stesso frame.
    // Ruotiamo la precedenza dei contatti per non privilegiare il primo iscritto.
    for (let i = 0; i < attacks.length; i++) {
      const { f, type, range, width, damage, force } = attacks[(i + time) % attacks.length];
      if (f.dead || f.stun) continue;
      for (const o of active) {
        if (o === f || o.dead || (this.teamMode && f.team === o.team)) continue;
        if (type === 'ult') {
          const d = Math.hypot(f.x - o.x, (f.y - o.y) * superMove.depth);
          if (d > range) continue;
          const falloff = Math.max(0, d - superMove.core) / (range - superMove.core);
          this.hit(f, o, damage - (damage - superMove.edge) * falloff, force);
        } else if (
          Math.abs(o.y - f.y) < width &&
          (o.x - f.x) * f.dir >= -13 &&
          Math.abs(o.x - f.x) <= range
        )
          this.hit(f, o, damage, force);
      }
    }
    const left = this.people.filter((p) => !p.dead);
    if (
      left.length <= 1 ||
      time >= 9000 ||
      (this.teamMode && new Set(left.map((f) => f.team)).size < 2)
    ) {
      this.finished = true;
      this.ranking = this.order
        .slice()
        .sort((a, b) => (b.dead || 1e9) - (a.dead || 1e9) || b.hp - a.hp || b.kills - a.kills)
        .map((f) => f.i);
      if (this.teamMode) {
        const health = [0, 0];
        for (const p of left) health[p.team] += p.hp;
        this.winningTeam =
          health[0] === health[1] ? this.people[this.ranking[0]].team : Number(health[1] > health[0]);
        this.ranking.sort(
          (a, b) =>
            Number(this.people[b].team === this.winningTeam) -
            Number(this.people[a].team === this.winningTeam),
        );
      }
    }
  }
  snapshot() {
    return {
      counts: this.counts(),
      online: this.online.size,
      time: this.time,
      maxHp: MAX_HP,
      shield: SHIELD,
      edge: this.edge,
      events: this.events,
      fighters: this.people.map((f) => [
        Math.round(f.x),
        Math.round(f.y),
        f.dir,
        f.hp,
        f.mp,
        f.action,
        f.t,
        f.guard,
        f.dead,
        f.kills,
        !!(f.dx || f.dy),
        f.inv,
        f.dash,
      ]),
      ranking: this.ranking,
    };
  }
}
module.exports = Rissa;
