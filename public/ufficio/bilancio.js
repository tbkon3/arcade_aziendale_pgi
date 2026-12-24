'use strict';
// L'animazione usa il tempo della mossa: anche durante lo stop il foglio e i colpi restano sincronizzati.
const Bilancio = (() => {
  const impact = 76,
    width = 580,
    height = 270;
  const green = '#107c41',
    dark = '#093e2d',
    ink = '#111820',
    red = '#c62134';
  const lines = [
    ['Caffè per tutti', '120 €'],
    ['Team building', '2.000 €'],
    ['Aumento richiesto', '500 €'],
  ];
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  function sheet(c, t) {
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    function text(value, x, y, size, color = ink, align = 'left', max = width) {
      c.font = 'bold ' + size + 'px "Segoe UI", Arial, sans-serif';
      c.fillStyle = color;
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.fillText(value, x, y, max);
    }
    const cut = Math.min(3, Math.max(0, Math.floor((t - 6) / 14)));
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    c.lineWidth = 7;
    rect(6, 7, width, height, '#0d162a66');
    c.strokeRect(0, 0, width, height);
    rect(0, 0, width, height, '#fff');
    rect(0, 0, width, 52, green);
    rect(28, 6, 30, 40, '#21a366');
    rect(28, 26, 30, 20, '#185c37');
    rect(10, 10, 35, 33, '#063');
    text('X', 27, 27, 28, 'white', 'center');
    text('Excel', 69, 25, 30, 'white');
    text('Budget_finale_DEFINITIVO_v7.xlsx', 158, 27, 21, 'white', 'left', 365);
    text('×', 553, 25, 30, 'white', 'center');
    rect(0, 52, width, 37, '#f2f6f5');
    text('C' + Math.min(4, cut + 1), 22, 70, 21, dark);
    text('ƒx', 84, 69, 23, green);
    rect(124, 54, 452, 31, 'white');
    text('=SE(COSTA>0; "NO"; "FORSE")', 138, 70, 20);
    const cols = [0, 44, 292, 440, width];
    rect(0, 89, width, 29, '#deebe5');
    rect(0, 118, 44, 152, '#edf4f1');
    rect(440, 89, 140, 29, '#abe4bd');
    rect(43, 232, width - 43, 38, '#ffecb4');
    for (let i = 0; i < 4; i++) {
      const y = 118 + 38 * i;
      if (i < cut) rect(441, y, 138, 38, '#ffdfdf');
      rect(0, y, width, 1.5, '#91a8a0');
      rect(cols[i], 89, 1.5, 181, '#91a8a0');
      text(i + 1, 22, y + 19, 19, dark, 'center');
      if (i < 3) {
        text('ABC'[i], (cols[i + 1] + cols[i + 2]) / 2, 103, 19, dark, 'center');
        text(lines[i][0], 56, y + 19, 21);
        text(lines[i][1], 425, y + 19, 21, ink, 'right');
        if (i < cut) rect(323, y + 17, 111, 3, red);
        text(i < cut ? '0 €' : lines[i][1], 562, y + 19, 23, i < cut ? red : green, 'right');
      }
    }
    text('BUDGET', 56, 251, 23);
    text('2.620 €', 425, 251, 21, ink, 'right');
    text(['2.620 €', '2.500 €', '500 €', '0 €'][cut], 562, 251, 25, red, 'right');
    const y = 118 + 38 * cut;
    c.lineWidth = 4;
    c.strokeStyle = green;
    c.strokeRect(441, y, 138, 37);
    rect(574, y + 33, 9, 9, green);
    if (t < impact) {
      c.save();
      c.translate(454, y + 12);
      const click = t >= 20 && (t - 6) % 14 < 4;
      if (click) c.scale(0.77, 0.77);
      c.beginPath();
      for (const [x, v] of [
        [0, 0],
        [3, 40],
        [13, 30],
        [22, 49],
        [32, 44],
        [22, 26],
        [37, 25],
      ])
        c.lineTo(x, v);
      c.closePath();
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.stroke();
      c.fillStyle = '#fff';
      c.fill();
      c.restore();
    } else {
      c.save();
      c.translate(256, 165);
      c.rotate(-0.16);
      const s = 1 + 0.13 * (1 - clamp01((t - impact) / 8));
      c.scale(s, s);
      rect(-188, -35, 376, 70, '#fff9edf5');
      c.lineWidth = 6;
      c.strokeStyle = red;
      c.strokeRect(-188, -35, 376, 70);
      text('BUDGET AZZERATO,', 0, -12, 33, red, 'center', 352);
      text('COME SEMPRE.', 0, 18, 24, red, 'center', 290);
      c.restore();
    }
  }

  function draw(c, o) {
    const t = o.t,
      still = typeof Movimento !== 'undefined' && Movimento.calm;
    const enter = clamp01(t / 14);
    const drop = clamp01((t - 54) / (impact - 54));
    const after = Math.max(0, t - impact);
    const bounce = still ? 0 : Math.abs(Math.sin(after * 0.19)) * Math.max(0, 30 - after);
    const start = Math.max(158, o.top?.() ?? 0);
    const y = start + (GROUND + 10 - height - start) * drop ** 2 - bounce;
    const scale = still ? 1 : 0.56 + 0.44 * (1 - (1 - enter) ** 3);
    // Il centro segue il bersaglio, ma la finestra rimane entro il canvas anche durante lo zoom.
    const m = c.getTransform(),
      k = c.canvas.width / W;
    const margin = width / 2 + 32;
    const target = (o.target * m.a + m.e) / k;
    const x = Math.min(W - margin, Math.max(margin, target));
    c.save();
    c.setTransform(k, 0, 0, k, 0, 0);
    c.globalAlpha *= clamp01(t / 6) * (1 - clamp01((after - 42) / 18));
    c.translate(x, y + height / 2);
    c.scale(scale, scale);
    c.translate(-width / 2, -height / 2);
    sheet(c, t);
    c.restore();
  }

  function mossa({ D, fob, hit, sfx, S, training, top }) {
    return {
      pose: 'raise',
      update(t) {
        if (t === 1) this.sh = fob({ layer: 'front', target: D.x, life: impact + 60, draw, top });
        if (t === 20 || t === 34 || t === 48) sfx('tick');
        if (t === 55) sfx('whoosh');
        if (t === impact) {
          const x = this.sh.target;
          if (training || Math.abs(D.x - x) < 220)
            hit(220, { heavy: true, word: false, launch: 10, kb: 14 });
          S.shake = 1;
          sfx('quake');
          S.fx.debris(x, GROUND - 20, 20, '#eef3ee');
        }
        return t > 150;
      },
    };
  }

  function rissa(c, u) {
    c.save();
    if (c.getTransform().a < 0) c.scale(-1, 1);
    c.translate(-width * 0.39, -276 + 93 * clamp01((u - 0.43) / 0.19) ** 2);
    c.scale(0.78, 0.78);
    sheet(c, Math.floor(124 * u));
    c.restore();
  }
  return { mossa, rissa };
})();
