/* Branch, boundary and validation tests for js/scale-manual-a.js.
   Run from Site/: node tests/test-manual-a.cjs
   (or from the repo root: node Site/tests/test-manual-a.cjs). */
const assert = require('assert');
const {Shkala, loadFiles, evaluateRegistered, buildManualValues} = require('./_load.cjs');

loadFiles(['scale-manual-a.js']);
Shkala.setLanguage('ru');

const L = {NONE: 0, INFO: 1, WARN: 2, DANGER: 3};
const TAGS = ['glasgow', 'qsofa', 'curb', 'rass', 'heart', 'news2', 'pews'];

let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('ok   ' + name);
  } catch (err) {
    failures.push(name);
    console.error('FAIL ' + name + '\n     ' + String(err && err.message || err).split('\n').join('\n     '));
  }
}

function manual(tag) {
  const def = Shkala.manualScales[tag];
  assert(def, 'manual scale not registered: ' + tag);
  return def;
}

function fieldMap(tag) {
  const map = {};
  manual(tag).fields.forEach(function (f) { if (f.id) map[f.id] = f; });
  return map;
}

function idsOf(tag) {
  return manual(tag).fields.filter(function (f) { return f.id; }).map(function (f) { return f.id; });
}

function expectOutcome(tag, overrides, expected) {
  const actual = evaluateRegistered(tag, overrides || {});
  ['score', 'interpretation', 'recommendation', 'level', 'scoreValue'].forEach(function (key) {
    if (Object.prototype.hasOwnProperty.call(expected, key)) {
      assert.deepStrictEqual(actual[key], expected[key], tag + '.' + key);
    }
  });
  if (Object.prototype.hasOwnProperty.call(expected, 'details')) {
    assert.deepStrictEqual(actual.details, expected.details, tag + '.details');
  }
  return actual;
}

function throwsMessage(fn, message) {
  assert.throws(fn, function (err) { return !!err && err.message === message; });
}

/* Russian ScoreText.points(): 1 балл, 2–4 балла, 5+ баллов. */
function points(n) {
  const m10 = n % 10;
  const m100 = n % 100;
  const word = m10 === 1 && m100 !== 11 ? 'балл'
    : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'балла'
      : 'баллов';
  return n + ' ' + word;
}

/* =====================================================================
   Registration, fields, defaults
   ===================================================================== */

test('all 7 assigned tags are registered as legacy manual scales', function () {
  assert.deepStrictEqual(Object.keys(Shkala.manualScales).sort(), TAGS.slice().sort());
  for (const tag of TAGS) {
    const def = manual(tag);
    assert.strictEqual(typeof def.compute, 'function', tag + ' compute missing');
    assert(Array.isArray(def.fields) && def.fields.length > 0, tag + ' fields missing');
    const meta = Shkala.scaleByTag(tag);
    assert(meta, tag + ' missing from meta');
    assert.strictEqual(meta.legacy, true, tag + ' should be marked legacy');
    assert.strictEqual(Shkala.evaluators[tag], undefined, tag + ' must not register a data evaluator');
  }
});

test('every definition is well formed: unique ids, labels, options, sources', function () {
  for (const tag of TAGS) {
    const def = manual(tag);
    assert(typeof def.source === 'string' && def.source.length > 20, tag + ' source');
    assert(!/^Источник:/.test(def.source), tag + ' source should not double the app.js prefix');
    const seen = {};
    for (const f of def.fields) {
      if (f.type === 'section' || f.type === 'info') {
        const text = f.type === 'section' ? f.label : f.text;
        assert(typeof text === 'string' && text.length > 0, tag + ' empty ' + f.type);
        if (f.hint !== undefined) assert(typeof f.hint === 'string' && f.hint.length > 0, tag + ' empty hint');
        continue;
      }
      assert(typeof f.id === 'string' && f.id.length > 0, tag + ' field without id');
      assert(!seen[f.id], tag + ' duplicate field id ' + f.id);
      seen[f.id] = true;
      assert(typeof f.label === 'string', tag + '.' + f.id + ' label');
      if (f.type === 'choice') {
        assert(Array.isArray(f.options) && f.options.length > 0, tag + '.' + f.id + ' options');
        for (const o of f.options) {
          assert(typeof o === 'string' && o.length > 0, tag + '.' + f.id + ' empty option');
          assert(!/^[a-z0-9_]+$/.test(o), tag + '.' + f.id + ' unresolved resource key: ' + o);
        }
        assert(f.required === true || f.required === undefined, tag + '.' + f.id + ' required flag');
      } else if (f.type === 'number') {
        assert(typeof f.decimals === 'number', tag + '.' + f.id + ' decimals');
        assert.strictEqual(typeof f.optional, 'boolean', tag + '.' + f.id + ' optional flag');
      } else {
        assert.strictEqual(f.type, 'check', tag + '.' + f.id + ' unknown field type');
      }
    }
  }
});

test('source, intro and calculate labels mirror the Android screens', function () {
  assert.strictEqual(manual('glasgow').source,
    'Teasdale G., Jennett B. Assessment of coma and impaired consciousness. Lancet. 1974;2(7872):81–84. GCS-P: Brennan P.M. et al., 2018.');
  assert.strictEqual(manual('qsofa').source,
    'Singer M. et al. The Third International Consensus Definitions for Sepsis and Septic Shock (Sepsis–3). JAMA. 2016;315(8):801–810.');
  assert.strictEqual(manual('curb').source,
    'Lim W.S. et al. Defining community acquired pneumonia severity on presentation to hospital. Thorax. 2003;58(5):377–382.');
  assert.strictEqual(manual('rass').source,
    'Sessler C.N. et al. The Richmond Agitation-Sedation Scale. Am J Respir Crit Care Med. 2002;166(10):1338–1344.');
  assert.strictEqual(manual('heart').source,
    'Six A.J. et al. Chest pain in the emergency room: value of the HEART score. Neth Heart J. 2008;16(6):191–196.');
  assert.strictEqual(manual('news2').source,
    'Royal College of Physicians. National Early Warning Score (NEWS) 2, 2017.');
  assert.strictEqual(manual('pews').source,
    "O'Hare P.P., O'Hare K.J.W. Pediatric Early Warning Score (PEWS) and its implication. Circulo Saúde.");

  assert.strictEqual(manual('glasgow').intro, undefined);
  assert.strictEqual(manual('rass').intro,
    'Оценка уровня возбуждения и седации у взрослых пациентов (в т.ч. на ИВЛ)');
  assert.strictEqual(manual('news2').intro,
    'Введите измеренные значения. Баллы и уровень риска рассчитываются по официальным критериям RCP 2017.');
  assert.strictEqual(manual('pews').intro,
    'Оцените три физиологических параметра с учётом возрастных норм. При наличии показаний добавьте +2 балла.');

  assert.strictEqual(manual('glasgow').calculateLabel, 'РАССЧИТАТЬ ШКАЛУ');
  assert.strictEqual(manual('qsofa').calculateLabel, 'РАССЧИТАТЬ qSOFA');
  assert.strictEqual(manual('curb').calculateLabel, 'РАССЧИТАТЬ CURB-65');
  assert.strictEqual(manual('rass').calculateLabel, 'ОЦЕНИТЬ УРОВЕНЬ');
  assert.strictEqual(manual('heart').calculateLabel, 'РАССЧИТАТЬ HEART');
  assert.strictEqual(manual('news2').calculateLabel, 'РАССЧИТАТЬ NEWS 2');
  assert.strictEqual(manual('pews').calculateLabel, 'РАССЧИТАТЬ PEWS');
});

