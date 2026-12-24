'use strict';
// =============================================================
//  VENDICATORI D'UFFICIO: caricature dei colleghi.
//  Testa parametrica: forma del viso (H), occhi, sopracciglia, naso,
//  bocca, barba, acconciatura e accessori (P). Corpo: proporzioni (look)
//  e forma del busto (P.torso). Usa i disegni di base di js/chars.js.
// =============================================================

// ---------- forma della testa ----------
// w larghezza · top altezza cranio · jaw lunghezza mascella · jw larghezza mascella
// tw larghezza fronte · sq/sqTop squadratura (2 = tondo, 3+ = squadrato)
// chin mento a punta · fwd mascella spinta in avanti (vista di 3/4)
const HEAD0 = { w: 1, top: 1, jaw: 1, jw: 1, tw: 1, sq: 2, sqTop: 2, chin: 0, fwd: 0.1 };
// Ritratti a tre quarti. Coordinate locali in centesimi di raggio.
// L'asse del naso passa fra i due occhi. Il lato in profondità è più stretto.
const CARICATURA = (() => {
  const ink = '#241927',
    sepia = '#633238',
    ice = '#f5fbff';
  const cache = new Map();
  function mix(h, k, t) {
    const rgb = (x) =>
      x.startsWith('#')
        ? [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16))
        : x.match(/[0-9.]+/g).map(Number);
    let a = rgb(h),
      b = rgb(k);
    return (
      'rgb(' +
      a
        .slice(0, 3)
        .map((v, i) => Math.round(v + (b[i] - v) * t))
        .join(',') +
      ')'
    );
  }
  function paint(c, L, ex, P, H, flip, tm) {
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.scale(H.w, 1);
    function stops(g, a) {
      a.forEach((v, i) =>
        Array.isArray(v) ? g.addColorStop(...v) : g.addColorStop(i / (a.length - 1), v),
      );
      return g;
    }
    const grad = (x, y, u, v, ...a) => stops(c.createLinearGradient(x, y, u, v), a);
    const ball = (x, y, r, ...a) => stops(c.createRadialGradient(x, y, 0, x, y, r), a);
    const path = (p, fill, edge, w = 3) => {
      const z = typeof p === 'string' ? new Path2D(p) : p;
      if (fill) {
        c.fillStyle = fill;
        c.fill(z);
      }
      if (edge) {
        c.strokeStyle = edge;
        c.lineWidth = w;
        c.stroke(z);
      }
      return z;
    };
    const arc = (p, col, w = 2) => path(p, null, col, w);
    const dot = (x, y, r, h, col, edge, w = 3, a = 0) => {
      let p = new Path2D();
      p.ellipse(x, y, r, h, a, 0, Math.PI * 2);
      return path(p, col, edge, w);
    };
    const clip = (z, fn) => {
      c.save();
      c.clip(z);
      fn();
      c.restore();
    };
    const at = (x, y, s, t, fn) => {
      c.save();
      c.translate(x, y);
      c.scale(s, t);
      fn();
      c.restore();
    };
    const fog = (x, y, r, h, col) =>
      at(x, y, r, h, () => dot(0, 0, 1, 1, ball(0, 0, 1, col, col.slice(0, 7) + '00')));
    const skin = L.skin,
      flame = mix(skin, '#ffecbb', 0.54),
      pink = mix(skin, '#d94c3e', 0.38),
      shadow = mix(skin, '#74213c', 0.48);
    const hair = P.hair,
      dark = mix(hair, '#0e071c', 0.68),
      glint = mix(hair, P.hairHi || '#ffe4bd', 0.46);
    const light = flip ? 1 : -1;
    const silk = (y = -115, b = -26) =>
      grad(light * 45, y, -light * 15, b, dark, [0.31, glint], [0.54, hair], dark);
    const style = P.hairT,
      J = H.jaw * 100 + H.chin * 35,
      C = H.fwd * 150,
      wide = H.jw * 91,
      ht = H.top * 100,
      square = H.sq > 2.65;
    const hot = ex === 'attack' || ex === 'ult',
      pain = ex === 'hurt',
      win = ex === 'win',
      ko = ex === 'ko',
      angry = hot || ex === 'block';
    const base = `M-98 -2 C-102 -${ht * 0.65} -60 -${ht} 0 -${ht} C68 -${ht} 99 -${0.62 * ht} 98 -7
   C97 10 101 17 97 32 Q${square ? 96 : wide} ${J * 0.87} ${C + (square ? 51 : 30)} ${J - 4}
   Q${C + 5} ${J + 6} ${C - 20} ${J - 1} C${-wide} ${J * 0.84} -98 55 -98 -2Z`;
    // Capelli dietro la testa
    const long = ['long', 'sweep', 'bangs'].includes(style);
    function curl(x, y, r) {
      dot(x, y, r, r * 0.94, ball(x - 4, y - 8, r * 1.35, glint, hair, dark), ink, 3.8);
      at(x, y, r / 20, r / 20, () => {
        arc('M-16 -3 Q-12 -21 7 -14', '#ffecc444', 2.4);
        arc('M10 9 C16 0 7 -10 -2 -5 Q-11 0 -5 5', dark, 2.4);
      });
    }
    if (long) {
      const l = style === 'sweep' ? 119 : 148;
      path(
        `M-114 16 Q-121 -106 -21 -108 Q107 -117 106 -7 C107 62 100 101 121 ${l - 12} Q117 ${l + 8} 56 ${l - 4} L8 89 L-50 ${l + 8} Q-104 ${l + 15} -130 ${l - 12} Q-115 106 -114 16Z`,
        grad(-120, 0, 110, 0, hair, dark, '#100d20', hair),
        ink,
        5.5,
      );
      arc('M95 40 Q88 88 105 115', glint, 2);
    }
    if (style === 'bun') {
      for (const [x, y, r] of [
        [-90, -80, 33],
        [-66, -99, 32],
        [-106, -56, 24],
        [-96, -91, 28],
        [-67, -76, 28],
      ])
        curl(x, y, r);
      path('M-108 -53 Q-105 -96 -52 -103 L-47 -78 L-83 -36Z', '#bc2034', ink, 4);
    }
    if (style === 'curls')
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 11; i++) {
          const a = -3.25 + i * 0.312,
            rr = j ? 100 : 111;
          curl(Math.cos(a) * rr - 7, Math.sin(a) * (rr + 3) - 8, 21 + Math.sin(i * 4 + j) * 5);
        }
    if (!long) dot(93, 13, 13, 20, shadow, ink, 4);
    // Mento, zigomi e luce riflessa
    const skull = path(
      base,
      ball(
        31 * light,
        -34,
        153,
        flame,
        [0.47, skin],
        [0.74, mix(skin, '#bc5441', 0.33)],
        [0.93, shadow],
        mix(skin, '#c27d95', 0.64),
      ),
      ink,
      6,
    );
    clip(skull, () => {
      path(`M-108 -80 Q-103 29 -41 65 Q26 ${J + 28} 111 21 V170 H-122Z`, '#74213b23');
      arc(base, '#ffefcc99', 11);
      arc(`M-86 10 Q-68 ${J * 0.76} -5 ${J - 8}`, '#e981724d', 7);
      fog(23, 46, 54, 24, '#ffe9b563');
      for (let i = 0; i < 2; i++) {
        const x = i ? 76 : -27;
        fog(x, 27, i ? 26 : 41, 23, P.blush ? '#ef494598' : '#e959465d');
        dot(x - 4, 18, i ? 8 : 13, 3, '#fff4cf62', null, 0, -0.12);
      }
      if (P.freckles)
        for (let i = 0; i < 24; i++)
          dot(
            (i % 2 ? -26 : 69) + Math.cos(i * 13.8) * 16,
            22 + 8 * Math.sin(i * 3.7),
            1.25 + (i % 3) * 0.34,
            1.3,
            '#9b3a31b0',
          );
      if (P.shine) {
        fog(light * 27, -ht * 0.65, 43, 32, '#fff1c8b3');
        dot(light * 29, -ht * 0.7, 15, 7, '#fff5dbb0', null, 0, 0.4 * light);
        dot(light * 48, -ht * 0.57, 4, 3, '#fff9e3b0');
      }
      if (P.wrinkles)
        for (let j = 0; j < 2; j++)
          at(12, -54 - 9 * j, 1 - j * 0.25, 1, () => {
            arc('M-35 -1 Q-6 4 25 -2', '#a847304d', 2);
            arc('M-35 1 Q-6 6 25 0', '#fff2c876', 1.8);
          });
    });
    const beard = P.beard,
      bc = P.beardCol || hair;
    if (beard) {
      const full = beard === 'full',
        stubble = beard === 'stubble';
      const y = full ? J + 36 : J + 5;
      const cheek = `M-96 -2 Q-75 0 -67 20 Q-55 43 -13 38 Q17 33 32 34 Q66 39 85 27 L98 9 Q104 ${y - 16} ${full ? 60 : 43} ${y - 3} Q22 ${y + 9} -9 ${y - 3} Q-96 ${y - 27} -92 -2Z`;
      const side = full
        ? cheek
        : cheek.slice(0, cheek.indexOf('Q104')) +
          (square
            ? ' Q95 86 76 101 Q39 131 -26 108 Q-92 85 -96 -2Z'
            : ' Q97 73 59 96 Q33 117 -19 101 Q-93 84 -96 -2Z');
      const shape = full
        ? side
        : 'M-98 -2 Q-73 1 -63 23 Q-47 41 -15 37 Q19 31 37 34 Q80 41 98 9 L97 32 ' +
          base.slice(base.indexOf('Q', base.indexOf('97 32')));
      if (stubble) {
        c.save();
        c.clip(skull);
      }
      const fringe = path(
        shape,
        stubble
          ? '#49243430'
          : grad(-78, 19, 32, y, bc, mix(bc, '#08051b', 0.48), mix(bc, '#987069', 0.24), bc),
        stubble ? null : ink,
        4.7,
      );
      clip(fringe, () => {
        for (let i = 0; i < 138; i++) {
          const x = ((i * 75.218 + Math.sin(7 * i) * 5 + 8) % 196) - 95,
            b = 18 + ((i * 37.618 + Math.cos(i * 13) * 4) % (y - 16));
          if (b < 77 && x > -18 && x < 68) continue;
          arc(
            `M${x} ${b} l${(20 - x) * 0.044} ${stubble ? 2.3 : full ? 12 : 5}`,
            stubble ? '#40263a77' : i % 3 ? '#ffcda62c' : '#100c2166',
            stubble ? 1.55 : 1.9,
          );
        }
      });
      if (stubble) c.restore();
      if (!stubble) {
        at(24, 56, 1, J / 108, () =>
          path(
            'M-42 -7 Q-31 -32 2 -23 Q38 -26 43 -4 Q38 25 4 24 Q-34 24 -42 -7',
            grad(0, -20, 0, 23, shadow, skin, shadow),
          ),
        );
        path('M-21 49 Q-9 30 23 30 Q55 27 68 45 Q46 39 25 42 Q-5 40 -21 49', bc);
      }
    }
    if (!beard || beard === 'stubble') arc(base, ink, 4.9);
    // Orecchio sul bordo del cranio.
    if (!P.hideEar) {
      const s = P.earOut ? 1.19 : 1;
      at(-87, 11, s, s, () => {
        path(
          'M12 -8 C-6 -42 -38 -22 -23 10 Q-10 33 10 18',
          grad(-20, -23, 10, 20, flame, pink, skin),
          ink,
          5,
        );
        path('M-13 6 C-26 -13 -3 -20 2 -2 Q-10 -5 -5 9 Q-2 14 2 10', shadow, sepia, 2.4);
        arc('M-22 -8 Q-20 -21 -9 -19', '#ffe5b6', 3);
      });
      if (P.earring) dot(-86, 32, 7, 9, grad(-93, 25, -81, 38, '#fff2bf', P.earring, '#956033'), ink, 3);
    }
    // Occhi e sopracciglia
    const center = 22,
      eyes = [
        [-17, -7, 1],
        [58, -10, 0.81],
      ];
    const metal = grad(-9, -25, 0, 28, '#ebffff', '#64778a', '#253249', '#abc6d9');
    for (const [x, y, s] of eyes) {
      const far = x > center,
        d = far ? -1 : 1,
        sz = P.es || 1;
      fog(x, y - 5, 38 * s, 29, '#7e302c70');
      at(x, y, d * s * sz, sz, () => {
        const closed = win || ex === 'blink' || (ex === 'normal' && P.eye === 'happy');
        if (ko) {
          dot(0, 0, 23, 20, '#fff4e0', ink, 3);
          c.save();
          c.rotate(tm * 0.23);
          arc('M0 0 C-11 -7 -12 12 1 11 C22 11 19 -16 2 -16 Q-15 -16 -18 -3', ink, 3.6);
          c.restore();
        } else if (pain || closed) {
          const p = pain ? 'M-15 -14 L13 1 L-17 10' : 'M-20 1 Q-5 -23 17 -2';
          at(0, 4, 1, 1, () => arc(p, '#ffefc3a0', 6));
          arc(p, ink, 6.6);
          if (P.lashes) arc('M-15 -3 l-9 -6 M-10 -7 l-6 -7', ink, 3.5);
        } else {
          const lid = (P.lid || 0) * 30 + (angry ? 3 : 0);
          const shape = angry
            ? 'M-23 -10 Q-6 -12 20 -3 C22 19 -12 23 -20 8 Q-24 0 -23 -10Z'
            : `M-22 1 Q-20 ${-24 + lid} 0 ${-21 + lid} Q19 ${-21 + lid} 21 3 C18 23 -15 24 -22 5Z`;
          const eye = path(
            shape,
            grad(0, -17, 0, 18, '#8e7780', '#fff8e9', '#fffcf6', '#efcebd'),
            ink,
            3.3,
          );
          clip(eye, () => {
            let ix = (far ? -1 : 1) * (5 + (P.gaze || 0) * 9) + (far ? 2 : 0),
              iy = (P.gazeY || 0) * 8 + 1.5 + lid * 0.28;
            const ir = P.iris || '#754029';
            dot(
              ix,
              iy,
              12.4,
              14.4,
              grad(ix, iy - 10, ix, iy + 11, ink, ir, mix(ir, '#ffeba0', 0.38)),
              ink,
              2.3,
            );
            dot(ix, iy - 1, 7.3, 9, '#17101c');
            dot(ix + light * d * 4.3, iy - 6, 4.3, 4, ice);
            dot(ix - light * d * 4.3, iy + 5, 1.8, 1.8, '#fff5ca');
          });
          arc(
            angry
              ? 'M-23 -11 Q-6 -11 20 -3'
              : `M-22 1 Q-20 ${-24 + lid} 0 ${-21 + lid} Q19 ${-21 + lid} 21 3`,
            ink,
            4.8,
          );
          if (P.lashes) path('M-15 -12 Q-24 -9 -32 -17 Q-31 -5 -20 1 L-27 -2 L-17 5Z', ink);
        }
        if (P.bags || P.crow) arc('M-19 14 Q-6 23 9 19', '#9c503c99', 2.3);
        if (P.crow) arc('M-27 4 L-34 7 M-26 8 L-31 13', '#86361f88', 1.7);
      });
      if (!ko) {
        const B = P.brow || {},
          up = (B.raise?.[far ? 1 : 0] || 0) * 95,
          dy = angry ? 13 : pain ? -10 : win ? -6 : (B.tilt || 0) * 19;
        at(x, y - 27 - up + (angry ? 6 : 0), d * s, 1, () => {
          let a = `M-27 1 Q-13 ${-13 - dy * 0.42} 22 ${dy - 5} L24 ${dy + 1} Q21 ${dy + 6} 14 ${dy + 5} Q-10 ${-4 - dy * 0.21} -27 4Z`;
          c.scale(1, 0.7 + 0.34 * (B.w || 1));
          path(a, B.col || dark, ink, 2.2);
          arc(`M-14 -4 Q-4 -6 15 ${dy - 2}`, '#fff3d530', 1.5);
        });
      }
    }
    // Bocca animata e naso
    const wideSmile = P.mouth === 'grin' || win,
      open =
        (hot && !['crest', 'sweep', 'cap', 'messy', 'short'].includes(style)) ||
        ex === 'ult' ||
        (P.talk && ex === 'normal' && Math.floor(tm / 12) % 2);
    const lips = P.lip || '#b5524a';
    at(center + 2, 54 + (J - 100) * 0.29, Math.min(P.mouthW || 1, 1.25), Math.min(1.15, J / 106), () => {
      let line = ko
        ? 'M-17 2 Q-7 -6 2 1 T21 0'
        : pain
          ? 'M-28 7 Q-10 -17 24 -2 L19 7 Q-6 0 -28 7Z'
          : open
            ? 'M-26 -5 Q-4 -20 23 -10 C36 -3 26 21 12 23 Q-21 28 -26 -5Z'
            : ex === 'attack'
              ? 'M-26 -5 Q-11 -1 23 -10 Q29 -4 23 5 Q-6 14 -26 -5Z'
              : ex === 'block'
                ? 'M-23 4 Q-5 -12 21 -4 L20 5 Q3 -2 -23 4Z'
                : wideSmile
                  ? 'M-33 -8 Q-4 0 30 -11 Q25 16 6 17 Q-20 19 -33 -8Z'
                  : P.mouth === 'flat'
                    ? 'M-19 3 Q-2 -3 18 2'
                    : P.mouth === 'o'
                      ? 'M-9 1 C-13 -13 11 -16 10 -1 Q6 14 -9 1Z'
                      : P.mouth === 'smirk'
                        ? 'M-25 -5 Q-10 10 19 1'
                        : 'M-20 -3 Q-4 13 21 -5';
      const filled = line.endsWith('Z');
      if (!beard) fog(2, filled ? 20 : 11, 18, 6, '#90333770');
      if (P.lip && !ko) arc(line, lips, 9);
      const mouth = path(line, filled ? '#491427' : null, '#3b1725', 4.2);
      if (filled && (P.mouth !== 'o' || open || win || pain || angry))
        clip(mouth, () => {
          dot(4, 23, 21, 14, grad(0, 10, 0, 28, '#ff7b84', '#c53555'), ink, 1.7);
          path(
            open ? 'M-32 -21 H31 L25 -5 Q-2 2 -24 -2Z' : 'M-40 -18 H34 L25 1 Q-6 15 -31 2Z',
            grad(-32, 0, 25, 0, '#eac6af', '#fffefa', '#f9f8ef', '#dcb69f'),
            '#572632',
            1.8,
          );
          if (wideSmile && !open) arc('M-13 6 l-1 -3 M2 7 v-4 M16 6 l1 -4', '#ad706455', 1.4);
        });
      if (filled) arc(line, '#401924', 3.3);
      if (P.dimples || P.smileLines)
        arc('M-39 -2 Q-39 -9 -31 -13 M26 -15 Q34 -13 35 -7', '#813425a0', 2.3);
    });
    at(24, 20, (P.nose || 1) * (P.noseT === 'potato' ? 1.09 : 1), P.nose || 1, () => {
      const long = P.noseT === 'long' || P.noseT === 'hook';
      fog(4, 10, 23, 10, '#7e263080');
      path(
        long
          ? 'M-7 -25 Q-2 -9 -12 2 Q-17 9 -5 12 L20 8 L4 -22Z'
          : 'M-6 -20 Q-5 -6 -15 0 Q-16 8 -6 10 L14 7 L5 -18Z',
        grad(-15, 0, 9, 0, '#74213548', '#fba77600'),
      );
      const p = long
        ? 'M3 -24 Q9 -10 19 -3 Q25 2 19 6 Q7 14 -6 9 Q-15 9 -11 2'
        : 'M2 -10 C19 -13 22 5 10 9 Q2 13 -8 8 Q-17 8 -13 0';
      path(p, ball(6, -6, 19, flame, P.noseCol || pink, shadow), '#71302c', 2.7);
      dot(-5, 7, 3.8, 1.7, '#78332a');
      dot(7, -4, 5, 2.8, '#fff2c48c');
    });
    // Attaccatura e ciocche. Ombra della frangia sulla fronte.
    const rec = style === 'dome',
      buzz = style === 'buzz',
      fade = style === 'crest' || style === 'short' || style === 'pomp';
    const cap =
      style === 'short'
        ? 'M-107 -140 H106 L99 -19 L88 -34 Q74 -79 49 -82 Q21 -66 -14 -79 Q-61 -100 -72 -17 L-92 -1Z'
        : rec
          ? 'M-107 -62 Q-80 -51 -84 -17 L-87 3 L-107 4Z M105 -55 Q94 -38 95 -14 L104 -5Z'
          : 'M-110 -160 H116 V-5 L91 -16 Q86 -32 81 -49 Q51 -46 13 -54 Q-15 -61 -52 -49 Q-62 -40 -65 -13 L-75 4 L-86 -6 L-109 -8Z';
    if (style !== 'my8')
      clip(skull, () => {
        c.save();
        c.scale(1, H.top);
        if (!rec && !buzz) {
          at(0, 6, 1, 1, () => path(cap, '#72233144'));
        }
        c.globalAlpha = rec ? 0.44 : buzz ? 0.48 : fade ? 0.66 : 1;
        const z = rec
          ? path(cap, grad(-90, -60, -90, -10, '#634f4000', '#634f4088', '#493632'))
          : path(cap, silk(-135, -16), dark, 2.4);
        if (buzz || fade || rec)
          clip(z, () => {
            for (let j = 0; j < 175; j++) {
              const x = ((j * 31.814) % 195) - 100,
                y = -99 + ((j * 13.657) % 99);
              arc(`M${x} ${y} l1 -2`, '#180f2588', 1.45);
            }
          });
        if (!buzz && !rec) {
          for (let j = 0; j < 5; j++)
            at(-j * 4, -j * 4, 1, 1, () => arc('M-65 -37 Q-70 -66 -28 -70', '#ffdaa523', 2));
          arc('M-96 -5 Q-100 -64 -62 -75', '#fff3ca55', 3);
        }
        c.restore();
      });
    const lock = (p, q, hi = glint, l = 4.2) => {
      path(p, silk(), ink, l);
      if (q) {
        arc(q, hi, 4);
        at(0, 5, 1, 1, () => arc(q, '#fff0c52d', 1.9));
      }
    };
    if (style === 'spiky') {
      lock(
        'M-96 -13 Q-113 -35 -117 -53 L-99 -51 Q-122 -73 -126 -99 L-86 -86 L-108 -119 L-57 -108 L-77 -143 Q-47 -144 -9 -125 L-16 -143 Q24 -138 46 -112 Q69 -119 89 -105 L75 -97 Q100 -82 92 -53 Q74 -73 47 -66 Q12 -58 -5 -72 Q-67 -73 -72 -17 L-83 -6Z',
        'M-104 -91 Q-86 -79 -60 -81 M-58 -128 Q-15 -97 24 -96 M22 -111 Q39 -94 64 -89',
        '#f0c678',
      );
      path('M-98 -75 Q-57 -59 5 -72 Q-62 -82 -80 -103 L-69 -85 L-98 -92Z', '#72401f70');
      arc('M-88 -37 Q-79 -68 -54 -66 M-50 -106 Q-19 -78 19 -81 M52 -106 Q79 -98 84 -73', '#76411e', 3);
    }
    if (style === 'short') {
      lock(
        'M-79 -59 Q-66 -99 -15 -102 Q28 -111 72 -80 Q53 -87 37 -81 Q13 -72 -10 -83 Q-53 -98 -79 -59Z',
        'M-55 -86 Q-39 -97 -20 -95 M-13 -96 Q9 -101 27 -92',
        '#85644d',
      );
      arc('M-9 -87 l9 -5 M8 -85 l8 -6 M25 -87 l6 -4', '#dfb18880', 2);
    }
    if (style === 'pomp') {
      lock(
        'M-88 -46 C-101 -104 -52 -139 -6 -139 Q44 -156 90 -129 C122 -113 111 -68 82 -60 Q65 -72 23 -65 Q-32 -54 -59 -69 L-71 -38Z',
        'M-73 -81 Q-40 -136 25 -124 M-49 -86 Q24 -122 83 -98 M64 -125 Q91 -118 94 -99',
        '#685041',
      );
      arc('M-25 -78 Q18 -82 51 -77 M0 -133 Q47 -141 74 -119', '#fbd3a645', 2.4);
    }
    if (style === 'crest') {
      lock(
        'M-80 -52 L-89 -119 Q-66 -96 -54 -95 Q-77 -130 -67 -151 L-30 -117 Q-49 -160 -34 -168 L-4 -126 Q-7 -160 12 -170 L24 -120 Q42 -158 62 -152 L56 -113 Q77 -128 96 -116 L75 -94 L102 -85 Q82 -55 54 -63 Q-10 -81 -47 -63 L-62 -41Z',
        'M-63 -130 Q-42 -93 -27 -90 M-28 -148 L-6 -100 M10 -152 L17 -107 M52 -140 L40 -108',
        '#635168',
      );
      arc('M-2 -94 Q31 -84 66 -88', '#eedbff48', 3);
    }
    if (style === 'messy') {
      lock(
        'M-98 -15 L-114 -54 L-98 -48 L-108 -90 L-88 -81 Q-93 -118 -74 -131 L-63 -111 Q-38 -144 -3 -133 L-13 -121 Q18 -136 57 -125 L44 -117 Q91 -116 101 -80 L89 -85 L102 -50 L84 -58 L76 -36 L47 -63 L50 -37 Q24 -50 12 -67 L-1 -46 L-19 -65 L-42 -45 L-46 -60 Q-69 -48 -76 -7Z',
        'M-74 -106 Q-61 -77 -43 -83 M-34 -107 Q-15 -82 3 -82 M18 -101 Q47 -112 71 -93',
        '#725446',
      );
    }
    if (style === 'curls') {
      for (let i = 0; i < 8; i++) {
        const a = i * 0.36 - 3;
        curl(Math.cos(a) * 86, Math.sin(a) * 74 - 22, 16 + 4 * Math.sin(i * 4));
      }
      for (let i = 0; i < 5; i++) curl(-73 + 35 * i, -89 + 14 * Math.cos(i * 1.6), 20);
    }
    if (long) {
      const l = style === 'sweep' ? 112 : 143;
      lock(
        `M-6 -97 Q-75 -29 -69 12 Q-58 84 -78 ${l} Q-94 ${l - 4} -111 ${l - 22} Q-100 82 -110 9 Q-127 -100 -36 -106Z`,
        null,
      );
      for (let i = 0; i < 3; i++)
        at(-i * 10, 3 * i, 1, 0.91 - i * 0.04, () =>
          arc('M-46 -81 C-103 -40 -61 37 -81 116', i === 1 ? glint : '#ffffff33', i === 1 ? 4 : 2),
        );
      if (style === 'bangs') {
        lock(
          'M-87 -49 C-76 -118 40 -134 92 -71 L101 -38 L81 -41 L74 -65 L73 -37 L51 -39 L43 -57 L43 -38 L7 -39 L2 -63 L-4 -38 L-44 -39 L-45 -63 L-54 -37 L-73 -33Z',
          'M-61 -60 Q-59 -76 -42 -84 M-29 -77 L-33 -52 M19 -87 L24 -53 M51 -85 L63 -57',
        );
        arc('M-22 -100 Q27 -112 61 -88', '#ffd19e65', 3);
      } else if (style === 'sweep') {
        lock(
          'M-79 -63 Q-17 -148 79 -90 Q106 -78 96 -33 C72 -68 5 -39 -37 -74 L-57 -49Z',
          'M-46 -79 Q19 -109 79 -70 M-26 -73 Q15 -60 59 -63',
          '#ffb96a',
        );
      } else {
        lock(
          'M-64 -75 Q-24 -125 38 -102 C74 -99 107 -79 100 -29 Q67 -66 11 -65 Q-22 -66 -39 -82 L-61 -45Z',
          'M-27 -90 Q38 -93 78 -69',
          '#5e526e',
        );
      }
    }
    if (P.band) {
      path(
        'M-95 -51 Q-23 -72 93 -64 L96 -48 Q0 -53 -92 -35Z',
        grad(-96, 0, 96, 0, '#841634', P.band, '#ff5538', '#bc143a'),
        ink,
        4,
      );
      arc('M-92 -45 Q-18 -62 92 -57', '#fff1d2', 3.3);
      arc('M-68 -60 Q-41 -82 -19 -87 M-77 -59 Q-66 -85 -45 -97', glint, 2.8);
      arc('M69 -75 C100 -65 60 -49 91 -29', dark, 6);
    }
    if (P.cap) {
      const hat = grad(-80, -94, 60, -36, '#232438', '#525067', '#1e2133', '#15141d');
      path('M-97 -8 Q-113 -95 -21 -108 Q70 -121 95 -55 Q-28 -52 -97 -8Z', hat, ink, 5);
      arc('M-10 -106 Q-41 -98 -44 -34 M-10 -106 Q22 -101 31 -48', '#151224b0', 3);
      dot(-9, -107, 10, 5, '#4e4b58', ink, 3);
      arc('M-92 -46 Q-69 -97 -30 -98', '#b4cfe058', 3);
      path(
        'M-72 -29 Q42 -66 106 -56 L140 -37 Q123 -26 83 -31 Q28 -46 -72 -29Z',
        grad(0, -54, 0, -30, '#51516a', '#131325'),
        ink,
        4.2,
      );
      arc('M91 -39 Q121 -35 134 -38', '#969cb5', 2);
      at(23, -76, flip ? -1 : 1, 1, () => {
        path('M-25 -12 H25 V12 H-25Z', '#fffbf2', ink, 1.8);
        c.font = '900 17px Arial';
        c.fillStyle = ink;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('MAG', 0, 1);
      });
    }
    if (P.glasses) {
      const bold = P.glasses === 'thick' || P.glasses === 'black',
        rim = P.glasses === 'rimless',
        edge = P.glasses === 'black' ? '#030303' : rim ? '#625442' : ink;
      arc('M-88 -11 L-52 -17 M12 -13 Q23 -20 34 -14', edge, rim ? 3.7 : 6);
      for (const [x, y, k] of eyes)
        at(x, y, k, 1, () => {
          let shape = 'M-32 -18 Q-28 -26 22 -22 Q33 -21 32 -9 L28 13 Q25 23 0 23 Q-26 24 -29 12Z';
          if (P.glasses === 'normal')
            shape = 'M-30 -10 Q-29 -24 -2 -24 Q29 -25 29 -6 Q28 22 3 23 Q-30 26 -30 -10Z';
          if (!rim) at(0, 4, 1, 1, () => arc(shape, '#72213857', bold ? 9 : 5));
          path(
            shape,
            grad(-16, -20, 8, 25, '#cae9ff41', '#e3ffff07', '#75bcd537'),
            edge,
            bold ? 8 : rim ? 2.3 : 4.7,
          );
          arc('M-22 -15 L-11 -16 M-24 -7 l9 -9', '#faffffac', 2.6);
          if (!rim) arc('M-28 -19 Q-11 -24 24 -20', '#cce6ff80', 1.9);
          dot(-30, -11, 2.3, 2.3, '#ecc997');
        });
    }
    if (P.beard === 'full') {
      path('M-63 56 Q-51 88 22 107 Q-37 96 -63 56 M54 97 Q85 70 86 45 Q96 68 54 97', '#86583d58');
      arc(
        'M-40 70 Q-37 81 -29 84 M-31 77 Q-28 85 -20 89 M8 97 Q13 105 13 109 M78 81 L70 92',
        '#ba896742',
        2.4,
      );
    }
    if (P.earpiece) {
      at(-90, 11, 1, 1, () => {
        path('M-10 -10 Q-4 -24 8 -14 L12 8 L2 29 L-8 12Z', metal, ink, 4);
        dot(0, -4, 6, 8, ink);
        dot(0, -4, 3.6, 4.6, '#7efcff');
      });
    }
    if (P.earbuds) {
      at(-85, 10, 1, 1, () => {
        path(
          'M-11 0 Q-17 -17 1 -16 Q14 -15 12 -3 Q12 4 4 7 L1 29 Q-6 35 -11 29Z',
          grad(-12, 0, 10, 5, '#b3c5d8', '#fff', '#f6fbff'),
          ink,
          3.8,
        );
        dot(4, -6, 5, 3.4, '#191919');
        dot(-7, 1, 2.1, 2.1, ink);
        arc('M-10 26 L1 27', '#8c9cab', 3);
      });
    }

    c.restore();
  }

  // Cache a più risoluzioni per l'HUD, il ring e i primi piani.
  function draw(ctx, L, ex, o, P, H) {
    const tr = ctx.getTransform(),
      flip = tr.a * tr.d - tr.b * tr.c < 0;
    const pix = Math.hypot(tr.a, tr.b) * L.headR;
    const tm = o.time || 0;
    if (ex === 'normal' && (tm + Math.floor(H.w * 389)) % 257 < 5 && tm > 10) ex = 'blink';
    if (ex === 'ko') {
      ctx.save();
      ctx.scale(L.headR / 100, L.headR / 100);
      paint(ctx, L, ex, P, H, flip, tm);
      ctx.restore();
      return;
    }
    const k = pix > 125 ? 2.45 : pix > 60 ? 1.32 : 0.93;
    const key = [P.hairT, ex, flip, k, P.talk && Math.floor(tm / 12) % 2, o.tint || 0].join('/');
    let pic = cache.get(key);
    if (!pic) {
      pic = document.createElement('canvas');
      pic.width = Math.ceil(304 * k);
      pic.height = Math.ceil(350 * k);
      const c = pic.getContext('2d');
      c.scale(k, k);
      c.translate(152, 178);
      paint(c, L, ex, P, H, flip, tm);
      if (o.tint) {
        c.globalCompositeOperation = 'source-atop';
        c.fillStyle = o.tint;
        c.globalAlpha = 0.74;
        c.fillRect(-152, -178, 304, 350);
      }
      if (cache.size >= 145) cache.delete(cache.keys().next().value);
      cache.set(key, pic);
    }
    const z = L.headR / 100;
    ctx.drawImage(pic, -152 * z, -178 * z, (pic.width * z) / k, (pic.height * z) / k);
  }
  return draw;
})();
function drawCollegaHead(ctx, L, ex, o, T, P, H) {
  CARICATURA(ctx, L, ex, o, P, H);
  if (P.hairT === 'my8') Regia.casco(ctx, L);
  else if (L.premio) Regia.accessorio(ctx, L);
}

