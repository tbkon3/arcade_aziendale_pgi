'use strict';
function editKeys(saved) {
  const names = {
    left: 'Sinistra',
    right: 'Destra',
    up: 'Salto / Su',
    block: 'Parata / Giù',
    punch: 'Pugno',
    kick: 'Calcio',
    special: 'Speciale / Lancio',
    ult: 'Ultimate',
    taunt: 'Provoca / Para in rissa',
    dash: 'Scatto in rissa',
  };
  const labels = {};
  let draft = { ...saved },
    pending = null;
  function button(id, side) {
    const field = id + (side === 2 ? '2' : '');
    labels[field] = names[id] + ' · G' + side;
    return `<button type="button" class="bind" data-bind="${field}" aria-label="${labels[field]}"></button>`;
  }
  const dialog = modal(`<form id="keyForm">
    <h2>Personalizza tasti</h2>
    <p>Usa G1 contro il PC, in rete e in palestra. G2 serve sullo stesso PC. Un tasto già assegnato scambia i due comandi.</p>
    <div class="keyGrid"><b>Comando</b><b>G1 · Tu</b><b>G2 · Locale</b>
      ${Object.keys(names)
        .map(
          (id) =>
            `<span>${names[id]}</span>${button(id, 1)}${id === 'dash' ? '<span class="noKey">—</span>' : button(id, 2)}`,
        )
        .join('')}
    </div>
    <p class="keyStatus" role="status"></p>
    <div class="between"><button type="button" class="secondary" id="resetKeys">Ripristina</button><button class="primary" type="submit">Salva tasti</button></div>
  </form>`);
  const form = dialog.querySelector('form');
  const status = form.querySelector('.keyStatus');
  const submit = form.querySelector('[type=submit]');
  function paint(message) {
    status.textContent =
      message || 'Seleziona un comando e premi un tasto. P ed Esc per la pausa, M per l’audio.';
    const local = Tasti.bindings(1, false, draft);
    for (const b of form.querySelectorAll('[data-bind]')) {
      const id = b.dataset.bind;
      const codes = id.endsWith('2') ? local[id.slice(0, -1)] : [draft[id]];
      b.textContent = id === pending ? 'Premi…' : codes.map(Tasti.label).join(' / ');
      b.setAttribute('aria-pressed', String(id === pending));
      b.setAttribute('aria-label', labels[id] + ' · ' + b.textContent);
    }
    submit.disabled = !!pending;
  }
  form.onclick = (e) => {
    const id = e.target.dataset.bind;
    if (id) {
      pending = pending === id ? null : id;
      paint(pending ? 'Premi il nuovo tasto per ' + labels[id] + '. Esc per annullare.' : '');
    }
  };
  form.querySelector('#resetKeys').onclick = () => {
    pending = null;
    draft = { ...Tasti.defaults };
    paint('Tasti predefiniti ripristinati. Salva per confermare.');
  };
  form.onkeydown = (e) => {
    if (!pending) return;
    if (e.key === 'Tab') {
      pending = null;
      paint();
      return;
    }
    e.preventDefault();
    if (e.repeat || e.isComposing) return;
    if (e.key === 'Escape') {
      pending = null;
      paint();
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)
      return paint('Premi un solo tasto senza modificatori.');
    try {
      const changed = pending;
      const swapped = Tasti.assign(draft, pending, e.code);
      pending = null;
      paint(
        swapped
          ? 'Scambiati ' + labels[changed] + ' e ' + labels[swapped] + '.'
          : labels[changed] + ' → ' + Tasti.label(e.code),
      );
    } catch (err) {
      paint(err.message + ' Prova una lettera, un numero, le frecce o Spazio.');
    }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (pending || submit.disabled) return;
    submit.disabled = true;
    try {
      await api('manage', { action: 'keys', keys: draft });
      if (form.isConnected) dialog.close();
      await refresh(true);
      toast('Tasti salvati nel profilo.');
    } catch (err) {
      submit.disabled = false;
      paint(err.message);
    }
  };
  paint();
  dialog.scrollTop = 0;
}
