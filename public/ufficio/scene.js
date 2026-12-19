'use strict';
const press = (k) => Input.pressed(k),
  mouse = Input.mouse,
  hit = (...a) => inRect(mouse, ...a);
const since = (t) => (reduced ? 1 : easeOutBack(Math.min(1, t / 24)));
function goHome() {
  location.href = '/';
}
function pickMode(m) {
  App.mode = m;
  App.set(new SelectScene());
}
function choose(n) {
  return n === 13 ? Math.floor(Math.random() * 13) : n;
}
function variant(a, b) {
  const c = COLLEGHI[b];
  if (a !== b) return c;
  // Toni di dettaglio ricavati localmente dai riferimenti fotografici.
  const accents = [
    '#75879e',
    '#554e4b',
    '#6b6363',
    '#38353d',
    '#605156',
    '#908390',
    '#a59285',
    '#100a18',
    '#6e5b5e',
    '#671f26',
    '#0e0c0f',
    '#645b5f',
    '#764939',
  ];
  const col = c.color === '#d0457a' ? '#38cedd' : '#eb4169';
  return {
    ...c,
    color: col,
    look: { ...c.look, body: col, arm: col, leg: accents[b], boot: accents[b] },
  };
}
function menu(obj, coords, action, key = 'sel') {
  const n = coords.length;
  const shift = +press('down') - press('up');
  if (shift) {
    obj[key] = (obj[key] + n + shift) % n;
    Snd.sfx('select');
  }
  for (let i = 0; i < n; i++)
    if (hit(...coords[i])) {
      if (mouse.moved || mouse.click) obj[key] = i;
      if (mouse.click) {
        Snd.sfx('confirm');
        action(i);
        return;
      }
    }
  if (press('confirm')) {
    Snd.sfx('confirm');
    action(obj[key]);
  }
}
function btn(c, s, [x, y, w, h], on, n = 29) {
  c.save();
  c.translate(x + w / 2, y + h / 2);
  c.transform(1, 0, -0.11, 1, 0, 0);
  if (on) c.scale(1.05, 1.05);
  rect(c, -w / 2 + 4, -h / 2 + 6, w, h, ink, 5, 4);
  rect(c, -w / 2, -h / 2, w, h, on ? gold : cream, 5, 4);
  if (on) {
    poly(c, ink, -w / 2 + 14, -12, -w / 2 + 32, 0, -w / 2 + 14, 12);
    poly(c, ink, w / 2 - 14, -12, w / 2 - 32, 0, w / 2 - 14, 12);
  }
  label(c, s, 0, 1, n, ink, 'center', w - (on ? 68 : 22));
  c.restore();
}
const dots = buffer((c) => {
  for (let i = 0; i < 100; i++)
    for (let j = 0; j < 57; j++)
      disc(c, i * 13 + (j % 2) * 6, j * 13, 1.6 + 1.4 * Math.cos(j * 0.05), '#fff2');
});
function beams(c, x, y) {
  c.save();
  c.translate(x, y);
  for (let i = 0; i < 31; i++) {
    c.rotate(TAU / 31);
    poly(c, i % 2 ? '#ffffff0d' : '#ffffff13', 0, 0, 1600, -30, 1600, 60 + (i % 4) * 22);
  }
  c.restore();
}
function bg(c) {
  rect(c, 0, 0, W, H, grad(c, 0, H, '#303030', '#101010'));
  beams(c, 560, 420);
  c.drawImage(dots, 0, 0);
}
function slash(c, x, y, w, h, col) {
  poly(c, col, x + 15, y, x + w, y, x + w - 15, y + h, x, y + h);
}
function figure(c, ch, x, y, sc, flip = false, expr = 'normal', walk = false) {
  const t = reduced ? 0 : App.time * 0.075 + x * 0.04,
    p = basePose(),
    s = Math.sin(t);
  p.y = s * 2;
  p.lean = 0.05;
  p.fa[0] += 0.09 * s;
  p.tilt = s * 0.045;
  if (walk) {
    p.fl = [s * 0.39, -Math.max(0, Math.cos(t)) * 0.74];
    p.bl = [-s * 0.39, -Math.max(0, -Math.cos(t)) * 0.74];
    p.fa[0] += 0.18 * s;
    p.ba[0] -= 0.18 * s;
  }
  if (expr === 'win') {
    p.fa = [2.6 + s * 0.2, 0.2];
    p.ba = [-0.5, 1.7];
  }
  c.save();
  c.translate(x, y);
  c.scale(flip ? -sc : sc, sc);
  c.beginPath();
  c.ellipse(0, 5, 56, 10, 0, 0, TAU);
  c.fillStyle = '#10101066';
  c.fill();
  drawBody(c, ch, p, { time: App.time, expr });
  c.restore();
}
function wrap(c, s, x, y, w, n = 17, col = cream) {
  c.save();
  c.font = 'bold ' + n + 'px "Trebuchet MS", Arial';
  let l = '';
  for (const a of s.split(' ')) {
    if (c.measureText(l + ' ' + a).width > w) {
      note(c, l, x, y, n, col, 'left');
      y += n + 4;
      l = '';
    }
    l += (l ? ' ' : '') + a;
  }
  note(c, l, x, y, n, col, 'left');
  c.restore();
}
const cards = Array.from({ length: 14 }, (_, i) => [
  34 + (i % 7) * 112,
  136 + Math.floor(i / 7) * 153,
  102,
  134,
]);
const diffBtns = [0, 1, 2].map((i) => [37 + i * 259, 500, 242, 48]);
const backBox = [36, 614, 198, 54],
  okBox = [447, 608, 350, 60];