function torsoPath(ctx, L, P) {
  const tw = L.torsoW,
    th = L.torsoH,
    k = P.torso || {};
  const s = (tw / 2) * (k.sh || 1),
    m = (tw / 2) * (k.mid || 1),
    b = (tw / 2) * (k.bot || 1),
    r = Math.min(tw * 0.32, s * 0.7);
  const c = 2 * m - (s + b) / 2;
  ctx.beginPath();
  ctx.moveTo(-s + r, -th);
  ctx.lineTo(s - r, -th);
  ctx.quadraticCurveTo(s, -th, s, -th + r);
  ctx.quadraticCurveTo(c, (-th + r + 6 - r * 0.5) / 2, b, 6 - r * 0.5);
  ctx.quadraticCurveTo(b, 6, b - r * 0.5, 6);
  ctx.lineTo(-b + r * 0.5, 6);
  ctx.quadraticCurveTo(-b, 6, -b, 6 - r * 0.5);
  ctx.quadraticCurveTo(-c, (-th + r + 6 - r * 0.5) / 2, -s, -th + r);
  ctx.quadraticCurveTo(-s, -th, -s + r, -th);
  ctx.closePath();
}
function drawNeck(ctx, L) {
  const w = L.neckW || L.headR * 0.5,
    top = -L.torsoH - L.headR * 0.72 + (L.neck || 0) + L.headR * 0.5;
  if (top > -L.torsoH - 2) return;
  rr(ctx, L.torsoW * 0.06 - w / 2, top, w, -L.torsoH + 6 - top, w * 0.3);
  fs(ctx, lacquer(ctx, -w / 2, 0, w / 2, 0, '#a85644', L.skin, '#c97754'), 3.5);
}

