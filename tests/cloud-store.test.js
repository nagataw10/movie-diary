const test = require('node:test');
const assert = require('node:assert/strict');
const { createCloudHandler } = require('../lib/cloud-store');

function memoryStore() {
  const rows = new Map();
  let version = 0;
  const conflict = () => Object.assign(Error('conflict'), { conflict: true });
  return {
    async read(path) {
      return rows.has(path) ? structuredClone(rows.get(path)) : null;
    },
    async create(path, value) {
      if (rows.has(path)) throw conflict();
      rows.set(path, { value: structuredClone(value), etag: String(++version) });
    },
    async replace(path, value, etag) {
      if (rows.get(path)?.etag !== etag) throw conflict();
      rows.set(path, { value: structuredClone(value), etag: String(++version) });
    },
    isConflict: (error) => !!error.conflict,
  };
}
const secret = 'test-secret-'.repeat(4);
function setup() {
  const store = memoryStore();
  return createCloudHandler({ store, secret, now: () => 1700000000000 });
}
async function request(
  handler,
  body,
  { cookie = '', origin = 'https://diary.example', ip = '127.0.0.1', method = 'POST' } = {},
) {
  const headers = {
    host: 'diary.example',
    origin,
    cookie,
    'content-type': 'application/json',
    'x-forwarded-for': ip,
  };
  const req = { method, headers, body, query: { action: 'status' } };
  const res = {
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v;
    },
    end(text) {
      this.body = JSON.parse(text);
    },
  };
  await handler(req, res);
  return {
    status: res.statusCode,
    body: res.body,
    cookie: res.headers['Set-Cookie']?.split(';')[0],
  };
}
test('accounts isolate archives and detect conflicting revisions', async () => {
  const handler = setup(),
    password = 'a long test password';
  const a = await request(handler, { action: 'register', username: 'alice', password });
  const b = await request(handler, { action: 'register', username: 'bobby', password });
  assert.equal(a.status, 200);
  assert.equal(b.status, 200);
  assert.match(a.body.recoveryCode, /^[a-f0-9]{48}$/);
  const archive = { movies: [{ id: 'm', title: 'Arrival' }], logs: [], playlists: [] };
  const save = { action: 'save', userId: a.body.user.id, archive, revision: null };
  assert.equal((await request(handler, save, { cookie: a.cookie })).body.revision, 1);
  assert.equal((await request(handler, save, { cookie: a.cookie })).body.revision, 1);
  assert.equal(
    (await request(handler, { ...save, archive: { ...archive, movies: [] } }, { cookie: a.cookie }))
      .status,
    409,
  );
  assert.equal(
    (await request(handler, { action: 'load', userId: a.body.user.id }, { cookie: b.cookie }))
      .status,
    401,
  );
  assert.equal(
    (await request(handler, { action: 'load', userId: b.body.user.id }, { cookie: b.cookie })).body
      .row,
    null,
  );
  assert.equal(
    (await request(handler, { action: 'load', userId: a.body.user.id }, { cookie: a.cookie })).body
      .row.archive.movies[0].title,
    'Arrival',
  );
  assert.equal(
    (await request(handler, save, { cookie: a.cookie, origin: 'https://evil.example' })).status,
    403,
  );
  assert.equal((await request(handler, save, { cookie: a.cookie + 'tampered' })).status, 401);
});
test('recovery rotates code and invalidates older sessions', async () => {
  const handler = setup(),
    password = 'a long test password';
  const a = await request(handler, { action: 'register', username: 'alice', password });
  const recovered = await request(handler, {
    action: 'recover',
    username: 'alice',
    password: 'another long password',
    recoveryCode: a.body.recoveryCode,
  });
  assert.equal(recovered.status, 200);
  assert.notEqual(recovered.body.recoveryCode, a.body.recoveryCode);
  assert.equal(
    (await request(handler, { action: 'load', userId: a.body.user.id }, { cookie: a.cookie }))
      .status,
    401,
  );
  assert.equal(
    (await request(handler, { action: 'login', username: 'alice', password })).status,
    401,
  );
  assert.equal(
    (
      await request(handler, {
        action: 'login',
        username: 'alice',
        password: 'another long password',
      })
    ).status,
    200,
  );
});
test('authentication attempts are limited', async () => {
  const handler = setup();
  for (let i = 0; i < 20; i++)
    assert.equal(
      (await request(handler, { action: 'login', username: 'nobody', password: 'wrong' })).status,
      401,
    );
  assert.equal(
    (await request(handler, { action: 'login', username: 'nobody', password: 'wrong' })).status,
    429,
  );
});
