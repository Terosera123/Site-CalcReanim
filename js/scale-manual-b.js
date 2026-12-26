/* Legacy manual forms B: APACHE II, SAPS II, SOFA, MODS, SMART-COP and PORT (PSI).
   Ported from MainActivityApachetwo/ApacheIiCalculator, MainActivitySaps/SapsIiCalculator,
   MainActivitysofa/SofaCalculator, MainActivitymods/ModsCalculator,
   MainActivitySmartCop/SmartCopCalculator and MainActivityPort/PsiCalculator. */
(function () {
  'use strict';

  var S = window.Shkala;
  var tr = S.tr;
  var NONE = S.LEVEL_NONE;
  var INFO = S.LEVEL_INFO;
  var WARN = S.LEVEL_WARN;
  var DANGER = S.LEVEL_DANGER;

  // ---------------------------------------------------------------- helpers

  function finite(x) { return typeof x === 'number' && isFinite(x); }
  function isInt(x) { return finite(x) && Math.floor(x) === x; }
  /** Java parseIntSafe(): non-integer or non-positive text contributes 0 points. */
  function intOrZero(x) { return isInt(x) && x > 0 ? x : 0; }
  /** Java parseNullableDouble(): only a finite positive value counts. */
  function positiveOrNull(x) { return finite(x) && x > 0 ? x : null; }

  function items(key, skipPlaceholder) {
    var list = S.r(key);
    if (!Array.isArray(list)) return [];
    return skipPlaceholder ? list.slice(1) : list;
  }

  function placeholderOf(key) {
    var list = S.r(key);
    return Array.isArray(list) && list.length ? String(list[0]).replace(/,\s*\d+\s*$/, '') : '';
  }

  function baseUnit(setName) {
    var units = S.unitSet(setName);
    return units && units.length ? units[0].label : '';
  }

  // SMART-COP and PORT source resources already start with "Источник: ", while
  // app.js prepends score_source_prefix itself; keep only the citation part.
  function sourceCitation(key) {
    var text = String(S.r(key) || '');
    var prefix = String(S.r('score_source_prefix', '') || '');
    return prefix && text.indexOf(prefix) === 0 ? text.slice(prefix.length) : text;
  }

  // ScoreText.points(this, n): "N балл/балла/баллов" in the current language.
  function points(n) { return S.rp('points', n); }

  // Android appends I18n.tr(" б.\n"); keep the translated suffix without the newline.
  function pointSuffix() { return tr(' б.\n').replace(/\n$/, ''); }

  var GCS_EYE = [4, 3, 2, 1];
  var GCS_MOTOR = [6, 5, 4, 3, 2, 1];
  var GCS_VERBAL = [5, 4, 3, 2, 1];

  function gcsField(id, label, key) {
    return {
      type: 'choice', id: id, label: label, required: true, style: 'select',
      placeholder: placeholderOf(key), options: items(key, true)
    };
  }

  /** Sum of the three GCS spinners; validates the required selections. */
  function gcsSum(v, message) {
    var eye = v.hasChoice('eye') ? v.choice('eye') : -1;
    var motor = v.hasChoice('motor') ? v.choice('motor') : -1;
    var verbal = v.hasChoice('verbal') ? v.choice('verbal') : -1;
    if (eye < 0 || eye >= GCS_EYE.length ||
        motor < 0 || motor >= GCS_MOTOR.length ||
        verbal < 0 || verbal >= GCS_VERBAL.length) {
      throw new Error(message);
    }
    return GCS_EYE[eye] + GCS_MOTOR[motor] + GCS_VERBAL[verbal];
  }

  function requiredChoice(v, id, size, message) {
    var idx = v.hasChoice(id) ? v.choice(id) : -1;
    if (idx < 0 || idx >= size) throw new Error(message);
    return idx;
  }

  // ================================================================ APACHE II

  function apacheAgeScore(age) {
    if (age < 45) return 0;
    if (age < 55) return 2;
    if (age < 65) return 3;
    if (age < 75) return 5;
    return 6;
  }

  function apacheTemperatureScore(c) {
    if (!finite(c) || c <= 0) return 0;
    if (c >= 41.0) return 4;
    if (c >= 39.0) return 3;
    if (c >= 38.5) return 1;
    if (c >= 36.0) return 0;
    if (c >= 34.0) return 1;
    if (c >= 32.0) return 2;
    if (c >= 30.0) return 3;
    return 4;
  }

  function apacheMapScore(map) {
    if (map <= 0) return 0;
    if (map >= 160) return 4;
    if (map >= 130) return 3;
    if (map >= 110) return 2;
    if (map >= 70) return 0;
    if (map >= 50) return 2;
    return 4;
  }

  function apacheHeartRateScore(hr) {
    if (hr <= 0) return 0;
    if (hr >= 180) return 4;
    if (hr >= 140) return 3;
    if (hr >= 110) return 2;
    if (hr >= 70) return 0;
    if (hr >= 55) return 2;
    if (hr >= 40) return 3;
    return 4;
  }

  function apacheRespiratoryRateScore(rr) {
    if (!finite(rr) || rr < 0) return 0;
    if (rr >= 50) return 4;
    if (rr >= 35) return 3;
    if (rr >= 25) return 1;
    if (rr >= 12) return 0;
    if (rr >= 10) return 1;
    if (rr >= 6) return 2;
    return 4;
  }

  function apachePao2Score(pao2) {
    if (pao2 <= 0) return 0;
    if (pao2 > 70) return 0;
    if (pao2 >= 61) return 1;
    if (pao2 >= 55) return 3;
    return 4;
  }

  function apacheAaGradientScore(aag) {
    if (aag <= 0) return 0;
    if (aag < 200) return 0;
    if (aag < 350) return 2;
    if (aag < 500) return 3;
    return 4;
  }

  function apachePhScore(ph) {
    if (!finite(ph) || ph <= 0) return 0;
    if (ph >= 7.70) return 4;
    if (ph >= 7.60) return 3;
    if (ph >= 7.50) return 1;
    if (ph >= 7.33) return 0;
    if (ph >= 7.25) return 2;
    if (ph >= 7.15) return 3;
    return 4;
  }

  function apacheBicarbonateScore(hco3) {
    if (!finite(hco3) || hco3 <= 0) return 0;
    if (hco3 >= 52) return 4;
    if (hco3 >= 41) return 3;
    if (hco3 >= 32) return 1;
    if (hco3 >= 22) return 0;
    if (hco3 >= 18) return 2;
    if (hco3 >= 15) return 3;
    return 4;
  }

  function apacheSodiumScore(na) {
    if (na <= 0) return 0;
    if (na >= 180) return 4;
    if (na >= 160) return 3;
    if (na >= 155) return 2;
    if (na >= 150) return 1;
    if (na >= 130) return 0;
    if (na >= 120) return 2;
    if (na >= 111) return 3;
    return 4;
  }

  function apachePotassiumScore(k) {
    if (!finite(k) || k <= 0) return 0;
    if (k >= 7.0) return 4;
    if (k >= 6.0) return 3;
    if (k >= 5.5) return 1;
    if (k >= 3.5) return 0;
    if (k >= 3.0) return 1;
    if (k >= 2.5) return 2;
    return 4;
  }

  // Table thresholds are in mg/dL; the epsilon mirrors ApacheIiCalculator.atLeast().
  var APACHE_EPS = 1e-9;
  function apacheCreatinineMgDlScore(crMgDl, acute) {
    if (!finite(crMgDl) || crMgDl <= 0) return 0;
    var score;
    if (crMgDl >= 3.5 - APACHE_EPS) score = 4;
    else if (crMgDl >= 2.0 - APACHE_EPS) score = 3;
    else if (crMgDl >= 1.5 - APACHE_EPS) score = 2;
    else if (crMgDl >= 0.6 - APACHE_EPS) score = 0;
    else score = 2;
    return acute ? score * 2 : score;
  }

  function apacheHematocritScore(hct) {
    if (!finite(hct) || hct <= 0) return 0;
    if (hct >= 60) return 4;
    if (hct >= 50) return 2;
    if (hct >= 46) return 1;
    if (hct >= 30) return 0;
    if (hct >= 20) return 2;
    return 4;
  }

  function apacheLeukocyteScore(wbc) {
    if (!finite(wbc) || wbc <= 0) return 0;
    if (wbc >= 40) return 4;
    if (wbc >= 20) return 2;
    if (wbc >= 15) return 1;
    if (wbc >= 3) return 0;
    if (wbc >= 1) return 2;
    return 4;
  }

  S.addManualScale({
    tag: 'apache',
    calculateLabel: S.r('ui_calculate_apache_ii'),
    source: 'Knaus W.A. et al. APACHE II: a severity of disease classification system. Crit Care Med. 1985;13(10):818–829.',
    fields: [
      {type: 'section', label: S.r('ui_comorbidity')},
      {type: 'check', id: 'comorbidity', label: S.r('comorbidity_checkbox')},
      {type: 'choice', id: 'surgery', label: S.r('ui_surgical_intervention'), style: 'radio',
        options: [S.r('unoperated_checkbox'), S.r('ui_patient_after_emergency_surgery'),
          S.r('ui_patient_after_elective_surgery')]},
      {type: 'choice', id: 'renalFailure', label: S.r('ui_acute_kidney_injury'), style: 'radio',
        options: [S.r('ui_no'), S.r('ui_yes')]},

      {type: 'number', id: 'age', label: S.r('ui_age'), unit: S.r('ui_years'),
        decimals: 0, optional: true},
      {type: 'number', id: 'temperature', label: S.r('ui_temperature'),
        units: S.unitSet('temperature'), unit: baseUnit('temperature'),
        unitPrefKey: 'UNIT_TEMPERATURE', decimals: 1, optional: true},
      {type: 'number', id: 'map', label: S.r('ui_map'), unit: S.r('ui_mmhg'),
        decimals: 0, optional: true},
      {type: 'number', id: 'hr', label: S.r('ui_hr'), unit: S.r('ui_bpm'),
        decimals: 0, optional: true},
      {type: 'number', id: 'rr', label: S.r('ui_respiratory_rate'), unit: S.r('ui_breaths_min'),
        decimals: 0, optional: true},
      {type: 'number', id: 'sodium', label: S.r('ui_serum_sodium'), unit: S.r('ui_mmol_l'),
        decimals: 0, optional: true},
      {type: 'number', id: 'potassium', label: S.r('ui_serum_potassium'), unit: S.r('ui_mmol_l'),
        decimals: 1, optional: true},
      {type: 'number', id: 'creatinine', label: S.r('ui_creatinine'),
        units: S.unitSet('creatinine'), unit: baseUnit('creatinine'),
        unitPrefKey: 'UNIT_CREATININE', decimals: 2, optional: true},
      {type: 'number', id: 'hematocrit', label: S.r('ui_haematocrit'), unit: '%',
        decimals: 1, optional: true},
      {type: 'number', id: 'leukocytes', label: S.r('ui_white_blood_cells'), unit: S.r('ui_n_10_l'),
        decimals: 1, optional: true},

      {type: 'section', label: S.r('ui_glasgow_coma_scale_2')},
      gcsField('eye', S.r('ui_eye_opening'), 'glasgow_eye_items'),
      gcsField('motor', S.r('ui_motor_response'), 'glasgow_motor_items'),
      gcsField('verbal', S.r('ui_verbal_response'), 'glasgow_verbal_items'),

      {type: 'choice', id: 'bloodGas', label: S.r('ui_blood_gases'), style: 'radio',
        options: [S.r('ui_available'), S.r('ui_not_available')]},
      {type: 'number', id: 'ph', label: S.r('ui_arterial_blood_ph'), placeholder: '7.40',
        decimals: 2, optional: true,
        when: function (v) { return v.choice('bloodGas') === 0; }},
      {type: 'number', id: 'bicarbonate', label: S.r('ui_bicarbonate'), unit: S.r('ui_mmol_l'),
        decimals: 1, optional: true,
        when: function (v) { return v.choice('bloodGas') === 1; }},

      {type: 'choice', id: 'fio2', label: tr('FiO₂:'), style: 'radio',
        options: [S.r('ui_less_than_50_percent'), S.r('ui_more_than_50_percent')]},
      {type: 'number', id: 'pao2', label: tr('PaO₂:'), unit: S.r('ui_mmhg'),
        decimals: 0, optional: true,
        when: function (v) { return v.choice('fio2') === 0; }},
      {type: 'number', id: 'aaGradient', label: S.r('ui_alveolar_arterial_gradient'),
        unit: S.r('ui_mmhg_2'), decimals: 0, optional: true,
        when: function (v) { return v.choice('fio2') === 1; }}
    ],
    compute: function (v) {
      var gcs = gcsSum(v, tr('Пожалуйста, выберите все значения ШКГ'));
      var gcsDeficit = 15 - gcs;

      var age = intOrZero(v.num('age'));
      var ageScore = age > 0 ? apacheAgeScore(age) : 0;

      var chronicScore = 0;
      if (v.checked('comorbidity')) {
        var surgery = v.choice('surgery');
        if (surgery === 0 || surgery === 1) chronicScore = 5;
        else if (surgery === 2) chronicScore = 2;
      }

      var tempScore = apacheTemperatureScore(v.num('temperature'));
      var mapScore = apacheMapScore(intOrZero(v.num('map')));
      var hrScore = apacheHeartRateScore(intOrZero(v.num('hr')));
      var rrRaw = v.num('rr');
      var rrScore = finite(rrRaw) && rrRaw >= 0 ? apacheRespiratoryRateScore(rrRaw) : 0;
      var naScore = apacheSodiumScore(intOrZero(v.num('sodium')));
      var kScore = apachePotassiumScore(v.num('potassium'));

      var creat = v.num('creatinine');
      var acute = v.choice('renalFailure') === 1;
      var creatScore = finite(creat) && creat > 0
        ? apacheCreatinineMgDlScore(creat / 88.4, acute) : 0;

      var hctScore = apacheHematocritScore(v.num('hematocrit'));
      var wbcScore = apacheLeukocyteScore(v.num('leukocytes'));

      var oxyScore;
      if (v.choice('fio2') === 0) {
        oxyScore = apachePao2Score(intOrZero(v.num('pao2')));
      } else {
        oxyScore = apacheAaGradientScore(intOrZero(v.num('aaGradient')));
      }

      var acidBaseScore;
      if (v.choice('bloodGas') === 0) {
        acidBaseScore = apachePhScore(v.num('ph'));
      } else {
        acidBaseScore = apacheBicarbonateScore(v.num('bicarbonate'));
      }

      var total = ageScore + chronicScore + tempScore + mapScore + hrScore + rrScore +
        oxyScore + acidBaseScore + naScore + kScore + creatScore + hctScore + wbcScore +
        gcsDeficit;

      var riskText;
      var level;
      if (total >= 35) {
        riskText = tr('Крайне высокий риск летальности (>80%)'); level = DANGER;
      } else if (total >= 30) {
        riskText = tr('Очень высокий риск (70–80%)'); level = DANGER;
      } else if (total >= 25) {
        riskText = tr('Высокий риск (50–70%)'); level = DANGER;
      } else if (total >= 20) {
        riskText = tr('Повышенный риск (30–50%)'); level = WARN;
      } else if (total >= 15) {
        riskText = tr('Умеренный риск (20–30%)'); level = WARN;
      } else if (total >= 10) {
        riskText = tr('Низкий риск (10–20%)'); level = NONE;
      } else {
        riskText = tr('Минимальный риск (<10%)'); level = NONE;
      }

      var details = [
        tr('Возраст: ') + ageScore + pointSuffix(),
        tr('Хроническая патология: ') + chronicScore + pointSuffix(),
        tr('Температура: ') + tempScore + pointSuffix(),
        S.r('ui_map') + ' ' + mapScore + pointSuffix(),
        tr('ЧСС: ') + hrScore + pointSuffix(),
        tr('ЧД: ') + rrScore + pointSuffix(),
        tr('Оксигенация: ') + oxyScore + pointSuffix(),
        tr('КЩС: ') + acidBaseScore + pointSuffix(),
        tr('Натрий: ') + naScore + pointSuffix(),
        tr('Калий: ') + kScore + pointSuffix(),
        tr('Креатинин: ') + creatScore + pointSuffix(),
        tr('Гематокрит: ') + hctScore + pointSuffix(),
        tr('Лейкоциты: ') + wbcScore + pointSuffix(),
        tr('ШКГ: ') + gcs + tr(' (дефицит ') + gcsDeficit + ')'
      ];

      return S.outcome({
        score: tr('Общий балл APACHE II: ') + total,
        interpretation: riskText,
        recommendation: '',
        details: details,
        level: level,
        scoreValue: total
      });
    }
  });

  // ================================================================ SAPS II

  var SAPS_POINTS = {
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
  var SAPS_REQUIRED = ['age', 'hr', 'sbp', 'temp', 'paf', 'urine', 'bun', 'wbc', 'k', 'na', 'hco3', 'bili'];

  function sapsSpinner(id, label, key, required) {
    var field = {
      type: 'choice', id: id, label: label, style: 'select',
      options: items(key, required)
    };
    if (required) {
      field.required = true;
      field.placeholder = placeholderOf(key);
    }
    return field;
  }

  function sapsGcsScore(gcs) {
    if (gcs >= 14) return 0;
    if (gcs >= 11) return 5;
    if (gcs >= 9) return 7;
    if (gcs >= 6) return 13;
    return 26;
  }

  function sapsMortalityPercent(total) {
    var logit = -7.7631 + 0.0737 * total + 0.9971 * Math.log(total + 1.0);
    return Math.exp(logit) / (1.0 + Math.exp(logit)) * 100.0;
  }

  S.addManualScale({
    tag: 'saps',
    calculateLabel: S.r('ui_calculate_saps_ii'),
    source: 'Le Gall J.-R. et al. A new Simplified Acute Physiology Score (SAPS II). JAMA. 1993;270(24):2957–2963.',
    intro: S.r('ui_use_the_worst_values_of_the_first_24_hours'),
    fields: [
      sapsSpinner('age', S.r('age'), 'saps_age_items', true),
      sapsSpinner('hr', S.r('news2_hr_label'), 'saps_hr_items', true),
      sapsSpinner('sbp', S.r('ui_systolic_bp_mmhg_2'), 'saps_sbp_items', true),
      sapsSpinner('temp', S.r('ui_temperature_highest_c'), 'saps_temp_items', true),
      sapsSpinner('paf', S.r('ui_pao2_fio2_mv_cpap_only'), 'saps_paf_items', true),
      sapsSpinner('urine', S.r('ui_urine_output_l_day'), 'saps_urine_items', true),
      sapsSpinner('bun', S.r('ui_urea_mmol_l'), 'saps_bun_items', true),
      sapsSpinner('wbc', S.r('ui_white_blood_cells_10_mm'), 'saps_wbc_items', true),
      sapsSpinner('k', S.r('ui_potassium_mmol_l'), 'saps_k_items', true),
      sapsSpinner('na', S.r('ui_sodium_mmol_l'), 'saps_na_items', true),
      sapsSpinner('hco3', S.r('ui_bicarbonate_mmol_l'), 'saps_hco3_items', true),
      sapsSpinner('bili', S.r('ui_bilirubin_mol_l'), 'saps_bili_items', true),

      {type: 'section', label: S.r('ui_glasgow_coma_scale_gcs')},
      gcsField('eye', S.r('ui_eye_opening'), 'glasgow_eye_items'),
      gcsField('motor', S.r('ui_motor_response'), 'glasgow_motor_items'),
      gcsField('verbal', S.r('ui_verbal_response'), 'glasgow_verbal_items'),

      sapsSpinner('chronic', S.r('ui_chronic_disease'), 'saps_chronic_items', false),
      sapsSpinner('admission', S.r('ui_admission_type'), 'saps_admission_items', false)
    ],
    compute: function (v) {
      var total = 0;
      var i, idx;

      for (i = 0; i < SAPS_REQUIRED.length; i++) {
        var id = SAPS_REQUIRED[i];
        idx = requiredChoice(v, id, SAPS_POINTS[id].length,
          tr('Пожалуйста, заполните все поля'));
        total += SAPS_POINTS[id][idx];
      }

      var gcs = gcsSum(v, tr('Пожалуйста, заполните все поля'));
      total += sapsGcsScore(gcs);

      // Admission type and chronic disease are optional (defaults: none / scheduled surgery).
      idx = v.choice('chronic');
      total += idx >= 0 && idx < SAPS_POINTS.chronic.length ? SAPS_POINTS.chronic[idx] : 0;
      idx = v.choice('admission');
      total += idx >= 0 && idx < SAPS_POINTS.admission.length ? SAPS_POINTS.admission[idx] : 0;

      var percent = sapsMortalityPercent(total);
      var mortality;
      var level;
      if (percent < 1) {
        mortality = tr('Прогнозируемая летальность: <1%');
        level = NONE;
      } else if (percent < 20) {
        mortality = tr('Прогнозируемая летальность: %.1f%%').replace('%.1f', percent.toFixed(1)).replace('%%', '%');
        level = INFO;
      } else if (percent < 50) {
        mortality = tr('Прогнозируемая летальность: %.1f%%').replace('%.1f', percent.toFixed(1)).replace('%%', '%');
        level = WARN;
      } else {
        mortality = tr('Прогнозируемая летальность: %.1f%%').replace('%.1f', percent.toFixed(1)).replace('%%', '%');
        level = DANGER;
      }

      return S.outcome({
        score: tr('Балл SAPS II: ') + total,
        interpretation: mortality,
        recommendation: '',
        details: [],
        level: level,
        scoreValue: total
      });
    }
  });

  // ==================================================================== SOFA

  function sofaRespiratoryScore(pao2, fio2, support) {
    var ratio = pao2 / (fio2 / 100.0);
    if (ratio < 100) return support ? 4 : 2;
    if (ratio < 200) return support ? 3 : 2;
    if (ratio < 300) return 2;
    if (ratio < 400) return 1;
    return 0;
  }

  function sofaNeurologicalScore(gcs) {
    if (gcs < 6) return 4;
    if (gcs < 10) return 3;
    if (gcs < 13) return 2;
    if (gcs < 15) return 1;
    return 0;
  }

  function sofaLiverScore(biliMgDl) {
    if (biliMgDl >= 12.0) return 4;
    if (biliMgDl >= 6.0) return 3;
    if (biliMgDl >= 2.0) return 2;
    if (biliMgDl >= 1.2) return 1;
    return 0;
  }

  function sofaCoagulationScore(platelets) {
    if (platelets < 20) return 4;
    if (platelets < 50) return 3;
    if (platelets < 100) return 2;
    if (platelets < 150) return 1;
    return 0;
  }

  function sofaRenalScore(crMgDl, urineMlPerDay) {
    var score;
    if (crMgDl >= 5.0) score = 4;
    else if (crMgDl >= 3.5) score = 3;
    else if (crMgDl >= 2.0) score = 2;
    else if (crMgDl >= 1.2) score = 1;
    else score = 0;

    if (finite(urineMlPerDay) && urineMlPerDay >= 0) {
      if (urineMlPerDay < 200) score = Math.max(score, 4);
      else if (urineMlPerDay < 500) score = Math.max(score, 3);
    }
    return score;
  }

  function sofaComaStatus(gcs) {
    if (gcs === 15) return tr('Ясное сознание');
    if (gcs >= 13) return tr('Оглушение');
    if (gcs >= 9) return tr('Сопор');
    if (gcs >= 4) return tr('Кома');
    return tr('Глубокая кома');
  }

  function sofaRespDescription(score) {
    switch (score) {
      case 4: return tr('Тяжелая гипоксия (PaO2/FiO2 < 100)');
      case 3: return tr('Умеренная гипоксия (PaO2/FiO2 < 200)');
      case 2: return tr('Легкая гипоксия (PaO2/FiO2 < 300)');
      case 1: return tr('Начальные изменения (PaO2/FiO2 < 400)');
      default: return tr('Норма (PaO2/FiO2 ≥ 400)');
    }
  }

  function sofaNeuroDescription(score) {
    switch (score) {
      case 4: return tr('Глубокая кома (ШКГ < 6)');
      case 3: return tr('Кома (ШКГ 6-9)');
      case 2: return tr('Сопор (ШКГ 10-12)');
      case 1: return tr('Оглушение (ШКГ 13-14)');
      default: return tr('Ясное сознание (ШКГ 15)');
    }
  }

  function sofaCardioDescription(score) {
    switch (score) {
      case 4: return tr('Высокие дозы вазопрессоров');
      case 3: return tr('Умеренные дозы вазопрессоров');
      case 2: return tr('Низкие дозы вазопрессоров');
      case 1: return tr('Гипотензия (АДср <70 mmHg)');
      default: return tr('Норма (АДср ≥70 mmHg)');
    }
  }

  function sofaLiverDescription(score) {
    switch (score) {
      case 4: return tr('Тяжелая недостаточность (≥12 мг/дл / ≥206 мкмоль/л)');
      case 3: return tr('Выраженная дисфункция (6-11.9 мг/дл / 103-205 мкмоль/л)');
      case 2: return tr('Умеренная дисфункция (2-5.9 мг/дл / 35-102 мкмоль/л)');
      case 1: return tr('Начальные изменения (1.2-1.9 мг/дл / 21-34 мкмоль/л)');
      default: return tr('Норма (<1.2 мг/дл / ≤20 мкмоль/л)');
    }
  }

  function sofaCoagDescription(score) {
    switch (score) {
      case 4: return tr('Тяжелая тромбоцитопения (<20)');
      case 3: return tr('Выраженная тромбоцитопения (20-49)');
      case 2: return tr('Умеренная тромбоцитопения (50-99)');
      case 1: return tr('Легкая тромбоцитопения (100-149)');
      default: return tr('Норма (≥150)');
    }
  }

  function sofaRenalDescription(score) {
    switch (score) {
      case 4: return tr('Тяжелая недостаточность (креатинин ≥5 мг/дл / ≥442 мкмоль/л или диурез <200 мл/сут)');
      case 3: return tr('Выраженная дисфункция (креатинин 3.5-4.9 мг/дл / 310-441 мкмоль/л или диурез <500 мл/сут)');
      case 2: return tr('Умеренная дисфункция (2-3.4 мг/дл / 177-309 мкмоль/л)');
      case 1: return tr('Начальные изменения (1.2-1.9 мг/дл / 107-176 мкмоль/л)');
      default: return tr('Норма (креатинин <1.2 мг/дл / ≤106 мкмоль/л, диурез ≥500 мл/сут)');
    }
  }

  // Spinner index (without placeholder) -> points.
  var SOFA_CARDIO_POINTS = [0, 1, 2, 3, 4];

  S.addManualScale({
    tag: 'sofa',
    calculateLabel: S.r('ui_calculate_sofa'),
    source: 'Vincent J.-L. et al. The SOFA score. Intensive Care Med. 1996;22(7):707–710.',
    fields: [
      {type: 'number', id: 'pao2', label: tr('PaO2'), required: true, optional: false,
        units: S.unitSet('pao2'), unit: baseUnit('pao2'), unitPrefKey: 'UNIT_PAO2', decimals: 1},
      {type: 'number', id: 'fio2', label: tr('FiO2, %'), placeholder: '21 - 100',
        min: 21, max: 100, required: true, optional: false, decimals: 1},
      {type: 'check', id: 'respSupport', label: S.r('sofa_respiratory_support')},
      {type: 'number', id: 'platelets', label: S.r('ui_platelets_10_l'), placeholder: '0 - 1000',
        min: 0, decimals: 1, required: true, optional: false},
      {type: 'number', id: 'bilirubin', label: S.r('ui_bilirubin'),
        units: S.unitSet('bilirubin'), unit: baseUnit('bilirubin'),
        unitPrefKey: 'UNIT_BILIRUBIN', min: 0, decimals: 2, required: true, optional: false},
      {type: 'number', id: 'creatinine', label: S.r('ui_creatinine_2'),
        units: S.unitSet('creatinine'), unit: baseUnit('creatinine'),
        unitPrefKey: 'UNIT_CREATININE', min: 0, decimals: 2, required: true, optional: false},
      {type: 'number', id: 'urine', label: S.r('sofa_urine_label'),
        placeholder: S.r('sofa_urine_hint'), decimals: 0, optional: true},

      {type: 'section', label: S.r('ui_glasgow_coma_scale_3')},
      gcsField('eye', S.r('ui_eye_opening'), 'spinner_eye_items'),
      gcsField('motor', S.r('ui_motor_response'), 'spinner_motor_items'),
      gcsField('verbal', S.r('ui_verbal_responses'), 'spinner_verbal_items'),

      {type: 'choice', id: 'cardio', label: S.r('ui_cardiovascular_system'), style: 'select',
        required: true, placeholder: placeholderOf('spinner_gipot_items'),
        options: items('spinner_gipot_items', true)}
    ],
    compute: function (v) {
      var gcs = gcsSum(v, tr('Пожалуйста, выберите все значения ШКГ'));
      var pao2 = v.num('pao2');
      var fio2 = v.num('fio2');
      if (!finite(pao2) || pao2 <= 0 || !finite(fio2) || fio2 <= 0) {
        throw new Error(tr('Пожалуйста, введите PaO₂ и FiO₂'));
      }
      if (fio2 < 21 || fio2 > 100) {
        throw new Error(S.r('scale_field_out_of_range', 'FiO₂', '21', '100'));
      }

      // Неизвестные показатели не считаются нормой (0 баллов).
      var cardioIdx = requiredChoice(v, 'cardio', SOFA_CARDIO_POINTS.length,
        S.r('scale_choice_required', S.r('ui_cardiovascular_system')));
      var plt = v.num('platelets');
      if (!finite(plt) || plt < 0) {
        throw new Error(S.r('scale_field_required', S.r('ui_platelets_10_l')));
      }
      var bili = v.num('bilirubin');
      if (!finite(bili) || bili < 0) {
        throw new Error(S.r('scale_field_required', S.r('ui_bilirubin')));
      }
      var cr = v.num('creatinine');
      if (!finite(cr) || cr < 0) {
        throw new Error(S.r('scale_field_required', S.r('ui_creatinine_2')));
      }

      var respScore = sofaRespiratoryScore(pao2, fio2, v.checked('respSupport'));
      var neuroScore = sofaNeurologicalScore(gcs);

      var cardioScore = SOFA_CARDIO_POINTS[cardioIdx];
      var liverScore = sofaLiverScore(bili / 17.1);
      var coagScore = sofaCoagulationScore(plt);

      // Отрицательный диурез игнорируется; явный 0 — реальная анурия (4 балла).
      var urineRaw = v.num('urine');
      var urine = finite(urineRaw) && urineRaw >= 0 ? urineRaw : NaN;
      var renalScore = sofaRenalScore(cr / 88.4, urine);

      var total = respScore + neuroScore + cardioScore + liverScore + coagScore + renalScore;

      var riskText;
      var level;
      if (total <= 6) {
        riskText = tr('✅ НИЗКИЙ РИСК (<10%)'); level = NONE;
      } else if (total <= 9) {
        riskText = tr('⚠️ УМЕРЕННЫЙ РИСК (15-20%)'); level = WARN;
      } else if (total <= 12) {
        riskText = tr('⚠️ ВЫСОКИЙ РИСК (40-50%)'); level = DANGER;
      } else if (total <= 14) {
        riskText = tr('⚠️ ОЧЕНЬ ВЫСОКИЙ РИСК (50-60%)'); level = DANGER;
      } else {
        riskText = tr('⚠️ КРАЙНЕ ВЫСОКИЙ РИСК (>80%)'); level = DANGER;
      }

      var details = [
        tr('Состояние сознания: ') + sofaComaStatus(gcs) + ' (GCS: ' + gcs + ')',
        tr('• Дыхание: ') + sofaRespDescription(respScore),
        tr('• Нервная система: ') + sofaNeuroDescription(neuroScore),
        tr('• Сердечно-сосудистая: ') + sofaCardioDescription(cardioScore),
        tr('• Печень: ') + sofaLiverDescription(liverScore),
        tr('• Коагуляция: ') + sofaCoagDescription(coagScore),
        tr('• Почки: ') + sofaRenalDescription(renalScore)
      ];

      return S.outcome({
        score: tr('Общий балл SOFA: ') + total,
        interpretation: riskText,
        recommendation: '',
        details: details,
        level: level,
        scoreValue: total
      });
    }
  });

  // ==================================================================== MODS

  function modsRespiratoryScore(pao2, fio2) {
    var ratio = pao2 / (fio2 / 100.0);
    if (ratio > 300) return 0;
    if (ratio > 225) return 1;
    if (ratio > 150) return 2;
    if (ratio > 75) return 3;
    return 4;
  }

  function modsNeurologicScore(gcs) {
    if (gcs >= 15) return 0;
    if (gcs >= 13) return 1;
    if (gcs >= 10) return 2;
    if (gcs >= 7) return 3;
    return 4;
  }

  var MODS_CARDIO_POINTS = [0, 1, 2, 3, 4];
  var MODS_RENAL_POINTS = [4, 3, 2, 1, 0];
  var MODS_HEPATIC_POINTS = [4, 3, 2, 1, 0];
  var MODS_HEMATOLOGIC_POINTS = [4, 3, 2, 1, 0];

  S.addManualScale({
    tag: 'mods',
    calculateLabel: S.r('ui_calculate_mods'),
    source: 'Marshall J.C. et al. Multiple organ dysfunction score. Crit Care Med. 1995;23(10):1638–1652.',
    fields: [
      {type: 'choice', id: 'cardio', label: S.r('ui_n_1_haemodynamics_par_hr_cvp_map'),
        required: true, style: 'select',
        placeholder: placeholderOf('mods_cardiovascular_items'),
        options: items('mods_cardiovascular_items', true)},

      {type: 'section', label: S.r('ui_n_2_respiratory_system')},
      {type: 'number', id: 'pao2', label: S.r('ui_pao2_mmhg'), placeholder: S.r('ui_mmhg_3'),
        required: true, optional: false, decimals: 1},
      {type: 'number', id: 'fio2', label: tr('FiO2 (%):'), placeholder: '21-100',
        min: 21, max: 100, required: true, optional: false, decimals: 1},

      {type: 'choice', id: 'renal', label: S.r('ui_n_3_kidneys'), required: true, style: 'select',
        placeholder: placeholderOf('mods_renal_items'), options: items('mods_renal_items', true)},
      {type: 'choice', id: 'hepatic', label: S.r('ui_n_4_liver'), required: true, style: 'select',
        placeholder: placeholderOf('mods_hepatic_items'), options: items('mods_hepatic_items', true)},
      {type: 'choice', id: 'hematologic', label: S.r('ui_n_5_haematopoietic_system'),
        required: true, style: 'select',
        placeholder: placeholderOf('mods_hematologic_items'),
        options: items('mods_hematologic_items', true)},

      {type: 'section', label: S.r('ui_n_6_nervous_system')},
      {type: 'section', label: S.r('ui_glasgow_coma_scale_gcs')},
      gcsField('eye', S.r('ui_eye_opening'), 'spinner_eye_items'),
      gcsField('motor', S.r('ui_motor_response'), 'spinner_motor_items'),
      gcsField('verbal', S.r('ui_verbal_response'), 'spinner_verbal_items')
    ],
    compute: function (v) {
      var organError = tr('Пожалуйста, выберите все значения для систем');
      var cvIdx = requiredChoice(v, 'cardio', MODS_CARDIO_POINTS.length, organError);
      var renalIdx = requiredChoice(v, 'renal', MODS_RENAL_POINTS.length, organError);
      var hepaticIdx = requiredChoice(v, 'hepatic', MODS_HEPATIC_POINTS.length, organError);
      var hematIdx = requiredChoice(v, 'hematologic', MODS_HEMATOLOGIC_POINTS.length, organError);

      var gcs = gcsSum(v, tr('Пожалуйста, выберите все значения ШКГ'));

      var pao2 = v.num('pao2');
      var fio2 = v.num('fio2');
      if (!finite(pao2) || pao2 <= 0 || !finite(fio2) || fio2 <= 0) {
        throw new Error(tr('Пожалуйста, введите PaO2 и FiO2'));
      }
      if (fio2 < 21 || fio2 > 100) {
        throw new Error(S.r('scale_field_out_of_range', 'FiO₂', '21', '100'));
      }

      var cardioScore = MODS_CARDIO_POINTS[cvIdx];
      var respScore = modsRespiratoryScore(pao2, fio2);
      var renalScore = MODS_RENAL_POINTS[renalIdx];
      var hepaticScore = MODS_HEPATIC_POINTS[hepaticIdx];
      var hematScore = MODS_HEMATOLOGIC_POINTS[hematIdx];
      var neuroScore = modsNeurologicScore(gcs);

      var total = cardioScore + respScore + renalScore + hepaticScore + hematScore + neuroScore;

      var riskText;
      var level;
      if (total <= 8) {
        riskText = tr('✅ НИЗКИЙ РИСК (0-5%)'); level = NONE;
      } else if (total <= 12) {
        riskText = tr('⚠️ УМЕРЕННЫЙ РИСК (≈25%)'); level = WARN;
      } else if (total <= 16) {
        riskText = tr('⚠️ ПОВЫШЕННЫЙ РИСК (≈50%)'); level = DANGER;
      } else if (total <= 20) {
        riskText = tr('⚠️ ВЫСОКИЙ РИСК (≈75%)'); level = DANGER;
      } else {
        riskText = tr('⚠️ КРАЙНЕ ВЫСОКИЙ РИСК ЛЕТАЛЬНОСТИ (≈100%)'); level = DANGER;
      }

      var details = [
        tr('• Гемодинамика: ') + points(cardioScore),
        tr('• Дыхательная: ') + points(respScore),
        tr('• Почки: ') + points(renalScore),
        tr('• Печень: ') + points(hepaticScore),
        tr('• Кроветворная: ') + points(hematScore),
        tr('• Нервная: ') + points(neuroScore) + ' (' + tr('ШКГ') + ': ' + gcs + ')'
      ];

      return S.outcome({
        score: tr('Общий балл MODS: ') + total,
        interpretation: riskText,
        recommendation: '',
        details: details,
        level: level,
        scoreValue: total
      });
    }
  });

  // ================================================================ SMART-COP

  S.addManualScale({
    tag: 'smartcop',
    calculateLabel: S.r('smartcop_calculate'),
    source: sourceCitation('smartcop_source'),
    intro: S.r('smartcop_intro'),
    fields: [
      {type: 'section', label: S.r('smartcop_section_demographics')},
      {type: 'number', id: 'age', label: S.r('smartcop_age_label'),
        placeholder: S.r('smartcop_age_hint'), min: 0, max: 120, decimals: 0,
        required: true, optional: false},
      {type: 'number', id: 'rr', label: S.r('smartcop_rr_label'),
        placeholder: S.r('smartcop_rr_hint'), min: 0, decimals: 0, required: true, optional: false},

      {type: 'section', label: S.r('smartcop_section_oxygenation')},
      {type: 'info', text: S.r('smartcop_oxygenation_note'), tone: 'info'},
      {type: 'number', id: 'pao2', label: S.r('smartcop_pao2_label'),
        placeholder: S.r('smartcop_pao2_hint'), decimals: 1, optional: true},
      {type: 'number', id: 'spo2', label: S.r('smartcop_spo2_label'),
        placeholder: S.r('smartcop_spo2_hint'), max: 100, decimals: 1, optional: true},
      {type: 'number', id: 'pf', label: S.r('smartcop_pf_label'),
        placeholder: S.r('smartcop_pf_hint'), decimals: 1, optional: true},

      {type: 'section', label: S.r('smartcop_section_criteria')},
      {type: 'check', id: 'sbp', label: S.r('smartcop_cb_sbp')},
      {type: 'check', id: 'multilobar', label: S.r('smartcop_cb_multilobar')},
      {type: 'check', id: 'albumin', label: S.r('smartcop_cb_albumin')},
      {type: 'check', id: 'hr', label: S.r('smartcop_cb_hr')},
      {type: 'check', id: 'confusion', label: S.r('smartcop_cb_confusion')},
      {type: 'check', id: 'ph', label: S.r('smartcop_cb_ph')}
    ],
    compute: function (v) {
      var age = v.num('age');
      var rr = v.num('rr');
      // parseIntOrMinusOne(): blank, signed, fractional or non-numeric -> "enter age and RR".
      if (!isInt(age) || age < 0 || !isInt(rr) || rr < 0) {
        throw new Error(S.r('smartcop_error_required'));
      }
      if (age > 120) {
        throw new Error(S.r('smartcop_error_age'));
      }

      // parseNullableDouble(): only finite positive values count, everything else is unknown.
      var pao2 = positiveOrNull(v.num('pao2'));
      var spo2 = positiveOrNull(v.num('spo2'));
      var pf = positiveOrNull(v.num('pf'));
      if (spo2 !== null && spo2 > 100.0) {
        throw new Error(S.r('news2_error_spo2'));
      }

      var total = 0;
      if (v.checked('sbp')) total += 2;
      if (v.checked('multilobar')) total += 1;
      if (v.checked('albumin')) total += 1;

      // Respiratory rate threshold depends on age (<= 50 vs > 50).
      if (age <= 50 ? rr >= 25 : rr >= 30) total += 1;

      if (v.checked('hr')) total += 1;
      if (v.checked('confusion')) total += 1;

      // Oxygenation: ANY of the age-specific criteria adds 2 points.
      var younger = age <= 50;
      var pao2Threshold = younger ? 70.0 : 60.0;
      var spo2Threshold = younger ? 93.0 : 90.0;
      var ratioThreshold = younger ? 333.0 : 250.0;
      if ((pao2 !== null && pao2 < pao2Threshold) ||
          (spo2 !== null && spo2 <= spo2Threshold) ||
          (pf !== null && pf < ratioThreshold)) {
        total += 2;
      }

      if (v.checked('ph')) total += 2;

      var riskLabel, recommendation, level;
      if (total <= 2) {
        riskLabel = S.r('smartcop_risk_low');
        recommendation = S.r('smartcop_rec_low');
        level = NONE;
      } else if (total <= 4) {
        riskLabel = S.r('smartcop_risk_moderate');
        recommendation = S.r('smartcop_rec_moderate');
        level = WARN;
      } else if (total <= 6) {
        riskLabel = S.r('smartcop_risk_high');
        recommendation = S.r('smartcop_rec_high');
        level = DANGER;
      } else {
        riskLabel = S.r('smartcop_risk_very_high');
        recommendation = S.r('smartcop_rec_very_high');
        level = DANGER;
      }

      return S.outcome({
        score: S.r('smartcop_total_format', total, 11),
        interpretation: S.r('smartcop_risk_format', riskLabel),
        recommendation: recommendation,
        details: [],
        level: level,
        scoreValue: total
      });
    }
  });

  // ================================================================ PORT (PSI)

  // Checkbox order mirrors MainActivityPort.
  var PORT_RISK_FIELDS = [
    'nursingHome', 'neoplasm', 'liver', 'heartFailure', 'cerebrovascular', 'renal',
    'alteredMental', 'rr30', 'sbp90', 'temperature', 'pulse125',
    'ph', 'bun', 'sodium', 'glucose', 'hct', 'hypoxia', 'effusion'
  ];

  var PORT_POINTS = {
    nursingHome: 10, neoplasm: 30, liver: 20, heartFailure: 10, cerebrovascular: 10,
    renal: 10, alteredMental: 20, rr30: 20, sbp90: 20, temperature: 15, pulse125: 10,
    ph: 30, bun: 20, sodium: 20, glucose: 10, hct: 10, hypoxia: 10, effusion: 10
  };
  // Only comorbidity and examination (step 1) exclude class I. Nursing home
  // and laboratory findings are step 2 points only.
  var PORT_CLASS_I_EXCLUSIONS = PORT_RISK_FIELDS.slice(1, 11);

  S.addManualScale({
    tag: 'port',
    calculateLabel: S.r('port_calculate'),
    source: sourceCitation('port_source'),
    intro: S.r('port_intro'),
    fields: [
      {type: 'section', label: S.r('port_section_demographics')},
      {type: 'choice', id: 'sex', label: S.r('port_sex_label'), style: 'radio',
        options: [S.r('port_male'), S.r('port_female')]},
      {type: 'number', id: 'age', label: S.r('port_age_label'),
        placeholder: S.r('port_age_hint'), min: 0, max: 120, decimals: 0,
        required: true, optional: false},
      {type: 'check', id: 'nursingHome', label: S.r('port_cb_nursing_home')},

      {type: 'section', label: S.r('port_section_comorbidities')},
      {type: 'check', id: 'neoplasm', label: S.r('port_cb_neoplasm')},
      {type: 'check', id: 'liver', label: S.r('port_cb_liver')},
      {type: 'check', id: 'heartFailure', label: S.r('port_cb_heart_failure')},
      {type: 'check', id: 'cerebrovascular', label: S.r('port_cb_cerebrovascular')},
      {type: 'check', id: 'renal', label: S.r('port_cb_renal')},

      {type: 'section', label: S.r('port_section_exam')},
      {type: 'check', id: 'alteredMental', label: S.r('port_cb_altered_mental')},
      {type: 'check', id: 'rr30', label: S.r('port_cb_rr30')},
      {type: 'check', id: 'sbp90', label: S.r('port_cb_sbp90')},
      {type: 'check', id: 'temperature', label: S.r('port_cb_temperature')},
      {type: 'check', id: 'pulse125', label: S.r('port_cb_pulse125')},

      {type: 'section', label: S.r('port_section_labs')},
      {type: 'check', id: 'ph', label: S.r('port_cb_ph')},
      {type: 'check', id: 'bun', label: S.r('port_cb_bun')},
      {type: 'check', id: 'sodium', label: S.r('port_cb_sodium')},
      {type: 'check', id: 'glucose', label: S.r('port_cb_glucose')},
      {type: 'check', id: 'hct', label: S.r('port_cb_hct')},
      {type: 'check', id: 'hypoxia', label: S.r('port_cb_hypoxia')},
      {type: 'check', id: 'effusion', label: S.r('port_cb_effusion')}
    ],
    compute: function (v) {
      var age = v.num('age');
      if (!isInt(age) || age < 0) throw new Error(S.r('port_error_age_required'));
      if (age > 120) throw new Error(S.r('port_error_age_range'));

      var female = v.choice('sex') === 1;
      var total = age - (female ? 10 : 0);

      var anyClassIExclusion = false;
      for (var i = 0; i < PORT_RISK_FIELDS.length; i++) {
        var id = PORT_RISK_FIELDS[i];
        if (v.checked(id)) {
          total += PORT_POINTS[id];
          if (PORT_CLASS_I_EXCLUSIONS.indexOf(id) >= 0) anyClassIExclusion = true;
        }
      }

      // Class I requires age <= 50 and no step 1 exclusion; labs do not block it.
      var classICriteriaMet = age <= 50 && !anyClassIExclusion;
      var riskClass;
      if (classICriteriaMet) riskClass = 1;
      else if (total > 130) riskClass = 5;
      else if (total > 90) riskClass = 4;
      else if (total > 70) riskClass = 3;
      else riskClass = 2;

      var labelKey, recKey, level;
      switch (riskClass) {
        case 1:
          labelKey = 'port_class_1'; recKey = 'port_rec_1'; level = NONE; break;
        case 2:
          labelKey = 'port_class_2'; recKey = 'port_rec_2'; level = INFO; break;
        case 3:
          labelKey = 'port_class_3'; recKey = 'port_rec_3'; level = WARN; break;
        case 4:
          labelKey = 'port_class_4'; recKey = 'port_rec_4'; level = DANGER; break;
        default:
          labelKey = 'port_class_5'; recKey = 'port_rec_5'; level = DANGER;
      }

      return S.outcome({
        score: S.r('port_total_format', total),
        interpretation: S.r('port_class_format', S.r(labelKey)),
        recommendation: S.r(recKey),
        details: [],
        level: level,
        scoreValue: total
      });
    }
  });
})();
