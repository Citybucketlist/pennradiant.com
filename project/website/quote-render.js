/* ============================================================================
   PENN RADIANT — Quote renderer
   renderQuote(q) → HTML for one quotation, in the approved layout (quote.css).
   Amounts, totals, "valid until" and labels are calculated here, never typed.
   Used by quote-builder.html.
   ============================================================================ */
(function () {
  const NB = String.fromCharCode(160);             // non-breaking space
  const A = window.QUOTE_ASSETS || '../assets/';   // site asset folder, relative to the page
  const BRAND_LOGOS = {
    'Space-Ray': 'brands/space-ray.png',
    'Heat Wagon': 'brands/heat-wagon.png',
    'Sure Flame': 'brands/sure-flame.png',
    'SunStar': 'brands/sunstar.png',
    'Aitken': 'brands/aitken.png'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Tie the last two words together so no line ends with one word alone.
  function nowidow(t) {
    const i = t.lastIndexOf(' ');
    if (i < 0) return t;
    if (t.slice(i + 1).includes(NB) || t.trim().split(/\s+/).length <= 2) return t;
    return t.slice(0, i) + NB + t.slice(i + 1);
  }

  // Proper marks for what gets typed: 16'10" → 16′10″, 1/2" → ½″, 36" x 1/2" → 36″ × ½″
  function marks(t) {
    return String(t == null ? '' : t)
      .replace(/(^|[\s(])1\/2(?=["″\s]|$)/g, '$1½')
      .replace(/(^|[\s(])1\/4(?=["″\s]|$)/g, '$1¼')
      .replace(/(^|[\s(])3\/4(?=["″\s]|$)/g, '$1¾')
      .replace(/([\d½¼¾])'/g, '$1′')
      .replace(/([\d½¼¾′])"/g, '$1″')
      .replace(/([″′])\s*x\s*(?=[\d½¼¾])/g, '$1 × ');
  }

  // Print typesetting: separators stay at line end, numbers stay with units,
  // "5 yr tube" stays one phrase, hyphenated words never split, no single-word last lines.
  const RE_SEP = /\s+([·—|])\s+/g;
  const RE_UNIT = /(\d) (yr|ft|lb|amps|Hz|Btu\/h|weeks|days|business)\b/g;
  const RE_YR = new RegExp('(\\d' + NB + 'yr) (\\w+)', 'g');
  const RE_HYPHEN = new RegExp('([^\\s' + NB + ']*\\w-\\w[^\\s' + NB + ']*)', 'g');
  function typeset(text) {
    let t = marks(text).trim();
    if (!t) return '';
    t = t.replace(RE_SEP, NB + '$1 ');
    t = t.replace(RE_UNIT, '$1' + NB + '$2');
    t = t.replace(RE_YR, '$1' + NB + '$2');
    t = nowidow(t);
    return esc(t).replace(RE_HYPHEN, '<span class="nb">$1</span>');
  }

  function money(v) {
    return Number(v || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  }
  function num(v) {
    const n = parseFloat(String(v == null ? '' : v).replace(/[$,\s]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function parseDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
  }
  function fmtDate(d) {
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  }
  function isoDate(d) {
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  // Heater photo families come from the site's catalog data (see quote-library.js).
  function heaterInfo(key) {
    return (window.QUOTE_FAMILIES || []).find(h => h.key === key) || null;
  }

  /* ---------------- Sales tax ----------------
     Penn Radiant collects Pennsylvania sales tax only. Since Oct 1, 2026 the local part is
     charged by where the customer receives the goods (Act 21 of 2026):
       Allegheny County 7% · Philadelphia 8% · rest of PA 6% · delivered out of state: none.
     Customer pickup at the Perry Highway warehouse (15237) counts as Allegheny County.
     Delivery charges on taxable goods are taxable (61 Pa. Code § 54.1).
     ZIP → county below is a best guess; a few border ZIPs straddle counties, so the
     builder lets Mike override the area. Rates should be confirmed with PRP's accountant. */
  const ALLEGHENY_ZIPS = new Set(('15006 15007 15014 15015 15017 15018 15020 15024 15025 15026 15028 15030 15031 15032 15034 15035 ' +
    '15037 15044 15045 15046 15047 15049 15051 15056 15064 15065 15071 15075 15076 15082 15084 15086 15088 15090 15091 15095 15096 ' +
    '15101 15102 15104 15106 15108 15110 15112 15116 15120 15122 15123 15126 15127 15129 15131 15132 15133 15134 15135 15136 15137 ' +
    '15139 15140 15142 15143 15144 15145 15146 15147 15148 15201 15202 15203 15204 15205 15206 15207 15208 15209 15210 15211 15212 ' +
    '15213 15214 15215 15216 15217 15218 15219 15220 15221 15222 15223 15224 15225 15226 15227 15228 15229 15230 15231 15232 15233 ' +
    '15234 15235 15236 15237 15238 15239 15240 15241 15242 15243 15244 15250 15251 15252 15253 15254 15255 15257 15258 15259 15260 ' +
    '15261 15262 15264 15265 15267 15268 15270 15272 15274 15275 15276 15277 15278 15279 15281 15282 15283 15286 15289 15290 15295').split(' '));
  const TAX_AREAS = {
    alleg: { rate: 0.07, name: 'Allegheny County, PA', short: 'PA sales tax · 7%' },
    phila: { rate: 0.08, name: 'Philadelphia, PA', short: 'PA sales tax · 8%' },
    pa:    { rate: 0.06, name: 'Pennsylvania', short: 'PA sales tax · 6%' },
    out:   { rate: 0, name: 'out of state', short: 'Sales tax' }
  };
  function zipIn(t) { const m = /\b(\d{5})(?:-\d{4})?\b/.exec(t || ''); return m ? m[1] : ''; }
  function stateIn(t) { const m = /\b([A-Z]{2})\.?\s+\d{5}\b/.exec(t || '') || /,\s*([A-Z]{2})\s*$/.exec((t || '').trim()); return m ? m[1] : ''; }
  function areaForZip(zip) {
    if (!/^\d{5}$/.test(zip)) return '';
    const p3 = +zip.slice(0, 3);
    if (p3 < 150 || p3 > 196) return 'out';
    if (ALLEGHENY_ZIPS.has(zip)) return 'alleg';
    if (zip.startsWith('191')) return 'phila';
    return 'pa';
  }
  // Where the order is going and what tax applies there.
  function taxInfo(q) {
    const t = q.tax || {};
    const mode = t.mode || 'auto';
    if (mode === 'off') return { mode: 'off' };
    if (mode === 'exempt') return { mode: 'exempt', rate: 0 };
    const ship = q.second && q.second.label === 'Ship to' && (q.second.name || '').trim() ? q.second : null;
    const srcs = ship ? [ship.line2, ship.line1] : [q.customer && q.customer.line2, q.customer && q.customer.line1];
    const found = { zip: '', state: '' };
    srcs.forEach(l => { if (!found.zip) found.zip = zipIn(l); if (!found.state) found.state = stateIn(l); });
    const zip = (t.zip || '').trim() || found.zip;
    let area = t.area && t.area !== 'auto' ? t.area : areaForZip(zip);
    if (!area && found.state) area = found.state === 'PA' ? 'pa' : 'out';
    if (!area) return { mode: 'unknown', zip, state: found.state };
    if (area === 'custom') {
      const r = Math.max(0, num(t.rate)) / 100;
      const lbl = (t.label || '').trim() || ((found.state && found.state !== 'PA' ? found.state + ' ' : '') + 'Sales tax');
      return { mode: 'auto', area, rate: r, name: 'rate entered by hand', short: lbl + ' · ' + (Math.round(r * 10000) / 100) + '%', taxName: lbl, zip, state: found.state, detectedZip: found.zip };
    }
    const a = TAX_AREAS[area];
    return { mode: 'auto', area, rate: a.rate, name: a.name, short: a.short, taxName: 'PA sales tax', zip, state: found.state, detectedZip: found.zip };
  }

  // Calculated figures for a quote.
  function compute(q) {
    let subtotal = 0;
    (q.groups || []).forEach(g => (g.items || []).forEach(it => {
      const price = String(it.unit_price == null ? '' : it.unit_price).trim();
      it._priced = price !== '';
      it._unit = num(price);
      it._amount = Math.round(num(it.qty) * it._unit * 100) / 100;
      if (it._priced) subtotal += it._amount;
    }));
    subtotal = Math.round(subtotal * 100) / 100;
    const d = parseDate(q.date);
    const valid = new Date(d); valid.setDate(valid.getDate() + (parseInt(q.valid_days, 10) || 30));
    const tax = taxInfo(q);
    const charges = tax.mode === 'auto' || tax.mode === 'exempt';
    const round2 = v => Math.round(v * 100) / 100;
    const opts = (q.options || []).filter(o => (o.label || '').trim()).map(o => {
      const add = num(o.add), base = round2(subtotal + add);
      let rate = 0, short = '';
      let taxName = '';
      if (tax.mode === 'auto') {
        if (o.pickup) { rate = TAX_AREAS.alleg.rate; short = TAX_AREAS.alleg.short; taxName = 'PA sales tax'; }
        else { rate = tax.rate; short = tax.short; taxName = tax.taxName; }
      }
      const taxAmt = round2(base * rate);
      return { label: o.label, add, pickup: !!o.pickup, base, rate, short, taxName, tax: taxAmt, total: round2(base + taxAmt) };
    });
    const taxAmt = tax.mode === 'auto' ? round2(subtotal * tax.rate) : 0;
    return { subtotal, dateFmt: fmtDate(d), validFmt: fmtDate(valid), tax, charges, taxAmt,
      total: round2(subtotal + taxAmt), opts, grandTotal: opts.length ? opts[0].total : round2(subtotal + taxAmt) };
  }

  // Phone numbers in Penn Radiant style: 4129772408 / (412) 977-2408 → 412.977.2408
  function phone(p) {
    const d = String(p || '').replace(/\D/g, '');
    const t = d.length === 11 && d[0] === '1' ? d.slice(1) : d;
    return t.length === 10 ? t.slice(0, 3) + '.' + t.slice(3, 6) + '.' + t.slice(6) : String(p || '').trim();
  }

  function card(c) {
    if (!c || !(c.name || '').trim()) return '';
    const lines = [c.line1, c.line2].filter(l => (l || '').trim());
    const reach = [];
    if ((c.phone || '').trim()) reach.push('<b>P</b>&nbsp; ' + esc(phone(c.phone)));
    if ((c.email || '').trim()) reach.push(esc(c.email));
    return '<div class="card">' +
      '<div class="label">' + esc(c.label) + '</div>' +
      '<div class="name">' + typeset(c.name) + '</div>' +
      ((c.attn || '').trim() ? '<div class="attn">Attn: ' + esc(c.attn) + '</div>' : '') +
      lines.map(l => '<div class="line">' + typeset(l) + '</div>').join('') +
      (reach.length ? '<div class="reach">' + reach.join('&ensp;·&ensp;') + '</div>' : '') +
      '</div>';
  }

  function heaterRow(it) {
    const h = heaterInfo(it.family);
    const brand = h ? h.brand : '';
    const logo = BRAND_LOGOS[brand] ? A + BRAND_LOGOS[brand] : '';
    const photo = h && h.img ? A + h.img : '';
    const specs = String(it.specs || '').split('\n').map(s => s.trim()).filter(Boolean);
    const model = (it.model || '').trim();
    const shown = brand && model && !model.toLowerCase().startsWith(brand.toLowerCase()) ? brand + ' ' + model : model;
    return '<tr class="heater">' +
      '<td class="qty">' + esc(it.qty) + '</td>' +
      '<td><div class="hz"><div>' +
        ((logo || it.made_in_usa) ? '<div class="brandrow">' +
          (logo ? '<img class="brand" src="' + logo + '" alt="' + esc(brand) + '">' : '') +
          (it.made_in_usa ? '<span class="usa"><img src="' + A + 'logos/usa-flag.png" alt="">Made in USA</span>' : '') +
        '</div>' : '') +
        '<div class="model">' + esc(marks(shown)) + '</div>' +
        ((it.subtitle || '').trim() ? '<div class="sub">' + typeset(it.subtitle) + '</div>' : '') +
      '</div>' +
      (photo ? '<img class="photo" src="' + photo + '" alt="">' : '<div></div>') +
      (specs.length ? '<ul class="specs">' + specs.map(s => '<li>' + typeset(s) + '</li>').join('') + '</ul>' : '') +
      '</div></td>' +
      '<td class="num">' + (it._priced ? money(it._unit) : '') + '</td>' +
      '<td class="num">' + (it._priced ? money(it._amount) : '<span class="incl">Included</span>') + '</td>' +
      '</tr>';
  }

  function partRow(it) {
    const L = window.QUOTE_LIBRARY;
    // Photos show on priced parts by default; "Included" lines (install kits) only when ticked
    const show = it.photo === true || (it.photo == null && it._priced);
    const img = show && L && L.partPhoto ? L.partPhoto(it.part_no) : '';
    const text = ((it.part_no || '').trim() ? '<span class="pn">#' + esc(it.part_no.trim()) + '</span>' : '') + typeset(it.desc);
    return '<tr class="part' + (img ? ' has-photo' : '') + '">' +
      '<td class="qty">' + esc(it.qty) + '</td>' +
      '<td>' + (img ? '<div class="pz"><div>' + text + '</div><img class="pphoto" src="' + A + img + '" alt=""></div>' : text) + '</td>' +
      '<td class="num">' + (it._priced ? money(it._unit) : '') + '</td>' +
      '<td class="num">' + (it._priced ? money(it._amount) : '<span class="incl">Included</span>') + '</td>' +
      '</tr>';
  }

  function header(q) {
    if (q.header === 'site') {
      return '<header class="masthead"><div class="top">' +
        '<div class="lockup"><img class="logo" src="' + A + 'logos/pennradiant-red.png" alt="PennRadiant.com"><img class="flag" src="' + A + 'logos/usa-flag.png" alt=""></div>' +
        '<div class="contact"><div class="web">pennradiant.com</div><div>8105 Perry Highway, Pittsburgh, PA 15237</div>' +
        '<div>412.635.2503 <span class="dim">·</span> Toll-free 1.800.438.2503 <span class="dim">· Fax 412.635.8016</span></div></div>' +
        '</div><div class="bar">Industrial Infrared Heating &amp; Cooling Solutions</div></header>';
    }
    return '<img class="banner" src="' + A + 'quote/prp-quotation-banner.jpg" alt="PennRadiant — Quotation">' +
      '<div class="banner-sub">8105 Perry Highway, Pittsburgh, PA 15237<span class="sep">|</span>412.635.2503</div>';
  }

  function renderQuote(q) {
    const c = compute(q);
    const rep = q.repInfo || { name: '', email: '' };
    const freight = (q.freight || '').trim();
    const opts = (q.options || []).filter(o => (o.label || '').trim());

    let rows = '';
    (q.groups || []).forEach(g => {
      if ((g.title || '').trim()) rows += '<tr class="group"><td colspan="4"><div class="g">' + esc(g.title) + '</div></td></tr>';
      const L = window.QUOTE_LIBRARY;
      if (L && L.KIT && L.KIT.photo && L.isKitSection(g.title) && g.kit_photo !== false)
        rows += '<tr class="kitphoto"><td></td><td colspan="3"><img src="' + A + L.KIT.photo + '" alt="Installation kit"></td></tr>';
      (g.items || []).forEach(it => { rows += it.type === 'heater' ? heaterRow(it) : partRow(it); });
    });

    let totals = '';
    const tax = c.tax;
    const pct = r => (Math.round(r * 10000) / 100) + '%';
    if (opts.length || c.taxAmt) totals += '<div class="row"><span>Equipment subtotal</span><span>' + money(c.subtotal) + '</span></div>';
    // With tax and no options, the total box already says "With freight & tax", so skip a plain "Freight: Included" row
    const freightInTotal = !opts.length && c.taxAmt && /^included$/i.test(freight);
    if (freight && !freightInTotal) totals += '<div class="row"><span>Freight</span><span>' + esc(marks(freight)) + '</span></div>';
    if (!c.charges) {
      totals += '<div class="row"><span>Sales tax &amp; installation</span><span>Not included</span></div>';
    } else if (tax.mode === 'exempt') {
      totals += '<div class="row"><span>Sales tax</span><span>Exempt</span></div>';
    } else if (!opts.length) {
      totals += tax.rate
        ? '<div class="row"><span>' + tax.short + '</span><span>' + money(c.taxAmt) + '</span></div>'
        : '<div class="row"><span>Sales tax</span><span>Not charged — ships out of PA</span></div>';
    }
    if (opts.length) {
      c.opts.forEach((o, i) => {
        const eyebrow = i === 0 ? 'Total' : (o.add ? 'Or, add ' + money(o.add) : 'Or');
        const tx = tax.mode === 'auto' ? '<span class="tx">' + (o.rate ? 'incl. ' + pct(o.rate) + ' ' + esc(o.taxName) + ' · ' + money(o.tax) : 'Sales tax not charged') + '</span>' : '';
        totals += '<div class="grand' + (i ? ' alt' : '') + '"><div class="lbl">' + eyebrow + '<b>' + esc(o.label) + '</b>' + tx + '</div>' +
          '<div class="amt">' + money(o.total) + '</div></div>';
      });
    } else {
      const inclFreight = /included/i.test(freight);
      const lbl = c.taxAmt ? (inclFreight ? 'With freight & tax' : 'Equipment & tax') : (inclFreight ? 'Equipment with freight' : 'Equipment total');
      totals += '<div class="grand"><div class="lbl">Total<b>' + lbl + '</b></div><div class="amt">' + money(c.total) + '</div></div>';
    }
    const fine = c.charges && tax.area === 'custom'
      ? 'Prices do not include installation. Sales tax is figured for the delivery address&nbsp;shown.'
      : c.charges
      ? 'Prices do not include installation. Pennsylvania sales tax applies to orders delivered or picked up in&nbsp;Pennsylvania.'
      : 'Prices do not include installation or sales tax. Pennsylvania sales tax is collected where&nbsp;applicable.';

    return '<div class="q hdr-' + (q.header === 'site' ? 'site' : 'art') + '"><div class="sheet">' +
      header(q) +
      '<section class="title-row"><div>' +
        '<div class="eyebrow">' + (q.header === 'site' ? 'Quotation' : ((q.project || '').trim() ? 'Project' : 'Quote for')) + '</div>' +
        '<h1>' + typeset((q.project || '').trim() || (q.customer && (q.customer.name || '').trim()) || 'Quotation') + '</h1></div>' +
        '<dl class="meta">' +
          '<dt>Quote no.</dt><dd class="qn">' + esc(q.quote_no) + '</dd>' +
          '<dt>Date</dt><dd>' + c.dateFmt + '</dd>' +
          '<dt>Sales rep</dt><dd>' + esc(rep.name) + '</dd>' +
          '<dt>Valid until</dt><dd>' + c.validFmt + '</dd>' +
        '</dl></section>' +
      '<section class="cards">' + card(Object.assign({}, q.customer, { label: 'Prepared for' })) + card(q.second) + '</section>' +
      '<table class="items"><colgroup><col class="qty"><col class="desc"><col class="unit"><col class="amt"></colgroup>' +
        '<thead><tr><th>Qty</th><th>Item &amp; description</th><th class="num">Unit price</th><th class="num">Amount</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table>' +
      '<section class="summary"><div>' +
        '<dl class="terms">' +
          ((q.lead_time || '').trim() ? '<dt>Lead time</dt><dd>' + typeset(q.lead_time) + '</dd>' : '') +
          ((q.shipping || '').trim() ? '<dt>Shipping</dt><dd>' + typeset(q.shipping) + '</dd>' : '') +
          '<dt>Payment</dt><dd>Visa · Mastercard · American Express · Discover</dd>' +
        '</dl>' +
        '<p class="fine">' + fine + '</p>' +
      '</div><div class="totals">' + totals + '</div></section>' +
      '<section class="bottom"><div class="cta">' +
        '<span><b>Ready to order?</b>&ensp;Call <b>1.800.438.2503</b> or email <b>' + esc(rep.email) + '</b></span>' +
        '<span class="ref">Ref. ' + esc(q.quote_no) + '</span>' +
      '</div></section>' +
      '</div></div>';
  }

  window.QuoteRender = { renderQuote, compute, taxInfo, phone, areaForZip, TAX_AREAS, money, num, typeset, marks, esc, parseDate, isoDate, fmtDate, heaterInfo };
})();
