'use strict';
// Accessori e numeri di scena condivisi da palestra, duelli e rissa.
const Effetti = (() => {
  const black = '#151019',
    cream = '#fff8e9',
    orange = '#ff781b';
  const quiet = () => typeof Movimento !== 'undefined' && Movimento.calm;
  function at(c, x, y, angle, s, draw) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(s, s);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    draw();
    c.restore();
  }
  function box(c, x, y, w, h, r, fill, line = 0) {
    rr(c, x, y, w, h, r);
    if (line) fs(c, fill, line);
    else {
      c.fillStyle = fill;
      c.fill();
    }
  }
  function oval(c, x, y, w, h, col, thick = 0, edge = black) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, TAU);
    if (col) {
      c.fillStyle = col;
      c.fill();
    }
    if (thick) {
      c.lineWidth = thick;
      c.strokeStyle = edge;
      c.stroke();
    }
  }
  function words(c, msg, x, y, size, color, width) {
    c.save();
    c.translate(x, y);
    const m = c.getTransform();
    if (m.a * m.d < m.b * m.c) c.scale(-1, 1);
    c.font = size + 'px ' + FONT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(msg, 0, 0, width);
    c.restore();
  }
  // Il coperchio resta aperto durante il ritorno. Solo il vinile gira su se stesso.
  function notebook(c, p) {
    const t = quiet() ? 0 : p.t;
    at(c, 0, 0, 0.12 * Math.sin(t * 0.21), 1, () => {
      const blue = '#74e5ff';
      // Scocca e cornice dello schermo
      c.save();
      c.transform(1, 0, 0.095, 1, 0, 0);
      box(c, -44, -42, 88, 58, 5, '#cbd9ee', 3.6);
      box(c, -41, -39, 82, 52, 3, '#151c32');
      box(c, -38, -34, 76, 43, 1, '#243b9c');
      oval(c, 0, -36.8, 1.3, 1.3, blue);
      // Il software da DJ non smette di suonare nemmeno in volo.
      for (let i = 0; i < 15; i++) {
        const h = 7 + 22 * Math.abs(Math.sin(t * 0.22 + i * 0.68));
        box(c, -34 + i * 4.6, 4 - h, 3.5, h, 1, i % 3 === 0 ? '#ff8b23' : blue);
      }
      words(c, p.back ? 'REWIND' : 'DJ', 0, -16, 16, 'white', 65);
      c.restore();
      c.beginPath();
      for (const [x, y] of [
        [-43, 14],
        [43, 14],
        [56, 36],
        [56, 41],
        [51, 44],
        [-51, 44],
        [-56, 41],
        [-56, 36],
      ])
        c.lineTo(x, y);
      c.closePath();
      fs(c, '#d7e4f0', 3.5);
      box(c, -54, 37, 108, 4, 1, '#748ca5');
      for (let j = 0; j < 3; j++) {
        const pitch = 6.5 + j * 0.42;
        for (let i = 0; i < 12; i++) box(c, (i - 6) * pitch, 17 + j * 4, pitch - 1.2, 3, 0.6, '#161b2c');
      }
      box(c, -14, 30, 28, 5, 1, '#91a7ba');
      box(c, 36, 38, 7, 2.4, 1, '#3fff89');
    });
  }
  function forbici(c, p) {
    const t = quiet() ? 6 : p.t;
    at(c, 0, 0, Math.sin(t * 0.15) * 0.15, 1, () => {
      const open = 0.15 + 0.22 * (1 + Math.sin(t * 0.46));
      for (const side of [1, -1]) {
        c.save();
        c.scale(1, side);
        c.rotate(-open);
        tile(
          c,
          'M-45 3 Q-19 -3 -12 -7 L6 -9 Q68 -10 97 6 L-8 9 L-29 12 Z',
          lacquer(c, 0, -12, 2, 11, '#62778f', '#fff', '#acbac7', '#536377'),
          black,
          3.8,
        );
        tile(c, 'M5 4 L95 5 L4 8Z', '#fff');
        pen(c, 'M23 -5 L18 2 M30 -5 L25 2', '#ffffffcc', 3);
        pen(c, 'M-13 1 L-32 3 Q-42 -14 -69 -10 C-98 -6 -87 24 -61 24 Q-34 25 -32 3', black, 18);
        pen(
          c,
          'M-13 1 L-32 3 Q-42 -14 -69 -10 C-98 -6 -87 24 -61 24 Q-34 25 -32 3',
          side > 0 ? '#eb321c' : '#f9701a',
          11,
        );
        pen(c, 'M-77 -6 Q-55 -17 -40 -3', '#ffbd97', 3);
        c.restore();
      }
      oval(c, 0, 0, 11, 11, '#b3c5ce', 3);
      oval(c, 0, 0, 6, 6, '#fff');
      pen(c, 'M-4 4 L4 -4', black, 3);
      if (open < 0.26) pen(c, 'M100 0 h16 M96 -9 l10 -9 M96 9 l10 9', cream, 4);
    });
  }
  function f24(c) {
    at(c, 0, 0, 0, 1, () => {
      tile(c, 'M-41 -52 H25 L42 -35 V53 H-41Z', '#fff', black, 3);
      tile(c, 'M25 -52 L42 -35 H25 Z', '#b2c5d6', black, 1.5);
      box(c, -36, -46, 56, 28, 2, '#17436b');
      words(c, 'F24', -8, -31, 26, '#fff', 52);
      for (let j = 0; j < 4; j++) {
        const y = -13 + j * 14;
        box(c, -35, y, 71, 4, 0, j === 2 ? '#fa8b36' : '#6aaac3');
        for (let i = 0; i < 6; i++)
          box(c, -35 + i * 12, y + 5, 10, 7, 0, i === 5 ? '#b7d992' : '#d9e3ea');
      }
      pen(c, 'M-34 46 H-4 M4 46 H34', '#224562', 2.2);
      at(c, 17, 18, -0.34, 1, () => {
        oval(c, 0, 0, 21, 12, '#fff9', 2.5, '#bc2c26');
        words(c, 'URGENTE', 0, 1, 11, '#bc2c26', 38);
      });
    });
  }
  function faldone(c) {
    at(c, 0, 0, 0, 1.62, () => {
      tile(c, 'M-27 4 L-45 -9 L-39 -25 L-16 -19Z', '#fff', black, 1.8);
      tile(c, 'M-5 -18 L8 -44 L24 -39 L9 -11Z', '#fff', black, 1.8);
      pen(c, 'M8 -38 L18 -34 M5 -34 L15 -30', '#6992aa', 1.8);
      drawFaldone(c);
    });
  }
  function vortice(c, x, y, t) {
    const q = quiet(),
      tm = q ? 27 : t,
      k = Math.min(1, t / 22, (170 - t) / 30);
    if (k <= 0) return;
    at(c, x, y, -0.21, Math.sqrt(k), () => {
      const g = c.createRadialGradient(0, 0, 20, 0, 0, 213);
      ['#02010a', '#150433', '#652598dd', '#43289697', '#32137700'].forEach((col, i) =>
        g.addColorStop(i / 4, col),
      );
      oval(c, 0, 0, 215, 211, g);
      for (let j = 0; j < 6; j++) {
        c.beginPath();
        for (let i = 0; i <= 58; i++) {
          const a = tm * 0.085 + (j * TAU) / 6 + i * 0.073,
            r = 56 + i * 2.22;
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8);
        }
        c.strokeStyle = ['#a69bff', '#ff725a', '#ffde90', '#cca9ff99', '#ffffffe0', '#a065ff'][j];
        c.lineWidth = 2 + (j % 3) * 1.9;
        c.stroke();
      }
      oval(c, 0, 0, 71, 71, '#04020d', 10, '#fb8024');
      oval(c, 0, 0, 69, 69, null, 4, '#fff8cd');
      for (const size of [166, 153, 129]) {
        c.beginPath();
        c.ellipse(0, 0, size, size * 0.2, 0, -0.32, Math.PI + 0.32);
        c.strokeStyle = size === 153 ? '#fffbd2' : size === 166 ? '#ff8b23' : '#ffb758';
        c.lineWidth = 8;
        c.stroke();
      }
      for (let j = 0; j < 9; j++) {
        const u = (tm * 0.013 + j / 9) % 1,
          a = tm * 0.064 + j * 2.4,
          r = 193 - 136 * u;
        at(c, Math.cos(a) * r, Math.sin(a) * r * 0.87, a * 0.65, 1.04 - u * 0.88, () => {
          if (j % 3 === 0) {
            drawCall(c, tm);
            return;
          }
          if (j % 3 === 1) {
            box(c, -28, -23, 56, 46, 5, '#fff', 3);
            box(c, -28, -23, 56, 13, 3, '#fd5127');
            words(c, ['LUN', 'MAR', 'MER', 'GIO', 'VEN', 'SAB', 'DOM'][j % 7], 0, 6, 22, black, 44);
          } else {
            box(c, -36, -14, 72, 28, 12, '#201535', 2);
            words(c, j === 2 ? 'MUTO' : '+ 1 ORA', 0, 1, 18, cream, 65);
          }
        });
      }
      if (t > 86) {
        at(c, 0, -3, 0.21, 1, () => {
          box(c, -47, -13, 94, 26, 11, '#e13a33');
          words(c, 'ESCI', 0, 1, 19, '#fff', 77);
          pen(c, 'M11 1 L15 24 L20 17 L27 30 L33 26 L26 13 L34 11 Z', black, 4);
          tile(c, 'M11 1 L15 24 L20 17 L27 30 L33 26 L26 13 L34 11 Z', '#fff');
        });
      }
    });
  }
  function conti(c, x, y, t) {
    const tm = quiet() ? 45 : t,
      k = Math.min(1, t / 18, (132 - t) / 27);
    if (k <= 0) return;
    at(c, x, y, 0, k, () => {
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        for (let j = 0; j <= 96; j++) {
          const a = (j / 96) * Math.PI * 6 + i * 0.14 + tm * 0.17;
          const x = (42 + j * 0.84) * Math.cos(a),
            y = -j * 3.1 + Math.sin(a) * 21;
          if (Math.sin(a) > 0) c.lineTo(x, y);
          else c.moveTo(x, y);
        }
        c.lineWidth = [25, 20, 3, 2][i];
        c.strokeStyle = [black, '#fffce7', '#77b6af', '#1d6b7880'][i];
        c.stroke();
      }
      for (let i = 0; i < 13; i++) {
        const u = (i / 13 + tm * 0.014) % 1,
          a = tm * 0.17 + 2.42 * i;
        at(
          c,
          (65 + 75 * u) * Math.cos(a),
          -u * 301 + 20 * Math.sin(a),
          0.38 * Math.cos(a),
          0.65 + u * 0.36,
          () => {
            if (i % 2) {
              oval(c, 0, 0, 15, 16, '#ffb024', 2);
              oval(c, 0, 0, 12, 12, '#ffdf67', 1.5, '#cc730d');
              words(c, '€', 0, 1, 20, '#9b4800', 18);
            } else {
              box(c, -16, -24, 32, 48, 1, '#fff', 2);
              pen(c, 'M-11 -17 H11 M-11 -12 H4 M-11 -7 H11 M-11 -2 H8 M-11 5 H11', '#669590', 2);
              words(c, 'IVA', 0, 14, 13, '#c24e23', 26);
            }
          },
        );
      }
    });
  }
  function cartello(c, x, y) {
    at(c, x, y, -0.035, 1, () => {
      box(c, -169, -37, 338, 84, 12, '#083a28', 4);
      box(c, -169, -43, 338, 82, 12, verde(c), 5);
      oval(c, -132, -3, 23, 23, '#fff');
      pen(c, 'M-144 -3 l9 10 16 -21', '#09713e', 6);
      words(c, 'I CONTI TORNANO', 26, 0, 37, '#fff', 245);
    });
  }
  function verde(c) {
    return lacquer(c, 0, -41, 0, 40, '#18a95b', '#067f44', '#00572c');
  }
  function onda(c, p) {
    const t = quiet() ? 0 : p.t;
    for (let j = 0; j < 4; j++) {
      c.beginPath();
      c.arc(-j * 23, 0, 69 + j * 10 + Math.sin(t * 0.25) * 6, -1.15, 1.15);
      c.strokeStyle = '#18255699';
      c.lineWidth = 14 - j * 2;
      c.stroke();
      c.strokeStyle = ['#fff', '#81faff', '#38c5ff', '#b99bff'][j];
      c.lineWidth = 9 - j * 1.6;
      c.stroke();
    }
  }
  // Il bacino oscilla alla stessa frequenza della sella di Gianni.
  function cavalcata(t) {
    return quiet() ? 0 : Math.sin(0.36 * t) * 7;
  }
  function raptor(c, x, t) {
    const b = cavalcata(t),
      a = quiet() ? 0 : Math.sin(t * 0.36);
    const teal = '#10a488',
      dark = '#063b3b',
      belly = '#ffce62';
    at(c, x, GROUND, 0, 1, () => {
      oval(c, -24, -5, 146, 11, '#21152f4d');
      function leg(front) {
        const dir = front ? 1 : -1,
          u = dir * a,
          lift = quiet() ? 0 : Math.max(0, dir * Math.cos(0.36 * t)) * 31;
        const kx = -14 + u * 42,
          ky = -72 + lift * 0.5 + b,
          fx = -33 + u * 76,
          fy = -9 - lift;
        const shape =
          'M-39 ' +
          (-110 + b) +
          ' L' +
          kx +
          ' ' +
          ky +
          ' L' +
          (fx - 24) +
          ' ' +
          (fy - 22) +
          ' L' +
          fx +
          ' ' +
          fy +
          ' h37';
        pen(c, shape, black, 31);
        pen(c, shape, front ? teal : dark, 23);
        at(c, fx, fy, 0, 1, () => {
          tile(c, 'M-9 -13 L15 -18 Q30 -22 44 -10 L49 5 H-11Z', '#f96314', black, 3);
          tile(c, 'M-13 0 L49 0 Q58 6 46 10 H-13Z', cream, black, 3);
          pen(c, 'M18 -17 l-5 8 M27 -16 l-4 8', cream, 3);
          tile(c, 'M31 -19 Q26 -43 49 -38 Q32 -33 42 -20Z', cream, black, 3);
        });
      }
      leg(false);
      at(c, 0, b, 0, 1, () => {
        const back =
          'M-62 -141 C-137 -142 -162 ' +
          (-88 - b) +
          ' -257 ' +
          (-154 + 2 * b) +
          ' Q-199 -55 -78 -93 C-25 -37 59 -82 91 -133 L123 -159 L91 -197 Q40 -136 -62 -141Z';
        tile(c, back, lacquer(c, 0, -169, -12, -80, '#b4e540', '#1db499', '#078475'), black, 5);
        tile(
          c,
          'M-220 -125 Q-158 -72 -72 -102 Q-28 -74 40 -112 Q69 -115 105 -170 Q73 -81 6 -78 Q-48 -68 -78 -96 Q-163 -73 -220 -125Z',
          belly,
        );
        for (let j = 0; j < 7; j++) {
          const dx = -144 + j * 30,
            dy = -120 - j * 2;
          tile(c, 'M' + dx + ' ' + dy + ' l13 -23 10 21 -10 19Z', dark);
        }
        tile(c, 'M-88 -151 Q-42 -133 19 -154 L16 -115 Q-26 -97 -83 -118Z', '#974329', black, 4);
        pen(c, 'M-83 -145 Q-28 -128 16 -147', orange, 6);
        pen(c, 'M52 -113 q24 7 28 -12 l21 9', black, 17);
        pen(c, 'M52 -113 q24 7 28 -12 l21 9', teal, 11);
        pen(c, 'M98 -119 l14 4 m-17 1 11 8', black, 4);
        at(c, 108, -174, -0.1 + 0.06 * a, 1, () => {
          tile(
            c,
            'M-27 4 Q-34 -58 5 -54 Q33 -55 46 -30 L97 -25 Q121 -12 108 11 L54 19 L96 37 Q87 64 37 38 L1 26Z',
            teal,
            black,
            5,
          );
          tile(c, 'M21 10 Q51 15 109 10 L98 33 Q91 55 35 33Z', '#6e2232', black, 3);
          const jaw = quiet() ? 0 : Math.sin(t * 0.3) * 4;
          for (let j = 0; j < 7; j++) {
            const u = 32 + j * 11;
            tile(c, 'M' + u + ' 12 l6 ' + (j % 2 ? 14 : 10) + ' l6 -11Z', cream, black, 1.3);
          }
          at(c, 31, 20, 0.17 + jaw * 0.022, 1, () => {
            tile(c, 'M0 10 Q28 -2 69 5 Q76 33 0 17Z', belly, black, 3);
            tile(c, 'M15 5 Q43 -4 52 4 L49 10 H15Z', '#fc6a69');
          });
          oval(c, 12, -23, 18, 21, '#fff', 3);
          oval(c, 19, -22, 7, 13, black);
          oval(c, 22, -28, 3, 4, '#fff');
          oval(c, 92, -8, 5, 4, dark);
          pen(c, 'M-9 -45 Q4 -56 32 -39', dark, 6);
          tile(c, 'M-34 -43 Q-38 -78 -4 -76 Q28 -79 40 -49 L79 -46 Q72 -32 24 -41Z', orange, black, 4);
          words(c, 'MAG', 1, -57, 20, black, 52);
        });
      });
      leg(true);
    });
  }
  return { notebook, forbici, f24, faldone, vortice, conti, cartello, onda, raptor, cavalcata };
})();
