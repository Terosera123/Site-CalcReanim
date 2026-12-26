/* Data-driven scales B: renal, hepatology, haemostasis, GI and VTE.
   Ported from RenalScales.java, HepatoScales.java, HemoScales.java,
   GiScales.java and VteScales.java. Russian outcome strings mirror the Java. */
(function () {
  'use strict';

  var S = window.Shkala;
  var tr = S.tr;
  var NONE = S.LEVEL_NONE;
  var INFO = S.LEVEL_INFO;
  var WARN = S.LEVEL_WARN;
  var DANGER = S.LEVEL_DANGER;

  // ------------------------------------------------------------------
  // RenalScales.java
  // ------------------------------------------------------------------

  S.addEvaluator('kdigo', function (v) {
    var base = v.num('base');
    var current = v.num('cr');
    var rrt = v.choice('rrt') === 2;
    var window = v.choice('window', 3);
    var within48Hours = window === 0;
    var within7Days = window <= 1;
    var age = v.num('age');
    var egfr = v.num('egfr');
    var pediatricStage3 = v.checked('acuteEgfrDrop') && isFinite(age) && isFinite(egfr) && age >= 0 && age < 18 &&
      egfr >= 0 && egfr < 35;
    var windows = [
      tr('≤ 48 ч'),
      tr('> 48 ч – 7 сут'),
      tr('> 7 сут (или хроническое повышение)')
    ];

    var ratio = current / base;
    var rise = current - base;
    // KDIGO: +26.5 µmol/L applies only within 48 h; the 1.5× threshold within 7 days.
    // Tolerance for binary arithmetic only, far smaller than input precision.
    var scoreEpsilon = 1e-9;
    var acuteRise = (within48Hours && rise + scoreEpsilon >= 26.5) || (within7Days && ratio + scoreEpsilon >= 1.5);

    var creatinineStage = 0;
    if (rrt || pediatricStage3 ||
        (within7Days && (ratio + scoreEpsilon >= 3.0 || (current + scoreEpsilon >= 353.6 && acuteRise)))) {
      creatinineStage = 3;
    } else if (within7Days && ratio + scoreEpsilon >= 2.0) {
      creatinineStage = 2;
    } else if (acuteRise) {
      creatinineStage = 1;
    }

    var uo = v.num('uo');
    var hours = v.num('hours');
    var urineStage = 0;
    if (!isNaN(uo) && !isNaN(hours)) {
      if (uo <= 0 && hours >= 12) {
        urineStage = 3;
      } else if (uo < 0.3 && hours >= 24) {
        urineStage = 3;
      } else if (uo < 0.5 && hours >= 12) {
        urineStage = 2;
      } else if (uo < 0.5 && hours >= 6) {
        urineStage = 1;
      }
    }

    var stage = Math.max(creatinineStage, urineStage);
    var headline = stage === 0 ? tr('ОПП: критериев нет') : tr('ОПП: стадия ') + stage;

    var interpretation;
    var recommendation;
    var level;
    switch (stage) {
      case 3:
        interpretation = tr('Тяжёлое повреждение почек');
        recommendation = tr('Обсудить заместительную почечную терапию, корригировать дозы препаратов, избегать нефротоксинов и контраста.');
        level = DANGER;
        break;
      case 2:
        interpretation = tr('Умеренное повреждение почек');
        recommendation = tr('Оптимизировать гемодинамику и волемию, пересмотреть дозы препаратов, контролировать диурез и электролиты.');
        level = WARN;
        break;
      case 1:
        interpretation = tr('Начальное повреждение почек');
        recommendation = tr('Устранить обратимые причины: гиповолемия, нефротоксины, обструкция, сепсис. Контроль креатинина и диуреза.');
        level = WARN;
        break;
      default:
        interpretation = tr('Критериям KDIGO не соответствует');
        recommendation = tr('Продолжать контроль креатинина и диуреза.');
        level = NONE;
        break;
    }

    var details = [];
    details.push(S.printf('Креатинин: %.0f → %.0f мкмоль/л (×%.2f, прирост %.0f)', base, current, ratio, rise));
    details.push(tr('Период повышения креатинина: ') + windows[window]);
    if (!isNaN(uo) && !isNaN(hours)) {
      details.push(S.printf('Диурез %.1f мл/кг/ч за %.0f ч', uo, hours));
    }
    details.push(tr('Стадии по креатинину: прирост ≥ 26,5 мкмоль/л за ≤ 48 ч или 1,5–1,9× за ≤ 7 сут — 1; 2,0–2,9× за ≤ 7 сут — 2; ≥ 3× за ≤ 7 сут, ≥ 353,6 мкмоль/л при остром приросте или начало ЗПТ из-за ОПП — 3. У детей до 18 лет острое снижение eGFR до < 35 мл/мин/1,73 м² — стадия 3. По диурезу: < 0,5 мл/кг/ч 6–<12 ч — 1, ≥ 12 ч — 2; < 0,3 мл/кг/ч ≥ 24 ч или анурия ≥ 12 ч — 3.'));

    return S.outcome({
      score: headline,
      interpretation: interpretation,
      recommendation: recommendation,
      details: details,
      level: level
    });
  });

  S.addEvaluator('feurea', function (v) {
    var feurea = (v.num('uurea') * v.num('pcr'))
      / (v.num('purea') * v.num('ucr')) * 100.0;

    var interpretation;
    var recommendation;
    var level;
    if (feurea < 35) {
      interpretation = tr('Скорее преренальная азотемия');
      recommendation = tr('Оценить волемию и перфузию; проба с инфузией кристаллоидов. FEUrea сохраняет смысл на фоне диуретиков, в отличие от FENa.');
      level = WARN;
    } else if (feurea <= 50) {
      interpretation = tr('Неопределённая зона');
      recommendation = tr('Оценить данные в комплексе: волемия, мочевой осадок, ответ на инфузию.');
      level = INFO;
    } else {
      interpretation = tr('Скорее ренальная азотемия');
      recommendation = tr('Искать повреждение канальцев: ишемия, нефротоксины, сепсис; оценить мочевой осадок.');
      level = DANGER;
    }

    return S.outcome({
      score: 'FEUrea: ' + S.fmt(feurea, 1) + '%',
      interpretation: interpretation,
      recommendation: recommendation,
      details: [tr('FEUrea = (мочевина мочи × креатинин крови) / (мочевина крови × креатинин мочи) × 100')],
      level: level
    });
  });

  // ------------------------------------------------------------------
  // HepatoScales.java
  // ------------------------------------------------------------------

  S.addEvaluator('childpugh', function (v, sum) {
    return S.bands(sum, [
      {
        upTo: 6,
        interpretation: tr('Класс A (5–6 баллов)'),
        recommendation: tr('Компенсированный цирроз; наблюдение и лечение основного заболевания.'),
        level: NONE
      },
      {
        upTo: 9,
        interpretation: tr('Класс B (7–9 баллов)'),
        recommendation: tr('Субкомпенсация: оценить нутритивный статус, асцит, профилактику кровотечения; обсудить трансплантацию.'),
        level: WARN
      },
      {
        upTo: 15,
        interpretation: tr('Класс C (10–15 баллов)'),
        recommendation: tr('Декомпенсация: высокий риск осложнений и летальности; обсудить с гепатологом и трансплантационным центром.'),
        level: DANGER
      }
    ]);
  });

  S.addEvaluator('meld', function (v) {
    var female = v.choice('sex') === 1;

    var bilirubin = Math.max(1.0, v.num('bilirubin') / 17.1);
    var inr = Math.max(1.0, v.num('inr'));
    var creatinine = Math.min(Math.max(1.0, v.num('creatinine') / 88.4), 3.0);
    var intermittentDialysis = v.checked('dialysis');
    var continuousDialysis24h = v.checked('dialysis24h');
    if (intermittentDialysis || continuousDialysis24h) {
      creatinine = 3.0;
    }
    var sodium = Math.min(Math.max(125.0, v.num('sodium')), 137.0);
    var albumin = Math.min(Math.max(1.5, v.num('albumin') / 10.0), 3.5);

    var raw = (female ? 1.33 : 0.0)
      + 4.56 * Math.log(bilirubin)
      + 0.82 * (137.0 - sodium)
      - 0.24 * (137.0 - sodium) * Math.log(bilirubin)
      + 9.09 * Math.log(inr)
      + 11.14 * Math.log(creatinine)
      + 1.85 * (3.5 - albumin)
      - 1.83 * (3.5 - albumin) * Math.log(creatinine)
      + 6.0;
    var score = Math.round(raw);
    var capped = score > 40;
    if (score < 6) {
      score = 6;
    }
    if (capped) {
      score = 40;
    }

    var interpretation;
    var recommendation;
    var level;
    if (score <= 9) {
      interpretation = tr('Низкий риск');
      recommendation = tr('Наблюдение; контроль билирубина, МНО, креатинина, натрия и альбумина в динамике.');
      level = NONE;
    } else if (score <= 19) {
      interpretation = tr('Умеренный риск');
      recommendation = tr('Дообследование и тактика лечения у гепатолога; оценить показания к трансплантации.');
      level = WARN;
    } else if (score <= 29) {
      interpretation = tr('Высокий риск');
      recommendation = tr('Обсудить с трансплантационным центром; профилактика осложнений цирроза.');
      level = DANGER;
    } else if (score <= 39) {
      interpretation = tr('Очень высокий риск');
      recommendation = tr('Приоритет в листе ожидания; агрессивное лечение осложнений и оценка прогноза.');
      level = DANGER;
    } else {
      interpretation = tr('Крайне высокий риск');
      recommendation = tr('Обсудить цели лечения и прогноз с пациентом и семьёй; решение о трансплантации в срочном порядке.');
      level = DANGER;
    }

    var details = [
      S.printf('В формуле: билирубин %.1f мг/дл, МНО %.2f, креатинин %.2f мг/дл, натрий %.0f, альбумин %.1f г/дл',
        bilirubin, inr, creatinine, sodium, albumin),
      tr('Показатели ограничены: билирубин ≥ 1 мг/дл, креатинин ≤ 3 мг/дл, натрий 125–137 ммоль/л, альбумин 1,5–3,5 г/дл.'),
      capped ? tr('Итоговая оценка ограничена 40 баллами: расчётная величина выше 40.') : null,
      intermittentDialysis
        ? tr('Креатинин принят 3,0 мг/дл: диализ ≥ 2 раз за неделю.')
        : continuousDialysis24h
          ? tr('Креатинин принят 3,0 мг/дл: непрерывный диализ ≥ 24 часов.')
          : null,
      tr('MELD 3.0 заменил MELD и MELD-Na в листе ожидания; для динамики используйте одну и ту же формулу.')
    ];

    return S.outcome({
      score: 'MELD 3.0: ' + score,
      interpretation: interpretation,
      recommendation: recommendation,
      details: details,
      level: level
    });
  });

  // ------------------------------------------------------------------
  // HemoScales.java
  // ------------------------------------------------------------------

  S.addEvaluator('dic', function (v, sum) {
    return S.bands(sum, [
      {
        upTo: 4,
        interpretation: tr('Явный ДВС не подтверждён'),
        recommendation: tr('Повторить оценку через 6–12 часов при сохранении клиники; лечить основное заболевание.'),
        level: INFO
      },
      {
        upTo: 8,
        interpretation: tr('Явный ДВС-синдром (≥ 5 баллов)'),
        recommendation: tr('Лечить причину (сепсис, акушерские осложнения, травма); контроль фибриногена, тромбоцитов, МНО; заместительная терапия по показаниям.'),
        level: DANGER
      }
    ]);
  });

  S.addEvaluator('hit4t', function (v, sum) {
    return S.bands(sum, [
      {
        upTo: 3,
        interpretation: tr('Низкая вероятность (0–3)'),
        recommendation: tr('Плановый контроль тромбоцитов; отмена гепарина при клинических подозрениях.'),
        level: NONE
      },
      {
        upTo: 5,
        interpretation: tr('Промежуточная вероятность (4–5)'),
        recommendation: tr('Отменить гепарин, определить антитела к PF4; выбрать альтернальный антикоагулянт до результата.'),
        level: WARN
      },
      {
        upTo: 8,
        interpretation: tr('Высокая вероятность (6–8)'),
        recommendation: tr('Немедленно отменить гепарин (включая флеш), начать негепариновый антикоагулянт, исследовать PF4-антитела.'),
        level: DANGER
      }
    ]);
  });

  // ------------------------------------------------------------------
  // GiScales.java
  // ------------------------------------------------------------------

  S.addEvaluator('blatchford', function (v) {
    var male = v.choice('sex') === 0;
    var bun = v.num('bun');
    var hb = v.num('hb');
    var sbp = v.num('sbp');
    var hr = v.num('hr');

    var bunPoints;
    if (bun >= 25) {
      bunPoints = 6;
    } else if (bun >= 10) {
      bunPoints = 4;
    } else if (bun >= 8) {
      bunPoints = 3;
    } else if (bun >= 6.5) {
      bunPoints = 2;
    } else {
      bunPoints = 0;
    }

    var hbPoints;
    if (male) {
      if (hb < 100) {
        hbPoints = 6;
      } else if (hb < 120) {
        hbPoints = 3;
      } else if (hb < 130) {
        hbPoints = 1;
      } else {
        hbPoints = 0;
      }
    } else {
      if (hb < 100) {
        hbPoints = 6;
      } else if (hb < 120) {
        hbPoints = 1;
      } else {
        hbPoints = 0;
      }
    }

    var sbpPoints;
    if (sbp < 90) {
      sbpPoints = 3;
    } else if (sbp < 100) {
      sbpPoints = 2;
    } else if (sbp < 110) {
      sbpPoints = 1;
    } else {
      sbpPoints = 0;
    }

    var heartRatePoints = hr >= 100 ? 1 : 0;
    var otherPoints = (v.checked('melena') ? 1 : 0)
      + (v.checked('syncope') ? 2 : 0)
      + (v.checked('liver') ? 2 : 0)
      + (v.checked('heart') ? 2 : 0);

    var total = bunPoints + hbPoints + sbpPoints + heartRatePoints + otherPoints;

    var interpretation;
    var recommendation;
    var level;
    if (total === 0) {
      interpretation = tr('Очень низкий риск');
      recommendation = tr('Возможна выписка с плановой эзофагогастродуоденоскопией и повторной оценкой при ухудшении.');
      level = NONE;
    } else if (total <= 5) {
      interpretation = tr('Умеренный риск (1–5)');
      recommendation = tr('Госпитализация, наблюдение, ЭГДС в ближайшие сутки; контроль гемоглобина.');
      level = WARN;
    } else {
      interpretation = tr('Высокий риск вмешательства');
      recommendation = tr('Немедленная стабилизация, ЭГДС в срочном порядке, обсуждение с хирургом и эндоскопистом.');
      level = DANGER;
    }

    return S.outcome({
      score: 'Glasgow-Blatchford: ' + total,
      interpretation: interpretation,
      recommendation: recommendation,
      details: [
        S.printf('Мочевина %.1f → %d; Hb %.0f → %d; САД %.0f → %d; ЧСС %.0f → %d; другие признаки → %d',
          bun, bunPoints, hb, hbPoints, sbp, sbpPoints, hr, heartRatePoints, otherPoints)
      ],
      level: level,
      scoreValue: total
    });
  });

  S.addEvaluator('rockall', function (v, sum) {
    return S.bands(sum, [
      {
        upTo: 2,
        interpretation: tr('Низкий риск (0–2)'),
        recommendation: tr('Наблюдение, ЭГДС, ранняя выписка возможна при стабильности.'),
        level: NONE
      },
      {
        upTo: 4,
        interpretation: tr('Промежуточный риск (3–4)'),
        recommendation: tr('Госпитализация, ЭГДС с гемостазом по показаниям, контроль гемоглобина и гемодинамики.'),
        level: WARN
      },
      {
        upTo: 11,
        interpretation: tr('Высокий риск (≥ 5)'),
        recommendation: tr('Интенсивное наблюдение, срочная ЭГДС, обсуждение с хирургом; профилактика рецидива.'),
        level: DANGER
      }
    ]);
  });

  S.addEvaluator('bisap', function (v, sum) {
    return S.bands(sum, [
      {
        upTo: 2,
        interpretation: tr('Лёгкое течение (0–2)'),
        recommendation: tr('Летальность ниже 2%: инфузионная терапия, анальгезия, раннее энтеральное питание по переносимости.'),
        level: INFO
      },
      {
        upTo: 5,
        interpretation: tr('Тяжёлое течение (3–5)'),
        recommendation: tr('Летальность выше 15%: интенсивная инфузионная терапия, оценка органной дисфункции, КТ через 72 часа, обсуждение с хирургом.'),
        level: DANGER
      }
    ]);
  });

  // ------------------------------------------------------------------
  // VteScales.java
  // ------------------------------------------------------------------

  S.addEvaluator('padua', function (v, sum) {
    return S.bands(sum, [
      {
        upTo: 3,
        interpretation: tr('Низкий риск (0–3)'),
        recommendation: tr('Фармакологическая профилактика обычно не требуется; ранняя активизация и компрессионный трикотаж.'),
        level: NONE
      },
      {
        upTo: 20,
        interpretation: tr('Высокий риск (≥ 4)'),
        recommendation: tr('Рассмотреть фармакологическую профилактику ВТЭО с учётом риска кровотечения; оценить противопоказания.'),
        level: WARN
      }
    ]);
  });

  S.addEvaluator('wellsdvt', function (v, sum) {
    var likely = sum >= 2;
    return S.outcome({
      score: tr('Сумма баллов: ') + sum,
      interpretation: likely ? tr("ТГВ вероятен") : tr("ТГВ маловероятен"),
      recommendation: likely ? tr("По алгоритму NICE NG158 сначала выполняют УЗИ проксимальных вен.") : tr("По алгоритму NICE NG158 сначала оценивают D-димер."),
      level: likely ? WARN : NONE,
      scoreValue: sum
    });
  });

  S.addEvaluator('wellspe', function (v, sum) {
    var likely = sum > 8;
    return S.outcome({
      score: S.printf('Wells (ТЭЛА): %.1f', sum / 2.0),
      interpretation: likely ? tr("ТЭЛА вероятна") : tr("ТЭЛА маловероятна"),
      recommendation: likely ? tr("По алгоритму NICE NG158 оценивают показания к КТ-ангиографии лёгочных артерий.") : tr("По алгоритму NICE NG158 сначала оценивают D-димер."),
      level: likely ? WARN : NONE
    });
  });
})();
