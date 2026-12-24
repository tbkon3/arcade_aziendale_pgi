'use strict';
// =============================================================
//  SCENE: titolo, selezione, VS, combattimento, risultati.
// =============================================================
const cvs = document.getElementById('game');
const ctx = cvs.getContext('2d');
let K = 1;
function fit() {
  const b = document.getElementById('board');
  const s = Math.min((b?.clientWidth || innerWidth) / W, (b?.clientHeight || innerHeight) / H);
  cvs.style.width = Math.floor(W * s) + 'px';
  cvs.style.height = Math.floor(H * s) + 'px';
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cvs.width = Math.round(W * s * dpr);
  cvs.height = Math.round(H * s * dpr);
  K = cvs.width / W;
}
addEventListener('resize', fit);
fit();
Input.bindCanvas(cvs, W, H);

const App = {
  autoBlock: true,
  mode: 'cpu',
  scene: null,
  time: 0,
  diff: 1,
  p1: 0,
  p2: 3,
  toast: null,
  set(s) {
    this.scene = s;
  },
};
const inRect = (m, x, y, w, h) => m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;

function drawFighterWorld(ctx, f, g) {
  for (const gh of f.ghosts) {
    ctx.save();
    ctx.globalAlpha = (gh.life / 14) * 0.5;
    ctx.translate(gh.x, gh.y);
    ctx.scale(gh.facing * f.sc, f.sc);
    drawBody(ctx, f.ch, gh.pose, {
      tint: f.ch.color === '#2b2b38' ? '#9fe8ff' : f.ch.color,
      air: gh.air,
      time: g.time,
    });
    ctx.restore();
  }
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing * f.sc, f.sc);
  const lying = f.state === 'down' || (f.state === 'ko' && f.grounded && f.koBounced);
  if (lying) {
    ctx.translate(
      ((clamp(f.x - f.facing * f.hurtH, 65, W - 65) - (f.x - f.facing * f.hurtH)) * f.facing) / f.sc,
      -f.L.torsoW * 0.35,
    );
    ctx.rotate(-Math.PI / 2);
  } else if (f.state === 'ko') {
    const c = f.hurtH / 2 / f.sc;
    ctx.translate(0, -c);
    ctx.rotate(-f.st * 0.22);
    ctx.translate(0, c);
  } else if (f.state === 'getup') {
    const k = Math.max(0, 1 - f.st / 16);
    ctx.translate(0, -f.L.torsoW * 0.35 * k);
    ctx.rotate((-Math.PI / 2) * k);
  } else if (f.state === 'launch') {
    const c = f.hurtH / 2 / f.sc;
    ctx.translate(0, -c);
    ctx.rotate(-Math.min(1.1, f.st * 0.09));
    ctx.translate(0, c);
  }
  const o = {
    expr: f.expr,
    idle: f.state === 'idle',
    time: g.time,
    air: !f.grounded && !lying && f.state !== 'getup',
    shieldOut: f.shieldOut,
    blocking: f.state === 'block' || f.state === 'blockstun',
    glow: f.glow > 0 || (f.state === 'ult' && f.ch.id === 'iron'),
    electric: f.electric > 0,
    flame: f.ch.flame && !f.grounded && f.state !== 'launch' && f.state !== 'ko',
    tint: f.flash > 0 && f.flash % 2 === 0 ? '#ffffff' : null,
  };
  drawBody(ctx, f.ch, f.pose, o);
  ctx.restore();
  if (f.state === 'ko' && f.grounded && f.koBounced) {
    const hx = clamp(f.x - f.facing * (f.hurtH * 0.78), 85, W - 85),
      hy = GROUND - 30;
    for (let i = 0; i < 3; i++) {
      const a = g.time * 0.12 + (i * TAU) / 3;
      starPath(ctx, hx + Math.cos(a) * 34, hy - 30 + Math.sin(a) * 10, 8);
      fs(ctx, '#f97316', 2);
    }
  }
}

