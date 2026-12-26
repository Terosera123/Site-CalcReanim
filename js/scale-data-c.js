/* Data-driven scales C: nutrition (mNUTRIC, NRS-2002, energy) and cardiology. */
(function () {
  'use strict';
  var S = window.Shkala;
  var tr = S.tr;

  /* Mirrors ScaleSpec.score(sum, interpretation, recommendation, level). */
  function scoreOutcome(sum, interpretation, recommendation, level) {
    return S.outcome({
      score: tr('Сумма баллов: ') + sum,
      interpretation: interpretation,
      recommendation: recommendation,
      level: level,
      scoreValue: sum
    });
  }

  // ------------------------------------------------------------------
  // Питание: mNUTRIC, NRS-2002, энергопотребление
  // ------------------------------------------------------------------

  S.addEvaluator('nutric', function (v, sum) {
    if (sum >= 5) {
      return scoreOutcome(sum, tr('Высокий нутритивный риск'),
          tr('Показана активная нутритивная поддержка с ранним началом (24–48 часов) и контролем переносимости; обсудить объём белка 1,2–2,0 г/кг/сут.'),
          S.LEVEL_WARN);
    }
    return scoreOutcome(sum, tr('Низкий нутритивный риск'),
        tr('Стандартный скрининг и питание по переносимости; повторная оценка при ухудшении.'),
        S.LEVEL_NONE);
  });

  S.addEvaluator('nrs2002', function (v, sum) {
    if (sum >= 3) {
      return scoreOutcome(sum, tr('Нутритивный риск есть (≥ 3)'),
          tr('Составить план нутритивной поддержки, начать вмешательство и контролировать потребление; повторять скрининг каждую неделю.'),
          S.LEVEL_WARN);
    }
    return scoreOutcome(sum, tr('Нутритивного риска нет'),
        tr('Повторный скрининг ежедневно в ОРИТ и еженедельно в стационаре.'),
        S.LEVEL_NONE);
  });

  S.addEvaluator('energy', function (v, sum) {
    var male = v.choice('sex') === 0;
    var weight = v.num('weight');
    var height = v.num('height');
    var age = v.num('age');

    var resting;
    if (v.choice('formula') === 0) {
      resting = 10 * weight + 6.25 * height - 5 * age + (male ? 5 : -161);
    } else {
      resting = male
          ? 88.36 + 13.4 * weight + 4.8 * height - 5.7 * age
          : 447.6 + 9.25 * weight + 3.1 * height - 4.33 * age;
    }

    var factors = [1.0, 1.2, 1.3, 1.5];
    var factor = factors[v.choice('factor', factors.length)];
    var total = resting * factor;

    var proteinMin = weight * 1.2;
    var proteinMax = weight * 2.0;

    return S.outcome({
      score: S.printf('≈ %.0f ккал/сут', total),
      interpretation: S.printf('Основной обмен %.0f ккал, коэффициент %.1f', resting, factor),
      recommendation: S.printf(
          'Ориентир по белку: %.0f–%.0f г/сут (1,2–2,0 г/кг). Начинать с 50–70%% расчётного объёма и наращивать по переносимости; контроль фосфата и калия.',
          proteinMin, proteinMax),
      details: [tr('Расчётная потребность — ориентир, а не назначение; у пациента в ОРИТ предпочтительна непрямая калориметрия, если она доступна.')],
      level: S.LEVEL_NONE
    });
  });

  // ------------------------------------------------------------------
  // Кардиология: CHA₂DS₂-VASc, HAS-BLED, TIMI, Killip, индекс LEE
  // ------------------------------------------------------------------

  S.addEvaluator('chadsvasc', function (v, sum) {
    // Пол сам по себе не является независимым фактором риска: у женщины
    // 1 балл — это только «женский пол», то есть низкий риск.
    var female = v.checked('female');
    var nonSex = sum - (female ? 1 : 0);
    if (nonSex <= 0) {
      return scoreOutcome(sum, tr('Низкий риск инсульта'),
          tr('Антикоагуляция обычно не показана; повторная оценка риска ежегодно.'),
          S.LEVEL_NONE);
    }
    if (nonSex === 1) {
      return scoreOutcome(sum, tr('Умеренный риск'),
          tr('Обсудить антикоагуляцию с учётом риска кровотечения и предпочтений пациента.'),
          S.LEVEL_INFO);
    }
    return scoreOutcome(sum, tr('Высокий риск инсульта'),
        tr('Антикоагуляция показана (при отсутствии противопоказаний); параллельно оценить HAS-BLED.'),
        S.LEVEL_WARN);
  });

  S.addEvaluator('hasbled', function (v, sum) {
    if (sum <= 2) {
      return scoreOutcome(sum, tr('Низкий риск кровотечения'),
          tr('Продолжать антикоагуляцию; контроль факторов риска в обычном режиме.'),
          S.LEVEL_NONE);
    }
    return scoreOutcome(sum, tr('Высокий риск кровотечения (≥ 3)'),
        tr('Не отменять антикоагуляцию автоматически: устранить управляемые факторы (АД, НПВС, алкоголь, лабильное МНО), чаще наблюдать.'),
        S.LEVEL_WARN);
  });

  S.addEvaluator('timi', function (v, sum) {
    if (sum <= 2) {
      return scoreOutcome(sum, tr('Низкий риск (0–2)'),
          tr('Наблюдение, консервативная тактика по протоколу ОКС; повторная стратификация при изменении состояния.'),
          S.LEVEL_NONE);
    }
    if (sum <= 4) {
      return scoreOutcome(sum, tr('Промежуточный риск (3–4)'),
          tr('Обсудить раннюю инвазивную стратегию; двойная антитромбоцитарная терапия и антикоагуляция по протоколу.'),
          S.LEVEL_INFO);
    }
    return scoreOutcome(sum, tr('Высокий риск (5–7)'),
        tr('Ранняя инвазивная стратегия в течение 24 часов; наблюдение в блоке интенсивной терапии.'),
        S.LEVEL_WARN);
  });

  S.addEvaluator('killip', function (v, sum) {
    var index = v.choice('class', 4);
    var roman = ['I', 'II', 'III', 'IV'][index];
    var interpretations = [
      'Летальность в исследовании Killip — около 6%',
      'Летальность — около 17%',
      'Летальность — около 38%',
      'Летальность — около 81%'
    ];
    var recommendations = [
      'Стандартная терапия ОИМ, контроль гемодинамики.',
      'Диуретики по показаниям, оксигенация, контроль баланса жидкости.',
      'Респираторная поддержка, диуретики, обсуждение реваскуляризации в срочном порядке.',
      'Инотропная поддержка, вазопрессоры, реваскуляризация, обсуждение механической поддержки кровообращения.'
    ];
    var levels = [S.LEVEL_NONE, S.LEVEL_INFO, S.LEVEL_WARN, S.LEVEL_DANGER];
    return S.outcome({
      score: 'Killip: ' + roman,
      interpretation: tr(interpretations[index]),
      recommendation: tr(recommendations[index]),
      level: levels[index]
    });
  });

  S.addEvaluator('lee', function (v, sum) {
    var interpretation;
    var recommendation;
    var level;
    if (sum === 0) {
      interpretation = tr('Очень низкий риск: крупные кардиальные осложнения у 0,4% пациентов');
      recommendation = tr('Обычное периоперационное наблюдение; базовую терапию не прерывать.');
      level = S.LEVEL_NONE;
    } else if (sum === 1) {
      interpretation = tr('Низкий риск: крупные кардиальные осложнения у 0,9% пациентов');
      recommendation = tr('Обычное периоперационное наблюдение; проверить, что базовая кардиологическая терапия продолжена.');
      level = S.LEVEL_INFO;
    } else if (sum === 2) {
      interpretation = tr('Повышенный риск: крупные кардиальные осложнения у 7% пациентов');
      recommendation = tr('Обсудить с кардиологом подготовку к операции; рассмотреть мониторинг и наблюдение после операции.');
      level = S.LEVEL_WARN;
    } else {
      interpretation = tr('Высокий риск: крупные кардиальные осложнения у 11% пациентов');
      recommendation = tr('Рассмотреть кардиологическую оценку до операции, наблюдение в ОРИТ и обсуждение объёма вмешательства.');
      level = S.LEVEL_DANGER;
    }
    return S.outcome({
      score: tr('Сумма баллов: ') + sum,
      interpretation: interpretation,
      recommendation: recommendation,
      details: [tr('Индекс LEE (RCRI): 0 — 0,4%, 1 — 0,9%, 2 — 7%, 3 и более — 11% крупных кардиальных осложнений.')],
      level: level,
      scoreValue: sum
    });
  });
})();
