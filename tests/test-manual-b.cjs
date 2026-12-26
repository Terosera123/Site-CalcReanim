'use strict';

/*
 * Node tests for Site/js/scale-manual-b.js:
 * APACHE II, SAPS II, SOFA, MODS, SMART-COP and PORT (PSI).
 * Run with: node tests/test-manual-b.cjs
 */

const assert = require('assert');
const path = require('path');
const h = require('./_load.cjs');

const Shkala = h.Shkala;
const { loadFiles, evaluateRegistered, buildManualValues } = h;
loadFiles(['scale-manual-b.js']);

const NONE = Shkala.LEVEL_NONE;
const INFO = Shkala.LEVEL_INFO;
const WARN = Shkala.LEVEL_WARN;
const DANGER = Shkala.LEVEL_DANGER;

let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    failures.push({ name, err });
    console.error('FAIL: ' + name);
    console.error('  ' + (err && err.message ? err.message : err));
  }
}

function eq(actual, expected, message) {
  assert.strictEqual(actual, expected, message);
}

function outcome(tag, overrides) {
  return evaluateRegistered(tag, overrides);
}

function expectError(tag, overrides, expectedMessage) {
  let caught = null;
  try {
    evaluateRegistered(tag, overrides);
  } catch (err) {
    caught = err;
  }
  assert.ok(caught, tag + ': expected an error ' + JSON.stringify(expectedMessage));
  eq(caught.message, expectedMessage, tag + ': error message');
}

function detail(o, prefix) {
  const line = o.details.find(function (x) { return x.indexOf(prefix) === 0; });
  assert.ok(line !== undefined,
    'missing detail prefix ' + JSON.stringify(prefix) + ' in ' + JSON.stringify(o.details));
  return line;
}

// GCS spinner indices → total (identical point tables for the glasgow_* and spinner_* arrays).
const GCS_EYE = [4, 3, 2, 1];
const GCS_MOTOR = [6, 5, 4, 3, 2, 1];
const GCS_VERBAL = [5, 4, 3, 2, 1];
const GCS_BY_SUM = {};
for (let e = 0; e < GCS_EYE.length; e++) {
  for (let m = 0; m < GCS_MOTOR.length; m++) {
    for (let v = 0; v < GCS_VERBAL.length; v++) {
      const sum = GCS_EYE[e] + GCS_MOTOR[m] + GCS_VERBAL[v];
      if (!GCS_BY_SUM[sum]) GCS_BY_SUM[sum] = { eye: e, motor: m, verbal: v };
    }
  }
}
function gcs(total) {
  assert.ok(GCS_BY_SUM[total], 'no GCS combination for ' + total);
  return Object.assign({}, GCS_BY_SUM[total]);
}

const TAGS = ['apache', 'saps', 'sofa', 'mods', 'smartcop', 'port'];

// ============================================================================
// Registration, field schema, defaults
// ============================================================================

test('all six manual scales are registered as legacy meta scales', function () {
  for (const tag of TAGS) {
    const meta = Shkala.scaleByTag(tag);
    assert.ok(meta, 'missing meta for ' + tag);
    eq(meta.legacy, true, tag + ' meta must be legacy');
    assert.ok(Shkala.manualScales[tag], 'missing manual definition for ' + tag);
    eq(Shkala.manualScales[tag].tag, tag);
  }
});

test('every field has a non-empty label/text and unique ids; source is filled', function () {
  for (const tag of TAGS) {
    const def = Shkala.manualScales[tag];
    assert.ok(Array.isArray(def.fields) && def.fields.length > 0, tag + ' fields');
    assert.strictEqual(typeof def.compute, 'function', tag + ' compute');
    assert.ok(typeof def.source === 'string' && def.source.length > 20, tag + ' source');
    const ids = new Set();
    for (const f of def.fields) {
      if (f.type === 'section') {
        assert.ok(typeof f.label === 'string' && f.label.length > 0, tag + ' section label');
        continue;
      }
      if (f.type === 'info') {
        assert.ok(typeof f.text === 'string' && f.text.length > 0, tag + ' info text');
        continue;
      }
      assert.ok(['check', 'choice', 'number'].indexOf(f.type) >= 0, tag + ' bad type ' + f.type);
      assert.ok(typeof f.id === 'string' && f.id.length > 0, tag + ' field id');
      assert.ok(!ids.has(f.id), tag + ' duplicate id ' + f.id);
      ids.add(f.id);
      assert.ok(typeof f.label === 'string' && f.label.length > 0, tag + ' label for ' + f.id);
      if (f.type === 'choice') {
        assert.ok(Array.isArray(f.options) && f.options.length > 0, tag + '.' + f.id + ' options');
        assert.ok(f.options.every(function (x) { return typeof x === 'string' && x.length > 0; }));
      }
      if (f.type === 'number') {
        assert.ok(f.optional === true || f.required === true,
          tag + '.' + f.id + ' must declare optional or required');
      }
    }
  }
});

test('sources mirror the Android screen citations', function () {
  eq(Shkala.manualScales.apache.source,
    'Knaus W.A. et al. APACHE II: a severity of disease classification system. Crit Care Med. 1985;13(10):818–829.');
  eq(Shkala.manualScales.saps.source,
    'Le Gall J.-R. et al. A new Simplified Acute Physiology Score (SAPS II). JAMA. 1993;270(24):2957–2963.');
  eq(Shkala.manualScales.sofa.source,
    'Vincent J.-L. et al. The SOFA score. Intensive Care Med. 1996;22(7):707–710.');
  eq(Shkala.manualScales.mods.source,
    'Marshall J.C. et al. Multiple organ dysfunction score. Crit Care Med. 1995;23(10):1638–1652.');
  eq(Shkala.manualScales.smartcop.source,
    'РЛС. Шкала SMART-COP. Charles P.G.P. et al., 2008.');
  eq(Shkala.manualScales.port.source,
    'Medsoftpro. Шкала PSI (PORT). Fine M.J. et al., 1997.');
});

test('calculate buttons use the Android layout labels', function () {
  eq(Shkala.manualScales.apache.calculateLabel, 'РАССЧИТАТЬ APACHE II');
  eq(Shkala.manualScales.saps.calculateLabel, 'РАССЧИТАТЬ SAPS II');
  eq(Shkala.manualScales.sofa.calculateLabel, 'РАССЧИТАТЬ SOFA');
  eq(Shkala.manualScales.mods.calculateLabel, 'РАССЧИТАТЬ MODS');
  eq(Shkala.manualScales.smartcop.calculateLabel, 'РАССЧИТАТЬ SMART-COP');
  eq(Shkala.manualScales.port.calculateLabel, 'РАССЧИТАТЬ PSI (PORT)');
});

test('intros and the SMART-COP oxygenation note come from the Android resources', function () {
  eq(Shkala.manualScales.saps.intro, Shkala.r('ui_use_the_worst_values_of_the_first_24_hours'));
  eq(Shkala.manualScales.smartcop.intro, Shkala.r('smartcop_intro'));
  eq(Shkala.manualScales.port.intro, Shkala.r('port_intro'));
  eq(Shkala.manualScales.apache.intro, undefined);
  eq(Shkala.manualScales.sofa.intro, undefined);
  eq(Shkala.manualScales.mods.intro, undefined);
  const info = Shkala.manualScales.smartcop.fields.find(function (f) { return f.type === 'info'; });
  assert.ok(info, 'SMART-COP oxygenation note');
  eq(info.text, Shkala.r('smartcop_oxygenation_note'));
  eq(info.tone, 'info');
});

test('APACHE II field order, required flags and defaults', function () {
  const def = Shkala.manualScales.apache;
  const ids = def.fields.filter(function (f) { return f.id; }).map(function (f) { return f.id; });
  eq(ids.join(','),
    'comorbidity,surgery,renalFailure,age,temperature,map,hr,rr,sodium,potassium,creatinine,' +
    'hematocrit,leukocytes,eye,motor,verbal,bloodGas,ph,bicarbonate,fio2,pao2,aaGradient');
  eq(def.fields.filter(function (f) { return f.required; }).map(function (f) { return f.id; }).join(','),
    'eye,motor,verbal');
  const numbers = def.fields.filter(function (f) { return f.type === 'number'; });
  eq(numbers.length, 14);
  assert.ok(numbers.every(function (f) { return f.optional === true; }), 'all APACHE numbers optional');
  const byId = {};
  for (const f of def.fields) if (f.id) byId[f.id] = f;
  assert.ok(byId.temperature.units && byId.temperature.units.length === 2, 'temperature unit toggle');
  eq(byId.temperature.unitPrefKey, 'UNIT_TEMPERATURE');
  assert.ok(byId.creatinine.units && byId.creatinine.units.length === 2, 'creatinine unit toggle');
  eq(byId.creatinine.unitPrefKey, 'UNIT_CREATININE');
  eq(byId.bloodGas.options.join('|'), Shkala.r('ui_available') + '|' + Shkala.r('ui_not_available'));
  eq(byId.fio2.options.join('|'),
    Shkala.r('ui_less_than_50_percent') + '|' + Shkala.r('ui_more_than_50_percent'));
  eq(byId.surgery.options.join('|'),
    [Shkala.r('unoperated_checkbox'), Shkala.r('ui_patient_after_emergency_surgery'),
      Shkala.r('ui_patient_after_elective_surgery')].join('|'));
  eq(byId.renalFailure.options.join('|'), Shkala.r('ui_no') + '|' + Shkala.r('ui_yes'));
  eq(byId.eye.options.length, 4);
  eq(byId.motor.options.length, 6);
  eq(byId.verbal.options.length, 5);

  const v = buildManualValues(def, { eye: 0, motor: 0, verbal: 0 });
  eq(v.checked('comorbidity'), false);
  eq(v.choice('surgery'), 0);       // Неоперированный пациент (default in the layout)
  eq(v.choice('renalFailure'), 0);  // Нет
  eq(v.choice('bloodGas'), 0);      // Доступен → pH shown
  eq(v.choice('fio2'), 0);          // Менее 50% → PaO2 shown
  eq(v.has('age'), false);          // optional number not supplied → absent
  eq(v.has('ph'), false);
});

test('APACHE II conditional visibility follows the two radio groups', function () {
  const def = Shkala.manualScales.apache;
  const byId = {};
  for (const f of def.fields) if (f.id) byId[f.id] = f;
  const at = function (choices) { return Shkala.values(choices, {}); };
  eq(byId.ph.when(at({ bloodGas: 0 })), true);
  eq(byId.ph.when(at({ bloodGas: 1 })), false);
  eq(byId.bicarbonate.when(at({ bloodGas: 0 })), false);
  eq(byId.bicarbonate.when(at({ bloodGas: 1 })), true);
  eq(byId.pao2.when(at({ fio2: 0 })), true);
  eq(byId.pao2.when(at({ fio2: 1 })), false);
  eq(byId.aaGradient.when(at({ fio2: 0 })), false);
  eq(byId.aaGradient.when(at({ fio2: 1 })), true);
});