// Ritratti nelle schermate VS, ultimate e risultati.
function drawBubble(ctx, f) {
  Inquadratura.dialoghi(ctx, [{ ...f, h: 0, r: 0 }], {
    top: f.y - 113,
    bottom: f.y - 26,
    size: 23,
    max: 350,
  });
}
function drawFightBubbles(ctx, g, actors) {
  if (!actors.some((a) => a.bubble)) return;
  const occupied = [];
  for (const f of [g.f1, g.f2]) {
    if (f.comboShow > 0 && f.comboDisp >= 2)
      occupied.push({ x: f.side ? W - 320 : 0, y: 120, w: 320, h: 100 });
  }
  const b = g.stage.reactions.banner;
  if (b && g.time - b.at < 88) occupied.push({ x: 445, y: 122, w: 390, h: 88 });
  if (g.phase === 'ko') occupied.push({ x: 260, y: 135, w: 760, h: 260 });
  if (g.phase === 'roundEnd') occupied.push({ x: 230, y: 140, w: 820, h: 119 });
  Inquadratura.dialoghi(ctx, actors, { top: 150, size: 24, occupied });
}

// =============================================================
//  COMBATTIMENTO
// =============================================================
class FightScene {
  constructor(c1, c2, opts = {}) {
    this.mode = opts.mode || 'cpu';
    this.rules = opts.rules ?? {};
    this.target = this.rules.wins ?? 2;
    this.maxHp = this.rules.hp ?? 1000;
    this.autoBlock = this.rules.autoBlock ?? opts.autoBlock ?? App.autoBlock;
    this.seed = opts.seed ?? (Math.random() * 4294967296) >>> 0;
    this.initialSeed = this.seed;
    this.stages = opts.stages ?? [-1, -1];
    this.stageRule = opts.stageRule ?? 'alternate';
    this.picks = [c1, c2].map((ch) => COLLEGHI.findIndex((p) => p.id === ch.id));
    this.random = () => (this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    this.range = (a, b) => a + this.random() * (b - a);
    this.demo = !!opts.demo;
    this.diff = opts.diff != null ? opts.diff : 1;
    this.time = 0;
    this.fx = new FX();
    this.projectiles = [];
    if (!this.demo && this.mode !== 'lan' && typeof Regia !== 'undefined')
      c1 = Regia.costume(c1, App.costumes?.[this.picks[0]]?.live);
    this.f1 = new Fighter(c1, 0, this.demo ? new AICtrl(1) : new Human(), this);
    this.f2 = new Fighter(
      c2,
      1,
      this.mode === 'cpu' ? new AICtrl(this.demo ? 1 : this.diff) : new Human(),
      this,
    );
    this.stage = new Stage([c1.short, c2.short]);
    this.round = 1;
    this.hitstop = 0;
    this.trauma = 0;
    this.slow = 0;
    this.slowAcc = 0;
    this.screenFlash = 0;
    this.cine = null;
    this.smashMark = null;
    this.paused = false;
    this.pauseSel = 0;
    this.cam = { x: W / 2, y: H / 2, z: 1 };
    this.over = false;
    this.startRound();
    if (!this.demo) Snd.music('fight');
  }
  get phaseName() {
    return this.phase;
  }
  opponentOf(f) {
    return f === this.f1 ? this.f2 : this.f1;
  }
  addProj(p) {
    this.projectiles.push(p);
  }
  shake(a) {
    this.trauma = Math.min(1, this.trauma + a);
  }
  startRound() {
    this.voceFinale = null;
    this.props = [];
    this.fx = new FX();
    this.phase = 'intro';
    this.phaseT = 0;
    this.timer = this.rules.seconds ?? 99;
    this.timerF = 0;
    this.f1.resetRound();
    this.f2.resetRound();
    this.startScores = [this.f1.score, this.f2.score];
    for (const f of [this.f1, this.f2]) {
      f.hp = f.hpRed = this.maxHp;
      if (this.round === 1 || this.rules.carry === false) f.meter = this.rules.startMeter ?? 0;
    }
    this.projectiles = [];
    this.stage.ooh = 0;
    this.stage.pages = [];
    this.stage.newRound?.();
    this.smashMark = null;
    this.cine = null;
    this.winner = null;
    this.introLen = this.round === 1 ? 112 : 90;
    for (const a of [this.f1, this.f2]) if (a.ctrl.clear) a.ctrl.clear();
  }
  startCine(f) {
    this.cine = { f, t: 0, dur: 80 };
    Snd.sfx('ultStart');
    const line = voceSuper(f.ch, this.opponentOf(f).ch, f.raptor);
    Snd.say(line, { actor: f.ch });
    f.say(line, ['mutinelli', 'cassano', 'baldo'].includes(f.ch.id) ? 30 : 150);
    this.stage.cheer(1);
    this.stage.ooh = 80;
  }
  projCheck(p, move, key = 'a', box) {
    const tgt = this.opponentOf(p.owner);
    if (p.hits.has(key) || !tgt.hittable(move)) return false;
    if (!overlap(box || p.box(), tgt.hurtbox())) return false;
    p.hits.add(key);
    this.resolveHit(p.owner, tgt, move, box || p.box(), p);
    return true;
  }
  forceHit(att, def, m, src) {
    if (this.phase !== 'fight' || !def.hittable(m)) return false;
    const box = { x: def.x - 12, y: def.y - def.hurtH * 0.65, w: 24, h: 24 };
    this.resolveHit(att, def, m, box, src);
    return true;
  }
  resolveHit(att, def, m, box, src) {
    const srcX = src ? src.x : att.x,
      dirX = Math.sign(def.x - srcX) || att.facing;
    const hb = def.hurtbox();
    const cx = (Math.max(box.x, hb.x) + Math.min(box.x + box.w, hb.x + hb.w)) / 2;
    const cy = (Math.max(box.y, hb.y) + Math.min(box.y + box.h, hb.y + hb.h)) / 2;
    if (!m.unblockable && def.canBlock(srcX)) {
      def.stats.blocks++;
      const chip = Math.min(def.hp - 1, Math.round(m.dmg * (m.office === 'salsa' ? 0.3 : 0.12)));
      def.hp -= chip;
      att.stats.dmg += chip;
      def.redDelay = 30;
      def.blockHit(m, dirX);
      def.gainMeter(3);
      att.score += 20;
      this.fx.spark(cx, cy, '#ffffff', 8, 7);
      this.fx.ring(cx, cy, '#ffffff', 10, 46, 12);
      Snd.sfx('block');
      this.hitstop = Math.max(this.hitstop, 4);
      this.shake(0.12);
      if (Math.random() < 0.3)
        this.fx.text('PARATA!', cx, cy - 50, { color: '#ffffff', size: 28, life: 30 });
      return;
    }
    const counter = def.state === 'attack' && def.move && def.st < def.move.s + def.move.a && !m.isUlt;
    const comboing = ['hurt', 'launch'].includes(def.state) || (def.state === 'down' && m.isUlt);
    att.combo = comboing ? att.combo + 1 : 1;
    att.comboShow = 90;
    att.comboDisp = att.combo;
    att.stats.maxCombo = Math.max(att.stats.maxCombo, att.combo);
    const dmg = Math.round(
      m.dmg * (m.isUlt ? 1 : Math.max(0.45, 1 - (att.combo - 1) * 0.07)) * (counter ? 1.25 : 1),
    );
    const hpBefore = def.hp;
    def.takeHit(m, dmg, dirX);
    att.stats.dmg += Math.min(hpBefore, dmg);
    const pts = dmg * 10 + (att.combo > 1 ? att.combo * 50 : 0) + (counter ? 300 : 0);
    att.score += pts;
    // POTENZA: si carica con i punti fatti (e un po' subendo colpi)
    if (!m.isUlt) att.gainMeter(pts / 85);
    def.gainMeter(dmg * 0.08);
    const P = POW[m.pow || 'light'];
    this.hitstop = Math.max(this.hitstop, m.stop ?? P.stop);
    this.shake(P.shake);
    Snd.sfx(m.sfx || P.sfx);
    const heavy = m.pow === 'heavy';
    this.fx.spark(cx, cy, heavy ? '#f97316' : '#fff0db', heavy ? 18 : 10, heavy ? 13 : 9);
    this.fx.ring(cx, cy, heavy ? '#f97316' : '#ffffff', 8, heavy ? 80 : 46, heavy ? 16 : 11);
    if (heavy || m.isUlt) this.fx.stars(cx, cy, heavy ? 6 : 2);
    if (m.isUlt && m.office === 'salsa' && m.word) {
      this.fx.text(m.word, W / 2, 215, {
        size: 41,
        color: m.wcol,
        life: 52,
        screen: true,
        rise: 0,
        rot: -0.035,
      });
    } else if (m.word)
      this.fx.text(m.word, cx, cy - 65, {
        size: Math.min(53, 710 / m.word.length),
        color: m.wcol || '#f97316',
        life: 48,
        burst: heavy,
      });
    else if (m.word !== false && Math.random() < P.word) this.fx.word(cx, cy, heavy);
    if (counter) this.fx.text('CONTRATTACCO!', cx, cy - 100, { size: 34, color: '#ff8a3c', life: 45 });
    this.stage.cheer(heavy ? 0.4 : 0.15);
    this.stage.reactions?.hit(this, att, def, cx, cy, heavy, counter, dmg);
    if (heavy) this.stage.scare(cx);
    if (def.hp <= 0) this.onKO(att, def, m.isUlt);
  }
  onKO(att, def, byUlt) {
    if (this.phase === 'ko' && !att.hp) {
      this.winner = null;
      this.fx.texts = [];
      this.fx.text('DOPPIO KO!', 640, 300, { size: 120, color: '#f97316', life: 110, screen: true });
      return;
    }
    if (this.phase !== 'fight') return;
    this.phase = 'ko';
    this.phaseT = 0;
    this.winner = att;
    this.loser = def;
    this.slow = 60;
    this.hitstop = 24;
    this.trauma = 1;
    this.screenFlash = 1;
    Snd.sfx('ko');
    Snd.say('K.O.!');
    // Il timbro di Rega atterra sotto la scritta di fine round.
    const bilancio = byUlt && ['rega', 'mutinelli'].includes(att.ch.id);
    this.fx.text(byUlt ? 'LICENZIATO!' : 'KO!', W / 2, bilancio ? 255 : H / 2 - 60, {
      size: bilancio ? 78 : byUlt ? 118 : 170,
      color: '#ff3b30',
      burst: true,
      life: 130,
      screen: true,
      rise: 0,
      rot: -0.08,
      burstCol: '#f97316',
    });
    this.stage.cheer(1);
    this.stage.scare(def.x, true);
  }
  endRoundWith(winner) {
    this.smashMark = null;
    this.phase = 'roundEnd';
    this.phaseT = 0;
    this.winner = winner;
    if (winner) {
      winner.wins++;
      winner.noGrav = false;
      winner.inv = 0;
      if (winner.state !== 'ko') {
        winner.set('win');
        winner.say(winner.ch.lines.win, 150);
      }
      winner.score += Math.round(winner.hp * 5);
    }
    this.projectiles = [];
    this.props = [];
  }

  update() {
    if (
      this.demo &&
      (Input.mouse.click ||
        ['confirm', 'pause', 'back', 'up', 'down', 'left', 'right', 'special', 'ult'].some((a) =>
          Input.pressed(a),
        ))
    )
      return goHome();
    if (this.mode === 'lan') return; // il ciclo di rete fa avanzare i soli frame dell’arbitro
    if (!this.demo) {
      if (this.paused) {
        pauseMenu(this);
        return;
      }
      if (Input.pressed('pause')) {
        this.paused = true;
        this.pauseSel = 0;
        return;
      }
      this.f1.ctrl.poll(Input.sample());
      if (this.mode === 'local') this.f2.ctrl.poll(Input.sample(1));
    }
    this.advance();
    if (this.over) goHome();
  }
  advance() {
    if (this.mode !== 'lan') this.recorded = [0, 0];
    this.time++;
    this.stage.reactions?.update(this);
    // effetti in tempo reale (continuano durante hit-stop)
    this.trauma = Math.max(0, this.trauma - 1.5 / 60);
    this.screenFlash = Math.max(0, this.screenFlash - 0.05);
    this.fx.updateTexts();
    const camT = { x: W / 2, y: H / 2, z: 1 };
    if (this.cine) {
      camT.x = this.cine.f.x;
      camT.y = this.cine.f.y - 120;
      camT.z = 1.15;
    } else if (this.phase === 'ko' && this.loser) {
      camT.x = this.loser.x;
      camT.y = this.loser.y - 120;
      camT.z = 1.18;
    }
    this.cam.x += (camT.x - this.cam.x) * 0.08;
    this.cam.y += (camT.y - this.cam.y) * 0.08;
    this.cam.z += (camT.z - this.cam.z) * 0.08;

    if (this.cine) {
      this.cine.t++;
      if (this.cine.t >= this.cine.dur) {
        const f = this.cine.f;
        this.cine = null;
        f.beginUlt(this.opponentOf(f));
      }
      return;
    }
    if (this.hitstop > 0) {
      this.hitstop--;
      return;
    }
    if (this.slow > 0) {
      this.slow--;
      this.slowAcc += 0.35;
      if (this.slowAcc < 1) return;
      this.slowAcc -= 1;
    }
    this.sim();
  }
  sim() {
    const f1 = this.f1,
      f2 = this.f2;
    this.phaseT++;
    this.stage.update();
    switch (this.phase) {
      case 'intro': {
        const L = this.introLen;
        const fin = f1.wins === this.target - 1 && f2.wins === this.target - 1;
        if (this.phaseT === L - 87) {
          this.fx.text(fin ? 'ROUND FINALE' : 'ROUND ' + this.round, W / 2, H / 2 - 80, {
            size: 110,
            color: '#f97316',
            life: 35,
            screen: true,
            rise: 0,
            rot: -0.05,
          });
          Snd.sfx('bell');
          Snd.say(
            fin
              ? 'Round finale!'
              : 'Round ' +
                  (['uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove'][
                    this.round - 1
                  ] ?? this.round),
          );
        }
        if (this.phaseT === L - 53)
          this.fx.text('PRONTI?', 640, 280, {
            size: 90,
            color: '#fff',
            screen: true,
            life: 30,
            rise: 0,
          });
        if (this.phaseT === L - 24) {
          this.fx.text('SBERLA!', W / 2, H / 2 - 80, {
            size: 150,
            color: '#f97316',
            burst: true,
            life: 46,
            screen: true,
            rise: 0,
            rot: 0.06,
          });
          Snd.say('Sberla!');
          this.stage.cheer(0.6);
        }
        if (this.phaseT >= L) {
          this.phase = 'fight';
          this.phaseT = 0;
          for (const a of [this.f1, this.f2]) if (a.ctrl.clear) a.ctrl.clear();
        }
        break;
      }
      case 'fight':
        if (++this.timerF % 60 === 0) {
          this.timer--;
          if (this.timer <= 10 && this.timer > 0) Snd.sfx('tick');
          if (this.timer <= 0) {
            this.timed = true;
            this.phase = 'timeup';
            this.phaseT = 0;
            this.fx.text('TEMPO SCADUTO!', W / 2, H / 2 - 80, {
              size: 100,
              color: '#f97316',
              burst: true,
              life: 90,
              screen: true,
              rise: 0,
            });
            Snd.say('Tempo scaduto!');
          }
        }
        break;
      case 'timeup':
        if (this.phaseT === 100) {
          // Il punteggio dei round precedenti non decide il pareggio.
          const diff =
            f1.hp - f2.hp || f1.score - this.startScores[0] - (f2.score - this.startScores[1]);
          const w = (diff ? diff > 0 : this.random() < 0.5) ? f1 : f2;
          if (!diff)
            this.fx.text('TESTA O CROCE!', W / 2, 360, {
              size: 56,
              screen: true,
              color: '#ff8a28',
              life: 80,
              rise: 0,
            });
          for (const f of [f1, f2]) {
            if (['attack', 'ult', 'ultPrep', 'taunt', 'block', 'blockstun', 'walk'].includes(f.state))
              f.toNeutral();
            f.noGrav = false;
          }
          this.endRoundWith(w);
        }
        break;
      case 'ko':
        if (!this.winner) {
          if (this.phaseT > 98) this.endRoundWith(null);
          break;
        }
        if (
          this.phaseT > 96 &&
          this.winner.grounded &&
          this.winner.state !== 'ult' &&
          this.winner.state !== 'attack'
        )
          this.endRoundWith(this.winner);
        else if (this.phaseT > 320) {
          this.winner.noGrav = false;
          this.winner.grounded = true;
          this.winner.y = GROUND;
          this.endRoundWith(this.winner);
        }
        break;
      case 'roundEnd':
        if (this.phaseT === 30) {
          const w = this.winner;
          this.fx.text(w ? w.ch.short + ' VINCE!' : 'PAREGGIO!', W / 2, 200, {
            size: 70,
            color: '#ffffff',
            life: 92,
            screen: true,
            rise: 0,
            rot: -0.03,
          });
          if (!this.demo && (!w || this.voceFinale !== w))
            Snd.say(w ? w.ch.name + ' vince!' : 'Pareggio!');
        }
        if (this.phaseT > 123) {
          if (f1.wins >= this.target || f2.wins >= this.target) {
            this.phase = 'over';
            if (this.demo) this.over = true;
            else App.set(new ResultScene(this));
          } else {
            this.round++;
            this.startRound();
          }
        }
        break;
    }
    this.contacts = [];
    // Iniziativa riproducibile anche nei replay. Si inverte a ogni round.
    if ((this.initialSeed ^ (this.initialSeed >>> 16) ^ this.round) & 1) {
      f2.update(f1);
      f1.update(f2);
    } else {
      f1.update(f2);
      f2.update(f1);
    }
    for (const args of this.contacts) this.resolveHit(...args);
    this.contacts = null;
    this.props = this.props.filter((p) => {
      if (++p.t <= p.life) return true;
      p.onExpire?.();
      return false;
    });
    for (const f of [f1, f2])
      if (['idle', 'walk', 'block'].includes(f.state)) f.faceOpp(this.opponentOf(f));
    this.pushApart();
    for (const p of this.projectiles) {
      p.t++;
      PROJ[p.type].update(p, this);
    }
    for (let i = 0; i < this.projectiles.length; i++)
      for (let j = i + 1; j < this.projectiles.length; j++) {
        const a = this.projectiles[i],
          b = this.projectiles[j];
        if (a.dead || b.dead || a.owner === b.owner || !a.clash || !b.clash || !a.harmful || !b.harmful)
          continue;
        if (overlap(a.box(), b.box())) {
          const x = (a.x + b.x) / 2,
            y = (a.y + b.y) / 2;
          a.kill();
          b.kill();
          this.fx.ring(x, y, '#fff', 10, 70, 14);
          this.fx.spark(x, y, '#f97316', 14, 10);
          this.fx.text('TOMP!', x, y - 40, { size: 44, color: '#ffffff', life: 30 });
          Snd.sfx('heavy');
          this.shake(0.3);
        }
      }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
    for (const f of [f1, f2]) f.x = clamp(f.x, 60, 1220);
    this.fx.update();
  }
  pushApart() {
    const a = this.f1,
      b = this.f2;
    if (
      a.state === 'down' ||
      b.state === 'down' ||
      a.state === 'ko' ||
      b.state === 'ko' ||
      a.noGrav ||
      b.noGrav
    )
      return;
    const minD = ((a.w + b.w) / 2) * 0.8,
      dx = b.x - a.x;
    if (Math.abs(dx) < minD && Math.abs(a.y - b.y) < Math.min(a.hurtH, b.hurtH) * 0.8) {
      const push = (minD - Math.abs(dx)) / 2,
        s = dx >= 0 ? 1 : -1;
      a.x -= push * s;
      b.x += push * s;
      for (const f of [a, b]) {
        const half = 40;
        f.x = clamp(f.x, 20 + half, W - 20 - half);
      }
      if (Math.abs(b.x - a.x) < minD - 1) {
        if (a.x <= 61 || a.x >= W - 61) b.x = a.x + s * minD;
        else a.x = b.x - s * minD;
      }
    }
  }
  // ---------------- disegno ----------------
  draw(ctx) {
    ctx.save();
    const tr = this.trauma * this.trauma * (reduced ? 0 : Movimento.shake / 100),
      tm = this.time;
    const sx = tr * 16 * (Math.sin(tm * 1.7) + Math.sin(tm * 3.1) * 0.5),
      sy = tr * 12 * (Math.sin(tm * 2.3) + Math.sin(tm * 2.9) * 0.5);
    const actors = [this.f1, this.f2].map((f) =>
      Inquadratura.attore(f.ch, f.x, f.y, f.sc, f.state, f.bubble),
    );
    const view = Inquadratura.camera(actors, 134, sx, sy, this.cam);
    this.stage.drawBack(ctx, this);
    view.apply(ctx);
    for (const p of this.props) if (['under', 'back'].includes(p.layer)) p.paint(ctx);
    if (this.smashMark) {
      const k = 0.5 + 0.5 * Math.sin(this.time * 0.5);
      ctx.save();
      ctx.translate(this.smashMark.x, GROUND + 4);
      ctx.scale(1, 0.25);
      circ(ctx, 0, 0, 120);
      ctx.fillStyle = `rgba(0,0,0,0.35)`;
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = `rgba(255,60,40,${0.5 + k * 0.5})`;
      ctx.stroke();
      ctx.restore();
      comicText(ctx, '!', this.smashMark.x, 220, 100, '#ff3b30');
    }
    for (const f of [this.f1, this.f2]) {
      const h = Math.max(0, GROUND - f.y),
        s = Math.max(0.3, 1 - h / 400);
      ctx.save();
      ctx.translate(f.x, GROUND + 2);
      ctx.scale(1, 0.22);
      circ(ctx, 0, 0, f.w * 0.75 * s);
      ctx.fillStyle = `rgba(0,0,0,${0.35 * s})`;
      ctx.fill();
      ctx.restore();
    }
    const order = [this.f1, this.f2].sort(
      (a, b) =>
        (a.state === 'attack' || a.state === 'ult' ? 1 : 0) -
        (b.state === 'attack' || b.state === 'ult' ? 1 : 0),
    );
    for (const f of order) {
      const call = this.props.find((p) => p.callTarget === f && p.t <= 38);
      if (call) {
        ctx.save();
        AltraCall.pull(ctx, f.x, f.y, call.t, call.portal);
      }
      if (
        f.state !== 'ult' ||
        f.ch.id !== 'salsa' ||
        !f.action ||
        (f.action.u.x >= 60 && f.action.u.x <= W - 60)
      )
        drawFighterWorld(ctx, f, this);
      if (f.state === 'attack' && f.moveName === 'special' && f.action && f.st) f.action.draw(ctx);
      if (call) ctx.restore();
      drawStatus(ctx, f, this);
    }
    for (const p of this.props) if (['front', 'screen'].includes(p.layer)) p.paint(ctx);
    for (const p of this.projectiles) PROJ[p.type].draw(p, ctx, this);
    this.stage.reactions.particles(ctx, this);
    this.fx.draw(ctx);
    this.fx.drawTexts(ctx, false);
    this.stage.drawFront(ctx);
    ctx.restore();

    if (!reduced && !Movimento.noFlash && this.screenFlash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.screenFlash * 0.7})`;
      ctx.fillRect(0, 0, W, H);
    }
    drawHUD(ctx, this);
    this.stage.reactions.overlay(ctx, this);
    if (this.cine) this.drawCine(ctx);
    else {
      this.fx.drawTexts(ctx, true);
      drawFightBubbles(ctx, this, view.vista);
    }
    if (this.paused) drawPause(ctx, this);
  }
  drawCine(ctx) {
    const c = this.cine,
      f = c.f,
      t = c.t,
      k = Math.min(1, t / 10),
      out = t > c.dur - 12 ? (c.dur - t) / 12 : 1;
    const left = f.side === 0;
    ctx.save();
    ctx.globalAlpha = out;
    ctx.fillStyle = `rgba(10,5,25,${0.55 * k})`;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.12);
    const bh = 250 * easeOutBack(Math.min(1, t / 12));
    ctx.fillStyle = '#181818';
    ctx.fillRect(-W, -bh / 2, W * 2, bh);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 24; i++) {
      const y = -bh / 2 + ((i * 37) % bh),
        x = ((i * 211 + t * 40 * (left ? 1 : -1)) % (W * 2)) - W;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 160, y);
      ctx.stroke();
    }
    ctx.lineWidth = 8;
    ctx.strokeStyle = OUT;
    ctx.strokeRect(-W, -bh / 2, W * 2, bh);
    ctx.restore();
    const slide = reduced ? 0 : (1 - easeOutBack(Math.min(1, t / 14))) * 500;
    const hx = left ? 330 - slide : W - 330 + slide;
    drawPortraitHead(ctx, f.ch, hx, H / 2 - 10, 2.6, !left, 'ult', this.time);
    const tx = left ? 820 + slide : W - 820 - slide;
    comicText(ctx, 'ULTIMATE!', tx, H / 2 - 70, 54, '#ffffff', { extrude: OUT });
    const title = f.raptor ? 'CONSEGNA VELOCIRAPTOR' : f.ch.ultName;
    ctx.font = '64px ' + FONT;
    const nameSize = Math.min(64, (64 * 750) / ctx.measureText(title).width);
    comicText(ctx, title, tx, H / 2 + 10, nameSize, '#f97316', { extrude: OUT });
    comicText(ctx, f.ch.name, tx, 442, 32, '#fff');
    drawBubble(ctx, {
      x: left ? 335 : 945,
      y: 627,
      bubble: { text: f.bubble?.text || voceSuper(f.ch, this.opponentOf(f).ch, f.raptor), t },
    });
    ctx.restore();
  }
}
