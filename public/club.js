'use strict';
let data,
  previous = '',
  requestId = 0;
const phaseLabel = {
  open: 'Iscrizioni aperte',
  groups: 'Gironi',
  ko: 'Eliminazione diretta',
  done: 'Concluso',
  cancel: 'Annullato',
};
const typeName = (t) => (t.kind === 'groups' ? 'Gironi + eliminazione diretta' : 'Eliminazione diretta');
const route = () => location.hash.slice(1).split('/');
const date = (t) =>
  new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
const nameOf = (id) => esc(data.users.find((x) => x.id === id)?.name || 'Da definire');
const statusTag = (t) => `<span class="tag ${t.phase}">${phaseLabel[t.phase]}</span>`;
const tag = (s) => `<span class="tag">${s}</span>`;
const cmd = (s, action, style = 'chip', key = '') =>
  `<button class="${style}" data-action="${action}" data-key="${esc(key)}">${s}</button>`;
const joinLink = (id, txt = 'Gioca ora') => `<a class="primary" href="${roomUrl(id)}">${txt} →</a>`;
function mark() {
  return `<a class="brand" href="#gioca"><img src="/icona.svg" alt=""><span>Vendicatori<br><i>d'ufficio</i></span></a>`;
}
function nav(page) {
  const me = data.me;
  return `<div class="nav">${mark()}<nav>${[['gioca', 'Gioca'], ['tornei', 'Tornei'], ['diretta', 'Dirette' + (data.live.length ? ' (' + data.live.length + ')' : '')], ['profilo', 'Profilo'], ...(me.admin ? [['admin', 'Admin']] : [])].map(([k, s]) => `<a href="#${k}" class="${k === page ? 'active' : ''}">${s}</a>`).join('')}</nav><a class="who" href="#profilo">${faceTag(me.avatar)}<span>${esc(me.name)}</span></a></div>`;
}
function events(items) {
  return items.length
    ? '<div class="stack">' +
        items
          .map(
            (t) =>
              `<a class="event" href="#tornei/${t.id}"><img class="cup" src="/tazza.svg" alt=""><div>${statusTag(t)}<h3>${esc(t.name)}</h3><span class="fine">${typeName(t)} · ${t.players.length}/${t.limit} iscritti${t.champion ? ' · Vince ' + nameOf(t.champion) : ''}</span></div><b class="right">${t.mine.length ? 'È il tuo turno' : t.players.includes(data.me.id) ? 'Iscritto' : 'Dettagli'} →</b></a>`,
          )
          .join('') +
        '</div>'
    : `<div class="panel empty between noPad"><div><h3>Nessun torneo in programma</h3><p class="fine">Nel frattempo puoi allenarti sulla stampante del terzo piano.</p></div>${data.me.admin ? cmd('Crea torneo', 'create', 'secondary') : '<a class="secondary" href="/ufficio/mosse.html">Palestra</a>'}</div>`;
}
function playing() {
  return data.events
    .filter((t) => t.mine.length)
    .map(
      (t) =>
        `<div class="notice panel between"><div><b>È il tuo turno · ${esc(t.name)}</b><p>Il tuo incontro è pronto.</p></div>${joinLink(t.mine[0], 'Vai al match')}</div>`,
    )
    .join('');
}
function livePage() {
  return (
    '<div class="intro"><p class="eyebrow">Tribuna aziendale</p><h1>In diretta</h1><p>Entra quando vuoi, senza occupare un posto in partita.</p></div>' +
    liveRows(data.live)
  );
}
function liveRows(list) {
  if (!list.length)
    return '<div class="panel empty"><h3>Tribuna in pausa caffè</h3><p>I duelli in rete e le risse compariranno qui quando iniziano.</p></div>';
  return (
    '<div class="stack">' +
    list
      .map((r) => {
        const players = r.people,
          duel = r.kind === 'duel',
          title = duel ? players.map((p) => esc(p.name)).join('  VS  ') : r.label;
        const desc = duel
          ? esc(r.label) + ' · ' + r.score.join(' – ')
          : `${r.counts.lan + r.counts.bots} sul ring (${r.counts.lan} LAN + ${r.counts.bots} bot) · ${r.counts.waiting} in attesa · ${r.counts.out} eliminati · ${r.connected}/${players.length} collegati`;
        return `<article class="event"><div class="lineup">${players
          .slice(0, 3)
          .map((p, i) => faceTag(p.pick, i === 1))
          .join('')}</div>
  <div><span class="tag live">● ${r.paused ? 'In pausa' : 'Live'}</span><h3>${title}</h3><p class="fine">${desc} · ${r.viewers} spettatori</p></div>
  <div class="right actions"><a class="primary" href="${roomUrl(r.id)}&watch=1">Guarda →</a>${cmd('Copia link', 'watchLink', 'chip', r.id)}</div></article>`;
      })
      .join('') +
    '</div>'
  );
}
function rumbles() {
  if (!data.openRumbles.length) return '';
  return (
    '<h2 class="section">Risse aperte in LAN</h2><div class="stack">' +
    data.openRumbles
      .map((r) => {
        const f = r.format,
          { free, cpu } = FormatoRissa.plan(f, r.connected);
        return `<article class="panel between rumbleRow"><div><p class="eyebrow">${r.seconds === null ? 'Iscrizioni aperte' : 'Via tra circa ' + r.seconds + ' s'}</p>
    <h3>Stanza di ${esc(r.host)}</h3><p>${r.connected}/${f.lan} in LAN · ${cpu} bot${f.empty === 'fill' ? ' se si parte ora' : ''} · ${FormatoRissa.entry(f.groupSize, f.lan + f.bots)}</p></div>
    ${joinLink(r.id, 'Entra · ' + free + (free === 1 ? ' posto libero' : ' posti liberi'))}</article>`;
      })
      .join('') +
    '</div>'
  );
}
function home() {
  return `${playing()}<section class="between intro"><div><p class="eyebrow">Bentornato nel ring, ${esc(data.me.name)}</p><h1>Partita libera</h1></div><div class="actions"><a class="chip" href="/ufficio/anteprime.html">I ${COLLEGHI.length} lottatori</a><a class="chip" href="/ufficio/mosse.html">Palestra</a>${cmd('Comandi', 'help')}${cmd('Effetti', 'motion')}</div></section>
 <section class="party-home" aria-labelledby="party-title">
   <div class="party-intro">
     <p class="eyebrow">Party Mode</p>
     <h2 id="party-title">Gioca sulla TV</h2>
     <p>Stessa rete, un telefono a testa come controller.</p>
   </div>
   <div class="party-step">
     <a class="party-go party-tv" href="/tv" target="_blank" rel="noopener" aria-describedby="tv-guide">
       <svg viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="4" width="28" height="20" rx="3"/><path d="M10 28h12M16 24v4"/><path d="M13 9v10l8-5z" fill="currentColor" stroke="none"/></svg>
       Apri TV <span aria-hidden="true">↗</span>
     </a>
     <p id="tv-guide"><b>1 · Sul PC collegato alla TV</b>Il gioco si apre in una nuova scheda. Un admin scansiona il primo QR e autorizza la TV.</p>
   </div>
   <div class="party-step">
     <a class="party-go" href="/party" aria-describedby="phone-guide">
       <svg viewBox="0 0 32 32" aria-hidden="true"><rect x="7" y="2" width="18" height="28" rx="4"/><path d="M14 6h4M15 26h2M12 16h8M16 12v8"/></svg>
       Entra in sala
     </a>
     <p id="phone-guide"><b>2 · Dal tuo telefono</b>Accedi e scansiona il QR giocatori o inserisci qui il codice sala. Poi scegli il lottatore.</p>
   </div>
 </section>
 <div class="modes">
 <a class="tile" href="/partita.html?mode=cpu" style="--tint:#f97316">${tag('1 giocatore')}<div class="art">${faceTag(0)}</div><div class="cap"><h2>Contro il PC</h2><i class="arrow">→</i><p>Scegli il rivale e uno dei tre livelli di difficoltà.</p></div></a>
 <button class="tile" data-action="vs" style="--tint:#222222">${tag('1 contro 1')}<div class="art pair">${faceTag(4, false, 'attack')}${faceTag(12, true, 'attack')}<strong>VS</strong></div><div class="cap"><h2>Sfida un collega</h2><i class="arrow">→</i><p>Stessa tastiera oppure un link per giocare in rete.</p></div></button>
 <button class="tile" data-action="rumble" style="--tint:#ff9149">${tag('Fino a ' + COLLEGHI.length + ' sul ring')}<div class="art trio">${faceTag(7)}${faceTag(2, true)}${faceTag(6, false, 'attack')}</div><div class="cap"><h2>Rissa in ufficio</h2><i class="arrow">→</i><p>Scegli posti LAN, bot e ingressi. Vince l’ultimo in piedi.</p></div></button>
 </div>${rumbles()}${data.live.length ? '<div class="section between"><h2>In diretta</h2><a href="#diretta" class="link">Tutte le dirette →</a></div>' + liveRows(data.live.slice(0, 2)) : ''}<div class="between section"><h2>Tornei in ufficio</h2><a href="#tornei" class="link">Tutti i tornei →</a></div>${events(data.events.filter((t) => !['done', 'cancel'].includes(t.phase)).slice(0, 3))}`;
}
function guardaroba() {
  const n = data.costumes.filter((r) => r.count === 3).length;
  return `<section class="wardrobe">
    <div class="between"><h2>Sfide costume</h2><strong>${n} / ${COLLEGHI.length} sbloccati</strong></div>
    <p>Completa <b>3 incontri</b> con ciascun personaggio. Vale anche una sconfitta. Gioca in rete o come giocatore 1 contro il PC o sulla stessa tastiera. In palestra puoi provare tutti i costumi, senza fare punti.</p>
    <div class="costume-grid">${ordineLottatori
      .map((i) => {
        const ch = COLLEGHI[i],
          prize = Regia.premi[ch.id],
          { count, live } = data.costumes[i];
        return `<article class="costume-card ${live ? 'equipped' : ''}">
      <div class="costume-art" style="--cloth:${prize.body}">${faceTag(i, false, 'win', true)}</div>
      <div class="costume-copy"><div class="eyebrow">${esc(ch.who)} · ${count}/3</div>
      <h3>${esc(prize.name)}</h3><p>${esc(prize.desc)}</p>
      <div class="stamps" aria-hidden="true">${[1, 2, 3].map((k) => '<i class="' + (k <= count ? 'stamp' : '') + '"></i>').join('')}</div>
      ${count === 3 ? cmd(live ? 'Costume base' : 'Indossa', 'costume', 'chip', i) : `<a class="link" href="/ufficio/mosse.html?pick=${i}&amp;costume=1">Prova in palestra →</a>`}
      </div></article>`;
      })
      .join('')}</div></section>`;
}
let profileFrame = 0;
function animateProfile() {
  cancelAnimationFrame(profileFrame);
  const cv = $('#profile-fighter');
  if (!cv) return;
  const i = data.me.avatar;
  const ch = Regia.costume(COLLEGHI[i], data.costumes[i].live);
  const ctx = cv.getContext('2d'),
    start = performance.now();
  const jokes = [
    ch.lines.taunt,
    'La pausa caffè è uno sport di contatto.',
    ch.lines.win,
    'Ho messo il KO in calendario.',
    ch.lines.pick,
  ];
  let at = 0,
    burst = -2000,
    last = -100;
  const quip = $('.quip');
  quip.textContent = jokes[0];
  $('#tease').onclick = () => {
    burst = performance.now();
    quip.textContent = jokes[++at % jokes.length];
    if (!Movimento.calm)
      quip.animate(
        [
          { transform: 'scale(.72) rotate(-8deg)' },
          { transform: 'scale(1.08)' },
          { transform: 'rotate(-4deg)' },
        ],
        { duration: 320 },
      );
  };
  let counted = false;
  const scores = Array.from(document.querySelectorAll('.highscores b'), (b) => [
    b,
    parseInt(b.textContent),
    b.textContent.includes('%') ? '%' : '',
  ]);
  function draw(now) {
    if (!cv.isConnected) return;
    const still = Movimento.calm;
    if (!still) profileFrame = requestAnimationFrame(draw);
    if (!still && now - last < 32) return;
    last = now;
    const elapsed = now - start;
    if (!counted)
      for (const [el, n, suffix] of scores)
        if (Number.isFinite(n))
          el.textContent =
            Math.round(n * (still ? 1 : 1 - Math.max(0, 1 - elapsed / 850) ** 3)) + suffix;
    counted = still || elapsed >= 850;
    if (!still && (document.hidden || cv.getBoundingClientRect().bottom < 0)) return;
    const t = still ? 0 : elapsed / 340;
    const hop = still ? 0 : Math.sin(Math.PI * Math.min(1, Math.max(0, now - burst) / 600));
    const a = Math.sin(t);
    const pose = {
      fl: [0.34 + hop * 0.27, -0.32],
      bl: [-0.37, -0.14],
      fa: [0.54 + hop * 1.1, 1.98 - hop * 1.75],
      ba: [1.36 + 0.2 * a + hop * 0.6, 1.32 - hop * 0.9],
      lean: 0.04 * a + 0.1 * hop,
      tilt: 0.07 * Math.cos(t * 1.6),
      sy: 1 + 0.018 * a,
    };
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 320, 320);
    ctx.beginPath();
    ctx.ellipse(158, 294, 80 - 18 * hop, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#14141477';
    ctx.fill();
    ctx.save();
    ctx.translate(162, 290 - 30 * hop);
    ctx.scale(-1, 1);
    drawBody(ctx, ch, pose, { expr: hop > 0.08 ? 'win' : 'normal', time: t * 20 });
    ctx.restore();
  }
  draw(start);
}
function history() {
  const { me: m, totals: t, history: h } = data;
  return `<div class="intro between"><h1>Il mio profilo</h1>${cmd('Esci', 'logout', 'secondary')}</div>
 <div class="profile-show"><div class="profile-info"><p class="eyebrow">${m.admin ? 'Amministratore' : 'Giocatore'} · dal ${date(m.created)}</p><h2>${esc(m.name)}</h2><p>${t.played} incontri in rete · ${t.wins} vittorie · ${data.events.filter((t) => t.champion === m.id).length} tornei vinti</p><div class="actions">${cmd('Modifica profilo', 'profile', 'primary')}<button id="tease" class="secondary">Provoca!</button></div></div><div class="quip" aria-live="polite"></div><canvas id="profile-fighter" aria-label="${esc(COLLEGHI[m.avatar].name)}" width="640" height="640"></canvas></div>
 <div class="panel between"><div><p class="eyebrow">Comandi</p><h3>Tastiera</h3><p>Salva sul profilo i comandi per te e per chi gioca sul tuo PC.</p></div>${cmd('Personalizza tasti', 'keys', 'secondary')}</div>
 ${data.profile ? statistics() : ''}
 ${guardaroba()}
 ${playing()}<h2 class="section">Ultimi incontri in rete</h2><div class="panel">${h.length ? `<div class="scroll"><table><thead><tr><th>Data</th><th>Evento</th><th>Risultato</th><th>Esito</th></tr></thead><tbody>${h.map((e) => `<tr><td>${date(e.at)}</td><td>${esc(e.title)}</td><td>${esc(e.result)}</td><td class="${e.won ? 'green' : ''}"><b>${e.won ? 'Vittoria' : 'Sconfitta'}</b></td></tr>`).join('')}</tbody></table></div>` : '<p>Ancora nessun incontro in rete. Sfida un collega per iniziare!</p>'}<p class="fine">Le sfide al PC e sulla stessa tastiera sono allenamenti e non contano nello storico.</p></div>`;
}
function listPage(admin) {
  const ended = (t) => ['done', 'cancel'].includes(t.phase);
  return `<div class="intro between"><h1>${admin ? 'Amministrazione' : 'Tornei'}</h1>${data.me.admin ? cmd('+ Crea torneo', 'create', 'primary') : ''}</div>
 ${admin ? `<div class="panel between"><div><h3>Codice invito</h3><p>${data.users.length} profili registrati. Condividi il codice solo con i colleghi.</p><details><summary>Mostra il codice</summary><code>${esc(data.invite)}</code> ${cmd('Copia', 'copyInvite')}</details></div></div><div class="panel between"><div><h3>Attesa della rissa · ${data.rumbleWait} s</h3><p>Il timer parte alla prima scelta, raggiunto il minimo di giocatori LAN.</p></div>${cmd('Modifica attesa', 'rumbleWait', 'secondary')}</div>` : playing()}
 ${admin ? `<div class="panel between"><div><h3>Scenari</h3><p>Assegna uno sfondo fisso o lascia la scelta ai giocatori. Puoi usare regole diverse per ogni torneo.</p></div>${cmd('Configura scenari', 'stageRules', 'secondary')}</div>` : ''}
 <h2 class="section">In programma e in corso</h2>${events(data.events.filter((t) => !ended(t)))}
 ${data.events.some(ended) ? '<h2 class="section">Archivio</h2>' + events(data.events.filter(ended)) : ''}`;
}
function fighterRow(t, m, uid, i) {
  const chosen = m.fighters?.[i],
    ch = COLLEGHI[chosen?.pick];
  const bye = m.state === 'bye' && i === 1;
  const won = uid && uid === m.winner;
  const name = bye ? 'Passaggio libero' : !uid ? 'Da definire' : chosen ? esc(chosen.name) : nameOf(uid);
  const title = ch
    ? esc(ch.short)
    : bye
      ? ''
      : !uid
        ? 'In attesa del vincitore'
        : m.state === 'done'
          ? 'Scelta non registrata'
          : m.state === 'bye'
            ? 'Passa il turno'
            : t.phase === 'cancel'
              ? 'Annullata'
              : 'Scelta in partita';
  return `<div class="contender ${won ? 'advanced' : ''} ${!uid ? 'pending' : ''}">
    <div class="mug">${ch ? faceTag(chosen.pick, !!i, won ? 'win' : m.state === 'done' ? 'hit' : 'normal', chosen.live) : bye ? '–' : '?'}</div>
    <div class="player-name"><strong>${name}</strong><span>${title}</span></div>
    <b class="points">${m.score?.[i] ?? m.liveScore?.[i] ?? (won ? '✓' : '–')}</b></div>`;
}
function cupBanner(t) {
  const games = t.matches.filter((m) => m.state !== 'bye');
  const done = games.filter((m) => m.state === 'done').length;
  const groups = t.phase === 'groups';
  const sub =
    t.phase === 'done'
      ? 'Sipario! Chi offre il caffè?'
      : groups
        ? 'Chi passa il girone evita la riunione.'
        : 'Una sconfitta e si torna in call.';
  return `<header class="cup-banner">
  <div><p>${groups ? 'Qualificazioni' : t.phase === 'done' ? 'Torneo concluso' : 'Eliminazione diretta'} · ${t.players.length} giocatori</p>
  <h1>${esc(t.name)}</h1>
  <div class="cup-meter"><div role="progressbar" aria-label="Incontri conclusi" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${games.length}"><i style="width:${(100 * done) / games.length}%"></i></div>
  <b>${done} / ${games.length} ${groups ? 'nei gironi' : 'incontri'}</b></div></div>
  <div class="cup-hero"><strong>${sub}</strong><img src="/trofeo.svg" alt=""></div>
  </header>`;
}
function statistics() {
  const { online: o, practice: p, cups, modes, fighters, trainingFighters } = data.profile;
  const fmt = (n) => n.toLocaleString('it-IT');
  const titles = {
    tournament: 'Tornei',
    duel: 'Duelli LAN',
    rumble: 'Rissa',
    cpu: 'PC · allenamento',
    local: 'Tastiera · allenamento',
  };
  const row = (name, s, arena = false) =>
    `<tr><td><b>${name}</b></td><td>${s.played}</td><td>${s.wins}</td><td>${s.played - s.wins}</td><td>${Math.round((s.wins * 100) / s.played)}%</td><td>${arena ? '–' : s.rounds + ' / ' + s.against}</td><td>${fmt(s.dmg)}</td><td>${s.blocks}</td><td>${s.ults}</td><td>${arena ? '–' : s.maxCombo}</td><td>${s.kills}</td><td>${arena ? '–' : fmt(s.points)}</td></tr>`;
  const table = (label, content) =>
    `<div class="scroll"><table><thead><tr><th>${label}</th><th>Match</th><th>V</th><th>P</th><th>Vittorie</th><th>Round V / P</th><th>Danni</th><th>Parate</th><th>Super</th><th>Combo max</th><th>KO rissa</th><th>Punti</th></tr></thead><tbody>${content}</tbody></table></div>`;
  const byFighter = (fighters) =>
    Object.entries(fighters)
      .sort((a, b) => b[1].played - a[1].played)
      .map(([i, s]) => row(esc(COLLEGHI[i].short), s))
      .join('');
  return `<section class="panel records"><h3>Il mio palmarès</h3>
    <div class="highscores">${[
      [o.played ? Math.round((o.wins * 100) / o.played) + '%' : '–', 'Vittorie LAN'],
      [o.maxCombo, 'Combo record'],
      [o.ults, 'Super in rete'],
      [o.kills, 'KO in rissa'],
      [cups.filter((c) => c.place).length, 'Podi'],
      [p.played, 'Allenamenti'],
    ]
      .map(([n, s]) => `<div><b>${n}</b>${s}</div>`)
      .join('')}</div>
    ${
      o.played || p.played
        ? `<details><summary>Statistiche per modalità e lottatore</summary>${table(
            'Modalità',
            Object.keys(titles)
              .map((k) => (modes[k] ? row(titles[k], modes[k], k === 'rumble') : ''))
              .join(''),
          )}
    ${Object.keys(fighters).length ? table('Lottatore in rete', byFighter(fighters)) : ''}${p.played ? table('Lottatore in allenamento', byFighter(trainingFighters)) : ''}<p class="fine">V = vittorie, P = sconfitte. I vecchi risultati contano nel totale. Le statistiche di combattimento e i costumi sono disponibili dagli incontri registrati con questa versione. Gli allenamenti sono separati.</p></details>`
        : ''
    }
    ${cups.length ? `<details open><summary>Tornei e piazzamenti</summary>${cups.map((x) => `<a class="cup-record" href="#tornei/${x.id}"><b>${esc(x.name)}</b><span>${x.place ? x.place + '° posto' : x.phase === 'done' ? 'Eliminato' : phaseLabel[x.phase]} · ${x.wins} V / ${x.played - x.wins} P · Round ${x.rounds}–${x.against}</span>${x.standing ? `<span>Girone ${x.group} · ${x.rank}° · ${x.standing.w} V / ${x.standing.l} P · Diretti vinti ${x.standing.h} · Diff. round ${x.standing.d}</span>` : ''}</a>`).join('')}</details>` : ''}
  </section>`;
}
function matchBox(t, m) {
  const mine = t.mine.includes(m.id),
    ready = m.state === 'ready' && t.phase !== 'cancel',
    done = m.state === 'done',
    bye = m.state === 'bye';
  const label = bye
    ? 'Passa il turno'
    : done
      ? m.reason === 'played'
        ? 'Conclusa'
        : 'A tavolino'
      : m.live
        ? 'In diretta'
        : ready
          ? 'Pronta'
          : t.phase === 'cancel'
            ? 'Annullata'
            : 'In attesa';
  return `<article data-game="${m.id}" class="match ${mine ? 'mine' : ''} ${m.live ? 'on-air' : done ? 'played' : ready ? 'available' : 'waiting'}"><small title="Round necessari per vincere"><b>${m.group ? 'Giornata ' + m.round : 'Match ' + (m.index + 1)} · ${m.target ?? 2} round</b><em>${label}</em></small>${[m.a, m.b].map((p, i) => fighterRow(t, m, p, i)).join('')}
 ${ready ? `<div class="actions">${mine ? `<a class="chip" href="${roomUrl(m.id)}">Entra →</a>` : ''} ${m.live && t.rules?.spectators !== false ? `<a class="chip" href="${roomUrl(m.id)}&watch=1">Guarda</a>` : ''}${cmd('Copia link', 'copy', 'chip', m.id)}${data.me.admin ? cmd('Gestisci', 'forfeit', 'chip', m.id) : ''}</div>` : ''}</article>`;
}
function detail(t) {
  if (!t?.matches) return '<p class="intro">Torneo non trovato.</p>';
  const me = data.me.id,
    open = t.phase === 'open',
    joined = t.players.includes(me),
    a = data.me.admin,
    knock = t.matches.filter((m) => !m.group),
    max = knock.at(-1)?.round;
  const first = t.matches.find((m) => t.mine.includes(m.id));
  const groups = t.tables
    .map(
      (
        rows,
        i,
      ) => `<section class="panel group-stage"><div class="between"><h3>Girone ${i + 1}</h3><span class="fine">Passano i primi ${t.pass}</span></div>
 <div class="scroll"><table><thead><tr><th>#</th><th>Giocatore</th><th>Ultima scelta</th><th>Giocate</th><th>Vinte</th><th>Perse</th><th>Scontri diretti vinti</th><th>Diff. round</th></tr></thead>
 <tbody>${rows.map((r, j) => `<tr data-standing="${r.id}" class="${j < t.pass ? 'qualified' : ''} ${me === r.id ? 'me' : ''}"><td>${j + 1}</td><td>${nameOf(r.id)}</td><td>${lastFighter(t, r.id)}</td><td>${r.w + r.l}</td><td>${r.w}</td><td>${r.l}</td><td>${r.h}</td><td>${r.d > 0 ? '+' : ''}${r.d}</td></tr>`).join('')}</tbody></table></div>
 <div class="matches">${t.matches
   .filter((m) => m.group === i + 1)
   .map((m) => matchBox(t, m))
   .join('')}</div></section>`,
    )
    .join('');
  return `<div class="details stack"><div class="between"><a class="link" href="#tornei">← Tornei</a>${cmd('Copia link del torneo', 'share')}</div>${t.matches.length && t.phase !== 'cancel' ? cupBanner(t) : '<div>' + statusTag(t) + '</div><h1>' + esc(t.name) + '</h1>'}
 ${ruleSummary(t)}
 ${t.kind === 'groups' ? `<p>Gironi bilanciati fino a ${t.size} persone, ${t.rules?.returnGames ? 'andata e ritorno' : 'sola andata'}. Si qualificano ${t.pass} per girone. A parità di vittorie contano gli scontri fra i pari merito, poi la differenza round e infine l’ordine iniziale.</p>` : ''}
 <div class="actions">${open ? (joined ? cmd('Ritira iscrizione', 'withdraw', 'secondary') : cmd('Iscriviti', 'enroll', 'primary')) : ''}
 ${a && open ? cmd('Avvia torneo', 'begin', 'primary') + cmd('Modifica', 'edit', 'secondary') : ''}
 ${a && !['cancel', 'done'].includes(t.phase) ? cmd('Annulla torneo', 'cancel', 'danger') : ''}</div></div>
 ${first ? `<div class="panel notice between"><h3>Il tuo turno contro ${nameOf(first.a === me ? first.b : first.a)}</h3>${joinLink(first.id)}</div>` : ''}
 ${t.awards ? Premi.panel(t.awards) : ''}
 ${open ? `<section class="panel stack"><h3>Iscritti</h3><div class="row">${t.players.map((k) => `<span class="person">${faceTag(data.users.find((u) => u.id === k).avatar)}${nameOf(k)}${a ? cmd('×', 'remove', 'remove', k) : ''}</span>`).join('') || 'Ancora nessun iscritto.'}</div></section>` : ''}
 ${
   knock.length
     ? `<h2 class="section">Tabellone</h2><div class="round-buttons" hidden></div><div class="scroll"><div class="bracket">${Array.from(
         { length: max },
         (_, i) =>
           `<div class="round"><h3>${['Finale', 'Semifinali', 'Quarti', 'Ottavi', 'Sedicesimi', 'Trentaduesimi'][max - i - 1]}</h3>${knock
             .filter((m) => m.round === i + 1)
             .map(
               (m) =>
                 '<div class="node' +
                 (m.state === 'done' || m.state === 'bye' ? ' completed' : '') +
                 '">' +
                 matchBox(t, m) +
                 '</div>',
             )
             .join('')}</div>`,
       ).join('')}</div></div>`
     : ''
 }
 ${groups ? '<h2 class="section">Qualificazioni</h2>' + groups : ''}`;
}
let roundLayout;
function refreshBracket(oldRows, oldGames) {
  roundLayout?.disconnect();
  const bar = $('.round-buttons');
  if (bar) {
    const board = $('.bracket'),
      port = board.parentElement;
    for (const round of board.children) {
      const button = document.createElement('button');
      button.className = 'chip';
      button.textContent = round.firstElementChild.textContent;
      button.onclick = () =>
        port.scrollBy({
          left: round.getBoundingClientRect().left - port.getBoundingClientRect().left - 2,
          behavior: Movimento.calm ? 'instant' : 'smooth',
        });
      bar.append(button);
    }
    roundLayout = new ResizeObserver(() => {
      bar.hidden = port.scrollWidth <= port.clientWidth + 3;
    });
    roundLayout.observe(port);
  }
  if (Movimento.calm) return;
  for (const row of document.querySelectorAll('[data-standing]')) {
    const y = oldRows.get(row.dataset.standing);
    if (y != null) {
      const dy = y - row.getBoundingClientRect().y;
      if (dy && Math.abs(dy) < 540)
        row.animate(
          [{ transform: 'translateY(' + dy + 'px)', background: '#ffbd75' }, { transform: 'none' }],
          { duration: 570, easing: 'ease-out' },
        );
    }
  }
  for (const node of document.querySelectorAll('.played[data-game]')) {
    if (oldGames.has(node.dataset.game)) node.classList.add('new-win');
  }
}
async function refresh(force = false) {
  const token = ++requestId,
    [page = 'gioca', key] = route();
  try {
    const next = await api(
      'state?id=' + encodeURIComponent(key || '') + (page === 'profilo' ? '&profile=1' : ''),
    );
    if (token !== requestId) return;
    const fingerprint = JSON.stringify(next) + location.hash;
    if (!force && previous === fingerprint) return;
    const scroll = [...document.querySelectorAll('.scroll')].map((e) => e.scrollLeft);
    const oldRows = new Map(
      [...document.querySelectorAll('[data-standing]')].map((r) => [
        r.dataset.standing,
        r.getBoundingClientRect().y,
      ]),
    );
    const oldGames = new Set(
      [...document.querySelectorAll('[data-game]:not(.played)')].map((n) => n.dataset.game),
    );
    const details = [...document.querySelectorAll('#main details')].map((d) => d.open);
    previous = fingerprint;
    const wasPlaying = data?.events.some((t) => t.id === key && ['ko', 'groups'].includes(t.phase));
    data = next;
    Tasti.use(data.keys);
    $('#top').innerHTML = nav(page || 'gioca');
    $('#main').innerHTML =
      page === 'diretta'
        ? livePage()
        : page === 'profilo'
          ? history()
          : page === 'admin' && data.me.admin
            ? listPage(true)
            : page === 'tornei'
              ? key
                ? detail(data.events.find((t) => t.id === key))
                : listPage(false)
              : home();
    portraits($('#top'));
    portraits($('#main'));
    animateProfile();
    if (!force)
      document.querySelectorAll('#main details').forEach((el, i) => {
        if (i < details.length) el.open = details[i];
      });
    refreshBracket(oldRows, oldGames);
    const awards = page === 'tornei' && next.events.find((t) => t.id === key)?.awards;
    if (awards && wasPlaying) Premi.show({ awards });
    if (!force) document.querySelectorAll('.scroll').forEach((e, i) => (e.scrollLeft = scroll[i] || 0));
  } catch (e) {
    toast(e.message);
  }
}
const stageModes = {
  cpu: 'Contro il PC',
  local: 'Stessa tastiera',
  duel: 'Duelli in rete',
  rumble: 'Risse',
  tournament: 'Tornei',
};
const stageRules = {
  alternate: 'A turno, scelgono i giocatori',
  first: 'Decide il primo giocatore',
  character: 'A turno, in base al personaggio',
  random: 'Sorteggio a ogni cambio',
};
function stageRuleName(value) {
  return stageRules[value] ?? 'Fisso · ' + Fondali.names[Number(value)];
}
function stageField(key, label, value, inherit = false) {
  const option = (k, title) =>
    `<option value="${k}" ${k === value ? 'selected' : ''}>${esc(title)}</option>`;
  const rules = Object.entries(stageRules)
    .map(([k, title]) => option(k, title))
    .join('');
  const scenes = Fondali.names.map((name, i) => option(String(i), name)).join('');
  return `<label>${label}<select name="${key}">
    ${inherit ? option('inherit', 'Regola generale dei tornei') : ''}
    <optgroup label="Scelta degli scenari">${rules}</optgroup>
    <optgroup label="Scenario fisso">${scenes}</optgroup>
  </select></label>`;
}
function editStageRules() {
  const fields = Object.entries(stageModes)
    .map(([key, title]) => stageField(key, title, data.stageRules[key]))
    .join('');
  const d = modal(`<form id="stageRules"><h2>Scenari</h2>
    <p>Nei duelli si cambia a ogni round e nelle risse ogni 25 secondi. Se decide il primo giocatore, il suo scenario resta per tutto l’incontro.</p>
    <div class="stageModes">${fields}</div>
    <p class="fine">Ogni torneo può avere una regola propria. Impostala prima del sorteggio.</p>
    <p class="formError" role="alert"></p><button class="primary">Salva scenari</button></form>`);
  d.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    manage({ action: 'stageRules', stageRules: Object.fromEntries(new FormData(e.target)) });
  };
}
function tournamentFields(r = {}) {
  const best = (name, label, inherit = true) =>
    `<label>${label}<select data-rule name="${name}">${inherit ? '<option value="0">Come base</option>' : ''}${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${(r[name] ?? (inherit ? 0 : 2)) === n ? 'selected' : ''}>${n} ${n === 1 ? 'vittoria · secco' : 'vittorie su ' + (2 * n - 1)}</option>`).join('')}</select></label>`;
  const num = (key, label, min, max, value) =>
    `<label>${label}<input required data-rule type="number" name="${key}" min="${min}" max="${max}" value="${r[key] ?? value}"></label>`;
  const toggle = (key, label, yes = true) =>
    `<label class="rule-toggle"><input data-rule type="checkbox" name="${key}" ${(r[key] ?? yes) ? 'checked' : ''}>${label}</label>`;
  return `<fieldset class="round-rules"><legend>Round da vincere</legend><div class="cols">
  ${best('wins', 'Regola base', false)}<div id="qualifying">${best('groupWins', 'Gironi')}</div>
  ${best('semiWins', 'Semifinali')}${best('finalWins', 'Finale')}</div>
  <div class="fine" id="roundPreview"></div></fieldset>
  <fieldset class="round-rules"><legend>Combattimento</legend>
  <div class="cols">${num('seconds', 'Secondi per round', 15, 99, 99)}${num('hp', 'Vita iniziale', 500, 2000, 1000)}
  ${num('startMeter', 'Super iniziale (%)', 0, 100, 0)}${num('reconnect', 'Riconnessione (s)', 10, 180, 60)}</div>
  <div class="rule-grid">${toggle('autoBlock', 'Parata arretrando')}${toggle('carry', 'Conserva la carica tra round')}${toggle('mirror', 'Stesso lottatore per entrambi')}${toggle('spectators', 'Ammetti spettatori')}
  ${toggle('seeded', 'Usa ordine di iscrizione', false)}<div id="secondLeg">${toggle('returnGames', 'Gironi di andata e ritorno', false)}</div></div></fieldset>`;
}
function ruleSummary(t) {
  const r = t.rules ?? {};
  const wins = r.wins ?? 2;
  const stages = [
    ['Base', wins],
    ['Gironi', t.kind === 'groups' && r.groupWins],
    ['Semifinali', r.semiWins],
    ['Finale', r.finalWins],
  ];
  return `<div class="rule-tags">${stages
    .filter(([, v]) => v)
    .map(([s, v]) => `<b>${s} · ${v === 1 ? 'Round secco' : v + ' su ' + (2 * v - 1)}</b>`)
    .join(
      '',
    )}<span>${r.seconds ?? 99} s</span><span>${r.hp ?? 1000} PV</span><span>Super ${r.startMeter ?? 0}%</span></div>
  <details class="rules-detail"><summary>Regolamento e scenari</summary>
  <p>${typeName(t)} · ${t.players.length}/${t.limit} iscritti · ${r.seeded ? 'Ordine d’iscrizione' : 'Sorteggio casuale'} · ${r.spectators === false ? 'Spettatori disattivati' : 'Spettatori ammessi'}</p>
  <p>${r.autoBlock === false ? 'Parata solo manuale' : 'Parata anche arretrando'} · ${r.carry === false ? 'Carica ripristinata a ogni round' : 'Carica conservata'} · ${r.mirror === false ? 'Personaggi diversi obbligatori' : 'Doppioni ammessi'} · ${r.reconnect ?? 60} s per riconnettersi</p>
  <p>A tempo scaduto vince chi ha più vita, poi chi ha più punti nel round. In parità assoluta decide il sorteggio.</p>
  <p>Scenari · ${esc(stageRuleName(t.stageRule === 'inherit' || !t.stageRule ? data.stageRules.tournament : t.stageRule))}</p></details>`;
}
function lastFighter(t, id) {
  const game = t.matches
    .filter((m) => m.group && m.fighters?.some((f) => f?.uid === id))
    .sort((a, b) => (b.live ? Infinity : b.ended) - (a.live ? Infinity : a.ended))[0];
  const p = game?.fighters.find((f) => f?.uid === id);
  return p
    ? `<span class="standing-fighter">${faceTag(p.pick, false, 'normal', p.live)}${esc(COLLEGHI[p.pick].short)}</span>`
    : '–';
}
function edit(t) {
  const d =
    modal(`<form id="cup-options"><h2>${t ? 'Modifica torneo' : 'Nuovo torneo'}</h2><label>Nome<input name="name" required minlength="2" maxlength="56" placeholder="Coppa della pausa caffè" value="${esc(t?.name)}"></label>
 <label>Formula<select name="kind"><option value="ko">Eliminazione diretta</option><option value="groups">Gironi e fase a eliminazione diretta</option></select></label>
 <label>Numero massimo di iscritti<input name="limit" type="number" min="2" max="64" required value="${t?.limit || 32}"></label>
 <div class="cols" id="groupFields"><label>Posti per girone<input required name="size" type="number" min="2" max="12" value="${t?.size || 4}"></label><label>Qualificati per girone<input required name="pass" type="number" min="1" max="11" value="${t?.pass || 2}"></label></div>
 <div class="fine" id="preview"></div>
 ${tournamentFields(t?.rules)}
 ${stageField('stageRule', 'Scenari del torneo', t?.stageRule || 'inherit', true)}
 <p class="fine" id="stageSummary"></p>
 <p class="formError"></p><button class="primary">${t ? 'Salva' : 'Apri iscrizioni'}</button></form>`);
  const f = d.querySelector('form');
  f.kind.value = t?.kind || 'ko';
  f.oninput = () => {
    const rule = f.elements.stageRule.value;
    $('#stageSummary').textContent =
      rule === 'inherit'
        ? 'Regola generale · ' + stageRuleName(data.stageRules.tournament)
        : 'Solo per questo torneo · ' + stageRuleName(rule);
    const groups = f.kind.value === 'groups';
    $('#groupFields').hidden = !groups;
    $('#qualifying').hidden = $('#secondLeg').hidden = !groups;
    const wins = +f.elements.wins.value;
    $('#roundPreview').textContent =
      'Regola base · ' +
      (wins === 1
        ? 'Un solo round.'
        : 'Vince chi conquista ' + wins + ' round, fino a ' + (2 * wins - 1) + ' round per incontro.') +
      ' Le eccezioni valgono solo per la fase indicata.';
    f.size.disabled = f.pass.disabled = !groups;
    const n = t?.players.length || +f.limit.value,
      g = Math.ceil(n / +f.size.value),
      q = g * f.pass.value;
    const seeded = f.elements.seeded.checked;
    const valid = Math.floor(n / g) >= +f.pass.value && q >= 2 && q < n;
    $('#preview').textContent = groups
      ? valid
        ? `Con ${n} iscritti, ${g} gironi e ${q} qualificati.`
        : `Con ${n} iscritti il formato non è valido. Controlla posti e qualificati.`
      : 'I passaggi gratuiti al turno successivo sono automatici.';
    $('#preview').textContent += seeded ? ' Si segue l’ordine di iscrizione.' : ' Sorteggio casuale.';
  };
  f.oninput();
  f.onsubmit = (e) => {
    e.preventDefault();
    manage({
      action: t ? 'edit' : 'create',
      id: t?.id,
      name: f.elements.name.value,
      kind: f.kind.value,
      size: +f.size.value,
      pass: +f.pass.value,
      limit: +f.limit.value,
      rules: Object.fromEntries(
        [...f.querySelectorAll('[data-rule]')].map((e) => [
          e.name,
          e.type === 'checkbox' ? e.checked : Number(e.value),
        ]),
      ),
      stageRule: f.elements.stageRule.value,
    });
  };
}
function configureRumble() {
  const max = COLLEGHI.length;
  const options = (min, max, selected) =>
    Array.from(
      { length: max - min + 1 },
      (_, i) =>
        `<option value="${min + i}" ${min + i === selected ? 'selected' : ''}>${min + i}</option>`,
    ).join('');
  const d = modal(`<form id="rumbleForm">
    <div><p class="eyebrow">Tutti contro tutti</p><h2>Rissa in ufficio</h2>
    <p class="fine">Imposta i posti. Nella stanza sceglierai prima il tuo personaggio e poi, se vuoi, i bot.</p></div>
    <div class="rumbleFields">
    <label>Posti LAN, te incluso<select name="lan">${options(1, max, 6)}</select></label>
    <label>Bot fissi<select name="bots">${options(0, max - 1, 2)}</select></label>
    </div>
    <label>Se mancano colleghi<select name="empty">
      <option value="skip">Gioca con chi c’è</option>
      <option value="wait">Aspetta tutti i posti LAN</option>
      <option value="fill">Riempi i posti vuoti con altri bot</option>
    </select></label>
    <label>Ingresso sul ring<select name="groupSize"></select></label>
    <div class="formatPreview" aria-live="polite"></div>
    <label class="showRoom"><input type="checkbox" name="listed" checked> Mostra la stanza agli iscritti nella home LAN</label>
    <div><p class="fine" id="inviteMode"></p><p class="formError" role="alert"></p></div>
    <button class="primary" type="submit">Crea e scegli il personaggio →</button></form>`);
  const form = d.querySelector('form');
  const { lan, bots, empty, groupSize, listed } = form.elements;
  function refreshPlan(event) {
    if (+lan.value + +bots.value > max) {
      if (event?.target === bots) lan.value = max - Number(bots.value);
      else bots.value = max - Number(lan.value);
    }
    const seats = +lan.value,
      cpu = +bots.value,
      total = seats + cpu;
    const batch = +groupSize.value;
    groupSize.innerHTML =
      '<option value="0">Tutti insieme</option>' +
      Array.from(
        { length: Math.max(0, total - 2) },
        (_, i) =>
          `<option value="${i + 2}" ${i + 2 === batch ? 'selected' : ''}>Ondate da ${i + 2} ogni ${FormatoRissa.waveLabel}</option>`,
      ).join('');
    empty.disabled = seats === 1;
    const summary =
      total < 2
        ? 'Serve almeno un avversario. Aggiungi un bot o un posto LAN.'
        : seats === 1
          ? 'Giochi tu contro i bot.'
          : empty.value === 'wait'
            ? 'Il timer aspetta tutti i ' + seats + ' giocatori LAN.'
            : empty.value === 'fill'
              ? 'Ogni posto LAN vuoto alla partenza diventa un bot.'
              : 'Entrano solo i presenti' + (cpu ? ' e i bot scelti.' : '. Servono almeno 2 colleghi.');
    form.querySelector('.formatPreview').innerHTML =
      `<div class="between"><strong>${seats} LAN + ${cpu} bot</strong><b>${total} / ${max} posti</b></div>
      <div class="seatStrip" aria-hidden="true">${Array.from({ length: max }, (_, i) => '<i class="' + (i < seats ? 'human' : i < total ? 'cpu' : '') + '"></i>').join('')}</div>
      <p>${summary}${+groupSize.value ? ' Le ondate sono casuali. Ognuno gioca per sé.' : ''}</p>`;
    form.querySelector('#inviteMode').textContent =
      (listed.checked && seats > 1
        ? 'Si entra dalla home o dal link. '
        : seats > 1
          ? 'Si entra solo dal link. '
          : '') +
      'Timer di ' +
      data.rumbleWait +
      ' s alla prima scelta, appena ci sono abbastanza giocatori.';
    listed.parentElement.hidden = seats === 1;
    form.querySelector('[type=submit]').disabled = total < 2;
  }
  form.onchange = refreshPlan;
  refreshPlan();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    const format = {
      lan: +lan.value,
      bots: +bots.value,
      empty: empty.value,
      groupSize: +groupSize.value,
      listed: listed.checked && +lan.value > 1,
    };
    try {
      const result = await api('new', { kind: 'rumble', format });
      location.href = roomUrl(result.room);
    } catch (err) {
      form.querySelector('.formError').textContent = err.message;
      button.disabled = false;
    }
  };
}
async function manage(b) {
  try {
    const result = await api('manage', b);
    $('dialog').close();
    if (result.tid && route()[1] !== result.tid) location.hash = 'tornei/' + result.tid;
    else await refresh(true);
  } catch (e) {
    if ($('dialog').open && $('.formError')) $('.formError').textContent = e.message;
    else toast(e.message);
  }
}
document.addEventListener('click', async (e) => {
  const button = e.target.closest('[data-action]');
  if (!button) return;
  const { action, key } = button.dataset,
    t = data.events.find((x) => x.id === route()[1]);
  const option = (id, title, body) =>
    `<button class="option" data-action="${id}"><b>${title}</b>${body}</button>`;
  try {
    switch (action) {
      case 'costume':
        await manage({ action, pick: Number(key), live: !data.costumes[Number(key)].live });
        break;
      case 'replay':
        Premi.show({ awards: t.awards });
        break;
      case 'stageRules':
        editStageRules();
        break;
      case 'rumbleWait': {
        const d = modal(`<form><h2>Attesa della rissa</h2>
          <label>Secondi prima della partenza<input name="seconds" type="number" min="1" max="120" required step="1" value="${data.rumbleWait}"></label>
          <p>Da 1 a 120 secondi. Il valore predefinito è 15. I conti alla rovescia già avviati proseguono senza modifiche.</p>
          <p class="formError"></p><button class="primary">Salva attesa</button></form>`);
        d.querySelector('form').onsubmit = (ev) => {
          ev.preventDefault();
          manage({ action, seconds: ev.target.elements.seconds.valueAsNumber });
        };
        break;
      }
      case 'vs':
        modal(
          `<div class="stack"><h2>Sfida un collega</h2>${option('local', 'Stessa tastiera', 'Giocate in due su un PC.')}${option('net', 'Duello in rete', 'Crea una stanza e copia il link per il collega.')}</div>`,
        );
        break;
      case 'rumble':
        configureRumble();
        break;
      case 'local':
        location.href = '/partita.html?mode=local';
        break;
      case 'net': {
        const result = await api('new', { kind: 'duel' });
        location.href = roomUrl(result.room);
        break;
      }
      case 'motion':
        Movimento.edit();
        break;
      case 'help':
        modal(
          `<div class="stack"><h2>Comandi</h2>
          <p><b>Scenari</b> · Prima di confermare il personaggio, premi ${Tasti.key('ult')} o tocca la miniatura. In rete usa il menu della lobby. L’amministratore può impostare uno scenario per tutti.</p>
          <p><b>Duello</b> · ${Tasti.guide()} Prova ${Tasti.combo()}. Con Salsa Dolce premi ${Tasti.key('ult')} per il velociraptor o ${Tasti.key('block')} + ${Tasti.key('ult')} per il muletto.</p>
          <p><b>G2 sullo stesso PC</b> · ${Tasti.summary(1)} per salto, sinistra, parata, destra, pugno, calcio, speciale, ultimate e provocazione. N indica il tastierino numerico.</p>
          <p><b>Rissa</b> · ${Tasti.guide(true)} La super colpisce anche dietro. Infligge ${FormatoRissa.superMove.close} danni da vicino e ${FormatoRissa.superMove.edge} al bordo.</p>
          <p>Su schermi touch usa i tasti virtuali in orizzontale. M per l’audio. P per mettere in pausa i duelli liberi.</p>
          ${cmd('Personalizza tasti', 'keys', 'primary')}</div>`,
        );
        break;
      case 'logout':
        await api('logout', {});
        location.href = '/';
        break;
      case 'profile': {
        let choice = data.me.avatar;
        const d = modal(
          `<form><h2>Modifica profilo</h2><label>Soprannome<input name="name" required minlength="2" maxlength="22" value="${esc(data.me.name)}"></label><b>Avatar</b>${rosterGrid(choice)}<p class="formError"></p><button class="primary">Salva</button></form>`,
        );
        d.classList.add('wide');
        d.onclose = () => d.classList.remove('wide');
        d.querySelectorAll('[data-pick]').forEach(
          (p) =>
            (p.onclick = () => {
              d.querySelector('.selected').classList.remove('selected');
              p.classList.add('selected');
              choice = +p.dataset.pick;
            }),
        );
        d.querySelector('form').onsubmit = (ev) => {
          ev.preventDefault();
          manage({ action, avatar: choice, name: ev.target.elements.name.value });
        };
        break;
      }
      case 'create':
        edit();
        break;
      case 'edit':
        edit(t);
        break;
      case 'watchLink':
        copy(location.origin + roomUrl(key) + '&watch=1');
        break;
      case 'copyInvite':
        copy(data.invite);
        break;
      case 'share':
        copy(location.href);
        break;
      case 'copy':
        copy(location.origin + roomUrl(key));
        break;
      case 'keys':
        editKeys(data.keys);
        break;
      case 'forfeit': {
        const m = t.matches.find((m) => m.id === key),
          d = modal(
            `<div class="stack"><h2>Vittoria a tavolino</h2><p>Solo in caso di assenza o rinuncia. L’incontro terminerà ${m.target ?? 2}–0, anche se è già iniziato. Scegli il vincitore.</p>${[m.a, m.b].map((k) => `<button class="secondary" data-win="${k}">${nameOf(k)}</button>`).join('')}<p class="formError"></p></div>`,
          );
        d.querySelectorAll('[data-win]').forEach(
          (btn) =>
            (btn.onclick = () => {
              if (confirm('Confermi la vittoria di ' + btn.textContent + '?'))
                manage({ action, id: t.id, match: key, winner: +btn.dataset.win });
            }),
        );
        break;
      }
      default: {
        const msg = {
          remove: 'Rimuovere questo iscritto?',
          begin: 'Chiudere le iscrizioni e generare gli incontri?',
          cancel: 'Annullare il torneo e chiudere le sue partite?',
          withdraw: 'Ritirare la tua iscrizione?',
        }[action];
        if (!msg || confirm(msg)) await manage({ action, id: t.id, user: +key });
      }
    }
  } catch (err) {
    toast(err.message);
  }
});
window.onhashchange = () => {
  Premi.hide();
  $('dialog').close();
  window.scrollTo(0, 0);
  refresh(true);
};
refresh();
setInterval(() => {
  if (!document.hidden) refresh();
}, 3500);
