const assert = require('assert');
const {Shkala, loadFiles} = require('./_load.cjs');
loadFiles(['search.js', 'store.js']);
const Store = Shkala.store;

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; }
  catch (e) { console.error('FAIL', name, '\n', e.stack); process.exitCode = 1; }
}
function reset() {
  localStorage.clear();
  Store.clearCache();
}
const t0 = new Date('2026-12-22T13:43:00').getTime();
function entry(over = {}) {
  return Object.assign({
    tag: 'hit4t', scale: '4T (ГИТ)', body: 'Сумма баллов: 3\nНизкая вероятность (0–3)',
    time: t0, inputs: {choices: {platelets: 1}, numbers: {}},
    note: ''
  }, over);
}

test('settings defaults & menu visibility', () => {
  reset();
  assert.strictEqual(Store.isMenuVisible('glasgow'), true);
  Store.setMenuSelection({glasgow: false, hit4t: true});
  assert.strictEqual(Store.isMenuVisible('glasgow'), false);
  assert.strictEqual(Store.isMenuVisible('hit4t'), true);
  assert.deepStrictEqual(Store.hiddenTags(), ['glasgow']);
});

test('unit preference is saved by canonical key', () => {
  reset();
  const field = {id: 'weight', unitPrefKey: 'UNIT_WEIGHT', units: [
    {label: 'кг', key: 'кг'}, {label: 'lb', key: 'lb'}]};
  assert.strictEqual(Store.getUnitIndex(field, 'parkland'), 0);
  Store.setUnitIndex(field, 'parkland', 1);
  assert.strictEqual(Store.getUnitIndex(field, 'parkland'), 1);
  assert.strictEqual(JSON.parse(localStorage.getItem('shkala.settings.v1')).unitPrefs.UNIT_WEIGHT, 'lb');
});

test('history add, ordering and 60s duplicate window', () => {
  reset();
  const a = Store.addHistory(entry({time: t0}));
  assert(a && a.id && a.inputs.choices.platelets === 1);
  const dup = Store.addHistory(entry({time: t0 + 30000}));
  assert.strictEqual(dup.id, a.id);
  assert.strictEqual(Store.getHistory().length, 1);
  const b = Store.addHistory(entry({tag: 'curb', scale: 'Шкала CURB-65', body: 'Сумма баллов: 1', time: t0 + 10}));
  assert.notStrictEqual(b.id, a.id);
  assert.strictEqual(Store.getHistory().length, 2);
  assert.strictEqual(Store.getHistory()[0].tag, 'curb');
});

test('history notes, delete/restore and clear', () => {
  reset();
  const e = Store.addHistory(entry());
  Store.setNote(e.id, 'После перевода в отделение');
  assert.strictEqual(Store.getHistory()[0].note, 'После перевода в отделение');
  Store.setNote(e.id, 'x'.repeat(700));
  assert.strictEqual(Store.getHistory()[0].note.length, Store.MAX_NOTE);
  const removed = Store.removeHistory(e.id);
  assert.strictEqual(Store.getHistory().length, 0);
  Store.restoreHistory(removed.entry, removed.index);
  assert.strictEqual(Store.getHistory().length, 1);
  Store.clearHistory();
  assert.strictEqual(Store.getHistory().length, 0);
});

test('export JSON is version 2 and inputs are a JSON string', () => {
  reset();
  const e = Store.addHistory(entry());
  const exported = JSON.parse(Store.exportJSON());
  assert.strictEqual(exported.format, 'shkala-kom-glazgo-history');
  assert.strictEqual(exported.version, 2);
  assert.strictEqual(exported.entries.length, 1);
  assert.strictEqual(typeof exported.entries[0].inputs, 'string');
  assert.deepStrictEqual(JSON.parse(exported.entries[0].inputs).choices, {platelets: 1});
  assert(exported.exportedAt > 0);
});