test('SAPS II required spinners, optional defaults and intro', function () {
  const def = Shkala.manualScales.saps;
  const required = def.fields.filter(function (f) { return f.required; }).map(function (f) { return f.id; });
  eq(required.join(','),
    'age,hr,sbp,temp,paf,urine,bun,wbc,k,na,hco3,bili,eye,motor,verbal');
  const chronic = def.fields.find(function (f) { return f.id === 'chronic'; });
  const admission = def.fields.find(function (f) { return f.id === 'admission'; });
  assert.ok(!chronic.required && !admission.required, 'chronic/admission are optional spinners');
  eq(chronic.options.length, 4);
  eq(chronic.options[0], 'Нет, 0');
  eq(admission.options[0], 'Плановое хирургическое, 0');
  eq(def.fields.find(function (f) { return f.id === 'age'; }).placeholder, 'Выберите возраст');
  eq(def.fields.find(function (f) { return f.id === 'age'; }).options[0], 'До 40 лет, 0');
  const v = buildManualValues(def, {});
  eq(v.choice('chronic'), 0);
  eq(v.choice('admission'), 0);
  eq(v.choice('eye'), -1); // required spinner has no default
  eq(def.intro, 'Используйте НАИХУДШИЕ значения за первые 24 часа в ОРИТ. PaO2/FiO2 оценивается только у пациентов на ИВЛ или CPAP; если пациент не на ИВЛ/CPAP, выберите 0 баллов.');
});

test('SOFA required fields, unit toggles and remaining optional urine', function () {
  const def = Shkala.manualScales.sofa;
  eq(def.fields.filter(function (f) { return f.required; }).map(function (f) { return f.id; }).join(','),
    'pao2,fio2,platelets,bilirubin,creatinine,eye,motor,verbal,cardio');
  const byId = {};
  for (const f of def.fields) if (f.id) byId[f.id] = f;
  eq(byId.pao2.unitPrefKey, 'UNIT_PAO2');
  assert.ok(byId.pao2.units && byId.pao2.units.length === 2);
  eq(byId.bilirubin.unitPrefKey, 'UNIT_BILIRUBIN');
  assert.ok(byId.bilirubin.units && byId.bilirubin.units.length === 2);
  eq(byId.creatinine.unitPrefKey, 'UNIT_CREATININE');
  assert.ok(byId.creatinine.units && byId.creatinine.units.length === 2);
  assert.ok(!byId.platelets.optional && !byId.bilirubin.optional &&
    !byId.creatinine.optional && byId.urine.optional);
  eq(byId.urine.label, Shkala.r('sofa_urine_label'));
  eq(byId.urine.placeholder, Shkala.r('sofa_urine_hint'));
  eq(byId.fio2.min, 21);
  eq(byId.fio2.max, 100);
  eq(byId.verbal.label, Shkala.r('ui_verbal_responses')); // SOFA uses «Речевые реакции:»
  eq(byId.cardio.required, true);
  eq(byId.cardio.placeholder, 'Выберите вариант');
  eq(byId.cardio.options.length, 5);
  assert.ok(byId.cardio.options[0].startsWith('Нет гипотензии'));
  const v = buildManualValues(def, { eye: 0, motor: 0, verbal: 0, pao2: 450, fio2: 100 });
  eq(v.checked('respSupport'), false);
  eq(v.choice('cardio'), -1);
  eq(v.has('platelets'), false);
  eq(v.has('bilirubin'), false);
  eq(v.has('creatinine'), false);
  eq(v.has('urine'), false);
});

test('MODS required fields and GCS labels', function () {
  const def = Shkala.manualScales.mods;
  eq(def.fields.filter(function (f) { return f.required; }).map(function (f) { return f.id; }).join(','),
    'cardio,pao2,fio2,renal,hepatic,hematologic,eye,motor,verbal');
  const byId = {};
  for (const f of def.fields) if (f.id) byId[f.id] = f;
  eq(byId.fio2.min, 21);
  eq(byId.fio2.max, 100);
  eq(byId.verbal.label, Shkala.r('ui_verbal_response'));
  eq(byId.cardio.options.length, 5);
  eq(byId.cardio.options[0], 'PAR 10 и менее, 0');
  eq(byId.renal.options[0], 'Креатинин > 500 мкмоль/л, 4');
  eq(byId.hepatic.options[0], 'Билирубин > 240 мкмоль/л, 4');
  eq(byId.hematologic.options[0], 'Тромбоциты ≤ 20 ×10⁹/л, 4');
  const sections = def.fields.filter(function (f) { return f.type === 'section'; }).map(function (f) { return f.label; });
  eq(sections[0], Shkala.r('ui_n_2_respiratory_system'));
  eq(sections[1], Shkala.r('ui_n_6_nervous_system'));
  eq(sections[2], Shkala.r('ui_glasgow_coma_scale_gcs'));
});

test('SMART-COP fields, validation ranges and defaults', function () {
  const def = Shkala.manualScales.smartcop;
  eq(def.fields.filter(function (f) { return f.required; }).map(function (f) { return f.id; }).join(','),
    'age,rr');
  const byId = {};
  for (const f of def.fields) if (f.id) byId[f.id] = f;
  eq(byId.age.min, 0);
  eq(byId.age.max, 120);
  eq(byId.age.decimals, 0);
  eq(byId.rr.min, 0);
  eq(byId.rr.decimals, 0);
  eq(byId.spo2.max, 100);
  assert.ok(byId.pao2.optional && byId.spo2.optional && byId.pf.optional);
  eq(byId.sbp.label, Shkala.r('smartcop_cb_sbp'));
  eq(byId.ph.label, Shkala.r('smartcop_cb_ph'));
  eq(byId.pao2.label, Shkala.r('smartcop_pao2_label'));
  eq(byId.spo2.label, 'SpO₂ (%)');
  eq(byId.pf.label, 'PaO₂/FiO₂');
  eq(def.fields.filter(function (f) { return f.type === 'check'; }).length, 6);

  const v = buildManualValues(def, { age: 40, rr: 18 });
  for (const id of ['sbp', 'multilobar', 'albumin', 'hr', 'confusion', 'ph']) {
    eq(v.checked(id), false, id + ' default');
  }
  eq(v.has('pao2'), false);
  eq(v.has('spo2'), false);
  eq(v.has('pf'), false);
});

test('PORT fields, defaults and risk-factor labels', function () {
  const def = Shkala.manualScales.port;
  eq(def.fields.filter(function (f) { return f.required; }).map(function (f) { return f.id; }).join(','), 'age');
  const byId = {};
  for (const f of def.fields) if (f.id) byId[f.id] = f;
  eq(byId.sex.options.join('|'), Shkala.r('port_male') + '|' + Shkala.r('port_female'));
  eq(byId.age.min, 0);
  eq(byId.age.max, 120);
  eq(byId.age.decimals, 0);
  eq(byId.neoplasm.label, Shkala.r('port_cb_neoplasm'));
  eq(byId.effusion.label, Shkala.r('port_cb_effusion'));
  eq(def.fields.filter(function (f) { return f.type === 'check'; }).length, 18);

  const v = buildManualValues(def, { age: 70 });
  eq(v.choice('sex'), 0); // male by default, like rgSex.check(R.id.rb_male)
  for (const id of ['nursingHome', 'neoplasm', 'liver', 'heartFailure', 'cerebrovascular', 'renal',
    'alteredMental', 'rr30', 'sbp90', 'temperature', 'pulse125', 'ph', 'bun', 'sodium',
    'glucose', 'hct', 'hypoxia', 'effusion']) {
    eq(v.checked(id), false, id + ' default');
  }
});

// ============================================================================
// APACHE II
// ============================================================================

function apache(extra) {
  return Object.assign({ eye: 0, motor: 0, verbal: 0 }, extra || {});
}
function apacheScore(extra) {
  return outcome('apache', apache(extra)).scoreValue;
}

test('APACHE II: default GCS 15 gives 0 points and the minimal-risk wording', function () {
  const o = outcome('apache', apache({}));
  eq(o.score, 'Общий балл APACHE II: 0');
  eq(o.scoreValue, 0);
  eq(o.interpretation, 'Минимальный риск (<10%)');
  eq(o.recommendation, '');
  eq(o.level, NONE);
  eq(o.details.length, 14);
  eq(o.details.join('\n'), [
    'Возраст: 0 б.',
    'Хроническая патология: 0 б.',
    'Температура: 0 б.',
    'Среднее АД: 0 б.',
    'ЧСС: 0 б.',
    'ЧД: 0 б.',
    'Оксигенация: 0 б.',
    'КЩС: 0 б.',
    'Натрий: 0 б.',
    'Калий: 0 б.',
    'Креатинин: 0 б.',
    'Гематокрит: 0 б.',
    'Лейкоциты: 0 б.',
    'ШКГ: 15 (дефицит 0)'
  ].join('\n'));
  assert.ok(!o.details.join('\n').includes('САД:'), 'the MAP line must not say САД');
});

test('APACHE II: reference patient from ApacheIiCalculatorTest totals 36 and is EXTREME', function () {
  const o = outcome('apache', apache(Object.assign({
    age: 70, temperature: 39.0, map: 60, hr: 130, rr: 30,
    pao2: 60, ph: 7.20, sodium: 155, potassium: 6.0,
    creatinine: 176.8, hematocrit: 50, leukocytes: 20
  }, gcs(10))));
  eq(o.scoreValue, 36);
  eq(o.score, 'Общий балл APACHE II: 36');
  eq(o.interpretation, 'Крайне высокий риск летальности (>80%)');
  eq(o.level, DANGER);
  eq(o.details.join('\n'), [
    'Возраст: 5 б.',
    'Хроническая патология: 0 б.',
    'Температура: 3 б.',
    'Среднее АД: 2 б.',
    'ЧСС: 2 б.',
    'ЧД: 1 б.',
    'Оксигенация: 3 б.',
    'КЩС: 3 б.',
    'Натрий: 2 б.',
    'Калий: 3 б.',
    'Креатинин: 3 б.',
    'Гематокрит: 2 б.',
    'Лейкоциты: 2 б.',
    'ШКГ: 10 (дефицит 5)'
  ].join('\n'));
  eq(o.recommendation, '');
});

