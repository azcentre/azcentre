/* Quote page helper: reads ?service=, tells the visitor what they chose, personalises the
   WhatsApp and email links, tries to select the service in the Jotform form, and shows a
   fallback message if the form has not appeared. Without JavaScript the page still shows
   the direct form link, WhatsApp, phone and email. */
(function () {
  var root = document.querySelector('[data-azr-quote]');
  if (!root) return;

  var services = {
    incorporation: { name: 'Company incorporation', option: 'company incorporation' },
    secretarial: { name: 'Corporate secretarial', option: 'corporate secretarial services' },
    tax: { name: 'Corporate tax', option: 'corporate tax services' },
    accounting: { name: 'Accounting and bookkeeping', option: 'accounting and administration' },
    payroll: { name: 'Payroll', option: 'payroll services' },
    other: { name: 'Other services', option: 'other' }
  };

  var key = '';
  try { key = (new URLSearchParams(window.location.search).get('service') || '').toLowerCase(); } catch (e) {}
  // Older links used Jotform's own parameter (q6_dropdown4=<option text>); map it to a service key.
  if (!Object.prototype.hasOwnProperty.call(services, key)) {
    try {
      var legacy = (new URLSearchParams(window.location.search).get('q6_dropdown4') || '').toLowerCase();
      Object.keys(services).forEach(function (k) { if (services[k].option === legacy) key = k; });
    } catch (e) {}
  }
  var chosen = Object.prototype.hasOwnProperty.call(services, key) ? services[key] : null;

  var note = root.querySelector('[data-azr-quote-service]');
  var status = root.querySelector('[data-azr-quote-status]');
  var selected = false;

  function setNote(extra) {
    if (!note || !chosen) return;
    note.textContent = 'You are enquiring about: ' + chosen.name + '.' + (extra ? ' ' + extra : '');
    note.hidden = false;
  }

  if (chosen) {
    setNote('');
    document.querySelectorAll('.azr-quote-aside a[href^="https://api.whatsapp.com/"]').forEach(function (a) {
      try {
        var u = new URL(a.href);
        u.searchParams.set('text', 'Hello AZ Centre Pte Ltd,\nI would like to request a quote for ' + chosen.name.toLowerCase() + '.');
        a.href = u.toString();
      } catch (e) {}
    });
    document.querySelectorAll('.azr-quote-aside a[href^="mailto:"]').forEach(function (a) {
      a.href = a.getAttribute('href').split('?')[0] + '?subject=' + encodeURIComponent('Quote request: ' + chosen.name);
    });
  }

  function trySelect() {
    if (!chosen || selected) return;
    var selects = root.querySelectorAll('select');
    for (var i = 0; i < selects.length; i++) {
      var opts = selects[i].options;
      for (var j = 0; j < opts.length; j++) {
        if (opts[j].text.replace(/\s+/g, ' ').trim().toLowerCase() === chosen.option) {
          selects[i].value = opts[j].value;
          selects[i].dispatchEvent(new Event('input', { bubbles: true }));
          selects[i].dispatchEvent(new Event('change', { bubbles: true }));
          selected = true;
          setNote('It is selected under "Service you need". Please check it before you submit.');
          return;
        }
      }
    }
  }

  var tries = 0;
  var timer = setInterval(function () {
    tries++;
    var loaded = !!root.querySelector('form, iframe');
    trySelect();
    if (loaded && status) status.hidden = true;
    if (selected || tries >= 24) {
      clearInterval(timer);
      if (!loaded && status) {
        status.hidden = false;
      }
      if (chosen && !selected && loaded) setNote('Please choose it under "Service you need" in the form.');
    }
  }, 500);
})();
