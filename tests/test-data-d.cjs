/* Branch and boundary tests for scale-data-d.js: mnoar, asa, apfel, aldrete,
 * egfrdose, opioid, iss, rts, parkland (AnesthesiaScales, DoseScales, TraumaScales).
 * Run from Site/: node tests/test-data-d.cjs */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const {Shkala, loadFiles, evaluateRegistered} = require('./_load.cjs');

loadFiles(['scale-data-d.js']);

const TAGS = ['mnoar', 'asa', 'apfel', 'aldrete', 'egfrdose', 'opioid', 'iss', 'rts', 'parkland'];
const oracle = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/oracle-blank.json'), 'utf8'));

let passed = 0;
const failed = [];
function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (e) {
    failed.push(name);
    console.log('FAIL ' + name + '\n  ' + String(e.message).split('\n').join('\n  '));
  }
}
const ev = evaluateRegistered;

/**
 * Java String.format("%.Nf") rounding: HALF_UP on the shortest decimal form
 * of the double (JDK 22, ru locale). Used for expected numeric strings; it
 * differs from Number.toFixed at ties such as 2.55 (Java "2,6", toFixed "2,5").
 */
function javaFmt(value, decimals) {
  const n = Number(value);
  const d = decimals === undefined ? 6 : Number(decimals);
  const sign = (n < 0 || (n === 0 && 1 / n < 0)) ? '-' : '';
  let text = String(Math.abs(n));
  let exp = 0;
  const e = text.indexOf('e');
  if (e >= 0) {
    exp = Number(text.slice(e + 1));
    text = text.slice(0, e);
  }
  const dot = text.indexOf('.');
  let digits = text.replace('.', '');
  const pointPos = (dot >= 0 ? dot : text.length) + exp;
  const keep = pointPos + d;
  if (keep < 0) return sign + '0' + (d > 0 ? '.' + '0'.repeat(d) : '');
  while (digits.length <= keep) digits += '0';
  let head = digits.slice(0, keep);
  if (digits.charCodeAt(keep) >= 53) {
    const chars = head.split('');
    let i = chars.length - 1;
    while (i >= 0 && chars[i] === '9') {
      chars[i] = '0';
      i--;
    }
    if (i < 0) {
      head = '1' + chars.join('');
    } else {
      chars[i] = String.fromCharCode(chars[i].charCodeAt(0) + 1);
      head = chars.join('');
    }
  }
  let intCount = head.length - d;
  if (intCount < 0) {
    head = '0'.repeat(-intCount) + head;
    intCount = 0;
  }
  const out = (head.slice(0, intCount) || '0') + (d > 0 ? '.' + head.slice(intCount) : '');
  return sign + out.replace('.', ',');
}
function ru(value, decimals) { return javaFmt(value, decimals); }

// ---------------------------------------------------------------------------
// Registration + Java baseline
// ---------------------------------------------------------------------------

test('all nine tags are registered as data evaluators', () => {
  for (const tag of TAGS) {
    assert.strictEqual(typeof Shkala.evaluators[tag], 'function', tag + ': evaluator');
    assert.strictEqual(Shkala.manualScales[tag], undefined, tag + ': must not be a manual scale');
    const scale = Shkala.scaleByTag(tag);
    assert.ok(scale, tag + ': metadata');
    assert.strictEqual(scale.legacy, false, tag + ': data-driven metadata');
  }
});

test('minimum-input outcomes match the Java oracle for every tag in scope', () => {
  for (const tag of TAGS) assert.deepStrictEqual(ev(tag), oracle[tag], tag);
});

// ---------------------------------------------------------------------------
// MNOAR
// ---------------------------------------------------------------------------

const MNOAR_RISK_DETAIL = 'Степень риска МНОАР — по сумме баллов: I — 1,5; II — 2–3; III — 3,5–5; IV — 5,5–8; V — 8,5–12.';
const MNOAR_EMERGENCY_DETAIL = 'Экстренная операция: к сумме добавлен 1 балл по классификации.';
const MNOAR_DOUBLED_DETAIL = 'Баллы в расчёте удвоены, чтобы не терять половину.';

test('mnoar: minimum is 1.5 points, grade I', () => {
  const o = ev('mnoar');
  assert.strictEqual(o.score, 'МНОАР: 1,5 балла');
  assert.strictEqual(o.interpretation, 'I степень (незначительная) (1,5 балла)');
  assert.strictEqual(o.recommendation, 'Обычное наблюдение в операционной и послеоперационной палате.');
  assert.strictEqual(o.level, Shkala.LEVEL_NONE);
  assert.strictEqual(o.scoreValue, null);
  assert.deepStrictEqual(o.details, [MNOAR_RISK_DETAIL, MNOAR_DOUBLED_DETAIL]);
});

test('mnoar: emergency adds 1 point and an explanatory detail', () => {
  const o = ev('mnoar', {emergency: true});
  assert.strictEqual(o.score, 'МНОАР: 2,5 балла');
  assert.strictEqual(o.interpretation, 'II степень (умеренная) (2–3 балла)');
  assert.strictEqual(o.level, Shkala.LEVEL_INFO);
  assert.deepStrictEqual(o.details, [MNOAR_RISK_DETAIL, MNOAR_EMERGENCY_DETAIL, MNOAR_DOUBLED_DETAIL]);
});

test('mnoar: grade boundaries at doubled sums 3/6/7/10/11/16/17', () => {
  const cases = [
    [{state: 0, surgery: 0, anesthesia: 0}, 3, 'I степень (незначительная)', '1,5 балла', Shkala.LEVEL_NONE],
    [{state: 0, surgery: 0, anesthesia: 1}, 4, 'II степень (умеренная)', '2–3 балла', Shkala.LEVEL_INFO],
    [{state: 1, surgery: 1, anesthesia: 1}, 6, 'II степень (умеренная)', '2–3 балла', Shkala.LEVEL_INFO],
    [{state: 1, surgery: 2, anesthesia: 1}, 7, 'III степень (значительная)', '3,5–5 балла', Shkala.LEVEL_WARN],
    [{state: 0, surgery: 4, anesthesia: 3}, 10, 'III степень (значительная)', '3,5–5 балла', Shkala.LEVEL_WARN],
    [{state: 0, surgery: 4, anesthesia: 4}, 11, 'IV степень (высокая)', '5,5–8 баллов', Shkala.LEVEL_DANGER],
    [{state: 2, surgery: 4, anesthesia: 4, emergency: true}, 16, 'IV степень (высокая)', '5,5–8 баллов', Shkala.LEVEL_DANGER],
    [{state: 3, surgery: 3, anesthesia: 4}, 17, 'V степень (крайне высокая)', '8,5–12 баллов', Shkala.LEVEL_DANGER],
    [{state: 4, surgery: 4, anesthesia: 4, emergency: true}, 24, 'V степень (крайне высокая)', '8,5–12 баллов', Shkala.LEVEL_DANGER]
  ];
  for (const [ov, sum, degree, band, level] of cases) {
    const o = ev('mnoar', ov);
    const where = JSON.stringify(ov);
    assert.strictEqual(o.score, 'МНОАР: ' + ru(sum / 2, 1) + ' балла', where);
    assert.strictEqual(o.interpretation, degree + ' (' + band + ')', where);
    assert.strictEqual(o.level, level, where);
  }
});

