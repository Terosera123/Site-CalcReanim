# Graph Report - Site  (2026-12-26)

## Corpus Check
- 57 files · ~199,624 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: .webmanifest 1)

## Summary
- 645 nodes · 1111 edges · 51 communities (34 shown, 17 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 40 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0a30e1db`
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
- renderSettingsPage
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
- browser-pwa.mjs
- Porting the Android calculators to the website
- core.js
- Калькулятор Реаниматолога — веб-версия
- test-registration.cjs
- fieldHTML
- modalCloseButton
- test-policies.cjs
- scale-data-a.js
- cdp.mjs
- JSONException
- AGENTS.md
- sw.js
- newline
- ref_path
- audit-i18n.cjs

## God Nodes (most connected - your core abstractions)
1. `icon()` - 23 edges
2. `evaluateRegistered()` - 20 edges
3. `x()` - 18 edges
4. `toast()` - 16 edges
5. `renderCurrent()` - 14 edges
6. `renderScalePage()` - 14 edges
7. `finite()` - 12 edges
8. `closeModal()` - 12 edges
9. `loadFiles()` - 11 edges
10. `fieldWrap()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `Находки, меняющие результат или отбор пациента` --references--> `newsSpo2Scale2()`  [INFERRED]
  CLINICAL_AUDIT.md → js/scale-manual-a.js
- `check()` --calls--> `evaluateRegistered()`  [EXTRACTED]
  tests/test-data-a.cjs → tests/_load.cjs
- `outcome()` --calls--> `evaluateRegistered()`  [EXTRACTED]
  tests/test-data-c.cjs → tests/_load.cjs
- `evaluate()` --calls--> `evaluateRegistered()`  [EXTRACTED]
  tests/test-manual-c.cjs → tests/_load.cjs
- `checkOutcome()` --calls--> `evaluateRegistered()`  [EXTRACTED]
  tests/test-data-b.cjs → tests/_load.cjs

## Import Cycles
- None detected.

## Communities (51 total, 17 thin omitted)

### Community 0 - "browser-all-scales.mjs"
Cohesion: 0.14
Nodes (16): chrome, errors, evaluate(), fillRequired(), getTarget(), META, MIME, pending (+8 more)

### Community 1 - "scale-manual-b.js"
Cohesion: 0.06
Nodes (17): apacheBicarbonateScore(), apacheCreatinineMgDlScore(), apacheHematocritScore(), apacheLeukocyteScore(), apachePhScore(), apachePotassiumScore(), apacheRespiratoryRateScore(), apacheTemperatureScore() (+9 more)

### Community 2 - "app.js"
Cohesion: 0.13
Nodes (33): applyLanguageFromModal(), appPromoHTML(), closeModal(), copyText(), deleteHistoryEntry(), doClearHistory(), downloadFile(), exportCSVFile() (+25 more)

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
Nodes (26): badResponses, choose(), chooseUnit(), chrome, click(), count(), evaluate(), getTarget() (+18 more)

### Community 7 - "test-data-d.cjs"
Cohesion: 0.09
Nodes (21): ALDRETE_FIELDS, APFEL_CASES, APFEL_DETAILS, APFEL_FACTORS, ASA_CASES, assert, checkRtsCase(), EGFR_REC (+13 more)

### Community 8 - "extract_i18n.py"
Cohesion: 0.16
Nodes (10): extract_aliases(), extract_related(), main(), android_unescape(), main(), read_changelog(), read_values(), convert() (+2 more)

### Community 9 - "test-manual-a.cjs"
Cohesion: 0.10
Nodes (15): assert, failures, fieldMap(), GCS_EYE, GCS_MOTOR, GCS_VERBAL, idsOf(), L (+7 more)

### Community 10 - "icon"
Cohesion: 0.37
Nodes (13): footerHTML(), heroStyle(), icon(), renderAllScalesPage(), renderCurrent(), renderHistoryPage(), renderHome(), renderLegalPage() (+5 more)

### Community 11 - "scale-manual-a.js"
Cohesion: 0.09
Nodes (11): Исправления после повторной сверки, Находки, меняющие результат или отбор пациента, Неполные/спорные трактовки без ошибки суммы, Повторная проверка вычислений, Результаты проверки клинических трактовок, Статус на 26.12.2026, Учёт изменений, Что проверено без подтверждённых ошибок подсчёта (+3 more)

### Community 12 - "x"
Cohesion: 0.15
Nodes (27): calculateScale(), clearFormErrors(), collectValues(), cssEscape(), currentRouteHash(), dataSum(), fieldWrap(), findField() (+19 more)

### Community 13 - "renderSettingsPage"
Cohesion: 0.20
Nodes (14): applyTheme(), clearHistorySearch(), clearSettingsSearch(), isDarkNow(), refreshSettingsList(), resetSettingsSelection(), setAllSettings(), setTheme() (+6 more)

### Community 14 - "_load.cjs"
Cohesion: 0.17
Nodes (10): fs, only, oracle, path, buildManualValues(), evaluateRegistered(), makeDataValues(), path (+2 more)

### Community 15 - "search.js"
Cohesion: 0.28
Nodes (14): bestFieldScore(), consider(), buildEntry(), collect(), damerau(), entryFor(), foldLatinAccent(), initialsOf() (+6 more)

### Community 16 - "test-manual-c.cjs"
Cohesion: 0.14
Nodes (9): assert, eq(), evaluate(), failures, GRACE_POINTS, LEVEL, SCALE_FILE, TAGS (+1 more)

### Community 17 - "scale-manual-c.js"
Cohesion: 0.16
Nodes (3): bmiOf(), finite(), unitValue()

### Community 18 - "loadFiles"
Cohesion: 0.15
Nodes (4): loadFiles(), assert, assert, t0

### Community 19 - "test-data-c.cjs"
Cohesion: 0.15
Nodes (9): assert, CHADS_HIGH, CHADS_LOW, CHADS_MODERATE, failures, KILLIP, L, outcome() (+1 more)

### Community 21 - "renderHomeResults"
Cohesion: 0.20
Nodes (12): allScalesSorted(), catStyle(), clearAllSearch(), clearHomeSearch(), emptyStateHTML(), lastReopenableEntry(), relatedFor(), renderAllResults() (+4 more)

### Community 22 - "test-data-b.cjs"
Cohesion: 0.22
Nodes (7): CASES, checkOutcome(), EN_CASES, eq(), failures, same(), TAGS

### Community 23 - "test-data-a.cjs"
Cohesion: 0.20
Nodes (7): assert, check(), failures, FORMULA_TAGS, ORACLE_CASES, POINT_TAGS, TAGS

### Community 24 - "browser-pwa.mjs"
Cohesion: 0.14
Nodes (13): chrome, evaluate(), getTarget(), MIME, pageErrors, pending, profile, ROOT (+5 more)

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
Nodes (8): root, assert, fs, html, manifest, missing, path, sw

### Community 29 - "fieldHTML"
Cohesion: 0.31
Nodes (9): fieldHTML(), fieldPlaceholder(), formatDisplayNumber(), formGroupsHTML(), initialRawValues(), isFieldInitiallyVisible(), labelHTML(), unitButtonHTML() (+1 more)

### Community 30 - "modalCloseButton"
Cohesion: 0.48
Nodes (7): confirmClearHistory(), modalCloseButton(), openChangelog(), openExportModal(), openLanguageModal(), openNoteModal(), showModal()

### Community 31 - "test-policies.cjs"
Cohesion: 0.18
Nodes (8): assert, context, fs, html, path, root, sw, vm

### Community 34 - "cdp.mjs"
Cohesion: 0.20
Nodes (8): [cmd, ...args], evalExpr(), list, pending, send(), target, [vpW, vpH], ws

### Community 48 - "newline"
Cohesion: 0.28
Nodes (9): closeModalAndMaybeOnboarding(), newline(), onboardingDisclaimerHTML(), onboardingLangHTML(), onboardingTermsHTML(), printReport(), renderOnboarding(), showOnboarding() (+1 more)

### Community 49 - "ref_path"
Cohesion: 0.33
Nodes (3): path, {spawnSync}, tests

## Knowledge Gaps
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `evaluateRegistered()` connect `_load.cjs` to `test-manual-b.cjs`, `test-data-d.cjs`, `test-manual-a.cjs`, `test-manual-c.cjs`, `test-data-c.cjs`, `test-data-b.cjs`, `test-data-a.cjs`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Should `browser-all-scales.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.14035087719298245 - nodes in this community are weakly interconnected._
- **Why does `loadFiles()` connect `loadFiles` to `test-data-d.cjs`, `test-manual-a.cjs`, `_load.cjs`, `test-manual-c.cjs`, `test-data-c.cjs`, `test-data-b.cjs`, `test-data-a.cjs`, `test-registration.cjs`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Should `scale-manual-b.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06060606060606061 - nodes in this community are weakly interconnected._
- **Why does `buildManualValues()` connect `_load.cjs` to `test-manual-b.cjs`, `test-manual-a.cjs`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Should `app.js` be split into smaller, more focused modules?**
  _Cohesion score 0.12941176470588237 - nodes in this community are weakly interconnected._
- **Should `store.js` be split into smaller, more focused modules?**
  _Cohesion score 0.12222222222222222 - nodes in this community are weakly interconnected._