/* ============================================================================
   PENN RADIANT — Quote Builder
   Form on the left, live quote on the right (quote-render.js + quote.css).
   "Download PDF" prints only the quote; choose "Save as PDF" in the print window.
   Work in progress is kept in this browser automatically; "Save" / "Open" move a
   quote in and out as a file.
   ============================================================================ */
(function () {
  const R = window.QuoteRender;
  const L = window.QUOTE_LIBRARY;
  const esc = R.esc;
  const DRAFT_KEY = 'prp-quote-builder-draft-v1';

  const FAMILIES = L.families();
  window.QUOTE_FAMILIES = FAMILIES;
  const PARTS = L.parts();
  const PART_BY_PN = new Map(PARTS.map(p => [p.pn, p]));
  // Private price list (loaded from Mike's file, kept in this browser only — never part of the site)
  let PL = L.getPriceList();
  function addPriceListParts() {
    if (!PL) return;
    PL.parts.forEach(x => {
      if (PART_BY_PN.has(x.pn)) return;
      const p = { pn: x.pn, nm: x.desc, src: 'Space-Ray list', img: L.partPhoto(x.pn), alt: [] };
      PARTS.push(p); PART_BY_PN.set(x.pn, p);
    });
  }
  addPriceListParts();
  const money0 = n => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  // "List $1,775  [Use]" under a line's unit price (a guide only — Mike sets the price)
  function listHint(gi, ii, it) {
    if (!PL) return '';
    const rows = it.type === 'heater' ? L.heaterListPrices(it.model, PL) : L.partListPrices(it.part_no, PL);
    if (!rows.length) return '';
    return '<span class="lp-k">List</span>' + rows.map(r => r.price == null
      ? '<span class="lp-none">' + (r.label ? esc(r.label) + ': ' : '') + 'no price on Space-Ray’s sheet</span>'
      : '<span class="lp-o">' + (r.label ? '<span class="lp-l">' + esc(r.label) + '</span>' : '') + money0(r.price) +
        '<button class="lp-use" data-act="use-list" data-g="' + gi + '" data-i="' + ii + '" data-v="' + r.price + '" title="Use this list price">Use</button></span>'
    ).join('') + rows.filter(r => r.note && r.price != null).slice(0, 1).map(r => '<span class="lp-note">' + esc(r.note) + '</span>').join('');
  }
  function refreshHint(itEl, gi, ii) {
    const box = itEl && itEl.querySelector('.lp'); if (box) box.innerHTML = listHint(gi, ii, itemAt(gi, ii));
  }
  const norm = s => String(s || '').toUpperCase().replace(/SPACE-?RAY/g, '').replace(/[^A-Z0-9]/g, '');
  const MODEL_BY_KEY = new Map(L.MODELS.map(m => [norm(m.model), m]));

  let Q = null;
  const $ = s => document.querySelector(s);

  /* ---------------- quote data ---------------- */
  function todayIso() { return R.isoDate(new Date()); }
  function autoNo(iso) { return 'PR-' + String(iso || '').replace(/-/g, '').slice(2) + '-01'; }
  function blankCustomer() { return { name: '', attn: '', line1: '', line2: '', phone: '', email: '' }; }
  function blankHeater(qty) { return { type: 'heater', qty: qty || 1, model: '', family: '', made_in_usa: true, unit_price: '', subtitle: '', specs: '' }; }
  function blankPart(qty) { return { type: 'part', qty: qty || 1, part_no: '', desc: '', unit_price: '' }; }
  function blank() {
    const d = todayIso();
    return { header: 'art', quote_no: autoNo(d), quote_no_auto: true, date: d, valid_days: 30, rep: L.REPS[0].id,
      project: '', customer: blankCustomer(), second: { label: 'Ship to', name: '', line1: '', line2: '' },
      groups: [{ title: '', items: [] }], freight: 'Included', lead_time: '', shipping: '', options: [],
      tax: { mode: 'auto', zip: '', area: 'auto', rate: '', label: '' } };
  }

  function libraryModel(model) { return MODEL_BY_KEY.get(norm(model)) || null; }

  // Fill in anything a loaded or typed quote leaves blank: dates, quote no., part descriptions, saved specs.
  function normalize(src) {
    const q = Object.assign(blank(), JSON.parse(JSON.stringify(src || {})));
    q.customer = Object.assign(blankCustomer(), q.customer || {});
    q.second = Object.assign({ label: 'Ship to', name: '', line1: '', line2: '' }, q.second || {});
    if (!q.date) q.date = todayIso();
    if (!q.quote_no) { q.quote_no = autoNo(q.date); q.quote_no_auto = true; }
    q.groups = (q.groups && q.groups.length ? q.groups : [{ title: '', items: [] }]).map(g => ({
      title: g.title || '',
      items: (g.items || []).map(it => {
        if (it.type === 'heater') {
          it = Object.assign(blankHeater(), it);
          const m = libraryModel(it.model);
          if (m && !String(it.specs).trim()) {
            it.specs = m.specs.join('\n');
            if (!it.subtitle) it.subtitle = m.subtitle;
            if (!it.family) it.family = m.family;
            if (it.made_in_usa == null) it.made_in_usa = m.made_in_usa;
          }
          if (!it.family) it.family = L.familyFor(it.model, FAMILIES);
          return it;
        }
        it = Object.assign(blankPart(), it);
        const p = PART_BY_PN.get(String(it.part_no).trim());
        if (p && !String(it.desc).trim()) it.desc = p.nm;
        return it;
      })
    }));
    q.options = (q.options || []).map(o => ({ label: o.label || '', add: o.add == null ? '' : String(o.add),
      pickup: o.pickup != null ? !!o.pickup : /pick ?up/i.test(o.label || '') }));
    q.tax = Object.assign({ mode: 'auto', zip: '', area: 'auto', rate: '', label: '' }, q.tax || {});
    return q;
  }

  function getPath(o, p) { return p.split('.').reduce((a, k) => (a == null ? a : a[k]), o); }
  function setPath(o, p, v) { const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[last] = v; }
  function itemAt(gi, ii) { return Q.groups[gi].items[ii]; }

  /* ---------------- form ---------------- */
  function field(label, path, opts) {
    opts = opts || {};
    const v = getPath(Q, path);
    const attrs = 'data-p="' + path + '"' + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : '') + (opts.list ? ' list="' + opts.list + '"' : '');
    let input;
    if (opts.area) input = '<textarea ' + attrs + ' rows="' + (opts.rows || 5) + '">' + esc(v) + '</textarea>';
    else input = '<input ' + attrs + ' type="' + (opts.type || 'text') + '"' + (opts.num ? ' class="num" inputmode="decimal"' : '') + ' value="' + esc(v) + '"' + (opts.ac ? ' data-ac="1" autocomplete="off"' : '') + '>';
    if (opts.ac) input = '<div class="ac' + (opts.wide ? ' wide' : '') + '">' + input + '<div class="ac-list"></div></div>';
    return '<label class="f"><span>' + label + '</span>' + input + (opts.hint ? '<div class="hint">' + opts.hint + '</div>' : '') + '</label>';
  }

  function familySelect(path, current) {
    const groups = {};
    FAMILIES.forEach(f => { (groups[f.group] = groups[f.group] || []).push(f); });
    let html = '<label class="f"><span>Photo &amp; brand</span><select data-p="' + path + '"><option value="">No photo</option>';
    Object.keys(groups).forEach(g => {
      html += '<optgroup label="' + esc(g) + '">' + groups[g].map(f => '<option value="' + esc(f.key) + '"' + (f.key === current ? ' selected' : '') + '>' + esc(f.name) + '</option>').join('') + '</optgroup>';
    });
    return html + '</select></label>';
  }

  function itemHtml(gi, ii, it, count) {
    const base = 'groups.' + gi + '.items.' + ii;
    const tools = '<button class="ib" data-act="up-item" data-g="' + gi + '" data-i="' + ii + '"' + (ii === 0 ? ' disabled' : '') + ' title="Move up">↑</button>' +
      '<button class="ib" data-act="down-item" data-g="' + gi + '" data-i="' + ii + '"' + (ii === count - 1 ? ' disabled' : '') + ' title="Move down">↓</button>' +
      '<button class="ib x" data-act="del-item" data-g="' + gi + '" data-i="' + ii + '" title="Remove">✕</button>';
    if (it.type === 'heater') {
      const m = libraryModel(it.model);
      const savedNote = m ? '<div class="note">Saved specs on file for ' + esc(m.model) + '<button class="ib kit" data-act="use-specs" data-g="' + gi + '" data-i="' + ii + '">Use saved specs</button></div>' : '';
      return '<div class="it heater"><div class="it-head"><span class="kind">Heater</span><span class="sp"></span>' +
        '<button class="ib kit" data-act="kit" data-g="' + gi + '" data-i="' + ii + '" title="Add chain kit, gas connector, valve, vent and thermostat">+ Install kit</button>' + tools + '</div>' +
        '<div class="row c-qty">' + field('Qty', base + '.qty', { num: true }) +
          field('Model', base + '.model', { ph: "e.g. LTU75-30'-N7", list: 'qb-models' }) +
          field('Unit price', base + '.unit_price', { num: true, ph: 'Included' }) + '</div>' +
        '<div class="lp">' + listHint(gi, ii, it) + '</div>' +
        '<div class="row">' + familySelect(base + '.family', it.family) + '</div>' +
        '<div class="row">' + field('Description line', base + '.subtitle', { ph: 'e.g. U-tube infrared tube heater · two-stage operation' }) + '</div>' +
        '<div class="row">' + field('Specs — one per line', base + '.specs', { area: true, rows: 6, ph: "75,000 Btu/h\n16'10\" overall assembled length · 138 lb" }) + '</div>' +
        '<label class="chk"><input type="checkbox" data-p="' + base + '.made_in_usa"' + (it.made_in_usa ? ' checked' : '') + '>Show “Made in USA” tag</label>' +
        savedNote + '</div>';
    }
    return '<div class="it"><div class="it-head"><span class="kind">Part</span><span class="sp"></span>' + tools + '</div>' +
      '<div class="row c-qty">' + field('Qty', base + '.qty', { num: true }) +
        field('Part #', base + '.part_no', { ac: true, ph: 'Type a part # or name' }) +
        field('Unit price', base + '.unit_price', { num: true, ph: 'Included' }) + '</div>' +
      '<div class="lp">' + listHint(gi, ii, it) + '</div>' +
      '<div class="row">' + field('Description', base + '.desc', { ph: 'Fills in from the part # — or type a name to search', ac: true, wide: true }) + '</div>' +
      (L.partPhoto(it.part_no) ? '<label class="chk photo-chk"><img src="' + (window.QUOTE_ASSETS || '../assets/') + L.partPhoto(it.part_no) + '" alt=""><input type="checkbox" data-p="' + base + '.photo"' + ((it.photo === true || (it.photo == null && String(it.unit_price == null ? '' : it.unit_price).trim() !== '')) ? ' checked' : '') + '>Show photo on quote</label>' : '') +
      '</div>';
  }

  const AREA_OPTS = [['auto', 'Pick from the ZIP'], ['alleg', 'Allegheny County, PA — 7%'], ['phila', 'Philadelphia, PA — 8%'], ['pa', 'Other PA county — 6%'], ['out', 'Out of state — not charged'], ['custom', 'Other state — enter rate']];
  function taxBody(ti) {
    const T = Q.tax;
    if (T.mode === 'exempt') return '<div class="hint">Shows “Sales tax: Exempt.” Keep the customer’s exemption certificate on file.</div>';
    if (T.mode === 'off') return '<div class="hint">Shows “Sales tax &amp; installation: Not included,” like the old quotes.</div>';
    let status;
    if (ti.mode === 'unknown') status = '<div class="note warn-note">Add a ZIP — in the Ship to box, the Prepared for address, or here — to figure the tax.</div>';
    else {
      const where = ti.area === 'out' ? 'out of state' + (ti.state && ti.state !== 'PA' ? ' (' + esc(ti.state) + ')' : '')
        : ti.area === 'custom' ? esc(ti.name) : esc(R.TAX_AREAS[ti.area].name);
      status = '<div class="note">' + (ti.zip ? 'Delivers to ' + esc(ti.zip) + ' → ' : '') + where + ' → ' +
        (ti.rate ? '<b>' + (Math.round(ti.rate * 10000) / 100) + '% ' + esc(ti.taxName) + '</b>' : '<b>not charged</b>') +
        (T.area === 'auto' || T.area === 'custom' ? '' : ' (set by hand)') + '</div>';
    }
    return '<div class="row c2">' + field('Delivery ZIP', 'tax.zip', { ph: ti.detectedZip || 'From the address' }) +
      '<label class="f"><span>Tax area</span><select data-p="tax.area">' +
      AREA_OPTS.map(a => '<option value="' + a[0] + '"' + (T.area === a[0] ? ' selected' : '') + '>' + a[1] + '</option>').join('') +
      '</select></label></div>' +
      (T.area === 'custom' ? '<div class="row c2">' + field('Tax label', 'tax.label', { ph: (ti.state && ti.state !== 'PA' ? ti.state + ' ' : 'OH ') + 'sales tax' }) +
        field('Rate %', 'tax.rate', { num: true, ph: 'e.g. 7.25' }) + '</div><div class="hint">Look up the combined rate for the delivery address on that state’s tax website.</div>' : '') +
      status +
      '<div class="hint">ZIP codes near county lines can cross two counties — change the area if needed. Pickup at the warehouse is taxed at 7%.</div>';
  }
  function refreshTax() { const el = document.getElementById('qb-taxbody'); if (el) { const a = document.activeElement; const p = a && a.dataset && a.dataset.p; const pos = a && 'selectionStart' in a ? a.selectionStart : null; el.innerHTML = taxBody(R.taxInfo(Q)); if (p && el.querySelector('[data-p="' + p + '"]')) { const n = el.querySelector('[data-p="' + p + '"]'); n.focus(); if (pos != null && n.setSelectionRange) try { n.setSelectionRange(pos, pos); } catch (e) {} } } }

  function renderForm() {
    const reps = L.REPS.map(r => '<option value="' + esc(r.id) + '"' + (r.id === Q.rep ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('');
    const secondTypes = ['Ship to', 'Delivery', 'Project', 'None'];
    const secLabel = Q.second.label || 'Ship to';
    let h = '';

    h += '<div class="fc"><h3>Quote</h3>' +
      '<div class="row c-meta">' + field('Quote no.', 'quote_no') + field('Date', 'date', { type: 'date' }) + field('Valid days', 'valid_days', { num: true }) + '</div>' +
      '<div class="row c2">' + field('Project', 'project', { ph: 'e.g. Warehouse expansion — Cranberry, PA', hint: 'The big title on the quote. Left blank, the customer’s name is used.' }) +
        '<label class="f"><span>Sales rep</span><select data-p="rep">' + reps + '</select></label></div></div>';

    h += '<div class="fc"><h3>Prepared for</h3>' +
      '<div class="row c2">' + field('Company or name', 'customer.name') + field('Attn', 'customer.attn', { ph: 'Contact name (optional)' }) + '</div>' +
      '<div class="row c2">' + field('Address', 'customer.line1') + field('City, State ZIP', 'customer.line2') + '</div>' +
      '<div class="row c2">' + field('Phone', 'customer.phone') + field('Email', 'customer.email', { type: 'email' }) + '</div></div>';

    h += '<div class="fc"><h3>Second box <span class="aside"><span class="seg">' +
      secondTypes.map(t => '<button data-act="second" data-v="' + t + '" class="' + ((t === 'None' ? (secLabel === 'None') : secLabel === t) ? 'on' : '') + '">' + t + '</button>').join('') +
      '</span></span></h3>' +
      (secLabel === 'None' ? '<div class="hint">Only the “Prepared for” box shows on the quote.</div>' :
        '<div class="row">' + field('Name', 'second.name', { ph: secLabel === 'Delivery' ? 'e.g. Freight included' : '' }) + '</div>' +
        '<div class="row c2">' + field('Line 1', 'second.line1') + field('Line 2', 'second.line2') + '</div>') + '</div>';

    h += '<div class="fc"><h3>Items <span class="aside">Leave unit price blank to show “Included”</span></h3>';
    Q.groups.forEach((g, gi) => {
      h += '<div class="grp"><div class="grp-head"><input data-p="groups.' + gi + '.title" value="' + esc(g.title) + '" placeholder="Section title (optional), e.g. RAD-1, RAD-2">' +
        '<button class="ib" data-act="up-group" data-g="' + gi + '"' + (gi === 0 ? ' disabled' : '') + ' title="Move section up">↑</button>' +
        '<button class="ib" data-act="down-group" data-g="' + gi + '"' + (gi === Q.groups.length - 1 ? ' disabled' : '') + ' title="Move section down">↓</button>' +
        '<button class="ib x" data-act="del-group" data-g="' + gi + '" title="Remove section">✕</button></div>';
      if (L.KIT.photo && L.isKitSection(g.title)) h += '<label class="chk photo-chk"><img src="' + (window.QUOTE_ASSETS || '../assets/') + L.KIT.photo + '" alt=""><input type="checkbox" data-p="groups.' + gi + '.kit_photo"' + (g.kit_photo !== false ? ' checked' : '') + '>Show kit photo</label>';
      g.items.forEach((it, ii) => { h += itemHtml(gi, ii, it, g.items.length); });
      h += '<div class="add-row"><button class="addb" data-act="add-heater" data-g="' + gi + '">+ Heater</button><button class="addb" data-act="add-part" data-g="' + gi + '">+ Part</button></div></div>';
    });
    h += '<button class="addb big" data-act="add-group">+ Add section</button></div>';

    h += '<div class="fc"><h3>Shipping &amp; totals</h3>' +
      '<div class="row c2">' + field('Freight', 'freight', { list: 'qb-freight' }) + field('Lead time', 'lead_time', { list: 'qb-lead' }) + '</div>' +
      '<div class="row">' + field('Shipping', 'shipping', { ph: 'e.g. Motor freight included · ships on a 14 ft pallet' }) + '</div>';
    if (Q.options.length) {
      h += '<div class="hint" style="margin:8px 0 6px">Price options — the first one is the main total.</div>';
      Q.options.forEach((o, i) => {
        h += '<div class="opt">' + field(i === 0 ? 'Main total label' : 'Option label', 'options.' + i + '.label') +
          field('Add $', 'options.' + i + '.add', { num: true, ph: '0' }) +
          '<button class="ib x" data-act="del-opt" data-i="' + i + '" title="Remove option" style="height:34px">✕</button></div>' +
          '<label class="chk" style="margin:-2px 0 8px"><input type="checkbox" data-p="options.' + i + '.pickup"' + (o.pickup ? ' checked' : '') + '>Customer picks up at the warehouse (taxed at 7%, Allegheny Co.)</label>';
      });
      h += '<button class="addb" data-act="add-opt">+ Another option</button>';
    } else {
      h += '<button class="addb" data-act="add-opt" style="margin-top:4px">+ Pickup / delivery price options</button>';
    }
    h += '</div>';

    const T = Q.tax, ti = R.taxInfo(Q);
    const modes = [['auto', 'Figure it'], ['exempt', 'Exempt'], ['off', 'Leave off']];
    h += '<div class="fc"><h3>Sales tax <span class="aside"><span class="seg">' +
      modes.map(m => '<button data-act="taxmode" data-v="' + m[0] + '" class="' + (T.mode === m[0] ? 'on' : '') + '">' + m[1] + '</button>').join('') +
      '</span></span></h3><div id="qb-taxbody">' + taxBody(ti) + '</div></div>';

    $('#qb-form').innerHTML = h;
  }

  // Re-render the form but keep the cursor where it was.
  function rerenderKeepFocus() {
    const a = document.activeElement;
    const p = a && a.getAttribute && a.getAttribute('data-p');
    const pos = a && 'selectionStart' in a ? [a.selectionStart, a.selectionEnd] : null;
    renderForm();
    if (p) {
      const el = document.querySelector('[data-p="' + p + '"]');
      if (el) { el.focus(); if (pos && el.setSelectionRange) { try { el.setSelectionRange(pos[0], pos[1]); } catch (e) {} } }
    }
  }

  /* ---------------- preview ---------------- */
  let pvTimer = null;
  function schedulePreview() { clearTimeout(pvTimer); pvTimer = setTimeout(() => { renderPreview(); saveDraft(); }, 60); }

  function renderPreview() {
    const view = Object.assign({}, Q, {
      repInfo: L.REPS.find(r => r.id === Q.rep) || L.REPS[0],
      second: Q.second.label === 'None' ? null : Q.second
    });
    const page = $('#pv-page');
    page.innerHTML = R.renderQuote(view);
    const c = R.compute(view);
    const firstTax = c.opts.length ? c.opts[0].tax : c.taxAmt;
    $('#pv-total').textContent = 'Total ' + R.money(c.grandTotal) + (firstTax > 0 ? ' incl. ' + R.money(firstTax) + ' tax' : '');
    document.querySelectorAll('[data-act="header"]').forEach(b => b.classList.toggle('on', b.dataset.v === (Q.header || 'art')));
    page.querySelectorAll('img').forEach(img => { if (!img.complete) img.addEventListener('load', fitPreview, { once: true }); });
    fitPreview();
  }

  function fitPreview() {
    const page = $('#pv-page'), wrap = $('#pv-wrap'), pane = $('#qb-preview');
    const W = 816;  // 8.5in at 96px
    const s = Math.min(1.1, Math.max(0.4, (pane.clientWidth - 52) / W));
    page.style.transform = 'scale(' + s + ')';
    const sheet = page.querySelector('.sheet');
    const firstPage = 10.55 * 96;   // page 1 holds 10.55in (0.45in bottom margin)
    // A quote that runs just past one page gets slightly tighter spacing (.tight) so it fits.
    // Type sizes don't change; quotes that already fit, or are far over, are left as they are.
    const q = page.querySelector('.q');
    if (q) q.classList.remove('tight');
    const over = h => h > firstPage - 2;   // strict: even a few px over prints a second page
    let content = sheet ? sheet.offsetHeight : 0;
    if (q && over(content) && content <= firstPage + 0.35 * 96) {
      q.classList.add('tight');
      content = sheet.offsetHeight;
      if (over(content)) { q.classList.remove('tight'); content = sheet.offsetHeight; }
    }
    wrap.style.width = (W * s) + 'px';
    wrap.style.height = (page.offsetHeight * s) + 'px';
    const pages = over(content) ? 1 + Math.max(1, Math.ceil((content - firstPage) / (10.1 * 96))) : 1;
    const el = $('#pv-pages');
    el.textContent = pages === 1 ? '1 page' : pages + ' pages';
    el.classList.toggle('warn', pages > 1);
    wrap.querySelectorAll('.pv-break').forEach(b => b.remove());
    if (pages > 1) {
      const b = document.createElement('div'); b.className = 'pv-break';
      b.style.top = (firstPage * s) + 'px'; b.innerHTML = '<span>Page 2 starts here</span>';
      wrap.appendChild(b);
    }
  }

  /* ---------------- storage ---------------- */
  function saveDraft() { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(Q)); } catch (e) {} }
  function loadDraft() { try { const s = localStorage.getItem(DRAFT_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }

  let toastT = null;
  function toast(msg) { const t = $('#qb-toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }

  function fileName(ext) {
    const who = (Q.customer.name || Q.project || 'Customer').replace(/[\\/:*?"<>|]+/g, '').trim();
    return 'Quote ' + (Q.quote_no || '') + ' - ' + who + (ext || '');
  }

  function load(q, msg) { Q = normalize(q); renderForm(); renderPreview(); saveDraft(); if (msg) toast(msg); }

  /* ---------------- actions ---------------- */
  function addKit(gi, ii) {
    const h = itemAt(gi, ii);
    const qty = R.num(h.qty) || 1;
    const fam = h.family || '';
    const twoStage = /two-?stage|2-?stage/i.test(h.subtitle + ' ' + h.specs) || /-N7\b|-L7\b/i.test(h.model);
    const pns = L.KIT.base.concat([
      fam === 'rstp' ? L.KIT.vent.rstp : L.KIT.vent.other,
      twoStage ? L.KIT.stat.twoStage : (fam === 'rstp' ? L.KIT.stat.rstp : L.KIT.stat.other)
    ]);
    let g = Q.groups.find(x => x.title === L.KIT.title);
    if (!g) { g = { title: L.KIT.title, items: [] }; Q.groups.push(g); }
    pns.forEach(pn => {
      const have = g.items.find(x => x.type === 'part' && String(x.part_no).trim() === pn);
      if (have) have.qty = (R.num(have.qty) || 0) + qty;
      else g.items.push({ type: 'part', qty, part_no: pn, desc: (PART_BY_PN.get(pn) || {}).nm || '', unit_price: '' });
    });
    toast('Install kit added — check the thermostat and chain length');
  }

  function mailtoLink() {
    const rep = L.REPS.find(r => r.id === Q.rep) || L.REPS[0];
    const c = R.compute(Q);
    const taxed = c.tax.mode === 'auto' && (c.taxAmt > 0 || c.opts.some(o => o.tax > 0));
    const totalLine = c.opts.length
      ? c.opts.map((o, i) => (i ? 'or ' : '') + R.money(o.total) + ' (' + o.label.trim().toLowerCase() + (o.tax ? ', incl. ' + o.taxName : '') + ')').join(', ')
      : R.money(c.total) + (/included/i.test(Q.freight || '') ? ' (freight included' + (taxed ? ', incl. ' + c.tax.taxName + ')' : ')') : (taxed ? ' (incl. ' + c.tax.taxName + ')' : ''));
    const first = (Q.customer.attn || '').trim().split(/\s+/)[0];
    const project = (Q.project || '').trim();
    const subject = 'Penn Radiant Quote ' + Q.quote_no + (project ? ' — ' + project : '');
    const body = (first ? 'Hi ' + first + ',' : 'Hello,') + '\n\n' +
      'Attached is Penn Radiant quote ' + Q.quote_no + (project ? ' for ' + project : '') + '.\n' +
      'Total: ' + totalLine + '. This quote is valid until ' + c.validFmt + '.\n\n' +
      'Call 1.800.438.2503 or reply to this email with any questions or to place your order.\n\n' +
      'Thank you,\n' + rep.name + '\nPenn Radiant Products\n1.800.438.2503 · pennradiant.com\n';
    const to = (Q.customer.email || '').trim();
    return 'mailto:' + encodeURIComponent(to).replace(/%40/g, '@') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  const armed = {};
  function confirmTwice(btn, key, label, fn) {
    const hasWork = Q.customer.name || Q.project || Q.groups.some(g => g.items.length);
    if (!hasWork || armed[key]) { armed[key] = false; btn.classList.remove('warn'); btn.textContent = label; fn(); return; }
    armed[key] = true; btn.classList.add('warn'); btn.textContent = 'Click again to replace';
    setTimeout(() => { armed[key] = false; btn.classList.remove('warn'); btn.textContent = label; }, 3500);
  }

  function onAct(btn) {
    const act = btn.dataset.act, gi = +btn.dataset.g, ii = +btn.dataset.i;
    const swap = (arr, a, b) => { const t = arr[a]; arr[a] = arr[b]; arr[b] = t; };
    switch (act) {
      case 'add-group': Q.groups.push({ title: '', items: [] }); break;
      case 'del-group': Q.groups.splice(gi, 1); if (!Q.groups.length) Q.groups.push({ title: '', items: [] }); break;
      case 'up-group': if (gi > 0) swap(Q.groups, gi, gi - 1); break;
      case 'down-group': if (gi < Q.groups.length - 1) swap(Q.groups, gi, gi + 1); break;
      case 'add-heater': Q.groups[gi].items.push(blankHeater()); break;
      case 'add-part': Q.groups[gi].items.push(blankPart()); break;
      case 'del-item': Q.groups[gi].items.splice(ii, 1); break;
      case 'up-item': if (ii > 0) swap(Q.groups[gi].items, ii, ii - 1); break;
      case 'down-item': if (ii < Q.groups[gi].items.length - 1) swap(Q.groups[gi].items, ii, ii + 1); break;
      case 'kit': addKit(gi, ii); break;
      case 'use-specs': {
        const it = itemAt(gi, ii), m = libraryModel(it.model);
        if (m) { it.specs = m.specs.join('\n'); it.subtitle = m.subtitle; it.family = m.family; it.made_in_usa = m.made_in_usa; }
        break;
      }
      case 'second': Q.second.label = btn.dataset.v; break;
      case 'taxmode': Q.tax.mode = btn.dataset.v; break;
      case 'add-opt':
        if (!Q.options.length) {
          Q.options = [{ label: 'Pickup in Pittsburgh', add: '0', pickup: true }, { label: 'Delivered to you', add: '', pickup: false }];
          if (/^included$/i.test((Q.freight || '').trim())) Q.freight = 'Pickup or delivered';
        }
        else Q.options.push({ label: '', add: '', pickup: false });
        break;
      case 'del-opt': Q.options.splice(ii, 1); break;
      case 'header': Q.header = btn.dataset.v; renderPreview(); saveDraft(); return;
      case 'new': return confirmTwice(btn, 'new', 'New', () => load(blank(), 'Started a new quote'));
      case 'demo': return confirmTwice(btn, 'demo', 'Demo', () => load(Object.assign({}, L.DEMO, { date: todayIso() }), 'Loaded the demo quote (made-up data)'));
      case 'open': $('#qb-file').click(); return;
      case 'prices': $('#qb-prices').click(); return;
      case 'use-list': {
        const it = itemAt(gi, ii);
        it.unit_price = String(btn.dataset.v);
        rerenderKeepFocus(); schedulePreview(); return;
      }
      case 'save': {
        const blob = new Blob([JSON.stringify(Q, null, 2)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName('.quote.json');
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        toast('Saved ' + a.download); return;
      }
      case 'email': {
        // Opens Mike's own email program, addressed and written. He attaches the PDF he downloaded.
        window.location.href = mailtoLink();
        toast('Opening your email — attach the PDF you downloaded');
        return;
      }
      case 'pdf': {
        renderPreview();
        const old = document.title; document.title = fileName('');
        window.addEventListener('afterprint', () => { document.title = old; }, { once: true });
        window.print(); return;
      }
      default: return;
    }
    rerenderKeepFocus(); schedulePreview();
  }

  /* ---------------- part # suggestions ---------------- */
  let acSel = -1;
  const SRC_RANK = { 'Install accessory': 0, 'Space-Ray': 1, 'Space-Ray list': 1 };
  function acMatches(qs) {
    const hits = [];
    for (const p of PARTS) { const sc = L.matchScore(p, qs); if (sc >= 0) hits.push([sc, SRC_RANK[p.src] == null ? 2 : SRC_RANK[p.src], p]); }
    hits.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].nm.length - b[2].nm.length);
    return hits.slice(0, 12).map(h => h[2]);
  }
  function acShow(input) {
    const list = input.parentNode.querySelector('.ac-list');
    const v = input.value.trim(), isDesc = /\.desc$/.test(input.dataset.p);
    const close = () => { list.classList.remove('open'); list.innerHTML = ''; };
    acSel = -1;
    if (v.length < 2 || (!isDesc && PART_BY_PN.has(v))) return close();
    const m = acMatches(v);
    if (!m.length) {
      if (v.length < 3) return close();
      list.innerHTML = '<div class="ac-none">No catalog match for “' + esc(v) + '”.' + (isDesc ? ' Keep typing to write your own description.' : ' Check the number, or type the name in Description.') + '</div>';
      return list.classList.add('open');
    }
    const A = window.QUOTE_ASSETS || '../assets/';
    list.innerHTML = m.map(p => {
      const lp = PL ? L.partListPrices(p.pn, PL)[0] : null;
      return '<div class="ac-item' + (p.img ? ' with-img' : '') + '" data-pn="' + esc(p.pn) + '">' + (p.img ? '<img src="' + A + p.img + '" alt="">' : '') +
        '<b>' + esc(p.pn) + '</b>' + esc(p.nm) + '<small>' + esc(p.src) + (lp && lp.price != null ? ' · list ' + money0(lp.price) : '') +
        ((p.alt || []).length ? ' · replaces ' + esc(p.alt.join(', ')) : '') + (p.img ? ' · photo' : '') + '</small></div>';
    }).join('');
    list.classList.add('open');
  }
  function acPick(input, pn) {
    const path = input.dataset.p, base = path.replace(/\.(part_no|desc)$/, '');
    const it = getPath(Q, base), p = PART_BY_PN.get(pn);
    it.part_no = pn; if (p) { it.desc = p.nm; it._autoDesc = true; }
    const list = input.parentNode.querySelector('.ac-list'); list.classList.remove('open'); list.innerHTML = '';
    rerenderKeepFocus(); schedulePreview();
  }

  /* ---------------- events ---------------- */
  function onInput(e) {
    const el = e.target, p = el.dataset && el.dataset.p;
    if (!p) return;
    let v = el.type === 'checkbox' ? el.checked : el.value;
    setPath(Q, p, v);
    let refresh = false;

    if (p === 'quote_no') Q.quote_no_auto = false;
    if (p === 'date' && Q.quote_no_auto) { Q.quote_no = autoNo(v); const qn = $('[data-p="quote_no"]'); if (qn) qn.value = Q.quote_no; }

    const mModel = /^groups\.(\d+)\.items\.(\d+)\.model$/.exec(p);
    if (mModel) {
      const it = itemAt(+mModel[1], +mModel[2]);
      const lib = libraryModel(v);
      if (lib && !String(it.specs).trim()) { it.specs = lib.specs.join('\n'); it.subtitle = it.subtitle || lib.subtitle; it.family = lib.family; it.made_in_usa = lib.made_in_usa; it.family_manual = false; refresh = true; }
      else if (!it.family_manual) {
        const fam = L.familyFor(v, FAMILIES);
        if (fam !== it.family) {
          it.family = fam;
          const f = FAMILIES.find(x => x.key === fam);
          if (f && !it.usa_manual) it.made_in_usa = f.brand === 'Space-Ray';
          refresh = true;
        }
      }
      if (!!lib !== !!el.closest('.it').querySelector('.note')) refresh = true;
      if (!refresh) refreshHint(el.closest('.it'), +mModel[1], +mModel[2]);
    }
    if (/\.family$/.test(p)) { getPath(Q, p.replace(/\.family$/, '')).family_manual = true; }
    if (/\.made_in_usa$/.test(p)) { getPath(Q, p.replace(/\.made_in_usa$/, '')).usa_manual = true; }

    const mPart = /^groups\.(\d+)\.items\.(\d+)\.part_no$/.exec(p);
    if (mPart) {
      const it = itemAt(+mPart[1], +mPart[2]);
      const hit = PART_BY_PN.get(String(v).trim());
      if (hit && (!String(it.desc).trim() || it._autoDesc)) { it.desc = hit.nm; it._autoDesc = true; const d = el.closest('.it').querySelector('[data-p$=".desc"]'); if (d) d.value = it.desc; }
      acShow(el);
      if (!!L.partPhoto(v) !== !!el.closest('.it').querySelector('.photo-chk')) refresh = true;
      else refreshHint(el.closest('.it'), +mPart[1], +mPart[2]);
    }
    if (/\.desc$/.test(p)) {
      const it = getPath(Q, p.replace(/\.desc$/, ''));
      it._autoDesc = false;
      if (el.dataset.ac && !String(it.part_no || '').trim()) acShow(el);   // no part # yet: search by name
    }
    const mPrice = /^groups\.(\d+)\.items\.(\d+)\.unit_price$/.exec(p);
    if (mPrice) {
      const it = itemAt(+mPrice[1], +mPrice[2]);
      const box = el.closest('.it') && el.closest('.it').querySelector('[data-p$=".photo"]');
      if (box && it.photo == null) box.checked = String(v).trim() !== '';
    }

    if (refresh) rerenderKeepFocus();
    else if (/^(tax\.|customer\.line|second\.)/.test(p)) refreshTax();
    schedulePreview();
  }

  function onKey(e) {
    const el = e.target;
    if (!el.dataset || !el.dataset.ac) return;
    const list = el.parentNode.querySelector('.ac-list');
    const items = list.querySelectorAll('.ac-item');
    if (!list.classList.contains('open') || !items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      acSel = (acSel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((x, i) => x.classList.toggle('sel', i === acSel));
      items[acSel].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && acSel >= 0) {
      e.preventDefault(); acPick(el, items[acSel].dataset.pn);
    } else if (e.key === 'Escape') { list.classList.remove('open'); }
  }

  function priceBtn() {
    const b = $('[data-act="prices"]'); if (!b) return;
    b.classList.toggle('on', !!PL);
    b.textContent = PL ? 'Price list ✓' : 'Load price list';
    const eff = PL && PL.effective ? new Date(PL.effective + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
    b.title = PL ? PL.title + (eff ? ', effective ' + eff : '') + ' — kept in this browser only. Click to load a newer file.'
                 : 'Load the private PennRadiant price-list file to see list prices on each line.';
  }
  function init() {
    // pick lists
    $('#qb-lists').innerHTML =
      '<datalist id="qb-models">' + L.MODELS.map(m => '<option value="' + esc(m.model) + '">').join('') + '</datalist>' +
      '<datalist id="qb-freight">' + L.FREIGHT.map(x => '<option value="' + esc(x) + '">').join('') + '</datalist>' +
      '<datalist id="qb-lead">' + L.LEAD_TIMES.map(x => '<option value="' + esc(x) + '">').join('') + '</datalist>';

    const form = $('#qb-form');
    form.addEventListener('input', onInput);
    form.addEventListener('change', e => { if (e.target.tagName === 'SELECT' || e.target.type === 'checkbox' || e.target.type === 'date') onInput(e); });
    form.addEventListener('keydown', onKey);
    form.addEventListener('mousedown', e => {
      const item = e.target.closest('.ac-item');
      if (item) { e.preventDefault(); acPick(item.closest('.ac').querySelector('input'), item.dataset.pn); }
    });
    form.addEventListener('focusout', e => {
      if (e.target.dataset && e.target.dataset.ac) setTimeout(() => { const l = e.target.parentNode && e.target.parentNode.querySelector('.ac-list'); if (l) l.classList.remove('open'); }, 150);
    });
    document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) { e.preventDefault(); onAct(b); } });
    $('#qb-file').addEventListener('change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      f.text().then(t => { try { load(JSON.parse(t), 'Opened ' + f.name); } catch (err) { toast('That file isn’t a saved quote'); } });
      e.target.value = '';
    });
    $('#qb-prices').addEventListener('change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      f.text().then(t => {
        try {
          PL = L.setPriceList(JSON.parse(t)); addPriceListParts(); priceBtn(); renderForm();
          toast('Loaded ' + PL.title + ' (' + PL.heaters.length + ' heaters, ' + PL.parts.length + ' parts)');
        } catch (err) { toast('That file isn’t a PennRadiant price list'); }
      });
      e.target.value = '';
    });
    priceBtn();
    window.addEventListener('resize', fitPreview);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPreview);

    const draft = loadDraft();
    load(draft || blank(), draft ? 'Picked up where you left off' : '');
  }

  // For testing: QB.load(quote), QB.get()
  window.QB = { load: q => load(q), get: () => JSON.parse(JSON.stringify(Q)), render: renderPreview, mailto: () => mailtoLink() };
  document.addEventListener('DOMContentLoaded', init);
})();
