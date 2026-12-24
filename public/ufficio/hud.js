'use strict';
function drawStatus(c, f, g) {
  const y = Math.max(152, f.y - f.hurtH - 30);
  if (f.state === 'stun')
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + g.time * 0.12;
      starPath(c, f.x + 45 * Math.cos(a), y + 9 * Math.sin(a), 12);
      fs(c, gold, 2);
    }
  if (f.state === 'sleep')
    for (let i = 0; i < 3; i++) {
      let t = (i * 22 + g.time) % 66;
      comicText(c, 'Z', f.x + 20 * Math.sin(t * 0.05), y - t, 20 + t * 0.3, cyan);
    }
  if (f.stamp > 0) {
    c.save();
    c.translate(clamp(f.x, 99, 1180), f.y - 130);
    c.rotate(-0.27);
    rect(c, -92, -32, 184, 64, '#fff9e7e6', 5, 5, '#bf222f');
    label(c, f.seal, 0, 2, 41, '#bf222f');
    c.restore();
  }
}
function digit(c, n, x, y) {
  const seg = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'][
    n
  ];
  const box = [
    [4, 0, 21, 5],
    [25, 4, 5, 21],
    [25, 30, 5, 21],
    [4, 50, 21, 5],
    [0, 30, 5, 21],
    [0, 4, 5, 21],
    [4, 25, 21, 5],
  ];
  box.forEach(([u, v, w, h], i) =>
    rect(c, x + u, y + v, w, h, seg.includes('abcdefg'[i]) ? c.timerCol : '#393939', 2),
  );
}
function cup(c, x, y, on) {
  c.save();
  c.translate(x, y);
  const col = on ? gold : '#747474';
  disc(c, 11, -1, 6, col);
  disc(c, 11, -1, 3, ink);
  rect(c, -10, -9, 21, 17, col, 5);
  rect(c, -12, 10, 26, 3, col, 2);
  if (on) rect(c, -8, -7, 16, 3, '#873a14');
  c.restore();
}
function drawHUD(c, g) {
  const vs = g.mode === 'local',
    lan = g.mode === 'lan';
  for (const f of [g.f1, g.f2]) {
    const i = f.side,
      ch = f.ch,
      full = f.meter >= 100;
    c.save();
    if (i) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }
    slash(c, 18, 14, 556, 99, ink);
    rect(c, 24, 14, 102, 100, gold, 9, 5);
    c.save();
    c.beginPath();
    c.rect(25, 15, 99, 97);
    c.clip();
    avatar(c, ch, 74, 71, 38, false, f.state === 'hurt' ? 'hurt' : 'normal');
    c.restore();
    rect(c, 135, 51, 409, 27, '#452a1e');
    rect(c, 135, 51, (409 * f.hpRed) / g.maxHp, 27, cream);
    rect(c, 135, 51, (409 * f.hp) / g.maxHp, 27, f.hp > g.maxHp / 4 ? gold : red);
    rect(c, 135, 51, (409 * f.hp) / g.maxHp, 7, '#fff6');
    rect(c, 135, 87, 409, 16, '#414141');
    rect(
      c,
      135,
      87,
      (409 * f.meter) / 100,
      16,
      full ? (reduced || g.time % 24 < 13 ? gold : cream) : cyan,
    );
    for (const x of [271, 407]) rect(c, x, 84, 5, 22, ink);
    c.restore();
    const x = i ? 1145 : 135,
      a = i ? 'right' : 'left';
    label(
      c,
      (g.demo ? 'CPU' : i && !vs && !lan ? 'CPU' : lan && App.slot === i ? 'TU' : 'G' + (i + 1)) +
        '   ' +
        ch.name,
      x,
      34,
      26,
      cream,
      a,
      305,
    );
    label(c, '' + f.hp, i ? 755 : 525, 35, 23, gold, i ? 'left' : 'right');
    // Il testo resta leggibile anche quando la barra è piena solo a metà parola.
    const powerLabel = (color) =>
      label(c, full ? 'ULTIMATE!' : 'POTENZA', x + (i ? -7 : 7), 96, 15, color, a);
    powerLabel(cream);
    if (f.meter > 0) {
      c.save();
      c.beginPath();
      c.rect(x, 87, ((i ? -1 : 1) * 409 * f.meter) / 100, 16);
      c.clip();
      powerLabel(ink);
      c.restore();
    }
    if (f.comboShow > 0 && f.comboDisp >= 2) {
      let n = f.comboDisp,
        msg =
          n >= 12
            ? 'PROMOSSO!'
            : n >= 8
              ? 'AUMENTO DI STIPENDIO!'
              : n >= 5
                ? 'STRAORDINARIO!'
                : n >= 3
                  ? 'BUON LAVORO!'
                  : '';
      comicText(c, n + ' COLPI!', i ? 1140 : 140, 154, 43, gold);
      comicText(c, msg, i ? 1110 : 170, 198, 28, cream);
    }
  }
  rect(c, 577, 10, 126, 116, ink, 12, 4);
  c.timerCol = g.timer < 10 ? red : gold;
  digit(c, Math.floor(g.timer / 10), 606, 23);
  digit(c, g.timer % 10, 644, 23);
  if (g.target <= 2) {
    for (let i = 0; i < g.target; i++) {
      cup(c, 594 + i * 27, 102, i < g.f1.wins);
      cup(c, 683 - i * 27, 102, i < g.f2.wins);
    }
  } else {
    for (let i = 0; i < g.target; i++) {
      disc(c, 589 + i * 11, 103, 4.7, i < g.f1.wins ? gold : '#747474');
      disc(c, 691 - i * 11, 103, 4.7, i < g.f2.wins ? gold : '#747474');
    }
  }
  const f = [g.f1, g.f2].find((u) => u.state === 'ult');
  rect(c, 0, 662, W, 58, ink);
  if (g.phase === 'ko' || g.phase === 'roundEnd') {
    const jokes = [
      'Questo incontro poteva essere una mail.',
      COLLEGHI[1].lines.win,
      'Ci siamo persi gli ultimi 30 minuti. Puoi ripetere?',
      'Per la rivincita abbiamo preparato solo 299 slide.',
      'La call è finita. Sei ancora in condivisione.',
      'Il replay è già in copia al direttore.',
      'Ticket chiuso. Pavimento da riaprire.',
      'Il corriere è passato. Anche due volte.',
      'Conservare il KO per dieci anni.',
      'Il file finale si chiama finale_def_vero_8.',
      'Prova, prova… qualcuno è ancora in piedi?',
      'La seconda sberla era compresa nell’IVA.',
      'Prima di riaccenderlo, aspetta che si rialzi.',
      'Regia, stacca! Questo va nei fuori onda.',
    ];
    note(
      c,
      g.winner
        ? jokes[COLLEGHI.findIndex((x) => x.id === g.winner.ch.id)]
        : 'Pareggio. Serve un’altra riunione.',
      640,
      692,
      22,
      gold,
    );
  } else if (f) {
    label(c, f.raptor ? 'CONSEGNA VELOCIRAPTOR' : f.ch.ultName, 640, 692, 34, gold, 'center', 700);
    if (['lescio', 'schmid'].includes(f.ch.id)) {
      rect(c, 1003, 672, 261, 40, cream, 6);
      disc(c, 1028, 692, 8, red);
      note(c, 'Nuovo messaggio', 1048, 692, 18, ink, 'left');
    }
    const jump = Tasti.key('up', vs && f.side === 0);
    const hint = {
      salsa: f.raptor ? jump + '   SALTA IL RAPTOR!' : jump + '   SALTA IL MULETTO!',
      razzari: jump + '   SALTA ALL’IMPATTO!',
      schmid: 'MUOVITI!',
      cassano: 'ESCI DAL BUDGET!',
    }[f.ch.id];
    if (hint) label(c, hint, 36, 691, 23, cyan, 'left', 246);
  } else if (g.partyTV) {
    label(c, 'PGI ARCADE     •     PARTY MODE', 640, 692, 23, gold);
  } else if (g.demo) label(c, 'DEMO     •     PREMI INVIO PER TORNARE AL MENU', 640, 692, 26, gold);
  else if (vs) {
    note(c, 'G1   ' + Tasti.summary(0), 29, 692, 20, gold, 'left', 350);
    note(c, 'Pugno   /   Calcio   /   Speciale   /   Ultimate   /   Provoca', 640, 692, 17);
    note(c, 'G2   ' + Tasti.summary(1), 1250, 692, 20, cyan, 'right', 350);
  } else {
    const me = lan && App.slot ? g.f2 : g.f1;
    let x = 25;
    for (const [action, s, w] of [
      ['move', 'Muovi', 159],
      ['up', 'Salta', 130],
      ['block', 'Para', 125],
      ['punch', 'Pugno', 137],
      ['kick', 'Calcio', 131],
      ['special', me.cool ? 'Ricarica' : 'Speciale', 157],
      ['ult', 'Ultimate', 161],
      ['taunt', 'Provoca', 152],
      ['pause', 'Pausa', 120],
    ]) {
      const k =
        action === 'move'
          ? Tasti.key('left') + ' ' + Tasti.key('right')
          : action === 'pause'
            ? 'P'
            : Tasti.key(action);
      const n = k.length > 1 ? 51 : 31;
      rect(
        c,
        x,
        676,
        n,
        30,
        action === 'ult' && me.meter === 100
          ? gold
          : action === 'special' && me.cool
            ? '#898989'
            : cream,
        5,
      );
      note(c, k, x + n / 2, 692, 17, ink, 'center', n - 4);
      note(c, s, x + n + 8, 692, 17, action === 'ult' ? gold : cream, 'left', w - n - 14);
      x += w;
    }
  }
}
const pauseItems = ['RIPRENDI', 'RICOMINCIA', 'CAMBIA PERSONAGGI', 'MENU'],
  pauseBoxes = pauseItems.map((_, i) => [438, 251 + 77 * i, 404, 58]);
