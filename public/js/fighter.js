'use strict';
// =============================================================
//  LOTTATORI: stati, mosse, combo, speciali, ultimate e IA.
// =============================================================
const GRAV = 0.8;
const NOIN = {
  left: false,
  right: false,
  block: false,
  up: false,
  punch: false,
  kick: false,
  special: false,
  ult: false,
  taunt: false,
};
const POW = {
  light: { stop: 5, shake: 0.22, sfx: 'punch', word: 0.4 },
  medium: { stop: 8, shake: 0.36, sfx: 'kick', word: 0.75 },
  heavy: { stop: 12, shake: 0.62, sfx: 'heavy', word: 1 },
  ult: { stop: 4, shake: 0.3, sfx: 'punch', word: 0.35 },
};
const ultMove = (dmg, o = {}) =>
  Object.assign({ dmg, kb: 3, stun: 30, pow: 'ult', unblockable: true, isUlt: true }, o);

function basePose() {
  return {
    y: 0,
    lean: 0,
    fa: [0.6, 2.0],
    ba: [0.3, 2.1],
    fl: [0.32, -0.35],
    bl: [-0.28, -0.2],
    tilt: 0,
    sx: 1,
    sy: 1,
  };
}
function lerpPose(a, b, k) {
  const r = {};
  for (const key in b) {
    const v = b[key],
      u = a[key];
    if (Array.isArray(v)) r[key] = [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k];
    else r[key] = u + (v - u) * k;
  }
  return r;
}
function applyPose(P, part) {
  for (const k in part) P[k] = Array.isArray(part[k]) ? part[k].slice() : part[k];
}

// Pose per le animazioni d'attacco: w = caricamento, a = colpo attivo.
const ANIMS = {
  punch: {
    w: { fa: [0.2, 2.5], ba: [0.4, 1.9], lean: -0.05 },
    a: { fa: [1.57, 0.02], ba: [-0.2, 1.6], lean: 0.22, fl: [0.55, -0.25], bl: [-0.5, 0] },
  },
  kick: {
    w: { fl: [1.0, -1.9], fa: [0.9, 1.6], ba: [0.5, 1.8], lean: -0.1 },
    a: { fl: [1.62, -0.02], bl: [-0.08, 0], fa: [1.3, 1.3], ba: [2.2, 0.6], lean: -0.38 },
  },
  airpunch: {
    w: { fa: [0.5, 2.3], fl: [1.0, -1.7], bl: [0.2, -1.3] },
    a: { fa: [1.05, 0.02], ba: [-0.4, 1.2], lean: 0.3, fl: [0.9, -1.6], bl: [0.1, -1.2] },
  },
  airkick: {
    w: { fl: [1.2, -2.0], bl: [0.2, -1.4] },
    a: { fl: [0.95, 0], bl: [-0.3, -1.7], fa: [1.8, 1.0], ba: [2.4, 0.5], lean: -0.25 },
  },
  throw: {
    w: { fa: [-1.3, 0.9], ba: [1.0, 1.2], lean: -0.2 },
    a: { fa: [1.75, 0.05], ba: [-0.3, 1.2], lean: 0.28, fl: [0.6, -0.2], bl: [-0.5, 0] },
  },
  raise: {
    w: { fa: [3.05, 0.05], ba: [0.4, 1.8], lean: -0.12, y: -4 },
    a: { fa: [2.0, 0.1], ba: [0.4, 1.8], lean: 0.2 },
  },
  blast: {
    w: { fa: [1.4, 0.6], ba: [0.5, 1.9], lean: 0 },
    a: { fa: [1.6, -0.05], ba: [1.2, 0.5], lean: -0.15 },
  },
  smash: {
    w: { fa: [3.0, 0.3], ba: [2.9, 0.3], lean: -0.25, y: -6 },
    a: { fa: [0.35, 0.0], ba: [0.25, 0.0], lean: 0.55, fl: [0.7, -0.6], bl: [-0.7, -0.2] },
  },
  dash: {
    w: { fa: [0.3, 2.4], lean: 0.2, fl: [0.5, -0.8] },
    a: { fa: [1.6, 0], ba: [-0.6, 0.8], lean: 0.55, fl: [1.0, -0.5], bl: [-1.0, -0.3] },
  },
  bow: {
    w: { fa: [1.57, 0], ba: [1.2, 1.6], lean: -0.05 },
    a: { fa: [1.57, 0], ba: [0.5, -0.4], lean: 0.05 },
  },
  bowUp: {
    w: { fa: [2.6, 0.2], ba: [2.2, 0.8], lean: -0.25 },
    a: { fa: [2.9, 0.05], ba: [1.6, 0.4], lean: -0.3 },
  },
  beam: {
    w: { fa: [-0.6, 0.6], ba: [-0.8, 0.6], lean: -0.35, sx: 1.06 },
    a: { fa: [-0.7, 0.4], ba: [-0.9, 0.4], lean: -0.45, fl: [0.6, -0.3], bl: [-0.6, -0.1] },
  },
};

