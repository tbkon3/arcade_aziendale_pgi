function spr(c, p, f) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(p.rot || 0);
  const s = p.s || 1;
  c.scale(s * (p.flip || 1), s);
  f(c, p);
  c.restore();
}
// ---------- disegni degli oggetti lanciati ----------
const DR = {
  ball(c) {
    circ(c, 0, 0, 12);
    fs(c, '#d8f03a', 2.5);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(-9, 0, 9, -1, 1);
    c.stroke();
    c.beginPath();
    c.arc(9, 0, 9, Math.PI - 1, Math.PI + 1);
    c.stroke();
  },
  scissors(c) {
    for (const s of [-1, 1]) {
      c.save();
      c.rotate(s * 0.32);
      c.beginPath();
      c.ellipse(20, 0, 24, 4.5, 0, 0, TAU);
      fs(c, '#d8dce4', 2.5);
      circ(c, -12, s * 5, 8);
      c.lineWidth = 7;
      c.strokeStyle = OUT;
      c.stroke();
      c.lineWidth = 4;
      c.strokeStyle = '#e23b3b';
      c.stroke();
      c.restore();
    }
    circ(c, 0, 0, 3);
    c.fillStyle = OUT;
    c.fill();
  },
  slide(c) {
    rr(c, -38, -22, 76, 44, 3);
    fs(c, '#ffffff', 3);
    c.fillStyle = '#c98a2a';
    c.fillRect(-36, -20, 72, 9);
    [
      [0.5, '#2f5fe0'],
      [0.8, '#2a9a4a'],
      [0.35, '#e23b3b'],
      [0.95, '#c98a2a'],
    ].forEach(([h, col], i) => {
      c.fillStyle = col;
      c.fillRect(-26 + i * 14, 16 - h * 22, 9, h * 22);
    });
  },
  flash(c) {
    rr(c, -7, -11, 14, 22, 3);
    fs(c, '#4a5a3a', 2.5);
    rr(c, -8, -15, 16, 6, 2);
    fs(c, '#c8c8c8', 2);
    c.beginPath();
    c.arc(9, -15, 4.5, 0, TAU);
    c.lineWidth = 2;
    c.strokeStyle = OUT;
    c.stroke();
  },
  rocket(c, p) {
    c.rotate(p.ang - (p.rot || 0));
    const fl = 14 + Math.random() * 10;
    c.beginPath();
    c.moveTo(-18, -5);
    c.lineTo(-18 - fl, 0);
    c.lineTo(-18, 5);
    c.closePath();
    c.fillStyle = '#ffb02e';
    c.fill();
    c.beginPath();
    c.moveTo(-12, -6);
    c.lineTo(-26, -14);
    c.lineTo(-20, -4);
    c.closePath();
    fs(c, '#c0444b', 2);
    c.beginPath();
    c.moveTo(-12, 6);
    c.lineTo(-26, 14);
    c.lineTo(-20, 4);
    c.closePath();
    fs(c, '#c0444b', 2);
    rr(c, -18, -7, 32, 14, 6);
    fs(c, '#e0702a', 2.5);
    c.beginPath();
    c.moveTo(12, -7);
    c.lineTo(26, 0);
    c.lineTo(12, 7);
    c.closePath();
    fs(c, '#f3f1ea', 2.5);
    circ(c, 2, 0, 3.5);
    fs(c, '#7fd4ff', 1.5);
  },
  box(c) {
    rr(c, -22, -18, 44, 36, 3);
    fs(c, '#c8995a', 3);
    c.fillStyle = '#ead7a0';
    c.fillRect(-22, -4, 44, 7);
    c.strokeStyle = 'rgba(80,50,20,0.6)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-14, -14);
    c.lineTo(-6, -14);
    c.stroke();
  },
  binder: drawFaldone,
  logo(c) {
    starPath(c, 0, 0, 28, 0.42, 4);
    fs(c, '#2a8c8c', 3);
    circ(c, 0, 0, 10);
    fs(c, '#ffffff', 2.5);
    circ(c, 0, 0, 4);
    c.fillStyle = '#d6343c';
    c.fill();
  },
  invoice(c) {
    rr(c, -15, -19, 30, 38, 2);
    fs(c, '#ffffff', 2.5);
    c.strokeStyle = 'rgba(0,0,0,0.3)';
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 3; i++) {
      c.moveTo(-9, -10 + i * 7);
      c.lineTo(9, -10 + i * 7);
    }
    c.stroke();
    c.fillStyle = '#2a9a4a';
    c.font = 'bold 13px Arial';
    c.textAlign = 'center';
    c.fillText('€', 4, 15);
  },
  vinyl(c) {
    circ(c, 0, 0, 21);
    fs(c, '#141418', 3);
    c.strokeStyle = 'rgba(140,140,170,0.5)';
    c.lineWidth = 1;
    for (let r = 10; r < 19; r += 3) {
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.stroke();
    }
    circ(c, 0, 0, 7);
    c.fillStyle = '#ff3d6e';
    c.fill();
    circ(c, 0, 0, 1.8);
    c.fillStyle = '#000';
    c.fill();
  },
  pc(c) {
    rr(c, -18, -27, 36, 54, 3);
    fs(c, '#d8d2c0', 3);
    c.fillStyle = '#9a9484';
    c.fillRect(-12, -20, 24, 5);
    c.fillRect(-12, -12, 24, 5);
    circ(c, 8, 18, 3);
    c.fillStyle = '#3cff6a';
    c.fill();
  },
  envelope(c) {
    rr(c, -20, -14, 40, 28, 3);
    fs(c, '#ffffff', 3);
    c.beginPath();
    c.moveTo(-20, -14);
    c.lineTo(0, 3);
    c.lineTo(20, -14);
    c.lineWidth = 2.5;
    c.strokeStyle = OUT;
    c.stroke();
    circ(c, 17, -13, 7);
    fs(c, '#ff3b3b', 2);
    c.fillStyle = '#fff';
    c.font = 'bold 10px Arial';
    c.textAlign = 'center';
    c.fillText('!', 17, -9.5);
  },
  paper(c) {
    rr(c, -14, -18, 28, 36, 2);
    fs(c, '#ffffff', 2.5);
    c.strokeStyle = 'rgba(0,0,0,0.25)';
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      c.moveTo(-8, -10 + i * 7);
      c.lineTo(8, -10 + i * 7);
    }
    c.stroke();
  },
  bubble(c, p) {
    c.font = 'bold 18px "Trebuchet MS", Arial';
    const w = c.measureText(p.txt).width + 24;
    rr(c, -w / 2, -18, w, 36, 14);
    fs(c, '#fffdf2', 3);
    c.fillStyle = OUT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(p.txt, 0, 1);
  },
  panel(c, p) {
    rr(c, -34, -110, 68, 110, 4);
    fs(c, '#ffffff', 3);
    c.fillStyle = p.col;
    c.fillRect(-30, -104, 60, 26);
    starPath(c, 0, -50, 16, 0.42, 4);
    fs(c, p.col, 2.5);
    c.fillStyle = '#555';
    c.fillRect(-36, -4, 72, 6);
  },
  wave(c, p) {
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(-i * 14, 0, 40 + i * 6, -0.9, 0.9);
      c.lineWidth = 7 - i * 2;
      c.strokeStyle = `rgba(160,240,255,${0.9 - i * 0.25})`;
      c.stroke();
    }
  },
};
const drawWith = (k) => (c, p) => spr(c, p, DR[k]);

