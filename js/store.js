/* Local persistence: settings, menu personalization, history, export/import. */
(function (root) {
  'use strict';
  var S = root.Shkala;
  var SETTINGS_KEY = 'shkala.settings.v1';
  var HISTORY_KEY = 'shkala.history.v1';
  var EXPORT_FORMAT = 'shkala-kom-glazgo-history';
  var EXPORT_VERSION = 2;
  var MAX_NOTE = 500;
  var DUPLICATE_WINDOW_MS = 60000;

  function defaultSettings() {
    return {
      theme: 'system',
      lang: null,
      disclaimerAccepted: false,
      menu: {},
      unitPrefs: {},
      analytics: true
    };
  }

  function readJSON(key, fallback) {
    try {
      var raw = root.localStorage ? root.localStorage.getItem(key) : null;
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      root.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  var settingsCache = null;
  var historyCache = null;

  function getSettings() {
    if (!settingsCache) {
      var raw = readJSON(SETTINGS_KEY, {});
      settingsCache = Object.assign(defaultSettings(), raw);
      if (!settingsCache.menu || typeof settingsCache.menu !== 'object') settingsCache.menu = {};
      if (!settingsCache.unitPrefs || typeof settingsCache.unitPrefs !== 'object') settingsCache.unitPrefs = {};
    }
    return settingsCache;
  }

  function saveSettings(patch) {
    var s = getSettings();
    if (patch) Object.assign(s, patch);
    writeJSON(SETTINGS_KEY, s);
    return s;
  }

  function clearCache() {
    settingsCache = null;
    historyCache = null;
  }

  function normalizeLang(raw) {
    var code = String(raw || '').toLowerCase().split('-')[0];
    return S.LANGS.indexOf(code) >= 0 ? code : null;
  }

  function initialLanguage() {
    var stored = normalizeLang(getSettings().lang);
    if (stored) return stored;
    var nav = (root.navigator && (root.navigator.language || (root.navigator.languages && root.navigator.languages[0]))) || 'ru';
    return normalizeLang(nav) || 'ru';
  }

  function setLanguage(lang) {
    var code = normalizeLang(lang) || 'ru';
    saveSettings({lang: code});
    S.setLanguage(code);
    return code;
  }

  function isMenuVisible(tag) {
    return getSettings().menu[tag] !== false;
  }

  function setMenuSelection(selection) {
    var menu = {};
    Object.keys(selection || {}).forEach(function (tag) { menu[tag] = !!selection[tag]; });
    saveSettings({menu: menu});
  }

  function hiddenTags() {
    return (S.meta.scales || []).filter(function (s) { return !isMenuVisible(s.tag); }).map(function (s) { return s.tag; });
  }

  function unitStorageKey(field, tag) {
    return field.unitPrefKey && String(field.unitPrefKey).length ? field.unitPrefKey : (tag + ':' + field.id);
  }

  /** Index of the preferred unit for a field (0 when nothing compatible was saved). */
  function getUnitIndex(field, tag) {
    if (!field || !field.units || !field.units.length) return 0;
    var saved = getSettings().unitPrefs[unitStorageKey(field, tag)];
    if (saved === undefined || saved === null) return 0;
    for (var i = 0; i < field.units.length; i++) {
      if ((field.units[i].key || field.units[i].label) === saved) return i;
    }
    return 0;
  }

  function setUnitIndex(field, tag, index) {
    if (!field || !field.units || !field.units[index]) return;
    var s = getSettings();
    s.unitPrefs[unitStorageKey(field, tag)] = field.units[index].key || field.units[index].label;
    writeJSON(SETTINGS_KEY, s);
  }

  function getHistory() {
    if (!historyCache) {
      var raw = readJSON(HISTORY_KEY, []);
      historyCache = Array.isArray(raw) ? raw : [];
      historyCache.sort(function (a, b) { return (b.time || 0) - (a.time || 0); });
    }
    return historyCache;
  }

  function saveHistory(entries) {
    historyCache = entries.slice().sort(function (a, b) { return (b.time || 0) - (a.time || 0); });
    writeJSON(HISTORY_KEY, historyCache);
    return historyCache;
  }

  function canReopen(entry) {
    if (!entry || !entry.tag) return false;
    var inputs = entry.inputs;
    if (!inputs) return false;
    if (typeof inputs === 'string') {
      try { inputs = JSON.parse(inputs); } catch (e) { return false; }
    }
    if (!inputs || typeof inputs !== 'object') return false;
    var c = inputs.choices || {};
    var n = inputs.numbers || {};
    return Object.keys(c).length > 0 || Object.keys(n).length > 0;
  }

  function normalizeInputs(inputs) {
    if (!inputs) return null;
    if (typeof inputs === 'string') {
      try { inputs = JSON.parse(inputs); } catch (e) { return null; }
    }
    if (!inputs || typeof inputs !== 'object') return null;
    var choices = {}, numbers = {};
    Object.keys(inputs.choices || {}).forEach(function (k) { choices[k] = Number(inputs.choices[k]); });
    Object.keys(inputs.numbers || {}).forEach(function (k) {
      var v = Number(inputs.numbers[k]);
      if (isFinite(v)) numbers[k] = v;
    });
    if (!Object.keys(choices).length && !Object.keys(numbers).length) return null;
    return {choices: choices, numbers: numbers};
  }

  function fingerprint(entry) {
    return (entry.time || 0) + '\u0000' + (entry.scale || '') + '\u0000' + (entry.body || '');
  }

  function hashString(text) {
    var h = 0;
    for (var i = 0; i < text.length; i++) h = ((h << 5) - h + text.charCodeAt(i)) | 0;
    return (h >>> 0).toString(16);
  }

  function localUid(prefix) {
    return (prefix || 'entry') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  /**
   * Adds a calculation. Returns the stored entry, or null if it is an
   * identical calculation within the 60 s duplicate window.
   */
  function addHistory(entry) {
    var entries = getHistory();
    var inputs = normalizeInputs(entry.inputs);
    var clean = {
      id: entry.id || localUid('calc'),
      calculationVersion: String(entry.calculationVersion || ''),
      tag: entry.tag || '',
      scale: entry.scale || '',
      body: String(entry.body || '').trim(),
      time: entry.time || Date.now(),
      inputs: inputs,
      note: String(entry.note || '').slice(0, MAX_NOTE)
    };
    if (!clean.body) return null;
    for (var i = 0; i < entries.length; i++) {
      var existing = entries[i];
      if (existing.scale === clean.scale && existing.body === clean.body &&
          (existing.calculationVersion || '') === clean.calculationVersion &&
          Math.abs((existing.time || 0) - clean.time) < DUPLICATE_WINDOW_MS) {
        return existing;
      }
    }
    entries.unshift(clean);
    saveHistory(entries);
    return clean;
  }

  function removeHistory(id) {
    var entries = getHistory();
    var index = entries.findIndex(function (e) { return e.id === id; });
    if (index < 0) return null;
    var removed = entries.splice(index, 1)[0];
    saveHistory(entries);
    return {entry: removed, index: index};
  }

  function restoreHistory(entry, index) {
    var entries = getHistory();
    if (!entry) return;
    var at = Math.max(0, Math.min(entries.length, index === undefined ? 0 : index));
    entries.splice(at, 0, entry);
    saveHistory(entries);
  }

  function setNote(id, note) {
    var entries = getHistory();
    var entry = entries.find(function (e) { return e.id === id; });
    if (!entry) return false;
    entry.note = String(note || '').trim().slice(0, MAX_NOTE);
    saveHistory(entries);
    return true;
  }

  function clearHistory() {
    historyCache = [];
    saveHistory([]);
  }

  function exportEntry(entry) {
    var inputs = normalizeInputs(entry.inputs);
    return {
      id: entry.id || '',
      calculationVersion: String(entry.calculationVersion || ''),
      tag: entry.tag || '',
      scale: entry.scale || '',
      body: entry.body || '',
      inputs: inputs ? JSON.stringify(inputs) : '',
      note: entry.note || '',
      time: entry.time || 0
    };
  }

  function exportJSON() {
    return JSON.stringify({
      format: EXPORT_FORMAT,
      version: EXPORT_VERSION,
      exportedAt: Date.now(),
      entries: getHistory().map(exportEntry)
    });
  }

  function cleanEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var body = typeof raw.body === 'string' ? raw.body : '';
    if (!body.trim()) return null;
    var time = Number(raw.time);
    if (!isFinite(time) || time <= 0) time = Date.now();
    var scale = typeof raw.scale === 'string' ? raw.scale : '';
    var id = typeof raw.id === 'string' && raw.id ? raw.id : '';
    if (!id) id = 'legacy-' + time + '-' + hashString(scale + '\u0000' + body);
    return {
      id: id,
      calculationVersion: typeof raw.calculationVersion === 'string' ? raw.calculationVersion.slice(0, 80) : '',
      tag: typeof raw.tag === 'string' ? raw.tag : '',
      scale: scale,
      body: body,
      time: time,
      inputs: normalizeInputs(raw.inputs),
      note: String(raw.note || '').slice(0, MAX_NOTE)
    };
  }

  function parseImport(raw) {
    var parsed;
    try { parsed = JSON.parse(String(raw).replace(/^\uFEFF/, '')); }
    catch (e) { throw new Error('bad-json'); }
    var list;
    if (Array.isArray(parsed)) list = parsed;
    else if (parsed && parsed.format === EXPORT_FORMAT && Array.isArray(parsed.entries)) list = parsed.entries;
    else throw new Error('bad-format');
    var entries = [];
    list.forEach(function (item) {
      var e = cleanEntry(item);
      if (e) entries.push(e);
    });
    return entries;
  }

  /** Merge an exported file into local history without duplicates. */
  function importJSON(raw) {
    var incoming = parseImport(raw);
    var target = getHistory().slice();
    var keys = {}, ids = {};
    target.forEach(function (e) { keys[fingerprint(e)] = true; ids[e.id] = true; });
    var added = [];
    incoming.forEach(function (entry) {
      var fp = fingerprint(entry);
      if (keys[fp]) return;
      keys[fp] = true;
      var unique = entry;
      if (!unique.id || ids[unique.id]) unique = Object.assign({}, unique, {id: localUid('import')});
      ids[unique.id] = true;
      added.push(unique);
    });
    if (added.length) saveHistory(target.concat(added));
    return added.length;
  }

  function csvField(value) {
    var text = value === null || value === undefined ? '' : String(value);
    if (/[;"\n\r]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
    return text;
  }

  function toCSV(entries) {
    var header = [S.r('csv_date'), S.r('csv_scale'), S.r('csv_result'), S.r('csv_note')];
    var lines = [header.map(csvField).join(';')];
    (entries || getHistory()).forEach(function (entry) {
      lines.push([
        S.formatDate(entry.time, true),
        entry.scale || '',
        entry.body || '',
        entry.note || ''
      ].map(csvField).join(';'));
    });
    return '\uFEFF' + lines.join('\r\n') + '\r\n';
  }

  function formatShareText(entry, withNote) {
    var title = entry.scale || S.tr('Калькулятор Реаниматолога');
    var text = title + '\n' + S.formatDate(entry.time, true) + '\n\n' + entry.body;
    if (withNote && entry.note) text += '\n' + S.r('history_note_share', entry.note);
    return text + '\n\n' + S.r('history_share_footer');
  }

  S.store = {
    getSettings: getSettings,
    saveSettings: saveSettings,
    clearCache: clearCache,
    initialLanguage: initialLanguage,
    setLanguage: setLanguage,
    isMenuVisible: isMenuVisible,
    setMenuSelection: setMenuSelection,
    hiddenTags: hiddenTags,
    getUnitIndex: getUnitIndex,
    setUnitIndex: setUnitIndex,
    getHistory: getHistory,
    saveHistory: saveHistory,
    addHistory: addHistory,
    removeHistory: removeHistory,
    restoreHistory: restoreHistory,
    setNote: setNote,
    clearHistory: clearHistory,
    canReopen: canReopen,
    normalizeInputs: normalizeInputs,
    exportJSON: exportJSON,
    importJSON: importJSON,
    toCSV: toCSV,
    formatShareText: formatShareText,
    MAX_NOTE: MAX_NOTE,
    EXPORT_FORMAT: EXPORT_FORMAT,
    localUid: localUid
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
