/* Tujuan modul
 * Membersihkan referensi penyimpanan lama dan menyediakan data dasar aplikasi.
 */
localStorage.removeItem('movie-diary-url');
localStorage.removeItem('movie-diary-key');
sessionStorage.removeItem('movie-diary-session');
const KEY = 'movie-diary-v1';
const genres = [
  'Action',
  'Adventure',
  'Animation',
  'Biography',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Family',
  'Fantasy',
  'History',
  'Horror',
  'Music',
  'Musical',
  'Mystery',
  'Romance',
  'Sci-Fi',
  'Sport',
  'Thriller',
  'War',
  'Western',
];
const filmQuotes = [
  ['May the Force be with you.', 'Star Wars'],
  ["Here's looking at you, kid.", 'Casablanca'],
  ["I'll be back.", 'The Terminator'],
  ["There's no place like home.", 'The Wizard of Oz'],
  ["You can't handle the truth!", 'A Few Good Men'],
  ['To infinity and beyond!', 'Toy Story'],
  ['Just keep swimming.', 'Finding Nemo'],
  ['Why so serious?', 'The Dark Knight'],
  ['Houston, we have a problem.', 'Apollo 13'],
  ['I see dead people.', 'The Sixth Sense'],
  ['Nobody puts Baby in a corner.', 'Dirty Dancing'],
  ['Say hello to my little friend!', 'Scarface'],
  ["Roads? Where we're going, we don't need roads.", 'Back to the Future'],
  ["You're gonna need a bigger boat.", 'Jaws'],
  ["I'm the king of the world!", 'Titanic'],
  ['With great power comes great responsibility.', 'Spider-Man'],
  ['On Wednesdays we wear pink.', 'Mean Girls'],
  ["You're killing me, Smalls!", 'The Sandlot'],
  ["Here's Johnny!", 'The Shining'],
  ['Bond. James Bond.', 'Dr. No'],
  ["Nobody's perfect.", 'Some Like It Hot'],
  ["There's no crying in baseball!", 'A League of Their Own'],
  ['Show me the money!', 'Jerry Maguire'],
  ['You had me at hello.', 'Jerry Maguire'],
  ['Wax on, wax off.', 'The Karate Kid'],
  ['Life finds a way.', 'Jurassic Park'],
  ['Welcome to Jurassic Park.', 'Jurassic Park'],
  ["You're a wizard, Harry.", "Harry Potter and the Sorcerer's Stone"],
  ['Mischief managed.', 'Harry Potter and the Prisoner of Azkaban'],
  ['Always.', 'Harry Potter and the Deathly Hallows: Part 2'],
  ['Avengers, assemble!', 'Avengers: Endgame'],
  ['I can do this all day.', 'Captain America: The First Avenger'],
  ['Adventure is out there!', 'Up'],
  ['To me, you are perfect.', 'Love Actually'],
  ["Love means never having to say you're sorry.", 'Love Story'],
  ['Get busy living, or get busy dying.', 'The Shawshank Redemption'],
  ['Fear is the mind-killer.', 'Dune'],
  ['May the odds be ever in your favor.', 'The Hunger Games'],
  ['I volunteer as tribute!', 'The Hunger Games'],
  ['My precious.', 'The Lord of the Rings: The Two Towers'],
  ['One does not simply walk into Mordor.', 'The Lord of the Rings: The Fellowship of the Ring'],
  ["Fasten your seatbelts. It's going to be a bumpy night.", 'All About Eve'],
  ['Of all the gin joints in all the towns in all the world...', 'Casablanca'],
  ['Round up the usual suspects.', 'Casablanca'],
  ['The stuff that dreams are made of.', 'The Maltese Falcon'],
  ['Plastics.', 'The Graduate'],
  ["That'll do, pig. That'll do.", 'Babe'],
  ['I drink your milkshake!', 'There Will Be Blood'],
  ["Zed's dead, baby. Zed's dead.", 'Pulp Fiction'],
  ['E.T. phone home.', 'E.T. the Extra-Terrestrial'],
  ["Chewie, we're home.", 'Star Wars: The Force Awakens'],
  ["That's not how the Force works!", 'Star Wars: The Force Awakens'],
  ['Rebellions are built on hope.', 'Rogue One: A Star Wars Story'],
  ['I rebel.', 'Rogue One: A Star Wars Story'],
  ['Be careful not to choke on your aspirations.', 'Rogue One: A Star Wars Story'],
  ['The greatest teacher, failure is.', 'Star Wars: The Last Jedi'],
  ['Let the past die. Kill it, if you have to.', 'Star Wars: The Last Jedi'],
  ['They fly now?!', 'Star Wars: The Rise of Skywalker'],
  ['I am all the Sith.', 'Star Wars: The Rise of Skywalker'],
  ['I have a very good feeling about this.', 'Solo: A Star Wars Story'],
  ["Dreams feel real while we're in them.", 'Inception'],
  ["You mustn't be afraid to dream a little bigger, darling.", 'Inception'],
  ['An idea is like a virus.', 'Inception'],
  ["That's my secret, Cap. I'm always angry.", 'The Avengers'],
  ['Puny god.', 'The Avengers'],
  ['We accept the love we think we deserve.', 'The Perks of Being a Wallflower'],
  ['And in that moment, I swear we were infinite.', 'The Perks of Being a Wallflower'],
  ['Some people are worth melting for.', 'Frozen'],
  ["I'm going to have to science the shit out of this.", 'The Martian'],
  ['What a lovely day!', 'Mad Max: Fury Road'],
  ['We are Groot.', 'Guardians of the Galaxy'],
  ['I am Groot.', 'Guardians of the Galaxy'],
  ['Not my tempo.', 'Whiplash'],
  ["There are no two words in the English language more harmful than 'good job'.", 'Whiplash'],
  ['Life cannot be contained.', 'Jurassic World'],
  ['Welcome to Jurassic World.', 'Jurassic World'],
  ['Take her to the moon for me.', 'Inside Out'],
  ['How can you not be romantic about baseball?', 'Moneyball'],
  ['You is kind. You is smart. You is important.', 'The Help'],
  ['Django. The D is silent.', 'Django Unchained'],
  ['Gentlemen, you had my curiosity. Now you have my attention.', 'Django Unchained'],
  ["Can't repeat the past? Why, of course you can!", 'The Great Gatsby'],
  ["I don't want to survive. I want to live.", '12 Years a Slave'],
  [
    'Sometimes it is the people no one imagines anything of who do the things no one can imagine.',
    'The Imitation Game',
  ],
  [
    "Love is the one thing we're capable of perceiving that transcends dimensions of time and space.",
    'Interstellar',
  ],
  ["What's up, danger?", 'Spider-Man: Into the Spider-Verse'],
  ['Anyone can wear the mask.', 'Spider-Man: Into the Spider-Verse'],
  ['Perfectly balanced, as all things should be.', 'Avengers: Infinity War'],
  ['Dread it. Run from it. Destiny arrives all the same.', 'Avengers: Infinity War'],
  ['I am inevitable.', 'Avengers: Endgame'],
  ['I love you 3000.', 'Avengers: Endgame'],
  ['On your left.', 'Avengers: Endgame'],
  ['So long, partner.', 'Toy Story 3'],
  ['My name is Jeff.', '22 Jump Street'],
  ["You're not an asshole, Mark. You're just trying so hard to be.", 'The Social Network'],
  ['Anyone can be anything.', 'Zootopia'],
  ["Here's to the fools who dream.", 'La La Land'],
  ['I would have voted for Obama for a third term.', 'Get Out'],
  ["I used to think my life was a tragedy, but now I realize it's a comedy.", 'Joker'],
  ['You get what you fucking deserve!', 'Joker'],
];
const filmQuoteYears = {
  'Star Wars': 1977,
  Casablanca: 1942,
  'The Terminator': 1984,
  'The Wizard of Oz': 1939,
  'A Few Good Men': 1992,
  'Toy Story': 1995,
  'Finding Nemo': 2003,
  'The Dark Knight': 2008,
  'Apollo 13': 1995,
  'The Sixth Sense': 1999,
  'Dirty Dancing': 1987,
  Scarface: 1983,
  'Back to the Future': 1985,
  Jaws: 1975,
  Titanic: 1997,
  'Spider-Man': 2002,
  'Mean Girls': 2004,
  'The Sandlot': 1993,
  'The Shining': 1980,
  'Dr. No': 1962,
  'Some Like It Hot': 1959,
  'A League of Their Own': 1992,
  'Jerry Maguire': 1996,
  'The Karate Kid': 1984,
  'Jurassic Park': 1993,
  "Harry Potter and the Sorcerer's Stone": 2001,
  'Harry Potter and the Prisoner of Azkaban': 2004,
  'Harry Potter and the Deathly Hallows: Part 2': 2011,
  'Avengers: Endgame': 2019,
  'Captain America: The First Avenger': 2011,
  Up: 2009,
  'Love Actually': 2003,
  'Love Story': 1970,
  'The Shawshank Redemption': 1994,
  Dune: 2021,
  'The Hunger Games': 2012,
  'The Lord of the Rings: The Two Towers': 2002,
  'The Lord of the Rings: The Fellowship of the Ring': 2001,
  'All About Eve': 1950,
  'The Maltese Falcon': 1941,
  'The Graduate': 1967,
  Babe: 1995,
  'There Will Be Blood': 2007,
  'Pulp Fiction': 1994,
  'E.T. the Extra-Terrestrial': 1982,
  'Star Wars: The Force Awakens': 2015,
  'Rogue One: A Star Wars Story': 2016,
  'Star Wars: The Last Jedi': 2017,
  'Star Wars: The Rise of Skywalker': 2019,
  'Solo: A Star Wars Story': 2018,
  Inception: 2010,
  'The Avengers': 2012,
  'The Perks of Being a Wallflower': 2012,
  Frozen: 2013,
  'The Martian': 2015,
  'Mad Max: Fury Road': 2015,
  'Guardians of the Galaxy': 2014,
  Whiplash: 2014,
  'Jurassic World': 2015,
  'Inside Out': 2015,
  Moneyball: 2011,
  'The Help': 2011,
  'Django Unchained': 2012,
  'The Great Gatsby': 2013,
  '12 Years a Slave': 2013,
  'The Imitation Game': 2014,
  Interstellar: 2014,
  'Spider-Man: Into the Spider-Verse': 2018,
  'Avengers: Infinity War': 2018,
  'Avengers: Endgame': 2019,
  'Toy Story 3': 2010,
  '22 Jump Street': 2014,
  'The Social Network': 2010,
  Zootopia: 2016,
  'La La Land': 2016,
  'Get Out': 2017,
  Joker: 2019,
};
let db = load(),
  page = 'dashboard',
  filter = 'All films',
  query = '',
  playlistSearch = '',
  playlistSort = 'recent',
  playlistLayout = 'grid',
  typeFilter = 'All types',
  genreFilter = 'All genres',
  yearFilter = '',
  sortBy = 'recent',
  calendarYear = new Date().getFullYear(),
  calendarMonth = new Date().getMonth(),
  calendarDayFilter = null,
  calendarMonthFilter = null,
  calendarYearFilter = null;