function drawBigRocket(c, x, y, ang) {
  c.save();
  c.translate(x, y);
  c.rotate(ang + Math.PI / 2);
  c.scale(1, 1);
  const fl = 40 + Math.random() * 30;
  c.beginPath();
  c.moveTo(-18, 70);
  c.lineTo(0, 70 + fl);
  c.lineTo(18, 70);
  c.closePath();
  c.fillStyle = '#ffb02e';
  c.fill();
  c.beginPath();
  c.moveTo(-9, 70);
  c.lineTo(0, 70 + fl * 0.6);
  c.lineTo(9, 70);
  c.closePath();
  c.fillStyle = '#fff6b0';
  c.fill();
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(s * 20, 30);
    c.lineTo(s * 44, 76);
    c.lineTo(s * 20, 66);
    c.closePath();
    fs(c, '#c0444b', 3);
  }
  rr(c, -24, -60, 48, 132, 22);
  fs(c, '#e0702a', 4);
  c.beginPath();
  c.moveTo(-24, -40);
  c.quadraticCurveTo(0, -110, 24, -40);
  c.closePath();
  fs(c, '#f3f1ea', 4);
  circ(c, 0, -10, 12);
  fs(c, '#7fd4ff', 3);
  c.fillStyle = '#ffffff';
  c.font = '16px Impact, sans-serif';
  c.textAlign = 'center';
  c.save();
  c.translate(0, 40);
  c.rotate(-Math.PI / 2);
  c.fillText('UÈ!', 0, 6);
  c.restore();
  c.restore();
}
function drawForklift(c, x, t) {
  for (const wx of [-48, 40]) {
    circ(c, x + wx, GROUND - 18, 18);
    fs(c, '#1d1d24', 4);
    circ(c, x + wx, GROUND - 18, 7);
    fs(c, '#8a8f9c', 2);
  }
  rr(c, x + 70, GROUND - 210, 12, 200, 3);
  fs(c, '#6b7080', 3);
  rr(c, x + 80, GROUND - 26, 92, 9, 2);
  fs(c, '#8a8f9c', 3);
  rr(c, x + 82, GROUND - 44, 86, 16, 2);
  fs(c, '#b07a46', 3);
  [
    [86, 74],
    [128, 74],
    [104, 118],
  ].forEach(([dx, dy]) => {
    rr(c, x + dx, GROUND - dy - 0, 40, 32, 3);
    fs(c, '#c8995a', 3);
    c.fillStyle = '#ead7a0';
    c.fillRect(x + dx, GROUND - dy + 12, 40, 6);
  });
  rr(c, x - 78, GROUND - 82, 152, 56, 8);
  fs(c, '#f2b705', 4);
  c.fillStyle = OUT;
  c.fillRect(x - 70, GROUND - 52, 136, 6);
  rr(c, x - 70, GROUND - 190, 8, 112, 2);
  fs(c, '#33333d', 2.5);
  rr(c, x + 30, GROUND - 190, 8, 112, 2);
  fs(c, '#33333d', 2.5);
  rr(c, x - 76, GROUND - 196, 120, 10, 3);
  fs(c, '#33333d', 3);
  circ(c, x - 20, GROUND - 204, 9);
  fs(c, t % 10 < 5 ? '#ff9a1a' : '#a8540a', 3);
}
function drawStamp(c, x, y) {
  rr(c, x - 22, y - 120, 44, 90, 12);
  fs(c, '#7a4a24', 4);
  circ(c, x, y - 130, 28);
  fs(c, '#7a4a24', 4);
  rr(c, x - 90, y - 34, 180, 30, 6);
  fs(c, '#33333d', 4);
  rr(c, x - 84, y - 6, 168, 14, 3);
  fs(c, '#d8263a', 3);
}