// Mosse speciali (tasto L).
const SPECIALS = {},
  ULTS = {};
function buildMoves(ch) {
  const L = ch.look,
    legs = L.thigh + L.shin,
    sh = legs + L.torsoH - 12,
    // La caricatura non deve decidere la priorità a parità di distanza.
    offset = L.torsoW * 0.15,
    reach = Math.min(73, Math.max(72, L.upper + L.fore + L.fist + offset)) - offset;
  const m = {
    punch: {
      s: 4,
      a: 3,
      r: 9,
      dmg: 40,
      kb: 4,
      stun: 16,
      pow: 'light',
      anim: 'punch',
      box: { x: offset, y: -sh - 24, w: reach, h: 42 },
      chain: ['punch', 'kick', 'special'],
    },
    kick: {
      s: 7,
      a: 4,
      r: 13,
      dmg: 58,
      kb: 7,
      stun: 20,
      pow: 'medium',
      anim: 'kick',
      box: { x: offset, y: -legs - 18, w: legs + L.foot + 8, h: 44 },
      chain: ['special'],
    },
    airPunch: {
      s: 4,
      a: 7,
      r: 8,
      dmg: 42,
      kb: 4,
      stun: 18,
      pow: 'light',
      anim: 'airpunch',
      box: { x: 6, y: -sh - 12, w: reach, h: 60 },
      air: true,
    },
    airKick: {
      s: 5,
      a: 9,
      r: 10,
      dmg: 55,
      kb: 6,
      stun: 20,
      pow: 'medium',
      anim: 'airkick',
      box: { x: 6, y: -legs - 8, w: legs + L.foot, h: 60 },
      air: true,
    },
  };
  const p = ch.stats.forza,
    id = ch.id;
  m.punch.dmg =
    28 +
    p * 5 +
    ({ schmid: 6, licitra: 7, milanovski: 10, cassano: 4, cianciosi: -7, miotto: -2 }[id] || 0);
  m.kick.dmg = 40 + p * 6 + (id === 'mutinelli' ? 8 : id === 'milanovski' ? 5 : 0);
  m.airPunch.dmg = 32 + p * 4;
  m.airKick.dmg = 42 + p * 5 + (id === 'mutinelli' ? 12 : 0);
  for (const a of Object.values(m)) {
    if (id === 'salsa') a.dmg = Math.round(a.dmg * 1.15);
    // Il pugno deve lasciare una finestra di parata anche contro il muro.
    if (id === 'milanovski' && a !== m.punch) a.r -= 2;
  }
  m.special = Object.assign({}, SPECIALS[ch.special]);
  return m;
}

