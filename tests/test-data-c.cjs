/* Branch and boundary tests for js/scale-data-c.js.
   Run from Site/: node tests/test-data-c.cjs
   (or from the repo root: node Site/tests/test-data-c.cjs). */
const assert = require('assert');
const {Shkala, loadFiles, evaluateRegistered} = require('./_load.cjs');

loadFiles(['scale-data-c.js']);

const TAGS = ['nutric', 'nrs2002', 'energy', 'chadsvasc', 'hasbled', 'timi', 'killip', 'lee'];
const L = {NONE: 0, INFO: 1, WARN: 2, DANGER: 3};
const SUM = n => 'Сумма баллов: ' + n;

let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('ok   ' + name);
  } catch (err) {
    failures.push(name);
    console.error('FAIL ' + name + '\n     ' + String(err.message || err).split('\n').join('\n     '));
  }
}

/* Evaluate tag and compare the listed Outcome fields with the Java wording. */
function outcome(tag, overrides, expected) {
  const actual = evaluateRegistered(tag, overrides || {});
  for (const key of ['score', 'interpretation', 'recommendation', 'level', 'scoreValue']) {
    if (Object.prototype.hasOwnProperty.call(expected, key)) {
      assert.deepStrictEqual(actual[key], expected[key], tag + '.' + key);
    }
  }
  if (expected.details) assert.deepStrictEqual(actual.details, expected.details, tag + '.details');
  return actual;
}

const ENERGY_DETAIL = 'Расчётная потребность — ориентир, а не назначение; у пациента в ОРИТ предпочтительна непрямая калориметрия, если она доступна.';
function energyRecommendation(proteinMin, proteinMax) {
  return 'Ориентир по белку: ' + proteinMin + '–' + proteinMax + ' г/сут (1,2–2,0 г/кг). '
      + 'Начинать с 50–70% расчётного объёма и наращивать по переносимости; контроль фосфата и калия.';
}

const CHADS_LOW = {
  interpretation: 'Низкий риск инсульта',
  recommendation: 'Антикоагуляция обычно не показана; повторная оценка риска ежегодно.',
  level: L.NONE
};
const CHADS_MODERATE = {
  interpretation: 'Умеренный риск',
  recommendation: 'Обсудить антикоагуляцию с учётом риска кровотечения и предпочтений пациента.',
  level: L.INFO
};
const CHADS_HIGH = {
  interpretation: 'Высокий риск инсульта',
  recommendation: 'Антикоагуляция показана (при отсутствии противопоказаний); параллельно оценить HAS-BLED.',
  level: L.WARN
};

const LEE_DETAIL = 'Индекс LEE (RCRI): 0 — 0,4%, 1 — 0,9%, 2 — 7%, 3 и более — 11% крупных кардиальных осложнений.';

// ---------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------

test('all 8 assigned tags are registered as data evaluators', () => {
  for (const tag of TAGS) {
    assert.strictEqual(typeof Shkala.evaluators[tag], 'function', tag + ' evaluator missing');
    const scale = Shkala.scaleByTag(tag);
    assert(scale, tag + ' missing from meta');
    assert.strictEqual(!!scale.legacy, false, tag + ' should be data-driven');
  }
});

test('all 8 tags evaluate with minimum inputs and return a non-empty score', () => {
  for (const tag of TAGS) {
    const result = evaluateRegistered(tag);
    assert(typeof result.score === 'string' && result.score.length > 0, tag + ' empty score');
    assert(Array.isArray(result.details), tag + ' details not an array');
  }
});

// ---------------------------------------------------------------------
// Питание: mNUTRIC
// ---------------------------------------------------------------------

test('nutric: implementation is explicitly labelled as modified mNUTRIC without IL-6', () => {
  const scale = Shkala.scaleByTag('nutric');
  assert.strictEqual(scale.title, 'mNUTRIC');
  assert.ok(scale.subtitle.includes('без ИЛ-6'));
  assert.ok(scale.source.includes('de Vries'));
});

test('nutric: 0 points -> low risk, scoreValue 0', () => {
  outcome('nutric', {}, {
    score: SUM(0),
    interpretation: 'Низкий нутритивный риск',
    recommendation: 'Стандартный скрининг и питание по переносимости; повторная оценка при ухудшении.',
    details: [],
    level: L.NONE,
    scoreValue: 0
  });
});

test('nutric: 4 points stays low (boundary below 5)', () => {
  outcome('nutric', {age: 1, apache: 1, sofa: 1, comorbidity: 1}, {
    score: SUM(4),
    interpretation: 'Низкий нутритивный риск',
    recommendation: 'Стандартный скрининг и питание по переносимости; повторная оценка при ухудшении.',
    level: L.NONE,
    scoreValue: 4
  });
});