test('mnoar: max is 11.0 points, grade V; with emergency 12.0 and the range includes 12', () => {
  const max = ev('mnoar', {state: 4, surgery: 4, anesthesia: 4});
  assert.strictEqual(max.score, 'МНОАР: 11,0 балла');
  assert.strictEqual(max.interpretation, 'V степень (крайне высокая) (8,5–12 баллов)');
  assert.strictEqual(max.level, Shkala.LEVEL_DANGER);
  const em = ev('mnoar', {state: 4, surgery: 4, anesthesia: 4, emergency: true});
  assert.strictEqual(em.score, 'МНОАР: 12,0 балла');
  assert.ok(em.interpretation.includes('(8,5–12 баллов)'));
  assert.deepStrictEqual(em.details, [MNOAR_RISK_DETAIL, MNOAR_EMERGENCY_DETAIL, MNOAR_DOUBLED_DETAIL]);
  assert.ok(em.details.join('\n').includes('V — 8,5–12'));
});

test('mnoar: half points are kept (2.5, not 2.0)', () => {
  const o = ev('mnoar', {state: 0, surgery: 2, anesthesia: 0});
  assert.strictEqual(o.score, 'МНОАР: 2,5 балла');
  assert.ok(!o.score.includes('2,0'));
});

test('mnoar: every state/surgery/anesthesia/emergency combination lands in its band', () => {
  const statePts = [1, 2, 4, 8, 12];
  const opPts = [1, 2, 3, 4, 5];
  const bands = [
    {upTo: 3, degree: 'I степень (незначительная)', range: '1,5 балла', level: Shkala.LEVEL_NONE},
    {upTo: 6, degree: 'II степень (умеренная)', range: '2–3 балла', level: Shkala.LEVEL_INFO},
    {upTo: 10, degree: 'III степень (значительная)', range: '3,5–5 балла', level: Shkala.LEVEL_WARN},
    {upTo: 16, degree: 'IV степень (высокая)', range: '5,5–8 баллов', level: Shkala.LEVEL_DANGER},
    {upTo: Infinity, degree: 'V степень (крайне высокая)', range: '8,5–12 баллов', level: Shkala.LEVEL_DANGER}
  ];
  for (let state = 0; state < 5; state++) {
    for (let surgery = 0; surgery < 5; surgery++) {
      for (let anesthesia = 0; anesthesia < 5; anesthesia++) {
        for (let emergency = 0; emergency < 2; emergency++) {
          const sum = statePts[state] + opPts[surgery] + opPts[anesthesia] + (emergency ? 2 : 0);
          const band = bands.find(b => sum <= b.upTo);
          const o = ev('mnoar', {state, surgery, anesthesia, emergency: !!emergency});
          const where = state + '/' + surgery + '/' + anesthesia + '/' + emergency;
          assert.strictEqual(o.score, 'МНОАР: ' + ru(sum / 2, 1) + ' балла', where);
          assert.strictEqual(o.interpretation, band.degree + ' (' + band.range + ')', where);
          assert.strictEqual(o.level, band.level, where);
          assert.strictEqual(o.scoreValue, null, where);
          assert.strictEqual(o.details.length, emergency ? 3 : 2, where);
          assert.strictEqual(o.details[0], MNOAR_RISK_DETAIL, where);
          if (emergency) assert.strictEqual(o.details[1], MNOAR_EMERGENCY_DETAIL, where);
          assert.strictEqual(o.details[o.details.length - 1], MNOAR_DOUBLED_DETAIL, where);
        }
      }
    }
  }
});

// ---------------------------------------------------------------------------
// ASA
// ---------------------------------------------------------------------------

const ASA_CASES = [
  {roman: 'I', level: Shkala.LEVEL_NONE,
    interpretation: 'Периоперационная летальность — около 0,1%',
    recommendation: 'Обычное анестезиологическое пособие.'},
  {roman: 'II', level: Shkala.LEVEL_NONE,
    interpretation: 'Периоперационная летальность — около 0,5%',
    recommendation: 'Учесть профиль сопутствующего заболевания при выборе метода анестезии.'},
  {roman: 'III', level: Shkala.LEVEL_WARN,
    interpretation: 'Периоперационная летальность — около 2%',
    recommendation: 'Оценить компенсацию основного заболевания; рассмотреть наблюдение в палате интенсивной терапии.'},
  {roman: 'IV', level: Shkala.LEVEL_DANGER,
    interpretation: 'Периоперационная летальность — около 8%',
    recommendation: 'Планировать наблюдение в ОРИТ, расширенный мониторинг и обсуждение объёма вмешательства.'},
  {roman: 'V', level: Shkala.LEVEL_DANGER,
    interpretation: 'Периоперационная летальность — 25–50%',
    recommendation: 'Обсудить целесообразность и объём операции с хирургами, пациентом и его представителями.'},
  {roman: 'VI', level: Shkala.LEVEL_DANGER,
    interpretation: 'Смерть мозга; анестезия возможна только в рамках забора органов',
    recommendation: 'Решение принимается по протоколу забора органов и согласованию с трансплантационной службой.'}
];
const ASA_EMERGENCY_DETAIL = 'Буква E у класса ASA означает экстренную операцию: класс при этом не меняется, но риск выше.';

test('asa: all six classes, their mortality wording and levels', () => {
  for (let i = 0; i < ASA_CASES.length; i++) {
    const c = ASA_CASES[i];
    const o = ev('asa', {class: i});
    assert.strictEqual(o.score, 'ASA: ' + c.roman, 'class ' + i);
    assert.strictEqual(o.interpretation, c.interpretation, 'class ' + i);
    assert.strictEqual(o.recommendation, c.recommendation, 'class ' + i);
    assert.strictEqual(o.level, c.level, 'class ' + i);
    assert.strictEqual(o.scoreValue, null, 'class ' + i);
    assert.deepStrictEqual(o.details, [], 'class ' + i);
  }
});

test('asa: emergency adds the E suffix without changing class or level', () => {
  for (let i = 0; i < ASA_CASES.length; i++) {
    const c = ASA_CASES[i];
    const o = ev('asa', {class: i, emergency: true});
    assert.strictEqual(o.score, 'ASA: ' + c.roman + ' E', 'class ' + i);
    assert.strictEqual(o.interpretation, c.interpretation, 'class ' + i);
    assert.strictEqual(o.level, c.level, 'class ' + i);
    assert.deepStrictEqual(o.details, [ASA_EMERGENCY_DETAIL], 'class ' + i);
  }
});

test('asa: out-of-range class indexes clamp to the first class', () => {
  for (const bad of [-1, 6, 99]) {
    const o = ev('asa', {class: bad});
    assert.strictEqual(o.score, 'ASA: I', 'class ' + bad);
    assert.strictEqual(o.level, Shkala.LEVEL_NONE, 'class ' + bad);
  }
});

// ---------------------------------------------------------------------------
// Apfel
// ---------------------------------------------------------------------------