// =============================================================
class Fighter {
  constructor(ch, side, ctrl, g) {
    this.ch = ch;
    this.side = side;
    this.ctrl = ctrl;
    this.g = g;
    this.L = ch.look;
    this.sc = (ch.scale || 1) * 1.31;
    this.moves = buildMoves(ch);
    this.hurtH =
      (this.L.thigh + this.L.shin + this.L.torsoH + this.L.headR * 1.6 - (this.L.neck || 0)) * this.sc;
    this.w = ch.hurtW * this.sc;
    const pb = this.moves.punch.box;
    this.reachP = (pb.x + pb.w) * this.sc;
    this.meter = 0;
    this.score = 0;
    this.wins = 0;
    this.stats = { blocks: 0, maxCombo: 0, ults: 0, dmg: 0 };
    this.resetRound();
  }
  resetRound() {
    this.raptor = false;
    this.x = this.side === 0 ? 370 : 910;
    this.y = GROUND;
    this.vx = 0;
    this.vy = 0;
    this.grounded = true;
    this.facing = this.side === 0 ? 1 : -1;
    this.dizzyCD = 0;
    this.action = null;
    this.stamp = 0;
    this.hp = 1000;
    this.hpRed = 1000;
    this.redDelay = 0;
    this.state = 'idle';
    this.st = 0;
    this.move = null;
    this.moveName = '';
    this.hasHit = false;
    this.lastHitT = -99;
    this.stun = 0;
    this.inv = 0;
    this.combo = 0;
    this.comboShow = 0;
    this.comboDisp = 0;
    this.chain = 0;
    this.cool = 0;
    this.flash = 0;
    this.buf = {};
    this.pose = basePose();
    this.expr = 'normal';
    this.bubble = null;
    this.shieldOut = false;
    this.ghosts = [];
    this.noGrav = false;
    this.ultT = 0;
    this.atkId = 0;
    this.airAtk = false;
    this.blockHeld = false;
    this.juggle = 0;
    this.glow = 0;
    this.electric = 0;
    this.walkPh = 0;
    this.koBounced = false;
    this.uAnim = null;
    this.uPh = 'w';
  }
  want(k) {
    return this.buf[k] > 0;
  }
  use(k) {
    this.buf[k] = 0;
  }
  set(s) {
    this.state = s;
    this.st = 0;
  }
  faceOpp(o) {
    if (Math.abs(o.x - this.x) > 4) this.facing = o.x > this.x ? 1 : -1;
  }
  toNeutral() {
    this.state = this.grounded ? 'idle' : 'jump';
    this.st = 0;
    this.move = null;
    this.chain = 0;
    this.noGrav = false;
  }
  say(text, life = 130) {
    this.bubble = { text, t: 0, life };
  }
  ghostNow() {
    this.ghosts.push({
      x: this.x,
      y: this.y,
      facing: this.facing,
      pose: JSON.parse(JSON.stringify(this.pose)),
      life: 14,
      air: !this.grounded,
    });
  }
  hurtbox() {
    return { x: this.x - this.w / 2, y: this.y - this.hurtH, w: this.w, h: this.hurtH };
  }
  worldBox(bx) {
    const s = this.sc,
      w = bx.w * s;
    return {
      x: this.facing > 0 ? this.x + bx.x * s : this.x - bx.x * s - w,
      y: this.y + bx.y * s,
      w,
      h: bx.h * s,
    };
  }

  hittable(m) {
    if (this.inv > 0) return false;
    const s = this.state;
    if (s === 'ko' || s === 'getup' || s === 'ult' || s === 'ultPrep') return false;
    if (s === 'down' && !(m && m.isUlt)) return false;
    if (s === 'launch' && this.juggle >= 3 && !(m && m.isUlt)) return false;
    return true;
  }
  canBlock(srcX) {
    if (!this.grounded) return false;
    const dx = srcX - this.x;
    if (Math.abs(dx) > 4 && Math.sign(dx) !== this.facing) return false;
    return (
      this.state === 'block' ||
      this.state === 'blockstun' ||
      ((this.state === 'idle' || this.state === 'walk') && this.blockHeld)
    );
  }
  gainMeter(v) {
    const before = this.meter;
    this.meter = Math.min(100, this.meter + v);
    if (before < 100 && this.meter >= 100) {
      Snd.sfx('ultReady');
      this.g.fx.text('ULTIMATE PRONTA!', this.x, this.y - this.hurtH - 60, {
        size: 30,
        color: '#ffe14a',
        life: 60,
        rise: 0.4,
      });
    }
  }

