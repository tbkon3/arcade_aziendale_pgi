'use strict';
const fs = require('node:fs'),
  path = require('node:path');
const S = require('./archivio.cjs'),
  R = require('./stanze.cjs'),
  { check, rulesFor, walkover } = require('./tornei.cjs');
const Local = require('./locali.cjs');
const Party = require('./party.cjs');
const screens = new Map();
const tvAssets = new Set(['/trofeo.svg', ...assetsForTV()]);
function assetsForTV() {
  const html = fs.readFileSync(path.join(__dirname, 'public/partita.html'), 'utf8');
  return Array.from(html.matchAll(/(?:src|href)="(\/[^"]+)"/g), (m) => m[1]);
}
const { roster } = require('./motore.cjs');
const env = process.env,
  listen = env.CLUB_HOST || '127.0.0.1',
  port = Number(env.CLUB_PORT || 8787);
const tls = !!(env.CLUB_KEY && env.CLUB_CERT);
const servers = require('./rete.cjs').localAddresses();
if (listen !== '127.0.0.1' && !servers.includes(listen))
  throw Error('Indica un indirizzo IPv4 locale privato o della VPN disponibile sul PC.');
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
};
const assets = new Map();
function read(dir = '') {
  for (const entry of fs.readdirSync(path.join(__dirname, 'public', dir), { withFileTypes: true })) {
    const key = dir + entry.name;
    if (entry.isDirectory()) read(key + '/');
    else if (entry.isFile() && types[path.extname(key)])
      assets.set('/' + key, fs.readFileSync(path.join(__dirname, 'public', key)));
  }
}
read();
const open = new Set([
  '/tv-pair.html',
  '/tv-pair.js',
  '/party.css',
  '/accesso.html',
  '/club.css',
  '/accesso.js',
  '/tazza.svg',
  '/icona.svg',
  '/logo-progaming.svg',
]);
const attempts = new Map();
setInterval(() => {
  attempts.clear();
  screens.clear();
}, 60000).unref();
async function request(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  const send = (obj, status = 200) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
  };
  try {
    const origin =
      env.CLUB_ORIGIN || (tls ? 'https' : 'http') + '://' + listen + ':' + server.address().port;
    check(req.headers.host === new URL(origin).host, 'Indirizzo non configurato.', 403);
    const url = new URL(req.url, origin),
      p = url.pathname;
    const u = S.account(req.headers.cookie);
    const d = Party.display(req.headers.cookie);
    if (req.method === 'GET') {
      if (p === '/api/tv' || p === '/api/tv/qr' || p.startsWith('/api/tv/live/')) {
        check(d, 'Riapri la TV.', 401);
        if (p === '/api/tv') return send(Party.tvState(d));
        if (p === '/api/tv/qr') {
          res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
          return res.end(Party.qrPath(d, origin));
        }
        return Party.watch(d, p.slice('/api/tv/live/'.length), res);
      }
      if (p === '/favicon.ico') {
        res.writeHead(204);
        return res.end();
      }
      if (p.startsWith('/api/')) {
        check(u, 'Accedi per continuare.', 401);
        if (p === '/api/stages')
          return send({
            stageRules: S.stageRules(),
            my8: S.my8(u.id),
            costumes: S.costumes(u.id),
            keys: S.keysFor(u.id),
          });
        if (p === '/api/turn') return send({ ready: S.turn(u.id) });
        if (p === '/api/state')
          return send({
            ...S.summary(u, R.active, url.searchParams.get('id'), R.playing),
            ...(url.searchParams.get('profile') === '1' ? { profile: S.profile(u.id) } : {}),
            roster,
            openRumbles: R.openRumbles(),
            live: R.list().concat(Local.list()),
          });
        if (p.startsWith('/api/watch/')) {
          const key = p.slice(11),
            cast = Local.sessions.get(key);
          if (cast) return require('./dirette.cjs').watch(cast, res);
          return R.watch(key, res);
        }
        if (p.startsWith('/api/live/')) return R.attach(p.slice(10), u, res);
        return send({}, 404);
      }
      let asset = p === '/' ? '/index.html' : p;
      if (p === '/tv') {
        if (!d) {
          const ip = req.socket.remoteAddress;
          screens.set(ip, (screens.get(ip) || 0) + 1);
          check(screens.get(ip) <= 12, 'Attendi un minuto.', 429);
          res.setHeader(
            'Set-Cookie',
            'pgi_tv=' +
              Party.openTV() +
              '; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200' +
              (origin.startsWith('https:') ? '; Secure' : ''),
          );
        }
        asset = d?.hall ? '/partita.html' : '/tv-pair.html';
      }
      if (p === '/party') asset = u ? '/partita.html' : '/accesso.html';
      if (!u && !open.has(asset) && !(d?.hall && (p === '/tv' || tvAssets.has(asset)))) {
        if (asset === '/index.html' || asset.endsWith('.html')) asset = '/accesso.html';
        else return send({}, 401);
      }
      check(assets.has(asset), 'Risorsa non disponibile.', 404);
      res.writeHead(200, { 'Content-Type': types[path.extname(asset)] + '; charset=utf-8' });
      return res.end(assets.get(asset));
    }
    check(
      req.method === 'POST' &&
        req.headers.origin === origin &&
        req.headers['content-type']?.split(';')[0] === 'application/json',
      'Richiesta non consentita.',
      403,
    );
    let body = '';
    req.setEncoding('utf8');
    for await (const s of req) {
      body += s;
      check(body.length <= 4096, 'Richiesta troppo grande.', 413);
    }
    let b;
    try {
      b = JSON.parse(body);
    } catch {
      check(false, 'Formato non valido.');
    }
    check(b && typeof b === 'object', 'Dati non validi.');
    function cookie(key) {
      res.setHeader(
        'Set-Cookie',
        'club=' +
          key +
          '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
          (key ? 604800 : 0) +
          (origin.startsWith('https:') ? '; Secure' : ''),
      );
    }
    if (['/api/login', '/api/signup'].includes(p)) {
      const ip = req.socket.remoteAddress,
        attempt = (attempts.get(ip) || 0) + 1;
      attempts.set(ip, attempt);
      check(attempt <= 55, 'Troppi tentativi. Attendi un minuto.', 429);
      const key = await S.auth(b, p === '/api/signup');
      attempts.set(ip, Math.max(0, (attempts.get(ip) || 0) - 1));
      S.logout(req.headers.cookie);
      cookie(key);
      return send({});
    }
    check(u, 'Accedi per continuare.', 401);
    if (p === '/api/logout') {
      R.disconnect(u.id);
      S.logout(req.headers.cookie);
      cookie('');
      return send({});
    }
    if (p === '/api/party') {
      if (['join', 'pair'].includes(b.action)) {
        const key = 'party:' + u.id;
        attempts.set(key, (attempts.get(key) || 0) + 1);
        check(attempts.get(key) <= 35, 'Attendi un minuto per rientrare.', 429);
      }
      return send(Party.command(u, b));
    }
    if (p === '/api/new') {
      const openRooms = [...R.rooms.values()].filter((r) => r.creator === u.id && !r.members.length);
      check(openRooms.length < 10, 'Troppe stanze vuote.');
      const obj = R.create(b);
      R.rooms.get(obj.room).creator = u.id;
      return send(obj);
    }
    if (p === '/api/local') return send(Local.command(u, b));
    if (p === '/api/play') {
      R.command(b.room, u, b);
      return send({});
    }
    if (p === '/api/manage') {
      if (b.action === 'forfeit') {
        S.admin(u);
        const pair = S.getMatch(b.match);
        check(
          pair &&
            pair.t.id === b.id &&
            pair.m.state === 'ready' &&
            [pair.m.a, pair.m.b].includes(b.winner),
          'Partita non valida.',
        );
        R.forfeit(b.match, walkover(rulesFor(pair.t, pair.m).wins, b.winner === pair.m.a), u.id);
        return send({});
      }
      const result = S.action(u, b);
      if (b.action === 'rumbleWait') R.refreshLobbyTimers();
      if (b.action === 'cancel') for (const m of S.tournaments.get(b.id).matches) R.abandon(m.id);
      return send(result);
    }
    send({}, 404);
  } catch (e) {
    if (!e.status) console.error(e);
    if (!res.headersSent)
      send({ error: e.status ? e.message : 'Errore interno. Riprova.' }, e.status || 500);
  }
}
const server = tls
  ? require('node:https').createServer(
      { key: fs.readFileSync(env.CLUB_KEY), cert: fs.readFileSync(env.CLUB_CERT) },
      request,
    )
  : require('node:http').createServer(request);
server.on('error', (e) => {
  console.error('Avvio non riuscito.', e.message);
  process.exit(1);
});
server.listen(port, listen, () => {
  R.timers();
  setInterval(Party.sweep, 250).unref();
  console.log(
    'Vendicatori | ' +
      (env.CLUB_ORIGIN || (tls ? 'https' : 'http') + '://' + listen + ':' + server.address().port),
  );
  if (S.get('bootstrap')) console.log('Primo amministratore (uso singolo) | ' + S.get('bootstrap'));
  console.log('Invito colleghi | ' + S.get('invite'));
  if (!tls && !env.CLUB_ORIGIN)
    console.log(
      'HTTP. Usa solo in locale o dentro una VPN fidata. Per HTTPS configura certificato e chiave.',
    );
  console.log('Indirizzi disponibili | ' + servers.join(', '));
  console.log('Per interrompere premi Ctrl+C.');
});

module.exports = server;
