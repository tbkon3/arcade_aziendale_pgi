'use strict';
// =============================================================
//  INPUT: tastiera + gamepad + mouse, con rilevamento "appena premuto".
// =============================================================
const Input = (() => {
  const MAP = {
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    block: ['KeyS', 'ArrowDown'],
    punch: ['KeyJ'],
    kick: ['KeyK'],
    special: ['KeyL'],
    ult: ['KeyI'],
    taunt: ['KeyU'],
    confirm: ['Enter', 'NumpadEnter', 'Space', 'KeyJ'],
    back: ['Escape', 'Backspace', 'KeyK'],
    pause: ['Escape', 'KeyP'],
    mute: ['KeyM'],
  };
  const held = new Set(),
    fresh = new Set();
  let padHeld = {},
    padPrev = {};
  const queue = [];
  const mouse = { x: -1, y: -1, click: false, moved: false };

  addEventListener('keydown', (e) => {
    if (
      e.target instanceof Element &&
      e.target.closest('input, select, textarea, [contenteditable="true"]')
    )
      return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Backspace'].includes(e.code))
      e.preventDefault();
    if (!held.has(e.code)) fresh.add(e.code);
    held.add(e.code);
    Snd.init();
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => {
    held.clear();
    fresh.clear();
  });

  function pollPad() {
    padPrev = padHeld;
    padHeld = {};
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let p = null;
    for (const x of pads)
      if (x && x.connected) {
        p = x;
        break;
      }
    if (!p) return;
    const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
    const ax = p.axes[0] || 0,
      ay = p.axes[1] || 0;
    padHeld.left = b(14) || ax < -0.45;
    padHeld.right = b(15) || ax > 0.45;
    padHeld.up = b(12) || ay < -0.6;
    padHeld.down = b(13) || ay > 0.6;
    padHeld.punch = b(0);
    padHeld.kick = b(1);
    padHeld.special = b(2);
    padHeld.ult = b(3);
    padHeld.taunt = b(4);
    padHeld.block = b(5) || b(7) || padHeld.down;
    padHeld.confirm = b(0) || b(9);
    padHeld.back = b(1);
    padHeld.pause = b(9);
    for (const k in padHeld)
      if (padHeld[k]) {
        Snd.init();
        break;
      }
  }

  function bindCanvas(cvs, W, H) {
    const pos = (e) => {
      const r = cvs.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / r.width) * W;
      mouse.y = ((e.clientY - r.top) / r.height) * H;
    };
    cvs.addEventListener('mousemove', (e) => {
      pos(e);
      mouse.moved = true;
    });
    cvs.addEventListener('mousedown', (e) => {
      pos(e);
      queue.push({ x: mouse.x, y: mouse.y });
      Snd.init();
    });
  }

  const keys = ['left', 'right', 'block', 'up', 'punch', 'kick', 'special', 'ult', 'taunt'];
  const layouts = [
    ['KeyA', 'KeyD', 'KeyS', 'KeyW', 'KeyJ', 'KeyK', 'KeyL', 'KeyI', 'KeyU'],
    [
      'ArrowLeft',
      'ArrowRight',
      'ArrowDown',
      'ArrowUp',
      'Numpad1',
      'Numpad2',
      'Numpad3',
      'Numpad4',
      'Numpad5',
    ],
  ];
  function sample(side = 0) {
    let mask = 0;
    keys.forEach((name, i) => {
      const set = i < 3 ? held : fresh;
      if (
        set.has(layouts[side][i]) ||
        (side && i >= 4 && set.has('Digit' + (i - 3))) ||
        (!side && padHeld[name] && (i < 3 || !padPrev[name]))
      )
        mask |= 1 << i;
    });
    return mask;
  }
  return {
    keys,
    sample,
    raw: (k) => held.has(k),
    tap: (k) => fresh.has(k),
    poll() {
      pollPad();
      if (queue.length) Object.assign(mouse, queue.shift(), { click: true });
    },
    held: (a) => (MAP[a] || []).some((c) => held.has(c)) || !!padHeld[a],
    pressed: (a) => (MAP[a] || []).some((c) => fresh.has(c)) || (!!padHeld[a] && !padPrev[a]),
    endFrame() {
      fresh.clear();
      mouse.click = false;
      mouse.moved = false;
    },
    mouse,
    bindCanvas,
  };
})();

class Human {
  clear() {
    this.mask = 0;
  }
  poll(mask) {
    this.mask = (this.mask & ~7) | mask;
  }
  get() {
    const state = {};
    Input.keys.forEach((k, i) => (state[k] = !!(this.mask & (1 << i))));
    this.mask &= 7;
    return state;
  }
}
