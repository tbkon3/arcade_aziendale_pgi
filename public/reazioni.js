'use strict';
// Eventi grafici a durata limitata. Il tempo è quello del duello anche per chi entra in diretta.
class Reazioni {
  constructor() {
    this.ground = [true, true];
    this.impacts = [];
    this.full = [false, false];
    this.low = [false, false];
    this.first = true;
    this.banner = null;
    this.roar = -1000;
    this.kick = -1000;
  }
  stamp(g, text, col = gold, priority = 1) {
    const b = this.banner;
    if (b && g.time - b.at < 75 && priority <= b.priority) return;
    this.banner = { at: g.time, text, col, priority };
  }
  hit(g, att, def, x, y, heavy, counter, dmg) {
    if (
      this.first ||
      !def.hp ||
      heavy ||
      counter ||
      att.combo === 3 ||
      (dmg >= 50 && g.time - this.roar > 165)
    ) {
      if (!def.hp || g.time - this.roar > 50) this.roar = g.time;
      this.points = !def.hp ? 'KO' : att.combo >= 3 ? '10' : counter ? '9½' : '9';
      if (!reduced && (!def.hp || g.time - this.kick > 22)) {
        this.kick = g.time;
        this.impacts.push({
          at: g.time,
          x,
          y,
          kind: Entrate.routines[att.ch.id][1],
          power: !def.hp ? 2 : 1,
        });
      }
    }
    if (this.first) {
      this.first = false;
      this.stamp(g, 'Primo timbro!', gold);
    } else if (counter) this.stamp(g, 'Rispondi a tutti!', cyan);
    else if (att.combo === 3) this.stamp(g, 'Tre al prezzo di uno!', gold, 2);
    else if (att.combo === 6) this.stamp(g, 'Straordinari non pagati!', cream, 3);
  }
  update(g) {
    this.impacts = this.impacts.filter((m) => g.time - m.at < 36);
    for (const f of [g.f1, g.f2]) {
      const i = f.side;
      if (!this.ground[i] && f.grounded && !reduced)
        this.impacts.push({ at: g.time, x: f.x, y: GROUND });
      this.ground[i] = f.grounded;
      if (g.phase !== 'fight') continue;
      if (!this.low[i] && f.hp > 0 && f.hp <= 200) {
        this.low[i] = true;
        this.stamp(g, 'Ferie residue: zero!', '#ffb08c', 2);
      }
      if (!this.full[i] && f.meter >= 100)
        this.stamp(g, (i ? 'G2' : 'G1') + '  •  Super pronta!', cyan, 3);
      this.full[i] = f.meter >= 100;
    }
  }
  background(c, g) {
    const age = g.time - this.roar;
    if (age >= 103) return;
    const rise = reduced ? 1 : Math.min(clamp(age / 10, 0, 1), clamp((103 - age) / 15, 0, 1));
    for (let i = 0; i < 5; i++) {
      const x = 139 + 182 * i;
      // Anche i monitor smettono di lavorare.
      rect(c, x - 60, 390, 110, 56, '#243055', 2);
      const n = age * 0.14 + i * 1.6;
      if (i === 2) {
        label(c, 'PAUSA', x - 5, 415, 19, gold);
        rect(c, x - 42, 429, 76, 4, '#586498');
        rect(c, x - 42, 429, 76 * rise, 4, cyan);
      } else {
        const glance = reduced ? 0 : Math.sin(n) * 3;
        for (const d of [-1, 1]) {
          disc(c, x - 5 + d * 15, 410, 10, cream);
          disc(c, x - 5 + d * 15 + glance, 410, 5, ink);
        }
        disc(c, x - 5, 431, 6, i % 2 ? red : gold);
      }
      if (i % 2 !== 0 || age < 5 || g.cine) continue;
      const v = reduced ? 1 : Math.min(rise, clamp((age - 5 - i * 2) / 13, 0, 1));
      if (v <= 0) continue;
      c.save();
      c.translate(x + 48, 365 - v * 91);
      c.rotate(reduced ? 0 : Math.sin(n * 0.56) * 0.12);
      c.scale(v, v);
      line(c, 0, 0, 0, 72, ink, 7);
      line(c, 0, 0, 0, 72, '#e1a674', 3);
      // La mano si chiude sul manico e la manica scende dietro la scrivania.
      line(c, 0, 68, -15, 110, ink, 15);
      line(c, 0, 68, -15, 110, cream, 10);
      disc(c, 0, 67, 10, '#ffc296', 2);
      line(c, -7, 65, 2, 65, '#bf7550', 1.5);
      line(c, -7, 69, 2, 69, '#bf7550', 1.5);
      rect(c, -25, -21, 50, 42, i === 2 ? gold : cream, 6, 3);
      label(c, i === 4 ? '10' : i === 2 ? this.points : '9', 0, 2, 27, ink);
      c.restore();
    }
    if (!reduced && age < 54) {
      const t = age / 54;
      for (const x of [399, 763]) {
        c.save();
        c.translate(x, 455 - Math.sin(Math.PI * t) * 56);
        c.rotate(Math.sin(TAU * t) * 0.46);
        cup(c, 0, 0, true);
        for (let i = 1; i <= 3; i++)
          disc(c, i * 9 * t, -9 - 16 * i * Math.sin(t * Math.PI), 3, '#894628');
        c.restore();
      }
    }
  }
  particles(c, g) {
    if (reduced) return;
    for (const m of this.impacts) {
      const t = (g.time - m.at) / (m.kind ? 35 : 18);
      if (t < 0 || t >= 1) continue;
      c.save();
      c.globalAlpha = Math.min(1, 2 * (1 - t));
      if (m.kind) {
        const radius = (32 + 107 * (1 - (1 - t) ** 3)) * m.power;
        for (let i = 0; i < 5; i++) {
          const a = TAU * (i / 5 + 0.05) + t * 0.54;
          Entrate.icon(
            c,
            m.kind,
            m.x + radius * Math.cos(a),
            m.y + radius * 0.68 * Math.sin(a) - 64 * t * (1 - t),
            a + 5 * t,
            (0.78 - 0.25 * t) * Math.sqrt(m.power),
          );
        }
      } else {
        for (const d of [-1, 1])
          for (let j = 0; j < 3; j++)
            disc(
              c,
              m.x + d * (13 + 14 * j + t * 38),
              m.y - 2 - t * (9 + 8 * j),
              (7 + j * 3) * (1 - t),
              '#fffae7ad',
            );
      }
      c.restore();
    }
  }
  overlay(c, g) {
    const b = this.banner;
    if (!b || g.phase !== 'fight' || g.cine || g.time - b.at >= 88) return;
    const age = g.time - b.at;
    const scale = reduced ? 1 : easeOutBack(Math.min(1, age / 12));
    c.save();
    c.globalAlpha = clamp((88 - age) / 14, 0, 1);
    c.translate(640, 163);
    c.rotate(-0.045);
    c.scale(scale, scale);
    slash(c, -158, -21, 316, 49, ink);
    slash(c, -154, -25, 308, 46, b.col);
    label(c, b.text.toUpperCase(), 0, 0, 27, ink, 'center', 259);
    c.restore();
  }
}
// Animazioni brevi per la rissa. Solo chi ottiene il KO festeggia sul proprio schermo.
function festeggiaKO(c, e, ch) {
  if (reduced) return;
  const t = 1 - e.life / 30;
  c.save();
  c.globalAlpha = clamp((1 - t) * 2, 0, 1);
  for (let i = 0; i < 7; i++) {
    const a = (TAU * i) / 7 + t;
    Entrate.icon(
      c,
      Entrate.routines[ch.id][1],
      e.x + Math.cos(a) * (22 + 63 * t),
      e.y - 60 + Math.sin(a) * (22 + 63 * t) - 33 * t,
      a,
      0.6,
    );
  }
  c.restore();
}
