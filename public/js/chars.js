'use strict';
// =============================================================
//  PERSONAGGI: dati, statistiche e disegno procedurale caricaturale
//  (testoni, corpicini, contorni spessi da fumetto).
// =============================================================
const OUT = '#101010';
const FONT = 'Impact, "Arial Black", "Franklin Gothic Heavy", sans-serif';
const TAU = Math.PI * 2;

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  if (f < 1) {
    r *= f;
    g *= f;
    b *= f;
  } else {
    const k = f - 1;
    r += (255 - r) * k;
    g += (255 - g) * k;
    b += (255 - b) * k;
  }
  return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
}
function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function fs(ctx, fill, lw) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (lw !== 0) {
    ctx.lineWidth = lw || 4;
    ctx.strokeStyle = OUT;
    ctx.stroke();
  }
}
function circ(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, TAU);
}
function starPath(ctx, x, y, r, inner = 0.45, n = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n,
      q = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
}

// ---------- arti: due segmenti con contorno ----------
// Luce trasversale e luce riflessa. Orientamento nello spazio dello schermo.
function lacquer(c, x, y, u, v, ...colors) {
  const g = c.createLinearGradient(x, y, u, v);
  colors.forEach((v, i) =>
    Array.isArray(v) ? g.addColorStop(v[0], v[1]) : g.addColorStop(i / (colors.length - 1), v),
  );
  return g;
}
function lamp(c, x, y, r, ...colors) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function fabric(c, ax, ay, bx, by, w, col) {
  const len = Math.hypot(ax - bx, ay - by) || 1,
    tx = (by - ay) / len,
    ty = (ax - bx) / len,
    v = c.getTransform();
  const dir = Math.sign((v.a + v.b) * tx + (v.c + v.d) * ty) || 1;
  const sx = tx * w * 0.5 * dir,
    sy = ty * w * 0.5 * dir;
  return lacquer(
    c,
    ax - sx,
    ay - sy,
    ax + sx,
    ay + sy,
    'rgba(249,250,255,.55)',
    [0.09, 'rgba(255,255,255,.18)'],
    [0.38, 'rgba(255,255,255,.01)'],
    [0.83, 'rgba(24,16,42,.35)'],
    'rgba(68,51,95,.12)',
  );
}
function pen(c, path, color, w) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke(new Path2D(path));
}
function tile(c, path, col, stroke, w = 1) {
  const p = new Path2D(path);
  c.fillStyle = col;
  c.fill(p);
  if (stroke) {
    c.lineWidth = w;
    c.strokeStyle = stroke;
    c.stroke(p);
  }
}
function limb(ctx, x, y, a1, l1, a2, l2, w, c1, c2, leg = false) {
  const x1 = x + Math.sin(a1) * l1,
    y1 = y + Math.cos(a1) * l1,
    a = a1 + a2;
  const x2 = x1 + Math.sin(a) * l2,
    y2 = y1 + Math.cos(a) * l2;
  const c = ctx;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  function segment(ax, ay, bx, by, color, r) {
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.lineWidth = r;
    c.strokeStyle = color;
    c.stroke();
    c.strokeStyle = fabric(c, ax, ay, bx, by, r, color);
    c.stroke();
  }
  c.strokeStyle = OUT;
  c.lineWidth = w + 5.9;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
  segment(x, y, x1, y1, c1, w + 0.6);
  segment(x1, y1, x2, y2, c2, w);
  c.translate(x1, y1);
  c.rotate(-a);
  c.scale(w / 20, w / 20);
  tile(c, 'M-9 -3 Q-4 0 7 2 L-9 1Z', '#130e2552');
  pen(c, 'M-6 3 Q-4 5 1 5', '#ffffff42', 1.1);
  if (leg) {
    pen(c, 'M-7 6 L-7 21', '#ffd6ab41', 1.1);
    pen(c, 'M-8 18 Q2 15 7 18 M-8 20 L8 21', '#120c2444', 1.9);
  } else {
    const h = (l2 * 20) / w - 10;
    c.translate(0, h);
    pen(c, 'M-9 -1 Q0 2 9 -1', '#130f2554', 2.2);
    pen(c, 'M-8 -3 Q1 0 8 -3', '#fff6e662', 1.1);
  }
  c.restore();
  return { x1, y1, x2, y2, ang: a, sx: x, sy: y };
}
function fist(ctx, x, y, r, col) {
  const c = ctx;
  c.save();
  c.translate(x, y);
  c.scale(r / 12, r / 12);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (r >= 16) {
    tile(
      c,
      'M-12 5 Q-17 -7 -8 -11 C9 -19 20 -2 9 10 Q3 15 -7 10Z',
      lamp(c, -4, -7, 19, '#ffb088', col, '#7f0d26'),
      OUT,
      2.4,
    );
    tile(c, 'M-10 5 Q-8 0 -2 4 L3 11 Q-6 14 -10 5', col, '#541a31', 1.6);
    pen(c, 'M-6 -8 Q-1 -11 5 -8', '#fff5dcac', 1.9);
    pen(c, 'M7 -7 Q14 -2 8 6', '#ffcead69', 1);
  } else {
    tile(
      c,
      'M-10 5 Q-14 -1 -9 -7 L-6 -10 Q-2 -14 2 -10 Q8 -12 10 -6 Q14 -4 11 1 Q13 5 8 8 L2 11 Q-5 13 -10 5Z',
      lamp(c, -3, -8, 20, '#fff1c8', col, '#ab5544'),
      OUT,
      3.2,
    );
    pen(c, 'M3 -10 Q5 -8 3 -6 M9 -6 L6 -4 M11 0 Q8 -1 7 1', '#70342cc2', 1.5);
    tile(
      c,
      'M-10 0 Q-8 -6 -3 -5 L3 -2 Q7 1 3 4 Q1 5 -3 3 Q-5 6 -8 5Z',
      lamp(c, -4, -5, 12, '#ffe8c8', col, '#bd694b'),
    );
    pen(c, 'M-9 -3 Q-5 -7 3 -2 Q7 3 2 4 L-3 3 Q-6 8 -9 5', '#673333dd', 1.6);
    pen(c, 'M-6 -7 L-3 -9', '#fff1d2aa', 1.8);
  }
  c.restore();
}
function boot(c, lg, L, col, o) {
  c.save();
  c.translate(lg.x2, lg.y2);
  c.rotate(!o.air && Math.abs(lg.ang) < 0.65 ? -0.08 * lg.ang : -lg.ang);
  c.scale(L.foot / 16, L.foot / 16);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const sport = ['#e8e8ee', '#f2f2f2', '#e8e8e8'].includes(L.boot);
  const sole = sport ? '#d7e1ee' : '#422d34';
  tile(c, 'M-10 4 L-10 -10 Q-4 -14 4 -11 L11 -6 C18 -4 23 -4 22 5 L20 8 L-8 8Z', col, OUT, 3.5);
  tile(
    c,
    'M-10 4 L-10 -10 Q-4 -14 4 -11 L11 -6 C18 -4 23 -4 22 5 L20 8 L-8 8Z',
    lacquer(c, 0, -12, 0, 6, '#e1eaff3a', '#ffe8d123', '#17102872'),
  );
  tile(c, 'M-10 3 Q0 5 6 4 Q18 6 22 2 L22 6 Q20 10 5 9 L-10 8Z', sole, OUT, 2.4);
  pen(c, 'M-7 -8 Q-2 -3 4 -3 L0 2 L-7 1Z', sport ? '#afb3c1' : '#ffffff29', 1.2);
  pen(c, 'M4 -9 l-3 3 M8 -7 l-3 3 M12 -5 l-3 3', sport ? '#202038' : '#e7d4b8aa', 1.65);
  pen(c, 'M13 -2 Q16 -2 18 0', '#ffffff96', 1.7);
  c.restore();
}

