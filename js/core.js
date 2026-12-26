/* Shared runtime for the Shkala web app: i18n, formatting, values, registration. */
(function (root) {
  'use strict';

  var Shkala = root.Shkala = root.Shkala || {};
  var I18N = root.ShkalaI18nData || {resources: {}, phrases: {}, changelog: {}, version: '2.2', scaleCount: 62};
  var META = root.ShkalaMeta || {categories: {}, scales: [], related: {}};

  Shkala.i18nData = I18N;
  Shkala.meta = META;
  Shkala.LANGS = ['ru', 'en', 'de', 'fr'];
  Shkala.lang = 'ru';

  Shkala.LEVEL_NONE = 0;
  Shkala.LEVEL_INFO = 1;
  Shkala.LEVEL_WARN = 2;
  Shkala.LEVEL_DANGER = 3;

  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  Shkala.hasOwn = hasOwn;

  /** Current language, persisted by app.js. */
  Shkala.setLanguage = function (lang) {
    Shkala.lang = Shkala.LANGS.indexOf(lang) >= 0 ? lang : 'ru';
    return Shkala.lang;
  };

  Shkala.getLanguage = function () {
    return Shkala.lang || 'ru';
  };

  var languageWaiters = {};
  /** Load a non-active language pack on demand (used by live onboarding switch). */
  Shkala.loadLanguage = function (lang, callback) {
    callback = callback || function () {};
    if (Shkala.LANGS.indexOf(lang) < 0) { callback(false); return; }
    if (lang === 'ru' || (I18N.resources && I18N.resources[lang] && I18N.phrases && I18N.phrases[lang])) {
      callback(true);
      return;
    }
    if (!root.document) { callback(false); return; }
    if (languageWaiters[lang]) { languageWaiters[lang].push(callback); return; }
    languageWaiters[lang] = [callback];
    var script = root.document.createElement('script');
    script.src = 'js/i18n-' + lang + '.js';
    function finish(ok) {
      var callbacks = languageWaiters[lang] || [];
      delete languageWaiters[lang];
      for (var i = 0; i < callbacks.length; i++) callbacks[i](ok);
    }
    script.onload = function () {
      finish(!!(I18N.resources && I18N.resources[lang] && I18N.phrases && I18N.phrases[lang]));
    };
    script.onerror = function () { finish(false); };
    (root.document.head || root.document.body).appendChild(script);
  };

  // Scale modules localise their labels at load time, so this must run before them.
  (function () {
    try {
      var raw = root.localStorage ? root.localStorage.getItem('shkala.settings.v1') : null;
      var saved = raw ? JSON.parse(raw) : {};
      var lang = saved && saved.lang;
      if (Shkala.LANGS.indexOf(lang) < 0) {
        var nav = root.navigator || {};
        lang = String(nav.language || (nav.languages && nav.languages[0]) || 'ru').toLowerCase().split('-')[0];
        if (Shkala.LANGS.indexOf(lang) < 0) lang = 'ru';
      }
      Shkala.setLanguage(lang);
    } catch (e) { /* Russian is the default. */ }
  })();

  /** Translate a Russian literal from the original app code. */
  Shkala.tr = function (ru) {
    if (ru === null || ru === undefined || ru === '') return ru;
    var lang = Shkala.lang;
    if (lang === 'ru') return ru;
    var table = I18N.phrases && I18N.phrases[lang];
    if (table && hasOwn(table, ru) && table[ru]) return table[ru];
    return ru;
  };

  function formatArgs(pattern, args) {
    if (!args || !args.length) return pattern;
    return String(pattern)
      .replace(/%%/g, '\u0000')
      .replace(/%(\d+)\$([sd])/g, function (_, n, kind) {
        var value = args[Number(n) - 1];
        return value === undefined ? '' : String(value);
      })
      .replace(/%([sd])/g, function (_, kind) {
        for (var i = 0; i < args.length; i++) {
          if (typeof args[i] === 'number') return String(args[i]);
        }
        return args.length ? String(args[0]) : '';
      })
      .replace(/\u0000/g, '%');
  }

  Shkala.formatArgs = formatArgs;

  function lookupResource(lang, key) {
    var res = I18N.resources || {};
    if (res[lang] && hasOwn(res[lang], key)) return res[lang][key];
    if (res.ru && hasOwn(res.ru, key)) return res.ru[key];
    return undefined;
  }

  /** Localised Android string resource: r('history_title'), r('result_saved_at', '19:46'). */
  Shkala.r = function (key, a, b, c) {
    var value = lookupResource(Shkala.lang, key);
    if (value === undefined) value = lookupResource('ru', key);
    if (value === undefined) return key;
    if (typeof value === 'object' && !Array.isArray(value)) {
      value = value.other || value.one || Object.values(value)[0] || key;
    }
    if (Array.isArray(value)) return value;
    return formatArgs(value, [a, b, c]);
  };

  var PLURAL_RULES = {
    ru: function (n) {
      var m10 = n % 10, m100 = n % 100;
      if (m10 === 1 && m100 !== 11) return 'one';
      if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'few';
      return 'many';
    },
    en: function (n) { return n === 1 ? 'one' : 'other'; },
    de: function (n) { return n === 1 ? 'one' : 'other'; },
    fr: function (n) { return n === 0 || n === 1 ? 'one' : 'other'; }
  };

  /** Localised plural resource: rp('points', 3) or rp('scale_count_menu', 62). */
  Shkala.rp = function (key, count, a, b) {
    var value = lookupResource(Shkala.lang, key);
    if (value === undefined) value = lookupResource('ru', key);
    if (value === undefined) return key;
    if (typeof value === 'object' && !Array.isArray(value)) {
      var rule = (PLURAL_RULES[Shkala.lang] || PLURAL_RULES.ru)(Number(count));
      value = value[rule] || value.other || value.many || value.one || Object.values(value)[0] || key;
    }
    return formatArgs(value, [count, a, b]);
  };

  Shkala.decimalSeparator = function () {
    return Shkala.lang === 'en' ? '.' : ',';
  };

  function expandExponent(text) {
    if (!/[eE]/.test(text)) return text;
    var parts = text.toLowerCase().split('e');
    var mantissa = parts[0];
    var exp = Number(parts[1]);
    var sign = '';
    if (mantissa.charAt(0) === '-') { sign = '-'; mantissa = mantissa.slice(1); }
    var dot = mantissa.indexOf('.');
    var digits = dot >= 0 ? mantissa.slice(0, dot) + mantissa.slice(dot + 1) : mantissa;
    var point = (dot >= 0 ? dot : mantissa.length) + exp;
    var out;
    if (point <= 0) out = '0.' + '0'.repeat(-point) + digits;
    else if (point >= digits.length) out = digits + '0'.repeat(point - digits.length);
    else out = digits.slice(0, point) + '.' + digits.slice(point);
    return sign + out;
  }

  /**
   * Locale-aware fixed formatting. Java's String.format (which the Android
   * app uses) rounds the shortest decimal representation half-up; JS toFixed
   * rounds the binary value, so 1.265 would become 1.26 instead of 1.27.
   * We reproduce the Java/Android behaviour explicitly.
   */
  Shkala.fmt = function (value, decimals) {
    if (value === null || value === undefined || !isFinite(Number(value))) return '';
    var n = Number(value);
    var d = decimals === undefined ? 1 : Math.max(0, Number(decimals) || 0);
    if (Math.abs(n) >= 1e21) {
      return String(n.toFixed(d)).replace('.', Shkala.decimalSeparator());
    }
    var negative = n < 0 || Object.is(n, -0);
    var plain = expandExponent(Math.abs(n).toString());
    if (plain.indexOf('.') < 0) plain += '.';
    var parts = plain.split('.');
    var intPart = parts[0] || '0';
    var frac = parts[1] || '';
    var kept = frac.slice(0, d).padEnd(d, '0');
    var rest = frac.slice(d);
    var roundUp = rest.length > 0 && rest.charAt(0) >= '5';
    if (roundUp) {
      var digits = (intPart + kept).split('');
      var carry = 1;
      for (var i = digits.length - 1; i >= 0 && carry; i--) {
        var sum = Number(digits[i]) + carry;
        digits[i] = String(sum % 10);
        carry = sum >= 10 ? 1 : 0;
      }
      var joined = (carry ? '1' : '') + digits.join('');
      intPart = joined.slice(0, joined.length - d) || '0';
      kept = d > 0 ? joined.slice(joined.length - d) : '';
    }
    var text = intPart + (d > 0 ? '.' + kept : '');
    if (negative && !/^0(?:\.0*)?$/.test(text)) text = '-' + text;
    return text.replace('.', Shkala.decimalSeparator());
  };

  /** Format and trim trailing zeroes (useful for converted unit values). */
  Shkala.fmtTrim = function (value, decimals) {
    if (value === null || value === undefined || !isFinite(Number(value))) return '';
    var d = decimals === undefined ? 4 : decimals;
    var text = Number(value).toFixed(d);
    if (text.indexOf('.') >= 0) text = text.replace(/\.?0+$/, '');
    if (text === '-0' || text === '') text = '0';
    return text.replace('.', Shkala.decimalSeparator());
  };

  Shkala.round = function (value, decimals) {
    var p = Math.pow(10, decimals || 0);
    return Math.round((Number(value) + Number.EPSILON) * p) / p;
  };

  /**
   * printf-style formatter for translated templates from the Java sources:
   *   S.printf('Клиренс: %.1f мл/мин', 87.3)
   * Supports %s, %d, %f (with precision, flags and optional positional index).
   */
  Shkala.printf = function (template) {
    var args = Array.prototype.slice.call(arguments, 1);
    var auto = 0;
    var text = Shkala.tr(template);
    return String(text).replace(/%%|%(?:(\d+)\$)?([-+ 0#]*)(\d+)?(?:\.(\d+))?([sdf%])/g, function (all, pos, flags, width, precision, kind) {
      if (all === '%%') return '%';
      var value = pos ? args[Number(pos) - 1] : args[auto++];
      var out;
      if (kind === 'f') {
        var digits = precision === undefined ? 6 : Number(precision);
        out = Shkala.fmt(Number(value), digits);
      } else if (kind === 'd') {
        out = String(Math.trunc(Number(value)));
      } else {
        out = value === undefined || value === null ? '' : String(value);
      }
      if (width && out.length < Number(width)) {
        out = (flags.indexOf('-') >= 0 ? out.padEnd(Number(width)) : out.padStart(Number(width)));
      }
      return out;
    });
  };

  /** Parse a user-entered number, accepting both comma and dot. */
  Shkala.parseNumber = function (raw) {
    if (raw === null || raw === undefined) return NaN;
    var text = String(raw).trim().replace(/\s+/g, '').replace(',', '.');
    if (text === '') return NaN;
    if (!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(text)) return NaN;
    return Number(text);
  };

  Shkala.escapeHtml = function (value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  Shkala.uid = function (prefix) {
    var s = (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    return s;
  };

  // Mirrors Units.java: every array's first element is the base unit.
  var UNIT_SETS = {
    weight: [
      {label: 'кг', hint: '70', factor: 1, offset: 0, decimals: 2, key: 'кг'},
      {label: 'lb', hint: '154', factor: 0.45359237, offset: 0, decimals: 2, key: 'lb'}
    ],
    height: [
      {label: 'см', hint: '170', factor: 1, offset: 0, decimals: 2, key: 'см'},
      {label: 'дюймы', hint: '67', factor: 2.54, offset: 0, decimals: 2, key: 'дюймы'}
    ],
    creatinine: [
      {label: 'мкмоль/л', hint: '88', factor: 1, offset: 0, decimals: 2, key: 'мкмоль/л'},
      {label: 'мг/дл', hint: '1.0', factor: 88.4, offset: 0, decimals: 2, key: 'мг/дл'}
    ],
    temperature: [
      {label: '°C', hint: '36.8', factor: 1, offset: 0, decimals: 1, key: '°C'},
      {label: '°F', hint: '98.2', factor: 5 / 9, offset: -32 * 5 / 9, decimals: 1, key: '°F'}
    ],
    bilirubin: [
      {label: 'мкмоль/л', hint: '20', factor: 1, offset: 0, decimals: 2, key: 'мкмоль/л'},
      {label: 'мг/дл', hint: '1.2', factor: 17.1, offset: 0, decimals: 2, key: 'мг/дл'}
    ],
    infusionDrugAmount: [
      {label: 'мг', hint: '4', factor: 1, offset: 0, decimals: 4, key: 'мг'},
      {label: 'мкг', hint: '4000', factor: 0.001, offset: 0, decimals: 4, key: 'мкг'},
      {label: 'г', hint: '0.004', factor: 1000, offset: 0, decimals: 4, key: 'г'}
    ],
    infusionDose: [
      {label: 'мкг/кг/мин', hint: '0.1', factor: 1, offset: 0, decimals: 4, key: 'мкг/кг/мин'},
      {label: 'мкг/кг/ч', hint: '6', factor: 1 / 60, offset: 0, decimals: 4, key: 'мкг/кг/ч'},
      {label: 'мг/кг/ч', hint: '0.1', factor: 1000 / 60, offset: 0, decimals: 4, key: 'мг/кг/ч'}
    ],
    pao2: [
      {label: 'мм рт. ст.', hint: '90', factor: 1, offset: 0, decimals: 1, key: 'мм рт. ст.'},
      {label: 'кПа', hint: '12', factor: 7.50061683, offset: 0, decimals: 1, key: 'кПа'}
    ],
    pco2: [
      {label: 'мм рт. ст.', hint: '40', factor: 1, offset: 0, decimals: 1, key: 'мм рт. ст.'},
      {label: 'кПа', hint: '5.3', factor: 7.50061683, offset: 0, decimals: 1, key: 'кПа'}
    ],
    bloodPressure: [
      {label: 'мм рт. ст.', hint: '120', factor: 1, offset: 0, decimals: 0, key: 'мм рт. ст.'},
      {label: 'кПа', hint: '16', factor: 7.50061683, offset: 0, decimals: 1, key: 'кПа'}
    ],
    albumin: [
      {label: 'г/л', hint: '40', factor: 1, offset: 0, decimals: 0, key: 'г/л'},
      {label: 'г/дл', hint: '4.0', factor: 10, offset: 0, decimals: 1, key: 'г/дл'}
    ],
    hemoglobin: [
      {label: 'г/л', hint: '120', factor: 1, offset: 0, decimals: 0, key: 'г/л'},
      {label: 'г/дл', hint: '12', factor: 10, offset: 0, decimals: 1, key: 'г/дл'}
    ],
    urea: [
      {label: 'ммоль/л', hint: '6.5', factor: 1, offset: 0, decimals: 1, key: 'ммоль/л'},
      {label: 'мг/дл (BUN)', hint: '18', factor: 0.357, offset: 0, decimals: 1, key: 'мг/дл (BUN)'}
    ],
    lactate: [
      {label: 'ммоль/л', hint: '2.0', factor: 1, offset: 0, decimals: 1, key: 'ммоль/л'},
      {label: 'мг/дл', hint: '18', factor: 1 / 9.01, offset: 0, decimals: 1, key: 'мг/дл'}
    ]
  };

  /** Returns a localised copy of a Units.java set. */
  Shkala.unitSet = function (name) {
    var set = UNIT_SETS[name];
    if (!set) return null;
    return set.map(function (u) {
      return Object.assign({}, u, {label: Shkala.tr(u.label)});
    });
  };

  /**
   * Values passed to evaluators. Methods mirror ScaleSpec.Values so the Java
   * formulas port one-to-one:
   *   checked(id), choice(id[, count]), num(id[, fallback]), has(id), hasChoice(id)
   */
  Shkala.values = function (choices, numbers) {
    choices = choices || {};
    numbers = numbers || {};
    return {
      choices: choices,
      numbers: numbers,
      checked: function (id) {
        var v = choices[id];
        return v !== undefined && v !== null && Number(v) !== 0;
      },
      hasChoice: function (id) { return hasOwn(choices, id); },
      choice: function (id, count) {
        var v = choices[id];
        var n = v === undefined || v === null ? 0 : Number(v);
        if (!isFinite(n)) n = 0;
        n = Math.trunc(n);
        if (count !== undefined) return n >= 0 && n < count ? n : 0;
        return n;
      },
      has: function (id) {
        var v = numbers[id];
        return v !== undefined && v !== null && !isNaN(Number(v));
      },
      num: function (id, fallback) {
        var v = numbers[id];
        if (v === undefined || v === null || isNaN(Number(v))) {
          return fallback === undefined ? NaN : fallback;
        }
        return Number(v);
      }
    };
  };

  /** Normalise an evaluator result. */
  Shkala.outcome = function (data) {
    data = data || {};
    return {
      score: data.score || '',
      interpretation: data.interpretation || '',
      recommendation: data.recommendation || '',
      details: Array.isArray(data.details) ? data.details.filter(function (x) { return x !== null && x !== undefined && x !== ''; }) : [],
      level: data.level === undefined ? Shkala.LEVEL_NONE : Number(data.level),
      scoreValue: data.scoreValue === undefined || data.scoreValue === null ? null : Number(data.scoreValue)
    };
  };

  /** Mirrors ScaleSpec.buildResultBody(): score, interpretation, recommendation, details. */
  Shkala.outcomeBody = function (outcome) {
    var lines = [outcome.score];
    if (outcome.interpretation) lines.push(outcome.interpretation);
    if (outcome.recommendation) lines.push(outcome.recommendation);
    (outcome.details || []).forEach(function (line) { if (line) lines.push(line); });
    return lines.join('\n');
  };

  /** Mirrors ScaleSpec.bands(): first band where sum <= upTo, else the last one. */
  Shkala.bands = function (sum, bands) {
    if (!bands || !bands.length) return Shkala.outcome({score: Shkala.tr('Сумма баллов: ') + sum, scoreValue: sum});
    for (var i = 0; i < bands.length; i++) {
      if (sum <= bands[i].upTo) {
        return Shkala.outcome({
          score: Shkala.tr('Сумма баллов: ') + sum,
          interpretation: bands[i].interpretation || '',
          recommendation: bands[i].recommendation || '',
          level: bands[i].level || 0,
          scoreValue: sum
        });
      }
    }
    var last = bands[bands.length - 1];
    return Shkala.outcome({
      score: Shkala.tr('Сумма баллов: ') + sum,
      interpretation: last.interpretation || '',
      recommendation: last.recommendation || '',
      level: last.level || 0,
      scoreValue: sum
    });
  };

  Shkala.evaluators = {};
  Shkala.addEvaluator = function (tag, fn) {
    if (typeof fn !== 'function') throw new Error('Evaluator for ' + tag + ' is not a function');
    Shkala.evaluators[tag] = function (values, sum) {
      var scale = Shkala.scaleByTag(tag);
      if (scale) {
        for (var i = 0; i < scale.fields.length; i++) {
          var field = scale.fields[i];
          if (field.type === 'CHOICE' && field.requiredChoice && !values.hasChoice(field.id)) {
            throw new Error(Shkala.tr('Пожалуйста, заполните все поля'));
          }
        }
      }
      return fn(values, sum);
    };
  };

  Shkala.manualScales = {};
  /** Register a legacy (custom form) scale: {tag, fields, compute, ...}. */
  Shkala.addManualScale = function (def) {
    if (!def || !def.tag) throw new Error('Manual scale needs a tag');
    if (typeof def.compute !== 'function') throw new Error('Manual scale ' + def.tag + ' needs compute()');
    Shkala.manualScales[def.tag] = def;
  };

  Shkala.scaleByTag = function (tag) {
    var scales = META.scales || [];
    for (var i = 0; i < scales.length; i++) if (scales[i].tag === tag) return scales[i];
    return null;
  };

  Shkala.metaScale = function (tag) { return Shkala.scaleByTag(tag); };

  /** Metadata resolved for the current language and UI. */
  Shkala.localizedScale = function (tag) {
    var s = Shkala.scaleByTag(tag);
    if (!s) return null;
    var cat = (META.categories || {})[s.category] || {};
    return {
      tag: s.tag,
      title: Shkala.tr(s.title),
      subtitle: s.legacy ? Shkala.tr(s.subtitle) : Shkala.tr(s.subtitle),
      source: s.source ? Shkala.tr(s.source) : '',
      category: s.category,
      categoryLabel: Shkala.tr(cat.label || s.category),
      eyebrow: Shkala.tr(cat.label || s.category).toLocaleUpperCase(Shkala.lang === 'en' ? 'en' : Shkala.lang === 'de' ? 'de' : Shkala.lang === 'fr' ? 'fr' : 'ru'),
      icon: s.icon,
      hero: s.hero,
      color: s.color,
      soft: s.soft,
      legacy: !!s.legacy,
      fields: s.fields || [],
      aliases: s.aliases || []
    };
  };

  /**
   * Android ScaleOrder: compare titles word by word; Latin words before
   * Cyrillic words; qSOFA is pinned right after SOFA.
   */
  Shkala.sortScaleTitles = function (titles) {
    function sortKey(title) {
      var words = String(title).trim().replace(/\s+/g, ' ').split(' ');
      var qs = false;
      words = words.map(function (w) {
        if (w.length >= 5 && w.slice(0, 5).toLowerCase() === 'qsofa') {
          qs = true;
          return 'SOFA' + w.slice(5);
        }
        return w;
      });
      return words.join(' ') + (qs ? ' q' : '');
    }
    function scriptOf(word) {
      for (var i = 0; i < word.length; i++) {
        var c = word.charCodeAt(i);
        if (/[A-Za-z\u00C0-\u024F]/.test(word[i])) return 0;
        if (/[А-Яа-яЁё]/.test(word[i])) return 1;
      }
      return 1;
    }
    function compareWords(a, b) {
      var sa = scriptOf(a), sb = scriptOf(b);
      if (sa !== sb) return sa - sb;
      return String(a).localeCompare(String(b), Shkala.lang, {sensitivity: 'base'});
    }
    return function (left, right) {
      var lw = sortKey(left).split(/\s+/), rw = sortKey(right).split(/\s+/);
      var n = Math.min(lw.length, rw.length);
      for (var i = 0; i < n; i++) {
        var c = compareWords(lw[i], rw[i]);
        if (c !== 0) return c;
      }
      return lw.length - rw.length;
    };
  };

  Shkala.sortedScales = function () {
    var cmp = Shkala.sortScaleTitles();
    return (META.scales || []).map(function (s) {
      return Object.assign({}, s, {title: Shkala.tr(s.title)});
    }).sort(function (a, b) { return cmp(a.title, b.title); });
  };

  /** ISO-like local date helpers, without depending on locale formatting quirks. */
  Shkala.formatDate = function (time, withYear) {
    var d = new Date(time);
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + (withYear ? '.' + d.getFullYear() : '') +
      ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  };

  Shkala.today = function () {
    var d = new Date();
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Shkala;
  }
})(typeof window !== 'undefined' ? window : globalThis);
