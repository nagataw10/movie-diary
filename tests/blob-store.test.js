const test = require('node:test');
const assert = require('node:assert/strict');
const { createBlobStore } = require('../lib/blob-store');
class Precondition extends Error {}
function fake({ changed = false } = {}) {
  const writes = [];
  let heads = 0;
  return {
    writes,
    BlobPreconditionFailedError: Precondition,
    async put(path, data, options) {
      writes.push(options.ifMatch);
      if (options.ifMatch === 'download-tag') throw new Precondition();
      return { pathname: path };
    },
    async get() {
      return { statusCode: 200, blob: { etag: 'download-tag' } };
    },
    async head() {
      heads++;
      return { etag: changed && heads > 1 ? 'new-tag' : 'metadata-tag' };
    },
  };
}
test('retries with stable metadata ETag after a download ETag is rejected', async () => {
  const blob = fake();
  await createBlobStore(blob).replace('archive.json', {}, 'download-tag');
  assert.deepEqual(blob.writes, ['download-tag', 'metadata-tag']);
});
test('does not retry when metadata changes during the read', async () => {
  const blob = fake({ changed: true });
  await assert.rejects(
    createBlobStore(blob).replace('archive.json', {}, 'download-tag'),
    Precondition,
  );
  assert.deepEqual(blob.writes, ['download-tag']);
});