function drawBody(ctx, ch, pose, o) {
  o = o || {};
  const L = ch.look,
    T = (c) => o.tint || c;
  const legDrop = (a) => Math.cos(a[0]) * L.thigh + Math.cos(a[0] + a[1]) * L.shin;
  const hipH = o.air ? (L.thigh + L.shin) * 0.9 : Math.max(legDrop(pose.fl), legDrop(pose.bl), 12);
  const tw = L.torsoW,
    th = L.torsoH,
    sp = L.spread || 1;
  ctx.save();
  ctx.translate(0, pose.y || 0);
  ctx.scale(pose.sx || 1, pose.sy || 1);
  ctx.translate(0, -hipH);
  const extend =
    Math.min(1, Math.max(0, (pose.fa[0] - 0.88) * 2.1)) *
    Math.min(1, Math.max(0, 1.35 - Math.abs(pose.fa[1])));
  const shF = { x: tw * (-0.204 + extend * 0.344) * sp, y: -th + L.limbW * 0.65 + 4 },
    shB = { x: tw * 0.31 * sp, y: -th + L.limbW * 0.7 + 2 };
  let fa = pose.fa,
    ba = pose.ba;
  if (
    (o.expr === 'normal' || o.expr === 'blink') &&
    !o.air &&
    fa[0] < 1 &&
    fa[1] > 1.55 &&
    ba[1] > 1.3
  ) {
    fa = [fa[0] + 0.1, fa[1] - 0.57];
    ba = [ba[0] + 0.51, ba[1] - 0.53];
    if (ch.P.prop === 'vinyl' || ch.P.prop === 'box') fa = [0.72, 1.17];
  }
  // Solo la posa visiva a riposo cambia. Nessuna modifica alle coordinate di gioco.
  if (ch.idleArm && o.idle && !o.tint && (typeof reduced === 'undefined' || !reduced)) {
    const gesture = ch.idleArm(fa, o.time || 0);
    fa = gesture.arm;
    o = { ...o, puff: gesture.puff, vaporAge: gesture.vaporAge };
  }
  const hpF = { x: tw * 0.17, y: -4 },
    hpB = { x: -tw * 0.17, y: -4 };
  const legW = L.legW || L.limbW + 2;

  // dietro: mantello/faretra + braccio posteriore
  ctx.save();
  ctx.rotate(pose.lean || 0);
  if (ch.drawBack) ch.drawBack(ctx, L, pose, o, T);
  const bArm = limb(
    ctx,
    shB.x,
    shB.y,
    ba[0],
    L.upper,
    ba[1],
    L.fore,
    L.limbW,
    T(shade(L.arm, 0.78)),
    T(shade(L.armLow || L.arm, 0.78)),
  );
  if (ch.drawBackHand) ch.drawBackHand(ctx, L, bArm, o, T);
  else fist(ctx, bArm.x2, bArm.y2, L.fist, T(shade(L.glove, 0.78)));
  ctx.restore();

  // gambe
  const bLeg = limb(
    ctx,
    hpB.x,
    hpB.y,
    pose.bl[0],
    L.thigh,
    pose.bl[1],
    L.shin,
    legW,
    T(shade(L.leg, 0.78)),
    T(shade(L.legLow || L.leg, 0.78)),
    true,
  );
  boot(ctx, bLeg, L, T(shade(L.boot, 0.78)), o);
  const fLeg = limb(
    ctx,
    hpF.x,
    hpF.y,
    pose.fl[0],
    L.thigh,
    pose.fl[1],
    L.shin,
    legW,
    T(L.leg),
    T(L.legLow || L.leg),
    true,
  );
  boot(ctx, fLeg, L, T(L.boot), o);

  // busto, testa, braccio anteriore
  ctx.save();
  ctx.rotate(pose.lean || 0);
  if (ch.torsoPath) ch.torsoPath(ctx, L);
  else rr(ctx, -tw / 2, -th, tw, th + 6, tw * 0.32);
  fs(ctx, T(L.body));
  if (ch.drawTorso) ch.drawTorso(ctx, L, o, T);
  if (ch.drawWaist) ch.drawWaist(ctx, L, o, T);
  ctx.save();
  ctx.translate(tw * 0.06, -th - L.headR * 0.87 + (L.neck || 0));
  ctx.rotate(pose.tilt || 0);
  ch.drawHead(ctx, L, o.expr || 'normal', o, T);
  ctx.restore();
  const fArm = limb(
    ctx,
    shF.x,
    shF.y,
    fa[0],
    L.upper,
    fa[1],
    L.fore,
    L.limbW,
    T(L.arm),
    T(L.armLow || L.arm),
  );
  if (ch.drawFrontHand) ch.drawFrontHand(ctx, L, fArm, o, T);
  else fist(ctx, fArm.x2, fArm.y2, L.fist, T(L.glove));
  ctx.restore();
  ctx.restore();
  return { hipH };
}

// Disegna solo la testa (ritratti HUD / selezione).
function drawPortraitHead(ctx, ch, x, y, s, flip, expr, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (flip ? -1 : 1), s);
  ch.drawHead(ctx, ch.look, expr || 'normal', { time: time || 0 }, (c) => c);
  ctx.restore();
}
