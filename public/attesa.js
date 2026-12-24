'use strict';
// L'area di attesa non trasmette input e non usa i timer del server.
const Attesa = (() => {
  let arrival = null;
  let chosen = null,
    pending = null,
    hover = null,
    last = null,
    start = 0,
    voiceTime = -Infinity;
  let previous = 0,
    nextDraw = 0,
    round = 0;
  let y = 0,
    velocity = 0,
    score = 0,
    best = 0,
    spin = 0,
    message = 'Fai volare la tazza!',
    stamp = 0;
  const jokes = [
    'Il collega sta cercando il tasto «Entra».',
    'L’avversario è in pausa caffè. Da lunedì.',
    'La stampante ha chiesto il cambio.',
    'Il badge non passa. Il pugno sì.',
    'La riunione è stata spostata sul ring.',
  ];
  function html() {
    return `<section class="warmup"><canvas width="480" height="271" id="warm" aria-hidden="true"></canvas>
      <div class="audition"><span id="role"></span><h2 id="who"></h2><p id="quote"></p></div>
      <button id="espresso" type="button" aria-label="Fai rimbalzare la tazza prima che tocchi terra">
        <img src="/tazza.svg" alt="" draggable="false"><span id="coffeeHint"></span><b id="coffeeScore"></b>
      </button></section>`;
  }
  // La scelta del fondale resta locale finché non viene scelto il lottatore.
  let choice = -1;
  let previewStage;
  const firstPlayer = (m) => (m.official ? m.people.find((p) => p.uid === m.official.a) : m.people[0]);
  function stageHtml(m, me) {
    const allowed = StageMenu.canPick(m.stageRule, me === firstPlayer(m) ? 0 : 1);
    if (me.pick !== null && me.stage != null) choice = me.stage;
    const options = StageMenu.choices()
      .map((i) => {
        const title = i === -1 ? 'Del personaggio' : i === -2 ? 'Casuale' : StageMenu.name(i);
        return `<option value="${i}" ${choice === i ? 'selected' : ''}>${esc(title)}</option>`;
      })
      .join('');
    const note =
      allowed && me.pick === null && m.kind !== 'rumble'
        ? 'Scegli lo scenario prima di toccare un ritratto.'
        : allowed && me.ready
          ? 'Annulla la conferma per cambiarlo.'
          : '';
    return `<section class="stagePicker">
      <canvas width="288" height="162" aria-hidden="true" id="stageThumb"></canvas>
      <div><h3 id="stageTitle"></h3><p class="fine">${StageMenu.description(m.stageRule, m.kind === 'rumble')} ${note}</p></div>
      ${allowed ? `<label>Scenario<select id="stageChoice" ${me.ready ? 'disabled' : ''}>${options}</select></label>` : ''}
    </section>`;
  }
  function mountStage(m, me, update) {
    const select = document.getElementById('stageChoice');
    let lastStage;
    previewStage = (index) => {
      const first = firstPlayer(m);
      const current =
        m.stageRule === 'first' && me !== first
          ? StageMenu.stage(m.stageRule, 0, first?.stage ?? -1, first?.pick ?? null)
          : StageMenu.stage(m.stageRule, m.people.indexOf(me), choice, index);
      if (current === lastStage) return;
      lastStage = current;
      const thumb = document.getElementById('stageThumb');
      StageMenu.preview(thumb.getContext('2d'), current ?? -1, 0, 0, thumb.width, thumb.height);
      document.getElementById('stageTitle').textContent = StageMenu.name(current);
    };
    if (select)
      select.onchange = async () => {
        const before = choice;
        choice = +select.value;
        previewStage(me.pick ?? hover ?? last);
        if (me.pick === null) return;
        select.disabled = true;
        try {
          await update(choice);
        } catch (e) {
          if (!select.isConnected) return;
          select.disabled = false;
          choice = before;
          select.value = String(choice);
          previewStage(me.pick);
          toast(e.message);
        }
      };
    previewStage(me.pick ?? last);
  }
  function tap() {
    Snd.init();
    if (velocity > 0) return;
    const now = performance.now();
    if (now - stamp < 120) return;
    stamp = now;
    velocity = Math.sqrt(2 * 440 * Math.max(12, 72 - y));
    score++;
    best = Math.max(score, best);
    message =
      score === 1
        ? 'Tocca in discesa!'
        : score % 10 === 0
          ? 'Caffè per tutti!'
          : score % 5 === 0
            ? 'Triplo espresso!'
            : score >= 3
              ? 'Nervi saldi!'
              : 'Doppio!';
    Snd.sfx(score % 5 === 0 ? 'bell' : 'select');
  }
  function render(now) {
    const cv = document.getElementById('warm');
    if (!cv || now < nextDraw) return;
    nextDraw = now + 1000 / 30;
    const idle = Math.floor(now / 4200);
    const late = arriving(now);
    const index = late ? chosen : (hover ?? chosen ?? (reduced ? 0 : idle % COLLEGHI.length));
    const ch = COLLEGHI[index];
    if (previewStage) previewStage(chosen ?? index);
    if (last !== index) {
      last = index;
      start = now;
    }
    const selected = index === chosen;
    const key = [index, chosen, hover, idle].join('-');
    if (cv.dataset.display !== key) {
      cv.dataset.display = key;
      document.getElementById('who').textContent = ch.name;
      document.getElementById('role').textContent = selected
        ? 'La tua scelta'
        : hover !== null
          ? 'In anteprima'
          : 'Scegli il tuo personaggio';
      document.getElementById('quote').textContent =
        selected || hover !== null ? '«' + ch.lines.pick + '»' : jokes[idle % jokes.length];
      cv.closest('section').classList.toggle('picked', selected);
    }
    Entrate.draw(
      cv.getContext('2d'),
      ch,
      late ? (now - arrival.start) * 0.06 : (now - start) * 0.06,
      0,
      0,
      cv.width,
      cv.height,
      false,
      late,
    );
    const dt = Math.max(0, Math.min(0.06, (now - previous) / 1000));
    previous = now;
    if (velocity || y > 0) {
      velocity -= 440 * dt;
      y += velocity * dt;
      if (y <= 0) {
        y = 0;
        velocity = 0;
        message = score >= 4 ? 'Pausa meritata!' : 'Caffè versato!';
        score = 0;
        spin = 0;
      } else spin += dt * 350;
    }
    const cup = document.querySelector('#espresso img');
    if (!reduced)
      cup.style.transform =
        'translateY(' +
        (-Math.min(y, 75) * (cup.width < 50 ? 0.13 : 0.83) + (y ? 0 : Math.sin(now * 0.004) * 3)) +
        'px) rotate(' +
        (spin + Math.sin(now * 0.004) * 6) +
        'deg)';
    const tag = score ? '× ' + score : best ? 'Record ' + best : 'Tocca qui';
    const hint = score && velocity <= 0 ? 'Ora!' : message;
    cup.parentElement.classList.toggle('catchable', hint === 'Ora!');
    if (
      tag !== document.getElementById('coffeeScore').textContent ||
      hint !== document.getElementById('coffeeHint').textContent
    ) {
      document.getElementById('coffeeScore').textContent = tag;
      document.getElementById('coffeeHint').textContent = hint;
    }
  }
  function mount(pick) {
    previewStage = null;
    if (pending !== null && pick === pending) {
      arrival = Entrate.ritardo(COLLEGHI[pick])
        ? { start: performance.now(), actor: COLLEGHI[pick] }
        : null;
      Entrate.speak(COLLEGHI[pick]);
      voiceTime = performance.now();
      last = null;
      pending = null;
    }
    chosen = pick;
    hover = null;
    for (const card of document.querySelectorAll('#lobby [data-pick]')) {
      const over = () => {
        if (!card.disabled) hover = Number(card.dataset.pick);
      };
      card.onpointerenter = over;
      card.onfocus = over;
      card.onblur = card.onpointerleave = () => {
        hover = null;
      };
    }
    document.getElementById('espresso').onclick = tap;
    nextDraw = 0;
    render(performance.now());
  }
  function arriving(now) {
    return arrival && (now - arrival.start) * 0.06 < 100;
  }
  function intro(c, now) {
    if (!arriving(now)) return;
    Entrate.draw(c, arrival.actor, (now - arrival.start) * 0.06, 440, 144, 400, 226, false, true);
  }
  function startMatch(duel) {
    if (!duel) arrival = null;
    choice = -1;
    previewStage = null;
    if (!duel || performance.now() - voiceTime > 2600) Snd.stopLine();
    chosen = pending = hover = last = null;
    score = velocity = y = spin = 0;
    message = 'Fai volare la tazza!';
    voiceTime = -Infinity;
  }
  function clock(n) {
    if (n === round) return;
    round = n;
    if (n > 0 && n <= 3) Snd.sfx('tick');
  }
  return {
    html,
    stageHtml,
    mountStage,
    stage: () => choice,
    mount,
    render,
    startMatch,
    intro,
    clock,
    pick: (i) => {
      pending = i;
    },
  };
})();
