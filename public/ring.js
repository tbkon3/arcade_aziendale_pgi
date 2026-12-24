'use strict';
const params = new URLSearchParams(location.search),
  localMode = params.get('mode');
let room = Party.enabled ? null : params.get('room'),
  watching = !!room && params.get('watch') === '1';
App.slot = 0;
const relay = room || Party.enabled ? null : new Trasmissione($('#cast'));
let connection,
  uid,
  conn,
  lobby,
  meta,
  rissa,
  duelGame,
  screen,
  frames = 0,
  seq = 0,
  oldMask = -1,
  lastInput = 0,
  animation = 0;
const touch = matchMedia('(any-pointer:coarse)').matches || navigator.maxTouchPoints > 0;
const $board = $('#board'),
  $info = $('#info'),
  $pad = $('#touch');
function view(id) {
  screen = id;
  for (const k of ['lobby', 'board', 'finish']) $('#' + k).hidden = k !== id;
  document.body.classList.toggle('running', id === 'board');
  if (id !== 'board') {
    $pad.hidden = true;
    $('#pause').hidden = true;
    Snd.stopMusic();
    scrollTo(0, 0);
  } else fit();
}
function hold(s) {
  $('#hold').textContent = s;
  $('#hold').hidden = !s;
}
const sendPlay = (action, body = {}) => api('play', { room, conn, action, ...body });
function failed(text) {
  if (Party.enabled) return Party.recover(text);
  if (connection) connection.close();
  view('finish');
  $info.textContent = 'Stanza chiusa';
  $('#finish').innerHTML =
    `<div class="panel stack"><h2>Partita non disponibile</h2><p>${esc(text)}</p><div class="row"><a class="primary" href="/">Torna all’arcade</a><a href="/#tornei" class="secondary">Tornei</a><button class="chip" id="retry">Riprova</button></div></div>`;
  $('#retry').onclick = () => location.reload();
}
function showClock(seconds) {
  const box = $('#countdown');
  if (!box) return;
  const ticking = seconds !== null,
    duration = lobby.duration;
  Attesa.clock(seconds);
  box.classList.toggle('urgent', ticking && seconds <= 5);
  $('#seconds').textContent = (seconds ?? duration) + ' s';
  const { needed } = FormatoRissa.plan(lobby.format, lobby.people.length);
  $('#clockText').textContent = ticking
    ? 'Partenza automatica'
    : needed
      ? 'In attesa di ' + needed + (needed === 1 ? ' collega' : ' colleghi')
      : 'In attesa della scelta';
  $('#track').style.width = ((seconds ?? duration) / duration) * 100 + '%';
  $info.textContent = ticking
    ? 'Rissa · Via tra ' + seconds + ' s'
    : needed
      ? 'Rissa · Attesa colleghi'
      : 'Rissa · Scegli il personaggio';
}
function rumbleSummary(m, confirmed) {
  const f = m.format,
    lan = m.people.length;
  const { free, cpu, needed, total, first } = FormatoRissa.plan(f, lan);
  const target = needed ? total + needed : total;
  const rule =
    f.empty === 'fill'
      ? 'Un bot per ogni posto vuoto alla partenza.'
      : f.empty === 'wait'
        ? 'Il timer richiede tutti i posti LAN occupati.'
        : 'I posti vuoti restano liberi.';
  const intro = needed ? 'Con il minimo di giocatori' : 'Se si parte ora';
  const wave =
    target > f.groupSize && f.groupSize
      ? `Entrano in ${needed ? f.groupSize : first} subito, poi fino a ${f.groupSize} ogni ${FormatoRissa.waveLabel} in ordine casuale.`
      : 'Entrano tutti insieme.';
  return `<div class="roomStats">
    <div><b>${lan}/${f.lan}</b><span>Collegati in LAN</span></div>
    <div><b>${free}</b><span>Posti LAN liberi</span></div>
    <div><b>${cpu}</b><span>${f.empty === 'fill' ? 'Bot previsti' : 'Bot fissi'}</span></div>
    <div><b>${confirmed}/${lan}</b><span>Pronti in LAN</span></div>
    </div><p class="roomRule"><strong>${intro} · ${target} lottatori.</strong> ${wave} ${free ? rule : ''}</p>`;
}
function rumblePicks(m, me, taken, host) {
  const { bots, picks } = m.format;
  const { needed } = FormatoRissa.plan(m.format, m.people.length);
  const chosen = me.pick !== null;
  const hint = chosen
    ? 'Segui la freccia arancione sul ring.'
    : m.seconds !== null
      ? 'Tocca un ritratto prima dello zero o il gioco sceglierà per te.'
      : needed
        ? 'Tocca il ritratto di chi vuoi comandare. Aspettiamo gli altri colleghi.'
        : 'Tocca un ritratto per avviare il conto alla rovescia.';
  return `<section class="playerPicker" aria-labelledby="playerTitle">
    <div class="pickTitle">
      <b class="pickStep" aria-hidden="true">${bots && host ? '01' : 'TU'}</b>
      <div><h2 id="playerTitle">${chosen ? 'Giochi con ' + esc(COLLEGHI[me.pick].short) : 'Scegli il tuo personaggio'}</h2>
      <p>${hint}</p></div>
    </div>
    ${rosterGrid(me.pick, taken)}
    <div class="between" id="countdown">
      <h2 id="seconds"></h2>
      <div><h3 id="clockText"></h3><span>Si parte allo zero anche senza conferma.</span></div>
      <button class="${me.ready ? 'secondary' : 'primary'}" id="ready" ${chosen ? '' : 'disabled'}>${me.ready ? 'Annulla conferma' : 'Pronto ✓'}</button>
      <div class="track"><div id="track"></div></div>
    </div>
  </section>
  ${bots && host ? botPicker() : ''}
  ${picks.length ? `<p class="botList"><b>Bot scelti</b> · ${picks.map((i) => esc(COLLEGHI[i].short)).join(' · ')}</p>` : ''}`;
}

