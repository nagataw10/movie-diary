/* Tujuan modul
 * Menyediakan operasi baca, buat, dan perbarui untuk penyimpanan Vercel Blob.
 */
// Membungkus operasi Blob agar handler cloud bisa diuji dengan penyimpanan simulasi.
function createBlobStore(blob) {
  const options = { access: 'private', addRandomSuffix: false, contentType: 'application/json' };
  async function trackStorageOperation(operation, fn) {
    try {
      return await fn();
    } catch (error) {
      if (error && typeof error === 'object') error.storageOperation = operation;
      throw error;
    }
  }
  return {
    async read(path) {
      return trackStorageOperation('read', async () => {
        const result = await blob.get(path, { access: 'private', useCache: false });
        if (!result || result.statusCode === 404) return null;
        if (result.statusCode !== 200) throw Error('Unexpected blob response');
        return {
          value: JSON.parse(await new Response(result.stream).text()),
          etag: result.blob.etag,
        };
      });
    },
    create(path, value, extra = {}) {
      return trackStorageOperation('create', () =>
        blob.put(path, JSON.stringify(value), { ...options, ...extra, allowOverwrite: false }),
      );
    },
    // Gunakan ETag untuk menghindari penimpaan perubahan yang lebih baru.
    replace(path, value, etag, extra = {}) {
      return trackStorageOperation('update', async () => {
        if (!etag) throw Error('Missing blob ETag');
        const write = (tag) =>
          blob.put(path, JSON.stringify(value), {
            ...options,
            ...extra,
            ifMatch: tag,
            allowOverwrite: true,
          });
        try {
          return await write(etag);
        } catch (error) {
          if (!(error instanceof blob.BlobPreconditionFailedError)) throw error;
          // Download responses can have a different ETag representation from metadata.
          // Retry only when a fresh download still matches the version originally read,
          // and the canonical metadata stays unchanged across that download.
          const before = await blob.head(path);
          const current = await blob.get(path, { access: 'private', useCache: false });
          const after = await blob.head(path);
          if (
            !current ||
            current.statusCode !== 200 ||
            current.blob.etag !== etag ||
            !before.etag ||
            before.etag !== after.etag ||
            before.etag === etag
          )
            throw error;
          return write(before.etag);
        }
      });
    },
    isConflict(error) {
      return (
        error instanceof blob.BlobPreconditionFailedError ||
        /already exists|already been uploaded|not allowed to overwrite|overwrite.*not allowed/i.test(
          String(error?.message || ''),
        )
      );
    },
  };
}
module.exports = { createBlobStore };