test('APACHE II: age bands (44/45, 54/55, 64/65, 74/75)', function () {
  const bands = [[44, 0], [45, 2], [54, 2], [55, 3], [64, 3], [65, 5], [74, 5], [75, 6]];
  for (const [age, pts] of bands) eq(apacheScore({ age }), pts, 'age ' + age);
  eq(apacheScore({ age: 0 }), 0);
  eq(apacheScore({ age: -5 }), 0);
  eq(apacheScore({ age: 70.5 }), 0, 'fractional age is rejected by parseIntSafe');
});

test('APACHE II: chronic health points depend on comorbidity and surgery', function () {
  eq(apacheScore({ comorbidity: true, surgery: 0 }), 5); // unoperated
  eq(apacheScore({ comorbidity: true, surgery: 1 }), 5); // emergency
  eq(apacheScore({ comorbidity: true, surgery: 2 }), 2); // elective
  eq(apacheScore({ comorbidity: true }), 5);             // default = unoperated
  eq(apacheScore({ comorbidity: false, surgery: 2 }), 0);
  eq(apacheScore({ surgery: 2 }), 0);
});

test('APACHE II: temperature bands', function () {
  const cases = [
    [29.9, 4], [30.0, 3], [31.9, 3], [32.0, 2], [33.9, 2], [34.0, 1], [35.9, 1],
    [36.0, 0], [38.4, 0], [38.5, 1], [38.9, 1], [39.0, 3], [40.9, 3], [41.0, 4]
  ];
  for (const [value, pts] of cases) {
    const o = outcome('apache', apache({ temperature: value }));
    eq(o.scoreValue, pts, 'temperature ' + value);
    eq(detail(o, 'Температура: '), 'Температура: ' + pts + ' б.');
  }
  eq(apacheScore({ temperature: 0 }), 0);
  eq(apacheScore({ temperature: -5 }), 0);
  eq(apacheScore({}), 0, 'blank temperature');
});

test('APACHE II: mean arterial pressure bands', function () {
  const cases = [
    [49, 4], [50, 2], [69, 2], [70, 0], [109, 0], [110, 2], [129, 2], [130, 3], [159, 3], [160, 4]
  ];
  for (const [value, pts] of cases) {
    const o = outcome('apache', apache({ map: value }));
    eq(o.scoreValue, pts, 'MAP ' + value);
    eq(detail(o, 'Среднее АД: '), 'Среднее АД: ' + pts + ' б.');
  }
  eq(apacheScore({ map: 70.5 }), 0, 'fractional MAP is rejected by parseIntSafe');
  eq(apacheScore({ map: 0 }), 0);
});

test('APACHE II: heart rate bands', function () {
  const cases = [
    [39, 4], [40, 3], [54, 3], [55, 2], [69, 2], [70, 0], [109, 0],
    [110, 2], [139, 2], [140, 3], [179, 3], [180, 4]
  ];
  for (const [value, pts] of cases) eq(apacheScore({ hr: value }), pts, 'HR ' + value);
});

test('APACHE II: respiratory rate bands', function () {
  const cases = [
    [0, 4], [5, 4], [6, 2], [9, 2], [10, 1], [11, 1], [12, 0], [24, 0],
    [25, 1], [34, 1], [35, 3], [49, 3], [50, 4]
  ];
  for (const [value, pts] of cases) eq(apacheScore({ rr: value }), pts, 'RR ' + value);
});

test('APACHE II: PaO2 oxygenation bands and FiO2 routing', function () {
  const pao2 = [[54, 4], [55, 3], [60, 3], [61, 1], [69, 1], [70, 1], [71, 0]];
  for (const [value, pts] of pao2) eq(apacheScore({ pao2: value }), pts, 'PaO2 ' + value);

  // fio2 = 1 ("Более 50%") switches to the A-a gradient.
  const aag = [[199, 0], [200, 2], [349, 2], [350, 3], [499, 3], [500, 4]];
  for (const [value, pts] of aag) {
    eq(apacheScore({ fio2: 1, aaGradient: value }), pts, 'A-a ' + value);
  }
  eq(apacheScore({ fio2: 1, aaGradient: 0 }), 0);
  eq(apacheScore({ fio2: 1, pao2: 50 }), 0, 'PaO2 ignored when FiO2 > 50%');
  eq(apacheScore({ fio2: 1, pao2: 50, aaGradient: 199 }), 0);
  eq(apacheScore({ fio2: 0, pao2: 70, aaGradient: 500 }), 1, 'A-a ignored when FiO2 < 50%');
  eq(apacheScore({ fio2: 0, pao2: 54, aaGradient: 199 }), 4);
});

test('APACHE II: pH bands and blood-gas routing', function () {
  const ph = [
    [7.14, 4], [7.15, 3], [7.24, 3], [7.25, 2], [7.32, 2], [7.33, 0],
    [7.49, 0], [7.50, 1], [7.59, 1], [7.60, 3], [7.69, 3], [7.70, 4]
  ];
  for (const [value, pts] of ph) eq(apacheScore({ ph: value }), pts, 'pH ' + value);

  // bloodGas = 1 ("Не доступен") switches to bicarbonate.
  const hco3 = [
    [14.9, 4], [15, 3], [17.9, 3], [18, 2], [21.9, 2], [22, 0],
    [31.9, 0], [32, 1], [40.9, 1], [41, 3], [51.9, 3], [52, 4]
  ];
  for (const [value, pts] of hco3) eq(apacheScore({ bloodGas: 1, bicarbonate: value }), pts, 'HCO3 ' + value);

  eq(apacheScore({ bloodGas: 1, ph: 7.0 }), 0, 'pH ignored when blood gas unavailable');
  eq(apacheScore({ bloodGas: 0, bicarbonate: 52 }), 0, 'bicarbonate ignored when blood gas available');
  eq(apacheScore({ bloodGas: 1, ph: 7.0, bicarbonate: 24 }), 0);
  eq(apacheScore({ bloodGas: 0, ph: 7.20, bicarbonate: 52 }), 3);
});

test('APACHE II: sodium bands', function () {
  const cases = [
    [110, 4], [111, 3], [119, 3], [120, 2], [129, 2], [130, 0],
    [149, 0], [150, 1], [154, 1], [155, 2], [159, 2], [160, 3], [179, 3], [180, 4]
  ];
  for (const [value, pts] of cases) eq(apacheScore({ sodium: value }), pts, 'Na ' + value);
  eq(apacheScore({ sodium: 140.5 }), 0, 'fractional sodium is rejected by parseIntSafe (not 1405)');
});

test('APACHE II: potassium bands', function () {
  const cases = [
    [2.4, 4], [2.5, 2], [2.9, 2], [3.0, 1], [3.4, 1], [3.5, 0],
    [5.4, 0], [5.5, 1], [5.9, 1], [6.0, 3], [6.9, 3], [7.0, 4]
  ];
  for (const [value, pts] of cases) eq(apacheScore({ potassium: value }), pts, 'K ' + value);
  eq(apacheScore({ potassium: 4.5 }), 0, 'normal potassium is 0 points');
});

test('APACHE II: creatinine mg/dL bands in mkmol/L, with epsilon at unit boundaries', function () {
  const noArf = [
    [123.76, 0],  // 1.4 mg/dL
    [132.6, 2],   // 1.5 mg/dL
    [167.96, 2],  // 1.9 mg/dL
    [176.8, 3],   // 2.0 mg/dL
    [300.56, 3],  // 3.4 mg/dL
    [309.4, 4],   // 3.5 mg/dL
    [53.04, 0],   // 0.6 mg/dL
    [53.03, 2],
    [132.5, 0],
    [176.7, 2],
    [309.3, 3]
  ];
  for (const [value, pts] of noArf) eq(apacheScore({ creatinine: value }), pts, 'creatinine ' + value + ' no ARF');

  eq(apacheScore({ creatinine: 132.6, renalFailure: 1 }), 4, 'acute renal failure doubles 2 → 4');
  eq(apacheScore({ creatinine: 309.4, renalFailure: 1 }), 8, 'acute renal failure doubles 4 → 8');
  eq(apacheScore({ creatinine: 132.5, renalFailure: 1 }), 0);
  eq(apacheScore({ creatinine: 0 }), 0);
  eq(apacheScore({ creatinine: -10, renalFailure: 1 }), 0);
});

test('APACHE II: haematocrit bands', function () {
  const cases = [
    [19.9, 4], [20.0, 2], [29.9, 2], [30.0, 0], [45.9, 0],
    [46.0, 1], [49.9, 1], [50.0, 2], [59.9, 2], [60.0, 4]
  ];
  for (const [value, pts] of cases) eq(apacheScore({ hematocrit: value }), pts, 'Hct ' + value);
});

test('APACHE II: leukocyte bands (non-monotonic original table)', function () {
  const cases = [
    [0.9, 4], [1.0, 2], [2.9, 2], [3.0, 0], [14.9, 0],
    [15.0, 1], [19.9, 1], [20.0, 2], [39.9, 2], [40.0, 4]
  ];
  for (const [value, pts] of cases) eq(apacheScore({ leukocytes: value }), pts, 'WBC ' + value);
});

test('APACHE II: GCS sum, deficit and required GCS validation', function () {
  eq(outcome('apache', apache(gcs(15))).scoreValue, 0);
  eq(outcome('apache', apache(gcs(10))).scoreValue, 5);
  eq(outcome('apache', apache(gcs(3))).scoreValue, 12);
  eq(detail(outcome('apache', apache(gcs(3))), 'ШКГ: '), 'ШКГ: 3 (дефицит 12)');

  const msg = 'Пожалуйста, выберите все значения ШКГ';
  expectError('apache', {}, msg); // all three required choices default to -1 in the harness
  expectError('apache', { eye: 0, motor: 0 }, msg);
  expectError('apache', { eye: 0, motor: 0, verbal: -1 }, msg);
  expectError('apache', { eye: 9, motor: 0, verbal: 0 }, msg);
});

test('APACHE II: invalid negatives and blanks contribute 0; explicit RR 0 scores 4', function () {
  const zeros = {
    temperature: 0, map: 0, hr: 0, sodium: 0, potassium: 0,
    creatinine: 0, hematocrit: 0, leukocytes: 0, pao2: 0, ph: 0
  };
  eq(apacheScore(zeros), 0);
  eq(apacheScore({ rr: 0 }), 4);
  eq(apacheScore({ temperature: -1, map: -1, hr: -1, rr: -1, sodium: -1,
    potassium: -1, creatinine: -1, hematocrit: -1, leukocytes: -1, pao2: -1, ph: -1 }), 0);
});