test('GCS fields: pupils switch, required spinner choices and conditional pupil reaction', function () {
  const f = fieldMap('glasgow');
  assert.deepStrictEqual(idsOf('glasgow'), ['pupils', 'eye', 'motor', 'verbal', 'pupilReaction']);
  assert.strictEqual(f.pupils.type, 'check');
  assert.strictEqual(f.pupils.style, 'switch');
  assert.strictEqual(f.pupils.label, 'Зрачковый рефлекс (GCS-P)');
  assert(!f.pupils.defaultChecked);

  assert.strictEqual(f.eye.required, true);
  assert.strictEqual(f.eye.style, 'select');
  assert.strictEqual(f.eye.label, 'Открытие глаз:');
  assert.strictEqual(f.eye.placeholder, 'Выберите вариант');
  assert.deepStrictEqual(f.eye.options, [
    'Произвольное открытие, 4', 'На речь, 3', 'На боль, 2', 'Отсутствует, 1'
  ]);

  assert.strictEqual(f.motor.required, true);
  assert.strictEqual(f.motor.label, 'Двигательный ответ:');
  assert.strictEqual(f.motor.placeholder, 'Выберите вариант');
  assert.deepStrictEqual(f.motor.options, [
    'Выполняет движение по команде, 6', 'Локализирует область болевого раздражения, 5',
    'Отдёргивает конечность при болевом раздражении, 4', 'Патологическое сгибание конечности, 3',
    'Патологическое разгибание конечности, 2', 'Отсутствует движение, 1'
  ]);

  assert.strictEqual(f.verbal.required, true);
  assert.strictEqual(f.verbal.label, 'Речевые реакции:');
  assert.strictEqual(f.verbal.placeholder, 'Выберите вариант');
  assert.deepStrictEqual(f.verbal.options, [
    'Больной ориентирован, участвует в беседе, 5', 'Дезориентирован, речь спутанная, 4',
    'Словесная окрошка, 3', 'Нечленораздельные звуки, 2', 'Отсутствие речи, 1'
  ]);

  assert.strictEqual(f.pupilReaction.required, true);
  assert.strictEqual(f.pupilReaction.style, 'radio');
  assert.strictEqual(f.pupilReaction.label, 'Реакция зрачков на свет:');
  assert.deepStrictEqual(f.pupilReaction.options, [
    'Оба реагируют (вычесть 0)', 'Один не реагирует (вычесть 1)', 'Оба не реагируют (вычесть 2)'
  ]);

  const off = buildManualValues(manual('glasgow'));
  assert.strictEqual(off.checked('pupils'), false);
  assert.strictEqual(f.pupilReaction.when(off), false);
  const on = buildManualValues(manual('glasgow'), {pupils: true});
  assert.strictEqual(f.pupilReaction.when(on), true);
});

test('qSOFA fields match the three Android checkboxes and default unchecked', function () {
  assert.deepStrictEqual(idsOf('qsofa'), ['sbp', 'rr', 'gcs']);
  assert.deepStrictEqual(manual('qsofa').fields.map(function (f) { return f.label; }), [
    'САД ≤ 100 мм рт.ст.', 'ЧД ≥ 22 / мин', 'ШКГ < 15 баллов (снижение сознания)'
  ]);
  for (const f of manual('qsofa').fields) {
    assert.strictEqual(f.type, 'check');
    assert(!f.defaultChecked);
  }
  const v = buildManualValues(manual('qsofa'));
  assert.strictEqual(v.checked('sbp') || v.checked('rr') || v.checked('gcs'), false);
});

test('CURB-65 fields match the five Android checkboxes and default unchecked', function () {
  assert.deepStrictEqual(idsOf('curb'), ['confusion', 'urea', 'rr', 'bp', 'age']);
  assert.deepStrictEqual(manual('curb').fields.map(function (f) { return f.label; }), [
    'Спутанность сознания (C) (+1)',
    'Мочевина крови > 7 ммоль/л (U) (+1)',
    'ЧД ≥ 30 в минуту (R) (+1)',
    'АД сист. < 90 или диаст. ≤ 60 мм рт.ст. (B) (+1)',
    'Возраст ≥ 65 лет (65) (+1)'
  ]);
  for (const f of manual('curb').fields) {
    assert.strictEqual(f.type, 'check');
    assert(!f.defaultChecked);
  }
  assert.strictEqual(buildManualValues(manual('curb')).checked('confusion'), false);
});

test('RASS field: required radio group in +4 … −5 order plus interpretation table', function () {
  const fs = manual('rass').fields;
  assert.strictEqual(fs[0].type, 'choice');
  assert.strictEqual(fs[0].id, 'level');
  assert.strictEqual(fs[0].required, true);
  assert.strictEqual(fs[0].style, 'radio');
  assert.strictEqual(fs[0].label, 'Выбор уровня RASS от плюс четырёх до минус пяти');
  assert.strictEqual(fs[0].options.length, 10);
  assert.strictEqual(fs[0].options[0], '+4 — Агрессивность (яростный, опасный для персонала)');
  assert.strictEqual(fs[0].options[1], '+3 — Очень возбуждён (срывает трубки, катетеры, агрессивен)');
  assert.strictEqual(fs[0].options[2],
    '+2 — Возбуждён (частые нецеленаправленные движения, не координируется с респиратором)');
  assert.strictEqual(fs[0].options[3], '+1 — Беспокоен (тревожен, но движения не агрессивные)');
  assert.strictEqual(fs[0].options[4], '0 — В сознании и спокоен');
  assert.strictEqual(fs[0].options[5], '−1 — Сонливость: открывает глаза на голос и удерживает зрительный контакт ≥ 10 с');
  assert.strictEqual(fs[0].options[6], '−2 — Лёгкая седация: открывает глаза на голос и удерживает зрительный контакт < 10 с');
  assert.strictEqual(fs[0].options[7], '−3 — Умеренная седация: движение или открывание глаз на голос без зрительного контакта');
  assert.strictEqual(fs[0].options[8], '−4 — Глубокая седация: нет реакции на голос, есть движение при физической стимуляции');
  assert.strictEqual(fs[0].options[9], '−5 — Не пробуждается: нет ответа на голос и физическую стимуляцию');

  assert.strictEqual(fs[1].type, 'section');
  assert.strictEqual(fs[1].label, 'Интерпретация уровней');
  assert.deepStrictEqual(fs.slice(2).map(function (f) { return [f.type, f.text, f.tone]; }), [
    ['info', '+1…+4 — Возбуждение (оценить причину и риск)', 'danger'],
    ['info', '0…−2 — От бодрствования до лёгкой седации', 'success'],
    ['info', '−3…−5 — От умеренной седации до отсутствия ответа', 'info']
  ]);
  assert.strictEqual(buildManualValues(manual('rass')).choice('level'), -1);
});

test('HEART fields: five required selects with 0/1/2-point options', function () {
  const f = fieldMap('heart');
  assert.deepStrictEqual(idsOf('heart'), ['history', 'ecg', 'age', 'riskFactors', 'troponin']);
  const labels = {
    history: 'H - Анамнез:',
    ecg: 'E - ЭКГ:',
    age: 'A - Возраст:',
    riskFactors: 'R - Факторы риска (АГ, СД, курение и др.):',
    troponin: 'T - Тропонин:'
  };
  for (const id of Object.keys(labels)) {
    assert.strictEqual(f[id].type, 'choice');
    assert.strictEqual(f[id].required, true);
    assert.strictEqual(f[id].style, 'select');
    assert.strictEqual(f[id].label, labels[id]);
    assert.strictEqual(f[id].placeholder, 'Выберите вариант');
    assert.strictEqual(f[id].options.length, 3);
  }
  assert.deepStrictEqual(f.history.options, [
    'Низкая (некардиальная), 0', 'Средняя (атипичная), 1', 'Высокая (типичная стенокардия), 2'
  ]);
  assert.deepStrictEqual(f.ecg.options, [
    'Норма, 0', 'Неспецифические изменения, 1', 'Значимая депрессия ST, 2'
  ]);
  assert.deepStrictEqual(f.age.options, ['< 45 лет, 0', '45–64 года, 1', '≥ 65 лет, 2']);
  assert.deepStrictEqual(f.riskFactors.options, [
    'Нет факторов риска, 0', '1–2 фактора риска, 1', '≥ 3 факторов или атеросклероз, 2'
  ]);
  assert.deepStrictEqual(f.troponin.options, ['Норма, 0', '1–3х ВГН, 1', '> 3х ВГН, 2']);
});

