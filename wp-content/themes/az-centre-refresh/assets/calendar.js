/* Compliance calendar: works out general statutory deadlines for a Singapore company from its type and
   financial year end month. Everything runs in the browser. The only inputs are three fixed-choice
   selects and three checkboxes, and every result is built with textContent, never innerHTML. Year ends
   from two calendar years ago to next year can be chosen, and each date is marked as upcoming, due or
   passed against today's date in Singapore.

   IRAS and ACRA count months differently, so there are two date functions:
   - IRAS (ECI, GST) runs to the end of the month. IRAS lists ECI for a September year end as 31 December.
   - ACRA (AGM, annual return) runs to the same date in the later month, or the last day of that month if
     it is shorter. ACRA's examples: 30 June 2025 gives 30 December 2025 and 30 January 2026, or
     28 February 2026 where the limit is 8 months. See "Examples of AGM and AR deadlines" at
     https://www.acra.gov.sg/register/business/registering-different-business-structures/local-company/choosing-a-companys-financial-year-end/
   Neither function moves a date that falls on a weekend or public holiday. */
(function () {
  var form = document.getElementById('azk-cal-form');
  var out = document.getElementById('azk-cal-results');
  if (!form || !out) return;
  var monthSel = form.elements['azk-month'];
  var yearSel = form.elements['azk-year'];
  var typeSel = form.elements['azk-type'];
  if (!monthSel || !yearSel || !typeSel) return;

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var SRC = {
    eci: { label: 'IRAS: ECI filing', url: 'https://www.iras.gov.sg/taxes/corporate-income-tax/estimated-chargeable-income-%28eci%29-filing' },
    cit: { label: 'IRAS: Form C-S / C-S (Lite) / C', url: 'https://www.iras.gov.sg/taxes/corporate-income-tax/form-c-s-form-c-s-%28lite%29-form-c-filing' },
    agm: { label: 'ACRA: AGM due dates', url: 'https://www.acra.gov.sg/manage/companies/legal-requirements-common-offences/holding-annual-general-meetings/due-dates-requirements/' },
    ar: { label: 'ACRA: annual return deadlines', url: 'https://www.acra.gov.sg/manage/companies/legal-requirements-common-offences/filing-annual-returns-companies/deadline-requirements/' },
    gst: { label: 'IRAS: GST filing due dates', url: 'https://www.iras.gov.sg/taxes/goods-services-tax-%28gst%29/filing-gst/due-dates-and-requests-for-extension' },
    cpf: { label: 'CPF Board: CPF due date', url: 'https://www.cpf.gov.sg/service/article/when-is-the-due-date-for-cpf-contributions' }
  };

  function lastDay(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); } // m is 1 to 12
  function endOfMonthPlus(y, m, add) {
    var idx = (m - 1) + add;
    var y2 = y + Math.floor(idx / 12);
    var m2 = (idx % 12) + 1;
    return { y: y2, m: m2, d: lastDay(y2, m2) };
  }
  // dt is a full date. The day is kept, and only shortened if the later month does not have it.
  function sameDatePlus(dt, add) {
    var end = endOfMonthPlus(dt.y, dt.m, add);
    return { y: end.y, m: end.m, d: Math.min(dt.d, end.d) };
  }
  // Months allowed after the financial year end: Companies Act 1967, sections 175 and 197, and ACRA.
  var LIMITS = {
    nonlisted: { agm: 6, ar: 7, arBranch: 8 },
    listed: { agm: 4, ar: 5, arBranch: 6 }
  };
  function fmt(dt) { return dt.d + ' ' + MONTHS[dt.m - 1] + ' ' + dt.y; }
  function key(dt) { return dt.y * 10000 + dt.m * 100 + dt.d; }

  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function source(s) {
    var a = el('a', s.label);
    a.href = s.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    var sr = el('span', ' (opens in a new tab)', 'azr-sr');
    a.appendChild(sr);
    return a;
  }
  function row(dateText, title, detail, src, st) {
    var li = el('li', '', 'azk-cal-item');
    var when = el('div', '', 'azk-cal-when');
    when.appendChild(el('p', dateText, 'azk-cal-date'));
    if (st) when.appendChild(el('p', st.text, 'azk-cal-state ' + st.cls));
    li.appendChild(when);
    var body = el('div', '', 'azk-cal-body');
    body.appendChild(el('h3', title));
    body.appendChild(el('p', detail));
    if (src) {
      var p = el('p', '', 'azk-cal-src');
      p.appendChild(el('span', 'Source: '));
      p.appendChild(source(src));
      body.appendChild(p);
    }
    li.appendChild(body);
    return li;
  }

  // Today's date in Singapore. The year list and the status of each deadline are worked out from it,
  // so the calendar rolls forward by itself and never needs a hard-coded year.
  function sgNow() {
    var y, m, d;
    try {
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Singapore', year: 'numeric', month: 'numeric', day: 'numeric' })
        .formatToParts(new Date()).forEach(function (p) {
          if (p.type === 'year') y = parseInt(p.value, 10);
          if (p.type === 'month') m = parseInt(p.value, 10);
          if (p.type === 'day') d = parseInt(p.value, 10);
        });
    } catch (e) { /* fall through to the UTC+8 calculation */ }
    if (!(y > 2000 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) {
      var t = new Date(Date.now() + 8 * 3600 * 1000);
      y = t.getUTCFullYear();
      m = t.getUTCMonth() + 1;
      d = t.getUTCDate();
    }
    return { y: y, m: m, d: d };
  }

  // Year choices run from two years back to next year. A deadline can fall in the November after the
  // financial year ends, so earlier year ends still have dates that are due or overdue.
  var YEARS_BACK = 2;
  var YEARS_AHEAD = 1;
  function ensureYears(now) {
    var want = [];
    for (var y = now.y - YEARS_BACK; y <= now.y + YEARS_AHEAD; y++) want.push(y);
    var have = [];
    for (var i = 0; i < yearSel.options.length; i++) have.push(parseInt(yearSel.options[i].value, 10));
    if (have.join() === want.join()) return;
    var keep = parseInt(yearSel.value, 10);
    yearSel.replaceChildren();
    want.forEach(function (y) {
      var o = document.createElement('option');
      o.value = String(y);
      o.textContent = String(y);
      yearSel.appendChild(o);
    });
    yearSel.value = String(want.indexOf(keep) !== -1 ? keep : now.y);
  }

  function readInputs(now) {
    var m = parseInt(monthSel.value, 10);
    var y = parseInt(yearSel.value, 10);
    if (!(m >= 1 && m <= 12)) return null;
    if (!(y >= now.y - YEARS_BACK && y <= now.y + YEARS_AHEAD)) return null;
    var type = typeSel.value === 'listed' ? 'listed' : 'nonlisted';
    return { m: m, y: y, type: type, branch: !!form.elements['azk-branch'].checked, gst: !!form.elements['azk-gst'].checked, staff: !!form.elements['azk-staff'].checked };
  }

  // Where a deadline stands today. The calendar cannot know what has been filed, so a passed date is
  // described as overdue only if it has not been done.
  function state(dt, now) {
    var days = Math.round((Date.UTC(dt.y, dt.m - 1, dt.d) - Date.UTC(now.y, now.m - 1, now.d)) / 86400000);
    if (days < 0) return { cls: 'is-passed', text: 'Date passed: overdue if not done' };
    if (days === 0) return { cls: 'is-due', text: 'Due today' };
    if (days <= 30) return { cls: 'is-due', text: 'Due in ' + days + (days === 1 ? ' day' : ' days') };
    return { cls: 'is-upcoming', text: 'Upcoming' };
  }

  function render(now) {
    out.replaceChildren();
    var v = readInputs(now);
    if (!v) {
      out.appendChild(el('p', 'Choose your financial year end month to see your deadlines.', 'azk-cal-empty'));
      return;
    }
    var fye = { y: v.y, m: v.m, d: lastDay(v.y, v.m) };
    var ya = v.y + 1;
    var listed = v.type === 'listed';
    var limit = LIMITS[v.type];
    var kind = listed ? 'listed company' : 'non-listed company';

    out.appendChild(el('h2', 'Deadlines for the financial year ending ' + fmt(fye)));
    out.appendChild(el('p', 'This financial year falls in Year of Assessment (YA) ' + ya + '. Dates are for a ' + kind + (v.branch ? ' with a share capital and a branch register outside Singapore' : '') + ', shown in order.', 'azk-cal-sub'));
    out.appendChild(el('p', 'Status is as of ' + fmt(now) + ', Singapore time. This calendar cannot tell what you have already filed, so a date that has passed is overdue only if the step has not been done and no waiver, exemption or extension applies.', 'azk-cal-sub'));

    var items = [];
    var eci = endOfMonthPlus(v.y, v.m, 3);
    items.push({ k: key(eci), li: row(fmt(eci), 'File ECI with IRAS, unless waived',
      'Due within 3 months after the financial year end. A company does not need to file if its annual revenue for the year is S$5 million or less and its ECI is nil.', SRC.eci, state(eci, now)) });
    var agm = sameDatePlus(fye, limit.agm);
    items.push({ k: key(agm), li: row(fmt(agm), listed ? 'Hold the AGM' : 'Hold the AGM, or use an exemption',
      listed
        ? 'Listed companies must hold the AGM within 4 months after the financial year end. The exemptions for private companies do not apply.'
        : 'Non-listed companies must hold the AGM within 6 months after the financial year end. A private company need not hold one if it sends the financial statements to all members within 5 months after the year end, or if all members agree to dispense with it.', SRC.agm, state(agm, now)) });
    var arMonths = v.branch ? limit.arBranch : limit.ar;
    var ar = sameDatePlus(fye, arMonths);
    items.push({ k: key(ar), li: row(fmt(ar), 'File the annual return with ACRA',
      (listed ? 'Listed' : 'Non-listed') + ' companies' + (v.branch ? ' with a share capital and a branch register outside Singapore' : '') + ' file within ' + arMonths + ' months after the financial year end, and declare their AGM details' + (listed ? '' : ' (or exemption)') + ' when filing. Even dormant companies must file. Late filing can incur ACRA penalties.', SRC.ar, state(ar, now)) });
    var cit = { y: ya, m: 11, d: 30 };
    items.push({ k: key(cit), li: row(fmt(cit), 'File Form C-S, Form C-S (Lite) or Form C for YA ' + ya,
      'Due by 30 November each year, even if the company had no income or made a loss, unless IRAS has granted a waiver. Form C-S is for companies with annual revenue of S$5 million or less that meet IRAS\u2019s other conditions. Form C-S (Lite) is for qualifying companies with annual revenue of S$200,000 or less.', SRC.cit, state(cit, now)) });

    items.sort(function (a, b) { return a.k - b.k; });
    var list = el('ol', '', 'azk-cal-list');
    items.forEach(function (it) { list.appendChild(it.li); });
    out.appendChild(list);

    if (v.gst || v.staff) {
      out.appendChild(el('h2', 'Recurring deadlines', 'azk-cal-h2'));
      var rec = el('ol', '', 'azk-cal-list');
      if (v.gst) {
        var gstEnd = { y: v.y, m: v.m, d: lastDay(v.y, v.m) };
        var gstDue = endOfMonthPlus(v.y, v.m, 1);
        rec.appendChild(row('Every GST period',
          'File the GST return and pay, one month after each accounting period ends',
          'Your return and payment are due 1 month after the end of each accounting period. For example, if an accounting period ends on ' + fmt(gstEnd) + ', the due date is ' + fmt(gstDue) + '. IRAS assigns your GST accounting periods, and they may differ from your financial year end, so check yours in myTax Portal. A nil return must still be filed. A late submission penalty of S$200 applies, plus S$200 for each further completed month the return is outstanding, up to S$10,000 per return.', SRC.gst));
      }
      if (v.staff) {
        var cpfDue = { y: v.y, m: v.m, d: lastDay(v.y, v.m) };
        var next = endOfMonthPlus(v.y, v.m, 1);
        rec.appendChild(row('Every month',
          'Pay CPF contributions by the last day of the month',
          'CPF contributions for Singapore Citizen and Permanent Resident employees earning more than S$50 a month are due on the last day of each calendar month. For example, contributions for ' + MONTHS[v.m - 1] + ' ' + v.y + ' are due on ' + fmt(cpfDue) + '. CPF Board takes enforcement action if payment is not made by the 14th of the following month (here, 14 ' + MONTHS[next.m - 1] + ' ' + next.y + '), or the next working day if the 14th is a weekend or public holiday. Late payment interest of 1.5% per month applies from the first day after the due date, with a minimum of S$5.', SRC.cpf));
      }
      out.appendChild(rec);
    }
  }

  var statusEl = document.getElementById('azk-cal-status');
  function setStatus(text) { if (statusEl) statusEl.textContent = text; }

  // explicit is true when the "Show my deadlines" button was used. It then also moves focus to the month
  // select if the month is missing, and scrolls to the results.
  function refresh(e, explicit) {
    var now = sgNow();
    ensureYears(now);
    render(now);

    var v = readInputs(now);
    if (v) {
      monthSel.removeAttribute('aria-invalid');
      setStatus('Showing deadlines for FYE ' + MONTHS[v.m - 1] + ' ' + v.y + '.');
      if (explicit) {
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        out.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
    } else if (explicit || e) {
      monthSel.setAttribute('aria-invalid', 'true');
      setStatus('Please choose your financial year end month first.');
      if (explicit) monthSel.focus();
    } else {
      setStatus('');
    }
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); refresh(null, true); });
  form.addEventListener('change', function (e) { refresh(e, false); });
  refresh(null, false);
})();
