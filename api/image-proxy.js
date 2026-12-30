/* Tujuan modul
 * Melayani permintaan gambar melalui endpoint aplikasi.
 */
const dns = require('node:dns').promises;
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');

// Only public IPv4 addresses are allowed. Pin the resolved address for the request.
function publicAddress(ip) {
  if (net.isIP(ip) !== 4) return false;
  const [a, b, c] = ip.split('.').map(Number);
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 2) ||
    (a === 192 && b === 88 && c === 99) ||
    (a === 198 && (b === 18 || b === 19 || b === 51)) ||
    (a === 203 && b === 0 && c === 113)
  );
}
function parseUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) throw Error('Invalid URL');
  const url = new URL(value);
  if (
    !['https:', 'http:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    (url.port && url.port !== (url.protocol === 'https:' ? '443' : '80')) ||
    !url.hostname ||
    url.hostname.startsWith('[')
  )
    throw Error('Invalid URL');
  return url;
}
async function fetchImage(value, redirects = 0) {
  const url = parseUrl(value);
  if (redirects > 3) throw Error('Too many redirects');
  const addresses = net.isIP(url.hostname)
    ? [url.hostname]
    : (await dns.lookup(url.hostname, { all: true, family: 4 })).map((item) => item.address);
  if (!addresses.length || addresses.some((ip) => !publicAddress(ip)))
    throw Error('Private address');
  const address = addresses[0],
    transport = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const req = transport.get(
      url,
      {
        headers: {
          Accept: 'image/avif,image/webp,image/png,image/jpeg,image/gif',
          'User-Agent': 'MovieDiary-ImagePreview/1.0',
        },
        lookup: (_host, options, cb) =>
          options?.all ? cb(null, [{ address, family: 4 }]) : cb(null, address, 4),
      },
      (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume();
          resolve(fetchImage(new URL(res.headers.location, url).href, redirects + 1));
          return;
        }
        const type = String(res.headers['content-type'] || '')
          .split(';')[0]
          .toLowerCase();
        const max = 4 * 1024 * 1024;
        if (
          res.statusCode !== 200 ||
          !['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(type) ||
          Number(res.headers['content-length'] || 0) > max
        ) {
          res.resume();
          reject(Error('Unsupported image'));
          return;
        }
        let size = 0;
        const chunks = [];
        res.on('data', (chunk) => {
          size += chunk.length;
          if (size > max) {
            res.destroy(Error('Image too large'));
            return;
          }
          chunks.push(chunk);
        });
        res.on('end', () => resolve({ type, bytes: Buffer.concat(chunks) }));
        res.on('error', reject);
      },
    );
    req.setTimeout(8000, () => req.destroy(Error('Timeout')));
    req.on('error', reject);
  });
}
module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  let url;
  try {
    url = parseUrl(req.query.url);
  } catch {
    return res.status(400).end();
  }
  try {
    const { type, bytes } = await fetchImage(url.href);
    res.setHeader('Content-Type', type);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    return res.status(200).send(bytes);
  } catch {
    return res.status(502).end();
  }
};
module.exports.publicAddress = publicAddress;
module.exports.parseUrl = parseUrl;