test('NEWS 2 fields: required vitals, temperature units, flags and ACVPU radio', function () {
  const fs = manual('news2').fields;
  const f = fieldMap('news2');
  assert.deepStrictEqual(fs.map(function (x) { return x.type; }), [
    'section', 'number', 'number', 'check', 'check', 'number', 'number', 'number',
    'section', 'choice', 'info'
  ]);
  assert.deepStrictEqual(idsOf('news2'), [
    'rr', 'spo2', 'spo2Scale2', 'oxygen', 'sbp', 'hr', 'temperature', 'consciousness'
  ]);
  assert.strictEqual(fs[0].label, 'Физиологические параметры');

  assert.strictEqual(f.rr.label, 'Частота дыхания (дых./мин)');
  assert.strictEqual(f.rr.placeholder, 'Например, 18');
  assert.strictEqual(f.rr.min, 1);
  assert.strictEqual(f.rr.decimals, 0);
  assert.strictEqual(f.rr.optional, false);

  assert.strictEqual(f.spo2.label, 'SpO₂ (%)');
  assert.strictEqual(f.spo2.placeholder, 'Например, 96');
  assert.strictEqual(f.spo2.min, 1);
  assert.strictEqual(f.spo2.max, 100);
  assert.strictEqual(f.spo2.decimals, 0);
  assert.strictEqual(f.spo2.optional, false);

  assert.strictEqual(f.spo2Scale2.type, 'check');
  assert.strictEqual(f.spo2Scale2.label,
    'SpO₂ Scale 2: подтверждённая гиперкапническая дыхательная недостаточность — только по клиническому решению');
  assert.ok(!f.spo2Scale2.label.includes('ХОБЛ'));
  assert(!f.spo2Scale2.defaultChecked);
  assert.strictEqual(f.oxygen.type, 'check');
  assert.strictEqual(f.oxygen.label, 'Дополнительный кислород (+2 балла)');
  assert(!f.oxygen.defaultChecked);

  assert.strictEqual(f.sbp.label, 'Систолическое АД (мм рт. ст.)');
  assert.strictEqual(f.sbp.placeholder, 'Например, 120');
  assert.strictEqual(f.sbp.min, 1);
  assert.strictEqual(f.sbp.optional, false);
  assert.strictEqual(f.hr.label, 'ЧСС (уд/мин)');
  assert.strictEqual(f.hr.placeholder, 'Например, 80');
  assert.strictEqual(f.hr.min, 1);
  assert.strictEqual(f.hr.optional, false);

  assert.strictEqual(f.temperature.label, 'Температура');
  assert.strictEqual(f.temperature.placeholder, 'Например, 36.8');
  assert.strictEqual(f.temperature.min, 25);
  assert.strictEqual(f.temperature.max, 45);
  assert.strictEqual(f.temperature.decimals, 1);
  assert.strictEqual(f.temperature.optional, false);
  assert.strictEqual(f.temperature.unitPrefKey, 'UNIT_TEMPERATURE');
  assert.strictEqual(f.temperature.units.length, 2);
  assert.strictEqual(f.temperature.units[0].label, '°C');
  assert.strictEqual(f.temperature.units[1].label, '°F');
  assert.strictEqual(f.temperature.units[0].factor, 1);

  assert.strictEqual(fs[8].label, 'Сознание (ACVPU)');
  assert.strictEqual(fs[8].hint, 'Alert — 0 баллов. New Confusion, Voice, Pain, Unresponsive — по 3 балла.');
  assert.strictEqual(f.consciousness.type, 'choice');
  assert.strictEqual(f.consciousness.required, true);
  assert.strictEqual(f.consciousness.style, 'radio');
  assert.strictEqual(f.consciousness.label, '');
  assert.deepStrictEqual(f.consciousness.options, [
    'Alert — бодрствует, ориентирован (0)',
    'New Confusion — новая спутанность (3)',
    'Voice — реагирует на голос (3)',
    'Pain — реагирует на боль (3)',
    'Unresponsive — не реагирует (3)'
  ]);
  assert.strictEqual(fs[10].type, 'info');
  assert.strictEqual(fs[10].text,
    'Шкала предназначена для взрослых пациентов (≥ 16 лет) и не заменяет клиническую оценку врача.');
});

test('PEWS fields: three grouped required radios, extra +2 check and disclaimer', function () {
  const fs = manual('pews').fields;
  const f = fieldMap('pews');
  assert.deepStrictEqual(fs.map(function (x) { return x.type; }), [
    'section', 'choice', 'section', 'choice', 'section', 'choice', 'check', 'info', 'info'
  ]);
  assert.deepStrictEqual(idsOf('pews'), ['neurological', 'cardiovascular', 'respiratory', 'extra']);

  assert.strictEqual(fs[0].label, '1. Неврологический статус');
  assert.strictEqual(fs[0].hint, 'Оценка уровня сознания и реакции ребёнка');
  assert.strictEqual(fs[2].label, '2. Сердечно-сосудистая система');
  assert.strictEqual(fs[2].hint, 'Оценка перфузии, цвета кожи и частоты сердечных сокращений (ЧСС)');
  assert.strictEqual(fs[4].label, '3. Дыхательная система');
  assert.strictEqual(fs[4].hint, 'Характер дыхания, усилие и потребность в кислороде');

  for (const id of ['neurological', 'cardiovascular', 'respiratory']) {
    assert.strictEqual(f[id].type, 'choice');
    assert.strictEqual(f[id].required, true);
    assert.strictEqual(f[id].style, 'radio');
    assert.strictEqual(f[id].label, '');
    assert.strictEqual(f[id].options.length, 4);
  }
  assert.deepStrictEqual(f.neurological.options, [
    '0 — Активен', '1 — Сонливый / гипоактивный', '2 — Раздражительный',
    '3 — Вялый / оглушённый / сниженная реакция на боль'
  ]);
  assert.strictEqual(f.cardiovascular.options[0], '0 — Розовый или ВНК 1–2 сек');
  assert.strictEqual(f.cardiovascular.options[3],
    '3 — Серый / цианотичный, или ВНК ≥ 5 сек, или ЧСС на 30 уд/мин выше границы, или брадикардия');
  assert.strictEqual(f.respiratory.options[0], '0 — ЧДД в норме для возраста, без втяжений');
  assert.strictEqual(f.respiratory.options[3],
    '3 — ЧДД < или = на 5 дых. в минуту ниже нормы, выраженные втяжения и стонущее дыхание, FiO₂ ≥ 50% или 8 л/мин O₂');

  assert.strictEqual(f.extra.type, 'check');
  assert.strictEqual(f.extra.label, 'Дополнительные баллы (+2)');
  assert(!f.extra.defaultChecked);
  assert.strictEqual(fs[7].text,
    'Отметьте, если ребёнок получал ингаляцию за последние 15 минут или у него сохраняется рвота после операции.');
  assert.strictEqual(fs[8].text,
    'ВНК — время наполнения капилляров. Шкала является вспомогательным инструментом и не заменяет клиническую оценку врача.');
});

