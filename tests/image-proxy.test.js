const test = require('node:test'),
  assert = require('node:assert/strict');
const proxy = require('../api/image-proxy');
test('image proxy rejects non-public addresses and unsafe URLs', () => {
  for (const ip of [
    '127.0.0.1',
    '10.0.0.1',
    '169.254.169.254',
    '172.16.0.1',
    '192.168.1.1',
    '100.64.0.1',
    '::1',
    '0.0.0.0',
  ])
    assert.equal(proxy.publicAddress(ip), false, ip);
  assert.equal(proxy.publicAddress('8.8.8.8'), true);
  for (const url of [
    'file:///etc/passwd',
    'https://user:pass@example.com/a',
    'https://example.com:8443/a',
    'http://[::1]/',
  ])
    assert.throws(() => proxy.parseUrl(url));
});
test('image proxy rejects private literal IP before making a request', async () => {
  const res = {
    status(n) {
      this.code = n;
      return this;
    },
    end() {
      return this;
    },
  };
  await proxy({ method: 'GET', query: { url: 'http://127.0.0.1/image.png' } }, res);
  assert.equal(res.code, 502);
});
