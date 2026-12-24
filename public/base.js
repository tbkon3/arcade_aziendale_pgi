'use strict';
const $ = (s) => document.querySelector(s),
  esc = (s) => String(s ?? '').replace(/[<>"'&]/g, (k) => '&#' + k.charCodeAt(0) + ';');
async function api(url, data) {
  const r = await fetch(
    '/api/' + url,
    data
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }
      : {},
  );
  if (r.status === 401) {
    location.reload();
    throw Error('Accedi di nuovo.');
  }
  const obj = await r.json();
  if (!r.ok) throw Error(obj.error || 'Errore di rete.');
  return obj;
}
let toastT;
function toast(message) {
  const t = $('.toast');
  t.hidden = false;
  t.textContent = message;
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.hidden = true), 4200);
}
const faceTag = (i, flip = false, expr = 'normal', costume = false) =>
  `<canvas class="avatar" width="264" height="270" data-face="${i}" data-costume="${+costume}" data-flip="${+flip}" data-ex="${expr}" aria-label="${esc(COLLEGHI[i]?.name)}"></canvas>`;
function portraits(root = document) {
  for (const cv of root.querySelectorAll('canvas[data-face]')) {
    const base = COLLEGHI[+cv.dataset.face];
    const ch = base && Regia.costume(base, !!+cv.dataset.costume);
    if (!ch) continue;
    if (cv.closest('.mug,.standing-fighter')) {
      cv.width = 88;
      cv.height = 90;
    }
    const c = cv.getContext('2d');
    c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(cv.width / 264, 0, 0, cv.height / 270, 0, 0);
    drawPortraitHead(
      c,
      ch,
      130,
      148,
      (ch.id === 'olivari' ? 83 : 90) / ch.look.headR,
      !!+cv.dataset.flip,
      cv.dataset.ex,
      6,
    );
  }
}
function rosterGrid(current, disabled = []) {
  return (
    '<div class="portraits">' +
    ordineLottatori
      .map(
        (i) =>
          `<button type="button" class="portrait ${i === current ? 'selected' : ''}" data-pick="${i}" ${disabled.includes(i) ? 'disabled' : ''}>${faceTag(i)}<span>${esc(COLLEGHI[i].short)}</span></button>`,
      )
      .join('') +
    '</div>'
  );
}
function botPicker() {
  return `<details class="botPicker">
    <summary class="pickTitle">
      <b class="pickStep" aria-hidden="true">02</b>
      <div><strong>Avversari bot</strong>
      <p>Li guida il PC · <span></span></p></div>
      <b class="botAction">Scegli i bot</b>
    </summary>
    <p class="fine">Scelta facoltativa. Tocca un ritratto per aggiungere o togliere un bot. Gli altri vengono sorteggiati tra i personaggi liberi. Puoi farlo anche prima di scegliere il tuo.</p>
    <div class="botGrid">${ordineLottatori.map((i) => `<button type="button" class="portrait" data-bot="${i}" title="${esc(COLLEGHI[i].name)}">${faceTag(i)}<span>${esc(COLLEGHI[i].short)}</span></button>`).join('')}</div>
    <div class="row botButtons"><button class="chip" type="button" data-shuffle>Tutti casuali ↻</button>
    <button class="chip" type="button" data-back-player>↑ Il tuo personaggio</button></div>
  </details>`;
}
function setBots(root, max, picks, taken, change) {
  const box = root.querySelector('.botPicker');
  if (!box) return;
  box.querySelector('[data-back-player]').onclick = () => {
    box.open = false;
    const picker = root.querySelector('.playerPicker');
    picker.scrollIntoView({ block: 'center' });
    const card = picker.querySelector('.selected') ?? picker.querySelector('[data-pick]:enabled');
    card?.focus({ preventScroll: true });
  };
  const random = max - picks.length;
  box.querySelector('summary span').textContent = [
    picks.length && picks.length + (picks.length === 1 ? ' scelto' : ' scelti'),
    random && random + (random === 1 ? ' casuale' : ' casuali'),
  ]
    .filter(Boolean)
    .join(' · ');
  const clear = box.querySelector('[data-shuffle]');
  clear.disabled = !picks.length;
  clear.onclick = () => change([]);
  for (const button of box.querySelectorAll('[data-bot]')) {
    const id = +button.dataset.bot,
      selected = picks.includes(id);
    button.disabled = taken.includes(id) || (!selected && picks.length >= max);
    button.setAttribute('aria-pressed', String(selected));
    button.classList.toggle('selected', selected);
    button.onclick = () => change(selected ? picks.filter((k) => k !== id) : [...picks, id]);
  }
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Link copiato.');
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    document.body.append(field);
    field.select();
    const ok = document.execCommand('copy');
    field.remove();
    if (!ok) prompt('Copia il link', text);
    else toast('Link copiato.');
  }
}
function modal(body) {
  const d = $('dialog');
  d.innerHTML = '<button class="close" aria-label="Chiudi" type="button">×</button>' + body;
  d.querySelector('.close').onclick = () => d.close();
  portraits(d);
  if (!d.open) d.showModal();
  return d;
}
const roomUrl = (mid) => '/partita.html?room=' + mid;
