'use strict';
// Le entrate sono pose disegnate dal client. Non spostano i lottatori della partita.
const Entrate = (() => {
  const routines = {
    schmid: ['service', 'tennis'],
    cassano: ['stamp', 'euro'],
    lescio: ['wave', 'call'],
    licitra: ['pitch', 'slide'],
    mutinelli: ['kick', 'bolt'],
    cianciosi: ['boxing', 'target'],
    razzari: ['sprint', 'bolt'],
    salsa: ['lift', 'parcel'],
    papa: ['stamp', 'binder'],
    baldo: ['summit', 'snow'],
    milanovski: ['check', 'note'],
    rega: ['pitch', 'euro'],
    olivari: ['dance', 'record'],
    miotto: ['pitch', 'camera'],
  };
  function icon(c, type, x, y, a, sc = 1) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(sc, sc);
    switch (type) {
      case 'camera':
        Regia.telecamera(c, 0, 0, 0.135);
        break;
      case 'tennis':
        disc(c, 0, 0, 14, '#dcf749', 2.5);
        for (const d of [-1, 1]) {
          c.beginPath();
          c.moveTo(d * 8, -10);
          c.quadraticCurveTo(-d * 2, 0, d * 8, 10);
          c.lineWidth = 2.5;
          c.strokeStyle = cream;
          c.stroke();
        }
        break;
      case 'euro':
        disc(c, 0, 0, 15, gold, 2.5);
        disc(c, 0, 0, 11, '#ffa349');
        note(c, '€', 0, 1, 20, ink);
        break;
      case 'call':
        rect(c, -14, -11, 28, 21, cream, 5, 2);
        poly(c, cream, -9, 8, -9, 16, 0, 8);
        for (const k of [-7, 0, 7]) disc(c, k, 0, 2.2, ink);
        break;
      case 'binder':
        c.scale(0.54, 0.54);
        drawFaldone(c);
        break;
      case 'slide':
        rect(c, -12, -15, 24, 30, cream, 2, 2);
        disc(c, 0, -2, 8, red);
        poly(c, cyan, 0, -2, 0, -11, 9, -2);
        break;
      case 'bolt':
        poly(c, ink, -4, -17, 13, -17, 5, -4, 14, -4, -11, 19, -6, 4, -15, 4);
        poly(c, gold, -2, -15, 9, -15, 1, -2, 9, -2, -6, 12, -3, 2, -11, 2);
        break;
      case 'target':
        disc(c, 0, 0, 11, red, 2);
        disc(c, 0, 0, 7, cream);
        disc(c, 0, 0, 3, red);
        for (let i = 0; i < 4; i++) {
          c.rotate(Math.PI / 2);
          line(c, 0, 7, 0, 17, ink, 3);
        }
        break;
      case 'parcel':
        rect(c, -14, -11, 28, 23, '#dd9042', 2, 2);
        rect(c, -4, -10, 8, 21, '#ffe0a2');
        rect(c, 1, 0, 10, 7, cream);
        break;
      case 'snow':
        for (let i = 0; i < 6; i++) {
          c.rotate(Math.PI / 3);
          line(c, 0, 0, 0, -16, cream, 3);
          line(c, -5, -10, 0, -6, cream, 2);
          line(c, 5, -10, 0, -6, cream, 2);
        }
        break;
      case 'note':
        disc(c, -4, 7, 6, gold, 2);
        line(c, 1, 6, 1, -14, ink, 4);
        line(c, 1, -13, 10, -8, ink, 5);
        break;
      case 'record':
        disc(c, 0, 0, 15, ink);
        disc(c, 0, 0, 7, red);
        disc(c, 0, 0, 2, cream);
        line(c, -10, 6, -6, 10, cream, 2);
        line(c, 8, -9, 11, -4, cream, 2);
        break;
    }
    c.restore();
  }
  function pose(id, t) {
    const p = basePose(),
      phase = t % 174;
    if (reduced) return p;
    const wave = Math.sin(t * 0.13),
      beat = Math.sin(t * 0.24),
      action = Math.max(0, Math.sin(((phase - 8) * Math.PI) / 51)) * (phase < 60 ? 1 : 0);
    const hop = Math.max(0, Math.sin(((phase - 9) * Math.PI) / 26)) * (phase < 35 ? 1 : 0);
    p.y = wave * 2;
    p.fa = [0.64 + 0.1 * wave, 1.52];
    p.ba = [0.92, 0.88 + 0.14 * wave];
    p.tilt = wave * 0.044;
    p.lean = 0.04;
    switch (routines[id][0]) {
      case 'service':
        p.fa = [0.65 - 2.65 * action, 1.3 - action];
        p.ba = [1.1 + 1.35 * action, 0.23];
        p.lean = -0.18 * action;
        p.y -= hop * 8;
        break;
      case 'stamp':
        p.fa = [0.9 + 1.1 * action, 0.85 - 0.7 * action];
        p.lean = 0.12 + 0.14 * beat * action;
        p.tilt = -0.14 * action;
        if (id === 'papa') p.ba = [-0.7, 1.54];
        break;
      case 'wave':
        p.fa = [-1.6 - 0.42 * action, -0.55 + 0.35 * beat];
        p.tilt = -0.13 + 0.05 * wave;
        p.ba = [0.25, 1.45];
        break;
      case 'pitch':
        p.fa = [0.55 + 1.12 * action, 0.85 - 0.66 * action];
        p.ba = [1.2 + action, 0.26];
        p.lean = 0.2 * action;
        p.tilt = -0.08 * wave;
        break;
      case 'kick':
        p.lean = -0.22 * action;
        p.fl = [0.24 + 2.06 * action, -0.42 + 0.36 * action];
        p.ba = [1.13, 1.35];
        p.y -= hop * 5;
        break;
      case 'boxing':
        p.y -= Math.abs(beat) * 4;
        p.lean = 0.08 + beat * 0.06;
        p.fa = [0.95 + 0.58 * action, 1.47 - 1.35 * action];
        p.ba = [1.12, 1.42];
        break;
      case 'sprint':
        p.lean = 0.15 + 0.16 * action;
        p.fl = [beat * 0.68, -0.45];
        p.bl = [-beat * 0.68, -0.45];
        p.y -= Math.abs(beat) * 4;
        p.fa = [0.43, 1.04];
        p.ba = [0.65 + 0.78 * beat, 0.74];
        break;
      case 'lift':
        p.fa = [0.84 + 0.3 * wave, 0.95];
        p.ba = [0.83, 1.42];
        p.y -= 7 * action;
        p.lean = -0.12 * action;
        break;
      case 'summit':
        p.fa = [-1.7 - 0.32 * wave, -0.44];
        p.ba = [2 + 0.2 * beat, 0.23];
        p.fl = [0.3 + 0.8 * hop, -0.5 - 0.46 * hop];
        p.y -= 12 * hop;
        break;
      case 'check':
        p.fa = [1.09, 0.92 + 0.28 * beat];
        p.tilt = 0.09 * beat;
        p.ba = [1.42 + action, 0.33];
        break;
      case 'dance':
        p.fa = [-1.5 - 0.52 * wave, -0.3];
        p.ba = [1.75 + 0.46 * beat, 0.26];
        p.lean = 0.14 * wave;
        p.y -= 7 * Math.abs(beat);
        p.tilt = -0.17 * beat;
        break;
    }
    return p;
  }
  function draw(c, ch, t, x, y, w, h, flip = false) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.translate(x + w / 2, y + h / 2);
    c.scale(w / 400, h / 226);
    if (reduced) t = 30;
    rect(c, -200, -113, 400, 226, gold);
    c.save();
    c.rotate(t * 0.003);
    beams(c, 0, 0);
    c.restore();
    c.globalAlpha = 0.46;
    c.drawImage(dots, -205, -115);
    c.globalAlpha = 1;
    const inTime = reduced ? 1 : Math.min(t / 16, 1),
      walkIn = (1 - inTime) ** 3;
    c.translate((flip ? 1 : -1) * 145 * walkIn, 0);
    const dir = flip ? -1 : 1;
    c.scale(dir, 1);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + t * 0.019,
        dx = Math.sin(a) * 145,
        dy = Math.cos(a) * 76;
      icon(
        c,
        routines[ch.id][1],
        dx,
        dy,
        a * 0.3 + 0.35 * Math.sin(t * 0.05 + i),
        0.86 + 0.12 * Math.cos(a),
      );
    }
    c.beginPath();
    c.ellipse(0, 97, 66, 8, 0, 0, TAU);
    c.fillStyle = '#10101066';
    c.fill();
    c.translate(0, 96);
    const sc = ch.id === 'baldo' ? 0.79 : 0.88;
    c.scale(sc, sc);
    const p = pose(ch.id, t);
    drawBody(c, ch, p, {
      time: t,
      idle: !reduced,
      expr: t % 174 < 57 ? 'win' : t % 174 > 160 ? 'blink' : 'normal',
    });
    c.restore();
  }
  function speak(actor) {
    Snd.say(actor.lines.pick, { actor });
  }
  return { draw, icon, speak, routines };
})();
