# Porting the Android calculators to the website

The website is a static PWA in `Site/`. The Android app in `app/` is the source
of truth for **calculations, wording, and sources**. We port the logic, not
the Android APIs. All user-facing Russian strings must be wrapped in `tr(...)`
or come from `S.r(...)` so the four-language dictionary keeps working.

## Load order and helpers

`index.html` loads `js/i18n-data.js`, `icons.js`, `meta.js`, `core.js`,
`search.js`, `store.js`, then a tiny bootstrap that activates the saved/browser
language, then the scale files, then `app.js`. Meta must come before core
because core captures the registry at load time, and the language must be set
before the legacy scale files because they localise their labels when they
load. The Node harness in `tests/_load.cjs` mirrors the same order. Scale files
are plain browser scripts with no imports and no bundler; they attach to the
shared global `Shkala` object.

```js
(function () {
  'use strict';
  var S = window.Shkala;
  var tr = S.tr;
  // register evaluators / manual scales
})();
```

Useful helpers (see `js/core.js`):

* `S.tr(ru)` — translates a Russian literal using the app's own phrase dictionary.
  **Wrap every visible literal in `tr()`**, exactly as Java wraps `I18n.tr(...)`.
* `S.r('key', ...args)` / `S.rp('plural_key', count)` — Android string resources
  (`strings.xml` / `strings_ui.xml`) by key; use these for legacy form labels
  and messages where possible.
* `S.fmt(value, decimals)` — locale-aware fixed decimals (`,` in ru/de/fr, `.` in en).
  Mirrors `String.format(Locale.getDefault(), "%.1f", value)`, including Java's
  half-up rounding of the shortest decimal representation.
* `S.printf(template, ...args)` — translated printf-style templates from Java
  (`%.1f`, `%d`, `%s`), using the same Java-compatible rounding.
* `S.fmtTrim(value, decimals)` / `S.round(value, decimals)`.
* `S.unitSet('weight')` — localised `Units.java` sets: `weight`, `height`,
  `creatinine`, `temperature`, `bilirubin`, `infusionDrugAmount`,
  `infusionDose`, `pao2`, `pco2`, `bloodPressure`, `albumin`, `hemoglobin`,
  `urea`, `lactate`. First unit is the base unit.
* `S.values(choices, numbers)` — the `v` object: `checked(id)`, `choice(id[, n])`,
  `num(id[, fallback])`, `has(id)`, `hasChoice(id)`.
* `S.outcome({score, interpretation, recommendation, details, level, scoreValue})`
  — normalises a result. `S.LEVEL_NONE=0`, `INFO=1`, `WARN=2`, `DANGER=3`.
* `S.bands(sum, [{upTo, interpretation, recommendation, level}, ...])` — mirror
  of `ScaleSpec.bands`.
* `S.addEvaluator(tag, fn)` — data-driven scales.
* `S.addManualScale({tag, fields, compute})` — legacy form screens.

`meta.js` already contains all 62 registry entries. **Do not edit**
`core.js`, `meta.js`, `i18n-data.js`, `icons.js`, `app.js`, `index.html` or
the CSS — the lead integrates those. Only create your assigned scale file and
your own test file under `tests/`. Message the lead if a shared helper is
missing; do not silently fork it.

## Data-driven scales (`js/scale-data-*.js`)

`meta.js` already has fields (ids, labels, options, option points, units,
min/max/decimals/defaultChecked/requiredChoice) and the lead computes `sum`
from the Java metadata, exactly like `ScaleSpec.sum`. Port the Java evaluator
(or `.bands(...)` chain) into a function registered by tag:

```js
S.addEvaluator('rsbi', function (v, sum) {
  var rr = v.num('rr');
  var vt = v.num('vt') / 1000.0;
  var rsbi = rr / vt;
  // ... the same branches and strings as RespScales.rsbi()
  return S.outcome({
    score: 'RSBI: ' + S.fmt(rsbi, 1), // build the *exact* Java headline
    interpretation: tr('...'),
    recommendation: tr('...'),
    details: [tr('...'), ...],
    level: S.LEVEL_NONE,
    scoreValue: null
  });
});
```

Rules:

1. **Every one of the 43 data scales needs an evaluator**, including scales
   whose Java source only has `.bands(...)` (e.g. ISTH DIC, Child-Pugh,
   CHA₂DS₂-VASc). Those bands were not exported to `meta.js`; read the Java.
2. Group by tag using the registration function. `sum` is already the integer
   sum of check points + option points, exactly as in Java `ScaleSpec.sum`.
