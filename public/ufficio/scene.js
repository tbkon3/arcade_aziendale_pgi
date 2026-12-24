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
  return n === COLLEGHI.length ? Math.floor(Math.random() * COLLEGHI.length) : n;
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
    '#35516b',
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
const cardCols = Math.ceil(COLLEGHI.length / 2);
const cardStep = Math.floor(784 / (cardCols + 1));
const percorsoCarte = [...ordineLottatori, COLLEGHI.length];
const cards = COLLEGHI.map((_, id) => {
  const i = ordineLottatori.indexOf(id);
  return [34 + (i % cardCols) * cardStep, 136 + Math.floor(i / cardCols) * 153, cardStep - 10, 134];
});
// La carta casuale occupa entrambe le righe, accanto ai ritratti.
cards.push([34 + cardCols * cardStep, 136, cardStep - 10, 287]);
const diffBtns = [0, 1, 2].map((i) => [464 + i * 115, 483, 104, 49]);
const backBox = [36, 614, 198, 54],
  okBox = [447, 608, 350, 60];

// Lo stesso ordine dei luoghi è usato nelle scelte in locale e nella lobby.
const StageMenu = {
  choices() {
    return [-1, -2, ...Fondali.names.keys()];
  },
  canPick(rule, side) {
    return rule === 'alternate' || (rule === 'first' && side === 0);
  },
  stage(rule, side, choice, pick) {
    if (rule === 'random') return -2;
    if (rule === 'character') return pick;
    if (rule === 'first' && side !== 0) return null;
    if (this.canPick(rule, side)) return choice === -1 ? pick : choice;
    return Number(rule);
  },
  name(index) {
    return index === null ? 'Decide il primo giocatore' : (Fondali.names[index] ?? 'A sorpresa');
  },
  description(rule, rumble = false) {
    const when = rumble ? 'ogni 25 secondi' : 'a ogni round';
    if (rumble && rule === 'alternate')
      return 'Ogni 25 secondi tocca allo scenario del giocatore successivo.';
    if (rule === 'alternate') return 'Le scelte si alternano ' + when + '.';
    if (rule === 'first') return 'Il primo giocatore decide per tutta la partita.';
    if (rule === 'random') return 'Sorteggio ' + when + '.';
    if (rule === 'character') return 'Scenari dei personaggi a turno, ' + when + '.';
    return 'Scenario fisso per tutta la partita.';
  },
  preview(c, index, x, y, w, h) {
    if (index >= 0 && index < Fondali.names.length) {
      c.drawImage(Fondali.preview(index), x, y, w, h);
    } else {
      rect(c, x, y, w, h, '#343434');
      label(c, '?', x + w / 2, y + h / 2, h * 0.8, gold);
    }
  },
};

