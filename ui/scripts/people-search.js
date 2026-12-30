/* Tujuan modul
 * Mengatur pencarian pada daftar Film People.
 */
(function () {
  var oldRender = render;
  window.peopleSearchQuery = window.peopleSearchQuery || '';
  function showPeopleRoute() {
    if (!Array.isArray(db.people)) db.people = [];
    nav();
    var search = document.getElementById('peopleSearch'),
      query = search ? search.value : window.peopleSearchQuery || '',
      main = document.getElementById('main'),
      list = db.people.filter(function (p) {
        return (String(p.name || '') + ' ' + (p.roles || []).join(' '))
          .toLowerCase()
          .includes(query.toLowerCase());
      });
    if (!main) return;
    main.innerHTML =
      '<div class=headingrow><div><div class=eyebrow>People behind your favorite films</div><h1 class=title>Film People</h1><p class=subtitle>Keep your favorite actors and filmmakers close.</p></div><button class=\\"btn primary\\" type=button data-add-person>＋ Add person</button></div><input id=peopleSearch class=field placeholder=\\"Search film people...\\" value=\\"' +
      esc(query) +
      '\\" style=\\"max-width:420px;margin-bottom:18px\\"><div class=people-grid>' +
      (list
        .map(function (p) {
          var id = String(p.id || '');
          return (
            '<button type=button class=people-card data-person-id=\\"' +
            esc(id) +
            '\\">' +
            (p.photo
              ? '<img class=people-face src=\\"' +
                esc(p.photo) +
                '\\" alt=\\"\\" onerror=\\"this.outerHTML=\\\\\\x27<span class=people-face people-initial>\\\\\\x27+String(' +
                JSON.stringify(
                  String(p.name || '?')
                    .slice(0, 1)
                    .toUpperCase(),
                ) +
                ')+\\\\\\x27</span>\\\\\\x27\\">'
              : '<span class=\\"people-face people-initial\\">' +
                esc(
                  String(p.name || '?')
                    .slice(0, 1)
                    .toUpperCase(),
                ) +
                '</span>') +
            '<b>' +
            esc(p.name || 'Unnamed person') +
            '</b><small>' +
            esc((p.roles || []).slice(0, 2).join(' · ') || 'Film favorite') +
            '</small></button>'
          );
        })
        .join('') ||
        '<div class=empty style=\\"grid-column:1/-1\\"><h3>No film people saved yet</h3><p>Add a favorite actor, director, or other film creative.</p><button type=button class=\\"btn primary\\" data-add-person>＋ Add your first person</button></div>') +
      '</div>';
    var input = document.getElementById('peopleSearch');
    if (input)
      input.oninput = function () {
        window.peopleSearchQuery = this.value;
        showPeopleRoute();
      };
    main.querySelectorAll('[data-add-person]').forEach(function (b) {
      b.onclick = function () {
        window.editFilmPerson();
      };
    });
    main.querySelectorAll('[data-person-id]').forEach(function (b) {
      b.onclick = function () {
        window.showFilmPerson(b.dataset.personId);
      };
    });
    var sidebar = document.querySelector('#nav [data-people]');
    if (sidebar)
      sidebar.onclick = function () {
        page = 'people';
        toggleMobileMenu(false);
        showPeopleRoute();
      };
    var mobile = document.getElementById('mobileNav');
    if (mobile) {
      mobile.value = 'people';
      mobile.onchange = function () {
        page = this.value;
        toggleMobileMenu(false);
        render();
      };
    }
  }
  render = function () {
    if (page === 'people') {
      showPeopleRoute();
      return;
    }
    oldRender();
  };
  go = function (p) {
    page = p;
    toggleMobileMenu(false);
    render();
  };
  window.renderFilmPeople = showPeopleRoute;
})();
