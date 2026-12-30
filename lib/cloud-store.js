/* Tujuan modul
 * Menangani permintaan akun dan penyimpanan arsip cloud di server.
 */
const {
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
} = require('node:crypto');
const { promisify } = require('node:util');
const derive = promisify(scrypt);
const COOKIE = 'movie_diary_session';
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_ARCHIVE = 3 * 1024 * 1024;
const hash = (s) => createHash('sha256').update(s).digest('hex');
const mac = (secret, s) => createHmac('sha256', secret).update(s).digest('base64url');
function equal(a, b) {
  const x = Buffer.from(String(a)),
    y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}
async function passwordHash(password, salt = randomBytes(16).toString('hex')) {
  const key = await derive(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return salt + ':' + key.toString('hex');
}
async function verifyPassword(password, record) {
  const salt =
    typeof record === 'string' && /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(record)
      ? record.slice(0, 32)
      : '00000000000000000000000000000000';
  return equal(await passwordHash(password, salt), record || '');
}
function archiveValid(x) {
  return (
    x &&
    typeof x === 'object' &&
    Array.isArray(x.movies) &&
    Array.isArray(x.logs) &&
    Array.isArray(x.playlists)
  );
}
function sessionValue(account, key, secret, now) {
  const payload = Buffer.from(
    JSON.stringify({ key, id: account.id, version: account.version, exp: now + SESSION_MS }),
  ).toString('base64url');
  return payload + '.' + mac(secret, payload);
}
function readSession(req, secret, now) {
  const cookie = (req.headers.cookie || '')
    .split(';')
    .map((x) => x.trim())
    .find((x) => x.startsWith(COOKIE + '='));
  if (!cookie) return null;
  const [payload, sig, ...extra] = cookie.slice(COOKIE.length + 1).split('.');
  if (!payload || !sig || extra.length || !equal(mac(secret, payload), sig)) return null;
  try {
    const value = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (
      !/^[a-f0-9]{64}$/.test(value.key) ||
      !Number.isSafeInteger(value.exp) ||
      value.exp <= now ||
      typeof value.id !== 'string'
    )
      return null;
    return value;
  } catch {
    return null;
  }
}
function setCookie(res, value, secure, age = SESSION_MS / 1000) {
  res.setHeader(
    'Set-Cookie',
    COOKIE +
      '=' +
      value +
      '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
      age +
      (secure ? '; Secure' : ''),
  );
}
function reply(res, code, body) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(body));
}
function sameOrigin(req) {
  try {
    const origin = new URL(req.headers.origin);
    return ['https:', 'http:'].includes(origin.protocol) && origin.host === req.headers.host;
  } catch {
    return false;
  }
}
// Store interface: read(path) -> {value,etag}|null, create(path,value,options),
// replace(path,value,etag,options). Conditional writes prevent cross-device overwrites.
// Menangani permintaan HTTP untuk akun dan arsip menggunakan antarmuka penyimpanan.
function createCloudHandler({ store, secret, now = Date.now, secure = false }) {
  const configured = typeof secret === 'string' && Buffer.byteLength(secret) >= 32 && !!store;
  const accountPath = (key) => 'movie-diary/accounts/' + key + '.json';
  const archivePath = (id) => 'movie-diary/users/' + id + '/archive.json';
  async function authenticated(req) {
    const token = readSession(req, secret, now());
    if (!token) return null;
    const row = await store.read(accountPath(token.key));
    if (!row || row.value.id !== token.id || row.value.version !== token.version) return null;
    return { account: row.value, key: token.key };
  }
  async function allowAttempt(req) {
    // Vercel supplies the forwarded client IP. A fixed window also expires in storage.
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
      .split(',')[0]
      .trim();
    const bucket = Math.floor(now() / 900000);
    const path = 'movie-diary/limits/' + hash(mac(secret, ip) + ':' + bucket) + '.json';
    for (let attempt = 0; attempt < 5; attempt++) {
      const row = await store.read(path);
      if (row && row.value.count >= 20) return false;
      const value = { count: (row?.value.count || 0) + 1 };
      try {
        if (row) await store.replace(path, value, row.etag, { ttlDays: 1 });
        else await store.create(path, value, { ttlDays: 1 });
        return true;
      } catch (error) {
        if (!store.isConflict(error)) throw error;
      }
    }
    return false;
  }
  return async function handler(req, res) {
    if (req.method === 'GET' && req.query?.action === 'status') {
      if (!configured) return reply(res, 200, { configured: false, user: null });
      try {
        const auth = await authenticated(req);
        return reply(res, 200, {
          configured: true,
          user: auth ? { id: auth.account.id, username: auth.account.username } : null,
        });
      } catch {
        return reply(res, 503, { error: 'Cloud storage is unavailable.' });
      }
    }
    if (req.method !== 'POST') return reply(res, 405, { error: 'Method not allowed.' });
    if (!configured) return reply(res, 503, { error: 'Cloud is not configured.' });
    if (!sameOrigin(req)) return reply(res, 403, { error: 'Invalid request origin.' });
    if (
      !String(req.headers['content-type'] || '')
        .toLowerCase()
        .startsWith('application/json')
    )
      return reply(res, 415, { error: 'JSON required.' });
    let body = req.body;
    try {
      if (typeof body === 'string') body = JSON.parse(body);
    } catch {
      return reply(res, 400, { error: 'Invalid JSON.' });
    }
    if (!body || typeof body !== 'object') return reply(res, 400, { error: 'Invalid request.' });
    try {
      if (body.action === 'register' || body.action === 'login' || body.action === 'recover') {
        if (!(await allowAttempt(req)))
          return reply(res, 429, { error: 'Too many attempts. Try again in 15 minutes.' });
        const username = String(body.username || '')
          .trim()
          .toLowerCase();
        const password = typeof body.password === 'string' ? body.password : '';
        if (!/^[a-z0-9_]{3,32}$/.test(username) || password.length > 128 || !password.length)
          return reply(res, 400, {
            error: 'Use a 3–32 character username (a–z, 0–9, _) and a valid password.',
          });
        const key = hash(username),
          path = accountPath(key),
          row = await store.read(path);
        let account = row?.value;
        if (body.action === 'register') {
          if (password.length < 12)
            return reply(res, 400, { error: 'Use a password with at least 12 characters.' });
          if (account) return reply(res, 409, { error: 'Username is already taken.' });
          const recoveryCode = randomBytes(24).toString('hex');
          account = {
            id: randomUUID(),
            username,
            password: await passwordHash(password),
            recoveryHash: hash(recoveryCode),
            version: 1,
          };
          try {
            await store.create(path, account);
          } catch (error) {
            if (store.isConflict(error))
              return reply(res, 409, { error: 'Username is already taken.' });
            throw error;
          }
          setCookie(res, sessionValue(account, key, secret, now()), secure);
          return reply(res, 200, {
            user: { id: account.id, username: account.username },
            recoveryCode,
          });
        } else if (body.action === 'recover') {
          const code = String(body.recoveryCode || '')
            .trim()
            .toLowerCase();
          if (
            password.length < 12 ||
            !/^[a-f0-9]{48}$/.test(code) ||
            !account ||
            !equal(hash(code), account.recoveryHash || '')
          )
            return reply(res, 401, { error: 'Invalid recovery details or password too short.' });
          const recoveryCode = randomBytes(24).toString('hex');
          account = {
            ...account,
            password: await passwordHash(password),
            recoveryHash: hash(recoveryCode),
            version: account.version + 1,
          };
          await store.replace(path, account, row.etag);
          setCookie(res, sessionValue(account, key, secret, now()), secure);
          return reply(res, 200, {
            user: { id: account.id, username: account.username },
            recoveryCode,
          });
        } else if (!(await verifyPassword(password, account?.password))) {
          return reply(res, 401, { error: 'Invalid username or password.' });
        }
        if (!account) return reply(res, 401, { error: 'Invalid username or password.' });
        setCookie(res, sessionValue(account, key, secret, now()), secure);
        return reply(res, 200, { user: { id: account.id, username: account.username } });
      }
      if (body.action === 'logout') {
        const current = await authenticated(req);
        if (current && body.userId && current.account.id !== body.userId)
          return reply(res, 401, {
            error: 'The signed-in account changed.',
            code: 'session_mismatch',
          });
        setCookie(res, '', secure, 0);
        return reply(res, 200, { ok: true });
      }
      const auth = await authenticated(req);
      if (!auth) return reply(res, 401, { error: 'Please sign in again.' });
      if (body.userId !== auth.account.id)
        return reply(res, 401, {
          error: 'The signed-in account changed. Sign in again.',
          code: 'session_mismatch',
        });
      if (body.action === 'change-password') {
        const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
        const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
        if (newPassword.length < 12 || newPassword.length > 128)
          return reply(res, 400, { error: 'Use a new password with 12–128 characters.' });
        if (!(await verifyPassword(currentPassword, auth.account.password)))
          return reply(res, 401, { error: 'Current password is incorrect.' });
        const key = auth.key;
        const path = accountPath(key);
        const row = await store.read(path);
        if (!row || row.value.id !== auth.account.id || row.value.version !== auth.account.version)
          return reply(res, 409, { error: 'Account changed. Sign in again and retry.' });
        const account = {
          ...row.value,
          password: await passwordHash(newPassword),
          version: row.value.version + 1,
        };
        try {
          await store.replace(path, account, row.etag);
        } catch (error) {
          if (store.isConflict(error))
            return reply(res, 409, { error: 'Account changed. Sign in again and retry.' });
          throw error;
        }
        setCookie(res, sessionValue(account, key, secret, now()), secure);
        return reply(res, 200, { ok: true });
      }
      const path = archivePath(auth.account.id);
      if (body.action === 'load') {
        const row = await store.read(path);
        return reply(res, 200, { row: row ? row.value : null });
      }
      if (body.action === 'save') {
        if (
          !archiveValid(body.archive) ||
          Buffer.byteLength(JSON.stringify(body.archive)) > MAX_ARCHIVE
        )
          return reply(res, 413, { error: 'Invalid archive or archive exceeds 3 MB.' });
        let row = await store.read(path);
        for (let attempt = 0; attempt < 2; attempt++) {
          const revision = row ? row.value.revision : null;
          // A retry after a lost response can already be stored.
          if (row && JSON.stringify(row.value.archive) === JSON.stringify(body.archive))
            return reply(res, 200, { revision });
          if (body.revision !== revision)
            return reply(res, 409, {
              error: 'Archive changed on another device.',
              code: 'conflict',
            });
          const value = { archive: body.archive, revision: (revision || 0) + 1 };
          try {
            if (row) await store.replace(path, value, row.etag);
            else await store.create(path, value);
            return reply(res, 200, { revision: value.revision });
          } catch (error) {
            if (!store.isConflict(error)) throw error;
            row = await store.read(path);
          }
        }
        if ((row ? row.value.revision : null) !== body.revision)
          return reply(res, 409, { error: 'Archive changed on another device.', code: 'conflict' });
        console.error('Movie Diary cloud save retry exhausted: revision unchanged');
        return reply(res, 503, {
          error: 'Cloud save could not be completed. Please retry.',
          diagnostic: 'update / RevisionUnchanged',
        });
      }
      return reply(res, 400, { error: 'Unknown action.' });
    } catch (error) {
      const operation = ['read', 'create', 'update'].includes(error?.storageOperation)
        ? error.storageOperation
        : 'request';
      const kind = /^[A-Za-z][A-Za-z0-9]{0,60}$/.test(error?.name || '') ? error.name : 'Error';
      console.error('Movie Diary cloud request failed:', operation, kind);
      return reply(res, 503, {
        error: 'Cloud storage is unavailable. Try again later.',
        diagnostic: operation + ' / ' + kind,
      });
    }
  };
}
module.exports = { createCloudHandler };