const APFEL_FACTORS = ['female', 'nonsmoker', 'history', 'opioids'];
const APFEL_DETAILS = [
  'Риск ПОТР: 0 баллов — около 10%, 1 — около 20%, 2 — около 40%, 3–4 — 60–80%.',
  'Профилактика: антагонисты 5-HT₃, дексаметазон, дроперидол — по протоколу.'
];
const APFEL_CASES = [
  {sum: 0, level: Shkala.LEVEL_NONE,
    interpretation: 'Низкий риск ПОТР — около 10%',
    recommendation: 'Профилактика обычно не требуется; при дополнительных факторах риска — рассмотреть.'},
  {sum: 1, level: Shkala.LEVEL_INFO,
    interpretation: 'Умеренный риск ПОТР — около 20%',
    recommendation: 'Рассмотреть профилактику ПОТР с учётом дополнительных факторов риска.'},
  {sum: 2, level: Shkala.LEVEL_WARN,
    interpretation: 'Высокий риск ПОТР — около 40%',
    recommendation: 'Рассмотреть профилактику ПОТР; предпочтительна комбинация антиэметиков разных классов.'},
  {sum: 3, level: Shkala.LEVEL_DANGER,
    interpretation: 'Очень высокий риск ПОТР — 60–80%',
    recommendation: 'Рассмотреть мультимодальную профилактику ПОТР, минимизацию опиоидов и выбор антиэметиков по протоколу.'},
  {sum: 4, level: Shkala.LEVEL_DANGER,
    interpretation: 'Очень высокий риск ПОТР — 60–80%',
    recommendation: 'Рассмотреть мультимодальную профилактику ПОТР, минимизацию опиоидов и выбор антиэметиков по протоколу.'}
];

test('apfel: sums 0-4 select the right risk band, details and scoreValue', () => {
  for (const c of APFEL_CASES) {
    const ov = {};
    for (let i = 0; i < c.sum; i++) ov[APFEL_FACTORS[i]] = true;
    const o = ev('apfel', ov);
    assert.strictEqual(o.score, 'Сумма баллов: ' + c.sum, 'sum ' + c.sum);
    assert.strictEqual(o.interpretation, c.interpretation, 'sum ' + c.sum);
    assert.strictEqual(o.recommendation, c.recommendation, 'sum ' + c.sum);
    assert.strictEqual(o.level, c.level, 'sum ' + c.sum);
    assert.strictEqual(o.scoreValue, c.sum, 'sum ' + c.sum);
    assert.deepStrictEqual(o.details, APFEL_DETAILS, 'sum ' + c.sum);
  }
});

test('apfel: each single risk factor adds exactly one point', () => {
  for (const factor of APFEL_FACTORS) {
    const o = ev('apfel', {[factor]: true});
    assert.strictEqual(o.score, 'Сумма баллов: 1', factor);
    assert.strictEqual(o.interpretation, 'Умеренный риск ПОТР — около 20%', factor);
    assert.strictEqual(o.level, Shkala.LEVEL_INFO, factor);
    assert.strictEqual(o.scoreValue, 1, factor);
  }
});

test('apfel: non-prefix combinations (female+history) give 2 points, high risk', () => {
  const o = ev('apfel', {female: true, history: true});
  assert.strictEqual(o.score, 'Сумма баллов: 2');
  assert.strictEqual(o.interpretation, 'Высокий риск ПОТР — около 40%');
  assert.strictEqual(o.level, Shkala.LEVEL_WARN);
});

// ---------------------------------------------------------------------------
// Aldrete
// ---------------------------------------------------------------------------

const ALDRETE_DETAIL = '10 баллов — полное восстановление; 9 и более — порог перевода из палаты пробуждения.';
const ALDRETE_DISCHARGE_REC = 'Перевод — по протоколу отделения; убедиться в стабильности дыхания и кровообращения.';
const ALDRETE_CONTINUE_REC = 'Устранить гипоксемию, боль, остаточную седацию и другие обратимые причины; повторить оценку.';
const ALDRETE_FIELDS = ['activity', 'respiration', 'circulation', 'consciousness', 'spo2'];

test('aldrete: perfect score 10 permits discharge with scoreValue 10', () => {
  const o = ev('aldrete');
  assert.strictEqual(o.score, 'Сумма баллов: 10');
  assert.strictEqual(o.interpretation, 'Возможен перевод из палаты пробуждения');
  assert.strictEqual(o.recommendation, ALDRETE_DISCHARGE_REC);
  assert.strictEqual(o.level, Shkala.LEVEL_NONE);
  assert.strictEqual(o.scoreValue, 10);
  assert.deepStrictEqual(o.details, [ALDRETE_DETAIL]);
});

test('aldrete: 9 is still discharge, 8 falls below the threshold', () => {
  const nine = ev('aldrete', {activity: 1});
  assert.strictEqual(nine.score, 'Сумма баллов: 9');
  assert.strictEqual(nine.interpretation, 'Возможен перевод из палаты пробуждения');
  assert.strictEqual(nine.level, Shkala.LEVEL_NONE);
  assert.strictEqual(nine.scoreValue, 9);

  const eight = ev('aldrete', {activity: 1, respiration: 1});
  assert.strictEqual(eight.score, 'Сумма баллов: 8');
  assert.strictEqual(eight.interpretation, 'Продолжить наблюдение и коррекцию нарушений');
  assert.strictEqual(eight.recommendation, ALDRETE_CONTINUE_REC);
  assert.strictEqual(eight.level, Shkala.LEVEL_WARN);
  assert.strictEqual(eight.scoreValue, 8);
  assert.deepStrictEqual(eight.details, [ALDRETE_DETAIL]);
});

test('aldrete: worst score is 0, still warn and reported as scoreValue 0', () => {
  const o = ev('aldrete', {activity: 2, respiration: 2, circulation: 2, consciousness: 2, spo2: 2});
  assert.strictEqual(o.score, 'Сумма баллов: 0');
  assert.strictEqual(o.interpretation, 'Продолжить наблюдение и коррекцию нарушений');
  assert.strictEqual(o.level, Shkala.LEVEL_WARN);
  assert.strictEqual(o.scoreValue, 0);
  assert.deepStrictEqual(o.details, [ALDRETE_DETAIL]);
});

test('aldrete: every 0-2 choice combination follows the 9-point threshold', () => {
  for (let a = 0; a < 3; a++) {
    for (let b = 0; b < 3; b++) {
      for (let c = 0; c < 3; c++) {
        for (let d = 0; d < 3; d++) {
          for (let e = 0; e < 3; e++) {
            const ov = {activity: a, respiration: b, circulation: c, consciousness: d, spo2: e};
            const sum = (2 - a) + (2 - b) + (2 - c) + (2 - d) + (2 - e);
            const o = ev('aldrete', ov);
            const where = a + '/' + b + '/' + c + '/' + d + '/' + e;
            assert.strictEqual(o.score, 'Сумма баллов: ' + sum, where);
            assert.strictEqual(o.scoreValue, sum, where);
            assert.strictEqual(o.interpretation, sum >= 9
              ? 'Возможен перевод из палаты пробуждения'
              : 'Продолжить наблюдение и коррекцию нарушений', where);
            assert.strictEqual(o.recommendation, sum >= 9 ? ALDRETE_DISCHARGE_REC : ALDRETE_CONTINUE_REC, where);
            assert.strictEqual(o.level, sum >= 9 ? Shkala.LEVEL_NONE : Shkala.LEVEL_WARN, where);
            assert.deepStrictEqual(o.details, [ALDRETE_DETAIL], where);
          }
        }
      }
    }
  }
});

// ---------------------------------------------------------------------------
// Creatinine clearance / dose (egfrdose)
// ---------------------------------------------------------------------------