test('APACHE II: risk thresholds, wording and levels', function () {
  const cases = [
    [9, { age: 75 }, 12, 'Минимальный риск (<10%)', NONE],
    [10, { age: 75 }, 11, 'Низкий риск (10–20%)', NONE],
    [14, { age: 75, temperature: 39 }, 10, 'Низкий риск (10–20%)', NONE],
    [15, { age: 75, temperature: 39 }, 9, 'Умеренный риск (20–30%)', WARN],
    [19, { age: 75, temperature: 41, map: 160 }, 10, 'Умеренный риск (20–30%)', WARN],
    [20, { age: 75, temperature: 41, map: 160 }, 9, 'Повышенный риск (30–50%)', WARN],
    [24, { age: 75, temperature: 41, map: 160, hr: 180 }, 9, 'Повышенный риск (30–50%)', WARN],
    [25, { age: 75, temperature: 41, map: 160, hr: 180 }, 8, 'Высокий риск (50–70%)', DANGER],
    [29, { age: 75, temperature: 41, map: 160, hr: 180, rr: 50 }, 8, 'Высокий риск (50–70%)', DANGER],
    [30, { age: 75, temperature: 41, map: 160, hr: 180, rr: 50 }, 7, 'Очень высокий риск (70–80%)', DANGER],
    [34, { age: 75, temperature: 41, map: 160, hr: 180, rr: 50, pao2: 60 }, 6, 'Очень высокий риск (70–80%)', DANGER],
    [35, { age: 75, temperature: 41, map: 160, hr: 180, rr: 50, pao2: 60 }, 5, 'Крайне высокий риск летальности (>80%)', DANGER]
  ];
  for (const [total, fields, g, text, level] of cases) {
    const o = outcome('apache', apache(Object.assign({}, fields, gcs(g))));
    eq(o.scoreValue, total, 'APACHE total ' + total);
    eq(o.interpretation, text, 'APACHE text ' + total);
    eq(o.level, level, 'APACHE level ' + total);
    eq(o.score, 'Общий балл APACHE II: ' + total);
  }
});

// ============================================================================
// SAPS II
// ============================================================================

const SAPS_DEFAULTS = {
  age: 0, hr: 0, sbp: 0, temp: 0, paf: 0, urine: 0, bun: 0, wbc: 0, k: 0,
  na: 0, hco3: 0, bili: 0, eye: 0, motor: 0, verbal: 0
};
function saps(extra) {
  return Object.assign({}, SAPS_DEFAULTS, extra || {});
}
function sapsExpectedPercent(total) {
  const logit = -7.7631 + 0.0737 * total + 0.9971 * Math.log(total + 1.0);
  return Math.exp(logit) / (1.0 + Math.exp(logit)) * 100.0;
}

test('SAPS II: all-zero valid selections give 0 points, GCS 15 and <1% mortality', function () {
  const o = outcome('saps', saps({}));
  eq(o.score, 'Балл SAPS II: 0');
  eq(o.scoreValue, 0);
  eq(o.interpretation, 'Прогнозируемая летальность: <1%');
  eq(o.recommendation, '');
  eq(o.level, NONE);
  eq(o.details.length, 0);
});

test('SAPS II: every spinner index carries the score from the Android array', function () {
  const single = {
    age: [0, 7, 12, 15, 16, 18],
    hr: [0, 2, 4, 7, 11],
    sbp: [0, 2, 5, 13],
    temp: [0, 3],
    paf: [0, 6, 9, 11],
    urine: [0, 4, 11],
    bun: [0, 6, 10],
    wbc: [0, 3, 12],
    k: [0, 3],
    na: [0, 1, 5],
    hco3: [0, 3, 6],
    bili: [0, 4, 9],
    chronic: [0, 9, 10, 17],
    admission: [0, 6, 8]
  };
  for (const id of Object.keys(single)) {
    single[id].forEach(function (pts, idx) {
      eq(outcome('saps', saps({ [id]: idx })).scoreValue, pts, id + '[' + idx + ']');
    });
  }
});

test('SAPS II: temperature <39°C scores 0 and >=39°C scores 3', function () {
  const temp = Shkala.manualScales.saps.fields.find(function (f) { return f.id === 'temp'; });
  assert.deepStrictEqual(temp.options, ['<39.0°C, 0', '≥39.0°C, 3']);
  eq(outcome('saps', saps({ temp: 0 })).scoreValue, 0);
  eq(outcome('saps', saps({ temp: 1 })).scoreValue, 3);
});

test('SAPS II: GCS bands contribute 0/5/7/13/26', function () {
  const expected = {
    15: 0, 14: 0, 13: 5, 12: 5, 11: 5, 10: 7, 9: 7,
    8: 13, 7: 13, 6: 13, 5: 26, 4: 26, 3: 26
  };
  for (let total = 3; total <= 15; total++) {
    const o = outcome('saps', Object.assign(saps({}), gcs(total)));
    eq(o.scoreValue, expected[total], 'GCS ' + total);
  }
});

test('SAPS II: reference totals 29/40/52/64/77 reproduce the published mortality curve', function () {
  const cases = [
    [29, Object.assign(saps({ temp: 1 }), gcs(3)), 10],
    [40, saps({ age: 5, wbc: 2, bili: 2, na: 1 }), 25],
    [52, saps({ age: 5, hr: 4, sbp: 3, bun: 2 }), 50],
    [64, saps({ age: 5, sbp: 3, paf: 3, urine: 2, bun: 2, na: 1 }), 75],
    [77, Object.assign(saps({ age: 5, hr: 4, sbp: 3, bili: 2 }), gcs(3)), 90]
  ];
  for (const [total, overrides, approx] of cases) {
    const o = outcome('saps', overrides);
    eq(o.scoreValue, total, 'SAPS total ' + total);
    eq(o.score, 'Балл SAPS II: ' + total);
    const expected = sapsExpectedPercent(total).toFixed(1);
    eq(o.interpretation, 'Прогнозируемая летальность: ' + expected + '%');
    const pct = parseFloat(expected);
    assert.ok(Math.abs(pct - approx) <= 1.0, 'published curve point ' + total + ': ' + pct + ' vs ' + approx);
  }
});

test('SAPS II: maximum 163 points yields 100.0% and DANGER', function () {
  const o = outcome('saps', saps({
    age: 5, hr: 4, sbp: 3, temp: 1, paf: 3, urine: 2, bun: 2, wbc: 2,
    k: 1, na: 2, hco3: 2, bili: 2, chronic: 3, admission: 2
  }));
  // GCS stays 15 → 0 points; swap it for GCS 3 (+26) and drop something else with the same weight.
  const withWorstGcs = outcome('saps', Object.assign(saps({
    age: 5, hr: 4, sbp: 3, temp: 1, paf: 3, urine: 2, bun: 2, wbc: 2,
    k: 1, na: 2, hco3: 2, bili: 2, chronic: 3, admission: 2
  }), gcs(3)));
  eq(o.scoreValue, 137, 'without GCS deficit');
  eq(withWorstGcs.scoreValue, 163);
  eq(withWorstGcs.score, 'Балл SAPS II: 163');
  eq(withWorstGcs.interpretation, 'Прогнозируемая летальность: 100.0%');
  eq(withWorstGcs.level, DANGER);
});

test('SAPS II: mortality colour/level mapping at the 1%, 20% and 50% boundaries', function () {
  const cases = [
    // total, expected level, expected interpretation
    [10, NONE, 'Прогнозируемая летальность: 1.0%'], // 0.96% < 1% => <1% text
    [11, INFO, 'Прогнозируемая летальность: 1.1%'],
    [37, INFO, 'Прогнозируемая летальность: 19.6%'],
    [38, WARN, 'Прогнозируемая летальность: 21.3%'],
    [51, WARN, 'Прогнозируемая летальность: 48.4%'],
    [52, DANGER, 'Прогнозируемая летальность: 50.7%']
  ];
  // total 10/11 are multiples of 10/1 from bun=10, na=1 (GCS 15).
  const overrides = [
    saps({ bun: 2 }),
    saps({ bun: 2, na: 1 }),
    Object.assign(saps({ hr: 4 }), gcs(3)),             // 11 + 26
    Object.assign(saps({ wbc: 2 }), gcs(3)),            // 12 + 26
    Object.assign(saps({ age: 5, hr: 3 }), gcs(3)),     // 25 + 26
    saps({ age: 5, hr: 4, sbp: 3, bun: 2 })             // 52
  ];
  cases.forEach(function (row, i) {
    const o = outcome('saps', overrides[i]);
    eq(o.scoreValue, row[0], 'SAPS boundary total ' + row[0]);
    eq(o.level, row[1], 'SAPS boundary level ' + row[0]);
    if (row[0] === 10) {
      eq(o.interpretation, 'Прогнозируемая летальность: <1%');
    } else {
      eq(o.interpretation, row[2], 'SAPS boundary text ' + row[0]);
    }
  });
});

test('SAPS II: missing or out-of-range required spinners are rejected', function () {
  const msg = 'Пожалуйста, заполните все поля';
  expectError('saps', {}, msg);
  expectError('saps', saps({ eye: -1 }), msg);
  expectError('saps', saps({ age: 99 }), msg);
  expectError('saps', saps({ urine: -1 }), msg);
});

// ============================================================================
// SOFA
// ============================================================================

const SOFA_DEFAULTS = {
  eye: 0, motor: 0, verbal: 0, pao2: 450, fio2: 100,
  platelets: 150, bilirubin: 20, creatinine: 88.4, cardio: 0
};
function sofa(extra) {
  return Object.assign({}, SOFA_DEFAULTS, extra || {});
}
function sofaScore(extra) {
  return outcome('sofa', sofa(extra)).scoreValue;
}

test('SOFA: all-zero baseline gives 0 points, low risk and all six descriptions', function () {
  const o = outcome('sofa', sofa({}));
  eq(o.score, 'Общий балл SOFA: 0');
  eq(o.scoreValue, 0);
  eq(o.interpretation, '✅ НИЗКИЙ РИСК (<10%)');
  eq(o.recommendation, '');
  eq(o.level, NONE);
  eq(o.details.join('\n'), [
    'Состояние сознания: Ясное сознание (GCS: 15)',
    '• Дыхание: Норма (PaO2/FiO2 ≥ 400)',
    '• Нервная система: Ясное сознание (ШКГ 15)',
    '• Сердечно-сосудистая: Норма (АДср ≥70 mmHg)',
    '• Печень: Норма (<1.2 мг/дл / ≤20 мкмоль/л)',
    '• Коагуляция: Норма (≥150)',
    '• Почки: Норма (креатинин <1.2 мг/дл / ≤106 мкмоль/л, диурез ≥500 мл/сут)'
  ].join('\n'));
});

