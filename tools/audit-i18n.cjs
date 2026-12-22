/* Quick audit of translation coverage for scale metadata (run for each language). */
const h = require('../tests/_load.cjs');
const S = h.Shkala;
const lang = process.env.SHKALA_LANG || 'en';
S.setLanguage(lang);
h.loadFiles(['search.js', 'store.js', 'scale-data-a.js', 'scale-data-b.js', 'scale-data-c.js', 'scale-data-d.js',
  'scale-manual-a.js', 'scale-manual-b.js', 'scale-manual-c.js']);
const cyr = /[А-Яа-яЁё]/;
const missing = [];
function check(label, text) {
  if (!text || !cyr.test(String(text))) return;
  missing.push(label + ': ' + String(text).replace(/\s+/g, ' ').slice(0, 140));
}
if (lang !== 'ru') {
  for (const tag of Object.keys(S.manualScales)) {
    const d = S.manualScales[tag];
    check(tag + '.calculateLabel', d.calculateLabel);
    check(tag + '.intro', d.intro);
    check(tag + '.source', d.source);
    for (const f of d.fields || []) {
      if (f.type === 'section' || f.type === 'info') { check(tag + '.' + (f.type) + '.label', f.label || f.text); check(tag + '.hint', f.hint); }
      check(tag + '.' + f.id + '.label', f.label);
      check(tag + '.' + f.id + '.hint', f.hint);
      check(tag + '.' + f.id + '.placeholder', f.placeholder);
      check(tag + '.' + f.id + '.unit', f.unit);
      for (const o of f.options || []) check(tag + '.' + f.id + '.option', o);
      for (const u of f.units || []) check(tag + '.' + f.id + '.unit', u.label);
    }
  }
  for (const s of S.meta.scales) {
    check(s.tag + '.title', S.tr(s.title));
    if (!s.legacy) {
      check(s.tag + '.subtitle', S.tr(s.subtitle));
      check(s.tag + '.source', S.tr(s.source));
      for (const f of s.fields || []) {
        check(s.tag + '.' + f.id + '.label', S.tr(f.label));
        for (const o of f.options || []) check(s.tag + '.' + f.id + '.option', S.tr(o));
        if (f.unit) check(s.tag + '.' + f.id + '.unit', S.tr(f.unit));
        for (const u of f.units || []) check(s.tag + '.' + f.id + '.unit', S.tr(u.label));
      }
    }
  }
  const cat = S.meta.categories;
  for (const k of Object.keys(cat)) check('category.' + k, S.tr(cat[k].label));
}
console.log(`${lang}: ${missing.length} Cyrillic leftovers`);
for (const m of missing.slice(0, 60)) console.log('  ' + m);
process.exitCode = missing.length ? 1 : 0;