const EGFR_DETAIL_2 = 'Для коррекции доз обычно используют Кокрофт–Голт (в нём есть масса тела); при ожирении выбирают корректирующую массу.';
const EGFR_DETAIL_3 = 'Креатинин у пациента с низкой мышечной массой занижен — клиренс может быть переоценён.';
const EGFR_REC = {
  normal: 'Коррекция доз большинства препаратов не требуется; проверять клиренс в динамике.',
  moderate: 'Проверить дозы препаратов с почечной элиминацией (антибиотики, низкомолекулярные гепарины, противовирусные, метформин).',
  severe: 'Существенная коррекция доз и интервалов; избегать нефротоксичных препаратов, контролировать концентрации при возможности.',
  failure: 'Дозы — по инструкции для тяжёлой почечной недостаточности; обсудить заместительную почечную терапию и влияние диализа на элиминацию.'
};

function egfrdoseAtClearance(target, creatinineDelta) {
  // Male, 20 years, 100 kg: Cockcroft-Gault clearance = 12000 / (0.814 * creatinine).
  return {sex: 0, age: 20, weight: 100, creatinine: 12000 / (0.814 * target) + (creatinineDelta || 0)};
}

test('egfrdose: minimum inputs (male, 18 y, 20 kg, 20 µmol/L) match the Java oracle', () => {
  const o = ev('egfrdose');
  assert.strictEqual(o.score, 'Клиренс: 150 мл/мин');
  assert.strictEqual(o.interpretation, 'Функция почек сохранена');
  assert.strictEqual(o.recommendation, EGFR_REC.normal);
  assert.strictEqual(o.level, Shkala.LEVEL_NONE);
  assert.strictEqual(o.scoreValue, null);
  assert.deepStrictEqual(o.details, [
    'Кокрофт–Голт: 149,9 мл/мин; CKD-EPI 2021: 192,6 мл/мин/1,73 м²',
    EGFR_DETAIL_2,
    EGFR_DETAIL_3
  ]);
});

test('egfrdose: Cockcroft-Gault drives the category (70 y, 70 kg, 200 µmol/L -> 30.1)', () => {
  const o = ev('egfrdose', {age: 70, weight: 70, creatinine: 200});
  assert.strictEqual(o.score, 'Клиренс: 30 мл/мин');
  assert.strictEqual(o.interpretation, 'Умеренное снижение (30–59 мл/мин)');
  assert.strictEqual(o.recommendation, EGFR_REC.moderate);
  assert.strictEqual(o.level, Shkala.LEVEL_INFO);
  assert.strictEqual(o.details[0], 'Кокрофт–Голт: 30,1 мл/мин; CKD-EPI 2021: 30,4 мл/мин/1,73 м²');
});

test('egfrdose: female sex applies 0.85 (Cockcroft-Gault) and 1.012 (CKD-EPI)', () => {
  const o = ev('egfrdose', {sex: 1});
  assert.strictEqual(o.score, 'Клиренс: 127 мл/мин');
  assert.strictEqual(o.interpretation, 'Функция почек сохранена');
  assert.strictEqual(o.level, Shkala.LEVEL_NONE);
  assert.strictEqual(o.details[0], 'Кокрофт–Голт: 127,4 мл/мин; CKD-EPI 2021: 168,7 мл/мин/1,73 м²');
});

test('egfrdose: formula reference values (male/female, both CKD-EPI kappa branches)', () => {
  const cases = [
    [{sex: 0, age: 60, weight: 70, creatinine: 88.4}, 'Кокрофт–Голт: 77,8 мл/мин; CKD-EPI 2021: 86,2 мл/мин/1,73 м²'],
    [{sex: 1, age: 60, weight: 70, creatinine: 88.4}, 'Кокрофт–Голт: 66,2 мл/мин; CKD-EPI 2021: 64,5 мл/мин/1,73 м²'],
    [{sex: 0, age: 50, weight: 70, creatinine: 88.4}, 'Кокрофт–Голт: 87,6 мл/мин; CKD-EPI 2021: 91,7 мл/мин/1,73 м²'],
    [{sex: 1, age: 50, weight: 70, creatinine: 70.72}, 'Кокрофт–Голт: 93,0 мл/мин; CKD-EPI 2021: 89,7 мл/мин/1,73 м²'],
    [{sex: 1, age: 60, weight: 70, creatinine: 106.08}, 'Кокрофт–Голт: 55,1 мл/мин; CKD-EPI 2021: 51,8 мл/мин/1,73 м²'],
    [{sex: 0, age: 50, weight: 70, creatinine: 53.04}, 'Кокрофт–Голт: 145,9 мл/мин; CKD-EPI 2021: 117,6 мл/мин/1,73 м²'],
    [{sex: 1, age: 50, weight: 70, creatinine: 44.2}, 'Кокрофт–Голт: 148,8 мл/мин; CKD-EPI 2021: 114,2 мл/мин/1,73 м²']
  ];
  for (const [ov, expected] of cases) {
    const o = ev('egfrdose', ov);
    assert.strictEqual(o.details[0], expected, JSON.stringify(ov));
    assert.strictEqual(o.scoreValue, null, JSON.stringify(ov));
    assert.strictEqual(o.details.length, 3, JSON.stringify(ov));
    assert.strictEqual(o.details[1], EGFR_DETAIL_2, JSON.stringify(ov));
    assert.strictEqual(o.details[2], EGFR_DETAIL_3, JSON.stringify(ov));
  }
});

test('egfrdose: clearance category thresholds at 60, 30 and 15 ml/min', () => {
  const at60 = ev('egfrdose', egfrdoseAtClearance(60, 0));
  assert.strictEqual(at60.score, 'Клиренс: 60 мл/мин');
  assert.strictEqual(at60.interpretation, 'Функция почек сохранена');
  assert.strictEqual(at60.recommendation, EGFR_REC.normal);
  assert.strictEqual(at60.level, Shkala.LEVEL_NONE);

  const below60 = ev('egfrdose', egfrdoseAtClearance(60, 0.001));
  assert.strictEqual(below60.score, 'Клиренс: 60 мл/мин');
  assert.strictEqual(below60.interpretation, 'Умеренное снижение (30–59 мл/мин)');
  assert.strictEqual(below60.recommendation, EGFR_REC.moderate);
  assert.strictEqual(below60.level, Shkala.LEVEL_INFO);

  const at30 = ev('egfrdose', egfrdoseAtClearance(30, 0));
  assert.strictEqual(at30.score, 'Клиренс: 30 мл/мин');
  assert.strictEqual(at30.interpretation, 'Умеренное снижение (30–59 мл/мин)');
  assert.strictEqual(at30.level, Shkala.LEVEL_INFO);

  const below30 = ev('egfrdose', egfrdoseAtClearance(30, 0.001));
  assert.strictEqual(below30.score, 'Клиренс: 30 мл/мин');
  assert.strictEqual(below30.interpretation, 'Выраженное снижение (15–29 мл/мин)');
  assert.strictEqual(below30.recommendation, EGFR_REC.severe);
  assert.strictEqual(below30.level, Shkala.LEVEL_WARN);

  const at15 = ev('egfrdose', egfrdoseAtClearance(15, 0));
  assert.strictEqual(at15.score, 'Клиренс: 15 мл/мин');
  assert.strictEqual(at15.interpretation, 'Выраженное снижение (15–29 мл/мин)');
  assert.strictEqual(at15.level, Shkala.LEVEL_WARN);

  const below15 = ev('egfrdose', egfrdoseAtClearance(15, 0.001));
  assert.strictEqual(below15.score, 'Клиренс: 15 мл/мин');
  assert.strictEqual(below15.interpretation, 'Тяжёлое снижение (< 15 мл/мин)');
  assert.strictEqual(below15.recommendation, EGFR_REC.failure);
  assert.strictEqual(below15.level, Shkala.LEVEL_DANGER);
});

