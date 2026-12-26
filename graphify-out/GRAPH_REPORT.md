# Graph Report - Site  (2026-12-26)

## Corpus Check
- 58 files · ~201,116 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: .webmanifest 1)

## Summary
- 655 nodes · 1131 edges · 49 communities (33 shown, 16 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 40 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `dc093fc4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- browser-all-scales.mjs
- scale-manual-b.js
- app.js
- store.js
- test-manual-b.cjs
- DumpScales.java
- browser-smoke.mjs
- test-data-d.cjs
- extract_i18n.py
- test-manual-a.cjs
- icon
- scale-manual-a.js
- x
- isDarkNow
- _load.cjs
- search.js
- test-manual-c.cjs
- scale-manual-c.js
- loadFiles
- test-data-c.cjs
- JSONObject
- renderHomeResults
- test-data-b.cjs
- test-data-a.cjs
- history-pdf.js
- Porting the Android calculators to the website
- core.js
- Калькулятор Реаниматолога — веб-версия
- test-registration.cjs
- app.js
- modalCloseButton
- test-policies.cjs
- scale-data-a.js
- shareText
- JSONException
- AGENTS.md
- sw.js
- ref_path

## God Nodes (most connected - your core abstractions)
1. `icon()` - 23 edges
2. `x()` - 21 edges
3. `evaluateRegistered()` - 20 edges
4. `toast()` - 17 edges
5. `renderScalePage()` - 14 edges
6. `renderCurrent()` - 14 edges
7. `closeModal()` - 13 edges
8. `finite()` - 12 edges
9. `evaluate()` - 11 edges
10. `loadFiles()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `Находки, меняющие результат или отбор пациента` --references--> `newsSpo2Scale2()`  [INFERRED]
  CLINICAL_AUDIT.md → js/scale-manual-a.js
- `check()` --calls--> `evaluateRegistered()`  [EXTRACTED]
  tests/test-data-a.cjs → tests/_load.cjs
- `expectOutcome()` --calls--> `evaluateRegistered()`  [EXTRACTED]
  tests/test-manual-a.cjs → tests/_load.cjs
- `checkOutcome()` --calls--> `evaluateRegistered()`  [EXTRACTED]
  tests/test-data-b.cjs → tests/_load.cjs
- `outcome()` --calls--> `evaluateRegistered()`  [EXTRACTED]
  tests/test-data-c.cjs → tests/_load.cjs

## Import Cycles
- None detected.

## Communities (49 total, 16 thin omitted)

### Community 0 - "browser-all-scales.mjs"
Cohesion: 0.06
Nodes (37): chrome, errors, evaluate(), fillRequired(), getTarget(), META, MIME, pending (+29 more)

### Community 1 - "scale-manual-b.js"
Cohesion: 0.06
Nodes (17): apacheBicarbonateScore(), apacheCreatinineMgDlScore(), apacheHematocritScore(), apacheLeukocyteScore(), apachePhScore(), apachePotassiumScore(), apacheRespiratoryRateScore(), apacheTemperatureScore() (+9 more)

### Community 2 - "app.js"
Cohesion: 0.16
Nodes (21): applyLanguageFromModal(), closeModal(), deleteHistoryEntry(), doClearHistory(), downloadFile(), exportCSVFile(), exportHistoryPdf(), exportJSONFile() (+13 more)

### Community 3 - "store.js"
Cohesion: 0.12
Nodes (32): addHistory(), cleanEntry(), clearHistory(), csvField(), defaultSettings(), exportEntry(), exportJSON(), fingerprint() (+24 more)

### Community 4 - "test-manual-b.cjs"
Cohesion: 0.08
Nodes (26): apache(), apacheScore(), assert, eq(), expectError(), failures, GCS_BY_SUM, GCS_EYE (+18 more)

### Community 5 - "DumpScales.java"
Cohesion: 0.12
Nodes (5): R, color, drawable, DumpOracle, DumpScales

### Community 6 - "browser-smoke.mjs"
Cohesion: 0.12
Nodes (27): badResponses, choose(), chooseUnit(), chrome, click(), count(), evaluate(), getTarget() (+19 more)

### Community 7 - "test-data-d.cjs"
Cohesion: 0.09
Nodes (21): ALDRETE_FIELDS, APFEL_CASES, APFEL_DETAILS, APFEL_FACTORS, ASA_CASES, assert, checkRtsCase(), EGFR_REC (+13 more)

### Community 8 - "extract_i18n.py"
Cohesion: 0.16
Nodes (10): extract_aliases(), extract_related(), main(), android_unescape(), main(), read_changelog(), read_values(), convert() (+2 more)

### Community 9 - "test-manual-a.cjs"
Cohesion: 0.10
Nodes (16): assert, expectOutcome(), failures, fieldMap(), GCS_EYE, GCS_MOTOR, GCS_VERBAL, idsOf() (+8 more)

### Community 10 - "icon"
Cohesion: 0.34
Nodes (14): footerHTML(), heroStyle(), icon(), renderAllScalesPage(), renderCurrent(), renderHistoryPage(), renderHome(), renderLegalPage() (+6 more)

### Community 11 - "scale-manual-a.js"
Cohesion: 0.09
Nodes (11): Исправления после повторной сверки, Находки, меняющие результат или отбор пациента, Неполные/спорные трактовки без ошибки суммы, Повторная проверка вычислений, Результаты проверки клинических трактовок, Статус на 26.12.2026, Учёт изменений, Что проверено без подтверждённых ошибок подсчёта (+3 more)

### Community 12 - "x"
Cohesion: 0.17
Nodes (24): calculateScale(), clearFormErrors(), collectValues(), cssEscape(), currentRouteHash(), dataSum(), fieldWrap(), findField() (+16 more)

### Community 13 - "isDarkNow"
Cohesion: 0.47
Nodes (6): applyTheme(), isDarkNow(), setTheme(), themeMode(), themeStateText(), updateThemeControls()

### Community 14 - "_load.cjs"
Cohesion: 0.12
Nodes (13): fs, only, oracle, path, buildManualValues(), evaluateRegistered(), makeDataValues(), path (+5 more)

### Community 15 - "search.js"
Cohesion: 0.28
Nodes (14): bestFieldScore(), consider(), buildEntry(), collect(), damerau(), entryFor(), foldLatinAccent(), initialsOf() (+6 more)

### Community 16 - "test-manual-c.cjs"
Cohesion: 0.15
Nodes (8): assert, eq(), failures, GRACE_POINTS, LEVEL, SCALE_FILE, TAGS, throwsMessage()

### Community 17 - "scale-manual-c.js"
Cohesion: 0.16
Nodes (3): bmiOf(), finite(), unitValue()

### Community 18 - "loadFiles"
Cohesion: 0.17
Nodes (4): loadFiles(), assert, assert, t0

### Community 19 - "test-data-c.cjs"
Cohesion: 0.17
Nodes (8): assert, CHADS_HIGH, CHADS_LOW, CHADS_MODERATE, failures, KILLIP, L, TAGS

### Community 21 - "renderHomeResults"
Cohesion: 0.15
Nodes (18): allScalesSorted(), catStyle(), clearAllSearch(), clearHistorySearch(), clearHomeSearch(), clearSettingsSearch(), emptyStateHTML(), refreshSettingsList() (+10 more)

### Community 22 - "test-data-b.cjs"
Cohesion: 0.22
Nodes (7): CASES, checkOutcome(), EN_CASES, eq(), failures, same(), TAGS

### Community 23 - "test-data-a.cjs"
Cohesion: 0.20
Nodes (7): assert, check(), failures, FORMULA_TAGS, ORACLE_CASES, POINT_TAGS, TAGS

### Community 24 - "history-pdf.js"
Cohesion: 0.39
Nodes (7): finishPage(), line(), makePdf(), append(), object(), paragraph(), startPage()

### Community 25 - "Porting the Android calculators to the website"
Cohesion: 0.20
Nodes (8): I18n, Android source map (legacy), Data-driven scales (`js/scale-data-*.js`), Legacy / manual form scales (`js/scale-manual-*.js`), Load order and helpers, Porting the Android calculators to the website, Verifying a data-scale port, Verifying a manual port

### Community 26 - "core.js"
Cohesion: 0.24
Nodes (4): compareWords(), hasOwn(), lookupResource(), scriptOf()

### Community 27 - "Калькулятор Реаниматолога — веб-версия"
Cohesion: 0.20
Nodes (9): Возможности, Дизайн, Запуск, Как это устроено, Калькулятор Реаниматолога — веб-версия, Обновление из Android-проекта, Проверка, Структура (+1 more)

### Community 28 - "test-registration.cjs"
Cohesion: 0.22
Nodes (7): assert, fs, html, manifest, missing, path, sw

### Community 29 - "app.js"
Cohesion: 0.13
Nodes (30): appPromoHTML(), closeModalAndMaybeOnboarding(), fieldHTML(), fieldPlaceholder(), finishOnboarding(), formatDisplayNumber(), formGroupsHTML(), fromBase() (+22 more)

### Community 30 - "modalCloseButton"
Cohesion: 0.48
Nodes (7): confirmClearHistory(), modalCloseButton(), openChangelog(), openExportModal(), openLanguageModal(), openNoteModal(), showModal()

### Community 31 - "test-policies.cjs"
Cohesion: 0.18
Nodes (8): assert, context, fs, html, path, root, sw, vm

### Community 34 - "shareText"
Cohesion: 0.40
Nodes (5): copyText(), legacyCopy(), shareCurrentResult(), shareHistoryEntry(), shareText()

### Community 49 - "ref_path"
Cohesion: 0.40
Nodes (3): path, {spawnSync}, tests

## Knowledge Gaps
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `evaluateRegistered()` connect `_load.cjs` to `test-manual-b.cjs`, `test-data-d.cjs`, `test-manual-a.cjs`, `test-manual-c.cjs`, `test-data-c.cjs`, `test-data-b.cjs`, `test-data-a.cjs`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Should `browser-all-scales.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.05585106382978723 - nodes in this community are weakly interconnected._
- **Why does `loadFiles()` connect `loadFiles` to `test-data-d.cjs`, `test-manual-a.cjs`, `_load.cjs`, `test-manual-c.cjs`, `test-data-c.cjs`, `test-data-b.cjs`, `test-data-a.cjs`, `test-registration.cjs`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Should `scale-manual-b.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06060606060606061 - nodes in this community are weakly interconnected._
- **Why does `buildManualValues()` connect `_load.cjs` to `test-manual-b.cjs`, `test-manual-a.cjs`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Should `store.js` be split into smaller, more focused modules?**
  _Cohesion score 0.12222222222222222 - nodes in this community are weakly interconnected._
- **Should `test-manual-b.cjs` be split into smaller, more focused modules?**
  _Cohesion score 0.0846774193548387 - nodes in this community are weakly interconnected._