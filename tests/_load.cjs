/* Shared Node harness: loads the browser scripts into a global window. */
const path = require('path');

global.window = global;
global.localStorage = {
  _d: {},
  getItem(k) { return Object.prototype.hasOwnProperty.call(this._d, k) ? this._d[k] : null; },
  setItem(k, v) { this._d[k] = String(v); },
  removeItem(k) { delete this._d[k]; },
  clear() { this._d = {}; }
};

const root = path.resolve(__dirname, '..');
require(path.join(root, 'js/i18n-data.js'));
for (const lang of ['en', 'de', 'fr']) require(path.join(root, 'js/i18n-' + lang + '.js'));
require(path.join(root, 'js/icons.js'));
require(path.join(root, 'js/meta.js'));
require(path.join(root, 'js/core.js'));

const Shkala = global.Shkala;
Shkala.setLanguage('ru');

function loadFiles(names) {
  for (const name of names) require(path.join(root, 'js', name));
  return Shkala;
}

/** Build ScaleSpec.Values-like input for a data scale, optionally overriding fields. */
function makeDataValues(tag, overrides = {}) {
  const scale = Shkala.scaleByTag(tag);
  if (!scale) throw new Error('Unknown scale ' + tag);
  const choices = {};
  const numbers = {};
  for (const f of scale.fields || []) {
    if (f.type === 'CHECK') {
      choices[f.id] = overrides[f.id] !== undefined ? (overrides[f.id] ? 1 : 0) : (f.defaultChecked ? 1 : 0);
    } else if (f.type === 'CHOICE') {
      choices[f.id] = overrides[f.id] !== undefined ? Number(overrides[f.id]) : 0;
    } else if (f.type === 'NUMBER') {
      if (overrides[f.id] !== undefined) numbers[f.id] = Number(overrides[f.id]);
      else if (!f.optional) numbers[f.id] = f.min;
    }
  }
  // Allow supplying fields not present in the metadata by id.
  for (const [k, v] of Object.entries(overrides)) {
    if (!(k in choices) && !(k in numbers)) {
      if (typeof v === 'number' && !Number.isInteger(v)) numbers[k] = v;
      else if (typeof v === 'boolean') choices[k] = v ? 1 : 0;
      else if (typeof v === 'number') choices[k] = v;
      else numbers[k] = Number(v);
    }
  }
  return Shkala.values(choices, numbers);
}

function sumFor(scale, values) {
  let total = 0;
  for (const f of scale.fields || []) {
    if (f.type === 'CHECK') {
      if (values.checked(f.id)) total += f.points;
    } else if (f.type === 'CHOICE') {
      const idx = values.choice(f.id);
      if (idx >= 0 && idx < f.optionPoints.length) total += f.optionPoints[idx];
    }
  }
  return total;
}

function evaluateRegistered(tag, overrides = {}) {
  const scale = Shkala.scaleByTag(tag);
  if (!scale) throw new Error('Unknown scale ' + tag);
  let values;
  if (scale.legacy) {
    const def = Shkala.manualScales[tag];
    if (!def) throw new Error('No manual scale registered for ' + tag);
    values = buildManualValues(def, overrides);
    return Shkala.outcome(def.compute(values, {tag: tag}));
  }
  const fn = Shkala.evaluators[tag];
  if (!fn) throw new Error('No evaluator registered for ' + tag);
  values = makeDataValues(tag, overrides);
  return Shkala.outcome(fn(values, sumFor(scale, values)));
}

function buildManualValues(def, overrides = {}) {
  const choices = {};
  const numbers = {};
  for (const f of def.fields || []) {
    if (f.type === 'section' || f.type === 'info') continue;
    if (f.type === 'check') {
      choices[f.id] = overrides[f.id] !== undefined ? (overrides[f.id] ? 1 : 0) : (f.defaultChecked ? 1 : 0);
    } else if (f.type === 'choice') {
      choices[f.id] = overrides[f.id] !== undefined ? Number(overrides[f.id]) : (f.required ? -1 : 0);
    } else if (f.type === 'number') {
      if (overrides[f.id] !== undefined) numbers[f.id] = Number(overrides[f.id]);
      // Empty required numbers are the caller's responsibility (tests should supply them).
    }
  }
  for (const [k, v] of Object.entries(overrides)) {
    if (k in choices || k in numbers) continue;
    if (typeof v === 'number' && Number.isInteger(v)) choices[k] = v;
    else if (typeof v === 'boolean') choices[k] = v ? 1 : 0;
    else numbers[k] = Number(v);
  }
  return Shkala.values(choices, numbers);
}

module.exports = {root, Shkala, loadFiles, makeDataValues, buildManualValues, sumFor, evaluateRegistered};
