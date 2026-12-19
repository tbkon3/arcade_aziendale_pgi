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
const faceTag = (i, flip = false, expr = 'normal') =>
  `<canvas class="avatar" width="264" height="270" data-face="${i}" data-flip="${+flip}" data-ex="${expr}" aria-label="${esc(COLLEGHI[i]?.name)}"></canvas>`;
function portraits(root = document) {
  for (const cv of root.querySelectorAll('canvas[data-face]')) {
    const ch = COLLEGHI[+cv.dataset.face];
    if (!ch) continue;
    const c = cv.getContext('2d');
    c.clearRect(0, 0, cv.width, cv.height);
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
    COLLEGHI.map(
      (c, i) =>
        `<button type="button" class="portrait ${i === current ? 'selected' : ''}" data-pick="${i}" ${disabled.includes(i) ? 'disabled' : ''}>${faceTag(i)}<span>${esc(c.short)}</span></button>`,
    ).join('') +
    '</div>'
  );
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