test('nutric: 5 points is high risk (threshold >= 5)', () => {
  outcome('nutric', {age: 1, apache: 1, sofa: 1, comorbidity: 1, days: 1}, {
    score: SUM(5),
    interpretation: 'Высокий нутритивный риск',
    recommendation: 'Показана активная нутритивная поддержка с ранним началом (24–48 часов) и контролем переносимости; обсудить объём белка 1,2–2,0 г/кг/сут.',
    details: [],
    level: L.WARN,
    scoreValue: 5
  });
});

test('nutric: max 9 points stays high risk', () => {
  outcome('nutric', {age: 2, apache: 3, sofa: 2, comorbidity: 1, days: 1}, {
    score: SUM(9),
    interpretation: 'Высокий нутритивный риск',
    level: L.WARN,
    scoreValue: 9
  });
});

// ---------------------------------------------------------------------
// Питание: NRS-2002
// ---------------------------------------------------------------------

test('nrs2002: 0 points -> no nutritional risk', () => {
  outcome('nrs2002', {}, {
    score: SUM(0),
    interpretation: 'Нутритивного риска нет',
    recommendation: 'Повторный скрининг ежедневно в ОРИТ и еженедельно в стационаре.',
    details: [],
    level: L.NONE,
    scoreValue: 0
  });
});

test('nrs2002: 2 points stays below threshold', () => {
  outcome('nrs2002', {nutrition: 2}, {
    score: SUM(2),
    interpretation: 'Нутритивного риска нет',
    recommendation: 'Повторный скрининг ежедневно в ОРИТ и еженедельно в стационаре.',
    level: L.NONE,
    scoreValue: 2
  });
});

test('nrs2002: 3 points via nutrition + severity -> risk present', () => {
  outcome('nrs2002', {nutrition: 2, severity: 1}, {
    score: SUM(3),
    interpretation: 'Нутритивный риск есть (≥ 3)',
    recommendation: 'Составить план нутритивной поддержки, начать вмешательство и контролировать потребление; повторять скрининг каждую неделю.',
    details: [],
    level: L.WARN,
    scoreValue: 3
  });
});

test('nrs2002: age >= 70 checkbox counts toward the threshold', () => {
  outcome('nrs2002', {nutrition: 2, age: true}, {
    score: SUM(3),
    interpretation: 'Нутритивный риск есть (≥ 3)',
    level: L.WARN,
    scoreValue: 3
  });
});

test('nrs2002: max 7 points -> risk present', () => {
  outcome('nrs2002', {nutrition: 3, severity: 3, age: true}, {
    score: SUM(7),
    interpretation: 'Нутритивный риск есть (≥ 3)',
    level: L.WARN,
    scoreValue: 7
  });
});

test('nrs2002: nutritional-status options include intake and impaired-condition BMI criteria', () => {
  const nutrition = Shkala.scaleByTag('nrs2002').fields.find(f => f.id === 'nutrition');
  assert.strictEqual(nutrition.options.length, 4);
  assert.ok(nutrition.options[1].includes('потребление пищи'));
  assert.ok(nutrition.options[1].includes('50–75%'));
  assert.ok(nutrition.options[2].includes('с нарушением общего состояния'));
  assert.ok(nutrition.options[2].includes('25–50%'));
  assert.ok(nutrition.options[3].includes('> 15%'));
  assert.ok(nutrition.options[3].includes('0–25%'));
});

// ---------------------------------------------------------------------
// Питание: энергопотребление
// ---------------------------------------------------------------------

test('energy: minimum male Mifflin case matches Java baseline', () => {
  outcome('energy', {}, {
    score: '≈ 755 ккал/сут',
    interpretation: 'Основной обмен 755 ккал, коэффициент 1,0',
    recommendation: energyRecommendation(24, 40),
    details: [ENERGY_DETAIL],
    level: L.NONE,
    scoreValue: null
  });
});

test('energy: male Mifflin 70/175/40 -> 1599 kcal (JUnit reference)', () => {
  outcome('energy', {weight: 70, height: 175, age: 40}, {
    score: '≈ 1599 ккал/сут',
    interpretation: 'Основной обмен 1599 ккал, коэффициент 1,0',
    recommendation: energyRecommendation(84, 140),
    details: [ENERGY_DETAIL],
    level: L.NONE,
    scoreValue: null
  });
});