  // ---------------------------------------------------------
  update(opp) {
    const g = this.g;
    this.st++;
    if (this.flash > 0) this.flash--;
    if (this.cool > 0) this.cool--;
    if (this.inv > 0 && this.state !== 'ult' && this.state !== 'ultPrep') this.inv--;
    if (this.comboShow > 0) this.comboShow--;
    if (this.glow > 0) this.glow--;
    if (this.electric > 0) this.electric--;
    if (this.bubble && ++this.bubble.t > this.bubble.life) this.bubble = null;
    if (this.redDelay > 0) this.redDelay--;
    else if (this.hpRed > this.hp) this.hpRed = Math.max(this.hp, this.hpRed - 6);
    for (const gh of this.ghosts) gh.life--;
    this.ghosts = this.ghosts.filter((gh) => gh.life > 0);

    const c = g.phase === 'fight' ? this.ctrl.get(this, opp, g) : NOIN;
    if (g.recorded) g.recorded[this.side] = Input.keys.reduce((n, k, i) => (c[k] ? n | (1 << i) : n), 0);
    this.blockHeld =
      c.block ||
      (!(this.ctrl instanceof AICtrl) && g.autoBlock && (this.facing === 1 ? c.left : c.right));
    if (this.dizzyCD > 0) this.dizzyCD--;
    if (this.stamp > 0) this.stamp--;
    for (const k of ['up', 'punch', 'kick', 'special', 'ult', 'taunt']) {
      if (c[k]) this.buf[k] = 8;
      else if (this.buf[k] > 0) this.buf[k]--;
    }
    this.expr = 'normal';

    switch (this.state) {
      case 'idle':
      case 'walk':
        this.neutral(c, opp);
        break;
      case 'block':
        this.faceOpp(opp);
        if (this.ch.id === 'salsa' && this.tryUlt(c, opp)) break;
        this.vx *= 0.5;
        this.expr = 'block';
        if (!c.block) this.toNeutral();
        break;
      case 'blockstun':
        this.expr = 'block';
        if (--this.stun <= 0) {
          this.state = c.block ? 'block' : 'idle';
          this.st = 0;
        }
        break;
      case 'jump':
        this.air(c);
        break;
      case 'attack':
        this.attacking(opp);
        break;
      case 'sleep':
      case 'stun':
        this.expr = this.state === 'sleep' ? 'win' : 'hurt';
        this.vx *= 0.8;
        if (--this.stun <= 0) this.toNeutral();
        break;
      case 'hurt':
        this.expr = 'hurt';
        if (--this.stun <= 0) this.toNeutral();
        break;
      case 'launch':
        this.expr = 'hurt';
        break;
      case 'down':
        this.expr = 'hurt';
        if (this.st > 38) this.set('getup');
        break;
      case 'getup':
        if (this.st > 16) {
          this.inv = 16;
          this.toNeutral();
        }
        break;
      case 'land':
        if (this.st > 4) this.toNeutral();
        break;
      case 'taunt':
        this.expr = 'win';
        if (this.st === 1) {
          Snd.sfx('taunt');
          this.say(this.ch.lines.taunt, 110);
          Snd.say(this.ch.lines.taunt, { actor: this.ch });
        }
        if (this.st > 62) {
          this.gainMeter(7);
          this.score += 100;
          this.toNeutral();
        }
        break;
      case 'ultPrep':
        this.expr = 'ult';
        break;
      case 'ult':
        this.expr = 'ult';
        this.ultT++;
        if (ULTS[this.ch.ult].update(this, opp, g, this.ultT)) this.endUlt();
        break;
      case 'ko':
        this.expr = 'ko';
        break;
      case 'win':
        this.expr = 'win';
        if (this.grounded && this.st % 44 === 20) {
          this.vy = -7;
          this.grounded = false;
        }
        break;
    }
    this.physics();
    if (this.combo > 0 && !['hurt', 'launch', 'down'].includes(opp.state)) this.combo = 0;

    const tp = this.targetPose();
    this.pose = lerpPose(this.pose, tp.P, tp.snap ? 1 : 0.38);
  }

