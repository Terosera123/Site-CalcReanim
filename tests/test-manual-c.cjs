/* Node tests for legacy manual forms C: Caprini, Goldman, GRACE, BMI, GFR, infusion.
 * Run from Site/:  node tests/test-manual-c.cjs
 * Expected values follow the Android activities, calculators and their JUnit tests.
 */
const assert = require('assert');
const {Shkala, loadFiles, evaluateRegistered} = require('./_load.cjs');

loadFiles(['scale-manual-c.js']);

const SCALE_FILE = require.resolve('../js/scale-manual-c.js');
const TAGS = ['caprini', 'goldman', 'grace', 'bmi', 'skf', 'infusion'];
const LEVEL = {
  NONE: Shkala.LEVEL_NONE,
  INFO: Shkala.LEVEL_INFO,
  WARN: Shkala.LEVEL_WARN,
  DANGER: Shkala.LEVEL_DANGER
};

let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  ok   ' + name);
  } catch (err) {
    failures.push({name, err});
    console.log('  FAIL ' + name);
    console.log('       ' + String(err && err.message ? err.message : err).split('\n').join('\n       '));
  }
}

function eq(actual, expected, label) {
  assert.strictEqual(actual, expected,
    (label ? label + ': ' : '') + 'expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
}

function deepEq(actual, expected, label) {
  assert.deepStrictEqual(actual, expected,
    (label ? label + ': ' : '') + 'expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
}

function includes(text, part, label) {
  assert.ok(String(text).indexOf(part) >= 0,
    (label ? label + ': ' : '') + 'expected ' + JSON.stringify(String(text)) + ' to contain ' + JSON.stringify(part));
}

function throwsMessage(fn, message, label) {
  let error = null;
  try {
    fn();
  } catch (e) {
    error = e;
  }
  assert.ok(error, (label ? label + ': ' : '') + 'expected an error with message ' + JSON.stringify(message));
  eq(error.message, message, label || 'error message');
}

const evaluate = (tag, overrides) => evaluateRegistered(tag, overrides);

function field(tag, id) {
  const found = Shkala.manualScales[tag].fields.filter(f => f.id === id)[0];
  assert.ok(found, 'field ' + tag + '.' + id + ' exists');
  return found;
}

function def(tag) {
  return Shkala.manualScales[tag];
}

// ---------------------------------------------------------------------------
console.log('\nRegistration, sources and field metadata');

test('all six legacy scales register as manual scales', () => {
  for (const tag of TAGS) {
    assert.ok(Shkala.manualScales[tag], 'manual scale ' + tag + ' registered');
    eq(Shkala.scaleByTag(tag).legacy, true, tag + ' is legacy in meta');
    eq(typeof Shkala.manualScales[tag].compute, 'function', tag + ' compute');
    assert.ok(Array.isArray(Shkala.manualScales[tag].fields), tag + ' fields array');
  }
});

test('calculate buttons keep the Android screen labels', () => {
  eq(def('caprini').calculateLabel, 'РАССЧИТАТЬ РИСК');
  eq(def('goldman').calculateLabel, 'РАССЧИТАТЬ ИНДЕКС GOLDMAN');
  eq(def('grace').calculateLabel, 'РАССЧИТАТЬ GRACE');
  eq(def('bmi').calculateLabel, 'РАССЧИТАТЬ ИМТ');
  eq(def('skf').calculateLabel, 'РАССЧИТАТЬ СКФ');
  eq(def('infusion').calculateLabel, 'РАССЧИТАТЬ СКОРОСТЬ');
});

test('sources mirror the Android ScoreSourceView text', () => {
  includes(def('caprini').source, 'Caprini J.A. Risk assessment as a guide');
  includes(def('caprini').source, 'ACCP 2012');
  includes(def('goldman').source, 'Goldman L. et al. Multifactorial index of cardiac risk');
  includes(def('goldman').source, 'N Engl J Med. 1977;297(16):845–850.');
  includes(def('grace').source, 'Granger C.B. et al. Predictors of hospital mortality');
  includes(def('grace').source, 'Arch Intern Med. 2003;163(19):2345–2353.');
  includes(def('bmi').source, 'WHO. Obesity: preventing and managing the global epidemic.');
  includes(def('bmi').source, 'Возрастной балл — дополнение приложения.');
  includes(def('skf').source, 'KDIGO 2024 Clinical Practice Guideline');
  includes(def('skf').source, 'Kidney Int. 2024;105(4S):S117–S314.');
  includes(def('skf').source, 'Inker L.A. et al., N Engl J Med. 2021;385:1737–1749.');
  includes(def('infusion').source, 'доза (мкг/кг/мин) × вес (кг) × 60 / концентрация (мкг/мл)');
});

test('Caprini keeps all 35 factors, five sections, age and the BMI pair', () => {
  const fields = def('caprini').fields;
  const checks = fields.filter(f => f.type === 'check');
  eq(checks.length, 35, 'checkboxes');
  eq(new Set(checks.map(f => f.id)).size, 35, 'unique factor ids');
  const requiredIds = [
    'edema', 'varicose', 'obesity', 'sepsis', 'lungDisease', 'contraceptives',
    'pregnancy', 'pregnancyHistory', 'heartAttack', 'heartFailure', 'bedRest',
    'bedRest72', 'bowelDisease', 'copd', 'cancer', 'immobilization', 'vteHistory',
    'factorV', 'prothrombin', 'lupusAnticoagulant', 'familyVte',
    'hyperhomocysteinemia', 'heparinThrombocytopenia', 'cardiolipinAntibodies',
    'otherThrombophilia', 'stroke', 'spinalCordInjury', 'centralCatheter',
    'minorSurgery', 'arthroscopic', 'laparoscopic', 'majorSurgery',
    'multipleTrauma', 'jointReplacement', 'fracture'
  ];
  const ids = checks.map(f => f.id);
  for (const id of requiredIds) assert.ok(ids.includes(id), 'factor ' + id);

  const sections = fields.filter(f => f.type === 'section').map(f => f.label);
  deepEq(sections, [
    'Факторы, связанные с пациентом:',
    'Масса тела и рост',
    'Факторы, связанные с состоянием организма человека:',
    'Лабораторные и специфические факторы:',
    'Факторы риска, связанные с травмой или операцией:'
  ]);

  const age = field('caprini', 'age');
  eq(age.type, 'choice');
  eq(age.required, true);
  eq(age.placeholder, 'Выберите возраст');
  deepEq(age.options, ['0-40 лет, 0', '41-60 лет, 1', '61-74 года, 2', '75 лет и старше, 3']);

  eq(field('caprini', 'weight').type, 'number');
  eq(field('caprini', 'height').type, 'number');
  eq(field('caprini', 'weight').min, 0.1);
  eq(field('caprini', 'height').max, 300);
});

test('Caprini obesity is revealed and scored from BMI > 25, not from its checkbox', () => {
  const obesity = field('caprini', 'obesity');
  eq(obesity.type, 'check');
  eq(obesity.defaultChecked, true);
  eq(typeof obesity.when, 'function');
  const values = Shkala.values;
  eq(obesity.when(values({}, {weight: 80, height: 170})), true, 'BMI 27.68 reveals');
  eq(obesity.when(values({}, {weight: 100, height: 200})), false, 'BMI 25 exactly stays hidden');
  eq(obesity.when(values({}, {weight: 70, height: 170})), false);
  eq(obesity.when(values({}, {})), false, 'empty fields hidden');
});

test('Goldman has 12 factors and the "any of" general-state section', () => {
  eq(field('goldman', 'age70').label, 'Возраст > 70 лет (+5)');
  eq(field('goldman', 'mi').label, 'Инфаркт миокарда в предшествующие 6 мес. (+10)');
  eq(field('goldman', 'chf').label, 'Признаки СН: ритм галопа (S3) или набухание шейных вен (+11)');
  eq(field('goldman', 'aortic').label, 'Значимый стеноз аортального клапана (+3)');
  eq(field('goldman', 'arrhythmia').label, 'Ритм, отличный от синусового, или предсердные экстрасистолы на ЭКГ (+7)');
  eq(field('goldman', 'pvc').label, 'Желудочковые экстрасистолы > 5 в 1 мин (+7)');
  eq(field('goldman', 'emergency').label, 'Экстренная операция (+4)');
  eq(field('goldman', 'intra').label, 'Внутрибрюшная, внутригрудная или операция на аорте (+3)');

  const fields = def('goldman').fields;
  eq(fields.filter(f => f.type === 'check').length, 12);
  const general = fields.filter(f => f.type === 'section');
  eq(general.length, 1);
  eq(general[0].label, 'Тяжёлое общее состояние (любое из):');
  for (const id of ['genPao2', 'genK', 'genBun', 'genLiver']) {
    eq(field('goldman', id).type, 'check', id);
    assert.ok(field('goldman', id).label.indexOf('+3') < 0, id + ' label does not advertise individual points');
  }
});

test('GRACE required spinners keep the app labels, placeholders and option counts', () => {
  const expected = {
    age: ['Выберите возраст', 8],
    hr: ['Выберите ЧСС', 7],
    sbp: ['Выберите САД', 7],
    creat: ['Выберите креатинин', 7],
    killip: ['Выберите класс', 4]
  };
  for (const id of Object.keys(expected)) {
    const f = field('grace', id);
    eq(f.type, 'choice', id);
    eq(f.required, true, id + ' required');
    eq(f.placeholder, expected[id][0], id + ' placeholder');
    eq(f.options.length, expected[id][1], id + ' option count');
  }
  eq(field('grace', 'age').options[0], '< 30 лет, 0');
  eq(field('grace', 'age').options[7], '≥ 90 лет, 100');
  eq(field('grace', 'hr').options[0], '< 50, 0');
  eq(field('grace', 'sbp').options[0], '< 80, 58');
  eq(field('grace', 'creat').options[0], '0–0.39 мг/дл, 1');
  eq(field('grace', 'killip').options[3], 'Класс IV (кардиогенный шок), 59');

  const checks = def('grace').fields.filter(f => f.type === 'check');
  deepEq(checks.map(f => f.id), ['arrest', 'st', 'trop']);
  deepEq(checks.map(f => f.label), [
    'Остановка сердца при поступлении',
    'Смещение сегмента ST',
    'Повышенные маркеры (Тропонин)'
  ]);
});

test('BMI form matches the activity fields and unit toggles', () => {
  deepEq(def('bmi').fields.map(f => f.id), ['age', 'height', 'weight']);
  eq(field('bmi', 'age').label, 'Возраст (лет):');
  eq(field('bmi', 'age').type, 'number');
  eq(field('bmi', 'age').min, 1);
  eq(field('bmi', 'age').max, 150);
  eq(field('bmi', 'age').decimals, 0);
  eq(field('bmi', 'height').label, 'Рост:');
  eq(field('bmi', 'weight').label, 'Вес:');
  eq(field('bmi', 'height').unitPrefKey, 'UNIT_HEIGHT');
  eq(field('bmi', 'weight').unitPrefKey, 'UNIT_WEIGHT');
  eq(field('bmi', 'height').optional, undefined, 'height required');
  eq(field('bmi', 'weight').optional, undefined, 'weight required');
});

test('SKF form defaults to CKD-EPI and a male radio group', () => {
  deepEq(def('skf').fields.map(f => f.id), ['formula', 'sex', 'age', 'weight', 'height', 'creatinine']);
  const formula = field('skf', 'formula');
  eq(formula.type, 'choice');
  eq(formula.required, undefined);
  deepEq(formula.options, [
    'CKD-EPI (2021, креатинин)',
    'MDRD (4 переменные)',
    'Кокрофт-Голт (клиренс креатинина)'
  ]);
  eq(field('skf', 'formula').style, 'select');
  eq(field('skf', 'sex').style, 'radio');
  deepEq(field('skf', 'sex').options, ['Мужской', 'Женский']);
  eq(field('skf', 'weight').optional, true);
  eq(field('skf', 'height').optional, true);
  eq(field('skf', 'age').optional, undefined);
  eq(field('skf', 'creatinine').optional, undefined);
  eq(field('skf', 'height').hint, 'см, необязательно');
  eq(field('skf', 'age').placeholder, '50');
  eq(field('skf', 'age').min, 1);
  eq(field('skf', 'age').max, 150);
});

test('unit toggles use the shared app keys and Units.java factors', () => {
  for (const tag of ['caprini', 'bmi', 'skf', 'infusion']) {
    eq(field(tag, 'weight').unitPrefKey, 'UNIT_WEIGHT', tag + ' weight pref');
    eq(field(tag, 'weight').units.length, 2);
    eq(field(tag, 'weight').units[0].label, 'кг');
    eq(field(tag, 'weight').units[1].label, 'lb');
    assert.ok(Math.abs(field(tag, 'weight').units[1].factor - 0.45359237) < 1e-12);
  }
  for (const tag of ['caprini', 'bmi', 'skf']) {
    eq(field(tag, 'height').unitPrefKey, 'UNIT_HEIGHT', tag + ' height pref');
    eq(field(tag, 'height').units[0].label, 'см');
    eq(field(tag, 'height').units[1].label, 'дюймы');
    assert.ok(Math.abs(field(tag, 'height').units[1].factor - 2.54) < 1e-12);
  }
  eq(field('skf', 'creatinine').unitPrefKey, 'UNIT_CREATININE');
  eq(field('skf', 'creatinine').units[0].label, 'мкмоль/л');
  eq(field('skf', 'creatinine').units[1].label, 'мг/дл');
  eq(field('skf', 'creatinine').units[1].factor, 88.4);

  eq(field('infusion', 'dose').unitPrefKey, 'UNIT_INFUSION_DOSE');
  deepEq(field('infusion', 'dose').units.map(u => u.label), ['мкг/кг/мин', 'мкг/кг/ч', 'мг/кг/ч']);
  assert.ok(Math.abs(field('infusion', 'dose').units[1].factor - 1 / 60) < 1e-12);
  assert.ok(Math.abs(field('infusion', 'dose').units[2].factor - 1000 / 60) < 1e-12);
  eq(field('infusion', 'drug').unitPrefKey, 'UNIT_INFUSION_DRUG_AMOUNT');
  deepEq(field('infusion', 'drug').units.map(u => u.label), ['мг', 'мкг', 'г']);
  assert.ok(Math.abs(field('infusion', 'drug').units[1].factor - 0.001) < 1e-12);
  assert.ok(Math.abs(field('infusion', 'drug').units[2].factor - 1000) < 1e-12);
  eq(field('infusion', 'volume').units, undefined, 'volume is plain mL');
  eq(field('infusion', 'weight').min, 0.1);
  eq(field('infusion', 'dose').min, 0, 'zero dose allowed');
});

// ---------------------------------------------------------------------------
console.log('\nCaprini');

test('zero factors is very low risk with the ACCP wording', () => {
  const r = evaluate('caprini', {age: 0, weight: 70, height: 170});
  eq(r.score, 'Сумма баллов: 0');
  eq(r.interpretation, 'Уровень риска: Очень низкий');
  eq(r.recommendation, '✅ Очень низкий риск (менее 0,5%)\nРанняя активизация; специфическая профилактика не требуется');
  eq(r.level, LEVEL.NONE);
  eq(r.scoreValue, 0);
  deepEq(r.details, ['ИМТ = 24,22 кг/м²', 'Возраст: 0 баллов']);
});

test('age options map to 0/1/2/3 points at the 40/41/60/61/74/75 boundaries', () => {
  // Spinner positions 1..4: 0-40, 41-60, 61-74, 75+. Options exclude the placeholder.
  const expected = [
    {total: 0, risk: 'Очень низкий', level: LEVEL.NONE,
      rec: '✅ Очень низкий риск (менее 0,5%)'},
    {total: 1, risk: 'Низкий', level: LEVEL.INFO,
      rec: '⚠️ Низкий риск (около 1,5%)'},
    {total: 2, risk: 'Низкий', level: LEVEL.INFO,
      rec: '⚠️ Низкий риск (около 1,5%)'},
    {total: 3, risk: 'Умеренный', level: LEVEL.WARN,
      rec: '⚠️⚠️ Умеренный риск (около 3%)'}
  ];
  for (let i = 0; i < expected.length; i++) {
    const r = evaluate('caprini', {age: i, weight: 70, height: 170});
    eq(r.score, 'Сумма баллов: ' + expected[i].total, 'age option ' + i + ' score');
    eq(r.scoreValue, expected[i].total);
    eq(r.interpretation, 'Уровень риска: ' + expected[i].risk);
    includes(r.recommendation, expected[i].rec);
    eq(r.level, expected[i].level);
  }
});

test('factor groups add 1/2/3/5 points exactly like CapriniCalculator', () => {
  const base = {age: 0, weight: 70, height: 170};
  const cases = [
    [{sepsis: true}, 1],
    [{cancer: true}, 2],
    [{vteHistory: true}, 3],
    [{stroke: true}, 5],
    [{sepsis: true, varicose: true, copd: true}, 3],
    [{cancer: true, immobilization: true}, 4],
    [{vteHistory: true, factorV: true, prothrombin: true}, 9],
    [{stroke: true, spinalCordInjury: true}, 10],
    [{sepsis: true, cancer: true, vteHistory: true, stroke: true}, 11],
    [{minorSurgery: true}, 1],
    [{centralCatheter: true}, 2],
    [{jointReplacement: true}, 5]
  ];
  for (const [overrides, total] of cases) {
    const r = evaluate('caprini', Object.assign({}, base, overrides));
    eq(r.scoreValue, total, JSON.stringify(overrides));
    eq(r.score, 'Сумма баллов: ' + total);
  }
});

test('combined example: 61-74 years + 3 one-point + 1 two-point + 1 five-point = 12', () => {
  const r = evaluate('caprini', {
    age: 2, weight: 70, height: 170,
    sepsis: true, varicose: true, copd: true, cancer: true, stroke: true
  });
  eq(r.score, 'Сумма баллов: 12');
  eq(r.scoreValue, 12);
  eq(r.interpretation, 'Уровень риска: Высокий');
  eq(r.recommendation, '🔴 Высокий риск (около 6%)\nНМГ + механическая профилактика (рассмотреть продлённую)');
  eq(r.level, LEVEL.DANGER);
  deepEq(r.details, [
    'ИМТ = 24,22 кг/м²',
    'Возраст: 2 балла',
    'Факторы по 1 баллу: 3 балла',
    'Факторы по 2 балла: 2 балла',
    'Факторы по 5 баллов: 5 баллов'
  ]);
});

test('risk bands switch at 1, 3 and 5 points', () => {
  const base = {age: 0, weight: 70, height: 170};
  const bands = [
    [{}, 0, 'Очень низкий', LEVEL.NONE, 'Очень низкий риск (менее 0,5%)'],
    [{sepsis: true}, 1, 'Низкий', LEVEL.INFO, 'Низкий риск (около 1,5%)'],
    [{sepsis: true, varicose: true}, 2, 'Низкий', LEVEL.INFO, 'Низкий риск (около 1,5%)'],
    [{age: 1, sepsis: true, varicose: true}, 3, 'Умеренный', LEVEL.WARN, 'Умеренный риск (около 3%)'],
    [{age: 1, cancer: true, sepsis: true}, 4, 'Умеренный', LEVEL.WARN, 'Умеренный риск (около 3%)'],
    [{age: 1, cancer: true, varicose: true, sepsis: true}, 5, 'Высокий', LEVEL.DANGER, 'Высокий риск (около 6%)']
  ];
  for (const [overrides, total, risk, level, rec] of bands) {
    const r = evaluate('caprini', Object.assign({}, base, overrides));
    eq(r.scoreValue, total);
    eq(r.interpretation, 'Уровень риска: ' + risk);
    eq(r.level, level);
    includes(r.recommendation, rec);
  }
});

test('obesity is auto-counted only when BMI is strictly above 25', () => {
  // 100 kg / 2.00 m = 25.0 exactly -> no point; 100.1 -> 25.025 -> +1.
  let r = evaluate('caprini', {age: 0, weight: 100, height: 200});
  eq(r.scoreValue, 0, 'BMI 25.0');
  r = evaluate('caprini', {age: 0, weight: 100.1, height: 200});
  eq(r.scoreValue, 1, 'BMI 25.025');
  includes(r.details.join('\n'), 'Ожирение (индекс массы тела > 25 кг/м²) (+1)');

  r = evaluate('caprini', {age: 0, weight: 80, height: 170});
  eq(r.scoreValue, 1, '80 kg / 170 cm');
  eq(r.interpretation, 'Уровень риска: Низкий');
  eq(r.level, LEVEL.INFO);
  includes(r.details.join('\n'), 'ИМТ = 27,68 кг/м²');

  // The disabled Android box cannot be toggled: the checkbox override is ignored.
  eq(evaluate('caprini', {age: 0, weight: 70, height: 170, obesity: true}).scoreValue, 0,
    'checked box with BMI 24.22 is ignored');
  eq(evaluate('caprini', {age: 0, weight: 80, height: 170, obesity: false}).scoreValue, 1,
    'unchecked box with BMI 27.68 still counts');
});

test('bedRest and bedRest72 never double-count when both arrive', () => {
  const base = {age: 0, weight: 70, height: 170};
  eq(evaluate('caprini', Object.assign({}, base, {bedRest: true})).scoreValue, 1);
  eq(evaluate('caprini', Object.assign({}, base, {bedRest72: true})).scoreValue, 2);
  eq(evaluate('caprini', Object.assign({}, base, {bedRest: true, bedRest72: true})).scoreValue, 2);
});

test('laparoscopic and major surgery never double-count one procedure', () => {
  const base = {age: 0, weight: 70, height: 170};
  eq(evaluate('caprini', Object.assign({}, base, {laparoscopic: true})).scoreValue, 2);
  eq(evaluate('caprini', Object.assign({}, base, {majorSurgery: true})).scoreValue, 2);
  eq(evaluate('caprini', Object.assign({}, base, {laparoscopic: true, majorSurgery: true})).scoreValue, 2);
});

test('Caprini validation: age and BMI fields', () => {
  throwsMessage(() => evaluate('caprini', {weight: 70, height: 170}), 'Выберите возраст');
  throwsMessage(() => evaluate('caprini', {age: -1, weight: 70, height: 170}), 'Выберите возраст');
  throwsMessage(() => evaluate('caprini', {age: 0, height: 170}), 'Введите рост и вес для расчёта ИМТ');
  throwsMessage(() => evaluate('caprini', {age: 0, weight: 70}), 'Введите рост и вес для расчёта ИМТ');
  throwsMessage(() => evaluate('caprini', {age: 0, weight: 0, height: 170}), 'Введите рост и вес для расчёта ИМТ');
  throwsMessage(() => evaluate('caprini', {age: 0, weight: 70, height: -10}), 'Введите рост и вес для расчёта ИМТ');
});

// ---------------------------------------------------------------------------
console.log('\nGoldman');

test('no risk factors is class I, ~1% complications', () => {
  const r = evaluate('goldman', {});
  eq(r.score, 'Сумма баллов: 0');
  eq(r.interpretation, 'Класс риска: Класс I (низкий риск)');
  eq(r.recommendation, 'Вероятность осложнений: ~1%');
  eq(r.level, LEVEL.NONE);
  eq(r.scoreValue, 0);
  deepEq(r.details, []);
});

test('each factor adds its Goldman weight', () => {
  const weights = {
    age70: 5, mi: 10, chf: 11, aortic: 3, arrhythmia: 7, pvc: 7,
    genPao2: 3, genK: 3, genBun: 3, genLiver: 3, emergency: 4, intra: 3
  };
  for (const id of Object.keys(weights)) {
    const r = evaluate('goldman', {[id]: true});
    eq(r.scoreValue, weights[id], id + ' weight');
    eq(r.score, 'Сумма баллов: ' + weights[id], id + ' score text');
  }
});

test('poor general state counts once no matter how many criteria are checked', () => {
  for (const id of ['genPao2', 'genK', 'genBun', 'genLiver']) {
    eq(evaluate('goldman', {[id]: true}).scoreValue, 3, id);
  }
  const all = evaluate('goldman', {genPao2: true, genK: true, genBun: true, genLiver: true});
  eq(all.scoreValue, 3);
  eq(all.level, LEVEL.NONE);
  deepEq(all.details, ['Тяжёлое общее состояние (любое из): +3']);

  const withMi = evaluate('goldman', {genPao2: true, genK: true, mi: true});
  eq(withMi.scoreValue, 13);
  eq(withMi.level, LEVEL.WARN);
  deepEq(withMi.details, ['Тяжёлое общее состояние (любое из): +3']);
});

test('class boundaries: 5/6, 12/13 and 25/26', () => {
  const cases = [
    [{age70: true}, 5, 'Класс I (низкий риск)', '~1%', LEVEL.NONE],
    [{aortic: true, genK: true}, 6, 'Класс II (умеренный риск)', '~7%', LEVEL.INFO],
    [{age70: true, arrhythmia: true}, 12, 'Класс II (умеренный риск)', '~7%', LEVEL.INFO],
    [{mi: true, aortic: true}, 13, 'Класс III (высокий риск)', '~14%', LEVEL.WARN],
    [{chf: true, mi: true, emergency: true}, 25, 'Класс III (высокий риск)', '~14%', LEVEL.WARN],
    [{chf: true, mi: true, age70: true}, 26, 'Класс IV (очень высокий риск)', '~78%', LEVEL.DANGER]
  ];
  for (const [overrides, total, classText, probability, level] of cases) {
    const r = evaluate('goldman', overrides);
    eq(r.scoreValue, total, JSON.stringify(overrides));
    eq(r.interpretation, 'Класс риска: ' + classText);
    eq(r.recommendation, 'Вероятность осложнений: ' + probability);
    eq(r.level, level);
  }
});

test('maximum score is 53 and lands in class IV', () => {
  const r = evaluate('goldman', {
    age70: true, mi: true, chf: true, aortic: true, arrhythmia: true, pvc: true,
    genPao2: true, genK: true, genBun: true, genLiver: true, emergency: true, intra: true
  });
  eq(r.scoreValue, 53);
  eq(r.score, 'Сумма баллов: 53');
  eq(r.interpretation, 'Класс риска: Класс IV (очень высокий риск)');
  eq(r.recommendation, 'Вероятность осложнений: ~78%');
  eq(r.level, LEVEL.DANGER);
});

// ---------------------------------------------------------------------------
console.log('\nGRACE');

const GRACE_POINTS = {
  age: [0, 8, 25, 41, 58, 75, 91, 100],
  hr: [0, 3, 9, 15, 24, 38, 46],
  sbp: [58, 53, 43, 34, 24, 10, 0],
  creat: [1, 4, 7, 10, 13, 21, 28],
  killip: [0, 20, 39, 59]
};

test('every GRACE option maps to the calculator points', () => {
  // Zero-point anchors for the other four spinners.
  const zero = {age: 0, hr: 0, sbp: 6, creat: 0, killip: 0};
  for (const id of Object.keys(GRACE_POINTS)) {
    for (let i = 0; i < GRACE_POINTS[id].length; i++) {
      const overrides = Object.assign({}, zero, {[id]: i});
      // Base score of the zero anchors is 0 + 0 + 0 + 1 + 0 = 1.
      const expected = GRACE_POINTS[id][i] + (id === 'creat' ? 0 : 1);
      const r = evaluate('grace', overrides);
      eq(r.scoreValue, expected, id + '[' + i + ']');
      eq(r.score, 'Сумма баллов: ' + expected);
    }
  }
});

test('GRACE low risk wording (<= 108)', () => {
  const r = evaluate('grace', {age: 0, hr: 0, sbp: 6, creat: 0, killip: 0});
  eq(r.scoreValue, 1);
  eq(r.interpretation, 'Низкий риск');
  eq(r.recommendation, 'Госпитальная летальность < 1%');
  eq(r.level, LEVEL.NONE);
  deepEq(r.details, []);

  const base = evaluate('grace', {age: 2, hr: 2, sbp: 2, creat: 2, killip: 0}); // 25+9+43+7 = 84
  eq(base.scoreValue, 84);
  eq(base.interpretation, 'Низкий риск');
  eq(base.level, LEVEL.NONE);
});

test('GRACE additional criteria add +39, +28 and +14 and appear in details', () => {
  const base = {age: 2, hr: 2, sbp: 2, creat: 2, killip: 0}; // 84
  eq(evaluate('grace', Object.assign({}, base, {arrest: true})).scoreValue, 123);
  eq(evaluate('grace', Object.assign({}, base, {st: true})).scoreValue, 112);
  eq(evaluate('grace', Object.assign({}, base, {trop: true})).scoreValue, 98);

  const arrest = evaluate('grace', Object.assign({}, base, {arrest: true}));
  eq(arrest.interpretation, 'Средний риск');
  eq(arrest.recommendation, 'Госпитальная летальность 1–3%');
  eq(arrest.level, LEVEL.WARN);
  deepEq(arrest.details, ['Остановка сердца при поступлении +39']);

  const all = evaluate('grace', Object.assign({}, base, {arrest: true, st: true, trop: true}));
  eq(all.scoreValue, 165);
  eq(all.interpretation, 'Высокий риск');
  eq(all.recommendation, 'Госпитальная летальность > 3%');
  eq(all.level, LEVEL.DANGER);
  deepEq(all.details, [
    'Остановка сердца при поступлении +39',
    'Смещение сегмента ST +28',
    'Повышенные маркеры (Тропонин) +14'
  ]);
});

test('GRACE risk boundaries: 108/109 and 140/141', () => {
  const at108 = evaluate('grace', {age: 0, hr: 0, sbp: 1, creat: 2, killip: 1, st: true});
  eq(at108.scoreValue, 108);
  eq(at108.interpretation, 'Низкий риск');
  eq(at108.level, LEVEL.NONE);

  const at109 = evaluate('grace', {age: 0, hr: 0, sbp: 1, creat: 6, killip: 0, st: true});
  eq(at109.scoreValue, 109);
  eq(at109.interpretation, 'Средний риск');
  eq(at109.level, LEVEL.WARN);

  const at140 = evaluate('grace', {age: 0, hr: 0, sbp: 0, creat: 0, killip: 0, arrest: true, st: true, trop: true});
  eq(at140.scoreValue, 140);
  eq(at140.interpretation, 'Средний риск');
  eq(at140.level, LEVEL.WARN);

  const at141 = evaluate('grace', {age: 0, hr: 0, sbp: 0, creat: 3, killip: 1, arrest: true, trop: true});
  eq(at141.scoreValue, 141);
  eq(at141.interpretation, 'Высокий риск');
  eq(at141.level, LEVEL.DANGER);
});

test('GRACE high-risk workup example equals 259', () => {
  // 75 + 38 + 24 + 21 + 59 = 217, plus ST deviation and troponin = 259.
  const r = evaluate('grace', {age: 5, hr: 5, sbp: 4, creat: 5, killip: 3, st: true, trop: true});
  eq(r.scoreValue, 259);
  eq(r.score, 'Сумма баллов: 259');
  eq(r.interpretation, 'Высокий риск');
  eq(r.recommendation, 'Госпитальная летальность > 3%');
  eq(r.level, LEVEL.DANGER);
});

test('GRACE requires every spinner (missing and -1 both block)', () => {
  const full = {age: 0, hr: 0, sbp: 6, creat: 0, killip: 0};
  const ids = ['age', 'hr', 'sbp', 'creat', 'killip'];
  for (const id of ids) {
    const missing = Object.assign({}, full);
    delete missing[id];
    throwsMessage(() => evaluate('grace', missing), 'Пожалуйста, заполните все поля', 'missing ' + id);
    throwsMessage(() => evaluate('grace', Object.assign({}, full, {[id]: -1})),
      'Пожалуйста, заполните все поля', id + ' = -1');
  }
  // A complete selection still works.
  eq(evaluate('grace', full).scoreValue, 1);
});

// ---------------------------------------------------------------------------
console.log('\nBMI');

test('BMI 24.22 for 70 kg / 170 cm; normal weight, no risk', () => {
  const r = evaluate('bmi', {age: 40, height: 170, weight: 70});
  eq(r.score, 'ИМТ: 24,22');
  eq(r.interpretation, 'Категория: Нормальный вес');
  eq(r.recommendation, 'Общий риск: 0 баллов - Минимальный риск');
  eq(r.level, LEVEL.NONE);
  eq(r.scoreValue, 0);
  deepEq(r.details, ['Возрастной балл: +0 (Взрослый возраст (18-64 года) - риск 0)']);
});

test('BMI 30.86 for 100 kg / 180 cm; obesity I, total risk 2', () => {
  const r = evaluate('bmi', {age: 40, height: 180, weight: 100});
  eq(r.score, 'ИМТ: 30,86');
  eq(r.interpretation, 'Категория: Ожирение I степени');
  eq(r.recommendation, 'Общий риск: 2 балла - Средний риск');
  eq(r.level, LEVEL.WARN);
  eq(r.scoreValue, 2);
});

test('WHO category boundaries at 16 / 18.5 / 25 / 30 / 35 / 40', () => {
  // Height 100 cm => BMI == weight exactly.
  const cases = [
    [15.9, 'Выраженный дефицит'],
    [16, 'Недостаточный вес'],
    [18.4, 'Недостаточный вес'],
    [18.5, 'Нормальный вес'],
    [24.9, 'Нормальный вес'],
    [25, 'Избыточный вес'],
    [29.9, 'Избыточный вес'],
    [30, 'Ожирение I степени'],
    [34.9, 'Ожирение I степени'],
    [35, 'Ожирение II степени'],
    [39.9, 'Ожирение II степени'],
    [40, 'Ожирение III степени']
  ];
  for (const [weight, category] of cases) {
    const r = evaluate('bmi', {age: 40, height: 100, weight});
    eq(r.interpretation, 'Категория: ' + category, 'BMI ' + weight);
    const total = weight >= 30 ? 2 : weight >= 25 ? 1 : 0;
    eq(r.scoreValue, total, 'BMI ' + weight + ' total risk');
  }
});

test('risk levels 0..3 map to minimal/low/moderate/high', () => {
  const cases = [
    [{age: 40, height: 100, weight: 22}, 0, 'Минимальный риск', LEVEL.NONE],
    [{age: 40, height: 100, weight: 25}, 1, 'Низкий риск', LEVEL.INFO],
    [{age: 40, height: 100, weight: 30}, 2, 'Средний риск', LEVEL.WARN],
    [{age: 65, height: 100, weight: 30}, 3, 'Высокий риск', LEVEL.DANGER]
  ];
  for (const [overrides, total, risk, level] of cases) {
    const r = evaluate('bmi', overrides);
    eq(r.scoreValue, total);
    includes(r.recommendation, 'Общий риск: ' + Shkala.rp('points', total) + ' - ' + risk);
    eq(r.level, level);
  }
});

test('BMI under 18 is not classified by adult cutoffs and receives no risk points', () => {
  const r = evaluate('bmi', {age: 17, height: 100, weight: 30});
  eq(r.score, 'ИМТ: 30');
  eq(r.interpretation, 'Категория: Не классифицируется по взрослым порогам');
  eq(r.recommendation,
    'Для лиц младше 18 лет ИМТ оценивают по центильным таблицам с учётом возраста и пола (CDC/ВОЗ). Взрослая классификация и баллы риска не применяются.');
  deepEq(r.details, []);
  eq(r.scoreValue, null);
  assert.ok(!r.interpretation.includes('Ожирение'));
  assert.ok(!r.recommendation.includes('Общий риск'));
});

test('adult BMI age score is +1 only for 65+, with the app age wording', () => {
  let r = evaluate('bmi', {age: 18, height: 100, weight: 20});
  eq(r.scoreValue, 0);
  eq(r.details[0], 'Возрастной балл: +0 (Взрослый возраст (18-64 года) - риск 0)');

  r = evaluate('bmi', {age: 64, height: 100, weight: 20});
  eq(r.scoreValue, 0);

  r = evaluate('bmi', {age: 65, height: 100, weight: 20});
  eq(r.scoreValue, 1);
  eq(r.details[0], 'Возрастной балл: +1 (Пожилой возраст (≥65 лет) - риск +1)');
  eq(r.recommendation,
    'Общий риск: 1 балл - Низкий риск\nДля пожилых рекомендуется ИМТ 22-27');
});

test('elderly BMI advice boundaries: 22 and 27 are inclusive', () => {
  const cases = [
    [20, 'Для пожилых рекомендуется ИМТ 22-27'],
    [22, null],
    [27, null],
    [27.1, 'Для пожилых рекомендуется ИМТ не выше 27']
  ];
  for (const [weight, advice] of cases) {
    const r = evaluate('bmi', {age: 65, height: 100, weight});
    if (advice === null) {
      assert.ok(r.recommendation.indexOf('\n') < 0, 'BMI ' + weight + ' has no age advice: ' + r.recommendation);
    } else {
      includes(r.recommendation, '\n' + advice, 'BMI ' + weight);
    }
  }
  // Obesity + elderly => total risk 3 (high).
  const high = evaluate('bmi', {age: 65, height: 100, weight: 32});
  eq(high.scoreValue, 3);
  eq(high.recommendation,
    'Общий риск: 3 балла - Высокий риск\nДля пожилых рекомендуется ИМТ не выше 27');
  eq(high.level, LEVEL.DANGER);
});

test('BMI validation mirrors the activity messages', () => {
  throwsMessage(() => evaluate('bmi', {height: 170, weight: 70}), 'Пожалуйста, введите возраст, рост и вес');
  throwsMessage(() => evaluate('bmi', {age: 40, weight: 70}), 'Пожалуйста, введите возраст, рост и вес');
  throwsMessage(() => evaluate('bmi', {age: 40, height: 170}), 'Пожалуйста, введите возраст, рост и вес');
  throwsMessage(() => evaluate('bmi', {age: 0, height: 170, weight: 70}), 'Введите корректный возраст (1-150 лет)');
  throwsMessage(() => evaluate('bmi', {age: 151, height: 170, weight: 70}), 'Введите корректный возраст (1-150 лет)');
  throwsMessage(() => evaluate('bmi', {age: 40.5, height: 170, weight: 70}), 'Ошибка в формате чисел');
  throwsMessage(() => evaluate('bmi', {age: 40, height: 170, weight: 0}), 'Рост и вес должны быть положительными');
  throwsMessage(() => evaluate('bmi', {age: 40, height: 0, weight: 70}), 'Рост и вес должны быть положительными');
  throwsMessage(() => evaluate('bmi', {age: 40, height: -170, weight: 70}), 'Рост и вес должны быть положительными');
});

// ---------------------------------------------------------------------------
console.log('\nSKF (GFR)');

test('CKD-EPI 2021: male 50 y, 1.0 mg/dL (88.4 umol/L), 70 kg, 170 cm', () => {
  const r = evaluate('skf', {formula: 0, sex: 0, age: 50, weight: 70, height: 170, creatinine: 88.4});
  eq(r.score, 'СКФ: 92 мл/мин/1.73м²');
  eq(r.interpretation, 'Стадия C1 (Высокая/оптимальная)');
  eq(r.recommendation, 'СКФ >90. Требуется наблюдение у нефролога при наличии заболевания почек.');
  eq(r.level, LEVEL.NONE);
  deepEq(r.details, ['Абсолютная СКФ: 96 мл/мин (ППТ: 1.82 м²)']);
  eq(r.scoreValue, null);
});

test('CKD-EPI 2021 female coefficients and creatinine units', () => {
  // Female 50 y, 0.8 mg/dL (70.72 umol/L) -> 89.71 -> rounds to 90 -> C1.
  let r = evaluate('skf', {formula: 0, sex: 1, age: 50, weight: 70, height: 170, creatinine: 70.72});
  eq(r.score, 'СКФ: 90 мл/мин/1.73м²');
  eq(r.interpretation, 'Стадия C1 (Высокая/оптимальная)');
  deepEq(r.details, ['Абсолютная СКФ: 94 мл/мин (ППТ: 1.82 м²)']);

  // Female 60 y, 1.2 mg/dL (106.08 umol/L) -> 51.82 -> 52 -> C3a.
  r = evaluate('skf', {formula: 0, sex: 1, age: 60, weight: 70, height: 170, creatinine: 106.08});
  eq(r.score, 'СКФ: 52 мл/мин/1.73м²');
  eq(r.interpretation, 'Стадия C3а (Умеренно сниженная)');
  eq(r.recommendation, 'СКФ 45-59. Необходимы профилактика и лечение осложнений ХБП.');
  eq(r.level, LEVEL.WARN);
  deepEq(r.details, ['Абсолютная СКФ: 54 мл/мин (ППТ: 1.82 м²)']);
});

test('MDRD: 79 for male 50 y / 1.0 mg/dL; hint without height and weight', () => {
  let r = evaluate('skf', {formula: 1, sex: 0, age: 50, creatinine: 88.4});
  eq(r.score, 'СКФ: 79 мл/мин/1.73м²');
  eq(r.interpretation, 'Стадия C2 (Незначительно сниженная)');
  eq(r.recommendation, 'СКФ 60-89. Требуется регулярная оценка скорости прогрессирования ХБП.');
  eq(r.level, LEVEL.INFO);
  deepEq(r.details, ['Укажите рост и вес для расчета абсолютной СКФ.']);

  r = evaluate('skf', {formula: 1, sex: 1, age: 50, creatinine: 88.4});
  eq(r.score, 'СКФ: 59 мл/мин/1.73м²');
  eq(r.interpretation, 'Стадия C3а (Умеренно сниженная)');
  deepEq(r.details, ['Укажите рост и вес для расчета абсолютной СКФ.']);

  r = evaluate('skf', {formula: 1, sex: 0, age: 50, weight: 70, height: 170, creatinine: 88.4});
  deepEq(r.details, ['Абсолютная СКФ: 83 мл/мин (ППТ: 1.82 м²)']);
});

test('Cockcroft-Gault: male 78, female 66, relative and absolute values', () => {
  // Male 60 y, 70 kg, 88.4 umol/L, 170 cm -> 77.82 -> 78; relative 74.
  let r = evaluate('skf', {formula: 2, sex: 0, age: 60, weight: 70, height: 170, creatinine: 88.4});
  eq(r.score, 'Клиренс креатинина: 78 мл/мин');
  eq(r.interpretation, 'Стадия ХБП не определяется по Cockcroft–Gault');
  eq(r.level, LEVEL.INFO);
  eq(r.recommendation, 'Кокрофт–Голт — клиренс креатинина для коррекции доз, а не eGFR. Для стадии ХБП выберите CKD-EPI 2021 или MDRD.');
  deepEq(r.details, ['Относительный: 74 мл/мин/1.73м² (ППТ: 1.82 м²)']);

  r = evaluate('skf', {formula: 2, sex: 1, age: 60, weight: 70, height: 170, creatinine: 88.4});
  eq(r.score, 'Клиренс креатинина: 66 мл/мин');
  eq(r.interpretation, 'Стадия ХБП не определяется по Cockcroft–Gault');
  deepEq(r.details, ['Относительный: 63 мл/мин/1.73м² (ППТ: 1.82 м²)']);
});

test('Cockcroft-Gault without height does not assign a CKD stage', () => {
  const r = evaluate('skf', {formula: 2, sex: 0, age: 60, weight: 70, creatinine: 88.4});
  eq(r.score, 'Клиренс креатинина: 78 мл/мин');
  eq(r.interpretation, 'Стадия ХБП не определяется по Cockcroft–Gault');
  eq(r.level, LEVEL.INFO);
  eq(r.recommendation, 'Кокрофт–Голт — клиренс креатинина для коррекции доз, а не eGFR. Для стадии ХБП выберите CKD-EPI 2021 или MDRD.');
  deepEq(r.details, ['Укажите рост и вес для расчета относительного клиренса.']);
});

test('Cockcroft-Gault never assigns a CKD stage, even when clearance is severely reduced', () => {
  // CG male 60 y 70 kg, no height: absolute = 5600 / (0.814 * creatinine).
  const cases = [
    [76.02, 90], [76.87, 89], [113.72, 60], [115.63, 59], [151.21, 45],
    [154.6, 44], [225.57, 30], [233.21, 29], [443.85, 15], [474.46, 14]
  ];
  for (const [creat, rounded] of cases) {
    const r = evaluate('skf', {formula: 2, sex: 0, age: 60, weight: 70, creatinine: creat});
    eq(r.score, 'Клиренс креатинина: ' + rounded + ' мл/мин', 'creat ' + creat);
    eq(r.interpretation, 'Стадия ХБП не определяется по Cockcroft–Gault', 'creat ' + creat);
    eq(r.level, LEVEL.INFO, 'creat ' + creat);
    assert.ok(!r.recommendation.includes('заместительной'), 'no RRT advice from CG');
  }
});

test('CKD-EPI stage boundaries at 90/60/45/30/15 use the rounded eGFR', () => {
  // Male 60 y; these creatinine values put the rounded relative eGFR on each
  // side of every stage boundary.
  const cases = [
    [84.86, 90, 'Стадия C1 (Высокая/оптимальная)', LEVEL.NONE],
    [85.65, 89, 'Стадия C2 (Незначительно сниженная)', LEVEL.INFO],
    [118.7, 60, 'Стадия C2 (Незначительно сниженная)', LEVEL.INFO],
    [120.36, 59, 'Стадия C3а (Умеренно сниженная)', LEVEL.WARN],
    [150.51, 45, 'Стадия C3а (Умеренно сниженная)', LEVEL.WARN],
    [153.32, 44, 'Стадия C3б (Существенно сниженная)', LEVEL.WARN],
    [210.04, 30, 'Стадия C3б (Существенно сниженная)', LEVEL.WARN],
    [215.96, 29, 'Стадия C4 (Резко сниженная)', LEVEL.DANGER],
    [369.22, 15, 'Стадия C4 (Резко сниженная)', LEVEL.DANGER],
    [390.32, 14, 'Стадия C5 (Терминальная почечная недостаточность)', LEVEL.DANGER]
  ];
  for (const [creat, rounded, stage, level] of cases) {
    const r = evaluate('skf', {formula: 0, sex: 0, age: 60, creatinine: creat});
    eq(r.score, 'СКФ: ' + rounded + ' мл/мин/1.73м²', 'creat ' + creat);
    eq(r.interpretation, stage, 'creat ' + creat);
    eq(r.level, level, 'creat ' + creat);
  }
});

test('C5 does not automatically indicate renal replacement therapy', () => {
  const r = evaluate('skf', {formula: 0, sex: 0, age: 60, creatinine: 390.32});
  eq(r.score, 'СКФ: 14 мл/мин/1.73м²');
  eq(r.interpretation, 'Стадия C5 (Терминальная почечная недостаточность)');
  eq(r.recommendation, 'СКФ <15 (почечная недостаточность). Обсудить с нефрологом; необходимость заместительной почечной терапии определяется клиникой, а не только СКФ.');
  assert.ok(!r.recommendation.includes('Показания к началу'));
});

test('SKF defaults: formula 0 (CKD-EPI) and sex 0 (male)', () => {
  const r = evaluate('skf', {age: 50, creatinine: 88.4});
  eq(r.score, 'СКФ: 92 мл/мин/1.73м²');
  eq(r.interpretation, 'Стадия C1 (Высокая/оптимальная)');
  deepEq(r.details, ['Укажите рост и вес для расчета абсолютной СКФ.']);
});

test('SKF does not apply adult eGFR formulas under 18', () => {
  for (const formula of [0, 1, 2]) {
    const r = evaluate('skf', {formula, age: 17, weight: 60, height: 170, creatinine: 88.4});
    eq(r.score, 'СКФ: --');
    eq(r.interpretation, 'Требуется педиатрическая формула eGFR');
    assert.ok(r.recommendation.includes('bedside Schwartz'));
    deepEq(r.details, []);
    eq(r.scoreValue, null);
    assert.ok(!r.interpretation.includes('C1'));
  }
  const adult = evaluate('skf', {formula: 0, age: 18, creatinine: 88.4});
  assert.ok(/^СКФ: \d+/.test(adult.score));
  assert.ok(!adult.interpretation.includes('педиатрическая'));
});

test('SKF validation mirrors the activity order and messages', () => {
  throwsMessage(() => evaluate('skf', {creatinine: 88.4, formula: 0}), 'Заполните возраст и креатинин');
  throwsMessage(() => evaluate('skf', {age: 50, formula: 0}), 'Заполните возраст и креатинин');
  throwsMessage(() => evaluate('skf', {age: 50, creatinine: 88.4, formula: 2}),
    'Для формулы Кокрофта-Голта необходим вес');
  throwsMessage(() => evaluate('skf', {age: 0, creatinine: 88.4, formula: 0}), 'Проверьте правильность ввода');
  throwsMessage(() => evaluate('skf', {age: 50, creatinine: 0, formula: 0}), 'Проверьте правильность ввода');
  throwsMessage(() => evaluate('skf', {age: 50, creatinine: 88.4, formula: 2, weight: 0}),
    'Проверьте правильность ввода');
  throwsMessage(() => evaluate('skf', {age: 50.5, creatinine: 88.4, formula: 0}), 'Ошибка в формате чисел');
});

// ---------------------------------------------------------------------------
console.log('\nInfusion');

test('standard dose: 0.1 ug/kg/min, 70 kg, 4 mg in 50 mL -> 5.3 mL/h', () => {
  const r = evaluate('infusion', {weight: 70, dose: 0.1, drug: 4, volume: 50});
  eq(r.score, 'Скорость инфузии: 5.3 мл/час');
  eq(r.interpretation, '');
  eq(r.recommendation, '');
  deepEq(r.details, []);
  eq(r.level, LEVEL.NONE);
  eq(r.scoreValue, null);
});

test('dose and concentration scaling matches InfusionCalculatorTest', () => {
  eq(evaluate('infusion', {weight: 70, dose: 0.1, drug: 50, volume: 50}).score,
    'Скорость инфузии: 0.4 мл/час');
  eq(evaluate('infusion', {weight: 70, dose: 0.5, drug: 50, volume: 50}).score,
    'Скорость инфузии: 2.1 мл/час');
  eq(evaluate('infusion', {weight: 70, dose: 0.5, drug: 50, volume: 100}).score,
    'Скорость инфузии: 4.2 мл/час');
  eq(evaluate('infusion', {weight: 70, dose: 0, drug: 50, volume: 50}).score,
    'Скорость инфузии: 0.0 мл/час');
  // 0.1 mg/kg/h = 1.6667 ug/kg/min -> 87.5 mL/h for 4 mg / 50 mL.
  eq(evaluate('infusion', {weight: 70, dose: 1.6666667, drug: 4, volume: 50}).score,
    'Скорость инфузии: 87.5 мл/час');
  // 4000 ug is the same as 4 mg; 154.3235835 lb is 70 kg (fields receive base units).
  const weightKg = (70 / 0.45359237) * 0.45359237;
  eq(evaluate('infusion', {weight: weightKg, dose: 0.1, drug: 4000 * 0.001, volume: 50}).score,
    'Скорость инфузии: 5.3 мл/час');
});

test('infusion validation mirrors "fill all fields" and "check values"', () => {
  throwsMessage(() => evaluate('infusion', {dose: 0.1, drug: 4, volume: 50}), 'Заполните все поля');
  throwsMessage(() => evaluate('infusion', {weight: 70, drug: 4, volume: 50}), 'Заполните все поля');
  throwsMessage(() => evaluate('infusion', {weight: 70, dose: 0.1, volume: 50}), 'Заполните все поля');
  throwsMessage(() => evaluate('infusion', {weight: 70, dose: 0.1, drug: 4}), 'Заполните все поля');
  throwsMessage(() => evaluate('infusion', {weight: 0, dose: 0.1, drug: 4, volume: 50}),
    'Проверьте правильность ввода');
  throwsMessage(() => evaluate('infusion', {weight: 70, dose: -0.1, drug: 4, volume: 50}),
    'Проверьте правильность ввода');
  throwsMessage(() => evaluate('infusion', {weight: 70, dose: 0.1, drug: 0, volume: 50}),
    'Проверьте правильность ввода');
  throwsMessage(() => evaluate('infusion', {weight: 70, dose: 0.1, drug: 4, volume: 0}),
    'Проверьте правильность ввода');
  throwsMessage(() => evaluate('infusion', {weight: 70, dose: 0.1, drug: 4, volume: Infinity}),
    'Проверьте правильность ввода');
  // UnitField turns infinite/invalid text into NaN, i.e. "not filled".
  throwsMessage(() => evaluate('infusion', {weight: Infinity, dose: 0.1, drug: 4, volume: 50}),
    'Заполните все поля');
});

// ---------------------------------------------------------------------------
console.log('\nLocalisation');

test('computed strings translate to English through tr()', () => {
  Shkala.setLanguage('en');
  try {
    let r = evaluate('caprini', {age: 0, weight: 80, height: 170});
    eq(r.score, 'Total score: 1');
    eq(r.interpretation, 'Risk level: Low');
    eq(r.recommendation, '⚠️ Low risk (about 1.5%)\nMechanical prophylaxis (pneumatic compression)');
    deepEq(r.details, [
      'BMI = 27.68 kg/m²',
      'Age: 0 points',
      'Obesity (body mass index > 25 kg/m²) (+1)',
      'Factors worth 1 point: 1 point'
    ]);

    r = evaluate('goldman', {mi: true});
    eq(r.interpretation, 'Risk class: Class II (moderate risk)');
    eq(r.recommendation, 'Complication probability: ~7%');

    r = evaluate('grace', {age: 0, hr: 0, sbp: 6, creat: 0, killip: 0});
    eq(r.interpretation, 'Low risk');
    eq(r.recommendation, 'In-hospital mortality < 1%');

    r = evaluate('bmi', {age: 40, height: 100, weight: 22});
    eq(r.score, 'BMI: 22');
    eq(r.interpretation, 'Category: Normal weight');
    eq(r.recommendation, 'Total risk: 0 points - Minimal risk');
    eq(r.details[0], 'Age score: +0 (Adult age (18–64 years) - risk 0)');

    r = evaluate('skf', {formula: 0, sex: 0, age: 50, weight: 70, height: 170, creatinine: 88.4});
    eq(r.score, 'GFR: 92 mL/min/1.73 m²');
    eq(r.interpretation, 'Stage C1 (High/optimal)');
    eq(r.recommendation, 'GFR >90. Follow-up by a nephrologist is required if kidney disease is present.');
    eq(r.details[0], 'Absolute GFR: 96 mL/min (BSA: 1.82 m²)');

    r = evaluate('infusion', {weight: 70, dose: 0.1, drug: 4, volume: 50});
    eq(r.score, 'Infusion rate: 5.3 mL/h');
  } finally {
    Shkala.setLanguage('ru');
  }
});

test('form labels and options localise when the script is loaded in English', () => {
  Shkala.setLanguage('en');
  delete require.cache[SCALE_FILE];
  require(SCALE_FILE);
  try {
    eq(field('caprini', 'age').placeholder, 'Select age');
    eq(field('caprini', 'age').options[0], '0–40 years, 0');
    eq(field('caprini', 'edema').label, 'Lower limb oedema (at present) (+1)');
    eq(field('goldman', 'mi').label, 'Myocardial infarction in the previous 6 months (+10)');
    eq(field('grace', 'age').placeholder, 'Select age');
    eq(field('grace', 'age').options[0], '< 30 years, 0');
    eq(field('bmi', 'age').label, 'Age (years):');
    eq(field('skf', 'formula').options[0], 'CKD-EPI (2021, creatinine)');
    eq(field('skf', 'height').hint, 'cm, optional');
    eq(field('infusion', 'dose').units[0].label, 'µg/kg/min');
    eq(def('caprini').calculateLabel, 'CALCULATE RISK');
    eq(def('bmi').calculateLabel, 'CALCULATE BMI');
    includes(def('caprini').source, 'Risk categories — ACCP 2012');
    // Computation still uses English outcome strings after the reload.
    eq(evaluate('caprini', {age: 0, weight: 70, height: 170}).interpretation, 'Risk level: Very low');
  } finally {
    Shkala.setLanguage('ru');
    delete require.cache[SCALE_FILE];
    require(SCALE_FILE);
  }
});

// ---------------------------------------------------------------------------
console.log('\n' + passed + ' passed, ' + failures.length + ' failed');
if (failures.length) {
  console.log('Failed tests:');
  for (const failure of failures) console.log('  - ' + failure.name);
  process.exitCode = 1;
}

{
  const small = evaluateRegistered('infusion', {weight: 50, dose: 0.01, drug: 100, volume: 50});
  const zero = evaluateRegistered('infusion', {weight: 50, dose: 0, drug: 100, volume: 50});
  if (!small.score.includes('< 0.05') || !zero.score.includes('0.0'))
    throw new Error('Positive sub-resolution infusion rate must be distinct from zero');
}
