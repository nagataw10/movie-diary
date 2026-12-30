const test = require('node:test'),
  assert = require('node:assert/strict');
const { merge } = require('../archive-merge');
const base = {
  movies: [
    { id: 'a', title: 'A' },
    { id: 'b', title: 'B' },
  ],
  logs: [],
  playlists: [],
  people: [],
  characters: [],
};
const copy = (x) => structuredClone(x);
test('merges independent changes and additions', () => {
  const l = copy(base),
    r = copy(base);
  l.movies[0].title = 'Edited A';
  r.movies[1].title = 'Edited B';
  r.logs.push({ id: 'l1' });
  const result = merge(base, l, r);
  assert.equal(result.movies[0].title, 'Edited A');
  assert.equal(result.movies[1].title, 'Edited B');
  assert.equal(result.logs.length, 1);
});
test('keeps conflicting edits and deletions for manual resolution', () => {
  const l = copy(base),
    r = copy(base);
  l.movies.shift();
  r.movies[0].title = 'Changed';
  assert.equal(merge(base, l, r), null);
});
test('preserves local reorder alongside remote edits', () => {
  const l = copy(base),
    r = copy(base);
  l.movies.reverse();
  r.movies[0].title = 'Changed';
  const result = merge(base, l, r);
  assert.deepEqual(
    result.movies.map((x) => x.id),
    ['b', 'a'],
  );
  assert.equal(result.movies[1].title, 'Changed');
});
