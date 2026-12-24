'use strict';
const PartyShow = (() => {
  const tones = [
    '#ff862c',
    '#69caff',
    '#ffd45e',
    '#69efb4',
    '#ff83b4',
    '#c69bff',
    '#61f8ff',
    '#ff856e',
    '#a6ec59',
    '#e1b688',
    '#ff91f2',
    '#aebdff',
    '#66d8b8',
    '#fcfcfc',
  ];
  const color = (i, team) => tones[team ?? i] || '#fff';
  const jokes = [
    'Schmid ha prenotato il campo. Era il campo «Oggetto» della mail.',
    'Cassano ha tagliato il budget del replay. Rivedremo solo il «re».',
    'Lescio è in anticipo. Sta ancora finendo la call di ieri.',
    'Licitra ha portato due slide. La seconda è un link ad altre 186.',
    '«Hai un minuto?» Il cronometro ha chiesto il trasferimento.',
    'Ciancio-Six ha commentato il caricamento. Standing ovation al 99%.',
    'Razzari ha già risolto il problema. Ora aspetta che si presenti.',
    'Salsa Dolce ha ordinato un tiramisù. Il corriere ha 65 milioni di anni.',
    'Papa ha compilato un F24 in volo. Atterraggio previsto nel prossimo trimestre.',
    'Baldo ha chiesto uno stand piccolo. Evacuato il padiglione 7.',
    'Milanovski ha detto «prova». Hanno risposto i citofoni di tutto il palazzo.',
    'Re-Ga ha fatto tornare i conti. Si erano allontanati per paura.',
    'DJ Oliva ha messo il portatile in modalità aereo. Abbassatevi.',
    'MY8 ha chiamato camera tre. Camera tre era in pausa pranzo.',
    'Il VAR conferma il KO. La stampante chiede di inserire il vassoio 2.',
    'Riunione annullata. Per festeggiare è stata convocata una riunione.',
    'Il microonde ha vinto per abbandono. Nessuno riconosce il contenitore.',
    'Questa partita poteva essere una mail. Per fortuna non lo è stata.',
  ];
  const emojis = ['🍅', '👏', '😂', '☕', '📞', '📊'];
  const effects = {
    coffee: 'Giro di espresso! +40 super per tutti',
    cake: 'Buffet aziendale! +65 vita',
    rush: 'Scadenza anticipata! 6 s di turbo',
  };
  let demo,
    prev = 0,
    sceneAt = 0,
    headline = 0,
    seen = new Set(),
    beacons = new Map(),
    sampleAt = 0,
    cycle = -1;
  function setText(el, t) {
    if (el && el.textContent !== t) el.textContent = t;
  }
  function drawIdle(now) {
    const cv = $('#partyDemo');
    if (!cv || screen !== 'lobby' || now - prev < 32) return;
    if (!demo || demo.over || now - sceneAt > 25000) {
      const i = Math.floor(Math.random() * 14);
      demo = new FightScene(COLLEGHI[i], COLLEGHI[(i + 1 + Math.floor(Math.random() * 13)) % 14], {
        demo: true,
        mode: 'cpu',
        rules: { wins: 1, startMeter: 100 },
      });
      demo.partyTV = true;
      sceneAt = now;
    }
    App.time += 2;
    for (let n = 0; n < Math.min(4, Math.max(1, Math.round((now - prev) / 16.67))); n++) demo.advance();
    prev = now;
    demo.draw(cv.getContext('2d'));
  }
  function ticker(now) {
    if (now > headline || !$('#news')?.textContent) {
      const n = Math.floor(now / 7500);
      setText($('#news'), jokes[n % jokes.length]);
      const actor = $('#correspondent');
      if (actor) {
        actor.innerHTML = faceTag((n % jokes.length) % 14, false, 'win');
        portraits(actor);
        actor.style.setProperty('--tilt', n % 2 ? '8deg' : '-8deg');
      }
      headline = (n + 1) * 7500;
    }
  }
  function board(s) {
    const b = s.board;
    if (b.awards) return Premi.panel(b.awards);
    const games = b.matches.filter((m) => m.id !== s.match);
    const current = b.matches.find((m) => m.id === s.match);
    const start = (Math.floor(Date.now() / 7000) * 4) % Math.max(1, games.length);
    const list = [current, ...games.slice(start, start + 4)].filter(Boolean);
    return (
      '<section class="tvTable"><h3>' +
      esc(b.name) +
      '</h3>' +
      list
        .map(
          (m) =>
            `<article class="${current === m ? 'current' : ''}"><small>${current === m ? 'IN PEDANA' : m.group ? 'GIRONE ' + m.group : 'TURNO ' + m.round}</small><b>${esc(m.a)}</b><strong>${m.score ? m.score.join(' – ') : m.live ? 'LIVE' : 'VS'}</strong><b>${esc(m.b)}</b></article>`,
        )
        .join('') +
      '</section>'
    );
  }
  function highlights(s, awards) {
    if (!awards)
      return (
        '<div class="tvTable">' +
        s.records
          .slice(0, 5)
          .map(
            (p, i) =>
              `<article class="${i === 0 ? 'current' : ''}"><small>#${i + 1}</small><b>${esc(p.name)}</b><strong>${p.wins} V</strong><b>${p.played} ${p.played === 1 ? 'incontro' : 'incontri'}</b></article>`,
          )
          .join('') +
        '</div>'
      );
    const titles = [
      ['wins', 'Dipendente del mese', 'vittorie'],
      ['blocks', 'Responsabile sicurezza', 'parate'],
      ['ults', 'Budget illimitato', 'super'],
      ['dmg', 'Danni al patrimonio', 'danni'],
      ['kills', 'Fuori ufficio', 'KO'],
    ];
    return (
      '<div class="silly">' +
      titles
        .map(([k, title, unit], i) => {
          const p = s.records.slice().sort((a, b) => b[k] - a[k])[0];
          if (!p?.[k]) return '';
          return `<article style="--n:${i}">${faceTag(p.pick, false, 'win')}<div><h3>${title}</h3><span>${esc(p.name)} · ${p[k]} ${p[k] === 1 ? { wins: 'vittoria', blocks: 'parata', dmg: 'danno' }[k] || unit : unit}</span></div></article>`;
        })
        .join('') +
      '</div>'
    );
  }
  function tv(s) {
    const group = s.people.filter((p) => p.slot >= 0).sort((a, b) => a.slot - b.slot);
    const others = s.people.filter((p) => p.slot < 0);
    const mode =
      s.mode === 'rumble'
        ? s.batch
          ? 'Ondate da ' + s.batch
          : 'Tutti insieme'
        : s.mode === 'teams'
          ? 'Arancio vs Blu'
          : s.mode === 'king' && s.streak
            ? esc(s.streak.name) + ' · ' + s.streak.count + ' vittorie'
            : 'Party Mode';
    const recent = s.last && Date.now() - s.last.at < 9000;
    const picked = group.some((p) => p.pick !== null);
    const cue =
      s.clock === null && !s.game
        ? (s.cue ??
          (!picked && !s.board && s.records?.length && Math.floor(Date.now() / 14000) % 2
            ? 'table'
            : null))
        : null;
    const take = cue === 'table' || cue === 'awards';
    const phase = take
      ? cue === 'table'
        ? 'Classifica di sala'
        : 'Premi di produzione'
      : cue === 'demo'
        ? 'Fuori programma'
        : s.game
          ? 'Collegamento'
          : s.clock !== null
            ? 'Via tra ' + s.clock + ' s'
            : recent
              ? 'Vince ' + esc(s.last.name)
              : esc(s.title);
    if (!$('#air')) {
      $('#lobby').innerHTML =
        `<section id="air"><header><div class="pgBrand"><img src="/logo-progaming.svg" alt="">PGI ARCADE <em>TV</em></div><b id="tvName"></b><button id="tvSound">Attiva audio &nbsp; ⛶</button></header>
   <main><div id="program"></div><aside class="qrBox"><strong>Entra in partita</strong><img alt="QR per i giocatori" src="/api/tv/qr"><span>Dal telefono · /party</span><b>${esc(s.code)}</b><small>Accedi e scegli il lottatore</small></aside></main>
   <footer><b>PGI NEWS</b><div id="correspondent"></div><div id="news"></div></footer></section>`;
      if (Snd.isActive() && !Snd.isMuted()) $('#tvSound').textContent = 'Audio attivo';
      $('#tvSound').onclick = () => {
        if (!Snd.isActive()) {
          Snd.init();
          if (Snd.isMuted()) Snd.toggleMute();
          if (!document.fullscreenElement) $('#max').click();
          PartyPad.wake();
        } else Snd.toggleMute();
        $('#tvSound').textContent = Snd.isMuted() ? 'Attiva audio' : 'Audio attivo';
      };
    }
    setText($('#tvName'), s.name);
    const key = JSON.stringify([
      cue,
      s.records,
      s.mode,
      s.people,
      s.picks,
      s.batch,
      s.bots,
      s.board,
      !!s.game,
      !!recent,
      s.match,
      !!(s.clock !== null),
      s.board && !s.board.awards ? Math.floor(Date.now() / 7000) : 0,
      s.message,
    ]);
    if (key !== cycle) {
      const cards = group
        .map(
          (p, i) =>
            `<article style="--tone:${color(i, s.mode === 'teams' ? p.team : undefined)};--n:${i}"><strong>${PartyShow.mark(i)} P${i + 1} · ${esc(p.name)}</strong>${p.pick == null ? '<b>?</b>' : faceTag(p.pick, false, p.ready ? 'win' : 'normal', p.live)}<span>${p.pick == null ? 'In scelta' : esc(COLLEGHI[p.pick].short)}</span><small>${!p.online ? 'Offline' : p.ready ? '✓ PRONTO' : s.mode === 'teams' ? (p.team ? 'BLU' : 'ARANCIO') : 'IN SALA'}</small></article>`,
        )
        .join('');
      const content = take
        ? highlights(s, cue === 'awards')
        : s.board && cue !== 'demo' && (!picked || s.board.awards)
          ? board(s)
          : cue === 'demo' || (!picked && !s.game && s.clock === null)
            ? '<div class="demo"><canvas width="1280" height="720" id="partyDemo"></canvas><b>ESIBIZIONE · BOT VS BOT</b></div>'
            : `<div class="lineTV" style="--cols:${Math.min(7, group.length <= 5 ? group.length : Math.ceil(group.length / 2))}">${cards}</div>`;
      $('#program').innerHTML =
        `<div class="kicker">${s.board?.awards ? 'Finale · ' + esc(s.board.name) : mode + ' &nbsp; / &nbsp; ' + group.length + ' in gara · ' + s.bots + ' bot'}</div>
    <h1 id="phase"></h1>${content}<div id="tvRail">${
      s.message
        ? esc(s.message)
        : s.board?.awards
          ? 'Campione · ' + esc(s.board.awards.podium[0].name)
          : others.length
            ? 'In attesa · ' +
              others
                .slice(0, 6)
                .map(
                  (p) => (p.queue ? 'Coda ' + p.queue + ' · ' : p.watch ? 'Curva · ' : '') + esc(p.name),
                )
                .join(' / ')
            : s.picks.length
              ? 'PC · ' + s.picks.map((i) => esc(COLLEGHI[i].short)).join(' / ')
              : group.length
                ? group.filter((p) => p.ready).length +
                  ' pronti · ' +
                  (s.bots - s.picks.length) +
                  ' bot casuali'
                : 'Inquadra il QR e fai il tuo ingresso'
    }</div>`;
      portraits($('#program'));
      for (const name of document.querySelectorAll('.lineTV strong')) {
        if (name.scrollWidth > name.clientWidth) {
          const size = parseFloat(getComputedStyle(name).fontSize);
          name.style.fontSize =
            Math.max(size * 0.81, (size * (name.clientWidth - 4)) / name.scrollWidth) + 'px';
        }
      }
      cycle = key;
    }
    $('#phase').innerHTML = phase;
    ticker(performance.now());
  }
  function signals(s) {
    if (seen.size > 200) seen = new Set();
    for (const a of s.signals) {
      if (seen.has(a.key)) continue;
      seen.add(a.key);
      if (a.type === 'find') {
        beacons.set(a.uid, performance.now() + 2200);
        continue;
      }
      if (a.type === 'join' && screen !== 'lobby') continue;
      if (a.type === 'join') document.querySelector('.airSignal.join')?.remove();
      const node = document.createElement('div');
      node.className = 'airSignal ' + a.type;
      node.style.setProperty('--pos', 8 + Math.random() * 79 + '%');
      node.textContent =
        a.type === 'join'
          ? a.name + ' entra in sala!'
          : a.type === 'event'
            ? effects[a.value]
            : emojis[a.value];
      document.body.append(node);
      setTimeout(() => node.remove(), 2800);
    }
  }
  function paint(c, now, s) {
    if (!s) return;
    if (rissa?.s) {
      for (const [i, p] of meta.players.entries()) {
        if (!(beacons.get(p.uid) > now)) continue;
        const [x, y] = rissa.s.fighters[i],
          tint = color(i, meta.roster[i].team);
        c.save();
        c.globalAlpha = 0.38;
        rect(c, x - 30, 84, 60, y - 84, tint);
        c.restore();
        rect(c, x - 55, 100, 110, 40, tint, 7, 3);
        label(c, '▼ P' + (i + 1), x, 120, 28, ink);
      }
    }
    if (!watching) return;
    if (rissa) {
      rect(c, 0, 665, 1280, 55, ink);
      label(c, s.title, 26, 692, 25, gold, 'left', 300);
      note(
        c,
        s.vote?.count
          ? 'La curva · ' +
              s.vote.count +
              (s.vote.count === 1 ? ' voto · ' : ' voti · ') +
              s.vote.seconds +
              ' s'
          : s.mode === 'teams'
            ? 'ARANCIO   VS   BLU'
            : s.mode === 'boss'
              ? 'TUTTI CONTRO IL BOSS'
              : s.name,
        1230,
        692,
        21,
        cream,
        'right',
        700,
      );
    } else {
      for (const [i, p] of meta.players.entries()) {
        const x = i ? 1156 : 124;
        rect(c, x - 110, 96, 220, 30, ink, 6);
        note(
          c,
          (p.uid ? PartyShow.mark(i) + ' P' + (i + 1) : 'CPU') + ' · ' + p.name,
          x,
          111,
          19,
          color(i),
          'center',
          202,
        );
      }
    }
  }
  function idle(now) {
    if (now - sampleAt < 30) return;
    sampleAt = now;
    ticker(now);
    drawIdle(now);
  }
  return {
    tv,
    idle,
    color,
    mark: (i) => ['★', '◆', '▲', '●', '■', '✦', '✚'][i % 7],
    signals,
    paint,
    emojis,
    reset: () => {
      cycle = -1;
      demo = null;
      beacons.clear();
    },
  };
})();