test('energy: female Mifflin uses -161 and rounds resting separately from total', () => {
  outcome('energy', {weight: 60, height: 165, age: 30, sex: 1, factor: 2}, {
    score: '≈ 1716 ккал/сут',
    interpretation: 'Основной обмен 1320 ккал, коэффициент 1,3',
    recommendation: energyRecommendation(72, 120),
    level: L.NONE,
    scoreValue: null
  });
});

test('energy: activity factor multiplies the total, not the resting value', () => {
  outcome('energy', {weight: 70, height: 175, age: 40, factor: 3}, {
    score: '≈ 2398 ккал/сут',
    interpretation: 'Основной обмен 1599 ккал, коэффициент 1,5',
    recommendation: energyRecommendation(84, 140),
    level: L.NONE,
    scoreValue: null
  });
});

test('energy: moderate activity factor 1.2 rounds 1918.5 up to 1919 like Java %.0f', () => {
  outcome('energy', {weight: 70, height: 175, age: 40, factor: 1}, {
    score: '≈ 1919 ккал/сут',
    interpretation: 'Основной обмен 1599 ккал, коэффициент 1,2',
    recommendation: energyRecommendation(84, 140),
    level: L.NONE,
    scoreValue: null
  });
});

test('energy: Harris-Benedict male formula with factor 1.3', () => {
  outcome('energy', {weight: 80, height: 180, age: 50, formula: 1, factor: 2}, {
    score: '≈ 2261 ккал/сут',
    interpretation: 'Основной обмен 1739 ккал, коэффициент 1,3',
    recommendation: energyRecommendation(96, 160),
    details: [ENERGY_DETAIL],
    level: L.NONE,
    scoreValue: null
  });
});

test('energy: Harris-Benedict female formula with factor 1.5', () => {
  outcome('energy', {weight: 60, height: 165, age: 30, formula: 1, sex: 1, factor: 3}, {
    score: '≈ 2076 ккал/сут',
    interpretation: 'Основной обмен 1384 ккал, коэффициент 1,5',
    recommendation: energyRecommendation(72, 120),
    level: L.NONE,
    scoreValue: null
  });
});

test('energy: out-of-range factor index falls back to factor 1.0 (no crash)', () => {
  const fallback = evaluateRegistered('energy', {});
  for (const factor of [-1, 99]) {
    assert.deepStrictEqual(evaluateRegistered('energy', {factor: factor}), fallback,
        'factor index ' + factor);
  }
});

test('energy: English locale uses translated %.0f/%.1f/%% patterns', () => {
  Shkala.setLanguage('en');
  try {
    outcome('energy', {weight: 70, height: 175, age: 40, factor: 2}, {
      score: '≈ 2078 kcal/day',
      interpretation: 'Resting energy expenditure 1599 kcal, factor 1.3',
      recommendation: 'Protein target: 84–140 g/day (1.2–2.0 g/kg). Start with 50–70% of the calculated volume and increase as tolerated; monitor phosphate and potassium.',
      details: ['The calculated requirement is a guide, not a prescription; in ICU patients indirect calorimetry is preferred when available.'],
      level: L.NONE,
      scoreValue: null
    });
  } finally {
    Shkala.setLanguage('ru');
  }
});

// ---------------------------------------------------------------------
// Кардиология: CHA₂DS₂-VASc
// ---------------------------------------------------------------------

test('chadsvasc: 0 points -> low risk', () => {
  outcome('chadsvasc', {}, Object.assign({score: SUM(0), details: [], scoreValue: 0}, CHADS_LOW));
});

test('chadsvasc: female alone (1 point) -> low risk (sex is not an independent factor)', () => {
  outcome('chadsvasc', {female: true}, Object.assign({score: SUM(1), details: [], scoreValue: 1}, CHADS_LOW));
});

test('chadsvasc: man with one point (diabetes) -> moderate risk', () => {
  outcome('chadsvasc', {diabetes: true}, Object.assign({score: SUM(1), details: [], scoreValue: 1}, CHADS_MODERATE));
});

test('chadsvasc: age 65-74 alone -> moderate risk', () => {
  outcome('chadsvasc', {age: 1}, Object.assign({score: SUM(1), details: [], scoreValue: 1}, CHADS_MODERATE));
});

test('chadsvasc: female + age 65-74 (sum 2) -> moderate risk, sex point excluded', () => {
  outcome('chadsvasc', {female: true, age: 1}, Object.assign({score: SUM(2), details: [], scoreValue: 2}, CHADS_MODERATE));
});

test('chadsvasc: age >= 75 (2 non-sex points) -> high risk', () => {
  outcome('chadsvasc', {age: 2}, Object.assign({score: SUM(2), details: [], scoreValue: 2}, CHADS_HIGH));
});