class StageGallery {
  constructor(value, actor) {
    this.actor = actor;
    this.choices = StageMenu.choices();
    this.cursor = this.choices.indexOf(value);
    this.columns = 4;
    this.boxes = this.choices.map((_, i) => [
      38 + (i % this.columns) * 305,
      118 + Math.floor(i / this.columns) * 123,
      288,
      107,
    ]);
  }
  update(parent) {
    if (press('back') || (mouse.click && hit(...backBox))) {
      parent.gallery = null;
      return;
    }
    const was = this.cursor;
    const shift = +press('right') - press('left') + this.columns * (+press('down') - press('up'));
    this.cursor = (was + shift + this.choices.length) % this.choices.length;
    const hovered = this.boxes.findIndex((box) => hit(...box));
    if ((mouse.moved || mouse.click) && hovered >= 0) this.cursor = hovered;
    if (press('confirm') || (mouse.click && hovered >= 0)) {
      App.stages[+parent.second] = this.choices[this.cursor];
      Snd.sfx('confirm');
      parent.gallery = null;
    } else if (was !== this.cursor) Snd.sfx('select');
  }
  draw(c) {
    bg(c);
    label(c, 'SCEGLI LO SCENARIO', 35, 54, 53, gold, 'left');
    note(c, StageMenu.description(App.stageRule), 38, 92, 20, cream, 'left');
    this.boxes.forEach(([x, y, w, h], i) => {
      const on = i === this.cursor,
        choice = this.choices[i];
      const title =
        choice === -1 ? 'Del personaggio' : choice === -2 ? 'Casuale' : StageMenu.name(choice);
      rect(c, x, y, w, h, on ? gold : ink, 5, on ? 6 : 3, on ? gold : ink);
      StageMenu.preview(c, choice === -1 ? this.actor : choice, x + 5, y + 9, 158, 89);
      const words = title.toUpperCase().split(' ');
      const lines = words.length > 1 ? [words.shift(), words.join(' ')] : words;
      lines.forEach((s, j) => {
        const cy = y + h / 2 + (j - (lines.length - 1) / 2) * 26;
        label(c, s, x + 226, cy, 22, on ? ink : cream, 'center', 112);
      });
    });
    btn(c, 'INDIETRO', backBox, hit(...backBox), 24);
    note(
      c,
      'Scegli con ' + Tasti.move() + ' e conferma con Invio oppure tocca una miniatura.',
      298,
      644,
      21,
      cream,
      'left',
      928,
    );
  }
}
const stageBox = [37, 445, 400, 91];
class SelectScene {
  constructor() {
    this.t = 0;
    this.second = false;
    this.index = App.p1;
    this.changed = 0;
    App.stages = [-1, -1];
    this.gallery = null;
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
    if (Entrate.ritardo(COLLEGHI[i])) {
      this.index = i;
      this.late = true;
      return;
    }
    this.confirmChoice(i);
  }
  confirmChoice(i) {
    this.late = false;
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
    if (this.late) {
      if (press('back')) {
        this.late = false;
        return;
      }
      if (this.t - this.changed >= 100 || press('confirm') || mouse.click)
        this.confirmChoice(this.index);
      return;
    }
    if (this.gallery) return this.gallery.update(this);
    if (
      StageMenu.canPick(App.stageRule, +this.second) &&
      (press('ult') || (mouse.click && hit(...stageBox)))
    ) {
      this.gallery = new StageGallery(App.stages[+this.second], this.index);
      Snd.sfx('select');
      return;
    }
    if (press('back') || (mouse.click && hit(...backBox))) return this.back();

    const old = this.index;
    let pos = percorsoCarte.indexOf(old);
    if (press('up') || press('down')) {
      const other = pos < cardCols ? pos + cardCols : pos - cardCols;
      if (pos < COLLEGHI.length && other < COLLEGHI.length) pos = other;
    }
    this.index = percorsoCarte[(pos + cards.length + press('right') - press('left')) % cards.length];
    for (let i = 0; i < cards.length; i++)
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
    if (this.gallery) return this.gallery.draw(c);
    bg(c);
    label(c, this.second ? 'SCEGLI CHI SFIDARE' : 'SCEGLI IL COLLEGA', 36, 63, 59, gold, 'left', 516);
    slash(c, 550, 36, 266, 52, cream);
    label(c, this.who, 684, 63, 31, ink);
    const actor = COLLEGHI[this.index];
    const age = this.t - this.changed;
    note(
      c,
      this.late
        ? 'In attesa di Lescio…'
        : actor
          ? '«' + actor.lines.pick + '»'
          : 'Risorse umane ha già lanciato i dadi.',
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
        a ? (on ? gold : grad(c, y, h, '#fff', '#b7b7b7')) : '#242424',
        6,
        on ? 6 : 3,
        on ? gold : locked ? cyan : ink,
      );
      c.save();
      c.beginPath();
      c.rect(x + 1, y + 1, w - 2, h - 29);
      c.clip();
      if (a) avatar(c, a, x + w / 2, y + 58, 35, false, on ? 'attack' : 'normal');
      else {
        for (const dir of [-1, 1]) label(c, '?', x + w / 2, y + 129 + dir * 83, 39, '#ffffff35');
        label(c, '?', x + w / 2, y + 129, 100, on ? cream : gold);
      }
      c.restore();
      rect(c, x + 2, y + h - 30, w - 4, 28, on ? gold : ink, 2);
      label(c, a ? a.short : 'CASUALE', x + w / 2, y + h - 15, 18, on ? ink : cream, 'center', w - 10);
      if (locked) {
        rect(c, x - 4, y - 8, 43, 26, cyan, 4, 2);
        label(c, 'G1', x + 18, y + 6, 19, ink);
      }
      c.restore();
    });
    const side = +this.second;
    const allowed = StageMenu.canPick(App.stageRule, side);
    const stage =
      App.stageRule === 'first' && side
        ? StageMenu.stage('first', 0, App.stages[0], App.p1)
        : StageMenu.stage(App.stageRule, side, App.stages[side], this.index);
    rect(c, ...stageBox, ink, 6, 3, allowed && hit(...stageBox) ? cream : allowed ? gold : '#676767');
    StageMenu.preview(c, stage, 42, 450, 143, 81);
    label(c, allowed ? 'CAMBIA SCENARIO' : 'SCENARIO IMPOSTATO', 201, 469, 19, gold, 'left', 194);
    if (allowed) {
      rect(c, 396, 456, 27, 24, gold, 4);
      label(c, Tasti.key('ult'), 409, 469, 19, ink, 'center', 24);
    }
    label(c, StageMenu.name(stage), 201, 505, 25, cream, 'left', 222);
    if (App.mode === 'cpu') {
      note(
        c,
        'DIFFICOLTÀ    /    ' + Tasti.key('special') + ' per cambiare',
        463,
        460,
        18,
        cream,
        'left',
        345,
      );
      diffBtns.forEach(([x, y, w, h], i) => {
        const on = i === App.diff;
        rect(c, x, y, w, h, on ? gold : cream, 5, 3, hit(x, y, w, h) ? gold : ink);
        label(c, AI_LV[i].name, x + w / 2, y + h / 2, 22, ink);
      });
    } else {
      note(c, 'G1    ' + Tasti.summary(0), 465, 469, 20, gold, 'left', 345);
      note(c, 'G2    ' + Tasti.summary(1), 465, 510, 20, cyan, 'left', 345);
    }
    if (this.second) {
      const chosen = COLLEGHI[App.p1];
      rect(c, 38, 558, 751, 39, ink, 6);
      label(c, 'G1   ' + chosen.short, 53, 578, 22, gold, 'left', 202);
      const firstStage = StageMenu.stage(App.stageRule, 0, App.stages[0], App.p1);
      note(c, 'Scenario G1   /   ' + StageMenu.name(firstStage), 270, 578, 18, cream, 'left', 505);
      avatar(c, chosen, 331, 638, 36, false, 'win');
    } else note(c, StageMenu.description(App.stageRule), 39, 572, 19, cream, 'left', 751);
    btn(c, 'INDIETRO', backBox, hit(...backBox), 24);
    btn(c, this.second ? 'INIZIA!   ↵' : 'CONFERMA   ↵', okBox, true);
    rect(c, 840, 26, 411, 667, '#191919', 10, 4, ink);
    const a = COLLEGHI[this.index];
    if (!a) {
      comicText(c, '?', 1045, 305, 200, gold);
      note(c, 'Ci pensa il reparto risorse umane.', 1045, 490, 20);
      return;
    }
    Entrate.draw(c, a, age, 842, 28, 407, 226, true, this.late);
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
        Tasti.key(i ? 'ult' : 'special', num) +
          '   /   ' +
          (i ? (a.raptorName ?? a.ultName) : a.specialName.toUpperCase()),
        863,
        y,
        23,
        col,
        'left',
        363,
      );
      wrap(c, i ? (a.raptorDesc ?? a.ultDesc) : a.specialDesc, 863, y + 25, 367, 15);
    }
    if (a.raptorName)
      note(
        c,
        Tasti.key('block', num) + ' + ' + Tasti.key('ult', num) + '   /   ' + a.ultName + '  ·  Muletto',
        863,
        667,
        17,
        gold,
        'left',
        363,
      );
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
      new FightScene(this.a, this.b, {
        mode: App.mode,
        diff: App.diff,
        autoBlock: App.autoBlock,
        stages: App.stages,
        stageRule: App.stageRule,
      }),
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
      if (App.stageRule && App.stages) {
        const side = App.stageRule === 'first' ? 0 : i;
        const stage = StageMenu.stage(App.stageRule, side, App.stages[side], side ? App.p2 : App.p1);
        slash(c, x - 178, 593, 356, 39, cream);
        label(
          c,
          'ROUND ' + (i + 1) + '   /   ' + StageMenu.name(stage).toUpperCase(),
          x,
          613,
          22,
          ink,
          'center',
          311,
        );
      }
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