3. `v.choice(id, n)`/`v.choice(id)` returns the selected option index. The
   runtime inserts a placeholder in the UI for `choiceRequired`, but only
   after the user picks an option; missing/required choices are blocked
   before evaluation. A normal (non-required) choice defaults to index 0.
4. `v.num(id)` returns `NaN` for an empty optional field (same as Java).
5. Optional numbers: do not put them in `numbers` unless user entered them.
6. Keep `score`, `interpretation`, `recommendation`, `details` **identical**
   to the Java `Outcome` in Russian (the baseline oracle checks them).
   Use `S.fmt` where Java uses `String.format(Locale.getDefault(), ...)`.
   Watch out for decimal commas/formatting and `ScoreText`-like plural strings.
7. Use `scoreValue` only where Java passes a score value to `Outcome`
   (`ScaleSpec.score` / `S.bands` sets it to `sum`; `new Outcome(..., sum)` etc.).
   Otherwise omit or pass `null`.
8. `S.bands(sum, [...])` sets the headline `"Сумма баллов: N"` and `scoreValue`.
   If Java's band evaluator also adds details or custom headlines, return a
   full `S.outcome(...)` instead.

### Verifying a data-scale port

`tests/check-data-baseline.cjs` loads all existing data files and compares
each evaluator with the Java baseline oracle (`data/oracle-blank.json`, produced
by actually running the original Java registry). Run:

```powershell
node tests/check-data-baseline.cjs abg camicu cpot
```

It must print `match` for your tags. This baseline covers only minimum inputs,
so port the branches carefully from Java and add your own assertions for
clinical thresholds, mirroring the relevant JUnit tests (`NewScalesTest.java`,
`AbgScaleTest.java`, `ScaleTestSupport.java`, etc.).

## Legacy / manual form scales (`js/scale-manual-*.js`)

Legacy screens are defined by an Activity + layout + calculator + string
resources. Build one `S.addManualScale({...})` per tag. `meta.js` already
contains title/subtitle/category/icon/hero/colors; your registration supplies
the form fields and `compute`.

```js
S.addManualScale({
  tag: 'glasgow',
  fields: [
    {type: 'check', id: 'pupils', label: tr('Зрачковый рефлекс (GCS-P)'), style: 'switch'},
    {type: 'choice', id: 'eye', label: tr('Открытие глаз:'), required: true,
     placeholder: tr('Выберите вариант'), options: [...], style: 'select'},
    {type: 'choice', id: 'pupilReaction', label: ..., required: true,
     when: function (v) { return v.checked('pupils'); },
     options: [...], style: 'radio'},
    {type: 'number', id: 'weight', label: tr('Вес'), unit: 'кг', min: 20, max: 300,
     decimals: 1, units: S.unitSet('weight'), unitPrefKey: 'UNIT_WEIGHT'}
  ],
  compute: function (v) {
    // values are in base units; required fields are present; validate custom rules
    return S.outcome({score: ..., interpretation: ..., recommendation: ...,
      details: [...], level: ..., scoreValue: ...});
  }
});
```

Field schema (all labels are already localised by calling `tr()`/`S.r()` at
script load; the page reloads on language change):

* `{type: 'section', label}` — group heading (optional `hint`).
* `{type: 'info', text, tone?}` — informational paragraph (`tone`: info/warning/danger/success).
* `{type: 'check', id, label, defaultChecked?, style?: 'switch'}` — checkbox/switch.
  `v.checked(id)` is boolean. IDs are yours; keep them short and stable.
* `{type: 'choice', id, label, options: [...], required?, placeholder?, style?: 'select'|'radio'}`.
  `v.choice(id, options.length)` returns the index (0-based). Non-required
  choices default to 0; required choices show a placeholder and block calculate.
  For radio group layout (e.g. RASS), set `style: 'radio'`.
* `{type: 'number', id, label, unit?, placeholder?, min?, max?, decimals?, optional?,
  units?, unitPrefKey?, hint?}`. With `units`, the UI shows a unit toggle and
  `compute` receives the value in the **base** unit (first set entry), mirroring
  `UnitField.valueInBase()`. `min`/`max` are also in base units. For fields
  without a toggle, `unit` is only the suffix/hint; no conversion happens.
  Use `S.unitSet(...)` for `units` and set a stable `unitPrefKey` (e.g.
  `'UNIT_WEIGHT'`, `'UNIT_HEIGHT'`, `'UNIT_CREATININE'`) to remember the choice.
  `placeholder` is optional; if absent the runtime uses a sensible translated hint.
