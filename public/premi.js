'use strict';
// Lo stesso podio appare sul tabellone, nella finale e per il pubblico in diretta.
const Premi = (() => {
  let current, frame, timeout;
  function podium(awards) {
    const places = awards.podium;
    const steps = [2, 1, 3].map((place) => {
      const users = places.filter((p) => p.place === place);
      if (!users.length) return '';
      return `<div class="step rank-${place}">
        <div class="faces">${users.map((p) => faceTag(p.pick ?? p.avatar, place === 3, 'win', p.live)).join('')}</div>
        <div class="plinth"><b>${place}°</b>
        <strong>${users.map((p) => esc(p.name) + (p.pick != null ? '<small>' + esc(COLLEGHI[p.pick].short) + '</small>' : '')).join('<br>')}</strong>
        ${users.length > 1 ? '<small>Pari merito</small>' : ''}</div>
      </div>`;
    });
    return `<div class="rostrum" aria-label="Podio">${steps.join('')}</div>`;
  }
  function panel(awards) {
    return `<section class="notice champions"><h2>Podio del torneo</h2>${podium(awards)}
      <button class="chip" data-action="replay">Rivedi la premiazione</button></section>`;
  }
  function hide() {
    if (!current) return;
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    current.close();
    current.remove();
    current = null;
  }
  function dance(canvas, ch, still) {
    const ctx = canvas.getContext('2d'),
      start = performance.now();
    function draw(now) {
      const seconds = (now - start) / 1000;
      const t = still ? 0 : seconds * 8;
      const jump = still ? 0 : Math.max(0, Math.sin(t));
      const p = basePose();
      p.fa = [-1.94 - Math.sin(t) * 0.16, -0.28];
      p.ba = [1.99 + 0.17 * Math.sin(t), 0.27];
      p.lean = Math.sin(t * 0.5) * 0.09;
      p.tilt = 0.09 * Math.cos(t);
      p.fl = [0.24 + jump * 0.35, -0.3 - jump * 0.35];
      p.bl = [-0.26 - jump * 0.3, -0.25];
      ctx.clearRect(0, 0, 600, 600);
      ctx.save();
      ctx.scale(2, 2);
      ctx.beginPath();
      ctx.ellipse(150, 274, 54 - jump * 12, 8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#101010aa';
      ctx.fill();
      ctx.translate(150, 271 - 35 * jump);
      drawBody(ctx, ch, p, { time: seconds * 60, expr: 'win' });
      ctx.restore();
      if (!still) frame = requestAnimationFrame(draw);
    }
    draw(start);
  }
  function show({ winner, title, result, awards }) {
    hide();
    const still = Movimento.calm;
    const d = (current = document.createElement('dialog'));
    d.className = 'ceremony';
    d.setAttribute('aria-label', awards ? 'Premiazione del torneo' : 'Vittoria');
    const name = awards?.podium[0].name ?? winner.name;
    d.innerHTML = `<div class="party" aria-hidden="true"></div>
      <section class="stage">
        <p class="sash">${esc(awards ? 'Campione del torneo' : title)}</p>
        <h2>${esc(name)}</h2>
        ${
          awards
            ? `<p class="cup-title">${esc(awards.name)}</p><img class="trophy" src="/trofeo.svg" alt="">${podium(awards)}`
            : `<div class="salute"><canvas width="600" height="600"></canvas><img class="trophy" src="/trofeo.svg" alt=""></div>`
        }
        ${result ? `<p class="tally">${awards ? 'Finale · ' : ''}${esc(result)}</p>` : ''}
        <button type="button">Continua →</button>
      </section>`;
    document.body.append(d);
    const colors = ['#f97316', '#ffad68', '#ffffff', '#fff5ed'];
    if (!still)
      for (let i = 0; i < 78; i++) {
        const piece = document.createElement('i');
        piece.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % 4]};animation-delay:-${Math.random() * 3}s;animation-duration:${2 + Math.random() * 2}s`;
        d.firstChild.append(piece);
      }
    if (awards) portraits(d);
    else dance(d.querySelector('canvas'), Regia.costume(COLLEGHI[winner.pick], winner.live), still);
    d.oncancel = (e) => {
      e.preventDefault();
      hide();
    };
    d.querySelector('button').onclick = hide;
    d.addEventListener('keydown', (e) => e.stopPropagation());
    d.showModal();
    timeout = setTimeout(hide, awards ? 5200 : 3000);
  }
  return { show, hide, panel, active: () => !!current };
})();
