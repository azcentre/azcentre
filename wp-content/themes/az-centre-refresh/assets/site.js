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

/* Floating WhatsApp and chat buttons. Below 1560px there is no empty margin wide enough for them, so they
   step aside while the visitor scrolls down to read and come back on any scroll up. On the quote page they
   also start hidden, and stay hidden while a form field is in use, if the form or the contact box is
   underneath them. That page has its own WhatsApp, phone and email links. */
(function () {
  var root = document.documentElement;
  var button = document.querySelector('.azm-wa-float');
  var quote = document.querySelector('[data-azr-quote]');
  var panel = quote && (quote.closest('.azr-quote-page') || quote);
  var last = Math.max(0, window.scrollY);
  var scrolled = false;

  function narrow() { return window.innerWidth < 1560; }
  function away(on) { root.classList.toggle('azw-away', on); }
  function overPanel() {
    if (!panel || !button || !narrow()) return false;
    var r = panel.getBoundingClientRect();
    return r.right > button.getBoundingClientRect().left && r.bottom > window.innerHeight - 170 && r.top < window.innerHeight - 12;
  }
  function usingForm() { return !!quote && quote.contains(document.activeElement); }

  window.addEventListener('scroll', function () {
    var y = Math.max(0, window.scrollY);
    var d = y - last;
    if (Math.abs(d) < 6) return;
    last = y;
    scrolled = true;
    away(narrow() && ((d > 0 && y > 80) || (usingForm() && overPanel())));
  }, { passive: true });
  window.addEventListener('resize', function () { if (!narrow()) away(false); });

  if (quote) {
    away(overPanel());
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (!scrolled) away(overPanel()); }).observe(panel);
    // The form is in its own frame, so a click into it shows up here as the window losing focus.
    window.addEventListener('blur', function () { setTimeout(function () { if (usingForm() && overPanel()) away(true); }, 0); });
  }
})();
