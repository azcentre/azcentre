(function () {
  var header = document.querySelector('[data-azr-header]');
  if (!header) return;
  var toggle = header.querySelector('[data-azr-menu]');
  var dropdown = header.querySelector('[data-azr-dropdown]');

  function setMenu(open) {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.querySelector('.azr-menu-label').textContent = open ? 'Close' : 'Menu';
    document.documentElement.classList.toggle('azr-menu-open', open);
  }

  if (toggle) {
    toggle.addEventListener('click', function () { setMenu(!header.classList.contains('is-open')); });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (dropdown && dropdown.open) { dropdown.open = false; dropdown.querySelector('summary').focus(); }
    else if (header.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });

  document.addEventListener('click', function (e) {
    if (dropdown && dropdown.open && !dropdown.contains(e.target) && window.matchMedia('(min-width: 1081px)').matches) dropdown.open = false;
  });

  // Close the mobile menu after any menu link is used (on-page section, call, email or page change).
  header.querySelectorAll('.azr-nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  // Reset the mobile menu state if the window is widened to the desktop layout.
  var desktop = window.matchMedia('(min-width: 1081px)');
  var onWide = function (e) { if (e.matches) setMenu(false); };
  if (desktop.addEventListener) desktop.addEventListener('change', onWide); else if (desktop.addListener) desktop.addListener(onWide);

  // Hairline shadow once the page scrolls under the sticky header.
  var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
