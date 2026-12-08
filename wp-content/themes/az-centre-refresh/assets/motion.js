/* Gentle one-off scroll reveal. Content is visible by default; nothing is hidden if this script does not run. */
(function () {
  var d = document;
  if (d.querySelector('.azc-home') || !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; /* the homepage has its own */
  var selector = '.azr-service-list > li, .azr-post-list > li, .azr-link-list > li, .azr-checklist > li, .azr-faq h2, .azr-faq-item, .azr-related, .azr-quote';
  if (!d.body.classList.contains('single') && !/^\/(privacy-policy|get-free-quote)\//.test(location.pathname)) {
    selector += ', .azr-content > h2, .azr-content > h3, .azr-content > p, .azr-content > ul, .azr-content > ol';
  }
  function show(el) {
    if (!el.classList.contains('azm-pre')) return;
    el.classList.add('azm-in');
    el.classList.remove('azm-pre');
    setTimeout(function () { el.classList.remove('azm-in'); el.style.removeProperty('--azm-delay'); }, 1000);
  }
  var observer = new IntersectionObserver(function (entries) {
    var n = 0;
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.style.setProperty('--azm-delay', Math.min(n++, 3) * 90 + 'ms');
      observer.unobserve(entry.target);
      show(entry.target);
    });
  });
  var hidden = [];
  d.querySelectorAll(selector).forEach(function (el) {
    if (el.closest('footer, form') || el.querySelector('form, iframe')) return;
    if (el.parentElement.closest('.azm-pre') || el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add('azm-pre');
    hidden.push(el);
    observer.observe(el);
  });
  d.addEventListener('focusin', function (e) { var el = e.target.closest && e.target.closest('.azm-pre'); if (el) show(el); });
  window.addEventListener('beforeprint', function () { hidden.forEach(show); });
})();
