/* Data-driven scales D: anaesthesia, dose and trauma evaluators.
 * Ported from Android AnesthesiaScales.java, DoseScales.java and TraumaScales.java. */
(function () {
  'use strict';
  var S = window.Shkala;
  var tr = S.tr;

  /** (int) Math.round(...) — Java rounds NaN to 0. */
  function roundInt(value) {
    var n = Math.round(value);
    return isNaN(n) ? 0 : n;
  }

  /** SkfCalculator.cockcroftGault: creatinine in µmol/L, weight in kg. */
  function cockcroftGault(creatinineMkmol, age, weightKg, male) {
    var sexFactor = male ? 1.0 : 0.85;
    return ((140 - age) * weightKg) / (0.814 * creatinineMkmol) * sexFactor;
  }

  /** SkfCalculator.ckdEpi2021: creatinine in mg/dL, age in years. */
  function ckdEpi2021(creatinineMgDl, age, male) {
    var kappa = male ? 0.9 : 0.7;
    var alpha = male ? -0.302 : -0.241;
    var sexFactor = male ? 1.0 : 1.012;
    var min = Math.min(creatinineMgDl / kappa, 1.0);
    var max = Math.max(creatinineMgDl / kappa, 1.0);
    return 142.0 * Math.pow(min, alpha) * Math.pow(max, -1.200)
      * Math.pow(0.9938, age) * sexFactor;
  }

  // ------------------------------------------------------------------
  // AnesthesiaScales
  // ------------------------------------------------------------------

  S.addEvaluator('mnoar', function (v, sum) {
    var score = sum / 2.0;
    var degree;
    var band;
    var recommendation;
    var level;
    if (sum <= 3) {
      degree = tr('I степень (незначительная)');
      band = tr('1,5 балла');
      recommendation = tr('Обычное наблюдение в операционной и послеоперационной палате.');
      level = S.LEVEL_NONE;
    } else if (sum <= 6) {
      degree = tr('II степень (умеренная)');
      band = tr('2–3 балла');
      recommendation = tr('Стандартное анестезиологическое пособие; контроль гемодинамики и дыхания в обычном режиме.');
      level = S.LEVEL_INFO;
    } else if (sum <= 10) {
      degree = tr('III степень (значительная)');
      band = tr('3,5–5 балла');
      recommendation = tr('Обсудить план анестезии и послеоперационного наблюдения; рассмотреть наблюдение в палате интенсивной терапии.');
      level = S.LEVEL_WARN;
    } else if (sum <= 16) {
      degree = tr('IV степень (высокая)');
      band = tr('5,5–8 баллов');
      recommendation = tr('Рассмотреть послеоперационное наблюдение в ОРИТ, подготовку кровезамещения и мониторинг по расширенному протоколу.');
      level = S.LEVEL_DANGER;
    } else {
      degree = tr('V степень (крайне высокая)');
      band = tr('8,5–12 баллов');
      recommendation = tr('Обсудить с хирургами и с пациентом (или его представителями) объём вмешательства; планировать интенсивную терапию до, во время и после операции.');
      level = S.LEVEL_DANGER;
    }
    var details = [tr('Степень риска МНОАР — по сумме баллов: I — 1,5; II — 2–3; III — 3,5–5; IV — 5,5–8; V — 8,5–12.')];
    if (v.checked('emergency')) {
      details.push(tr('Экстренная операция: к сумме добавлен 1 балл по классификации.'));
    }
    details.push(tr('Баллы в расчёте удвоены, чтобы не терять половину.'));
    return S.outcome({
      score: S.printf('МНОАР: %.1f балла', score),
      interpretation: degree + ' (' + band + ')',
      recommendation: recommendation,
      details: details,
      level: level
    });
  });

  S.addEvaluator('asa', function (v) {
    var index = v.choice('class', 6);
    var roman = ['I', 'II', 'III', 'IV', 'V', 'VI'][index];
    var emergency = v.checked('emergency');
    var interpretation;
    var recommendation;
    var level;
    switch (index) {
      case 0:
        interpretation = tr('Периоперационная летальность — около 0,1%');
        recommendation = tr('Обычное анестезиологическое пособие.');
        level = S.LEVEL_NONE;
        break;
      case 1:
        interpretation = tr('Периоперационная летальность — около 0,5%');
        recommendation = tr('Учесть профиль сопутствующего заболевания при выборе метода анестезии.');
        level = S.LEVEL_NONE;
        break;
      case 2:
        interpretation = tr('Периоперационная летальность — около 2%');
        recommendation = tr('Оценить компенсацию основного заболевания; рассмотреть наблюдение в палате интенсивной терапии.');
        level = S.LEVEL_WARN;
        break;
      case 3:
        interpretation = tr('Периоперационная летальность — около 8%');
        recommendation = tr('Планировать наблюдение в ОРИТ, расширенный мониторинг и обсуждение объёма вмешательства.');
        level = S.LEVEL_DANGER;
        break;
      case 4:
        interpretation = tr('Периоперационная летальность — 25–50%');
        recommendation = tr('Обсудить целесообразность и объём операции с хирургами, пациентом и его представителями.');
        level = S.LEVEL_DANGER;
        break;
      default:
        interpretation = tr('Смерть мозга; анестезия возможна только в рамках забора органов');
        recommendation = tr('Решение принимается по протоколу забора органов и согласованию с трансплантационной службой.');
        level = S.LEVEL_DANGER;
        break;
    }
    var headline = 'ASA: ' + roman + (emergency ? ' E' : '');
    var details = [];
    if (emergency) {
      details.push(tr('Буква E у класса ASA означает экстренную операцию: класс при этом не меняется, но риск выше.'));
    }
    return S.outcome({
      score: headline,
      interpretation: interpretation,
      recommendation: recommendation,
      details: details,
      level: level
    });
  });

  S.addEvaluator('apfel', function (v, sum) {
    var interpretation;
    var recommendation;
    var level;
    if (sum === 0) {
      interpretation = tr('Низкий риск ПОТР — около 10%');
      recommendation = tr('Профилактика обычно не требуется; при дополнительных факторах риска — рассмотреть.');
      level = S.LEVEL_NONE;
    } else if (sum === 1) {
      interpretation = tr('Умеренный риск ПОТР — около 20%');
      recommendation = tr('Рассмотреть профилактику ПОТР с учётом дополнительных факторов риска.');
      level = S.LEVEL_INFO;
    } else if (sum === 2) {
      interpretation = tr('Высокий риск ПОТР — около 40%');
      recommendation = tr('Рассмотреть профилактику ПОТР; предпочтительна комбинация антиэметиков разных классов.');
      level = S.LEVEL_WARN;
    } else {
      interpretation = tr('Очень высокий риск ПОТР — 60–80%');
      recommendation = tr('Рассмотреть мультимодальную профилактику ПОТР, минимизацию опиоидов и выбор антиэметиков по протоколу.');
      level = S.LEVEL_DANGER;
    }
    return S.outcome({
      score: tr('Сумма баллов: ') + sum,
      interpretation: interpretation,
      recommendation: recommendation,
      details: [
        tr('Риск ПОТР: 0 баллов — около 10%, 1 — около 20%, 2 — около 40%, 3–4 — 60–80%.'),
        tr('Профилактика: антагонисты 5-HT₃, дексаметазон, дроперидол — по протоколу.')
      ],
      level: level,
      scoreValue: sum
    });
  });

  S.addEvaluator('aldrete', function (v, sum) {
    var details = [tr('10 баллов — полное восстановление; 9 и более — порог перевода из палаты пробуждения.')];
    if (sum >= 9) {
      return S.outcome({
        score: tr('Сумма баллов: ') + sum,
        interpretation: tr('Возможен перевод из палаты пробуждения'),
        recommendation: tr('Перевод — по протоколу отделения; убедиться в стабильности дыхания и кровообращения.'),
        details: details,
        level: S.LEVEL_NONE,
        scoreValue: sum
      });
    }
    return S.outcome({
      score: tr('Сумма баллов: ') + sum,
      interpretation: tr('Продолжить наблюдение и коррекцию нарушений'),
      recommendation: tr('Устранить гипоксемию, боль, остаточную седацию и другие обратимые причины; повторить оценку.'),
      details: details,
      level: S.LEVEL_WARN,
      scoreValue: sum
    });
  });

  // ------------------------------------------------------------------
  // DoseScales
  // ------------------------------------------------------------------

  S.addEvaluator('egfrdose', function (v) {
    var male = v.choice('sex') === 0;
    var age = Math.trunc(v.num('age'));
    var weight = v.num('weight');
    var creatinine = v.num('creatinine');

    var clearance = cockcroftGault(creatinine, age, weight, male);
    var creatinineMgDl = creatinine / 88.4;
    var egfr = ckdEpi2021(creatinineMgDl, age, male);

    var interpretation;
    var recommendation;
    var level;
    if (clearance >= 60) {
      interpretation = tr('Функция почек сохранена');
      recommendation = tr('Коррекция доз большинства препаратов не требуется; проверять клиренс в динамике.');
      level = S.LEVEL_NONE;
    } else if (clearance >= 30) {
      interpretation = tr('Умеренное снижение (30–59 мл/мин)');
      recommendation = tr('Проверить дозы препаратов с почечной элиминацией (антибиотики, низкомолекулярные гепарины, противовирусные, метформин).');
      level = S.LEVEL_INFO;
    } else if (clearance >= 15) {
      interpretation = tr('Выраженное снижение (15–29 мл/мин)');
      recommendation = tr('Существенная коррекция доз и интервалов; избегать нефротоксичных препаратов, контролировать концентрации при возможности.');
      level = S.LEVEL_WARN;
    } else {
      interpretation = tr('Тяжёлое снижение (< 15 мл/мин)');
      recommendation = tr('Дозы — по инструкции для тяжёлой почечной недостаточности; обсудить заместительную почечную терапию и влияние диализа на элиминацию.');
      level = S.LEVEL_DANGER;
    }

    return S.outcome({
      score: S.printf('Клиренс: %.0f мл/мин', clearance),
      interpretation: interpretation,
      recommendation: recommendation,
      details: [
        S.printf('Кокрофт–Голт: %.1f мл/мин; CKD-EPI 2021: %.1f мл/мин/1,73 м²', clearance, egfr),
        tr('Для коррекции доз обычно используют Кокрофт–Голт (в нём есть масса тела); при ожирении выбирают корректирующую массу.'),
        tr('Креатинин у пациента с низкой мышечной массой занижен — клиренс может быть переоценён.')
      ],
      level: level
    });
  });

  S.addEvaluator('opioid', function (v) {
    var factors = [1.0, 3.0, 1.5, 0.1];
    var options = [
      tr('морфин внутрь (мг)'),
      tr('морфин в/в (мг)'),
      tr('оксикодон внутрь (мг)'),
      tr('трамадол внутрь (мг)')
    ];
    var from = v.choice('from', factors.length);
    var to = v.choice('to', factors.length);
    var dose = v.num('dose');
    var morphineEquivalent = dose * factors[from];
    var converted = morphineEquivalent / factors[to];

    var level = S.LEVEL_INFO;
    var recommendation = tr('Стартовая доза — 50–75% от расчётной из-за неполной перекрёстной толерантности; титровать по боли и побочным эффектам.');
    if (from === to) {
      level = S.LEVEL_NONE;
      recommendation = tr('Пересчёт не требуется: выбран один и тот же препарат и путь введения.');
    }

    return S.outcome({
      score: S.printf('≈ %.1f %s/сут', converted, options[to].replace(tr(' (мг)'), '')),
      interpretation: S.printf('Эквивалент морфина внутрь: %.1f мг', morphineEquivalent),
      recommendation: recommendation,
      details: [
        tr('Соотношения ориентировочные: у пациента с почечной недостаточностью, пожилого, при нейропатической боли они отличаются.'),
        tr('При переводе на другой опиоид обязательно предусмотреть препарат «по требованию» и контроль дыхания.')
      ],
      level: level
    });
  });

  // ------------------------------------------------------------------
  // TraumaScales
  // ------------------------------------------------------------------

  S.addEvaluator('iss', function (v) {
    var ais = [
      roundInt(v.num('head')),
      roundInt(v.num('face')),
      roundInt(v.num('chest')),
      roundInt(v.num('abdomen')),
      roundInt(v.num('extremities')),
      roundInt(v.num('external'))
    ];
    var maxAis = 0;
    var iss = 0;
    var i;
    for (i = 0; i < ais.length; i++) {
      maxAis = Math.max(maxAis, ais[i]);
    }
    if (maxAis === 6) {
      iss = 75;
    } else {
      var first = 0;
      var second = 0;
      var third = 0;
      for (i = 0; i < ais.length; i++) {
        var value = ais[i];
        if (value >= first) {
          third = second;
          second = first;
          first = value;
        } else if (value >= second) {
          third = second;
          second = value;
        } else if (value > third) {
          third = value;
        }
      }
      iss = first * first + second * second + third * third;
    }

    var interpretation;
    var recommendation;
    var level;
    if (iss >= 75) {
      interpretation = tr('Крайне тяжёлая травма (AIS 6)');
      recommendation = tr('Обсудить прогноз; решение о полноте помощи принимается совместно с реаниматологом и хирургом.');
      level = S.LEVEL_DANGER;
    } else if (iss >= 25) {
      interpretation = tr('Крайне тяжёлая травма');
      recommendation = tr('Травма-центр, массивная трансфузия по показаниям, контроль по принципам damage control.');
      level = S.LEVEL_DANGER;
    } else if (iss >= 16) {
      interpretation = tr('Тяжёлая травма (политравма)');
      recommendation = tr('Перевод в травма-центр I уровня; полное обследование по протоколу ATLS.');
      level = S.LEVEL_WARN;
    } else if (iss >= 9) {
      interpretation = tr('Средняя тяжесть');
      recommendation = tr('Обследование по протоколу, наблюдение, оценка показаний к переводу.');
      level = S.LEVEL_INFO;
    } else {
      interpretation = tr('Лёгкая травма');
      recommendation = tr('Наблюдение и лечение по профилю повреждения.');
      level = S.LEVEL_NONE;
    }

    return S.outcome({
      score: 'ISS: ' + iss,
      interpretation: interpretation,
      recommendation: recommendation,
      details: [
        tr('AIS по областям: голова ') + ais[0] + tr(', лицо ') + ais[1]
          + tr(', грудь ') + ais[2] + tr(', живот ') + ais[3]
          + tr(', конечности ') + ais[4] + tr(', наружные ') + ais[5]
      ],
      level: level
    });
  });

  S.addEvaluator('rts', function (v) {
    var gcs = roundInt(v.num('gcs'));
    var sbp = roundInt(v.num('sbp'));
    var rr = roundInt(v.num('rr'));

    var codedGcs;
    if (gcs >= 13) {
      codedGcs = 4;
    } else if (gcs >= 9) {
      codedGcs = 3;
    } else if (gcs >= 6) {
      codedGcs = 2;
    } else if (gcs >= 4) {
      codedGcs = 1;
    } else {
      codedGcs = 0;
    }

    var codedSbp;
    if (sbp > 89) {
      codedSbp = 4;
    } else if (sbp >= 76) {
      codedSbp = 3;
    } else if (sbp >= 50) {
      codedSbp = 2;
    } else if (sbp >= 1) {
      codedSbp = 1;
    } else {
      codedSbp = 0;
    }

    var codedRr;
    if (rr >= 10 && rr <= 29) {
      codedRr = 4;
    } else if (rr > 29) {
      codedRr = 3;
    } else if (rr >= 6) {
      codedRr = 2;
    } else if (rr >= 1) {
      codedRr = 1;
    } else {
      codedRr = 0;
    }

    var rts = 0.9368 * codedGcs + 0.7326 * codedSbp + 0.2908 * codedRr;
    var interpretation;
    var recommendation;
    var level;
    if (rts >= 7.0) {
      interpretation = tr('Хороший прогноз');
      recommendation = tr('Оценка по протоколу травмы; наблюдение.');
      level = S.LEVEL_NONE;
    } else if (rts >= 5.0) {
      interpretation = tr('Тяжёлое состояние');
      recommendation = tr('Травма-центр, активная коррекция гемодинамики и оксигенации.');
      level = S.LEVEL_WARN;
    } else {
      interpretation = tr('Крайне тяжёлое состояние');
      recommendation = tr('Реанимационные мероприятия, массивная трансфузия, обсуждение прогноза с хирургом.');
      level = S.LEVEL_DANGER;
    }

    return S.outcome({
      score: 'RTS: ' + S.fmt(rts, 2),
      interpretation: interpretation,
      recommendation: recommendation,
      details: [
        S.printf('Кодированные значения: ШКГ %d, САД %d, ЧДД %d (RTS = 0,9368×ШКГ + 0,7326×САД + 0,2908×ЧДД)', codedGcs, codedSbp, codedRr)
      ],
      level: level
    });
  });

  S.addEvaluator('parkland', function (v) {
    var weight = v.num('weight');
    var tbsa = v.num('tbsa');
    var total = 4.0 * weight * tbsa;
    var firstEightHours = total / 2.0;
    var rateFirst = firstEightHours / 8.0;
    var rateNext = (total / 2.0) / 16.0;

    return S.outcome({
      score: S.printf('Объём за 24 ч: %.0f мл', total),
      interpretation: tr('Кристаллоид (Рингер) по формуле 4 мл × кг × % ожога'),
      recommendation: S.printf('Первые 8 часов от момента ожога: %.0f мл (≈ %.0f мл/ч), следующие 16 часов: %.0f мл (≈ %.0f мл/ч). Титровать по диурезу 0,5–1,0 мл/кг/ч.', firstEightHours, rateFirst, total / 2.0, rateNext),
      details: [
        tr('Отсчёт идёт от времени получения ожога, а не от поступления.'),
        tr('Формула — отправная точка: при электроожогах, ингаляционной травме и сопутствующей травме объём может быть больше.'),
        tr('При площади > 20% и глубоких ожогах обсудить перевод в ожоговый центр.')
      ],
      level: S.LEVEL_INFO
    });
  });
})();