test('required choices/numbers block evaluation when missing; checkboxes alone stay valid', function () {
  throwsMessage(function () { evaluateRegistered('glasgow'); },
    'Пожалуйста, выберите все значения из списков');
  throwsMessage(function () { evaluateRegistered('heart'); },
    'Пожалуйста, заполните все поля');
  throwsMessage(function () { evaluateRegistered('rass'); },
    'Пожалуйста, выберите уровень RASS');
  throwsMessage(function () { evaluateRegistered('news2'); },
    'Заполните все параметры и выберите уровень сознания');
  throwsMessage(function () { evaluateRegistered('pews'); },
    'Заполните все 3 основных параметра');

  expectOutcome('qsofa', {}, {
    score: 'Сумма баллов: 0', interpretation: 'Низкий риск', level: L.NONE, scoreValue: 0
  });
  expectOutcome('curb', {}, {
    score: 'Сумма баллов: 0',
    interpretation: 'Риск: Низкий риск (Класс I)',
    recommendation: 'Амбулаторное лечение',
    level: L.NONE,
    scoreValue: 0
  });
});

/* =====================================================================
   GCS
   ===================================================================== */

const GCS_EYE = [4, 3, 2, 1];
const GCS_MOTOR = [6, 5, 4, 3, 2, 1];
const GCS_VERBAL = [5, 4, 3, 2, 1];

function gcsComa(total) {
  if (total === 15) return 'Ясное сознание';
  if (total >= 13) return 'Оглушение';
  if (total >= 9) return 'Сопор';
  if (total >= 4) return 'Кома';
  return 'Глубокая кома';
}

function gcsLevel(total) {
  return total >= 13 ? L.NONE : total >= 9 ? L.WARN : L.DANGER;
}

test('GCS: all 120 component combinations follow calculateTotal/consciousnessFor/severityFor', function () {
  let count = 0;
  for (let e = 0; e < GCS_EYE.length; e++) {
    for (let m = 0; m < GCS_MOTOR.length; m++) {
      for (let v = 0; v < GCS_VERBAL.length; v++) {
        const eye = GCS_EYE[e];
        const motor = GCS_MOTOR[m];
        const verbal = GCS_VERBAL[v];
        const total = eye + motor + verbal;
        const r = evaluateRegistered('glasgow', {eye: e, motor: m, verbal: v});
        assert.strictEqual(r.score, 'ШКГ: ' + points(total), 'score E' + eye + ' M' + motor + ' V' + verbal);
        assert.strictEqual(r.interpretation, 'Уровень комы: ' + gcsComa(total), 'coma for ' + total);
        assert.strictEqual(r.level, gcsLevel(total), 'level for ' + total);
        assert.strictEqual(r.scoreValue, total);
        assert.strictEqual(r.recommendation, '');
        assert.deepStrictEqual(r.details, [
          'Глаза: ' + eye + ' + Движение: ' + motor + ' + Речь: ' + verbal
        ]);
        count++;
      }
    }
  }
  assert.strictEqual(count, 120);
});

test('GCS: exact headline and coma-level wording at each band boundary', function () {
  const cases = [
    {o: {eye: 0, motor: 0, verbal: 0}, total: 15, score: 'ШКГ: 15 баллов', coma: 'Ясное сознание'},
    {o: {eye: 0, motor: 0, verbal: 1}, total: 14, score: 'ШКГ: 14 баллов', coma: 'Оглушение'},
    {o: {eye: 0, motor: 1, verbal: 1}, total: 13, score: 'ШКГ: 13 баллов', coma: 'Оглушение'},
    {o: {eye: 0, motor: 2, verbal: 1}, total: 12, score: 'ШКГ: 12 баллов', coma: 'Сопор'},
    {o: {eye: 2, motor: 2, verbal: 2}, total: 9, score: 'ШКГ: 9 баллов', coma: 'Сопор'},
    {o: {eye: 2, motor: 2, verbal: 3}, total: 8, score: 'ШКГ: 8 баллов', coma: 'Кома'},
    {o: {eye: 3, motor: 4, verbal: 4}, total: 4, score: 'ШКГ: 4 балла', coma: 'Кома'},
    {o: {eye: 3, motor: 5, verbal: 4}, total: 3, score: 'ШКГ: 3 балла', coma: 'Глубокая кома'}
  ];
  for (const c of cases) {
    expectOutcome('glasgow', c.o, {
      score: c.score,
      interpretation: 'Уровень комы: ' + c.coma,
      level: gcsLevel(c.total),
      scoreValue: c.total
    });
  }
});

test('GCS-P: subtraction, calculation line, headline line and the floor of 1', function () {
  expectOutcome('glasgow', {eye: 0, motor: 2, verbal: 1, pupils: true, pupilReaction: 1}, {
    score: 'ШКГ: 12 баллов',
    interpretation: 'Уровень комы: Сопор',
    level: L.WARN,
    scoreValue: 12,
    details: [
      'Глаза: 4 + Движение: 4 + Речь: 4',
      'Расчет GCS-P: 12 - 1 (не реагирует 1 зрачок) = 11',
      'GCS-P (с учетом зрачков): 11'
    ]
  });

  expectOutcome('glasgow', {eye: 0, motor: 0, verbal: 0, pupils: true, pupilReaction: 0}, {
    score: 'ШКГ: 15 баллов',
    level: L.NONE,
    scoreValue: 15,
    details: [
      'Глаза: 4 + Движение: 6 + Речь: 5',
      'Расчет GCS-P: 15 - 0 (зрачки реагируют) = 15',
      'GCS-P (с учетом зрачков): 15'
    ]
  });

  expectOutcome('glasgow', {eye: 0, motor: 0, verbal: 0, pupils: true, pupilReaction: 2}, {
    scoreValue: 15,
    details: [
      'Глаза: 4 + Движение: 6 + Речь: 5',
      'Расчет GCS-P: 15 - 2 (не реагируют оба зрачка) = 13',
      'GCS-P (с учетом зрачков): 13'
    ]
  });

  expectOutcome('glasgow', {eye: 3, motor: 5, verbal: 4, pupils: true, pupilReaction: 2}, {
    score: 'ШКГ: 3 балла',
    interpretation: 'Уровень комы: Глубокая кома',
    level: L.DANGER,
    scoreValue: 3,
    details: [
      'Глаза: 1 + Движение: 1 + Речь: 1',
      'Расчет GCS-P: 3 - 2 (не реагируют оба зрачка) = 1',
      'GCS-P (с учетом зрачков): 1'
    ]
  });
});

test('GCS-P is ignored when the pupils switch is off', function () {
  expectOutcome('glasgow', {eye: 0, motor: 0, verbal: 1, pupils: false, pupilReaction: 2}, {
    score: 'ШКГ: 14 баллов',
    interpretation: 'Уровень комы: Оглушение',
    scoreValue: 14,
    details: ['Глаза: 4 + Движение: 6 + Речь: 4']
  });
});

test('GCS validation: missing spinner values, missing conditional pupil reaction, bad index', function () {
  throwsMessage(function () { evaluateRegistered('glasgow', {eye: 0, motor: 0}); },
    'Пожалуйста, выберите все значения из списков');
  throwsMessage(function () { evaluateRegistered('glasgow', {eye: 0, motor: 0, verbal: 0, pupils: true}); },
    'Пожалуйста, выберите все значения из списков');
  throwsMessage(function () { evaluateRegistered('glasgow', {eye: 9, motor: 0, verbal: 0}); },
    'Пожалуйста, выберите все значения из списков');
  throwsMessage(function () { evaluateRegistered('glasgow', {eye: 0, motor: 0, verbal: 0, pupils: true, pupilReaction: 3}); },
    'Пожалуйста, выберите все значения из списков');
  // Hidden pupilReaction must not be validated while the switch is off.
  expectOutcome('glasgow', {eye: 0, motor: 0, verbal: 0, pupils: false, pupilReaction: 99}, {
    scoreValue: 15
  });
});

