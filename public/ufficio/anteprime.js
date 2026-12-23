{
  const EXPR = [
    ['normal', 'Normale'],
    ['attack', 'Attacco'],
    ['ult', 'Ultimate'],
    ['hurt', 'Colpito'],
    ['win', 'Vittoria'],
    ['ko', 'KO'],
  ];
  const POSES = {
    normal: { fa: [0.3, 0.9], ba: [0.15, 0.8], fl: [0.32, -0.35], bl: [-0.28, -0.2], lean: 0 },
    attack: { fa: [1.57, 0.02], ba: [-0.2, 1.6], fl: [0.55, -0.25], bl: [-0.5, 0], lean: 0.22 },
    hurt: {
      fa: [-0.6, 0.9],
      ba: [-0.9, 0.7],
      fl: [0.1, -0.3],
      bl: [-0.45, -0.2],
      lean: -0.3,
      tilt: -0.25,
    },
    win: { fa: [0.6, 1.2], ba: [-2.75, -0.25], fl: [0.5, -0.8], bl: [-0.3, -0.6], lean: 0 },
    ko: {
      fa: [0.2, 0.3],
      ba: [0.1, 0.4],
      fl: [0.25, -0.6],
      bl: [-0.2, -0.7],
      lean: -0.15,
      tilt: 0.35,
      y: 10,
    },
  };
  POSES.ult = POSES.win;
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const state = COLLEGHI.map(() => 'normal');
  const grid = document.getElementById('grid'),
    bar = document.getElementById('bar');
  bar.innerHTML = EXPR.map(
    ([k, n]) =>
      `<button type="button" data-e="${k}" class="${k === 'normal' ? 'on' : ''}">${n}</button>`,
  ).join('');
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    state.fill(b.dataset.e);
    bar.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
  });
  const pips = (v, col) =>
    '<span class="pips">' +
    [0, 1, 2, 3, 4].map((i) => `<i style="background:${i < v ? col : ''}"></i>`).join('') +
    '</span>';
  grid.innerHTML = ordineLottatori
    .map((i) => {
      const c = COLLEGHI[i];
      return `
    <article class="card" style="border-color:#101010">
      <canvas width="640" height="760" data-i="${i}" aria-label="Caricatura di ${esc(c.who)}"></canvas>
      <div class="info">
        <div class="name" style="color:#f97316">${esc(c.name)}</div>
        <div class="who">${esc(c.who)} · ${esc(c.role)}</div>
        <div class="nick">${esc(c.nick)}</div>
        <p class="bio">${esc(c.bio)}</p>
        <div class="stats"><span>FORZA</span>${pips(c.stats.forza, '#f97316')}<span>VELOCITÀ</span>${pips(c.stats.velocita, '#f97316')}<span>GITTATA</span>${pips(c.stats.gittata, '#f97316')}</div>
        <div class="move"><span class="k l">L</span><b>${esc(c.specialName)}</b>: ${esc(c.specialDesc)}</div>
        <div class="move"><span class="k">I</span><b>${esc(c.ultName)}</b>: ${esc(c.ultDesc)}</div>
      </div>
    </article>`;
    })
    .join('');
  const canvases = [...grid.querySelectorAll('canvas')];
  canvases.forEach((cv) =>
    cv.addEventListener('click', () => {
      const i = +cv.dataset.i,
        k = EXPR.findIndex((e) => e[0] === state[i]);
      state[i] = EXPR[(k + 1) % EXPR.length][0];
    }),
  );
  let t = 0,
    zoom = false,
    flip = false;
  const zoomButton = document.querySelector('#zoom');
  zoomButton.onclick = () => {
    zoom = !zoom;
    zoomButton.textContent = zoom ? 'Figura intera' : 'Primo piano';
  };
  document.querySelector('#flip').onclick = () => (flip = !flip);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame() {
    t++;
    canvases.forEach((cv) => {
      const i = +cv.dataset.i;
      const c = COLLEGHI[i],
        ctx = cv.getContext('2d'),
        ex = state[i];
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, 320, 380);
      const g = ctx.createRadialGradient(160, 210, 20, 160, 210, 220);
      g.addColorStop(0, '#f97316');
      g.addColorStop(1, '#202020');
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 320, 380);
      ctx.globalAlpha = 1;
      if (zoom) {
        drawPortraitHead(ctx, c, 160, 197, (c.id === 'salsa' ? 96 : 105) / c.look.headR, flip, ex, t);
        return;
      }
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(160, 362, 70, 11, 0, 0, TAU);
      ctx.fill();
      const P = Object.assign({ y: 0, tilt: 0, sx: 1, sy: 1 }, JSON.parse(JSON.stringify(POSES[ex])));
      const b = reduce ? 0 : Math.sin(t * 0.08 + i);
      P.y = (P.y || 0) + b * 2;
      P.fa[0] += b * 0.04;
      ctx.save();
      const punch = ex === 'attack',
        s = punch ? 1.19 : 1.28;
      ctx.translate(flip ? (punch ? 210 : 170) : punch ? 110 : 150, 356);
      ctx.scale(flip ? -s : s, s);
      drawBody(ctx, c, P, { time: t, expr: ex, idle: !reduce && ex === 'normal', electric: 0 });
      ctx.restore();
    });
    requestAnimationFrame(frame);
  }
  frame();
}