test('chadsvasc: female + stroke (sum 3, two non-sex points) -> high risk', () => {
  outcome('chadsvasc', {female: true, stroke: true}, Object.assign({score: SUM(3), details: [], scoreValue: 3}, CHADS_HIGH));
});

test('chadsvasc: max 9 points -> high risk', () => {
  outcome('chadsvasc', {
    age: 2, chf: true, hypertension: true, diabetes: true,
    stroke: true, vascular: true, female: true
  }, Object.assign({score: SUM(9), details: [], scoreValue: 9}, CHADS_HIGH));
});

// ---------------------------------------------------------------------
// Кардиология: HAS-BLED
// ---------------------------------------------------------------------

test('hasbled: 0 points -> low bleeding risk', () => {
  outcome('hasbled', {}, {
    score: SUM(0),
    interpretation: 'Низкий риск кровотечения',
    recommendation: 'Продолжать антикоагуляцию; контроль факторов риска в обычном режиме.',
    details: [],
    level: L.NONE,
    scoreValue: 0
  });
});

test('hasbled: 2 points stays low (boundary <= 2)', () => {
  outcome('hasbled', {hypertension: true, renal: true}, {
    score: SUM(2),
    interpretation: 'Низкий риск кровотечения',
    recommendation: 'Продолжать антикоагуляцию; контроль факторов риска в обычном режиме.',
    level: L.NONE,
    scoreValue: 2
  });
});

test('hasbled: 3 points -> high bleeding risk', () => {
  outcome('hasbled', {hypertension: true, renal: true, elderly: true}, {
    score: SUM(3),
    interpretation: 'Высокий риск кровотечения (≥ 3)',
    recommendation: 'Не отменять антикоагуляцию автоматически: устранить управляемые факторы (АД, НПВС, алкоголь, лабильное МНО), чаще наблюдать.',
    details: [],
    level: L.WARN,
    scoreValue: 3
  });
});

test('hasbled: max 9 points -> high bleeding risk', () => {
  outcome('hasbled', {
    hypertension: true, renal: true, liver: true, stroke: true, bleeding: true,
    labileInr: true, elderly: true, drugs: true, alcohol: true
  }, {
    score: SUM(9),
    interpretation: 'Высокий риск кровотечения (≥ 3)',
    level: L.WARN,
    scoreValue: 9
  });
});

// ---------------------------------------------------------------------
// Кардиология: TIMI (ОКС без подъёма ST)
// ---------------------------------------------------------------------

test('timi: 0 points -> low risk', () => {
  outcome('timi', {}, {
    score: SUM(0),
    interpretation: 'Низкий риск (0–2)',
    recommendation: 'Наблюдение, консервативная тактика по протоколу ОКС; повторная стратификация при изменении состояния.',
    details: [],
    level: L.NONE,
    scoreValue: 0
  });
});

test('timi: 2 points stays low (boundary <= 2)', () => {
  outcome('timi', {age: true, riskFactors: true}, {
    score: SUM(2),
    interpretation: 'Низкий риск (0–2)',
    recommendation: 'Наблюдение, консервативная тактика по протоколу ОКС; повторная стратификация при изменении состояния.',
    level: L.NONE,
    scoreValue: 2
  });
});

test('timi: 3 points -> intermediate risk', () => {
  outcome('timi', {age: true, riskFactors: true, cad: true}, {
    score: SUM(3),
    interpretation: 'Промежуточный риск (3–4)',
    recommendation: 'Обсудить раннюю инвазивную стратегию; двойная антитромбоцитарная терапия и антикоагуляция по протоколу.',
    details: [],
    level: L.INFO,
    scoreValue: 3
  });
});

test('timi: 4 points stays intermediate (boundary <= 4)', () => {
  outcome('timi', {age: true, riskFactors: true, cad: true, aspirin: true}, {
    score: SUM(4),
    interpretation: 'Промежуточный риск (3–4)',
    level: L.INFO,
    scoreValue: 4
  });
});

test('timi: 5 points -> high risk (JUnit reference)', () => {
  outcome('timi', {age: true, riskFactors: true, cad: true, st: true, markers: true}, {
    score: SUM(5),
    interpretation: 'Высокий риск (5–7)',
    recommendation: 'Ранняя инвазивная стратегия в течение 24 часов; наблюдение в блоке интенсивной терапии.',
    details: [],
    level: L.WARN,
    scoreValue: 5
  });
});

test('timi: max 7 points -> high risk', () => {
  outcome('timi', {
    age: true, riskFactors: true, cad: true, aspirin: true,
    angina: true, st: true, markers: true
  }, {
    score: SUM(7),
    interpretation: 'Высокий риск (5–7)',
    level: L.WARN,
    scoreValue: 7
  });
});