/* =====================================================================
   qSOFA
   ===================================================================== */

test('qSOFA: all 8 criterion combinations; >= 2 is high risk', function () {
  const ids = ['sbp', 'rr', 'gcs'];
  let count = 0;
  for (let mask = 0; mask < 8; mask++) {
    const overrides = {};
    let total = 0;
    ids.forEach(function (id, i) {
      const on = !!(mask & (1 << i));
      overrides[id] = on;
      if (on) total++;
    });
    const r = evaluateRegistered('qsofa', overrides);
    const high = total >= 2;
    assert.strictEqual(r.score, 'Сумма баллов: ' + total);
    assert.strictEqual(r.interpretation,
      high ? 'Высокий риск неблагоприятного исхода!' : 'Низкий риск');
    assert.strictEqual(r.level, high ? L.DANGER : L.NONE);
    assert.strictEqual(r.scoreValue, total);
    assert.strictEqual(r.recommendation, '');
    assert.deepStrictEqual(r.details, []);
    count++;
  }
  assert.strictEqual(count, 8);
});

test('qSOFA: each single criterion adds one point and stays low risk', function () {
  for (const id of ['sbp', 'rr', 'gcs']) {
    expectOutcome('qsofa', {[id]: true}, {
      score: 'Сумма баллов: 1', interpretation: 'Низкий риск', level: L.NONE, scoreValue: 1
    });
  }
});

/* =====================================================================
   CURB-65
   ===================================================================== */

test('CURB-65: all 32 combinations follow the <=1 / 2 / >=3 risk classes', function () {
  const ids = ['confusion', 'urea', 'rr', 'bp', 'age'];
  let count = 0;
  for (let mask = 0; mask < 32; mask++) {
    const overrides = {};
    let total = 0;
    ids.forEach(function (id, i) {
      const on = !!(mask & (1 << i));
      overrides[id] = on;
      if (on) total++;
    });
    let interpretation, recommendation, level;
    if (total <= 1) {
      interpretation = 'Риск: Низкий риск (Класс I)';
      recommendation = 'Амбулаторное лечение';
      level = L.NONE;
    } else if (total === 2) {
      interpretation = 'Риск: Средний риск (Класс II)';
      recommendation = 'Краткосрочная госпитализация или наблюдение';
      level = L.INFO;
    } else {
      interpretation = 'Риск: Высокий риск (Класс III)';
      recommendation = 'Экстренная госпитализация, рассмотреть ОРИТ';
      level = L.DANGER;
    }
    const r = evaluateRegistered('curb', overrides);
    assert.strictEqual(r.score, 'Сумма баллов: ' + total, 'mask ' + mask);
    assert.strictEqual(r.interpretation, interpretation, 'mask ' + mask);
    assert.strictEqual(r.recommendation, recommendation, 'mask ' + mask);
    assert.strictEqual(r.level, level, 'mask ' + mask);
    assert.strictEqual(r.scoreValue, total);
    assert.deepStrictEqual(r.details, []);
    count++;
  }
  assert.strictEqual(count, 32);
});

test('CURB-65: each criterion alone is one point; five criteria give the maximum', function () {
  for (const id of ['confusion', 'urea', 'rr', 'bp', 'age']) {
    expectOutcome('curb', {[id]: true}, {
      score: 'Сумма баллов: 1',
      interpretation: 'Риск: Низкий риск (Класс I)',
      recommendation: 'Амбулаторное лечение',
      level: L.NONE,
      scoreValue: 1
    });
  }
  expectOutcome('curb', {confusion: true, urea: true, rr: true, bp: true, age: true}, {
    score: 'Сумма баллов: 5',
    interpretation: 'Риск: Высокий риск (Класс III)',
    recommendation: 'Экстренная госпитализация, рассмотреть ОРИТ',
    level: L.DANGER,
    scoreValue: 5
  });
});

/* =====================================================================
   RASS
   ===================================================================== */

const RASS_SCORES = [4, 3, 2, 1, 0, -1, -2, -3, -4, -5];
const RASS_LEVELS = [
  L.DANGER, L.DANGER, L.DANGER, L.WARN, L.NONE, L.NONE, L.NONE, L.WARN, L.DANGER, L.DANGER
];

test('RASS: all 10 levels — signed headline, interpretation and colour-derived level', function () {
  for (let i = 0; i < RASS_SCORES.length; i++) {
    const score = RASS_SCORES[i];
    const formatted = score > 0 ? '+' + score : String(score);
    expectOutcome('rass', {level: i}, {
      score: 'Оценка RASS: ' + formatted,
      interpretation: manual('rass').fields[0].options[i],
      recommendation: '',
      details: [],
      level: RASS_LEVELS[i],
      scoreValue: score
    });
  }
});

test('RASS: scores −2…0 are green, +1/−3 orange, remaining levels red', function () {
  expectOutcome('rass', {level: 6}, {score: 'Оценка RASS: -2', level: L.NONE, scoreValue: -2});
  expectOutcome('rass', {level: 5}, {score: 'Оценка RASS: -1', level: L.NONE, scoreValue: -1});
  expectOutcome('rass', {level: 4}, {score: 'Оценка RASS: 0', level: L.NONE, scoreValue: 0});
  expectOutcome('rass', {level: 3}, {score: 'Оценка RASS: +1', level: L.WARN, scoreValue: 1});
  expectOutcome('rass', {level: 7}, {score: 'Оценка RASS: -3', level: L.WARN, scoreValue: -3});
  expectOutcome('rass', {level: 0}, {score: 'Оценка RASS: +4', level: L.DANGER, scoreValue: 4});
  expectOutcome('rass', {level: 9}, {score: 'Оценка RASS: -5', level: L.DANGER, scoreValue: -5});
});

test('RASS validation: missing choice and invalid index are rejected', function () {
  throwsMessage(function () { evaluateRegistered('rass'); },
    'Пожалуйста, выберите уровень RASS');
  throwsMessage(function () { evaluateRegistered('rass', {level: -1}); },
    'Пожалуйста, выберите уровень RASS');
  throwsMessage(function () { evaluateRegistered('rass', {level: 10}); },
    'Пожалуйста, выберите уровень RASS');
});

/* =====================================================================
   HEART
   ===================================================================== */

function heartBranch(total) {
  if (total <= 3) {
    return {interpretation: 'Низкий риск (амбулаторно)', level: L.NONE};
  }
  if (total <= 6) {
    return {interpretation: 'Средний риск (наблюдение)', level: L.WARN};
  }
  return {interpretation: 'Высокий риск (экстренная госпитализация)', level: L.DANGER};
}

test('HEART: all 243 combinations; 0–3 low, 4–6 moderate, 7–10 high', function () {
  let count = 0;
  for (let h = 0; h < 3; h++) {
    for (let e = 0; e < 3; e++) {
      for (let a = 0; a < 3; a++) {
        for (let r = 0; r < 3; r++) {
          for (let t = 0; t < 3; t++) {
            const total = h + e + a + r + t;
            const branch = heartBranch(total);
            const overrides = {history: h, ecg: e, age: a, riskFactors: r, troponin: t};
            const res = evaluateRegistered('heart', overrides);
            assert.strictEqual(res.score, 'Сумма баллов: ' + total);
            assert.strictEqual(res.interpretation, branch.interpretation, 'total ' + total);
            assert.strictEqual(res.level, branch.level, 'total ' + total);
            assert.strictEqual(res.scoreValue, total);
            assert.strictEqual(res.recommendation, '');
            assert.deepStrictEqual(res.details, []);
            count++;
          }
        }
      }
    }
  }
  assert.strictEqual(count, 243);
});