test('import roundtrip skips duplicate and reassigns colliding ids', () => {
  reset();
  const e = Store.addHistory(entry({time: t0}));
  const exported = Store.exportJSON();
  Store.clearHistory();
  assert.strictEqual(Store.importJSON(exported), 1);
  assert.strictEqual(Store.getHistory().length, 1);
  assert.strictEqual(Store.importJSON(exported), 0);
  assert.strictEqual(Store.getHistory().length, 1);
  // A different calculation reusing the same id must not overwrite.
  const other = JSON.parse(exported);
  other.entries[0].time = t0 + 100000;
  other.entries[0].body = 'Другой результат';
  assert.strictEqual(Store.importJSON(JSON.stringify(other)), 1);
  const hist = Store.getHistory();
  assert.strictEqual(hist.length, 2);
  assert.strictEqual(new Set(hist.map(x => x.id)).size, 2);
  assert(hist.some(x => x.body === 'Другой результат'));
});

test('accepted legacy array format and old entries without inputs', () => {
  reset();
  const legacy = [{scale: 'Шкала SOFA', body: 'Сумма баллов: 5', time: t0}];
  assert.strictEqual(Store.importJSON(JSON.stringify(legacy)), 1);
  const hist = Store.getHistory();
  assert.strictEqual(hist.length, 1);
  assert.strictEqual(hist[0].tag, '');
  assert.strictEqual(Store.canReopen(hist[0]), false);
  assert(hist[0].id.startsWith('legacy-'));
});

test('bad input throws and leaves history intact', () => {
  reset();
  Store.addHistory(entry());
  assert.throws(() => Store.importJSON('не json'));
  assert.throws(() => Store.importJSON('{"format":"other","entries":[]}'));
  assert.strictEqual(Store.getHistory().length, 1);
});

test('canReopen and normalizeInputs', () => {
  const norm = Store.normalizeInputs('{"choices":{"sex":1},"numbers":{"cr":88.4,"bad":"x"}}');
  assert.deepStrictEqual(norm, {choices: {sex: 1}, numbers: {cr: 88.4}});
  assert.strictEqual(Store.canReopen({tag: 'meld', inputs: {'choices': {'sex': 1}}}), true);
  assert.strictEqual(Store.canReopen({tag: 'meld', inputs: null}), false);
  assert.strictEqual(Store.canReopen({tag: 'meld', inputs: '{oops'}), false);
});

test('CSV has BOM, localized header, semicolon and RFC4180 quoting', () => {
  reset();
  const e = Store.addHistory(entry({note: 'утром; "после"\nперевода', time: t0}));
  const csv = Store.toCSV();
  assert.strictEqual(csv.charCodeAt(0), 0xFEFF);
  assert(csv.includes('Дата;Шкала;Результат;Заметка'));
  assert(csv.includes('"Сумма баллов: 3\nНизкая вероятность (0–3)"'));
  assert(csv.includes('"утром; ""после""\nперевода"'));
  assert(csv.includes('22.12.2026 13:43'));
  assert(csv.endsWith('\r\n'));
});

test('share text includes title, date, body, note and footer', () => {
  const text = Store.formatShareText(entry({note: 'Заметка'}), true);
  assert(text.startsWith('4T (ГИТ)\n22.12.2026 13:43\n\nСумма баллов: 3'));
  assert(text.includes('Заметка: Заметка'));
  assert(text.endsWith('— Калькулятор Реаниматолога'));
});

test('english share footer and CSV header localize', () => {
  reset();
  Shkala.setLanguage('en');
  Store.addHistory(entry({tag: 'sofa', scale: 'SOFA score', body: 'Total score: 5'}));
  const csv = Store.toCSV();
  assert(csv.includes('Date;Scale;Result;Note'));
  assert(Store.formatShareText(Store.getHistory()[0], false).endsWith('— Intensivist Calculator'));
  Shkala.setLanguage('ru');
});

test('calculation version survives export, import and note changes; legacy stays unknown', () => {
  reset();
  const saved = Store.addHistory(entry({calculationVersion: '2026-12-26.1'}));
  Store.setNote(saved.id, 'version test');
  const json = Store.exportJSON();
  Store.clearHistory();
  Store.importJSON(json);
  assert.strictEqual(Store.getHistory()[0].calculationVersion, '2026-12-26.1');
  const parsed = JSON.parse(json);
  delete parsed.entries[0].calculationVersion;
  Store.clearHistory();
  Store.importJSON(JSON.stringify(parsed));
  assert.strictEqual(Store.getHistory()[0].calculationVersion, '');
});

console.log(`store: ${passed} checks passed`);