// ---------- vestiti ----------
function drawOutfit(ctx, L, o, T, P) {
  const tw = L.torsoW,
    th = L.torsoH,
    cx = tw * 0.08;
  const shape = () => torsoPath(ctx, L, P);
  L._T = T;
  drawNeck(ctx, L);
  if (P.belly) {
    ctx.beginPath();
    ctx.ellipse(tw * 0.14, -th * 0.32, tw * 0.52, th * 0.46, 0, 0, TAU);
    fs(ctx, T(L.body), 4);
  }
  shape();
  ctx.fillStyle = T(L.body);
  ctx.fill();
  ctx.save();
  shape();
  ctx.clip();
  const of = P.outfit;
  if (of === 'sport') {
    ctx.fillStyle = T(P.body2);
    ctx.fillRect(-tw, -th * 0.45, tw * 2, th);
    ctx.fillStyle = T('#22252e');
    ctx.fillRect(-tw, -th * 0.49, tw * 2, 6);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + 6, -th);
    ctx.lineTo(cx + 2, 6);
    ctx.stroke();
    ctx.fillStyle = T('#f2f2f2');
    ctx.fillRect(cx - 2, -th - 2, 16, 12);
    ctx.fillStyle = T('#ffffff');
    for (const dx of [-tw * 0.42, -tw * 0.34]) ctx.fillRect(dx, -th, 4, th + 8);
  }
  if (of === 'sweater' || of === 'hoodie') {
    ctx.fillStyle = T(shade(L.body, 0.8));
    ctx.fillRect(-tw, -th * 0.1, tw * 2, th * 0.3);
  }
  if (of === 'jacket') {
    ctx.beginPath();
    ctx.moveTo(cx - tw * 0.17, -th - 2);
    ctx.lineTo(cx + tw * 0.24, -th - 2);
    ctx.lineTo(cx + tw * 0.05, -th * 0.36);
    ctx.closePath();
    ctx.fillStyle = T(P.shirt);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    if (P.stripes) {
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = T(P.stripes);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = -20; i < 30; i += 5) {
        ctx.moveTo(cx + i, -th);
        ctx.lineTo(cx + i, 0);
      }
      ctx.stroke();
      ctx.restore();
    }
    if (P.tie) {
      ctx.beginPath();
      ctx.moveTo(cx - 3, -th + 2);
      ctx.lineTo(cx + 9, -th + 2);
      ctx.lineTo(cx + 8, -th * 0.5);
      ctx.lineTo(cx + 3, -th * 0.4);
      ctx.lineTo(cx - 2, -th * 0.5);
      ctx.closePath();
      fs(ctx, T(P.tie), 2.5);
    }
    for (let i = 0; i < 2; i++) {
      circ(ctx, cx + tw * 0.08, -th * 0.28 + i * th * 0.16, 2.6);
      ctx.fillStyle = OUT;
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.3, -th * 0.3);
    ctx.lineTo(-tw * 0.1, -th * 0.3);
    ctx.stroke();
  }
  if (of === 'leather') {
    ctx.strokeStyle = T('#8a8a96');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + tw * 0.2, -th);
    ctx.lineTo(cx - tw * 0.05, 6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-tw * 0.32, -th * 0.8);
    ctx.quadraticCurveTo(-tw * 0.38, -th * 0.4, -tw * 0.3, -th * 0.1);
    ctx.moveTo(tw * 0.3, -th * 0.7);
    ctx.lineTo(tw * 0.32, -th * 0.45);
    ctx.stroke();
    rr(ctx, -tw * 0.32, -th * 0.4, tw * 0.22, 4, 2);
    ctx.fillStyle = T('#8a8a96');
    ctx.fill();
  }
  if (of === 'polo') {
    ctx.fillStyle = T(shade(L.body, 0.85));
    ctx.fillRect(cx - 2, -th, 12, th * 0.42);
    for (let i = 0; i < 3; i++) {
      circ(ctx, cx + 4, -th + 8 + i * 8, 2.2);
      ctx.fillStyle = T('#f0f0f0');
      ctx.fill();
    }
  }
  if (of === 'mountain') {
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + tw * 0.06, -th);
    ctx.lineTo(cx + tw * 0.06, 6);
    ctx.stroke();
    rr(ctx, cx + tw * 0.12, -th * 0.7, tw * 0.22, th * 0.2, 3);
    fs(ctx, T(shade(L.body, 0.85)), 2.5);
    ctx.fillStyle = T('#1d1d24');
    ctx.fillRect(-tw, -th * 0.42, tw * 2, th * 0.12);
    ctx.fillStyle = T('#ffffff');
    ctx.fillRect(-tw, -th * 0.45, tw * 2, 3);
  }
  if (of === 'tank') {
    ctx.fillStyle = T('#ffffff');
    ctx.fillRect(-tw, -th * 0.3, tw * 2, 5);
    ctx.fillStyle = T(shade(L.body, 0.8));
    ctx.fillRect(-tw, -th * 0.18, tw * 2, th);
  }
  if (of === 'shirt') {
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 7]);
    ctx.beginPath();
    ctx.moveTo(cx + tw * 0.1, -th + 16);
    ctx.lineTo(cx + tw * 0.1, -6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.25, -th * 0.6);
    ctx.quadraticCurveTo(-tw * 0.05, -th * 0.5, -tw * 0.15, -th * 0.2);
    ctx.stroke();
  }
  if (of === 'jacket') {
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(tw / 54, th / 56);
    tile(ctx, 'M-18 -53 L-9 -55 L7 -19 L-15 -39 L-10 -41 L-17 -44Z', T(shade(L.body, 1.14)), OUT, 1.3);
    tile(ctx, 'M19 -50 L14 -55 L4 -23 L17 -38 L13 -42 L19 -44Z', T(shade(L.body, 1.18)), OUT, 1.3);
    pen(ctx, 'M7 -17 L6 8', '#16163670', 1.8);
    ctx.restore();
  }
  if (of === 'shirt' || of === 'polo') {
    pen(ctx, 'M-20 -29 L-6 -29 L-6 -17 L-13 -13 L-20 -17Z', '#2e234547', 1.1);
    pen(ctx, 'M-20 -27 L-7 -27', '#fff5dc94', 1.1);
    for (let i = 0; i < 3; i++) {
      circ(ctx, cx + tw * 0.108, -28 + i * 8, 1.52);
      fs(ctx, '#f8f8f9', 0.7);
    }
  }
  if (of === 'sweater' || of === 'hoodie') {
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = '#fcf1ec41';
    ctx.beginPath();
    for (let x = -tw * 0.5; x <= tw * 0.5; x += 3) {
      ctx.moveTo(x, 4);
      ctx.lineTo(x, -4);
    }
    ctx.stroke();
  }
  ctx.fillStyle = lacquer(
    ctx,
    -tw * 0.52,
    0,
    tw * 0.56,
    0,
    '#fff7dd94',
    [0.14, '#deefff38'],
    [0.46, '#fff9da06'],
    [0.84, '#1e163b69'],
    '#d3c9f628',
  );
  ctx.fillRect(-tw, -th, tw * 2, th + 8);
  ctx.fillStyle = lacquer(ctx, 0, -th, 0, 4, '#200f32ab', [0.4, '#27153204'], '#130b2738');
  ctx.fillRect(-tw, -th, tw * 2, th + 8);
  ctx.save();
  ctx.scale(tw / 58, th / 56);
  tile(
    ctx,
    'M-32 -19 Q-18 -10 -2 -12 L-29 -14Z M-30 -12 Q-20 -4 13 -7 L-29 -7Z M30 -20 Q19 -14 14 -14 L30 -15Z',
    '#22163839',
  );
  pen(ctx, 'M-26 -13 Q-15 -10 -11 -11 M14 -13 L25 -15', '#fff4d542', 1.4);
  ctx.restore();
  if (P.belt) {
    ctx.fillStyle = T(P.belt);
    ctx.fillRect(-tw, -6, tw * 2, 9);
    rr(ctx, cx - 6, -7, 12, 11, 2);
    ctx.strokeStyle = T('#d8c070');
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
  shape();
  fs(ctx, null, 3.4);
  if (of === 'shirt' || of === 'polo') {
    const cc = of === 'polo' ? shade(L.body, 1.1) : shade(L.body, 1.15);
    ctx.beginPath();
    ctx.moveTo(cx - tw * 0.05, -th + 1);
    ctx.lineTo(cx + tw * 0.22, -th + 1);
    ctx.lineTo(cx + tw * 0.09, -th + 17);
    ctx.closePath();
    fs(ctx, T(L.skin), 2.5);
    ctx.beginPath();
    ctx.moveTo(cx - tw * 0.12, -th);
    ctx.lineTo(cx + tw * 0.07, -th + 15);
    ctx.lineTo(cx - tw * 0.04, -th + 15);
    ctx.closePath();
    fs(ctx, T(cc), 2.5);
    ctx.beginPath();
    ctx.moveTo(cx + tw * 0.29, -th);
    ctx.lineTo(cx + tw * 0.11, -th + 15);
    ctx.lineTo(cx + tw * 0.23, -th + 15);
    ctx.closePath();
    fs(ctx, T(cc), 2.5);
  }
  if (of === 'leather') {
    ctx.beginPath();
    ctx.moveTo(cx - tw * 0.18, -th - 2);
    ctx.lineTo(cx - tw * 0.02, -th * 0.55);
    ctx.lineTo(cx - tw * 0.12, -th * 0.55);
    ctx.closePath();
    fs(ctx, T(shade(L.body, 1.4)), 2.5);
    ctx.beginPath();
    ctx.moveTo(cx + tw * 0.3, -th - 2);
    ctx.lineTo(cx + tw * 0.14, -th * 0.6);
    ctx.lineTo(cx + tw * 0.26, -th * 0.6);
    ctx.closePath();
    fs(ctx, T(shade(L.body, 1.4)), 2.5);
  }
  if (of === 'hoodie') {
    rr(ctx, -tw * 0.28, -th * 0.42, tw * 0.62, th * 0.3, 8);
    fs(ctx, T(shade(L.body, 1.12)), 3);
    ctx.strokeStyle = T('#e8e8e8');
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, -th + 6);
    ctx.lineTo(cx - 2, -th * 0.62);
    ctx.moveTo(cx + 12, -th + 6);
    ctx.lineTo(cx + 13, -th * 0.6);
    ctx.stroke();
  }
  if (of === 'sport') {
    ctx.beginPath();
    ctx.moveTo(-tw * 0.25, -th - 2);
    ctx.quadraticCurveTo(cx, -th + 14, tw * 0.4, -th - 2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = T(shade(L.body, 0.8));
    ctx.stroke();
  }
  if (of === 'sweater') {
    ctx.beginPath();
    ctx.arc(cx + tw * 0.05, -th - 4, tw * 0.22, 0.3, Math.PI - 0.3);
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUT;
    ctx.stroke();
  }
  if (P.necklace) {
    ctx.beginPath();
    ctx.moveTo(cx - tw * 0.04, -th + 2);
    ctx.quadraticCurveTo(cx + tw * 0.09, -th + 22, cx + tw * 0.22, -th + 2);
    ctx.strokeStyle = T(P.necklace);
    ctx.lineWidth = 2;
    ctx.stroke();
    circ(ctx, cx + tw * 0.09, -th + 15, 3.5);
    fs(ctx, T(P.necklace), 2);
  }
  if (P.scarf) {
    rr(ctx, -tw * 0.2, -th - 7, tw * 0.6, 16, 7);
    fs(ctx, T(P.scarf), 3);
    rr(ctx, cx + tw * 0.12, -th + 4, 13, th * 0.4, 4);
    fs(ctx, T(P.scarf), 3);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 1; i < 4; i++) {
      ctx.moveTo(-tw * 0.2 + i * tw * 0.15, -th - 6);
      ctx.lineTo(-tw * 0.2 + i * tw * 0.15, -th + 8);
    }
    ctx.stroke();
  }
  if (of === 'crew') Regia.maglia(ctx, L);
  if (P.phones) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.3, -th + 8);
    ctx.quadraticCurveTo(cx, -th + 30, tw * 0.38, -th + 8);
    ctx.stroke();
    ctx.strokeStyle = T('#3a3a46');
    ctx.lineWidth = 3.5;
    ctx.stroke();
    rr(ctx, tw * 0.26, -th + 10, 16, 22, 6);
    fs(ctx, T('#2a2a33'), 3);
    rr(ctx, tw * 0.3, -th + 14, 8, 14, 3);
    ctx.fillStyle = T(P.phones);
    ctx.fill();
  }
}
function drawHood(ctx, L, p, o, T) {
  ctx.beginPath();
  ctx.ellipse(-L.torsoW * 0.2, -L.torsoH + 2, L.torsoW * 0.4, L.torsoH * 0.22, -0.25, 0, TAU);
  fs(ctx, T(shade(L.body, 0.82)), 4);
}
// bicipite gonfio (va disegnato sopra al braccio)
function bicep(ctx, L, arm, k, col, front) {
  const sx = arm.sx,
    sy = arm.sy;
  const mx = (sx + arm.x1) / 2,
    my = (sy + arm.y1) / 2,
    len = Math.hypot(arm.x1 - sx, arm.y1 - sy);
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(Math.atan2(arm.y1 - sy, arm.x1 - sx));
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.62, L.limbW * 0.5 * k, 0, 0, TAU);
  fs(ctx, col, 2.4);
  ctx.fillStyle = lacquer(
    ctx,
    0,
    -L.limbW * 0.56,
    0,
    L.limbW * 0.5,
    '#fff5dc88',
    '#ffffff00',
    '#27122661',
  );
  ctx.fill();
  ctx.restore();
}