function fresh() {
  return { movies: [], logs: [], playlists: [], people: [], characters: [] };
}
function load() {
  try {
    const x = JSON.parse(localStorage.getItem(KEY));
    if (x && Array.isArray(x.movies) && Array.isArray(x.logs) && Array.isArray(x.playlists)) {
      x.logs.forEach((l) => {
        if (Number(l.rating) > 5) l.rating = Number((Number(l.rating) / 2).toFixed(1));
      });
      return x;
    }
  } catch (e) {}
  return fresh();
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch (e) {
    toast('Local storage is full; export your archive and remove large poster files.');
  }
}
function esc(s = '') {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}
function id() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now() + '-' + Math.random().toString(16).slice(2);
}
function searchPoster() {
  const f = document.getElementById('movieForm'),
    title = f.elements.title.value.trim();
  if (!title) {
    toast('Enter a film title first');
    return;
  }
  const year = f.elements.year.value.trim(),
    query = [title, year, 'movie poster'].filter(Boolean).join(' '),
    url = 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(query),
    tab = window.open(url, '_blank');
  if (!tab) {
    toast('Allow pop-ups to open poster search results');
    return;
  }
  tab.opener = null;
}
function syncGenreSummary() {
  const chosen = [...document.querySelectorAll('input[name="genres"]:checked')].map((x) => x.value),
    summary = document.getElementById('genreSummary');
  if (summary)
    summary.textContent = chosen.length
      ? `${chosen.length} genres selected: ${chosen.slice(0, 2).join(', ')}${chosen.length > 2 ? '…' : ''}`
      : 'Choose genres';
}
function initials(title = '') {
  const words = String(title).trim().split(/\s+/).filter(Boolean);
  return words.length > 1
    ? words
        .slice(0, 2)
        .map((w) => Array.from(w)[0])
        .join('')
        .toUpperCase()
    : Array.from(words[0] || '??')
        .slice(0, 2)
        .join('')
        .toUpperCase();
}
function image(m) {
  return m.poster
    ? `<img src="${esc(m.poster)}" alt="${esc(m.title)} poster">`
    : `<div class="posterplaceholder"><span>${esc(initials(m.title))}</span><small>${esc(m.title)}</small></div>`;
}
function ratingValue(raw) {
  if (raw === null || raw === undefined || String(raw).trim() === '') return null;
  const n = Number(String(raw).trim().replace(',', '.'));
  return Number.isFinite(n) && n >= 1 && n <= 5 ? Number(n.toFixed(1)) : NaN;
}
function setStarRating(value, id) {
  const input = document.getElementById(id);
  if (input) input.value = Number(value).toFixed(1).replace('.', ',');
  updateStarDisplay(id);
}
function updateStarDisplay(id) {
  const input = document.getElementById(id);
  if (!input) return;
  const value = Number(String(input.value || '0').replace(',', '.')) || 0;
  document.querySelectorAll(`[data-rating-for="${id}"]`).forEach((b) => {
    b.classList.toggle('on', Number(b.dataset.value) <= Math.round(value));
    b.setAttribute('aria-pressed', String(Number(b.dataset.value) <= Math.round(value)));
  });
}
function starPicker(id, value = 0) {
  return `<div class="star-picker" role="group" aria-label="Choose a rating from 1 to 5 stars">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn ${n <= Math.round(Number(value) || 0) ? 'on' : ''}" data-rating-for="${id}" data-value="${n}" aria-label="${n} star${n === 1 ? '' : 's'}" aria-pressed="${n <= Math.round(Number(value) || 0)}" onclick="setStarRating(${n},'${id}')">★</button>`).join('')}</div>`;
}
function toast(s) {
  const t = document.getElementById('toast');
  t.textContent = s;
  t.classList.remove('hidden');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => t.classList.add('hidden'), 2500);
}
function nav() {
  const items = [
    ['dashboard', 'Overview'],
    ['movies', 'All films'],
    ['watchlist', 'Watchlist'],
    ['history', 'Watch history'],
    ['favorites', 'Favorites'],
    ['clips', 'Fav clips'],
    ['playlists', 'Playlists'],
    ['statistics', 'Statistics'],
    ['calendar', 'Calendar'],
    ['reviews', 'Journal'],
  ];
  document.getElementById('nav').innerHTML = items
    .map(
      ([k, n]) =>
        `<button class="navbtn ${page === k ? 'active' : ''}" onclick="go('${k}')">${n}<span class="count">${k === 'movies' ? db.movies.length : k === 'watchlist' ? db.movies.filter((m) => ['Want to Watch', 'Upcoming'].includes(m.status)).length : k === 'favorites' ? db.movies.filter((m) => m.favorite).length : ''}</span></button>`,
    )
    .join('');
  document.getElementById('mobileNav').innerHTML = items
    .map(([k, n]) => `<option value="${k}" ${page === k ? 'selected' : ''}>${n}</option>`)
    .join('');
}
function toggleMobileMenu(force) {
  const open =
    typeof force === 'boolean' ? force : !document.body.classList.contains('mobile-menu-open');
  document.body.classList.toggle('mobile-menu-open', open);
  const button = document.querySelector('.mobile-menu-toggle');
  if (button) {
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  }
}
function go(p) {
  page = p;
  toggleMobileMenu(false);
  render();
}
function stats() {
  const watched = db.movies.filter((m) => m.status === 'Watched').length,
    wl = db.movies.filter((m) => ['Want to Watch', 'Upcoming'].includes(m.status)).length,
    scored = db.logs.filter((l) => Number(l.rating) > 0),
    avg = scored.length ? scored.reduce((a, l) => a + Number(l.rating), 0) / scored.length : 0;
  const month = new Date().toISOString().slice(0, 7);
  return {
    watched,
    wl,
    sessions: db.logs.length,
    avg: avg.toFixed(1),
    month: db.logs.filter((l) => l.date?.startsWith(month)).length,
    lists: db.playlists.length,
  };
}
function movieRating(m) {
  if (['Want to Watch', 'Upcoming'].includes(m.status) && Number(m.plannedRating) > 0)
    return Number(m.plannedRating);
  return (
    Number(
      db.logs.filter((l) => l.movieId === m.id).sort((a, b) => b.date.localeCompare(a.date))[0]
        ?.rating,
    ) || 0
  );
}
function posterCard(m) {
  const score = movieRating(m),
    typeText =
      m.type === 'series'
        ? `${Number(m.episodesWatched) || 0}/${Number(m.episodeCount) || 0} eps`
        : 'Movie',
    rating = score > 0 ? '<span class="rating">★ ' + score.toFixed(1) + '</span>' : '';
  return `<article class="card" onclick="details('${m.id}')"><div class="poster">${image(m)}<button class="heart ${m.favorite ? 'on' : ''}" aria-label="Toggle favorite" onclick="event.stopPropagation();favorite('${m.id}')">${m.favorite ? '♥' : '♡'}</button></div><div class="cardtitle">${esc(m.title)}</div><div class="cardmeta">${esc(m.year || 'Year unknown')} · ${esc(m.status)} · ${esc(typeText)} ${rating}</div></article>`;
}
function surpriseMovie() {
  const picks = db.movies.filter((m) => m.status !== 'Dropped');
  if (!picks.length) {
    toast('Add a film first to get a surprise pick 🍿');
    return;
  }
  const chosen = picks[Math.floor(Math.random() * picks.length)];
  details(chosen.id);
}
function playlistMetrics(p) {
  const ids = new Set(p.movieIds || []),
    movies = (p.movieIds || []).map((mid) => db.movies.find((m) => m.id === mid)).filter(Boolean),
    runtime = movies.reduce((sum, m) => sum + filmRuntime(m), 0),
    ratings = db.logs
      .filter((l) => ids.has(l.movieId) && Number(l.rating) > 0)
      .map((l) => Number(l.rating)),
    avgRating = ratings.length
      ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)
      : null;
  return { movies, count: movies.length, runtime, avgRating };
}
function playlistThumb(m) {
  return m.poster
    ? `<img src="${esc(m.poster)}" alt="${esc(m.title)} poster">`
    : `<span class="playlist-thumb-initials">${esc(initials(m.title))}</span>`;
}
function playlistFan(movies) {
  if (!movies.length)
    return `<div class="playlist-fan-empty"><span>＋</span><small>Empty collection</small></div>`;
  let actual = [],
    ghosts = [];
  if (movies.length >= 3) {
    actual = [
      { m: movies[1], x: -68, r: -10, z: 1 },
      { m: movies[0], x: 0, r: 0, z: 3 },
      { m: movies[2], x: 68, r: 10, z: 2 },
    ];
  } else if (movies.length === 2) {
    actual = [
      { m: movies[0], x: -45, r: -7, z: 2 },
      { m: movies[1], x: 45, r: 7, z: 2 },
    ];
    ghosts = [{ x: 0, r: 0, z: 1 }];
  } else {
    actual = [{ m: movies[0], x: -26, r: -4, z: 3 }];
    ghosts = [
      { x: 34, r: 6, z: 2 },
      { x: 88, r: 12, z: 1 },
    ];
  }
  return `<div class="playlist-fan-stage">${ghosts.map((g) => `<div class="playlist-fan-ghost" style="--fan-x:${g.x}px;--fan-r:${g.r}deg;z-index:${g.z}"><span>＋</span></div>`).join('')}${actual.map((x) => `<div class="playlist-fan-card" style="--fan-x:${x.x}px;--fan-r:${x.r}deg;z-index:${x.z}">${playlistThumb(x.m)}</div>`).join('')}</div>`;
}
function playlistHue(p) {
  let h = 0;
  for (const c of String(p.name || '')) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}
function playlistRuntime(min) {
  return min ? `${Math.floor(min / 60)}h ${min % 60}m` : '—';
}
function playlistTimestamp(p) {
  const value = p.updatedAt || p.created;
  return typeof value === 'number' ? value : Date.parse(value) || 0;
}
function playlistCard(p, index) {
  const { movies, count, runtime, avgRating } = playlistMetrics(p);
  return `<article class="curated-playlist-card" style="--playlist-hue:${playlistHue(p)}" role="button" tabindex="0" onclick="showPlaylist('${p.id}')" onkeydown="if(event.key==='Enter')showPlaylist('${p.id}')"><div class="curated-playlist-scene"><div class="curated-playlist-glow"></div><div class="curated-playlist-top"><span>${esc(p.tag || 'CURATED COLLECTION')}</span><span>Open →</span></div>${playlistFan(movies)}</div><div class="curated-playlist-copy"><div><h2>${esc(p.name)}</h2><p>${esc(p.description || 'A personal collection of films.')}</p></div><div class="curated-playlist-meta"><span><b>${count}</b> ${count === 1 ? 'film' : 'films'}</span><span>${playlistRuntime(runtime)}</span><span class="${avgRating ? 'playlist-average' : ''}">${avgRating ? '★ ' + avgRating : 'Unrated'}</span></div></div></article>`;
}
function playlistShelfCard(p) {
  const { movies, count, runtime, avgRating } = playlistMetrics(p);
  return `<article class="playlist-shelf-card" role="button" tabindex="0" onclick="showPlaylist('${p.id}')" onkeydown="if(event.key==='Enter')showPlaylist('${p.id}')"><div class="playlist-shelf-posters">${
    movies.length
      ? movies
          .slice(0, 3)
          .map((m) => `<span>${playlistThumb(m)}</span>`)
          .join('')
      : '<span class="playlist-shelf-empty">＋</span>'
  }</div><div class="playlist-shelf-copy"><span class="eyebrow">${esc(p.tag || 'COLLECTION')}</span><h2>${esc(p.name)}</h2><p>${esc(p.description || 'A personal collection of films.')}</p></div><div class="playlist-shelf-meta"><b>${count} films</b><span>${playlistRuntime(runtime)}</span><span class="${avgRating ? 'playlist-average' : ''}">${avgRating ? '★ ' + avgRating : 'Unrated'}</span></div></article>`;
}
function renderPlaylistCards() {
  const container = document.getElementById('playlistContainer');
  if (!container) return;
  const picked = new Set(db.playlists.flatMap((p) => p.movieIds || [])),
    watched = db.movies.filter((m) => m.status === 'Watched'),
    stats = document.getElementById('playlistStatsStrip'),
    countLabel = document.getElementById('playlistCountLabel');
  if (stats)
    stats.innerHTML = `<span><b>${db.playlists.length}</b> ${db.playlists.length === 1 ? 'collection' : 'collections'}</span><i>·</i><span><b>${picked.size}</b> films curated</span><i>·</i><span><b class="playlist-accent-number">${watched.filter((m) => !picked.has(m.id)).length}</b> watched films ready to curate</span>`;
  let items = db.playlists.map((p) => ({ ...p, metrics: playlistMetrics(p) }));
  const q = playlistSearch.trim().toLowerCase();
  if (q)
    items = items.filter((p) =>
      `${p.name} ${p.description || ''} ${p.tag || ''} ${p.metrics.movies.map((m) => `${m.title} ${m.director || ''} ${(m.genres || []).join(' ')}`).join(' ')}`
        .toLowerCase()
        .includes(q),
    );
  if (playlistSort === 'films') items.sort((a, b) => b.metrics.count - a.metrics.count);
  else if (playlistSort === 'rating')
    items.sort((a, b) => (Number(b.metrics.avgRating) || 0) - (Number(a.metrics.avgRating) || 0));
  else items.sort((a, b) => playlistTimestamp(b) - playlistTimestamp(a));
  if (countLabel)
    countLabel.textContent = `${items.length} ${items.length === 1 ? 'playlist' : 'playlists'}`;
  container.className = playlistLayout === 'grid' ? 'playlist-card-grid' : 'playlist-card-shelf';
  container.innerHTML = items.length
    ? items
        .map((p, i) => (playlistLayout === 'grid' ? playlistCard(p, i) : playlistShelfCard(p)))
        .join('')
    : `<div class="playlist-no-results"><span>✦</span><h2>${db.playlists.length ? 'No matching playlists' : 'Your first playlist is waiting'}</h2><p>${db.playlists.length ? 'Try another search or clear the filter.' : 'Create a collection for a mood, a genre, or your next movie night.'}</p>${db.playlists.length ? '' : '<button class="btn primary" onclick="newPlaylist()">＋ New playlist</button>'}</div>`;
  document.getElementById('playlistGridBtn')?.classList.toggle('active', playlistLayout === 'grid');
  document
    .getElementById('playlistShelfBtn')
    ?.classList.toggle('active', playlistLayout === 'shelf');
}
function setPlaylistSearch(value) {
  playlistSearch = value;
  renderPlaylistCards();
}
function setPlaylistSort(value) {
  playlistSort = value;
  renderPlaylistCards();
}
function setPlaylistLayout(value) {
  playlistLayout = value;
  renderPlaylistCards();
}
function empty(title, text) {
  return `<div class="empty"><div class="emptyicon">✳</div><h3>${title}</h3><p>${text}</p><button class="btn primary" onclick="openMovie()">＋ Add a film</button></div>`;
}
function section(title, sub, body) {
  return `<section class="section"><div class="sectionhead"><h2>${title}</h2><span>${sub || ''}</span></div>${body}</section>`;
}
function nextMovieQuote() {
  const text = document.getElementById('movieQuoteText'),
    credit = document.getElementById('movieQuoteCredit');
  if (!text || !credit) return;
  clearTimeout(window.movieQuoteTypingTimer);
  clearTimeout(window.movieQuoteTimer);
  let index = Math.floor(Math.random() * filmQuotes.length);
  if (filmQuotes.length > 1 && index === window.movieQuoteLast)
    index = (index + 1 + Math.floor(Math.random() * (filmQuotes.length - 1))) % filmQuotes.length;
  window.movieQuoteLast = index;
  text.textContent = '';
  credit.textContent = '';
  const [line, film] = filmQuotes[index];
  let char = 0;
  const typeNext = () => {
    if (!document.getElementById('movieQuoteText')) return;
    text.textContent = line.slice(0, ++char);
    if (char < line.length) window.movieQuoteTypingTimer = setTimeout(typeNext, 31);
    else credit.textContent = '— ' + film + ' (' + filmQuoteYears[film] + ')';
  };
  typeNext();
  window.movieQuoteTimer = setTimeout(nextMovieQuote, 15000);
}
function startQuoteCarousel() {
  clearTimeout(window.movieQuoteTimer);
  clearTimeout(window.movieQuoteTypingTimer);
  if (page !== 'dashboard') return;
  window.movieQuoteLast = -1;
  nextMovieQuote();
}
function render() {
  nav();
  const s = stats();
  let html = '';
  if (page === 'dashboard') {
    const recent = [...db.logs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    const latest = db.movies
      .slice()
      .sort((a, b) => (b.created || '').localeCompare(a.created || ''))
      .slice(0, 4);
    html = `<div class="hero"><span class="eyebrow">Your personal cinema</span><h2>Every film leaves a trace.</h2><p>Keep the stories, feelings, and little details you want to remember. No pressure, no rigid scores — just your own cozy movie scrapbook.</p><div class="actions"><button class="btn primary" onclick="openMovie()">＋ Add a film</button><button class="btn surprise-btn" onclick="surpriseMovie()">🎲 Surprise me</button><button class="btn watchlist-btn" onclick="go('watchlist')">Explore watchlist</button></div><div class="hero-moods"><span>🍿 Late night rewatches</span><span>🎟️ Ticket stubs &amp; feels</span><span>✍️ Honest little notes</span></div></div><div class="movie-quote" id="movieQuotePanel" aria-live="polite"><span class="movie-quote-mark">“</span><span class="movie-quote-copy"><span id="movieQuoteText"></span><small id="movieQuoteCredit"></small></span></div><div class="stats">${[
      ['Films watched', s.watched, 'in your collection'],
      ['Watchlist', s.wl, 'films to discover'],
      ['Watch sessions', s.sessions, 'rewatches included'],
      ['Average rating', s.avg, 'out of 5'],
      ['This month', s.month, 'logged sessions'],
    ]
      .map(
        (x, i) =>
          `<div class="stat"><div class="statlabel">${x[0]}</div><div class="statvalue ${i === 3 ? 'accent' : ''}">${x[2].includes('collection') && !s.watched ? '—' : x[1]}</div><div class="statnote">${x[2]}</div></div>`,
      )
      .join(
        '',
      )}</div>${section('Recently added', `${db.movies.length} films`, latest.length ? `<div class="grid">${latest.map(posterCard).join('')}</div>` : empty('Start your archive', 'Add a film to save its poster, details, watch status, and your personal notes.'))}${section('Recent watch sessions', 'Your viewing journal', recent.length ? activityList(recent) : `<div class="panel" style="color:var(--muted);font-size:12px">Your watch sessions will appear here after you log a viewing.</div>`)}`;
  }
  if (page === 'movies' || page === 'watchlist' || page === 'favorites') {
    const title =
        page === 'movies' ? 'All films' : page === 'watchlist' ? 'Watchlist' : 'Favorites',
      years = [...new Set(db.movies.map((m) => String(m.year || '')).filter(Boolean))].sort(
        (a, b) => Number(b) - Number(a),
      );
    let list = db.movies
      .filter((m) =>
        page === 'watchlist'
          ? m.status === 'Want to Watch' || m.status === 'Upcoming'
          : page === 'favorites'
            ? m.favorite
            : true,
      )
      .filter(
        (m) =>
          !query ||
          [
            m.title,
            m.director,
            (m.genres || []).join(' '),
            (m.cast || []).join(' '),
            (Array.isArray(m.studios) ? m.studios : []).join(' '),
            m.synopsis || '',
            m.review || '',
            m.recap || '',
            m.type || 'movie',
          ]
            .join(' ')
            .toLowerCase()
            .includes(query.toLowerCase()),
      )
      .filter((m) => filter === 'All films' || m.status === filter)
      .filter(
        (m) =>
          typeFilter === 'All types' ||
          (m.type || 'movie') === (typeFilter === 'Series' ? 'series' : 'movie'),
      )
      .filter((m) => genreFilter === 'All genres' || (m.genres || []).includes(genreFilter))
      .filter((m) => !yearFilter || String(m.year || '') === yearFilter);
    list.sort((a, b) =>
      sortBy === 'title'
        ? a.title.localeCompare(b.title)
        : sortBy === 'year'
          ? Number(b.year || 0) - Number(a.year || 0)
          : sortBy === 'rating'
            ? movieRating(b) - movieRating(a)
            : (b.created || '').localeCompare(a.created || ''),
    );
    html = `<div class="headingrow"><div><div class="eyebrow">Your archive</div><h1 class="title">${title}</h1><p class="subtitle">${list.length} ${list.length === 1 ? 'film' : 'films'} in this view</p></div><button class="btn primary" onclick="openMovie()">＋ Add a film</button></div><div class="toolbar movie-filters"><input class="field movie-search" placeholder="Search titles, directors, genres…" value="${esc(query)}" oninput="query=this.value;refreshMovieSearchResults()"><select class="field" aria-label="Filter by status" onchange="filter=this.value;render()"><option value="All films" ${filter === 'All films' ? 'selected' : ''}>All statuses</option>${['Watched', 'Want to Watch', 'Currently Watching', 'Upcoming', 'Dropped'].map((x) => `<option value="${x}" ${filter === x ? 'selected' : ''}>${x}</option>`).join('')}</select><select class="field" aria-label="Filter by type" onchange="typeFilter=this.value;render()">${['All types', 'Movie', 'Series'].map((x) => `<option ${typeFilter === x ? 'selected' : ''}>${x}</option>`).join('')}</select><select class="field" aria-label="Filter by genre" onchange="genreFilter=this.value;render()"><option>All genres</option>${genres.map((g) => `<option ${genreFilter === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select><select class="field" aria-label="Filter by release year" onchange="yearFilter=this.value;render()"><option value="">All years</option>${years.map((y) => `<option value="${esc(y)}" ${yearFilter === y ? 'selected' : ''}>${esc(y)}</option>`).join('')}</select><select class="field" aria-label="Sort films" onchange="sortBy=this.value;render()"><option value="recent" ${sortBy === 'recent' ? 'selected' : ''}>Recently added</option><option value="title" ${sortBy === 'title' ? 'selected' : ''}>Title A–Z</option><option value="year" ${sortBy === 'year' ? 'selected' : ''}>Newest release</option><option value="rating" ${sortBy === 'rating' ? 'selected' : ''}>Highest rated</option></select></div><div class="grid movie-results-grid">${list.length ? list.map(posterCard).join('') : `<div class="empty" style="grid-column:1/-1"><h3>Nothing here yet</h3><p>Try changing your filters or add a film to your diary.</p></div>`}</div>`;
  }
  if (page === 'history' || page === 'reviews') {
    let logs = [...db.logs].sort((a, b) => b.date.localeCompare(a.date));
    if (page === 'reviews') logs = logs.filter((l) => l.review || l.recap);
    html = `<div class="headingrow"><div><div class="eyebrow">Your diary</div><h1 class="title">${page === 'history' ? 'Watch history' : 'Your journal'}</h1><p class="subtitle">${logs.length} ${page === 'history' ? 'viewing sessions' : 'entries'} · newest first</p></div><button class="btn primary" onclick="openLog()">＋ Log a watch</button></div>${logs.length ? activityList(logs, true) : empty(page === 'history' ? 'No watch sessions yet' : 'Your journal is waiting', 'Open a film and record a viewing, rating, and memory.')}`;
  }
  if (page === 'statistics') {
    const counts = {};
    db.movies.forEach((m) => (m.genres || []).forEach((g) => (counts[g] = (counts[g] || 0) + 1)));
    const top = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7);
    const max = top[0]?.[1] || 1;
    const highest = db.movies
      .map((m) => ({
        m,
        avg: db.logs
          .filter((l) => l.movieId === m.id)
          .reduce((a, l, i, arr) => a + Number(l.rating || 0) / arr.length, 0),
      }))
      .filter((x) => x.avg > 0)
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 5);
    const mins = db.logs.reduce((a, l) => {
      const m = db.movies.find((x) => x.id === l.movieId);
      return a + (Number(l.runtime) || filmRuntime(m));
    }, 0);
    html = `<div class="headingrow"><div><div class="eyebrow">The numbers behind your diary</div><h1 class="title">Statistics</h1><p class="subtitle">Calculated from your own films and viewing logs</p></div></div><div class="stats">${[
      ['Films watched', s.watched],
      ['Watch sessions', s.sessions],
      ['Watchlist', s.wl],
      ['Average rating', s.avg],
      ['Time watched', `${Math.floor(mins / 60)}h ${mins % 60}m`],
    ]
      .map(
        (x, i) =>
          `<div class="stat"><div class="statlabel">${x[0]}</div><div class="statvalue ${i === 3 ? 'accent' : ''}">${x[1]}</div><div class="statnote">from your archive</div></div>`,
      )
      .join(
        '',
      )}</div><div class="twocol">${section('Genre collection', `${Object.keys(counts).length} genres`, `<div class="panel">${top.length ? top.map(([g, n]) => `<div class="genreline"><span>${esc(g)}</span><div class="bar"><i style="width:${(n / max) * 100}%"></i></div><b>${n}</b></div>`).join('') : '<span class="cardmeta">Genres appear when you add films.</span>'}</div>`)}${section('Highest rated', 'By average session rating', `<div class="panel">${highest.length ? highest.map((x) => `<div class="playlist"><div>${esc(x.m.title)}<small>${x.m.year || ''}</small></div><b class="rating">★ ${x.avg.toFixed(1)}</b></div>`).join('') : '<span class="cardmeta">Ratings appear after your first watch log.</span>'}</div>`)}</div>`;
  }
  if (page === 'playlists') {
    html = `<div class="playlist-page-head"><div><div class="eyebrow">Curated by you</div><h1 class="title">Your playlists</h1><p class="subtitle">Little collections for every mood, memory, and movie night.</p></div><button class="btn primary" onclick="newPlaylist()">＋ New playlist</button></div><div class="playlist-control-strip"><div id="playlistStatsStrip" class="playlist-stats-strip"></div><div class="playlist-controls"><label class="playlist-search"><span>⌕</span><input type="search" value="${esc(playlistSearch)}" oninput="setPlaylistSearch(this.value)" placeholder="Search collections…" aria-label="Search playlists"></label><select class="field" aria-label="Sort playlists" onchange="setPlaylistSort(this.value)"><option value="recent" ${playlistSort === 'recent' ? 'selected' : ''}>Recently updated</option><option value="films" ${playlistSort === 'films' ? 'selected' : ''}>Most films</option><option value="rating" ${playlistSort === 'rating' ? 'selected' : ''}>Highest rated</option></select><div class="playlist-view-toggle" role="group" aria-label="Playlist layout"><button id="playlistGridBtn" class="${playlistLayout === 'grid' ? 'active' : ''}" onclick="setPlaylistLayout('grid')">Grid</button><button id="playlistShelfBtn" class="${playlistLayout === 'shelf' ? 'active' : ''}" onclick="setPlaylistLayout('shelf')">Shelf</button></div></div></div><div class="playlist-results"><span id="playlistCountLabel"></span></div><div id="playlistContainer" class="playlist-card-grid"></div>`;
  }
  if (page === 'clips') {
    const items = db.movies.flatMap((m) => (m.favoriteClips || []).map((c) => ({ m, c })));
    html = `<div class="headingrow"><div><div class="eyebrow">Your collection</div><h1 class="title">Favorite clips</h1><p class="subtitle">Memorable scenes and movie clips saved from your films.</p></div></div>${items.length ? `<div class="clip-grid">${items.map((x) => clipCard(x.m, x.c)).join('')}</div>` : `<div class="empty"><div class="emptyicon">✳</div><h3>No favorite clips yet</h3><p>Open one of your films and add a clip link to see it here.</p><button class="btn primary" onclick="go('movies')">Browse films</button></div>`}`;
  }
  if (page === 'calendar') {
    const y = calendarYear,
      mo = calendarMonth,
      first = new Date(y, mo, 1).getDay(),
      days = new Date(y, mo + 1, 0).getDate(),
      monthDate = new Date(y, mo, 1),
      monthLabel = monthDate.toLocaleString('id-ID', { month: 'long', year: 'numeric' }),
      monthPrefix = y + '-' + String(mo + 1).padStart(2, '0') + '-',
      monthSessions = db.logs.filter(
        (l) =>
          String(l.date || '').startsWith(monthPrefix) &&
          (!calendarYearFilter || Number(l.date.slice(0, 4)) === calendarYearFilter) &&
          (!calendarMonthFilter || Number(l.date.slice(5, 7)) === calendarMonthFilter) &&
          (!calendarDayFilter || Number(l.date.slice(8, 10)) === calendarDayFilter),
      ).length;
    const byDate = {};
    db.logs.forEach((l) => {
      if (!l.date) return;
      const [ly, lm, ld] = l.date.split('-').map(Number);
      if (calendarYearFilter && ly !== calendarYearFilter) return;
      if (calendarMonthFilter && lm !== calendarMonthFilter) return;
      if (calendarDayFilter && ld !== calendarDayFilter) return;
      byDate[l.date] = (byDate[l.date] || []).concat(l);
    });
    const dayCells = Array.from({ length: days }, (_, i) => {
        const d = String(i + 1).padStart(2, '0'),
          date = `${y}-${String(mo + 1).padStart(2, '0')}-${d}`,
          items = (byDate[date] || []).filter((l) => db.movies.some((m) => m.id === l.movieId)),
          posters = items
            .slice(0, 3)
            .map((l) => {
              const m = db.movies.find((x) => x.id === l.movieId);
              return `<span class="calendar-poster" title="${esc(m.title)}">${m.poster ? `<img src="${esc(m.poster)}" alt="">` : `<span class="calendar-poster-initials">${esc(initials(m.title))}</span>`}</span>`;
            })
            .join('');
        return `<button type="button" class="day calendar-date ${items.length ? 'has' : ''}" onclick="openCalendarDay('${date}')" aria-label="${items.length ? 'View ' + items.length + ' watch sessions on ' : 'No watch sessions on '}${monthLabel} ${i + 1}"><b>${i + 1}</b>${items.length ? `<span class="calendar-poster-stack">${posters}${items.length > 3 ? `<span class="calendar-poster-more">+${items.length - 3}</span>` : ''}</span>` : ''}</button>`;
      }).join(''),
      trailing = (7 - ((first + days) % 7)) % 7;
    html = `<div class="headingrow calendar-heading"><div><div class="eyebrow">Your viewing year</div><h1 class="title">${monthLabel}</h1><p class="subtitle">${monthSessions} sessions match selected filters</p></div><div class="calendar-actions"><div class="calendar-month-nav"><button type="button" class="btn" aria-label="Previous month" onclick="changeCalendarMonth(-1)">‹</button><button type="button" class="btn calendar-month-current" onclick="resetCalendarMonth()">This month</button><button type="button" class="btn" aria-label="Next month" onclick="changeCalendarMonth(1)">›</button></div><button class="btn primary" onclick="openLog()">＋ Log a watch</button></div></div><div class="calendar-filters"><label><span>Exact date</span><input class="field" type="date" value="${calendarYearFilter && calendarMonthFilter && calendarDayFilter ? String(calendarYearFilter) + '-' + String(calendarMonthFilter).padStart(2, '0') + '-' + String(calendarDayFilter).padStart(2, '0') : ''}" aria-label="Filter by exact date" onchange="setCalendarFilter(&quot;date&quot;,this.value)"></label><label><span>Month</span><input class="field" type="month" value="${calendarYearFilter && calendarMonthFilter ? String(calendarYearFilter) + '-' + String(calendarMonthFilter).padStart(2, '0') : ''}" aria-label="Filter by month" onchange="setCalendarFilter(&quot;month&quot;,this.value)"></label><label><span>Year</span><input class="field" type="number" min="1888" max="2100" placeholder="Any year" value="${calendarYearFilter || ''}" aria-label="Filter by year" onchange="setCalendarFilter(&quot;year&quot;,this.value)"></label><button type="button" class="btn" onclick="clearCalendarFilters()">Clear filters</button></div><div class="calendar">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => `<div class="day calendar-weekday">${d}</div>`).join('')}${Array(first).fill('<div class="calendar-blank"></div>').join('')}${dayCells}${Array(trailing).fill('<div class="calendar-blank"></div>').join('')}</div>`;
  }
  document.getElementById('view').innerHTML = html;
  if (page === 'playlists') renderPlaylistCards();
  startQuoteCarousel();
}
function setCalendarFilter(type, value) {
  if (type === 'date') {
    calendarDayFilter = Number(value.slice(8, 10)) || null;
    calendarMonthFilter = Number(value.slice(5, 7)) || null;
    calendarYearFilter = Number(value.slice(0, 4)) || null;
    if (value) {
      calendarYear = calendarYearFilter;
      calendarMonth = calendarMonthFilter - 1;
    }
  } else if (type === 'month') {
    calendarDayFilter = null;
    calendarMonthFilter = value ? Number(value.slice(5, 7)) : null;
    calendarYearFilter = value ? Number(value.slice(0, 4)) : null;
    if (value) {
      calendarYear = calendarYearFilter;
      calendarMonth = calendarMonthFilter - 1;
    }
  } else {
    calendarYearFilter = value ? Number(value) : null;
    calendarDayFilter = calendarMonthFilter = null;
    if (value) {
      calendarYear = calendarYearFilter;
      calendarMonth = 0;
    }
  }
  render();
}
function clearCalendarFilters() {
  calendarDayFilter = calendarMonthFilter = calendarYearFilter = null;
  resetCalendarMonth();
}
function changeCalendarMonth(offset) {
  const next = new Date(calendarYear, calendarMonth + offset, 1);
  calendarYear = next.getFullYear();
  calendarMonth = next.getMonth();
  render();
}
function resetCalendarMonth() {
  calendarYear = new Date().getFullYear();
  ((calendarMonth = new Date().getMonth()),
    (calendarDayFilter = null),
    (calendarMonthFilter = null),
    (calendarYearFilter = null));
  render();
}
function openCalendarDay(date) {
  const sessions = db.logs
    .filter((l) => l.date === date)
    .map((log) => ({ log, movie: db.movies.find((m) => m.id === log.movieId) }))
    .filter((x) => x.movie);
  const dateLabel = new Date(date + 'T12:00:00').toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const rows = sessions
    .map(
      ({ log, movie }) =>
        `<article class="calendar-session"><span class="calendar-session-poster">${movie.poster ? `<img src="${esc(movie.poster)}" alt="">` : `<span class="calendar-poster-initials">${esc(initials(movie.title))}</span>`}</span><span class="calendar-session-copy"><b>${esc(movie.title)}${movie.year ? ' (' + esc(movie.year) + ')' : ''}</b><small>${Number(log.runtime) || filmRuntime(movie)} min · ${log.rewatch ? 'Rewatch · ' : ''}${Number(log.rating) > 0 ? '★ ' + Number(log.rating).toFixed(1) : 'No rating'}${log.review ? ' · ' + esc(log.review) : log.recap ? ' · ' + esc(log.recap) : ''}</small></span><button type="button" class="btn small" onclick="details('${movie.id}')">Details</button></article>`,
    )
    .join('');
  modal(
    `<div class="modalhead"><div><span class="eyebrow">Watch history</span><h2 style="margin-top:5px">${dateLabel}</h2></div><button class="btn small" onclick="closeModal()" aria-label="Close">✕</button></div><div class="modalbody"><p class="cardmeta" style="margin:0 0 12px">${sessions.length} ${sessions.length === 1 ? 'watch session' : 'watch sessions'}</p><div class="calendar-session-list">${rows || '<div class="calendar-empty">No watch sessions recorded for this day.</div>'}</div><div class="modalfoot"><button type="button" class="btn primary" onclick="closeModal()">Done</button></div></div>`,
  );
}
function activityList(logs, tools = false) {
  return `<div>${logs
    .map((l) => {
      const m = db.movies.find((x) => x.id === l.movieId);
      if (!m) return '';
      return `<div class="activity"><div onclick="details('${m.id}')" class="poster">${image(m)}</div><div><div class="activitytitle" onclick="details('${m.id}')">${esc(m.title)} ${l.rewatch ? '<span class="tag">Rewatch</span>' : ''}</div><div class="activitymeta">${esc(l.date || '')} · ${Number(l.runtime) || filmRuntime(m)} min · ${esc(l.review || l.recap || 'No note saved')}</div></div><div class="activityrating">★ ${Number(l.rating || 0).toFixed(1)}${tools ? `<button class="btn small" style="display:block;margin-top:7px" onclick="details('${m.id}')">View</button>` : ''}</div></div>`;
    })
    .join('')}</div>`;
}
function safeExternalUrl(value) {
  try {
    const u = new URL(String(value || ''));
    return ['http:', 'https:'].includes(u.protocol) ? u.href : '';
  } catch {
    return '';
  }
}
function defaultFilmInfoUrl(m) {
  return (
    'https://en.wikipedia.org/wiki/' +
    encodeURIComponent(
      String(m.title || '')
        .trim()
        .replace(/\s+/g, '_'),
    )
  );
}
function filmInfoUrl(m) {
  return safeExternalUrl(m.infoUrl) || defaultFilmInfoUrl(m);
}
function openFilmInfoFromForm() {
  const f = document.getElementById('movieForm'),
    title = f.elements.title.value.trim();
  if (!title) {
    toast('Enter a film title first');
    f.elements.title.focus();
    return;
  }
  const url = safeExternalUrl(f.elements.infoUrl.value) || defaultFilmInfoUrl({ title }),
    tab = window.open(url, '_blank');
  if (!tab) {
    toast('Allow pop-ups to open film details');
    return;
  }
  tab.opener = null;
}
function clipPlayer(rawUrl, label) {
  const url = safeExternalUrl(rawUrl);
  if (!url) return '<div class="notice">Clip URL is invalid.</div>';
  const u = new URL(url),
    host = u.hostname.toLowerCase().replace(/^www\./, ''),
    segments = u.pathname.split('/').filter(Boolean);
  let videoId = '';
  if (host === 'youtu.be') videoId = segments[0] || '';
  else if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  )
    videoId =
      u.searchParams.get('v') ||
      (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live'
        ? segments[1] || ''
        : '');
  if (/^[A-Za-z0-9_-]{11}$/.test(videoId))
    return `<iframe class="clip-player" src="https://www.youtube-nocookie.com/embed/${videoId}" title="${esc(label)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
  if (/\.(mp4|webm|ogg)$/i.test(u.pathname))
    return `<video class="clip-player" controls preload="metadata" src="${esc(url)}">Your browser cannot play this clip.</video>`;
  return `<div class="clip-unavailable"><span>Player unavailable for this site.</span><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open clip source ↗</a></div>`;
}
function clipCard(m, c) {
  const url = safeExternalUrl(c.url);
  return `<article class="panel clip-card"><div class="clip-heading"><div><b>${esc(c.title || 'Favorite clip')}</b><small>${esc(m.title)}${m.year ? ' · ' + esc(m.year) : ''}</small></div><button class="btn small" onclick="deleteFavoriteClip('${m.id}','${c.id}')">Remove</button></div>${clipPlayer(url, c.title || m.title)}<a class="clip-source" href="${esc(url || '#')}" target="_blank" rel="noopener noreferrer">Open original clip ↗</a></article>`;
}
async function addFavoriteClip(mid) {
  const m = db.movies.find((x) => x.id === mid);
  if (!m) return;
  const raw = await MovieDialogs.prompt(
    'Paste a YouTube or direct video URL for this favorite clip',
  );
  if (!raw?.trim()) return;
  const url = safeExternalUrl(raw.trim());
  if (!url) {
    toast('Enter a valid http or https clip URL');
    return;
  }
  const title = (await MovieDialogs.prompt('Clip name (optional)'))?.trim() || 'Favorite clip';
  m.favoriteClips = m.favoriteClips || [];
  m.favoriteClips.push({ id: id(), title, url });
  save();
  details(mid);
  toast('Favorite clip added');
}
async function deleteFavoriteClip(mid, cid) {
  const m = db.movies.find((x) => x.id === mid);
  if (!m || !(await MovieDialogs.confirm('Remove this favorite clip?'))) return;
  m.favoriteClips = (m.favoriteClips || []).filter((c) => c.id !== cid);
  save();
  if (page === 'clips') render();
  else details(mid);
}
function openMovie(mid) {
  const current = db.movies.find((m) => m.id === mid),
    filmGenres = [...new Set([...genres, ...(current?.genres || [])])];
  modal(
    `<div class="modalhead"><div><h2>${current ? 'Edit film' : 'Add a film'}</h2><div class="cardmeta" style="margin-top:5px">Update details, rating, and your personal notes.</div></div><button class="btn small" onclick="closeModal()">✕</button></div><form id="movieForm" class="modalbody"><div class="formgrid"><div class="formfield"><label>Title *</label><input class="field" name="title" required maxlength="140" placeholder="Film title"><button type="button" class="btn small" style="align-self:flex-start;margin-top:3px" onclick="openFilmInfoFromForm()">View film info ↗</button></div><div class="formfield"><label>Release year</label><input class="field" name="year" type="number" min="1888" max="2100" placeholder="2024"></div><div class="formfield"><label>Director</label><input class="field" name="director" maxlength="100"></div><div class="formfield"><label>Type</label><select class="field" name="type" onchange="syncFilmTypeFields()"><option value="movie">Movie</option><option value="series">Series</option></select></div><div class="formfield" id="movieRuntimeField"><label>Runtime (minutes)</label><input class="field" name="runtime" type="number" min="1" max="1000" placeholder="e.g. 120"></div><div class="formfield" id="seriesEpisodeCountField" hidden><label>Total episodes</label><input class="field" name="episodeCount" type="number" min="1" max="10000" placeholder="e.g. 8" oninput="syncFilmTypeFields()"></div><div class="formfield" id="seriesEpisodeRuntimeField" hidden><label>Minutes per episode</label><input class="field" name="episodeRuntime" type="number" min="1" max="1000" placeholder="e.g. 45" oninput="syncFilmTypeFields()"><span class="formhint" id="seriesRuntimePreview"></span></div><div class="formfield"><label>Status</label><select class="field" name="status"><option>Want to Watch</option><option>Watched</option><option>Currently Watching</option><option>Dropped</option></select></div><div class="formfield"><label>Rating</label><div class="rating-entry">${starPicker('filmRating')}<input class="field" id="filmRating" name="rating" type="text" inputmode="decimal" placeholder="4,8" aria-label="Manual rating from 1 to 5"></div><span class="formhint">Click a star or enter a value from 1–5, e.g. 4.8.</span></div><div class="formfield"><label>Genres (select one or more)</label><details class="genre-combo"><summary class="field" id="genreSummary">Choose genres</summary><div class="genre-options">${filmGenres.map((g) => `<label class="genre-option"><input type="checkbox" name="genres" value="${esc(g)}">${esc(g)}</label>`).join('')}</div></details><span class="formhint">Click to choose one or more genres.</span></div><div class="formfield full"><label>Synopsis</label><textarea class="field" name="synopsis" maxlength="1500"></textarea></div><div class="formfield full"><label>Poster image URL <span class="optional-label">(optional)</span></label><div style="display:flex;gap:8px;flex-wrap:wrap"><input class="field" style="flex:1" name="posterUrl" type="url" placeholder="https://…"><button type="button" class="btn small" onclick="searchPoster()">Search Google for posters</button></div><span class="formhint">Leave this blank if you do not have a poster. The film title initials will appear instead.</span></div><div class="formfield full"><label>Cast (separate with commas)</label><input class="field" name="cast" maxlength="600" placeholder="Actor 1, Actress 2, Actor 3"><span class="formhint">Enter one or more names, separated by commas.</span></div><div class="formfield full"><label>Film details page (IMDb / Wikipedia)</label><div style="display:flex;gap:8px;flex-wrap:wrap"><input class="field" style="flex:1" name="infoUrl" type="url" placeholder="Optional; Wikipedia link is used if left blank"></div></div><div class="formfield full"><label>Your story recap</label><textarea class="field" name="recap" maxlength="5000"></textarea></div><div class="formfield full"><label>Your personal review</label><textarea class="field" name="review" maxlength="5000"></textarea></div><label class="checkline formfield full"><input type="checkbox" name="spoiler"> Recap or review contains spoilers</label><label class="checkline formfield full"><input type="checkbox" name="favorite"> Mark as favorite</label></div><div class="modalfoot"><button type="button" class="btn" onclick="closeModal()">Cancel</button><button class="btn primary">${current ? 'Save changes' : 'Save film'}</button></div></form>`,
  );
  const f = document.getElementById('movieForm');
  f.querySelectorAll('input[name="genres"]').forEach((o) => {
    o.checked = (current?.genres || []).includes(o.value);
    o.addEventListener('change', syncGenreSummary);
  });
  syncGenreSummary();
  if (current) {
    f.dataset.movieId = current.id;
    f.elements.namedItem('type').value = current.type || 'movie';
    f.elements.namedItem('episodeCount').value = current.episodeCount || '';
    f.elements.namedItem('episodeRuntime').value = current.episodeRuntime || '';
    for (const k of ['title', 'year', 'director', 'runtime', 'status', 'synopsis'])
      f.elements[k].value = current[k] || '';
    f.elements.posterUrl.value = current.poster || '';
    f.elements.cast.value = (current.cast || []).join(', ');
    f.elements.infoUrl.value = current.infoUrl || '';
    f.elements.favorite.checked = !!current.favorite;
    f.elements.spoiler.checked = !!current.spoiler;
    f.elements.recap.value = current.recap || '';
    f.elements.review.value = current.review || '';
    const latest = db.logs
      .filter((l) => l.movieId === mid && Number(l.rating) > 0)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    const savedRating =
      ['Want to Watch', 'Upcoming'].includes(current.status) && Number(current.plannedRating) > 0
        ? current.plannedRating
        : latest?.rating;
    if (Number(savedRating) > 0)
      f.elements.rating.value = Number(savedRating).toLocaleString('id-ID', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
  }
  syncFilmTypeFields();
  f.elements.status.addEventListener('change', syncFilmTypeFields);
  f.elements.rating.addEventListener('input', () => updateStarDisplay('filmRating'));
  updateStarDisplay('filmRating');
  f.onsubmit = saveMovie;
}
function syncFilmTypeFields() {
  const form = document.getElementById('movieForm');
  if (!form) return;
  const series = form.elements.namedItem('type').value === 'series';
  document.getElementById('movieRuntimeField').hidden = series;
  document.getElementById('seriesEpisodeCountField').hidden = !series;
  document.getElementById('seriesEpisodeRuntimeField').hidden = !series;
  const planned = ['Want to Watch', 'Upcoming'].includes(form.elements.namedItem('status').value);
  const runtimeField = form.elements.namedItem('runtime'),
    countField = form.elements.namedItem('episodeCount'),
    episodeField = form.elements.namedItem('episodeRuntime');
  runtimeField.required = !series && !planned;
  countField.required = series && !planned;
  episodeField.required = series && !planned;
  runtimeField.disabled = series;
  countField.disabled = !series;
  episodeField.disabled = !series;
  const count = Number(form.elements.namedItem('episodeCount').value) || 0,
    minutes = Number(form.elements.namedItem('episodeRuntime').value) || 0,
    preview = document.getElementById('seriesRuntimePreview');
  if (preview)
    preview.textContent =
      count && minutes
        ? 'Total runtime: ' + count * minutes + ' minutes'
        : 'Total runtime will be calculated from episodes × minutes per episode.';
}
function filmRuntime(movie) {
  return movie?.type === 'series'
    ? (Number(movie.episodeCount) || 0) * (Number(movie.episodeRuntime) || 0)
    : Number(movie?.runtime) || 0;
}
async function saveMovie(e) {
  e.preventDefault();
  const f = e.currentTarget,
    d = new FormData(f),
    mid = f.dataset.movieId,
    poster = String(d.get('posterUrl') || '').trim();
  const title = String(d.get('title')).trim(),
    year = d.get('year') || '';
  if (
    db.movies.some(
      (m) =>
        m.id !== mid &&
        m.title.toLowerCase() === title.toLowerCase() &&
        String(m.year || '') === String(year),
    )
  ) {
    toast('This film already exists in your archive');
    return;
  }
  const rating = ratingValue(d.get('rating'));
  if (Number.isNaN(rating)) {
    toast('Rating must be between 1 and 5, e.g. 4.8');
    return;
  }
  let m = mid ? db.movies.find((x) => x.id === mid) : null;
  if (!m) {
    m = { id: id(), created: new Date().toISOString() };
    db.movies.unshift(m);
  }
  Object.assign(m, {
    title,
    year,
    director: d.get('director') || '',
    type: d.get('type') || 'movie',
    runtime: d.get('type') === 'series' ? '' : Number(d.get('runtime')) || '',
    episodeCount: d.get('type') === 'series' ? Number(d.get('episodeCount')) || 0 : 0,
    episodeRuntime: d.get('type') === 'series' ? Number(d.get('episodeRuntime')) || 0 : 0,
    genres: d.getAll('genres'),
    cast: String(d.get('cast') || '')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean),
    infoUrl: String(d.get('infoUrl') || '').trim(),
    favoriteClips: m.favoriteClips || [],
    synopsis: d.get('synopsis') || '',
    poster: poster || m.poster || '',
    status: d.get('status'),
    favorite: d.has('favorite'),
    spoiler: d.has('spoiler'),
    recap: d.get('recap') || '',
    review: d.get('review') || '',
  });
  const logs = db.logs
    .filter((l) => l.movieId === m.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const planned = ['Want to Watch', 'Upcoming'].includes(m.status);
  if (planned) {
    m.plannedRating = rating || 0;
  } else if (rating !== null) {
    m.plannedRating = 0;
    if (logs.length) logs[0].rating = rating;
    else
      db.logs.unshift({
        id: id(),
        movieId: m.id,
        date: new Date().toISOString().slice(0, 10),
        runtime: filmRuntime(m),
        rating,
        recap: m.recap,
        review: m.review,
        spoiler: m.spoiler,
        rewatch: false,
      });
  } else if (!mid && (m.recap || m.review || m.status === 'Watched'))
    db.logs.unshift({
      id: id(),
      movieId: m.id,
      date: new Date().toISOString().slice(0, 10),
      runtime: filmRuntime(m),
      rating: 0,
      recap: m.recap,
      review: m.review,
      spoiler: m.spoiler,
      rewatch: false,
    });
  save();
  closeModal();
  render();
  toast(mid ? 'Film updated' : 'Film saved to your diary');
}
function openLog(mid) {
  if (!db.movies.length) {
    toast('Add a film before logging a watch');
    return;
  }
  modal(
    `<div class="modalhead"><div><h2>Log a watch</h2><div class="cardmeta" style="margin-top:5px">Keep a record of this viewing.</div></div><button class="btn small" onclick="closeModal()">✕</button></div><form id="logForm" class="modalbody"><div class="formgrid"><div class="formfield full"><label>Film</label><select class="field" name="movieId">${db.movies.map((m) => `<option value="${m.id}" ${m.id === mid ? 'selected' : ''}>${esc(m.title)}</option>`).join('')}</select></div><div class="formfield"><label>Date watched</label><input class="field" name="date" type="date" required value="${new Date().toISOString().slice(0, 10)}"></div><div class="formfield"><label>Rating</label><div class="rating-entry">${starPicker('watchRating', 4)}<input class="field" id="watchRating" name="rating" type="text" inputmode="decimal" value="4,0" required aria-label="Manual rating from 1 to 5"></div><span class="formhint">Click a star or enter a value from 1–5, e.g. 4.8.</span></div><div class="formfield full"><label>Review / memory</label><textarea class="field" name="review" maxlength="5000"></textarea></div><label class="checkline formfield full"><input type="checkbox" name="rewatch"> This was a rewatch</label><label class="checkline formfield full"><input type="checkbox" name="spoiler"> My note contains spoilers</label></div><div class="modalfoot"><button type="button" class="btn" onclick="closeModal()">Cancel</button><button class="btn primary">Save viewing</button></div></form>`,
  );
  const ratingInput = document.getElementById('watchRating');
  ratingInput.addEventListener('input', () => updateStarDisplay('watchRating'));
  updateStarDisplay('watchRating');
  document.getElementById('logForm').onsubmit = (e) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget),
      m = db.movies.find((x) => x.id === d.get('movieId')),
      rating = ratingValue(d.get('rating'));
    if (Number.isNaN(rating) || rating === null) {
      toast('Rating must be between 1 and 5, e.g. 4.8');
      return;
    }
    db.logs.unshift({
      id: id(),
      movieId: m.id,
      date: d.get('date'),
      runtime: filmRuntime(m),
      rating,
      review: d.get('review'),
      rewatch: d.has('rewatch'),
      spoiler: d.has('spoiler'),
    });
    m.status = 'Watched';
    save();
    closeModal();
    render();
    toast('Viewing saved');
  };
}
function closeMovieDetails(playlistId) {
  if (playlistId) showPlaylist(playlistId);
  else closeModal();
}
function filmRuntimeLabel(m) {
  const total = filmRuntime(m);
  if (!total) return '';
  return m.type === 'series'
    ? '· ' + total + ' min total (' + m.episodeCount + ' × ' + m.episodeRuntime + ' min/episode)'
    : '· ' + total + ' min';
}
function details(mid, returnPlaylistId = null) {
  const m = db.movies.find((x) => x.id === mid);
  if (!m) return;
  const logs = db.logs
    .filter((l) => l.movieId === mid)
    .sort((a, b) => b.date.localeCompare(a.date));
  modal(
    `<div class="modalhead"><div><span class="eyebrow">${esc(m.status)}</span><h2 style="margin-top:5px">Film details</h2></div><button class="btn small" onclick="closeMovieDetails('${returnPlaylistId || ''}')">✕</button></div><div class="modalbody"><div class="details"><div class="poster">${image(m)}</div><div><h2 class="detailtitle">${esc(m.title)}</h2><div class="cardmeta">${esc(m.year || '')} ${m.director ? '· Directed by ' + esc(m.director) : ''} ${filmRuntimeLabel(m)}</div><div>${(m.genres || []).map((g) => `<span class="tag">${esc(g)}</span>`).join('')}</div>${m.cast?.length ? `<div class="cast-list" aria-label="Cast">${m.cast.map((actor) => `<span class="cast-bullet">${esc(actor)}</span>`).join('')}</div>` : ''}<p class="review">${esc(m.synopsis || '')}</p><div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:12px"><a class="btn small" href="${esc(filmInfoUrl(m))}" target="_blank" rel="noopener noreferrer">Film info ↗</a><button class="btn small" onclick="addFavoriteClip('${m.id}')">＋ Favorite clip</button><button class="btn small" onclick="openLog('${m.id}')">＋ Log watch</button><button class="btn small" onclick="openMovie('${m.id}')">Edit film</button><button class="btn small" onclick="addMovieToPlaylist('${m.id}')">Add to playlist</button><button class="btn small" onclick="favorite('${m.id}');details('${m.id}')">${m.favorite ? '♥ Favorite' : '♡ Favorite'}</button><button class="btn small" onclick="changeStatus('${m.id}')">Change status</button><button class="btn small" onclick="deleteMovie('${m.id}')">Delete film</button></div></div></div>${m.spoiler ? '<div class="notice" style="margin-top:17px">Your personal notes may contain spoilers.</div>' : ''}${m.recap ? `<h3 class="sectionhead">Story recap</h3><p class="review">${esc(m.recap)}</p>` : ''}${m.review ? `<h3 class="sectionhead">Personal review</h3><p class="review">${esc(m.review)}</p>` : ''}${section('Favorite clips', `${(m.favoriteClips || []).length} saved`, (m.favoriteClips || []).length ? `<div class="clip-grid">${m.favoriteClips.map((c) => clipCard(m, c)).join('')}</div>` : `<div class="panel cardmeta">Use “Favorite clip” to save a memorable scene from this film.</div>`)}<div class="section"><div class="sectionhead"><h2>Viewing history</h2><button class="btn small" onclick="openLog('${m.id}')">＋ Add viewing</button></div>${logs.length ? activityList(logs) : '<div class="cardmeta">No viewing sessions logged yet.</div>'}</div></div>`,
  );
}
function modal(content) {
  document.getElementById('overlay').innerHTML =
    `<div class="modalback" onclick="if(event.target===this)closeModal()"><div class="modal">${content}</div></div>`;
}
function closeModal() {
  document.getElementById('overlay').innerHTML = '';
}
function favorite(mid) {
  const m = db.movies.find((x) => x.id === mid);
  m.favorite = !m.favorite;
  save();
  render();
  toast(m.favorite ? 'Added to favorites' : 'Removed from favorites');
}
function changeStatus(mid) {
  const m = db.movies.find((x) => x.id === mid),
    statuses = ['Want to Watch', 'Currently Watching', 'Watched', 'Dropped'],
    next = statuses[(statuses.indexOf(m.status) + 1) % statuses.length];
  m.status = next;
  save();
  render();
  toast(`Status: ${next}`);
}
async function deleteMovie(mid) {
  const m = db.movies.find((x) => x.id === mid);
  if (!(await MovieDialogs.confirm(`Delete “${m.title}” and its watch history?`))) return;
  db.movies = db.movies.filter((x) => x.id !== mid);
  db.logs = db.logs.filter((l) => l.movieId !== mid);
  db.playlists.forEach((p) => (p.movieIds = p.movieIds.filter((x) => x !== mid)));
  save();
  closeModal();
  render();
  toast('Film deleted');
}
function newPlaylist() {
  const watched = db.movies.filter((m) => m.status === 'Watched'),
    choices = watched
      .map(
        (m) =>
          `<label class="playlist-create-choice"><input type="checkbox" name="movieIds" value="${esc(m.id)}"><span class="playlist-create-thumb">${playlistThumb(m)}</span><span><b>${esc(m.title)}</b><small>${esc(m.year || 'Year unknown')} · ★ ${Number(db.logs.filter((l) => l.movieId === m.id && Number(l.rating) > 0).slice(-1)[0]?.rating || 0).toFixed(1)}</small></span></label>`,
      )
      .join('');
  modal(
    `<div class="modalhead"><div><span class="eyebrow">New collection</span><h2 style="margin-top:5px">Create a playlist</h2></div><button class="btn small" onclick="closeModal()">✕</button></div><form id="playlistCreateForm" class="modalbody"><div class="formgrid"><div class="formfield full"><label>Playlist name *</label><input class="field" name="name" required maxlength="80" placeholder="e.g. Late Night Neo-Noir"></div><div class="formfield"><label>Mood / shelf tag</label><input class="field" name="tag" maxlength="28" placeholder="AFTER MIDNIGHT"></div><div class="formfield full"><label>Description</label><textarea class="field" name="description" maxlength="240" placeholder="What brings these films together?"></textarea></div><div class="formfield full"><label>Start with watched films</label><div class="playlist-create-list">${choices || '<p class="cardmeta">Mark films as watched to add them here.</p>'}</div></div></div><div class="modalfoot"><button type="button" class="btn" onclick="closeModal()">Cancel</button><button class="btn primary">Create collection</button></div></form>`,
  );
  document.getElementById('playlistCreateForm').onsubmit = (e) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget),
      name = String(d.get('name') || '').trim();
    if (!name) return;
    const now = Date.now();
    db.playlists.unshift({
      id: id(),
      name,
      tag:
        String(d.get('tag') || '')
          .trim()
          .toUpperCase() || 'CURATED',
      description: String(d.get('description') || '').trim(),
      movieIds: d.getAll('movieIds'),
      created: new Date().toISOString(),
      updatedAt: now,
    });
    playlistSearch = '';
    save();
    closeModal();
    render();
    toast(`Created "${name}" playlist`);
  };
}
function showPlaylist(pid) {
  const p = db.playlists.find((x) => x.id === pid);
  if (!p) return;
  const { movies, count, runtime, avgRating } = playlistMetrics(p);
  const currentHtml = movies
    .map((m) => {
      const latest = db.logs
        .filter((l) => l.movieId === m.id && Number(l.rating) > 0)
        .sort((a, b) => b.date.localeCompare(a.date))[0];
      return `<article class="playlist-detail-film"><button type="button" class="playlist-detail-open" onclick="details('${m.id}','${p.id}')" aria-label="View details for ${esc(m.title)}"><span class="playlist-detail-thumb">${playlistThumb(m)}</span><span class="playlist-detail-film-copy"><b>${esc(m.title)} <small>${esc(m.year || '')}</small></b><span>${m.director ? 'Dir. ' + esc(m.director) + ' · ' : ''}${filmRuntime(m) ? filmRuntime(m) + ' min total' : ''}</span>${latest ? `<strong>★ ${Number(latest.rating).toFixed(1)}</strong>` : ''}</span></button><button type="button" class="playlist-remove-film" onclick="removeFilmFromPlaylist('${p.id}','${m.id}')">Remove</button></article>`;
    })
    .join('');
  modal(
    `<div class="playlist-detail-hero" style="--playlist-hue:${playlistHue(p)}"><div class="playlist-detail-hero-content"><div><span class="playlist-detail-tag">${esc(p.tag || 'CURATED COLLECTION')}</span><h2>${esc(p.name)}</h2><p>${esc(p.description || 'A personal collection of films.')}</p></div><div class="playlist-detail-header-actions"><button type="button" class="playlist-detail-add-cta" onclick="showPlaylistAddModal('${p.id}')">＋ Add films</button><button type="button" class="playlist-detail-close" aria-label="Close" onclick="closeModal()">✕</button></div></div><div class="playlist-detail-metrics"><span><b>${count}</b> ${count === 1 ? 'film' : 'films'}</span><i>·</i><span>Total runtime <b>${playlistRuntime(runtime)}</b></span>${avgRating ? `<i>·</i><span class="playlist-average">★ ${avgRating} average</span>` : ''}</div></div><div class="playlist-detail-body"><section><div class="playlist-detail-section-head"><h3>Films in this collection</h3><span>${count} selected</span></div><div class="playlist-detail-film-list">${currentHtml || '<p class="playlist-detail-empty">No films in this playlist yet. Use Add films to choose from your archive.</p>'}</div></section><div class="modalfoot"><button type="button" class="btn" onclick="deletePlaylist('${p.id}')">Delete playlist</button><button type="button" class="btn primary" onclick="closeModal()">Done</button></div></div>`,
  );
}
function showPlaylistAddModal(pid) {
  const p = db.playlists.find((x) => x.id === pid);
  if (!p) return;
  const available = db.movies.filter(
    (m) => m.status === 'Watched' && !(p.movieIds || []).includes(m.id),
  );
  const addHtml = available
    .map((m) => {
      const latest = db.logs
        .filter((l) => l.movieId === m.id && Number(l.rating) > 0)
        .sort((a, b) => b.date.localeCompare(a.date))[0];
      return `<button type="button" class="playlist-add-film" onclick="addFilmToPlaylist('${p.id}','${m.id}')"><span class="playlist-add-film-copy"><b>${esc(m.title)}${m.year ? ' (' + esc(m.year) + ')' : ''}</b><small>${esc(m.director || '')} ${latest ? '· ★ ' + Number(latest.rating).toFixed(1) : ''}</small></span><span class="playlist-add-label">＋ Add</span></button>`;
    })
    .join('');
  modal(
    `<div class="modalhead"><div><span class="eyebrow">${esc(p.tag || 'CURATED COLLECTION')}</span><h2 style="margin-top:5px">Add films to ${esc(p.name)}</h2></div><button type="button" class="btn small" aria-label="Back to playlist" onclick="showPlaylist('${p.id}')">✕</button></div><div class="modalbody"><div class="playlist-detail-section-head"><h3>Choose from your archive</h3><span>Watched films only</span></div><div class="playlist-quick-grid">${addHtml || `<p class="playlist-detail-empty">${db.movies.some((m) => m.status === 'Watched') ? 'Every watched film is already in this playlist.' : 'Mark films as watched first to add them here.'}</p>`}</div><div class="modalfoot"><button type="button" class="btn" onclick="showPlaylist('${p.id}')">Back</button></div></div>`,
  );
}
function addFilmToPlaylist(pid, mid) {
  const p = db.playlists.find((x) => x.id === pid),
    m = db.movies.find((x) => x.id === mid);
  if (!p || !m || m.status !== 'Watched') return;
  if (!(p.movieIds || []).includes(mid)) p.movieIds.push(mid);
  p.updatedAt = Date.now();
  save();
  render();
  showPlaylist(pid);
  toast('Added ' + m.title + ' to playlist');
}
function removeFilmFromPlaylist(pid, mid) {
  const p = db.playlists.find((x) => x.id === pid),
    m = db.movies.find((x) => x.id === mid);
  if (!p) return;
  p.movieIds = (p.movieIds || []).filter((x) => x !== mid);
  p.updatedAt = Date.now();
  save();
  render();
  showPlaylist(pid);
  toast('Removed ' + (m?.title || 'film') + ' from playlist');
}
function playlistMovie(pid, mid, on) {
  const p = db.playlists.find((x) => x.id === pid),
    m = db.movies.find((x) => x.id === mid);
  if (on && m?.status !== 'Watched') {
    toast('Only watched films can be added to playlists');
    return;
  }
  p.movieIds = on
    ? [...new Set([...(p.movieIds || []), mid])]
    : p.movieIds.filter((x) => x !== mid);
  p.updatedAt = Date.now();
  save();
  render();
  showPlaylist(pid);
}
async function addMovieToPlaylist(mid) {
  const lists = db.playlists,
    m = db.movies.find((x) => x.id === mid);
  if (!lists.length) {
    toast('Create a playlist first');
    return;
  }
  if (m.status !== 'Watched') {
    toast('Only watched films can be added to playlists');
    return;
  }
  const choice = await MovieDialogs.prompt(
      'Choose a playlist number:\n' + lists.map((p, i) => `${i + 1}. ${p.name}`).join('\n'),
    ),
    ix = Number(choice) - 1;
  if (Number.isInteger(ix) && lists[ix]) {
    const p = lists[ix];
    if (!p.movieIds.includes(mid)) p.movieIds.push(mid);
    p.updatedAt = Date.now();
    save();
    closeModal();
    render();
    toast('Added to ' + p.name);
  }
}
async function deletePlaylist(pid) {
  if (await MovieDialogs.confirm('Delete this playlist?')) {
    db.playlists = db.playlists.filter((p) => p.id !== pid);
    save();
    closeModal();
    render();
  }
}
function exportData() {
  const blob = new Blob(
      [JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...db }, null, 2)],
      { type: 'application/json' },
    ),
    a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `movie-diary-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Archive exported');
}
async function clearWebsiteData() {
  if (
    !(await MovieDialogs.confirm(
      'This will permanently delete your Movie Diary archive stored in this browser, including films, watch history, playlists, people, and characters. Export a backup first if you want to keep it. Continue?',
    ))
  )
    return;
  localStorage.removeItem(KEY);
  location.reload();
}
function importData(e) {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = async () => {
    try {
      const x = JSON.parse(r.result);
      if (!Array.isArray(x.movies) || !Array.isArray(x.logs) || !Array.isArray(x.playlists))
        throw Error();
      if (!(await MovieDialogs.confirm('Replace your current archive with this backup?'))) return;
      db = {
        movies: x.movies,
        logs: x.logs,
        playlists: x.playlists,
        people: Array.isArray(x.people) ? x.people : [],
        characters: Array.isArray(x.characters) ? x.characters : [],
      };
      save();
      render();
      toast('Archive imported');
    } catch {
      toast('This file is not a valid Movie Diary backup');
    }
    e.target.value = '';
  };
  r.readAsText(file);
}
render();
