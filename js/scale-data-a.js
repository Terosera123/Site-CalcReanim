/* Data-driven scales A: ABG, neuro, respiratory, paediatric.
 * Ported from AbgScales.java, NeuroScales.java, RespScales.java, PedsScales.java.
 */
(function () {
  'use strict';
  var S = window.Shkala;
  var tr = S.tr;

  /**
   * Java String.format("%.Nf") rounds HALF_UP on the shortest decimal form of
   * the double. Number.toFixed (S.fmt) rounds the binary value and drops the
   * sign of negative zero, so values such as 34.05 or -0.4 would differ from
   * the Android app. Reproduce Java's output and localise the separator.
   */
  function jfmt(value, decimals) {
    var n = Number(value);
    var d = decimals === undefined ? 6 : Number(decimals);
    var sign = (n < 0 || (n === 0 && 1 / n < 0)) ? '-' : '';
    var text = String(Math.abs(n));
    var exp = 0;
    var e = text.indexOf('e');
    if (e >= 0) {
      exp = Number(text.slice(e + 1));
      text = text.slice(0, e);
    }
    var dot = text.indexOf('.');
    var digits = text.replace('.', '');
    var pointPos = (dot >= 0 ? dot : text.length) + exp;
    var keep = pointPos + d;
    if (keep < 0) return sign + '0' + (d > 0 ? '.' + new Array(d + 1).join('0') : '');
    while (digits.length <= keep) digits += '0';
    var head = digits.slice(0, keep);
    if (digits.charCodeAt(keep) >= 53) {
      var chars = head.split('');
      var i = chars.length - 1;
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
    var intCount = head.length - d;
    if (intCount < 0) {
      head = new Array(-intCount + 1).join('0') + head;
      intCount = 0;
    }
    var out = (head.slice(0, intCount) || '0') + (d > 0 ? '.' + head.slice(intCount) : '');
    return sign + out.replace('.', S.decimalSeparator());
  }

  /** Translate a Java I18n.tr(format) template, then format %.Nf / %s / %d like String.format. */
  function trf(pattern) {
    var args = Array.prototype.slice.call(arguments, 1);
    var next = 0;
    return tr(pattern).replace(/%(\d+\$)?(?:\.(\d+))?([fds])/g, function (match, position, decimals, kind) {
      var value = args[position ? Number(position.slice(0, -1)) - 1 : next++];
      if (kind === 'f') return jfmt(value, decimals === undefined ? 6 : Number(decimals));
      if (kind === 'd') return String(Math.round(Number(value)));
      return String(value);
    });
  }

  /** Mirrors ScaleSpec.score(): "Сумма баллов: N" + interpretation + scoreValue = sum. */
  function scoreOutcome(sum, interpretation, recommendation, level, details) {
    return S.outcome({
      score: tr('Сумма баллов: ') + sum,
      interpretation: interpretation,
      recommendation: recommendation,
      details: details,
      level: level,
      scoreValue: sum
    });
  }

  // ------------------------------------------------------------------
  // ABG — AbgScales.evaluate()
  // ------------------------------------------------------------------

  S.addEvaluator('abg', function (v, sum) {
    var ph = v.num('ph');
    var pco2 = v.num('pco2');
    var enteredHco3 = v.num('hco3');
    var be = v.num('be');
    if (isNaN(enteredHco3) && isNaN(be)) {
      return S.outcome({
        score: tr('Нужен HCO₃⁻ или BE'),
        interpretation: tr('Введите бикарбонат или избыток оснований — по любому из них считается метаболический компонент.'),
        recommendation: '',
        level: S.LEVEL_NONE
      });
    }
    // Estimate missing HCO3 from pH and pCO2 (Henderson-Hasselbalch).
    // HCO3 ~= 24 + BE is inaccurate, especially during acidemia.
    var hco3Calculated = isNaN(enteredHco3);
    var hco3 = hco3Calculated ? 0.03 * pco2 * Math.pow(10, ph - 6.1) : enteredHco3;

    var headline;
    var recommendation;
    var level = S.LEVEL_NONE;

    var acidemia = ph < 7.35;
    var alkalemia = ph > 7.45;
    var hypercapnia = pco2 > 45;
    var hypocapnia = pco2 < 35;
    var lowBicarbonate = hco3 < 22;
    var highBicarbonate = hco3 > 26;
    // Acute respiratory acidosis raises HCO3 by about 1 mmol/L per 10 mm Hg
    // rise in pCO2. Allow 2 mmol/L for the approximate compensation rules.
    var acuteExpectedHco3Min = 24.0 + Math.max(0.0, pco2 - 40.0) / 10.0;
    var compensationTolerance = 2.0;
    var belowAcuteRespiratoryCompensation =
      hypercapnia && hco3 < acuteExpectedHco3Min - compensationTolerance;
    var normalAcidBase = !acidemia && !alkalemia && !hypercapnia &&
      !hypocapnia && !lowBicarbonate && !highBicarbonate;
    var beOpposesBicarbonate = !isNaN(be) &&
      ((be < -2 && hco3 > 26) || (be > 2 && hco3 < 22));
    var beDiscordantWithNormalGas = normalAcidBase && !isNaN(be) && Math.abs(be) > 2;
    var beMismatch = beOpposesBicarbonate || beDiscordantWithNormalGas;

    if (acidemia) {
      level = ph < 7.20 ? S.LEVEL_DANGER : S.LEVEL_WARN;
      if (belowAcuteRespiratoryCompensation) {
        headline = tr('Смешанный ацидоз: респираторный и метаболический');
        recommendation = tr('Искать обе причины одновременно: гиповентиляцию (угнетение дыхания, обструкция, усталость) и накопление кислот (лактат, кетоны, уремия, токсины).');
      } else if (hypercapnia) {
        headline = tr('Респираторный ацидоз');
        recommendation = tr('Оценить вентиляцию: причину гиповентиляции, работу дыхания и необходимость респираторной поддержки.');
      } else if (lowBicarbonate) {
        headline = tr('Метаболический ацидоз');
        recommendation = tr('Уточнить анионный промежуток: при высоком искать лактат, кетоны, уремию, токсины; при нормальном — потери бикарбоната и хлоридную нагрузку.');
      } else {
        headline = tr('Ацидемия без явного первичного нарушения');
        recommendation = tr('Перепроверить показатели и оценить КЩС в динамике.');
      }
    } else if (alkalemia) {
      level = ph > 7.55 ? S.LEVEL_DANGER : S.LEVEL_WARN;
      if (hypocapnia && highBicarbonate) {
        headline = tr('Смешанный алкалоз: респираторный и метаболический');
        recommendation = tr('Оценить гипервентиляцию и потери кислот (рвота, дренажи, диуретики) одновременно.');
      } else if (hypocapnia) {
        headline = tr('Респираторный алкалоз');
        recommendation = tr('Искать гипервентиляцию: боль, гипоксемию, сепсис, поражение ЦНС, избыточную вентиляцию на аппарате.');
      } else if (highBicarbonate) {
        headline = tr('Метаболический алкалоз');
        recommendation = tr('Оценить потери хлора и калия, объём внеклеточной жидкости и диуретики.');
      } else {
        headline = tr('Алкалемия без явного первичного нарушения');
        recommendation = tr('Перепроверить показатели и оценить КЩС в динамике.');
      }
    } else {
      if (hypercapnia && highBicarbonate) {
        headline = tr('Компенсированный респираторный ацидоз');
        recommendation = tr('Оценить хроническую гиповентиляцию (ХОБЛ, ожирение, слабость дыхательной мускулатуры) и целевые параметры вентиляции.');
      } else if (hypocapnia && lowBicarbonate) {
        headline = tr('Компенсированный метаболический ацидоз');
        recommendation = tr('Найти причину метаболического ацидоза и оценить, адекватна ли компенсация.');
      } else if (hypercapnia) {
        headline = tr('pH в норме, pCO₂ повышен');
        recommendation = tr('Оценить вентиляцию и хроническое состояние дыхательной системы.');
      } else if (hypocapnia) {
        headline = tr('pH в норме, pCO₂ снижен');
        recommendation = tr('Искать гипервентиляцию и метаболический ацидоз в компенсации.');
      } else if (lowBicarbonate) {
        headline = tr('pH в норме, HCO₃⁻ снижен');
        recommendation = tr('Оценить, не компенсируется ли метаболический ацидоз дыханием.');
      } else if (highBicarbonate) {
        headline = tr('pH в норме, HCO₃⁻ повышен');
        recommendation = tr('Искать компенсированный метаболический алкалоз или хроническую гиперкапнию.');
      } else {
        headline = tr('КЩС в пределах нормы');
        recommendation = tr('Показатели КЩС в норме.');
        level = S.LEVEL_NONE;
      }
    }

    if (beMismatch) {
      headline = tr('Несогласованные показатели КЩС');
      recommendation = tr('Перепроверить показатели и оценить КЩС в динамике.');
      level = Math.max(level, S.LEVEL_WARN);
    }

    var details = [];
    var interpretation = '';
    if (hco3Calculated) {
      details.push(trf('HCO₃⁻ рассчитан по pH и pCO₂ (уравнение Гендерсона–Хассельбаля): %.1f ммоль/л', hco3));
    }
    if (!isNaN(be)) {
      var component = be < -2 ? tr('метаболический ацидоз')
        : be > 2 ? tr('метаболический алкалоз')
          : tr('метаболический компонент в норме');
      details.push(trf('BE: %.1f ммоль/л — %s (норма от −2 до +2)', be, component));
      if (beMismatch) {
        details.push(tr('HCO₃⁻ и BE не согласуются — перепроверить показатели.'));
      }
    }
    var findings = [];

    // Anion gap
    var na = v.num('na');
    var cl = v.num('cl');
    var anionGap = NaN;
    if (!isNaN(na) && !isNaN(cl)) {
      anionGap = na - (cl + hco3);
      var gapText = trf('Анионный промежуток: %.0f ммоль/л', anionGap);
      var albumin = v.num('alb');
      if (!isNaN(albumin)) {
        var corrected = anionGap + 2.5 * (4.0 - albumin / 10.0);
        details.push(gapText + trf(' (с поправкой на альбумин %.0f г/л / %.1f г/дл — %.0f)',
          albumin, albumin / 10.0, corrected));
        anionGap = corrected;
      } else {
        details.push(gapText + tr(' (норма 8–12)'));
      }
      if (anionGap > 12) {
        findings.push(tr('Повышенный анионный промежуток'));
      } else if (anionGap < 8) {
        findings.push(tr('Низкий анионный промежуток'));
      }
      if (anionGap > 12 && hco3 < 24) {
        var deltaRatio = (anionGap - 12) / (24 - hco3);
        details.push(trf('Дельта-отношение: %.2f (< 0,4 — только нормальный промежуток; 0,4–1 — смешанный ацидоз; 1–2 — чистый высокий промежуток; > 2 — присоединяется метаболический алкалоз)', deltaRatio));
      }
    }

    // Expected compensation
    if (lowBicarbonate && !alkalemia) {
      var winter = 1.5 * hco3 + 8.0;
      details.push(trf('Ожидаемое pCO₂ по Winter: %.0f ± 2 мм рт. ст. (факт %.0f)', winter, pco2));
      if (pco2 > winter + 2) {
        details.push(tr('pCO₂ выше ожидаемого: компенсация неполная или присоединяется респираторный ацидоз'));
      } else if (pco2 < winter - 2) {
        details.push(tr('pCO₂ ниже ожидаемого: присоединяется респираторный алкалоз'));
      }
    } else if (highBicarbonate && alkalemia) {
      var expected = 0.7 * hco3 + 21.0;
      details.push(trf('Ожидаемое pCO₂ при метаболическом алкалозе: %.0f ± 2 мм рт. ст. (факт %.0f)', expected, pco2));
    } else if (hypercapnia) {
      var acute = 24.0 + (pco2 - 40.0) / 10.0;
      var chronic = 24.0 + 3.5 * (pco2 - 40.0) / 10.0;
      details.push(trf('Ожидаемый HCO₃⁻: при остром — %.1f, при хроническом — %.1f (факт %.1f)', acute, chronic, hco3));
    } else if (hypocapnia) {
      var acuteLow = 24.0 - 2.0 * (40.0 - pco2) / 10.0;
      var chronicLow = 24.0 - 4.5 * (40.0 - pco2) / 10.0;
      details.push(trf('Ожидаемый HCO₃⁻: при остром — %.1f, при хроническом — %.1f (факт %.1f)', acuteLow, chronicLow, hco3));
    }

    // Oxygenation
    var pao2 = v.num('pao2');
    var fio2 = v.num('fio2');
    var pf = NaN;
    if (!isNaN(pao2) && !isNaN(fio2) && fio2 > 0) {
      pf = pao2 / (fio2 / 100.0);
      details.push(trf('P/F: %.0f мм рт. ст. (норма > 300)', pf));
      var aa = (fio2 / 100.0) * 713.0 - pco2 / 0.8 - pao2;
      details.push(trf('Градиент A-a: %.0f мм рт. ст.', aa));
      if (pf < 300) {
        findings.push(tr('Снижена оксигенация (P/F < 300)'));
      }
    }

    var lactate = v.num('lactate');
    if (!isNaN(lactate)) {
      if (lactate > 2.0) {
        details.push(trf('Лактат %.1f ммоль/л — выше нормы 2,0', lactate));
        findings.push(tr('Гиперлактатемия'));
      } else {
        details.push(trf('Лактат %.1f ммоль/л', lactate));
      }
    }

    if (findings.length) {
      interpretation = findings.join('; ');
    }
    if (!isNaN(lactate) && lactate > 2.0) {
      level = Math.max(level, lactate >= 4.0 ? S.LEVEL_DANGER : S.LEVEL_WARN);
    }
    if (!isNaN(pf) && pf < 300) {
      level = Math.max(level, pf < 200 ? S.LEVEL_DANGER : S.LEVEL_WARN);
    }
    if (headline === tr('КЩС в пределах нормы') && findings.length) {
      recommendation = tr('КЩС в норме, но есть сопутствующие изменения — оценить их и устранить причину.');
    }

    return S.outcome({
      score: headline,
      interpretation: interpretation,
      recommendation: recommendation,
      details: details,
      level: level
    });
  });

  // ------------------------------------------------------------------
  // CAM-ICU — NeuroScales.camIcu()
  // ------------------------------------------------------------------

  S.addEvaluator('camicu', function (v, sum) {
    var rass = v.choice('rass', 4);
    if (rass === 3) {
      return S.outcome({
        score: tr('CAM-ICU не проводится'),
        interpretation: tr('RASS −4 или −5: слишком глубокая седация'),
        recommendation: tr('Уменьшить седацию, если это безопасно, и повторить оценку при RASS −3 или выше.'),
        details: [tr('При RASS −4 или −5 CAM-ICU не проводится.')],
        level: S.LEVEL_WARN
      });
    }
    var acute = v.checked('f1');
    var inattention = v.checked('f2');
    var altered = rass !== 0;
    var disorganized = v.checked('f4');
    var delirium = acute && inattention && (altered || disorganized);
    var formula = tr('Диагноз делирия: 1 + 2 + (3 или 4).');

    if (delirium) {
      return S.outcome({
        score: tr('CAM-ICU: делирий есть'),
        interpretation: tr('Критерии CAM-ICU выполнены'),
        recommendation: tr('Устранить обратимые причины: боль, гипоксия, гипоперфузия, седация, инфекция, задержка мочи, электролиты. Оценивать повторно каждую смену.'),
        details: [formula],
        level: S.LEVEL_DANGER
      });
    }
    if (!acute) {
      return S.outcome({
        score: tr('CAM-ICU: отрицательно'),
        interpretation: tr('Нет острого изменения статуса'),
        recommendation: tr('Делирия нет. Если состояние изменится — повторить оценку.'),
        details: [formula],
        level: S.LEVEL_NONE
      });
    }
    if (!inattention) {
      return S.outcome({
        score: tr('CAM-ICU: отрицательно'),
        interpretation: tr('Невнимательности нет'),
        recommendation: tr('Делирия нет. Повторить оценку при изменении состояния.'),
        details: [formula],
        level: S.LEVEL_NONE
      });
    }
    if (!altered && !disorganized) {
      return S.outcome({
        score: tr('CAM-ICU: отрицательно'),
        interpretation: tr('Нет изменённого сознания и дезорганизованного мышления'),
        recommendation: tr('Полных критериев нет — это не делирий. Переоценить при сомнениях: флюктуации могут быть пропущены.'),
        details: [formula],
        level: S.LEVEL_INFO
      });
    }
    return S.outcome({
      score: tr('CAM-ICU: отрицательно'),
      interpretation: tr('Есть изменённое сознание, но нет дезорганизованного мышления'),
      recommendation: tr('Полных критериев нет — это не делирий. Переоценить при сомнениях: флюктуации могут быть пропущены.'),
      details: [formula],
      level: S.LEVEL_INFO
    });
  });

  // ------------------------------------------------------------------
  // CPOT — NeuroScales.cpot()
  // ------------------------------------------------------------------

  S.addEvaluator('cpot', function (v, sum) {
    if (sum <= 2) {
      return scoreOutcome(sum, tr('Боли нет'),
        tr('Оценивать каждые 4 часа и после процедур.'), S.LEVEL_NONE);
    }
    return scoreOutcome(sum, tr('Боль (CPOT > 2)'),
      tr('Проверить анальгезию: устранить причину боли, оценить эффект обезболивания и повторить CPOT через 30 минут.'),
      S.LEVEL_WARN);
  });

  // ------------------------------------------------------------------
  // BPS — NeuroScales.bps()
  // ------------------------------------------------------------------

  S.addEvaluator('bps', function (v, sum) {
    if (sum <= 5) {
      return scoreOutcome(sum, tr('Боли нет'),
        tr('Оценивать каждые 4 часа и после процедур.'), S.LEVEL_NONE);
    }
    return scoreOutcome(sum, tr('Боль (BPS > 5)'),
      tr('Обезболивание с последующей переоценкой через 30 минут.'), S.LEVEL_WARN);
  });

  // ------------------------------------------------------------------
  // FOUR — NeuroScales.four() bands
  // ------------------------------------------------------------------

  S.addEvaluator('four', function (v, sum) {
    return S.bands(sum, [
      {
        upTo: 0,
        interpretation: tr('Нет глазных, моторных и стволовых рефлексов'),
        recommendation: tr('Оценить смерть мозга по принятому протоколу; проверить седацию, температуру, электролиты.'),
        level: S.LEVEL_DANGER
      },
      {
        upTo: 8,
        interpretation: tr('Тяжёлое угнетение сознания'),
        recommendation: tr('Защита дыхательных путей, поиск причины: гипоксия, гипоперфузия, метаболические нарушения, лекарственная депрессия.'),
        level: S.LEVEL_DANGER
      },
      {
        upTo: 12,
        interpretation: tr('Умеренное угнетение сознания'),
        recommendation: tr('Оценивать в динамике; проверить действие седации и неврологический статус.'),
        level: S.LEVEL_WARN
      },
      {
        upTo: 16,
        interpretation: tr('Ясное сознание или лёгкое угнетение'),
        recommendation: tr('Оценивать повторно каждые 4–8 часов.'),
        level: S.LEVEL_NONE
      }
    ]);
  });

  // ------------------------------------------------------------------
  // NIHSS — NeuroScales.nihss()
  // ------------------------------------------------------------------

  S.addEvaluator('nihss', function (v, sum) {
    var required = [
      'loc', 'questions', 'commands', 'gaze', 'visual', 'face',
      'arm_left', 'arm_right', 'leg_left', 'leg_right', 'ataxia',
      'sensory', 'language', 'dysarthria', 'extinction'
    ];
    for (var i = 0; i < required.length; i++) {
      if (!v.hasChoice(required[i])) throw new Error(tr('Пожалуйста, заполните все поля'));
    }
    if (v.choice('arm_left') === 5 || v.choice('arm_right') === 5 ||
        v.choice('leg_left') === 5 || v.choice('leg_right') === 5 ||
        v.choice('ataxia') === 3 || v.choice('dysarthria') === 3) {
      return S.outcome({
        score: tr('NIHSS: неполная оценка'),
        interpretation: tr('Есть пункт UN. Полную сумму NIHSS и степень тяжести определить нельзя.'),
        level: S.LEVEL_WARN
      });
    }
    if (sum === 0) {
      return scoreOutcome(sum, tr('Неврологического дефицита нет'),
        tr('Повторить оценку при изменении состояния.'), S.LEVEL_NONE);
    }
    if (sum <= 4) {
      return scoreOutcome(sum, tr('Лёгкий инсульт'),
        tr('Оценить показания к реперфузионной терапии по времени от начала симптомов и данным визуализации.'),
        S.LEVEL_INFO);
    }
    if (sum <= 15) {
      return scoreOutcome(sum, tr('Инсульт средней тяжести'),
        tr('Срочная неврологическая оценка и решение о реперфузии; контроль дыхания, глотания, гликемии.'),
        S.LEVEL_WARN);
    }
    if (sum <= 20) {
      return scoreOutcome(sum, tr('Тяжёлый инсульт'),
        tr('Оценка риска отёка мозга и геморрагической трансформации; решение о тактике в специализированном центре.'),
        S.LEVEL_DANGER);
    }
    return scoreOutcome(sum, tr('Крайне тяжёлый инсульт'),
      tr('Обсудить прогноз и цели лечения с учётом возраста, коморбидности и воли пациента.'),
      S.LEVEL_DANGER);
  });

  // ------------------------------------------------------------------
  // Hunt-Hess — NeuroScales.huntHess()
  // ------------------------------------------------------------------

  S.addEvaluator('hunthess', function (v, sum) {
    var grade = sum;
    var roman = ['', 'I', 'II', 'III', 'IV', 'V'][grade];
    var level = grade >= 4 ? S.LEVEL_DANGER
      : grade === 3 ? S.LEVEL_WARN : S.LEVEL_INFO;
    var recommendation = grade <= 2
      ? tr('Ранняя ангиографическая верификация и обсуждение раннего выключения аневризмы.')
      : tr('Стабилизация состояния, нейропротекция, решение о сроках операции совместно с нейрохирургом.');
    return S.outcome({
      score: 'Hunt-Hess: ' + roman,
      interpretation: tr('Степень ') + roman,
      recommendation: recommendation,
      level: level
    });
  });

  // ------------------------------------------------------------------
  // WFNS — NeuroScales.wfns()
  // ------------------------------------------------------------------

  S.addEvaluator('wfns', function (v, sum) {
    var gcs = v.num('gcs');
    if (!Number.isInteger(gcs)) {
      return S.outcome({
        score: tr('Расчёт недоступен'),
        interpretation: tr('Введите целые значения для баллов и частоты дыхания.'),
        level: S.LEVEL_WARN
      });
    }
    var deficit = v.choice('deficit') === 1;
    if (gcs >= 15 && deficit) {
      return S.outcome({
        score: tr('WFNS: вне классификации'),
        interpretation: tr('ШКГ 15 с очаговым дефицитом в WFNS не описана'),
        recommendation: tr('Ориентироваться на ШКГ, клинику и данные визуализации; сроки выключения аневризмы обсудить с нейрохирургом.'),
        level: S.LEVEL_INFO
      });
    }
    var grade;
    if (gcs >= 15) {
      grade = 1;
    } else if (gcs >= 13) {
      grade = deficit ? 3 : 2;
    } else if (gcs >= 7) {
      grade = 4;
    } else {
      grade = 5;
    }
    var level = grade >= 4 ? S.LEVEL_DANGER
      : grade === 3 ? S.LEVEL_WARN : S.LEVEL_INFO;
    return S.outcome({
      score: 'WFNS: ' + ['', 'I', 'II', 'III', 'IV', 'V'][grade],
      interpretation: tr('ШКГ ') + gcs + (deficit ? tr(', есть очаговый дефицит') : tr(', без очагового дефицита')),
      recommendation: grade <= 2
        ? tr('Хороший прогноз при раннем вмешательстве; обсудить сроки выключения аневризмы.')
        : tr('Тяжёлое состояние: стабилизация, контроль внутричерепного давления, решение о тактике с нейрохирургом.'),
      level: level
    });
  });

  // ------------------------------------------------------------------
  // Rotterdam CT — NeuroScales.rotterdam()
  // ------------------------------------------------------------------

  S.addEvaluator('rotterdam', function (v, sum) {
    var score = sum + 1;
    var level = score >= 5 ? S.LEVEL_DANGER
      : score >= 3 ? S.LEVEL_WARN : S.LEVEL_INFO;
    var interpretation = score <= 2 ? tr('Низкий риск')
      : score <= 4 ? tr('Промежуточный риск') : tr('Высокий риск');
    return S.outcome({
      score: 'Rotterdam CT: ' + score,
      interpretation: interpretation,
      recommendation: score <= 2
        ? tr('Наблюдение по протоколу, контроль неврологического статуса.')
        : tr('Обсудить с нейрохирургом декомпрессию и мониторинг внутричерепного давления; КТ в динамике.'),
      level: level
    });
  });

  // ------------------------------------------------------------------
  // RSBI — RespScales.rsbi()
  // ------------------------------------------------------------------

  S.addEvaluator('rsbi', function (v, sum) {
    var rr = v.num('rr');
    var vt = v.num('vt') / 1000.0;
    var rsbi = rr / vt;
    var interpretation;
    var recommendation;
    var level;
    if (rsbi < 105) {
      interpretation = tr('Благоприятный прогноз успешного отлучения');
      recommendation = tr('Провести пробу спонтанного дыхания и оценить кашлевой рефлекс, секрецию и газообмен.');
      level = S.LEVEL_NONE;
    } else if (rsbi <= 130) {
      interpretation = tr('Сомнительный прогноз');
      recommendation = tr('Повторить пробу через 12–24 часа, корригировать анемию, электролиты, питание, седацию.');
      level = S.LEVEL_WARN;
    } else {
      interpretation = tr('Высокий риск неудачи отлучения');
      recommendation = tr('Продолжить респираторную поддержку и искать причины неэффективного дыхания: слабость мышц, перегрузка объёмом, ателектазы, боль.');
      level = S.LEVEL_DANGER;
    }
    return S.outcome({
      score: 'RSBI: ' + jfmt(rsbi, 1),
      interpretation: interpretation,
      recommendation: recommendation,
      details: [
        trf('RSBI = ЧД / ДО = %.0f / %.2f л = %.1f', rr, vt, rsbi),
        tr('Оценка корректна на спонтанном дыхании (T-образный коннектор или низкое давление поддержки).')
      ],
      level: level
    });
  });

  // ------------------------------------------------------------------
  // ROX — RespScales.rox()
  // ------------------------------------------------------------------

  S.addEvaluator('rox', function (v, sum) {
    var spo2 = v.num('spo2');
    var fio2 = v.num('fio2') / 100.0;
    var rr = v.num('rr');
    var rox = (spo2 / fio2) / rr;
    var times = [tr('2 ч'), tr('6 ч'), tr('12 ч')];
    var failureThresholds = [2.85, 3.47, 3.85];
    var time = v.choice('time', times.length);
    var failureThreshold = failureThresholds[time];
    var interpretation;
    var recommendation;
    var level;
    if (rox >= 4.88) {
      interpretation = tr('Высокая вероятность успеха');
      recommendation = tr('Продолжить высокопоточную терапию и оценивать ROX в динамике; при ухудшении пересмотреть респираторную поддержку.');
      level = S.LEVEL_NONE;
    } else if (rox >= failureThreshold) {
      interpretation = tr('Промежуточная зона');
      recommendation = tr('Переоценить через 1–2 часа; при ухудшении обсудить переход на НИВЛ или интубацию.');
      level = S.LEVEL_WARN;
    } else {
      interpretation = tr('Высокий риск неудачи');
      recommendation = tr('Обсудить эскалацию респираторной поддержки; не откладывать интубацию при нарастании работы дыхания.');
      level = S.LEVEL_DANGER;
    }
    return S.outcome({
      score: 'ROX: ' + jfmt(rox, 2),
      interpretation: interpretation,
      recommendation: recommendation,
      details: [
        tr('ROX = (SpO₂ / FiO₂) / ЧД'),
        S.printf('Время от начала HFNC: %s. Порог неудачи: ROX < %.2f; успех: ROX ≥ 4,88.', times[time], failureThreshold)
      ],
      level: level
    });
  });

  // ------------------------------------------------------------------
  // HACOR — RespScales.hacor()
  // ------------------------------------------------------------------

  S.addEvaluator('hacor', function (v, sum) {
    if (v.choice('pf') === 3 || v.choice('rr') === 3) {
      return S.outcome({
        score: tr('HACOR: требуется уточнение'),
        interpretation: tr('Выберите точный диапазон PaO₂/FiO₂ и частоты дыхания.'),
        level: S.LEVEL_WARN
      });
    }
    if (sum <= 5) {
      return scoreOutcome(sum, tr('Низкий риск неудачи НИВЛ'),
        tr('Продолжить НИВЛ и переоценить через 1–2 часа.'), S.LEVEL_NONE);
    }
    return scoreOutcome(sum, tr('Высокий риск неудачи НИВЛ (HACOR > 5)'),
      tr('Оценить показания к интубации: нарастание работы дыхания, угнетение сознания, неэффективная оксигенация.'),
      S.LEVEL_DANGER);
  });

  // ------------------------------------------------------------------
  // APGAR — PedsScales.apgar()
  // ------------------------------------------------------------------

  S.addEvaluator('apgar', function (v, sum) {
    var interpretation;
    var recommendation;
    var level;
    if (sum >= 7) {
      interpretation = tr('Состояние удовлетворительное');
      recommendation = tr('Обычный уход, контакт «кожа к коже», наблюдение; при ухудшении оценить состояние и начать помощь по протоколу, не ориентируясь только на сумму Apgar.');
      level = S.LEVEL_NONE;
    } else if (sum >= 4) {
      interpretation = tr('Умеренное угнетение');
      recommendation = tr('Оценить клиническое состояние новорождённого (ЧСС, дыхание, тонус). Необходимость и этапы помощи определяются клиническим состоянием и протоколом NRP, а не суммой Apgar.');
      level = S.LEVEL_WARN;
    } else {
      interpretation = tr('Тяжёлое угнетение');
      recommendation = tr('Сумма Apgar не определяет необходимость и этапы реанимации. Оценить клиническое состояние новорождённого и действовать по протоколу NRP с учётом ЧСС, дыхания и тонуса.');
      level = S.LEVEL_DANGER;
    }
    return scoreOutcome(sum, interpretation, recommendation, level, [
      tr('Apgar — оценка состояния новорождённого, а не руководство по реанимации; решение о помощи принимают по ЧСС, дыханию и тонусу.')
    ]);
  });

  // ------------------------------------------------------------------
  // Silverman–Andersen — PedsScales.silverman()
  // ------------------------------------------------------------------

  S.addEvaluator('silverman', function (v, sum) {
    if (sum === 0) {
      return scoreOutcome(sum, tr('Дыхательных расстройств нет'),
        tr('Наблюдение за дыханием, температура, сатурация.'), S.LEVEL_NONE);
    }
    if (sum <= 3) {
      return scoreOutcome(sum, tr('Лёгкие расстройства'),
        tr('Оксигенация по потребности, контроль SpO₂ и ЧДД, оценка в динамике.'), S.LEVEL_INFO);
    }
    if (sum <= 6) {
      return scoreOutcome(sum, tr('Умеренные расстройства'),
        tr('Рассмотреть респираторную поддержку (CPAP), контроль газов крови и рентгенограмма грудной клетки.'), S.LEVEL_WARN);
    }
    return scoreOutcome(sum, tr('Тяжёлые расстройства'),
      tr('Респираторная поддержка и сурфактант по показаниям, перевод в отделение интенсивной терапии новорождённых.'),
      S.LEVEL_DANGER);
  });
})();