test('SOFA: respiratory bands with and without respiratory support', function () {
  const withSupport = [[50, 4], [150, 3], [250, 2], [350, 1], [450, 0]];
  for (const [pao2, pts] of withSupport) {
    eq(sofaScore({ pao2: pao2, fio2: 100, respSupport: true }), pts, 'support PaO2 ' + pao2);
  }
  const withoutSupport = [[50, 2], [150, 2], [250, 2], [350, 1], [450, 0]];
  for (const [pao2, pts] of withoutSupport) {
    eq(sofaScore({ pao2: pao2, fio2: 100, respSupport: false }), pts, 'no support PaO2 ' + pao2);
  }
  // Exact integer boundaries (< 100, < 200, < 300, < 400).
  eq(sofaScore({ pao2: 99, fio2: 100, respSupport: true }), 4);
  eq(sofaScore({ pao2: 100, fio2: 100, respSupport: true }), 3);
  eq(sofaScore({ pao2: 199, fio2: 100, respSupport: true }), 3);
  eq(sofaScore({ pao2: 200, fio2: 100, respSupport: true }), 2);
  eq(sofaScore({ pao2: 299, fio2: 100, respSupport: true }), 2);
  eq(sofaScore({ pao2: 300, fio2: 100, respSupport: true }), 1);
  eq(sofaScore({ pao2: 399, fio2: 100, respSupport: true }), 1);
  eq(sofaScore({ pao2: 400, fio2: 100, respSupport: true }), 0);
  // FiO2 enters as a percentage: 90 / 40 = 225 → < 300 → 2 points.
  eq(sofaScore({ pao2: 90, fio2: 40, respSupport: false }), 2);
  eq(sofaScore({ pao2: 90, fio2: 40, respSupport: true }), 2);
  eq(sofaScore({ pao2: 70, fio2: 40, respSupport: true }), 3); // 175 → < 200
});

test('SOFA: neurological bands and description wording', function () {
  const cases = [
    [15, 0, 'Ясное сознание (ШКГ 15)'],
    [14, 1, 'Оглушение (ШКГ 13-14)'],
    [13, 1, 'Оглушение (ШКГ 13-14)'],
    [12, 2, 'Сопор (ШКГ 10-12)'],
    [10, 2, 'Сопор (ШКГ 10-12)'],
    [9, 3, 'Кома (ШКГ 6-9)'],
    [6, 3, 'Кома (ШКГ 6-9)'],
    [5, 4, 'Глубокая кома (ШКГ < 6)'],
    [3, 4, 'Глубокая кома (ШКГ < 6)']
  ];
  for (const [g, pts, desc] of cases) {
    const o = outcome('sofa', sofa(gcs(g)));
    eq(o.scoreValue, pts, 'SOFA GCS ' + g);
    eq(detail(o, '• Нервная система: '), '• Нервная система: ' + desc);
  }
});

test('SOFA: coma level line follows GcsCalculator.consciousnessFor', function () {
  const cases = [
    [15, 'Ясное сознание'], [14, 'Оглушение'], [13, 'Оглушение'],
    [12, 'Сопор'], [9, 'Сопор'], [8, 'Кома'], [4, 'Кома'], [3, 'Глубокая кома']
  ];
  for (const [g, status] of cases) {
    const o = outcome('sofa', sofa(gcs(g)));
    eq(detail(o, 'Состояние сознания: '),
      'Состояние сознания: ' + status + ' (GCS: ' + g + ')', 'coma status GCS ' + g);
  }
});

test('SOFA: liver (bilirubin) bands in mkmol/L with exact description bounds', function () {
  const cases = [
    [0, 0], [17, 0], [19, 0], [20, 0], [21, 1], [34, 1], [35, 2],
    [102, 2], [103, 3], [205, 3], [206, 4]
  ];
  for (const [bili, pts] of cases) {
    const o = outcome('sofa', sofa({ bilirubin: bili }));
    eq(o.scoreValue, pts, 'bilirubin ' + bili);
  }
  let o = outcome('sofa', sofa({ bilirubin: 20 }));
  assert.ok(detail(o, '• Печень: ').includes('≤20 мкмоль/л'));
  o = outcome('sofa', sofa({ bilirubin: 21 }));
  assert.ok(detail(o, '• Печень: ').includes('21-34 мкмоль/л'));
  o = outcome('sofa', sofa({ bilirubin: 103 }));
  assert.ok(detail(o, '• Печень: ').includes('103-205 мкмоль/л'));
  o = outcome('sofa', sofa({ bilirubin: 206 }));
  assert.ok(detail(o, '• Печень: ').includes('≥206 мкмоль/л'));
});

test('SOFA: coagulation bands, including zero platelets as severe thrombocytopenia', function () {
  const cases = [
    [150, 0], [149, 1], [100, 1], [99, 2], [50, 2], [49, 3], [20, 3], [19, 4], [0, 4]
  ];
  for (const [plt, pts] of cases) {
    const o = outcome('sofa', sofa({ platelets: plt }));
    eq(o.scoreValue, pts, 'platelets ' + plt);
  }
  const zero = outcome('sofa', sofa({ platelets: 0 }));
  eq(zero.scoreValue, 4, 'explicit zero platelets score 4');
  assert.ok(detail(zero, '• Коагуляция: ').includes('Тяжелая тромбоцитопения'));
  expectError('sofa', sofa({ platelets: -10 }),
    Shkala.r('scale_field_required', Shkala.r('ui_platelets_10_l')));
});

test('SOFA: renal creatinine bands in mkmol/L with exact description bounds', function () {
  const cases = [
    [106, 0], [107, 1], [176, 1], [177, 2], [309, 2], [310, 3], [441, 3], [442, 4]
  ];
  for (const [cr, pts] of cases) {
    eq(sofaScore({ creatinine: cr }), pts, 'creatinine ' + cr);
  }
  let o = outcome('sofa', sofa({ creatinine: 106 }));
  assert.ok(detail(o, '• Почки: ').includes('≤106 мкмоль/л'));
  o = outcome('sofa', sofa({ creatinine: 107 }));
  assert.ok(detail(o, '• Почки: ').includes('107-176 мкмоль/л'));
  o = outcome('sofa', sofa({ creatinine: 309 }));
  assert.ok(detail(o, '• Почки: ').includes('177-309 мкмоль/л'));
  o = outcome('sofa', sofa({ creatinine: 310 }));
  assert.ok(detail(o, '• Почки: ').includes('310-441 мкмоль/л'));
  o = outcome('sofa', sofa({ creatinine: 442 }));
  assert.ok(detail(o, '• Почки: ').includes('≥442 мкмоль/л'));
});

test('SOFA: urine output rules, explicit anuria and unknown values', function () {
  eq(sofaScore({ urine: 0 }), 4, 'explicit 0 ml/day is anuria → 4');
  eq(sofaScore({ urine: 199 }), 4);
  eq(sofaScore({ urine: 200 }), 3);
  eq(sofaScore({ urine: 499 }), 3);
  eq(sofaScore({ urine: 500 }), 0);
  eq(sofaScore({ urine: 800 }), 0);
  eq(sofaScore({ urine: -5 }), 0, 'negative urine is unknown');
  eq(sofaScore({ creatinine: 88.4, urine: 0 }), 4);
  eq(sofaScore({ creatinine: 88.4, urine: 250 }), 3);
  eq(sofaScore({ creatinine: 88.4 }), 0, 'blank urine and normal creatinine → 0');
  eq(sofaScore({ creatinine: 310, urine: 800 }), 3, 'max(creatinine 3, urine 0)');
  eq(sofaScore({ creatinine: 310, urine: 150 }), 4, 'max(creatinine 3, urine 4)');
  eq(sofaScore({ creatinine: 177, urine: 300 }), 3, 'max(creatinine 2, urine 3)');
  eq(sofaScore({ creatinine: 442, urine: 800 }), 4);
});

test('SOFA: explicit-zero urine regression from ManualCalcScreensRegressionTest', function () {
  const base = { pao2: 90, fio2: 40, creatinine: 88.4 };
  // GCS 15, PaO2/FiO2 = 225 → 2 points.
  eq(outcome('sofa', sofa(Object.assign({ urine: 0 }, base))).scoreValue, 6);
  assert.ok(detail(outcome('sofa', sofa(Object.assign({ urine: 0 }, base))), '• Почки: ')
    .includes('Тяжелая недостаточность'));
  eq(outcome('sofa', sofa(base)).scoreValue, 2);
  eq(outcome('sofa', sofa(Object.assign({ urine: -5 }, base))).scoreValue, 2);
  eq(outcome('sofa', sofa(Object.assign({ urine: 250 }, base))).scoreValue, 5);
});

test('SOFA: cardiovascular choices map 0..4 to 0,1,2,3,4 points', function () {
  const expected = [0, 1, 2, 3, 4];
  expected.forEach(function (pts, idx) {
    const o = outcome('sofa', sofa({ cardio: idx }));
    eq(o.scoreValue, pts, 'cardio index ' + idx);
  });
  let o = outcome('sofa', sofa({ cardio: 0 }));
  eq(detail(o, '• Сердечно-сосудистая: '), '• Сердечно-сосудистая: Норма (АДср ≥70 mmHg)');
  o = outcome('sofa', sofa({ cardio: 1 }));
  eq(detail(o, '• Сердечно-сосудистая: '), '• Сердечно-сосудистая: Гипотензия (АДср <70 mmHg)');
  o = outcome('sofa', sofa({ cardio: 4 }));
  eq(detail(o, '• Сердечно-сосудистая: '), '• Сердечно-сосудистая: Высокие дозы вазопрессоров');
});