  tryUlt(c, opp) {
    if (
      this.want('ult') &&
      this.meter >= 100 &&
      !this.g.cine &&
      opp.state !== 'ult' &&
      opp.state !== 'ultPrep'
    ) {
      this.use('ult');
      this.raptor = this.ch.id === 'salsa' && !c.block;
      this.startUlt(opp);
      return true;
    }
    return false;
  }
  neutral(c, opp) {
    this.faceOpp(opp);
    if (this.tryUlt(c, opp)) return;
    const sp = this.moves.special;
    if (this.want('special') && this.cool <= 0 && (!sp.canUse || sp.canUse(this))) {
      this.use('special');
      return this.startAttack('special');
    }
    if (this.want('kick')) {
      this.use('kick');
      return this.startAttack('kick');
    }
    if (this.want('punch')) {
      this.use('punch');
      return this.startAttack('punch');
    }
    if (this.want('taunt')) {
      this.use('taunt');
      this.vx = 0;
      return this.set('taunt');
    }
    if (this.want('up')) {
      this.use('up');
      const dir = (c.right ? 1 : 0) - (c.left ? 1 : 0);
      this.vy = -this.ch.jumpV;
      this.vx = dir * this.ch.speed * 0.95;
      this.grounded = false;
      this.airAtk = false;
      this.set('jump');
      Snd.sfx('jump');
      this.g.fx.dust(this.x, GROUND, 4);
      return;
    }
    if (c.block) {
      this.set('block');
      this.vx = 0;
      return;
    }
    const dir = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    if (dir) {
      this.vx = dir * this.ch.speed * (dir === this.facing ? 1 : 0.75);
      this.walkPh += this.vx * this.facing * 0.055;
      if (this.state !== 'walk') {
        this.state = 'walk';
        this.st = 0;
      }
    } else {
      this.vx *= 0.6;
      if (this.state !== 'idle') {
        this.state = 'idle';
        this.st = 0;
      }
    }
  }
  air(c) {
    const dir = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    this.vx = clamp(this.vx + dir * 0.35, -this.ch.speed, this.ch.speed);
    if (!this.airAtk) {
      if (this.want('kick')) {
        this.use('kick');
        this.airAtk = true;
        return this.startAttack('airKick');
      }
      if (this.want('punch')) {
        this.use('punch');
        this.airAtk = true;
        return this.startAttack('airPunch');
      }
    }
  }
  startAttack(name) {
    const m = this.moves[name];
    this.move = m;
    this.moveName = name;
    this.hasHit = false;
    this.lastHitT = -99;
    this.atkId++;
    this.state = 'attack';
    this.st = 0;
    if (name === 'special') this.cool = m.cool || 40;
    if (!m.air && this.grounded) this.vx = 0;
    Snd.sfx('whoosh');
  }
  attacking(opp) {
    const m = this.move,
      t = this.st;
    this.expr = t >= m.s - 2 && t < m.s + m.a + 6 ? 'attack' : 'normal';
    if (m.onFrame) m.onFrame(this, opp, this.g, t);
    if (this.grounded && !m.keepVel) this.vx *= 0.75;
    if (m.box && t >= m.s && t < m.s + m.a) {
      const canHit = !this.hasHit || (m.multi && t - this.lastHitT >= m.multi);
      if (canHit && this.tryHit(opp, m)) this.lastHitT = t;
    }
    if (this.hasHit && t >= m.s + 1 && m.chain) {
      for (const nx of m.chain) {
        if (!this.want(nx)) continue;
        if (nx === 'punch' && (this.moveName !== 'punch' || this.chain >= 1)) continue;
        if (nx === 'special') {
          const sp = this.moves.special;
          if (this.cool > 0 || (sp.canUse && !sp.canUse(this))) continue;
        }
        this.use(nx);
        this.chain++;
        this.startAttack(nx);
        return;
      }
    }
    if (t >= m.s + m.a + m.r) this.toNeutral();
  }
  tryHit(opp, m) {
    if (!opp.hittable(m)) return false;
    const b = this.worldBox(m.box);
    if (!overlap(b, opp.hurtbox())) return false;
    this.hasHit = true;
    this.g.contacts.push([this, opp, m, b, this]);
    return true;
  }
  takeHit(m, dmg, dirX) {
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = 6;
    this.redDelay = 30;
    this.move = null;
    this.chain = 0;
    if (this.hp <= 0) {
      this.set('ko');
      this.vx = dirX * 9;
      this.vy = -14;
      this.grounded = false;
      this.koBounced = false;
      this.noGrav = false;
      return;
    }
    if (this.state === 'down' && m.isUlt) {
      this.st = 0;
      return;
    }
    if (m.launch || !this.grounded) {
      this.set('launch');
      this.vx = dirX * (m.kb * 0.9 + 2);
      this.vy = -(m.launch || 8);
      this.grounded = false;
      this.juggle++;
      this.noGrav = false;
    } else {
      this.set('hurt');
      this.stun = m.stun;
      this.vx = this.ch.id === 'salsa' && m.pow === 'light' ? 0 : dirX * m.kb;
    }
  }
  blockHit(m, dirX) {
    this.set('blockstun');
    this.stun = Math.round(m.stun * 0.6);
    this.vx = dirX * m.kb * 0.9;
  }
  startUlt(opp) {
    if (!this.grounded) return;
    this.meter = 0;
    this.stats.ults++;
    this.vx = 0;
    this.inv = 999;
    this.set('ultPrep');
    this.g.startCine(this);
  }
  beginUlt(opp) {
    this.set('ult');
    this.ultT = 0;
    this.uPh = 'w';
    ULTS[this.ch.ult].start(this, opp, this.g);
  }
  endUlt() {
    this.inv = 12;
    this.noGrav = false;
    this.uAnim = null;
    this.toNeutral();
  }

  physics() {
    if (this.noGrav) {
      this.x += this.vx;
      this.y += this.vy;
    } else {
      this.x += this.vx;
      if (!this.grounded) {
        this.vy += GRAV;
        this.y += this.vy;
        if (this.y >= GROUND) {
          this.y = GROUND;
          this.vy = 0;
          this.grounded = true;
          this.onLand();
        }
      } else if (!['walk', 'idle', 'attack'].includes(this.state)) this.vx *= 0.85;
    }
    const half = 40;
    if ((this.x < 60 || this.x > 1220) && Math.abs(this.vx) > 1) this.g.stage.bubbles = 40;
    if (this.x < 20 + half) {
      this.x = 20 + half;
      if (this.state === 'launch' || this.state === 'ko') this.vx = Math.abs(this.vx) * 0.4;
    }
    if (this.x > W - 20 - half) {
      this.x = W - 20 - half;
      if (this.state === 'launch' || this.state === 'ko') this.vx = -Math.abs(this.vx) * 0.4;
    }
  }
  onLand() {
    const g = this.g;
    this.airAtk = false;
    if (this.state === 'launch') {
      this.set('down');
      this.vx *= 0.4;
      this.juggle = 0;
      g.fx.dust(this.x, GROUND, 10);
      Snd.sfx('land');
      g.shake(0.25);
      return;
    }
    if (this.state === 'ko') {
      if (!this.koBounced) {
        this.koBounced = true;
        this.vy = -6;
        this.grounded = false;
        g.fx.dust(this.x, GROUND, 14);
        g.shake(0.45);
        Snd.sfx('land');
      } else this.vx *= 0.3;
      return;
    }
    if ((this.state === 'attack' && this.move && this.move.air) || this.state === 'jump')
      this.set('land');
    g.fx.dust(this.x, GROUND, 5);
    Snd.sfx('land');
  }

