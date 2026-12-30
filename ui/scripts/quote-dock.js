/* Tujuan modul
 * Menampilkan kutipan film bergilir di sudut layar.
 */
(function () {
  var dock = document.createElement('div');
  dock.id = 'movieQuoteDock';
  document.body.appendChild(dock);
  function moveQuote() {
    var view = document.getElementById('view'),
      panel = view && view.querySelector('#movieQuotePanel');
    if (panel) {
      dock.replaceChildren(panel);
      return true;
    }
    return false;
  }
  window.startQuoteCarousel = function () {
    if (!document.getElementById('movieQuoteText')) return;
    if (window.movieQuoteTimer) return;
    window.movieQuoteLast = -1;
    window.nextMovieQuote();
  };
  var renderBeforeQuote = window.render;
  window.render = function () {
    renderBeforeQuote();
    if (moveQuote()) window.nextMovieQuote();
  };
  window.showHowTo = function () {
    var sections = [
      [
        '1. Add a film',
        'Choose <b>＋ Add a film</b> and enter the title, year, director, type, genres, cast, and any notes you want to keep. A poster URL is optional; without one, the app shows initials from the title.',
      ],
      [
        '2. Set movie or series details',
        'For a movie, enter its runtime in minutes. For a series, enter the episode count and minutes per episode. The app calculates the full runtime automatically.',
      ],
      [
        '3. Set status and rating',
        'Use the status menu to track films you want to watch, are watching, have watched, or dropped. Click the stars or type a precise rating from 1 to 5, such as 4.8.',
      ],
      [
        '4. Log a viewing',
        'Open a film and choose <b>Log watch</b>. Add the date, rating, and a memory or review. Mark rewatches and spoilers when relevant. For a series, enter episodes watched in that session; progress and session runtime update automatically.',
      ],
      [
        '5. Edit your diary',
        'Open <b>Watch history</b> to edit or delete a viewing session. Open a film’s details to update its information, status, favorite state, and personal notes.',
      ],
      [
        '6. Make playlists',
        'Create a playlist, then use <b>Add films</b> to choose watched films from your archive. Open a film from a playlist to see its details, or remove it from that playlist.',
      ],
      [
        '7. Save favorite clips',
        'In a film’s details, choose <b>＋ Favorite clip</b> and paste a YouTube link or direct video URL. Saved clips appear in <b>Fav clips</b>.',
      ],
      [
        '8. Search and get recommendations',
        'Search your archive by title, director, genre, cast, synopsis, or notes. <b>For you</b> ranks unwatched films using genres from your watched and favorited films; ratings help personalize the order.',
      ],
      [
        '9. Explore statistics and calendar',
        'Statistics summarize your viewing activity, ratings, and rewatches. The calendar shows viewing sessions by date; select a day to see what you watched.',
      ],
      [
        '10. Back up your archive',
        'Your diary is stored in this browser on this device. Use <b>Export</b> regularly to save a backup file. Use <b>Import</b> to restore it; importing replaces the current archive.',
      ],
      [
        '11. Switch appearance',
        'Use the <b>Light / Dark</b> button in the header to switch themes. Your choice is saved in this browser.',
      ],
    ];
    var cards = sections
      .map(function (x) {
        return '<section class="howto-section"><h3>' + x[0] + '</h3><p>' + x[1] + '</p></section>';
      })
      .join('');
    modal(
      '<div class="modalhead"><div><span class="eyebrow">A quick guide</span><h2 style="margin-top:5px">How to use Movie Diary</h2></div><button type="button" class="btn small" onclick="closeModal()" aria-label="Close guide">✕</button></div><div class="howto-body"><p class="howto-intro">Your diary is designed to keep your movie collection, viewing history, and personal notes together. Here is how each part works.</p><div class="howto-grid">' +
        cards +
        '</div><div class="howto-tip"><b>Privacy note:</b> your archive stays in this browser unless you export a backup. Clearing browser storage can remove it, so keep a backup somewhere safe.</div><div class="modalfoot"><button type="button" class="btn primary" onclick="closeModal()">Got it</button></div></div>',
    );
  };
  moveQuote();
})();
