'use strict';
// Modello della fiera usato sia per la valanga sul pendio che per i colpi effettivi.
// Coordinate locali in unità di gioco. L'origine è il punto di contatto col suolo.
const Fiera = (() => {
  const { sin, cos, min, max, abs, PI } = Math;
  const dark = '#15162a',
    snow = '#fffef9',
    bright = '#f97316',
    aqua = '#48e7fa',
    whiteMetal = '#c7dcea';
  const swatches = ['#d6343c', '#2a8c8c', '#2f5fe0', '#f2b705', '#8a3dc9'];
  const adverts = [
    'PAD. 1 · IN DISCESA',
    'SENZA FRENI',
    'VISTA VALLE',
    'PIANO TERRA',
    'SMONTAGGIO INCLUSO',
  ];
  const clamp = (v) => max(0, min(1, v));
  const ease = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v));
  const calm = () => typeof Movimento !== 'undefined' && Movimento.calm;
  const pictures = new Map();
  function buffer(key, w, h, paint, zoom = 1) {
    if (!pictures.has(key)) {
      const cv = document.createElement('canvas');
      cv.width = w * zoom;
      cv.height = h * zoom;
      const c = cv.getContext('2d');
      c.scale(zoom, zoom);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      paint(c);
      pictures.set(key, cv);
    }
    return pictures.get(key);
  }
  function grad(c, y, h, ...colors) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function line(c, x, y, u, v, col, w = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  function shape(c, fill, xy, w = 0, edge = dark) {
    c.beginPath();
    for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (w) {
      c.lineWidth = w;
      c.strokeStyle = edge;
      c.stroke();
    }
  }
  function dot(c, x, y, r, ry, col) {
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, PI * 2);
    c.fillStyle = col;
    c.fill();
  }
  function box(c, x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function label(c, txt, x, y, n, color, width) {
    c.save();
    c.translate(x, y);
    const m = c.getTransform();
    if (m.a * m.d < m.c * m.b) c.scale(-1, 1);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = n + 'px Impact, "Arial Black", sans-serif';
    c.fillStyle = color;
    c.fillText(txt, 0, 0, width);
    c.restore();
  }

  // Proiezione ortografica a tre assi. Facce frontali, tetto e fianco visibile
  // sono tracciati separatamente per conservare i riflessi sul metallo.
  function model(c, col, t, ad) {
    const yaw = 0.37 + 0.19 * sin(t * 0.097),
      pitch = 0.26 + 0.042 * cos(t * 0.086);
    const a = cos(yaw),
      b = sin(yaw),
      k = cos(pitch),
      v = sin(pitch);
    function front(x, y, z, draw) {
      c.save();
      c.transform(a, b * v, 0, k, a * x + (z - 30) * b, (x - 49) * b * v - z * a * v - y * k);
      draw();
      c.restore();
    }
    function cube(x, y, z, w, h, d, color, top, side, border = 1) {
      front(x, y, z, () => {
        const dx = (d * b) / a,
          dy = (-d * v) / (k * a);
        shape(c, side, [w, 0, w + dx, dy, w + dx, dy - h, w, -h], border);
        box(c, 0, -h, w, h, color);
        c.strokeStyle = dark;
        c.lineWidth = border;
        c.strokeRect(0, -h, w, h);
        shape(c, top, [0, -h, w, -h, w + dx, -h + dy, dx, -h + dy], border);
      });
    }
    function column(x, z) {
      cube(x, 5, z, 6, 66, 5, '#3f465d', '#e3edf6', '#101324', 0.8);
      front(x, 5, z, () => {
        for (let i = 0; i < 6; i++) {
          const y = -11 * i;
          line(c, 0, y, 6, y - 11, '#99a6ba', 1.25);
          line(c, 6, y, 0, y - 11, '#e3edf2', 1.2);
        }
        line(c, 0, 0, 0, -66, '#eef6ff', 1.1);
        line(c, 6, 0, 6, -66, '#b0c1db', 1.4);
      });
    }
    dot(c, 0, -6, 57, 9, '#17111d4f');
    cube(-49, 0, 0, 98, 6, 56, '#252640', '#64687c', '#17192c', 1.8);
    front(0, 0, 0, () => box(c, -45, -4.5, 90, 2, col));
    cube(-43, 6, 49, 86, 63, 5, '#1f2135', '#636a86', dark);
    front(0, 43, 48, () => {
      box(c, -36, -23, 72, 42, '#090d21');
      box(c, -34, -21, 68, 38, col);
      shape(
        c,
        '#06081977',
        [-34, 15, -18, -10, -10, -1, 0, -19, 10, -8, 14, -13, 34, 11, 34, 17, -34, 17],
      );
      shape(c, '#ffffff3c', [-34, -21, -8, -21, -28, 17, -34, 17]);
      label(c, 'EXPO', 0, -2, 18, snow, 59);
      line(c, -33, 15, 32, 15, aqua, 0.8);
    });
    for (const x of [-47, 41]) column(x, 45);
    // Postazioni di gioco su due tavoli distinti.
    for (const x of [-34, 5]) {
      cube(x, 6, 16, 30, 15, 14, col, '#d7e4f3', dark);
      front(x, 6, 16, () => {
        box(c, 0, -12, 30, 8, '#121329ae');
        for (let i = 0; i < 3; i++) box(c, 3 + i * 8, -10, 5, 3, i === 1 ? aqua : snow);
      });
      cube(x + 13, 21, 21, 4, 5, 3, dark, dark, dark, 0.7);
      cube(x + 4, 25, 20, 22, 12, 2, '#121326', '#9ba7ba', '#272844', 0.8);
      front(x + 5, 25, 20, () => {
        box(c, 0, -11, 20, 10, '#46689d');
        box(c, 0, -10, 4, 8, col);
        box(c, 6, -9, 10, 1.3, aqua);
        box(c, 6, -6.5, 7, 1.3, '#cccce8');
      });
      cube(x + 3, 21, 16, 16, 1, 3, '#b4b8cb', '#303143', '#555b6d', 0.5);
    }
    for (const x of [-47, 41]) column(x, 3);
    cube(-50, 70, 1, 100, 14, 54, col, '#d2daeb', '#343451', 1.5);
    front(0, 70, 1, () => {
      box(c, -48, -12, 96, 10, '#141429c9');
      label(c, ad, 0, -6.4, 8.5, snow, 88);
      for (let j = 0; j < 5; j++) {
        const x = -35 + j * 17.5;
        box(c, x - 3, 0, 6, 3, dark);
        box(c, x - 2, 2, 4, 2, aqua);
        shape(c, '#d3faff30', [x - 2, 4, x + 2, 4, x + 9, 27, x - 11, 27]);
      }
    });
    // Fascia superiore e pannello laterale retroilluminato.
    for (const z of [8, 27, 46]) cube(-44, 84, z, 88, 0.8, 4, whiteMetal, col, dark, 0.65);
    const edgeX = 47 * a - 7 * b;
    const edgeY = -2 * b * v - 23 * a * v;
    c.save();
    c.transform(b, -a * v, 0, k, edgeX, edgeY);
    box(c, 0, -65, 22, 60, col);
    box(c, 3, -61, 16, 51, dark);
    for (let i = 0; i < 3; i++) {
      const y = -56 + 15 * i;
      shape(c, col, [5, y, 11, y + 6, 17, y, 17, y + 6, 11, y + 12, 5, y + 6]);
    }
    c.restore();
  }

  function drawing(c) {
    box(c, 0, 0, 774, 378, '#fff6df');
    box(c, 7, 7, 760, 364, grad(c, 7, 364, '#1c5395', '#164079', '#113767'));
    for (let i = 12; i < 766; i += 15) line(c, i, 9, i, 369, '#8bd6ff27');
    for (let j = 17; j < 366; j += 15) line(c, 7, j, 768, j, '#8bd6ff27');
    label(c, 'EXPO  •  PIANTA PADIGLIONE', 387, 37, 29, snow, 548);
    for (const x of [36, 738])
      for (const y of [34, 345]) {
        line(c, x - 11, y, x + 11, y, aqua, 2);
        line(c, x, y - 11, x, y + 11, aqua, 2);
      }
    function outline(x, y, w, h, fill = '#26568f', stroke = '#bce7ff', lw = 1.6) {
      box(c, x, y, w, h, fill);
      c.lineWidth = lw;
      c.strokeStyle = stroke;
      c.strokeRect(x, y, w, h);
    }
    function desks(x, y, n, m, dx = 24) {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const u = x + i * dx,
            z = y + j * 32;
          outline(u, z, dx - 3, 13, '#2786bb');
          box(c, u + 5, z + 15, dx - 12, 7, '#c4f6ff');
        }
    }
    outline(58, 67, 656, 270, '#0c285dc4', snow, 3);
    for (const x of [80, 578]) {
      desks(x, 91, 5, 4);
      outline(x, 235, 112, 72);
      label(c, x === 80 ? 'REGIA' : 'STAFF', x + 56, 270, 23, snow, 101);
    }
    for (const x of [213, 413]) desks(x, 251, 7, 2, 21);
    outline(228, 92, 313, 125, '#153362', '#f7a94c', 5);
    outline(249, 106, 267, 39);
    label(c, 'PALCO', 384, 127, 23, snow, 204);
    for (const x of [254, 416]) {
      desks(x, 167, 4, 1);
      box(c, x - 2, 199, 97, 5, '#58daed');
    }
    line(c, 58, 355, 714, 355, aqua);
    for (let x = 58; x < 714; x += 20) line(c, x, 351, x, 361, aqua);
    box(c, 219, 343, 328, 24, '#16386a');
    label(c, 'SCALA 1 : 100   •   QUOTA 0 m', 383, 356, 18, '#ffb758', 293);
  }

  // Profilo del pendio principale spezzato in costoni. La vetta è a (307, 7).
  function ridge(c) {
    const cliff = (fill, ...pts) => shape(c, fill, pts);
    cliff(
      '#596f94',
      0,
      294,
      95,
      168,
      127,
      201,
      183,
      116,
      272,
      259,
      381,
      172,
      425,
      126,
      484,
      191,
      533,
      167,
      880,
      499,
      0,
      499,
    );
    cliff('#b9dae8', 0, 294, 95, 168, 87, 217, 127, 201, 183, 116, 148, 259, 92, 287, 0, 392);
    cliff(
      '#e2f6ff',
      344,
      279,
      425,
      126,
      439,
      180,
      430,
      208,
      484,
      191,
      533,
      167,
      550,
      217,
      579,
      246,
      535,
      230,
      530,
      251,
      466,
      222,
      426,
      262,
    );
    cliff('#445679', 424, 128, 484, 192, 456, 208, 482, 293, 408, 226);
    const edge = [
      0, 397, 110, 211, 142, 218, 191, 128, 219, 133, 250, 57, 277, 49, 307, 4, 340, 50, 354, 47, 401,
      147, 455, 180, 491, 230, 529, 236, 591, 329, 640, 355, 710, 418, 894, 493, 899, 503, 0, 503,
    ];
    shape(c, grad(c, 0, 498, '#c8dff2', '#7c9cc0', '#3d6087', '#27426d'), edge, 5, '#283750');
    cliff('#7691b4', 0, 408, 110, 211, 78, 342, 132, 309, 212, 182, 155, 373, 78, 428, 0, 486);
    cliff('#2c436b', 71, 491, 145, 327, 269, 132, 191, 305, 247, 252, 159, 477);
    cliff('#a5c1d9', 91, 472, 145, 327, 110, 351, 187, 264);
    cliff('#4d678a', 307, 4, 278, 132, 302, 210, 239, 345, 277, 234, 258, 210);
    cliff('#293e61', 312, 79, 408, 231, 342, 174, 372, 253, 301, 155);
    cliff('#435e87', 354, 47, 401, 147, 455, 180, 526, 318, 430, 261, 383, 171);
    cliff('#35547b', 308, 156, 386, 286, 354, 267, 520, 448, 512, 492, 299, 297);
    cliff('#6f8baa', 290, 241, 426, 373, 383, 363, 498, 498, 400, 498, 349, 408);
    cliff('#cbe2f1', 533, 287, 587, 360, 655, 386, 721, 433, 845, 483, 770, 483, 620, 419);
    // Neve illuminata e creste in ombra.
    cliff(
      '#f9fdff',
      54,
      305,
      110,
      211,
      142,
      218,
      191,
      128,
      219,
      133,
      250,
      57,
      277,
      49,
      307,
      4,
      336,
      49,
      354,
      47,
      401,
      147,
      455,
      180,
      491,
      230,
      529,
      236,
      582,
      316,
      523,
      272,
      509,
      291,
      443,
      219,
      412,
      224,
      360,
      156,
      368,
      187,
      304,
      130,
      263,
      212,
      274,
      150,
      217,
      247,
      225,
      172,
      167,
      228,
      175,
      184,
      147,
      253,
      107,
      247,
    );
    cliff(
      '#bdd9ee',
      307,
      5,
      336,
      49,
      354,
      47,
      401,
      147,
      455,
      180,
      394,
      164,
      335,
      88,
      356,
      153,
      321,
      121,
      301,
      83,
    );
    cliff('#9fc0df', 265, 175, 305, 67, 302, 129, 244, 218);
    cliff('#d2e8f4', 155, 276, 204, 205, 186, 270, 147, 308, 94, 368);
    cliff('#ebfafe', 339, 211, 422, 287, 407, 278, 432, 330, 499, 358, 446, 316, 394, 288);
    cliff('#e2f4ff', 176, 448, 231, 291, 259, 254, 233, 355, 248, 337, 211, 422, 229, 407, 215, 457);
    cliff(
      '#ebfbff',
      61,
      493,
      146,
      431,
      114,
      466,
      227,
      445,
      194,
      480,
      335,
      462,
      427,
      483,
      469,
      463,
      557,
      484,
      576,
      446,
      722,
      477,
      741,
      455,
      873,
      490,
      900,
      502,
      0,
      502,
    );
    for (let j = 0; j < 90; j++) {
      const x = 40 + ((j * 71) % 590),
        y = 232 + ((j * 39) % 226);
      if (y < abs(x - 300) * 1.12 + 118) continue;
      line(c, x, y, x + (x > 300 ? 9 : -9), y + 14, '#deeffd36', 2 + (j % 3));
    }
    for (let j = 0; j < 19; j++) {
      const x = j * 29,
        y = 468 + 21 * sin(j * 6.57),
        h = 29 + ((j * 27) % 62);
      cliff('#244665', x - 24, y, x, y - h, x + 24, y);
      cliff('#d7edf7', x - 13, y - h * 0.46, x, y - h, x + 13, y - h * 0.46, x + 2, y - h * 0.62);
    }
  }
  function mountain(c, k, t, still) {
    const art = buffer('ridge', 904, 506, ridge);
    const y = GROUND - 415 * k;
    c.drawImage(art, 0, y, 904, 421 * k);
    if (k > 0.82) {
      c.save();
      c.translate(301, y + 13);
      line(c, 0, 0, 0, -52, dark, 5);
      const flap = still ? 0 : 4 * sin(t * 0.19);
      shape(
        c,
        bright,
        [1, -51, 40, -54 + flap, 82, -49, 104, -55, 94, -39, 104, -24, 42, -25 + flap, 1, -21],
        2,
      );
      label(c, 'EXPO', 48, -37 + flap * 0.6, 22, dark, 75);
      c.restore();
    }
  }

  // Lo stesso orologio governa la discesa in scena e gli impatti dell'arbitro.
  const start = 39,
    interval = 31,
    size = 2.2,
    origin = 165,
    crest = 397;
  function track(target) {
    const flip = target < W / 2;
    const end = min(W - 132, (flip ? W - target : target) - 28);
    const duration = Math.round(max(53, min(81, (end - origin) / 13 + 8)));
    const last = start + duration + interval * (swatches.length - 1);
    return { flip, end, duration, last };
  }

  function bank(u) {
    return crest + (GROUND - crest) * (1 - (1 - u) ** 1.65);
  }
  function piste(c, end) {
    const points = [];
    for (let i = 0; i <= 30; i++) points.push(origin + ((end - origin) * i) / 30, bank(i / 30));
    shape(
      c,
      grad(c, crest, GROUND - crest, '#ecfbff', '#8ebae1'),
      [...points, end, GROUND + 6, 0, GROUND + 6, 0, crest + 34],
      3,
    );
    for (let j = 0; j < 3; j++) {
      c.beginPath();
      for (let i = 0; i < points.length; i += 2)
        c.lineTo(points[i], points[i + 1] + j * 9 * (1 - i / 60));
      c.strokeStyle = ['#ffffff', '#bcdef5', '#e7f8ff'][j];
      c.lineWidth = j ? 3 : 9;
      c.stroke();
    }
  }

  function booth(c, route, i, age, still) {
    const after = age - route.duration;
    if (age < 0 || after >= 26) return;
    const u = clamp(age / route.duration);
    const progress = 0.72 * u + 0.28 * u * u;
    const x = origin + (route.end - origin) * progress;
    const floor = bank(progress);
    const jump = still
      ? 0
      : after > 0
        ? abs(sin((after * PI) / 10)) * max(0, 19 - after * 0.71)
        : abs(sin(u * 3 * PI)) * 12;
    c.save();
    c.globalAlpha *= ease((age + 1) / 6) * (1 - ease((after - 12) / 14));
    dot(c, x, floor, 123, 14, '#14223e68');
    if (!still)
      for (let j = 0; j < 14; j++) {
        const p = ((age + 7 * j) % 28) / 28;
        const r = 6 + 20 * (1 - p);
        dot(
          c,
          x + (after >= 0 && j % 2 ? 1 : -1) * (65 + 116 * p),
          floor - 8 - 53 * p - 17 * sin(j),
          r,
          r,
          '#ecfaffc9',
        );
      }
    c.translate(x, floor - jump);
    if (!still)
      c.rotate(after > 0 ? sin(after * 0.32) * 0.07 : 0.08 * sin(PI * u) + 0.04 * sin(u * PI * 5));
    c.scale(size, size);
    model(c, swatches[i], still ? 0 : age * 0.64 + i * 6, adverts[i]);
    c.restore();
  }

  function scene(c, t, route, front = false) {
    const still = calm();
    c.save();
    if (route.flip) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }
    c.lineJoin = 'round';
    c.lineCap = 'round';
    if (!front) {
      const lift = ease((t - 12) / 30) * (1 - ease((t - route.last) / 23));
      c.save();
      c.globalAlpha *= ease(t / 5) * (1 - ease((t - route.last) / 24));
      box(c, 0, 0, W, 720, '#12375a3d');
      if (t < 45) {
        const plan = buffer('map', 774, 378, drawing, 1.5);
        c.save();
        c.globalAlpha *= 1 - ease((t - 21) / 24);
        const u = still ? 0 : ease((t - 13) / 29);
        c.translate(640 - 216 * u, 350 + 236 * u);
        c.transform(1 + 0.12 * u, 0, -0.8 * u, 1 - u * 0.77, 0, 0);
        dot(c, 0, 44, 432, 185, '#1019284f');
        const m = c.getTransform();
        if (m.a * m.d < m.c * m.b) c.scale(-1, 1);
        c.drawImage(plan, -387, -189, 774, 378);
        c.restore();
      }
      if (lift > 0.001) {
        if (still) c.globalAlpha *= lift;
        mountain(c, still ? 1 : lift, t, still);
        c.globalAlpha *= ease((lift - 0.78) / 0.22);
        piste(c, route.end);
      }
      c.restore();
    }
    // Gli stand passano davanti ai personaggi solo al termine della pista.
    for (let i = swatches.length - 1; i >= 0; i--) {
      const age = t - start - i * interval;
      const atFoot = age >= route.duration - 6;
      if (front === atFoot) booth(c, route, i, age, still);
    }
    c.restore();
  }

  function valanga({ D, fob, hit, sfx, S, training }) {
    return {
      pose: 'raise',
      update(t) {
        if (t === 1) {
          const route = (this.route = track(D.x));
          for (const layer of ['back', 'front'])
            fob({
              layer,
              life: route.last + 27,
              draw(c, o) {
                scene(c, o.t, route, layer === 'front');
              },
            });
        }
        const { flip, end, duration, last } = this.route;
        if (t >= start && t <= last - duration && (t - start) % interval === 0) sfx('whoosh');
        const elapsed = t - start - duration;
        const i = Math.floor(elapsed / interval);
        const bounce = elapsed % interval;
        // Quattro stand da tre urti, poi rimbalzo e colpo pesante. Totale originale di 14 colpi.
        const finale = i === swatches.length - 1;
        if (
          i >= 0 &&
          i < swatches.length &&
          (bounce === 0 || bounce === 10 || (!finale && bounce === 20))
        ) {
          const x = flip ? W - end : end;
          S.fx.dust(x, GROUND, bounce ? 3 : 9);
          if (Math.abs(D.x - x) <= 166 && D.y > -220) {
            if (finale && bounce === 10)
              hit(80, { heavy: true, launch: 13, word: 'VALANGA DI STAND!', wcol: '#ffffff' });
            else hit(training ? 16 : 15, { word: false, stop: 1, kb: 0.25 });
          }
        }
        return t > last + 18;
      },
    };
  }

  function rissa(c, u) {
    const route = track(1090);
    const t = 32 + u * (route.last - 12);
    c.save();
    c.scale(0.47, 0.47);
    c.translate(-W / 2, -GROUND);
    scene(c, t, route);
    scene(c, t, route, true);
    c.restore();
  }
  return { valanga, rissa };
})();
