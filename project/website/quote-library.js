/* ============================================================================
   PENN RADIANT — Quote Builder library
   Starting data for quote-builder.html, taken from Mike Lieb's quotes (Dec 2026).
   - REPS:        sales reps (name + email shown on the quote)
   - MODELS:      heater models with their spec lines (filled in when a model is typed)
   - ACCESSORIES: installation accessories (not in the replacement-parts data)
   - KIT:         the standard install kit added by "Add install kit"
   - families():  heater photo families, read from the site's catalog data files
   - parts():     every part number the builder can look up
   - DEMO:        a made-up quote to try the builder (no real customers or prices —
                  this repository is public on GitHub)
   Add to MODELS and ACCESSORIES as new ones get quoted.
   ============================================================================ */
window.QUOTE_LIBRARY = (function () {

  const REPS = [
    { id: 'mlieb', name: 'Michael Lieb', email: 'mlieb@pennradiant.com' }
  ];

  const MODELS = [
    { model: "LTU75-30'-N7", family: 'lts-ltu', made_in_usa: true,
      subtitle: 'U-tube infrared tube heater · two-stage operation',
      specs: ['75,000 / 50,000 Btu/h (high / low fire)',
              'Natural gas · negative pressure (pull-through)',
              'Calorized aluminized steel (ALC) tubing',
              'Ships partially assembled — tube body pre-assembled',
              'Direct spark ignition · 2.6 amps',
              'Cast iron burner · reflector end caps',
              '16\'10" overall assembled length · 138 lb',
              'Warranty: 1 yr controls · 5 yr tube · 10 yr burner'] },
    { model: "ETS90-30'-ALC-N5", family: 'ets-etu', made_in_usa: true,
      subtitle: 'Straight infrared tube heater · single-stage operation',
      specs: ['90,000 Btu/h · natural gas',
              '120V · 1.8 amps · negative pressure',
              'Full calorized aluminized steel (ALC) tube',
              'Direct spark ignition · cast iron burner',
              '32\'6" overall assembled length · 162 lb',
              'Warranty: 1 yr controls · 5 yr tube · 10 yr burner (parts)'] },
    { model: 'CB50-N5', family: 'cb', made_in_usa: true,
      subtitle: 'Infrared tube heater · single-stage operation',
      specs: ['50,000 Btu/h',
              '9\'4" overall assembled length · 88 lb'] },
    { model: 'RSTP17C-N', family: 'rstp', made_in_usa: true,
      subtitle: 'Industrial infrared tube heater',
      specs: ['175,000 Btu/h',
              'Fully assembled & test-fired at the factory',
              'Calorized aluminized steel tubing',
              'Cast iron burner · Honeywell direct spark ignition',
              '13\'4" overall assembled length',
              '120V / 60 Hz · 2.6 amps',
              'Minimal field assembly required'] }
  ];

  const ACCESSORIES = [
    ['41690350', 'Hanging chain kit for tube heaters — 35 ft with S-hooks'],
    ['41690500', 'Hanging chain kit for tube heaters — 50 ft with S-hooks'],
    ['30302360', 'Flexible gas connector — 36" x 1/2" ID, stainless steel, CSA listed'],
    ['30285000', 'Manual cutoff valve — CSA listed ball valve, 1/2" NPT'],
    ['30297040', '4" sidewall or through-the-roof vent cap — aerofoil, wind resistant'],
    ['42411000', 'Exhaust hood — RSTP series outdoor venting kit'],
    ['30644100', '24V two-stage digital programmable thermostat'],
    ['43240050', 'Setback 5000 line-voltage thermostat — digital programmable, 45–90°F. Ships with heavy-duty locking metal guard; zones up to 6 heaters'],
    ['30525010', 'General-duty / high-humidity line-voltage thermostat, 40–104°F'],
    ['42923020', '2-core SJO cable — connects burner box to draft inducer'],
    ['43341000', 'Reflector end caps']
  ];

  /* Standard install kit. Thermostat: two-stage heaters get the 24V two-stage stat,
     RSTP gets the high-humidity line-voltage stat, everything else the Setback 5000. */
  const KIT = {
    title: 'Installation accessories — included',
    // One group shot of the whole kit, shown under the kit section title. Drop the photo at
    // assets/quote/kits/install-kit.jpg and set this to 'quote/kits/install-kit.jpg'.
    photo: '',
    base: ['41690350', '30302360', '30285000'],
    vent: { rstp: '42411000', other: '30297040' },
    stat: { twoStage: '30644100', rstp: '30525010', other: '43240050' }
  };

  // Space-Ray model prefixes → photo family
  const PREFIX = [
    ['RSTP', 'rstp'], ['RSCA', 'rsca'], ['RFPA25', 'rfpa25'], ['RFPA21', 'rfpa21'], ['RFPA10', 'rfpa10'],
    ['LTU', 'lts-ltu'], ['LTS', 'lts-ltu'], ['ETU', 'ets-etu'], ['ETS', 'ets-etu'],
    ['PTU', 'pts-ptu'], ['PTS', 'pts-ptu'], ['CB', 'cb'], ['DK', 'dk'], ['SG', 'dk']
  ];

  // Heat Wagon / Sure Flame models with a quote photo in assets/quote/photos (hw-1800.jpg, sf-s405.jpg …)
  const HW_CODES = ['1800', '1800B', '2000', '2730C', '950H', 'DF400', 'DF600', 'DG250', 'DG400', 'HVF110', 'HVF210', 'HVF310', 'HVF410HD', 'I36', 'P900', 'P4000', 'VG175', 'VG400', 'VG500', 'VG700', 'VG1000'];
  const SF_CODES = ['S100', 'S405', 'SE405', 'S1505', 'S1505B', 'UB12E', 'UB18', 'FN20', 'FN42', 'ST2'];
  // No product photo yet for these (brand logo only on the quote)
  const NO_PHOTO = ['hw-2000', 'hw-vg175', 'sf-s100', 'sf-se405'];

  // Parts with a quote photo in assets/quote/parts/<part #>.jpg (made from the site's part galleries;
  // parts-diagram pages and on-site photos left out). Add a part # here after adding its photo.
  // 03721000 uses Keith's photo of the new NBK motor (Dec 2026), not the site's old A.O. Smith shots.
  const PART_PHOTOS = new Set([
    '03721000',
    '03166000', '03176000', '03258330', '03258420', '03259010', '03259xxx', '03282010', '03333220', '03339080', '03378010',
    '03384020', '03399020', '03401030', '03463000', '03624320', '03723000', '03723020', '03765000', '03988100',
    '03988120', '03988150', '04304000', '07022000', '2436', '2438', '2446', '2501', '2524', '30202000',
    '30216060', '30220010', '30220020', '30220030', '30279000', '30279980', '30281000', '30295000', '30295020', '30298010',
    '30310000', '30314070', '30314100', '30314120', '30314180', '30333070', '30333080', '30347000', '30383000', '30462980',
    '30504040', '30522030', '30522040', '30567079', '30632030', '30632510', '30701240', '30702010', '30702020', '30703000',
    '30755030', '30755040', '40338000', '40446080', '40504020', '40508000', '40608000', '40616000', '40621000', '40666000',
    '40710020', '40714000', '40726000', '41156000', '41159000', '41161040', '41218000', '41258000', '41373000', '41748010',
    '41877270', '41877280', '41971000', '42011000', '42042000', '42186980', '42377000', '42387000', '42395000', '42398040',
    '42398050', '42398060', '42429000', '42462010', '42462020', '42709000', '42737990', '42740000', '42760504', '42760505',
    '42760514', '42760515', '42837000', '42837040', '42837050', '42837060', '42892009', '42916015', '42916025', '42916035',
    '42916045', '42917920', '42917930', '42917970', '42917980', '42921000', '42928000', '42928010', '43143021', '43143981',
    '43185505', '43185515', '43208020', '43221000', '43448100', '43849000', '43856029', '44010000', '44010010', '44010020',
    '44010030(KIT)/30632070', '44010250', '44010260', '44010270', '44010280', '44010290', '44010300', '44010310', '44010320', '44010330',
    '44010340', '44010350', '44010360', '44010530', '44010540', '44015252', '44028010', '44028030', '44028040', '44028050',
    '44028060', '44028070', '44028080', '44028090', '44028100', '44028120', '44028132', '44028141', '44028170', '44028200',
    '44140061', '44140062', '44140063', '44140064', '44140066', '44140067', '44140068', '4490', '4510', '4512',
    '4519', '5124', '5943', '5988', '7462', '7465', 'E10215', 'E10248', 'HC1001C', 'HC1003A',
    'HC1004B', 'HC1004C', 'HC1010', 'HC1017', 'HC1072', 'HS1043B', 'HS1044', 'SL11B86'
  ]);
  const partPhoto = pn => PART_PHOTOS.has(String(pn || '').trim()) ? 'quote/parts/' + String(pn).trim().replace(/[^A-Za-z0-9-]/g, '_') + '.jpg' : '';

  const LEAD_TIMES = ['Ships in 10 business days', 'Ships in 10 business days (about 2 weeks)', 'In stock — ships in 1–2 business days', '2–3 weeks', '3–4 weeks'];
  const FREIGHT = ['Included', 'Pickup or delivered', 'Prepaid & added', 'Customer pickup'];

  // Heater photo families, built from the site's own catalog data files.
  // Every family uses a trimmed quote photo: assets/quote/photos/<key>.jpg
  function families() {
    const W = window, out = [];
    const add = (key, brand, name, group, code) => out.push({ key, brand: brand || '', name, img: NO_PHOTO.includes(key) ? '' : 'quote/photos/' + key + '.jpg', group, code: (code || '').toUpperCase() });
    (W.TUBE_HEATERS || []).forEach(h => add(h.slug, h.brand, h.brand + ' ' + h.name, 'Space-Ray tube heaters'));
    add('wb', 'Space-Ray', 'Space-Ray Wind Blocker WB35 / WB50', 'Space-Ray tube heaters', 'WB');
    (W.CERAMIC_HEATERS || []).forEach(h => add(h.slug, h.brand, h.brand + ' ' + h.name, 'Space-Ray ceramic heaters'));
    (W.RFPA_HEATERS || []).forEach(h => add(h.slug, h.brand, h.brand + ' ' + h.name, 'Space-Ray salamanders', h.name));
    HW_CODES.forEach(c => add('hw-' + c.toLowerCase(), 'Heat Wagon', 'Heat Wagon ' + c, 'Heat Wagon', c));
    SF_CODES.forEach(c => add('sf-' + c.toLowerCase(), 'Sure Flame', 'Sure Flame ' + c, 'Sure Flame', c));
    (W.PORTABLE_HEATERS || []).forEach(h => add('port-' + h.key, 'Aitken', h.nm, 'Electric heaters'));
    (W.FIXED_HEATERS || []).forEach(h => add('fixed-' + h.key, '', 'Fixed infrared ' + h.series + ' · ' + h.key + ' kW', 'Electric heaters'));
    (W.QUARTZ_HEATERS || []).forEach(h => add('quartz-' + h.key, '', h.nm, 'Electric heaters'));
    return out;
  }

  // Best photo family for a typed model number (e.g. "LTU75-30'-N7" → lts-ltu, "HVF210" → hw-hvf210)
  function familyFor(model, fams) {
    const m = String(model || '').toUpperCase().replace(/SPACE-?RAY|HEAT ?WAGON|SURE ?FLAME/g, '').replace(/[^A-Z0-9]/g, '');
    if (!m) return '';
    for (const [p, k] of PREFIX) if (m.startsWith(p)) return k;
    let best = null;
    (fams || []).forEach(f => { if (f.code && m.startsWith(f.code.replace(/[^A-Z0-9]/g, '')) && (!best || f.code.length > best.code.length)) best = f; });
    return best ? best.key : '';
  }

  // Every part number the builder can look up: accessories + Space-Ray + Heat Wagon / Sure Flame
  function parts() {
    const W = window, seen = new Set(), out = [];
    const add = (pn, nm, src, alt) => {
      pn = String(pn || '').trim(); nm = String(nm || '').trim();
      if (!pn || pn === '***' || !nm || seen.has(pn)) return;
      seen.add(pn); out.push({ pn, nm, src, img: partPhoto(pn), alt: alt || [] });
    };
    ACCESSORIES.forEach(([pn, nm]) => add(pn, nm, 'Install accessory'));
    (W.SR_PARTS || []).forEach(p => add(p.pn, p.nm, 'Space-Ray', p.replaces));  // replaces: old P/Ns (e.g. 42928000 kit ← 372-100)
    (W.SEARCH_INDEX || []).forEach(p => add(p.pn, p.nm, (p.cat || '').split(' · ')[0] || 'Parts'));
    (W.HW_PARTS || []).forEach(p => add(p.pn, p.nm, 'Heat Wagon'));
    return out;
  }

  // A made-up quote for trying the builder.
  const DEMO = {
    header: 'art', quote_no: '', date: '', valid_days: 30, rep: 'mlieb',
    project: 'Demo Warehouse — Sample Quote',
    customer: { name: 'Sample Customer Co.', attn: 'Sample Contact', line1: '100 Example Ave.', line2: 'Anytown, PA 15000', phone: '555.555.0100', email: 'buyer@example.com' },
    second: { label: 'Delivery', name: 'Freight included', line1: 'Ships in 10 business days', line2: '' },
    groups: [
      { title: 'Zone 1', items: [
        { type: 'heater', qty: 2, model: "ETS90-30'-ALC-N5", family: 'ets-etu', made_in_usa: true, unit_price: '1000', subtitle: '', specs: '' } ] },
      { title: KIT.title, items: [
        { type: 'part', qty: 2, part_no: '41690500', desc: '', unit_price: '' },
        { type: 'part', qty: 2, part_no: '30302360', desc: '', unit_price: '' },
        { type: 'part', qty: 2, part_no: '30285000', desc: '', unit_price: '' },
        { type: 'part', qty: 2, part_no: '30297040', desc: '', unit_price: '' },
        { type: 'part', qty: 2, part_no: '43240050', desc: '', unit_price: '' } ] }
    ],
    freight: 'Included', lead_time: 'Ships in 10 business days', shipping: 'Freight included', options: []
  };

  // Install-kit sections (by title)
  const isKitSection = t => /install(ation)?\s+(accessories|kit)|included with each/i.test(String(t || ''));

  /* ---------------- price list ----------------
     PennRadiant's price list is NOT part of the site. Mike loads it from a private
     file (Price list button); it is kept only in this browser's storage. */
  const PRICE_KEY = 'prp-price-list-v1';
  function indexPriceList(o) {
    const byKey = new Map();
    o.heaters.forEach(h => { const k = String(h.key).toUpperCase(); if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(h); });
    return Object.assign({}, o, { byKey, byPn: new Map(o.parts.map(x => [x.pn, x])) });
  }
  function getPriceList() {
    try { const o = JSON.parse(localStorage.getItem(PRICE_KEY) || 'null'); return o && o.type === 'prp-price-list' ? indexPriceList(o) : null; } catch (e) { return null; }
  }
  function setPriceList(o) {
    if (!o || o.type !== 'prp-price-list' || !Array.isArray(o.heaters) || !Array.isArray(o.parts)) throw new Error('not a price list');
    localStorage.setItem(PRICE_KEY, JSON.stringify(o));
    return indexPriceList(o);
  }
  // "Space-Ray LTU75-30'-N7" → { series:'LTU', base:'LTU75', len:'30', flags:[], gas:'N', stage:'7' }
  function parseModel(s) {
    const t = String(s || '').toUpperCase().replace(/SPACE[\s-]?RAY/g, '').replace(/[’'′"″\s]/g, '');
    const toks = t.split('-').filter(Boolean);
    const m = /^([A-Z]+)(\d+)(C?)$/.exec(toks[0] || '');
    if (!m) return null;
    const out = { series: m[1], base: m[1] + m[2] + m[3], len: '', flags: [], gas: '', stage: '' };
    toks.slice(1).forEach(k => {
      if (/^\d+$/.test(k)) out.len = k;
      else if (k === 'ALC' || k === 'CNG' || k === 'MG') out.flags.push(k);
      else { const g = /^([NL])(\d*)$/.exec(k); if (g) { out.gas = g[1]; out.stage = g[2]; } }
    });
    return out;
  }
  // List price(s) for a heater model line → [{ price, label, note }]
  function heaterListPrices(model, PL) {
    const p = parseModel(model);
    if (!p || !PL) return [];
    let rows;
    if (p.series === 'WB') {
      rows = PL.heaters.filter(h => {
        const k = String(h.key).toUpperCase().split('-');           // WB35, N7, (MG)
        if (k[0] !== p.base) return false;
        if (p.gas && k[1][0] !== p.gas) return false;
        if (p.stage && k[1].slice(1) !== p.stage) return false;
        return (k[2] === 'MG') === p.flags.includes('MG');
      });
      return rows.map(h => ({ price: h.price, label: rows.length > 1 ? h.model : '', note: h.note || '' }));
    }
    const flags = ['ALC', 'CNG'].filter(f => p.flags.includes(f)).map(f => '-' + f).join('');
    const get = k => PL.byKey.get(k) || [];
    rows = p.len ? get(p.base + '-' + p.len + flags) : [];
    if (!rows.length && p.len) rows = get(p.base + flags);                       // RSTP has no length in its key
    if (!rows.length && !p.len) rows = PL.heaters.filter(h => String(h.key).toUpperCase().replace(/-\d+(?=-|$)/, '') === p.base + flags);
    if (p.stage === '5') rows = rows.filter(h => h.stage === 'single');
    if (p.stage === '7') rows = rows.filter(h => h.stage === 'two');
    const lens = new Set(rows.map(h => h.length)), stages = new Set(rows.map(h => h.stage));
    return rows.map(h => ({
      price: h.price,
      label: [lens.size > 1 ? h.length + '′' : '', stages.size > 1 ? (h.stage === 'two' ? 'two-stage' : 'single-stage') : ''].filter(Boolean).join(' '),
      note: h.note || ''
    }));
  }
  function partListPrices(pn, PL) {
    const x = PL && PL.byPn.get(String(pn || '').trim());
    if (!x) return [];
    const src = { S17300: 'tube-heater list', S17500: 'patio-heater list' };
    const all = [{ price: x.price, src: x.src }].concat(x.other_prices || []);
    return all.map(a => ({ price: a.price, label: all.length > 1 ? src[a.src] || '' : '', note: '' }));
  }

  /* ---------------- forgiving name search ---------------- */
  const SPELL = [[/\bignitors?\b/g, 'igniter'], [/\bthermo stats?\b/g, 'thermostat'], [/\bsensers?\b/g, 'sensor']];
  function normText(s) {
    let t = ' ' + String(s || '').toLowerCase().replace(/[–—-]/g, ' ').replace(/[^a-z0-9./"'#+ ]+/g, ' ') + ' ';
    SPELL.forEach(([a, b]) => { t = t.replace(a, b); });
    return t.replace(/\s+/g, ' ');
  }
  const stem = w => (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) ? w.slice(0, -1) : w;
  // score < 0 means no match; lower is better
  function matchScore(p, q) {
    const raw = String(q || '').trim().toLowerCase();
    if (raw.length < 2) return -1;
    const pn = String(p.pn).toLowerCase(), flat = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
    if (pn === raw || flat(pn) === flat(raw)) return 0;
    if (pn.startsWith(raw) || (flat(raw) && flat(pn).startsWith(flat(raw)))) return 1;
    if (flat(raw) && (p.alt || []).some(a => flat(a).startsWith(flat(raw)))) return 1;
    const name = normText(p.nm), words = normText(raw).trim().split(' ').filter(Boolean).map(stem);
    if (!words.length || !words.every(w => name.includes(w) || pn.includes(w))) return -1;
    if (name.startsWith(' ' + words.join(' '))) return 2;
    if (words.every(w => name.includes(' ' + w) || pn.includes(w))) return 3;
    return 4;
  }

  return { REPS, MODELS, ACCESSORIES, KIT, LEAD_TIMES, FREIGHT, families, familyFor, parts, partPhoto, isKitSection, DEMO,
           getPriceList, setPriceList, parseModel, heaterListPrices, partListPrices, matchScore };
})();
