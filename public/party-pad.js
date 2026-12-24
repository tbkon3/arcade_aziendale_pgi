'use strict';
const PartyPad = (() => {
  const fingers = new Map();
  let config,
    box,
    previous = 0,
    taps = 0,
    lastHp,
    lastMeter,
    lock,
    arena,
    shown = false;
  async function wake() {
    if (lock && !lock.released) return;
    try {
      lock = await navigator.wakeLock?.request('screen');
    } catch {}
  }
  function stop() {
    fingers.clear();
    previous = taps = 0;
    box?.remove();
    box = null;
    shown = false;
    lock?.release().catch(() => {});
    lock = null;
  }
  function point(e) {
    const b = e.currentTarget;
    let bits = +b.dataset.bit || 0;
    if (b.classList.contains('thumb')) {
      const r = b.getBoundingClientRect(),
        x = ((e.clientX - r.left) / r.width) * 2 - 1,
        y = ((e.clientY - r.top) / r.height) * 2 - 1;
      const d = Math.hypot(x, y);
      if (d > 0.22) {
        if (Math.abs(x) > d * 0.41) bits |= x < 0 ? 1 : 2;
        if (Math.abs(y) > d * 0.41) bits |= y < 0 ? 8 : 4;
      }
      b.style.setProperty('--x', (x / Math.max(1, d)) * 32 + '%');
      b.style.setProperty('--y', (y / Math.max(1, d)) * 32 + '%');
    }
    taps |= bits & ~(fingers.get(e.pointerId)?.bits || 0);
    fingers.set(e.pointerId, { b, bits });
    b.classList.add('down');
  }
  function release(e) {
    fingers.delete(e.pointerId);
    const b = e.currentTarget;
    if (![...fingers.values()].some((t) => t.b === b)) {
      b.classList.remove('down');
      b.style.removeProperty('--x');
      b.style.removeProperty('--y');
    }
  }
  function sample(isArena) {
    if (!box) return 0;
    let bits = 0;
    for (const f of fingers.values()) bits |= f.bits;
    const fresh = (bits & ~previous) | taps;
    taps = 0;
    previous = bits;
    return fresh | (bits & (isArena ? 319 : 7));
  }
  function start(m, index, opts, action, leave) {
    stop();
    wake();
    config = opts;
    arena = m.kind === 'rumble';
    lastHp = lastMeter = null;
    const p = m.players[index],
      tone = PartyShow.color(index, m.roster?.[index]?.team);
    box = document.createElement('section');
    box.id = 'handset';
    box.style.setProperty('--tone', tone);
    box.style.setProperty('--scale', opts.size / 100);
    box.style.setProperty('--offset', opts.offset + 'vh');
    box.classList.toggle('lefty', opts.left);
    const buttons = (list) =>
      list.map(([bit, text]) => '<button data-bit="' + bit + '">' + text + '</button>').join('');
    box.innerHTML = `<header>${faceTag(p.pick, false, 'normal', p.live)}<strong>${PartyShow.mark(index)} P${index + 1} · ${esc(COLLEGHI[p.pick].short)}</strong>
   <div class="gauges"><label>Vita<i><b id="ph"></b></i></label><label>Super<i><b id="pm"></b></i></label></div>
   <button id="padView">Vedi ring</button><button id="padQuit">Esci</button></header>
   <div id="padFloor">
   <div class="direction">${
     opts.stick
       ? '<button class="thumb" aria-label="Joystick"><i></i></button>'
       : '<div class="cross">' +
         buttons([
           [8, '▲'],
           [1, '◀'],
           [2, '▶'],
           [4, '▼'],
         ]) +
         '</div>'
   }</div>
   <div id="padMid">${arena ? '<button id="locate">◎ Dove sono?</button>' : ''}<small id="padStatus"></small><small id="padLink"></small><button id="fullPad">⛶</button></div>
   <div class="hits">${buttons(
     arena
       ? [
           [64, 'Lancio'],
           [128, 'Super'],
           [256, 'Para'],
           [16, 'Pugno'],
           [32, 'Calcio'],
           [512, 'Scatto'],
         ]
       : [
           [64, 'Speciale'],
           [128, 'Super'],
           [4, 'Para'],
           [16, 'Pugno'],
           [32, 'Calcio'],
           [256, 'Sfida'],
         ],
   )}</div>
   </div><span class="rotateHint">Ruota il telefono per giocare a due mani</span>`;
    document.body.append(box);
    portraits(box);
    for (const b of box.querySelectorAll('[data-bit],.thumb')) {
      b.onpointerdown = (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        point(e);
      };
      b.onpointermove = (e) => {
        if (fingers.has(e.pointerId) && b.classList.contains('thumb')) point(e);
      };
      b.onlostpointercapture = release;
      b.onpointercancel = release;
      b.onpointerup = release;
    }
    box.oncontextmenu = (e) => e.preventDefault();
    $('#padQuit').onclick = leave;
    $('#fullPad').onclick = () => $('#max').click();
    $('#padView').onclick = () => {
      shown = !shown;
      box.classList.toggle('seeRing', shown);
      $('#padView').textContent = shown ? 'Solo pad' : 'Vedi ring';
      fit();
    };
    if (arena) $('#locate').onclick = () => action('find');
  }
  function update() {
    if (!box) return false;
    const i = App.slot;
    const f = arena ? rissa.s?.fighters[i] : i === 0 ? duelGame.f1 : duelGame.f2;
    if (!f) return true;
    const hp = arena ? f[3] / rissa.s.maxHp : f.hp / duelGame.maxHp;
    const meter = arena ? f[4] : f.meter;
    if (hp !== lastHp || meter !== lastMeter) {
      if (config.vibrate && lastHp != null && navigator.vibrate) {
        if (meter >= 100 && lastMeter < 100) navigator.vibrate([45, 45, 65]);
        else if (hp < lastHp) navigator.vibrate(32);
      }
      $('#ph').style.width = Math.max(0, hp * 100) + '%';
      $('#pm').style.width = meter + '%';
      box.classList.toggle('charged', meter >= 100);
      lastHp = hp;
      lastMeter = meter;
    }
    const wait = arena ? Math.ceil((meta.roster[i].enter - rissa.s.time) / 60) : 0;
    const shield = arena ? Math.ceil((meta.roster[i].enter + rissa.s.shield - rissa.s.time) / 60) : 0;
    const status = !$('#hold').hidden
      ? $('#hold').textContent
      : arena && f[8]
        ? 'KO · In curva'
        : wait > 0
          ? 'Entri tra ' + wait
          : shield > 0
            ? 'Scudo · ' + shield
            : meter >= 100
              ? 'SUPER PRONTA'
              : arena
                ? f[9] + ' KO'
                : 'Round ' + duelGame.round;
    if ($('#padStatus').textContent !== status) $('#padStatus').textContent = status;
    if (arena && f[8]) {
      box.classList.add('seeRing', 'out');
      return false;
    }
    return !shown;
  }
  function link(s) {
    if (box) $('#padLink').textContent = s;
  }
  addEventListener('blur', () => {
    fingers.clear();
    previous = taps = 0;
    box?.querySelectorAll('.down').forEach((b) => b.classList.remove('down'));
  });
  document.addEventListener('visibilitychange', () => {
    if (box && !document.hidden) wake();
  });
  return { sample, update, start, stop, wake, link };
})();