test('HEART: each component contributes 0–2; boundary totals 3/4/6/7/10', function () {
  // 3 → low, 4 → moderate, 6 → moderate, 7 → high, 10 → high.
  expectOutcome('heart', {history: 1, ecg: 1, age: 1, riskFactors: 0, troponin: 0}, {
    score: 'Сумма баллов: 3',
    interpretation: 'Низкий риск (амбулаторно)',
    level: L.NONE,
    scoreValue: 3
  });
  expectOutcome('heart', {history: 2, ecg: 1, age: 1, riskFactors: 0, troponin: 0}, {
    score: 'Сумма баллов: 4',
    interpretation: 'Средний риск (наблюдение)',
    level: L.WARN,
    scoreValue: 4
  });
  expectOutcome('heart', {history: 2, ecg: 1, age: 1, riskFactors: 1, troponin: 1}, {
    score: 'Сумма баллов: 6',
    interpretation: 'Средний риск (наблюдение)',
    level: L.WARN,
    scoreValue: 6
  });
  expectOutcome('heart', {history: 2, ecg: 2, age: 1, riskFactors: 1, troponin: 1}, {
    score: 'Сумма баллов: 7',
    interpretation: 'Высокий риск (экстренная госпитализация)',
    level: L.DANGER,
    scoreValue: 7
  });
  expectOutcome('heart', {history: 2, ecg: 2, age: 2, riskFactors: 2, troponin: 2}, {
    score: 'Сумма баллов: 10',
    interpretation: 'Высокий риск (экстренная госпитализация)',
    level: L.DANGER,
    scoreValue: 10
  });
});

test('HEART validation: every one of the five selects is required', function () {
  const complete = {history: 1, ecg: 1, age: 1, riskFactors: 1, troponin: 1};
  for (const id of Object.keys(complete)) {
    const o = Object.assign({}, complete);
    delete o[id];
    throwsMessage(function () { evaluateRegistered('heart', o); },
      'Пожалуйста, заполните все поля');
  }
  throwsMessage(function () { evaluateRegistered('heart', {history: 3, ecg: 0, age: 0, riskFactors: 0, troponin: 0}); },
    'Пожалуйста, заполните все поля');
});

/* =====================================================================
   NEWS 2
   ===================================================================== */

const NEWS_BASE = {rr: 16, spo2: 98, sbp: 120, hr: 80, temperature: 36.8, consciousness: 0};

function newsOverrides(overrides) {
  return Object.assign({}, NEWS_BASE, overrides || {});
}

function news(overrides) {
  return evaluateRegistered('news2', newsOverrides(overrides));
}

test('NEWS 2: respiratory rate boundaries (0 / 1 / 2 / 3 points)', function () {
  const cases = [[8, 3], [9, 1], [11, 1], [12, 0], [20, 0], [21, 2], [24, 2], [25, 3]];
  for (const [rr, expected] of cases) {
    const r = news({rr: rr});
    assert.strictEqual(r.scoreValue, expected, 'rr=' + rr);
    assert.strictEqual(r.score, 'Сумма баллов: ' + expected + ' из 20', 'rr=' + rr);
  }
});

test('NEWS 2: SpO₂ Scale 1 boundaries', function () {
  const cases = [[90, 3], [91, 3], [92, 2], [93, 2], [94, 1], [95, 1], [96, 0], [100, 0]];
  for (const [spo2, expected] of cases) {
    const r = news({spo2: spo2});
    assert.strictEqual(r.scoreValue, expected, 'spo2=' + spo2);
  }
});

test('NEWS 2: SpO₂ Scale 2 boundaries (COPD / hypercapnic respiratory failure)', function () {
  const air = [
    [83, 3], [84, 2], [85, 2], [86, 1], [87, 1], [88, 0], [92, 0],
    [93, 0], [94, 0], [95, 0], [96, 0], [97, 0], [100, 0]
  ];
  for (const [spo2, expected] of air) {
    const r = news({spo2: spo2, spo2Scale2: true});
    assert.strictEqual(r.scoreValue, expected, 'scale2 on air spo2=' + spo2);
  }
  // Above 92% Scale 2 points apply only on supplemental oxygen; the
  // displayed total also includes the 2 points for oxygen itself.
  const onOxygen = [
    [83, 5], [84, 4], [86, 3], [88, 2], [92, 2],
    [93, 3], [94, 3], [95, 4], [96, 4], [97, 5], [100, 5]
  ];
  for (const [spo2, expected] of onOxygen) {
    const r = news({spo2: spo2, spo2Scale2: true, oxygen: true});
    assert.strictEqual(r.scoreValue, expected, 'scale2 on oxygen spo2=' + spo2);
  }
  // The same value scores differently under the two scales (90 → 3 vs 0).
  assert.strictEqual(news({spo2: 90}).scoreValue, 3);
  assert.strictEqual(news({spo2: 90, spo2Scale2: true}).scoreValue, 0);
  // RCP example: on air, Scale 2, SpO₂ 97% with all other observations normal.
  const example = news({spo2: 97, spo2Scale2: true});
  assert.strictEqual(example.scoreValue, 0);
  assert.strictEqual(example.interpretation, 'Риск: Низкий (0–4)');
});

test('NEWS 2: systolic BP boundaries', function () {
  const cases = [[1, 3], [90, 3], [91, 2], [100, 2], [101, 1], [110, 1], [111, 0], [219, 0], [220, 3]];
  for (const [sbp, expected] of cases) {
    assert.strictEqual(news({sbp: sbp}).scoreValue, expected, 'sbp=' + sbp);
  }
});

test('NEWS 2: heart rate boundaries', function () {
  const cases = [
    [1, 3], [40, 3], [41, 1], [50, 1], [51, 0], [90, 0],
    [91, 1], [110, 1], [111, 2], [130, 2], [131, 3]
  ];
  for (const [hr, expected] of cases) {
    assert.strictEqual(news({hr: hr}).scoreValue, expected, 'hr=' + hr);
  }
});

test('NEWS 2: temperature boundaries', function () {
  const fahrenheitCutoff = 100.4 * (5 / 9) - 32 * (5 / 9);
  assert.strictEqual(evaluateRegistered('news2', newsOverrides({temperature: fahrenheitCutoff})).scoreValue, 0);
  const cases = [
    [25.0, 3], [35.0, 3], [35.1, 1], [36.0, 1], [36.1, 0], [38.0, 0],
    [38.1, 1], [39.0, 1], [39.1, 2], [45.0, 2]
  ];
  for (const [temperature, expected] of cases) {
    assert.strictEqual(news({temperature: temperature}).scoreValue, expected, 'temp=' + temperature);
  }
});

test('NEWS 2: ACVPU — Alert 0 points, any other level 3 points; oxygen adds 2', function () {
  assert.strictEqual(news({consciousness: 0}).scoreValue, 0);
  for (const c of [1, 2, 3, 4]) {
    assert.strictEqual(news({consciousness: c}).scoreValue, 3, 'consciousness=' + c);
    assert.strictEqual(news({consciousness: c}).level, L.WARN);
    assert.strictEqual(news({consciousness: c}).interpretation,
      'Риск: Низкий/средний (3 по одному параметру)');
  }
  assert.strictEqual(news({oxygen: true}).scoreValue, 2);
  assert.strictEqual(news({oxygen: true}).score, 'Сумма баллов: 2 из 20');
  // Oxygen alone is not a "single parameter = 3" trigger; total 2 stays low.
  expectOutcome('news2', newsOverrides({oxygen: true}), {
    interpretation: 'Риск: Низкий (0–4)',
    recommendation: 'Мониторинг минимум каждые 4–6 часов. Информировать медсестру; при необходимости увеличить частоту наблюдения.',
    level: L.NONE,
    scoreValue: 2
  });
});

