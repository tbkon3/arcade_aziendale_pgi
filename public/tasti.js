'use strict';
// L'ordine delle prime nove azioni è anche l'ordine dei bit inviati all'arbitro.
const Tasti = (() => {
  const actions = ['left', 'right', 'block', 'up', 'punch', 'kick', 'special', 'ult', 'taunt'];
  const defaults = Object.freeze({
    left: 'KeyA',
    right: 'KeyD',
    block: 'KeyS',
    up: 'KeyW',
    punch: 'KeyJ',
    kick: 'KeyK',
    special: 'KeyL',
    ult: 'KeyI',
    taunt: 'KeyU',
    dash: 'Space',
    left2: 'ArrowLeft',
    right2: 'ArrowRight',
    block2: 'ArrowDown',
    up2: 'ArrowUp',
    punch2: 'Numpad1',
    kick2: 'Numpad2',
    special2: 'Numpad3',
    ult2: 'Numpad4',
    taunt2: 'Numpad5',
  });
  const ids = Object.keys(defaults);
  const symbols = {
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowDown: '↓',
    ArrowUp: '↑',
    Space: 'Spazio',
    Comma: ',',
    Period: '.',
    Minus: "'",
    Slash: '-',
    NumpadAdd: 'N+',
    NumpadSubtract: 'N−',
    NumpadMultiply: 'N×',
    NumpadDivide: 'N÷',
  };
  const allowed = (code) =>
    typeof code === 'string' &&
    (Object.hasOwn(symbols, code) || /^(Key[A-LNOQ-Z]|Digit[0-9]|Numpad[0-9])$/.test(code));
  function valid(keys) {
    return (
      !!keys &&
      typeof keys === 'object' &&
      !Array.isArray(keys) &&
      Object.keys(keys).length === ids.length &&
      ids.every((id) => Object.hasOwn(keys, id) && allowed(keys[id])) &&
      new Set(Object.values(keys)).size === ids.length
    );
  }
  function assign(keys, id, code) {
    if (!ids.includes(id) || !allowed(code)) throw new Error('Tasto riservato o non disponibile.');
    const other = ids.find((k) => k !== id && keys[k] === code);
    if (other) keys[other] = keys[id];
    keys[id] = code;
    return other;
  }
  const short = (code) => symbols[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'N');
  const label = (code) => (code.startsWith('Numpad') ? 'Num ' + short(code).slice(1) : short(code));
  let current = defaults;
  function use(keys) {
    current = valid(keys) ? { ...keys } : defaults;
  }
  const code = (action, side = 0) => current[action + (side ? '2' : '')];
  const key = (action, side = 0) => short(code(action, side));
  const move = (side = 0) => ['up', 'left', 'block', 'right'].map((k) => key(k, side)).join('');
  const summary = (side = 0) =>
    move(side) +
    '    ' +
    actions
      .slice(4)
      .map((k) => key(k, side))
      .join('  ');
  const combo = () => ['punch', 'punch', 'kick', 'special'].map((k) => key(k)).join(' → ');
  function bindings(side = 0, arrows = false, profile = current) {
    const map = {};
    for (const id of actions) {
      const value = profile[id + (side ? '2' : '')];
      map[id] = [value];
      // Le scorciatoie storiche non devono attivare un'altra azione personalizzata.
      const arrow = defaults[id + '2'];
      if (
        arrows &&
        arrow.startsWith('Arrow') &&
        !actions.concat('dash').some((k) => profile[k] === arrow)
      )
        map[id].push(arrow);
      if (side && value === arrow && /^Numpad[1-5]$/.test(value)) {
        const digit = 'Digit' + value.slice(-1);
        if (!Object.values(profile).includes(digit)) map[id].push(digit);
      }
    }
    return map;
  }
  function guide(arena = false) {
    const { left, right, block, up, punch, kick, special, ult, taunt, dash } = Object.fromEntries(
      ids.map((id) => [id, label(current[id])]),
    );
    if (arena)
      return `Muoviti con ${up} ${left} ${block} ${right}. Tieni premuto ${punch} o ${kick} per colpire. ${special} per il lancio, ${ult} per la super, ${taunt} per parare e ${dash} per scattare.`;
    return `${left} e ${right} per spostarti, ${up} per saltare, ${block} per parare. ${punch} pugno, ${kick} calcio, ${special} speciale, ${ult} ultimate a barra piena, ${taunt} provocazione.`;
  }
  return {
    actions,
    defaults,
    valid,
    assign,
    label,
    use,
    code,
    key,
    move,
    summary,
    combo,
    bindings,
    guide,
  };
})();
if (typeof module !== 'undefined') module.exports = Tasti;
