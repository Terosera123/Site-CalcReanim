/* Branch, boundary and regression tests for Site/js/scale-data-a.js.
 *
 * Tags: abg, camicu, cpot, bps, four, nihss, hunthess, wfns, rotterdam,
 *       rsbi, rox, hacor, apgar, silverman.
 *
 * The expected outcomes in ORACLE_CASES were produced by the original Java
 * registry (AbgScales, NeuroScales, RespScales, PedsScales) and pin exact
 * Russian wording, thresholds, level, details, scoreValue and Java HALF_UP
 * decimal formatting. The first batch was validated against the Java batch
 * evaluator; the checked-in table lets these branch tests run with plain Node.
 *
 * Run: node tests/test-data-a.cjs
 */
'use strict';

const assert = require('assert');
const {Shkala, loadFiles, evaluateRegistered} = require('./_load.cjs');

loadFiles(['scale-data-a.js']);

const TAGS = [
  'abg', 'camicu', 'cpot', 'bps', 'four', 'nihss', 'hunthess', 'wfns',
  'rotterdam', 'rsbi', 'rox', 'hacor', 'apgar', 'silverman'
];
const POINT_TAGS = ['cpot', 'bps', 'four', 'nihss', 'hacor', 'apgar', 'silverman'];
const FORMULA_TAGS = ['abg', 'camicu', 'hunthess', 'wfns', 'rotterdam', 'rsbi', 'rox'];

let tests = 0;
const failures = [];

function test(name, fn) {
  tests++;
  try {
    fn();
  } catch (err) {
    failures.push({name: name, err: err});
  }
}

function check(tag, overrides, expected, label) {
  const actual = evaluateRegistered(tag, overrides);
  assert.deepStrictEqual(actual, expected, label);
}