* `when: function (values) { return ...; }` on any field — hide/reveal conditional
  fields (e.g. pupil reaction when the GCS-P switch is on). Hidden fields are
  ignored for validation. The runtime re-evaluates visibility on control changes.
* You can add `intro` or top-level `source` in the registration; the lead will
  render it. `source` should mirror the Android screen's `ScoreSourceView`
  text (localisable only if present in assets; otherwise Russian source is fine).

`compute(v)` receives the same helper API. Required fields are guaranteed
filled and in range; optional numbers may be `NaN`. For custom validation,
throw `new Error(tr('...'))` — the runtime shows that message instead of a
result. Return `S.outcome(...)`:

* `score` — the large headline (e.g. `tr('Сумма баллов: ') + sum`,
  `'RSBI: 60,0'`, `tr('Оценка по ШКГ: ') + total`).
* `interpretation` — main clinical meaning/risk line.
* `recommendation` — recommendation/caveat.
* `details` — array of extra lines (calculation notes, component points...).
* `level` — `S.LEVEL_NONE/INFO/WARN/DANGER` matching Android colour logic.
* `scoreValue` — integer score if applicable, otherwise null/omitted.

The runtime builds the history body as `score\ninterpretation\nrecommendation\ndetails`.
`scoreValue` is only for analytics/history; it does not have to exist.

### Verifying a manual port

Read the Activity's calculation/update code, the calculator class, the layout,
and the relevant tests (`GcsCalculatorTest`, `News2CalculatorTest`,
`ManualCalcScreensRegressionTest`, etc.). Create `tests/test-manual-a.cjs`
(etc.) using `tests/_load.cjs` (`evaluateRegistered(tag, overrides)` /
`buildManualValues(def, overrides)`), assert key branches, boundary values,
the outcome fields, and the default/required field behaviour. Run it with
Node. The lead will also test the forms in a browser.

Do not:

* change calculation thresholds or wording to "improve" them;
* put patient identifiers in history (not relevant to computation);
* show treatment orders — keep the app's cautious wording;
* use `eval`, external libraries, network calls, or ES module syntax;
* edit files outside your scope.

## Android source map (legacy)

| Tag | Activity | Layout | Calculator |
|---|---|---|---|
| glasgow | `GcsActivity.java` | `activity_gcs.xml` | `GcsCalculator.java` |
| qsofa | `MainActivityqSOFA.java` | `activity_main_qsofa.xml` | `QsofaCalculator.java` |
| curb | `MainActivityCurb65.java` | `activity_main_curb65.xml` | `Curb65Calculator.java` |
| rass | `MainActivityRass.java` | `activity_main_rass.xml` | `RassCalculator.java` |
| heart | `MainActivityHeart.java` | `activity_main_heart.xml` | `HeartCalculator.java` |
| news2 | `MainActivityNews2.java` | `activity_main_news2.xml` | `News2Calculator.java` |
| pews | `MainActivityPEWS.java` | `activity_main_pews.xml` | `PewsCalculator.java` |
| apache | `MainActivityApachetwo.java` | `activity_main_apache_two.xml` | `ApacheIiCalculator.java` |
| saps | `MainActivitySaps.java` | `activity_main_saps.xml` | `SapsIiCalculator.java` |
| sofa | `MainActivitysofa.java` | `activity_main_sofa.xml` | `SofaCalculator.java` |
| mods | `MainActivitymods.java` | `activity_main_mods.xml` | `ModsCalculator.java` |
| smartcop | `MainActivitySmartCop.java` | `activity_main_smartcop.xml` | `SmartCopCalculator.java` |
| port | `MainActivityPort.java` | `activity_main_port.xml` | `PsiCalculator.java` |
| caprini | `MainActivityCaprini.java` | `activity_main_caprini.xml` | `CapriniCalculator.java` |
| goldman | `MainActivityGoldman.java` | `activity_main_goldman.xml` | `GoldmanCalculator.java` |
| grace | `MainActivityGrace.java` | `activity_main_grace.xml` | `GraceCalculator.java` |
| bmi | `MainActivityBMI.java` | `activity_main_bmi.xml` | `BmiCalculator.java` |
| skf | `SKFActivity.java` | `activity_main_skf.xml` | `SkfCalculator.java` |
| infusion | `InfusionCalcActivity.java` | `activity_infusion_calc.xml` | `InfusionCalculator.java` |

Also useful: `res/values/strings.xml` and `res/values/strings_ui.xml` (Russian
labels/messages), `assets/i18n/en.json` etc. (translations of code literals),
and `app/src/test/java/com/example/shkalakomglazgo/` (behavioural specs).
