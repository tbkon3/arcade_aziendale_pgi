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
  // I colori alternativi e gli accessori si applicano solo al disegno del singolo giocatore.
  const premi = {
    schmid: {
      name: 'Match point',
      desc: 'Fascia da tennis e completo da Wimbledon',
      body: '#fff8e9',
      boot: '#bdee2b',
    },
    cassano: {
      name: 'Tesoro aziendale',
      desc: 'Cilindro con euro e completo verde bilancio',
      body: '#0c885b',
      boot: '#eea629',
    },
    lescio: {
      name: 'Sua Maestà la call',
      desc: 'Corona con microfono silenziato e giacca viola',
      body: '#ad49cd',
      boot: '#ffbf31',
    },
    licitra: {
      name: 'Slide da Oscar',
      desc: 'Ciak da regista e smoking bordeaux',
      body: '#922139',
      boot: '#eac355',
    },
    mutinelli: {
      name: 'Un minutino',
      desc: 'Sveglia da ring e canotta fucsia',
      body: '#ed277a',
      boot: '#ffca32',
    },
    cianciosi: {
      name: 'Modalità MVP',
      desc: 'Alloro dorato e maglia da campione',
      body: '#4451cc',
      boot: '#ffbc0a',
    },
    razzari: {
      name: 'Disastro evitato',
      desc: 'Casco di emergenza e divisa ad alta visibilità',
      body: '#ff7519',
      boot: '#293040',
    },
    salsa: {
      name: 'Corriere al tiramisù',
      desc: 'Torta con ciliegina e felpa alla fragola',
      body: '#ff6991',
      boot: '#73dbda',
    },
    papa: {
      name: 'Santo F24',
      desc: 'Aureola fiscale e camicia da cerimonia',
      body: '#7350bc',
      boot: '#ffbc0a',
    },
    baldo: {
      name: 'Après-stand',
      desc: 'Maschera da sci e giacca color ghiacciaio',
      body: '#20bed3',
      boot: '#fa642d',
    },
    milanovski: {
      name: 'Volume 11',
      desc: 'Cuffie da fonico e maglia verde acido',
      body: '#99cb26',
      boot: '#2ec0ff',
    },
    rega: {
      name: 'Re dei conti',
      desc: 'Corona con spunta verde e polo regale',
      body: '#c73831',
      boot: '#ffb41c',
    },
    olivari: {
      name: 'Disco di platino',
      desc: 'Visore da DJ e felpa argentata',
      body: '#bdc8e3',
      boot: '#ff38b3',
    },
    miotto: {
      name: 'MY8 LIVE',
      desc: 'Cappello arancione e maglia da regia',
      body: '#fff0cd',
      boot: '#f4f3fa',
    },
  };
  function accessorio(c, L) {
    const id = L.premio;
    c.save();
    c.scale(L.headR / 100, L.headR / 100);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const gold = finish(c, -143, 94, ['#fff4aa', '#ffb11b', '#e38d15', '#ffe96c']);
    const neon = finish(c, -92, 54, ['#261350', '#9b44ed', '#10dcff', '#bfffff']);
    const stroke = (d, color, w) => path(c, d, null, color, w);
    const gleam = (x, y) => {
      c.save();
      c.translate(x, y);
      path(c, 'M0 -15L4 -4L13 0L4 4L0 15L-4 4L-13 0L-4 -4Z', white, ink, 2);
      c.restore();
    };
    switch (id) {
      case 'schmid':
        path(c, 'M-79 -73 L-116 -102L-102 -68L-123 -55L-75 -48Z', '#86c822', ink, 5);
        path(c, 'M-84 -76 Q-9 -102 81 -79L86 -51Q-4 -70 -87 -46Z', white, ink, 5);
        stroke('M-80 -63 Q-10 -85 81 -66', '#21895a', 7);
        ellipse(c, 14, -72, 21, 21, '#d7f627', 5);
        stroke('M2 -87Q18 -76 3 -56M25 -86Q10 -75 27 -57', white, 4);
        break;
      case 'cassano':
        c.rotate(-0.11);
        path(
          c,
          'M-51 -75L-61 -133 Q-4 -153 66 -135 L56 -75Z',
          finish(c, -140, 63, ['#208256', '#083832']),
          ink,
          6,
        );
        ellipse(c, 2, -134, 63, 11, '#319570', 5);
        rect(c, -54, -104, 114, 25, 4, gold, 4);
        ellipse(c, 2, -74, 87, 14, '#146045', 6);
        ellipse(c, 14, -103, 26, 26, gold, 5);
        text(c, '€', 14, -101, 37, ink);
        gleam(-42, -134);
        break;
      case 'lescio':
      case 'rega':
        path(c, 'M-72 -64L-91 -122L-38 -98L0 -143L41 -98L92 -121L74 -62Q0 -79 -72 -64Z', gold, ink, 6);
        for (const x of [-89, 0, 90]) ellipse(c, x, x ? -122 : -142, 8, 8, white, 4);
        path(c, 'M-76 -84Q0 -98 77 -84L73 -61Q3 -77 -72 -61Z', gold, ink, 5);
        ellipse(c, 4, -94, 27, 27, id === 'rega' ? '#059354' : '#cf1746', 5);
        if (id === 'rega') stroke('M-9 -93L1 -83L18 -104', white, 8);
        else {
          rect(c, -1, -111, 10, 23, 5, white);
          stroke('M-9 -96Q-8 -76 17 -90M4 -85V-79', white, 3);
          stroke('M-12 -110L20 -78', '#9b1535', 9);
          stroke('M-12 -110L20 -78', white, 5);
        }
        gleam(-57, -95);
        break;
      case 'licitra':
        c.rotate(0.1);
        rect(c, -70, -107, 147, 50, 5, ink, 5);
        c.save();
        c.translate(-70, -110);
        c.rotate(-0.15);
        rect(c, 0, -18, 147, 20, 2, white, 5);
        for (let i = 0; i < 5; i++) stroke('M' + (10 + i * 29) + ' -15l10 14', ink, 10);
        c.restore();
        text(c, 'SLIDE  999', 4, -80, 24, white);
        rect(c, -67, -103, 141, 5, 1, orange);
        break;
      case 'mutinelli':
        c.translate(-55, -86);
        c.rotate(-0.25);
        for (const x of [-28, 28]) ellipse(c, x, -35, 19, 12, '#fc4782', 5);
        ellipse(c, 0, 0, 45, 45, '#ffb319', 6);
        ellipse(c, 0, 0, 36, 36, white, 4);
        for (let i = 0; i < 12; i++) {
          c.rotate(Math.PI / 6);
          rect(c, -2, -33, 4, 7, 1, ink);
        }
        stroke('M0 -23V0L17 6', ink, 6);
        ellipse(c, 0, 0, 5, 5, '#f6324b');
        break;
      case 'cianciosi':
        for (const side of [-1, 1]) {
          c.save();
          c.scale(side, 1);
          stroke('M94 -20Q102 -115 30 -120', ink, 9);
          for (let i = 0; i < 6; i++) {
            c.save();
            c.translate(92 - 55 * (i / 5) ** 2, -38 - 16 * i);
            c.rotate(0.65 - i * 0.35);
            ellipse(c, 0, 0, 11, 24, gold, 4);
            stroke('M0 16V-10', '#a55311', 2);
            c.restore();
          }
          c.restore();
        }
        rect(c, -46, -100, 92, 38, 10, ink, 4);
        text(c, 'MVP', 0, -80, 30, '#ffdc42');
        break;
      case 'razzari':
        path(c, 'M-96 -64Q-88 -151 2 -144Q93 -142 100 -65Z', gold, ink, 6);
        path(c, 'M-19 -83L-25 -145L14 -149L31 -82Z', '#ffba10', ink, 4);
        rect(c, -105, -83, 222, 22, 10, '#ffc822', 6);
        path(c, 'M10 -135L-9 -108H4L-1 -89L25 -119H11Z', ink);
        gleam(-50, -109);
        break;
      case 'salsa':
        c.rotate(-0.09);
        rect(c, -70, -115, 144, 52, 10, '#cd7445', 5);
        rect(c, -70, -96, 144, 13, 3, '#ffedb7', 3);
        path(
          c,
          'M-71 -112Q-5 -139 74 -110V-96Q49 -113 43 -90Q32 -74 26 -100Q6 -110 0 -94Q-9 -82 -19 -101Q-45 -108 -51 -87Q-65 -84 -71 -112Z',
          '#fff0e2',
          ink,
          4,
        );
        ellipse(c, 2, -129, 16, 16, '#f42049', 4);
        stroke('M4 -140Q9 -155 24 -152', '#36742d', 5);
        ellipse(c, -3, -135, 4, 4, white);
        rect(c, -83, -70, 177, 12, 6, white, 5);
        break;
      case 'papa':
        c.rotate(0.09);
        c.translate(-5, -123);
        for (const [color, w] of [
          [ink, 21],
          ['#ffb714', 13],
          ['#fff5b0', 5],
        ]) {
          c.beginPath();
          c.ellipse(0, 0, 79, 16, 0, 0, 2 * Math.PI);
          c.strokeStyle = color;
          c.lineWidth = w;
          c.stroke();
        }
        gleam(62, -10);
        gleam(-51, 16);
        break;
      case 'baldo':
      case 'olivari': {
        const snow = id === 'baldo';
        if (snow) c.translate(0, -10);
        const lens = 'M-89 -78 Q0 -104 95 -78 L88 -45 Q84 -29 32 -33L8 -48L-15 -32Q-75 -23 -85 -46Z';
        path(c, lens, snow ? white : ink, ink, 7);
        c.scale(0.89, 0.82);
        c.translate(0, -12);
        path(c, lens, snow ? finish(c, -85, 56, ['#432380', '#fe7246', '#ffd572']) : neon, ink, 4);
        if (snow) stroke('M-47 -78L-78 -47M-23 -81L-62 -40M74 -72L54 -52', white, 6);
        else
          for (let j = 0; j < 15; j++)
            rect(c, -70 + j * 11, -64, 6, 5 + Math.abs(Math.sin(j)) * 14, 2, '#efffff');
        break;
      }
      case 'milanovski':
        stroke('M-94 -24Q-104 -133 0 -131Q96 -132 97 -20', ink, 23);
        stroke('M-94 -24Q-104 -133 0 -131Q96 -132 97 -20', '#78d704', 10);
        for (const x of [-95, 95]) {
          rect(c, x - 20, -52, 40, 77, 18, ink, 5);
          rect(c, x - 15, -46, 30, 65, 13, '#c7fd28', 4);
          text(c, '11', x, -14, 22, ink);
        }
        break;
    }
    c.restore();
  }
  const looks = new WeakMap();
  function costume(ch, live) {
    if (!live || !premi[ch.id]) return ch;
    if (!looks.has(ch)) {
      const { body, boot } = premi[ch.id];
      const arm = ch.look.arm === ch.look.body ? body : ch.look.arm;
      looks.set(ch, { ...ch, look: { ...ch.look, body, arm, boot, live: true, premio: ch.id } });
    }
    return looks.get(ch);
  }
  return { casco, maglia, telecamera, fan, costume, premi, accessorio };
})();
