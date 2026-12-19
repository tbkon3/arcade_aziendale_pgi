'use strict';
// =============================================================
//  EFFETTI: particelle, scritte da fumetto, proiettili, arena.
// =============================================================
const W = 1280,
  H = 720,
  GROUND = 620;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function easeOutBack(x) {
  const c1 = 1.70158,
    c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function comicText(ctx, str, x, y, size, fill, o = {}) {
  ctx.save();
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = o.align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (o.extrude) {
    ctx.fillStyle = o.extrude;
    const d = o.depth || Math.max(3, size * 0.07);
    for (let i = d; i > 0; i--) ctx.fillText(str, x + i * 0.6, y + i);
  }
  ctx.lineWidth = o.lw || Math.max(4, size * 0.13);
  ctx.strokeStyle = o.stroke || OUT;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
  ctx.restore();
}
function burstPath(ctx, x, y, r, n = 14, seed = 1) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n,
      k = i % 2 ? 0.62 + 0.12 * Math.sin(seed * 13 + i * 7) : 1;
    ctx.lineTo(x + Math.cos(a) * r * k * 1.25, y + Math.sin(a) * r * k);
  }
  ctx.closePath();
}

const WORDS_LIGHT = [
  'TIMBRO!',
  'CC!',
  'ESC!',
  'ZIP!',
  'F5!',
  'POW!',
  'PAF!',
  'SBAM!',
  'BONK!',
  'ZOT!',
  'PUF!',
  'TOC!',
  'SDENG!',
];
const WORDS_HEAVY = [
  'STAPLER!',
  'CTRL+Z!',
  'URGENTE!',
  'KABOOM!',
  'SBADABAM!',
  'CRASH!',
  'SKRANCH!',
  'GULP!',
  'MAMMA MIA!',
  'SPATAPAM!',
];
const TEXT_COLORS = ['#f97316', '#ffae68', '#ffffff'];

class FX {
  constructor() {
    this.parts = [];
    this.texts = [];
  }
  add(p) {
    p.t = 0;
    this.parts.push(p);
    if (this.parts.length > 700) this.parts.shift();
  }
  update() {
    for (const p of this.parts) {
      p.t++;
      p.x += p.vx || 0;
      p.y += p.vy || 0;
      if (p.g) p.vy += p.g;
      if (p.fr) {
        p.vx *= p.fr;
        p.vy *= p.fr;
      }
      if (p.ground && p.y > GROUND) {
        p.y = GROUND;
        p.vy *= -0.35;
        p.vx *= 0.7;
      }
      if (p.rot != null) p.rot += p.vr || 0;
    }
    this.parts = this.parts.filter((p) => p.t < p.life);
  }
  updateTexts() {
    for (const t of this.texts) t.t++;
    this.texts = this.texts.filter((t) => t.t < t.life);
  }