// ---------------------------------------------------------------------
// Кардиология: Killip
// ---------------------------------------------------------------------

const KILLIP = [
  {
    roman: 'I',
    interpretation: 'Летальность в исследовании Killip — около 6%',
    recommendation: 'Стандартная терапия ОИМ, контроль гемодинамики.',
    level: L.NONE
  },
  {
    roman: 'II',
    interpretation: 'Летальность — около 17%',
    recommendation: 'Диуретики по показаниям, оксигенация, контроль баланса жидкости.',
    level: L.INFO
  },
  {
    roman: 'III',
    interpretation: 'Летальность — около 38%',
    recommendation: 'Респираторная поддержка, диуретики, обсуждение реваскуляризации в срочном порядке.',
    level: L.WARN
  },
  {
    roman: 'IV',
    interpretation: 'Летальность — около 81%',
    recommendation: 'Инотропная поддержка, вазопрессоры, реваскуляризация, обсуждение механической поддержки кровообращения.',
    level: L.DANGER
  }
];

test('killip: all four classes map to numeral, mortality, recommendation and level', () => {
  KILLIP.forEach((c, index) => {
    outcome('killip', {class: index}, {
      score: 'Killip: ' + c.roman,
      interpretation: c.interpretation,
      recommendation: c.recommendation,
      details: [],
      level: c.level,
      scoreValue: null
    });
  });
});

test('killip: malformed class index falls back to class I (Java choice clamp)', () => {
  for (const bad of [-1, 99]) {
    outcome('killip', {class: bad}, {
      score: 'Killip: I',
      interpretation: KILLIP[0].interpretation,
      recommendation: KILLIP[0].recommendation,
      level: L.NONE,
      scoreValue: null
    });
  }
});

// ---------------------------------------------------------------------
// Кардиология / анестезиология: индекс LEE (RCRI)
// ---------------------------------------------------------------------

test('lee: 0 points -> very low risk with the risk-table detail', () => {
  outcome('lee', {}, {
    score: SUM(0),
    interpretation: 'Очень низкий риск: крупные кардиальные осложнения у 0,4% пациентов',
    recommendation: 'Обычное периоперационное наблюдение; базовую терапию не прерывать.',
    details: [LEE_DETAIL],
    level: L.NONE,
    scoreValue: 0
  });
});

test('lee: 1 point -> low risk, INFO level', () => {
  outcome('lee', {highRiskSurgery: true}, {
    score: SUM(1),
    interpretation: 'Низкий риск: крупные кардиальные осложнения у 0,9% пациентов',
    recommendation: 'Обычное периоперационное наблюдение; проверить, что базовая кардиологическая терапия продолжена.',
    details: [LEE_DETAIL],
    level: L.INFO,
    scoreValue: 1
  });
});

test('lee: 2 points -> elevated risk, WARN level', () => {
  outcome('lee', {highRiskSurgery: true, ihd: true}, {
    score: SUM(2),
    interpretation: 'Повышенный риск: крупные кардиальные осложнения у 7% пациентов',
    recommendation: 'Обсудить с кардиологом подготовку к операции; рассмотреть мониторинг и наблюдение после операции.',
    details: [LEE_DETAIL],
    level: L.WARN,
    scoreValue: 2
  });
});

test('lee: 3 points -> high risk, DANGER level (boundary >= 3)', () => {
  outcome('lee', {highRiskSurgery: true, ihd: true, chf: true}, {
    score: SUM(3),
    interpretation: 'Высокий риск: крупные кардиальные осложнения у 11% пациентов',
    recommendation: 'Рассмотреть кардиологическую оценку до операции, наблюдение в ОРИТ и обсуждение объёма вмешательства.',
    details: [LEE_DETAIL],
    level: L.DANGER,
    scoreValue: 3
  });
});

test('lee: max 6 points -> high risk with scoreValue 6', () => {
  outcome('lee', {
    highRiskSurgery: true, ihd: true, chf: true,
    cvd: true, insulin: true, creatinine: true
  }, {
    score: SUM(6),
    interpretation: 'Высокий риск: крупные кардиальные осложнения у 11% пациентов',
    recommendation: 'Рассмотреть кардиологическую оценку до операции, наблюдение в ОРИТ и обсуждение объёма вмешательства.',
    details: [LEE_DETAIL],
    level: L.DANGER,
    scoreValue: 6
  });
});

console.log('\n' + passed + ' passed, ' + failures.length + ' failed');
if (failures.length) process.exit(1);
