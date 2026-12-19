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
function plant(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  for (let i = -2; i <= 2; i++) {
    c.save();
    c.rotate(i * 0.54);
    c.beginPath();
    c.ellipse(0, -29, 10, 32, 0, 0, TAU);
    fs(c, i % 2 ? '#278b70' : '#55b678', 2);
    line(c, 0, 0, 0, -40, '#24665c');
    c.restore();
  }
  poly(c, '#d47252', -21, 0, 21, 0, 16, 30, -16, 30);
  rect(c, -23, -5, 46, 10, '#f9936b', 3, 2);
  c.restore();
}
const office = buffer((c) => {
  rect(c, 0, 0, W, H, grad(c, 0, 545, '#ffffff', '#d7d7d7'));
  poly(c, '#c7c4c0', 0, 0, W, 0, W, 103, 0, 103);
  for (let i = -1; i < 6; i++) {
    line(c, 640 + (i - 2) * 380, 0, 640 + (i - 2) * 232, 103, '#a8a4ac', 3);
    rect(c, i * 320 + 40, 70, 222, 22, '#fffcea', 6, 3, '#9998a3');
  }
  rect(c, 0, 101, W, 10, '#f97316');
  const wall = '#353535';
  rect(c, 35, 131, 655, 301, '#ffffff', 5, 4, wall);
  rect(c, 45, 141, 635, 282, grad(c, 140, 220, '#afc9d4', '#ffe7cc'));
  for (let i = 0; i < 6; i++) {
    let x = i * 109 + 90,
      y = 182 + ((i * 29) % 50);
    rect(c, x, y, 76, 15, '#fff9e6aa', 7);
    disc(c, x + 35, y - 3, 14, '#fff9e6aa');
  }
  for (let a = 0; a < 2; a++)
    for (let i = 0; i < 12; i++) {
      let x = 45 + i * 53,
        y = 245 + ((i * 93 + a * 57) % 87) + a * 45;
      rect(c, x, y, 50, 423 - y, a ? '#818e95' : '#a3b2b8');
      for (let j = 0; j < 3; j++)
        for (let k = y + 10; k < 410; k += 24)
          rect(c, x + 6 + j * 14, k, 8, 12, (k + j) % 5 ? '#daedeb80' : '#fff0bd');
    }
  for (let x of [70, 350, 490]) poly(c, '#fff7e739', x + 70, 141, x + 118, 141, x + 47, 422, x, 422);
  for (let x of [203, 362, 521]) rect(c, x, 138, 9, 287, wall);
  rect(c, 43, 223, 639, 7, wall);
  rect(c, 24, 424, 679, 12, '#faf1dc', 2, 3, wall);
  rect(c, 727, 147, 360, 219, '#ad9c91', 7);
  rect(c, 721, 140, 360, 219, '#fffdf4', 6, 6, wall);
  for (let i = 0; i < 5; i++) line(c, 740, 198 + i * 31, 1060, 198 + i * 31, '#dee7ee');
  for (let i = 0; i < 7; i++)
    rect(c, 747 + i * 42, 334 - (((i * 37) % 77) + i * 10), 26, ((i * 37) % 77) + i * 10, '#ffa25f');
  const pts = [745, 290, 794, 256, 835, 265, 871, 217, 925, 232, 958, 190];
  for (let i = 0; i < 10; i += 2) line(c, ...pts.slice(i, i + 4), '#161616', 5);
  poly(c, '#161616', 944, 188, 965, 182, 963, 203);
  c.save();
  c.translate(1012, 191);
  c.rotate(-0.08);
  label(c, 'Q4!!!', 0, 0, 40, '#d74800');
  c.beginPath();
  c.ellipse(0, 0, 54, 30, 0, 0, TAU);
  c.strokeStyle = '#d74800';
  c.lineWidth = 3;
  c.stroke();
  c.restore();
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(761 + i * 47, 168 + (i % 2) * 9);
    c.rotate(i * 0.21 - 0.17);
    rect(c, -15, -9, 34, 32, ['#ff9148', '#ffdeb8', '#ffa267'][i]);
    c.restore();
  }
  rect(c, 797, 350, 174, 10, wall);
  disc(c, 1181, 203, 62, cream, 6);
  for (let i = 0; i < 12; i++)
    disc(c, 1181 + Math.cos((i * TAU) / 12) * 50, 203 + Math.sin((i * TAU) / 12) * 50, 3, ink);
  rect(c, 0, 528, 1280, 16, '#222222');
  rect(c, 0, 544, W, 180, grad(c, 544, 170, '#929292', '#dbdbdb'));
  for (let x = -600; x <= 1900; x += 130) line(c, x, 544, 640 + (x - 640) * 1.8, 720, '#38383866', 2);
  for (let y of [546, 577, 624, 698]) line(c, 0, y, W, y, '#38383866', 2);
  poly(c, '#fff8dd44', 0, 551, 671, 551, 311, 720, 0, 720);
  rect(c, 1172, 372, 77, 172, '#f2f1e9', 8, 3, wall);
  rect(c, 1181, 293, 59, 86, '#75c2ee', 19, 3, wall);
  rect(c, 1188, 302, 10, 50, '#d9f6fc', 4);
  rect(c, 1183, 405, 55, 74, wall, 3);
  rect(c, 1190, 404, 13, 16, red);
  rect(c, 1215, 404, 13, 16, cyan);
  for (let x of [36, 369, 709, 1085]) rect(c, x, 477, 14, 68, wall);
  rect(c, 18, 478, 1108, 22, '#2b2b2b', 3, 3, wall);
  rect(c, 16, 469, 1112, 15, '#f97316', 3, 3, wall);
  plant(c, 228, 445, 0.8);
  plant(c, 941, 443, 0.9);
  for (let i = 0; i < 5; i++) {
    let x = 74 + i * 182;
    rect(c, x + 54, 443, 13, 22, wall);
    rect(c, x + 29, 462, 64, 6, wall);
    rect(c, x, 385, 120, 67, '#272727', 5, 3, ink);
    rect(c, x + 5, 390, 110, 56, i % 2 ? '#151515' : '#313131', 3);
    for (let j = 0; j < 5; j++)
      rect(
        c,
        x + 12 + (j % 3) * 6,
        399 + j * 8,
        22 + ((j * 17 + i * 29) % 49),
        3,
        j % 2 ? '#f97316' : '#ffffff',
      );
    rect(c, x + 90, 436, 24, 22, '#ffa864');
    if (i % 2) {
      rect(c, x + 132, 445, 22, 23, cream, 3, 2, wall);
      label(c, '#1', x + 143, 458, 13, wall);
    }
  }
  rect(c, 989, 392, 115, 75, '#ebeef4', 6, 4, wall);
  rect(c, 1001, 383, 92, 16, wall, 4);
  rect(c, 1002, 423, 85, 24, wall, 5);
  disc(c, 1092, 411, 4, '#1ac673');
  rect(c, 0, 111, W, 434, '#e7e6fb36');
});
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
    c.drawImage(office, 0, 0);
    for (const [a, r, k] of [
      [(99 - g.timer) * 0.105, 40, red],
      [(99 - g.timer) * 0.001745, 28, ink],
    ])
      line(c, 1181, 203, 1181 + Math.sin(a) * r, 203 - Math.cos(a) * r, k, 5);
    disc(c, 1181, 203, 6, ink);
    this.reactions.background(c, g);
    for (let i = 0; i < 5; i++) {
      const x = 139 + 182 * i,
        t = g.time * 0.035 + i * 5,
        j = reduced ? 0 : Math.max(0, this.jump);
      const lift = reduced
        ? 0
        : Math.max(0, Math.sin(Math.PI * clamp((g.time - this.reactions.roar - i * 3) / 35, 0, 1)));
      const y =
        370 + (reduced ? 0 : Math.sin(t) * 5) - Math.max(lift * 50, Math.sin((j / 28) * Math.PI) * 42);
      c.save();
      c.beginPath();
      c.rect(x - 53, 250, 106, 135);
      c.clip();
      avatar(
        c,
        this.crowd[(i + g.round * 2) % this.crowd.length],
        x,
        y,
        30,
        i > 2,
        j || lift > 0.1 ? 'win' : 'normal',
      );
      c.restore();
      if (this.ooh > 0 && i % 2 === 0) comicText(c, 'OOOH!', x, y - 58, 23, cream);
    }
    if (!reduced && this.bubbles > 0)
      for (let i = 0; i < 6; i++)
        disc(c, 1197 + ((i * 19) % 34), 363 - ((g.time * 2 + i * 11) % 56), 3, cream);
    if (g.phase === 'ko' || g.phase === 'roundEnd') {
      let h = g.phase === 'ko' ? Math.min(83, g.phaseT * 3) : 83;
      rect(c, 999, 388 - h, 96, h, cream, 2, 2);
      if (h > 42) label(c, 'LICENZIATO', 1047, 416 - h, 18, red);
    }
  }
  drawFront(c) {
    for (const p of this.pages) sheet(c, p.x, p.y, p.a);
  }
}