test('SOFA: risk bands, wording and levels at every boundary', function () {
  const cases = [
    [6, Object.assign({ pao2: 50, fio2: 100, respSupport: true }, gcs(12)),
      '✅ НИЗКИЙ РИСК (<10%)', NONE],
    [7, Object.assign({ pao2: 50, fio2: 100, respSupport: true }, gcs(9)),
      '⚠️ УМЕРЕННЫЙ РИСК (15-20%)', WARN],
    [8, Object.assign({ pao2: 50, fio2: 100, respSupport: true }, gcs(5)),
      '⚠️ УМЕРЕННЫЙ РИСК (15-20%)', WARN],
    [9, Object.assign({ pao2: 50, fio2: 100, respSupport: true, cardio: 1 }, gcs(5)),
      '⚠️ УМЕРЕННЫЙ РИСК (15-20%)', WARN],
    [10, Object.assign({ pao2: 50, fio2: 100, respSupport: true, cardio: 2 }, gcs(5)),
      '⚠️ ВЫСОКИЙ РИСК (40-50%)', DANGER],
    [12, Object.assign({ pao2: 50, fio2: 100, respSupport: true, cardio: 4 }, gcs(5)),
      '⚠️ ВЫСОКИЙ РИСК (40-50%)', DANGER],
    [13, Object.assign({ pao2: 50, fio2: 100, respSupport: true, cardio: 4, platelets: 149 }, gcs(5)),
      '⚠️ ОЧЕНЬ ВЫСОКИЙ РИСК (50-60%)', DANGER],
    [14, Object.assign({ pao2: 50, fio2: 100, respSupport: true, cardio: 4, platelets: 99 }, gcs(5)),
      '⚠️ ОЧЕНЬ ВЫСОКИЙ РИСК (50-60%)', DANGER],
    [15, Object.assign({ pao2: 50, fio2: 100, respSupport: true, cardio: 4, platelets: 49 }, gcs(5)),
      '⚠️ КРАЙНЕ ВЫСОКИЙ РИСК (>80%)', DANGER],
    [24, Object.assign({
      pao2: 50, fio2: 100, respSupport: true, cardio: 4,
      bilirubin: 206, platelets: 19, creatinine: 442, urine: 0
    }, gcs(5)), '⚠️ КРАЙНЕ ВЫСОКИЙ РИСК (>80%)', DANGER]
  ];
  for (const [total, fields, text, level] of cases) {
    const o = outcome('sofa', sofa(fields));
    eq(o.scoreValue, total, 'SOFA total ' + total);
    eq(o.interpretation, text, 'SOFA text ' + total);
    eq(o.level, level, 'SOFA level ' + total);
    eq(o.score, 'Общий балл SOFA: ' + total);
  }
});

test('SOFA: validation order and exact Android messages', function () {
  // GCS is checked first.
  expectError('sofa', { fio2: 100 }, 'Пожалуйста, выберите все значения ШКГ');
  expectError('sofa', { eye: 0, motor: 0, verbal: 0 }, 'Пожалуйста, введите PaO₂ и FiO₂');
  expectError('sofa', { eye: 0, motor: 0, verbal: 0, pao2: 450 }, 'Пожалуйста, введите PaO₂ и FiO₂');
  expectError('sofa', { eye: 0, motor: 0, verbal: 0, pao2: 0, fio2: 100 }, 'Пожалуйста, введите PaO₂ и FiO₂');
  expectError('sofa', { eye: 0, motor: 0, verbal: 0, pao2: -50, fio2: 100 }, 'Пожалуйста, введите PaO₂ и FiO₂');
  expectError('sofa', { eye: 0, motor: 0, verbal: 0, pao2: 450, fio2: 0 }, 'Пожалуйста, введите PaO₂ и FiO₂');
  expectError('sofa', { eye: 0, motor: 0, verbal: 0, pao2: 450, fio2: -1 }, 'Пожалуйста, введите PaO₂ и FiO₂');
  // FiO2 is a percentage (21-100), not a fraction 0.5.
  const rangeMessage = Shkala.r('scale_field_out_of_range', 'FiO₂', '21', '100');
  expectError('sofa', { eye: 0, motor: 0, verbal: 0, pao2: 450, fio2: 0.5 }, rangeMessage);
  expectError('sofa', { eye: 0, motor: 0, verbal: 0, pao2: 100, fio2: 0.5, respSupport: true }, rangeMessage);
  expectError('sofa', { eye: 0, motor: 0, verbal: 0, pao2: 450, fio2: 20.9 }, rangeMessage);
  expectError('sofa', { eye: 0, motor: 0, verbal: 0, pao2: 450, fio2: 100.1 }, rangeMessage);
  eq(sofaScore({ pao2: 84, fio2: 21 }), 0);
  eq(sofaScore({ pao2: 400, fio2: 100 }), 0);
  eq(sofaScore({ pao2: 100, fio2: 50, respSupport: true }), 2);
  expectError('sofa', { eye: 0, motor: 0, verbal: -1, pao2: 450, fio2: 100 }, 'Пожалуйста, выберите все значения ШКГ');

  const choiceMessage = Shkala.r('scale_choice_required', Shkala.r('ui_cardiovascular_system'));
  expectError('sofa', {
    eye: 0, motor: 0, verbal: 0, pao2: 450, fio2: 100,
    platelets: 150, bilirubin: 20, creatinine: 88.4
  }, choiceMessage);
  expectError('sofa', sofa({ cardio: -1 }), choiceMessage);
  expectError('sofa', sofa({ platelets: NaN }),
    Shkala.r('scale_field_required', Shkala.r('ui_platelets_10_l')));
  expectError('sofa', sofa({ platelets: -10 }),
    Shkala.r('scale_field_required', Shkala.r('ui_platelets_10_l')));
  expectError('sofa', sofa({ bilirubin: NaN }),
    Shkala.r('scale_field_required', Shkala.r('ui_bilirubin')));
  expectError('sofa', sofa({ bilirubin: -1 }),
    Shkala.r('scale_field_required', Shkala.r('ui_bilirubin')));
  expectError('sofa', sofa({ creatinine: NaN }),
    Shkala.r('scale_field_required', Shkala.r('ui_creatinine_2')));
  expectError('sofa', sofa({ creatinine: -1 }),
    Shkala.r('scale_field_required', Shkala.r('ui_creatinine_2')));
});

// ============================================================================
// MODS
// ============================================================================

const MODS_DEFAULTS = {
  cardio: 0, renal: 4, hepatic: 4, hematologic: 4,
  eye: 0, motor: 0, verbal: 0, pao2: 450, fio2: 100
};
function mods(extra) {
  return Object.assign({}, MODS_DEFAULTS, extra || {});
}
function modsScore(extra) {
  return outcome('mods', mods(extra)).scoreValue;
}

test('MODS: all-zero organ selections give 0 points and six component lines', function () {
  const o = outcome('mods', mods({}));
  eq(o.score, 'Общий балл MODS: 0');
  eq(o.scoreValue, 0);
  eq(o.interpretation, '✅ НИЗКИЙ РИСК (0-5%)');
  eq(o.recommendation, '');
  eq(o.level, NONE);
  eq(o.details.join('\n'), [
    '• Гемодинамика: 0 баллов',
    '• Дыхательная: 0 баллов',
    '• Почки: 0 баллов',
    '• Печень: 0 баллов',
    '• Кроветворная: 0 баллов',
    '• Нервная: 0 баллов (ШКГ: 15)'
  ].join('\n'));
});

test('MODS: reference patient (3,2,1,4,0,3) totals 13 and is INCREASED', function () {
  const o = outcome('mods', mods(Object.assign({
    cardio: 3, renal: 3, hepatic: 0, hematologic: 4, pao2: 225, fio2: 100
  }, gcs(9))));
  eq(o.scoreValue, 13);
  eq(o.score, 'Общий балл MODS: 13');
  eq(o.interpretation, '⚠️ ПОВЫШЕННЫЙ РИСК (≈50%)');
  eq(o.level, DANGER);
  eq(o.details.join('\n'), [
    '• Гемодинамика: 3 балла',
    '• Дыхательная: 2 балла',
    '• Почки: 1 балл',
    '• Печень: 4 балла',
    '• Кроветворная: 0 баллов',
    '• Нервная: 3 балла (ШКГ: 9)'
  ].join('\n'));
});

test('MODS: respiratory PaO2/FiO2 bands use strict > comparisons', function () {
  const cases = [
    [100, 21, 0],   // 476
    [301, 100, 0],
    [300, 100, 1],
    [226, 100, 1],
    [225, 100, 2],
    [151, 100, 2],
    [150, 100, 3],
    [76, 100, 3],
    [75, 100, 4]
  ];
  for (const [pao2, fio2, pts] of cases) {
    eq(modsScore({ pao2: pao2, fio2: fio2 }), pts, 'MODS ratio ' + pao2 + '/' + fio2);
  }
});

test('MODS: neurological GCS bands', function () {
  const cases = [
    [15, 0], [14, 1], [13, 1], [12, 2], [10, 2], [9, 3], [7, 3], [6, 4], [3, 4]
  ];
  for (const [g, pts] of cases) {
    const o = outcome('mods', mods(gcs(g)));
    eq(o.scoreValue, pts, 'MODS GCS ' + g);
    assert.ok(detail(o, '• Нервная: ').indexOf('(ШКГ: ' + g + ')') >= 0);
  }
});

test('MODS: spinner index → points for all four organ systems', function () {
  for (let i = 0; i < 5; i++) {
    eq(modsScore({ cardio: i }), i, 'cardio index ' + i);
    eq(modsScore({ renal: i }), [4, 3, 2, 1, 0][i], 'renal index ' + i);
    eq(modsScore({ hepatic: i }), [4, 3, 2, 1, 0][i], 'hepatic index ' + i);
    eq(modsScore({ hematologic: i }), [4, 3, 2, 1, 0][i], 'hematologic index ' + i);
  }
});

test('MODS: risk bands, wording and levels at every boundary', function () {
  const low = { pao2: 75, fio2: 100 }; // respiratory 4
  const cases = [
    [0, {}, '✅ НИЗКИЙ РИСК (0-5%)', NONE],
    [4, low, '✅ НИЗКИЙ РИСК (0-5%)', NONE],
    [5, Object.assign({ cardio: 1 }, low), '✅ НИЗКИЙ РИСК (0-5%)', NONE],
    [8, Object.assign({ cardio: 4 }, low), '✅ НИЗКИЙ РИСК (0-5%)', NONE],
    [9, Object.assign({ cardio: 4, hepatic: 3 }, low), '⚠️ УМЕРЕННЫЙ РИСК (≈25%)', WARN],
    [12, Object.assign({ cardio: 4, renal: 0 }, low), '⚠️ УМЕРЕННЫЙ РИСК (≈25%)', WARN],
    [13, Object.assign({ cardio: 4, renal: 0, hepatic: 3 }, low), '⚠️ ПОВЫШЕННЫЙ РИСК (≈50%)', DANGER],
    [16, Object.assign({ cardio: 4, renal: 0, hematologic: 0 }, low), '⚠️ ПОВЫШЕННЫЙ РИСК (≈50%)', DANGER],
    [17, Object.assign({ cardio: 4, renal: 0, hematologic: 0, hepatic: 3 }, low), '⚠️ ВЫСОКИЙ РИСК (≈75%)', DANGER],
    [20, Object.assign({ cardio: 4, renal: 0, hematologic: 0 }, low, gcs(3)), '⚠️ ВЫСОКИЙ РИСК (≈75%)', DANGER],
    [21, Object.assign({ cardio: 4, renal: 0, hematologic: 0, hepatic: 3 }, low, gcs(3)), '⚠️ КРАЙНЕ ВЫСОКИЙ РИСК ЛЕТАЛЬНОСТИ (≈100%)', DANGER],
    [24, Object.assign({ cardio: 4, renal: 0, hepatic: 0, hematologic: 0 }, low, gcs(3)), '⚠️ КРАЙНЕ ВЫСОКИЙ РИСК ЛЕТАЛЬНОСТИ (≈100%)', DANGER]
  ];
  for (const [total, fields, text, level] of cases) {
    const o = outcome('mods', mods(fields));
    eq(o.scoreValue, total, 'MODS total ' + total);
    eq(o.interpretation, text, 'MODS text ' + total);
    eq(o.level, level, 'MODS level ' + total);
    eq(o.score, 'Общий балл MODS: ' + total);
  }
});