  // ---------------------------------------------------------
  targetPose() {
    const P = basePose(),
      t = this.st,
      s = Math.sin,
      tm = this.g.time;
    let snap = false;
    switch (this.state) {
      case 'idle': {
        const b = s(tm * 0.1 + this.side * 2);
        P.y = b * 2;
        P.fa = [0.6 + b * 0.06, 2.0];
        P.ba = [0.3 + b * 0.06, 2.1];
        P.lean = 0.06;
        break;
      }
      case 'walk': {
        const p = this.walkPh;
        P.fl = [s(p) * 0.55, -Math.max(0, Math.cos(p)) * 0.9];
        P.bl = [-s(p) * 0.55, -Math.max(0, -Math.cos(p)) * 0.9];
        P.fa = [0.6 + s(p) * 0.15, 2.0];
        P.ba = [0.3 - s(p) * 0.15, 2.1];
        P.y = -Math.abs(s(p)) * 3;
        P.lean = 0.1;
        break;
      }
      case 'block':
      case 'blockstun':
        P.fa = [1.25, 1.5];
        P.ba = [1.05, 1.7];
        P.lean = this.state === 'blockstun' ? -0.25 : -0.12;
        P.fl = [0.55, -0.8];
        P.bl = [-0.35, -0.6];
        break;
      case 'jump':
        this.airPose(P);
        break;
      case 'land':
        P.sx = 1.14;
        P.sy = 0.86;
        P.fl = [0.6, -1.0];
        P.bl = [-0.5, -0.7];
        snap = t < 2;
        break;
      case 'stun':
      case 'sleep':
      case 'hurt':
        P.lean = -0.35;
        P.tilt = -0.3;
        P.fa = [-0.3, 0.7];
        P.ba = [-0.7, 0.5];
        P.fl = [0.45, -0.3];
        P.bl = [-0.25, -0.1];
        snap = t < 2;
        break;
      case 'launch':
        P.lean = -0.5;
        P.tilt = -0.4;
        P.fa = [2.6 + s(t * 0.5) * 0.4, 0.3];
        P.ba = [2.2 - s(t * 0.5) * 0.4, 0.4];
        P.fl = [0.8, -0.5];
        P.bl = [0.3, -0.9];
        break;
      case 'down':
      case 'ko':
        P.fa = [1.2, 0.4];
        P.ba = [2.0, 0.2];
        P.fl = [0.1, -0.1];
        P.bl = [0.25, -0.3];
        P.lean = 0;
        break;
      case 'getup':
        P.fl = [0.7, -1.4];
        P.bl = [-0.3, -0.8];
        P.fa = [0.4, 1.2];
        P.ba = [0.1, 1.0];
        P.lean = 0.3;
        break;
      case 'attack': {
        if (this.moveName === 'special' && this.action && t > 0) {
          snap = this.action.pose(t, P);
          break;
        }
        const m = this.move,
          A = ANIMS[m.anim];
        if (t < m.s) applyPose(P, A.w);
        else if (t < m.s + m.a + 3) {
          applyPose(P, A.a);
          snap = true;
        }
        if (m.air) {
          if (t >= m.s + m.a + 3) this.airPose(P);
          else {
            if (!A.a.fl) P.fl = [1.0, -1.7];
            if (!A.a.bl) P.bl = [0.15, -1.2];
          }
        }
        break;
      }
      case 'taunt': {
        const w = s(t * 0.4);
        P.fa = [2.7 + w * 0.35, 0.6];
        P.ba = [-0.6, 1.9];
        P.lean = -0.08;
        P.y = -Math.abs(w) * 4;
        P.tilt = w * 0.1;
        break;
      }
      case 'ultPrep':
        P.fa = [1.4, 2.4];
        P.ba = [1.2, 2.4];
        P.lean = -0.05;
        P.y = -2;
        P.sx = 1.06;
        P.sy = 1.06;
        break;
      case 'ult':
        if (this.action) snap = this.action.pose(this.ultT, P);
        else if (this.uAnim === 'air') this.airPose(P);
        else if (this.uAnim && ANIMS[this.uAnim]) {
          applyPose(P, this.uPh === 'a' ? ANIMS[this.uAnim].a : ANIMS[this.uAnim].w);
          snap = this.uPh === 'a';
        }
        break;
      case 'win':
        P.fa = [3.0, 0.1];
        P.ba = [-0.6, 1.9];
        P.lean = -0.05;
        if (!this.grounded) {
          P.fl = [0.7, -1.2];
          P.bl = [-0.2, -0.9];
        }
        break;
    }
    return { P, snap };
  }
  airPose(P) {
    const up = this.vy < 0;
    P.fl = [1.0, -1.7];
    P.bl = [0.15, -1.2];
    P.fa = [up ? 2.3 : 1.7, 0.5];
    P.ba = [up ? -0.6 : -0.9, 0.8];
    P.lean = up ? -0.05 : 0.1;
  }
}

