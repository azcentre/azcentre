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

/* Keyboard access for the chat launcher. Jotform draws it as a picture with a mouse click only, so it cannot
   be reached with the Tab key. This labels it as a button and passes Enter and Space on as a click. It adds
   nothing to Jotform's own code, and if Jotform renames the launcher the mouse click still works as before. */
(function () {
  var byKeyboard = false;

  function prepare(box) {
    var button = box.querySelector('.ai-agent-chat-avatar');
    if (!button) return;
    var open = box.classList.contains('opened');
    if (button.getAttribute('role') !== 'button') {
      button.setAttribute('role', 'button');
      button.setAttribute('aria-label', 'Chat with our AI assistant');
      button.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        if (e.repeat) return;
        byKeyboard = true;
        button.click();
      });
    }
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    button.tabIndex = open ? -1 : 0; // the open chat window covers the launcher
    if (!open && byKeyboard) { byKeyboard = false; button.focus(); }
  }

  // The chat loads after the page, so wait for it, then follow it as it opens and closes.
  function find() {
    var box = document.querySelector('.embedded-agent-container');
    if (!box) return false;
    var wasOpen = null;
    var launcher = null;
    function update() {
      var open = box.classList.contains('opened');
      var now = box.querySelector('.ai-agent-chat-avatar');
      if (open === wasOpen && now === launcher) return;
      wasOpen = open;
      launcher = now;
      prepare(box);
    }
    new MutationObserver(update).observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    update();
    return true;
  }
  if (!('MutationObserver' in window) || find()) return;
  var waiting = new MutationObserver(function () { if (find()) waiting.disconnect(); });
  waiting.observe(document.body, { childList: true, subtree: true });
})();
