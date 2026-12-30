/* Tujuan modul
 * Menyediakan endpoint poster yang digunakan antarmuka.
 */
module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  const path = req.query.path;
  if (
    typeof path !== 'string' ||
    !/^\/t\/p\/(w185|w342|w500|w780|original)\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(path)
  )
    return res.status(400).end();
  try {
    const response = await fetch('https://image.tmdb.org' + path, {
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    const type = (response.headers.get('content-type') || '').split(';')[0];
    if (
      !response.ok ||
      !['image/jpeg', 'image/png', 'image/webp'].includes(type) ||
      Number(response.headers.get('content-length') || 0) > 8 * 1024 * 1024
    )
      return res.status(502).end();
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > 8 * 1024 * 1024) return res.status(502).end();
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
    return res.status(200).send(bytes);
  } catch {
    return res.status(502).end();
  }
};