const AI_LV = [
  {
    name: 'FACILE',
    react: 26,
    block: 0.15,
    dodge: 0.15,
    combo: 0.15,
    atk: 46,
    ult: 0.006,
    special: 0.006,
    taunt: 0.002,
  },
  {
    name: 'NORMALE',
    react: 15,
    block: 0.42,
    dodge: 0.45,
    combo: 0.55,
    atk: 24,
    ult: 0.02,
    special: 0.012,
    taunt: 0.001,
  },
  {
    name: 'DIFFICILE',
    react: 8,
    block: 0.72,
    dodge: 0.75,
    combo: 0.9,
    atk: 12,
    ult: 0.05,
    special: 0.018,
    taunt: 0.0005,
  },
];
class AICtrl {
  constructor(lv) {
    this.L = AI_LV[lv];
    this.hist = [];
    this.seenAtk = -1;
    this.seenProj = new Set();
    this.blockT = 0;
    this.atkCd = 30;
    this.mode = 'approach';
    this.modeT = 0;
    this.jumpCd = 0;
    this.dodgeT = 0;
    this.comboTried = -1;
  }
  get(me, opp, g) {
    const o = Object.assign({}, NOIN),
      L = this.L,
      id = me.ch.id;
    const rush = ['mutinelli', 'cianciosi'].includes(id),
      useSp = id !== 'cassano' || opp.meter > 25;
    if (opp.state === 'ult' && me.grounded && ['idle', 'walk'].includes(me.state)) {
      if (opp.ch.id === 'schmid') {
        o[me.x > 640 ? 'left' : 'right'] = true;
        return o;
      }
      if (
        ((opp.ch.id === 'salsa' && Math.abs(opp.x - me.x) < 400) ||
          (opp.ch.id === 'razzari' && opp.action.u.ph === 2 && opp.y > 100)) &&
        this.evadeAction !== opp.action
      ) {
        // Una decisione per super. Rilanciare il dado ogni frame rende la schivata quasi certa.
        this.evadeAction = opp.action;
        if (Math.random() < L.dodge) {
          o.up = true;
          return o;
        }
      }
    }
    this.hist.push({ atk: opp.atkId, active: opp.state === 'attack', x: opp.x });
    while (this.hist.length > L.react) this.hist.shift();
    const seen = this.hist[0];
    const dx = seen.x - me.x,
      dist = Math.abs(dx),
      toward = dx > 0 ? 'right' : 'left',
      away = dx > 0 ? 'left' : 'right';
    if (this.atkCd > 0) this.atkCd--;
    if (this.jumpCd > 0) this.jumpCd--;

    if (me.state === 'attack') {
      if (me.hasHit && this.comboTried !== me.atkId) {
        this.comboTried = me.atkId;
        if (Math.random() < L.combo + (rush ? -0.07 : 0) && me.move.chain) {
          const ch = me.move.chain.filter((n) => n !== 'special' || me.cool <= 0);
          const nx =
            me.moveName === 'punch' && me.chain < 1 && Math.random() < 0.5
              ? 'punch'
              : ch.find((n) => n !== 'punch') || ch[0];
          if (nx) o[nx] = true;
        }
      }
      return o;
    }
    if (!['idle', 'walk', 'block', 'blockstun', 'jump'].includes(me.state)) return o;

    if (this.blockT > 0) {
      this.blockT--;
      o.block = true;
      return o;
    }
    if (seen.active && seen.atk !== this.seenAtk && dist < 240 && me.grounded) {
      this.seenAtk = seen.atk;
      if (Math.random() < L.block + (id === 'salsa' ? 0.18 : 0)) {
        this.blockT = 24;
        o.block = true;
        return o;
      }
    }
    for (const p of g.projectiles) {
      if (p.owner === me || this.seenProj.has(p.id)) continue;
      const pd = p.x - me.x;
      const incoming =
        p.type === 'lightning'
          ? Math.abs(pd) < 100 && p.t < p.tele
          : p.harmful && Math.sign(-pd) === Math.sign(p.vx || 0) && Math.abs(pd) < 330;
      if (!incoming) continue;
      this.seenProj.add(p.id);
      if (Math.random() < L.dodge && me.grounded) {
        if (p.type === 'lightning') {
          this.dodgeDir = pd > 0 ? 'left' : 'right';
          this.dodgeT = 30;
        } else if (p.type === 'shock' || Math.random() < 0.5) {
          o.up = true;
          o[toward] = true;
        } else {
          this.blockT = 28;
          o.block = true;
        }
        return o;
      }
    }
    if (this.dodgeT > 0) {
      this.dodgeT--;
      o[this.dodgeDir] = true;
      return o;
    }
    if (me.state === 'jump') {
      if (dist < 150 && Math.random() < 0.15) o[Math.random() < 0.5 ? 'kick' : 'punch'] = true;
      return o;
    }
    if (me.meter >= 100 && Math.random() < L.ult && !['down', 'ko', 'getup'].includes(opp.state)) {
      o.ult = true;
      return o;
    }

    if (--this.modeT <= 0) {
      const r = Math.random();
      if (dist > 400)
        this.mode =
          me.ch.ranged && r < 0.3 ? 'zone' : r < 0.82 ? 'approach' : r < 0.92 ? 'jump' : 'wait';
      else if (dist > 150)
        this.mode =
          r < 0.6
            ? 'approach'
            : r < 0.8
              ? 'jump'
              : r < 0.9
                ? 'retreat'
                : me.ch.ranged
                  ? 'zone'
                  : 'approach';
      else this.mode = r < 0.75 ? 'approach' : r < 0.9 ? 'retreat' : 'jump';
      if (rush && dist > 160 && r < 0.71) this.mode = 'approach';
      if (id === 'milanovski' && r < 0.21) this.mode = 'jump';
      if (id === 'lescio' && dist < 380 && r < 0.46) this.mode = 'zone';
      this.modeT = rand(20, 60);
    }
    if (id === 'olivari' && dist > 360 && Math.random() < 0.004) {
      o.taunt = true;
      return o;
    }
    if (
      id === 'milanovski' &&
      dist > 150 &&
      dist < 410 &&
      me.cool <= 0 &&
      Math.random() < L.special * 1.7
    ) {
      o.special = true;
      return o;
    }
    if (dist < me.reachP + 22 && this.atkCd <= 0) {
      const r = Math.random();
      if (r < 0.5) o.punch = true;
      else if (r < 0.85) o.kick = true;
      else if (useSp && me.cool <= 0) o.special = true;
      else o.punch = true;
      this.atkCd =
        L.atk *
        (1 + Math.random()) *
        ({
          cianciosi: 0.88 + 0.44 * L.dodge,
          mutinelli: 1.23,
          olivari: 1.02,
          razzari: 0.81,
          salsa: 1.12 - 0.48 * L.dodge,
          milanovski: 1.16,
          cassano: 0.94,
          rega: 0.93,
          miotto: 1.07,
          lescio: 1.1,
          licitra: 1.02,
          baldo: 1.04,
        }[id] || 1);
      return o;
    }
    switch (this.mode) {
      case 'approach':
        if (dist > me.reachP) o[toward] = true;
        break;
      case 'retreat':
        o[away] = true;
        if (dist > 430) this.modeT = 0;
        break;
      case 'zone':
        if (useSp && me.cool <= 0 && dist > 200 && Math.random() < 0.08) o.special = true;
        else if (dist < 280) o[away] = true;
        break;
      case 'jump':
        if (this.jumpCd <= 0) {
          o.up = true;
          o[toward] = true;
          this.jumpCd = 60;
          this.mode = 'approach';
        }
        break;
      case 'wait':
        if (Math.random() < L.taunt * 20 && dist > 350) o.taunt = true;
        break;
    }
    if (
      useSp &&
      me.cool <= 0 &&
      Math.random() < L.special * (id === 'lescio' ? 1.1 : id === 'milanovski' ? 1.5 : 1)
    ) {
      if (me.ch.ranged && dist > 200) o.special = true;
      else if (!me.ch.ranged && dist > 120 && dist < 300) o.special = true;
    }
    return o;
  }
}
