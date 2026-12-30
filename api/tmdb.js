/* Tujuan modul
 * Menerjemahkan permintaan pencarian TMDB menjadi data yang dipakai formulir.
 */
const kinds = new Set(['movie', 'tv', 'person']);

function image(path, size = 'w500') {
  return typeof path === 'string' && /^\/[a-zA-Z0-9_.-]+$/.test(path)
    ? `https://image.tmdb.org/t/p/${size}${path}`
    : '';
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const token = process.env.TMDB_READ_TOKEN;
  if (!token)
    return res
      .status(503)
      .json({ error: 'TMDB is not configured. Set TMDB_READ_TOKEN in Vercel.' });
  const { kind, query, id } = req.query;
  if (
    !kinds.has(kind) ||
    (id !== undefined && (typeof id !== 'string' || !/^[1-9]\d{0,9}$/.test(id))) ||
    (id === undefined && (typeof query !== 'string' || !query.trim() || query.length > 140))
  ) {
    return res.status(400).json({ error: 'Invalid search or ID.' });
  }
  const url = new URL(`https://api.themoviedb.org/3/${id ? `${kind}/${id}` : `search/${kind}`}`);
  url.searchParams.set('language', 'en-US');
  if (id)
    url.searchParams.set('append_to_response', kind === 'person' ? 'combined_credits' : 'credits');
  if (!id) {
    url.searchParams.set('query', query.trim());
    url.searchParams.set('include_adult', 'false');
  }
  try {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok)
      return res
        .status(response.status === 404 ? 404 : 502)
        .json({ error: 'TMDB request failed. Check the token or try again later.' });
    const data = await response.json();
    if (!id)
      return res.status(200).json({
        results: (data.results || []).slice(0, 8).map((x) => ({
          id: x.id,
          title: x.title || x.name || '',
          date: x.release_date || x.first_air_date || '',
          image: image(x.poster_path || x.profile_path, 'w185'),
          department: x.known_for_department || '',
        })),
      });
    if (kind === 'person') {
      const credits = new Map();
      for (const credit of [
        ...(data.combined_credits?.cast || []),
        ...(data.combined_credits?.crew || []),
      ]) {
        if (!credit.id || !['movie', 'tv'].includes(credit.media_type) || credit.adult) continue;
        const key = credit.media_type + ':' + credit.id;
        const role = credit.character || credit.job || '';
        if (credits.has(key)) {
          const entry = credits.get(key);
          if (role && !entry.roles.includes(role)) entry.roles.push(role);
        } else
          credits.set(key, {
            id: credit.id,
            kind: credit.media_type,
            title: credit.title || credit.name || '',
            year: (credit.release_date || credit.first_air_date || '').slice(0, 4),
            poster: image(credit.poster_path, 'w185'),
            roles: role ? [role] : [],
          });
      }
      const filmography = [...credits.values()]
        .filter((c) => c.title)
        .sort(
          (a, b) => String(b.year).localeCompare(String(a.year)) || a.title.localeCompare(b.title),
        );
      return res.status(200).json({
        person: {
          id: data.id,
          name: data.name || '',
          birthday: data.birthday || '',
          bio: data.biography || '',
          photo: image(data.profile_path, 'w500'),
          department: data.known_for_department || '',
          filmography,
        },
      });
    }
    const crew = data.credits?.crew || [];
    return res.status(200).json({
      film: {
        id: data.id,
        kind,
        title: data.title || data.name || '',
        date: data.release_date || data.first_air_date || '',
        synopsis: data.overview || '',
        runtime: data.runtime || 0,
        episodeCount: data.number_of_episodes || 0,
        episodeRuntime: (data.episode_run_time || [])[0] || 0,
        seriesStatus: data.status || '',
        director: crew
          .filter((x) => x.job === 'Director' || (kind === 'tv' && x.job === 'Series Director'))
          .map((x) => x.name)
          .join(', '),
        composer: crew
          .filter((x) => x.job === 'Original Music Composer')
          .map((x) => x.name)
          .join(', '),
        studios: (data.production_companies || []).map((x) => x.name),
        genres: (data.genres || []).map((x) => x.name),
        poster: image(data.poster_path),
        backdrop: image(data.backdrop_path, 'w780'),
        cast: (data.credits?.cast || []).slice(0, 15).map((x) => ({
          name: x.name || '',
          character: x.character || '',
          photo: image(x.profile_path, 'w185'),
        })),
      },
    });
  } catch {
    return res.status(502).json({ error: 'Could not reach TMDB. Please try again.' });
  }
};