// A single adapter lets both sides play the original gym animations.
function officeAction(f, o, g, ultimate) {
  const dir = f.facing,
    X = (x) => (dir === 1 ? x : W - x),
    ch = () => f.ch,
    sc = () => f.sc;
  const F = {
    get x() {
      return X(f.x);
    },
    set x(v) {
      f.x = clamp(X(v), 60, 1220);
    },
    get y() {
      return f.y;
    },
    set y(v) {
      f.y = v;
    },
    get face() {
      return f.facing * dir;
    },
    set face(v) {
      f.facing = v * dir;
    },
    get vx() {
      return f.vx * dir;
    },
    set vx(v) {
      f.vx = v * dir;
    },
    get vy() {
      return f.vy;
    },
    set vy(v) {
      f.vy = v;
    },
    set noGrav(v) {
      f.noGrav = v;
    },
    set expr(v) {
      f.expr = v;
    },
  };
  const D = {
    get x() {
      return X(o.x);
    },
    set x(v) {
      o.x = clamp(X(v), 60, 1220);
    },
    get y() {
      return o.y - GROUND;
    },
    set stamp(v) {
      o.stamp = v;
      o.seal = 'PAGATO';
    },
    hitT: 0,
  };
  const fx = {};
  for (const name of ['spark', 'ring', 'debris', 'dust', 'trail', 'steam', 'confetti'])
    fx[name] = (x, ...a) => g.fx[name](X(x), ...a);
  fx.text = (str, x, ...a) => g.fx.text(str, X(x), ...a);
  const S = {
    fx,
    get shake() {
      return g.trauma;
    },
    set shake(v) {
      g.trauma = Math.max(v, g.trauma);
    },
    set flash(v) {
      g.screenFlash = v;
    },
  };
  const ghost = () => f.ghostNow(),
    sfx = (n) => Snd.sfx(n),
    say = (v, n) => {
      f.say(v, n);
      Snd.say(v, { actor: f.ch });
    };
  const near = (r) => Math.abs(D.x - F.x) <= r * sc() && D.y > -110;
  function paint(c, fn, mirror = true) {
    c.save();
    if (dir < 0 && mirror) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }
    fn();
    c.restore();
  }
  function fob(obj) {
    const p = Object.assign({ t: 0, layer: 'back', life: 200 }, obj);
    p.paint = (c) => {
      if (reduced && f.ch.id === 'olivari' && p.layer === 'screen') return;
      const label = ['cassano', 'papa', 'rega', 'licitra', 'cianciosi'].includes(f.ch.id);
      if (label && dir < 0 && f.ch.id !== 'licitra' && f.ch.id !== 'cianciosi') {
        const center = f.ch.id === 'cassano' ? p.x + 190 : D.x;
        c.save();
        c.translate(W - 2 * center, 0);
        p.draw(c, p);
        c.restore();
      } else paint(c, () => p.draw(c, p), !label);
    };
    g.props.push(p);
    return p;
  }
  function hit(dmg, opt = {}, src = f) {
    const id = f.ch.id;
    const m = {
      dmg: ultimate ? dmg : Math.round(dmg * (1 + 0.08 * (ch().stats.forza - 3))),
      pow: opt.heavy ? 'heavy' : ultimate ? 'ult' : 'medium',
      kb: opt.kb ?? (ultimate ? 0.25 : 5),
      stun: ultimate ? 15 : id === 'lescio' ? 5 : 18,
      launch: opt.launch,
      sfx: opt.sfx,
      stop: opt.stop,
      word: opt.word,
      wcol: opt.wcol,
      unblockable: ultimate,
      isUlt: ultimate,
      office: id,
    };
    if (!g.forceHit(f, o, m, src)) return false;
    if (o.state === 'blockstun') return true;
    if (!ultimate && id === 'cassano') o.meter *= 0.5;
    if (o.hp > 0) {
      if (!ultimate && id === 'cianciosi' && o.grounded && !o.dizzyCD) {
        o.dizzyCD = 230;
        o.set('stun');
        o.stun = 100;
      }
      if (ultimate && id === 'lescio' && dmg === 50) {
        o.set('sleep');
        o.stun = 140;
        o.vx = o.vy = 0;
        o.y = GROUND;
        o.grounded = true;
        for (const p of g.projectiles) if (p.owner === f && p.ultimate) p.dead = true;
      }
    }
    if (ultimate && id === 'mutinelli' && opt.heavy) {
      o.stamp = 60;
      o.seal = 'CHIUSO!';
    }
    return true;
  }
  function shot(obj) {
    const p = Object.assign(
      {
        t: 0,
        vx: 0,
        vy: 0,
        g: 0,
        rot: 0,
        vr: 0,
        r: 24,
        life: 170,
        dmg: 50,
        multi: 0,
        cd: 0,
        done: false,
        dead: false,
        s: 1,
      },
      obj,
    );
    const range = ultimate ? 1 : 1 + 0.1 * (ch().stats.gittata - 3);
    p.vx *= range;
    p.life = Math.round(p.life * range);
    const a = new Proj('ufficio', f, {
      ultimate,
      clash: !ultimate && !p.multi && !p.noHit,
      x: X(p.x),
      y: p.y,
      w: 2 * p.r,
      h: 2 * p.r,
      vx: dir * p.vx,
    });
    a.paint = (c) => {
      if (dir < 0 && (p.txt || p.draw === DR.invoice)) {
        const x = p.x;
        p.x = X(x);
        p.draw(c, p);
        p.x = x;
      } else paint(c, () => p.draw(c, p));
    };
    a.tick = () => {
      p.t++;
      if (p.update) p.update(p);
      else {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.g;
        p.rot += p.vr;
      }
      if (p.bounce && p.y > GROUND - p.r && p.vy > 0) {
        p.y = GROUND - p.r;
        p.vy *= -p.bounce;
        p.vx *= 0.92;
        if (p.vy < -2) sfx('land');
      }
      a.vx = X(p.x) - a.x;
      a.x = X(p.x);
      a.y = p.y;
      if (ch().id === 'lescio' && !ultimate && p.t > 37) p.pullOff = true;
      if (p.cd > 0) p.cd--;
      else if (
        !p.noHit &&
        (!p.done || p.multi) &&
        Math.abs(p.x - D.x) < p.r + o.w / 2 &&
        p.y >= o.y - o.hurtH - p.r * 0.6 &&
        p.y <= o.y + p.r * 0.45 &&
        hit(p.dmg, p.hit, a)
      ) {
        if (p.onHit && o.state !== 'blockstun') p.onHit(p);
        p.done = true;
        p.cd = p.multi;
        if (!p.multi && !p.ret && !p.keep) p.dead = true;
      }
      a.dead = p.dead || p.t > p.life || p.x < -260 || p.x > W + 260 || p.y > H + 200;
    };
    g.addProj(a);
    return p;
  }
  const act = (def) => Object.assign({ t: 0, dur: 30, started: false }, def);
  const handPos = () => ({ x: F.x + F.face * 46 * sc(), y: F.y - 112 * sc() });
  function animPose(P, A, t, s, a) {
    if (t < s) {
      applyPose(P, A.w);
      return false;
    }
    if (t < s + a + 3) {
      applyPose(P, A.a);
      return true;
    }
    return false;
  }
  function boomerang(p) {
    p.rot += p.vr;
    if (!p.back) {
      p.x += p.vx;
      if (Math.abs(p.x - p.x0) > 560 || p.done || p.x > W - 30) p.back = true;
    } else {
      const h = handPos(),
        dx = h.x - p.x,
        dy = h.y - p.y,
        d = Math.hypot(dx, dy),
        sp = Math.min(20, 12 + p.t * 0.05);
      if (d < sp + 6) {
        p.dead = true;
        sfx('clang');
        S.fx.spark(p.x, p.y, '#fff', 6, 6);
        return;
      }
      p.x += (dx / d) * sp;
      p.y += (dy / d) * sp;
    }
  }

  const thrown = (anim, s, make, extra = {}) =>
    act(
      Object.assign(
        {
          name: () => ch().specialName,
          dur: s + 20,
          s,
          update(t) {
            if (t === this.s) make(handPos());
          },
          pose(t, P) {
            F.expr = t >= this.s ? 'attack' : 'normal';
            return animPose(P, ANIMS[anim], t, this.s, 4);
          },
        },
        extra,
      ),
    );
  const SPEC = {
    schmid: () =>
      thrown('throw', 10, (h) => {
        sfx('kick');
        shot({
          x: h.x,
          y: h.y,
          vx: 15,
          vy: -5,
          g: 0.45,
          bounce: 0.72,
          r: 12,
          dmg: 55,
          life: 150,
          hit: { word: 'ACE!', wcol: '#d8f03a' },
          draw: drawWith('ball'),
        });
      }),
    cassano: () =>
      thrown('throw', 12, (h) => {
        sfx('whoosh');
        shot({
          x: h.x,
          y: h.y,
          vx: 13,
          vr: 0.55,
          r: 26,
          dmg: 45,
          hit: { word: 'TAGLIATO!' },
          onHit: () =>
            S.fx.text('-50% POTENZA', D.x, GROUND - 300, {
              size: 34,
              color: '#7fe0ff',
              life: 70,
              rise: 0.4,
            }),
          draw: drawWith('scissors'),
        });
      }),
    lescio: () =>
      thrown('blast', 10, (h) => {
        sfx('electric');
        say('Hai un minuto?', 70);
        shot({
          x: Math.min(W - 80, F.x + 330),
          y: GROUND - 105,
          r: 62,
          life: 95,
          multi: 12,
          dmg: 9,
          hit: { word: false, kb: -3, stop: 1, sfx: 'punch' },
          update(p) {
            p.rot += 0.25;
            D.hitT = Math.min(D.hitT, 10);
            if (!p.pullOff && o.grounded && !o.inv && o.state !== 'ko')
              D.x += clamp((p.x + 40 - D.x) * 0.08, -20, 20);
          },
          draw(c, p) {
            const k = Math.min(1, p.t / 12) * (p.t > p.life - 12 ? (p.life - p.t) / 12 : 1);
            c.save();
            c.translate(p.x, p.y);
            c.scale(k, k);
            drawCall(c, p.t);
            c.restore();
          },
        });
      }),
    licitra: () =>
      thrown('throw', 10, (h) => {
        sfx('whoosh');
        shot({
          x: h.x,
          y: h.y,
          vx: 15,
          vr: 0.08,
          r: 30,
          dmg: 60,
          hit: { word: 'NEXT SLIDE!' },
          update(p) {
            p.x += p.vx;
            p.rot = Math.sin(p.t * 0.3) * 0.25;
          },
          draw: drawWith('slide'),
        });
      }),
    mutinelli: () =>
      act({
        name: () => ch().specialName,
        melee: true,
        gap: 250,
        dur: 40,
        hitDone: false,
        update(t) {
          if (t === 4) {
            sfx('whoosh');
          }
          if (t >= 6 && t < 22) {
            F.vx = 27 * F.face;
            if (t % 2 === 0) ghost();
            if (F.x > D.x - 125 * sc()) F.vx = 0;
          } else F.vx *= 0.6;
          if (!this.hitDone && t >= 8 && near(150)) {
            this.hitDone = true;
            hit(70, { heavy: true, word: 'HIYA!', kb: 12, sfx: 'kick' });
          }
        },
        pose(t, P) {
          F.expr = 'attack';
          if (t < 6) {
            applyPose(P, ANIMS.kick.w);
            return false;
          }
          applyPose(P, ANIMS.kick.a);
          P.lean = -0.38 + Math.sin(t * 0.8) * 0.1;
          return true;
        },
      }),
    cianciosi: () =>
      thrown('throw', 10, (h) => {
        sfx('whoosh');
        shot({
          x: h.x,
          y: h.y,
          vx: 8.5,
          vy: -13,
          g: 0.6,
          vr: 0.3,
          r: 14,
          noHit: true,
          life: 120,
          draw: drawWith('flash'),
          update(p) {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.g;
            p.rot += p.vr;
            if (p.y > GROUND - 14 || Math.abs(p.x - D.x) < 50) {
              p.dead = true;
              S.flash = reduced ? 0 : 0.68;
              S.flashCol = '255,255,255';
              S.fx.ring(p.x, p.y, reduced ? '#9096a8' : '#ffffff', 10, 240, 22, 12);
              sfx('thunder');
              if (Math.abs(p.x - D.x) < 220) {
                hit(45, { word: 'STORDITO!', wcol: '#ffffff' });
              }
            }
          },
        });
      }),
    razzari: () =>
      thrown('throw', 10, (h) => {
        sfx('steam');
        shot({
          x: h.x,
          y: h.y - 10,
          ang: -0.6,
          sp: 4,
          r: 18,
          dmg: 65,
          hit: { heavy: true, word: 'RISOLTO!' },
          onHit: (p) => {
            S.fx.ring(p.x, p.y, '#ffb02e', 10, 120, 18);
            S.fx.debris(p.x, p.y, 8, '#e0702a');
          },
          draw: drawWith('rocket'),
          update(p) {
            const tx = D.x,
              ty = GROUND - 110 + D.y,
              want = Math.atan2(ty - p.y, tx - p.x);
            let d = want - p.ang;
            while (d > Math.PI) d -= TAU;
            while (d < -Math.PI) d += TAU;
            p.ang += clamp(d, -0.09, 0.09);
            p.sp = Math.min(13, p.sp + 0.35);
            p.x += Math.cos(p.ang) * p.sp;
            p.y += Math.sin(p.ang) * p.sp;
            if (p.t % 2 === 0)
              S.fx.trail(
                p.x - Math.cos(p.ang) * 26,
                p.y - Math.sin(p.ang) * 26,
                'rgba(255,170,60,0.9)',
                14,
                14,
              );
          },
        });
      }),
    salsa: () =>
      thrown('throw', 14, (h) => {
        sfx('heavy');
        shot({
          x: h.x,
          y: h.y - 10,
          vx: 11,
          vy: -12,
          g: 0.48,
          vr: 0.12,
          r: 26,
          dmg: 75,
          hit: { heavy: true, word: 'CONSEGNATO!', wcol: '#c8995a' },
          onHit: (p) => S.fx.debris(p.x, p.y, 8, '#c8995a'),
          draw: drawWith('box'),
        });
      }),
    papa: () =>
      thrown('throw', 10, (h) => {
        sfx('whoosh');
        shot({
          x: h.x,
          y: h.y,
          x0: h.x,
          vx: 14,
          vr: 0.4,
          r: 26,
          dmg: 55,
          ret: true,
          hit: { word: 'ARCHIVIATO!', wcol: '#7fb0ff' },
          update: boomerang,
          draw: drawWith('binder'),
        });
      }),
    baldo: () =>
      thrown('throw', 10, (h) => {
        sfx('whoosh');
        shot({
          x: h.x,
          y: h.y,
          vx: 17,
          vr: 0.6,
          r: 26,
          dmg: 55,
          hit: { word: 'VETTORIALE!', wcol: '#5ee0d0' },
          draw: drawWith('logo'),
        });
      }),
    milanovski: () =>
      act({
        name: () => ch().specialName,
        melee: true,
        gap: 250,
        dur: 40,
        mic: null,
        update(t) {
          if (t === 4) sfx('whoosh');
          if (t < 17 && D.x - F.x > 295) {
            F.vx = 20;
            if (!(t % 3)) ghost();
          } else F.vx = 0;
          const h = handPos(),
            k = clamp((t - 6) / 14, 0, 1),
            e = 1 - Math.pow(1 - k, 3),
            a = -2.5 + e * 2.7,
            len = 40 + e * 190;
          this.mic =
            t > 4 && t < 34
              ? { hx: h.x, hy: h.y, x: h.x + Math.cos(a) * len, y: h.y + Math.sin(a) * len, a }
              : null;
          if (t === 18) {
            if (near(300 / sc())) {
              hit(50, { word: 'PROVA PROVA!', wcol: '#7fe0ff', sfx: 'zap' });
              S.fx.ring(D.x - 30, GROUND - 120, '#7fe0ff', 10, 90, 16);
            }
          }
        },
        draw(c) {
          const m = this.mic;
          if (!m) return;
          c.strokeStyle = OUT;
          c.lineWidth = 3.5;
          c.beginPath();
          c.moveTo(m.hx, m.hy);
          c.quadraticCurveTo((m.hx + m.x) / 2, Math.max(m.hy, m.y) + 40, m.x, m.y);
          c.stroke();
          spr(c, { x: m.x, y: m.y, rot: m.a + Math.PI / 2 }, (cc) => {
            rr(cc, -4.5, -26, 9, 26, 3);
            fs(cc, '#26262e', 2.5);
            circ(cc, 0, -30, 10);
            fs(cc, '#b9bec8', 3);
          });
        },
        pose(t, P) {
          F.expr = 'attack';
          return animPose(P, ANIMS.throw, t, 12, 10);
        },
      }),
    rega: () =>
      thrown('throw', 10, (h) => {
        sfx('whoosh');
        [-2.4, 0, 2.4].forEach((vy, i) =>
          shot({
            x: h.x,
            y: h.y,
            vx: 14,
            vy,
            vr: 0.25,
            r: 22,
            dmg: 22,
            hit: i === 1 ? { word: 'FATTURATO!', wcol: '#8cff5a' } : { word: false },
            draw: drawWith('invoice'),
          }),
        );
      }),
    olivari: () =>
      thrown('throw', 10, (h) => {
        const pc = g.random() < 0.3;
        sfx(pc ? 'heavy' : 'whoosh');
        shot({
          x: h.x,
          y: h.y,
          x0: h.x,
          vx: 14,
          vr: pc ? 0.25 : 0.5,
          r: 24,
          dmg: pc ? 70 : 55,
          ret: true,
          hit: pc
            ? { heavy: true, word: 'CTRL+ALT+CANC!', wcol: '#3cff6a' }
            : { word: 'SCRATCH!', wcol: '#ff3d6e' },
          update: boomerang,
          draw: drawWith(pc ? 'pc' : 'vinyl'),
        });
        if (pc) S.fx.text('UN PC?!', F.x + 80, GROUND - 260, { size: 34, color: '#ffffff', life: 40 });
      }),
  };

  // ---------- ultimate ----------
  const rain = (t, every, from, to, make) => {
    if (t >= from && t <= to && (t - from) % every === 0) make((t - from) / every);
  };
  const ULT = {
    schmid: {
      pose: 'raise',
      update(t) {
        if (t === 1)
          S.fx.text('INVIO MASSIVO...', W / 2, 150, {
            size: 46,
            color: '#ffffff',
            screen: true,
            life: 60,
            rise: 0,
          });
        rain(t, 6, 10, 100, () => {
          shot({
            x: D.x + g.range(-82, 82),
            y: -30,
            vx: g.range(-0.55, 0.55),
            vy: 11,
            vr: rand(-0.1, 0.1),
            r: 22,
            dmg: 11,
            hit: { word: false, stop: 1 },
            draw: drawWith('envelope'),
          });
          sfx('tick');
        });
        if (t === 116)
          shot({
            x: D.x - 20,
            y: -120,
            vy: 16,
            s: 3,
            r: 70,
            dmg: 90,
            hit: { heavy: true, word: 'RISPONDI A TUTTI!', launch: 12 },
            draw: drawWith('envelope'),
          });
        return t > 180;
      },
    },
    cassano: {
      pose: 'raise',
      update(t) {
        if (t === 1) {
          this.sh = fob({
            layer: 'front',
            x: D.x - 190,
            y: -300,
            vy: 0,
            red: 0,
            landed: false,
            life: 999,
            draw(c, o) {
              rr(c, o.x, o.y, 380, 270, 6);
              fs(c, '#ffffff', 5);
              c.fillStyle = '#1e7a46';
              c.fillRect(o.x + 3, o.y + 3, 374, 30);
              c.fillStyle = '#fff';
              c.font = '20px Impact, sans-serif';
              c.textAlign = 'left';
              c.fillText('BUDGET_2026_FINALE_v7.xlsx', o.x + 12, o.y + 25);
              for (let r = 0; r < 6; r++)
                for (let q = 0; q < 6; q++) {
                  const i = r * 6 + q,
                    x = o.x + 12 + q * 60,
                    y = o.y + 44 + r * 36;
                  c.fillStyle = i < o.red ? '#ff6a5a' : '#eef3ee';
                  c.fillRect(x, y, 56, 32);
                  c.fillStyle = OUT;
                  c.font = 'bold 13px Arial';
                  c.textAlign = 'center';
                  c.fillText(i < o.red ? '-' + (((i * 37) % 900) + 100) : '0', x + 28, y + 21);
                }
            },
          });
        }
        const o = this.sh;
        if (t < 55) {
          o.y += (-40 - o.y) * 0.12;
          if (t % 2 === 0) o.red++;
          if (t % 6 === 0) sfx('tick');
        } else if (!o.landed) {
          o.vy += 1.6;
          o.y += o.vy;
          if (o.y + 270 >= GROUND + 10) {
            o.y = GROUND + 10 - 270;
            o.landed = true;
            if (Math.abs(D.x - (o.x + 190)) < 220)
              hit(220, { heavy: true, word: 'BUDGET: 0 €', wcol: '#ff6a5a', launch: 10, kb: 14 });
            S.shake = 1;
            sfx('quake');
            S.fx.debris(D.x, GROUND - 20, 20, '#eef3ee');
            o.life = o.t + 60;
          }
        }
        return t > 150;
      },
    },
    lescio: {
      pose: 'blast',
      update(t) {
        if (t === 1)
          this.ck = fob({
            layer: 'front',
            life: 170,
            draw(c, o) {
              const x = D.x,
                y = GROUND - 330;
              circ(c, x, y, 46);
              fs(c, '#ffffff', 5);
              for (let i = 0; i < 12; i++) {
                const a = (i * TAU) / 12;
                c.fillStyle = OUT;
                c.fillRect(x + Math.cos(a) * 38 - 2, y + Math.sin(a) * 38 - 2, 4, 4);
              }
              c.lineCap = 'round';
              c.strokeStyle = OUT;
              c.lineWidth = 5;
              c.beginPath();
              c.moveTo(x, y);
              c.lineTo(x + Math.cos(o.t * 0.5) * 32, y + Math.sin(o.t * 0.5) * 32);
              c.stroke();
              c.lineWidth = 6;
              c.beginPath();
              c.moveTo(x, y);
              c.lineTo(x + Math.cos(o.t * 0.05) * 22, y + Math.sin(o.t * 0.05) * 22);
              c.stroke();
            },
          });
        const L = [
          '...e quindi...',
          '...un attimo...',
          '...ultima cosa...',
          '...mi sentite?',
          '...condivido lo schermo...',
          '...facciamo un punto...',
          '...riassumendo...',
        ];
        rain(t, 14, 8, 104, (i) => {
          shot({
            x: Math.min(D.x - 15, F.x + 70),
            y: GROUND - 170 - (i % 3) * 40,
            vx: 9,
            r: 34,
            dmg: 7,
            txt: L[i % L.length],
            hit: { word: false },
            draw: (c, p) => spr(c, p, DR.bubble),
          });
          sfx('tick');
        });
        if (t === 128) {
          S.fx.text('+30 MIN', D.x, GROUND - 260, {
            size: 80,
            color: '#c07aff',
            burst: true,
            life: 80,
            rise: 0.2,
          });
          hit(50, { heavy: true, word: false });
          sfx('bell');
        }
        return t > 180;
      },
    },
    licitra: {
      pose: 'blast',
      update(t) {
        if (t === 1)
          fob({
            layer: 'back',
            life: 175,
            draw(c, o) {
              const k = Math.min(1, o.t / 15),
                x = 380,
                y = 60,
                w = 520,
                h = 290 * k;
              c.strokeStyle = '#555';
              c.lineWidth = 5;
              c.beginPath();
              c.moveTo(x + w / 2, y + h);
              c.lineTo(x + w / 2 - 60, GROUND - 40);
              c.moveTo(x + w / 2, y + h);
              c.lineTo(x + w / 2 + 60, GROUND - 40);
              c.stroke();
              rr(c, x, y, w, h, 4);
              fs(c, '#ffffff', 5);
              if (k === 1) {
                c.fillStyle = '#c98a2a';
                c.fillRect(x + 4, y + 4, w - 8, 44);
                comicText(
                  c,
                  'STRATEGIA 2027 (SLIDE ' + Math.min(300, o.t * 2) + '/300)',
                  x + w / 2,
                  y + 27,
                  26,
                  '#ffffff',
                  { lw: 4 },
                );
                for (let i = 0; i < 8; i++) {
                  const hh = 40 + ((i * 53 + o.t * 3) % 150);
                  c.fillStyle = ['#2f5fe0', '#2a9a4a', '#e23b3b', '#c98a2a'][i % 4];
                  c.fillRect(x + 40 + i * 58, y + h - 20 - hh, 40, hh);
                }
              }
            },
          });
        rain(t, 5, 15, 95, () => {
          shot({
            x: Math.min(D.x - 15, F.x + 60),
            y: GROUND - g.range(80, 165),
            vx: 18,
            vy: g.range(-0.7, 0.7),
            vr: 0.2,
            r: 30,
            dmg: 9,
            hit: { word: false, stop: 1 },
            draw: drawWith('slide'),
          });
          sfx('whoosh');
        });
        if (t === 112) {
          S.fx.text("GRAZIE PER L'ATTENZIONE", W / 2, H / 2 - 60, {
            size: 64,
            color: '#f97316',
            screen: true,
            burst: false,
            life: 80,
            rise: 0,
          });
          hit(70, { heavy: true, word: false, launch: 12 });
        }
        return t > 180;
      },
    },
    mutinelli: {
      pose: null,
      update(t) {
        F.noGrav = true;
        F.vx = 0;
        if (t % 9 === 0 && t <= 81) {
          const i = t / 9,
            last = i === 9;
          ghost();
          F.x = D.x + (i % 2 ? -95 : 95) * sc();
          F.y = GROUND;
          F.face = Math.sign(D.x - F.x) || 1;
          this.anim = last ? 'kick' : i % 2 ? 'punch' : 'kick';
          S.fx.spark(F.x, F.y - 100, '#ffd23a', 8, 8);
          sfx('electric');
          hit(
            last ? 80 : 22,
            last
              ? { heavy: true, word: 'CONTRATTO FIRMATO!', wcol: '#ffd23a', launch: 14, kb: 10 }
              : { word: i % 3 ? false : undefined },
          );
        }
        if (t > 95) {
          F.noGrav = false;
          return true;
        }
      },
      poseFn(t, P) {
        applyPose(P, ANIMS[this.anim || 'punch'].a);
        return true;
      },
    },
    cianciosi: {
      pose: null,
      melee: true,
      update(t) {
        if (t < 105) {
          F.x = D.x - 110;
          F.vx = 0;
        }
        if (t === 1)
          fob({
            layer: 'screen',
            life: 150,
            draw(c, o) {
              rr(c, 40, 146, 150, 46, 8);
              fs(c, '#e23b3b', 4);
              comicText(c, '● LIVE', 115, 169, 30, '#ffffff', { lw: 4 });
            },
          });
        const C = [
          'CHE GIOCATA!',
          'INCREDIBILE!',
          'NON CI CREDO!',
          'CLUTCH!',
          'DA MANUALE!',
          'SIGNORI MIEI!',
        ];
        if (t >= 10 && t <= 85 && (t - 10) % 15 === 0) {
          const i = (t - 10) / 15;
          this.anim = i % 2 ? 'punch' : 'airpunch';
          this.at = t;
          hit(28, { word: false, kb: 3 });
          S.fx.text(C[i], W / 2 + rand(-200, 200), 160 + (i % 3) * 50, {
            size: 42,
            color: '#ffffff',
            screen: true,
            life: 45,
            rise: 0.3,
          });
        }
        if (t === 104) {
          this.anim = 'raise';
          this.at = t;
          hit(90, { heavy: true, launch: 15, kb: 6, word: 'GOOOL! ...EHM, KO!' });
        }
        return t > 150;
      },
      poseFn(t, P) {
        if (!this.anim) return false;
        const A = ANIMS[this.anim];
        applyPose(P, t - this.at < 3 ? A.w : A.a);
        return t - this.at >= 3;
      },
    },
    razzari: {
      pose: null,
      update(t) {
        F.noGrav = true;
        const R = this;
        if (t === 1) {
          R.ph = 0;
          R.ang = -Math.PI / 2;
          sfx('steam');
          fob({
            layer: 'under',
            life: 999,
            draw(c) {
              if (R.ph < 3) drawBigRocket(c, F.x, F.y + 8, R.ang);
            },
          });
        }
        if (R.ph === 2) g.smashMark = { x: o.x };
        else g.smashMark = null;
        if (R.ph === 0) {
          F.y -= Math.min(22, 4 + t * 0.6);
          F.vy = 0;
          if (t % 2 === 0) S.fx.steam(F.x, F.y + 60, 2);
          if (F.y < -260) {
            R.ph = 1;
            R.t1 = t;
            F.x = Math.max(60, D.x - 520);
          }
        } else if (R.ph === 1) {
          if (t - R.t1 > 34) {
            R.ph = 2;
            F.y = -200;
          }
        } else if (R.ph === 2) {
          const tx = D.x - 30,
            ty = GROUND - 20,
            a = Math.atan2(ty - F.y, tx - F.x);
          R.ang = a;
          F.x += Math.cos(a) * 26;
          F.y += Math.sin(a) * 26;
          S.fx.trail(F.x - Math.cos(a) * 80, F.y - Math.sin(a) * 80 + 8, 'rgba(255,170,60,0.9)', 30, 16);
          if (F.y >= GROUND - 40) {
            g.smashMark = null;
            R.ph = 3;
            R.t3 = t;
            F.y = GROUND;
            F.x = D.x - 170;
            S.fx.ring(D.x, GROUND - 40, '#ffb02e', 20, 300, 28, 12);
            S.fx.debris(D.x, GROUND, 30, '#e0702a');
            sfx('quake');
            S.shake = 1;
            if (D.y > -55) hit(250, { heavy: true, launch: 16, kb: 12, word: 'ZERO SBATTI!' });
          }
        } else if (t - R.t3 > 40) {
          F.noGrav = false;
          return true;
        }
        return t > 400;
      },
      poseFn(t, P) {
        if (this.ph < 3) {
          P.fl = [0.6, -0.9];
          P.bl = [-0.5, -0.4];
          P.fa = [2.4, 0.4];
          P.ba = [-1.0, 0.6];
          P.lean = 0.15;
          return true;
        }
      },
    },
    salsa: {
      pose: null,
      update(t) {
        const R = this;
        if (t === 1) {
          R.x = -260;
          R.hitDone = false;
          F.noGrav = true;
          sfx('steam');
          S.fx.text('BIP! BIP! BIP!', W / 2, 140, {
            size: 46,
            color: '#f2b705',
            screen: true,
            life: 60,
          });
          fob({
            layer: 'front',
            life: 999,
            draw(c) {
              if (R.x < W + 300) drawForklift(c, R.x, t);
            },
          });
        }
        R.x += 15;
        F.x = R.x - 34;
        F.y = GROUND - 50;
        F.face = 1;
        if (t % 3 === 0) S.fx.dust(R.x - 70, GROUND, 1);
        if (!R.hitDone && R.x + 120 > D.x - 60) {
          R.hitDone = true;
          if (D.y > -65)
            hit(240, { heavy: true, launch: 13, kb: 22, word: 'CONSEGNA ESPRESSA!', wcol: '#f2b705' });
          S.fx.debris(D.x, GROUND - 60, 14, '#c8995a');
        }
        if (R.x > W + 300) {
          F.noGrav = false;
          F.x = 150;
          F.y = GROUND;
          return true;
        }
      },
      poseFn(t, P) {
        P.fl = [1.4, -1.5];
        P.bl = [1.2, -1.4];
        P.fa = [1.2, 0.9];
        P.ba = [1.0, 1.0];
        return true;
      },
    },
    papa: {
      pose: 'raise',
      update(t) {
        rain(t, 8, 8, 80, () => {
          shot({
            x: D.x + g.range(-80, 80),
            y: -40,
            vy: 12,
            vr: rand(-0.3, 0.3),
            r: 26,
            dmg: 12,
            hit: { word: false, stop: 1 },
            draw: drawWith('binder'),
          });
          sfx('whoosh');
        });
        if (t === 90) {
          const R = this;
          R.sy = -260;
          R.stamped = false;
          fob({
            layer: 'front',
            life: 110,
            draw(c) {
              drawStamp(c, D.x, R.sy);
            },
          });
        }
        if (t > 90) {
          const R = this;
          if (!R.stamped) {
            R.sy += 24;
            if (R.sy >= GROUND - 330) {
              R.sy = GROUND - 330;
              R.stamped = true;
              D.stamp = 160;
              hit(140, { heavy: true, word: false, kb: 4 });
              sfx('quake');
              S.shake = 0.8;
            }
          } else R.sy -= 6;
        }
        return t > 200;
      },
    },
    baldo: {
      pose: 'raise',
      update(t) {
        if (t === 1) {
          S.fx.text('IN VETTA!', F.x + 40, GROUND - 330, {
            size: 52,
            color: '#ffffff',
            burst: true,
            life: 60,
          });
          fob({
            layer: 'back',
            life: 140,
            draw(c, o) {
              const k = Math.min(1, o.t / 20);
              c.globalAlpha = 0.9 * k;
              c.fillStyle = '#9aa6b8';
              c.beginPath();
              c.moveTo(-100, GROUND - 40);
              c.lineTo(260, GROUND - 40 - 420 * k);
              c.lineTo(620, GROUND - 40);
              c.closePath();
              c.fill();
              c.fillStyle = '#ffffff';
              c.beginPath();
              c.moveTo(170, GROUND - 40 - 315 * k);
              c.lineTo(260, GROUND - 40 - 420 * k);
              c.lineTo(350, GROUND - 40 - 315 * k);
              c.lineTo(300, GROUND - 40 - 340 * k);
              c.lineTo(260, GROUND - 40 - 310 * k);
              c.lineTo(220, GROUND - 40 - 340 * k);
              c.closePath();
              c.fill();
              c.globalAlpha = 1;
            },
          });
        }
        const cols = ['#d6343c', '#2a8c8c', '#2f5fe0', '#f2b705', '#8a3dc9'];
        rain(t, 7, 24, 108, (i) => {
          shot({
            x: -60,
            y: GROUND,
            vx: 17,
            vr: 0,
            rot: rand(-0.15, 0.15),
            r: 40,
            dmg: 15,
            col: cols[i % 5],
            hit: { word: false, stop: 1 },
            update(p) {
              p.x += p.vx;
              p.rot = Math.sin(p.t * 0.4) * 0.15;
              if (p.t % 2 === 0) S.fx.dust(p.x - 30, GROUND, 1);
            },
            draw: drawWith('panel'),
          });
          sfx('whoosh');
        });
        if (t === 120)
          shot({
            x: -100,
            y: GROUND,
            vx: 20,
            s: 2.2,
            r: 70,
            dmg: 80,
            col: '#d6343c',
            hit: { heavy: true, launch: 13, word: 'VALANGA DI STAND!', wcol: '#ffffff' },
            update(p) {
              p.x += p.vx;
              S.fx.dust(p.x - 40, GROUND, 2);
            },
            draw: drawWith('panel'),
          });
        return t > 190;
      },
    },
    milanovski: {
      pose: 'blast',
      update(t) {
        if (t === 1)
          fob({
            layer: 'under',
            life: 160,
            draw(c, o) {
              const p = 1 + Math.sin(o.t * 0.9) * 0.05;
              for (let i = 0; i < 2; i++) {
                const x = F.x - 140,
                  y = GROUND - 120 - i * 122;
                rr(c, x - 55, y, 110, 120, 6);
                fs(c, '#22222a', 4);
                for (const [cy, r] of [
                  [34, 22],
                  [84, 30],
                ]) {
                  circ(c, x, y + cy, r * p);
                  fs(c, '#4a4a58', 3);
                  circ(c, x, y + cy, r * 0.4 * p);
                  c.fillStyle = '#16161c';
                  c.fill();
                }
              }
            },
          });
        if (t >= 24 && t <= 110 && t % 6 === 0) {
          shot({
            x: Math.min(D.x - 15, F.x + 60),
            y: GROUND - 120,
            vx: 15,
            r: 40,
            dmg: 10,
            hit: { word: false, stop: 1, sfx: 'zap' },
            draw: drawWith('wave'),
          });
          S.shake = Math.max(S.shake, 0.25);
        }
        if (t === 24) {
          S.fx.text('FIIIIIIIIIII!', W / 2, 160, {
            size: 70,
            color: '#7fe0ff',
            screen: true,
            life: 90,
            rise: 0,
          });
          sfx('beam');
        }
        if (t === 120) hit(60, { heavy: true, launch: 12, word: 'LARSEN!', wcol: '#7fe0ff' });
        return t > 170;
      },
    },
    rega: {
      pose: 'blast',
      update(t) {
        if (t === 1) {
          const R = this;
          R.n = 0;
          fob({
            layer: 'front',
            life: 150,
            draw(c) {
              if (R.n <= 0) return;
              c.lineCap = 'round';
              for (const [lw, col] of [
                [16, OUT],
                [11, '#ffffff'],
              ]) {
                c.lineWidth = lw;
                c.strokeStyle = col;
                c.beginPath();
                for (let i = 0; i < R.n; i++) {
                  const a = i * 0.35,
                    y = GROUND - 10 - i * 2.4 + D.y;
                  if (Math.sin(a) > -0.2) c.lineTo(D.x + Math.cos(a) * 85, y);
                  else c.moveTo(D.x + Math.cos(a) * 85, y);
                }
                c.stroke();
              }
            },
          });
        }
        if (t < 90) {
          this.n += 1;
          if (t % 10 === 0) {
            hit(16, { word: false, stop: 1 });
            S.fx.text(
              '+' + Math.floor(rand(100, 999)) + ',00',
              D.x + rand(-80, 80),
              GROUND - rand(100, 220),
              { size: 26, color: '#8cff5a', life: 35 },
            );
            sfx('tick');
          }
        }
        if (t === 100) {
          const R = this;
          R.ty = -160;
          fob({
            layer: 'front',
            life: 100,
            draw(c) {
              rr(c, D.x - 120, R.ty, 240, 90, 10);
              fs(c, '#2a9a4a', 5);
              comicText(c, 'TOTALE', D.x, R.ty + 28, 30, '#ffffff', { lw: 4 });
              comicText(c, '-999,99 €', D.x, R.ty + 64, 36, '#f97316', { lw: 5 });
            },
          });
        }
        if (t > 100 && this.ty < GROUND - 260) {
          this.ty += 22;
          if (this.ty >= GROUND - 260) {
            hit(120, { heavy: true, launch: 12, word: 'I CONTI TORNANO!' });
            sfx('quake');
          }
        }
        return t > 175;
      },
    },
    olivari: {
      pose: 'blast',
      update(t) {
        if (t === 1) {
          fob({
            layer: 'screen',
            life: 170,
            draw(c, o) {
              c.save();
              c.globalAlpha = 0.28;
              c.fillStyle = '#05010f';
              c.fillRect(0, 0, W, H);
              for (let i = 0; i < 5; i++) {
                const a = Math.sin((reduced ? 0 : o.t) * 0.06 + i * 1.3) * 0.7;
                c.save();
                c.translate(160 + i * 240, -10);
                c.rotate(a);
                c.globalAlpha = 0.22;
                c.fillStyle = ['#ff3d6e', '#2ad0b8', '#f97316', '#8a3dc9', '#3cff6a'][i];
                c.beginPath();
                c.moveTo(-10, 0);
                c.lineTo(10, 0);
                c.lineTo(120, 760);
                c.lineTo(-120, 760);
                c.closePath();
                c.fill();
                c.restore();
              }
              c.restore();
            },
          });
          fob({
            layer: 'front',
            life: 170,
            draw(c, o) {
              const x = F.x + 10,
                y = GROUND - 92;
              rr(c, x - 10, y, 190, 92, 6);
              fs(c, '#1d1d26', 4);
              for (const dx of [36, 134]) {
                circ(c, x + dx, y + 24, 26);
                fs(c, '#2c2c36', 3);
                spr(c, { x: x + dx, y: y + 24, rot: o.t * 0.3 }, (cc) => DR.vinyl(cc));
              }
              for (let i = 0; i < 9; i++) {
                c.fillStyle = `hsl(${(o.t * 8 + i * 40) % 360},90%,60%)`;
                c.fillRect(x + 6 + i * 19, y + 70, 14, 8);
              }
            },
          });
        }
        if (t >= 20 && t <= 125 && (t - 20) % 15 === 0) {
          S.fx.ring(
            D.x,
            GROUND - 110,
            ['#ff3d6e', '#2ad0b8', '#f97316'][((t - 20) / 15) % 3],
            20,
            170,
            20,
            12,
          );
          hit(22, { word: false, stop: 2, kb: 3 });
          S.fx.text('UNTZ', D.x + rand(-120, 60), GROUND - rand(220, 300), {
            size: 40,
            color: '#ffffff',
            life: 28,
          });
          S.shake = Math.max(S.shake, 0.35);
        }
        if (t === 140) {
          S.fx.text('DROP!', W / 2, H / 2 - 80, {
            size: 130,
            color: '#2ad0b8',
            burst: true,
            screen: true,
            life: 60,
            rise: 0,
          });
          hit(90, { heavy: true, launch: 15, word: false });
          S.fx.confetti(D.x, GROUND - 300, 40, ['#ff3d6e', '#2ad0b8', '#f97316', '#ffffff']);
        }
        return t > 185;
      },
    },
  };

  const u = ultimate ? Object.create(ULT[ch().id]) : SPEC[ch().id]();
  return {
    u,
    update: (t) => u.update(t),
    pose(t, P) {
      if (!ultimate) return u.pose(t, P);
      if (u.poseFn) return u.poseFn(t, P);
      if (u.pose) applyPose(P, ANIMS[u.pose].a);
    },
    draw(c) {
      if (u.draw) paint(c, () => u.draw(c));
    },
  };
}
PROJ.ufficio = { update: (p) => p.tick(), draw: (p, c) => p.paint(c) };
COLLEGHI.forEach((c, i) => {
  c.special = c.ult = c.id;
  c.speed = 3.4 + 0.45 * c.stats.velocita;
  c.jumpV = 15 + 0.4 * c.stats.velocita;
  c.ranged = !['mutinelli', 'milanovski', 'cianciosi'].includes(c.id);
  const s = [10, 12, 10, 10, 8, 10, 10, 14, 10, 10, 18, 10, 10][i];
  SPECIALS[c.id] = {
    s,
    a: 4,
    r: c.id === 'mutinelli' ? 28 : c.id === 'milanovski' ? 10 : 16,
    cool: [40, 50, 90, 45, 55, 80, 70, 60, 45, 40, 35, 45, 45][i],
    anim: 'throw',
    keepVel: true,
    onFrame(f, o, g, t) {
      if (t === 1) f.action = officeAction(f, o, g, false);
      f.action.update(t);
    },
  };
  ULTS[c.id] = {
    start(f, o, g) {
      f.action = officeAction(f, o, g, true);
    },
    update(f, o, g, t) {
      return f.action.update(t);
    },
  };
});
