/* Legacy manual forms A: GCS, qSOFA, CURB-65, RASS, HEART, NEWS 2 and PEWS.
   Ported from the Android Activities + calculators + layouts + string resources
   (see tools/PORTING.md and the source map there). */
(function () {
  'use strict';

  var S = window.Shkala;
  var tr = S.tr;
  var NONE = S.LEVEL_NONE;
  var INFO = S.LEVEL_INFO;
  var WARN = S.LEVEL_WARN;
  var DANGER = S.LEVEL_DANGER;

  function list(key) {
    var value = S.r(key);
    return Array.isArray(value) ? value : [];
  }

  /* Spinner arrays start with "Выберите вариант, 0"; choices use the rest. */
  function optionsFrom(key) {
    return list(key).slice(1);
  }

  function placeholderFrom(key) {
    return String(list(key)[0] || '').replace(/,\s*\d+\s*$/, '');
  }

  /* NEWS2/PEWS source resources already start with "Источник: " while app.js
     prepends score_source_prefix itself; keep only the citation part. */
  function sourceCitation(key) {
    var text = String(S.r(key) || '');
    var prefix = String(S.r('score_source_prefix', '') || '');
    return prefix && text.indexOf(prefix) === 0 ? text.slice(prefix.length) : text;
  }

  /* Choice index, or -1 when the required selection is absent/invalid. */
  function choiceIndex(v, id, size) {
    var idx = v.hasChoice(id) ? v.choice(id) : -1;
    return idx >= 0 && idx < size ? idx : -1;
  }

  function requiredChoice(v, id, size, message) {
    var idx = choiceIndex(v, id, size);
    if (idx < 0) throw new Error(message);
    return idx;
  }

  // =================================================================== GCS

  var GCS_EYE = [4, 3, 2, 1];
  var GCS_MOTOR = [6, 5, 4, 3, 2, 1];
  var GCS_VERBAL = [5, 4, 3, 2, 1];
  var GCS_PUPIL_SUBTRACT = [0, 1, 2];
  var GCS_MISSING = 'Пожалуйста, выберите все значения из списков';

  S.addManualScale({
    tag: 'glasgow',
    source: 'Teasdale G., Jennett B. Assessment of coma and impaired consciousness. Lancet. 1974;2(7872):81–84. GCS-P: Brennan P.M. et al., 2018.',
    calculateLabel: S.r('ui_calculate_score'),
    fields: [
      {type: 'check', id: 'pupils', label: S.r('ui_pupillary_reflex_gcs_p'), style: 'switch'},
      {type: 'choice', id: 'eye', label: S.r('ui_eye_opening'), required: true,
        placeholder: placeholderFrom('spinner_eye_items'),
        options: optionsFrom('spinner_eye_items'), style: 'select'},
      {type: 'choice', id: 'motor', label: S.r('ui_motor_response'), required: true,
        placeholder: placeholderFrom('spinner_motor_items'),
        options: optionsFrom('spinner_motor_items'), style: 'select'},
      {type: 'choice', id: 'verbal', label: S.r('ui_verbal_responses'), required: true,
        placeholder: placeholderFrom('spinner_verbal_items'),
        options: optionsFrom('spinner_verbal_items'), style: 'select'},
      {type: 'choice', id: 'pupilReaction', label: S.r('ui_pupil_reaction_to_light'),
        required: true, style: 'radio',
        when: function (v) { return v.checked('pupils'); },
        options: [
          S.r('ui_both_reactive_subtract_0'),
          S.r('ui_one_unreactive_subtract_1'),
          S.r('ui_both_unreactive_subtract_2')
        ]}
    ],
    compute: function (v) {
      var missing = tr(GCS_MISSING);
      var eye = GCS_EYE[requiredChoice(v, 'eye', GCS_EYE.length, missing)];
      var motor = GCS_MOTOR[requiredChoice(v, 'motor', GCS_MOTOR.length, missing)];
      var verbal = GCS_VERBAL[requiredChoice(v, 'verbal', GCS_VERBAL.length, missing)];
      var total = eye + motor + verbal;

      // GcsCalculator.consciousnessFor(): 15 clear, 13–14 drowsy, 9–12 stupor, 4–8 coma, 3 deep coma.
      var coma;
      if (total === 15) coma = tr('Ясное сознание');
      else if (total >= 13) coma = tr('Оглушение');
      else if (total >= 9) coma = tr('Сопор');
      else if (total >= 4) coma = tr('Кома');
      else coma = tr('Глубокая кома');

      var details = [
        tr('Глаза: ') + eye + tr(' + Движение: ') + motor + tr(' + Речь: ') + verbal
      ];

      if (v.checked('pupils')) {
        var pupilIdx = requiredChoice(v, 'pupilReaction', GCS_PUPIL_SUBTRACT.length, missing);
        var subtract = GCS_PUPIL_SUBTRACT[pupilIdx];
        var gcsP = Math.max(1, total - subtract);
        var pupilText = pupilIdx === 0 ? tr(' - 0 (зрачки реагируют)')
          : pupilIdx === 1 ? tr(' - 1 (не реагирует 1 зрачок)')
            : tr(' - 2 (не реагируют оба зрачка)');
        details.push(tr('\nРасчет GCS-P: ').replace(/^\n/, '') + total + pupilText + ' = ' + gcsP);
        details.push(tr('GCS-P (с учетом зрачков): ') + gcsP);
      }

      // GcsActivity does not tint the result; use GcsCalculator.severityFor() bands for level.
      var level = total >= 13 ? NONE : total >= 9 ? WARN : DANGER;

      return S.outcome({
        score: tr('ШКГ: ') + S.rp('points', total),
        interpretation: tr('Уровень комы: ') + coma,
        recommendation: '',
        details: details,
        level: level,
        scoreValue: total
      });
    }
  });

  // ================================================================= qSOFA

  S.addManualScale({
    tag: 'qsofa',
    source: 'Singer M. et al. The Third International Consensus Definitions for Sepsis and Septic Shock (Sepsis–3). JAMA. 2016;315(8):801–810.',
    calculateLabel: S.r('ui_calculate_qsofa'),
    fields: [
      {type: 'check', id: 'sbp', label: S.r('ui_sbp_100_mmhg')},
      {type: 'check', id: 'rr', label: S.r('ui_rr_22_min')},
      {type: 'check', id: 'gcs', label: S.r('ui_gcs_15_points_reduced_consciousness')}
    ],
    compute: function (v) {
      var total = (v.checked('sbp') ? 1 : 0) +
        (v.checked('rr') ? 1 : 0) +
        (v.checked('gcs') ? 1 : 0);
      var high = total >= 2;
      return S.outcome({
        score: tr('Сумма баллов: ') + total,
        interpretation: high ? tr('Высокий риск неблагоприятного исхода!') : tr('Низкий риск'),
        recommendation: '',
        details: [],
        level: high ? DANGER : NONE,
        scoreValue: total
      });
    }
  });

  // =============================================================== CURB-65

  S.addManualScale({
    tag: 'curb',
    source: 'Lim W.S. et al. Defining community acquired pneumonia severity on presentation to hospital. Thorax. 2003;58(5):377–382.',
    calculateLabel: S.r('ui_calculate_curb_65'),
    fields: [
      {type: 'check', id: 'confusion', label: S.r('ui_confusion_c_1')},
      {type: 'check', id: 'urea', label: S.r('ui_blood_urea_7_mmol_l_u_1')},
      {type: 'check', id: 'rr', label: S.r('ui_rr_30_per_minute_r_1')},
      {type: 'check', id: 'bp', label: S.r('ui_sbp_90_or_dbp_60_mmhg_b_1')},
      {type: 'check', id: 'age', label: S.r('ui_age_65_years_65_1')}
    ],
    compute: function (v) {
      var total = (v.checked('confusion') ? 1 : 0) +
        (v.checked('urea') ? 1 : 0) +
        (v.checked('rr') ? 1 : 0) +
        (v.checked('bp') ? 1 : 0) +
        (v.checked('age') ? 1 : 0);

      var riskText;
      var recommendation;
      var level;
      if (total <= 1) {
        riskText = tr('Низкий риск (Класс I)');
        recommendation = tr('Амбулаторное лечение');
        level = NONE; // green
      } else if (total === 2) {
        riskText = tr('Средний риск (Класс II)');
        recommendation = tr('Краткосрочная госпитализация или наблюдение');
        level = INFO; // blue (color/primary)
      } else {
        riskText = tr('Высокий риск (Класс III)');
        recommendation = tr('Экстренная госпитализация, рассмотреть ОРИТ');
        level = DANGER; // red
      }

      return S.outcome({
        score: tr('Сумма баллов: ') + total,
        interpretation: tr('Риск: ') + riskText,
        recommendation: recommendation,
        details: [],
        level: level,
        scoreValue: total
      });
    }
  });

  // ================================================================== RASS

  /* Layout order: +4 … 0 … −5 (RadioButtons rass_4 … rass_minus5). */
  var RASS_SCORES = [4, 3, 2, 1, 0, -1, -2, -3, -4, -5];
  var RASS_OPTION_KEYS = [
    'ui_n_4_aggressiveness_violent_dangerous_to_staf',
    'ui_n_3_very_agitated_pulls_out_tubes_catheters',
    'ui_n_2_agitated_frequent_non_purposeful_movemen',
    'ui_n_1_restless_anxious_but_movements_not_aggre',
    'ui_n_0_conscious_and_calm',
    'ui_n_1_drowsy_wakes_to_voice_responds_with_the',
    'ui_n_2_light_sedation_briefly_wakes_to_voice',
    'ui_n_3_moderate_sedation_movement_or_eye_openin',
    'ui_n_4_deep_sedation_movement_or_eye_opening_to',
    'ui_n_5_unarousable_no_response_to_voice_or_pain'
  ];
  /* MainActivityRass.calculateRass() interpretations, in the same +4 … −5 order. */
  var RASS_INTERPRETATIONS = [
    'Агрессивность — высокий риск для безопасности, немедленная оценка и коррекция',
    'Очень возбуждён — риск самоповреждения (удаление трубок), активное вмешательство',
    'Возбуждён — риск десинхронизации с ИВЛ, оценить боль/делирий/гипоксию',
    'Беспокоен — ГРАНИЦА ЦЕЛЕВОГО ДИАПАЗОНА. Оценить причину (боль, тревога, дискомфорт)',
    'Спокойное бодрствование — ЦЕЛЬ СЕДАЦИИ',
    'Сонлив — В ЦЕЛЕВОМ ДИАПАЗОНЕ (лёгкая седация), просыпается на голос',
    'Лёгкая седация — В ЦЕЛЕВОМ ДИАПАЗОНЕ, кратковременно просыпается на голос',
    'Умеренная седация — ГЛУБЖЕ ЦЕЛИ, движения/открывание глаз на голос',
    'Глубокая седация — ГЛУБЖЕ ЦЕЛИ, движения/открывание глаз на боль',
    'Не разбудить — ГЛУБЖЕ ЦЕЛИ, нет ответа на голос и боль'
  ];
  /* Colour logic: +4…+2 red, +1/−3 orange, 0…−2 green, −4/−5 red. */
  var RASS_LEVELS = [DANGER, DANGER, DANGER, WARN, NONE, NONE, NONE, WARN, DANGER, DANGER];

  S.addManualScale({
    tag: 'rass',
    intro: S.r('ui_assessment_of_agitation_and_sedation_in_ad'),
    source: 'Sessler C.N. et al. The Richmond Agitation-Sedation Scale. Am J Respir Crit Care Med. 2002;166(10):1338–1344.',
    calculateLabel: S.r('ui_assess_level'),
    fields: [
      {type: 'choice', id: 'level', label: S.r('ui_selection_of_the_rass_level_from_plus_four'),
        required: true, style: 'radio',
        options: RASS_OPTION_KEYS.map(function (key) { return S.r(key); })},
      {type: 'section', label: S.r('ui_interpretation_of_levels')},
      {type: 'info', text: S.r('ui_n_1_4_agitation_assess_cause_and_risk'), tone: 'danger'},
      {type: 'info', text: S.r('ui_n_0_2_target_sedation_range'), tone: 'success'},
      {type: 'info', text: S.r('ui_n_3_5_deeper_than_target_assess_adequacy'), tone: 'info'}
    ],
    compute: function (v) {
      var idx = requiredChoice(v, 'level', RASS_SCORES.length,
        tr('Пожалуйста, выберите уровень RASS'));
      var score = RASS_SCORES[idx];
      var formatted = score > 0 ? '+' + score : String(score);
      return S.outcome({
        score: tr('Оценка RASS: ') + formatted,
        interpretation: tr(RASS_INTERPRETATIONS[idx]),
        recommendation: '',
        details: [],
        level: RASS_LEVELS[idx],
        scoreValue: score
      });
    }
  });

  // ================================================================= HEART

  var HEART_MISSING = 'Пожалуйста, заполните все поля';

  S.addManualScale({
    tag: 'heart',
    source: 'Six A.J. et al. Chest pain in the emergency room: value of the HEART score. Neth Heart J. 2008;16(6):191–196.',
    calculateLabel: S.r('ui_calculate_heart'),
    fields: [
      {type: 'choice', id: 'history', label: S.r('ui_h_history'), required: true,
        placeholder: placeholderFrom('heart_history_items'),
        options: optionsFrom('heart_history_items'), style: 'select'},
      {type: 'choice', id: 'ecg', label: S.r('ui_e_ecg'), required: true,
        placeholder: placeholderFrom('heart_ecg_items'),
        options: optionsFrom('heart_ecg_items'), style: 'select'},
      {type: 'choice', id: 'age', label: S.r('ui_a_age'), required: true,
        placeholder: placeholderFrom('heart_age_items'),
        options: optionsFrom('heart_age_items'), style: 'select'},
      {type: 'choice', id: 'riskFactors', label: S.r('ui_r_risk_factors_hypertension_diabetes_smoki'),
        required: true, placeholder: placeholderFrom('heart_risk_items'),
        options: optionsFrom('heart_risk_items'), style: 'select'},
      {type: 'choice', id: 'troponin', label: S.r('ui_t_troponin'), required: true,
        placeholder: placeholderFrom('heart_troponin_items'),
        options: optionsFrom('heart_troponin_items'), style: 'select'}
    ],
    compute: function (v) {
      var missing = tr(HEART_MISSING);
      // Each of the five HEART spinners is ordered 0, 1, 2 points.
      var total = requiredChoice(v, 'history', 3, missing) +
        requiredChoice(v, 'ecg', 3, missing) +
        requiredChoice(v, 'age', 3, missing) +
        requiredChoice(v, 'riskFactors', 3, missing) +
        requiredChoice(v, 'troponin', 3, missing);

      var risk;
      var level;
      if (total <= 3) {
        risk = tr('Низкий риск (амбулаторно)');
        level = NONE; // green
      } else if (total <= 6) {
        risk = tr('Средний риск (наблюдение)');
        level = WARN; // orange
      } else {
        risk = tr('Высокий риск (экстренная госпитализация)');
        level = DANGER; // red
      }

      return S.outcome({
        score: tr('Сумма баллов: ') + total,
        interpretation: risk,
        recommendation: '',
        details: [],
        level: level,
        scoreValue: total
      });
    }
  });

  // ================================================================ NEWS 2

  /* News2Calculator sub-scores, ported one-to-one. */
  function newsRespirationScore(rr) {
    if (rr <= 8) return 3;
    if (rr <= 11) return 1;
    if (rr <= 20) return 0;
    if (rr <= 24) return 2;
    return 3;
  }

  function newsSpo2Scale1(spo2) {
    if (spo2 <= 91) return 3;
    if (spo2 <= 93) return 2;
    if (spo2 <= 95) return 1;
    return 0;
  }

  function newsSpo2Scale2(spo2) {
    if (spo2 <= 83) return 3;
    if (spo2 <= 85) return 2;
    if (spo2 <= 87) return 1;
    if (spo2 <= 92) return 0;
    if (spo2 <= 94) return 1;
    if (spo2 <= 96) return 2;
    return 3;
  }

  function newsSystolicBpScore(sbp) {
    if (sbp <= 90) return 3;
    if (sbp <= 100) return 2;
    if (sbp <= 110) return 1;
    if (sbp <= 219) return 0;
    return 3;
  }

  function newsHeartRateScore(hr) {
    if (hr <= 40) return 3;
    if (hr <= 50) return 1;
    if (hr <= 90) return 0;
    if (hr <= 110) return 1;
    if (hr <= 130) return 2;
    return 3;
  }

  function newsTemperatureScore(temp) {
    if (temp <= 35.0) return 3;
    if (temp <= 36.0) return 1;
    if (temp <= 38.0) return 0;
    if (temp <= 39.0) return 1;
    return 2;
  }

  function isPositiveInt(x) {
    return typeof x === 'number' && isFinite(x) && Math.floor(x) === x && x > 0;
  }

  S.addManualScale({
    tag: 'news2',
    intro: S.r('news2_intro'),
    source: sourceCitation('news2_source'),
    calculateLabel: S.r('news2_calculate'),
    fields: [
      {type: 'section', label: S.r('news2_section_vitals')},
      {type: 'number', id: 'rr', label: S.r('news2_rr_label'),
        placeholder: S.r('news2_rr_hint'), min: 1, decimals: 0, required: true, optional: false},
      {type: 'number', id: 'spo2', label: S.r('news2_spo2_label'),
        placeholder: S.r('news2_spo2_hint'), min: 1, max: 100, decimals: 0, required: true, optional: false},
      {type: 'check', id: 'spo2Scale2', label: S.r('news2_cb_scale2')},
      {type: 'check', id: 'oxygen', label: S.r('news2_cb_oxygen')},
      {type: 'number', id: 'sbp', label: S.r('news2_sbp_label'),
        placeholder: S.r('news2_sbp_hint'), min: 1, decimals: 0, required: true, optional: false},
      {type: 'number', id: 'hr', label: S.r('news2_hr_label'),
        placeholder: S.r('news2_hr_hint'), min: 1, decimals: 0, required: true, optional: false},
      {type: 'number', id: 'temperature', label: S.r('news2_temperature_label'),
        placeholder: S.r('news2_temperature_hint'), unit: '°C', min: 25, max: 45, decimals: 1,
        required: true, optional: false, units: S.unitSet('temperature'), unitPrefKey: 'UNIT_TEMPERATURE'},
      {type: 'section', label: S.r('news2_section_consciousness'),
        hint: S.r('news2_consciousness_note')},
      {type: 'choice', id: 'consciousness', label: '', required: true, style: 'radio',
        options: [
          S.r('news2_rb_alert'),
          S.r('news2_rb_confusion'),
          S.r('news2_rb_voice'),
          S.r('news2_rb_pain'),
          S.r('news2_rb_unresponsive')
        ]},
      {type: 'info', text: S.r('news2_disclaimer'), tone: 'info'}
    ],
    compute: function (v) {
      var requiredError = S.r('news2_error_required');
      var rr = v.num('rr');
      var spo2 = v.num('spo2');
      var sbp = v.num('sbp');
      var hr = v.num('hr');
      var temperature = v.num('temperature');
      var consciousnessIdx = choiceIndex(v, 'consciousness', 5);

      // MainActivityNews2.parseIntOrMinusOne(): only unsigned integers; blank/bad → required error.
      if (!isPositiveInt(rr) || !isPositiveInt(spo2) || !isPositiveInt(sbp) || !isPositiveInt(hr) ||
          isNaN(temperature) || consciousnessIdx < 0) {
        throw new Error(requiredError);
      }
      if (spo2 > 100) throw new Error(S.r('news2_error_spo2'));
      if (!isFinite(temperature) || temperature < 25.0 || temperature > 45.0) {
        throw new Error(S.r('news2_error_temperature'));
      }

      var scale2 = v.checked('spo2Scale2');
      var oxygen = v.checked('oxygen');
      var alert = consciousnessIdx === 0;

      var respiration = newsRespirationScore(rr);
      var spo2Score = scale2 ? newsSpo2Scale2(spo2) : newsSpo2Scale1(spo2);
      var oxygenPoints = oxygen ? 2 : 0;
      var systolic = newsSystolicBpScore(sbp);
      var heartRate = newsHeartRateScore(hr);
      var consciousness = alert ? 0 : 3;
      var tempScore = newsTemperatureScore(temperature);

      var total = respiration + spo2Score + oxygenPoints + systolic + heartRate +
        consciousness + tempScore;

      // News2Calculator.hasSingleParameterThree(): oxygen support is not part of this trigger.
      var singleParameterThree = respiration === 3 || spo2Score === 3 || systolic === 3 ||
        heartRate === 3 || consciousness === 3 || tempScore === 3;

      var riskKey;
      var recommendationKey;
      var level;
      if (total >= 7) {
        riskKey = 'news2_risk_high';
        recommendationKey = 'news2_rec_high';
        level = DANGER; // dark red
      } else if (total >= 5) {
        riskKey = 'news2_risk_medium';
        recommendationKey = 'news2_rec_medium';
        level = WARN; // orange
      } else if (singleParameterThree) {
        riskKey = 'news2_risk_low_medium';
        recommendationKey = 'news2_rec_single_three';
        level = WARN; // yellow
      } else if (total === 0) {
        riskKey = 'news2_risk_low';
        recommendationKey = 'news2_rec_zero';
        level = NONE; // green
      } else {
        riskKey = 'news2_risk_low';
        recommendationKey = 'news2_rec_low';
        level = NONE; // green
      }

      return S.outcome({
        score: S.r('news2_total_format', total, 20),
        interpretation: S.r('news2_risk_format', S.r(riskKey)),
        recommendation: S.r(recommendationKey),
        details: [],
        level: level,
        scoreValue: total
      });
    }
  });

  // ================================================================== PEWS

  function pewsOptions(prefix) {
    return [0, 1, 2, 3].map(function (i) { return S.r(prefix + i); });
  }

  S.addManualScale({
    tag: 'pews',
    intro: S.r('pews_intro'),
    source: sourceCitation('pews_source'),
    calculateLabel: S.r('pews_calculate'),
    fields: [
      {type: 'section', label: S.r('pews_neurological_title'), hint: S.r('pews_neurological_desc')},
      {type: 'choice', id: 'neurological', label: '', required: true,
        style: 'radio', options: pewsOptions('pews_neurological_')},
      {type: 'section', label: S.r('pews_cardiovascular_title'), hint: S.r('pews_cardiovascular_desc')},
      {type: 'choice', id: 'cardiovascular', label: '', required: true,
        style: 'radio', options: pewsOptions('pews_cardiovascular_')},
      {type: 'section', label: S.r('pews_respiratory_title'), hint: S.r('pews_respiratory_desc')},
      {type: 'choice', id: 'respiratory', label: '', required: true,
        style: 'radio', options: pewsOptions('pews_respiratory_')},
      {type: 'check', id: 'extra', label: S.r('pews_extra_title')},
      {type: 'info', text: S.r('pews_extra_desc')},
      {type: 'info', text: S.r('pews_disclaimer'), tone: 'info'}
    ],
    compute: function (v) {
      var missing = S.r('pews_error_incomplete');
      var neurological = requiredChoice(v, 'neurological', 4, missing);
      var cardiovascular = requiredChoice(v, 'cardiovascular', 4, missing);
      var respiratory = requiredChoice(v, 'respiratory', 4, missing);
      var total = neurological + cardiovascular + respiratory + (v.checked('extra') ? 2 : 0);

      var riskKey;
      var recommendationKey;
      var level;
      if (total === 0) {
        riskKey = 'pews_risk_low';
        recommendationKey = 'pews_rec_low';
        level = NONE; // green
      } else if (total <= 2) {
        riskKey = 'pews_risk_attention';
        recommendationKey = 'pews_rec_attention';
        level = WARN; // yellow
      } else if (total === 3) {
        riskKey = 'pews_risk_moderate';
        recommendationKey = 'pews_rec_moderate';
        level = WARN; // orange
      } else if (total <= 6) {
        riskKey = 'pews_risk_high';
        recommendationKey = 'pews_rec_high';
        level = DANGER; // red
      } else {
        riskKey = 'pews_risk_critical';
        recommendationKey = 'pews_rec_critical';
        level = DANGER; // dark red
      }

      return S.outcome({
        score: S.r('pews_total_format', total, 11),
        interpretation: S.r('pews_risk_format', S.r(riskKey)),
        recommendation: S.r(recommendationKey),
        details: [],
        level: level,
        scoreValue: total
      });
    }
  });
})();
