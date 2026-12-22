'use strict';
// Coordinate logiche del canvas. Le correzioni visive non modificano mai la simulazione.
const Inquadratura = (() => {
  function attore(ch, x, y, scale, state, bubble) {
    const L = ch.look;
    const h = (L.thigh + L.shin + L.torsoH + L.headR * 2.45 - (L.neck || 0)) * scale;
    const rotola = ['launch', 'ko', 'down', 'getup'].includes(state);
    const r = rotola ? h * 0.62 : (ch.id === 'schmid' || ch.id === 'baldo' ? 119 : 94) * scale;
    const rocket = ch.id === 'razzari' && y < GROUND - 95;
    return { x, y, h, r, bubble, extra: rocket ? 125 : 0 };
  }

  // Gli effetti seguono lo stesso movimento dei lottatori. Lo sfondo riempie sempre il canvas.
  function camera(attori, top, sx, sy, cam = { x: W / 2, z: 1 }) {
    const left = Math.min(...attori.map((a) => a.x - a.r));
    const right = Math.max(...attori.map((a) => a.x + a.r));
    const high = Math.min(...attori.map((a) => a.y - a.h));
    const z = Math.min(
      Movimento.calm ? 1 : cam.z,
      (W - 24) / (right - left),
      (GROUND - top - 8) / Math.max(1, GROUND - high),
    );
    const x = clamp(W / 2 - cam.x * z + sx, 10 - left * z, W - 10 - right * z);
    const y = GROUND * (1 - z) + clamp(sy, top - high * z - GROUND * (1 - z), 10);
    return {
      apply(c) {
        c.translate(x, y);
        c.scale(z, z);
      },
      vista: attori.map((a) => ({
        ...a,
        x: x + a.x * z,
        y: y + a.y * z,
        r: a.r * z,
        h: a.h * z,
        extra: (a.extra || 0) * z,
      })),
    };
  }

  function testo(c, text, size, max) {
    c.font = 'bold ' + size + 'px "Trebuchet MS", Arial, sans-serif';
    const lines = [];
    let current = '';
    for (const word of text.split(/\s+/)) {
      const next = current ? current + ' ' + word : word;
      if (current && c.measureText(next).width > max) {
        lines.push(current);
        current = word;
      } else current = next;
    }
    lines.push(current);
    const width = Math.min(max, Math.max(...lines.map((l) => c.measureText(l).width)));
    const line = Math.ceil(size * 1.14);
    return { w: width + 34, h: lines.length * line + 19, lines, line };
  }

  function spazio(actor, box, top, bottom, areas) {
    const { w, h } = box;
    const targetX = actor.x - w / 2;
    const targetY = actor.y - actor.h - h - 27;
    const xs = [targetX];
    const ys = [targetY, top, bottom - h];
    // I bordi dei rettangoli occupati sono le alternative più vicine al punto ideale.
    for (const a of areas) {
      xs.push(a.x - w - 12, a.x + a.w + 12);
      ys.push(a.y - h - 12, a.y + a.h + 12);
    }
    let best = Infinity;
    for (const u of xs)
      for (const v of ys) {
        const x = clamp(u, 14, W - w - 14);
        const y = clamp(v, top, bottom - h);
        let score = Math.abs(x - targetX) + Math.abs(y - targetY) * 1.2;
        for (const a of areas) {
          const dx = Math.min(x + w + 8, a.x + a.w) - Math.max(x - 8, a.x);
          const dy = Math.min(y + h + 8, a.y + a.h) - Math.max(y - 8, a.y);
          if (dx > 0 && dy > 0) score += (a.weight || 1) * (2000 + dx * dy);
        }
        if (score < best) {
          best = score;
          box.x = x;
          box.y = y;
        }
      }
  }

  function disegna(c, actor, box) {
    const { x, y, w, h, lines, line } = box;
    const k = Movimento.calm ? 1 : 1 - 0.18 * (1 - clamp(actor.bubble.t / 7, 0, 1)) ** 2;
    c.translate(x + w / 2, y + h);
    c.scale(k, k);
    c.translate(-w / 2, -h);
    c.lineJoin = 'round';
    rr(c, 3, 5, w, h, 16);
    c.fillStyle = '#10101088';
    c.fill();
    rr(c, 0, 0, w, h, 16);
    fs(c, '#fff', 4);
    const tx = clamp(actor.x - x, 26, w - 26);
    const dx = clamp(actor.x - x - tx, -23, 23);
    const below = y + h / 2 > actor.y - actor.h * 0.72;
    const base = below ? 0 : h;
    const sign = below ? -1 : 1;
    c.beginPath();
    c.moveTo(tx - 11, base - sign * 2);
    c.lineTo(tx + dx, base + sign * 18);
    c.lineTo(tx + 11, base - sign * 2);
    c.strokeStyle = OUT;
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = '#fff';
    c.fill();
    c.fillStyle = OUT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    lines.forEach((s, i) => c.fillText(s, w / 2, 10 + (i + 0.5) * line, w - 32));
  }

  function dialoghi(c, actors, { top, bottom = 619, size = 23, max = 350, occupied = [] }) {
    if (!actors.some((a) => a.bubble)) return;
    const areas = occupied.slice();
    for (const a of actors) {
      const r = Math.min(93, a.r);
      areas.push({ x: a.x - r, y: a.y - a.h, w: r * 2, h: a.h + (a.extra || 0), weight: 2 });
    }
    for (const a of actors) {
      if (!a.bubble) continue;
      c.save();
      const box = testo(c, a.bubble.text, size, max);
      spazio(a, box, top, bottom, areas);
      disegna(c, a, box);
      areas.push({ ...box, y: box.y - 8, h: box.h + 17, weight: 20 });
      c.restore();
    }
  }
  return { attore, camera, dialoghi };
})();
