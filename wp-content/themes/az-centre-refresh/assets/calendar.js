/* Compliance calendar: works out general statutory deadlines for a non-listed private company from the
   chosen financial year end month. Everything runs in the browser. The only inputs are two fixed-choice
   selects and two checkboxes, and every result is built with textContent, never innerHTML. */
(function () {
  var form = document.getElementById('azk-cal-form');
  var out = document.getElementById('azk-cal-results');
  if (!form || !out) return;

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var YEARS = [2026, 2027];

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
  function row(dateText, title, detail, src) {
    var li = el('li', '', 'azk-cal-item');
    li.appendChild(el('p', dateText, 'azk-cal-date'));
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

  function readInputs() {
    var m = parseInt(form.elements['azk-month'].value, 10);
    var y = parseInt(form.elements['azk-year'].value, 10);
    if (!(m >= 1 && m <= 12) || YEARS.indexOf(y) === -1) return null;
    return { m: m, y: y, gst: !!form.elements['azk-gst'].checked, staff: !!form.elements['azk-staff'].checked };
  }

  function render() {
    out.replaceChildren();
    var v = readInputs();
    if (!v) {
      out.appendChild(el('p', 'Choose your financial year end month to see your deadlines.', 'azk-cal-empty'));
      return;
    }
    var fye = { y: v.y, m: v.m, d: lastDay(v.y, v.m) };
    var ya = v.y + 1;

    out.appendChild(el('h2', 'Deadlines for the financial year ending ' + fmt(fye)));
    out.appendChild(el('p', 'This financial year falls in Year of Assessment (YA) ' + ya + '. Dates are shown in order.', 'azk-cal-sub'));

    var items = [];
    var eci = endOfMonthPlus(v.y, v.m, 3);
    items.push({ k: key(eci), li: row(fmt(eci), 'File ECI with IRAS, unless waived',
      'Due within 3 months after the financial year end. A company does not need to file if its annual revenue for the year is S$5 million or less and its ECI is nil.', SRC.eci) });
    var agm = endOfMonthPlus(v.y, v.m, 6);
    items.push({ k: key(agm), li: row(fmt(agm), 'Hold the AGM, or use an exemption',
      'Non-listed companies must hold the AGM within 6 months after the financial year end. A private company need not hold one if it sends the financial statements to all members within 5 months after the year end, or if all members agree to dispense with it.', SRC.agm) });
    var ar = endOfMonthPlus(v.y, v.m, 7);
    items.push({ k: key(ar), li: row(fmt(ar), 'File the annual return with ACRA',
      'Non-listed companies file within 7 months after the financial year end, and declare their AGM details (or exemption) when filing. Even dormant companies must file. Late filing can incur ACRA penalties.', SRC.ar) });
    var cit = { y: ya, m: 11, d: 30 };
    items.push({ k: key(cit), li: row(fmt(cit), 'File Form C-S, Form C-S (Lite) or Form C for YA ' + ya,
      'Due by 30 November each year, even if the company had no income or made a loss, unless IRAS has granted a waiver. Form C-S is for companies with annual revenue of S$5 million or less that meet IRAS\u2019s other conditions. Form C-S (Lite) is for qualifying companies with annual revenue of S$200,000 or less.', SRC.cit) });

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
          'Your return and payment are due 1 month after the end of each accounting period. For example, if an accounting period ends on ' + fmt(gstEnd) + ', the due date is ' + fmt(gstDue) + '. Your accounting periods are set by IRAS, so check yours in myTax Portal. A nil return must still be filed. A late submission penalty of S$200 applies, plus S$200 for each further completed month the return is outstanding, up to S$10,000 per return.', SRC.gst));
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

  form.addEventListener('submit', function (e) { e.preventDefault(); render(); });
  form.addEventListener('change', render);
  render();
})();