// ---------- oggetti in mano ----------
function inHand(ctx, arm, f) {
  ctx.save();
  ctx.translate(arm.x2, arm.y2);
  ctx.rotate(-arm.ang);
  f();
  ctx.restore();
}
// Stesso raccoglitore in mano, nelle mosse e nella rissa.
function drawFaldone(c) {
  c.save();
  c.lineJoin = 'round';
  tile(c, 'M-25 -26 L3 -34 L26 -30 V23 L-3 32 L-25 28Z', '#941e12', OUT, 3);
  tile(c, 'M-23 -25 L4 -32 L24 -29 L-3 -21Z', '#fff', OUT, 1.4);
  pen(c, 'M-17 -24 L10 -31 M-11 -23 L16 -30', '#c1b6ab', 1);
  tile(
    c,
    'M-4 -21 L26 -30 V23 L-4 32Z',
    lacquer(c, 0, -29, 24, 28, '#ff9944', '#f04c13', '#bb230e'),
    OUT,
    2,
  );
  pen(c, 'M0 -20 V28 M22 -26 V22', '#ffb56b', 1.2);
  for (const y of [-12, 0]) {
    tile(c, `M5 ${y} l12 -4 v4 l-12 4Z`, '#181818', '#ffede2', 1.3);
  }
  for (const [x, col] of [
    [-11, '#ffbf2f'],
    [0, '#2cb4c9'],
    [11, '#ff7474'],
  ]) {
    tile(c, `M${x} -27 l0 -6 8 -2 v6Z`, col, OUT, 1);
  }
  tile(
    c,
    'M-25 -26 L-3 -22 V32 L-25 28Z',
    lacquer(c, -25, 0, -3, 0, '#ad200f', '#ff6922', '#e0360c'),
    OUT,
    2,
  );
  c.translate(-14, -4);
  c.transform(1, 0.16, 0, 1, 0, 0);
  c.fillStyle = '#fff';
  c.fillRect(-9, -16, 18, 28);
  c.fillStyle = '#101010';
  c.font = '900 9px Arial';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const m = c.getTransform();
  if (m.a * m.d < m.b * m.c) c.scale(-1, 1);
  c.fillText('F24', 0, -8, 16);
  pen(c, 'M-7 -2 H7 M-7 2 H7 M-7 6 H4', '#72655c', 1);
  circ(c, 0, 21, 5);
  fs(c, '#e2e8ee', 1.3);
  circ(c, 0, 21, 3);
  c.fillStyle = OUT;
  c.fill();
  c.restore();
}