test('MODS: validation order and exact Android messages', function () {
  const organMsg = 'Пожалуйста, выберите все значения для систем';
  const gcsMsg = 'Пожалуйста, выберите все значения ШКГ';
  const gasMsg = 'Пожалуйста, введите PaO2 и FiO2';
  expectError('mods', { pao2: 100, fio2: 100 }, organMsg);
  expectError('mods', mods({ cardio: -1 }), organMsg);
  expectError('mods', mods({ renal: 5 }), organMsg);
  expectError('mods', mods({ hepatic: -1 }), organMsg);
  expectError('mods', mods({ hematologic: 99 }), organMsg);

  const noGcs = { cardio: 0, renal: 4, hepatic: 4, hematologic: 4, pao2: 100, fio2: 100 };
  expectError('mods', noGcs, gcsMsg);
  expectError('mods', Object.assign({}, noGcs, gcs(15), { pao2: -90, fio2: 40 }),
    'Пожалуйста, введите PaO2 и FiO2');
  expectError('mods', Object.assign({}, noGcs, gcs(15), { pao2: 0, fio2: 40 }), gasMsg);
  expectError('mods', Object.assign({}, noGcs, gcs(15), { pao2: 90, fio2: 0 }), gasMsg);
  expectError('mods', Object.assign({}, noGcs, gcs(15), { pao2: 90, fio2: -40 }), gasMsg);
  expectError('mods', Object.assign({}, noGcs, gcs(15), { pao2: 100, fio2: 0.5 }),
    Shkala.r('scale_field_out_of_range', 'FiO₂', '21', '100'));
  expectError('mods', Object.assign({}, noGcs, gcs(15), { pao2: 100, fio2: 100.1 }),
    Shkala.r('scale_field_out_of_range', 'FiO₂', '21', '100'));
});

// ============================================================================
// SMART-COP
// ============================================================================

function smart(extra) {
  return Object.assign({ age: 40, rr: 18 }, extra || {});
}
function smartScore(extra) {
  return outcome('smartcop', smart(extra)).scoreValue;
}

test('SMART-COP: stable patient has 0 points, low risk and low-risk recommendation', function () {
  const o = outcome('smartcop', smart({}));
  eq(o.score, 'Сумма баллов: 0 из 11');
  eq(o.scoreValue, 0);
  eq(o.interpretation, 'Риск: Низкий (0–2)');
  eq(o.recommendation, Shkala.r('smartcop_rec_low'));
  eq(o.level, NONE);
  eq(o.details.length, 0);
});

test('SMART-COP: hypotension and acidosis add two points each', function () {
  const o = outcome('smartcop', smart({ sbp: true, ph: true }));
  eq(o.scoreValue, 4);
  eq(o.interpretation, 'Риск: Умеренный (3–4)');
  eq(o.recommendation, Shkala.r('smartcop_rec_moderate'));
  eq(o.level, WARN);
  eq(o.score, 'Сумма баллов: 4 из 11');
});

test('SMART-COP: respiratory rate threshold depends on age (<= 50 vs > 50)', function () {
  eq(smartScore({ age: 50, rr: 25 }), 1);
  eq(smartScore({ age: 50, rr: 24 }), 0);
  eq(smartScore({ age: 51, rr: 29 }), 0);
  eq(smartScore({ age: 51, rr: 30 }), 1);
  eq(smartScore({ age: 40, rr: 30 }), 1);
});

test('SMART-COP: oxygenation thresholds depend on age and ANY criterion gives 2 points', function () {
  // PaO2: < 70 before/at 50; < 60 after 50.
  eq(smartScore({ pao2: 65 }), 2);
  eq(smartScore({ pao2: 70 }), 0);
  eq(smartScore({ age: 50, pao2: 65 }), 2);
  eq(smartScore({ age: 51, pao2: 65 }), 0);
  eq(smartScore({ age: 60, pao2: 59 }), 2);
  eq(smartScore({ age: 60, pao2: 60 }), 0);

  // SpO2: ≤93 at or below age 50; ≤90 above age 50.
  eq(smartScore({ spo2: 93 }), 2);
  eq(smartScore({ spo2: 94 }), 0);
  eq(smartScore({ age: 60, spo2: 93 }), 0);
  eq(smartScore({ age: 60, spo2: 89 }), 2);
  eq(smartScore({ age: 60, spo2: 90 }), 2);
  eq(smartScore({ age: 60, spo2: 90.1 }), 0);
  eq(smartScore({ age: 50, spo2: 93.1 }), 0);

  // PaO2/FiO2: < 333 before/at 50; < 250 after 50.
  eq(smartScore({ pf: 300 }), 2);
  eq(smartScore({ pf: 333 }), 0);
  eq(smartScore({ age: 60, pf: 300 }), 0);
  eq(smartScore({ age: 60, pf: 249 }), 2);
  eq(smartScore({ age: 60, pf: 250 }), 0);

  // All three abnormal still add only 2 points.
  const o = outcome('smartcop', smart({ pao2: 60, spo2: 92, pf: 300 }));
  eq(o.scoreValue, 2);
});

test('SMART-COP: all criteria together give the maximum 11', function () {
  const o = outcome('smartcop', smart({
    age: 40, rr: 30, pao2: 60, spo2: 92, pf: 300,
    sbp: true, multilobar: true, albumin: true, hr: true, confusion: true, ph: true
  }));
  eq(o.scoreValue, 11);
  eq(o.score, 'Сумма баллов: 11 из 11');
  eq(o.interpretation, 'Риск: Очень высокий (≥ 7)');
  eq(o.recommendation, Shkala.r('smartcop_rec_very_high'));
  eq(o.level, DANGER);
});

test('SMART-COP: risk bands, wording and levels at every boundary', function () {
  const cases = [
    [0, {}, 'Риск: Низкий (0–2)', NONE],
    [2, { sbp: true }, 'Риск: Низкий (0–2)', NONE],
    [3, { sbp: true, multilobar: true }, 'Риск: Умеренный (3–4)', WARN],
    [4, { sbp: true, ph: true }, 'Риск: Умеренный (3–4)', WARN],
    [5, { sbp: true, multilobar: true, albumin: true, rr: 25 }, 'Риск: Высокий (5–6)', DANGER],
    [6, { sbp: true, multilobar: true, albumin: true, rr: 25, hr: true }, 'Риск: Высокий (5–6)', DANGER],
    [7, { sbp: true, multilobar: true, albumin: true, rr: 25, hr: true, confusion: true },
      'Риск: Очень высокий (≥ 7)', DANGER]
  ];
  for (const [total, fields, text, level] of cases) {
    const o = outcome('smartcop', smart(fields));
    eq(o.scoreValue, total, 'SMART-COP total ' + total);
    eq(o.interpretation, text, 'SMART-COP text ' + total);
    eq(o.level, level, 'SMART-COP level ' + total);
    eq(o.score, 'Сумма баллов: ' + total + ' из 11');
  }
  eq(outcome('smartcop', smart({ sbp: true })).recommendation, Shkala.r('smartcop_rec_low'));
  eq(outcome('smartcop', smart({ sbp: true, multilobar: true })).recommendation,
    Shkala.r('smartcop_rec_moderate'));
});

test('SMART-COP: validation mirrors parseIntOrMinusOne / parseNullableDouble', function () {
  const requiredMsg = Shkala.r('smartcop_error_required');
  const ageMsg = Shkala.r('smartcop_error_age');
  const spo2Msg = Shkala.r('news2_error_spo2');

  expectError('smartcop', { rr: 18 }, requiredMsg);
  expectError('smartcop', { age: 40 }, requiredMsg);
  expectError('smartcop', { age: -1, rr: 18 }, requiredMsg);
  expectError('smartcop', { age: 40, rr: -1 }, requiredMsg);
  expectError('smartcop', { age: 40.5, rr: 20 }, requiredMsg);
  expectError('smartcop', { age: 40, rr: 24.5 }, requiredMsg);
  expectError('smartcop', { age: 121, rr: 20 }, ageMsg);
  expectError('smartcop', { age: 40, rr: 20, spo2: 150 }, spo2Msg);
  expectError('smartcop', { age: 40, rr: 20, spo2: 100.1 }, spo2Msg);

  // Boundary values accepted by Android.
  eq(smartScore({ age: 0, rr: 0 }), 0);
  eq(smartScore({ age: 50, rr: 25 }), 1);
  eq(smartScore({ age: 120, rr: 0 }), 0);
  eq(smartScore({ age: 40, rr: 20, spo2: 100 }), 0);

  // «-92» is not 92%: non-positive oxygenation values are ignored, not scored.
  eq(smartScore({ age: 40, rr: 20, spo2: -92 }), 0);
  eq(smartScore({ age: 40, rr: 20, spo2: 0 }), 0);
  eq(smartScore({ age: 40, rr: 20, pao2: -50 }), 0);
  eq(smartScore({ age: 40, rr: 20, pao2: 0 }), 0);
  eq(smartScore({ age: 40, rr: 20, pf: -300 }), 0);
  eq(smartScore({ age: 40, rr: 20, pf: 0 }), 0);
});

// ============================================================================
// PORT (PSI)
// ============================================================================

const PORT_POINTS = {
  nursingHome: 10, neoplasm: 30, liver: 20, heartFailure: 10, cerebrovascular: 10,
  renal: 10, alteredMental: 20, rr30: 20, sbp90: 20, temperature: 15, pulse125: 10,
  ph: 30, bun: 20, sodium: 20, glucose: 10, hct: 10, hypoxia: 10, effusion: 10
};
// Step 1 of Fine's rule: comorbidity and examination only.
const PORT_CLASS_I_EXCLUSIONS = Object.keys(PORT_POINTS).slice(1, 11);

function port(extra) {
  return Object.assign({}, extra);
}
function portOutcome(extra) {
  return outcome('port', port(extra));
}

