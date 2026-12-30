/* Tujuan modul
 * Mendaftarkan handler cloud Vercel dengan penyimpanan Blob.
 */
const { createCloudHandler } = require('../lib/cloud-store');
const { createBlobStore } = require('../lib/blob-store');
const blob = require('@vercel/blob');
module.exports = createCloudHandler({
  store: createBlobStore(blob),
  secret: process.env.MOVIE_DIARY_SESSION_SECRET,
  secure: !!process.env.VERCEL || process.env.NODE_ENV === 'production',
});