test('NEWS 2: risk branches and recommendation wording', function () {
  // 0 → low with the zero-specific recommendation.
  expectOutcome('news2', newsOverrides({}), {
    score: 'Сумма баллов: 0 из 20',
    interpretation: 'Риск: Низкий (0–4)',
    recommendation: 'Мониторинг минимум каждые 12 часов. Продолжить рутинную оценку.',
    level: L.NONE,
    scoreValue: 0
  });

  // 1–4 without a single parameter = 3 → low with the usual recommendation.
  expectOutcome('news2', newsOverrides({rr: 9}), {
    score: 'Сумма баллов: 1 из 20',
    interpretation: 'Риск: Низкий (0–4)',
    recommendation: 'Мониторинг минимум каждые 4–6 часов. Информировать медсестру; при необходимости увеличить частоту наблюдения.',
    level: L.NONE,
    scoreValue: 1
  });
  expectOutcome('news2', newsOverrides({rr: 9, hr: 91, sbp: 101, temperature: 38.1}), {
    score: 'Сумма баллов: 4 из 20',
    interpretation: 'Риск: Низкий (0–4)',
    recommendation: 'Мониторинг минимум каждые 4–6 часов. Информировать медсестру; при необходимости увеличить частоту наблюдения.',
    level: L.NONE,
    scoreValue: 4
  });

  // A single parameter = 3 at total 3 and 4 → low/medium, yellow.
  expectOutcome('news2', newsOverrides({rr: 25}), {
    score: 'Сумма баллов: 3 из 20',
    interpretation: 'Риск: Низкий/средний (3 по одному параметру)',
    recommendation: 'Ежечасный мониторинг. Медсестра уведомляет врача для оценки необходимости усиления терапии.',
    level: L.WARN,
    scoreValue: 3
  });
  expectOutcome('news2', newsOverrides({rr: 25, hr: 91}), {
    score: 'Сумма баллов: 4 из 20',
    interpretation: 'Риск: Низкий/средний (3 по одному параметру)',
    recommendation: 'Ежечасный мониторинг. Медсестра уведомляет врача для оценки необходимости усиления терапии.',
    level: L.WARN,
    scoreValue: 4
  });

  // 5–6 → medium even when a single parameter is 3 (the >= 5 branch wins).
  expectOutcome('news2', newsOverrides({rr: 21, hr: 111, sbp: 101}), {
    score: 'Сумма баллов: 5 из 20',
    interpretation: 'Риск: Средний (5–6)',
    recommendation: 'Ежечасный мониторинг. НЕМЕДЛЕННО уведомить врача и запросить срочную оценку состояния.',
    level: L.WARN,
    scoreValue: 5
  });
  expectOutcome('news2', newsOverrides({rr: 25, hr: 111, sbp: 101}), {
    score: 'Сумма баллов: 6 из 20',
    interpretation: 'Риск: Средний (5–6)',
    recommendation: 'Ежечасный мониторинг. НЕМЕДЛЕННО уведомить врача и запросить срочную оценку состояния.',
    level: L.WARN,
    scoreValue: 6
  });

  // 7+ → high, dark red.
  expectOutcome('news2', newsOverrides({rr: 25, sbp: 90, hr: 91}), {
    score: 'Сумма баллов: 7 из 20',
    interpretation: 'Риск: Высокий (≥ 7)',
    recommendation: 'Постоянный мониторинг. НЕМЕДЛЕННО уведомить врача, экстренная оценка командой; рассмотреть перевод в ОРИТ.',
    level: L.DANGER,
    scoreValue: 7
  });
});

test('NEWS 2: maximum total is 20; oxygen pushes 3 to medium; single-parameter trigger excludes oxygen', function () {
  expectOutcome('news2', newsOverrides({
    rr: 25, spo2: 88, oxygen: true, sbp: 220, hr: 131, consciousness: 4, temperature: 35.0
  }), {
    score: 'Сумма баллов: 20 из 20',
    interpretation: 'Риск: Высокий (≥ 7)',
    recommendation: 'Постоянный мониторинг. НЕМЕДЛЕННО уведомить врача, экстренная оценка командой; рассмотреть перевод в ОРИТ.',
    level: L.DANGER,
    scoreValue: 20
  });

  // 3 (RR) + 2 (oxygen) = 5 → medium, not low/medium.
  expectOutcome('news2', newsOverrides({rr: 25, oxygen: true}), {
    score: 'Сумма баллов: 5 из 20',
    interpretation: 'Риск: Средний (5–6)',
    level: L.WARN,
    scoreValue: 5
  });
});

test('NEWS 2 validation: required vitals/consciousness and Android parser rules', function () {
  const required = 'Заполните все параметры и выберите уровень сознания';
  for (const id of ['rr', 'spo2', 'sbp', 'hr', 'temperature', 'consciousness']) {
    const o = newsOverrides({});
    delete o[id];
    throwsMessage(function () { evaluateRegistered('news2', o); }, required);
  }
  // Fractional and signed strings are rejected like Integer.parseInt("-5") / "18.5".
  for (const [id, bad] of [['rr', 18.5], ['rr', -5], ['rr', 0], ['spo2', 0], ['sbp', 0], ['hr', 0]]) {
    const o = newsOverrides({});
    o[id] = bad;
    throwsMessage(function () { evaluateRegistered('news2', o); }, required);
  }
  throwsMessage(function () { evaluateRegistered('news2', newsOverrides({spo2: 101})); },
    'SpO₂ должен быть от 0 до 100%');
  for (const temperature of [24.9, 45.1, 50, 0, -1]) {
    throwsMessage(function () { evaluateRegistered('news2', newsOverrides({temperature: temperature})); },
      'Температура должна быть от 25 до 45 °C');
  }
  throwsMessage(function () { evaluateRegistered('news2', newsOverrides({consciousness: 5})); }, required);
});

/* =====================================================================
   PEWS
   ===================================================================== */

const PEWS_LOW_REC = 'Поддерживать рутинную проверку жизненных показателей каждые 6 часов.';
const PEWS_ATTENTION_REC = 'Оценка медсестры. Повторить PEWS через 60 минут; если изменения сохраняются — уведомить врача.';
const PEWS_MODERATE_REC = 'Повторить PEWS через 30 минут. Немедленная оценка медсестры. Уведомить лечащего врача для определения необходимости вызова.';
const PEWS_HIGH_REC = 'Повторить PEWS через 20 минут. Оценка медсестры. Открыть вызов по ухудшению и зарегистрировать врачебные назначения.';
const PEWS_CRITICAL_REC = 'Поток СЛР (сердечно-лёгочная реанимация). Немедленный вызов экстренной помощи.';

function pewsBranch(total) {
  if (total === 0) {
    return {interpretation: 'Риск: Низкий риск (0)', recommendation: PEWS_LOW_REC, level: L.NONE};
  }
  if (total <= 2) {
    return {interpretation: 'Риск: Риск внимания (1–2)', recommendation: PEWS_ATTENTION_REC, level: L.WARN};
  }
  if (total === 3) {
    return {interpretation: 'Риск: Умеренный риск (3)', recommendation: PEWS_MODERATE_REC, level: L.WARN};
  }
  if (total <= 6) {
    return {interpretation: 'Риск: Высокий риск (4–6)', recommendation: PEWS_HIGH_REC, level: L.DANGER};
  }
  return {interpretation: 'Риск: Критический риск (7+)', recommendation: PEWS_CRITICAL_REC, level: L.DANGER};
}

