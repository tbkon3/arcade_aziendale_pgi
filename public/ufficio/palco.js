'use strict';
// Quattro inserti disegnati in coordinate locali. Il chiamante sceglie inquadratura e scala.
const Palco = (() => {
  const black = '#101016',
    white = '#fff',
    orange = '#f97316',
    cyan = '#52f6ff',
    pink = '#ff438c';
  const sin = Math.sin,
    cos = Math.cos;
  const metal = (c, y, h) => lacquer(c, 0, y, 0, y + h, '#fcfeff', '#939bad', '#393e51', '#e3efff');
  function box(c, x, y, w, h, fill, r = 3, stroke = 0) {
    rr(c, x, y, w, h, r);
    fs(c, fill, stroke);
  }
  function disk(c, x, y, r, fill, stroke = 0) {
    circ(c, x, y, r);
    fs(c, fill, stroke);
  }
  function text(c, s, x, y, n, color, max) {
    c.save();
    c.translate(x, y);
    const m = c.getTransform();
    if (m.a * m.d < m.b * m.c) c.scale(-1, 1);
    c.font = n + 'px ' + FONT;
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(s, 0, 0, max);
    c.restore();
  }
  function insert(draw) {
    return (c, x, y, t) => {
      c.save();
      c.translate(x, y);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      draw(c, Movimento.calm ? 42 : t, t);
      c.restore();
    };
  }
  function pulse(t) {
    return Math.max(0, cos((t * TAU) / 15)) ** 3;
  }

  // Telecronista in abito da sera. La manica segue il gomito e lascia spazio al polsino.
  function sleeve(c, side, cheer) {
    c.save();
    c.scale(side, 1);
    c.translate(48, 22);
    c.rotate(-0.2 - cheer * 0.68);
    tile(
      c,
      'M-23 16 Q-22 -15 5 -19 C37 -27 54 29 47 43 Q36 67 5 54Z',
      lacquer(c, 0, -15, 27, 48, '#68758c', '#273044', '#0c0f1f'),
      black,
      4,
    );
    pen(c, 'M5 -14 Q24 -14 33 8', '#acbfd8', 2);
    c.translate(35, 31);
    c.rotate(0.52 + cheer * 0.44);
    tile(
      c,
      'M-22 8 Q-31 -5 -18 -46 L14 -46 Q33 -8 19 10 Q-1 27 -22 8Z',
      lacquer(c, -23, 0, 20, 0, '#1a1b2b', '#434e67', '#111321'),
      black,
      3.8,
    );
    box(c, -16, -53, 31, 12, white, 3, 2.4);
    disk(c, 8, -47, 3, orange, 1.3);
    for (let i = 0; i < 3; i++) disk(c, 13, -34 + i * 7, 2.2, metal(c, -35, 19));
    c.translate(0, -66);
    c.rotate(-0.28);
    tile(
      c,
      'M-19 6 Q-21 -12 -15 -15 Q-9 -18 -5 -14 Q0 -20 7 -15 Q17 -18 19 -8 Q23 5 12 16 L-8 15Z',
      lacquer(c, 0, -15, 0, 15, '#fff0c8', '#f1b58a', '#b06143'),
      black,
      3.6,
    );
    tile(c, 'M-17 11 C-34 -6 -16 -18 -5 -7 Q3 -1 -4 5 L-10 3Z', '#f3ba95', black, 2.4);
    pen(c, 'M6 -13 L8 -5 M-4 -14 L-3 -10', '#803625', 2);
    c.restore();
  }

  const caster = insert((c, t, tick) => {
    c.translate(0, -365);
    const finish = tick >= 99;
    const excitement = finish ? 1 : 0.46;
    const leap = excitement * Math.max(0, sin(t * 0.28));
    box(c, -158, -97, 316, 194, black, 13, 4);
    box(c, -154, -93, 308, 186, orange, 10);
    rr(c, -150, -89, 300, 178, 7);
    c.save();
    c.clip();
    c.fillStyle = lamp(c, 0, 44, 198, '#ffb451', '#b52f10', '#2b1f39', '#101018');
    c.fillRect(-150, -89, 300, 178);
    for (let i = 0; i < 20; i++) {
      c.save();
      c.translate(0, 45);
      c.rotate((i * TAU) / 20 + t * 0.007);
      tile(c, 'M0 0 L214 -10 L220 8Z', '#ffffff13');
      c.restore();
    }
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      for (let j = 0; j < 4; j++) {
        const h = 12 + 21 * Math.abs(sin(j * 2 + t * 0.26));
        box(c, 104 + j * 11, 66 - h, 8, h, j % 2 ? '#f27c37' : cyan);
      }
      pen(c, 'M70 -85 H115 L151 -49 M85 -78 H112 L150 -40', '#ffcc7b72', 2);
      c.restore();
    }
    c.save();
    c.translate(0, -6 * leap);
    for (const side of [-1, 1]) sleeve(c, side, excitement * (0.64 + 0.35 * sin(t * 0.24 + side)));
    tile(
      c,
      'M-55 94 L-75 50 Q-92 13 -56 6 L-17 -5 H17 L54 6 Q93 15 71 53 L52 94Z',
      lacquer(c, -69, 0, 69, 0, '#192037', '#444a61', '#12172a', '#424c64', '#141b31'),
      black,
      4,
    );
    tile(c, 'M-34 0 L-3 74 L32 0Z', white, black, 2);
    tile(
      c,
      'M-36 4 L-57 16 L-44 22 L-55 30 L-10 76Z M36 4 L57 16 L44 22 L55 30 L10 76Z',
      lacquer(c, 0, 5, 0, 68, '#9198ab', '#2b3850', '#181928'),
      black,
      2.2,
    );
    tile(c, 'M-8 18 L-2 28 L-8 46 L-1 68 L8 46 L4 28 L10 18Z', orange, black, 2);
    tile(c, 'M38 43 L46 33 L49 39 L55 35 L61 43Z', white, black, 1.5);
    pen(c, 'M34 46 H60', '#121421', 3);
    c.translate(0, -31);
    c.rotate(0.09 * sin(t * 0.25));
    const host = COLLEGHI.find((a) => a.id === 'cianciosi');
    drawPortraitHead(
      c,
      host,
      0,
      0,
      45 / host.look.headR,
      false,
      sin(t * 0.38) > 0.4 ? 'attack' : 'win',
      t,
    );
    pen(c, 'M-48 5 C-55 -70 43 -71 47 2', black, 11);
    pen(c, 'M-48 2 C-55 -69 43 -70 47 -1', orange, 4);
    for (const side of [-1, 1]) {
      box(c, side * 46 - 9, -10, 18, 33, '#444955', 7, 3);
      box(c, side * 46 - 6, -6, 12, 23, black, 5);
      box(c, side * 46 - 2, -3, 4, 16, cyan, 2);
    }
    pen(c, 'M-48 10 Q-49 37 -9 33', black, 6);
    pen(c, 'M-48 10 Q-49 36 -9 32', '#9298aa', 2);
    box(c, -17, 27, 19, 10, '#414858', 6, 2.5);
    c.restore();
    if (finish)
      for (let j = 0; j < 23; j++) {
        const n = (t + j * 29) % 44;
        const x = (j % 2 ? -1 : 1) * (75 + ((j * 33) % 68));
        starPath(c, x, -86 + n * 3.8, 4 + (j % 4), 0.43, 5, n * 0.13);
        fs(c, [orange, cyan, white][j % 3], 1);
      }
    box(c, -145, -83, 67, 24, black, 3);
    disk(c, -133, -71, 5, '#ff3e37');
    text(c, 'LIVE', -108, -70, 17, white, 37);
    box(c, 87, -83, 58, 24, black, 3);
    text(c, 'PGI TV', 116, -70, 16, cyan, 48);
    tile(c, 'M-150 51 H150 V98 H-150Z', black);
    tile(c, 'M-150 51 H-67 L-80 89 H-150Z', orange);
    text(c, 'CIANCIO', -114, 71, 20, black, 62);
    text(
      c,
      finish ? 'APPLAUSI AL CAMPIONE!' : tick < 51 ? 'IO LO AVEVO DETTO!' : 'CHE GIOCATA!',
      35,
      71,
      24,
      white,
      203,
    );
    c.restore();
  });

  // Larsen. La pressione dei coni fa saltare anche il tasto MUTE.
  function cone(c, y, r, p) {
    disk(c, 0, y, r, metal(c, y - r, r * 2), 3);
    disk(c, 0, y, r - 4, '#101117', 1);
    const d = (r - 9) * (1 + p * 0.11);
    disk(c, 0, y, d, orange);
    disk(c, 0, y, d - 3, lamp(c, 0, y + 3, d, '#191a26', '#565770', '#080910', '#292a3c'), 2);
    disk(
      c,
      0,
      y,
      d * 0.49,
      lamp(c, -d * 0.13, y - d * 0.18, d * 0.7, '#8e98b5', '#292b45', '#050610'),
      1.8,
    );
    c.beginPath();
    c.arc(0, y, d * 0.77, Math.PI * 1.12, Math.PI * 1.69);
    c.strokeStyle = '#c2d8e566';
    c.lineWidth = 2;
    c.stroke();
  }
  function debris(c, kind) {
    if (kind === 0) {
      tile(c, 'M-24 13 L-19 -13 H18 L24 13Z', '#717789', black, 3);
      box(c, -24, -17, 48, 25, white, 4, 3);
      text(c, 'MUTE', 0, -4, 16, black, 38);
      pen(c, 'M-18 6 L18 -14', orange, 3);
    } else if (kind === 1) {
      tile(
        c,
        'M-21 -10 Q-15 -4 -6 -3 C-10 -25 17 -31 17 -12 L13 -5 Q25 16 -1 13 Q-23 13 -21 -10Z',
        '#ffcc27',
        black,
        3,
      );
      disk(c, 9, -14, 2.4, black);
      tile(c, 'M14 -10 L25 -10 Q21 -4 13 -5Z', orange, black, 2);
      pen(c, 'M-14 -1 Q-10 10 -1 5', '#e99411', 2.4);
    } else if (kind === 2) {
      pen(c, 'M10 -7 Q33 -8 12 10', black, 8);
      pen(c, 'M10 -7 Q33 -8 12 10', white, 3);
      tile(c, 'M-16 -12 H13 L11 8 Q0 18 -13 8Z', white, black, 3);
      disk(c, -1, 0, 6, orange);
      for (let i = 0; i < 3; i++) disk(c, i * 9 - 10, -22 - i * 4, 4 - i * 0.5, '#61341d', 1.8);
    } else {
      pen(c, 'M-8 9 V-13 L13 -18 V5', black, 9);
      pen(c, 'M-8 9 V-13 L13 -18 V5', cyan, 4);
      disk(c, -13, 9, 7, cyan, 2.6);
      disk(c, 9, 5, 7, cyan, 2.6);
    }
  }
  const larsen = insert((c, t) => {
    const beat = pulse(t);
    const blast = 1 + beat * 0.06;
    for (let i = 0; i < 4; i++) {
      const u = (t / 46 + i * 0.25) % 1;
      c.save();
      c.globalAlpha *= 0.85 * (1 - u);
      c.translate(5, -128);
      c.scale(1, 0.93);
      c.beginPath();
      c.arc(0, 0, 80 + u * 345, -0.8, 0.72);
      c.strokeStyle = black;
      c.lineWidth = 12 - 6 * u;
      c.stroke();
      c.strokeStyle = i % 2 ? cyan : orange;
      c.lineWidth = 8 - 5 * u;
      c.stroke();
      c.restore();
    }
    for (let i = 0; i < 7; i++) {
      const u = (t / 59 + i / 7) % 1;
      c.save();
      c.globalAlpha *= Math.min(1, 5 * (1 - u));
      c.translate(-72 + u * (225 + (i % 3) * 84), -226 - 114 * Math.sin(Math.PI * u) - (i % 3) * 31);
      c.rotate((i % 2 ? 1 : -1) * u * TAU * (i % 4 ? 1 : 0.2));
      debris(c, i % 4);
      c.restore();
    }
    c.scale(blast, 1);
    c.rotate(0.018 * sin(t * 0.4));
    tile(c, 'M-65 -268 L-82 -252 V-14 L-65 0Z', '#3c4259', black, 4);
    box(c, -67, -269, 134, 268, metal(c, -269, 268), 9, 4);
    box(c, -62, -264, 124, 258, '#22232e', 6, 3);
    for (const x of [-55, 55]) for (const y of [-257, -149, -126, -14]) disk(c, x, y, 2.5, '#a8b8cf', 1);
    for (let j = 0; j < 8; j++) {
      const x = -43 + j * 12;
      box(c, x, -258, 7, 9, j < 5 + beat * 3 ? (j > 5 ? orange : cyan) : '#383947', 1);
    }
    cone(c, -197, 47, pulse(t - 2));
    cone(c, -77, 58, beat);
    box(c, -58, -145, 116, 7, black, 1);
    text(c, '11', 0, -76, 22, white, 30);
    box(c, -22, -209, 44, 23, '#141521', 5);
    text(c, 'MAX', 0, -196, 17, orange, 38);
  });

  // DJ Oliva. Due piatti a velocità diverse, sequencer, fader e olive in pista.
  function deck(c, x, t, col) {
    c.save();
    c.translate(x, -64);
    c.scale(1, 0.46);
    disk(c, 0, 4, 43, metal(c, -43, 86), 2);
    disk(c, 0, 0, 42, col, 1);
    disk(c, 0, 0, 39, '#141422', 1);
    for (const r of [17, 22, 27, 32, 36]) {
      circ(c, 0, 0, r);
      c.strokeStyle = '#535468';
      c.lineWidth = 1.5;
      c.stroke();
    }
    tile(c, 'M-33 -13 L-25 -27 L23 27 L8 36Z', '#fffffc36');
    c.save();
    c.rotate(0.115 * t + 0.8 * sin(t * 0.4));
    for (let i = 0; i < 16; i++) {
      c.rotate(TAU / 16);
      disk(c, 0, -40, 1.3, white);
    }
    disk(c, 0, 0, 16, col, 2);
    disk(c, 0, 0, 4, white, 1.2);
    pen(c, 'M0 -7 V-14', black, 3);
    c.restore();
    const dir = Math.sign(x);
    c.scale(dir, 1);
    disk(c, 38, -36, 8, metal(c, -43, 12), 2);
    c.rotate(0.06 * sin(t * 0.28));
    pen(c, 'M38 -36 L31 -2 L16 14', black, 8);
    pen(c, 'M38 -36 L31 -2 L16 14', '#f7f6f7', 4);
    box(c, 11, 8, 13, 10, col, 2, 2);
    c.restore();
    for (let i = 0; i < 6; i++)
      box(c, x - 41 + i * 14, -41, 11, 5, i === Math.floor(t / 5) % 6 ? white : col, 1, 1);
  }
  function olive(c, x, y, beat) {
    c.save();
    c.translate(x, y);
    c.rotate(0.23 * beat);
    c.scale(1 + beat * 0.1, 1 - beat * 0.1);
    pen(c, 'M0 10 V15 M-12 0 L-19 -5 M12 0 L19 -5', black, 3);
    disk(c, 0, 0, 14, lamp(c, -5, -9, 21, '#d7f966', '#78951f', '#38471d'), 2.6);
    disk(c, 2, -10, 5, '#fa5631', 1.8);
    box(c, -13, -5, 26, 3, black, 1);
    for (const sx of [-6, 6]) {
      box(c, sx - 5, -4, 10, 7, black, 2);
      disk(c, sx - 1, -2, 1.6, white);
    }
    pen(c, 'M-3 6 Q0 10 5 5', white, 2);
    c.restore();
  }
  const dj = insert((c, t, tick) => {
    const beat = pulse(t);
    const drop = Math.max(0, Math.sin((Math.PI * (t - 132)) / 32)) * (t >= 132 && t < 164 ? 1 : 0);
    for (const s of [-1, 1]) {
      box(c, s * 124 - 12, -39, 24, 44, '#1b1b25', 4, 3);
      box(c, s * 124 - 19, -4, 38, 10, metal(c, -4, 10), 3, 3);
    }
    box(c, -160, -35, 320, 29, metal(c, -35, 29), 4, 3);
    box(c, -153, -32, 306, 23, '#14121e', 3, 2);
    for (const side of [-1, 1])
      for (let j = 0; j < 15; j++) {
        const amp = Math.floor(2 + (2 + beat) * Math.abs(sin(t * 0.26 + j * 0.53)));
        for (let i = 0; i < amp; i++)
          box(c, side * (49 + j * 6), -15 - i * 3.2, 4, 2.4, i > 2 ? orange : cyan, 0);
      }
    text(c, tick < 128 ? 'DJ OLIVA' : 'EVO MIX', 0, -19, 18, white, 78);
    tile(
      c,
      'M-160 -35 L-134 -93 H134 L160 -35Z',
      lacquer(c, 0, -93, 0, -35, '#697186', '#2b3044', '#151726'),
      black,
      3,
    );
    pen(c, 'M-153 -38 L-130 -89 H130 L153 -38', '#cad3de', 1.7);
    deck(c, -94, t, orange);
    deck(c, 94, t * 1.07, cyan);
    box(c, -39, -89, 78, 50, '#171926', 4, 1.5);
    for (let j = 0; j < 5; j++) {
      const x = -29 + 14 * j;
      const col = [cyan, pink, orange, cyan, white][j];
      for (let i = 0; i < 2; i++) {
        disk(c, x, -86 + i * 10, 4.2, metal(c, -90 + i * 10, 8), 1.2);
        disk(c, x, -87 + i * 10, 2.3, col);
      }
      box(c, x - 1, -70, 3, 15, '#070917', 1);
      box(c, x - 5, -64 + 5 * sin(j + t * 0.23), 10, 5, white, 1, 1);
    }
    box(c, -30, -49, 60, 4, black, 1);
    box(c, -6 + 20 * sin(t * 0.15), -51, 12, 8, metal(c, -51, 8), 1, 1);
    for (const side of [-1, 1]) {
      const p = Math.abs(sin(t * 0.22 + side * 0.6));
      olive(c, side * (106 + side * 7), -95 - p * 15 - drop * (58 + side * 12), side * (2 * p - 1));
    }
  });

  // La pedana segue i nove colpi. Le frecce salgono ai lati delle spalle.
  // Miniatura della videochiamata, sempre dritta anche per il giocatore a destra.
  function minuto(c, x, y, age, target, scale = 1) {
    const calm = Movimento.calm,
      t = calm ? 71 : age,
      progress = clamp((t - 8) / 70, 0, 1);
    const minutes = 540 + Math.round(899 * progress);
    const time =
      String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
    c.save();
    c.translate(x, y);
    const m = c.getTransform();
    if (m.a * m.d < m.b * m.c) c.scale(-1, 1);
    const anim = calm ? 1 : easeOutBack(Math.min(1, (t + 2) / 12)) * clamp((108 - t) / 15, 0, 1);
    c.scale(scale * anim, scale * anim);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    // Il calendario perde una pagina a ogni colpo.
    for (let i = 0; i < 8; i++) {
      const u = (t - i * 9) / 32;
      if (u <= 0 || u >= 1 || calm) continue;
      c.save();
      const side = i % 2 ? -1 : 1;
      c.translate(side * (137 + 113 * u), -38 - 66 * sin(u * Math.PI) + 75 * u);
      c.rotate(side * u * 3);
      box(c, -25, -28, 50, 56, white, 4, 3);
      box(c, -24, -27, 48, 13, '#fa5345', 3);
      text(c, String(i + 9) + ':00', 0, 5, 16, black, 44);
      c.restore();
    }
    box(c, -200, -104, 400, 225, '#1c1729', 20, 6);
    box(c, -198, -107, 396, 219, '#fcf8f2', 17, 5);
    box(c, -192, -101, 384, 44, '#292744', 12);
    disk(c, -167, -79, 7, t % 28 < 20 || calm ? '#fe594c' : white);
    text(
      c,
      target
        ? voceSuper(
            COLLEGHI.find((v) => v.id === 'mutinelli'),
            target,
          ).toUpperCase()
        : 'NESSUNA RISPOSTA',
      7,
      -78,
      26,
      white,
      306,
    );
    // Finestra video e barba bianca che cresce durante le ore di attesa.
    box(c, -187, -50, 182, 151, '#91c7de', 10, 3);
    c.save();
    c.beginPath();
    c.roundRect(-185, -48, 178, 147, 8);
    c.clip();
    for (let j = 0; j < 4; j++) box(c, -181 + j * 48, -48, 28, 149, '#ffffff25');
    if (target) {
      const size = 51 / target.look.headR;
      const bob = calm ? 0 : 3 * sin(t * 0.31);
      disk(c, -96, 118, 66, target.look.body, 4);
      drawPortraitHead(c, target, -96, 9 + bob, size, false, t < 23 ? 'normal' : 'hurt', t);
      if (progress > 0.2) {
        c.save();
        c.translate(-96, 34 + bob);
        c.scale(1, clamp((progress - 0.2) * 1.6, 0.02, 1.22));
        c.beginPath();
        c.moveTo(-44, -6);
        c.quadraticCurveTo(-55, 18, -32, 37);
        c.lineTo(-34, 29);
        c.quadraticCurveTo(-23, 56, 1, 59);
        c.lineTo(1, 51);
        c.quadraticCurveTo(22, 51, 33, 27);
        c.lineTo(35, 35);
        c.quadraticCurveTo(53, 12, 43, -6);
        c.quadraticCurveTo(0, 27, -44, -6);
        c.closePath();
        fs(c, '#e1e6f4', 3);
        for (const d of [-1, 1]) {
          c.beginPath();
          c.moveTo(0, 5);
          c.quadraticCurveTo(d * 15, -8, d * 33, 12);
          c.quadraticCurveTo(d * 12, 18, 0, 9);
          fs(c, white, 2);
          c.beginPath();
          c.moveTo(d * 18, 23);
          c.quadraticCurveTo(d * 19, 30, d * 9, 38);
          c.strokeStyle = '#a1adc4';
          c.lineWidth = 3;
          c.stroke();
        }
        c.restore();
      }
    } else {
      text(c, '?', -96, 14, 100, white, 98);
    }
    c.restore();
    // Sveglia analogica, lancette sincronizzate con il display.
    c.save();
    c.translate(95, 4);
    c.rotate(calm ? 0 : 0.095 * sin(t * 0.93));
    for (const d of [-1, 1]) {
      disk(c, 32 * d, -29, 13, orange, 3);
      box(c, 24 * d - 4, 29, 8, 15, black, 3);
    }
    disk(c, 0, 0, 42, orange, 4);
    disk(c, 0, 0, 36, white, 2);
    for (let i = 0; i < 12; i++) disk(c, 30 * sin((i * TAU) / 12), 30 * cos((i * TAU) / 12), 2, black);
    for (const [a, r] of [
      [(minutes * TAU) / 60, 26],
      [(minutes * TAU) / 720, 17],
    ]) {
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(r * sin(a), -r * cos(a));
      c.lineWidth = 4;
      c.strokeStyle = black;
      c.stroke();
    }
    disk(c, 0, 0, 4, '#de3124');
    c.restore();
    box(c, 6, 51, 181, 50, black, 8);
    text(c, time, 97, 77, 43, progress === 1 ? '#ff7850' : '#ffce61', 152);
    const notices = ['AL VOLO', 'TI GIRO UN FILE', 'MI SENTI?', 'ULTIMA COSA…', 'ANCORA UNA!'];
    for (let j = 0; j < 2; j++) {
      const step = Math.floor(t / 15) - j;
      if (step < 1 || t > 84) continue;
      const dir = j ? 1 : -1;
      c.save();
      c.translate(dir * (206 - (calm ? 0 : 18 * Math.exp(-(t % 15) / 3))), j ? 12 : 85);
      c.rotate(dir * 0.13);
      box(c, -80, -19, 160, 38, j ? '#fde561' : '#ff812e', 7, 3);
      text(c, notices[(step - 1) % 5], 0, 1, 20, black, 146);
      c.restore();
    }
    if (t >= 81) {
      c.rotate(-0.07);
      box(c, -119, 72, 238, 51, '#d63338', 10, 4);
      text(c, target ? 'TEMPO SCADUTO!' : 'HA RIATTACCATO!', 0, 98, 27, white, 210);
    }
    c.restore();
  }
  return { caster, larsen, dj, minuto };
})();
