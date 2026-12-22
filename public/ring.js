'use strict';
const params = new URLSearchParams(location.search),
  room = params.get('room'),
  localMode = params.get('mode');
const watching = !!room && params.get('watch') === '1';
App.slot = 0;
const relay = room ? null : new Trasmissione($('#cast'));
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
  $('#clockText').textContent = ticking ? 'Partenza automatica' : 'Il tempo parte alla prima scelta';
  $('#track').style.width = ((seconds ?? duration) / duration) * 100 + '%';
  $info.textContent = ticking ? 'Rissa · Via tra ' + seconds + ' s' : 'Rissa · Scegli il personaggio';
}
function drawLobby(m) {
  const arena = m.kind === 'rumble',
    me = m.people.find((p) => p.uid === uid);
  if (!me) return;
  const taken = arena ? m.people.filter((p) => p.uid !== uid).map((p) => p.pick) : [];
  const selected = me.pick;
  $info.textContent = m.official?.title || 'Partita libera';
  const label = arena ? (m.waves ? 'Rissa a coppie' : 'Rissa tutti insieme') : 'Duello in rete';
  const confirmed = m.people.filter((p) => p.ready).length;
  $('#lobby').innerHTML =
    `<div class="between head"><div><p class="eyebrow">${m.official ? 'Torneo · ' + esc(m.official.title) : 'Partita libera'}</p><h1>${label}</h1></div><button class="secondary" id="invite">Copia link →</button></div>
 <div class="panel stack">
 <div class="between"><h3>${arena ? confirmed + ' su ' + m.people.length + ' pronti' : m.people.length + '/2 giocatori'}</h3>
 ${arena ? `<b>${m.people.length}/13 giocatori · ${13 - m.people.length} bot</b>` : m.people.length < 2 ? 'Aspetto il collega…' : 'Il duello parte appena siete pronti.'}</div>
 <div class="row">${m.people.map((p) => `<span class="person ${(arena ? p.ready : p.pick !== null) ? 'ok' : ''}">${p.pick !== null ? faceTag(p.pick) : '○'} ${esc(p.name)} ${p.uid === uid ? '(tu)' : ''} ${arena ? (p.ready ? '✓ Pronto' : p.pick === null ? '· In scelta' : '· Scelto') : p.pick !== null ? '✓' : ''}</span>`).join('')}</div>
 ${
   arena
     ? `<div class="between" id="countdown"><div class="row"><h2 id="seconds"></h2><div><h3 id="clockText"></h3><span>Si parte anche senza conferma. Se non scegli, il gioco sceglie per te.</span></div></div>
 <button class="${me.ready ? 'secondary' : 'primary'}" id="ready" ${selected === null ? 'disabled' : ''}>${me.ready ? 'Annulla conferma' : 'Pronto ✓'}</button>
 <div class="track"><div id="track"></div></div></div>`
     : ''
 }</div>
 ${Attesa.html()}
 ${Attesa.stageHtml(m, me)}
 ${rosterGrid(selected, taken)}
 <p class="fine lobbyRow">${arena ? 'Segui la freccia arancione. Nei primi 4 secondi puoi muoverti al sicuro. Usa WASD o le frecce. Tieni premuto J o K per colpire. L esegue un lancio a distanza, I attiva la super, U para e Spazio ti fa scattare.' : 'A e D per spostarti, W per saltare, S per parare. J pugno, K calcio, L speciale, I ultimate, U provocazione.'} Su telefono usa la modalità orizzontale.</p>`;
  portraits($('#lobby'));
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
  touchKeys(m.kind === 'rumble');
  App.slot = m.players.findIndex((p) => p.uid === uid);
  $('#spectators').hidden = false;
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
    $info.textContent = m.waves ? 'Rissa · Ingressi a coppie' : 'Rissa · Tutti insieme';
    Snd.music('fight');
  }
}
function end(m) {
  const arena = !!m.ranking;
  const winner = arena ? m.roster[m.ranking[0]] : m.players[m.score[0] > m.score[1] ? 0 : 1];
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
  if (m.tid || watching) connection.close();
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
    `<section class="panel winner"><p class="eyebrow">${names[m.reason] || 'Fine partita'}</p>${faceTag(winner.pick, false, 'win')}<h1>${heading}</h1>
 <h3>${label}</h3>${m.awards ? Premi.panel(m.awards) : ''}<p>«${esc(COLLEGHI[winner.pick].lines.win)}»</p>
 ${arena ? `<div class="podium">${m.ranking.map((k, i) => `<div class="person">${i + 1}° ${faceTag(m.roster[k].pick)}${esc(m.roster[k].name)} <small>${rissa.s?.fighters[k][9] || 0} KO</small></div>`).join('')}</div>` : ''}
 <div class="actions">${m.tid ? `<a class="primary" href="/#tornei/${m.tid}">Tabellone →</a>` : watching ? '<a class="primary" href="/#diretta">Altre dirette</a>' : '<button class="primary" id="again">Rivincita →</button>'}<a class="secondary" href="/">Arcade</a></div></section>`;
  portraits($('#finish'));
  const celebrate = () =>
    Premi.show({
      awards: m.awards,
      winner,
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
      drawLobby(lobby);
    };
}
function listen() {
  const source = (connection = new EventSource(
    (watching ? '/api/watch/' : '/api/live/') + encodeURIComponent(room),
  ));
  source.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (Array.isArray(m)) {
      frameInput(...m);
      return;
    }
    switch (m.type) {
      case 'audience':
        $('#spectators').textContent = '◉ ' + m.count;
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
  const keys = arena
    ? [
        ['A', '←'],
        ['D', '→'],
        ['W', '↑'],
        ['S', '↓'],
        ['J', 'Pugno'],
        ['K', 'Calcio'],
        ['L', 'Lancio'],
        ['I', 'Super'],
        ['U', 'Para'],
        ['Space', 'Scatto'],
      ]
    : [
        ['A', '←'],
        ['D', '→'],
        ['W', '↑'],
        ['S', '↓'],
        ['J', 'Pugno'],
        ['K', 'Calcio'],
        ['L', 'Spec.'],
        ['I', 'Super'],
        ['U', 'Sfida'],
      ];
  const buttons = (a) =>
    a
      .map(
        ([k, name]) =>
          `<button data-code="${k === 'Space' ? k : 'Key' + k}">${k === 'Space' ? '»' : k}<small>${name}</small></button>`,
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
  if (screen === 'lobby' && !watching) Attesa.render(now);
  if (screen === 'board') {
    Input.poll();
    App.time++;
    if (press('mute') && (room || animation + Math.min(90, now - lastTime) >= 1000 / 60))
      $('#mute').click();
    if (room) {
      if (!watching && press('pause')) pause();
      let value = Input.sample();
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
        if (Input.tap('Space')) value |= 512;
      }
      if (
        !watching &&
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
          if (App.p1 === 13 && !before.demo) {
            api('manage', { action: 'trainingMy8' })
              .then((reward) => {
                if (reward.count === 3 && reward.live && !App.live)
                  toast('Hai sbloccato MY8 LIVE! Cambia costume dal profilo.');
                App.live = reward.live;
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
            winner: { pick: first ? App.p1 : App.p2, name: before.winner.ch.name },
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
      !watching && touch && !!(rissa || App.scene instanceof FightScene) && localMode !== 'local';
    if ($pad.hidden === showPad) {
      $pad.hidden = !showPad;
      document.body.classList.toggle('hasPad', showPad);
      fit();
    }
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (rissa) rissa.draw(ctx);
    else App.scene.draw(ctx);
    if (watching) {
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
$('#spectators').textContent = '◉ 0';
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
if (!watching)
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
if (room) {
  view('lobby');
  listen();
} else {
  view('lobby');
  touchKeys(false);
  $('#pause').hidden = false;
  $info.textContent = localMode === 'local' ? 'Due giocatori · stessa tastiera' : 'Partita libera · PC';
  const mode = localMode === 'local' ? 'local' : 'cpu';
  api('stages')
    .then(({ stageRules, my8 }) => {
      App.live = my8.live;
      App.stageRule = stageRules[mode];
      pickMode(mode);
      view('board');
    })
    .catch((e) => failed(e.message));
}
requestAnimationFrame(draw);
