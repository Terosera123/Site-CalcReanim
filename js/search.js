/* Search over scale metadata: typos, glued spelling, wrong keyboard layout. */
(function (root) {
  'use strict';
  var S = root.Shkala;

  var SUB = {'₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9'};
  var SUP = {'⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9'};
  var EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.";
  var RU = 'йцукенгшщзхъфывапролджэячсмитьбю';

  function foldLatinAccent(ch) {
    var code = ch.charCodeAt(0);
    // Only Latin diacritics are folded; Cyrillic й must stay й.
    if (code < 0x00C0 || code > 0x024F) return ch;
    return ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function normalize(raw) {
    var text = String(raw === null || raw === undefined ? '' : raw).toLowerCase();
    var out = '';
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (c === 'ё') c = 'е';
      if (SUB[c]) c = SUB[c];
      if (SUP[c]) c = SUP[c];
      c = foldLatinAccent(c);
      out += c;
    }
    return out.replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
  }

  function wordsOf(text) {
    var norm = normalize(text);
    return norm ? norm.split(' ') : [];
  }

  function initialsOf(title) {
    return wordsOf(title).map(function (w) { return w[0] || ''; }).join('');
  }

  function swapLayout(word) {
    if (!word || !/^[a-zа-яё]+$/i.test(word)) return null;
    var lower = word.toLowerCase();
    var from, to, out = '';
    if (/^[a-z]+$/.test(lower)) { from = EN; to = RU; }
    else { from = RU; to = EN; }
    for (var i = 0; i < lower.length; i++) {
      var idx = from.indexOf(lower[i]);
      if (idx < 0) return null;
      out += to[idx];
    }
    return out;
  }

  /** Optimal-string-alignment Damerau-Levenshtein distance, capped at limit. */
  function damerau(left, right, limit) {
    var a = String(left), b = String(right);
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > limit) return limit + 1;
    var d = [];
    for (var i = 0; i <= la; i++) {
      d[i] = [i];
    }
    for (var j = 0; j <= lb; j++) d[0][j] = j;
    for (i = 1; i <= la; i++) {
      for (j = 1; j <= lb; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[la][lb];
  }

  function toleranceFor(len) {
    if (len < 4) return 0;
    if (len < 8) return 1;
    return 2;
  }

  function buildEntry(scale) {
    var title = S.tr(scale.title);
    var titleWords = wordsOf(title);
    var aliasWords = [];
    (scale.aliases || []).forEach(function (a) { aliasWords = aliasWords.concat(wordsOf(a)); });
    var cat = (S.meta.categories || {})[scale.category];
    var categoryLabel = cat ? S.tr(cat.label || '') : '';
    var subtitle = S.tr(scale.subtitle || '');
    var detailWords = wordsOf(categoryLabel + ' ' + subtitle);
    var tagWords = wordsOf(scale.tag);
    var titleGlued = titleWords.join('');
    var aliasGlued = aliasWords.join(' ');
    return {
      scale: scale,
      tag: scale.tag,
      title: title,
      titleWords: titleWords,
      aliasWords: aliasWords,
      detailWords: detailWords,
      tagWords: tagWords,
      initials: initialsOf(title),
      titleGlued: titleGlued,
      aliasWordsFlat: (scale.aliases || []).map(function (a) { return wordsOf(a).join(''); }),
      aliasGlued: aliasGlued
    };
  }

  var entryCache = {};
  var cacheLang = '';
  function entryFor(scale) {
    if (cacheLang !== S.lang) { entryCache = {}; cacheLang = S.lang; }
    if (!entryCache[scale.tag]) entryCache[scale.tag] = buildEntry(scale);
    return entryCache[scale.tag];
  }

  function scoreMatch(word, token) {
    if (!word || !token) return 0;
    if (word === token) return 1000;
    if (word.indexOf(token) === 0) return 760;
    if (word.indexOf(token) >= 0) return 560;
    var tol = toleranceFor(token.length);
    if (tol > 0) {
      var dist = damerau(word, token, tol);
      if (dist <= tol) return 440 - dist * 90;
    }
    return 0;
  }

  function bestFieldScore(entry, token, mapped) {
    var best = 0;
    function consider(words, weight) {
      for (var i = 0; i < words.length; i++) {
        var m = scoreMatch(words[i], token);
        if (m) best = Math.max(best, m + weight);
      }
    }
    consider(entry.titleWords, 300);
    consider(entry.aliasWords, 210);
    // Title initials are a strong signal: ШКГ is literally «Шкала Ком Глазго».
    if (entry.initials) {
      var im = scoreMatch(entry.initials, token);
      if (im) best = Math.max(best, im + 250);
    }
    consider(entry.detailWords, 30);
    consider(entry.tagWords, 120);

    // Glued spelling: curb65, news2, комглазго.
    if (token.length >= 3) {
      if (entry.titleGlued.indexOf(token) >= 0) best = Math.max(best, 620);
      for (var a = 0; a < entry.aliasWordsFlat.length; a++) {
        if (entry.aliasWordsFlat[a].indexOf(token) >= 0) best = Math.max(best, 580);
      }
      if (entry.aliasGlued.replace(/ /g, '').indexOf(token) >= 0) best = Math.max(best, 560);
    }
    if (mapped) best = Math.max(0, best - 20);
    return best;
  }

  function tokenScore(entry, token) {
    var direct = bestFieldScore(entry, token, false);
    if (direct >= 300) return direct;
    var mapped = swapLayout(token);
    if (mapped) {
      var alt = bestFieldScore(entry, normalize(mapped), true);
      if (alt > direct) return alt;
    }
    return direct;
  }

  function collect(items, tokens, requireAll) {
    var hits = [];
    items.forEach(function (scale, index) {
      var entry = entryFor(scale);
      var total = 0, matched = 0;
      for (var i = 0; i < tokens.length; i++) {
        var sc = tokenScore(entry, tokens[i]);
        if (sc > 0) { total += sc; matched++; }
        else if (requireAll) { return; }
      }
      if (matched === 0) return;
      if (requireAll && matched !== tokens.length) return;
      hits.push({scale: scale, score: total, index: index});
    });
    hits.sort(function (a, b) { return (b.score - a.score) || (a.index - b.index); });
    return hits.map(function (h) { return h.scale; });
  }

  /** Search a list of scale metadata objects (full meta, order preserved for ties). */
  S.searchScales = function (items, query) {
    var tokens = wordsOf(query);
    if (!tokens.length) return items.slice();
    var strict = collect(items, tokens, true);
    if (strict.length) return strict;
    if (tokens.length > 1) return collect(items, tokens, false);
    return [];
  };

  /** History search: every query word must be a case-insensitive substring of title/body/note. */
  S.filterHistory = function (entries, query) {
    var words = normalize(query).split(' ').filter(Boolean);
    if (!words.length) return entries.slice();
    return entries.filter(function (entry) {
      var hay = normalize([entry.scale, entry.body, entry.note || ''].join(' '));
      return words.every(function (w) { return hay.indexOf(w) >= 0; });
    });
  };

  S.searchUtils = {
    normalize: normalize,
    damerau: damerau,
    swapLayout: swapLayout,
    initials: initialsOf
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
