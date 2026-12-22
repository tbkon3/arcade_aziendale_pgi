'use strict';
const { check, integer } = require('./tornei.cjs');
const { randomBytes, timingSafeEqual, scrypt, createHash } = require('node:crypto');
const derive = require('node:util').promisify(scrypt);
const secret = () => randomBytes(24).toString('base64url');
const digest = (k) => createHash('sha256').update(k).digest('hex');

// I codici vengono ricontrollati nella transazione dopo il calcolo asincrono della password.
module.exports = function accessi({ query, get, put, transaction }) {
  function account(cookie = '') {
    const key = cookie.match(/(?:^|; *)club=([A-Za-z0-9_-]+)/)?.[1];
    if (!key) return;
    return query(
      'SELECT u.id,u.name,u.avatar,u.admin,u.created FROM users u JOIN sessions s ON s.uid=u.id WHERE s.hash=? AND s.expires>?',
    ).get(digest(key), Date.now());
  }
  function logout(cookie = '') {
    const key = cookie.match(/(?:^|; *)club=([A-Za-z0-9_-]+)/)?.[1];
    if (key) query('DELETE FROM sessions WHERE hash=?').run(digest(key));
  }
  function nickname(s) {
    check(
      typeof s === 'string' && /^[\p{L}\p{N}][\p{L}\p{N} ._'-]{1,21}$/u.test(s.trim()),
      'Usa un soprannome da 2 a 22 caratteri.',
    );
    return s.trim();
  }
  async function auth(data, signup) {
    const name = nickname(data.name);
    check(
      typeof data.password === 'string' && data.password.length >= 8 && data.password.length <= 128,
      'Usa una password da 8 a 128 caratteri.',
    );
    const old = query('SELECT * FROM users WHERE name=?').get(name);
    const invited = () => data.code && (data.code === get('invite') || data.code === get('bootstrap'));
    if (signup) {
      check(invited(), 'Codice di invito non valido.', 403);
      check(integer(data.avatar, 0, 13), 'Seleziona un avatar.');
    }
    const salt = signup || !old ? secret() : old.salt;
    const pass = await derive(data.password, salt, 64, {
      N: 32768,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    });
    return transaction(() => {
      let uid = old?.id;
      if (signup) {
        check(invited(), 'Codice scaduto.', 403);
        check(!query('SELECT 1 FROM users WHERE name=?').get(name), 'Soprannome già in uso.');
        const admin = Number(data.code === get('bootstrap'));
        uid = query('INSERT INTO users(name,avatar,pass,salt,admin,created) VALUES(?,?,?,?,?,?)').run(
          name,
          data.avatar,
          pass.toString('hex'),
          salt,
          admin,
          Date.now(),
        ).lastInsertRowid;
        if (admin) put('bootstrap', '');
      } else
        check(
          old && timingSafeEqual(pass, Buffer.from(old.pass, 'hex')),
          'Soprannome o password errati.',
          401,
        );
      const key = secret();
      query('DELETE FROM sessions WHERE expires<?').run(Date.now());
      query('INSERT INTO sessions VALUES(?,?,?)').run(digest(key), uid, Date.now() + 7 * 86400000);
      return key;
    });
  }

  return { account, logout, auth, nickname };
};