test('PEWS: all 128 combinations follow calculateTotal/riskLevelFor (0 / 1–2 / 3 / 4–6 / 7+)', function () {
  let count = 0;
  for (let neuro = 0; neuro <= 3; neuro++) {
    for (let cardio = 0; cardio <= 3; cardio++) {
      for (let resp = 0; resp <= 3; resp++) {
        for (const extra of [false, true]) {
          const total = neuro + cardio + resp + (extra ? 2 : 0);
          const branch = pewsBranch(total);
          const r = evaluateRegistered('pews', {
            neurological: neuro, cardiovascular: cardio, respiratory: resp, extra: extra
          });
          assert.strictEqual(r.score, 'Сумма баллов: ' + total + ' из 11', 'total ' + total);
          assert.strictEqual(r.interpretation, branch.interpretation, 'total ' + total);
          assert.strictEqual(r.recommendation, branch.recommendation, 'total ' + total);
          assert.strictEqual(r.level, branch.level, 'total ' + total);
          assert.strictEqual(r.scoreValue, total);
          assert.deepStrictEqual(r.details, []);
          count++;
        }
      }
    }
  }
  assert.strictEqual(count, 128);
});

test('PEWS: extra +2 raises risk categories and maximum is 11', function () {
  expectOutcome('pews', {neurological: 0, cardiovascular: 0, respiratory: 0, extra: true}, {
    score: 'Сумма баллов: 2 из 11',
    interpretation: 'Риск: Риск внимания (1–2)',
    recommendation: PEWS_ATTENTION_REC,
    level: L.WARN,
    scoreValue: 2
  });
  expectOutcome('pews', {neurological: 1, cardiovascular: 0, respiratory: 0, extra: true}, {
    score: 'Сумма баллов: 3 из 11',
    interpretation: 'Риск: Умеренный риск (3)',
    recommendation: PEWS_MODERATE_REC,
    level: L.WARN,
    scoreValue: 3
  });
  expectOutcome('pews', {neurological: 3, cardiovascular: 3, respiratory: 3, extra: true}, {
    score: 'Сумма баллов: 11 из 11',
    interpretation: 'Риск: Критический риск (7+)',
    recommendation: PEWS_CRITICAL_REC,
    level: L.DANGER,
    scoreValue: 11
  });
});

test('PEWS validation: all three core parameters are required and in 0–3', function () {
  const incomplete = 'Заполните все 3 основных параметра';
  const complete = {neurological: 0, cardiovascular: 0, respiratory: 0};
  for (const id of Object.keys(complete)) {
    const o = Object.assign({}, complete);
    delete o[id];
    throwsMessage(function () { evaluateRegistered('pews', o); }, incomplete);
  }
  throwsMessage(function () {
    evaluateRegistered('pews', {neurological: 4, cardiovascular: 0, respiratory: 0});
  }, incomplete);
  throwsMessage(function () {
    evaluateRegistered('pews', {neurological: 0, cardiovascular: -1, respiratory: 0});
  }, incomplete);
  throwsMessage(function () {
    evaluateRegistered('pews', {neurological: 0, cardiovascular: 0, respiratory: 99});
  }, incomplete);
});

/* =====================================================================
   Cross-cutting: Android history hierarchy / i18n
   ===================================================================== */

test('outcomeBody reproduces the Android ResultActionsView result hierarchy', function () {
  // Order in ResultActionsView.RESULT_IDS: score → risk/coma → recommendation → details → GCS-P line.
  assert.strictEqual(Shkala.outcomeBody(evaluateRegistered('glasgow', {
    eye: 0, motor: 2, verbal: 1, pupils: true, pupilReaction: 1
  })), [
    'ШКГ: 12 баллов',
    'Уровень комы: Сопор',
    'Глаза: 4 + Движение: 4 + Речь: 4',
    'Расчет GCS-P: 12 - 1 (не реагирует 1 зрачок) = 11',
    'GCS-P (с учетом зрачков): 11'
  ].join('\n'));

  assert.strictEqual(Shkala.outcomeBody(evaluateRegistered('qsofa', {sbp: true, rr: true})),
    'Сумма баллов: 2\nВысокий риск неблагоприятного исхода!');
  assert.strictEqual(Shkala.outcomeBody(evaluateRegistered('curb', {confusion: true, urea: true, rr: true})),
    'Сумма баллов: 3\nРиск: Высокий риск (Класс III)\nЭкстренная госпитализация, рассмотреть ОРИТ');
  assert.strictEqual(Shkala.outcomeBody(evaluateRegistered('rass', {level: 6})),
    'Оценка RASS: -2\n−2 — Лёгкая седация: открывает глаза на голос и удерживает зрительный контакт < 10 с');
  assert.strictEqual(Shkala.outcomeBody(evaluateRegistered('heart', {
    history: 2, ecg: 2, age: 1, riskFactors: 1, troponin: 1
  })), 'Сумма баллов: 7\nВысокий риск (экстренная госпитализация)');
  assert.strictEqual(Shkala.outcomeBody(evaluateRegistered('news2', newsOverrides({
    rr: 21, hr: 111, sbp: 101
  }))), [
    'Сумма баллов: 5 из 20',
    'Риск: Средний (5–6)',
    'Ежечасный мониторинг. НЕМЕДЛЕННО уведомить врача и запросить срочную оценку состояния.'
  ].join('\n'));
  assert.strictEqual(Shkala.outcomeBody(evaluateRegistered('pews', {
    neurological: 1, cardiovascular: 2, respiratory: 3, extra: true
  })), [
    'Сумма баллов: 8 из 11',
    'Риск: Критический риск (7+)',
    'Поток СЛР (сердечно-лёгочная реанимация). Немедленный вызов экстренной помощи.'
  ].join('\n'));
});

test('outcome wording switches with the active language (en)', function () {
  Shkala.setLanguage('en');
  try {
    const g = evaluateRegistered('glasgow', {eye: 0, motor: 0, verbal: 0});
    assert.strictEqual(g.score, 'GCS: 15 points');
    assert.strictEqual(g.interpretation, 'Coma level: Clear consciousness');
    assert.deepStrictEqual(g.details, ['Eyes: 4 + Motor: 6 + Speech: 5']);

    const gp = evaluateRegistered('glasgow', {eye: 0, motor: 2, verbal: 1, pupils: true, pupilReaction: 1});
    assert.strictEqual(gp.details[1], 'GCS-P calculation: 12 - 1 (one pupil not reacting) = 11');
    assert.strictEqual(gp.details[2], 'GCS-P (with pupils): 11');

    assert.strictEqual(evaluateRegistered('qsofa', {sbp: true, rr: true}).interpretation,
      'High risk of an adverse outcome!');
    const c = evaluateRegistered('curb', {confusion: true, urea: true, rr: true});
    assert.strictEqual(c.interpretation, 'Risk: High risk (class III)');
    assert.strictEqual(c.recommendation, 'Emergency admission, consider ICU');
    assert.strictEqual(evaluateRegistered('heart', {history: 2, ecg: 2, age: 1, riskFactors: 1, troponin: 1}).score,
      'Total score: 7');
    assert.strictEqual(evaluateRegistered('rass', {level: 0}).score, 'RASS score: +4');

    const n = evaluateRegistered('news2', newsOverrides({rr: 21, hr: 111, sbp: 101}));
    assert.strictEqual(n.score, 'Total score: 5 of 20');
    assert.strictEqual(n.interpretation, 'Risk: Medium (5–6)');
    const p = evaluateRegistered('pews', {neurological: 1, cardiovascular: 2, respiratory: 3, extra: true});
    assert.strictEqual(p.score, 'Total score: 8 of 11');
    assert.strictEqual(p.interpretation, 'Risk: Critical risk (7+)');
  } finally {
    Shkala.setLanguage('ru');
  }
});

console.log('\n' + passed + ' passed, ' + failures.length + ' failed');
if (failures.length) {
  console.error('Failed: ' + failures.join('; '));
  process.exitCode = 1;
}
