'use strict';
// Accessori di MY8 e regia della Fan Cam. Il replay legge solo il canvas, mai la webcam.
const Regia = (() => {
  const ink = '#11131e',
    orange = '#ff7012',
    white = '#fff7e7';
  function rect(c, x, y, w, h, r, color, l = 0) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
    if (l) {
      c.strokeStyle = ink;
      c.lineWidth = l;
      c.stroke();
    }
  }
  function ellipse(c, x, y, w, h, color, line = 0) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    if (line) {
      c.lineWidth = line;
      c.strokeStyle = ink;
      c.stroke();
    }
  }
  function path(c, d, fill, edge = ink, width = 4) {
    const p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (edge) {
      c.lineWidth = width;
      c.strokeStyle = edge;
      c.stroke(p);
    }
  }
  function text(c, msg, x, y, size, color) {
    c.save();
    c.translate(x, y);
    if (c.getTransform().a < 0) c.scale(-1, 1);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 ' + size + 'px Arial';
    c.fillStyle = color;
    c.fillText(msg, 0, 0);
    c.restore();
  }
  function finish(c, y, h, colors) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function casco(c, L) {
    c.save();
    c.scale(L.headR / 100, L.headR / 100);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    if (L.live) {
      const cloth = finish(c, -150, 118, ['#ffce65', '#ed6315', '#fa9426', '#aa3811']);
      path(c, 'M-108 -66 Q-98 -134 -76 -138 Q-10 -162 64 -131 Q87 -116 100 -61Z', cloth, ink, 6);
      path(c, 'M-96 -86 Q-14 -110 93 -87 L99 -66 Q-11 -83 -99 -63Z', '#773211');
      path(
        c,
        'M-145 -68 Q-113 -63 -83 -75 Q16 -108 143 -63 Q154 -55 127 -44 Q111 -38 95 -45 Q7 -68 -89 -29 Q-138 -29 -145 -68Z',
        cloth,
        ink,
        6,
      );
      path(c, 'M-132 -58 Q-101 -50 -54 -68 Q40 -96 129 -61', null, '#ffc255', 5);
      path(
        c,
        'M-62 -14 L4 -13 L15 -8 L98 -15 L95 10 L31 19 L20 9 L8 17 L-46 17Z',
        finish(c, -15, 34, ['#fd6b2b', '#241331', '#38f0ff', '#1a1e54', '#ec37cb']),
        ink,
        6,
      );
      path(c, 'M-32 6 L-9 -6 M-18 6 L-2 -3 M53 4 L74 -7', null, white, 4);
    } else {
      path(c, 'M-97 5 C-116 -130 62 -169 96 -43', null, ink, 19);
      path(c, 'M-100 -18 C-101 -99 38 -151 88 -62', null, '#657182', 6);
      rect(c, -120, -32, 45, 79, 18, '#222833', 6);
      ellipse(c, -104, 6, 20, 30, '#51586a', 5);
      ellipse(c, -104, 6, 13, 21, '#141621');
      ellipse(c, -104, 6, 6, 9, orange);
      path(c, 'M-105 27 Q-84 64 -18 50', null, ink, 8);
      rect(c, -30, 39, 39, 20, 10, '#363742', 4);
      rect(c, -20, 42, 18, 4, 2, '#84889a');
    }
    c.restore();
  }
  function maglia(c, L) {
    c.save();
    c.lineJoin = 'round';
    if (!L.live) {
      path(c, 'M-18 -60 L1 -16 L23 -61', null, ink, 7);
      path(c, 'M-18 -60 L1 -16 L23 -61', null, orange, 3);
      rect(c, -8, -21, 18, 22, 3, orange, 2);
      rect(c, -4, -17, 10, 3, 1, white);
      text(c, 'IT', 1, -7, 9, white);
    }
    text(c, 'MY8', L.live ? 6 : 20, L.live ? -32 : -31, L.live ? 19 : 10, L.live ? ink : white);
    c.restore();
  }
  function telecamera(c, x, y, scale = 1) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.lineJoin = 'round';
    const metal = finish(c, -45, 90, ['#7e8596', '#1e2133', '#4a5164', '#11111d']),
      barrel = finish(c, -48, 98, ['#c1ac89', '#fffbe7', '#ccc2aa', '#938169']);
    path(c, 'M-84 27 L-44 40 L-72 93 L-104 83Z', metal, ink, 5);
    rect(c, -127, -63, 106, 38, 10, ink);
    rect(c, -115, -56, 78, 18, 4, '#656675');
    rect(c, -145, -45, 150, 108, 14, metal, 6);
    rect(c, -129, -27, 80, 48, 5, ink);
    rect(c, -122, -21, 66, 34, 4, '#234360');
    text(c, '8×', -90, -3, 25, white);
    for (let i = 0; i < 5; i++) ellipse(c, -120 + i * 16, 39, 5, 5, i < 3 ? '#5cfcba' : '#f25a33');
    rect(c, -38, -29, 26, 71, 7, '#11141c', 2);
    rect(c, -8, -39, 132, 79, 8, barrel, 5);
    for (const a of [-8, 27, 73, 93]) rect(c, a, -42, a === 27 ? 22 : 9, 84, 3, metal, 3);
    rect(c, 106, -54, 36, 108, 5, metal, 5);
    ellipse(c, 142, 0, 20, 54, '#292d3a', 5);
    ellipse(c, 144, 0, 15, 44, '#080d27', 3);
    ellipse(c, 145, 3, 11, 30, finish(c, -25, 54, ['#8557ee', '#081330', '#44e0fa']));
    ellipse(c, 150, -15, 4, 11, '#ffffffaa');
    rect(c, -31, -80, 64, 33, 7, '#e91e29', 5);
    text(c, 'REC', 1, -62, 21, white);
    rect(c, 29, -67, 87, 12, 5, ink);
    for (let i = 0; i < 17; i++)
      ellipse(c, 58 + 3 * i, -65 + Math.sin(7 * i) * 5, 16, 14, i % 2 ? '#80838d' : '#545763');
    c.restore();
  }
  function fan(c, x, y, shot) {
    const t = shot.t;
    const calm = Movimento.calm,
      pass = Math.min(3, Math.floor(t / 34)),
      a = t % 34;
    const w = calm ? 208 : [215, 161, 122, 260][pass],
      camera = pass === 1 ? -1 : 1;
    c.save();
    // Il riquadro ingrandisce il bersaglio prima di disegnare le sovraimpressioni.
    const m = c.getTransform(),
      px = m.a * x + m.e,
      py = m.d * y + m.f,
      sw = Math.abs(m.a) * w,
      sh = Math.abs(m.d) * w * 0.55;
    // Un fotogramma ogni due tick, solo per la durata della mossa.
    // Cattura prima di disegnare la cornice, anche quando il bersaglio è al centro.
    const film = (shot.frames ??= new Map()),
      frame = Math.floor(a / 2);
    if ((pass === 0 || pass === 3) && !film.has(pass * 20 + frame)) {
      const sample = document.createElement('canvas');
      sample.width = 288;
      sample.height = 160;
      sample.getContext('2d').drawImage(c.canvas, px - sw / 2, py - sh / 2, sw, sh, 0, 0, 288, 160);
      film.set(pass * 20 + frame, sample);
    }
    const idx = pass === 3 ? 60 + frame : frame;
    const source = film.get(idx) || film.get(idx - 1) || film.get(idx + 1);
    const x0 = x > 690 ? 607 : 762;
    c.save();
    c.translate(x0, 257);
    if (m.a < 0) c.scale(-1, 1);
    if (!calm) c.rotate([-0.04, 0.04, -0.07, 0][pass]);
    rect(c, -181, -104, 362, 208, 10, ink, 5);
    rect(c, -178, -101, 356, 202, 9, orange);
    c.save();
    c.scale(camera, 1);
    if (source) {
      const z = calm ? 1 : [1, 1.22, 1.57, 1][pass];
      c.drawImage(source, 144 - 144 / z, 80 - 80 / z, 288 / z, 160 / z, -172, -95, 344, 190);
    } else c.drawImage(c.canvas, px - sw / 2, py - sh / 2, sw, sh, -172, -95, 344, 190);
    c.restore();
    rect(c, -164, -89, 108, 30, 5, '#da2532');
    text(c, ['● LIVE', 'REPLAY', 'ZOOM 8×', 'FAN CAM'][pass], -110, -72, 18, white);
    rect(c, -173, 65, 346, 35, 3, ink);
    text(
      c,
      ['PRONTI SULLA DUE', 'ME LA RIFAI?', 'ANCORA PIÙ VICINO', 'BUONA LA TERZA!'][pass],
      0,
      83,
      20,
      white,
    );
    c.restore();
    if (pass === 3) {
      for (let j = 0; j < 14; j++) {
        const v = calm ? 22 : a;
        text(
          c,
          j % 2 ? '♥' : '★',
          x + Math.sin(11 * j) * 96,
          y - 25 - ((v * 3 + 13 * j) % 126),
          24,
          j % 2 ? '#fc3562' : orange,
        );
      }
    }
    const push = calm ? 0 : Math.min(1, Math.max(0, 1 - Math.abs(a - 19) / 8)) * 89;
    c.translate(Math.max(142, Math.min(1138, x - camera * (230 - push))), y + 27);
    c.scale(camera, 1);
    telecamera(c, 0, 0, 0.91);
    c.restore();
  }
  function costume(ch, live) {
    if (!live || ch.id !== 'miotto') return ch;
    return { ...ch, look: { ...ch.look, body: '#fff0cd', boot: '#f4f3fa', live: true } };
  }
  return { casco, maglia, telecamera, fan, costume };
})();
