/* Verifies that the website registers every scale from the Android registry. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const {root, Shkala, loadFiles} = require('./_load.cjs');

loadFiles(['search.js', 'store.js', 'scale-data-a.js', 'scale-data-b.js', 'scale-data-c.js', 'scale-data-d.js',
  'scale-manual-a.js', 'scale-manual-b.js', 'scale-manual-c.js']);

const meta = Shkala.meta;
assert.strictEqual(meta.scales.length, 62, 'registry has 62 scales');
assert.strictEqual(meta.scaleCount, 62, 'scaleCount is 62');
assert.strictEqual(new Set(meta.scales.map(s => s.tag)).size, 62, 'tags are unique');

const missing = [];
let dataCount = 0, manualCount = 0;
for (const scale of meta.scales) {
  const metaInfo = Shkala.scaleByTag(scale.tag);
  assert(metaInfo, 'metadata exists for ' + scale.tag);
  if (scale.legacy) {
    if (Shkala.manualScales[scale.tag]) manualCount++;
    else missing.push(scale.tag);
  } else {
    if (typeof Shkala.evaluators[scale.tag] === 'function') dataCount++;
    else missing.push(scale.tag);
  }
}
assert.deepStrictEqual(missing, [], 'no scale is left without a calculator');
assert.strictEqual(dataCount, 43, '43 data-driven evaluators');
assert.strictEqual(manualCount, 19, '19 legacy manual forms');
assert.strictEqual(Object.keys(Shkala.evaluators).length, 43, 'no stray evaluators');
assert.strictEqual(Object.keys(Shkala.manualScales).length, 19, 'no stray manual forms');

// No data-driven scale may silently turn an unanswered choice into its first option.
for (const scale of meta.scales) {
  if (scale.legacy) continue;
  let hasChoice = false;
  for (const field of scale.fields || []) {
    if (field.type === 'CHOICE') {
      hasChoice = true;
      assert.strictEqual(field.requiredChoice, true, scale.tag + '.' + field.id + ' must be explicit');
    }
  }
  if (hasChoice) {
    assert.throws(() => Shkala.evaluators[scale.tag](Shkala.values({}, {}), 0),
      /заполните все поля/i, scale.tag + ' must reject unanswered choices');
  }
}

// Each legacy form must expose at least one input and a working source/description.
for (const [tag, def] of Object.entries(Shkala.manualScales)) {
  const inputs = (def.fields || []).filter(f => f.type !== 'section' && f.type !== 'info');
  assert(inputs.length > 0, tag + ' has form fields');
  assert(typeof def.compute === 'function', tag + ' has compute()');
  assert(def.source && def.source.trim().length > 10, tag + ' has a source');
  assert(def.calculateLabel && def.calculateLabel.length > 2, tag + ' has a calculate label');
}

// HTML loads every script through the ordered loader and matches the declared count.
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const file of ['js/i18n-data.js', 'js/i18n-', 'js/icons.js', 'js/meta.js', 'js/core.js', 'js/search.js', 'js/store.js',
  'js/scale-data-a.js', 'js/scale-data-b.js', 'js/scale-data-c.js', 'js/scale-data-d.js',
  'js/scale-manual-a.js', 'js/scale-manual-b.js', 'js/scale-manual-c.js', 'js/app.js']) {
  assert(html.includes("'" + file), 'index.html loads ' + file);
}
for (const lang of ['en', 'de', 'fr']) {
  assert(!html.includes("'" + 'js/i18n-' + lang + ".js'"), 'only the active language pack is injected');
}
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
for (const file of ['scale-data-a.js', 'scale-data-b.js', 'scale-data-c.js', 'scale-data-d.js',
  'scale-manual-a.js', 'scale-manual-b.js', 'scale-manual-c.js', 'i18n-en.js', 'i18n-de.js', 'i18n-fr.js', 'app.js']) {
  assert(sw.includes(file), 'service worker precaches ' + file);
}
// Manifest is valid JSON and lists five shortcuts.
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
assert.strictEqual(manifest.shortcuts.length, 5, 'five PWA shortcuts');
for (const icon of manifest.icons) assert(fs.existsSync(path.join(root, icon.src)), 'icon exists: ' + icon.src);

console.log('registration: 62 scales (43 evaluators + 19 manual forms), all wired and precached');