test('PORT: age adds 1 point per year and class I needs age <= 50 with no risk factors', function () {
  let o = portOutcome({ age: 40 });
  eq(o.scoreValue, 40);
  eq(o.score, 'Сумма баллов PSI: 40');
  eq(o.interpretation, 'Класс риска: I — низкий риск');
  eq(o.recommendation, Shkala.r('port_rec_1'));
  eq(o.level, NONE);

  o = portOutcome({ age: 50 });
  eq(o.scoreValue, 50);
  eq(o.interpretation, 'Класс риска: I — низкий риск');
  eq(o.level, NONE);

  o = portOutcome({ age: 65 });
  eq(o.scoreValue, 65);
  eq(o.interpretation, 'Класс риска: II — низкий риск');
  eq(o.level, INFO);

  o = portOutcome({ age: 0 });
  eq(o.scoreValue, 0);
  eq(o.interpretation, 'Класс риска: I — низкий риск');

  o = portOutcome({ age: 1 });
  eq(o.scoreValue, 1);
  eq(o.interpretation, 'Класс риска: I — низкий риск');
  eq(o.recommendation, Shkala.r('port_rec_1'));
});

test('PORT: female sex subtracts 10 points and does not block class I', function () {
  let o = portOutcome({ age: 60, sex: 1 });
  eq(o.scoreValue, 50);
  eq(o.interpretation, 'Класс риска: II — низкий риск');

  o = portOutcome({ age: 30, sex: 1 });
  eq(o.scoreValue, 20);
  eq(o.interpretation, 'Класс риска: I — низкий риск');
  eq(o.level, NONE);

  o = portOutcome({ age: 50, sex: 1 });
  eq(o.scoreValue, 40);
  eq(o.interpretation, 'Класс риска: I — низкий риск');

  o = portOutcome({ age: 60, sex: 0 });
  eq(o.scoreValue, 60);
});

test('PORT: every risk checkbox adds its Android point value', function () {
  for (const id of Object.keys(PORT_POINTS)) {
    const o = portOutcome({ age: 40, [id]: true });
    eq(o.scoreValue, 40 + PORT_POINTS[id], id + ' points');
    if (PORT_CLASS_I_EXCLUSIONS.indexOf(id) >= 0) {
      assert.notStrictEqual(o.interpretation, 'Класс риска: I — низкий риск',
        id + ' must prevent class I');
    } else {
      eq(o.interpretation, 'Класс риска: I — низкий риск',
        id + ' must not prevent class I');
    }
  }
  eq(Object.keys(PORT_POINTS).length, 18);
});

test('PORT: isolated laboratory abnormality does not exclude class I', function () {
  // Fine 1997 step 1: 45-year-old man with only BUN elevated scores 65
  // but remains class I because BUN is not a step 1 criterion.
  const o = portOutcome({ age: 45, bun: true });
  eq(o.scoreValue, 65);
  eq(o.interpretation, 'Класс риска: I — низкий риск');
  eq(o.recommendation, Shkala.r('port_rec_1'));
  eq(o.level, NONE);
});

test('PORT: nursing home adds 10 points but does not exclude class I', function () {
  // Nursing home is a step 2 point, not a step 1 exclusion.
  const o = portOutcome({ age: 45, nursingHome: true });
  eq(o.scoreValue, 55);
  eq(o.interpretation, 'Класс риска: I — низкий риск');
  eq(o.recommendation, Shkala.r('port_rec_1'));
  eq(o.level, NONE);
});

test('PORT: all eighteen risk factors at age 70 give 355 and class V', function () {
  const all = { age: 70 };
  for (const id of Object.keys(PORT_POINTS)) all[id] = true;
  const o = portOutcome(all);
  eq(o.scoreValue, 355);
  eq(o.score, 'Сумма баллов PSI: 355');
  eq(o.interpretation, 'Класс риска: V — очень высокий риск');
  eq(o.recommendation, Shkala.r('port_rec_5'));
  eq(o.level, DANGER);
});

test('PORT: risk class thresholds 50/51, 70/71, 90/91, 130/131 and class I gate', function () {
  const cases = [
    // [overrides, total, class label literal, level]
    [{ age: 50 }, 50, 'I — низкий риск', NONE],
    [{ age: 51 }, 51, 'II — низкий риск', INFO],
    [{ age: 70 }, 70, 'II — низкий риск', INFO],
    [{ age: 40, heartFailure: true }, 50, 'II — низкий риск', INFO],
    [{ age: 50, heartFailure: true }, 60, 'II — низкий риск', INFO],
    [{ age: 71 }, 71, 'III — умеренный риск', WARN],
    [{ age: 90 }, 90, 'III — умеренный риск', WARN],
    [{ age: 91 }, 91, 'IV — высокий риск', DANGER],
    [{ age: 120, heartFailure: true }, 130, 'IV — высокий риск', DANGER],
    [{ age: 111, liver: true }, 131, 'V — очень высокий риск', DANGER],
    [{ age: 120 }, 120, 'IV — высокий риск', DANGER],
    [{ age: 70, sex: 1 }, 60, 'II — низкий риск', INFO],
    [{ age: 91, sex: 1 }, 81, 'III — умеренный риск', WARN]
  ];
  for (const [fields, total, label, level] of cases) {
    const o = portOutcome(fields);
    eq(o.scoreValue, total, 'PORT total ' + JSON.stringify(fields));
    eq(o.interpretation, 'Класс риска: ' + label, 'PORT class ' + total);
    eq(o.level, level, 'PORT level ' + total);
    eq(o.score, 'Сумма баллов PSI: ' + total);
  }
  const recs = {
    'I — низкий риск': 'port_rec_1',
    'II — низкий риск': 'port_rec_2',
    'III — умеренный риск': 'port_rec_3',
    'IV — высокий риск': 'port_rec_4',
    'V — очень высокий риск': 'port_rec_5'
  };
  for (const [fields, total, label] of cases) {
    eq(portOutcome(fields).recommendation, Shkala.r(recs[label]), 'PORT rec for ' + total);
  }
});

test('PORT: validation mirrors parseIntOrMinusOne and MAX_AGE', function () {
  const requiredMsg = Shkala.r('port_error_age_required');
  const rangeMsg = Shkala.r('port_error_age_range');
  expectError('port', {}, requiredMsg);
  expectError('port', { age: -40 }, requiredMsg);
  expectError('port', { age: 70.5 }, requiredMsg);
  expectError('port', { age: 121 }, rangeMsg);
  eq(portOutcome({ age: 120 }).scoreValue, 120);
  eq(portOutcome({ age: 0 }).scoreValue, 0);
});

// ============================================================================
// English round-trip (language reload)
// ============================================================================

test('English reload localises field labels and computed outcomes', function () {
  const fileName = path.join(__dirname, '..', 'js', 'scale-manual-b.js');
  try {
    Shkala.setLanguage('en');
    delete require.cache[require.resolve(fileName)];
    require(fileName);

    eq(Shkala.manualScales.apache.fields.find(function (f) { return f.id === 'comorbidity'; }).label,
      'Insufficiency or immunodeficiency present');
    eq(Shkala.manualScales.smartcop.fields.find(function (f) { return f.id === 'age'; }).label,
      'Age (years)');
    eq(Shkala.manualScales.port.fields.find(function (f) { return f.id === 'neoplasm'; }).label,
      'Neoplasm (+30)');
    eq(Shkala.manualScales.smartcop.source, 'RLS. SMART-COP score. Charles P.G.P. et al., 2008.');
    eq(Shkala.manualScales.port.source, 'Medsoftpro. PSI (PORT) score. Fine M.J. et al., 1997.');
    eq(Shkala.manualScales.apache.calculateLabel, 'CALCULATE APACHE II');
    eq(Shkala.manualScales.smartcop.calculateLabel, 'CALCULATE SMART-COP');

    const a = evaluateRegistered('apache', { eye: 0, motor: 0, verbal: 0 });
    eq(a.score, 'APACHE II total score: 0');
    eq(a.interpretation, 'Minimal risk (<10%)');
    eq(a.details[0], 'Age: 0 pts');
    eq(a.details[3], 'MAP: 0 pts');
    eq(a.details[13], 'GCS: 15 (deficit 0)');

    const s = evaluateRegistered('saps', {
      age: 0, hr: 0, sbp: 0, temp: 0, paf: 0, urine: 0, bun: 0, wbc: 0,
      k: 0, na: 0, hco3: 0, bili: 0, eye: 0, motor: 0, verbal: 0
    });
    eq(s.score, 'SAPS II score: 0');
    eq(s.interpretation, 'Predicted mortality: <1%');

    const so = evaluateRegistered('sofa', sofa({}));
    eq(so.score, 'SOFA total score: 0');
    eq(so.interpretation, '✅ LOW RISK (<10%)');
    eq(so.details[0], 'Consciousness: Clear consciousness (GCS: 15)');
    eq(so.details[1], '• Respiration: Normal (PaO2/FiO2 ≥ 400)');

    const mo = evaluateRegistered('mods', mods({}));
    eq(mo.score, 'MODS total score: 0');
    eq(mo.interpretation, '✅ LOW RISK (0–5%)');
    eq(mo.details[0], '• Haemodynamics: 0 points');
    eq(mo.details[5], '• Neurological: 0 points (GCS: 15)');

    const sc = evaluateRegistered('smartcop', smart({}));
    eq(sc.score, 'Total score: 0 of 11');
    eq(sc.interpretation, 'Risk: Low (0–2)');
    eq(sc.recommendation, Shkala.r('smartcop_rec_low'));
    eq(sc.recommendation.indexOf('Low likelihood'), 0);

    const p = evaluateRegistered('port', { age: 70 });
    eq(p.score, 'PSI total score: 70');
    eq(p.interpretation, 'Risk class: II — low risk');
    assert.ok(p.recommendation.indexOf('Outpatient treatment') === 0,
      'English PORT recommendation: ' + p.recommendation);
  } finally {
    Shkala.setLanguage('ru');
    delete require.cache[require.resolve(fileName)];
    require(fileName);
  }
});

// ============================================================================
// Summary
// ============================================================================

console.log('\nmanual-b tests: ' + passed + ' passed, ' + failures.length + ' failed');
if (failures.length) {
  console.error('Failed:');
  failures.forEach(function (f) { console.error(' - ' + f.name); });
  process.exit(1);
}

if (sofaScore({pao2: 56, fio2: 28, respSupport: true}) !== 2 ||
    sofaScore({pao2: 112, fio2: 28, respSupport: false}) !== 0 ||
    modsScore({pao2: 130.5, fio2: 58}) !== 2) {
  throw new Error('Exact P/F boundaries must retain the correct SOFA and MODS score');
}