// [label, tag, overrides, expected] rows grouped per tag.
const ORACLE_CASES = [
  // --- abg ---
  ["abg baseline", "abg", {},
    {"score":"Нужен HCO₃⁻ или BE","interpretation":"Введите бикарбонат или избыток оснований — по любому из них считается метаболический компонент.","recommendation":"","details":[],"level":0,"scoreValue":null}],
  ["abg normal", "abg", {"ph":7.4,"pco2":40,"hco3":24},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":[],"level":0,"scoreValue":null}],
  ["abg acidemia_no_primary", "abg", {"ph":7.19,"pco2":40,"hco3":24},
    {"score":"Ацидемия без явного первичного нарушения","interpretation":"","recommendation":"Перепроверить показатели и оценить КЩС в динамике.","details":[],"level":3,"scoreValue":null}],
  ["abg acidemia_boundary", "abg", {"ph":7.2,"pco2":40,"hco3":24},
    {"score":"Ацидемия без явного первичного нарушения","interpretation":"","recommendation":"Перепроверить показатели и оценить КЩС в динамике.","details":[],"level":2,"scoreValue":null}],
  ["abg acidemia_735", "abg", {"ph":7.34,"pco2":40,"hco3":24},
    {"score":"Ацидемия без явного первичного нарушения","interpretation":"","recommendation":"Перепроверить показатели и оценить КЩС в динамике.","details":[],"level":2,"scoreValue":null}],
  ["abg normal_735", "abg", {"ph":7.35,"pco2":40,"hco3":24},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":[],"level":0,"scoreValue":null}],
  ["abg normal_745", "abg", {"ph":7.45,"pco2":40,"hco3":24},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":[],"level":0,"scoreValue":null}],
  ["abg alkalemia_warn", "abg", {"ph":7.46,"pco2":40,"hco3":24},
    {"score":"Алкалемия без явного первичного нарушения","interpretation":"","recommendation":"Перепроверить показатели и оценить КЩС в динамике.","details":[],"level":2,"scoreValue":null}],
  ["abg alkalemia_755", "abg", {"ph":7.55,"pco2":40,"hco3":24},
    {"score":"Алкалемия без явного первичного нарушения","interpretation":"","recommendation":"Перепроверить показатели и оценить КЩС в динамике.","details":[],"level":2,"scoreValue":null}],
  ["abg alkalemia_danger", "abg", {"ph":7.56,"pco2":40,"hco3":24},
    {"score":"Алкалемия без явного первичного нарушения","interpretation":"","recommendation":"Перепроверить показатели и оценить КЩС в динамике.","details":[],"level":3,"scoreValue":null}],
  ["abg mixed_acidosis", "abg", {"ph":7.1,"pco2":60,"hco3":20},
    {"score":"Смешанный ацидоз: респираторный и метаболический","interpretation":"","recommendation":"Искать обе причины одновременно: гиповентиляцию (угнетение дыхания, обструкция, усталость) и накопление кислот (лактат, кетоны, уремия, токсины).","details":["Ожидаемое pCO₂ по Winter: 38 ± 2 мм рт. ст. (факт 60)","pCO₂ выше ожидаемого: компенсация неполная или присоединяется респираторный ацидоз"],"level":3,"scoreValue":null}],
  ["abg resp_acidosis", "abg", {"ph":7.25,"pco2":60,"hco3":26},
    {"score":"Респираторный ацидоз","interpretation":"","recommendation":"Оценить вентиляцию: причину гиповентиляции, работу дыхания и необходимость респираторной поддержки.","details":["Ожидаемый HCO₃⁻: при остром — 26,0, при хроническом — 31,0 (факт 26,0)"],"level":2,"scoreValue":null}],
  ["abg met_acidosis", "abg", {"ph":7.2,"pco2":30,"hco3":12},
    {"score":"Метаболический ацидоз","interpretation":"","recommendation":"Уточнить анионный промежуток: при высоком искать лактат, кетоны, уремию, токсины; при нормальном — потери бикарбоната и хлоридную нагрузку.","details":["Ожидаемое pCO₂ по Winter: 26 ± 2 мм рт. ст. (факт 30)","pCO₂ выше ожидаемого: компенсация неполная или присоединяется респираторный ацидоз"],"level":2,"scoreValue":null}],
  ["abg mixed_alkalosis", "abg", {"ph":7.5,"pco2":30,"hco3":30},
    {"score":"Смешанный алкалоз: респираторный и метаболический","interpretation":"","recommendation":"Оценить гипервентиляцию и потери кислот (рвота, дренажи, диуретики) одновременно.","details":["Ожидаемое pCO₂ при метаболическом алкалозе: 42 ± 2 мм рт. ст. (факт 30)"],"level":2,"scoreValue":null}],
  ["abg resp_alkalosis", "abg", {"ph":7.5,"pco2":30,"hco3":24},
    {"score":"Респираторный алкалоз","interpretation":"","recommendation":"Искать гипервентиляцию: боль, гипоксемию, сепсис, поражение ЦНС, избыточную вентиляцию на аппарате.","details":["Ожидаемый HCO₃⁻: при остром — 22,0, при хроническом — 19,5 (факт 24,0)"],"level":2,"scoreValue":null}],
  ["abg met_alkalosis", "abg", {"ph":7.5,"pco2":48,"hco3":36},
    {"score":"Метаболический алкалоз","interpretation":"","recommendation":"Оценить потери хлора и калия, объём внеклеточной жидкости и диуретики.","details":["Ожидаемое pCO₂ при метаболическом алкалозе: 46 ± 2 мм рт. ст. (факт 48)"],"level":2,"scoreValue":null}],
  ["abg comp_resp", "abg", {"ph":7.38,"pco2":55,"hco3":30},
    {"score":"Компенсированный респираторный ацидоз","interpretation":"","recommendation":"Оценить хроническую гиповентиляцию (ХОБЛ, ожирение, слабость дыхательной мускулатуры) и целевые параметры вентиляции.","details":["Ожидаемый HCO₃⁻: при остром — 25,5, при хроническом — 29,3 (факт 30,0)"],"level":0,"scoreValue":null}],
  ["abg comp_met", "abg", {"ph":7.36,"pco2":25,"hco3":14},
    {"score":"Компенсированный метаболический ацидоз","interpretation":"","recommendation":"Найти причину метаболического ацидоза и оценить, адекватна ли компенсация.","details":["Ожидаемое pCO₂ по Winter: 29 ± 2 мм рт. ст. (факт 25)","pCO₂ ниже ожидаемого: присоединяется респираторный алкалоз"],"level":0,"scoreValue":null}],
  ["abg norm_hypercapnia", "abg", {"ph":7.4,"pco2":50,"hco3":24},
    {"score":"pH в норме, pCO₂ повышен","interpretation":"","recommendation":"Оценить вентиляцию и хроническое состояние дыхательной системы.","details":["Ожидаемый HCO₃⁻: при остром — 25,0, при хроническом — 27,5 (факт 24,0)"],"level":0,"scoreValue":null}],
  ["abg norm_hypocapnia", "abg", {"ph":7.4,"pco2":30,"hco3":24},
    {"score":"pH в норме, pCO₂ снижен","interpretation":"","recommendation":"Искать гипервентиляцию и метаболический ацидоз в компенсации.","details":["Ожидаемый HCO₃⁻: при остром — 22,0, при хроническом — 19,5 (факт 24,0)"],"level":0,"scoreValue":null}],
  ["abg norm_lowbicarb", "abg", {"ph":7.4,"pco2":40,"hco3":20},
    {"score":"pH в норме, HCO₃⁻ снижен","interpretation":"","recommendation":"Оценить, не компенсируется ли метаболический ацидоз дыханием.","details":["Ожидаемое pCO₂ по Winter: 38 ± 2 мм рт. ст. (факт 40)"],"level":0,"scoreValue":null}],
  ["abg norm_highbicarb", "abg", {"ph":7.4,"pco2":40,"hco3":28},
    {"score":"pH в норме, HCO₃⁻ повышен","interpretation":"","recommendation":"Искать компенсированный метаболический алкалоз или хроническую гиперкапнию.","details":[],"level":0,"scoreValue":null}],
  ["abg be_path", "abg", {"ph":7.3,"pco2":30,"be":-12},
    {"score":"Метаболический ацидоз","interpretation":"","recommendation":"Уточнить анионный промежуток: при высоком искать лактат, кетоны, уремию, токсины; при нормальном — потери бикарбоната и хлоридную нагрузку.","details":["HCO₃⁻ рассчитан по pH и pCO₂ (уравнение Гендерсона–Хассельбаля): 14,3 ммоль/л","BE: -12,0 ммоль/л — метаболический ацидоз (норма от −2 до +2)","Ожидаемое pCO₂ по Winter: 29 ± 2 мм рт. ст. (факт 30)"],"level":2,"scoreValue":null}],
  ["abg be_acidemia_hh", "abg", {"ph":7.2,"pco2":60,"be":-5.38},
    {"score":"Смешанный ацидоз: респираторный и метаболический","interpretation":"","recommendation":"Искать обе причины одновременно: гиповентиляцию (угнетение дыхания, обструкция, усталость) и накопление кислот (лактат, кетоны, уремия, токсины).","details":["HCO₃⁻ рассчитан по pH и pCO₂ (уравнение Гендерсона–Хассельбаля): 22,7 ммоль/л","BE: -5,4 ммоль/л — метаболический ацидоз (норма от −2 до +2)","Ожидаемый HCO₃⁻: при остром — 26,0, при хроническом — 31,0 (факт 22,7)"],"level":2,"scoreValue":null}],
  ["abg borderline_compensation", "abg", {"ph":7.34,"pco2":46,"be":0},
    {"score":"Респираторный ацидоз","interpretation":"","recommendation":"Оценить вентиляцию: причину гиповентиляции, работу дыхания и необходимость респираторной поддержки.","details":["HCO₃⁻ рассчитан по pH и pCO₂ (уравнение Гендерсона–Хассельбаля): 24,0 ммоль/л","BE: 0,0 ммоль/л — метаболический компонент в норме (норма от −2 до +2)","Ожидаемый HCO₃⁻: при остром — 24,6, при хроническом — 26,1 (факт 24,0)"],"level":2,"scoreValue":null}],
  ["abg compensation_tolerance_boundary", "abg", {"ph":7.25,"pco2":60,"hco3":24},
    {"score":"Респираторный ацидоз","interpretation":"","recommendation":"Оценить вентиляцию: причину гиповентиляции, работу дыхания и необходимость респираторной поддержки.","details":["Ожидаемый HCO₃⁻: при остром — 26,0, при хроническом — 31,0 (факт 24,0)"],"level":2,"scoreValue":null}],
  ["abg compensation_tolerance_exceeded", "abg", {"ph":7.25,"pco2":60,"hco3":23.9},
    {"score":"Смешанный ацидоз: респираторный и метаболический","interpretation":"","recommendation":"Искать обе причины одновременно: гиповентиляцию (угнетение дыхания, обструкция, усталость) и накопление кислот (лактат, кетоны, уремия, токсины).","details":["Ожидаемый HCO₃⁻: при остром — 26,0, при хроническом — 31,0 (факт 23,9)"],"level":2,"scoreValue":null}],
  ["abg be_normal", "abg", {"ph":7.4,"pco2":40,"hco3":24,"be":6},
    {"score":"Несогласованные показатели КЩС","interpretation":"","recommendation":"Перепроверить показатели и оценить КЩС в динамике.","details":["BE: 6,0 ммоль/л — метаболический алкалоз (норма от −2 до +2)","HCO₃⁻ и BE не согласуются — перепроверить показатели."],"level":2,"scoreValue":null}],
  ["abg be_mismatch", "abg", {"ph":7.4,"pco2":40,"hco3":30,"be":-5},
    {"score":"Несогласованные показатели КЩС","interpretation":"","recommendation":"Перепроверить показатели и оценить КЩС в динамике.","details":["BE: -5,0 ммоль/л — метаболический ацидоз (норма от −2 до +2)","HCO₃⁻ и BE не согласуются — перепроверить показатели."],"level":2,"scoreValue":null}],
  ["abg be_boundary_neg", "abg", {"ph":7.4,"pco2":40,"hco3":24,"be":-2},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":["BE: -2,0 ммоль/л — метаболический компонент в норме (норма от −2 до +2)"],"level":0,"scoreValue":null}],
  ["abg be_boundary_pos", "abg", {"ph":7.4,"pco2":40,"hco3":24,"be":2},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":["BE: 2,0 ммоль/л — метаболический компонент в норме (норма от −2 до +2)"],"level":0,"scoreValue":null}],
  ["abg be_below", "abg", {"ph":7.4,"pco2":40,"hco3":24,"be":-2.1},
    {"score":"Несогласованные показатели КЩС","interpretation":"","recommendation":"Перепроверить показатели и оценить КЩС в динамике.","details":["BE: -2,1 ммоль/л — метаболический ацидоз (норма от −2 до +2)","HCO₃⁻ и BE не согласуются — перепроверить показатели."],"level":2,"scoreValue":null}],
  ["abg be_above", "abg", {"ph":7.4,"pco2":40,"hco3":24,"be":2.1},
    {"score":"Несогласованные показатели КЩС","interpretation":"","recommendation":"Перепроверить показатели и оценить КЩС в динамике.","details":["BE: 2,1 ммоль/л — метаболический алкалоз (норма от −2 до +2)","HCO₃⁻ и BE не согласуются — перепроверить показатели."],"level":2,"scoreValue":null}],
  ["abg ag_high", "abg", {"ph":7.2,"pco2":30,"hco3":12,"na":140,"cl":100},
    {"score":"Метаболический ацидоз","interpretation":"Повышенный анионный промежуток","recommendation":"Уточнить анионный промежуток: при высоком искать лактат, кетоны, уремию, токсины; при нормальном — потери бикарбоната и хлоридную нагрузку.","details":["Анионный промежуток: 28 ммоль/л (норма 8–12)","Дельта-отношение: 1,33 (< 0,4 — только нормальный промежуток; 0,4–1 — смешанный ацидоз; 1–2 — чистый высокий промежуток; > 2 — присоединяется метаболический алкалоз)","Ожидаемое pCO₂ по Winter: 26 ± 2 мм рт. ст. (факт 30)","pCO₂ выше ожидаемого: компенсация неполная или присоединяется респираторный ацидоз"],"level":2,"scoreValue":null}],
  ["abg ag_exact12", "abg", {"ph":7.4,"pco2":40,"hco3":24,"na":136,"cl":100},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":["Анионный промежуток: 12 ммоль/л (норма 8–12)"],"level":0,"scoreValue":null}],
  ["abg ag_exact8", "abg", {"ph":7.4,"pco2":40,"hco3":24,"na":132,"cl":100},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":["Анионный промежуток: 8 ммоль/л (норма 8–12)"],"level":0,"scoreValue":null}],
  ["abg ag_low", "abg", {"ph":7.4,"pco2":40,"hco3":24,"na":130,"cl":110},
    {"score":"КЩС в пределах нормы","interpretation":"Низкий анионный промежуток","recommendation":"КЩС в норме, но есть сопутствующие изменения — оценить их и устранить причину.","details":["Анионный промежуток: -4 ммоль/л (норма 8–12)"],"level":0,"scoreValue":null}],
  ["abg ag_alb", "abg", {"ph":7.2,"pco2":30,"hco3":12,"na":140,"cl":100,"alb":20},
    {"score":"Метаболический ацидоз","interpretation":"Повышенный анионный промежуток","recommendation":"Уточнить анионный промежуток: при высоком искать лактат, кетоны, уремию, токсины; при нормальном — потери бикарбоната и хлоридную нагрузку.","details":["Анионный промежуток: 28 ммоль/л (с поправкой на альбумин 20 г/л / 2,0 г/дл — 33)","Дельта-отношение: 1,75 (< 0,4 — только нормальный промежуток; 0,4–1 — смешанный ацидоз; 1–2 — чистый высокий промежуток; > 2 — присоединяется метаболический алкалоз)","Ожидаемое pCO₂ по Winter: 26 ± 2 мм рт. ст. (факт 30)","pCO₂ выше ожидаемого: компенсация неполная или присоединяется респираторный ацидоз"],"level":2,"scoreValue":null}],
  ["abg winter_above", "abg", {"ph":7.3,"pco2":30,"hco3":12},
    {"score":"Метаболический ацидоз","interpretation":"","recommendation":"Уточнить анионный промежуток: при высоком искать лактат, кетоны, уремию, токсины; при нормальном — потери бикарбоната и хлоридную нагрузку.","details":["Ожидаемое pCO₂ по Winter: 26 ± 2 мм рт. ст. (факт 30)","pCO₂ выше ожидаемого: компенсация неполная или присоединяется респираторный ацидоз"],"level":2,"scoreValue":null}],
  ["abg winter_below", "abg", {"ph":7.3,"pco2":20,"hco3":12},
    {"score":"Метаболический ацидоз","interpretation":"","recommendation":"Уточнить анионный промежуток: при высоком искать лактат, кетоны, уремию, токсины; при нормальном — потери бикарбоната и хлоридную нагрузку.","details":["Ожидаемое pCO₂ по Winter: 26 ± 2 мм рт. ст. (факт 20)","pCO₂ ниже ожидаемого: присоединяется респираторный алкалоз"],"level":2,"scoreValue":null}],
  ["abg winter_none", "abg", {"ph":7.3,"pco2":28,"hco3":12},
    {"score":"Метаболический ацидоз","interpretation":"","recommendation":"Уточнить анионный промежуток: при высоком искать лактат, кетоны, уремию, токсины; при нормальном — потери бикарбоната и хлоридную нагрузку.","details":["Ожидаемое pCO₂ по Winter: 26 ± 2 мм рт. ст. (факт 28)"],"level":2,"scoreValue":null}],
  ["abg oxy", "abg", {"ph":7.4,"pco2":40,"hco3":24,"pao2":60,"fio2":100},
    {"score":"КЩС в пределах нормы","interpretation":"Снижена оксигенация (P/F < 300)","recommendation":"КЩС в норме, но есть сопутствующие изменения — оценить их и устранить причину.","details":["P/F: 60 мм рт. ст. (норма > 300)","Градиент A-a: 603 мм рт. ст."],"level":3,"scoreValue":null}],
  ["abg oxy_299", "abg", {"ph":7.4,"pco2":40,"hco3":24,"pao2":299,"fio2":100},
    {"score":"КЩС в пределах нормы","interpretation":"Снижена оксигенация (P/F < 300)","recommendation":"КЩС в норме, но есть сопутствующие изменения — оценить их и устранить причину.","details":["P/F: 299 мм рт. ст. (норма > 300)","Градиент A-a: 364 мм рт. ст."],"level":2,"scoreValue":null}],
  ["abg oxy_300", "abg", {"ph":7.4,"pco2":40,"hco3":24,"pao2":300,"fio2":100},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":["P/F: 300 мм рт. ст. (норма > 300)","Градиент A-a: 363 мм рт. ст."],"level":0,"scoreValue":null}],
  ["abg oxy_200", "abg", {"ph":7.4,"pco2":40,"hco3":24,"pao2":200,"fio2":100},
    {"score":"КЩС в пределах нормы","interpretation":"Снижена оксигенация (P/F < 300)","recommendation":"КЩС в норме, но есть сопутствующие изменения — оценить их и устранить причину.","details":["P/F: 200 мм рт. ст. (норма > 300)","Градиент A-a: 463 мм рт. ст."],"level":2,"scoreValue":null}],
  ["abg oxy_199", "abg", {"ph":7.4,"pco2":40,"hco3":24,"pao2":199,"fio2":100},
    {"score":"КЩС в пределах нормы","interpretation":"Снижена оксигенация (P/F < 300)","recommendation":"КЩС в норме, но есть сопутствующие изменения — оценить их и устранить причину.","details":["P/F: 199 мм рт. ст. (норма > 300)","Градиент A-a: 464 мм рт. ст."],"level":3,"scoreValue":null}],
  ["abg lact_2", "abg", {"ph":7.4,"pco2":40,"hco3":24,"lactate":2},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":["Лактат 2,0 ммоль/л"],"level":0,"scoreValue":null}],
  ["abg lact_201", "abg", {"ph":7.4,"pco2":40,"hco3":24,"lactate":2.01},
    {"score":"КЩС в пределах нормы","interpretation":"Гиперлактатемия","recommendation":"КЩС в норме, но есть сопутствующие изменения — оценить их и устранить причину.","details":["Лактат 2,0 ммоль/л — выше нормы 2,0"],"level":2,"scoreValue":null}],
  ["abg lact_399", "abg", {"ph":7.4,"pco2":40,"hco3":24,"lactate":3.99},
    {"score":"КЩС в пределах нормы","interpretation":"Гиперлактатемия","recommendation":"КЩС в норме, но есть сопутствующие изменения — оценить их и устранить причину.","details":["Лактат 4,0 ммоль/л — выше нормы 2,0"],"level":2,"scoreValue":null}],
  ["abg lact_4", "abg", {"ph":7.4,"pco2":40,"hco3":24,"lactate":4},
    {"score":"КЩС в пределах нормы","interpretation":"Гиперлактатемия","recommendation":"КЩС в норме, но есть сопутствующие изменения — оценить их и устранить причину.","details":["Лактат 4,0 ммоль/л — выше нормы 2,0"],"level":3,"scoreValue":null}],
  ["abg lact_5", "abg", {"ph":7.4,"pco2":40,"hco3":24,"lactate":5},
    {"score":"КЩС в пределах нормы","interpretation":"Гиперлактатемия","recommendation":"КЩС в норме, но есть сопутствующие изменения — оценить их и устранить причину.","details":["Лактат 5,0 ммоль/л — выше нормы 2,0"],"level":3,"scoreValue":null}],
  ["abg combo", "abg", {"ph":7.2,"pco2":30,"hco3":12,"na":140,"cl":100,"alb":20,"lactate":4.5,"pao2":60,"fio2":100},
    {"score":"Метаболический ацидоз","interpretation":"Повышенный анионный промежуток; Снижена оксигенация (P/F < 300); Гиперлактатемия","recommendation":"Уточнить анионный промежуток: при высоком искать лактат, кетоны, уремию, токсины; при нормальном — потери бикарбоната и хлоридную нагрузку.","details":["Анионный промежуток: 28 ммоль/л (с поправкой на альбумин 20 г/л / 2,0 г/дл — 33)","Дельта-отношение: 1,75 (< 0,4 — только нормальный промежуток; 0,4–1 — смешанный ацидоз; 1–2 — чистый высокий промежуток; > 2 — присоединяется метаболический алкалоз)","Ожидаемое pCO₂ по Winter: 26 ± 2 мм рт. ст. (факт 30)","pCO₂ выше ожидаемого: компенсация неполная или присоединяется респираторный ацидоз","P/F: 60 мм рт. ст. (норма > 300)","Градиент A-a: 616 мм рт. ст.","Лактат 4,5 ммоль/л — выше нормы 2,0"],"level":3,"scoreValue":null}],
  ["abg rounding", "abg", {"ph":6.18,"pco2":140.5,"hco3":38.3,"lactate":36.7},
    {"score":"Респираторный ацидоз","interpretation":"Гиперлактатемия","recommendation":"Оценить вентиляцию: причину гиповентиляции, работу дыхания и необходимость респираторной поддержки.","details":["Ожидаемый HCO₃⁻: при остром — 34,1, при хроническом — 59,2 (факт 38,3)","Лактат 36,7 ммоль/л — выше нормы 2,0"],"level":3,"scoreValue":null}],
  ["abg negzero", "abg", {"ph":7.96,"pco2":69.6,"hco3":29.4,"be":-19.9,"na":128,"cl":99,"alb":13,"pao2":310},
    {"score":"Несогласованные показатели КЩС","interpretation":"Низкий анионный промежуток","recommendation":"Перепроверить показатели и оценить КЩС в динамике.","details":["BE: -19,9 ммоль/л — метаболический ацидоз (норма от −2 до +2)","HCO₃⁻ и BE не согласуются — перепроверить показатели.","Анионный промежуток: -0 ммоль/л (с поправкой на альбумин 13 г/л / 1,3 г/дл — 6)","Ожидаемое pCO₂ при метаболическом алкалозе: 42 ± 2 мм рт. ст. (факт 70)"],"level":3,"scoreValue":null}],
  ["abg pco2_45", "abg", {"ph":7.4,"pco2":45,"hco3":24},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":[],"level":0,"scoreValue":null}],
  ["abg pco2_451", "abg", {"ph":7.4,"pco2":45.1,"hco3":24},
    {"score":"pH в норме, pCO₂ повышен","interpretation":"","recommendation":"Оценить вентиляцию и хроническое состояние дыхательной системы.","details":["Ожидаемый HCO₃⁻: при остром — 24,5, при хроническом — 25,8 (факт 24,0)"],"level":0,"scoreValue":null}],
  ["abg pco2_35", "abg", {"ph":7.4,"pco2":35,"hco3":24},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":[],"level":0,"scoreValue":null}],
  ["abg pco2_349", "abg", {"ph":7.4,"pco2":34.9,"hco3":24},
    {"score":"pH в норме, pCO₂ снижен","interpretation":"","recommendation":"Искать гипервентиляцию и метаболический ацидоз в компенсации.","details":["Ожидаемый HCO₃⁻: при остром — 23,0, при хроническом — 21,7 (факт 24,0)"],"level":0,"scoreValue":null}],
  ["abg hco3_22", "abg", {"ph":7.4,"pco2":40,"hco3":22},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":[],"level":0,"scoreValue":null}],
  ["abg hco3_219", "abg", {"ph":7.4,"pco2":40,"hco3":21.9},
    {"score":"pH в норме, HCO₃⁻ снижен","interpretation":"","recommendation":"Оценить, не компенсируется ли метаболический ацидоз дыханием.","details":["Ожидаемое pCO₂ по Winter: 41 ± 2 мм рт. ст. (факт 40)"],"level":0,"scoreValue":null}],
  ["abg hco3_26", "abg", {"ph":7.4,"pco2":40,"hco3":26},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":[],"level":0,"scoreValue":null}],
  ["abg hco3_261", "abg", {"ph":7.4,"pco2":40,"hco3":26.1},
    {"score":"pH в норме, HCO₃⁻ повышен","interpretation":"","recommendation":"Искать компенсированный метаболический алкалоз или хроническую гиперкапнию.","details":[],"level":0,"scoreValue":null}],
  ["abg ag_121", "abg", {"ph":7.4,"pco2":40,"hco3":24,"na":136.1,"cl":100},
    {"score":"КЩС в пределах нормы","interpretation":"Повышенный анионный промежуток","recommendation":"КЩС в норме, но есть сопутствующие изменения — оценить их и устранить причину.","details":["Анионный промежуток: 12 ммоль/л (норма 8–12)"],"level":0,"scoreValue":null}],
  ["abg ag_79", "abg", {"ph":7.4,"pco2":40,"hco3":24,"na":131.9,"cl":100},
    {"score":"КЩС в пределах нормы","interpretation":"Низкий анионный промежуток","recommendation":"КЩС в норме, но есть сопутствующие изменения — оценить их и устранить причину.","details":["Анионный промежуток: 8 ммоль/л (норма 8–12)"],"level":0,"scoreValue":null}],
  ["abg ag_high_normhco3", "abg", {"ph":7.4,"pco2":40,"hco3":24,"na":140,"cl":100},
    {"score":"КЩС в пределах нормы","interpretation":"Повышенный анионный промежуток","recommendation":"КЩС в норме, но есть сопутствующие изменения — оценить их и устранить причину.","details":["Анионный промежуток: 16 ммоль/л (норма 8–12)"],"level":0,"scoreValue":null}],
  ["abg be_mismatch_other", "abg", {"ph":7.4,"pco2":40,"hco3":20,"be":5},
    {"score":"Несогласованные показатели КЩС","interpretation":"","recommendation":"Перепроверить показатели и оценить КЩС в динамике.","details":["BE: 5,0 ммоль/л — метаболический алкалоз (норма от −2 до +2)","HCO₃⁻ и BE не согласуются — перепроверить показатели.","Ожидаемое pCO₂ по Winter: 38 ± 2 мм рт. ст. (факт 40)"],"level":2,"scoreValue":null}],
  ["abg lowbicarb_alkalemia", "abg", {"ph":7.5,"pco2":40,"hco3":20},
    {"score":"Алкалемия без явного первичного нарушения","interpretation":"","recommendation":"Перепроверить показатели и оценить КЩС в динамике.","details":[],"level":2,"scoreValue":null}],
  ["abg fio2_zero", "abg", {"ph":7.4,"pco2":40,"hco3":24,"pao2":60,"fio2":0},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":[],"level":0,"scoreValue":null}],
  ["abg pao2_only", "abg", {"ph":7.4,"pco2":40,"hco3":24,"pao2":60},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":[],"level":0,"scoreValue":null}],
  ["abg fio2_only", "abg", {"ph":7.4,"pco2":40,"hco3":24,"fio2":60},
    {"score":"КЩС в пределах нормы","interpretation":"","recommendation":"Показатели КЩС в норме.","details":[],"level":0,"scoreValue":null}],

  // --- camicu ---
  ["camicu baseline", "camicu", {},
    {"score":"CAM-ICU: отрицательно","interpretation":"Нет острого изменения статуса","recommendation":"Делирия нет. Если состояние изменится — повторить оценку.","details":["Диагноз делирия: 1 + 2 + (3 или 4)."],"level":0,"scoreValue":null}],
  ["camicu deep", "camicu", {"rass":3,"f1":true,"f2":true,"f4":true},
    {"score":"CAM-ICU не проводится","interpretation":"RASS −4 или −5: слишком глубокая седация","recommendation":"Уменьшить седацию, если это безопасно, и повторить оценку при RASS −3 или выше.","details":["При RASS −4 или −5 CAM-ICU не проводится."],"level":2,"scoreValue":null}],
  ["camicu f12_rass0", "camicu", {"f1":true,"f2":true},
    {"score":"CAM-ICU: отрицательно","interpretation":"Нет изменённого сознания и дезорганизованного мышления","recommendation":"Полных критериев нет — это не делирий. Переоценить при сомнениях: флюктуации могут быть пропущены.","details":["Диагноз делирия: 1 + 2 + (3 или 4)."],"level":1,"scoreValue":null}],
  ["camicu f12_rass1", "camicu", {"f1":true,"f2":true,"rass":1},
    {"score":"CAM-ICU: делирий есть","interpretation":"Критерии CAM-ICU выполнены","recommendation":"Устранить обратимые причины: боль, гипоксия, гипоперфузия, седация, инфекция, задержка мочи, электролиты. Оценивать повторно каждую смену.","details":["Диагноз делирия: 1 + 2 + (3 или 4)."],"level":3,"scoreValue":null}],
  ["camicu f124", "camicu", {"f1":true,"f2":true,"f4":true},
    {"score":"CAM-ICU: делирий есть","interpretation":"Критерии CAM-ICU выполнены","recommendation":"Устранить обратимые причины: боль, гипоксия, гипоперфузия, седация, инфекция, задержка мочи, электролиты. Оценивать повторно каждую смену.","details":["Диагноз делирия: 1 + 2 + (3 или 4)."],"level":3,"scoreValue":null}],
  ["camicu f1_only", "camicu", {"f1":true},
    {"score":"CAM-ICU: отрицательно","interpretation":"Невнимательности нет","recommendation":"Делирия нет. Повторить оценку при изменении состояния.","details":["Диагноз делирия: 1 + 2 + (3 или 4)."],"level":0,"scoreValue":null}],
  ["camicu f2_only", "camicu", {"f2":true},
    {"score":"CAM-ICU: отрицательно","interpretation":"Нет острого изменения статуса","recommendation":"Делирия нет. Если состояние изменится — повторить оценку.","details":["Диагноз делирия: 1 + 2 + (3 или 4)."],"level":0,"scoreValue":null}],
  ["camicu rass2_only", "camicu", {"rass":2},
    {"score":"CAM-ICU: отрицательно","interpretation":"Нет острого изменения статуса","recommendation":"Делирия нет. Если состояние изменится — повторить оценку.","details":["Диагноз делирия: 1 + 2 + (3 или 4)."],"level":0,"scoreValue":null}],
  ["camicu rass99_f12", "camicu", {"rass":99,"f1":true,"f2":true},
    {"score":"CAM-ICU: отрицательно","interpretation":"Нет изменённого сознания и дезорганизованного мышления","recommendation":"Полных критериев нет — это не делирий. Переоценить при сомнениях: флюктуации могут быть пропущены.","details":["Диагноз делирия: 1 + 2 + (3 или 4)."],"level":1,"scoreValue":null}],

  // --- cpot ---
  ["cpot baseline", "cpot", {},
    {"score":"Сумма баллов: 0","interpretation":"Боли нет","recommendation":"Оценивать каждые 4 часа и после процедур.","details":[],"level":0,"scoreValue":0}],
  ["cpot sum2", "cpot", {"face":2},
    {"score":"Сумма баллов: 2","interpretation":"Боли нет","recommendation":"Оценивать каждые 4 часа и после процедур.","details":[],"level":0,"scoreValue":2}],
  ["cpot sum3", "cpot", {"face":2,"movement":1},
    {"score":"Сумма баллов: 3","interpretation":"Боль (CPOT > 2)","recommendation":"Проверить анальгезию: устранить причину боли, оценить эффект обезболивания и повторить CPOT через 30 минут.","details":[],"level":2,"scoreValue":3}],
  ["cpot max", "cpot", {"face":2,"movement":2,"tension":2,"vent":2},
    {"score":"Сумма баллов: 8","interpretation":"Боль (CPOT > 2)","recommendation":"Проверить анальгезию: устранить причину боли, оценить эффект обезболивания и повторить CPOT через 30 минут.","details":[],"level":2,"scoreValue":8}],

  // --- bps ---
  ["bps baseline", "bps", {},
    {"score":"Сумма баллов: 3","interpretation":"Боли нет","recommendation":"Оценивать каждые 4 часа и после процедур.","details":[],"level":0,"scoreValue":3}],
  ["bps sum5", "bps", {"face":1,"arms":1},
    {"score":"Сумма баллов: 5","interpretation":"Боли нет","recommendation":"Оценивать каждые 4 часа и после процедур.","details":[],"level":0,"scoreValue":5}],
  ["bps sum6", "bps", {"face":1,"arms":1,"vent":1},
    {"score":"Сумма баллов: 6","interpretation":"Боль (BPS > 5)","recommendation":"Обезболивание с последующей переоценкой через 30 минут.","details":[],"level":2,"scoreValue":6}],
  ["bps max", "bps", {"face":3,"arms":3,"vent":3},
    {"score":"Сумма баллов: 12","interpretation":"Боль (BPS > 5)","recommendation":"Обезболивание с последующей переоценкой через 30 минут.","details":[],"level":2,"scoreValue":12}],

  // --- four ---
  ["four s0", "four", {"eye":4,"motor":4,"brainstem":4,"respiration":4},
    {"score":"Сумма баллов: 0","interpretation":"Нет глазных, моторных и стволовых рефлексов","recommendation":"Оценить смерть мозга по принятому протоколу; проверить седацию, температуру, электролиты.","details":[],"level":3,"scoreValue":0}],
  ["four s8", "four", {"eye":1,"motor":1,"brainstem":2,"respiration":4},
    {"score":"Сумма баллов: 8","interpretation":"Тяжёлое угнетение сознания","recommendation":"Защита дыхательных путей, поиск причины: гипоксия, гипоперфузия, метаболические нарушения, лекарственная депрессия.","details":[],"level":3,"scoreValue":8}],
  ["four s9", "four", {"eye":0,"motor":1,"brainstem":2,"respiration":4},
    {"score":"Сумма баллов: 9","interpretation":"Умеренное угнетение сознания","recommendation":"Оценивать в динамике; проверить действие седации и неврологический статус.","details":[],"level":2,"scoreValue":9}],
  ["four s12", "four", {"eye":0,"motor":0,"brainstem":0,"respiration":4},
    {"score":"Сумма баллов: 12","interpretation":"Умеренное угнетение сознания","recommendation":"Оценивать в динамике; проверить действие седации и неврологический статус.","details":[],"level":2,"scoreValue":12}],
  ["four s13", "four", {"eye":0,"motor":0,"brainstem":0,"respiration":3},
    {"score":"Сумма баллов: 13","interpretation":"Ясное сознание или лёгкое угнетение","recommendation":"Оценивать повторно каждые 4–8 часов.","details":[],"level":0,"scoreValue":13}],
  ["four s16", "four", {},
    {"score":"Сумма баллов: 16","interpretation":"Ясное сознание или лёгкое угнетение","recommendation":"Оценивать повторно каждые 4–8 часов.","details":[],"level":0,"scoreValue":16}],

  // --- nihss ---
  ["nihss s0", "nihss", {},
    {"score":"Сумма баллов: 0","interpretation":"Неврологического дефицита нет","recommendation":"Повторить оценку при изменении состояния.","details":[],"level":0,"scoreValue":0}],
  ["nihss s4", "nihss", {"arm_left":4},
    {"score":"Сумма баллов: 4","interpretation":"Лёгкий инсульт","recommendation":"Оценить показания к реперфузионной терапии по времени от начала симптомов и данным визуализации.","details":[],"level":1,"scoreValue":4}],
  ["nihss s5", "nihss", {"arm_left":4,"ataxia":1},
    {"score":"Сумма баллов: 5","interpretation":"Инсульт средней тяжести","recommendation":"Срочная неврологическая оценка и решение о реперфузии; контроль дыхания, глотания, гликемии.","details":[],"level":2,"scoreValue":5}],
  ["nihss s7", "nihss", {"loc":3,"arm_left":4},
    {"score":"Сумма баллов: 7","interpretation":"Инсульт средней тяжести","recommendation":"Срочная неврологическая оценка и решение о реперфузии; контроль дыхания, глотания, гликемии.","details":[],"level":2,"scoreValue":7}],
  ["nihss s15", "nihss", {"loc":3,"arm_left":4,"arm_right":4,"leg_left":4},
    {"score":"Сумма баллов: 15","interpretation":"Инсульт средней тяжести","recommendation":"Срочная неврологическая оценка и решение о реперфузии; контроль дыхания, глотания, гликемии.","details":[],"level":2,"scoreValue":15}],
  ["nihss s16", "nihss", {"loc":3,"arm_left":4,"arm_right":4,"leg_left":4,"ataxia":1},
    {"score":"Сумма баллов: 16","interpretation":"Тяжёлый инсульт","recommendation":"Оценка риска отёка мозга и геморрагической трансформации; решение о тактике в специализированном центре.","details":[],"level":3,"scoreValue":16}],
  ["nihss s20", "nihss", {"loc":3,"arm_left":4,"arm_right":4,"leg_left":4,"leg_right":4,"ataxia":1},
    {"score":"Сумма баллов: 20","interpretation":"Тяжёлый инсульт","recommendation":"Оценка риска отёка мозга и геморрагической трансформации; решение о тактике в специализированном центре.","details":[],"level":3,"scoreValue":20}],
  ["nihss s21", "nihss", {"loc":3,"arm_left":4,"arm_right":4,"leg_left":4,"leg_right":4,"ataxia":1,"sensory":1},
    {"score":"Сумма баллов: 21","interpretation":"Крайне тяжёлый инсульт","recommendation":"Обсудить прогноз и цели лечения с учётом возраста, коморбидности и воли пациента.","details":[],"level":3,"scoreValue":21}],

  // --- hunthess ---
  ["hunthess g0", "hunthess", {"grade":0},
    {"score":"Hunt-Hess: I","interpretation":"Степень I","recommendation":"Ранняя ангиографическая верификация и обсуждение раннего выключения аневризмы.","details":[],"level":1,"scoreValue":null}],
  ["hunthess g1", "hunthess", {"grade":1},
    {"score":"Hunt-Hess: II","interpretation":"Степень II","recommendation":"Ранняя ангиографическая верификация и обсуждение раннего выключения аневризмы.","details":[],"level":1,"scoreValue":null}],
  ["hunthess g2", "hunthess", {"grade":2},
    {"score":"Hunt-Hess: III","interpretation":"Степень III","recommendation":"Стабилизация состояния, нейропротекция, решение о сроках операции совместно с нейрохирургом.","details":[],"level":2,"scoreValue":null}],
  ["hunthess g3", "hunthess", {"grade":3},
    {"score":"Hunt-Hess: IV","interpretation":"Степень IV","recommendation":"Стабилизация состояния, нейропротекция, решение о сроках операции совместно с нейрохирургом.","details":[],"level":3,"scoreValue":null}],
  ["hunthess g4", "hunthess", {"grade":4},
    {"score":"Hunt-Hess: V","interpretation":"Степень V","recommendation":"Стабилизация состояния, нейропротекция, решение о сроках операции совместно с нейрохирургом.","details":[],"level":3,"scoreValue":null}],

  // --- wfns ---
  ["wfns g3_d0", "wfns", {"gcs":3,"deficit":0},
    {"score":"WFNS: V","interpretation":"ШКГ 3, без очагового дефицита","recommendation":"Тяжёлое состояние: стабилизация, контроль внутричерепного давления, решение о тактике с нейрохирургом.","details":[],"level":3,"scoreValue":null}],
  ["wfns g6_d0", "wfns", {"gcs":6,"deficit":0},
    {"score":"WFNS: V","interpretation":"ШКГ 6, без очагового дефицита","recommendation":"Тяжёлое состояние: стабилизация, контроль внутричерепного давления, решение о тактике с нейрохирургом.","details":[],"level":3,"scoreValue":null}],
  ["wfns g7_d0", "wfns", {"gcs":7,"deficit":0},
    {"score":"WFNS: IV","interpretation":"ШКГ 7, без очагового дефицита","recommendation":"Тяжёлое состояние: стабилизация, контроль внутричерепного давления, решение о тактике с нейрохирургом.","details":[],"level":3,"scoreValue":null}],
  ["wfns g12_d0", "wfns", {"gcs":12,"deficit":0},
    {"score":"WFNS: IV","interpretation":"ШКГ 12, без очагового дефицита","recommendation":"Тяжёлое состояние: стабилизация, контроль внутричерепного давления, решение о тактике с нейрохирургом.","details":[],"level":3,"scoreValue":null}],
  ["wfns g13_d0", "wfns", {"gcs":13,"deficit":0},
    {"score":"WFNS: II","interpretation":"ШКГ 13, без очагового дефицита","recommendation":"Хороший прогноз при раннем вмешательстве; обсудить сроки выключения аневризмы.","details":[],"level":1,"scoreValue":null}],
  ["wfns g13_d1", "wfns", {"gcs":13,"deficit":1},
    {"score":"WFNS: III","interpretation":"ШКГ 13, есть очаговый дефицит","recommendation":"Тяжёлое состояние: стабилизация, контроль внутричерепного давления, решение о тактике с нейрохирургом.","details":[],"level":2,"scoreValue":null}],
  ["wfns g14_d1", "wfns", {"gcs":14,"deficit":1},
    {"score":"WFNS: III","interpretation":"ШКГ 14, есть очаговый дефицит","recommendation":"Тяжёлое состояние: стабилизация, контроль внутричерепного давления, решение о тактике с нейрохирургом.","details":[],"level":2,"scoreValue":null}],
  ["wfns g15_d0", "wfns", {"gcs":15,"deficit":0},
    {"score":"WFNS: I","interpretation":"ШКГ 15, без очагового дефицита","recommendation":"Хороший прогноз при раннем вмешательстве; обсудить сроки выключения аневризмы.","details":[],"level":1,"scoreValue":null}],
  ["wfns g15_d1", "wfns", {"gcs":15,"deficit":1},
    {"score":"WFNS: вне классификации","interpretation":"ШКГ 15 с очаговым дефицитом в WFNS не описана","recommendation":"Ориентироваться на ШКГ, клинику и данные визуализации; сроки выключения аневризмы обсудить с нейрохирургом.","details":[],"level":1,"scoreValue":null}],
  ["wfns g14_4", "wfns", {"gcs":14.4,"deficit":0},
    {"score":"Расчёт недоступен","interpretation":"Введите целые значения для баллов и частоты дыхания.","recommendation":"","details":[],"level":2,"scoreValue":null}],
  ["wfns g14_5", "wfns", {"gcs":14.5,"deficit":0},
    {"score":"Расчёт недоступен","interpretation":"Введите целые значения для баллов и частоты дыхания.","recommendation":"","details":[],"level":2,"scoreValue":null}],

  // --- rotterdam ---
  ["rotterdam best", "rotterdam", {"epidural":1},
    {"score":"Rotterdam CT: 1","interpretation":"Низкий риск","recommendation":"Наблюдение по протоколу, контроль неврологического статуса.","details":[],"level":1,"scoreValue":null}],
  ["rotterdam baseline", "rotterdam", {},
    {"score":"Rotterdam CT: 2","interpretation":"Низкий риск","recommendation":"Наблюдение по протоколу, контроль неврологического статуса.","details":[],"level":1,"scoreValue":null}],
  ["rotterdam s3", "rotterdam", {"epidural":0,"sah":1},
    {"score":"Rotterdam CT: 3","interpretation":"Промежуточный риск","recommendation":"Обсудить с нейрохирургом декомпрессию и мониторинг внутричерепного давления; КТ в динамике.","details":[],"level":2,"scoreValue":null}],
  ["rotterdam s4", "rotterdam", {"cisterns":1,"epidural":0,"sah":1},
    {"score":"Rotterdam CT: 4","interpretation":"Промежуточный риск","recommendation":"Обсудить с нейрохирургом декомпрессию и мониторинг внутричерепного давления; КТ в динамике.","details":[],"level":2,"scoreValue":null}],
  ["rotterdam s5", "rotterdam", {"cisterns":2,"shift":1,"epidural":0,"sah":0},
    {"score":"Rotterdam CT: 5","interpretation":"Высокий риск","recommendation":"Обсудить с нейрохирургом декомпрессию и мониторинг внутричерепного давления; КТ в динамике.","details":[],"level":3,"scoreValue":null}],
  ["rotterdam s6", "rotterdam", {"cisterns":2,"shift":1,"epidural":0,"sah":1},
    {"score":"Rotterdam CT: 6","interpretation":"Высокий риск","recommendation":"Обсудить с нейрохирургом декомпрессию и мониторинг внутричерепного давления; КТ в динамике.","details":[],"level":3,"scoreValue":null}],

  // --- rsbi ---
  ["rsbi baseline", "rsbi", {},
    {"score":"RSBI: 20,0","interpretation":"Благоприятный прогноз успешного отлучения","recommendation":"Провести пробу спонтанного дыхания и оценить кашлевой рефлекс, секрецию и газообмен.","details":["RSBI = ЧД / ДО = 1 / 0,05 л = 20,0","Оценка корректна на спонтанном дыхании (T-образный коннектор или низкое давление поддержки)."],"level":0,"scoreValue":null}],
  ["rsbi j30_500", "rsbi", {"rr":30,"vt":500},
    {"score":"RSBI: 60,0","interpretation":"Благоприятный прогноз успешного отлучения","recommendation":"Провести пробу спонтанного дыхания и оценить кашлевой рефлекс, секрецию и газообмен.","details":["RSBI = ЧД / ДО = 30 / 0,50 л = 60,0","Оценка корректна на спонтанном дыхании (T-образный коннектор или низкое давление поддержки)."],"level":0,"scoreValue":null}],
  ["rsbi b104", "rsbi", {"rr":52,"vt":500},
    {"score":"RSBI: 104,0","interpretation":"Благоприятный прогноз успешного отлучения","recommendation":"Провести пробу спонтанного дыхания и оценить кашлевой рефлекс, секрецию и газообмен.","details":["RSBI = ЧД / ДО = 52 / 0,50 л = 104,0","Оценка корректна на спонтанном дыхании (T-образный коннектор или низкое давление поддержки)."],"level":0,"scoreValue":null}],
  ["rsbi b105", "rsbi", {"rr":52.5,"vt":500},
    {"score":"RSBI: 105,0","interpretation":"Сомнительный прогноз","recommendation":"Повторить пробу через 12–24 часа, корригировать анемию, электролиты, питание, седацию.","details":["RSBI = ЧД / ДО = 53 / 0,50 л = 105,0","Оценка корректна на спонтанном дыхании (T-образный коннектор или низкое давление поддержки)."],"level":2,"scoreValue":null}],
  ["rsbi b106", "rsbi", {"rr":53,"vt":500},
    {"score":"RSBI: 106,0","interpretation":"Сомнительный прогноз","recommendation":"Повторить пробу через 12–24 часа, корригировать анемию, электролиты, питание, седацию.","details":["RSBI = ЧД / ДО = 53 / 0,50 л = 106,0","Оценка корректна на спонтанном дыхании (T-образный коннектор или низкое давление поддержки)."],"level":2,"scoreValue":null}],
  ["rsbi b130", "rsbi", {"rr":65,"vt":500},
    {"score":"RSBI: 130,0","interpretation":"Сомнительный прогноз","recommendation":"Повторить пробу через 12–24 часа, корригировать анемию, электролиты, питание, седацию.","details":["RSBI = ЧД / ДО = 65 / 0,50 л = 130,0","Оценка корректна на спонтанном дыхании (T-образный коннектор или низкое давление поддержки)."],"level":2,"scoreValue":null}],
  ["rsbi b131", "rsbi", {"rr":65.5,"vt":500},
    {"score":"RSBI: 131,0","interpretation":"Высокий риск неудачи отлучения","recommendation":"Продолжить респираторную поддержку и искать причины неэффективного дыхания: слабость мышц, перегрузка объёмом, ателектазы, боль.","details":["RSBI = ЧД / ДО = 66 / 0,50 л = 131,0","Оценка корректна на спонтанном дыхании (T-образный коннектор или низкое давление поддержки)."],"level":3,"scoreValue":null}],
  ["rsbi round", "rsbi", {"rr":42,"vt":1095},
    {"score":"RSBI: 38,4","interpretation":"Благоприятный прогноз успешного отлучения","recommendation":"Провести пробу спонтанного дыхания и оценить кашлевой рефлекс, секрецию и газообмен.","details":["RSBI = ЧД / ДО = 42 / 1,10 л = 38,4","Оценка корректна на спонтанном дыхании (T-образный коннектор или низкое давление поддержки)."],"level":0,"scoreValue":null}],
  ["rsbi round2", "rsbi", {"rr":9.4,"vt":475},
    {"score":"RSBI: 19,8","interpretation":"Благоприятный прогноз успешного отлучения","recommendation":"Провести пробу спонтанного дыхания и оценить кашлевой рефлекс, секрецию и газообмен.","details":["RSBI = ЧД / ДО = 9 / 0,48 л = 19,8","Оценка корректна на спонтанном дыхании (T-образный коннектор или низкое давление поддержки)."],"level":0,"scoreValue":null}],

  // --- rox ---
  ["rox baseline", "rox", {"time":2},
    {"score":"ROX: 142,86","interpretation":"Высокая вероятность успеха","recommendation":"Продолжить высокопоточную терапию и оценивать ROX в динамике; при ухудшении пересмотреть респираторную поддержку.","details":["ROX = (SpO₂ / FiO₂) / ЧД","Время от начала HFNC: 12 ч. Порог неудачи: ROX < 3,85; успех: ROX ≥ 4,88."],"level":0,"scoreValue":null}],
  ["rox j95_50_25", "rox", {"time":2,"spo2":95,"fio2":50,"rr":25},
    {"score":"ROX: 7,60","interpretation":"Высокая вероятность успеха","recommendation":"Продолжить высокопоточную терапию и оценивать ROX в динамике; при ухудшении пересмотреть респираторную поддержку.","details":["ROX = (SpO₂ / FiO₂) / ЧД","Время от начала HFNC: 12 ч. Порог неудачи: ROX < 3,85; успех: ROX ≥ 4,88."],"level":0,"scoreValue":null}],
  ["rox j88_100_35", "rox", {"time":2,"spo2":88,"fio2":100,"rr":35},
    {"score":"ROX: 2,51","interpretation":"Высокий риск неудачи","recommendation":"Обсудить эскалацию респираторной поддержки; не откладывать интубацию при нарастании работы дыхания.","details":["ROX = (SpO₂ / FiO₂) / ЧД","Время от начала HFNC: 12 ч. Порог неудачи: ROX < 3,85; успех: ROX ≥ 4,88."],"level":3,"scoreValue":null}],
  ["rox b488", "rox", {"time":2,"spo2":61,"fio2":50,"rr":25},
    {"score":"ROX: 4,88","interpretation":"Высокая вероятность успеха","recommendation":"Продолжить высокопоточную терапию и оценивать ROX в динамике; при ухудшении пересмотреть респираторную поддержку.","details":["ROX = (SpO₂ / FiO₂) / ЧД","Время от начала HFNC: 12 ч. Порог неудачи: ROX < 3,85; успех: ROX ≥ 4,88."],"level":0,"scoreValue":null}],
  ["rox b480", "rox", {"time":2,"spo2":60,"fio2":50,"rr":25},
    {"score":"ROX: 4,80","interpretation":"Промежуточная зона","recommendation":"Переоценить через 1–2 часа; при ухудшении обсудить переход на НИВЛ или интубацию.","details":["ROX = (SpO₂ / FiO₂) / ЧД","Время от начала HFNC: 12 ч. Порог неудачи: ROX < 3,85; успех: ROX ≥ 4,88."],"level":2,"scoreValue":null}],
  ["rox b385", "rox", {"time":2,"spo2":77,"fio2":50,"rr":40},
    {"score":"ROX: 3,85","interpretation":"Промежуточная зона","recommendation":"Переоценить через 1–2 часа; при ухудшении обсудить переход на НИВЛ или интубацию.","details":["ROX = (SpO₂ / FiO₂) / ЧД","Время от начала HFNC: 12 ч. Порог неудачи: ROX < 3,85; успех: ROX ≥ 4,88."],"level":2,"scoreValue":null}],
  ["rox b380", "rox", {"time":2,"spo2":76,"fio2":50,"rr":40},
    {"score":"ROX: 3,80","interpretation":"Высокий риск неудачи","recommendation":"Обсудить эскалацию респираторной поддержки; не откладывать интубацию при нарастании работы дыхания.","details":["ROX = (SpO₂ / FiO₂) / ЧД","Время от начала HFNC: 12 ч. Порог неудачи: ROX < 3,85; успех: ROX ≥ 4,88."],"level":3,"scoreValue":null}],
  ["rox b390", "rox", {"time":2,"spo2":78,"fio2":50,"rr":40},
    {"score":"ROX: 3,90","interpretation":"Промежуточная зона","recommendation":"Переоценить через 1–2 часа; при ухудшении обсудить переход на НИВЛ или интубацию.","details":["ROX = (SpO₂ / FiO₂) / ЧД","Время от начала HFNC: 12 ч. Порог неудачи: ROX < 3,85; успех: ROX ≥ 4,88."],"level":2,"scoreValue":null}],
  ["rox round1", "rox", {"time":2,"spo2":48.8,"fio2":40,"rr":80},
    {"score":"ROX: 1,53","interpretation":"Высокий риск неудачи","recommendation":"Обсудить эскалацию респираторной поддержки; не откладывать интубацию при нарастании работы дыхания.","details":["ROX = (SpO₂ / FiO₂) / ЧД","Время от начала HFNC: 12 ч. Порог неудачи: ROX < 3,85; успех: ROX ≥ 4,88."],"level":3,"scoreValue":null}],
  ["rox round2", "rox", {"time":2,"spo2":61,"fio2":50,"rr":80},
    {"score":"ROX: 1,53","interpretation":"Высокий риск неудачи","recommendation":"Обсудить эскалацию респираторной поддержки; не откладывать интубацию при нарастании работы дыхания.","details":["ROX = (SpO₂ / FiO₂) / ЧД","Время от начала HFNC: 12 ч. Порог неудачи: ROX < 3,85; успех: ROX ≥ 4,88."],"level":3,"scoreValue":null}],
  ["rox round3", "rox", {"time":2,"spo2":78,"fio2":100,"rr":80},
    {"score":"ROX: 0,98","interpretation":"Высокий риск неудачи","recommendation":"Обсудить эскалацию респираторной поддержки; не откладывать интубацию при нарастании работы дыхания.","details":["ROX = (SpO₂ / FiO₂) / ЧД","Время от начала HFNC: 12 ч. Порог неудачи: ROX < 3,85; успех: ROX ≥ 4,88."],"level":3,"scoreValue":null}],

  // --- hacor ---
  ["hacor baseline", "hacor", {},
    {"score":"Сумма баллов: 0","interpretation":"Низкий риск неудачи НИВЛ","recommendation":"Продолжить НИВЛ и переоценить через 1–2 часа.","details":[],"level":0,"scoreValue":0}],
  ["hacor s5", "hacor", {"hr":1,"ph":1,"gcs":1},
    {"score":"Сумма баллов: 5","interpretation":"Низкий риск неудачи НИВЛ","recommendation":"Продолжить НИВЛ и переоценить через 1–2 часа.","details":[],"level":0,"scoreValue":5}],
  ["hacor s6", "hacor", {"hr":1,"ph":1,"gcs":1,"rr":1},
    {"score":"Сумма баллов: 6","interpretation":"Высокий риск неудачи НИВЛ (HACOR > 5)","recommendation":"Оценить показания к интубации: нарастание работы дыхания, угнетение сознания, неэффективная оксигенация.","details":[],"level":3,"scoreValue":6}],
  ["hacor s14", "hacor", {"ph":3,"gcs":3},
    {"score":"Сумма баллов: 14","interpretation":"Высокий риск неудачи НИВЛ (HACOR > 5)","recommendation":"Оценить показания к интубации: нарастание работы дыхания, угнетение сознания, неэффективная оксигенация.","details":[],"level":3,"scoreValue":14}],

  // --- apgar ---
  ["apgar s0", "apgar", {},
    {"score":"Сумма баллов: 0","interpretation":"Тяжёлое угнетение","recommendation":"Сумма Apgar не определяет необходимость и этапы реанимации. Оценить клиническое состояние новорождённого и действовать по протоколу NRP с учётом ЧСС, дыхания и тонуса.","details":["Apgar — оценка состояния новорождённого, а не руководство по реанимации; решение о помощи принимают по ЧСС, дыханию и тонусу."],"level":3,"scoreValue":0}],
  ["apgar s3", "apgar", {"appearance":1,"pulse":1,"grimace":1,"activity":0,"respiration":0},
    {"score":"Сумма баллов: 3","interpretation":"Тяжёлое угнетение","recommendation":"Сумма Apgar не определяет необходимость и этапы реанимации. Оценить клиническое состояние новорождённого и действовать по протоколу NRP с учётом ЧСС, дыхания и тонуса.","details":["Apgar — оценка состояния новорождённого, а не руководство по реанимации; решение о помощи принимают по ЧСС, дыханию и тонусу."],"level":3,"scoreValue":3}],
  ["apgar s4", "apgar", {"appearance":1,"pulse":1,"grimace":1,"activity":1,"respiration":0},
    {"score":"Сумма баллов: 4","interpretation":"Умеренное угнетение","recommendation":"Оценить клиническое состояние новорождённого (ЧСС, дыхание, тонус). Необходимость и этапы помощи определяются клиническим состоянием и протоколом NRP, а не суммой Apgar.","details":["Apgar — оценка состояния новорождённого, а не руководство по реанимации; решение о помощи принимают по ЧСС, дыханию и тонусу."],"level":2,"scoreValue":4}],
  ["apgar s6", "apgar", {"appearance":2,"pulse":1,"grimace":1,"activity":1,"respiration":1},
    {"score":"Сумма баллов: 6","interpretation":"Умеренное угнетение","recommendation":"Оценить клиническое состояние новорождённого (ЧСС, дыхание, тонус). Необходимость и этапы помощи определяются клиническим состоянием и протоколом NRP, а не суммой Apgar.","details":["Apgar — оценка состояния новорождённого, а не руководство по реанимации; решение о помощи принимают по ЧСС, дыханию и тонусу."],"level":2,"scoreValue":6}],
  ["apgar s7", "apgar", {"appearance":2,"pulse":2,"grimace":1,"activity":1,"respiration":1},
    {"score":"Сумма баллов: 7","interpretation":"Состояние удовлетворительное","recommendation":"Обычный уход, контакт «кожа к коже», наблюдение; при ухудшении оценить состояние и начать помощь по протоколу, не ориентируясь только на сумму Apgar.","details":["Apgar — оценка состояния новорождённого, а не руководство по реанимации; решение о помощи принимают по ЧСС, дыханию и тонусу."],"level":0,"scoreValue":7}],
  ["apgar s10", "apgar", {"appearance":2,"pulse":2,"grimace":2,"activity":2,"respiration":2},
    {"score":"Сумма баллов: 10","interpretation":"Состояние удовлетворительное","recommendation":"Обычный уход, контакт «кожа к коже», наблюдение; при ухудшении оценить состояние и начать помощь по протоколу, не ориентируясь только на сумму Apgar.","details":["Apgar — оценка состояния новорождённого, а не руководство по реанимации; решение о помощи принимают по ЧСС, дыханию и тонусу."],"level":0,"scoreValue":10}],

  // --- silverman ---
  ["silverman s0", "silverman", {},
    {"score":"Сумма баллов: 0","interpretation":"Дыхательных расстройств нет","recommendation":"Наблюдение за дыханием, температура, сатурация.","details":[],"level":0,"scoreValue":0}],
  ["silverman s1", "silverman", {"chest":1},
    {"score":"Сумма баллов: 1","interpretation":"Лёгкие расстройства","recommendation":"Оксигенация по потребности, контроль SpO₂ и ЧДД, оценка в динамике.","details":[],"level":1,"scoreValue":1}],
  ["silverman s3", "silverman", {"chest":1,"intercostal":1,"xiphoid":1},
    {"score":"Сумма баллов: 3","interpretation":"Лёгкие расстройства","recommendation":"Оксигенация по потребности, контроль SpO₂ и ЧДД, оценка в динамике.","details":[],"level":1,"scoreValue":3}],
  ["silverman s4", "silverman", {"chest":2,"intercostal":1,"xiphoid":1},
    {"score":"Сумма баллов: 4","interpretation":"Умеренные расстройства","recommendation":"Рассмотреть респираторную поддержку (CPAP), контроль газов крови и рентгенограмма грудной клетки.","details":[],"level":2,"scoreValue":4}],
  ["silverman s6", "silverman", {"chest":2,"intercostal":2,"xiphoid":1,"nares":1},
    {"score":"Сумма баллов: 6","interpretation":"Умеренные расстройства","recommendation":"Рассмотреть респираторную поддержку (CPAP), контроль газов крови и рентгенограмма грудной клетки.","details":[],"level":2,"scoreValue":6}],
  ["silverman s7", "silverman", {"chest":2,"intercostal":2,"xiphoid":2,"nares":1},
    {"score":"Сумма баллов: 7","interpretation":"Тяжёлые расстройства","recommendation":"Респираторная поддержка и сурфактант по показаниям, перевод в отделение интенсивной терапии новорождённых.","details":[],"level":3,"scoreValue":7}],
  ["silverman s10", "silverman", {"chest":2,"intercostal":2,"xiphoid":2,"nares":2,"grunting":2},
    {"score":"Сумма баллов: 10","interpretation":"Тяжёлые расстройства","recommendation":"Респираторная поддержка и сурфактант по показаниям, перевод в отделение интенсивной терапии новорождённых.","details":[],"level":3,"scoreValue":10}],
];

// ---------------------------------------------------------------------------
// Table-driven Java-oracle checks (all branches and thresholds below).
// ---------------------------------------------------------------------------

for (const [label, tag, overrides, expected] of ORACLE_CASES) {
  test(label, function () {
    check(tag, overrides, expected, label);
  });
}

test('APGAR recommendations use clinical condition, not the sum, for resuscitation', function () {
  const moderate = evaluateRegistered('apgar', {appearance:1, pulse:1, grimace:1, activity:1});
  assert.ok(moderate.recommendation.includes('клиническое состояние'));
  assert.ok(moderate.recommendation.includes('NRP'));
  assert.ok(!moderate.recommendation.includes('Немедленно'));
  assert.ok(moderate.details[0].includes('не руководство по реанимации'));

  const severe = evaluateRegistered('apgar', {});
  assert.ok(severe.recommendation.includes('не определяет'));
  assert.ok(severe.recommendation.includes('клиническое состояние'));
  assert.ok(severe.recommendation.includes('NRP'));
  assert.ok(!severe.recommendation.includes('Немедленно'));
  assert.ok(!severe.recommendation.includes('начать реанимацию'));
  assert.ok(severe.details[0].includes('по ЧСС, дыханию и тонусу'));

  const normal = evaluateRegistered('apgar', {appearance:2, pulse:2, grimace:2, activity:2, respiration:2});
  assert.ok(normal.recommendation.includes('не ориентируясь только на сумму Apgar'));
});

test('ROX applies the time-specific failure threshold from HFNC start', function () {
  const time = Shkala.scaleByTag('rox').fields.find(f => f.id === 'time');
  assert.strictEqual(time.requiredChoice, true);
  assert.deepStrictEqual(time.options, ['2 ч', '6 ч', '12 ч']);

  const values = {spo2: 60, fio2: 50, rr: 40}; // ROX = 3.00
  const at2h = evaluateRegistered('rox', Object.assign({time: 0}, values));
  assert.strictEqual(at2h.interpretation, 'Промежуточная зона');
  assert.strictEqual(at2h.level, Shkala.LEVEL_WARN);
  assert.ok(at2h.details[1].includes('ROX < 2,85'));

  for (const [index, label] of [[1, '6 ч'], [2, '12 ч']]) {
    const later = evaluateRegistered('rox', Object.assign({time: index}, values));
    assert.strictEqual(later.interpretation, 'Высокий риск неудачи', label);
    assert.strictEqual(later.level, Shkala.LEVEL_DANGER, label);
  }
  assert.throws(function () {
    Shkala.evaluators.rox(Shkala.values({}, {}), 0);
  }, /заполните все поля/i);
});

// ---------------------------------------------------------------------------
// Registration, scoreValue contract, coverage and localisation.
// ---------------------------------------------------------------------------

test('all 14 evaluator tags are registered as data-driven scales', function () {
  for (const tag of TAGS) {
    assert.strictEqual(typeof Shkala.evaluators[tag], 'function', tag + ' must have an evaluator');
    const scale = Shkala.scaleByTag(tag);
    assert.ok(scale, tag + ' must exist in meta.js');
    assert.strictEqual(scale.legacy, false, tag + ' must not be a manual/legacy scale');
  }
});

test('oracle table covers all 14 tags', function () {
  const covered = new Set(ORACLE_CASES.map(function (row) { return row[1]; }));
  for (const tag of TAGS) assert.ok(covered.has(tag), 'no oracle cases for ' + tag);
});

test('point scales report scoreValue equal to the headline sum', function () {
  for (const tag of POINT_TAGS) {
    const outcome = evaluateRegistered(tag);
    assert.strictEqual(typeof outcome.scoreValue, 'number', tag + ' scoreValue');
    assert.strictEqual(outcome.score, 'Сумма баллов: ' + outcome.scoreValue, tag + ' headline');
  }
});

test('formula scales do not report a scoreValue', function () {
  for (const tag of FORMULA_TAGS) {
    assert.strictEqual(evaluateRegistered(tag).scoreValue, null, tag + ' scoreValue');
  }
});

test('translated templates keep Java formatting in English', function () {
  Shkala.setLanguage('en');
  try {
    const rsbi = evaluateRegistered('rsbi', {rr: 30, vt: 500});
    assert.strictEqual(rsbi.score, 'RSBI: 60.0');
    assert.strictEqual(rsbi.details[0], 'RSBI = RR / VT = 30 / 0.50 L = 60.0');

    const abg = evaluateRegistered('abg', {ph: 7.30, pco2: 30, hco3: 12, na: 140, cl: 100, alb: 20});
    assert.strictEqual(abg.score, 'Metabolic acidosis');
    assert.strictEqual(abg.interpretation, 'Elevated anion gap');
    assert.ok(abg.details.indexOf('Anion gap: 28 mmol/L (corrected for albumin 20 g/L / 2.0 g/dL — 33)') >= 0);
    assert.ok(abg.details.indexOf('Expected pCO₂ by Winter: 26 ± 2 mmHg (actual 30)') >= 0);

    const rox = evaluateRegistered('rox', {spo2: 61, fio2: 50, rr: 25});
    assert.strictEqual(rox.score, 'ROX: 4.88');
    assert.strictEqual(rox.level, Shkala.LEVEL_NONE);
  } finally {
    Shkala.setLanguage('ru');
  }
});

// ---------------------------------------------------------------------------
// Cross-cutting boundary sweeps: every combination of the small fixed
// point scales must classify exactly by its Java cut-offs.
// ---------------------------------------------------------------------------

function eachCombo(ids, arity, fn) {
  const pick = {};
  (function recurse(i) {
    if (i === ids.length) { fn(pick); return; }
    for (let v = 0; v < arity; v++) {
      pick[ids[i]] = v;
      recurse(i + 1);
    }
  })(0);
}

test('CPOT classifies every 0..8 combination at the >2 cut-off', function () {
  eachCombo(['face', 'movement', 'tension', 'vent'], 3, function (pick) {
    const outcome = evaluateRegistered('cpot', pick);
    const sum = pick.face + pick.movement + pick.tension + pick.vent;
    assert.strictEqual(outcome.scoreValue, sum);
    assert.strictEqual(outcome.interpretation, sum <= 2 ? 'Боли нет' : 'Боль (CPOT > 2)');
    assert.strictEqual(outcome.level, sum <= 2 ? Shkala.LEVEL_NONE : Shkala.LEVEL_WARN);
  });
});

test('BPS classifies every 3..12 combination at the >5 cut-off', function () {
  eachCombo(['face', 'arms', 'vent'], 4, function (pick) {
    const outcome = evaluateRegistered('bps', pick);
    const sum = (pick.face + 1) + (pick.arms + 1) + (pick.vent + 1);
    assert.strictEqual(outcome.scoreValue, sum);
    assert.strictEqual(outcome.interpretation, sum <= 5 ? 'Боли нет' : 'Боль (BPS > 5)');
    assert.strictEqual(outcome.level, sum <= 5 ? Shkala.LEVEL_NONE : Shkala.LEVEL_WARN);
  });
});

test('FOUR covers all 0..16 sums and its 0/8/12/16 bands', function () {
  const points = [4, 3, 2, 1, 0];
  const seen = new Set();
  eachCombo(['eye', 'motor', 'brainstem', 'respiration'], 5, function (pick) {
    const outcome = evaluateRegistered('four', pick);
    const sum = points[pick.eye] + points[pick.motor] + points[pick.brainstem] + points[pick.respiration];
    seen.add(sum);
    assert.strictEqual(outcome.scoreValue, sum);
    assert.strictEqual(outcome.score, 'Сумма баллов: ' + sum);
    if (sum <= 8) {
      assert.strictEqual(outcome.level, Shkala.LEVEL_DANGER);
      assert.strictEqual(outcome.interpretation, sum === 0
        ? 'Нет глазных, моторных и стволовых рефлексов' : 'Тяжёлое угнетение сознания');
    } else if (sum <= 12) {
      assert.strictEqual(outcome.level, Shkala.LEVEL_WARN);
      assert.strictEqual(outcome.interpretation, 'Умеренное угнетение сознания');
    } else {
      assert.strictEqual(outcome.level, Shkala.LEVEL_NONE);
      assert.strictEqual(outcome.interpretation, 'Ясное сознание или лёгкое угнетение');
    }
  });
  assert.strictEqual(seen.size, 17, 'all FOUR sums 0..16 should be reachable');
});

test('APGAR classifies every combination at the 4 and 7 cut-offs', function () {
  eachCombo(['appearance', 'pulse', 'grimace', 'activity', 'respiration'], 3, function (pick) {
    const outcome = evaluateRegistered('apgar', pick);
    const sum = pick.appearance + pick.pulse + pick.grimace + pick.activity + pick.respiration;
    assert.strictEqual(outcome.scoreValue, sum);
    if (sum >= 7) assert.strictEqual(outcome.interpretation, 'Состояние удовлетворительное');
    else if (sum >= 4) assert.strictEqual(outcome.interpretation, 'Умеренное угнетение');
    else assert.strictEqual(outcome.interpretation, 'Тяжёлое угнетение');
    assert.strictEqual(outcome.details.length, 1);
  });
});

test('Silverman-Andersen classifies every combination at the 0/3/6 cut-offs', function () {
  eachCombo(['chest', 'intercostal', 'xiphoid', 'nares', 'grunting'], 3, function (pick) {
    const outcome = evaluateRegistered('silverman', pick);
    const sum = pick.chest + pick.intercostal + pick.xiphoid + pick.nares + pick.grunting;
    assert.strictEqual(outcome.scoreValue, sum);
    if (sum === 0) assert.strictEqual(outcome.level, Shkala.LEVEL_NONE);
    else if (sum <= 3) assert.strictEqual(outcome.level, Shkala.LEVEL_INFO);
    else if (sum <= 6) assert.strictEqual(outcome.level, Shkala.LEVEL_WARN);
    else assert.strictEqual(outcome.level, Shkala.LEVEL_DANGER);
  });
});

test('HACOR classifies every weighted combination at HACOR > 5', function () {
  const hr = [0, 1], ph = [0, 2, 3, 4], gcs = [0, 2, 5, 10], pf = [0, 2, 3, null, 4, 5, 6], rr = [0, 1, 2, null, 3, 4];
  for (let a = 0; a < 2; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++)
    for (let d = 0; d < pf.length; d++) for (let e = 0; e < rr.length; e++) {
      const pick = {hr: a, ph: b, gcs: c, pf: d, rr: e};
      const outcome = evaluateRegistered('hacor', pick);
      if (d === 3 || e === 3) {
        assert.strictEqual(outcome.scoreValue, null);
        assert.match(outcome.score, /требуется уточнение/);
        continue;
      }
      const sum = hr[a] + ph[b] + gcs[c] + pf[d] + rr[e];
      assert.strictEqual(outcome.scoreValue, sum);
      assert.strictEqual(outcome.level, sum <= 5 ? Shkala.LEVEL_NONE : Shkala.LEVEL_DANGER);
  }
});

test('NIHSS requires an explicit answer for every item instead of defaulting to zero', function () {
  const scale = Shkala.scaleByTag('nihss');
  for (const field of scale.fields) {
    assert.strictEqual(field.requiredChoice, true, field.id + ' requiredChoice');
  }
  assert.throws(function () {
    Shkala.evaluators.nihss(Shkala.values({}, {}), 0);
  }, /заполните все поля/i);

  const incomplete = {};
  for (const field of scale.fields) {
    if (field.id !== 'extinction') incomplete[field.id] = 0;
  }
  assert.throws(function () {
    Shkala.evaluators.nihss(Shkala.values(incomplete, {}), 0);
  }, /заполните все поля/i);

  const allZero = {};
  for (const field of scale.fields) allZero[field.id] = 0;
  const outcome = Shkala.outcome(Shkala.evaluators.nihss(Shkala.values(allZero, {}), 0));
  assert.strictEqual(outcome.scoreValue, 0);
  assert.strictEqual(outcome.interpretation, 'Неврологического дефицита нет');
});

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------

if (failures.length) {
  console.error('FAILED ' + failures.length + ' of ' + tests + ' tests');
  for (const f of failures) {
    console.error('\nFAIL: ' + f.name);
    console.error(f.err && f.err.message ? f.err.message : String(f.err));
  }
  process.exitCode = 1;
} else {
  console.log('OK: ' + tests + ' tests passed (' + ORACLE_CASES.length + ' Java-oracle cases + contract/sweep checks)');
}

for (const [field, index] of [['leg_left', 5], ['ataxia', 3], ['dysarthria', 3]]) {
  const outcome = evaluateRegistered('nihss', {[field]: index});
  if (outcome.scoreValue !== null || !outcome.score.includes('неполная оценка'))
    throw new Error('NIHSS UN must suppress the complete score: ' + field);
}
