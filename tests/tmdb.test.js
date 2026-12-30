const test = require('node:test');
const assert = require('node:assert/strict');
const tmdb = require('../api/tmdb');
const poster = require('../api/poster');
function response() {
  return {
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(n) {
      this.code = n;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    end() {
      return this;
    },
    send(data) {
      this.body = data;
      return this;
    },
  };
}
test('person imports combined movie and TV credits without duplicates', async () => {
  const oldFetch = global.fetch,
    oldToken = process.env.TMDB_READ_TOKEN;
  process.env.TMDB_READ_TOKEN = 'test';
  global.fetch = async (url) => {
    assert.equal(url.searchParams.get('append_to_response'), 'combined_credits');
    return {
      ok: true,
      json: async () => ({
        id: 1,
        name: 'Person',
        combined_credits: {
          cast: [
            {
              id: 2,
              media_type: 'movie',
              title: 'Film',
              release_date: '2020-01-01',
              character: 'Lead',
              poster_path: '/abc.jpg',
            },
            { id: 3, media_type: 'tv', name: 'Series', first_air_date: '2022-01-01' },
          ],
          crew: [
            { id: 2, media_type: 'movie', title: 'Film', job: 'Producer' },
            { id: 4, media_type: 'movie', title: 'Adult', adult: true },
          ],
        },
      }),
    };
  };
  try {
    const res = response();
    await tmdb({ method: 'GET', query: { kind: 'person', id: '1' } }, res);
    assert.equal(res.code, 200);
    assert.equal(res.body.person.filmography.length, 2);
    assert.equal(res.body.person.filmography[0].kind, 'tv');
    assert.deepEqual(res.body.person.filmography[1].roles, ['Lead', 'Producer']);
  } finally {
    global.fetch = oldFetch;
    if (oldToken === undefined) delete process.env.TMDB_READ_TOKEN;
    else process.env.TMDB_READ_TOKEN = oldToken;
  }
});
test('poster proxy rejects arbitrary paths and hosts', async () => {
  for (const path of [
    'https://example.com/a.jpg',
    '/t/p/w500/../../x.jpg',
    '/t/p/w500/a.jpg?x=1',
  ]) {
    const res = response();
    await poster({ method: 'GET', query: { path } }, res);
    assert.equal(res.code, 400);
  }
});
