/* Tujuan modul
 * Mengatur mode detail berbentuk buku dan perpindahan halamannya.
 */
(function () {
  var priorDetails = window.details;
  function makeBook(mid) {
    var overlay = document.getElementById('overlay'),
      detail = overlay && overlay.querySelector('.movie-detail-modal'),
      movie = db.movies.find(function (m) {
        return String(m.id) === String(mid);
      });
    if (!overlay || !detail || !movie) return;
    var layout = detail.querySelector('.movie-detail-layout'),
      aside = layout && layout.querySelector('.movie-detail-aside'),
      main = layout && layout.querySelector('.movie-detail-main');
    if (!layout || !aside || !main) return;
    var tabs = main.querySelector('.movie-detail-tabs'),
      wrap = main.querySelector('.movie-detail-panels'),
      panels = {
        journal: wrap && wrap.querySelector('[data-panel="journal"]'),
        characters: wrap && wrap.querySelector('[data-panel="characters"]'),
        history: wrap && wrap.querySelector('[data-panel="history"]'),
      },
      overview = document.createElement('div');
    overview.className = 'md-book-page-content md-overview-content';
    Array.from(main.children).forEach(function (node) {
      if (node === tabs || node === wrap) {
        node.remove();
        return;
      }
      overview.append(node);
    });
    if (wrap) {
      Object.keys(panels).forEach(function (key) {
        if (panels[key]) {
          panels[key].hidden = false;
          panels[key].removeAttribute('hidden');
        }
      });
      wrap.remove();
    }
    var posterNode = aside.querySelector('.movie-detail-poster');
    var asideIntro = document.createElement('div');
    asideIntro.className = 'md-inside-label';
    asideIntro.innerHTML =
      '<span>✦ Your archive copy</span><small>Every page keeps a piece of the story.</small>';
    aside.prepend(asideIntro);
    var poster = movie.poster || movie.posterUrl || '',
      cover = document.createElement('div');
    cover.className = 'md-book-cover';
    cover.innerHTML =
      '<div class="md-cover-decoration"></div>' +
      (poster
        ? '<img class="md-cover-poster" src="' +
          esc(poster) +
          '" alt="' +
          esc(movie.title) +
          ' poster">'
        : '<div class="md-cover-initials">' + esc(initials(movie.title)) + '</div>') +
      '<div class="md-cover-scrim"></div><div class="md-cover-top"><span>' +
      esc(movie.type === 'series' ? 'SERIES' : 'MOVIE') +
      '</span><span>' +
      esc(movie.year || '—') +
      '</span></div><div class="md-cover-title"><h2>' +
      esc(movie.title) +
      '</h2><p>' +
      esc(movie.director || 'Personal film diary') +
      '</p></div><div class="md-cover-bottom"><span>' +
      esc(filmRuntimeLabel(movie) || 'Movie Diary') +
      '</span><span>★ ' +
      esc(movie.rating ? Number(movie.rating).toFixed(1) : '—') +
      '</span></div>';
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'md-book-close';
    close.setAttribute('aria-label', 'Close film book');
    close.textContent = '×';
    close.onclick = window.closeBook;
    var actions = aside.querySelector('.movie-detail-actions'),
      toolbar = document.createElement('div');
    toolbar.className = 'md-book-toolbar';
    toolbar.setAttribute('aria-label', 'Film tools');
    if (actions) toolbar.append(actions);
    var bookOverlay = document.createElement('div');
    bookOverlay.id = 'movieBookOverlay';
    bookOverlay.className = 'md-book-overlay';
    bookOverlay.onclick = function (e) {
      if (e.target === bookOverlay) window.closeBook();
    };
    var scene = document.createElement('div');
    scene.className = 'md-book-scene';
    var book = document.createElement('div');
    book.id = 'mdBookContainer';
    book.className = 'md-book-container';
    var spine = document.createElement('div');
    spine.className = 'md-book-spine';
    var coverWrap = document.createElement('div');
    coverWrap.className = 'md-book-cover-wrap';
    var front = document.createElement('div');
    front.className = 'md-book-face md-book-front';
    front.append(cover);
    var inside = document.createElement('div');
    inside.className = 'md-book-face md-book-inside';
    inside.append(aside);
    coverWrap.append(front, inside);
    var right = document.createElement('div');
    right.className = 'md-book-right';
    var pageTop = document.createElement('header');
    pageTop.className = 'md-book-page-top';
    var pageLabel = document.createElement('div');
    pageLabel.innerHTML = '<span>Movie Diary · Details</span><strong></strong>';
    var pageCounter = document.createElement('span');
    pageCounter.className = 'md-book-page-counter';
    pageTop.append(pageLabel, pageCounter);
    var scroll = document.createElement('div');
    scroll.className = 'md-book-page-scroll';
    var pageFooter = document.createElement('footer');
    pageFooter.className = 'md-book-page-footer';
    var prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'md-page-nav';
    prev.textContent = '← Previous';
    var pageHint = document.createElement('span');
    pageHint.className = 'md-page-hint';
    var next = document.createElement('button');
    next.type = 'button';
    next.className = 'md-page-nav primary';
    next.textContent = 'Next page →';
    pageFooter.append(prev, pageHint, next);
    right.append(pageTop, scroll, pageFooter);
    book.append(spine, coverWrap, right);
    scene.append(book);
    bookOverlay.append(toolbar, close, scene);
    overlay.replaceChildren(bookOverlay);
    var pageTitles = ['Film details', 'Journal & clips', 'Favorite characters', 'Viewing history'],
      pageContents = [overview, panels.journal, panels.characters, panels.history],
      pageNodes = [];
    pageContents.forEach(function (content, index) {
      var node = document.createElement('section');
      node.className = 'md-book-page-content' + (index === 0 ? ' md-overview-content' : '');
      node.setAttribute('aria-label', pageTitles[index]);
      if (content) node.append(content);
      else {
        var empty = document.createElement('p');
        empty.className = 'cardmeta';
        empty.textContent = 'No information added on this page yet.';
        node.append(empty);
      }
      scroll.append(node);
      pageNodes.push(node);
    });
    var pageIndex = 0;
    function paintPage() {
      pageNodes.forEach(function (node, index) {
        node.hidden = index !== pageIndex;
        node.setAttribute('aria-hidden', String(index !== pageIndex));
      });
      pageLabel.querySelector('strong').textContent = pageTitles[pageIndex];
      pageCounter.textContent = 'PAGE ' + (pageIndex + 1) + ' / ' + pageTitles.length;
      pageHint.textContent =
        pageIndex === 0
          ? 'Start with the film'
          : pageIndex === pageTitles.length - 1
            ? 'End of this diary'
            : 'Keep turning for more';
      prev.disabled = pageIndex === 0;
      next.disabled = pageIndex === pageTitles.length - 1;
      next.textContent = pageIndex === pageTitles.length - 1 ? 'End of book' : 'Next page →';
      scroll.scrollTop = 0;
    }
    var busy = false;
    function turn(direction) {
      if (busy) return;
      var target = pageIndex + direction;
      if (target < 0 || target >= pageNodes.length) return;
      busy = true;
      right.classList.remove('md-turn-in', 'md-turn-out');
      right.classList.add('md-turn-out');
      setTimeout(function () {
        pageIndex = target;
        paintPage();
        right.classList.remove('md-turn-out');
        right.classList.add('md-turn-in');
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            right.classList.remove('md-turn-in');
            busy = false;
          });
        });
      }, 240);
    }
    prev.onclick = function () {
      turn(-1);
    };
    next.onclick = function () {
      turn(1);
    };
    paintPage();
    requestAnimationFrame(function () {
      bookOverlay.classList.add('is-visible');
      setTimeout(function () {
        book.classList.add('is-open');
      }, 90);
    });
    var coverImage = cover.querySelector('.md-cover-poster');
    if (coverImage)
      coverImage.onerror = function () {
        coverImage.remove();
        var fallback = document.createElement('div');
        fallback.className = 'md-cover-initials';
        fallback.textContent = initials(movie.title);
        cover.insertBefore(fallback, cover.querySelector('.md-cover-scrim'));
      };
  }
  window.details = function (mid, playlist) {
    priorDetails(mid, playlist);
    if ((localStorage.getItem('movie-diary-detail-mode') || 'book') === 'book') makeBook(mid);
  };
  window.closeBook = function () {
    var overlay = document.getElementById('movieBookOverlay');
    if (!overlay) return;
    var book = document.getElementById('mdBookContainer');
    overlay.classList.add('is-closing');
    if (book) book.classList.remove('is-open');
    setTimeout(function () {
      if (overlay.isConnected) overlay.remove();
    }, 480);
  };
  document.addEventListener('keydown', function (e) {
    var overlay = document.getElementById('movieBookOverlay');
    if (!overlay) return;
    if (e.key === 'Escape') {
      window.closeBook();
      return;
    }
    if (e.target.closest('input,textarea,select,button,a')) return;
    if (e.key === 'ArrowRight') {
      var btn = overlay.querySelector('.md-page-nav.primary');
      if (btn) btn.click();
    }
    if (e.key === 'ArrowLeft') {
      var btn = overlay.querySelector('.md-page-nav:not(.primary)');
      if (btn) btn.click();
    }
  });
})();