class SelectScene {
  constructor() {
    this.t = 0;
    this.second = false;
    this.index = App.p1;
    this.changed = 0;
    Snd.music('menu');
  }
  get who() {
    return this.second ? (App.mode === 'cpu' ? 'CPU' : 'GIOCATORE 2') : 'GIOCATORE 1';
  }
  back() {
    if (this.second) {
      this.index = App.p1;
      this.second = false;
      this.changed = this.t;
      Snd.stopLine();
    } else goHome();
  }
  select() {
    const i = choose(this.index);
    Snd.sfx('confirm');
    this.changed = this.t;
    Entrate.speak(COLLEGHI[i]);

    if (!this.second) {
      App.p1 = i;
      this.second = true;
      this.index = App.p2;
    } else {
      App.p2 = i;
      App.set(new VsScene());
    }
  }
  update() {
    this.t++;
    if (press('back') || (mouse.click && hit(...backBox))) return this.back();

    let old = this.index;
    this.index =
      (this.index + 14 + (press('up') || press('down') ? 7 : 0) + press('right') - press('left')) % 14;
    for (let i = 0; i < 14; i++)
      if ((mouse.moved || mouse.click) && hit(...cards[i])) {
        this.index = i;
        if (mouse.click) return this.select();
      }
    if (old !== this.index) {
      this.changed = this.t;
      Snd.sfx('select');
    }
    if (App.mode === 'cpu') {
      if (press('special')) App.diff = (App.diff + 1) % 3;
      diffBtns.forEach((b, i) => {
        if (mouse.click && hit(...b)) {
          App.diff = i;
          Snd.sfx('select');
        }
      });
    }
    if (press('confirm') || (mouse.click && hit(...okBox))) this.select();
  }
  draw(c) {
    bg(c);
    label(c, this.second ? 'SCEGLI CHI SFIDARE' : 'SCEGLI IL COLLEGA', 36, 63, 59, gold, 'left', 516);
    slash(c, 550, 36, 266, 52, cream);
    label(c, this.who, 684, 63, 31, ink);
    const actor = COLLEGHI[this.index];
    const age = this.t - this.changed;
    note(
      c,
      actor ? '«' + actor.lines.pick + '»' : 'Risorse umane ha già lanciato i dadi.',
      39,
      106,
      21,
      cream,
      'left',
      755,
    );
    cards.forEach(([x, y, w, h], i) => {
      const a = COLLEGHI[i],
        on = i === this.index,
        locked = this.second && App.p1 === i;
      c.save();
      const intro = reduced ? 1 : clamp((this.t - i * 1.35) / 14, 0, 1);
      const bounce = on && !reduced ? 6 * Math.sin(Math.PI * clamp(age / 13, 0, 1)) : 0;
      c.globalAlpha = 0.35 + intro * 0.65;
      c.translate(0, (1 - intro) * 22 - (on ? 5 + bounce : 0));
      rect(
        c,
        x,
        y,
        w,
        h,
        on ? gold : a ? grad(c, y, h, '#fff', '#b7b7b7') : '#383838',
        6,
        on ? 6 : 3,
        on ? gold : locked ? cyan : ink,
      );
      c.save();
      c.beginPath();
      c.rect(x + 1, y + 1, w - 2, 105);
      c.clip();
      if (a) avatar(c, a, x + w / 2, y + 60, 39, false, on ? 'attack' : 'normal');
      else label(c, '?', x + 51, y + 54, 85, gold);
      c.restore();
      rect(c, x + 2, y + 104, w - 4, 28, on ? gold : ink, 2);
      label(c, a ? a.short : 'CASUALE', x + w / 2, y + 119, 18, on ? ink : cream, 'center', w - 10);
      if (locked) {
        rect(c, x - 4, y - 8, 43, 26, cyan, 4, 2);
        label(c, 'G1', x + 18, y + 6, 19, ink);
      }
      c.restore();
    });
    if (App.mode === 'cpu') {
      note(c, 'DIFFICOLTÀ    /    L per cambiare', 39, 466, 18, cream, 'left');
      diffBtns.forEach((b, i) => btn(c, AI_LV[i].name, b, i === App.diff, 24));
    } else {
      note(c, 'G1     WASD    +    J   K   L   I   U', 43, 480, 22, gold, 'left');
      note(
        c,
        'G2     Frecce    +    1   2   3   4   5     (anche sul tastierino)',
        43,
        522,
        22,
        cyan,
        'left',
      );
    }
    if (this.second) {
      const chosen = COLLEGHI[App.p1];
      rect(c, 38, 558, 751, 39, ink, 6);
      label(c, 'G1   ' + chosen.short, 53, 578, 22, gold, 'left', 202);
      note(c, '«' + chosen.lines.pick + '»', 270, 578, 18, cream, 'left', 505);
      avatar(c, chosen, 331, 638, 36, false, 'win');
    }
    btn(c, 'INDIETRO', backBox, hit(...backBox), 24);
    btn(c, this.second ? 'INIZIA!   ↵' : 'CONFERMA   ↵', okBox, true);
    rect(c, 840, 26, 411, 667, '#191919', 10, 4, ink);
    const a = COLLEGHI[this.index];
    if (!a) {
      comicText(c, '?', 1045, 305, 200, gold);
      note(c, 'Ci pensa il reparto risorse umane.', 1045, 490, 20);
      return;
    }
    Entrate.draw(c, a, age, 842, 28, 407, 226, true);
    label(c, a.name, 862, 282, 37, cream, 'left', 365);
    note(c, a.who + '  ·  ' + a.role, 863, 314, 17, cyan, 'left', 362);
    c.save();
    c.transform(1, 0, -0.12, 1, 40, 0);
    note(c, a.nick, 862, 343, 17, gold, 'left', 360);
    c.restore();
    wrap(c, a.bio, 862, 371, 365, 16);
    ['FORZA', 'VELOCITÀ', 'GITTATA'].forEach((s, i) => {
      const x = 863 + i * 124;
      label(c, s, x, 447, 17, cream, 'left');
      for (let j = 0; j < 5; j++)
        rect(c, x + j * 21, 462, 17, 9, j < Object.values(a.stats)[i] ? gold : '#555555', 2);
    });
    const num = this.second && App.mode === 'local';
    for (let i = 0; i < 2; i++) {
      const y = 503 + i * 85,
        col = i ? gold : cyan;
      label(
        c,
        (num ? (i ? '4' : '3') : i ? 'I' : 'L') +
          '   /   ' +
          (i ? a.ultName : a.specialName.toUpperCase()),
        863,
        y,
        23,
        col,
        'left',
        363,
      );
      wrap(c, i ? a.ultDesc : a.specialDesc, 863, y + 25, 367, 15);
    }
  }
}
class VsScene {
  constructor() {
    this.t = 0;
    this.a = COLLEGHI[App.p1];
    this.b = variant(App.p1, App.p2);
    Snd.sfx('vs');
  }
  update() {
    this.t++;

    if (this.t >= 150 || press('confirm') || mouse.click) this.start();
  }
  start() {
    App.set(
      new FightScene(this.a, this.b, { mode: App.mode, diff: App.diff, autoBlock: App.autoBlock }),
    );
  }
  draw(c) {
    rect(c, 0, 0, W, H, ink);
    poly(c, gold, 0, 0, 730, 0, 540, H, 0, H);
    const clock = reduced ? 25 : this.t;
    c.save();
    c.translate(640, 350);
    c.rotate(clock * 0.004);
    beams(c, 0, 0);
    c.restore();
    for (let i = 0; i < 18; i++) {
      const left = i % 2 === 0;
      const x = (left ? 1 : -1) * (((clock * 9 + i * 67) % 510) - 150) + (left ? 0 : W);
      line(c, x, i * 41, x + (left ? 205 : -205), i * 41 - 18, '#fff3', (i % 3) + 2);
    }
    c.drawImage(dots, 0, 0);
    const bolt = [740, 0, 603, 287, 695, 258, 531, 720, 674, 431, 592, 469];
    c.beginPath();
    for (let i = 0; i < bolt.length; i += 2) c.lineTo(bolt[i], bolt[i + 1]);
    c.closePath();
    fs(c, cream, 9);
    [this.a, this.b].forEach((a, i) => {
      const x = (i ? 974 : 306) + (i ? 1 : -1) * 420 * (1 - since(this.t));
      const bob = reduced ? 0 : Math.sin(clock * 0.108 + i * 2);
      c.save();
      c.translate(x, 323 + bob * 6);
      c.rotate(0.035 * bob);
      drawPortraitHead(
        c,
        a,
        0,
        0,
        (132 + bob * 3) / a.look.headR,
        i,
        clock > 86 && i === 0 ? 'win' : 'attack',
        clock,
      );
      c.restore();
      slash(c, x - 254, 509, 508, 84, ink);
      label(c, a.name, x, 554, 52, gold, 'center', 447);
      c.save();
      c.translate(0, -110);
      drawBubble(c, { x, y: 228, hurtH: 0, bubble: { text: a.lines.pick, t: reduced ? 12 : this.t } });
      c.restore();
    });
    c.save();
    c.translate(640, 355);
    const pop = reduced ? 1 : easeOutBack(clamp((this.t - 6) / 17, 0, 1));
    c.scale(pop, pop);
    c.rotate(0.05 * Math.sin(clock * 0.09));
    c.translate(-640, -355);
    burstPath(c, 640, 355, 112);
    fs(c, cream, 7);
    comicText(c, 'VS', 640, 355, 123, gold, { extrude: ink });
    c.restore();
    if (!reduced && this.t > 17) {
      for (let j = 0; j < 12; j++) {
        const a = (TAU * j) / 12 + 0.15,
          age = (this.t - 17) % 57,
          r = 120 + age * 2.7;
        starPath(c, 640 + Math.cos(a) * r, 355 + Math.sin(a) * r, Math.max(1, 13 - age * 0.25));
        fs(c, j % 2 ? gold : cream, 2);
      }
    }
    comicText(c, App.mode === 'lan' ? 'SFIDA IN RETE' : 'INVIO   /   SALTA', 640, 667, 23, cream);
  }
}
