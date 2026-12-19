'use strict';
// =============================================================
//  PALESTRA DEI VENDICATORI D'UFFICIO
//  Mostra ogni mossa di ogni collega contro la stampante dell'ufficio.
//  Usa: js/chars.js (disegno), js/fx.js (effetti), js/fighter.js (pose),
//  js/audio.js (suoni), ufficio/colleghi.js (caricature).
// =============================================================
(() => {
  const cv = document.getElementById('stage'),
    ctx = cv.getContext('2d');
  const HOME = 340;
  const S = {
    t: 0,
    ci: 0,
    fx: new FX(),
    projs: [],
    fobs: [],
    queue: [],
    cur: null,
    stop: 0,
    shake: 0,
    flash: 0,
    flashCol: '255,255,255',
    cine: null,
    total: 0,
    combo: 0,
    comboT: 0,
    bubble: null,
    label: '',
  };
  const F = {
    x: HOME,
    y: GROUND,
    vx: 0,
    vy: 0,
    face: 1,
    pose: basePose(),
    ghosts: [],
    expr: 'normal',
    hidden: false,
    walk: 0,
    walking: false,
    noGrav: false,
  };
  const D = {
    home: 960,
    x: 960,
    y: 0,
    vx: 0,
    vy: 0,
    rot: 0,
    hp: 1000,
    flash: 0,
    shake: 0,
    stun: 0,
    sleep: 0,
    hitT: 99,
    reset: 0,
    stamp: 0,
  };
  const ch = () => COLLEGHI[S.ci];
  const sc = () => (ch().scale || 1) * 1.3;
  const st = () => ch().stats;

  // ---------- suono (si attiva al primo clic o tasto) ----------
  let audioOn = false;
  function wake() {
    if (!audioOn) {
      try {
        Snd.init();
        audioOn = true;
      } catch (e) {
        /* niente audio */
      }
    }
  }
  const sfx = (n) => {
    if (audioOn)
      try {
        Snd.sfx(n);
      } catch (e) {}
  };
  const say = (txt, life = 120) => {
    S.bubble = { text: txt, t: 0, life };
    if (audioOn)
      try {
        Snd.say(txt, { actor: ch() });
      } catch (e) {}
  };

  // ---------- utilità ----------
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
  function airPose(P) {
    const up = F.vy < 0;
    P.fl = [1.0, -1.7];
    P.bl = [0.15, -1.2];
    P.fa = [up ? 2.3 : 1.7, 0.5];
    P.ba = [up ? -0.6 : -0.9, 0.8];
    P.lean = up ? -0.05 : 0.1;
  }
  function ghost() {
    F.ghosts.push({ x: F.x, y: F.y, face: F.face, pose: JSON.parse(JSON.stringify(F.pose)), life: 14 });
  }
  function spr(c, p, f) {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.rot || 0);
    const s = p.s || 1;
    c.scale(s * (p.flip || 1), s);
    f(c, p);
    c.restore();
  }
  const near = (r = 230) => Math.abs(D.x - F.x) < r * sc();

  // ---------- colpo alla stampante ----------
  function hit(dmg, o = {}) {
    if (D.hp <= 0) return;
    dmg = Math.round(dmg);
    D.hp = Math.max(0, D.hp - dmg);
    D.flash = 6;
    D.shake = o.heavy ? 16 : 8;
    D.hitT = 0;
    D.vx += (o.kb != null ? o.kb : 5) * (D.x >= F.x ? 1 : -1);
    if (o.launch) {
      D.vy = -o.launch;
    }
    S.stop = Math.max(S.stop, o.stop != null ? o.stop : o.heavy ? 9 : 4);
    S.shake = Math.max(S.shake, o.heavy ? 0.7 : 0.3);
    const hx = D.x - 40,
      hy = GROUND - 110 + D.y;
    S.fx.spark(hx, hy, o.col || '#fff3a0', o.heavy ? 16 : 9, o.heavy ? 12 : 9);
    S.fx.debris(D.x, GROUND - 120 + D.y, o.heavy ? 4 : 2, '#ffffff');
    if (o.word !== false) {
      if (typeof o.word === 'string')
        S.fx.text(o.word, hx, hy - 80, {
          size: o.heavy ? 58 : 44,
          color: o.wcol || '#f97316',
          burst: !!o.heavy,
          life: 50,
        });
      else S.fx.word(hx, hy, !!o.heavy);
    }
    S.fx.text('-' + dmg, D.x + 60, GROUND - 200 + D.y, {
      size: 30,
      color: '#ff5a3c',
      rise: 1.3,
      life: 40,
      rot: 0,
    });
    S.total += dmg;
    S.combo = S.comboT > 0 ? S.combo + 1 : 1;
    S.comboT = 70;
    sfx(o.sfx || (o.heavy ? 'heavy' : 'punch'));
    if (D.hp <= 0) {
      S.fx.text('KO!', D.x, GROUND - 280, {
        size: 96,
        color: '#ff5a3c',
        burst: true,
        life: 90,
        rise: 0,
      });
      sfx('ko');
      D.reset = 150;
    }
  }
  const melee = (dmg, o, r) => {
    if (near(r)) hit(dmg, o);
    else S.fx.text('MANCATO!', F.x + 120, GROUND - 230, { size: 30, color: '#eeeeee', life: 30 });
  };

  // ---------- proiettili ----------
  function shot(o) {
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
      o,
    );
    S.projs.push(p);
    return p;
  }
  function updProj(p) {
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
    if (p.enemy) {
      if (p.x < F.x + 50 && !p.done) {
        p.done = true;
        if (S.cur && S.cur.blocking) {
          p.vx = 6;
          p.vy = -9;
          p.g = 0.5;
          p.vr = 0.4;
          S.fx.spark(F.x + 50, p.y, '#ffffff', 10, 8);
          S.fx.text('PARATA!', F.x + 60, p.y - 60, { size: 46, color: '#ffffff', life: 45 });
          sfx('block');
          S.stop = 6;
        }
      }
    } else if (!p.noHit && (!p.done || p.multi)) {
      if (p.cd > 0) p.cd--;
      else if (
        Math.abs(p.x - D.x) < p.r + 58 &&
        p.y > GROUND - 190 + D.y &&
        p.y < GROUND + 10 + D.y &&
        D.hp > 0
      ) {
        hit(p.dmg, p.hit || {});
        if (p.onHit) p.onHit(p);
        p.done = true;
        p.cd = p.multi;
        if (!p.multi && !p.ret && !p.keep) p.dead = true;
      }
    }
    if (p.t > p.life || p.x < -260 || p.x > W + 260 || p.y > H + 200) p.dead = true;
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

  // ---------- oggetti di scena (ultimate) ----------
  function fob(o) {
    const f = Object.assign({ t: 0, life: 200, layer: 'back' }, o);
    S.fobs.push(f);
    return f;
  }

  // ---------- mosse base ----------
  const dmgP = () => 28 + st().forza * 5 + (ch().id === 'schmid' ? 6 : 0);
  const dmgK = () => 40 + st().forza * 6 + (ch().id === 'mutinelli' ? 20 : 0);
  const reachK = () => (ch().id === 'baldo' ? 270 : 230);
  const BASE = {
    punch: () =>
      act({
        name: () => ch().lines.p,
        melee: true,
        dur: 16,
        s: 4,
        a: 3,
        update(t) {
          if (t === 1) sfx('whoosh');
          if (t === this.s) melee(dmgP(), {});
        },
        pose(t, P) {
          F.expr = t >= this.s ? 'attack' : 'normal';
          return animPose(P, ANIMS.punch, t, this.s, this.a);
        },
      }),
    kick: () =>
      act({
        name: () => ch().lines.k,
        melee: true,
        dur: 24,
        s: 7,
        a: 4,
        update(t) {
          if (t === 2) sfx('whoosh');
          if (t === this.s) melee(dmgK(), { kb: 8, sfx: 'kick' }, reachK());
        },
        pose(t, P) {
          F.expr = t >= this.s ? 'attack' : 'normal';
          return animPose(P, ANIMS.kick, t, this.s, this.a);
        },
      }),
    jump: () =>
      act({
        name: () => 'Salto',
        dur: 80,
        update(t) {
          if (t === 1) {
            F.vy = -16;
            sfx('jump');
          }
          return t > 3 && F.y >= GROUND;
        },
        pose(t, P) {
          airPose(P);
        },
      }),
    jumpKick: () =>
      act({
        name: () => 'Calcio volante',
        melee: true,
        gap: 300,
        dur: 90,
        update(t) {
          if (t === 1) {
            F.vy = -14;
            F.vx = 5.5 * F.face;
            sfx('jump');
          }
          if (t === 18) {
            sfx('whoosh');
          }
          if (t === 21) melee(dmgK() * 0.9, { kb: 7, sfx: 'kick' }, 250);
          return t > 22 && F.y >= GROUND;
        },
        pose(t, P) {
          if (t < 16) {
            airPose(P);
            return false;
          }
          F.expr = 'attack';
          applyPose(P, ANIMS.airkick.a);
          return true;
        },
      }),
    block: () =>
      act({
        name: () => 'Parata',
        dur: 75,
        blocking: true,
        update(t) {
          if (t === 6) {
            shot({
              enemy: true,
              x: D.x - 80,
              y: GROUND - 115 * sc(),
              vx: -11,
              vr: -0.3,
              r: 18,
              life: 120,
              draw: drawWith('paper'),
            });
            S.fx.text('ZZZRRR', D.x - 40, GROUND - 230, { size: 30, color: '#eeeeee', life: 30 });
          }
        },
        pose(t, P) {
          F.expr = 'block';
          P.fa = [1.25, 1.5];
          P.ba = [1.05, 1.7];
          P.lean = -0.12;
          P.fl = [0.55, -0.8];
          P.bl = [-0.35, -0.6];
        },
      }),
    taunt: () =>
      act({
        name: () => 'Provocazione',
        dur: 90,
        update(t) {
          if (t === 1) {
            say(ch().lines.taunt);
            sfx('taunt');
          }
        },
        pose(t, P) {
          const w = Math.sin(t * 0.4);
          F.expr = 'win';
          P.fa = [2.7 + w * 0.35, 0.6];
          P.ba = [-0.6, 1.9];
          P.lean = -0.08;
          P.y = -Math.abs(w) * 4;
          P.tilt = w * 0.1;
        },
      }),
  };

  // ---------- mosse speciali ----------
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
              color: '#ffffff',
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
          x: F.x + 330,
          y: GROUND - 105,
          r: 62,
          life: 95,
          multi: 12,
          dmg: 9,
          hit: { word: false, kb: -3, stop: 1, sfx: 'punch' },
          update(p) {
            p.rot += 0.25;
            D.hitT = Math.min(D.hitT, 10);
            D.x += (p.x + 40 - D.x) * 0.08;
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
        dur: 34,
        hitDone: false,
        update(t) {
          if (t === 4) {
            sfx('whoosh');
          }
          if (t >= 6 && t < 22) {
            F.vx = 17 * F.face;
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
              S.flash = Movimento.calm ? 0 : 0.95;
              S.flashCol = '255,255,255';
              S.fx.ring(p.x, p.y, '#ffffff', 10, 240, 22, 12);
              sfx('thunder');
              if (Math.abs(p.x - D.x) < 220) {
                hit(45, { word: 'STORDITO!', wcol: '#ffffff' });
                D.stun = 100;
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
            if (near(300)) {
              hit(50, { word: 'PROVA PROVA!', wcol: '#ffffff', sfx: 'zap' });
              S.fx.ring(D.x - 30, GROUND - 120, '#ffffff', 10, 90, 16);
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
        const pc = Math.random() < 0.3;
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
            x: D.x + rand(-110, 70),
            y: -30,
            vx: rand(-1, 1),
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
            x: F.x + 70,
            y: GROUND - 170 - (i % 3) * 40,
            vx: 9,
            r: 34,
            dmg: 16,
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
          D.sleep = 140;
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
            x: F.x + 60,
            y: GROUND - rand(80, 200),
            vx: 18,
            vy: rand(-1.5, 1.5),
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
        if (t === 1)
          fob({
            layer: 'screen',
            life: 150,
            draw(c, o) {
              rr(c, 40, 40, 150, 46, 8);
              fs(c, '#e23b3b', 4);
              comicText(c, '● LIVE', 115, 63, 30, '#ffffff', { lw: 4 });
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
        if (R.ph === 0) {
          F.y -= Math.min(22, 4 + t * 0.6);
          F.vy = 0;
          if (t % 2 === 0) S.fx.steam(F.x, F.y + 60, 2);
          if (F.y < -260) {
            R.ph = 1;
            R.t1 = t;
            F.x = D.x - 520;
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
            R.ph = 3;
            R.t3 = t;
            F.y = GROUND;
            F.x = D.x - 170;
            S.fx.ring(D.x, GROUND - 40, '#ffb02e', 20, 300, 28, 12);
            S.fx.debris(D.x, GROUND, 30, '#e0702a');
            sfx('quake');
            S.shake = 1;
            hit(250, { heavy: true, launch: 16, kb: 12, word: 'ZERO SBATTI!' });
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
          hit(240, { heavy: true, launch: 13, kb: 22, word: 'CONSEGNA ESPRESSA!', wcol: '#f2b705' });
          S.fx.debris(D.x, GROUND - 60, 14, '#c8995a');
        }
        if (R.x > W + 300) {
          F.noGrav = false;
          F.x = -80;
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
            x: D.x + rand(-100, 80),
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
            dmg: 16,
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
            x: F.x + 60,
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
            color: '#ffffff',
            screen: true,
            life: 90,
            rise: 0,
          });
          sfx('beam');
        }
        if (t === 120) hit(60, { heavy: true, launch: 12, word: 'LARSEN!', wcol: '#ffffff' });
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
                const a = Math.sin((Movimento.calm ? 0 : o.t) * 0.06 + i * 1.3) * 0.7;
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
  function ultAct() {
    const c = ch(),
      U = Object.create(ULT[c.id]);
    return act({
      name: () => c.ultName,
      melee: !!U.melee,
      dur: 999,
      isUlt: true,
      update(t) {
        if (t === 1) {
          S.cine = { t: 0 };
          sfx('ultStart');
          say(c.lines.ult, 90);
        }
        if (t <= 80) {
          S.cine.t = t;
          return false;
        }
        if (t === 81) S.cine = null;
        return U.update(t - 80);
      },
      pose(t, P) {
        if (t <= 80) {
          F.expr = 'ult';
          P.fa = [1.4, 2.4];
          P.ba = [1.2, 2.4];
          P.lean = -0.05;
          P.y = -2;
          P.sx = 1.06;
          P.sy = 1.06;
          return false;
        }
        F.expr = 'ult';
        if (U.poseFn) return U.poseFn.call(U, t - 80, P);
        if (U.pose && ANIMS[U.pose]) {
          applyPose(P, ANIMS[U.pose].a);
          return false;
        }
      },
      end() {
        F.noGrav = false;
        F.expr = 'win';
        say(c.lines.win, 100);
      },
    });
  }

  // ---------- disegni delle ultimate ----------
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

  // ---------- coda delle azioni ----------
  function play(list, label) {
    S.queue = list.map((f) => f());
    S.cur = null;
    S.projs = S.projs.filter((p) => !p.enemy);
    S.label = label || '';
    if (S.cine) S.cine = null;
    F.noGrav = false;
  }
  function runActions() {
    if (!S.cur && S.queue.length) {
      S.cur = S.queue.shift();
      S.cur.t = 0;
      S.cur.started = false;
    }
    const a = S.cur;
    F.walking = false;
    if (!a) {
      if (Math.abs(F.x - HOME) > 6 && F.y >= GROUND) {
        F.face = 1;
        F.x += Math.sign(HOME - F.x) * Math.min(6, Math.abs(HOME - F.x));
        F.walking = true;
        F.walk += 0.3;
      }
      return;
    }
    if (!a.started) {
      const tx = a.melee ? D.home - (a.gap || 165) * sc() : a.keep ? F.x : Math.min(F.x, HOME + 40);
      if (Math.abs(F.x - tx) > 8 && F.y >= GROUND) {
        F.face = 1;
        F.x += Math.sign(tx - F.x) * Math.min(9, Math.abs(tx - F.x));
        F.walking = true;
        F.walk += 0.35;
        return;
      }
      a.started = true;
      F.face = 1;
    }
    a.t++;
    const r = a.update ? a.update(a.t) : undefined;
    if (r === true || (r !== false && a.t >= a.dur)) {
      if (a.end) a.end();
      S.cur = null;
      if (!S.queue.length) F.expr = 'normal';
    }
  }

  // ---------- aggiornamento ----------
  function update() {
    S.t++;
    if (S.cine) {
      S.cur && runActions();
      S.fx.updateTexts();
      for (const o of S.fobs) o.t++;
      return;
    }
    if (S.stop > 0) {
      S.stop--;
      S.fx.updateTexts();
      return;
    }
    runActions();
    // fisica del personaggio
    if (!F.noGrav) {
      if (F.y < GROUND || F.vy < 0) {
        F.vy += 0.8;
        F.y += F.vy;
        F.x += F.vx;
        if (F.y >= GROUND) {
          F.y = GROUND;
          F.vy = 0;
          F.vx = 0;
          S.fx.dust(F.x, GROUND, 5);
          sfx('land');
        }
      } else (F.vx *= 0.8), (F.x += F.vx);
    }
    F.x = clamp(F.x, -400, W + 400);
    // stampante
    D.hitT++;
    if (D.flash) D.flash--;
    D.shake *= 0.82;
    if (D.stun) D.stun--;
    if (D.sleep) D.sleep--;
    if (D.stamp) D.stamp--;
    D.x += D.vx;
    D.vx *= 0.84;
    if (D.y < 0 || D.vy < 0) {
      D.vy += 0.8;
      D.y += D.vy;
      D.rot += 0.12 * Math.sign(D.vx || 1);
      if (D.y >= 0) {
        D.y = 0;
        D.vy = 0;
        D.rot = 0;
        S.fx.dust(D.x, GROUND, 8);
        sfx('land');
      }
    }
    if (D.hitT > 25) D.x += (D.home - D.x) * 0.04;
    D.x = clamp(D.x, 640, W - 90);
    if (D.reset > 0 && --D.reset === 0) {
      D.hp = 1000;
      S.fx.text('RIAVVIO IN CORSO...', D.x, GROUND - 260, { size: 30, color: '#7fffb0', life: 60 });
    }
    if (D.sleep && S.t % 24 === 0)
      S.fx.text('Z', D.x + 30 + rand(-10, 10), GROUND - 200, {
        size: 34,
        color: '#ffffff',
        rise: 1.2,
        life: 40,
        rot: 0.2,
      });
    // proiettili, oggetti, effetti
    for (const p of S.projs) updProj(p);
    S.projs = S.projs.filter((p) => !p.dead);
    for (const o of S.fobs) o.t++;
    S.fobs = S.fobs.filter((o) => o.t < o.life);
    for (const g of F.ghosts) g.life--;
    F.ghosts = F.ghosts.filter((g) => g.life > 0);
    S.fx.update();
    S.fx.updateTexts();
    S.shake *= 0.88;
    S.flash *= 0.9;
    if (S.comboT > 0) S.comboT--;
    if (S.bubble && ++S.bubble.t > S.bubble.life) S.bubble = null;
    // posa
    const P = basePose();
    let snap = false;
    const a = S.cur;
    if (a && a.started && a.pose) snap = !!a.pose.call(a, a.t, P);
    else if (F.walking) {
      const p = F.walk;
      P.fl = [Math.sin(p) * 0.55, -Math.max(0, Math.cos(p)) * 0.9];
      P.bl = [-Math.sin(p) * 0.55, -Math.max(0, -Math.cos(p)) * 0.9];
      P.y = -Math.abs(Math.sin(p)) * 3;
      P.lean = 0.1;
    } else {
      const b = Math.sin(S.t * 0.1);
      P.y = b * 2;
      P.fa = [0.6 + b * 0.06, 2.0];
      P.ba = [0.3 + b * 0.06, 2.1];
      P.lean = 0.06;
    }
    if (F.y < GROUND - 2 && !(a && a.started && a.pose) && !F.noGrav) airPose(P);
    F.pose = lerpPose(F.pose, P, snap ? 1 : 0.35);
  }

  // ---------- scenario ----------
  const BG = (() => {
    const c = document.createElement('canvas');
    c.width = W * 2;
    c.height = H * 2;
    const x = c.getContext('2d');
    x.scale(2, 2);
    const wall = x.createLinearGradient(0, 0, 0, 560);
    wall.addColorStop(0, '#ffffff');
    wall.addColorStop(1, '#d7d7d7');
    x.fillStyle = wall;
    x.fillRect(0, 0, W, 560);
    x.fillStyle = '#f97316';
    x.fillRect(0, 0, W, 26);
    for (let i = 0; i < 4; i++) {
      rr(x, 120 + i * 300, 6, 160, 14, 4);
      fs(x, '#ffffff', 2);
    }
    // finestra con città
    rr(x, 50, 70, 560, 330, 6);
    fs(x, '#353535', 6);
    const sky = x.createLinearGradient(0, 76, 0, 394);
    sky.addColorStop(0, '#afc9d4');
    sky.addColorStop(1, '#ffe7cc');
    x.fillStyle = sky;
    x.fillRect(58, 78, 544, 314);
    let seed = 3;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let bx = 58; bx < 600; ) {
      const w = 40 + rnd() * 60,
        h = 80 + rnd() * 180;
      x.fillStyle = rnd() < 0.5 ? '#a3b2b8' : '#818e95';
      x.fillRect(bx, 392 - h, Math.min(w, 602 - bx), h);
      bx += w + 4;
    }
    x.fillStyle = 'rgba(255,255,255,0.35)';
    x.beginPath();
    x.moveTo(90, 78);
    x.lineTo(190, 78);
    x.lineTo(110, 392);
    x.lineTo(58, 392);
    x.closePath();
    x.fill();
    x.fillStyle = '#353535';
    x.fillRect(326, 78, 8, 314);
    x.fillRect(58, 232, 544, 8);
    // lavagna
    rr(x, 680, 80, 400, 230, 6);
    fs(x, '#ffffff', 6);
    x.fillStyle = '#9aa0ad';
    x.fillRect(690, 300, 380, 8);
    x.strokeStyle = '#101010';
    x.lineWidth = 4;
    x.lineJoin = 'round';
    x.beginPath();
    [
      [710, 250],
      [760, 230],
      [810, 240],
      [860, 180],
      [910, 200],
      [960, 130],
    ].forEach(([a, b]) => x.lineTo(a, b));
    x.stroke();
    x.fillStyle = '#e23b3b';
    x.font = '42px Impact, sans-serif';
    x.fillText('Q4!!!', 960, 190);
    x.strokeStyle = '#e23b3b';
    x.lineWidth = 3;
    x.beginPath();
    x.ellipse(1010, 175, 70, 32, -0.1, 0, TAU);
    x.stroke();
    [
      [720, 110, '#f97316'],
      [790, 104, '#ffc59a'],
      [1010, 240, '#ffa05b'],
    ].forEach(([a, b, col]) => {
      x.save();
      x.translate(a, b);
      x.rotate(0.06);
      x.fillStyle = col;
      x.fillRect(0, 0, 52, 46);
      x.restore();
    });
    // orologio
    circ(x, 1190, 110, 34);
    fs(x, '#ffffff', 5);
    x.strokeStyle = OUT;
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(1190, 110);
    x.lineTo(1190, 88);
    x.moveTo(1190, 110);
    x.lineTo(1206, 118);
    x.stroke();
    // scrivanie sullo sfondo
    for (let i = 0; i < 3; i++) {
      const dx = 40 + i * 420;
      x.fillStyle = '#5a5f6c';
      x.fillRect(dx + 20, 500, 10, 60);
      x.fillRect(dx + 300, 500, 10, 60);
      rr(x, dx, 488, 330, 16, 4);
      fs(x, '#c9a77a', 3);
      rr(x, dx + 60, 410, 90, 62, 5);
      fs(x, '#2a2d36', 3);
      x.fillStyle = '#101010';
      x.fillRect(dx + 66, 416, 78, 50);
      x.fillStyle = '#2a2d36';
      x.fillRect(dx + 100, 472, 10, 16);
      rr(x, dx + 190, 420, 80, 52, 5);
      fs(x, '#2a2d36', 3);
      x.fillStyle = '#f97316';
      x.fillRect(dx + 196, 426, 68, 40);
      circ(x, dx + 300, 470, 16);
      fs(x, '#2a9a4a', 2.5);
      rr(x, dx + 290, 474, 20, 16, 3);
      fs(x, '#b06a3a', 2.5);
    }
    // boccione dell'acqua
    rr(x, 1196, 430, 54, 130, 6);
    fs(x, '#e8eef6', 4);
    rr(x, 1200, 370, 46, 64, 16);
    fs(x, 'rgba(120,190,255,0.8)', 4);
    // pavimento
    const fl = x.createLinearGradient(0, 560, 0, H);
    fl.addColorStop(0, '#bdbdbd');
    fl.addColorStop(1, '#717171');
    x.fillStyle = fl;
    x.fillRect(0, 560, W, H - 560);
    x.fillStyle = '#6b7080';
    x.fillRect(0, 556, W, 8);
    x.strokeStyle = 'rgba(0,0,0,0.12)';
    x.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const y = 564 + Math.pow(i / 4, 1.5) * 150;
      x.beginPath();
      x.moveTo(0, y);
      x.lineTo(W, y);
      x.stroke();
    }
    for (let i = -10; i <= 10; i++) {
      x.beginPath();
      x.moveTo(640 + i * 70, 564);
      x.lineTo(640 + i * 140, H);
      x.stroke();
    }
    return c;
  })();

  // ---------- disegno ----------
  function drawPrinter(c) {
    c.save();
    c.translate(D.x + (D.shake > 0.5 ? rand(-D.shake, D.shake) * 0.7 : 0), GROUND + D.y);
    c.rotate(D.rot);
    const hit = D.flash > 0;
    rr(c, -62, -90, 124, 90, 6);
    fs(c, hit ? '#ffffff' : '#5d6270', 4);
    c.strokeStyle = 'rgba(0,0,0,0.3)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, -84);
    c.lineTo(0, -6);
    c.stroke();
    rr(c, -74, -166, 148, 80, 10);
    fs(c, hit ? '#ffffff' : '#e6e6ea', 4);
    rr(c, -68, -180, 136, 16, 5);
    fs(c, '#cfd1d8', 3.5);
    rr(c, -104, -122, 44, 7, 2);
    fs(c, '#ffffff', 2.5);
    rr(c, -48, -156, 64, 34, 6);
    fs(c, '#24323f', 3);
    c.strokeStyle = '#7fffb0';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    const ex = -16,
      ey = -139,
      gap = 18;
    if (D.hp <= 0) {
      for (const dx of [0, gap]) {
        c.moveTo(ex + dx - 5, ey - 5);
        c.lineTo(ex + dx + 5, ey + 5);
        c.moveTo(ex + dx + 5, ey - 5);
        c.lineTo(ex + dx - 5, ey + 5);
      }
    } else if (D.hitT < 18) {
      c.moveTo(ex - 5, ey - 5);
      c.lineTo(ex + 3, ey);
      c.lineTo(ex - 5, ey + 5);
      c.moveTo(ex + gap + 5, ey - 5);
      c.lineTo(ex + gap - 3, ey);
      c.lineTo(ex + gap + 5, ey + 5);
    } else if (D.sleep) {
      for (const dx of [0, gap]) {
        c.moveTo(ex + dx - 5, ey);
        c.quadraticCurveTo(ex + dx, ey + 5, ex + dx + 5, ey);
      }
    } else {
      for (const dx of [0, gap]) {
        c.moveTo(ex + dx - 5, ey + 1);
        c.lineTo(ex + dx + 5, ey + 1);
      }
    }
    c.stroke();
    circ(c, 42, -140, 6);
    c.fillStyle = D.hp < 1000 && S.t % 30 < 15 ? '#ff3b3b' : '#5a2020';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = OUT;
    c.stroke();
    if (D.stamp) {
      c.save();
      c.globalAlpha = Math.min(1, D.stamp / 30);
      c.rotate(-0.15);
      c.strokeStyle = '#d8263a';
      c.lineWidth = 5;
      rr(c, -72, -132, 144, 44, 6);
      c.stroke();
      comicText(c, 'PAGATO', 0, -109, 36, '#d8263a', { stroke: 'rgba(0,0,0,0)', lw: 1 });
      c.restore();
    }
    c.restore();
    if (D.stun)
      for (let i = 0; i < 3; i++) {
        const a = S.t * 0.15 + (i * TAU) / 3;
        starPath(c, D.x + Math.cos(a) * 50, GROUND - 205 + D.y + Math.sin(a) * 12, 10);
        fs(c, '#f97316', 2);
      }
  }
  function drawFighter(c) {
    const s = sc(),
      C = ch();
    for (const g of F.ghosts) {
      c.save();
      c.globalAlpha = (g.life / 14) * 0.45;
      c.translate(g.x, g.y);
      c.scale(g.face * s, s);
      drawBody(c, C, g.pose, { time: S.t, tint: C.color });
      c.restore();
    }
    if (F.hidden) return;
    c.save();
    c.translate(F.x, F.y);
    c.scale(F.face * s, s);
    drawBody(c, C, F.pose, {
      time: S.t,
      idle: !S.cur,
      expr: F.expr,
      air: F.y < GROUND - 2 && !F.noGrav,
    });
    c.restore();
  }
  function drawBubbleF(c) {
    const b = S.bubble;
    if (!b) return;
    c.save();
    c.font = 'bold 20px "Trebuchet MS", Arial';
    const w = Math.min(420, c.measureText(b.text).width + 30),
      x = clamp(F.x + 40, w / 2 + 10, W - w / 2 - 10),
      y = Math.max(20, F.y - 310 * sc());
    const k = b.t < 8 ? easeOutBack(b.t / 8) : 1;
    c.translate(x, y + 25);
    c.scale(k, k);
    c.translate(-x, -(y + 25));
    rr(c, x - w / 2, y, w, 46, 16);
    fs(c, '#fffdf2', 4);
    c.beginPath();
    c.moveTo(x - 30, y + 44);
    c.lineTo(x - 40, y + 66);
    c.lineTo(x - 12, y + 44);
    c.closePath();
    fs(c, '#fffdf2', 0);
    c.strokeStyle = OUT;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x - 30, y + 46);
    c.lineTo(x - 40, y + 66);
    c.lineTo(x - 12, y + 46);
    c.stroke();
    c.fillStyle = OUT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(b.text, x, y + 24, w - 20);
    c.restore();
  }
  function drawCine(c) {
    const C = ch(),
      t = S.cine.t,
      k = Math.min(1, t / 12),
      out = t > 70 ? (80 - t) / 10 : 1;
    c.save();
    c.globalAlpha = Math.max(0, out);
    c.fillStyle = 'rgba(8,4,20,0.65)';
    c.fillRect(0, 0, W, H);
    c.translate((1 - k) * -W, 0);
    c.beginPath();
    c.moveTo(0, 200);
    c.lineTo(W, 150);
    c.lineTo(W, 520);
    c.lineTo(0, 570);
    c.closePath();
    fs(c, C.color, 6);
    c.save();
    c.clip();
    c.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 14; i++) c.fillRect(((i * 140 + t * 30) % (W + 200)) - 200, 120, 40, 480);
    c.restore();
    drawPortraitHead(c, C, 300, 380, 3.4, false, 'ult', S.t);
    comicText(c, 'ULTIMATE!', 830, 255, 46, '#f97316', { extrude: OUT });
    c.font = `72px ${FONT}`;
    const sz = Math.min(72, (72 * 640) / c.measureText(C.ultName).width);
    comicText(c, C.ultName, 830, 345, sz, '#ffffff', { extrude: OUT });
    comicText(c, C.name, 830, 430, 34, '#101010', { stroke: '#ffffff', lw: 6 });
    c.restore();
  }
  // Mantiene nome e ruolo leggibili sopra la finestra, anche su schermi stretti.
  let badgeScale = 1;
  function drawBadge(c, actor) {
    c.save();
    c.scale(badgeScale, badgeScale);
    tile(c, 'M0 0 H420 L395 96 H0Z', '#101010');
    tile(c, 'M408 0 H420 L395 96 H383Z', '#f97316');
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.font = `40px ${FONT}`;
    c.fillStyle = '#f97316';
    c.fillText(actor.name, 24, 32, 352);
    c.font = 'bold 22px "Trebuchet MS", Arial, sans-serif';
    c.fillStyle = '#fff';
    c.fillText(actor.who + ' · ' + actor.role, 24, 72, 352);
    c.restore();
  }
  function drawHUD(c) {
    drawBadge(c, ch());
    const bx = W - 380,
      by = 26;
    comicText(c, 'STAMPANTE 3° PIANO', W - 30, by + 6, 24, '#ffffff', { align: 'right' });
    rr(c, bx, by + 24, 350, 24, 8);
    fs(c, '#292929', 4);
    rr(c, bx + 3, by + 27, (344 * D.hp) / 1000, 18, 6);
    c.fillStyle = D.hp > 300 ? '#f97316' : '#ff5a3c';
    c.fill();
    comicText(c, 'DANNI TOTALI: ' + S.total, W - 30, by + 72, 22, '#ffffff', { align: 'right' });
    if (S.combo > 1 && S.comboT > 0)
      comicText(c, S.combo + ' COLPI!', 30, 96 * badgeScale + 34, 44, '#f97316', { align: 'left', extrude: OUT });
    const a = S.cur;
    const nm = a ? (a.name ? a.name() : '') : '';
    if (nm) {
      c.font = `34px ${FONT}`;
      const w = c.measureText(nm).width + 60;
      rr(c, W / 2 - w / 2, H - 70, w, 50, 12);
      fs(c, a.isUlt ? '#ff5a3c' : 'rgba(23,17,31,0.85)', 4);
      comicText(c, nm, W / 2, H - 44, 34, '#ffffff', { lw: 5 });
    }
  }
  function render() {
    const K = cv.width / W;
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.drawImage(BG, 0, 0, W, H);
    ctx.save();
    if (!Movimento.calm && S.shake > 0.02)
      ctx.translate(
        rand(-1, 1) * S.shake * 0.14 * Movimento.shake,
        rand(-1, 1) * S.shake * 0.1 * Movimento.shake,
      );
    for (const o of S.fobs) if (o.layer === 'back') o.draw(ctx, o);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(D.x, GROUND + 4, 85, 12, 0, 0, TAU);
    ctx.fill();
    if (!F.hidden && F.y > GROUND - 300) {
      ctx.beginPath();
      ctx.ellipse(F.x, GROUND + 4, 55 * sc(), 10, 0, 0, TAU);
      ctx.fill();
    }
    drawPrinter(ctx);
    for (const o of S.fobs) if (o.layer === 'under') o.draw(ctx, o);
    drawFighter(ctx);
    if (S.cur && S.cur.draw) S.cur.draw(ctx);
    for (const p of S.projs) p.draw(ctx, p);
    for (const o of S.fobs) if (o.layer === 'front') o.draw(ctx, o);
    S.fx.draw(ctx);
    S.fx.drawTexts(ctx, false);
    drawBubbleF(ctx);
    ctx.restore();
    for (const o of S.fobs) if (o.layer === 'screen') o.draw(ctx, o);
    if (!Movimento.noFlash && S.flash > 0.02) {
      ctx.fillStyle = `rgba(${S.flashCol},${S.flash})`;
      ctx.fillRect(0, 0, W, H);
    }
    S.fx.drawTexts(ctx, true);
    drawHUD(ctx);
    if (S.cine) drawCine(ctx);
  }

  // ---------- pannello HTML ----------
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const MOVES = [
    {
      id: 'punch',
      key: 'J',
      label: (c) => c.lines.p,
      desc: (c) => 'Pugno base · ' + dmgPx(c) + ' danni',
      run: () => play([BASE.punch]),
    },
    {
      id: 'kick',
      key: 'K',
      label: (c) => c.lines.k,
      desc: (c) =>
        'Calcio base · ' +
        dmgKx(c) +
        ' danni' +
        (c.id === 'baldo'
          ? ' · gambe lunghe, arriva più lontano'
          : c.id === 'mutinelli'
            ? ' · il calcio più forte del gioco'
            : ''),
      run: () => play([BASE.kick]),
    },
    {
      id: 'jump',
      key: 'W',
      label: () => 'Salto',
      desc: () => 'Per schivare i proiettili',
      run: () => play([BASE.jump]),
    },
    {
      id: 'jkick',
      key: 'W+K',
      label: () => 'Calcio volante',
      desc: () => 'Calcio in salto',
      run: () => play([BASE.jumpKick]),
    },
    {
      id: 'block',
      key: 'S',
      label: () => 'Parata',
      desc: () => 'La stampante spara un foglio: tu lo pari',
      run: () => play([BASE.block]),
    },
    {
      id: 'taunt',
      key: 'U',
      label: () => 'Provocazione',
      desc: (c) => '«' + c.lines.taunt + '»',
      run: () => play([BASE.taunt]),
    },
    {
      id: 'combo',
      key: 'C',
      label: () => 'Combo',
      desc: () => 'J → J → K → L tutti di fila',
      run: () =>
        play([BASE.punch, BASE.punch, BASE.kick, () => Object.assign(SPEC[ch().id](), { keep: true })]),
    },
    {
      id: 'special',
      key: 'L',
      label: (c) => c.specialName,
      desc: (c) => 'SPECIALE · ' + c.specialDesc,
      run: () => play([SPEC[ch().id]]),
      cls: 'sp',
    },
    {
      id: 'ult',
      key: 'I',
      label: (c) => c.ultName,
      desc: (c) => 'ULTIMATE · ' + c.ultDesc,
      run: () => play([ultAct]),
      cls: 'ul',
    },
  ];
  function dmgPx(c) {
    return 28 + c.stats.forza * 5 + (c.id === 'schmid' ? 6 : 0);
  }
  function dmgKx(c) {
    return 40 + c.stats.forza * 6 + (c.id === 'mutinelli' ? 20 : 0);
  }
  const rosterEl = document.getElementById('roster'),
    movesEl = document.getElementById('moves'),
    infoEl = document.getElementById('info');
  rosterEl.innerHTML = COLLEGHI.map(
    (c, i) =>
      `<button type="button" data-i="${i}" title="${esc(c.who)}"><canvas width="120" height="120"></canvas><span>${esc(c.short)}</span></button>`,
  ).join('');
  [...rosterEl.querySelectorAll('canvas')].forEach((k, i) => {
    const x = k.getContext('2d');
    const c = COLLEGHI[i];
    drawPortraitHead(x, c, 56, 66, 1.05, false, 'normal', 0);
  });
  function renderPanel() {
    const c = ch();
    rosterEl.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === S.ci));
    infoEl.innerHTML = `<div class="nm" style="color:#f97316">${esc(c.name)}</div><div class="who">${esc(c.who)} · ${esc(c.role)}</div><div class="nick">${esc(c.nick)}</div>`;
    movesEl.innerHTML =
      MOVES.map(
        (m, i) =>
          `<button type="button" class="mv ${m.cls || ''}" data-m="${i}"><span class="k">${m.key}</span><span class="t"><b>${esc(m.label(c))}</b><small>${esc(m.desc(c))}</small></span></button>`,
      ).join('') +
      `<button type="button" class="mv all" data-m="all"><span class="k">▶</span><span class="t"><b>Mostra tutte le mosse</b><small>Dalla prima all'ultimate, in sequenza</small></span></button>`;
  }
  let preview = 0;
  document.getElementById('listen').onclick = () => {
    wake();
    if (Snd.isMuted()) return;
    const key = ['pick', 'taunt', 'ult', 'win'][preview++ % 4];
    say(ch().lines[key], 160);
  };
  function select(i) {
    preview = 0;
    Snd.stopLine();
    S.ci = (i + COLLEGHI.length) % COLLEGHI.length;
    S.queue = [];
    S.cur = null;
    S.projs = [];
    S.fobs = [];
    S.cine = null;
    S.total = 0;
    S.combo = 0;
    S.bubble = null;
    F.x = HOME;
    F.y = GROUND;
    F.vx = F.vy = 0;
    F.noGrav = false;
    F.hidden = false;
    F.ghosts = [];
    F.expr = 'normal';
    F.pose = basePose();
    D.hp = 1000;
    D.x = D.home;
    D.y = 0;
    D.vy = 0;
    D.rot = 0;
    D.reset = 0;
    D.stun = D.sleep = D.stamp = 0;
    renderPanel();
  }
  rosterEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    wake();
    select(+b.dataset.i);
    sfx('select');
  });
  movesEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    wake();
    if (b.dataset.m === 'all')
      play([BASE.punch, BASE.kick, BASE.jumpKick, BASE.block, BASE.taunt, SPEC[ch().id], ultAct]);
    else MOVES[+b.dataset.m].run();
  });
  const KEYS = {
    KeyJ: 'punch',
    KeyK: 'kick',
    KeyW: 'jump',
    ArrowUp: 'jump',
    KeyS: 'block',
    ArrowDown: 'block',
    KeyU: 'taunt',
    KeyC: 'combo',
    KeyL: 'special',
    KeyI: 'ult',
  };
  let wHeld = 0;
  addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input,textarea')) return;
    wake();
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      select(S.ci - 1);
      e.preventDefault();
      return;
    }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      select(S.ci + 1);
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyM' && audioOn) {
      const mute = Snd.toggleMute();
      document.querySelector('#listen small').textContent = mute
        ? 'Audio disattivato · Premi M per riattivare'
        : 'Ingresso, provocazione, super e vittoria';
      return;
    }
    let id = KEYS[e.code];
    if (!id || e.repeat) return;
    e.preventDefault();
    if (id === 'jump') wHeld = performance.now();
    if (id === 'kick' && performance.now() - wHeld < 350) id = 'jkick';
    const m = MOVES.find((x) => x.id === id);
    if (m) m.run();
  });

  // ---------- adattamento e ciclo ----------
  function fit() {
    const r = cv.getBoundingClientRect(),
      d = Math.min(2, devicePixelRatio || 1);
    badgeScale = Math.min(2, Math.max(1, 770 / r.width));
    cv.width = Math.round(r.width * d);
    cv.height = Math.round((r.width * d * H) / W);
  }
  new ResizeObserver(fit).observe(cv);
  fit();
  select(0);
  let last = performance.now(),
    acc = 0;
  function loop(now) {
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= 1000 / 60) {
      update();
      acc -= 1000 / 60;
    }
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  window.__palestra = {
    S,
    F,
    D,
    step: (n) => {
      for (let i = 0; i < n; i++) update();
      render();
    },
    play: (k) => MOVES.find((m) => m.id === k).run(),
    select,
  };
})();
