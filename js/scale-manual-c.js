/* Legacy manual forms C: Caprini, Goldman, GRACE, BMI, GFR, infusion.
 * Ported from MainActivityCaprini / MainActivityGoldman / MainActivityGrace /
 * MainActivityBMI / SKFActivity / InfusionCalcActivity and their calculators.
 */
(function () {
  'use strict';
  var S = window.Shkala;
  var tr = S.tr;

  function finite(value) {
    return typeof value === 'number' && isFinite(value);
  }

  /* A choice stores the 0-based option index. Required choices use -1/absent
   * for "not selected"; when the runtime exposes `v.choices`, inspect it so
   * missing required choices are rejected even outside the browser form. */
  function pick(v, id, count, required) {
    var fallback = required ? -1 : 0;
    var choices = v.choices;
    if (choices && typeof choices === 'object') {
      if (!Object.prototype.hasOwnProperty.call(choices, id)) return fallback;
      var raw = choices[id];
      if (raw === null || raw === undefined || raw === '') return fallback;
      var n = Number(raw);
      if (isFinite(n) && Math.floor(n) === n && n >= 0 && n < count) return n;
      return fallback;
    }
    var index = v.choice(id, count);
    if (isFinite(index) && Math.floor(index) === index && index >= 0 && index < count) return index;
    return fallback;
  }

  function bmiOf(v) {
    var weight = v.num('weight');
    var height = v.num('height');
    if (!finite(weight) || !finite(height) || weight <= 0 || height <= 0) return NaN;
    var metres = height / 100;
    return weight / (metres * metres);
  }

  /* UnitField.valueInBase() turns non-finite or unparsable text into NaN. */
  function unitValue(v, id) {
    if (!v.has(id)) return NaN;
    var value = v.num(id);
    return finite(value) ? value : NaN;
  }

  function appendAdvice(main, advice) {
    return advice ? main + '\n' + advice : main;
  }

  /* GRACE spinner arrays carry their points as a ", N" suffix on each item
   * ("30–39 лет, 8"); item 0 is the "choose..." placeholder. */
  function scoredOptions(key) {
    var items = S.r(key);
    var result = {placeholder: '', labels: [], points: []};
    if (!Array.isArray(items)) return result;
    for (var i = 0; i < items.length; i++) {
      var text = String(items[i]);
      var match = /^(.*),\s*(-?\d+)\s*$/.exec(text);
      if (i === 0) {
        result.placeholder = match ? match[1] : text;
      } else {
        result.labels.push(text);
        result.points.push(match ? Number(match[2]) : 0);
      }
    }
    return result;
  }

  // ---------------------------------------------------------------- Caprini

  var CAPRINI_GROUPS = [
    {key: 'ui_factors_related_to_the_patient_s_condition', items: [
      {id: 'edema', key: 'ui_lower_limb_oedema_at_present_1', points: 1},
      {id: 'varicose', key: 'ui_varicose_veins_1', points: 1},
      {id: 'obesity', key: 'ui_obesity_body_mass_index_25_kg_m_1', points: 1, auto: true},
      {id: 'sepsis', key: 'ui_sepsis_less_than_1_month_1', points: 1},
      {id: 'lungDisease', key: 'ui_severe_lung_disease_incl_pneumonia_within', points: 1},
      {id: 'contraceptives', key: 'ui_oral_contraceptives_hormone_replacement_th', points: 1},
      {id: 'pregnancy', key: 'ui_pregnancy_or_postpartum_period_less_than_1', points: 1},
      {id: 'pregnancyHistory', key: 'ui_history_of_unexplained_stillbirths_recurre', points: 1},
      {id: 'heartAttack', key: 'ui_acute_myocardial_infarction_1', points: 1},
      {id: 'heartFailure', key: 'ui_chronic_heart_failure_current_or_within_th', points: 1},
      {id: 'bedRest', key: 'ui_patient_on_bed_rest_1', points: 1},
      {id: 'bedRest72', key: 'ui_bed_rest_for_more_than_72_hours_2', points: 2},
      {id: 'bowelDisease', key: 'ui_history_of_inflammatory_bowel_disease_1', points: 1},
      {id: 'copd', key: 'ui_impaired_lung_function_copd_1', points: 1},
      {id: 'cancer', key: 'ui_malignancy_current_or_previous_2', points: 2},
      {id: 'immobilization', key: 'ui_limb_immobilisation_less_than_1_month_2', points: 2},
      {id: 'vteHistory', key: 'ui_personal_history_of_vte_dvt_pe_3', points: 3},
      {id: 'factorV', key: 'ui_factor_v_leiden_mutation_3', points: 3},
      {id: 'prothrombin', key: 'ui_prothrombin_20210a_mutation_3', points: 3}
    ]},
    {key: 'ui_laboratory_and_specific_factors', items: [
      {id: 'lupusAnticoagulant', key: 'ui_positive_lupus_anticoagulant_test_3', points: 3},
      {id: 'familyVte', key: 'ui_family_history_of_vte_3', points: 3},
      {id: 'hyperhomocysteinemia', key: 'ui_hyperhomocysteinaemia_3', points: 3},
      {id: 'heparinThrombocytopenia', key: 'ui_heparin_induced_thrombocytopenia_3', points: 3},
      {id: 'cardiolipinAntibodies', key: 'ui_elevated_anticardiolipin_antibodies_3', points: 3},
      {id: 'otherThrombophilia', key: 'ui_other_inherited_or_acquired_thrombophilia', points: 3},
      {id: 'stroke', key: 'ui_stroke_less_than_1_month_5', points: 5},
      {id: 'spinalCordInjury', key: 'ui_spinal_cord_injury_with_paralysis_less_tha', points: 5}
    ]},
    {key: 'ui_risk_factors_related_to_trauma_or_surgery', items: [
      {id: 'centralCatheter', key: 'ui_central_venous_catheterisation_2', points: 2},
      {id: 'minorSurgery', key: 'ui_minor_surgery_1', points: 1},
      {id: 'arthroscopic', key: 'ui_arthroscopic_surgery_2', points: 2},
      {id: 'laparoscopic', key: 'ui_laparoscopic_surgery_45_min_2', points: 2},
      {id: 'majorSurgery', key: 'ui_major_surgery_45_min_2', points: 2},
      {id: 'multipleTrauma', key: 'ui_multiple_trauma_less_than_1_month_5', points: 5},
      {id: 'jointReplacement', key: 'ui_major_joint_arthroplasty_5', points: 5},
      {id: 'fracture', key: 'ui_fracture_of_limb_or_pelvic_bones_5', points: 5}
    ]}
  ];

  var CAPRINI_ITEMS = [];
  var capriniFields = [
    {type: 'section', label: S.r('ui_patient_related_factors')},
    {type: 'choice', id: 'age', label: S.r('age'), required: true,
      placeholder: tr('Выберите возраст'),
      options: [tr('0-40 лет, 0'), tr('41-60 лет, 1'), tr('61-74 года, 2'), tr('75 лет и старше, 3')],
      style: 'select'},
    {type: 'section', label: S.r('ui_body_weight_and_height')},
    {type: 'number', id: 'weight', label: S.r('bmi_weight'), units: S.unitSet('weight'),
      unitPrefKey: 'UNIT_WEIGHT', min: 0.1, max: 1000, decimals: 2},
    {type: 'number', id: 'height', label: S.r('bmi_height'), units: S.unitSet('height'),
      unitPrefKey: 'UNIT_HEIGHT', min: 10, max: 300, decimals: 2}
  ];
  CAPRINI_GROUPS.forEach(function (group) {
    capriniFields.push({type: 'section', label: S.r(group.key)});
    group.items.forEach(function (item) {
      CAPRINI_ITEMS.push(item);
      var field = {type: 'check', id: item.id, label: S.r(item.key)};
      if (item.auto) {
        // The app's obesity box is disabled and toggled from the BMI field
        // (bmi > 25). The web form reveals it at the same point; compute below
        // always derives the point from BMI, never from this checkbox.
        field.defaultChecked = true;
        field.when = function (values) { return bmiOf(values) > 25; };
      }
      capriniFields.push(field);
    });
  });

  S.addManualScale({
    tag: 'caprini',
    calculateLabel: S.r('ui_calculate_risk'),
    source: S.r('ui_caprini_j_a_risk_assessment_as_a_guide_for'),
    fields: capriniFields,
    compute: function (v) {
      var ageIndex = pick(v, 'age', 4, true);
      if (ageIndex < 0) throw new Error(tr('Выберите возраст'));

      var bmi = bmiOf(v);
      if (!finite(bmi)) throw new Error(tr('Введите рост и вес для расчёта ИМТ'));

      var agePoints = [0, 1, 2, 3][ageIndex];

      // The app keeps "bed rest" (+1) and "bed rest > 72 h" (+2) mutually
      // exclusive via listeners; if both arrive, the longer period wins so
      // the same factor is never counted twice.
      var bedRest72 = v.checked('bedRest72');
      var majorSurgery = v.checked('majorSurgery');
      var counts = [0, 0, 0, 0, 0, 0];
      CAPRINI_ITEMS.forEach(function (item) {
        if (item.auto) return;
        var on = v.checked(item.id);
        if (item.id === 'bedRest' && bedRest72) on = false;
        // Лапароскопическая >45 мин — та же большая операция, а не второй фактор.
        if (item.id === 'laparoscopic' && majorSurgery) on = false;
        if (on) counts[item.points] += 1;
      });
      var obesity = bmi > 25;
      if (obesity) counts[1] += 1;

      var total = agePoints + counts[1] + 2 * counts[2] + 3 * counts[3] + 5 * counts[5];

      var risk;
      var recommendation;
      var level;
      if (total === 0) {
        risk = tr('Очень низкий');
        recommendation = tr('✅ Очень низкий риск (менее 0,5%)\nРанняя активизация; специфическая профилактика не требуется');
        level = S.LEVEL_NONE;
      } else if (total <= 2) {
        risk = tr('Низкий');
        recommendation = tr('⚠️ Низкий риск (около 1,5%)\nМеханическая профилактика (пневмокомпрессия)');
        level = S.LEVEL_INFO;
      } else if (total <= 4) {
        risk = tr('Умеренный');
        recommendation = tr('⚠️⚠️ Умеренный риск (около 3%)\nНМГ или механическая профилактика');
        level = S.LEVEL_WARN;
      } else {
        risk = tr('Высокий');
        recommendation = tr('🔴 Высокий риск (около 6%)\nНМГ + механическая профилактика (рассмотреть продлённую)');
        level = S.LEVEL_DANGER;
      }

      var details = [
        S.r('ui_bmi') + ' ' + S.fmtTrim(bmi, 2) + tr(' кг/м²'),
        tr('Возраст') + ': ' + S.rp('points', agePoints)
      ];
      if (obesity) details.push(S.r('ui_obesity_body_mass_index_25_kg_m_1'));
      if (counts[1] > 0) details.push(tr('Факторы по 1 баллу') + ': ' + S.rp('points', counts[1]));
      if (counts[2] > 0) details.push(tr('Факторы по 2 балла') + ': ' + S.rp('points', counts[2] * 2));
      if (counts[3] > 0) details.push(tr('Факторы по 3 балла') + ': ' + S.rp('points', counts[3] * 3));
      if (counts[5] > 0) details.push(tr('Факторы по 5 баллов') + ': ' + S.rp('points', counts[5] * 5));

      return S.outcome({
        score: tr('Сумма баллов: ') + total,
        interpretation: tr('Уровень риска: ') + risk,
        recommendation: recommendation,
        details: details,
        level: level,
        scoreValue: total
      });
    }
  });

  // ---------------------------------------------------------------- Goldman

  var GOLDMAN_CHECKS = [
    {id: 'age70', key: 'ui_age_70_years_5', points: 5},
    {id: 'mi', key: 'ui_myocardial_infarction_in_the_previous_6_mo', points: 10},
    {id: 'chf', key: 'ui_signs_of_hf_gallop_rhythm_s3_or_jugular_ve', points: 11},
    {id: 'aortic', key: 'ui_significant_aortic_valve_stenosis_3', points: 3},
    {id: 'arrhythmia', key: 'ui_rhythm_other_than_sinus_or_atrial_extrasys', points: 7},
    {id: 'pvc', key: 'ui_ventricular_extrasystoles_5_per_minute_7', points: 7}
  ];
  var GOLDMAN_GENERAL = [
    {id: 'genPao2', key: 'ui_pao_less_than_60_mmhg_or_paco_more_than_50'},
    {id: 'genK', key: 'ui_potassium_k_less_than_3_0_mmol_l_or_hco_le'},
    {id: 'genBun', key: 'ui_blood_urea_nitrogen_more_than_50_mg_dl_or'},
    {id: 'genLiver', key: 'ui_elevated_ast_signs_of_liver_cirrhosis_or_b'}
  ];
  var GOLDMAN_EXTRA = [
    {id: 'emergency', key: 'ui_emergency_surgery_4', points: 4},
    {id: 'intra', key: 'ui_intra_abdominal_intrathoracic_or_aortic_su', points: 3}
  ];
  var goldmanFields = [];
  GOLDMAN_CHECKS.forEach(function (item) {
    goldmanFields.push({type: 'check', id: item.id, label: S.r(item.key)});
  });
  goldmanFields.push({type: 'section', label: S.r('ui_severe_general_condition_any_of')});
  GOLDMAN_GENERAL.forEach(function (item) {
    goldmanFields.push({type: 'check', id: item.id, label: S.r(item.key)});
  });
  GOLDMAN_EXTRA.forEach(function (item) {
    goldmanFields.push({type: 'check', id: item.id, label: S.r(item.key)});
  });

  S.addManualScale({
    tag: 'goldman',
    calculateLabel: S.r('ui_calculate_goldman_index'),
    source: 'Goldman L. et al. Multifactorial index of cardiac risk in noncardiac surgical procedures. N Engl J Med. 1977;297(16):845–850.',
    fields: goldmanFields,
    compute: function (v) {
      var total = 0;
      GOLDMAN_CHECKS.forEach(function (item) {
        if (v.checked(item.id)) total += item.points;
      });
      var poorGeneral = false;
      GOLDMAN_GENERAL.forEach(function (item) {
        if (v.checked(item.id)) poorGeneral = true;
      });
      if (poorGeneral) total += 3;
      GOLDMAN_EXTRA.forEach(function (item) {
        if (v.checked(item.id)) total += item.points;
      });

      var classText;
      var riskText;
      var level;
      if (total <= 5) {
        classText = tr('Класс I (низкий риск)');
        riskText = tr('Вероятность осложнений: ~1%');
        level = S.LEVEL_NONE;
      } else if (total <= 12) {
        classText = tr('Класс II (умеренный риск)');
        riskText = tr('Вероятность осложнений: ~7%');
        level = S.LEVEL_INFO;
      } else if (total <= 25) {
        classText = tr('Класс III (высокий риск)');
        riskText = tr('Вероятность осложнений: ~14%');
        level = S.LEVEL_WARN;
      } else {
        classText = tr('Класс IV (очень высокий риск)');
        riskText = tr('Вероятность осложнений: ~78%');
        level = S.LEVEL_DANGER;
      }

      var details = [];
      if (poorGeneral) {
        details.push(S.r('ui_severe_general_condition_any_of') + ' +3');
      }

      return S.outcome({
        score: tr('Сумма баллов: ') + total,
        interpretation: tr('Класс риска: ') + classText,
        recommendation: riskText,
        details: details,
        level: level,
        scoreValue: total
      });
    }
  });

  // ---------------------------------------------------------------- GRACE

  var GRACE = {
    age: scoredOptions('grace_age_items'),
    hr: scoredOptions('grace_hr_items'),
    sbp: scoredOptions('grace_sbp_items'),
    creat: scoredOptions('grace_creat_items'),
    killip: scoredOptions('grace_killip_items')
  };

  function graceChoice(id, labelKey, data) {
    return {
      type: 'choice', id: id, label: S.r(labelKey), required: true,
      placeholder: data.placeholder, options: data.labels, style: 'select'
    };
  }

  S.addManualScale({
    tag: 'grace',
    calculateLabel: S.r('ui_calculate_grace'),
    source: 'Granger C.B. et al. Predictors of hospital mortality in the Global Registry of Acute Coronary Events. Arch Intern Med. 2003;163(19):2345–2353.',
    fields: [
      graceChoice('age', 'ui_age', GRACE.age),
      graceChoice('hr', 'ui_hr_bpm', GRACE.hr),
      graceChoice('sbp', 'ui_systolic_bp_mmhg', GRACE.sbp),
      graceChoice('creat', 'ui_creatinine_mg_dl', GRACE.creat),
      graceChoice('killip', 'ui_killip_class', GRACE.killip),
      {type: 'check', id: 'arrest', label: S.r('ui_cardiac_arrest_at_admission')},
      {type: 'check', id: 'st', label: S.r('ui_st_segment_deviation')},
      {type: 'check', id: 'trop', label: S.r('ui_elevated_markers_troponin')}
    ],
    compute: function (v) {
      var age = pick(v, 'age', GRACE.age.points.length, true);
      var hr = pick(v, 'hr', GRACE.hr.points.length, true);
      var sbp = pick(v, 'sbp', GRACE.sbp.points.length, true);
      var creat = pick(v, 'creat', GRACE.creat.points.length, true);
      var killip = pick(v, 'killip', GRACE.killip.points.length, true);
      if (age < 0 || hr < 0 || sbp < 0 || creat < 0 || killip < 0) {
        throw new Error(tr('Пожалуйста, заполните все поля'));
      }

      var total = GRACE.age.points[age] + GRACE.hr.points[hr] + GRACE.sbp.points[sbp]
        + GRACE.creat.points[creat] + GRACE.killip.points[killip];
      if (v.checked('arrest')) total += 39;
      if (v.checked('st')) total += 28;
      if (v.checked('trop')) total += 14;

      var risk;
      var recommendation;
      var level;
      if (total <= 108) {
        risk = tr('Низкий риск');
        recommendation = tr('Госпитальная летальность < 1%');
        level = S.LEVEL_NONE;
      } else if (total <= 140) {
        risk = tr('Средний риск');
        recommendation = tr('Госпитальная летальность 1–3%');
        level = S.LEVEL_WARN;
      } else {
        risk = tr('Высокий риск');
        recommendation = tr('Госпитальная летальность > 3%');
        level = S.LEVEL_DANGER;
      }

      // The extra criteria are not visible in the Android form's labels, so
      // show what was added to the score.
      var details = [];
      if (v.checked('arrest')) details.push(S.r('ui_cardiac_arrest_at_admission') + ' +39');
      if (v.checked('st')) details.push(S.r('ui_st_segment_deviation') + ' +28');
      if (v.checked('trop')) details.push(S.r('ui_elevated_markers_troponin') + ' +14');

      return S.outcome({
        score: tr('Сумма баллов: ') + total,
        interpretation: risk,
        recommendation: recommendation,
        details: details,
        level: level,
        scoreValue: total
      });
    }
  });

  // ---------------------------------------------------------------- BMI

  var BMI_CATEGORIES = [
    {below: 16, text: 'Выраженный дефицит'},
    {below: 18.5, text: 'Недостаточный вес'},
    {below: 25, text: 'Нормальный вес'},
    {below: 30, text: 'Избыточный вес'},
    {below: 35, text: 'Ожирение I степени'},
    {below: 40, text: 'Ожирение II степени'},
    {below: Infinity, text: 'Ожирение III степени'}
  ];

  function bmiCategory(bmi) {
    for (var i = 0; i < BMI_CATEGORIES.length; i++) {
      if (bmi < BMI_CATEGORIES[i].below) return tr(BMI_CATEGORIES[i].text);
    }
    return tr('Ожирение III степени');
  }

  function bmiAdvice(age, bmi) {
    if (age < 18) return tr('Для детей используются специальные центильные таблицы');
    if (age >= 65) {
      if (bmi < 22) return tr('Для пожилых рекомендуется ИМТ 22-27');
      if (bmi > 27) return tr('Для пожилых рекомендуется ИМТ не выше 27');
    }
    return '';
  }

  S.addManualScale({
    tag: 'bmi',
    calculateLabel: S.r('bmi_calculate'),
    source: S.r('ui_who_obesity_preventing_and_managing_the_gl'),
    fields: [
      {type: 'number', id: 'age', label: S.r('bmi_age'), placeholder: '30',
        min: 1, max: 150, decimals: 0},
      {type: 'number', id: 'height', label: S.r('bmi_height'), units: S.unitSet('height'),
        unitPrefKey: 'UNIT_HEIGHT', min: 10, max: 300, decimals: 2},
      {type: 'number', id: 'weight', label: S.r('bmi_weight'), units: S.unitSet('weight'),
        unitPrefKey: 'UNIT_WEIGHT', min: 0.1, max: 1000, decimals: 2}
    ],
    compute: function (v) {
      var age = v.num('age');
      var height = v.num('height');
      var weight = v.num('weight');
      // Age is a plain integer field; height and weight come through UnitField,
      // which reports NaN for empty, non-numeric and non-finite input.
      if (!v.has('age') || isNaN(age)
          || !v.has('height') || !finite(height)
          || !v.has('weight') || !finite(weight)) {
        throw new Error(tr('Пожалуйста, введите возраст, рост и вес'));
      }
      if (!finite(age) || Math.floor(age) !== age) throw new Error(tr('Ошибка в формате чисел'));
      if (age <= 0 || age > 150) throw new Error(tr('Введите корректный возраст (1-150 лет)'));
      if (height <= 0 || weight <= 0) throw new Error(tr('Рост и вес должны быть положительными'));

      var metres = height / 100;
      var bmi = weight / (metres * metres);
      if (age < 18) {
        return S.outcome({
          score: tr('ИМТ: ') + S.fmtTrim(bmi, 2),
          interpretation: tr('Категория: ') + tr('Не классифицируется по взрослым порогам'),
          recommendation: tr('Для лиц младше 18 лет ИМТ оценивают по центильным таблицам с учётом возраста и пола (CDC/ВОЗ). Взрослая классификация и баллы риска не применяются.'),
          details: [],
          level: S.LEVEL_INFO,
          scoreValue: null
        });
      }
      var ageScore = age >= 65 ? 1 : 0;

      var totalRisk = ageScore;
      if (bmi >= 30) totalRisk += 2;
      else if (bmi >= 25) totalRisk += 1;

      var category = bmiCategory(bmi);
      var riskLevel;
      var level;
      if (totalRisk >= 3) {
        riskLevel = tr('Высокий риск');
        level = S.LEVEL_DANGER;
      } else if (totalRisk >= 2) {
        riskLevel = tr('Средний риск');
        level = S.LEVEL_WARN;
      } else if (totalRisk >= 1) {
        riskLevel = tr('Низкий риск');
        level = S.LEVEL_INFO;
      } else {
        riskLevel = tr('Минимальный риск');
        level = S.LEVEL_NONE;
      }

      var ageGroup;
      if (age >= 65) ageGroup = tr('Пожилой возраст (≥65 лет) - риск +1');
      else ageGroup = tr('Взрослый возраст (18-64 года) - риск 0');

      var advice = bmiAdvice(age, bmi);
      var totalLine = tr('Общий риск: ') + S.rp('points', totalRisk) + ' - ' + riskLevel;

      return S.outcome({
        score: tr('ИМТ: ') + S.fmtTrim(bmi, 2),
        interpretation: tr('Категория: ') + category,
        recommendation: appendAdvice(totalLine, advice),
        details: [tr('Возрастной балл: +') + ageScore + ' (' + ageGroup + ')'],
        level: level,
        scoreValue: totalRisk
      });
    }
  });

  // ---------------------------------------------------------------- GFR (SKF)

  S.addManualScale({
    tag: 'skf',
    calculateLabel: S.r('ui_calculate_gfr'),
    source: 'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease. Kidney Int. 2024;105(4S):S117–S314. CKD-EPI 2021: Inker L.A. et al., N Engl J Med. 2021;385:1737–1749.',
    fields: [
      {type: 'choice', id: 'formula', label: S.r('ui_formula'), style: 'select',
        options: [tr('CKD-EPI (2021, креатинин)'), tr('MDRD (4 переменные)'), tr('Кокрофт-Голт (клиренс креатинина)')]},
      {type: 'choice', id: 'sex', label: S.r('ui_sex'), style: 'radio',
        options: [S.r('port_male'), S.r('ui_female')]},
      {type: 'number', id: 'age', label: S.r('bmi_age'), placeholder: '50',
        min: 1, max: 150, decimals: 0},
      {type: 'number', id: 'weight', label: S.r('bmi_weight'), units: S.unitSet('weight'),
        unitPrefKey: 'UNIT_WEIGHT', min: 0.1, max: 1000, decimals: 2, optional: true},
      {type: 'number', id: 'height', label: S.r('bmi_height'), hint: S.r('ui_cm_optional'),
        units: S.unitSet('height'), unitPrefKey: 'UNIT_HEIGHT', min: 10, max: 300, decimals: 2,
        optional: true},
      {type: 'number', id: 'creatinine', label: S.r('ui_creatinine'), units: S.unitSet('creatinine'),
        unitPrefKey: 'UNIT_CREATININE', min: 0.1, max: 5000, decimals: 2}
    ],
    compute: function (v) {
      var formula = pick(v, 'formula', 3, false);
      var sex = pick(v, 'sex', 2, false);
      var male = sex === 0;

      // Age is a plain integer EditText; weight/height/creatinine go through
      // UnitField, which reports NaN for empty, invalid and non-finite input.
      var ageRaw = v.num('age');
      var creatMkmol = unitValue(v, 'creatinine');
      var weight = unitValue(v, 'weight');
      var height = unitValue(v, 'height');

      if (!v.has('age') || isNaN(ageRaw) || isNaN(creatMkmol)) {
        throw new Error(tr('Заполните возраст и креатинин'));
      }
      if (!finite(ageRaw) || Math.floor(ageRaw) !== ageRaw) {
        throw new Error(tr('Ошибка в формате чисел'));
      }
      var age = ageRaw;
      var missingWeight = formula === 2 && isNaN(weight);
      if (isNaN(weight)) weight = 0;
      if (isNaN(height)) height = 0;
      if (age <= 0 || creatMkmol <= 0) {
        throw new Error(tr('Проверьте правильность ввода'));
      }
      if (age < 18) {
        return S.outcome({
          score: tr('СКФ: --'),
          interpretation: tr('Требуется педиатрическая формула eGFR'),
          recommendation: tr('У лиц младше 18 лет взрослые формулы CKD-EPI, MDRD и Кокрофт–Голт не применяются. Используйте педиатрическую формулу eGFR (например, bedside Schwartz) с учётом роста и возраста.'),
          details: [],
          level: S.LEVEL_INFO,
          scoreValue: null
        });
      }
      if (missingWeight) {
        throw new Error(tr('Для формулы Кокрофта-Голта необходим вес'));
      }
      if (formula === 2 && weight <= 0) {
        throw new Error(tr('Проверьте правильность ввода'));
      }

      var creatMgDl = creatMkmol / 88.4;
      var bsa = 0;
      var hasBsa = weight > 0 && height > 0;
      if (hasBsa) bsa = Math.sqrt((height * weight) / 3600.0);

      var relative = 0;
      var absolute = 0;
      if (formula === 0) {
        relative = skfCkdEpi(creatMgDl, age, male);
        absolute = hasBsa ? relative * (bsa / 1.73) : 0;
      } else if (formula === 1) {
        relative = skfMdrd(creatMgDl, age, male);
        absolute = hasBsa ? relative * (bsa / 1.73) : 0;
      } else {
        absolute = skfCockcroft(creatMkmol, age, weight, male);
        relative = hasBsa ? absolute * (1.73 / bsa) : 0;
      }

      var roundedRelative = Math.round(relative);
      var roundedAbsolute = Math.round(absolute);

      var scoreText;
      var absoluteText;
      if (formula === 2) {
        scoreText = tr('Клиренс креатинина: ') + roundedAbsolute + tr(' мл/мин');
        if (hasBsa) {
          absoluteText = formatBsa(
            tr('Относительный: %d мл/мин/1.73м² (ППТ: %.2f м²)'), roundedRelative, bsa);
        } else {
          absoluteText = tr('Укажите рост и вес для расчета относительного клиренса.');
        }
      } else {
        scoreText = tr('СКФ: ') + roundedRelative + tr(' мл/мин/1.73м²');
        if (hasBsa) {
          absoluteText = formatBsa(
            tr('Абсолютная СКФ: %d мл/мин (ППТ: %.2f м²)'), roundedAbsolute, bsa);
        } else {
          absoluteText = tr('Укажите рост и вес для расчета абсолютной СКФ.');
        }
      }

      var stage;
      var interpretation;
      var level;
      if (formula === 2) {
        // Cockcroft-Gault estimates creatinine clearance for dosing, not eGFR:
        // it must not assign a CKD stage, with or without height.
        stage = tr('Стадия ХБП не определяется по Cockcroft–Gault');
        interpretation = tr('Кокрофт–Голт — клиренс креатинина для коррекции доз, а не eGFR. Для стадии ХБП выберите CKD-EPI 2021 или MDRD.');
        level = S.LEVEL_INFO;
      } else if (roundedRelative >= 90) {
        stage = tr('Стадия C1 (Высокая/оптимальная)');
        interpretation = tr('СКФ >90. Требуется наблюдение у нефролога при наличии заболевания почек.');
        level = S.LEVEL_NONE;
      } else if (roundedRelative >= 60) {
        stage = tr('Стадия C2 (Незначительно сниженная)');
        interpretation = tr('СКФ 60-89. Требуется регулярная оценка скорости прогрессирования ХБП.');
        level = S.LEVEL_INFO;
      } else if (roundedRelative >= 45) {
        stage = tr('Стадия C3а (Умеренно сниженная)');
        interpretation = tr('СКФ 45-59. Необходимы профилактика и лечение осложнений ХБП.');
        level = S.LEVEL_WARN;
      } else if (roundedRelative >= 30) {
        stage = tr('Стадия C3б (Существенно сниженная)');
        interpretation = tr('СКФ 30-44. Необходимо наблюдение у нефролога.');
        level = S.LEVEL_WARN;
      } else if (roundedRelative >= 15) {
        stage = tr('Стадия C4 (Резко сниженная)');
        interpretation = tr('СКФ 15-29. Подготовка к заместительной почечной терапии.');
        level = S.LEVEL_DANGER;
      } else {
        stage = tr('Стадия C5 (Терминальная почечная недостаточность)');
        interpretation = tr('СКФ <15 (почечная недостаточность). Обсудить с нефрологом; необходимость заместительной почечной терапии определяется клиникой, а не только СКФ.');
        level = S.LEVEL_DANGER;
      }

      return S.outcome({
        score: scoreText,
        interpretation: stage,
        recommendation: interpretation,
        details: [absoluteText],
        level: level,
        scoreValue: null
      });
    }
  });

  function formatBsa(template, whole, bsa) {
    return template.replace(/%d|%\.2f/g, function (match) {
      return match === '%d' ? String(whole) : bsa.toFixed(2);
    });
  }

  function skfCkdEpi(creatMgDl, age, male) {
    var kappa = male ? 0.9 : 0.7;
    var alpha = male ? -0.302 : -0.241;
    var sexFactor = male ? 1.0 : 1.012;
    var low = Math.min(creatMgDl / kappa, 1.0);
    var high = Math.max(creatMgDl / kappa, 1.0);
    return 142.0 * Math.pow(low, alpha) * Math.pow(high, -1.200)
      * Math.pow(0.9938, age) * sexFactor;
  }

  function skfMdrd(creatMgDl, age, male) {
    var sexFactor = male ? 1.0 : 0.742;
    return 175.0 * Math.pow(creatMgDl, -1.154) * Math.pow(age, -0.203) * sexFactor;
  }

  function skfCockcroft(creatMkmol, age, weightKg, male) {
    var sexFactor = male ? 1.0 : 0.85;
    return ((140 - age) * weightKg) / (0.814 * creatMkmol) * sexFactor;
  }

  // ---------------------------------------------------------------- Infusion

  S.addManualScale({
    tag: 'infusion',
    calculateLabel: S.r('ui_calculate_rate'),
    source: S.r('ui_formula_dose_g_kg_min_weight_kg_60_concent'),
    fields: [
      {type: 'number', id: 'weight', label: S.r('ui_patient_weight'), units: S.unitSet('weight'),
        unitPrefKey: 'UNIT_WEIGHT', min: 0.1, max: 1000, decimals: 2},
      {type: 'number', id: 'dose', label: S.r('ui_dose'), units: S.unitSet('infusionDose'),
        unitPrefKey: 'UNIT_INFUSION_DOSE', min: 0, max: 1000, decimals: 4},
      {type: 'number', id: 'drug', label: S.r('ui_drug'), units: S.unitSet('infusionDrugAmount'),
        unitPrefKey: 'UNIT_INFUSION_DRUG_AMOUNT', min: 0.001, max: 100000, decimals: 4},
      {type: 'number', id: 'volume', label: S.r('ui_total_volume_ml'), placeholder: '50',
        min: 0.1, max: 10000, decimals: 2}
    ],
    compute: function (v) {
      // Weight, dose and drug go through UnitField; volume is a plain decimal
      // field, so "1e309"-style infinity reaches the range check as in Android.
      var weight = unitValue(v, 'weight');
      var dose = unitValue(v, 'dose');
      var drug = unitValue(v, 'drug');
      var volume = v.num('volume');
      if (isNaN(weight) || isNaN(dose) || isNaN(drug) || !v.has('volume') || isNaN(volume)) {
        throw new Error(tr('Заполните все поля'));
      }
      if (!finite(volume) || weight <= 0 || dose < 0 || drug <= 0 || volume <= 0) {
        throw new Error(tr('Проверьте правильность ввода'));
      }

      var concentrationMcgPerMl = drug * 1000.0 / volume;
      var rate = (dose * weight * 60.0) / concentrationMcgPerMl;
      var displayRate = rate > 0 && rate < 0.05
        ? '< 0.05' : (Math.round(rate * 10.0) / 10.0).toFixed(1);
      return S.outcome({
        score: tr('Скорость инфузии: ') + displayRate + tr(' мл/час'),
        level: S.LEVEL_NONE
      });
    }
  });
})();