test('egfrdose: age is truncated like Java (int) cast', () => {
  const whole = ev('egfrdose', {age: 70, weight: 70, creatinine: 200});
  const fractional = ev('egfrdose', {age: 70.9, weight: 70, creatinine: 200});
  assert.deepStrictEqual(fractional, whole);
});

// ---------------------------------------------------------------------------
// Opioid conversion
// ---------------------------------------------------------------------------

const OPIOID_FACTORS = [1.0, 3.0, 1.5, 0.1];
const OPIOID_LABELS = ['морфин внутрь', 'морфин в/в', 'оксикодон внутрь', 'трамадол внутрь'];
const OPIOID_REC_DEFAULT = 'Стартовая доза — 50–75% от расчётной из-за неполной перекрёстной толерантности; титровать по боли и побочным эффектам.';
const OPIOID_REC_SAME = 'Пересчёт не требуется: выбран один и тот же препарат и путь введения.';
const OPIOID_DETAILS = [
  'Соотношения ориентировочные: у пациента с почечной недостаточностью, пожилого, при нейропатической боли они отличаются.',
  'При переводе на другой опиоид обязательно предусмотреть препарат «по требованию» и контроль дыхания.'
];

test('opioid: minimum is the same-drug message and level NONE', () => {
  const o = ev('opioid');
  assert.strictEqual(o.score, '≈ 0,1 морфин внутрь/сут');
  assert.strictEqual(o.interpretation, 'Эквивалент морфина внутрь: 0,1 мг');
  assert.strictEqual(o.recommendation, OPIOID_REC_SAME);
  assert.strictEqual(o.level, Shkala.LEVEL_NONE);
  assert.strictEqual(o.scoreValue, null);
  assert.deepStrictEqual(o.details, OPIOID_DETAILS);
});

test('opioid: IV morphine 10 mg -> oral morphine 30 mg (factor 3)', () => {
  const o = ev('opioid', {from: 1, to: 0, dose: 10});
  assert.strictEqual(o.score, '≈ 30,0 морфин внутрь/сут');
  assert.strictEqual(o.interpretation, 'Эквивалент морфина внутрь: 30,0 мг');
  assert.strictEqual(o.recommendation, OPIOID_REC_DEFAULT);
  assert.strictEqual(o.level, Shkala.LEVEL_INFO);
  assert.deepStrictEqual(o.details, OPIOID_DETAILS);
});

test('opioid: oral morphine 10 mg -> IV morphine 3.3 mg', () => {
  const o = ev('opioid', {from: 0, to: 1, dose: 10});
  assert.strictEqual(o.score, '≈ 3,3 морфин в/в/сут');
  assert.strictEqual(o.interpretation, 'Эквивалент морфина внутрь: 10,0 мг');
  assert.strictEqual(o.level, Shkala.LEVEL_INFO);
});

test('opioid: oxycodone oral 20 mg -> tramadol oral 300 mg; tramadol 200 mg -> oxycodone 13.3 mg', () => {
  const a = ev('opioid', {from: 2, to: 3, dose: 20});
  assert.strictEqual(a.score, '≈ 300,0 трамадол внутрь/сут');
  assert.strictEqual(a.interpretation, 'Эквивалент морфина внутрь: 30,0 мг');
  assert.strictEqual(a.level, Shkala.LEVEL_INFO);

  const b = ev('opioid', {from: 3, to: 2, dose: 200});
  assert.strictEqual(b.score, '≈ 13,3 оксикодон внутрь/сут');
  assert.strictEqual(b.interpretation, 'Эквивалент морфина внутрь: 20,0 мг');
  assert.strictEqual(b.level, Shkala.LEVEL_INFO);
});

test('opioid: same non-morphine drug stays level NONE with the converted label', () => {
  const o = ev('opioid', {from: 2, to: 2, dose: 15});
  assert.strictEqual(o.score, '≈ 15,0 оксикодон внутрь/сут');
  assert.strictEqual(o.interpretation, 'Эквивалент морфина внутрь: 22,5 мг');
  assert.strictEqual(o.recommendation, OPIOID_REC_SAME);
  assert.strictEqual(o.level, Shkala.LEVEL_NONE);
});

test('opioid: every from/to pair uses the right morphine-equivalence factor', () => {
  for (let from = 0; from < 4; from++) {
    for (let to = 0; to < 4; to++) {
      const o = ev('opioid', {from, to, dose: 10});
      const meq = 10 * OPIOID_FACTORS[from];
      const converted = meq / OPIOID_FACTORS[to];
      const where = 'from=' + from + ',to=' + to;
      assert.strictEqual(o.score, '≈ ' + ru(converted, 1) + ' ' + OPIOID_LABELS[to] + '/сут', where);
      assert.strictEqual(o.interpretation, 'Эквивалент морфина внутрь: ' + ru(meq, 1) + ' мг', where);
      assert.strictEqual(o.level, from === to ? Shkala.LEVEL_NONE : Shkala.LEVEL_INFO, where);
      assert.strictEqual(o.recommendation, from === to ? OPIOID_REC_SAME : OPIOID_REC_DEFAULT, where);
      assert.deepStrictEqual(o.details, OPIOID_DETAILS, where);
      assert.strictEqual(o.scoreValue, null, where);
    }
  }
});

test('opioid: malformed choice indexes clamp to the first option instead of crashing', () => {
  for (const ov of [{from: 99, to: -1}, {from: -1, to: 99}]) {
    const o = ev('opioid', {...ov, dose: 10});
    assert.strictEqual(o.score, '≈ 10,0 морфин внутрь/сут', JSON.stringify(ov));
    assert.strictEqual(o.interpretation, 'Эквивалент морфина внутрь: 10,0 мг', JSON.stringify(ov));
    assert.strictEqual(o.level, Shkala.LEVEL_NONE, JSON.stringify(ov));
  }
  const clampedTo = ev('opioid', {from: 99, to: 1, dose: 10});
  assert.strictEqual(clampedTo.score, '≈ 3,3 морфин в/в/сут');
  assert.strictEqual(clampedTo.level, Shkala.LEVEL_INFO);
});

test('opioid: Java HALF_UP rounding on shortest decimals (2.55 -> 2,6; 0.15 -> 0,2)', () => {
  const a = ev('opioid', {from: 2, to: 0, dose: 1.7});
  assert.strictEqual(a.score, '≈ 2,6 морфин внутрь/сут');
  assert.strictEqual(a.interpretation, 'Эквивалент морфина внутрь: 2,6 мг');

  const b = ev('opioid', {from: 2, to: 1, dose: 0.3});
  assert.strictEqual(b.interpretation, 'Эквивалент морфина внутрь: 0,4 мг');
  assert.strictEqual(b.score, '≈ 0,2 морфин в/в/сут');

  const c = ev('opioid', {from: 2, to: 0, dose: 2.9});
  assert.strictEqual(c.interpretation, 'Эквивалент морфина внутрь: 4,4 мг');
  assert.strictEqual(c.score, '≈ 4,4 морфин внутрь/сут');
});

