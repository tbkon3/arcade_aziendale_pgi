'use strict';
const reduced = Movimento.calm;
const ink = '#101010',
  cream = '#ffffff',
  gold = '#f97316',
  red = '#f64223',
  cyan = '#e7e7e7';
function rect(c, x, y, w, h, fill, r = 0, line = 0, stroke = ink) {
  rr(c, x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
function poly(c, fill, ...v) {
  c.beginPath();
  for (let i = 0; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
function line(c, x, y, u, v, col, w = 2) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke();
}
function disc(c, x, y, r, col, b = 0) {
  circ(c, x, y, r);
  c.fillStyle = col;
  c.fill();
  if (b) {
    c.strokeStyle = ink;
    c.lineWidth = b;
    c.stroke();
  }
}
function label(c, s, x, y, n, col = cream, a = 'center', max = 1250, font = FONT) {
  c.save();
  c.textAlign = a;
  c.textBaseline = 'middle';
  c.font = n + 'px ' + font;
  c.fillStyle = col;
  c.fillText(s, x, y, max);
  c.restore();
}
function note(c, s, x, y, n, col = cream, a = 'center', max = 1250) {
  c.save();
  c.textAlign = a;
  c.textBaseline = 'middle';
  c.font = 'bold ' + n + 'px "Trebuchet MS", Arial';
  c.fillStyle = col;
  c.fillText(s, x, y, max);
  c.restore();
}
function grad(c, y, h, a, b) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}
function sheet(c, x, y, t) {
  c.save();
  c.translate(x, y);
  c.rotate(t);
  c.scale(1, 0.65 + 0.34 * Math.cos(2 * t));
  DR.paper(c);
  rect(c, -9, -14, 12, 3, red);
  c.restore();
}
function buffer(fn, w = W, h = H) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  fn(cv.getContext('2d'));
  return cv;
}
function avatar(c, ch, x, y, r, flip = false, expr = 'normal') {
  const high = ch.id === 'olivari' || ch.id === 'rega' || ch.id === 'schmid' || ch.id === 'razzari';
  drawPortraitHead(
    c,
    ch,
    x,
    y + (high ? 3 : 0),
    (r * (high ? 0.91 : 0.955)) / ch.look.headR,
    flip,
    expr,
    7,
  );
}
class Stage {
  constructor(names) {
    this.crowd = COLLEGHI.filter((a) => !names.includes(a.short));
    this.pages = [];
    this.jump = 0;
    this.ooh = 0;
    this.bubbles = 0;
  }
  newRound() {
    this.jump = 0;
    this.bubbles = 0;
    this.reactions = new Reazioni();
  }
  cheer(n) {
    if (n >= 0.4) this.jump = 28;
  }
  scare(x) {
    if (reduced) return;
    this.bubbles = 80;
    if (this.pages.length > 21) return;
    for (let i = 0; i < 7; i++)
      this.pages.push({ x, y: 430, v: rand(-6, 6), u: rand(-12, -5), a: rand(0, 5) });
  }
  update() {
    this.jump--;
    this.ooh--;
    this.bubbles--;
    this.pages = this.pages.filter((p) => {
      p.x += p.v;
      p.y += p.u;
      p.u += 0.32;
      p.a += 0.09;
      return p.y < 760;
    });
  }
  drawBack(c, g) {
    const index = scenarioPerTurno(g.stageRule, g.stages, g.picks, g.initialSeed, g.round - 1);
    const age = clamp((g.time - this.reactions.roar) / 35, 0, 1);
    const cheer = Math.max(Math.sin(Math.PI * age), Math.sin(Math.PI * clamp(this.jump / 28, 0, 1)));
    Fondali.draw(c, index, g.time, reduced, [g.f1.ch.id, g.f2.ch.id], cheer, g.initialSeed);
    if (g.phase === 'intro' && g.phaseT < 80) {
      c.save();
      c.globalAlpha = clamp((80 - g.phaseT) / 12, 0, 1);
      rect(c, 450, 136, 380, 42, ink, 8);
      label(c, Fondali.names[index].toUpperCase(), 640, 158, 24, gold, 'center', 352);
      c.restore();
    }
  }
  drawFront(c) {
    for (const p of this.pages) sheet(c, p.x, p.y, p.a);
  }
}
