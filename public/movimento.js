'use strict';
const Movimento = (() => {
  let conf = {};
  try {
    conf = JSON.parse(localStorage.getItem('arcade.movimento')) || {};
  } catch {}
  const system = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const settings = {
    shake: Number.isFinite(conf.shake) ? Math.max(0, Math.min(100, conf.shake)) : 65,
    noFlash: system || !!conf.noFlash,
    calm: system || !!conf.calm,
  };
  document.documentElement.classList.toggle('calm', settings.calm);
  settings.edit = () => {
    const d = modal(`<form id="effects"><h2>Effetti di gioco</h2>
      <label>Vibrazione dello schermo <output></output><input name="shake" type="range" min="0" max="100" step="5" value="${settings.shake}"></label>
      <label class="opt"><input type="checkbox" name="noFlash"> Riduci i lampi a schermo intero</label>
      <label class="opt"><input type="checkbox" name="calm"> Riduci animazioni e zoom</label>
      <p class="fine">${system ? 'Il dispositivo richiede movimento ridotto. Zoom e vibrazione sono disattivati.' : 'Le preferenze restano su questo browser. Con movimento ridotto la telecamera resta ferma.'}</p>
      <button class="primary">Salva preferenze</button></form>`);
    const f = d.querySelector('form');
    f.calm.checked = settings.calm;
    f.noFlash.checked = settings.noFlash;
    f.calm.disabled = f.noFlash.disabled = system;
    f.oninput = () => {
      f.shake.disabled = f.calm.checked;
      f.querySelector('output').textContent = (f.calm.checked ? 0 : f.shake.value) + '%';
    };
    f.oninput();
    f.onsubmit = (e) => {
      e.preventDefault();
      settings.calm = f.calm.checked;
      settings.noFlash = f.noFlash.checked;
      settings.shake = f.shake.valueAsNumber;
      document.documentElement.classList.toggle('calm', settings.calm);
      try {
        localStorage.setItem('arcade.movimento', JSON.stringify(settings));
        d.close();
        toast('Preferenze salvate.');
      } catch {
        toast('Il browser non consente il salvataggio.');
      }
    };
  };
  return settings;
})();