// ---------------------------------------------------------------------------
// ISS
// ---------------------------------------------------------------------------

function issDetail(ais) {
  return 'AIS по областям: голова ' + ais[0] + ', лицо ' + ais[1] + ', грудь ' + ais[2]
    + ', живот ' + ais[3] + ', конечности ' + ais[4] + ', наружные ' + ais[5];
}
function issExpected(ais) {
  let iss;
  if (Math.max(...ais) === 6) {
    iss = 75;
  } else {
    const top = [...ais].sort((a, b) => b - a).slice(0, 3);
    iss = top[0] * top[0] + top[1] * top[1] + top[2] * top[2];
  }
  let interpretation;
  let recommendation;
  let level;
  if (iss >= 75) {
    interpretation = 'Крайне тяжёлая травма (AIS 6)';
    recommendation = 'Обсудить прогноз; решение о полноте помощи принимается совместно с реаниматологом и хирургом.';
    level = Shkala.LEVEL_DANGER;
  } else if (iss >= 25) {
    interpretation = 'Крайне тяжёлая травма';
    recommendation = 'Травма-центр, массивная трансфузия по показаниям, контроль по принципам damage control.';
    level = Shkala.LEVEL_DANGER;
  } else if (iss >= 16) {
    interpretation = 'Тяжёлая травма (политравма)';
    recommendation = 'Перевод в травма-центр I уровня; полное обследование по протоколу ATLS.';
    level = Shkala.LEVEL_WARN;
  } else if (iss >= 9) {
    interpretation = 'Средняя тяжесть';
    recommendation = 'Обследование по протоколу, наблюдение, оценка показаний к переводу.';
    level = Shkala.LEVEL_INFO;
  } else {
    interpretation = 'Лёгкая травма';
    recommendation = 'Наблюдение и лечение по профилю повреждения.';
    level = Shkala.LEVEL_NONE;
  }
  return {iss, interpretation, recommendation, level};
}

test('iss: minimum is 0 and light trauma', () => {
  const o = ev('iss');
  assert.strictEqual(o.score, 'ISS: 0');
  assert.strictEqual(o.interpretation, 'Лёгкая травма');
  assert.strictEqual(o.recommendation, 'Наблюдение и лечение по профилю повреждения.');
  assert.strictEqual(o.level, Shkala.LEVEL_NONE);
  assert.strictEqual(o.scoreValue, null);
  assert.deepStrictEqual(o.details, [issDetail([0, 0, 0, 0, 0, 0])]);
});

test('iss: three worst regions are squared and summed (3,2,1 -> 14)', () => {
  const o = ev('iss', {head: 3, chest: 2, extremities: 1});
  assert.strictEqual(o.score, 'ISS: 14');
  assert.strictEqual(o.interpretation, 'Средняя тяжесть');
  assert.strictEqual(o.recommendation, 'Обследование по протоколу, наблюдение, оценка показаний к переводу.');
  assert.strictEqual(o.level, Shkala.LEVEL_INFO);
  assert.deepStrictEqual(o.details, [issDetail([3, 0, 2, 0, 1, 0])]);
});

test('iss: any AIS 6 region gives 75 and the AIS 6 wording', () => {
  for (const ov of [{head: 6}, {external: 6}, {head: 6, chest: 5, abdomen: 5}]) {
    const o = ev('iss', ov);
    assert.strictEqual(o.score, 'ISS: 75', JSON.stringify(ov));
    assert.strictEqual(o.interpretation, 'Крайне тяжёлая травма (AIS 6)', JSON.stringify(ov));
    assert.strictEqual(o.level, Shkala.LEVEL_DANGER, JSON.stringify(ov));
  }
});

test('iss: three AIS 5 regions also reach 75 and use the >= 75 branch', () => {
  const o = ev('iss', {head: 5, chest: 5, abdomen: 5});
  assert.strictEqual(o.score, 'ISS: 75');
  assert.strictEqual(o.interpretation, 'Крайне тяжёлая травма (AIS 6)');
  assert.strictEqual(o.level, Shkala.LEVEL_DANGER);
  assert.deepStrictEqual(o.details, [issDetail([5, 0, 5, 5, 0, 0])]);
});

test('iss: severity thresholds at 9, 16, 25 and 75', () => {
  const cases = [
    [{head: 2, chest: 2}, 8, 'Лёгкая травма', Shkala.LEVEL_NONE],
    [{head: 3}, 9, 'Средняя тяжесть', Shkala.LEVEL_INFO],
    [{head: 3, chest: 2, extremities: 1}, 14, 'Средняя тяжесть', Shkala.LEVEL_INFO],
    [{head: 4}, 16, 'Тяжёлая травма (политравма)', Shkala.LEVEL_WARN],
    [{head: 4, chest: 2, abdomen: 2}, 24, 'Тяжёлая травма (политравма)', Shkala.LEVEL_WARN],
    [{head: 4, chest: 3}, 25, 'Крайне тяжёлая травма', Shkala.LEVEL_DANGER]
  ];
  for (const [ov, iss, interpretation, level] of cases) {
    const o = ev('iss', ov);
    assert.strictEqual(o.score, 'ISS: ' + iss, JSON.stringify(ov));
    assert.strictEqual(o.interpretation, interpretation, JSON.stringify(ov));
    assert.strictEqual(o.level, level, JSON.stringify(ov));
  }
});

test('iss: top-three selection handles ties and the full region detail line', () => {
  const all = ev('iss', {head: 1, face: 2, chest: 3, abdomen: 4, extremities: 5, external: 0});
  assert.strictEqual(all.score, 'ISS: 50');
  assert.strictEqual(all.interpretation, 'Крайне тяжёлая травма');
  assert.deepStrictEqual(all.details, [issDetail([1, 2, 3, 4, 5, 0])]);

  const ties = ev('iss', {head: 3, face: 3, chest: 3, abdomen: 1, extremities: 1, external: 1});
  assert.strictEqual(ties.score, 'ISS: 27');
  assert.deepStrictEqual(ties.details, [issDetail([3, 3, 3, 1, 1, 1])]);
});

test('iss: AIS values are rounded like Java Math.round', () => {
  assert.strictEqual(ev('iss', {head: 2.5}).score, 'ISS: 9');
  assert.strictEqual(ev('iss', {head: 2.5}).details[0], issDetail([3, 0, 0, 0, 0, 0]));
  assert.strictEqual(ev('iss', {head: 2.4}).score, 'ISS: 4');
  assert.strictEqual(ev('iss', {head: 2.4}).details[0], issDetail([2, 0, 0, 0, 0, 0]));
});

test('iss: exhaustive AIS 0-6 grid matches top-three squares and the AIS 6 rule', () => {
  for (let a = 0; a <= 6; a++) {
    for (let b = 0; b <= 6; b++) {
      for (let c = 0; c <= 6; c++) {
        for (let d = 0; d <= 6; d++) {
          for (let e = 0; e <= 6; e++) {
            for (let f = 0; f <= 6; f++) {
              const ais = [a, b, c, d, e, f];
              const exp = issExpected(ais);
              const o = ev('iss', {head: a, face: b, chest: c, abdomen: d, extremities: e, external: f});
              const where = ais.join('/');
              assert.strictEqual(o.score, 'ISS: ' + exp.iss, where);
              assert.strictEqual(o.interpretation, exp.interpretation, where);
              assert.strictEqual(o.recommendation, exp.recommendation, where);
              assert.strictEqual(o.level, exp.level, where);
              assert.strictEqual(o.scoreValue, null, where);
              assert.deepStrictEqual(o.details, [issDetail(ais)], where);
            }
          }
        }
      }
    }
  }
});

