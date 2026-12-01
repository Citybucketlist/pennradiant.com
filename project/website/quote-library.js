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
    const add = (pn, nm, src) => {
      pn = String(pn || '').trim(); nm = String(nm || '').trim();
      if (!pn || pn === '***' || !nm || seen.has(pn)) return;
      seen.add(pn); out.push({ pn, nm, src });
    };
    ACCESSORIES.forEach(([pn, nm]) => add(pn, nm, 'Install accessory'));
    (W.SR_PARTS || []).forEach(p => add(p.pn, p.nm, 'Space-Ray'));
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

  return { REPS, MODELS, ACCESSORIES, KIT, LEAD_TIMES, FREIGHT, families, familyFor, parts, DEMO };
})();