function markPicks(m, me) {
  const labels = { TU: 'Il tuo personaggio', LAN: 'Scelto da un collega', BOT: 'Riservato a un bot' };
  const roles = new Map(m.format.picks.map((id) => [id, 'BOT']));
  for (const p of m.people) if (p.pick !== null) roles.set(p.pick, p === me ? 'TU' : 'LAN');
  for (const card of $('#lobby').querySelectorAll('[data-pick], [data-bot]')) {
    const bot = card.hasAttribute('data-bot');
    const id = Number(bot ? card.dataset.bot : card.dataset.pick);
    const role = roles.get(id);
    if (role) card.dataset.role = role;
    const label = labels[role] ?? (bot ? 'Scegli come bot' : 'Gioca con');
    card.title = label + ' · ' + COLLEGHI[id].name;
    card.setAttribute('aria-label', card.title);
    if (!bot) card.setAttribute('aria-pressed', String(id === me.pick));
  }
}

function drawLobby(m) {
  const arena = m.kind === 'rumble',
    me = m.people.find((p) => p.uid === uid);
  if (!me) return;
  const taken =
    arena || m.official?.rules?.mirror === false
      ? m.people
          .filter((p) => p.uid !== uid)
          .map((p) => p.pick)
          .concat(m.format?.picks ?? [])
      : [];
  const host = arena && m.people[0].uid === uid;
  const editingBots = $('#lobby .botPicker')?.open;
  const selected = me.pick;
  $info.textContent = m.official?.title || 'Partita libera';
  const label = arena
    ? 'Rissa · ' + FormatoRissa.entry(m.format.groupSize, m.format.lan + m.format.bots)
    : 'Duello in rete';
  const confirmed = m.people.filter((p) => p.ready).length;
  $('#lobby').innerHTML =
    `<div class="between head"><div><p class="eyebrow">${m.official ? 'Torneo · ' + esc(m.official.title) : arena ? (m.format.lan === 1 ? 'In solitaria · Tu contro ' + m.format.bots + ' bot' : 'Tutti contro tutti · ' + (m.format.listed ? 'Visibile in LAN' : 'Solo link')) : 'Partita libera'}</p><h1>${label}</h1></div><button class="secondary" id="invite" ${arena && m.format.lan === 1 ? 'hidden' : ''}>Copia link →</button></div>
 ${arena ? rumblePicks(m, me, taken, host) : ''}
 <div class="panel stack">
 ${m.official?.rules ? `<p>Vince chi conquista ${m.official.rules.wins} round · ${m.official.rules.seconds} s · ${m.official.rules.hp} PV · Super iniziale ${m.official.rules.startMeter}% · ${m.official.rules.mirror ? 'Doppioni ammessi' : 'Personaggi diversi'}</p>` : ''}
 ${arena ? rumbleSummary(m, confirmed) : `<div class="between"><h3>${m.people.length}/2 giocatori</h3>${m.people.length < 2 ? 'Aspetto il collega…' : 'Il duello parte appena siete pronti.'}</div>`}
 <div class="row">${m.people.map((p) => `<span class="person ${(arena ? p.ready : p.pick !== null) ? 'ok' : ''}">${p.pick !== null ? faceTag(p.pick) : '○'} ${esc(p.name)} ${p.uid === uid ? '(tu)' : ''} ${arena ? (p.ready ? '✓ Pronto' : p.pick === null ? '· In scelta' : '· Scelto') : p.pick !== null ? '✓' : ''}</span>`).join('')}</div>
 </div>
 ${Attesa.html()}
 ${Attesa.stageHtml(m, me)}
 ${arena ? '' : rosterGrid(selected, taken)}
 <p class="fine lobbyRow">${arena ? 'Segui la freccia arancione. Nei primi 4 secondi puoi muoverti al sicuro. ' : ''}${Tasti.guide(arena)} Su telefono usa la modalità orizzontale.</p>`;
  portraits($('#lobby'));
  if (arena) {
    markPicks(m, me);
    if (host && m.format.bots) {
      $('#lobby .botPicker').open = !!editingBots;
      setBots(
        $('#lobby'),
        m.format.bots,
        m.format.picks,
        m.people.map((p) => p.pick),
        (picks) => sendPlay('bots', { picks }).catch((e) => toast(e.message)),
      );
    }
  }
  Attesa.mount(selected);
  Attesa.mountStage(m, me, (stage) => sendPlay('pick', { pick: selected, stage }));
  $('#invite').onclick = () => copy(location.href);
  $('#lobby')
    .querySelectorAll('[data-pick]')
    .forEach(
      (p) =>
        (p.onclick = () => {
          Snd.init();
          Snd.sfx('confirm');
          Attesa.pick(+p.dataset.pick);
          sendPlay('pick', { pick: +p.dataset.pick, stage: Attesa.stage() }).catch((e) => {
            Attesa.pick(null);
            toast(e.message);
          });
        }),
    );
  if (arena) {
    showClock(m.seconds);
    $('#ready').onclick = () => sendPlay('ready', { ready: !me.ready }).catch((e) => toast(e.message));
  }
}
function frameInput(a, b) {
  if (!duelGame) return;
  if (!frames) App.set(duelGame);
  frames++;
  if (meta.mode) {
    for (const [f, v] of [
      [duelGame.f1, a],
      [duelGame.f2, b],
    ])
      f.ctrl.get = () => Object.fromEntries(Input.keys.map((k, i) => [k, !!(v & (1 << i))]));
  } else {
    duelGame.f1.ctrl.poll(a);
    duelGame.f2.ctrl.poll(b);
  }
  duelGame.advance();
}
function rumbleInfo(m, online) {
  const total = m.roster.length,
    lan = m.players.length;
  return `${total} totali · ${online}/${lan} in LAN · ${total - lan} bot · ${FormatoRissa.entry(m.format.groupSize, total)}`;
}
function begin(m) {
  Attesa.startMatch(m.kind === 'duel' && !watching && !m.catchup);
  Premi.hide();
  meta = m;
  App.mode = 'lan';
  rissa = duelGame = null;
  frames = 0;
  oldMask = -1;
  hold('');
  view('board');
  if (!Party.enabled) touchKeys(m.kind === 'rumble');
  App.slot = m.players.findIndex((p) => p.uid === uid);
  $('#spectators').hidden = m.official?.rules?.spectators === false;
  $('#pause').hidden = watching || m.kind === 'rumble' || !!m.official;
  if (m.kind === 'duel') {
    [App.p1, App.p2] = m.players.map((p) => p.pick);
    App.stageRule = m.stageRule ?? 'alternate';
    App.stages = m.stages ?? [-1, -1];
    const vs = new VsScene();
    App.set(vs);
    duelGame = new FightScene(
      Regia.costume(vs.a, m.players[0].live),
      Regia.costume(vs.b, m.players[1].live),
      {
        mode: 'lan',
        seed: m.seed,
        autoBlock: m.guard ?? true,
        rules: m.official?.rules,
        stages: App.stages,
        stageRule: App.stageRule,
      },
    );
    if (m.mode === 'cpu') duelGame.f2.ctrl = new AICtrl(1);
    if (m.catchup) {
      Snd.setQuiet(true);
      for (const [a, b, n] of m.catchup) for (let i = 0; i < n; i++) frameInput(a, b);
      Snd.setQuiet(false);
    }
    $info.textContent = m.players
      .map((p) => p.name + (!watching && p.uid === uid ? ' (tu)' : ''))
      .join('   VS   ');
  } else {
    rissa = new RissaView(m, watching ? null : uid);
    $info.textContent = rumbleInfo(m, m.players.length);
    Snd.music('fight');
  }
  if (Party.enabled) Party.begin(m);
}
function end(m) {
  const arena = !!m.ranking;
  const winner = arena ? m.roster[m.ranking[0]] : m.players[m.score[0] > m.score[1] ? 0 : 1];
  if (Party.enabled) return Party.finished(m, winner);
  const inCostume = m.players.some((p) => p.uid === winner.uid && p.live);
  const unlocked = !watching && m.players.find((p) => p.uid === uid && p.unlocked);
  const place = arena ? m.ranking.indexOf(rissa.self) + 1 : null;
  const heading = !watching && winner.uid === uid ? 'Hai vinto!' : 'Vince ' + esc(winner.name) + '!';
  const label = arena
    ? watching
      ? 'Classifica della rissa'
      : 'Sei arrivato al ' + place + '° posto'
    : esc(m.players[0].name) + '   ' + m.score.join(' – ') + '   ' + esc(m.players[1].name);
  const names = {
    resign: 'Vittoria per rinuncia',
    offline: 'Vittoria per disconnessione',
    admin: 'Vittoria a tavolino',
  };
  if (m.tid || watching || arena) connection.close();
  $('#spectators').hidden = true;
  view('finish');
  Snd.music('results');
  Snd.say(COLLEGHI[winner.pick].lines.win, { actor: COLLEGHI[winner.pick] });
  $info.textContent = watching
    ? 'Diretta conclusa'
    : m.tid
      ? 'Risultato inviato al tabellone'
      : 'Risultato salvato nel profilo';
  $('#finish').innerHTML =
    `<section class="panel winner"><p class="eyebrow">${names[m.reason] || 'Fine partita'}</p>${faceTag(winner.pick, false, 'win', inCostume)}<h1>${heading}</h1>
 <h3>${label}</h3>${unlocked ? '<p class="tag">Costume sbloccato · ' + esc(Regia.premi[COLLEGHI[unlocked.pick].id].name) + '</p>' : ''}${m.awards ? Premi.panel(m.awards) : ''}<p>«${esc(COLLEGHI[winner.pick].lines.win)}»</p>
 ${
   arena
     ? `<div class="podium">${m.ranking
         .map(
           (k, i) =>
             `<div class="person">${i + 1}° ${faceTag(
               m.roster[k].pick,
               false,
               'normal',
               m.players.some((p) => p.uid === m.roster[k].uid && p.live),
             )}${esc(m.roster[k].name)} <small>${m.roster[k].uid ? 'LAN' : 'BOT'} · ${rissa.s?.fighters[k][9] || 0} KO</small></div>`,
         )
         .join('')}</div>`
     : ''
 }
 <div class="actions">${m.tid ? `<a class="primary" href="/#tornei/${m.tid}">Tabellone →</a>` : watching ? '<a class="primary" href="/#diretta">Altre dirette</a>' : '<button class="primary" id="again">Rivincita →</button>'}<a class="secondary" href="/">Arcade</a></div></section>`;
  portraits($('#finish'));
  const celebrate = () =>
    Premi.show({
      awards: m.awards,
      winner: { ...winner, live: inCostume },
      title: names[m.reason] || (arena ? 'Vittoria nella rissa' : 'Vittoria'),
      result: arena
        ? (rissa.s?.fighters[m.ranking[0]][9] || 0) + ' KO'
        : Math.max(...m.score) + ' – ' + Math.min(...m.score),
    });
  celebrate();
  const replay = $('#finish [data-action=replay]');
  if (replay) replay.onclick = celebrate;
  if ($('#again'))
    $('#again').onclick = () => {
      view('lobby');
      if (arena) {
        $('#lobby').innerHTML = '<h2 class="intro">Rientro in lobby…</h2>';
        $('#spectators').textContent = '◉ 0 spettatori';
        listen();
      } else drawLobby(lobby);
    };
}
function listen() {
  const source = (connection = new EventSource(
    (Party.tv ? '/api/tv/live/' : watching ? '/api/watch/' : '/api/live/') + encodeURIComponent(room),
  ));
  source.onmessage = (e) => {
    if (source !== connection) return;
    const m = JSON.parse(e.data);
    if (Array.isArray(m)) {
      frameInput(...m);
      return;
    }
    switch (m.type) {
      case 'audience':
        $('#spectators').textContent = '◉ ' + m.count + (m.count === 1 ? ' spettatore' : ' spettatori');
        break;
      case 'batch':
        for (const v of m.batch) frameInput(v & 511, v >> 9);
        break;
      case 'hello':
        uid = m.uid;
        conn = m.conn;
        break;
      case 'lobby':
        lobby = m;
        if (screen !== 'finish') drawLobby(m);
        break;
      case 'countdown':
        if (lobby) lobby.seconds = m.seconds;
        if (screen === 'lobby') showClock(m.seconds);
        break;
      case 'begin':
        begin(m);
        if (watching) $info.textContent = 'IN DIRETTA · ' + $info.textContent;
        break;
      case 'arena':
        rissa.receive(m);
        if (m.online !== meta.online) {
          meta.online = m.online;
          $info.textContent = (watching ? 'IN DIRETTA · ' : '') + rumbleInfo(meta, m.online);
        }
        break;
      case 'hold':
        hold(m.value);
        $('#pause').textContent = m.value === 'Pausa condivisa' ? 'Riprendi' : 'Pausa';
        break;
      case 'end':
        end(m);
        break;
      case 'notice':
        failed(m.text);
        break;
    }
  };
  source.onerror = () => {
    if (source !== connection) return;
    if (source.readyState === EventSource.CLOSED) {
      if (screen !== 'finish')
        failed(
          'Il link è scaduto, sei già in un’altra partita o il match è riservato ad altri giocatori.',
        );
      return;
    }
    if (screen === 'board') hold('Riconnessione in corso…');
  };
}
function pressVirtual(code, down) {
  dispatchEvent(
    new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true }),
  );
}
function touchKeys(arena) {
  const keys = [
    ['left', '←'],
    ['right', '→'],
    ['up', '↑'],
    ['block', '↓'],
    ['punch', 'Pugno'],
    ['kick', 'Calcio'],
    ['special', arena ? 'Lancio' : 'Spec.'],
    ['ult', 'Super'],
    ['taunt', arena ? 'Para' : 'Sfida'],
  ];
  if (arena) keys.push(['dash', 'Scatto']);
  const buttons = (a) =>
    a
      .map(
        ([k, name]) =>
          `<button data-code="${Tasti.code(k)}">${k === 'dash' ? '»' : Tasti.key(k)}<small>${name}</small></button>`,
      )
      .join('');
  $pad.innerHTML =
    '<div class="left">' +
    buttons(keys.slice(0, 4)) +
    '</div><div class="right">' +
    buttons(keys.slice(4)) +
    '</div>';
  for (const b of $pad.querySelectorAll('button')) {
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      b.classList.add('down');
      pressVirtual(b.dataset.code, true);
    };
    b.onlostpointercapture = () => {
      b.classList.remove('down');
      pressVirtual(b.dataset.code, false);
    };
  }
}
function pause() {
  if (room) {
    if (meta && !meta.official && meta.kind === 'duel') sendPlay('pause').catch((e) => toast(e.message));
  } else {
    pressVirtual('KeyP', true);
    pressVirtual('KeyP', false);
  }
}
function draw(now) {
  if (screen === 'lobby' && !watching && !Party.enabled) Attesa.render(now);
  if (screen === 'lobby' && Party.tv) Party.idle(now);
  if (screen === 'board') {
    Input.poll();
    App.time++;
    if (press('mute') && (room || animation + Math.min(90, now - lastTime) >= 1000 / 60))
      $('#mute').click();
    if (room) {
      if (!watching && press('pause') && !Party.enabled) pause();
      let value = Input.sample();
      if (Party.enabled && !watching) value |= PartyPad.sample(!!rissa);
      if (rissa) {
        for (const [bit, key] of [
          [1, 'left'],
          [2, 'right'],
          [4, 'down'],
          [8, 'up'],
          [16, 'punch'],
          [32, 'kick'],
          [256, 'taunt'],
        ])
          if (Input.held(key)) value |= bit;
        if (Input.tap(Tasti.code('dash')) || Input.pressed('dash')) value |= 512;
      }
      if (
        !watching &&
        duelGame?.phase !== 'roundEnd' &&
        duelGame?.phase !== 'over' &&
        !$board.hidden &&
        (value !== oldMask ||
          (rissa ? value & 704 || (value & 48 && now - lastInput >= 100) : value & 504) ||
          now - lastInput > 950)
      ) {
        lastInput = now;
        oldMask = value;
        sendPlay('input', { mask: value, n: ++seq }).catch(() => {});
      }
      if (!rissa && !frames) App.scene.t++;
    } else {
      animation += Math.min(90, now - lastTime);
      while (animation >= 1000 / 60) {
        const before = App.scene;
        if (!(before instanceof ResultScene && Premi.active())) before.update();
        if (before instanceof FightScene && App.scene instanceof ResultScene) {
          if (!before.demo) {
            const pick = before.picks[0];
            api('manage', {
              action: 'training',
              pick,
              result: {
                mode: before.mode,
                rounds: before.f1.wins,
                against: before.f2.wins,
                ...before.f1.stats,
                points: before.f1.score,
              },
            })
              .then((reward) => {
                if (reward.count === 3 && App.costumes[pick].count < 3)
                  toast(
                    'Hai sbloccato ' +
                      Regia.premi[COLLEGHI[pick].id].name +
                      '! Cambia costume dal profilo.',
                  );
                App.costumes[pick] = reward;
              })
              .catch(() => toast('Progresso costume non salvato.'));
          }
          const first = before.winner === before.f1;
          const name = first
            ? 'il giocatore 1'
            : before.mode === 'cpu'
              ? 'il computer'
              : 'il giocatore 2';
          Premi.show({
            winner: {
              pick: first ? App.p1 : App.p2,
              name: before.winner.ch.name,
              live: before.winner.ch.look.live,
            },
            title: 'Vince ' + name,
            result: before.winner.wins + ' – ' + before.opponentOf(before.winner).wins,
          });
        }
        relay.after(
          before instanceof FightScene ? before : before instanceof ResultScene ? before.g : null,
        );
        Input.endFrame();
        animation -= 1000 / 60;
      }
    }
    const showPad =
      !Party.enabled &&
      !watching &&
      touch &&
      !!(rissa || App.scene instanceof FightScene) &&
      localMode !== 'local';
    if ($pad.hidden === showPad) {
      $pad.hidden = !showPad;
      document.body.classList.toggle('hasPad', showPad);
      fit();
    }
    if (Party.enabled && Party.skipFrame(now)) {
      if (rissa) rissa.effects.length = 0;
      Input.endFrame();
      lastTime = now;
      requestAnimationFrame(draw);
      return;
    }
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (rissa) rissa.draw(ctx);
    else App.scene.draw(ctx);
    if (room && !watching && duelGame?.phase === 'intro') Attesa.intro(ctx, now);
    if (Party.enabled) Party.paint(ctx, now);
    else if (watching) {
      rect(ctx, 0, 665, W, 55, ink);
      disc(ctx, 507, 693, 8, red);
      label(ctx, 'MODALITÀ SPETTATORE', 661, 693, 25, cream);
    }
    if (room) Input.endFrame();
  } else Input.endFrame();
  lastTime = now;
  requestAnimationFrame(draw);
}
let lastTime = performance.now();
$('#spectators').textContent = '◉ 0 spettatori';
$('#spectators').onclick = () => copy(location.origin + roomUrl(room) + '&watch=1');
$('#leave').onclick = async () => {
  if (watching) {
    connection.close();
    location.href = '/#diretta';
    return;
  }
  if (room && conn && screen !== 'finish') {
    if (
      screen === 'board' &&
      !rissa &&
      !confirm('Se esci adesso il duello sarà assegnato al collega. Confermi?')
    )
      return;
    if (connection.readyState === EventSource.OPEN) await sendPlay('leave').catch(() => {});
    connection.close();
  }
  location.href = meta?.official ? '/#tornei/' + meta.official.tid : '/';
};
$('#pause').onclick = pause;
if (watching) $('#mute').textContent = 'Attiva audio';
$('#mute').onclick = () => {
  const enable = watching && !Snd.isActive() && !Snd.isMuted();
  Snd.init();
  if (enable) {
    $('#mute').textContent = 'Audio';
    return;
  }
  $('#mute').textContent = Snd.toggleMute() ? 'Riattiva' : 'Audio';
};
$('#max').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    toast('Schermo intero non disponibile.');
  }
};
new ResizeObserver(() => {
  if (screen === 'board') fit();
}).observe($board);
let announced;
if (!watching && !Party.enabled)
  setInterval(async () => {
    if (meta?.official || document.hidden) return;
    try {
      const { ready } = await api('turn');
      if (ready && ready.id !== announced) {
        toast('Il tuo incontro è pronto in Tornei · ' + ready.name);
        announced = ready.id;
      }
    } catch {}
  }, 10000);
view('lobby');
if (Party.enabled) Party.mount();
else
  api('stages')
    .then(({ stageRules, costumes, keys }) => {
      Input.configure(keys);
      if (room) return listen();
      touchKeys(false);
      $('#pause').hidden = false;
      const mode = localMode === 'local' ? 'local' : 'cpu';
      $info.textContent = mode === 'local' ? 'Due giocatori · stessa tastiera' : 'Partita libera · PC';
      App.costumes = costumes;
      App.stageRule = stageRules[mode];
      pickMode(mode);
      view('board');
    })
    .catch((e) => failed(e.message));
requestAnimationFrame(draw);
