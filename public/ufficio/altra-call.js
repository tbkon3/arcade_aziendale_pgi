'use strict';
// Le illustrazioni restano separate dalla traiettoria che calcola l’arbitro.
const AltraCall = (() => {
  const { sin, cos, PI } = Math;
  const dark = '#151420',
    white = '#fffdf8',
    orange = '#ff7618',
    violet = '#7364ed';
  const unit = (x) => Math.max(0, Math.min(1, x));
  const slow = () => typeof Movimento !== 'undefined' && Movimento.calm;

  function launch({
    F,
    D,
    shot,
    fob,
    actor,
    sfx,
    say,
    training,
    canPull,
    canSpeak,
    target = D,
    world = (x) => x,
  }) {
    const x = training ? F.x + 330 : Math.min(W - 80, F.x + 330);
    // Solo la simulazione originale del proiettile sposta il bersaglio.
    const windows = fob({
      layer: 'back',
      life: 92,
      portal: world(x),
      draw(c, o) {
        place(c, clamp(x, 248, W - 248), GROUND - 213, 0, 0.78, () =>
          conference(c, actor, 0, 0, o.t * 1.52),
        );
      },
    });
    // Il calendario cade al termine della raffica, poi salta in alto per liberare il ring.
    fob({
      layer: 'front',
      life: 148,
      onExpire() {
        if (canSpeak()) say(actor.lines.closeCall, 154);
      },
      draw(c, o) {
        if (o.t < 68) return;
        const age = o.t - 82,
          pop = unit((age - 5) / 16);
        const center = clamp(x, 136, W - 136);
        const floor = GROUND - (slow() ? 0 : pop * 200);
        const offset = slow() ? 0 : pop * (center > W - 325 ? -140 : 140);
        place(c, center + offset, floor, 0, 0.81, () => calendar(c, 0, 0, age));
      },
    });
    shot({
      x,
      y: GROUND - 105,
      r: 62,
      life: 95,
      multi: 12,
      dmg: 9,
      hit: { word: false, kb: -3, stop: 1, sfx: 'punch' },
      update(p) {
        D.hitT = Math.min(D.hitT, 10);
        if (!p.pullOff && canPull()) {
          const dx = (p.x + 40 - D.x) * 0.08;
          D.x += training ? dx : clamp(dx, -20, 20);
        }
        if (p.t === 68) sfx('whoosh');
        if (p.t === 82) sfx('bell');
      },
      onHit() {
        windows.callTarget = target;
      },
      draw(c, p) {
        const k = unit(p.t / 10) * unit((p.life - p.t) / 10);
        if (!k) return;
        place(c, x, p.y, 0, k, () => {
          unflip(c);
          if (p.t < 82) {
            box(c, -52, -20, 104, 40, 18, dark, 2);
            box(c, -49, -17, 98, 34, 16, violet);
            place(c, -31, 0, 0, 1.15, () => mic(c, false));
            label(c, 'Entra', 12, 1, 18, white, 58);
          }
        });
      },
    });
  }
  function place(c, x, y, angle, size, fn) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size, size);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    fn();
    c.restore();
  }
  function box(c, x, y, w, h, r, col, stroke = 0) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = col;
    c.fill();
    if (stroke) {
      c.lineWidth = stroke;
      c.strokeStyle = dark;
      c.stroke();
    }
  }
  function dot(c, x, y, r, color) {
    c.beginPath();
    c.arc(x, y, r, 0, PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  function label(c, text, x, y, size, color, max) {
    c.fillStyle = color;
    c.font = '900 ' + size + 'px "Arial Black",Arial,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, x, y, max);
  }
  function unflip(c) {
    const m = c.getTransform();
    if (m.a * m.d < m.b * m.c) c.scale(-1, 1);
  }
  function mic(c, mute) {
    box(c, -3, -9, 6, 11, 3, white);
    c.beginPath();
    c.arc(0, -1, 6, 0, PI);
    c.moveTo(0, 5);
    c.lineTo(0, 8);
    c.strokeStyle = white;
    c.lineWidth = 2;
    c.stroke();
    if (mute) {
      c.beginPath();
      c.moveTo(-8, -8);
      c.lineTo(8, 8);
      c.strokeStyle = '#ff4949';
      c.lineWidth = 3;
      c.stroke();
    }
  }
  const clips = ['PAUSA ACQUA', 'SEI IN MUTO!', 'BLOCCATA', 'DOV’È IL LINK?', 'MI SENTITE?'];
  function windowCard(c, actor, id, t) {
    unflip(c);
    const accent = ['#95dff4', '#ffbbb5', '#9b9af6', '#ffcc92', '#98efbb'][id];
    box(c, -71, -45, 150, 106, 11, '#18142dc0');
    box(c, -75, -51, 150, 106, 10, white, 4);
    box(c, -71, -47, 142, 98, 7, accent);
    c.save();
    c.clip();
    const wave = sin(t * 0.19 + id);
    for (let i = 0; i < 5; i++) box(c, i * 34 - 80, -50, 13, 105, 4, '#ffffff27');
    c.save();
    c.translate(0, 1);
    c.rotate(id === 2 ? -0.35 : wave * (id === 3 ? 0.28 : 0.12));
    box(c, -31, 30, 62, 44, 17, dark);
    drawPortraitHead(
      c,
      actor,
      id === 3 ? wave * 21 : 0,
      -3,
      0.72,
      id === 3,
      ['blink', wave > 0 ? 'attack' : 'win', 'hurt', 'normal', 'ult'][id],
      id === 2 ? 10 : t,
    );
    c.restore();
    if (id === 0) {
      place(c, 37, 22, -0.58 + 0.14 * wave, 0.89, () => PROPS.bottle(c, { x2: 0, y2: 0 }, {}, (v) => v));
    } else if (id === 2) {
      for (let j = 0; j < 4; j++) {
        c.fillStyle = ['#a6efffa6', '#fff9'][j % 2];
        c.fillRect(-75, -24 + j * 16, 150, 3);
      }
      c.beginPath();
      c.arc(20, 0, 13, t * 0.14, t * 0.14 + 4.4);
      c.strokeStyle = white;
      c.lineWidth = 5;
      c.stroke();
    } else if (id === 3) {
      label(c, '?', 48, -9, 41, dark, 31);
      place(c, 27 + 8 * wave, 15 + wave * 8, -0.25, 1, () => {
        tile(c, 'M0 -16 L0 7 L6 3 L12 14 L17 11 L11 0 L19 0Z', white, dark, 2);
      });
    } else if (id === 4) {
      for (let j = 0; j < 4; j++) {
        const h = 6 + 14 * Math.abs(sin(t * 0.26 + j));
        box(c, 37 + j * 7, -h / 2, 4, h, 2, '#17493b');
      }
    }
    box(c, -77, 28, 154, 29, 0, dark);
    label(c, clips[id], 0, 41, 16, white, 134);
    box(c, -66, -41, 24, 24, 7, id === 1 ? '#620f2a' : dark);
    place(c, -54, -29, 0, 0.92, () => mic(c, id === 1));
    dot(c, 57, -35, 7, id === 2 ? '#ff3e42' : '#42d673');
    c.restore();
  }
  function conference(c, actor, x, y, t) {
    const calm = slow();
    const time = calm ? 39 : t;
    const strength = unit((t - 4) / 16) * unit((119 - t) / 25);
    if (strength <= 0) return;
    place(c, x, y, 0, 1, () => {
      unflip(c);
      c.globalAlpha *= strength;
      // Portale di pixel e notifiche, distinto dal buco nero dell’ultimate.
      const halo = c.createRadialGradient(0, 0, 20, 0, 0, 204);
      halo.addColorStop(0, '#1c144bed');
      halo.addColorStop(0.64, '#7958fbc2');
      halo.addColorStop(1, '#6143ff00');
      dot(c, 0, 0, 204, halo);
      for (let j = 0; j < 20; j++) {
        const f = (time * 0.022 + j / 20) % 1,
          a = time * 0.065 + j * 1.571 + f * 3;
        place(c, cos(a) * (48 + f * 169), sin(a) * (38 + f * 106), a, 1, () => {
          box(c, -9, -8, 18, 16, 3, [white, violet, orange, '#83deff'][j % 4]);
        });
      }
      for (let j = 0; j < 4; j++) {
        c.beginPath();
        const a = time * 0.08 + (j * PI) / 2;
        c.ellipse(0, 0, 105, 78, 0.05, a, a + 1.24);
        c.strokeStyle = j % 2 ? white : '#9ce9ff';
        c.lineWidth = 6;
        c.stroke();
      }
      for (let i = 0; i < 5; i++) {
        const grow = calm ? 1 : unit((t - 4 - i * 5) / 11);
        if (!grow) continue;
        const a =
          (i * PI * 2) / 5 - PI * 0.5 + (calm ? 0 : t * 0.018 + Math.max(0, t - 62) ** 2 * 0.00165);
        const radius = calm ? 1 : 1 - 0.79 * unit((t - 86) / 38);
        const depth = sin(a);
        const scale = (0.94 + 0.08 * depth) * grow * (0.55 + 0.45 * radius);
        place(c, cos(a) * 229 * radius, depth * 135 * radius, cos(a) * 0.09, scale, () => {
          c.transform(1 - 0.12 * Math.abs(cos(a)), 0.03 * sin(a), 0, 1, 0, 0);
          windowCard(c, actor, i, time);
        });
      }
    });
  }
  // Solo durante la presa effettiva. Nessun movimento visivo dopo lo sgancio.
  function pull(c, x, y, t, portal) {
    if (t < 6 || t >= 38 || slow()) return;
    const k = sin(((t - 6) * PI) / 32),
      a = k * 0.44;
    const scale = 1 - 0.42 * k;
    c.translate(x + (clamp(portal, 248, W - 248) - x) * k, y - 104 - k * 100);
    c.rotate(a * sin(t * 0.2));
    c.scale(scale, scale);
    c.translate(-x, 104 - y);
  }
  function calendar(c, x, floor, age) {
    const calm = slow(),
      drop = unit((age + 14) / 14),
      fade = unit((66 - age) / 12);
    if (!fade) return;
    const bounce = calm || age < 0 ? 0 : Math.abs(sin(age * 0.23)) * Math.exp(-age * 0.105);
    const y = floor - 103 - (calm ? 0 : 510 * (1 - drop * drop) + 53 * bounce);
    place(c, x, y, calm ? 0 : (drop - 1) * 0.43 + 0.09 * bounce, 1, () => {
      unflip(c);
      c.globalAlpha *= fade * (calm ? drop : 1);
      const blue = '#145abe';
      if (age >= 0) {
        for (let i = 0; i < 12; i++) {
          const a = (PI * i) / 6,
            k = calm ? 0.4 : unit(age / 32);
          place(
            c,
            cos(a) * (124 + k * 96),
            sin(a) * (80 + k * 53) - 46 * k,
            a + k * 3,
            1 - k * 0.6,
            () => {
              box(c, -15, -19, 30, 40, 2, white, 2);
              box(c, -15, -17, 30, 9, 1, blue);
              label(c, String(i + 12), 0, 5, 15, dark, 23);
            },
          );
        }
      }
      box(c, -139, -86, 284, 190, 12, '#273461', 5);
      box(c, -145, -99, 284, 188, 12, white, 5);
      box(c, -145, -99, 284, 52, 10, blue, 4);
      for (let i = 0; i < 6; i++) box(c, -114 + i * 44, -110, 12, 25, 5, white, 3);
      label(c, 'Outlook   /   CALENDARIO', -3, -68, 18, white, 249);
      label(c, '09:00 – 09:15', -2, -21, 24, blue, 232);
      box(c, -128, 0, 249, 42, 6, orange);
      label(c, 'RIUNIONE FINITA', -3, 23, 25, dark, 232);
      label(c, 'Lescio è entrata alle 09:16', -3, 65, 18, dark, 248);
    });
  }
  function rumble(c, x, y, a, actor) {
    place(c, x, y, 0, 0.78, () => {
      windowCard(c, actor, 4, a * 35);
    });
  }
  return { launch, pull, rumble };
})();