  spark(x, y, col, n = 10, spd = 9) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU),
        s = rand(spd * 0.4, spd);
      this.add({
        k: 'line',
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        fr: 0.86,
        life: rand(9, 16),
        col,
        w: rand(3, 6),
      });
    }
  }
  ring(x, y, col, r0, r1, life, w = 6) {
    this.add({ k: 'ring', x, y, col, r0, r1, life, w });
  }
  stars(x, y, n, col) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU),
        s = rand(2, 7);
      this.add({
        k: 'star',
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 2,
        g: 0.25,
        life: rand(20, 35),
        col: col || '#f97316',
        r: rand(5, 10),
        rot: rand(0, 6),
        vr: rand(-0.3, 0.3),
      });
    }
  }
  dust(x, y, n = 6) {
    for (let i = 0; i < n; i++)
      this.add({
        k: 'dust',
        x: x + rand(-25, 25),
        y: y - rand(0, 8),
        vx: rand(-2.5, 2.5),
        vy: rand(-1.8, -0.2),
        fr: 0.94,
        life: rand(18, 32),
        r: rand(6, 14),
      });
  }
  debris(x, y, n, col) {
    for (let i = 0; i < n; i++)
      this.add({
        k: 'debris',
        x: x + rand(-30, 30),
        y: y - 5,
        vx: rand(-9, 9),
        vy: rand(-15, -4),
        g: 0.7,
        ground: true,
        life: rand(40, 70),
        col: col || '#8a7a66',
        s: rand(5, 13),
        rot: rand(0, 6),
        vr: rand(-0.4, 0.4),
      });
  }
  steam(x, y, n = 6) {
    for (let i = 0; i < n; i++)
      this.add({
        k: 'steam',
        x: x + rand(-20, 20),
        y: y - rand(0, 20),
        vx: rand(-1.2, 1.2),
        vy: rand(-2.6, -0.8),
        life: rand(25, 45),
        r: rand(8, 16),
      });
  }
  feathers(x, y, n = 8) {
    for (let i = 0; i < n; i++)
      this.add({
        k: 'feather',
        x,
        y,
        vx: rand(-4, 4),
        vy: rand(-5, 0),
        g: 0.12,
        fr: 0.95,
        life: rand(40, 70),
        rot: rand(0, 6),
        vr: rand(-0.2, 0.2),
      });
  }
  tortellino(x, y) {
    this.add({
      k: 'tort',
      x,
      y,
      vx: rand(-1, 1),
      vy: rand(4, 7),
      g: 0.08,
      life: 140,
      rot: rand(0, 6),
      vr: rand(-0.15, 0.15),
      s: rand(0.8, 1.4),
    });
  }
  confetti(x, y, n, cols) {
    for (let i = 0; i < n; i++)
      this.add({
        k: 'conf',
        x: x + rand(-40, 40),
        y,
        vx: rand(-3, 3),
        vy: rand(-2, 3),
        g: 0.06,
        fr: 0.99,
        life: rand(120, 220),
        col: cols[i % cols.length],
        rot: rand(0, 6),
        vr: rand(-0.3, 0.3),
      });
  }
  converge(x, y, col) {
    const a = rand(0, TAU),
      d = rand(70, 130);
    this.add({
      k: 'line',
      x: x + Math.cos(a) * d,
      y: y + Math.sin(a) * d,
      vx: (-Math.cos(a) * d) / 12,
      vy: (-Math.sin(a) * d) / 12,
      life: 12,
      col,
      w: 4,
    });
  }
  trail(x, y, col, r, life = 14) {
    this.add({ k: 'glow', x, y, col, r, life });
  }

  text(str, x, y, o = {}) {
    this.texts.push(
      Object.assign(
        {
          str,
          x,
          y,
          t: 0,
          life: 42,
          size: 44,
          color: '#f97316',
          rot: rand(-0.18, 0.18),
          seed: Math.random() * 10,
        },
        o,
      ),
    );
  }
  word(x, y, heavy) {
    const list = heavy ? WORDS_HEAVY : WORDS_LIGHT;
    this.text(list[(Math.random() * list.length) | 0], x + rand(-30, 30), y - rand(40, 70), {
      size: heavy ? 64 : 46,
      color: TEXT_COLORS[(Math.random() * TEXT_COLORS.length) | 0],
      burst: heavy,
      life: heavy ? 50 : 38,
    });
  }

  draw(ctx) {
    for (const p of this.parts) {
      const k = p.t / p.life,
        a = 1 - k;
      switch (p.k) {
        case 'line':
          ctx.strokeStyle = p.col;
          ctx.lineWidth = p.w * a;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 1.8, p.y - p.vy * 1.8);
          ctx.stroke();
          break;
        case 'ring':
          ctx.globalAlpha = a;
          ctx.strokeStyle = p.col;
          ctx.lineWidth = p.w * a + 1;
          circ(ctx, p.x, p.y, p.r0 + (p.r1 - p.r0) * easeOutBack(Math.min(1, k * 1.2)));
          ctx.stroke();
          ctx.globalAlpha = 1;
          break;
        case 'star':
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = Math.min(1, a * 2);
          starPath(ctx, 0, 0, p.r);
          fs(ctx, p.col, 2);
          ctx.restore();
          break;
        case 'dust':
          ctx.globalAlpha = a * 0.6;
          ctx.fillStyle = '#e2d3b8';
          circ(ctx, p.x, p.y, p.r * (0.6 + k));
          ctx.fill();
          ctx.globalAlpha = 1;
          break;
        case 'steam':
          ctx.globalAlpha = a * 0.55;
          ctx.fillStyle = '#ffffff';
          circ(ctx, p.x, p.y, p.r * (0.5 + k * 1.2));
          ctx.fill();
          ctx.globalAlpha = 1;
          break;
        case 'debris':
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = Math.min(1, a * 3);
          ctx.beginPath();
          ctx.rect(-p.s / 2, -p.s / 2, p.s, p.s * 0.8);
          fs(ctx, p.col, 2);
          ctx.restore();
          break;
        case 'feather':
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot + Math.sin(p.t * 0.2));
          ctx.globalAlpha = a;
          ctx.beginPath();
          ctx.ellipse(0, 0, 9, 3.5, 0, 0, TAU);
          fs(ctx, '#fff', 1.5);
          ctx.restore();
          break;
        case 'tort':
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(p.s, p.s);
          ctx.globalAlpha = Math.min(1, a * 3);
          ctx.beginPath();
          ctx.arc(0, 0, 9, 0.3, Math.PI * 1.7);
          ctx.arc(2, 0, 4, Math.PI * 1.7, 0.3, true);
          ctx.closePath();
          fs(ctx, '#f6d36b', 2);
          ctx.restore();
          break;
        case 'conf':
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = Math.min(1, a * 3);
          ctx.fillStyle = p.col;
          ctx.fillRect(-5, -3, 10, 6 * Math.abs(Math.cos(p.t * 0.15)));
          ctx.restore();
          break;
        case 'glow': {
          ctx.globalAlpha = a * 0.8;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, p.col);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          circ(ctx, p.x, p.y, p.r);
          ctx.fill();
          ctx.globalAlpha = 1;
          break;
        }
      }
    }
  }
  drawTexts(ctx, screen) {
    for (const t of this.texts) {
      if (!!t.screen !== screen) continue;
      const s = t.t < 9 ? easeOutBack(t.t / 9) : 1,
        a = t.t > t.life - 10 ? (t.life - t.t) / 10 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = t.size + 'px ' + FONT;
      const margin = Math.min(625, ctx.measureText(t.str).width * 0.55 + 15);
      ctx.translate(clamp(t.x, margin, W - margin), t.y - t.t * (t.rise != null ? t.rise : 0.6));
      ctx.rotate(t.rot);
      ctx.scale(s, s);
      if (t.burst) {
        burstPath(ctx, 0, 0, t.size * 1.25, 14, t.seed);
        fs(ctx, t.burstCol || '#fff7d6', 5);
      }
      comicText(ctx, t.str, 0, 0, t.size, t.color, { extrude: '#17111f' });
      ctx.restore();
    }
  }
}

// =============================================================
//  PROIETTILI
// =============================================================
class Proj {
  constructor(type, owner, o) {
    this.type = type;
    this.owner = owner;
    this.t = 0;
    this.dead = false;
    this.hits = new Set();
    this.harmful = true;
    this.clash = true;
    this.vx = 0;
    this.vy = 0;
    this.spin = 0;
    Object.assign(this, PROJ[type].init || {}, o);
    this.id = ++Proj.uid;
  }
  box() {
    return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h };
  }
  kill() {
    if (this.dead) return;
    this.dead = true;
    if (PROJ[this.type].onKill) PROJ[this.type].onKill(this);
  }
}
Proj.uid = 0;

const PROJ = {};