function drawCall(c, t) {
  c.save();
  for (let j = 0; j < 3; j++) {
    const u = (t / 30 + j / 3) % 1;
    c.globalAlpha = 1 - u;
    circ(c, 0, 0, 29 + 53 * u);
    c.strokeStyle = j === 1 ? '#fff' : '#f97316';
    c.lineWidth = 7 - 4 * u;
    c.stroke();
  }
  c.globalAlpha = 1;
  c.rotate(0.13 * Math.sin(t * 0.9));
  circ(c, 0, 0, 32);
  fs(c, '#101010', 3);
  circ(c, 0, 0, 29);
  fs(c, '#f97316', 2);
  rr(c, -19, -11, 25, 22, 4);
  fs(c, '#fff', 2);
  tile(c, 'M7 -6 L19 -13 V13 L7 6Z', '#fff', OUT, 2);
  c.restore();
}

// Piccoli sbuffi che si allargano e si dissolvono davanti alla bocca.
function vapePose(arm, time) {
  const phase = time % 174;
  const puff = Math.max(0, Math.min(1, (phase - 6) / 17, (47 - phase) / 14));
  return {
    arm: [arm[0] + (0.8 - arm[0]) * puff, arm[1] + (1.31 - arm[1]) * puff],
    puff,
    vaporAge: phase - 37,
  };
}
function drawVapor(c, x, y, age) {
  if (age < 0 || age > 72) return;
  c.save();
  c.translate(x, y);
  const alpha = c.globalAlpha;
  for (let j = 0; j < 8; j++) {
    const u = (age - 3 * j) / 51;
    if (u < 0 || u > 1) continue;
    const dx = u * 84,
      dy = -42 * u * u + Math.sin(j * 1.6 + u * 5) * u * 13,
      r = 2 + u * (14 + 5 * Math.sin(j));
    c.globalAlpha = alpha * 0.75 * (1 - u);
    circ(c, dx, dy, r);
    c.fillStyle = '#fff';
    c.fill();
    c.strokeStyle = '#a1bed2';
    c.lineWidth = 1.1;
    c.stroke();
    pen(c, `M${dx - r * 0.6} ${dy} q0 ${-r * 0.65} ${r * 0.7} ${-r * 0.65}`, '#e0f8ff', 2);
  }
  c.restore();
}
const PROPS = {
  racket(ctx, arm, o, T) {
    inHand(ctx, arm, () => {
      rr(ctx, -3.5, -6, 7, 30, 3);
      fs(ctx, T('#2b2b33'), 2.5);
      ctx.beginPath();
      ctx.ellipse(0, 48, 15, 20, 0, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(60,60,70,0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = -15; i <= 15; i += 5) {
        ctx.moveTo(i, 26);
        ctx.lineTo(i, 70);
        ctx.moveTo(-16, 48 + i * 1.3);
        ctx.lineTo(16, 48 + i * 1.3);
      }
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.ellipse(0, 48, 15, 20, 0, 0, TAU);
      ctx.lineWidth = 9;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.strokeStyle = lacquer(ctx, -14, 28, 11, 66, '#83ecf0', '#4f7cec', '#fff7db', '#3772aa');
      ctx.stroke();
    });
  },
  mic(ctx, arm, o, T) {
    inHand(ctx, arm, () => {
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(14, -30, 2, -52);
      ctx.stroke();
      rr(ctx, -4.5, -6, 9, 28, 3);
      fs(ctx, T('#26262e'), 2.5);
      circ(ctx, 0, 27, 10);
      fs(ctx, lamp(ctx, -3, 23, 14, '#f6fcff', '#a2b3c9', '#374755'), 2.5);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = -6; i <= 6; i += 4) {
        ctx.moveTo(i, 18);
        ctx.lineTo(i, 36);
      }
      ctx.stroke();
    });
  },
  iceaxe(ctx, arm, o, T) {
    inHand(ctx, arm, () => {
      rr(ctx, -3, -8, 6, 54, 2);
      fs(ctx, T('#3a7ad6'), 2.5);
      ctx.beginPath();
      ctx.moveTo(-8, 42);
      ctx.lineTo(18, 40);
      ctx.lineTo(32, 54);
      ctx.lineTo(16, 48);
      ctx.lineTo(-8, 50);
      ctx.closePath();
      fs(ctx, lacquer(ctx, 0, 41, 0, 51, '#677f95', '#f2feff', '#7a89ab'), 2.5);
      rr(ctx, -18, 41, 12, 9, 2);
      fs(ctx, lacquer(ctx, 0, 41, 0, 51, '#677f95', '#f2feff', '#7a89ab'), 2.5);
    });
  },
  vape(ctx, arm, o, T) {
    ctx.save();
    ctx.translate(arm.x2, arm.y2);
    ctx.rotate(0.13 - 0.52 * (o.puff || 0));
    rr(ctx, -4, -41, 8, 12, 3);
    fs(ctx, '#252526', 2);
    rr(ctx, -7, -34, 14, 13, 3);
    fs(ctx, lacquer(ctx, -7, 0, 7, 0, '#667180', '#e2f5ff', '#758294'), 2);
    tile(ctx, 'M-5 -31 H5 V-25 H-5Z', '#dd8632');
    pen(ctx, 'M-2 -31 V-25', '#fff4da', 1.6);
    rr(ctx, -9, -24, 18, 40, 4);
    fs(ctx, lacquer(ctx, -9, 0, 9, 0, '#131517', '#55585d', '#191b20'), 2.6);
    tile(ctx, 'M-6 -23 H-3 V14 H-6Z', T('#f97316'));
    circ(ctx, 2, -18, 2.7);
    fs(ctx, o.puff > 0.6 ? '#fff' : '#79e5ff', 1);
    ctx.restore();
  },
  vinyl(ctx, arm, o, T) {
    inHand(ctx, arm, () => {
      circ(ctx, 0, 22, 22);
      fs(ctx, lacquer(ctx, -19, 8, 17, 40, '#19223e', '#535772', '#0b0a15', '#252536', '#080915'), 3);
      ctx.strokeStyle = 'rgba(120,120,150,0.5)';
      ctx.lineWidth = 1;
      for (let r = 10; r < 20; r += 3) {
        ctx.beginPath();
        ctx.arc(0, 22, r, 0, TAU);
        ctx.stroke();
      }
      circ(ctx, 0, 22, 7);
      ctx.fillStyle = T('#ff3d6e');
      ctx.fill();
      circ(ctx, 0, 22, 1.8);
      ctx.fillStyle = '#000';
      ctx.fill();
    });
  },
  box(ctx, arm, o, T) {
    ctx.save();
    ctx.translate(arm.x2 + 10, arm.y2 + 6);
    tile(ctx, 'M-23 -30 L-10 -38 L29 -34 L19 -25 L19 5 L-23 3Z', '#d4a36a', OUT, 2.5);
    tile(ctx, 'M-23 -30 L-10 -38 L29 -34 L19 -25Z', '#ffcf8e', OUT, 2);
    tile(ctx, 'M19 -25 L29 -34 L29 -5 L19 5Z', '#986037', OUT, 2);
    tile(ctx, 'M-8 -28 L4 -37 L12 -36 L0 -27 L0 -17 L-8 -18Z', '#ffe0a6');
    tile(ctx, 'M4 -18 H16 V-7 H4Z', '#fff2dd');
    pen(ctx, 'M6 -15 H14 M6 -12 H12 M6 -9 H10', '#66424a', 1.1);
    ctx.restore();
  },
  binder(ctx, arm) {
    ctx.save();
    ctx.translate(arm.x2 + 16, arm.y2 - 10);
    ctx.rotate(-0.13);
    drawFaldone(ctx);
    ctx.restore();
  },
  invoice(ctx, arm, o, T) {
    inHand(ctx, arm, () => {
      ctx.rotate(0.25);
      rr(ctx, -14, 4, 28, 36, 2);
      fs(ctx, T('#ffffff'), 2.5);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        ctx.moveTo(-9, 12 + i * 7);
        ctx.lineTo(9, 12 + i * 7);
      }
      ctx.stroke();
      ctx.fillStyle = T('#2a9a4a');
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.save();
      ctx.translate(3, 34);
      ctx.rotate(Math.PI);
      if (ctx.getTransform().a < 0) ctx.scale(-1, 1);
      ctx.fillText('€', 0, 4);
      ctx.restore();
    });
  },
  clicker(ctx, arm, o, T) {
    inHand(ctx, arm, () => {
      if (o.expr === 'attack' || o.expr === 'ult') {
        ctx.strokeStyle = 'rgba(255,40,40,0.75)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 18);
        ctx.lineTo(0, 160);
        ctx.stroke();
      }
      rr(ctx, -5, 2, 10, 21, 4);
      fs(ctx, T('#1d1d24'), 2.5);
      circ(ctx, 0, 16, 2.6);
      ctx.fillStyle = '#ff3030';
      ctx.fill();
    });
  },
  phone(ctx, arm, o, T) {
    inHand(ctx, arm, () => {
      rr(ctx, -7, 0, 14, 24, 3);
      fs(ctx, T('#1d1d24'), 2.5);
      rr(ctx, -4.5, 3, 9, 16, 2);
      ctx.fillStyle = T('#7fd4ff');
      ctx.fill();
    });
  },
  laptop(ctx, arm, o, T) {
    ctx.save();
    ctx.translate(arm.x2, arm.y2);
    tile(ctx, 'M-24 0 H10 L38 -3 L29 6 H-14Z', '#a0afc0', OUT, 2);
    tile(
      ctx,
      'M-4 -1 L3 -29 L40 -34 L33 -4Z',
      lacquer(ctx, 5, -30, 29, -1, '#fbfff7', '#b8c2d1', '#8d99a9'),
      OUT,
      2,
    );
    tile(ctx, 'M3 -28 L29 -31 L10 -4 H-2Z', '#ffffff41');
    pen(ctx, 'M9 -24 L16 -25', '#8594a4', 2);
    ctx.restore();
  },
  bottle(ctx, arm, o, T) {
    ctx.save();
    ctx.translate(arm.x2, arm.y2);
    ctx.rotate(0.13);
    ctx.scale(1.13, 1.13);
    pen(ctx, 'M2 -44 Q16 -57 14 -35 Q13 -29 6 -32', OUT, 4);
    tile(
      ctx,
      'M-7 -37 H7 V-32 Q14 -28 14 -19 V11 Q14 16 8 16 H-8 Q-14 16 -14 11 V-19 Q-14 -28 -7 -32Z',
      lacquer(ctx, -14, 0, 14, 0, '#321454', '#a97cd7', '#7641b4', '#361854'),
      OUT,
      2.8,
    );
    rr(ctx, -9, -46, 18, 11, 3);
    fs(ctx, T('#24232a'), 2.3);
    pen(ctx, 'M-7 -36 H7 M-8 12 H8', '#c7d2df', 2.6);
    pen(ctx, 'M-9 -12 V-22 L-5 -29', '#ffffff90', 2.2);
    tile(ctx, 'M1 -26 L-5 -17 H-1 L-3 -10 L6 -21 H2 L5 -26Z', '#fff');
    ctx.restore();
  },
  shaker(ctx, arm, o, T) {
    rr(ctx, arm.x2 - 10, arm.y2 - 34, 20, 32, 5);
    fs(ctx, T('#2f2f38'), 3);
    rr(ctx, arm.x2 - 11, arm.y2 - 40, 22, 8, 3);
    fs(ctx, T('#e0e0e0'), 2.5);
    ctx.fillStyle = T('#5ad66a');
    ctx.fillRect(arm.x2 - 10, arm.y2 - 24, 20, 6);
  },
};
function watch(ctx, arm, T, big) {
  const x = arm.x1 + (arm.x2 - arm.x1) * 0.72,
    y = arm.y1 + (arm.y2 - arm.y1) * 0.72,
    r = big ? 11 : 7.5;
  if (big) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-arm.ang);
    rr(ctx, -12, -6, 24, 12, 4);
    fs(ctx, T('#f4f1ea'), 2.5);
    ctx.restore();
  }
  circ(ctx, x, y, r);
  fs(ctx, T(big ? '#f4f1ea' : '#f4f4f4'), 3);
  circ(ctx, x, y, r * 0.55);
  ctx.fillStyle = T('#222');
  ctx.fill();
  if (big) {
    ctx.strokeStyle = T('#e8c860');
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 3, y - 3);
    ctx.stroke();
  }
}

