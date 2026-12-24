'use strict';
const Party = (() => {
  const tv = location.pathname === '/tv',
    enabled = tv || location.pathname === '/party';
  const params = new URLSearchParams(location.search);
  let code = params.get('code'),
    s,
    prefs,
    costumes,
    lastKey,
    epoch = 0,
    busy = false,
    nextPoll,
    playing,
    waitUntil = 0,
    stopped = false,
    retryAt = 0;
  const me = () => s.people.find((p) => p.uid === s.me);

  const call = (action, body = {}) => api('party', { code, action, ...body });
  const options = (pairs, v) =>
    pairs
      .map(
        ([k, t]) =>
          `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(t)}</option>`,
      )
      .join('');
  const brand =
    '<div class="pgBrand"><img src="/logo-progaming.svg" alt="">PGI ARCADE <em>TV</em></div>';
  const error = (e) => toast(e.message);
  async function entry() {
    const data = await api('state');
    const screens = data.me.admin ? await call('screens') : [];
    const pin = params.get('pair');
    $('#lobby').innerHTML = `<section class="door stack">${brand}
   <h1>Entra in sala</h1>
   <p>Ciao ${esc(data.me.name)}! Usa le sei cifre sotto il QR giocatori. Il primo QR è riservato all’admin.</p>
   <form id="enterHall"><label>Codice giocatori<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required></label><button class="primary">Entra →</button></form>
   ${
     data.me.admin
       ? `<details ${pin ? 'open' : ''}><summary>Regia · Abbina una TV</summary>
   <p>Usa il primo codice per autorizzare la TV. Poi sullo schermo apparirà il QR per i giocatori.</p>
   <form id="pairTV"><label>Codice admin sulla TV<input name="pin" inputmode="numeric" required pattern="[0-9]{6}" maxlength="6" value="${esc(pin)}"></label>
   <label>Schermo<select name="mirror">${options([['', 'Nuova sala'], ...screens.map((v) => [v.code, 'Duplica ' + v.name + ' · ' + v.code])], '')}</select></label>
   <label>Nome nuova sala<input name="name" maxlength="30" value="Arena PGI"></label>
   <button class="primary">Autorizza TV e apri la regia</button></form>
   ${screens.map((h) => `<p><a href="/party?code=${h.code}">${esc(h.name)} · ${h.count} TV · ${h.code}</a> <button class="chip" data-close="${h.code}">Chiudi</button></p>`).join('')}</details>`
       : pin
         ? '<p>Chiedi a un amministratore di abbinare la TV prima di entrare.</p>'
         : ''
   }
   <a href="/">← Arcade</a></section>`;
    $('#enterHall').onsubmit = (e) => {
      e.preventDefault();
      location.href = '/party?code=' + e.target.elements.code.value;
    };
    if ($('#pairTV'))
      $('#pairTV').onsubmit = async (e) => {
        e.preventDefault();
        try {
          const res = await call('pair', Object.fromEntries(new FormData(e.target)));
          location.replace('/party?code=' + res.code);
        } catch (e) {
          error(e);
        }
      };
    document.querySelectorAll('[data-close]').forEach(
      (b) =>
        (b.onclick = async () => {
          if (confirm('Scollegare tutti gli schermi della sala?'))
            try {
              await call('close', { code: b.dataset.close });
              await entry();
            } catch (e) {
              error(e);
            }
        }),
    );
  }
  function settings() {
    const d = modal(`<form><h2>Il tuo gamepad</h2>
    <label>Direzione<select name="stick">${options(
      [
        [1, 'Joystick'],
        [0, 'Croce direzionale'],
      ],
      +prefs.stick,
    )}</select></label>
    <label>Mano<select name="left">${options(
      [
        [0, 'Movimento a sinistra'],
        [1, 'Movimento a destra'],
      ],
      +prefs.left,
    )}</select></label>
    <label>Dimensione pulsanti<input name="size" type="range" min="75" max="120" value="${prefs.size}"></label>
    <label>Altezza comandi<input name="offset" type="range" min="-12" max="12" value="${prefs.offset}"></label>
    <label>Vibrazione se disponibile<select name="vibrate">${options(
      [
        [1, 'Attiva'],
        [0, 'Disattiva'],
      ],
      +prefs.vibrate,
    )}</select></label>
    <p class="fine">Gamepad fisico sul dispositivo di gioco · A pugno, B calcio, X speciale, Y super, LB para in rissa, LT scatto. Se il browser richiede HTTPS, usa i comandi touch o la versione HTTPS della LAN.</p>
    <button class="primary">Salva nel profilo</button></form>`);
    d.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      const p = Object.fromEntries(new FormData(e.target));
      try {
        prefs = await api('manage', {
          action: 'pad',
          pad: {
            left: !!+p.left,
            stick: !!+p.stick,
            vibrate: !!+p.vibrate,
            size: +p.size,
            offset: +p.offset,
          },
        });
        d.close();
      } catch (e) {
        error(e);
      }
    };
  }
  function director() {
    const modes = [
      ['rumble', 'Rissa reale'],
      ['duel', 'Duello'],
      ['cpu', 'Contro il PC'],
      ['teams', 'Guerra tra reparti'],
      ['king', 'Re della collina'],
      ['boss', 'Boss aziendale'],
      ['cup', 'Torneo'],
    ];
    const d = modal(`<form><h2>Regia TV</h2>
    <label>Programma<select name="mode">${options(modes, s.mode)}</select></label>
    <p id="formatTip" class="fine"></p>
    <label data-for="rumble teams">Bot aggiuntivi<input name="bots" type="number" value="${s.bots}" min="0" max="13"></label>
    <label data-for="rumble">Ingresso<select name="batch">${options([[0, 'Tutti insieme'], ...Array.from({ length: 12 }, (_, i) => [i + 2, 'Ondate da ' + (i + 2)])], s.batch)}</select></label>
    <label data-for="cpu">Difficoltà<select name="level">${options(
      [
        [0, 'Facile'],
        [1, 'Normale'],
        [2, 'Difficile'],
      ],
      s.level,
    )}</select></label>
    <label data-for="cup">Torneo in corso<select name="tid">${options(s.options?.length ? s.options.map((t) => [t.id, t.name]) : [['', 'Avvia un torneo con spettatori']], s.tid)}</select></label>
    <label>Secondi di countdown<input name="wait" type="number" min="1" max="120" required value="${s.wait}"></label>
    <label data-for="rumble teams cpu king boss duel">Curva<select name="fun">${options(
      [
        [1, 'Reazioni e voti nelle risse'],
        [0, 'Disattivata'],
      ],
      +s.fun,
    )}</select></label>
    <button class="primary">Applica programma</button></form>
    <details><summary>Manda in onda · 14 secondi</summary><div class="row"><button class="chip" data-cue="table">Classifica</button><button class="chip" data-cue="awards">Premi assurdi</button><button class="chip" data-cue="demo">Esibizione</button><button class="chip" data-cue="auto">Torna in sala</button></div></details>
    <details><summary>Gestisci partecipanti</summary>${
      s.people
        .filter((p) => p.uid !== s.me)
        .map(
          (p) =>
            `<p>${esc(p.name)} <button class="chip" data-host="${p.uid}">Dai regia</button> <button class="chip" data-remove="${p.uid}">Rimuovi</button></p>`,
        )
        .join('') || '<p>In attesa di colleghi</p>'
    }</details>`);
    const form = d.querySelector('form');
    function adapt() {
      const mode = form.elements.mode.value;
      for (const label of d.querySelectorAll('[data-for]'))
        label.hidden = !label.dataset.for.split(' ').includes(mode);
      $('#formatTip').textContent = {
        teams: 'Da 4 a 14. Scegliete il reparto. I bot bilanciano le squadre.',
        boss: 'Tutti contro un boss gigante. Puoi scegliere il boss dai bot.',
        king: 'Chi vince resta. Chi perde va in fondo alla coda. Via 4 s dopo le conferme.',
        cup: 'Il prossimo match parte 4 s dopo le due conferme. Curva disattivata.',
        cpu: 'Un giocatore sfida il PC. Seleziona il rivale dai bot.',
        rumble: 'Fino a 14 lottatori totali. Le ondate più grandi del gruppo entrano insieme.',
        duel: 'I primi due si sfidano. Gli altri fanno il tifo.',
      }[mode];
    }
    form.onchange = adapt;
    adapt();
    form.onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(form));
      if (
        await action('program', {
          mode: f.mode,
          wait: +f.wait,
          bots: +f.bots,
          batch: +f.batch,
          level: +f.level,
          fun: !!+f.fun,
          tid: f.mode === 'cup' ? f.tid : undefined,
        })
      )
        d.close();
    };
    d.querySelectorAll('[data-cue]').forEach(
      (b) =>
        (b.onclick = async () => {
          if (await action('cue', { name: b.dataset.cue })) d.close();
        }),
    );
    for (const k of ['host', 'remove'])
      d.querySelectorAll('[data-' + k + ']').forEach(
        (b) =>
          (b.onclick = async () => {
            if (await action(k, { to: +b.dataset[k] })) d.close();
          }),
      );
  }
  function render() {
    const mine = me(),
      active = mine.slot >= 0,
      locked = s.clock !== null;
    const taken = s.people.filter((p) => p.uid !== s.me && p.slot >= 0).map((p) => p.pick);
    const disabled = s.picks.concat(s.unique ? taken : []);
    const list = s.people
      .map(
        (p) =>
          `<span class="chip">${p.queue ? 'Coda ' + p.queue : p.slot < 0 ? 'Curva' : 'P' + (p.slot + 1)} · ${esc(p.name)} ${p.ready ? '✓' : ''} ${!p.online ? 'Offline' : ''} ${p.uid === s.host ? '★' : ''}</span>`,
      )
      .join(' ');
    const key = JSON.stringify([
      s.mode,
      s.host,
      s.people,
      s.picks,
      s.batch,
      s.bots,
      s.match,
      s.message,
      s.last,
      s.streak,
      s.board?.phase,
      locked,
      s.game,
      s.live,
    ]);
    if (key === lastKey) {
      const clock = $('#partyClock');
      if (clock) clock.textContent = s.clock + ' s';
      return;
    }
    lastKey = key;
    const stageAllowed = s.rule === 'alternate' || (s.rule === 'first' && mine.slot === 0);
    const picked = mine.pick != null,
      open = $('.botPicker')?.open;
    const target = s.board?.matches.find((m) => m.id === s.match);
    const el = $('#lobby');
    el.innerHTML = `<div class="pocket stack">
    <div class="between">${brand}<button class="chip" id="exitTV">Esci</button></div>
    <div class="between"><div><p class="eyebrow">${esc(s.name)} · ${s.code}</p><h1>${esc(s.title)}</h1></div>
    <div class="row"><button id="padSet" class="chip">Gamepad</button>${s.admin ? '<button id="direct" class="primary">Regia</button>' : ''}</div></div>
    ${s.message ? '<b>' + esc(s.message) + '</b>' : ''}
    ${locked ? '<h2 id="partyClock">' + s.clock + ' s</h2>' : ''}
    ${target ? `<h3>${esc(target.a)} VS ${esc(target.b)}</h3>` : ''}
    ${s.streak ? `<h3>♛ ${esc(s.streak.name)} · ${s.streak.count} vittorie di fila</h3>` : ''}
    ${
      s.live || s.game
        ? '<h2>Collegamento al ring…</h2>'
        : active
          ? `
     <section class="playerPicker"><div class="pickTitle"><b class="pickStep" style="color:${PartyShow.color(mine.slot, s.mode === 'teams' ? mine.team : undefined)}">P${mine.slot + 1}</b><div><h2>${picked ? 'Giochi con ' + esc(COLLEGHI[mine.pick].short) : 'Scegli il tuo personaggio'}</h2><p>${esc(mine.name)} · ${mine.ready ? 'Pronto!' : 'Tocca un ritratto, poi conferma.'}</p></div></div>
     ${rosterGrid(mine.pick, disabled)}
     <div class="padFields"><label ${stageAllowed ? '' : 'hidden'}>Scenario<select id="stage">${options([[-1, 'Del lottatore'], [-2, 'Casuale'], ...Fondali.names.map((n, i) => [i, n])], mine.stage)}</select></label>
     ${
       s.mode === 'teams'
         ? `<label>Reparto<select id="side">${options(
             [
               [0, 'Arancio'],
               [1, 'Blu'],
             ],
             mine.team,
           )}</select></label>`
         : ''
     }
     ${
       picked && costumes[mine.pick]?.count >= 3
         ? `<label>Costume<select id="skin">${options(
             [
               [0, 'Base'],
               [1, Regia.premi[COLLEGHI[mine.pick].id].name],
             ],
             +mine.live,
           )}</select></label>`
         : ''
     }
     <button id="goPad" ${picked ? '' : 'disabled'} class="${mine.ready ? 'secondary' : 'primary'}">${mine.ready ? 'Annulla conferma' : 'Pronto ✓'}</button></div></section>`
          : '<p class="panel">' +
            (mine.queue
              ? 'Sei in coda · posizione ' +
                mine.queue +
                '. ' +
                (mine.queue === 1 ? 'La prossima sfida è tua!' : 'Guarda il match mentre aspetti.')
              : s.mode === 'cup'
                ? s.board?.awards
                  ? 'Torneo concluso.'
                  : 'Attendi la chiamata del tuo incontro.'
                : 'Sei in curva. Guarda la partita e fai il tifo!') +
            '</p>'
    }
    ${s.bots && s.admin && !locked && !s.game ? botPicker() : ''}
    ${s.admin && !s.game && !s.live && (s.mode !== 'cup' || target) ? `<div class="actions launch">${locked ? '<button id="cancel" class="secondary">Annulla timer</button>' : '<button id="start" class="primary">Avvia timer · ' + s.wait + ' s</button>'}<button id="now" class="secondary">Via subito</button></div>` : ''}
    <div><h3>${s.people.filter((p) => p.slot >= 0).length} in gara · ${s.bots} bot · ${s.people.filter((p) => p.ready).length} pronti</h3><div class="row">${list}</div></div>
    ${s.mode !== 'cup' && !locked && !s.game ? '<button class="secondary" id="swap">' + (mine.watch ? 'Torna a giocare' : 'Passa in curva') + '</button>' : ''}
    ${s.board?.awards ? Premi.panel(s.board.awards) : ''}
    ${
      s.admin && target && !locked
        ? `<label>Incontro in regia<select id="which">${options(
            s.board.matches.filter((m) => m.state === 'ready').map((m) => [m.id, m.a + ' vs ' + m.b]),
            s.match,
          )}</select></label>`
        : ''
    }
    </div>`;
    portraits(el);
    const on = (id, fn) => {
      if ($(id)) $(id).onclick = fn;
    };
    on('#exitTV', leave);
    on('#direct', director);
    on('#padSet', settings);
    on('#swap', () => action('watch'));
    for (const k of ['start', 'now', 'cancel']) on('#' + k, () => action(k));
    if ($('#which')) $('#which').onchange = (e) => action('match', { match: e.target.value });
    if ($('.botPicker')) {
      $('.botPicker').open = !!open;
      setBots(el, s.bots, s.picks, [mine.pick, ...taken], (picks) => action('bots', { picks }));
      if (!active) $('[data-back-player]').hidden = true;
    }
    const pick = (id, ready = false) =>
      action('pick', { pick: id, ready, stage: +$('#stage').value, team: +$('#side')?.value || 0 });
    for (const card of el.querySelectorAll('[data-pick],[data-bot]')) {
      const i = +(card.dataset.pick ?? card.dataset.bot);
      if (i === mine.pick) card.dataset.role = 'TU';
      else if (s.picks.includes(i)) card.dataset.role = 'BOT';
      else if (taken.includes(i) && card.disabled) card.dataset.role = 'LAN';
      if (card.hasAttribute('data-pick')) card.onclick = () => pick(i);
    }
    if ($('#stage'))
      for (const k of ['#stage', '#side'])
        if ($(k))
          $(k).onchange = () => {
            if (picked) pick(mine.pick);
          };
    if ($('#skin'))
      $('#skin').onchange = async (e) => {
        try {
          costumes[mine.pick] = await api('manage', {
            action: 'costume',
            pick: mine.pick,
            live: !!+e.target.value,
          });
          pick(mine.pick);
        } catch (e) {
          error(e);
        }
      };
    on('#goPad', () => {
      PartyPad.wake();
      pick(mine.pick, !mine.ready);
    });
    on('[data-action="replay"]', () => Premi.show({ awards: s.board.awards }));
  }
  function crowd() {
    const key = s.vote?.choice || '';
    if (!s.canReact || !playing) {
      $('#curve')?.remove();
      return;
    }
    if ($('#curve')?.dataset.vote === key) {
      if ($('#voteTime')) $('#voteTime').textContent = s.vote.seconds;
      return;
    }
    $('#curve')?.remove();
    const panel = document.createElement('section');
    panel.id = 'curve';
    panel.dataset.vote = key;
    panel.innerHTML = `<div>${PartyShow.emojis.map((e, i) => '<button data-react="' + i + '">' + e + '</button>').join('')}</div>
    ${
      s.vote
        ? `<div>Vota · <b id="voteTime">${s.vote.seconds}</b>s ${[
            ['coffee', 'Caffè + super'],
            ['cake', 'Torta + vita'],
            ['rush', 'Turbo'],
          ]
            .map(
              ([k, t]) =>
                '<button class="' +
                (key === k ? 'voted' : '') +
                '" data-vote="' +
                k +
                '">' +
                t +
                '</button>',
            )
            .join('')}</div>`
        : ''
    }`;
    ($('#audienceTools') || document.body).append(panel);
    panel
      .querySelectorAll('[data-react]')
      .forEach((b) => (b.onclick = () => action('react', { value: +b.dataset.react })));
    panel
      .querySelectorAll('[data-vote]')
      .forEach((b) => (b.onclick = () => action('vote', { value: b.dataset.vote })));
  }
  function reset() {
    const old = connection;
    connection = null;
    old?.close();
    PartyPad.stop();
    $('#curve')?.remove();
    $('#audienceTools')?.remove();
    document.body.classList.remove('hasPad');
    room = null;
    playing = null;
    watching = false;
    meta = null;
    duelGame = null;
    rissa = null;
    view('lobby');
    lastKey = null;
    PartyShow.reset();
    $('#lobby').innerHTML = '';
  }
  function connect(id, spectator) {
    if (playing === id || performance.now() < retryAt) return;
    $('dialog')?.close();
    Premi.hide();
    room = id;
    playing = id;
    watching = spectator;
    $('#lobby').innerHTML =
      '<div class="door"><h2>In collegamento…</h2><p>Ultimo controllo agli auricolari di Lescio.</p></div>';
    listen();
  }
  function refresh(data) {
    s = data;
    if (stopped) return;
    if (!tv && !me()) {
      location.replace('/party');
      return;
    }
    if (performance.now() < waitUntil) return;
    if (screen === 'finish') reset();
    const target = s.play ? s.game : s.live;
    if (playing && playing !== target) {
      if (!target && screen === 'board') {
        // Il risultato viaggia sul flusso della partita, separato dal polling.
        const old = playing;
        setTimeout(() => {
          if (playing === old && !s.game && !s.live && screen === 'board') reset();
        }, 1300);
        return;
      }
      reset();
    }
    if (target) connect(target, !s.play);
    if (!playing && screen === 'lobby') {
      if (tv) PartyShow.tv(s);
      else render();
    }
    if (tv || screen === 'board') PartyShow.signals(s);
    if (!tv) {
      const position = $('#audienceQueue');
      if (position) {
        const queue = me()?.queue;
        const label = queue ? 'In coda · ' + queue + '°' : '';
        if (position.textContent !== label) position.textContent = label;
      }
      crowd();
    }
  }
  async function action(type, body = {}) {
    if (busy) return false;
    busy = true;
    ++epoch;
    try {
      const data = await call(type, body);
      if (type !== 'leave') refresh(data);
      return true;
    } catch (e) {
      error(e);
      lastKey = null;
      return false;
    } finally {
      busy = false;
    }
  }
  function showEntryError(text) {
    $('#lobby').innerHTML =
      '<section class="door stack"><h2>' +
      esc(text) +
      '</h2><a class="primary" href="/party">Scegli sala</a></section>';
  }
  async function poll() {
    const n = epoch;
    try {
      if (!busy) {
        const result = tv ? await fetch('/api/tv') : null;
        if (result?.status === 401) return location.reload();
        const data = tv ? await result.json() : await call('sync');
        if (data.pin) return location.reload();
        if (!busy && n === epoch) refresh(data);
        PartyPad.link('');
      }
    } catch (e) {
      if (/Rientra nella sala|Sala non trovata/.test(e.message)) {
        reset();
        showEntryError(e.message);
        return;
      }
      PartyPad.link('Riconnessione…');
      if (tv && $('#tvName')) $('#tvName').textContent = 'Ripristino rete…';
      if (!(e instanceof TypeError && e.message === 'Failed to fetch')) console.error(e);
    }
    if (!stopped) nextPoll = setTimeout(poll, playing ? 750 : 600);
  }
  async function mount() {
    document.body.classList.add(tv ? 'broadcast' : 'pgiPhone');
    $('#bar').hidden = true;
    if (!tv && !Snd.isMuted()) Snd.toggleMute();
    try {
      if (!tv) {
        if (!code) {
          await entry();
          return;
        }
        const data = await call('join');
        prefs = data.pad;
        costumes = data.costumes;
        Input.configure(data.keys);
        refresh(data);
      }
      await poll();
    } catch (e) {
      console.error(e);
      showEntryError(e.message);
    }
  }
  async function leave() {
    if (screen === 'board' && !watching) {
      if (!confirm('Lasciare l’incontro? Nei duelli la vittoria andrà al rivale.')) return;
      try {
        await sendPlay('leave');
        connection?.close();
      } catch (e) {
        error(e);
        return;
      }
    }
    if (await action('leave')) {
      clearTimeout(nextPoll);
      reset();
      location.href = '/';
    }
  }
  function begin(m) {
    if (!tv && !watching) PartyPad.start(m, App.slot, prefs, action, leave);
    if (watching && !tv) {
      const tools = document.createElement('div');
      tools.id = 'audienceTools';
      tools.innerHTML =
        '<button id="audienceExit">← Esci</button><span id="audienceQueue" role="status"></span>';
      tools.querySelector('button').onclick = leave;
      if ($('#curve')) tools.append($('#curve'));
      document.body.append(tools);
    }
  }
  function finished(m, winner) {
    connection?.close();
    PartyPad.stop();
    $('#curve')?.remove();
    $('#audienceTools')?.remove();
    view('finish');
    playing = null;
    const name =
      m.winningTeam == null
        ? winner.name
        : s.mode === 'boss'
          ? m.winningTeam
            ? 'Il boss'
            : 'La squadra'
          : ['Team Arancio', 'Team Blu'][m.winningTeam];
    const result = m.score ? m.score.join(' – ') : '★ ' + s.title;
    $('#finish').innerHTML =
      `<section class="door stack"><h2>Vince ${esc(name)}</h2><strong>${esc(result)} · Ritorno in sala…</strong></section>`;
    waitUntil = performance.now() + (m.awards ? 6300 : 3900);
    Snd.say(COLLEGHI[winner.pick].lines.win, { actor: COLLEGHI[winner.pick] });
    Premi.show({ winner: { ...winner, name }, awards: m.awards, title: 'Vince ' + name, result });
  }
  function recover(text) {
    reset();
    if (/altra scheda/.test(text)) {
      stopped = true;
      clearTimeout(nextPoll);
      ++epoch;
      showEntryError(text);
      return;
    }
    toast(text);
    retryAt = performance.now() + 2200;
  }
  function skipFrame() {
    return !watching && PartyPad.update();
  }
  return {
    tv,
    enabled,
    mount,
    begin,
    finished,
    recover,
    skipFrame,
    idle: PartyShow.idle,
    paint: (c, t) => PartyShow.paint(c, t, s),
  };
})();
