'use strict';
// Campi di gara. I fondali non leggono né modificano la simulazione.
// Ogni scena disegna una volta l'architettura e restituisce il suo strato animato.
const Fondali = (() => {
  const names = Object.freeze([
    'Centrale del tennis',
    'Caveau dei risparmi',
    'Call senza fine',
    'Colosseo delle slide',
    'Ufficio del minutino',
    'Arena degli esport',
    'Missione in orario',
    'Deposito dei dolci',
    'Archivio F24',
    'Expo delle vette',
    'Check del suono',
    'Luna park dei conti',
    'Discoteca IT',
    'Regia in onda',
  ]);
  const black = '#171a27',
    orange = '#f97316',
    white = '#fff9f0',
    yellow = '#ffd25b',
    mint = '#5de0cb',
    rose = '#ff5974',
    tau = 2 * Math.PI;
  const { sin, cos, abs, max, min, floor, PI } = Math;
  const frameCache = new WeakMap(),
    miniatures = new Map();

  function canvas(w, h) {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    return el;
  }
  function grad(c, y0, y1, ...colors) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function paint(c, fill, border, edge = black) {
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (border) {
      c.strokeStyle = edge;
      c.lineWidth = border;
      c.stroke();
    }
  }
  function box(c, x, y, w, h, fill, r = 0, border = 0, edge) {
    if (!r && !border) {
      c.fillStyle = fill;
      c.fillRect(x, y, w, h);
      return;
    }
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    paint(c, fill, border, edge);
  }
  function line(c, x, y, u, v, col, w = 2) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    paint(c, null, w, col);
  }
  function dot(c, x, y, r, fill, border = 0, ry = r, edge) {
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, tau);
    paint(c, fill, border, edge);
  }
  function poly(c, fill, ...xy) {
    c.beginPath();
    for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    c.closePath();
    paint(c, fill);
  }
  function path(c, d, fill, edge, width = 2) {
    const p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke(p);
    }
  }
  function at(c, x, y, sc, a, draw) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(sc, sc);
    draw();
    c.restore();
  }
  function type(c, s, x, y, n, col = white, w = 1100) {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = n + 'px Impact, "Arial Black", sans-serif';
    c.fillStyle = col;
    c.fillText(s, x, y, w);
  }
  function strip(c, s, x, y, w, col = orange, fg = black, n = 23) {
    box(c, x - w / 2, y - n * 0.78, w, n * 1.56, col, 6, 3);
    type(c, s, x, y + 1, n, fg, w - 14);
  }
  function glow(c, x, y, r, rgb) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgb + '95');
    g.addColorStop(1, rgb + '00');
    box(c, x - r, y - r, r * 2, r * 2, g);
  }
  function star(c, x, y, r, col = white) {
    poly(
      c,
      col,
      x,
      y - r,
      x + 0.19 * r,
      y - 0.16 * r,
      x + 0.8 * r,
      y,
      x + 0.19 * r,
      y + 0.16 * r,
      x,
      y + r,
      x - 0.19 * r,
      y + 0.16 * r,
      x - 0.8 * r,
      y,
      x - 0.19 * r,
      y - 0.16 * r,
    );
  }
  function floorTiles(c, far, near, accent, grid = true) {
    box(c, 0, 522, 1280, 198, grad(c, 522, 710, far, near));
    box(c, 0, 508, 1280, 16, black);
    box(c, 0, 511, 1280, 5, accent);
    if (grid) {
      for (let x = -100; x < 1520; x += 140) line(c, x, 525, 640 + (x - 640) * 1.8, 720, '#11192f29');
      for (const y of [546, 579, 628, 698]) line(c, 0, y, 1280, y, '#11192f27');
    }
    poly(c, '#ffffff14', 200, 525, 770, 525, 450, 720, 0, 720);
    poly(c, '#ffffff0d', 835, 525, 958, 525, 642, 720, 515, 720);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = 640 + s * (487 + j * 40);
        poly(c, '#ffffff33', x, 648, x + 27 * s, 648, x + 60 * s, 678, x + 33 * s, 678);
      }
    }
  }
  function city(c, top, bottom, shades) {
    box(c, 0, 0, 1280, 520, grad(c, 0, 455, top, bottom));
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 21; j++) {
        const x = j * 70 - 50 + i * 15,
          y = 226 + i * 57 + ((j * 91 + i * 23) % 100);
        box(c, x, y, 66, 520 - y, shades[i]);
        box(c, x + 49, y, 17, 520 - y, '#0d12341e');
        if (j % 3 === 0) {
          box(c, x + 8, y - 10, 32, 12, shades[i]);
          line(c, x + 12, y, x + 12, y - 34, shades[i], 3);
        }
        for (let r = y + 10; r < 489; r += 23)
          for (let k = 0; k < 4; k++)
            box(c, x + 6 + k * 11, r, 7, 10, (r + k) % 8 < 2 ? '#ffebbc94' : '#ffffff21');
      }
  }
  function truss(c, y, col = black) {
    box(c, 0, y, 1280, 5, col);
    box(c, 0, y + 24, 1280, 5, col);
    for (let x = 0; x < 1280; x += 38) line(c, x, y + 3, x + 38, y + 26, col, 4);
    for (let x = 0; x < 1280; x += 76) line(c, x, y + 26, x + 38, y + 3, col, 4);
  }
  function lamps(c, x, y, a, sc = 1) {
    at(c, x, y, sc, a, () => {
      box(c, -52, -27, 104, 54, '#333e56', 8, 3);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++) dot(c, i * 24 - 36, j * 23 - 11, 9, white, 2);
      glow(c, 0, 0, 96, '#fffada');
    });
  }

  // Manteniamo le proporzioni dei colleghi, lasciando gli accessori da combattimento ai giocatori.
  function cast(exclude, seed) {
    const actors = COLLEGHI.filter((a) => !exclude.includes(a.id));
    if (!actors.length) actors.push(...COLLEGHI);
    // Il sorteggio usa un generatore separato dalla simulazione, uguale per giocatori e spettatori.
    let state = seed >>> 0;
    for (let i = actors.length - 1; i > 0; i--) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const j = floor((state / 4294967296) * (i + 1));
      [actors[i], actors[j]] = [actors[j], actors[i]];
    }
    return actors.map((a) => ({ ...a, drawFrontHand: null, drawBackHand: null }));
  }
  function extras(c, actors, t, cheer) {
    const get = (i) => actors[i % actors.length];
    return {
      head(i, x, y, r, mood = 'normal', flip = false) {
        const a = get(i);
        drawPortraitHead(c, a, x, y, r / a.look.headR, flip, mood, t);
      },
      actor(i, x, y, s = 0.62, pose = 'wave', dir = x > 640 ? -1 : 1, phase = t * 0.07 + i * 3) {
        const k = sin(phase),
          b = sin(phase * 0.5),
          stride = cos(phase);
        const p = {
          fa: [-0.34, -0.32],
          ba: [0.42, 0.51],
          fl: [0.31, -0.42],
          bl: [-0.32, -0.22],
          tilt: 0.06 * b,
          lean: 0.04 * k,
        };
        let mood = 'normal';
        if (cheer > 0.08) pose = 'party';
        switch (pose) {
          case 'wave':
            p.ba = [1.54 + 0.34 * b, 1.05 + 0.6 * k];
            p.fa = [-0.38, 0.45];
            break;
          case 'party':
            p.fa = [-2.03 + 0.22 * k, -0.6];
            p.ba = [2.04 - 0.23 * k, 0.64];
            p.lean = 0.14 * b;
            p.y = -max(0, k) * 14 - 32 * cheer;
            mood = 'win';
            break;
          case 'run':
            p.fa = [0.9 * k, 0.72];
            p.ba = [-0.9 * k, 0.72];
            p.fl = [0.94 * stride, -max(0, 0.92 * k)];
            p.bl = [-0.94 * stride, -max(0, -0.92 * k)];
            p.lean = 0.26;
            p.y = -8 * abs(k);
            mood = 'attack';
            break;
          case 'mix':
            p.fa = [1.2 + 0.22 * k, 0.65];
            p.ba = [0.92, 0.34 + 0.21 * b];
            p.tilt = k * 0.16;
            p.y = abs(k) * 5;
            p.lean = 0.16 + b * 0.07;
            break;
          case 'panic':
            p.fa = [-1.6 - 0.3 * k, -1.03];
            p.ba = [1.72 + 0.35 * k, 0.88];
            p.lean = -0.18;
            mood = 'hurt';
            break;
        }
        c.save();
        c.translate(x, y);
        c.scale(s * dir, s);
        drawBody(c, get(i), p, { time: t, expr: mood });
        c.restore();
      },
    };
  }

  function tennis(c) {
    city(c, '#599ddb', '#ffdfb6', ['#afc4ce', '#7293ae', '#4b6588']);
    dot(c, 911, 173, 68, '#fff5cd');
    for (let i = 0; i < 5; i++) {
      const x = 75 + i * 272,
        y = 181 + sin(i * 7) * 35;
      box(c, x, y, 145, 13, '#fff9f3c7', 12);
      dot(c, x + 49, y, 25, '#fff9f3c7', 0, 12);
    }
    for (const x of [156, 1124]) {
      line(c, x, 170, x, 510, black, 13);
      lamps(c, x, 180, x > 640 ? -0.13 : 0.13, 1.52);
    }
    box(c, 420, 122, 440, 116, black, 9, 3);
    type(c, 'TORNEO DELLE 8:59', 640, 151, 31, yellow);
    for (const x of [535, 745]) box(c, x - 95, 174, 190, 49, '#303a4d', 5);
    for (let x = 0; x <= 1280; x += 130) line(c, x, 313, x, 492, '#244957', 7);
    line(c, 0, 313, 1280, 313, '#244957', 7);
    box(c, 0, 415, 1280, 100, '#297d76');
    floorTiles(c, '#267878', '#65aca1', white, false);
    for (const s of [-1, 1]) line(c, 640 + 457 * s, 524, 640 + 741 * s, 720, white, 5);
    line(c, 640, 524, 640, 720, white, 5);
    line(c, 0, 651, 1280, 651, white, 5);
    return (c, t, p) => {
      const u = (t / 88) % 2,
        v = 1 - abs(u - 1);
      const x = 339 + 602 * v,
        y = 332 - 295 * v * (1 - v);
      type(c, 'BOSS    40', 535, 199, 28);
      type(c, u < 1 ? 'MAIL    40' : 'MAIL    VANT.', 745, 199, 28, white, 176);
      for (const s of [-1, 1]) {
        const player = 640 + 371 * s;
        p.actor(s + 1, player, 420, 0.66, 'run', -s, t * 0.15);
        const swing = 1 - min(1, abs(player - x) / 188);
        at(c, player - s * 29, 369, 0.77, -s * (0.1 + swing * 0.74), () => {
          line(c, 0, 0, 0, -38, black, 9);
          dot(c, 0, -70, 24, '#c7e9efab', 6, 32);
          for (let a = -12; a <= 12; a += 8) line(c, a, -95, a, -45, white, 2);
          for (let a = -90; a <= -52; a += 9) line(c, -19, a, 19, a, white, 2);
        });
      }
      p.actor(1, 78, 433, 0.57, 'panic');
      dot(c, x, y, 13, '#e1f65b', 3);
      path(c, 'M' + (x - 8) + ' ' + (y - 8) + ' q16 7 11 19', null, white, 3);
      for (let j = 0; j < 4; j++) dot(c, x + (u < 1 ? -1 : 1) * (18 + 7 * j), y, 5 - j, '#fffa');
      for (let h = 442; h < 510; h += 11) line(c, 0, h, 1280, h, '#233c5296');
      for (let j = 0; j < 1280; j += 17) line(c, j, 442, j, 508, '#233c5296');
      box(c, 0, 432, 1280, 9, white);
    };
  }
  function coin(c, x, y, r) {
    dot(c, x, y, r, '#e89620', 3);
    dot(c, x, y - 2, r * 0.81, yellow, 2, r * 0.81, '#ffeeb1');
    type(c, '€', x, y, r * 1.42, '#9b541f');
  }
  function vault(c) {
    box(c, 0, 0, 1280, 515, grad(c, 60, 520, '#252938', '#8393a8'));
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 5; j++) {
        const x = i * 128 + 4,
          y = j * 89 + 78;
        box(c, x, y, 119, 79, grad(c, y, y + 77, '#8e9ba8', '#506174'), 4, 3);
        box(c, x + 19, y + 17, 80, 10, '#333f52', 3);
        dot(c, x + 59, y + 49, 10, '#d7e5ef', 3);
        box(c, x + 57, y + 45, 4, 11, black);
      }
    for (const [r, col] of [
      [214, '#242839'],
      [197, '#96aaba'],
      [176, '#49556b'],
      [155, '#b4bfd2'],
    ])
      dot(c, 640, 327, r, col, 5);
    for (let i = 0; i < 24; i++)
      dot(c, 640 + 187 * sin((i * tau) / 24), 327 + 187 * cos((i * tau) / 24), 5, '#4e596d');
    for (let i = 0; i < 12; i++) {
      const x = i < 6 ? i * 71 - 21 : 1280 - (i - 6) * 74;
      const n = 2 + ((i * 3) % 5);
      for (let j = 0; j < n; j++) {
        const y = 476 - 25 * j;
        poly(c, '#df8a1e', x - 36, y + 25, x - 25, y, x + 25, y, x + 36, y + 25);
        box(c, x - 21, y + 2, 43, 6, '#ffe57a');
        line(c, x - 31, y + 23, x + 31, y + 23, '#904920', 3);
      }
    }
    floorTiles(c, '#79818b', '#b6c0bf', yellow);
    return (c, t, p) => {
      at(c, 640, 327, 1, sin(t * 0.017) * 1.5, () => {
        dot(c, 0, 0, 104, null, 14);
        for (let i = 0; i < 6; i++) {
          c.rotate(tau / 6);
          line(c, 0, 0, 0, 122, '#263045', 16);
          line(c, 0, 0, 0, 122, '#8293ac', 7);
        }
        coin(c, 0, 0, 48);
      });
      const u = (t % 345) / 345;
      p.actor(0, 1230 - u * 1440, 480, 0.59, 'run', -1, t * 0.16);
      at(c, 1340 - u * 1440, 433 - abs(sin(t * 0.082)) * 30, 1, -t * 0.08, () => coin(c, 0, 0, 49));
      const catcher = 360 + sin(t * 0.017) * 145;
      p.actor(1, catcher, 485, 0.65, 'panic');
      if (abs(catcher - (1340 - u * 1440)) < 94)
        strip(c, 'UN CENTESIMO!', catcher, 304, 189, white, black, 20);
      strip(c, 'BUDGET ESAURITO', 640, 172, 267, black, yellow);
    };
  }
  function calls(c) {
    box(c, 0, 0, 1280, 520, grad(c, 0, 520, '#242642', '#675985'));
    for (let i = 0; i < 37; i++) line(c, i * 36, 0, i * 36, 520, '#0001', 9);
    box(c, 98, 118, 1084, 340, '#191824', 18, 5);
    const colors = ['#edbc90', '#69c3d2', '#bee5ca', '#de89a2', '#97a4e7', '#f89c69'];
    for (let i = 0; i < 6; i++) {
      const x = 110 + 355 * (i % 3),
        y = 130 + 145 * floor(i / 3);
      box(c, x, y, 348, 139, colors[i], 10);
      poly(c, '#fff3', x + 6, y + 5, x + 129, y + 5, x + 45, y + 134, x + 6, y + 134);
      box(c, x + 310, y + 102, 28, 29, black, 8);
      box(c, x + 320, y + 106, 8, 14, white, 5);
      line(c, x + 324, y + 119, x + 324, y + 126, white, 2);
      line(c, x + 316, y + 126, x + 333, y + 107, rose, 3);
    }
    type(c, 'RIUNIONE LAMPO', 237, 432, 21, '#c9d2fc');
    strip(c, 'TERMINA', 1095, 432, 128, '#aa3043', white, 16);
    floorTiles(c, '#b8a9b5', '#eee1d4', orange);
    return (c, t, p) => {
      const audio = floor(t / 128) % 6;
      for (let i = 0; i < 6; i++) {
        const x = 284 + (i % 3) * 355,
          y = 201 + 145 * floor(i / 3);
        c.save();
        c.beginPath();
        c.rect(x - 171, y - 70, 341, 137);
        c.clip();
        at(c, x, y + 7 + 4 * sin(t * 0.06 + i), 1, i === 4 ? Math.PI : 0.07 * sin(t * 0.042 + i), () => {
          p.head(i, 0, 0, i === 2 ? 85 : 46, i === audio ? 'attack' : 'normal', i % 2);
        });
        c.restore();
        if (i === audio) box(c, x - 173, y - 71, 348, 139, null, 10, 5, mint);
      }
      type(c, '03:47:' + String(floor(t / 60) % 60).padStart(2, '0'), 640, 434, 22, mint);
      strip(
        c,
        ['MI SENTITE?', 'SEI IN MUTO!', 'ORA?', 'MI VEDETE?', 'GIRA IL PC!', 'RIFACCIAMOLA.'][audio],
        640,
        476,
        278,
        white,
        black,
        24,
      );
    };
  }
  function colosseum(c) {
    box(c, 0, 0, 1280, 520, grad(c, 0, 520, '#698ac5', '#ffd489', '#db9466'));
    dot(c, 918, 164, 50, '#fff2bc');
    for (let x = 0; x < 1280; x += 108) {
      const y = 126 + floor(70 * sin(x * 0.0026));
      box(c, x, y, 109, 410, '#cb8863');
      for (let j = 0; j < 3; j++) {
        const h = y + 120 * j;
        box(c, x + 9, h + 22, 92, 112, '#ffe1a3', 44);
        box(c, x + 21, h + 34, 68, 95, '#673f42', 33);
        box(c, x + 23, h + 40, 57, 79, '#463542', 29);
        box(c, x, h, 109, 11, '#ffcd8b');
        line(c, x, h + 11, x + 108, h + 11, '#90534d', 4);
        for (let k = 0; k < 4; k++)
          dot(c, x + 33 + k * 16, h + 106 + (k % 2) * 8, 8, k % 2 ? '#bc9878' : '#ae6551');
      }
    }
    box(c, 375, 154, 530, 248, white, 4, 6);
    box(c, 361, 144, 558, 18, black, 5);
    box(c, 364, 401, 553, 12, black);
    for (const x of [84, 1196]) {
      line(c, x, 142, x, 397, black, 5);
      poly(c, '#bd3039', x - 42, 146, x + 42, 146, x + 42, 329, x, 304, x - 42, 329);
      type(c, 'PGI', x, 201, 36, yellow);
    }
    floorTiles(c, '#c48358', '#f7c688', yellow);
    return (c, t, p) => {
      const n = floor(t / 115) % 3;
      type(c, ['ULTIMA SLIDE', 'ANCORA UNA', 'APPENDICE'][n], 640, 207, 36, black);
      for (let i = 0; i < 6; i++) {
        const h = 12 + ((i * 31 + n * 53) % 83) * min(1, (t % 115) / 33);
        box(c, 466 + i * 60, 342 - h, 42, h, i === 5 ? orange : '#457caa', 4);
      }
      line(c, 451, 342, 820, 342, black, 3);
      type(c, 'PAGINA ' + (299 + (floor(t / 115) % 101)) + ' DI 300', 640, 373, 21, black);
      p.actor(0, 400, 474, 0.68, 'wave');
      line(c, 443, 381, 558, 289 + sin(t * 0.078) * 35, black, 4);
      for (let i = 0; i < 2; i++) p.actor(i + 1, 874 + i * 127, 484, 0.61, n === 2 ? 'panic' : 'party');
      box(c, 0, 473, 1280, 37, '#a45a43');
      box(c, 0, 467, 1280, 16, '#ffe0a2');
    };
  }

  function ufficioMinuti(c) {
    // Skyline all'ora di uscita, neon accesi e due scrivanie con nascondiglio.
    city(c, '#38619d', '#ffae72', ['#7e7b9b', '#515878', '#343955']);
    dot(c, 1032, 208, 47, '#ffe9a4');
    glow(c, 1032, 208, 89, '#ffb35a');
    for (let i = 0; i < 9; i++) {
      const x = i * 157;
      poly(c, '#f1ffff20', x, 92, x + 55, 92, x - 55, 445, x - 110, 445);
      box(c, x, 0, 10, 461, '#2c344c');
      box(c, x + 10, 0, 3, 461, '#a9bace');
    }
    for (const y of [145, 362, 449]) box(c, 0, y, 1280, 11, '#292d42');
    for (const x of [126, 952]) {
      line(c, x + 94, 0, x + 94, 139, black, 4);
      box(c, x, 134, 188, 12, '#293249', 5, 3);
      box(c, x + 6, 143, 176, 7, '#fff6bc', 3);
      poly(c, '#fff9c41e', x + 6, 150, x + 180, 150, x + 256, 358, x - 70, 358);
    }
    box(c, 462, 92, 356, 364, '#343148', 5, 5);
    for (let x = 473; x < 814; x += 20) box(c, x, 98, 8, 355, '#46445a');
    box(c, 489, 162, 302, 183, black, 11, 4);
    box(c, 498, 171, 284, 165, '#24253e', 8);
    strip(c, 'SALA  •  UN ATTIMO', 640, 192, 246, orange, black, 24);
    for (let j = 0; j < 4; j++) {
      const x = 41 + j * 33;
      box(c, x, 329, 28, 95 + j * 6, ['#e86836', white, '#404a68', '#ffb54b'][j], 3, 3);
      dot(c, x + 14, 349, 5, black);
    }
    box(c, 0, 457, 1280, 57, '#635977');
    floorTiles(c, '#a4a8ba', '#f3d9b4', orange);
    return (c, t, p) => {
      const u = t % 320;
      const ring = u > 95 && u < 235;
      const minutes = 540 + Math.floor(899 * min(1, u / 230));
      const time =
        String(floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
      type(c, time, 640, 249, 65, '#ffb665');
      type(
        c,
        u < 96 ? 'DURATA PREVISTA   1 MIN' : u < 235 ? 'CALL IN CORSO' : 'DOMANI STESSA ORA?',
        640,
        305,
        21,
        white,
        262,
      );
      for (let j = 0; j < 2; j++) {
        const s = j ? 1 : -1,
          x = 640 + s * 407,
          v = u - j * 13;
        const panic = min(1, max(0, (v - 97) / 15), max(0, (254 - v) / 30));
        const bob = sin(t * 0.084 + j);
        c.save();
        c.beginPath();
        c.rect(x - 176, 150, 352, 251);
        c.clip();
        p.actor(
          j,
          x + s * (24 - 81 * panic),
          431 + 114 * panic,
          0.84,
          panic > 0.1 ? 'panic' : 'wave',
          -s,
        );
        c.restore();
        // Il piano copre i colleghi quando squilla il telefono.
        box(c, x - 176, 409, 352, 97, '#4c465a', 6, 4);
        box(c, x - 158, 427, 316, 68, '#655d70', 4);
        for (let n = 0; n < 3; n++) box(c, x - 150, 434 + n * 16, 116, 6, '#4c465a', 2);
        poly(c, '#fce5b5', x - 170, 390, x + 170, 390, x + 189, 410, x - 189, 410);
        box(c, x - 190, 406, 380, 16, '#ae6945', 4, 4);
        const mx = x + s * 101;
        box(c, mx - 6, 367, 12, 32, '#242339');
        box(c, mx - 61, 309, 122, 75, '#29273f', 7, 3);
        box(c, mx - 55, 315, 110, 60, '#4d5977', 4);
        for (let k = 0; k < 4; k++)
          box(
            c,
            mx - 46,
            323 + k * 12,
            32 + ((k * 17 + floor(t / 9)) % 60),
            5,
            k === 0 ? '#ff8b38' : '#a9c5e0',
            2,
          );
        at(c, x - s * 99, 388, 1, ring ? 0.17 * sin(t * 0.71 + j) : 0, () => {
          box(c, -33, -9, 66, 23, '#d95131', 6, 3);
          box(c, -36, -20, 72, 17, '#ff7835', 9, 3);
          for (const d of [-1, 1]) box(c, d * 26 - 10, -21, 20, 24, '#ff793d', 6, 3);
          if (ring) type(c, 'DRIIIN!', 0, -41 + bob * 3, 22, '#fffbd8');
        });
      }
      if (u > 91 && u < 263) {
        const x = 1370 - (1500 * (u - 91)) / 172;
        p.actor(2, x, 504, 0.72, 'run', -1, t * 0.24);
        if (u > 131 && u < 194) strip(c, 'SONO IN PAUSA!', x, 317, 169, '#fff5cf', black, 20);
      }
    };
  }

  function gaming(c, top, bottom) {
    box(c, 0, 0, 1280, 520, grad(c, 0, 502, top, bottom));
    for (let i = 0; i < 4; i++) {
      const x = 135 + i * 340;
      poly(c, '#adefff17', x, 92, x - 185, 500, x + 156, 500);
      lamps(c, x, 131, i % 2 ? 0.15 : -0.15, 0.85);
    }
    truss(c, 82, '#1b243e');
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 38; i++) {
        const x = 8 + i * 35 + (j % 2) * 18,
          y = 304 + j * 34 + sin(i * 69 + j) * 13;
        const col = j % 2 ? '#1c2038' : '#252443';
        box(c, x - 15, y, 30, 48, col, 14);
        dot(c, x, y, 10, col);
        if ((j + i) % 3 === 0) line(c, x + 3, y, x + 12, y - 27, (j + i) % 2 ? mint : orange, 4);
      }
  }
  function esports(c) {
    gaming(c, '#0e1229', '#6244a9');
    for (let d of [-1, 1]) {
      const x = 640 + 425 * d;
      poly(c, black, x - 112, 179, x + 112, 179, x + 83, 294, x - 82, 294);
      type(c, d === 1 ? 'TEAM CAFFÈ' : 'TEAM TÈ', x, 230, 31, d === 1 ? orange : mint);
      for (let j = -1; j < 2; j++) box(c, x + j * 46 - 14, 280, 28, 6, d === 1 ? orange : mint);
    }
    box(c, 339, 124, 602, 222, black, 9, 6);
    box(c, 350, 137, 580, 195, grad(c, 137, 336, '#162243', '#432879'), 6);
    for (let x = 353; x < 930; x += 10) line(c, x, 144, x, 329, '#979bb91c');
    strip(c, 'FINALE • PAUSA PRANZO', 640, 159, 308, orange, black, 24);
    type(c, 'VS', 640, 253, 59, white);
    floorTiles(c, '#222540', '#69638d', mint);
    return (c, t, p) => {
      for (let d of [-1, 1]) {
        const x = 640 + 145 * d;
        dot(c, x, 251, 63, d === 1 ? orange : mint, 3);
        p.head(d === 1 ? 1 : 0, x, 255 + sin(t * 0.078 + d) * 4, 47, 'attack', d === 1);
        p.actor(d === 1 ? 1 : 0, x, 475, 0.57, 'mix');
        box(c, x + d * 65 - 40, 365, 76, 53, black, 6, 3);
        box(c, x + d * 65 - 5, 416, 10, 9, black);
        type(c, 'PGI', x + d * 65, 391, 21, d === 1 ? orange : mint);
      }
      p.actor(2, 640, 474, 0.63, 'party');
      for (const d of [-1, 1]) {
        const x = 640 + d * 159;
        box(c, x - 161, 418, 322, 89, black, 6);
        box(c, x - 154, 423, 308, 7, d > 0 ? orange : mint);
        for (let i = 0; i < 17; i++) {
          const h = 26 + 18 * sin(t * 0.09 + i * 0.67);
          box(c, x - 135 + i * 16, 492 - h, 11, h, i % 2 ? '#565976' : '#7575ae');
        }
      }
      strip(c, ['GG!', 'LAG!', 'EZ!'][floor(t / 117) % 3], 640, 464, 124, yellow, black, 32);
    };
  }
  function mission(c) {
    box(c, 0, 0, 1280, 520, grad(c, 0, 514, '#131936', '#24547c', '#ff926e'));
    for (let i = 0; i < 87; i++) star(c, (i * 97) % 1280, (i * 163) % 338, (i % 4) + 1, '#fffd');
    dot(c, 903, 201, 60, '#fae2ac');
    dot(c, 888, 193, 51, '#1f4063');
    for (const x of [0, 1032]) {
      box(c, x, 0, 248, 512, '#263448', 0, 5);
      for (let i = 0; i < 3; i++) {
        const y = 128 + 106 * i;
        box(c, x + 17, y, 213, 94, '#081b25', 6, 3);
        for (let j = 0; j < 5; j++)
          line(c, x + 30, y + j * 17 + 10, x + 212, y + j * 17 + 10, '#19404b');
        c.beginPath();
        for (let j = 0; j < 27; j++)
          c.lineTo(x + 31 + j * 7, y + 48 + sin(j * 0.37 + i) * 18 + cos(j * 2.7) * 11);
        paint(c, null, 3, i === 1 ? orange : mint);
      }
    }
    for (const x of [301, 959]) {
      box(c, x - 11, 120, 23, 384, '#222d47');
      for (let i = 0; i < 10; i++) box(c, x - 12, 156 + i * 33, 25, 5, orange);
    }
    box(c, 431, 465, 410, 40, '#313346', 5);
    floorTiles(c, '#34445a', '#8195a3', orange);
    return (c, t, p) => {
      const u = t % 510,
        dy = max(0, u - 283) ** 2 * 0.018;
      if (u > 425) strip(c, 'SCADENZA SALVATA', 640, 247, 326, black, mint, 31);
      const y = 317 - dy + max(0, 1 - u / 34) * 164;
      at(c, 640 + min(2, dy * 0.16) * sin(t), y, 1, 0, () => {
        if (u > 227)
          for (const d of [-1, 0, 1]) {
            const x = d * 29;
            poly(c, orange, x - 19, 87, x, 129 + 30 * abs(sin(t * 0.2 + d)), x + 19, 87);
            poly(c, yellow, x - 10, 87, x, 123, x + 10, 87);
          }
        path(c, 'M-41 22 L-75 56 L-89 109 L-36 91 H36 L89 109 L75 56 L41 22Z', orange, black, 5);
        path(c, 'M-40 92 C-62 -15 -36 -90 0 -141 C36 -90 62 -15 40 92Z', white, black, 5);
        path(c, 'M-29 -88 Q-14 -123 0 -141 Q19 -113 29 -88Z', orange, black, 3);
        box(c, -41, 64, 82, 17, black);
        dot(c, 0, -19, 36, '#86ddff', 6);
        p.head(0, 0, -17, 23, 'win');
        type(c, 'PGI', 0, 38, 25, black);
      });
      if (u > 265 && u < 463)
        for (let j = 0; j < 11; j++) {
          const a = min((u - 265) / 60, 1);
          dot(c, 640 + a * (j - 5) * 39, 450 + sin(j + t * 0.05) * 9, 21 + a * 34, '#ffffffe6');
        }
      p.actor(1, 269, 479, 0.68, 'mix');
      p.actor(2, 997, 479, 0.68, u > 272 ? 'panic' : 'wave');
      for (let d of [-1, 1]) {
        const x = 640 + 425 * d;
        box(c, x - 161, 431, 322, 77, black, 6, 3);
        type(
          c,
          d > 0 ? 'TUTTO PREVISTO' : u < 282 ? 'T − ' + Math.ceil((282 - u) / 60) : 'PARTITO!',
          x,
          464,
          29,
          d > 0 ? mint : orange,
        );
      }
    };
  }
  function parcel(c, x, y, sc = 1) {
    at(c, x, y, sc, 0, () => {
      box(c, -48, -36, 96, 72, '#e4ab68', 3, 3);
      poly(c, '#b07547', 47, -36, 64, -46, 64, 24, 47, 36);
      poly(c, '#ffd392', -48, -36, -29, -46, 64, -46, 47, -36);
      box(c, -8, -35, 16, 70, '#ffe5b4');
      box(c, 11, -22, 27, 19, white);
      line(c, 16, -14, 33, -14, black);
      line(c, 16, -9, 30, -9, black);
    });
  }
  function cake(c, x, y, sc) {
    at(c, x, y, sc, 0, () => {
      dot(c, 0, 36, 70, white, 3, 11);
      box(c, -52, -12, 104, 43, '#a55940', 4, 3);
      box(c, -50, 8, 100, 10, '#ffc386');
      path(
        c,
        'M-52 -9 C-57 -29 56 -30 53 -9 L53 6 Q48 17 42 5 V-1 Q30 5 19 0 V9 Q13 20 7 9 V2 Q-15 6 -29 -1 V6 Q-37 18 -43 5 L-44 -1 Q-56 4 -52 -9Z',
        '#ffe4f2',
        '#67333a',
        2,
      );
      for (let k = -1; k <= 1; k++) {
        dot(c, k * 28, -25, 9, rose, 2);
        line(c, k * 28, -33, k * 28 + 6, -43, '#428465', 3);
      }
    });
  }
  function cakes(c) {
    box(c, 0, 0, 1280, 520, grad(c, 0, 520, '#85bdd0', '#d3efe5'));
    for (let i = 0; i < 16; i++) box(c, i * 82, 0, 4, 511, '#6598af60');
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 10; i++) {
        parcel(c, 59 + i * 128, 160 + 97 * j, 0.93);
        box(c, i * 128, 192 + 97 * j, 128, 15, orange, 0, 3);
      }
    for (let x = 0; x < 1280; x += 384) box(c, x, 68, 16, 353, '#555f75', 2, 3);
    box(c, 370, 139, 540, 95, '#fff3d4', 16, 6);
    type(c, 'REPARTO DOLCI', 640, 175, 46, '#783a39');
    type(c, 'CONTROLLI A CAMPIONE', 640, 215, 19, '#9b615b');
    box(c, 0, 400, 1280, 104, '#576981');
    floorTiles(c, '#a0a9ba', '#ddd9ca', yellow);
    return (c, t, p) => {
      p.actor(0, 249, 433, 0.67, 'mix');
      p.actor(1, 1040, 427, 0.68, 'party');
      const dx = (t * 1.72) % 990;
      for (let i = -6; i < 9; i++) {
        const x = i * 165 + dx;
        if (x < -81 || x > 1361) continue;
        if (i % 3 === 0) cake(c, x, 406, 0.91);
        else if (i % 6 === 1 || i % 6 === -5) {
          p.head(2, x, 366 - 14 * abs(sin(t * 0.061)), 32, 'win');
          parcel(c, x, 410, 0.83);
        } else parcel(c, x, 402);
      }
      box(c, 0, 442, 1280, 63, black);
      for (let i = 0; i < 24; i++)
        at(c, i * 56 + 18, 473, 1, t * 0.067, () => {
          dot(c, 0, 0, 21, '#8e9baf', 2);
          line(c, -14, 0, 14, 0, '#556474', 5);
          dot(c, 0, 0, 5, white);
        });
    };
  }

  function archive(c) {
    box(c, 0, 0, 1280, 520, grad(c, 30, 512, '#1b2435', '#b67956'));
    for (let i = 0; i < 5; i++) {
      const y = 68 + 92 * i;
      for (let j = 0; j < 52; j++) {
        const x = 6 + 24.5 * j;
        const col = ['#607a92', '#a66a58', '#be7a4c', '#537769'][floor(j / 8 + i * 0.55) % 4];
        const h = 57 + ((j * 11) % 21);
        if (i === 2 && [8, 9, 10, 11, 12, 39, 40, 41, 42, 43].includes(j)) continue;
        box(c, x, y + 80 - h, 22, h, col, 3, 2);
        box(c, x + 3, y + 87 - h, 16, 24, '#ffeede');
        for (let l = 0; l < 3; l++) box(c, x + 6, y + 92 - h + l * 6, 10, 2, '#705a58');
        dot(c, x + 11, y + 68, 5, '#c2af9e');
        dot(c, x + 11, y + 68, 3, black);
      }
      box(c, 0, y + 80, 1280, 13, '#c6a37b', 0, 2);
      box(c, 0, y + 92, 1280, 8, '#2f222554');
    }
    for (let x = 14; x < 1280; x += 307) box(c, x, 63, 14, 442, '#594738', 0, 2);
    box(c, 407, 144, 465, 223, '#e1c4a4', 11, 5);
    box(c, 407, 144, 465, 62, '#be3c40', 11, 5);
    for (let x = 443; x < 850; x += 66) {
      box(c, x, 126, 13, 39, '#9b9fb3', 7, 3);
      dot(c, x + 6, 159, 4, white);
    }
    type(c, 'OGGI SCADONO', 640, 183, 25);
    floorTiles(c, '#7f6250', '#d3b89e', orange);
    return (c, t, p) => {
      const cycle = t % 240;
      const k = sin(min(1, cycle / 24) * Math.PI);
      for (const d of [-1, 1]) {
        const x = 640 + d * 380;
        p.head(d === 1 ? 0 : 1, x, 293 + 6 * sin(t * 0.082 + d), 29, 'win', d === 1);
        box(c, x - 62, 331, 122, 12, '#c6a37b', 0, 2);
      }
      box(c, 418, 205, 443, 145, white, 6);
      type(c, ['GLI F24', 'LE FATTURE', 'I BISCOTTI'][floor(t / 240) % 3], 640, 273, 66, '#be3c40', 385);
      if (k > 0) box(c, 418, 206, 443, k * 141, '#e5e3db', 5, 1);
      const u = (t / 292) % 1,
        x = 95 + 1090 * (1 - cos(u * tau)) * 0.5;
      for (const off of [-38, 38]) line(c, x + off, 470, x + off - 38, 165, '#e39e36', 10);
      for (let j = 0; j < 8; j++)
        line(c, x - 39 - j * 5, 461 - j * 39, x + 39 - j * 5, 461 - j * 39, yellow, 7);
      p.actor(2, x - 21, 379, 0.53, 'panic', u < 0.5 ? 1 : -1);
      for (let i = 0; i < 11; i++) {
        const v = (t * 1.1 + i * 31) % 328;
        at(
          c,
          118 + i * 102 + 18 * sin(i + t * 0.03),
          155 + v,
          0.7,
          0.42 * sin(t * 0.043 + i * 7),
          () => {
            box(c, -20, -26, 40, 52, white, 2, 2);
            type(c, 'F24', 0, -12, 16, black);
            for (let j = 0; j < 4; j++) box(c, -15, j * 4, 30, 2, j ? '#b5c1c4' : orange);
          },
        );
      }
    };
  }
  function booth(c, x, y, col, title, sc) {
    at(c, x, y, sc, 0, () => {
      poly(c, '#14152c38', -90, -10, 49, -16, 160, 20, -42, 20);
      box(c, -103, -129, 180, 132, black, 1, 3);
      box(c, -96, -117, 166, 96, '#353857');
      box(c, -70, -103, 113, 63, col, 2, 3);
      type(c, title, -14, -72, 27, white, 98);
      for (const i of [-93, 57]) {
        box(c, i, -113, 11, 110, '#e5e5e5', 1, 2);
        for (let j = 0; j < 4; j++) box(c, i, -111 + j * 24, 11, 4, '#737280');
      }
      box(c, -110, -153, 191, 34, col, 3, 3);
      poly(c, white, -109, -154, -68, -170, 111, -170, 81, -154);
      poly(c, '#191a33', 80, -153, 111, -170, 111, -16, 80, 2);
      poly(c, col, 80, -146, 108, -162, 108, -146, 80, -131);
      type(c, 'P G I    •    EXPO', -15, -135, 17);
      box(c, -56, -32, 90, 35, '#f3eddf', 0, 3);
      box(c, -63, -35, 105, 6, black);
      box(c, -45, -18, 68, 6, col);
    });
  }
  function expo(c) {
    box(c, 0, 0, 1280, 514, grad(c, 0, 442, '#4779b5', '#a5d9ef', '#ffefe1'));
    dot(c, 837, 159, 57, '#fff6bb');
    for (let i = 0; i < 8; i++) {
      const x = -76 + i * 228,
        y = 122 + ((i * 79) % 140);
      poly(c, '#8facc6', x - 300, 420, x, y, x + 275, 420);
      poly(c, '#c8ddeb', x - 300, 420, x, y, x - 99, 410);
      poly(c, white, x - 58, y + 57, x, y, x + 84, y + 91, x + 21, y + 49, x - 5, y + 68, x + 1, y + 33);
    }
    poly(c, '#467090', 205, 465, 513, 128, 547, 145, 585, 97, 636, 166, 685, 158, 875, 460);
    poly(c, '#a5c1d8', 205, 465, 513, 128, 488, 267, 585, 97, 515, 326, 296, 465);
    poly(
      c,
      white,
      399,
      253,
      513,
      128,
      547,
      145,
      585,
      97,
      636,
      166,
      685,
      158,
      736,
      237,
      667,
      201,
      626,
      219,
      588,
      172,
      569,
      221,
      541,
      196,
      506,
      231,
      492,
      202,
    );
    for (let i = 0; i < 52; i++) {
      const x = i * 26 - 14,
        y = 301 + ((i * 139) % 85);
      poly(c, '#31535d', x - 30, 414, x, y, x + 31, 414);
      poly(c, white, x - 10, y + 39, x, y, x + 10, y + 39, x - 4, y + 29);
    }
    for (let i = 0; i < 7; i++) booth(c, 72 + i * 192, 439, '#3a6482', 'HALL ' + (1 + i), 0.71);
    for (let i = 0; i < 5; i++)
      booth(
        c,
        107 + i * 272,
        504,
        ['#994168', '#017c8b', '#e5560a', '#404ab2', '#158466'][i],
        ['LIVE', 'CAMP', 'PLAY', 'ART', 'SHOP'][i],
        1.1,
      );
    line(c, 0, 128, 1280, 237, black, 4);
    line(c, 0, 135, 1280, 244, black, 2);
    floorTiles(c, '#8caabb', '#e0eff3', white);
    return (c, t, p) => {
      for (let i = 0; i < 2; i++) {
        const x = ((t * 1.33 + i * 752) % 1504) - 112;
        const y = 129 + (109 * x) / 1280;
        at(c, x, y, 1, 0.04 * sin(t * 0.051 + i), () => {
          box(c, -22, -5, 44, 12, black, 5);
          line(c, 0, 0, 0, 29, black, 6);
          box(c, -62, 26, 124, 99, i ? orange : '#c04050', 21, 4);
          box(c, -55, 35, 110, 62, '#8fc5e1', 12, 3);
          p.head(i, 0, 68 + 2 * sin(t * 0.07), 22, 'win');
          type(c, i ? 'PANTONE' : 'VETTORE', 0, 112, 16, white);
        });
      }
      p.actor(2, 510, 491, 0.53, 'wave');
      p.actor(3, 752, 495, 0.52, 'party');
      for (let i = 0; i < 36; i++)
        dot(c, (i * 151 + t * 0.25) % 1280, (t * 0.61 + i * 73) % 506, 2 + (i % 3), '#fffa');
    };
  }
  function speaker(c, x, y, s, pulse) {
    at(c, x, y, s, 0, () => {
      box(c, -68, -109, 136, 218, '#192139', 10, 4);
      box(c, -62, -104, 124, 207, '#303750', 10, 4);
      for (const k of [-1, 1]) for (const j of [-1, 1]) dot(c, 52 * k, 92 * j, 3, '#9ca8c5');
      for (const [a, r] of [
        [-60, 27],
        [32, 53],
      ]) {
        dot(c, 0, a, r, black, 2);
        dot(c, 0, a, r * 0.84, orange);
        dot(c, 0, a, r * (0.77 - 0.1 * pulse), '#404660');
        dot(c, 0, a, r * 0.48, black);
        dot(c, 0, a, r * (0.29 + 0.09 * pulse), '#82879b', 3);
        dot(c, -r * 0.09, a - r * 0.11, r * 0.095, '#dee7f1');
      }
    });
  }
  function faders(c, x, y, w, n) {
    box(c, x, y, w, 88, '#303551', 6, 4);
    for (let j = 0; j < n; j++) {
      const k = x + 16 + (j * (w - 32)) / (n - 1);
      box(c, k - 3, y + 11, 6, 56, black, 3);
      box(c, k - 8, y + 12 + ((j * 23) % 39), 16, 12, j % 4 ? white : orange, 2, 2);
      box(c, k - 5, y + 71, 10, 6, j % 3 ? mint : rose, 2);
    }
  }
  function sound(c) {
    box(c, 0, 0, 1280, 518, '#222436');
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 5; j++) {
        const x = i * 107,
          y = 76 + j * 106;
        for (let k = 0; k < 6; k++) {
          const a = (i + j) % 2;
          box(
            c,
            x + (a ? k * 17 : 0),
            y + (a ? 0 : k * 17),
            a ? 16 : 100,
            a ? 100 : 16,
            grad(c, y, y + 100, '#485576', '#222944'),
            5,
          );
        }
      }
    box(c, 314, 136, 652, 195, '#171720', 11, 6);
    box(c, 331, 155, 618, 152, '#18373d', 6, 3);
    for (let i = 0; i < 23; i++) line(c, 340 + i * 27, 164, 340 + i * 27, 298, '#48878e63');
    for (let i = 0; i < 7; i++) line(c, 338, 169 + i * 20, 940, 169 + i * 20, '#48878e63');
    strip(c, 'IN ONDA', 640, 142, 146, '#d2253e', white, 23);

    floorTiles(c, '#2c344b', '#8685a0', orange);
    return (c, t, p) => {
      const beat = sin(t * 0.102),
        pulse = (1 + beat) * 0.5;
      for (const x of [126, 1154]) speaker(c, x, 307, 1.52 + 0.045 * beat, pulse);
      c.beginPath();
      for (let i = 0; i < 150; i++) {
        const y = sin(i * 0.28 + t * 0.081) * cos(i * 0.38 + t * 0.041) * 65 * pulse;
        c.lineTo(342 + i * 4, 229 + y);
      }
      paint(c, null, 4, mint);
      for (let i = 0; i < 3; i++) {
        const x = 386 + i * 254;
        p.actor(i, x, 464 - max(0, beat) * [61, 13, 61][i], 0.59, i === 1 ? 'mix' : 'panic');
      }
      for (const dir of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const k = (t / 88 + j / 3) % 1;
          c.beginPath();
          c.arc(
            640 + 510 * dir,
            348,
            97 + 84 * k,
            -0.6 + (dir === 1 ? Math.PI : 0),
            0.6 + (dir === 1 ? Math.PI : 0),
          );
          paint(c, null, 5 * (1 - k), '#cefafa9c');
        }
      }
      faders(c, 280, 414, 720, 24);
      strip(c, ['PROVA...', 'UNO, DUE!', 'TRE?!'][floor(t / 110) % 3], 640, 318, 172, black, yellow);
    };
  }

  function park(c) {
    city(c, '#494587', '#ffbd97', ['#88739d', '#665883', '#514677']);
    for (let i = 0; i < 4; i++) {
      const x = [79, 322, 958, 1201][i];
      const col = i % 2 ? '#b04452' : '#387486';
      box(c, x - 114, 346, 228, 162, col, 0, 3);
      poly(c, col, x - 138, 347, x, 209, x + 138, 347);
      for (let j = 0; j < 3; j++)
        poly(c, '#ffecbc', x, 209, x - 115 + j * 80, 346, x - 76 + j * 80, 346);
      line(c, x, 209, x, 150, black, 4);
      poly(c, yellow, x, 150, x + 58, 164, x, 184);
      box(c, x - 83, 365, 166, 105, '#322b49', 10, 4);
      for (let j = 0; j < 8; j++) dot(c, x - 91 + j * 26, 353, 6, yellow);
    }
    for (const dir of [-1, 1]) line(c, 640, 302, 640 + 112 * dir, 508, '#423755', 23);
    for (let i = 0; i < 8; i++) {
      const x = 75 + i * 153;
      path(c, 'M' + (x - 79) + ' 147 q76 66 153 0', null, black, 3);
      dot(c, x, 180, 8, '#fffada');
    }
    floorTiles(c, '#7c647b', '#d98491', yellow);
    return (c, t, p) => {
      at(c, 640, 306, 1, t * 0.005, () => {
        dot(c, 0, 0, 171, null, 12, 171, '#502f57');
        dot(c, 0, 0, 165, null, 5, 165, yellow);
        for (let j = 0; j < 10; j++) {
          c.rotate(tau / 10);
          line(c, 0, 0, 0, -169, '#412748', 8);
          line(c, 0, 0, 0, -169, '#ffe696', 2);
          dot(c, 0, -171, 7, j % 2 ? white : orange, 2);
        }
      });
      for (let j = 0; j < 10; j++) {
        const a = t * 0.005 + (tau * j) / 10,
          x = 640 + 171 * sin(a),
          y = 306 - 171 * cos(a);
        line(c, x, y, x - 26, y + 42, black, 3);
        line(c, x, y, x + 26, y + 42, black, 3);
        if (j % 2) p.head((j + 1) / 2, x, y + 34, 17, 'win', x > 640);
        else coin(c, x, y + 30, 17);
        box(c, x - 32, y + 41, 64, 25, j % 2 ? mint : orange, 10, 3);
      }
      coin(c, 640, 306, 53);
      if (t % 390 > 276) strip(c, 'TORNANO SEMPRE!', 640, 305, 246, black, mint, 27);
      for (const x of [198, 1082]) {
        p.actor(x === 198 ? 0 : 6, x, 471, 0.54, 'wave');
        strip(c, x === 198 ? 'DARE' : 'AVERE', x, 469, 143, black, yellow);
      }
    };
  }
  function disco(c) {
    gaming(c, '#1c103c', '#9e368c');
    for (let i = 0; i < 6; i++) {
      const col = [rose, '#b755fa', mint, '#7372ff', yellow, orange][i];
      const x = 190 + i * 180;
      glow(c, x, 231, 127, col);
      poly(c, col + '30', x, 112, x - 149, 435, x - 18, 466);
    }
    line(c, 640, 0, 640, 122, black, 8);
    floorTiles(c, '#3f2a5b', '#775b93', mint);
    for (let i = 0; i < 11; i++)
      poly(
        c,
        [rose + '27', mint + '22', '#bf83ff32'][i % 3],
        i * 120,
        526,
        i * 120 + 117,
        526,
        640 + (i * 120 - 523) * 1.75,
        720,
        640 + (i * 120 - 640) * 1.75,
        720,
      );
    return (c, t, p) => {
      const beat = sin(t * 0.19),
        pulse = (1 + beat) * 0.5;
      for (let j = 0; j < 3; j++)
        for (const d of [-1, 1]) {
          const x = 640 + d * (290 + j * 92 + 63 * sin(t * 0.022 + j));
          poly(c, [mint, rose, yellow][j] + '39', 640, 200, x - 33, 513, x + 33, 513);
        }
      glow(c, 640, 203, 146 + 21 * pulse, '#fbdbff');
      dot(c, 640, 203, 85, black, 4);
      c.save();
      c.clip();
      const colors = ['#ffccee', '#8ec6ff', '#f2ecff', '#915be9', '#afd5fc'];
      for (let i = 0; i < 11; i++)
        for (let j = 0; j < 12; j++) {
          const x = 537 + ((t * 0.7) % 17) + j * 17,
            y = 118 + i * 16;
          box(c, x, y, 15, 14, colors[(i * 3 + j * 3 + floor((i * j) / 3)) % 5], 2);
        }
      c.restore();
      star(c, 595, 159, 17 + pulse * 10);
      star(c, 689, 250, 10 + pulse * 11);
      for (const d of [-1, 1]) {
        speaker(c, 640 + d * 488, 337, 1.51, pulse);
        p.actor(d === -1 ? 1 : 2, 640 + d * 269, 449, 0.73, 'party', -d, t * 0.12 + d * 0.44);
      }
      p.actor(0, 640, 462, 0.76, 'mix', 1, t * 0.17);
      faders(c, 394, 407, 492, 18);
      for (let d of [-1, 1]) {
        const x = 640 + 161 * d;
        dot(c, x, 413, 58, black, 2, 11);
        dot(c, x, 413, 23, orange, 1, 7);
      }
      strip(c, 'DROP IT!', 640, 458, 169, black, white, 30);
    };
  }

  // La regia passa al programma proprio la camera che nessuno voleva mandare in onda.
  function controlRoom(c) {
    const live = '#ed3548',
      navy = '#10162a';
    const inputs = [
      { x: 116, y: 138, bg: '#dca780', gag: 'CHI HA ZOOMATO?!' },
      { x: 116, y: 277, bg: '#718ab5', gag: 'GIRA LA CAMERA!' },
      { x: 934, y: 138, bg: '#619a98', gag: 'SIAMO IN PAUSA?' },
      { x: 934, y: 277, bg: '#965f8d', gag: 'PROVA BALLETTO' },
    ];
    box(c, 0, 0, 1280, 520, grad(c, 0, 520, '#252843', '#111526', '#363b55'));
    for (let i = 0; i < 32; i++) box(c, i * 43, 0, 8, 508, '#0607194d');
    for (const x of [10, 1176]) {
      box(c, x, 132, 94, 283, navy, 6, 3);
      for (let j = 0; j < 8; j++) {
        const y = 141 + j * 34;
        box(c, x + 6, y, 82, 27, '#414858', 4, 2);
        for (let l = 0; l < 6; l++) box(c, x + 11 + 6 * l, y + 5, 3, 17, navy);
        dot(c, x + 75, y + 13, 5, j % 3 ? mint : orange, 1);
        dot(c, x + 60, y + 13, 5, '#19202d', 1);
      }
    }
    for (const { x, y } of inputs) box(c, x - 4, y - 4, 238, 137, navy, 5, 4);
    box(c, 364, 128, 552, 283, navy, 12, 5);
    box(c, 372, 136, 536, 267, null, 8, 4, live);
    strip(c, 'IN ONDA', 640, 146, 153, live, white, 25);
    box(c, 0, 415, 1280, 96, navy);
    for (const x of [0, 990]) faders(c, x, 419, 290, 11);
    floorTiles(c, '#373d54', '#69758a', live);
    function camera(c, p, i, x, y, w, h, t) {
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.translate(x + w / 2, y + h / 2);
      c.scale(w / 444, h / 232);
      box(c, -222, -116, 444, 232, inputs[i].bg);
      for (let k = 0; k < 8; k++) box(c, -222 + k * 60, -116, 27, 232, '#ffffff0d');
      const bob = sin(t * 0.084 + i);
      if (i === 0) {
        p.head(0, 39 * bob, 39 + 11 * bob, 159 + 24 * sin(t * 0.036), 'attack');
      } else if (i === 1) {
        at(c, 0, -12, 1, PI + 0.11 * bob, () => p.head(1, 0, 0, 87, 'normal'));
      } else if (i === 2) {
        p.head(2, -66, 15 + 12 * bob, 82, 'win');
        cake(c, 70, 55 + 10 * bob, 1.22);
      } else {
        for (const d of [-1, 1])
          p.actor(d === 1 ? 3 : 4, d * 81, 110, 0.97, 'party', -d, t * 0.13 + d * 0.4);
      }
      for (const d of [-1, 1])
        for (const a of [-1, 1]) {
          line(c, d * 201, a * 98, d * 169, a * 98, white, 4);
          line(c, d * 201, a * 98, d * 201, a * 73, white, 4);
        }
      c.restore();
    }
    return (c, t, p) => {
      const active = floor(t / 143) % 4;
      inputs.forEach(({ x, y }, i) => {
        camera(c, p, i, x, y, 230, 129, t);
        box(c, x, y, 230, 129, null, 3, 3, i === active ? live : navy);
        box(c, x + 7, y + 6, 63, 21, navy, 4);
        type(c, 'CAM 0' + (i + 1), x + 38, y + 17, 15);
        dot(c, x + 211, y + 17, 7, i === active ? live : mint, 2);
      });
      camera(c, p, active, 381, 159, 518, 234, t);
      box(c, 392, 173, 85, 27, navy, 3);
      dot(c, 407, 186, 6, live);
      type(c, 'DIRETTA', 444, 187, 16);
      strip(c, inputs[active].gag, 640, 365, 293, navy, yellow, 26);
      for (const x of [367, 913]) p.actor(x === 367 ? 5 : 6, x, 473, 0.65, x === 367 ? 'mix' : 'panic');
      box(c, 290, 438, 700, 70, '#39485d', 8, 4);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 12; i++) {
          const col = j === 0 ? live : mint;
          box(c, 315 + 31 * i, 451 + j * 24, 25, 18, i === (active + j) % 4 ? col : '#9bacbf', 4, 2);
        }
      box(c, 711, 452, 202, 39, navy, 6, 2);
      const clock =
        String(floor(t / 60) % 60).padStart(2, '0') + ':' + String(floor(t / 2) % 30).padStart(2, '0');
      type(c, 'REC   00:01:' + clock, 812, 472, 24, rose);
      box(c, 953, 447, 9, 50, navy, 4);
      box(c, 938, 465 + 16 * sin(t * 0.047), 39, 14, white, 5, 2);
    };
  }

  const scenes = [
    tennis,
    vault,
    calls,
    colosseum,
    ufficioMinuti,
    esports,
    mission,
    cakes,
    archive,
    expo,
    sound,
    park,
    disco,
    controlRoom,
  ];

  function compose(index, exclude, w, seed = Math.random() * 4294967296) {
    const back = canvas(w, (w * 9) / 16);
    const c = back.getContext('2d');
    c.scale(w / 1280, w / 1280);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const animate = scenes[index](c);
    const actors = cast(exclude, seed ^ Math.imul(index + 1, 0x9e3779b9));
    return function render(ctx, t, cheer) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.drawImage(back, 0, 0, 1280, 720);
      animate(ctx, t, extras(ctx, actors, t, cheer), cheer);
      // Un velo uniforme separa le comparse dai lottatori.
      box(ctx, 0, 0, 1280, 518, '#f1e5ee20');
      ctx.restore();
    };
  }
  function resolve(index) {
    return Number.isInteger(index) && scenes[index] ? index : 0;
  }
  function preview(index) {
    index = resolve(index);
    if (!miniatures.has(index)) {
      const cv = canvas(384, 216),
        ctx = cv.getContext('2d');
      ctx.scale(0.3, 0.3);
      compose(index, [], 384)(ctx, 82, 0);
      miniatures.set(index, cv);
    }
    return miniatures.get(index);
  }
  function draw(c, index, t = 0, reduced = false, exclude = [], cheer = 0, seed) {
    index = resolve(index);
    const key = index + '|' + exclude.join(',') + '|' + seed;
    let active = frameCache.get(c);
    if (!active || active.key !== key) {
      active = { key, render: compose(index, exclude, 1280, seed) };
      frameCache.set(c, active);
    }
    if (!reduced) {
      active.render(c, t, cheer);
      return;
    }
    if (!active.still) {
      active.still = canvas(1280, 720);
      active.render(active.still.getContext('2d'), 82, 0);
    }
    c.drawImage(active.still, 0, 0);
  }
  return { names, preview, draw };
})();