// ---------- costruzione personaggio ----------
function collega(def) {
  const P = def.P,
    H = Object.assign({}, HEAD0, def.H || {});
  const ch = Object.assign({ scale: 1, hurtW: 62, ranged: true, speed: 5, jumpV: 16 }, def);
  ch.H = H;
  ch.short = ch.short || ch.name;
  const L = ch.look;
  L.neck = (L.neck || 0) - (H.jaw - 1) * L.headR * 0.8;
  ch.drawHead = (ctx, L, ex, o, T) => drawCollegaHead(ctx, L, ex, o, T, P, H);
  ch.drawTorso = (ctx, L, o, T) => drawOutfit(ctx, L, o, T, P);
  ch.torsoPath = (ctx, L) => torsoPath(ctx, L, P);
  if (P.outfit === 'hoodie') ch.drawBack = drawHood;
  if (P.prop === 'vape') ch.idleArm = vapePose;
  ch.drawFrontHand = (ctx, L, arm, o, T) => {
    if (P.biceps) bicep(ctx, L, arm, P.biceps, T(L.arm), true);
    if (P.watch) watch(ctx, arm, T, P.watch === 'big');
    if (P.prop) PROPS[P.prop](ctx, arm, o, T);
    fist(ctx, arm.x2, arm.y2, L.fist, T(L.glove));
    if (o.vaporAge >= 0) drawVapor(ctx, 19, -L.torsoH - L.headR * 0.32, o.vaporAge);
  };
  ch.drawBackHand = (ctx, L, arm, o, T) => {
    if (P.biceps) bicep(ctx, L, arm, P.biceps, T(shade(L.arm, 0.78)), false);
    if (P.prop2) PROPS[P.prop2](ctx, arm, o, T);
    fist(ctx, arm.x2, arm.y2, L.fist, T(shade(L.glove, 0.78)));
  };
  return ch;
}
const JEANS = '#3a5788';
const look = (o) =>
  Object.assign(
    {
      thigh: 27,
      shin: 27,
      torsoH: 56,
      torsoW: 54,
      upper: 27,
      fore: 25,
      limbW: 17,
      legW: 19,
      fist: 11,
      foot: 15,
      headR: 40,
    },
    o,
  );