function pauseMenu(g) {
  if (press('pause')) {
    g.paused = false;
    return;
  }
  menu(
    g,
    pauseBoxes,
    (i) => {
      if (i === 0) g.paused = false;
      if (i === 1)
        App.set(
          new FightScene(g.f1.ch, g.f2.ch, {
            mode: g.mode,
            diff: g.diff,
            stageRule: App.stageRule,
            stages: App.stages,
          }),
        );
      if (i === 2) pickMode(g.mode);
      if (i === 3) goHome();
    },
    'pauseSel',
  );
}
function drawPause(c, g) {
  rect(c, 0, 0, W, H, '#101010cd');
  comicText(c, 'PAUSA CAFFÈ', 640, 156, 78, gold, { extrude: ink });
  pauseItems.forEach((s, i) => btn(c, s, pauseBoxes[i], i === g.pauseSel));
  note(c, 'La pausa è compresa nelle ore di lavoro.', 640, 616, 21);
}
class ResultScene {
  constructor(g) {
    this.g = g;
    this.sel = 0;
    this.t = 0;
    Snd.music('results');
    if (g.mode !== 'lan') Snd.say(g.winner.ch.lines.win, { actor: g.winner.ch });
    this.btns = [
      [127, 593, 300, 62],
      [459, 593, 367, 62],
      [856, 593, 300, 62],
    ];
  }
  update() {
    this.t++;
    if (press('back')) return goHome();
    if (this.t < 18) return;
    menu(this, this.btns, (i) => {
      if (i === 2) return goHome();

      if (i === 1) pickMode(App.mode);
      else App.set(new VsScene());
    });
  }
  draw(c) {
    bg(c);
    const g = this.g,
      f = g.winner,
      o = g.opponentOf(f);
    for (let j = 0; j < 68; j++)
      rect(
        c,
        (j * 137) % 1280,
        (j * 71 + (reduced ? 0 : this.t * 2)) % 720,
        6,
        12,
        [red, gold, cyan][j % 3],
      );
    comicText(c, 'VINCE ' + f.ch.name + '!', 640, 76, 71, gold, { extrude: ink });
    const medal = g.timed
      ? 'RIUNIONE FIUME'
      : !f.stats.blocks
        ? 'ZERO SBATTI'
        : f.stats.maxCombo >= 6
          ? 'FIRMATO E CHIUSO'
          : f.stats.dmg >= o.stats.dmg
            ? 'IMPIEGATO DEL MESE'
            : 'PAUSA TATTICA';
    slash(c, 370, 135, 540, 53, red);
    label(c, '★   ' + medal + '   ★', 640, 162, 28);
    figure(c, f.ch, 581, 543, 1.18, false, 'win');
    drawBubble(c, { x: 591, y: 298, hurtH: 0, bubble: { text: f.ch.lines.win, t: this.t } });
    c.save();
    c.translate(698, 525);
    c.rotate(Math.PI / 2);
    c.scale(-0.82, 0.82);
    drawBody(c, o.ch, basePose(), { expr: 'ko', time: this.t });
    c.restore();
    for (const a of [g.f1, g.f2]) {
      const x = a.side ? 895 : 46;
      rect(c, x, 238, 340, 284, ink, 12, 4, a === f ? gold : '#717171');
      label(c, a.ch.short, x + 20, 274, 31, a === f ? gold : cream, 'left', 244);
      label(c, a.wins, x + 309, 274, 34, cream);
      const stats = a.stats;
      ['Danni inflitti', 'Combo massima', 'Ultimate', 'Parate', 'Punti'].forEach((s, i) => {
        const y = 324 + i * 41;
        note(c, s, x + 20, y, 20, cream, 'left');
        label(
          c,
          [stats.dmg, stats.maxCombo, stats.ults, stats.blocks, a.score][i],
          x + 317,
          y,
          24,
          cyan,
          'right',
        );
      });
    }
    ['RIVINCITA', 'CAMBIA PERSONAGGI', 'MENU'].forEach((s, i) =>
      btn(c, s, this.btns[i], i === this.sel),
    );
    note(c, 'Il verbale verrà inviato a tutti. Anche a chi era in ferie.', 640, 694, 17);
  }
}