// ---------------------------------------------------------------------------
// RTS
// ---------------------------------------------------------------------------

function rtsDetail(gcs, sbp, rr) {
  return 'Кодированные значения: ШКГ ' + gcs + ', САД ' + sbp + ', ЧДД ' + rr
    + ' (RTS = 0,9368×ШКГ + 0,7326×САД + 0,2908×ЧДД)';
}
function rtsFromCodes(cg, cs, cr) {
  const value = 0.9368 * cg + 0.7326 * cs + 0.2908 * cr;
  let interpretation;
  let recommendation;
  let level;
  if (value >= 7.0) {
    interpretation = 'Хороший прогноз';
    recommendation = 'Оценка по протоколу травмы; наблюдение.';
    level = Shkala.LEVEL_NONE;
  } else if (value >= 5.0) {
    interpretation = 'Тяжёлое состояние';
    recommendation = 'Травма-центр, активная коррекция гемодинамики и оксигенации.';
    level = Shkala.LEVEL_WARN;
  } else {
    interpretation = 'Крайне тяжёлое состояние';
    recommendation = 'Реанимационные мероприятия, массивная трансфузия, обсуждение прогноза с хирургом.';
    level = Shkala.LEVEL_DANGER;
  }
  return {value, interpretation, recommendation, level};
}

test('rts: minimum (GCS 3, SBP 0, RR 0) is 0.00, critical', () => {
  const o = ev('rts');
  assert.strictEqual(o.score, 'RTS: 0,00');
  assert.strictEqual(o.interpretation, 'Крайне тяжёлое состояние');
  assert.strictEqual(o.recommendation, 'Реанимационные мероприятия, массивная трансфузия, обсуждение прогноза с хирургом.');
  assert.strictEqual(o.level, Shkala.LEVEL_DANGER);
  assert.strictEqual(o.scoreValue, null);
  assert.deepStrictEqual(o.details, [rtsDetail(0, 0, 0)]);
});

test('rts: healthy patient (GCS 15, SBP 120, RR 20) is 7.84, good prognosis', () => {
  const o = ev('rts', {gcs: 15, sbp: 120, rr: 20});
  assert.strictEqual(o.score, 'RTS: 7,84');
  assert.strictEqual(o.interpretation, 'Хороший прогноз');
  assert.strictEqual(o.recommendation, 'Оценка по протоколу травмы; наблюдение.');
  assert.strictEqual(o.level, Shkala.LEVEL_NONE);
  assert.strictEqual(o.scoreValue, null);
  assert.deepStrictEqual(o.details, [rtsDetail(4, 4, 4)]);
});

test('rts: 7.0 prognosis threshold (6.97 severe vs 7.11 good)', () => {
  const below = ev('rts', {gcs: 15, sbp: 120, rr: 1});
  assert.strictEqual(below.score, 'RTS: 6,97');
  assert.strictEqual(below.interpretation, 'Тяжёлое состояние');
  assert.strictEqual(below.recommendation, 'Травма-центр, активная коррекция гемодинамики и оксигенации.');
  assert.strictEqual(below.level, Shkala.LEVEL_WARN);
  assert.deepStrictEqual(below.details, [rtsDetail(4, 4, 1)]);

  const above = ev('rts', {gcs: 15, sbp: 89, rr: 10});
  assert.strictEqual(above.score, 'RTS: 7,11');
  assert.strictEqual(above.interpretation, 'Хороший прогноз');
  assert.strictEqual(above.level, Shkala.LEVEL_NONE);
  assert.deepStrictEqual(above.details, [rtsDetail(4, 3, 4)]);
});

test('rts: 5.0 severity threshold (4.86 critical vs 5.01 severe)', () => {
  const below = ev('rts', {gcs: 9, sbp: 60, rr: 6});
  assert.strictEqual(below.score, 'RTS: 4,86');
  assert.strictEqual(below.interpretation, 'Крайне тяжёлое состояние');
  assert.strictEqual(below.level, Shkala.LEVEL_DANGER);
  assert.deepStrictEqual(below.details, [rtsDetail(3, 2, 2)]);

  const above = ev('rts', {gcs: 9, sbp: 76, rr: 0});
  assert.strictEqual(above.score, 'RTS: 5,01');
  assert.strictEqual(above.interpretation, 'Тяжёлое состояние');
  assert.strictEqual(above.level, Shkala.LEVEL_WARN);
  assert.deepStrictEqual(above.details, [rtsDetail(3, 3, 0)]);
});

function checkRtsCase(gcs, sbp, rr, cg, cs, cr) {
  const exp = rtsFromCodes(cg, cs, cr);
  const o = ev('rts', {gcs, sbp, rr});
  const where = gcs + '/' + sbp + '/' + rr;
  assert.deepStrictEqual(o.details, [rtsDetail(cg, cs, cr)], where);
  assert.strictEqual(o.score, 'RTS: ' + ru(exp.value, 2), where);
  assert.strictEqual(o.interpretation, exp.interpretation, where);
  assert.strictEqual(o.recommendation, exp.recommendation, where);
  assert.strictEqual(o.level, exp.level, where);
  assert.strictEqual(o.scoreValue, null, where);
}

test('rts: GCS coding boundaries (4/6/9/13)', () => {
  const table = [[3, 0], [4, 1], [5, 1], [6, 2], [8, 2], [9, 3], [12, 3], [13, 4], [15, 4]];
  for (const [gcs, cg] of table) checkRtsCase(gcs, 120, 20, cg, 4, 4);
});

test('rts: SBP coding boundaries (1/50/76/90)', () => {
  const table = [[0, 0], [1, 1], [49, 1], [50, 2], [75, 2], [76, 3], [89, 3], [90, 4], [260, 4]];
  for (const [sbp, cs] of table) checkRtsCase(15, sbp, 20, 4, cs, 4);
});

test('rts: respiratory rate coding boundaries (1/6/10/29/30)', () => {
  const table = [[0, 0], [1, 1], [5, 1], [6, 2], [9, 2], [10, 4], [29, 4], [30, 3], [80, 3]];
  for (const [rr, cr] of table) checkRtsCase(15, 120, rr, 4, 4, cr);
});

test('rts: inputs are rounded before coding, like Java Math.round', () => {
  const up = ev('rts', {gcs: 12.6, sbp: 89.4, rr: 9.6});
  assert.deepStrictEqual(up.details, [rtsDetail(4, 3, 4)]);
  assert.strictEqual(up.score, 'RTS: 7,11');
  assert.strictEqual(up.interpretation, 'Хороший прогноз');
  assert.strictEqual(up.level, Shkala.LEVEL_NONE);

  const down = ev('rts', {gcs: 12.4, sbp: 89.6, rr: 9.4});
  assert.deepStrictEqual(down.details, [rtsDetail(3, 4, 2)]);
  assert.strictEqual(down.score, 'RTS: 6,32');
  assert.strictEqual(down.interpretation, 'Тяжёлое состояние');
  assert.strictEqual(down.level, Shkala.LEVEL_WARN);
});

