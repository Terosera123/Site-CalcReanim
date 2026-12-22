const assert = require('assert');
const {Shkala, loadFiles} = require('./_load.cjs');
loadFiles(['search.js']);

function all() { return Shkala.sortedScales(); }
function find(q) { return Shkala.searchScales(all(), q).map(s => s.tag); }
let passed = 0;
function check(name, fn) { try { fn(); passed++; } catch (e) { console.error('FAIL', name, e.message); process.exitCode = 1; } }

check('title finds scale', () => {
  assert.strictEqual(find('Шкала Caprini')[0], 'caprini');
  assert.strictEqual(find('Ком Глазго')[0], 'glasgow');
  assert.strictEqual(find('MELD')[0], 'meld');
});
check('prefix', () => {
  assert(find('капр').includes('caprini'));
  assert(find('гольд').includes('goldman'));
  assert(find('пневмон').includes('curb'));
});
check('missing letter', () => {
  assert(find('капрни').includes('caprini'));
  assert(find('глзго').includes('glasgow'));
  assert(find('пневмони').includes('curb'));
});
check('swapped letters', () => {
  assert(find('гольдмна').includes('goldman'));
  assert(find('капрнии').includes('caprini'));
  assert(find('соффа').includes('sofa'));
});
check('layout', () => {
  assert(find('rjv').includes('glasgow'));
  assert(find('rjv ukfpuj').includes('glasgow'));
  assert(find('каприни').includes('caprini'));
});
check('glued', () => {
  assert(find('curb65').includes('curb'));
  assert(find('news2').includes('news2'));
  assert(find('комглазго').includes('glasgow'));
  assert(find('smartcop').includes('smartcop'));
  assert(find('смарт-коп').includes('smartcop'));
  assert(find('смарткоп').includes('smartcop'));
});
check('special chars', () => {
  assert(find('cha2ds2').includes('chadsvasc'));
  assert(find('чадсваск').includes('chadsvasc'));
  assert(find('wells тгв').includes('wellsdvt'));
});
check('yo', () => {
  assert(find('ребенок').includes('pews'));
  assert(find('ребёнок').includes('pews'));
});
check('abbreviations', () => {
  for (const [q, tag] of [['шкг', 'glasgow'], ['кщс', 'abg'], ['двс', 'dic'], ['опп', 'kdigo'],
    ['ивл', 'rsbi'], ['имт', 'bmi'], ['апфель', 'apfel'], ['альдрете', 'aldrete']]) {
    assert(find(q).includes(tag), q + ' -> ' + tag);
  }
});
check('ranking', () => {
  assert.strictEqual(find('шкг')[0], 'glasgow');
  assert.strictEqual(find('софа')[0], 'sofa');
  assert.strictEqual(find('ньюс')[0], 'news2');
});
check('strict first, fallback any', () => {
  assert(find('шкала каприни').includes('caprini'));
  assert.strictEqual(find('шкала каприни').length, 1);
  assert(find('каприни неврит').includes('caprini'));
});
check('unknown', () => {
  assert.deepStrictEqual(find('цмухлюпа'), []);
  assert(!find('qwertyuiop').includes('sofa'));
});
check('empty returns all', () => {
  assert.strictEqual(find('').length, 62);
  assert.strictEqual(find('   ').length, 62);
});
check('all titles found', () => {
  for (const s of all()) {
    assert(find(Shkala.tr(s.title)).includes(s.tag), 'title: ' + s.title);
  }
});
check('all tags found', () => {
  for (const s of all()) assert(find(s.tag).includes(s.tag), s.tag);
});
check('single letter filters', () => {
  const q = find('q');
  assert(q.includes('qsofa'));
  assert(q.length < 62);
  const two = find('2');
  assert.strictEqual(two[0], 'news2');
  assert(two.includes('nrs2002'));
});
check('initials rank GCS first', () => {
  assert.strictEqual(find('шкг')[0], 'glasgow');
  assert(find('шкг').includes('rts'));
  assert(find('шкг').includes('wfns'));
});
check('damerau', () => {
  assert.strictEqual(Shkala.searchUtils.damerau('гольдман', 'гольдмна', 2), 1);
  assert.strictEqual(Shkala.searchUtils.damerau('софа', 'софа', 2), 0);
  assert.strictEqual(Shkala.searchUtils.damerau('софа', 'соф', 2), 1);
});
check('layout swap', () => {
  assert.strictEqual(Shkala.searchUtils.swapLayout('rjv'), 'ком');
  assert.strictEqual(Shkala.searchUtils.swapLayout('ком'), 'rjv');
  assert.strictEqual(Shkala.searchUtils.swapLayout('rjv12'), null);
});
check('cyrillic short i', () => {
  assert.deepStrictEqual(find('мои'), []);
  const fake = [{tag: 'x', title: 'Мой тест', aliases: [], subtitle: '', category: 'ICU'}];
  assert.deepStrictEqual(Shkala.searchScales(fake, 'мои'), []);
});

console.log(`search: ${passed} checks passed`);
