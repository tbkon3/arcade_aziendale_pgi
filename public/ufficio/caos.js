'use strict';
// Le super della rissa sono effetti visivi. Posizione, colpi e danni arrivano dal server.
const Caos = (() => {
  const ticks = 102,
    width = 640,
    height = 416,
    cx = 320,
    cy = 302;
  const { sin, cos, PI } = Math;
  const colori = ['#f97316', '#39c4ed', '#ff588f', '#97ce53'];
  function at(c, x, y, scale, draw, rot = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(scale, scale);
    draw(c);
    c.restore();
  }

  // Le gag restano leggibili anche se la mossa procede verso sinistra.
  function badge(c, txt, x, y, col = cream) {
    at(c, x, y, 1, () => {
      if (c.getTransform().a < 0) c.scale(-1, 1);
      comicText(c, txt, 0, 0, 25, col, { lw: 5, extrude: ink });
    });
  }

  function schmid(c, u) {
    // Alla prima risposta parte la catena delle mail, pallina da tennis compresa.
    for (let i = 0; i < 10; i++) {
      const t = (u * 1.6 + i * 0.1) % 1,
        a = (i * TAU) / 10 + u * 0.72;
      const x = cos(a) * (72 + 174 * t),
        y = -85 + sin(a) * (38 + 82 * t) - 32 * sin(PI * t);
      at(c, x, y, 0.54 + t * 0.67, i % 3 ? DR.envelope : DR.ball, a + u * 5);
    }
    const n = Math.floor(2 ** (u * 10));
    at(c, 112, -100, 1.93, DR.envelope, -0.2);
    badge(c, '+' + (n > 99 ? '99' : n) + ' MAIL' + (n > 99 ? '!' : ''), 117, -151, '#ffc252');
  }

  function cassano(c, u) {
    const x = 45 + 98 * u;
    for (let i = 0; i < 7; i++) {
      const t = (u * 2 + i / 7) % 1;
      const xx = x + 80 - 300 * t,
        yy = -80 + ((i % 2) * 2 - 1) * (40 + 50 * t) * sin(t * PI);
      at(c, xx, yy, 0.65 + t * 0.68, DR.invoice, 6 * t);
    }
    at(c, x, -86, 1.07, () => Effetti.forbici(c, { t: 92 * u }));
    if (u < 0.36) badge(c, '−' + Math.floor((u * 100) / 0.36) + '%', x + 31, -159, '#fff261');
    else {
      badge(c, 'BUDGET AZZERATO,', 88, -221, '#fff261');
      badge(c, 'COME SEMPRE.', 88, -176, '#fff');
    }
  }

  function licitra(c, u) {
    const pagina = Math.min(300, Math.floor(1 + 380 * u));
    for (let i = 0; i < 7; i++) {
      const t = (u * 2 + i / 7) % 1;
      at(c, 60 - 270 * t, -49 - 100 * sin(t * PI), 0.45 + 0.49 * t, DR.slide, 4 * t);
    }
    at(c, 117, -92, 1.76, DR.slide, -0.1);
    badge(c, pagina === 300 ? 'DOMANDE?' : pagina + ' / 300', 121, -153, '#ffd055');
  }

  function razzari(c, u) {
    // Scia di vapore disegnata lungo la parabola.
    for (let i = 13; i > 0; i--) {
      const t = u - i * 0.021;
      if (t < 0) continue;
      disc(c, 335 * t - 90, -10 - 137 * sin(PI * t) + 7 * sin(i * 3), 4 + i * 1.4, '#fff8', 1);
    }
    const x = 335 * u - 90,
      y = -10 - 137 * sin(PI * u);
    drawBigRocket(c, x, y, Math.atan2(-137 * PI * cos(PI * u), 335));
    if (u > 0.84) badge(c, 'IN ANTICIPO!', 128, -134, '#ffe45d');
  }

  function salsa(c, u, ch) {
    const t = u * 86;
    const x = 265 * u - 48;
    at(c, x, 17, 0.47, () => {
      c.translate(0, -GROUND);
      Effetti.raptor(c, 0, t);
      c.translate(-30, GROUND - 108 + Effetti.cavalcata(t));
      drawBody(
        c,
        ch,
        { ...basePose(), lean: 0.1, fa: [0.7, 1.15], ba: [1, 1], bl: [0.96, -1.23], fl: [1.28, -1.5] },
        { time: t, expr: 'win' },
      );
    });
    for (let i = 0; i < 3; i++) {
      const k = (i / 3 + u) % 1;
      at(c, x - 56 - 147 * k, -18 - 125 * sin(PI * k), 0.68 + 0.46 * k, DR.box, -4 * k);
    }
  }

  function valanga(c, u, stand) {
    const n = stand ? 7 : 10;
    for (let i = 0; i < n; i++) {
      const k = (u * 1.6 + i / n) % 1;
      const dx = ((i * 3) % n) / n;
      const x = (dx - 0.5) * 385 + 65 * k;
      const y = -177 + 202 * k * k;
      const scale = (stand ? 0.44 : 0.37) + 0.35 * k;
      const rot = (dx - 0.5) * 1.3 * (1 - k);
      at(
        c,
        x,
        y,
        scale,
        stand ? () => Fiera.stand(c, { t: 95 * u, col: colori[i % 4] }) : Effetti.f24,
        rot,
      );
      if (k > 0.89) {
        burstPath(c, x, 10, 14, 7, i);
        fs(c, '#ffb937', 2);
      }
    }
  }

  function rega(c, u) {
    Effetti.conti(c, 179, 0, u * 120);
    if (u > 0.52) Effetti.cartello(c, 257, -206 + 142 * easeOutBack(Math.min(1, (u - 0.52) * 4)));
  }

  // Lo stesso colpo in campo lungo, controcampo e primo piano. Nessun altro danno.
  function miotto(c, u, ch, target, y) {
    const shot = Math.floor(u * 3);
    const time = u * 3 - shot;
    const phase = reduced ? 0.61 : shot === 2 ? 0.26 + time * 0.51 : time;
    const hit = Math.min(1, phase * 2.4);
    const bounce = Math.max(0, sin((phase - 0.4) * PI * 1.65));
    const size = [0.52, 0.69, 0.83][shot];
    // Sopra la prima fila la replica scavalca il bersaglio, a fondo sala evita il tabellone.
    const lift = clamp(y - 310, 0, 115);
    at(c, 164, -105 - lift, 1, () => {
      if (c.getTransform().a < 0) c.scale(-1, 1);
      rect(c, -117, -77, 234, 154, ink, 10, 4, gold);
      disc(c, -99, -61, 6, '#ff3526');
      label(c, 'FAN CAM', -86, -60, 19, cream, 'left');
      label(c, ['LIVE', 'REPLAY', 'SLOW MOTION'][shot], 105, -60, 17, gold, 'right');
      c.save();
      rr(c, -111, -46, 222, 110, 4);
      c.clip();
      c.fillStyle = grad(c, -46, 110, '#26213f', '#a23527');
      c.fillRect(-111, -46, 222, 110);
      for (let i = 0; i < 13; i++) {
        const x = i * 22 - 137;
        poly(c, '#ffffff16', x, 64, x + 7, 64, x + 38, -46, x + 28, -46);
      }
      c.translate(0, 9 + size * [107, 129, 137][shot]);
      c.scale(shot === 1 ? -size : size, size);
      if (shot === 2) c.rotate(0.09);
      if (target) {
        const recoil = [38, 22, 14][shot] * bounce;
        at(c, 51 + recoil, -0.5 * recoil, 1, () => {
          c.scale(-1, 1);
          drawBody(
            c,
            target,
            { ...basePose(), lean: -0.23 * bounce, tilt: -0.22 * bounce },
            { expr: phase > 0.4 ? 'hurt' : 'normal' },
          );
        });
      }
      at(c, (target ? -98 : -55) + 35 * hit, 0, 1, () => {
        const pose = { ...basePose(), ...ANIMS.punch.a, fa: [1.57, 2.1 * (1 - hit)] };
        drawBody(c, ch, pose, { expr: 'attack' });
      });
      if (target && bounce > 0) {
        burstPath(c, 22, -103, 30 * bounce, 9);
        fs(c, '#ffe656', 3);
      }
      c.restore();
      if (!target && shot === 2) {
        comicText(c, 'SELFIE!', -65, 34, 24, '#ffe656', { lw: 5 });
      }
      for (let i = 0; i < 3; i++) {
        rect(c, i * 73 - 108, 68, 70, 5, i === shot ? gold : '#d8d9dc', 2);
      }
    });
    Regia.telecamera(c, -91, -53, 0.43);
  }

  // Le illustrazioni dei duelli sono dimensionate per combattenti più grandi.
  const duello = (draw) => (c, u) => at(c, 0, 0, 0.69, () => draw(c, u));
  const disegni = {
    miotto,
    schmid,
    cassano,
    lescio: duello((c, u) => Effetti.vortice(c, 143, -111, u * 164)),
    licitra,
    mutinelli(c, u, ch, target) {
      Palco.minuto(c, 0, -184, u * 98, target, 0.73);
    },
    cianciosi: duello((c, u) => Palco.caster(c, 224, 188, u * 150)),
    razzari,
    salsa,
    papa: (c, u) => valanga(c, u, false),
    baldo: (c, u) => valanga(c, u, true),
    milanovski: duello((c, u) => Palco.larsen(c, -155, 0, u * 160)),
    rega: duello(rega),
    olivari(c, u) {
      at(c, 0, 0, 0.63, () => Palco.dj(c, 0, 0, 170 * u));
      for (let i = 0; i < 6; i++) {
        const t = (u * 2 + i / 6) % 1;
        at(
          c,
          (i % 2 ? -1 : 1) * (83 + t * 139),
          -60 - 104 * sin(t * PI),
          0.65 + 0.65 * t,
          DR.vinyl,
          t * 11,
        );
      }
    },
  };
  function start(i, x, y, dir, ch, age = 0) {
    // I diffusori sono sul lato opposto rispetto agli altri oggetti.
    const side = ch.id === 'milanovski' ? -1 : 1;
    dir = x < 300 ? side : x > W - 300 ? -side : dir;
    return { i, x, y, dir, ch, type: 'ult', life: ticks - age };
  }
  // Schizzi fuori dal ciclo degli sprite. Con molte super contemporanee si riduce
  // solo la frequenza degli effetti, lasciando intatta quella di gioco e indicatori.
  function draw(c, e, busy, x = e.x, y = e.y) {
    const age = ticks - e.life;
    const frame = reduced ? 0 : Math.floor(age / (busy ? 4 : 2));
    if (e.frame !== frame) {
      e.frame = frame;
      if (!e.canvas) e.canvas = buffer(() => {}, width, height);
      const ctx = e.canvas.getContext('2d');
      ctx.clearRect(0, 0, width, height);
      const u = reduced ? 0.7 : age / ticks;
      ctx.save();
      ctx.translate(cx, cy);
      const zoom = reduced || e.ch.id === 'miotto' ? 1 : easeOutBack(Math.min(1, (age + 3) / 12));
      ctx.scale(e.dir * zoom, zoom);
      disegni[e.ch.id](ctx, u, e.ch, e.target, e.y);
      ctx.restore();
    }
    c.save();
    if (age < 28) {
      const k = reduced ? 1 : Math.min(1, 0.27 + age / 16);
      c.beginPath();
      const { radius, depth } = FormatoRissa.superMove;
      c.ellipse(e.x, e.y, radius * k, (radius * k) / depth, 0, 0, TAU);
      c.globalAlpha = 0.88 * (1 - age / 28);
      c.lineWidth = 7;
      c.strokeStyle = gold;
      c.stroke();
    }
    c.globalAlpha = Math.min(1, e.life / 14, (age + 2) / 6);
    if (e.ch.id === 'mutinelli') {
      x = clamp(x, 205, W - 205);
      y = Math.max(y, 388);
    }
    c.drawImage(e.canvas, x - cx, y - cy);
    c.restore();
  }

  return { start, draw };
})();