test('rts: Java HALF_UP rounding at 1.605 gives 1,61 (not toFixed 1,60)', () => {
  const o = ev('rts', {gcs: 3, sbp: 40, rr: 30});
  assert.deepStrictEqual(o.details, [rtsDetail(0, 1, 3)]);
  assert.strictEqual(o.score, 'RTS: 1,61');
  assert.strictEqual(o.interpretation, 'Крайне тяжёлое состояние');
  assert.strictEqual(o.level, Shkala.LEVEL_DANGER);
});

// ---------------------------------------------------------------------------
// Parkland
// ---------------------------------------------------------------------------

const PARKLAND_INTERP = 'Кристаллоид (Рингер) по формуле 4 мл × кг × % ожога';
const PARKLAND_DETAILS = [
  'Отсчёт идёт от времени получения ожога, а не от поступления.',
  'Формула — отправная точка: при электроожогах, ингаляционной травме и сопутствующей травме объём может быть больше.',
  'При площади > 20% и глубоких ожогах обсудить перевод в ожоговый центр.'
];
function parklandRecommendation(total) {
  const first = total / 2.0;
  const rateFirst = first / 8.0;
  const rateNext = (total / 2.0) / 16.0;
  return 'Первые 8 часов от момента ожога: ' + ru(first, 0) + ' мл (≈ ' + ru(rateFirst, 0)
    + ' мл/ч), следующие 16 часов: ' + ru(total / 2.0, 0) + ' мл (≈ ' + ru(rateNext, 0)
    + ' мл/ч). Титровать по диурезу 0,5–1,0 мл/кг/ч.';
}

test('parkland: minimum 20 kg, 1% -> 80 ml split into 40 + 40', () => {
  const o = ev('parkland');
  assert.strictEqual(o.score, 'Объём за 24 ч: 80 мл');
  assert.strictEqual(o.interpretation, PARKLAND_INTERP);
  assert.strictEqual(o.recommendation,
    'Первые 8 часов от момента ожога: 40 мл (≈ 5 мл/ч), следующие 16 часов: 40 мл (≈ 3 мл/ч). Титровать по диурезу 0,5–1,0 мл/кг/ч.');
  assert.strictEqual(o.level, Shkala.LEVEL_INFO);
  assert.strictEqual(o.scoreValue, null);
  assert.deepStrictEqual(o.details, PARKLAND_DETAILS);
});

test('parkland: 70 kg, 30% -> 8400 ml, 4200 each half, 525 and 263 ml/h', () => {
  const o = ev('parkland', {weight: 70, tbsa: 30});
  assert.strictEqual(o.score, 'Объём за 24 ч: 8400 мл');
  assert.ok(o.recommendation.includes('4200 мл (≈ 525 мл/ч)'));
  assert.ok(o.recommendation.includes('4200 мл (≈ 263 мл/ч)'));
  assert.strictEqual(o.level, Shkala.LEVEL_INFO);
  assert.deepStrictEqual(o.details, PARKLAND_DETAILS);
});

test('parkland: maximum 250 kg, 100% -> 100000 ml', () => {
  const o = ev('parkland', {weight: 250, tbsa: 100});
  assert.strictEqual(o.score, 'Объём за 24 ч: 100000 мл');
  assert.strictEqual(o.recommendation, parklandRecommendation(100000));
  assert.ok(o.recommendation.includes('50000 мл (≈ 6250 мл/ч)'));
  assert.ok(o.recommendation.includes('50000 мл (≈ 3125 мл/ч)'));
});

test('parkland: fractional weight and burn area round like Java %.0f', () => {
  const o = ev('parkland', {weight: 70.5, tbsa: 20});
  assert.strictEqual(o.score, 'Объём за 24 ч: 5640 мл');
  assert.strictEqual(o.recommendation, parklandRecommendation(5640));
  assert.ok(o.recommendation.includes('2820 мл (≈ 353 мл/ч)'));
  assert.ok(o.recommendation.includes('2820 мл (≈ 176 мл/ч)'));

  const small = ev('parkland', {weight: 20.1, tbsa: 1});
  assert.strictEqual(small.score, 'Объём за 24 ч: 80 мл');
  assert.strictEqual(small.recommendation, parklandRecommendation(80.4));
});

test('parkland: formula grid 4 x kg x % and both infusion rates', () => {
  const weights = [20, 35.5, 70, 70.5, 100.1, 250];
  const tbsas = [1, 12.5, 20, 30, 65.5, 100];
  for (const weight of weights) {
    for (const tbsa of tbsas) {
      const total = 4.0 * weight * tbsa;
      const o = ev('parkland', {weight, tbsa});
      const where = weight + 'kg/' + tbsa + '%';
      assert.strictEqual(o.score, 'Объём за 24 ч: ' + ru(total, 0) + ' мл', where);
      assert.strictEqual(o.interpretation, PARKLAND_INTERP, where);
      assert.strictEqual(o.recommendation, parklandRecommendation(total), where);
      assert.strictEqual(o.level, Shkala.LEVEL_INFO, where);
      assert.strictEqual(o.scoreValue, null, where);
      assert.deepStrictEqual(o.details, PARKLAND_DETAILS, where);
    }
  }
});

// ---------------------------------------------------------------------------
// Language switching: translated templates, printf placeholders and option labels
// ---------------------------------------------------------------------------

test('translated printf templates and option labels follow the active language', () => {
  Shkala.setLanguage('en');
  try {
    const mnoar = ev('mnoar');
    assert.strictEqual(mnoar.score, 'MNOAR: 1.5 points');
    assert.strictEqual(mnoar.interpretation, 'Grade I (minor) (1.5 points)');

    const egfr = ev('egfrdose');
    assert.strictEqual(egfr.score, 'Clearance: 150 mL/min');
    assert.strictEqual(egfr.details[0], 'Cockcroft–Gault: 149.9 mL/min; CKD-EPI 2021: 192.6 mL/min/1.73 m²');

    const opioid = ev('opioid', {from: 1, to: 0, dose: 10});
    assert.strictEqual(opioid.score, '≈ 30.0 morphine oral/day');
    assert.strictEqual(opioid.interpretation, 'Oral morphine equivalent: 30.0 mg');

    const rts = ev('rts', {gcs: 15, sbp: 120, rr: 20});
    assert.strictEqual(rts.score, 'RTS: 7.84');
    assert.strictEqual(rts.details[0], 'Coded values: GCS 4, SBP 4, RR 4 (RTS = 0.9368×GCS + 0.7326×SBP + 0.2908×RR)');

    const parkland = ev('parkland', {weight: 70, tbsa: 30});
    assert.strictEqual(parkland.score, 'Volume over 24 h: 8400 mL');
    assert.ok(parkland.recommendation.includes('First 8 hours after the burn: 4200 mL (≈ 525 mL/h), next 16 hours: 4200 mL (≈ 263 mL/h).'));

    assert.strictEqual(ev('apfel').score, 'Total score: 0');
    assert.strictEqual(ev('aldrete').score, 'Total score: 10');
  } finally {
    Shkala.setLanguage('ru');
  }
  assert.strictEqual(ev('egfrdose').score, 'Клиренс: 150 мл/мин');
});

if (failed.length) {
  console.log('\n' + passed + ' passed, ' + failed.length + ' failed:\n  ' + failed.join('\n  '));
  process.exitCode = 1;
} else {
  console.log('\nAll ' + passed + ' test groups passed.');
}