const COLLEGHI = [
  collega({
    id: 'schmid',
    name: 'IL CEO-NNISTA',
    short: 'CEO-NNISTA',
    who: 'Schmidhofer',
    role: 'Il boss',
    nick: 'Sempre di corsa, sempre in call, sempre al servizio',
    color: '#3f86c9',
    color2: '#c9a25a',
    bio: "Manda una mail ogni 4 secondi. Tra una riunione e l'altra, tira palline da tennis.",
    stats: { forza: 3, velocita: 4, gittata: 4 },
    specialName: 'Servizio Vincente',
    specialDesc: 'Pallina da tennis veloce che rimbalza sul pavimento',
    ultName: 'RISPONDI A TUTTI',
    ultDesc: "Pioggia di email che seppelliscono l'avversario (in copia c'è anche lui)",
    look: look({
      thigh: 31,
      shin: 31,
      torsoW: 50,
      torsoH: 58,
      headR: 41,
      skin: '#e5ad86',
      body: '#a9cdf0',
      arm: '#a9cdf0',
      glove: '#e5ad86',
      leg: '#2a3042',
      boot: '#3a2a20',
    }),
    H: { w: 0.84, top: 1.06, jaw: 1.2, jw: 0.74, chin: 0.14, fwd: 0.16 },
    P: {
      hairT: 'spiky',
      hair: '#c49a52',
      hairHi: '#ecd08e',
      line: 0.56,
      iris: '#4aa3e8',
      es: 1.05,
      gaze: 0.25,
      brow: { w: 0.75, col: '#a8823e', tilt: -0.05, arch: 0.1 },
      noseT: 'long',
      nose: 1.05,
      mouth: 'grin',
      mouthW: 1.2,
      smileLines: true,
      cheekbones: true,
      earpiece: true,
      outfit: 'shirt',
      belt: '#2a2018',
      torso: { sh: 1.08, mid: 0.92, bot: 0.88 },
      prop: 'racket',
      prop2: 'phone',
    },
  }),
  collega({
    id: 'cassano',
    name: 'CASSA-NO!',
    short: 'CASSA-NO!',
    who: 'Cassano',
    role: 'CFO',
    nick: 'Il guardiano dei conti: la risposta è no',
    color: '#2a9a6a',
    color2: '#b5d3ee',
    bio: "Usa solo il suo portatile d'alluminio. Razionalissimo: prima di colpirti calcola il ritorno sull'investimento.",
    stats: { forza: 3, velocita: 3, gittata: 3 },
    specialName: 'Taglio dei Costi',
    specialDesc: 'Forbici giganti che tagliano a metà la barra POTENZA avversaria',
    ultName: 'SPENDING REVIEW',
    ultDesc: 'Un foglio di calcolo gigante cade dal cielo, cella rossa dopo cella rossa',
    look: look({
      headR: 48,
      thigh: 26,
      shin: 26,
      torsoW: 54,
      torsoH: 54,
      skin: '#f1c6a4',
      body: '#2c3a52',
      arm: '#2c3a52',
      glove: '#f1c6a4',
      leg: '#4a4a52',
      boot: '#5a3a22',
    }),
    H: { w: 0.88, top: 1.3, jaw: 0.95, jw: 0.8, tw: 1.02, sq: 2.2, fwd: 0.08 },
    P: {
      hairT: 'dome',
      hair: '#8a6a48',
      shine: true,
      wrinkles: 2,
      beard: 'stubble',
      beardCol: '#7a5a3a',
      glasses: 'rimless',
      ear: 1.5,
      earOut: true,
      noseT: 'long',
      nose: 1.15,
      es: 0.82,
      lid: 0.3,
      gaze: 0.55,
      bags: true,
      brow: { w: 0.65, col: '#7a5a3a', tilt: -0.08, y: 0.1 },
      mouth: 'flat',
      mouthW: 0.8,
      outfit: 'jacket',
      shirt: '#d6e6f6',
      stripes: '#9ab8dc',
      prop2: 'laptop',
    },
  }),
  collega({
    id: 'lescio',
    name: 'REGINA DELLE CALL',
    short: 'REGINA CALL',
    who: 'Lescio',
    role: 'Responsabile PM',
    nick: 'Organizza call per organizzare le call',
    color: '#5a2a9a',
    color2: '#17131a',
    bio: 'Alle nove entra in call. Per sapere a che ora esce, prenota una call.',
    stats: { forza: 2, velocita: 3, gittata: 5 },
    specialName: 'Ero nell’altra call!',
    specialDesc: 'Cinque Lescio ti risucchiano nella call sbagliata. Poi Outlook ti mette in agenda.',
    ultName: 'LA CALL PER ORGANIZZARE LA CALL',
    ultDesc: 'Un buco nero inghiotte il calendario. «Solo cinque minuti» diventa mezz’ora.',
    look: look({
      thigh: 27,
      shin: 27,
      torsoH: 54,
      torsoW: 54,
      headR: 42,
      skin: '#efc09c',
      body: '#1c1a20',
      arm: '#1c1a20',
      glove: '#efc09c',
      leg: JEANS,
      boot: '#222228',
    }),
    H: { w: 0.86, top: 1.0, jaw: 1.12, jw: 0.76, chin: 0.1, fwd: 0.12 },
    P: {
      hairT: 'long',
      hair: '#141018',
      hairHi: '#5a5a7a',
      long: 2.1,
      hideEar: true,
      glasses: 'black',
      earbuds: true,
      talk: true,
      lashes: true,
      lip: '#b03a4a',
      es: 1.12,
      iris: '#5a3a22',
      brow: { w: 0.65, col: '#141018', arch: 0.14, tilt: -0.05 },
      mouth: 'grin',
      mouthW: 1.15,
      outfit: 'leather',
      torso: { sh: 1.0, mid: 0.82, bot: 0.95 },
      prop: 'bottle',
    },
  }),
  collega({
    id: 'licitra',
    name: 'ER DECKATORE',
    short: 'ER DECKATORE',
    who: 'Andrea Licitra',
    role: 'Direttore marketing',
    nick: 'Il gladiatore delle trecento slide',
    color: '#c98a2a',
    color2: '#2b2f3a',
    bio: 'Prepara un deck in 5 minuti e te lo presenta in 50. "Daje, che sta slide spacca!"',
    stats: { forza: 3, velocita: 3, gittata: 4 },
    specialName: 'Slide Volante',
    specialDesc: 'Lancia una slide 16:9 come una lama',
    ultName: 'PRESENTAZIONE DA 300 SLIDE',
    ultDesc: 'Raffica di slide dal proiettore, finale con "GRAZIE PER L\'ATTENZIONE"',
    look: look({
      thigh: 24,
      shin: 24,
      torsoH: 56,
      torsoW: 64,
      headR: 46,
      skin: '#e2a580',
      body: '#d9ccb0',
      arm: '#d9ccb0',
      glove: '#e2a580',
      leg: '#c9bc9e',
      boot: '#5a3a22',
      neckW: 28,
    }),
    H: { w: 1.05, top: 0.98, jaw: 1.02, jw: 1.06, sq: 2.5, fwd: 0.1 },
    P: {
      hairT: 'buzz',
      hair: '#2a1d17',
      shine: true,
      beard: 'short',
      beardThick: 0.08,
      beardHigh: 0.1,
      beardCol: '#1e1410',
      eye: 'happy',
      crow: true,
      brow: { w: 1.35, col: '#1e1410', tilt: 0.12 },
      ear: 1.3,
      nose: 1.25,
      mouth: 'grin',
      mouthW: 1.15,
      blush: 'rgba(255,90,70,0.35)',
      outfit: 'jacket',
      shirt: '#2b2f3a',
      tie: '#8a1c2a',
      torso: { sh: 0.98, mid: 1.04, bot: 1.06 },
      prop: 'clicker',
    },
  }),
  collega({
    id: 'mutinelli',
    name: 'MUTI-KICK',
    short: 'MUTI-KICK',
    who: 'Mutinelli',
    role: 'Key account',
    nick: 'La regina del minutino',
    color: '#2b63d6',
    color2: '#d72631',
    bio: 'Ti chiede un minuto alle nove. Quando esci è mezzanotte e ti serve un rasoio.',
    stats: { forza: 4, velocita: 4, gittata: 2 },
    specialName: 'Calcio Rotante',
    specialDesc: 'Scatto in avanti con calcio girato (il calcio più forte del gioco)',
    ultName: 'HAI UN MINUTO?',
    ultDesc: 'Una call lampo, nove colpi e quindici ore di straordinari. Chiude con un calcio rotante.',
    look: look({
      thigh: 29,
      shin: 29,
      torsoH: 52,
      torsoW: 50,
      headR: 42,
      skin: '#f0c39f',
      body: '#2b63d6',
      arm: '#f0c39f',
      glove: '#d72631',
      fist: 16,
      leg: '#1c1c24',
      boot: '#e8e8ee',
    }),
    H: { w: 1.04, top: 0.95, jaw: 1.0, jw: 0.96, chin: 0.04 },
    P: {
      hairT: 'bun',
      hair: '#8a6238',
      hairHi: '#c4955a',
      band: '#d72631',
      eye: 'happy',
      crow: true,
      lashes: true,
      brow: { w: 0.7, col: '#6a4a2a', arch: 0.16, tilt: -0.08 },
      mouth: 'grin',
      mouthW: 1.45,
      smileLines: true,
      dimples: true,
      blush: true,
      lip: '#c0505a',
      nose: 0.95,
      earring: '#e8c860',
      outfit: 'tank',
      torso: { sh: 1.02, mid: 0.84, bot: 0.92 },
      biceps: 1.15,
    },
  }),
  collega({
    id: 'cianciosi',
    name: 'CIANCIO-SIX',
    short: 'CIANCIO-SIX',
    who: 'Cianciosi',
    role: 'Project manager',
    nick: 'Gamer e telecronista di se stesso',
    color: '#c0444b',
    color2: '#c9ccd2',
    bio: 'Piani di progetto e riflessi da sparatutto tattico. Commenta ogni colpo come una finale mondiale.',
    stats: { forza: 5, velocita: 3, gittata: 3 },
    specialName: 'Granata Accecante',
    specialDesc: 'Lancio a parabola: lampo bianco che stordisce',
    ultName: 'TELECRONACA',
    ultDesc: 'Si collega alla diretta e commenta la propria combo in giacca e cuffie.',
    look: look({
      thigh: 28,
      shin: 27,
      torsoH: 62,
      torsoW: 74,
      upper: 29,
      fore: 27,
      limbW: 24,
      legW: 23,
      fist: 15,
      headR: 37,
      neckW: 30,
      neck: 4,
      skin: '#ecb896',
      body: '#c0444b',
      arm: '#c0444b',
      glove: '#ecb896',
      leg: '#2b2f3a',
      boot: '#f2f2f2',
    }),
    H: { w: 0.94, top: 1.0, jaw: 1.12, jw: 1.04, sq: 3.0, sqTop: 2.2, fwd: 0.12 },
    P: {
      hairT: 'short',
      hair: '#2a1c14',
      beard: 'short',
      beardCol: '#2a1c14',
      brow: { w: 1.45, col: '#1a120c', tilt: 0.15 },
      es: 0.95,
      iris: '#6a4426',
      lid: 0.15,
      ear: 1.3,
      earOut: true,
      nose: 1.1,
      mouth: 'smirk',
      outfit: 'sport',
      body2: '#c9ccd2',
      torso: { sh: 1.14, mid: 0.88, bot: 0.72 },
      biceps: 1.45,
      prop2: 'shaker',
    },
  }),
  collega({
    id: 'razzari',
    name: 'RAZZARI IL RAZZO',
    short: 'IL RAZZO',
    who: 'Razzari',
    role: 'Project Manager',
    nick: 'Risolve il casino prima che succeda',
    color: '#e0702a',
    color2: '#f3f1ea',
    bio: 'Un problema? "Zero sbatti, ci penso io." Una svapata e il ticket è chiuso.',
    stats: { forza: 3, velocita: 3, gittata: 4 },
    specialName: 'Razzo Risolutivo',
    specialDesc: "Un razzetto che insegue l'avversario",
    ultName: 'ZERO SBATTI',
    ultDesc: "Sale a cavallo di un razzo gigante e atterra sull'avversario",
    look: look({
      torsoW: 54,
      torsoH: 56,
      headR: 40,
      skin: '#eab48f',
      body: '#f3f1ea',
      arm: '#f3f1ea',
      glove: '#eab48f',
      leg: JEANS,
      boot: '#4a3020',
    }),
    H: { w: 0.94, top: 1.0, jaw: 1.0, jw: 0.92, fwd: 0.1 },
    P: {
      hairT: 'pomp',
      hair: '#16100c',
      hairHi: '#3a2e28',
      pompH: 1.0,
      beard: 'full',
      beardLen: 0.85,
      beardFwd: 0.35,
      beardCol: '#16100c',
      brow: { w: 1.45, col: '#16100c', tilt: 0.05 },
      iris: '#4a2c18',
      es: 1.05,
      mouth: 'grin',
      mouthW: 1.0,
      nose: 1.1,
      outfit: 'shirt',
      belt: '#3a2618',
      torso: { sh: 1.02, mid: 0.92, bot: 0.92 },
      prop: 'vape',
    },
  }),
  collega({
    id: 'salsa',
    name: 'SALSA DOLCE',
    short: 'SALSA DOLCE',
    who: 'Salsa',
    role: 'Magazzino',
    nick: 'Il tiramisù viaggia in prima classe',
    color: '#8a5a2a',
    color2: '#16161c',
    bio: 'Gianni consegna tutto in giornata. Per i dolci usa il corriere del Giurassico.',
    stats: { forza: 5, velocita: 1, gittata: 3 },
    specialName: 'Pacco Celere',
    specialDesc: 'Pacco lanciato a parabola, pesante e difficile da parare',
    raptorName: 'CONSEGNA VELOCIRAPTOR',
    raptorDesc: 'Gianni cavalca un velociraptor con il pacco dei dolci. Attento alla coda!',
    ultName: 'CONSEGNA ESPRESSA',
    ultDesc: 'Attraversa lo schermo col muletto carico di pacchi',
    look: look({
      thigh: 21,
      shin: 21,
      torsoH: 58,
      torsoW: 72,
      headR: 46,
      legW: 22,
      limbW: 19,
      skin: '#efbf9a',
      body: '#26262e',
      arm: '#26262e',
      glove: '#efbf9a',
      leg: JEANS,
      boot: '#2a2a2a',
      neck: 6,
    }),
    H: { w: 1.08, top: 0.92, jaw: 1.06, jw: 1.14, sq: 2.2, fwd: 0.08 },
    P: {
      hairT: 'cap',
      hair: '#a2a2aa',
      line: 0.6,
      cap: '#16161c',
      capLogo: 'MAG',
      glasses: 'normal',
      es: 0.88,
      iris: '#5a4a3a',
      brow: { w: 0.9, col: '#8a8a92', tilt: 0.1 },
      noseT: 'potato',
      nose: 1.3,
      dblChin: true,
      blush: true,
      mouth: 'o',
      mouthW: 1.2,
      outfit: 'hoodie',
      belly: true,
      torso: { sh: 0.86, mid: 1.04, bot: 1.1 },
      prop: 'box',
    },
  }),
  collega({
    id: 'papa',
    name: 'PAPA-FALDONE',
    short: 'PAPA-FALDONE',
    who: 'Papa',
    role: 'Amministrazione',
    nick: 'Elegantissima, implacabile con le scadenze',
    color: '#d0457a',
    color2: '#2f6fd0',
    bio: 'Mai un centesimo fuori posto, mai una ricevuta mancante. Lancia faldoni con precisione chirurgica.',
    stats: { forza: 3, velocita: 3, gittata: 4 },
    specialName: 'Faldone Volante',
    specialDesc: 'Faldone che vola girando e torna indietro',
    ultName: 'SCADENZA F24',
    ultDesc: 'Valanga di moduli F24 e timbro gigante "PAGATO!" sull\'avversario',
    look: look({
      thigh: 29,
      shin: 29,
      torsoH: 52,
      torsoW: 46,
      headR: 41,
      skin: '#efc29e',
      body: '#ffffff',
      arm: '#ffffff',
      glove: '#efc29e',
      leg: '#2e4573',
      boot: '#b0203a',
    }),
    H: { w: 0.9, top: 1.02, jaw: 1.08, jw: 0.84, chin: 0.06, fwd: 0.1 },
    P: {
      hairT: 'sweep',
      hair: '#a8643a',
      hairHi: '#e09a5c',
      long: 1.4,
      hideEar: true,
      earring: '#e8c860',
      glasses: 'thick',
      gS: 1.62,
      es: 0.95,
      iris: '#5a3a22',
      lashes: true,
      brow: { w: 0.65, col: '#7a4a28', arch: 0.16 },
      mouth: 'smirk',
      lip: '#b5485a',
      blush: true,
      necklace: '#d8c070',
      outfit: 'shirt',
      belt: '#7a2030',
      torso: { sh: 0.96, mid: 0.8, bot: 0.96 },
      prop: 'binder',
      watch: 'big',
    },
  }),
  collega({
    id: 'baldo',
    name: 'BALDOLOMITI',
    short: 'BALDOLOMITI',
    who: 'Baldo',
    role: 'Grafica',
    nick: "Grafica vettoriale, d'alta quota",
    color: '#2a8c8c',
    color2: '#d6343c',
    bio: 'Scala montagne nel weekend e scala i livelli dei file grafici in settimana. Anche il suo calcio è ad alta risoluzione.',
    stats: { forza: 3, velocita: 4, gittata: 5 },
    specialName: 'Logo Vettoriale',
    specialDesc: 'Lancia il logo di un cliente che gira come una stella ninja',
    ultName: 'VALANGA DI STAND',
    ultDesc: "La fiera sale in quota. Una frana di stand travolge l'avversario",
    look: look({
      thigh: 39,
      shin: 39,
      torsoH: 60,
      torsoW: 46,
      headR: 38,
      legW: 17,
      limbW: 15,
      skin: '#f1c7a6',
      body: '#d6343c',
      arm: '#d6343c',
      glove: '#f1c7a6',
      leg: '#4a4f3a',
      boot: '#6b4a2a',
      neck: -6,
    }),
    H: { w: 0.84, top: 1.0, jaw: 1.24, jw: 0.8, chin: 0.06, fwd: 0.12 },
    P: {
      hairT: 'bangs',
      hair: '#6b4528',
      hairHi: '#9a6c44',
      long: 2.0,
      hideEar: true,
      es: 0.92,
      lid: 0.22,
      crow: true,
      lashes: true,
      iris: '#4a7a3a',
      noBrow: true,
      noseCol: '#f5a090',
      mouth: 'smile',
      mouthW: 1.15,
      lip: '#b8505a',
      blush: 'rgba(255,80,90,0.35)',
      freckles: true,
      outfit: 'mountain',
      scarf: '#2a8c8c',
      torso: { sh: 0.96, mid: 0.86, bot: 0.9 },
      prop: 'iceaxe',
    },
  }),
  collega({
    id: 'milanovski',
    name: 'PROVA-NOVSKI',
    short: 'PROVA-NOVSKI',
    who: 'Milanovski',
    role: 'Fonico aggiustatutto',
    nick: 'Prova, prova, uno-due... SBAM!',
    color: '#6a6a8a',
    color2: '#3c3a42',
    bio: 'Più veloce del suono. Aggiusta tutto, collega tutto, e se serve ti stende con un microfono.',
    stats: { forza: 2, velocita: 5, gittata: 3 },
    specialName: 'Microfono a Frusta',
    specialDesc: 'Fa roteare il microfono col cavo: colpisce a media distanza',
    ultName: 'LARSEN',
    ultDesc: 'Alza il volume e l’ufficio prende il volo. Anche le basse frequenze hanno le ali.',
    look: look({
      thigh: 31,
      shin: 31,
      torsoH: 58,
      torsoW: 36,
      limbW: 10,
      legW: 11,
      fist: 10,
      headR: 37,
      neckW: 13,
      neck: -12,
      skin: '#eec4a2',
      body: '#26252c',
      arm: '#26252c',
      glove: '#eec4a2',
      leg: JEANS,
      boot: '#2b2b2b',
    }),
    H: { w: 0.78, top: 1.02, jaw: 1.3, jw: 0.76, sq: 2.3, fwd: 0.18 },
    P: {
      hairT: 'messy',
      hair: '#2a1e16',
      beard: 'stubble',
      beardCol: '#3a2a1e',
      es: 0.85,
      lid: 0.48,
      gazeY: 0.35,
      gaze: 0.2,
      bags: true,
      brow: { w: 1.35, col: '#1e140e', tilt: 0.32, y: -0.1 },
      noseT: 'long',
      nose: 1.2,
      mouth: 'flat',
      mouthW: 0.85,
      ear: 1.1,
      outfit: 'sweater',
      torso: { sh: 1.0, mid: 0.9, bot: 0.88 },
      prop: 'mic',
    },
  }),
  collega({
    id: 'rega',
    name: 'RE-GA DEI CONTI',
    short: 'RE-GA',
    who: 'Rega',
    role: 'Contabile',
    nick: 'Ogni sberla è regolarmente fatturata',
    color: '#2a9a4a',
    color2: '#2a3046',
    bio: 'Un foglio di calcolo e una pila di fatture sempre in mano. Non sbaglia mai un totale.',
    stats: { forza: 3, velocita: 3, gittata: 4 },
    specialName: 'Fattura Elettronica',
    specialDesc: 'Ventaglio di 3 fatture lanciate insieme',
    ultName: 'CHIUSURA DI BILANCIO',
    ultDesc: 'Un tornado di ricevute. Alla fine i conti tornano. Dall’alto.',
    look: look({
      headR: 40,
      torsoW: 54,
      skin: '#e6b08a',
      body: '#9aa39a',
      arm: '#9aa39a',
      glove: '#e6b08a',
      leg: '#2a3046',
      boot: '#3a2618',
    }),
    H: { w: 0.94, top: 1.0, jaw: 1.06, jw: 0.88, chin: 0.05, fwd: 0.12 },
    P: {
      hairT: 'curls',
      hair: '#1d1612',
      hairHi: '#4a3a30',
      beard: 'short',
      beardCol: '#2a1d14',
      es: 1.0,
      lid: 0.22,
      crow: true,
      iris: '#5a3a20',
      brow: { w: 1.1, col: '#1d1612', arch: 0.1, tilt: -0.02 },
      cheekbones: true,
      smileLines: true,
      noseT: 'long',
      nose: 0.9,
      mouth: 'grin',
      mouthW: 1.2,
      outfit: 'polo',
      torso: { sh: 1.0, mid: 0.94, bot: 0.94 },
      prop: 'invoice',
    },
  }),
  collega({
    id: 'olivari',
    name: 'DJ OLIVA',
    short: 'DJ OLIVA',
    who: 'Olivari',
    role: 'IT e DJ',
    nick: 'Ripara il PC, poi lo lancia a tempo di musica',
    color: '#2ad0b8',
    color2: '#24252c',
    bio: 'Il supporto tecnico va a 128 BPM. Di giorno sistemi informatici, di notte consolle.',
    stats: { forza: 3, velocita: 4, gittata: 4 },
    specialName: 'Vinile Boomerang',
    specialDesc: 'Lancia un disco che torna indietro (o un notebook aperto, a sorpresa)',
    ultName: 'DROP DEL BASSO',
    ultDesc: 'Due piatti, un mixer e il basso che fa saltare tutto il reparto IT.',
    look: look({
      thigh: 28,
      shin: 28,
      torsoH: 58,
      torsoW: 62,
      headR: 42,
      neckW: 30,
      neck: 3,
      skin: '#d49a70',
      body: '#24252c',
      arm: '#24252c',
      glove: '#d49a70',
      leg: '#34507e',
      boot: '#e8e8e8',
    }),
    H: { w: 1.0, top: 0.94, jaw: 1.1, jw: 1.08, sq: 3.2, sqTop: 2.2, fwd: 0.12 },
    P: {
      hairT: 'crest',
      hair: '#1a1410',
      hairHi: '#6a5a50',
      es: 0.9,
      lid: 0.32,
      iris: '#4a3020',
      brow: { w: 1.2, col: '#120c08', tilt: 0.18, raise: [0, 0.16] },
      wrinkles: 2,
      noseT: 'potato',
      nose: 1.2,
      mouth: 'smirk',
      smileLines: true,
      ear: 1.1,
      outfit: 'hoodie',
      phones: '#2ad0b8',
      torso: { sh: 1.06, mid: 0.95, bot: 0.88 },
      prop: 'vinyl',
    },
  }),
  collega({
    id: 'miotto',
    name: 'MY8 IL REGISTA',
    short: 'MY8',
    who: 'Daniele Miotto',
    role: 'Head of IT e regista',
    nick: 'Ti stende una volta. Te la fa rivedere da tre angolazioni.',
    color: '#ff7514',
    color2: '#191c25',
    bio: 'Dalla regia alla fan cam. Se fai una figuraccia lui ha già pronto il replay.',
    stats: { forza: 4, velocita: 3, gittata: 4 },
    specialName: 'Zoom 8x',
    specialDesc: 'La telecamera parte in cerca di un primo piano. Troppo primo.',
    ultName: 'FAN CAM',
    ultDesc: 'Tre inquadrature dello stesso cazzotto. La quarta è per il pubblico.',
    look: look({
      thigh: 30,
      shin: 30,
      torsoH: 63,
      torsoW: 69,
      upper: 29,
      fore: 27,
      limbW: 21,
      legW: 22,
      fist: 14,
      headR: 39,
      neckW: 31,
      neck: 4,
      skin: '#e0a274',
      body: '#252631',
      arm: '#e0a274',
      glove: '#e0a274',
      leg: '#343544',
      boot: '#ff7921',
    }),
    H: { w: 1.04, top: 1.02, jaw: 1.1, jw: 1.1, sq: 3.1, sqTop: 2.1, fwd: 0.12 },
    P: {
      hairT: 'my8',
      hair: '#392118',
      shine: true,
      beard: 'full',
      beardCol: '#322019',
      iris: '#523320',
      es: 0.93,
      lid: 0.24,
      brow: { w: 1.24, col: '#281714', tilt: 0.15, raise: [0.06, 0.22] },
      noseT: 'potato',
      nose: 1.18,
      mouth: 'smirk',
      smileLines: true,
      ear: 1.08,
      outfit: 'crew',
      torso: { sh: 1.11, mid: 0.91, bot: 0.82 },
      biceps: 1.26,
      watch: 'big',
    },
  }),
];
// ---------- nomi delle mosse base e battute ----------
// L'ordine di visualizzazione è indipendente dagli ID numerici salvati in SQLite e nei replay.
const ordineLottatori = COLLEGHI.map((_, i) => i).sort(
  (a, b) => Number(COLLEGHI[a].id === 'olivari') - Number(COLLEGHI[b].id === 'olivari'),
);
const nomiRing = Object.freeze({
  schmid: 'Daniel',
  cassano: 'Maurizio',
  lescio: 'Elisa',
  licitra: 'Andrea',
  mutinelli: 'Barbara',
  cianciosi: 'Edoardo',
  razzari: 'Luca',
  salsa: 'Gianni',
  papa: 'Naila',
  baldo: 'Genny',
  milanovski: 'Stefan',
  rega: 'Pierluigi',
  olivari: 'Marcus',
  miotto: 'Daniele',
});
function voceSuper(actor, target, raptor = false) {
  if (actor.id === 'mutinelli' && nomiRing[target?.id]) return nomiRing[target.id] + ', hai un minuto?';
  return raptor && actor.id === 'salsa' ? actor.lines.raptor : actor.lines.ult;
}
const BATTUTE = {
  miotto: {
    pick: 'Pronti sulla due. Vai con le botte!',
    p: 'Stacco secco',
    k: 'Calcio in diretta',
    taunt: 'Scusa, la rifai? Non registravo.',
    ult: 'Mandami il replay!',
    win: 'Buona la prima. E anche la seconda!',
  },
  schmid: {
    pick: 'Ti metto in copia. E al tappeto!',
    p: 'Dritto di racchetta',
    k: 'Calcio da fondo campo',
    taunt: 'Ti mando una mail. Anzi, tre.',
    ult: 'Rispondo a tutti!',
    win: 'Fatto. Prossima riunione!',
  },
  cassano: {
    pick: 'La pietà? Fuori budget!',
    p: 'Pugno a budget ridotto',
    k: 'Calcio di bilancio',
    taunt: 'Questa spesa non è approvata.',
    ult: 'Spending review!',
    win: 'Budget azzerato, come sempre.',
  },
  lescio: {
    pick: 'Una call veloce. Porta la cena!',
    p: 'Schiaffo in vivavoce',
    k: 'Calcio fuori agenda',
    taunt: 'Mi sentite?',
    special: 'Oddio, ma era questa la call?',
    closeCall: 'Comunque, questa poteva essere una mail.',
    ult: 'Facciamo una call per organizzare la call!',
    win: 'Bene, ci aggiorniamo in call.',
  },
  licitra: {
    pick: "Daje, so' trecento slide!",
    p: 'Pugno de Roma',
    k: 'Calcio in slide',
    taunt: "Daje! Te lo spiego co' 'na slide.",
    ult: 'Ammazza che deck!',
    win: "Grazie per l'attenzione!",
  },
  mutinelli: {
    pick: 'Il primo calcio è in omaggio!',
    p: 'Jab da ring',
    k: 'Low kick',
    taunt: 'Ti rubo un secondo!',
    ult: 'Hai un minuto?',
    win: 'Visto? Un attimo!',
  },
  cianciosi: {
    pick: 'Entra in campo... il sottoscritto!',
    p: 'Pugno da panca piana',
    k: 'Calcio pre-workout',
    taunt: 'Uno contro uno. Clutch!',
    ult: 'E ora... la telecronaca!',
    win: 'Che giocata, signori!',
  },
  razzari: {
    pick: 'Hai provato a dargli un colpo?',
    p: 'Pugno risolutivo',
    k: 'Calcio "uè"',
    taunt: 'Uè, zero sbatti!',
    ult: 'Ci penso io, tranquilli!',
    win: "Risolto. Andiamo a fare l'aperitivo?",
  },
  salsa: {
    pick: 'Pacco per te! Sei a casa?',
    p: 'Pugno da magazzino',
    k: 'Calcio al bancale',
    taunt: 'Il pacco è partito.',
    ult: 'Largo! Consegna al volo!',
    raptor: 'CONSEGNA VELOCIRAPTOR!',
    win: 'Consegnato. Firma qui.',
  },
  papa: {
    pick: 'Firma qui. Prima di cadere!',
    p: 'Schiaffo elegante',
    k: 'Calcio col tacco',
    taunt: 'Hai conservato lo scontrino?',
    ult: 'Scadenza F24!',
    win: 'Pratica archiviata.',
  },
  baldo: {
    pick: 'Da quassù sembri un puntino!',
    p: "Pugno d'alta quota",
    k: 'Calcio da ferrata',
    taunt: 'Ci vediamo in vetta!',
    ult: 'Valanga di stand!',
    win: 'Vetta conquistata!',
  },
  milanovski: {
    pick: 'Prova microfono. Mi senti o no?',
    p: 'Pugno jack',
    k: 'Calcio XLR',
    taunt: 'Prova, prova... uno, due.',
    ult: 'Alzo il volume!',
    win: 'Audio perfetto.',
  },
  rega: {
    pick: 'Le botte le scarico dalle tasse!',
    p: 'Pugno detraibile',
    k: 'Calcio in partita doppia',
    taunt: 'Questa te la fatturo.',
    ult: 'Chiusura di bilancio!',
    win: 'I conti tornano.',
  },
  olivari: {
    pick: 'Alzo i bassi. Tu abbassati!',
    p: 'Pugno a 128 BPM',
    k: 'Calcio in cassa dritta',
    taunt: 'Hai provato a spegnere e riaccendere?',
    ult: 'Ora... il drop!',
    win: 'Grazie, siete un pubblico fantastico!',
  },
};
COLLEGHI.forEach((c) => {
  c.lines = BATTUTE[c.id];
});
