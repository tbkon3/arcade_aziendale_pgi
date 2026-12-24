'use strict';
class RissaView {
  constructor(meta, uid) {
    this.roster = meta.roster;
    this.costumes = this.roster.map((p) =>
      Regia.costume(
        COLLEGHI[p.pick],
        meta.players.some((q) => q.uid === p.uid && q.live),
      ),
    );
    this.stagePicks = meta.players.map((p) => p.pick);
    this.seed = meta.seed;
    this.stageFor = (t) =>
      scenarioPerTurno(
        meta.stageRule,
        meta.stages ?? [],
        this.stagePicks,
        meta.seed,
        Math.floor(t / 1500),
      );
    this.self = this.roster.findIndex((p) => p.uid === uid);
    this.s = null;
    this.last = 0;
    this.effects = [];
    this.feed = [];
    this.t = 0;
    this.sprites = [];
    this.snapshots = [];
    this.cursor = 0;
    this.bg = buffer((c) => {
      rect(c, 0, 240, 1280, 480, grad(c, 240, 430, '#939393', '#dddddd'));
      for (let i = 0; i < 8; i++) line(c, 0, 240 + i * 64, 1280, 240 + i * 64, '#17171742');
      for (let j = -7; j <= 7; j++) line(c, 640 + j * 92, 240, 640 + j * 181, 720, '#17171742');
      c.save();
      c.globalAlpha = 0.16;
      c.translate(642, 450);
      c.scale(1, 0.48);
      disc(c, 0, 0, 237, '#fff9e6');
      disc(c, 0, 0, 226, '#191919');
      disc(c, 0, 0, 213, '#fff9e6');
      label(c, 'OPEN SPACE', 0, 1, 87, ink);
      c.restore();
      rect(c, 0, 232, W, 9, ink);
      for (let x = 0; x < W; x += 35) poly(c, gold, x, 234, x + 17, 234, x + 11, 239, x - 6, 239);
    });
  }
  // Nell'ordine degli eventi della rissa, il primo bersaglio segue subito la super.
  // Si usa il primo impatto confermato dall'arbitro, mai un avversario sotto scudo.
  superEvent(i, x, y, dir, age, id) {
    const actor = COLLEGHI[this.roster[i].pick];
    const effect = Caos.start(i, x, y, dir, actor, age);
    if (['miotto', 'mutinelli'].includes(actor.id) && id !== undefined) {
      const hit = this.s.events.find(
        (event) => event[0] === id + 1 && event[1] === 'hit' && event[6] === i,
      );
      if (hit) {
        effect.targetIndex = hit[2];
        effect.target = COLLEGHI[this.roster[hit[2]].pick];
      }
    }
    this.effects.push(effect);
    return effect;
  }
  receive(m) {
    const recover = !this.s || m.events[0]?.[0] > this.last + 1;
    if (!this.s && m.time > 3) this.last = m.events.at(-1)?.[0] || 0;
    this.s = m;
    this.snapshots.push(m);
    if (this.snapshots.length > 6) this.snapshots.shift();
    for (const [id, type, i, x, y, v, attacker] of m.events) {
      if (id <= this.last) continue;
      this.last = id;
      if (type === 'out') {
        this.feed.unshift({
          msg: (v < 0 ? 'Straordinari' : this.roster[v].name) + ' elimina ' + this.roster[i].name,
          until: m.time + 115,
        });
        this.feed.length = Math.min(3, this.feed.length);
        Snd.sfx('ko');
        if (v === this.self && this.self >= 0)
          this.effects.push({ type: 'reward', x, y, i: v, life: 30 });
      } else if (type === 'in') {
        if (i === this.self) {
          const actor = COLLEGHI[this.roster[i].pick];
          Snd.sfx('bell');
          Snd.say(actor.lines.taunt, { actor });
        }
      } else if (type === 'hit' && i === this.self) Snd.sfx('kick');
      else if (type === 'ult') {
        const effect = this.superEvent(i, x, y, v, 0, id),
          actor = effect.ch;
        Snd.sfx('ultStart');
        if (
          i === this.self ||
          (actor.id === 'mutinelli' && (this.self < 0 || this.self === effect.targetIndex))
        ) {
          Snd.say(actor.id === 'cassano' ? actor.lines.win : voceSuper(actor, effect.target, true), {
            actor,
          });
        }
        continue;
      }
      if (!['in', 'kick', 'punch'].includes(type))
        this.effects.push({ i, x, y, type, v, attacker, life: attacker === undefined ? 15 : 38 });
    }
    // Se si entra da spettatore a mossa iniziata, o la coda eventi è già scorsa,
    // recupera solo le super ancora attive, senza riprodurre audio o danni passati.
    if (recover) {
      m.fighters.forEach(([x, y, dir, , , action, t], i) => {
        if (action !== 'ult' || this.effects.some((e) => e.type === 'ult' && e.i === i)) return;
        const launch = m.events.findLast((event) => event[1] === 'ult' && event[2] === i);
        this.superEvent(i, x, y, dir, 18 - t, launch?.[0]);
      });
    }
  }
  drawHud(c, s, focus) {
    const me = s.fighters[this.self],
      who = this.roster[this.self];
    const { lan, bots, waiting, out } = s.counts;
    const sec = Math.ceil((9000 - s.time) / 60);
    rect(c, 0, 0, W, 84, ink);
    label(c, Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), 1200, 43, 42, cream);
    line(c, 1124, 17, 1124, 67, '#555555');
    label(c, lan + bots + ' SUL RING', 875, 26, 28, cream, 'center', 174);
    note(c, lan + ' LAN + ' + bots + ' BOT', 875, 58, 18, cyan, 'center', 172);
    line(c, 977, 13, 977, 71, '#555555');
    note(c, waiting + ' IN ATTESA', 1051, 27, 17, cream, 'center', 133);
    note(c, out + (out === 1 ? ' ELIMINATO' : ' ELIMINATI'), 1051, 57, 17, '#cccccc', 'center', 133);
    if (me) {
      const ch = this.costumes[this.self];
      disc(c, 50, 42, 34, gold);
      drawPortraitHead(c, ch, 50, 46, 22 / ch.look.headR, false, 'normal', 6);
      note(c, 'TU', 104, 22, 17, gold, 'left');
      label(c, ch.short, 104, 51, 26, cream, 'left', 180);
      note(c, 'VITA', 318, 28, 17, cream, 'left');
      note(c, 'SUPER', 318, 56, 17, cyan, 'left');
      rect(c, 387, 19, 318, 18, '#51352c', 5);
      rect(
        c,
        387,
        19,
        318 * clamp(me[3] / s.maxHp, 0, 1),
        18,
        me[3] < s.maxHp * 0.25 ? red : '#f97316',
        5,
      );
      rect(c, 387, 49, 318, 14, '#414141', 4);
      rect(c, 387, 49, (318 * me[4]) / 100, 14, me[4] === 100 ? gold : cyan, 4);
      note(c, Math.ceil(100 * clamp(me[3] / s.maxHp, 0, 1)) + '%', 719, 28, 17, cream, 'left');
      note(c, me[4] === 100 ? 'OK' : me[4] + '%', 719, 55, 17, cyan, 'left');
      label(c, me[9] + ' KO', 155, 22, 17, gold, 'left', 82);
    } else label(c, 'RISSA IN UFFICIO', 26, 43, 36, gold, 'left');
    let message = '',
      tint = gold;
    if (me && me[8]) message = 'Sei fuori! Puoi restare a guardare';
    else if (me && who.enter > s.time)
      message = 'Entri tra ' + Math.ceil((who.enter - s.time) / 60) + ' s';
    else if (focus)
      message = 'Scudo attivo · Muoviti!   ' + Math.ceil((who.enter + s.shield - s.time) / 60) + ' s';
    else if (me && s.time - who.enter < s.shield + 85)
      message = 'VIA!   Tieni premuto ' + Tasti.key('punch') + ' o ' + Tasti.key('kick');
    else if (me && s.edge && (me[0] < s.edge + 10 || me[0] > 1280 - s.edge - 10)) {
      message = 'Rientra al centro!';
      tint = '#ff8369';
    } else if (me && me[4] >= 100) message = 'Super pronta  ·  Premi ' + Tasti.key('ult');
    if (message) {
      rect(c, 446, 90, 388, 42, tint, 10, 3);
      note(c, message, 640, 111, 22, ink, 'center', 365);
    }
    const newest = this.feed[0];
    if (newest && newest.until > s.time) {
      rect(c, 958, 91, 312, 34, '#101010ea', 6);
      note(c, newest.msg, 1114, 108, 16, cream, 'center', 296);
    }
    rect(c, 0, 665, W, 55, ink);
    if (me && !me[8]) {
      const keys = [
        ['move', 'Muovi'],
        ['punch', 'Pugno'],
        ['kick', 'Calcio'],
        ['special', 'Lancio'],
        ['ult', 'Super'],
        ['taunt', 'Para'],
        ['dash', 'Scatto'],
      ];
      let x = 40;
      for (const [action, desc] of keys) {
        const key = action === 'move' ? Tasti.move() : Tasti.key(action);
        const w = action === 'move' || action === 'dash' ? 88 : 43;
        const disabled =
          (focus && ['punch', 'kick', 'special', 'ult'].includes(action)) ||
          (action === 'ult' && me[4] < 100) ||
          (action === 'dash' && me[12]);
        const color = disabled ? '#888888' : action === 'ult' ? cyan : gold;
        rect(c, x, 676, w, 33, color, 6);
        note(c, key, x + w / 2, 693, 18, ink, 'center', w - 5);
        note(c, desc, x + w + 10, 693, 20, disabled ? '#bbbbbb' : cream, 'left');
        x += w + 121;
      }
    } else label(c, 'MODALITÀ SPETTATORE', 640, 692, 24, cream);
  }

  marker(c, x, top, focus, waiting) {
    const w = waiting ? 118 : focus ? 112 : 64;
    const y = Math.max(138, top - 54 + (reduced ? 0 : 3 * Math.sin(this.t * 0.11)));
    rect(c, x - w / 2, y, w, 34, gold, 9, 4);
    label(c, waiting ? 'ENTRI QUI' : focus ? 'SEI TU' : 'TU', x, y + 18, 25, ink);
    poly(c, ink, x - 19, y + 34, x + 19, y + 34, x, y + 55);
    poly(c, gold, x - 13, y + 30, x + 13, y + 30, x, y + 49);
  }

  // Ridisegna le pose solo quando cambiano. Le posizioni scorrono ad ogni fotogramma.
  sprite(c, i, ch, p, expr, pose, dir, z, x, y) {
    let sprite = this.sprites[i];
    if (!sprite) {
      const canvas = document.createElement('canvas');
      canvas.width = 360;
      canvas.height = 290;
      sprite = this.sprites[i] = { canvas, ctx: canvas.getContext('2d') };
    }
    const puffFrame = ch.id === 'razzari' && !reduced ? Math.floor(this.t / 4) : 0;
    if (sprite.pose !== pose || sprite.puffFrame !== puffFrame) {
      sprite.puffFrame = puffFrame;
      sprite.pose = pose;
      const ctx = sprite.ctx;
      ctx.clearRect(0, 0, 360, 290);
      ctx.save();
      ctx.translate(180, 261);
      drawBody(ctx, ch, p, { time: this.t, idle: expr === 'normal', expr });
      ctx.restore();
    }
    c.save();
    c.translate(x, y);
    c.scale(dir * z, z);
    c.drawImage(sprite.canvas, -180, -261);
    c.restore();
  }
  draw(c) {
    const now = performance.now(),
      dt = clamp((now - (this.drawn ?? now - 16.67)) * 0.06, 0, 4);
    this.drawn = now;
    this.t += dt;
    const s = this.s;
    c.save();
    c.translate(0, -195);
    c.scale(1, 0.82);
    Fondali.draw(c, this.stageFor(s?.time || 0), s?.time || 0, reduced, [], 0, this.seed);
    c.restore();
    c.drawImage(this.bg, 0, 0);
    if (!s) {
      comicText(c, 'TIMBRATE IL CARTELLINO!', 640, 352, 69, gold, { extrude: ink });
      return;
    }
    if (s.edge > 0) {
      for (const x of [0, W - s.edge]) rect(c, x, 241, s.edge, 423, '#cb303e72');
      for (const x of [s.edge, W - s.edge]) line(c, x, 241, x, 665, '#ffc391', 5);
    }
    // Interpola fra due stati consecutivi per assorbire le piccole irregolarità di rete.
    const lag = s.time - this.cursor;
    this.cursor = clamp(this.cursor + dt * (lag > 4 ? 1.12 : lag < 2 ? 0.92 : 1), s.time - 6, s.time);
    while (this.snapshots.length > 2 && this.snapshots[1].time <= this.cursor) this.snapshots.shift();
    const [from, to = from] = this.snapshots;
    const k = clamp((this.cursor - from.time) / Math.max(1, to.time - from.time), 0, 1);
    const me = s.fighters[this.self],
      ent = this.roster[this.self]?.enter;
    const waiting = me && !me[8] && s.time < ent;
    const focus = me && !me[8] && !waiting && s.time < ent + s.shield;
    const items = s.fighters
      .map((a, i) => {
        const b = from.fighters[i],
          next = to.fighters[i];
        return { i, a, x: b[0] + k * (next[0] - b[0]), y: b[1] + k * (next[1] - b[1]) };
      })
      .filter(({ i, a }) => !a[8] && this.roster[i].enter <= s.time)
      .sort((a, b) => Number(a.i === this.self) - Number(b.i === this.self) || a.y - b.y);
    const supers = this.effects.filter((e) => e.type === 'ult');
    const busy = supers.length > 3;
    for (const e of supers) {
      const alive = !s.fighters[e.i][8];
      if (alive && e.ch.id === 'olivari') continue;
      Caos.draw(c, e, busy);
    }
    let marker;
    for (const { a, i, x, y } of items) {
      const f = this.roster[i],
        ch = this.costumes[i],
        mine = i === this.self;
      const [, , dir, hp, mp, action, t, guard, dead, kills, walking, inv] = a;
      const z = (0.49 + 0.00043 * (y - 278)) * (f.boss ? 1.6 : mine ? 1.13 : 1),
        ph = Math.sin(this.t * 0.28 + i),
        p = basePose();
      let expr = 'normal';
      p.y = Math.sin(this.t * 0.11 + i) * 2;
      if (walking) {
        p.fl = [ph * 0.65, -0.4];
        p.bl = [-ph * 0.59, -0.34];
        p.lean = 0.08;
        p.y -= Math.abs(ph) * 4;
      }
      if (action === 'hit') {
        p.lean = -0.24;
        p.tilt = -0.22;
        expr = 'hurt';
      } else if (action) {
        expr = action === 'ult' ? 'ult' : 'attack';
        const anim = ANIMS[action === 'special' ? 'throw' : action === 'ult' ? 'blast' : action];
        applyPose(p, t > 14 ? anim.w : anim.a);
      } else if (guard) {
        p.fa = [1.29, 1.52];
        p.ba = [1, 1.67];
        expr = 'block';
      }
      const shield = s.time < f.enter + s.shield;
      if (mine && focus) {
        const spot = c.createRadialGradient(x, y - 62, 62, x, y - 62, 180);
        spot.addColorStop(0, '#ff74162e');
        spot.addColorStop(1, '#1010108c');
        rect(c, 0, 0, W, 665, spot);
      }
      c.save();
      c.translate(x, y);
      c.scale(1, 0.29);
      disc(c, 0, 3, mine ? 59 : 42, mine ? gold : '#10101055', mine ? 7 : 0);
      if (mine) disc(c, 0, 3, 41, '#25161f6e');
      c.restore();
      if ((shield && (mine || f.enter > 0)) || guard) {
        const radius = z * 124;
        disc(c, x, y - z * 96, radius, guard ? '#ffffff55' : '#ffffff25');
        c.strokeStyle = guard ? cyan : mine ? gold : '#fff9';
        c.lineWidth = mine ? 5 : 3;
        c.stroke();
      }
      const frame = walking ? Math.floor((this.t + i * 2) / 3) : Math.floor((this.t + i * 2) / 10);
      this.sprite(c, i, ch, p, expr, [frame, walking, action, t > 14, guard].join(':'), dir, z, x, y);
      // La console segue le gambe del DJ. Gli altri effetti rimangono dietro i giocatori.
      if (ch.id === 'olivari') {
        for (const e of supers) if (e.i === i) Caos.draw(c, e, busy, x, y);
      }
      const top = Math.max(117, y - z * 216);
      const tint = f.team === 0 ? '#ff8b38' : f.team === 1 ? '#69caff' : null;
      if (mine) marker = [x, top];
      else if (!focus) {
        const full = f.uid || this.self === -1 || me?.[8];
        const w = full ? 112 : 48;
        const yy = top - 9;
        if (full) {
          rect(c, x - w / 2, yy - 22, w, 25, ink, 5);
          note(
            c,
            f.boss
              ? 'BOSS'
              : f.uid
                ? (typeof Party !== 'undefined' && Party.enabled
                    ? PartyShow.mark(i) + ' P' + (i + 1) + ' · '
                    : '') + f.name
                : 'BOT · ' + f.name,
            x,
            yy - 10,
            15,
            tint ||
              (f.uid && typeof Party !== 'undefined' && Party.enabled
                ? PartyShow.color(i)
                : f.uid
                  ? cyan
                  : cream),
            'center',
            w - 8,
          );
        } else {
          rect(c, x - 21, yy - 20, 42, 21, ink, 4);
          note(c, 'BOT', x, yy - 10, 14, cream);
        }
        if (full || hp < s.maxHp) {
          rect(c, x - w / 2, yy, w, 9, ink, 4);
          rect(
            c,
            x - w / 2 + 2,
            yy + 2,
            (w - 4) * clamp(hp / (f.maxHp || s.maxHp), 0, 1),
            5,
            hp < (f.maxHp || s.maxHp) * 0.25 ? red : tint || '#f97316',
            2,
          );
        }
      }
    }
    for (const e of this.effects) {
      if (e.type === 'ult') continue;
      c.save();
      c.globalAlpha = Math.min(1, e.life / 6);
      const x = e.x,
        y = e.y - 56;
      if (e.type === 'reward') festeggiaKO(c, e, COLLEGHI[this.roster[e.i].pick]);
      else if (e.type === 'hit' || e.type === 'out' || e.type === 'block') {
        const ko = e.type === 'out';
        if (e.attacker !== undefined) {
          const mine = this.self === e.attacker;
          const py = y - 56 - (reduced ? 0 : (38 - e.life) * 1.3);
          const color = mine ? gold : this.self === e.i ? '#ff6655' : cream;
          comicText(c, '−' + e.v, x, py, mine ? 43 : 32, color, { lw: 5 });
          c.restore();
          continue;
        }
        if (!ko && e.i !== this.self) {
          burstPath(c, x, y, 12, 6);
          fs(c, e.type === 'block' ? cyan : cream, 1);
          c.restore();
          continue;
        }
        burstPath(c, x, y, ko ? 42 : 23, 9);
        fs(c, ko ? red : e.type === 'block' ? cyan : gold, 2);
        comicText(c, ko ? 'KO!' : e.type === 'hit' ? '-' + e.v : 'PARATA!', x, y, ko ? 38 : 19, cream, {
          lw: 4,
        });
      } else if (e.type === 'special') {
        const a = (15 - e.life) / 15,
          xx = x + e.v * a * 411;
        line(c, xx - e.v * 90, y, xx, y, '#ff9135b0', 9);
        const id = COLLEGHI[this.roster[e.i].pick].id;
        if (id === 'papa') Entrate.icon(c, 'binder', xx, y, a * 7, 1.28);
        else if (id === 'miotto') {
          c.translate(xx, y);
          comicText(c, 'ZOOM 8X', 0, -32, 18, cream);
          c.scale(e.v, 1);
          Regia.telecamera(c, 0, 0, 0.26);
        } else if (id === 'lescio') {
          AltraCall.rumble(c, xx, y, a, COLLEGHI[this.roster[e.i].pick]);
        } else sheet(c, xx, y, a * 7);
      } else if (e.type === 'dash') {
        const d = s.fighters[e.i][2];
        for (let j = 0; j < (reduced ? 1 : 4); j++) {
          const xx = x + d * (15 - e.life) * 4;
          line(
            c,
            xx,
            y + 43 - j * 12,
            xx + d * (86 - j * 12),
            y + 43 - j * 12,
            e.i === this.self ? gold : cream,
            5 - j,
          );
        }
      }
      c.restore();
    }
    this.effects = this.effects.filter((e) => (e.life -= dt) > 0);
    if (marker) this.marker(c, marker[0], marker[1], focus, false);
    if (waiting && ent - s.time <= 180) {
      const x = me[0],
        y = me[1];
      c.save();
      c.translate(x, y);
      c.scale(1, 0.28);
      disc(c, 0, 0, 60, '#f97316aa', 6);
      c.restore();
      this.marker(c, x, y - 22, false, true);
    }
    this.drawHud(c, s, focus);
  }
}
