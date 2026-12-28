/* Пользовательский интерфейс сайта «Калькулятор Реаниматолога». */
(function () {
  'use strict';

  var S = window.Shkala;
  var Store = S.store;
  var CALCULATION_VERSION = '2026-12-26.1';
  var Icons = window.ShkalaIcons || {};
  var I18N = S.i18nData;
  var POLICIES = window.ShkalaWebPolicies || {};
  var root = document.getElementById('app-root');
  var modalRoot = document.getElementById('modal-root');
  var toastRoot = document.getElementById('toast-root');
  var esc = S.escapeHtml;
  var SUPPORT_URL = 'https://donatex.gg/donate/ditorydev';
  var RUSTORE_URL = 'https://www.rustore.ru/catalog/app/com.example.shkalakomglazgo';
  var EMAIL = 'ditory.dev@inbox.ru';
  var appName = function () { return S.r('app_name'); };

  /* Strings that exist neither in the Android resources nor in the app's
   * phrase dictionary (web-only interface bits). */
  var EXTRA = {
    example_load: {"ru": "Загрузить пример", "en": "Load example", "de": "Beispiel laden", "fr": "Charger un exemple"},
    example_end: {"ru": "Сбросить пример", "en": "Exit example", "de": "Beispiel beenden", "fr": "Quitter l’exemple"},
    example_mode: {"ru": "Учебный режим · Вымышленные данные · Без сохранения", "en": "Practice mode · Fictional data · Not saved", "de": "Übungsmodus · Fiktive Daten · Ohne Speicherung", "fr": "Mode pédagogique · Données fictives · Sans enregistrement"},
    example_math: {"ru": "Разбор примера", "en": "Example calculation", "de": "Beispielrechnung", "fr": "Détail du calcul"},
    result_old: {"ru": "Прежний результат · Нужен пересчёт", "en": "Previous result · Recalculation required", "de": "Vorheriges Ergebnis · Neuberechnung erforderlich", "fr": "Résultat précédent · Nouveau calcul requis"},
    recalculate: {"ru": "Пересчитать", "en": "Recalculate", "de": "Neu berechnen", "fr": "Recalculer"},
    restoredInput: {ru:'Восстановлен предыдущий ввод', en:'Previous input restored', de:'Eingaben wiederhergestellt', fr:'Saisie restaurée'},
    startOver: {ru:'Начать заново', en:'Start over', de:'Neu beginnen', fr:'Recommencer'},
    changedVersion: {ru:'Версия расчёта отличается или неизвестна. При пересчёте будет использована текущая версия.', en:'The original version differs or is unknown. Recalculation uses the current version.', de:'Die ursprüngliche Version weicht ab oder ist unbekannt. Die Neuberechnung verwendet die aktuelle Version.', fr:'La version initiale est différente ou inconnue. Le calcul utilisera la version actuelle.'},
    oldResult: {ru:'Прежний результат', en:'Previous result', de:'Früheres Ergebnis', fr:'Résultat précédent'},
    draftSaved: {"ru": "Черновик сохранён", "en": "Draft saved", "de": "Entwurf gespeichert", "fr": "Brouillon enregistré"},
    progress: {"ru": "Заполнено", "en": "Completed", "de": "Ausgefüllt", "fr": "Rempli"},
    nextMissing: {"ru": "К следующему пропуску", "en": "Next missing field", "de": "Nächstes fehlendes Feld", "fr": "Champ manquant suivant"},
    printReport: {"ru": "Печать", "en": "Print", "de": "Drucken", "fr": "Imprimer"},
    pdfExport: {ru: 'Скачать PDF', en: 'Download PDF', de: 'PDF herunterladen', fr: 'Télécharger le PDF'},
    pdfError: {ru: 'Не удалось создать PDF', en: 'Could not create PDF', de: 'PDF konnte nicht erstellt werden', fr: 'Impossible de créer le PDF'},
    pdfNote: {ru: 'Заметка', en: 'Note', de: 'Notiz', fr: 'Note'},
    algorithm: {"ru": "Версия расчёта", "en": "Calculation version", "de": "Berechnungsversion", "fr": "Version du calcul"},
    unknownVersion: {"ru": "неизвестна", "en": "unknown", "de": "unbekannt", "fr": "inconnue"},
    offlineReady: {"ru": "Готово к работе без интернета", "en": "Ready for offline use", "de": "Offline verfügbar", "fr": "Disponible hors connexion"},
    updateReady: {"ru": "Обновить", "en": "Update", "de": "Aktualisieren", "fr": "Mettre à jour"},

    whatsNew: {ru: 'Что нового', en: "What's new", de: 'Neuigkeiten', fr: 'Nouveautés'},
    close: {ru: 'Закрыть', en: 'Close', de: 'Schließen', fr: 'Fermer'},
    choose: {ru: 'Выбрать', en: 'Choose', de: 'Auswählen', fr: 'Choisir'},
    apply: {ru: 'Применить', en: 'Apply', de: 'Anwenden', fr: 'Appliquer'},
    nothingFound: {ru: 'Ничего не найдено', en: 'Nothing found', de: 'Nichts gefunden', fr: 'Aucun résultat'},
    formCheck: {ru: 'Проверьте заполнение формы', en: 'Please check the form', de: 'Bitte prüfen Sie das Formular', fr: 'Vérifiez le formulaire'},
    allHidden: {ru: 'Все шкалы скрыты', en: 'All scores are hidden', de: 'Alle Scores sind ausgeblendet', fr: 'Tous les scores sont masqués'},
    allHiddenHint: {
      ru: 'Включите нужные шкалы в настройке меню или откройте полный список.',
      en: 'Enable the scores you need in the menu settings or open the full list.',
      de: 'Aktivieren Sie die benötigten Scores in den Menüeinstellungen oder öffnen Sie die vollständige Liste.',
      fr: 'Activez les scores nécessaires dans les paramètres du menu ou ouvrez la liste complète.'
    },
    clearHistoryDone: {ru: 'История очищена', en: 'History cleared', de: 'Verlauf gelöscht', fr: 'Historique effacé'},
    errorGeneric: {ru: 'Не удалось выполнить расчёт', en: 'Could not calculate the result', de: 'Berechnung nicht möglich', fr: 'Impossible d’effectuer le calcul'},
    copied: {ru: 'Скопировано', en: 'Copied', de: 'Kopiert', fr: 'Copié'},
    copyFailed: {ru: 'Не удалось скопировать текст', en: 'Could not copy the text', de: 'Text konnte nicht kopiert werden', fr: 'Impossible de copier le texte'},
    appPromoTitle: {ru: 'Полная версия приложения', en: 'Full app', de: 'Vollständige App', fr: 'Version complète de l’application'},
    appPromoRuStore: {ru: 'Скачать приложение в RuStore', en: 'Download the app on RuStore', de: 'App bei RuStore herunterladen', fr: 'Télécharger l’application sur RuStore'},
    appPromoSoon: {ru: 'скоро', en: 'soon', de: 'bald', fr: 'bientôt'},
    appPromoDismiss: {ru: 'Закрыть', en: 'Close', de: 'Schließen', fr: 'Fermer'},
    shortcutTitle: {ru: 'Калькулятор на экране «Домой»', en: 'Calculator on your Home Screen', de: 'Rechner auf dem Home-Bildschirm', fr: 'Calculateur sur l’écran d’accueil'},
    shortcutButton: {ru: 'Добавить на экран «Домой»', en: 'Add to Home Screen', de: 'Zum Home-Bildschirm', fr: 'Ajouter à l’écran d’accueil'},
    shortcutDone: {ru: 'Ярлык уже добавлен — скрыть кнопку', en: 'Already added — hide button', de: 'Bereits hinzugefügt – Taste ausblenden', fr: 'Déjà ajouté – masquer le bouton'},
    shortcutSafari: {ru: 'Откройте эту страницу в Safari.', en: 'Open this page in Safari.', de: 'Öffne diese Seite in Safari.', fr: 'Ouvrez cette page dans Safari.'},
    shortcutShare: {ru: 'Нажмите «Поделиться» на панели Safari.', en: 'Tap Share in the Safari toolbar.', de: 'Tippe in der Safari-Leiste auf „Teilen“.', fr: 'Touchez Partager dans la barre de Safari.'},
    shortcutMenu: {ru: 'В Safari нажмите «Поделиться». Если кнопки нет, откройте меню ⋯ рядом с адресом.', en: 'Tap Share in Safari. If hidden, open the ⋯ menu by the address bar.', de: 'Tippe in Safari auf „Teilen“. Öffne bei Bedarf das Menü ⋯ neben der Adresse.', fr: 'Dans Safari, touchez Partager. Si le bouton est masqué, ouvrez le menu ⋯ près de l’adresse.'},
    shortcutHome: {ru: 'Прокрутите список и выберите «На экран „Домой“».', en: 'Scroll down and tap Add to Home Screen.', de: 'Scrolle nach unten und tippe auf „Zum Home-Bildschirm“.', fr: 'Faites défiler la liste et touchez Sur l’écran d’accueil.'},
    shortcutWebApp: {ru: 'Включите «Открыть как веб-приложение».', en: 'Turn on Open as Web App.', de: 'Aktiviere „Als Web-App öffnen“.', fr: 'Activez Ouvrir comme app web.'},
    shortcutAdd: {ru: 'Нажмите «Добавить».', en: 'Tap Add.', de: 'Tippe auf „Hinzufügen“.', fr: 'Touchez Ajouter.'}
  };

  function x(key) {
    var item = EXTRA[key];
    return item ? (item[S.lang] || item.ru) : key;
  }

  var HERO = {
    icu: ['#143A80', '#2563EB'],
    alert: ['#7A1B16', '#D3271F'],
    cardio: ['#7A1230', '#E11D48'],
    hemo: ['#0A4A44', '#0E8074'],
    meta: ['#0B4A25', '#15803D'],
    neuro: ['#3B2B8F', '#6D4AE0'],
    peds: ['#6E1444', '#BE2775'],
    renal: ['#6B3D05', '#B96B07'],
    resp: ['#0A4F63', '#087F9E']
  };

  var state = {
    homeQuery: '',
    homeSearchAll: false,
    allQuery: '',
    historyQuery: '',
    historyExpanded: {},
    settingsQuery: '',
    settingsSelection: {},
    scale: null,
    onboarding: null
  };

  var activeModal = null;
  var modalCtx = null;
  var lastFocused = null;
  var toastTimer = null;
  var navDepth = 0;
  var renderedHash = null;
  var homeEntered = false;
  var allEntered = false;
  var scrollMemory = {};
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var onboardingActive = false;
  var promoRoot = document.getElementById('app-promo-root');
  var SHORTCUT_ADDED = 'shkala.shortcutAdded';
  // Safari can present a Macintosh user agent when requesting a desktop site.
  var isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent + ' ' + navigator.platform) ||
    (navigator.maxTouchPoints > 0 && /Macintosh|MacIntel/i.test(navigator.userAgent + ' ' + navigator.platform)) ||
    typeof navigator.standalone === 'boolean';
  var isAndroid = !isIOS && /Android/i.test(navigator.userAgent);
  var safariVersion = navigator.userAgent.match(/Version\/(\d+).*Safari\//);
  var standalone = navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;

  /* ------------------------------------------------------------------ */
  /* Small rendering helpers                                            */
  /* ------------------------------------------------------------------ */

  function icon(name, cls) {
    var ic = Icons[name] || Icons.ic_apps || {viewBox: '0 0 24 24', body: ''};
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" viewBox="' + ic.viewBox +
      '" aria-hidden="true" focusable="false">' + ic.body + '</svg>';
  }

  var CHECK_PATH = '<svg class="check-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.6l4.4 4.4L19.2 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var DOWNLOAD_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 4v10m-4-4 4 4 4-4M5 20h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function heroStyle(name) {
    var c = HERO[name] || HERO.icu;
    return 'style="--hero-start:' + c[0] + ';--hero-end:' + c[1] + '"';
  }

  function catStyle(scale) {
    var soft = String(scale.soft || '').replace(/_/g, '-');
    return '--cat:var(--cat-' + scale.color + ');--cat-soft:var(--cat-' + soft + ')';
  }

  function subtitleFor(scale) {
    if (scale.legacy) return S.tr(scale.subtitle);
    var cat = (S.meta.categories || {})[scale.category];
    return S.tr(cat ? cat.label : '') + ' · ' + S.tr(scale.subtitle);
  }

  function newline(str) {
    return esc(str).replace(/\r?\n/g, '<br>');
  }

  function currentRouteHash() {
    return location.hash || '#/';
  }

  function routePath() {
    var raw = location.hash || '#/';
    if (raw.charAt(0) === '#') raw = raw.slice(1);
    if (!raw) raw = '/';
    if (raw.charAt(0) !== '/') raw = '/' + raw;
    return raw;
  }

  function parseRoute() {
    var raw = routePath();
    var qi = raw.indexOf('?');
    var path = qi >= 0 ? raw.slice(0, qi) : raw;
    var params = new URLSearchParams(qi >= 0 ? raw.slice(qi + 1) : '');
    var parts;
    try { parts = path.split('/').filter(Boolean).map(decodeURIComponent); }
    catch (e) { parts = path.split('/').filter(Boolean); }
    if (!parts.length) return {name: 'home'};
    if (parts[0] === 'all') return {name: 'all'};
    if (parts[0] === 'history') return {name: 'history'};
    if (parts[0] === 'settings') return {name: 'settings'};
    if (parts[0] === 'terms') return {name: 'terms'};
    if (parts[0] === 'privacy') return {name: 'privacy'};
    if (parts[0] === 'scale' && parts[1]) return {name: 'scale', tag: parts[1], historyId: params.get('h')};
    return {name: 'notfound'};
  }

  function goBack() {
    if (navDepth > 0) history.back();
    else navigate('/', {replace: true});
  }

  function navigate(route, opts) {
    opts = opts || {};
    if (route.charAt(0) === '#') route = route.slice(1);
    if (route.charAt(0) !== '/') route = '/' + route;
    var hash = '#' + route;
    if (hash === currentRouteHash()) {
      window.scrollTo({top: 0, behavior: 'smooth'});
      return;
    }
    if (onboardingActive) {
      history.pushState({depth: navDepth + 1}, '', hash);
      navDepth += 1;
      renderCurrent();
      return;
    }
    closeModal(true);
    if (renderedHash !== null) scrollMemory[renderedHash] = window.scrollY;
    if (opts.replace) {
      history.replaceState({depth: navDepth}, '', hash);
    } else {
      navDepth += 1;
      history.pushState({depth: navDepth}, '', hash);
    }
    renderCurrent();
  }

  /* ------------------------------------------------------------------ */
  /* Theme                                                              */
  /* ------------------------------------------------------------------ */

  function themeMode() {
    return Store.getSettings().theme || 'system';
  }

  function isDarkNow() {
    var mode = themeMode();
    if (mode === 'dark') return true;
    if (mode === 'light') return false;
    return !!(darkQuery && darkQuery.matches);
  }

  function applyTheme() {
    var dark = isDarkNow();
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0A1120' : '#F4F6FB');
    return dark;
  }

  if (darkQuery) {
    var onScheme = function () {
      if (themeMode() === 'system') {
        applyTheme();
        updateThemeControls();
      }
    };
    if (darkQuery.addEventListener) darkQuery.addEventListener('change', onScheme);
    else if (darkQuery.addListener) darkQuery.addListener(onScheme);
  }

  function themeStateText() {
    var mode = themeMode();
    if (mode === 'dark') return S.tr('Включена вручную');
    if (mode === 'light') return S.tr('Выключена вручную');
    return S.tr('Как в системе');
  }

  function updateThemeControls() {
    var sw = document.getElementById('theme-switch');
    if (sw) sw.checked = isDarkNow();
    var label = document.getElementById('theme-state-label');
    if (label) label.textContent = themeStateText();
  }

  function setTheme(mode) {
    Store.saveSettings({theme: mode});
    applyTheme();
    updateThemeControls();
  }

  /* ------------------------------------------------------------------ */
  /* Toast, modal, clipboard, share                                     */
  /* ------------------------------------------------------------------ */

  function hideToast() {
    if (toastRoot) {
      toastRoot.classList.remove('show');
      timeoutClear();
    }
  }

  function timeoutClear() {
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  }

  function toast(text, opts) {
    opts = opts || {};
    if (!toastRoot) return;
    timeoutClear();
    toastRoot.innerHTML = '<div class="toast">' +
      '<span class="toast-text">' + esc(text) + '</span>' +
      (opts.actionLabel ? '<button type="button" class="toast-action" id="toast-action">' + esc(opts.actionLabel) + '</button>' : '') +
      '</div>';
    toastRoot.classList.add('show');
    var action = document.getElementById('toast-action');
    if (action) action.addEventListener('click', function () {
      hideToast();
      if (typeof opts.onAction === 'function') opts.onAction();
    });
    toastTimer = setTimeout(hideToast, opts.duration || (opts.actionLabel ? 6500 : 3200));
  }

  function showModal(innerHtml, opts) {
    opts = opts || {};
    lastFocused = document.activeElement;
    modalRoot.innerHTML = '<div class="modal-backdrop ' + (opts.backdropClass || '') + '" data-modal-backdrop="1">' +
      '<div class="modal ' + (opts.className || '') + '" role="dialog" aria-modal="true" aria-label="' +
      esc(opts.ariaLabel || '') + '" tabindex="-1">' + innerHtml + '</div></div>';
    document.body.classList.add('modal-open');
    modalCtx = {
      dismissible: opts.dismissible !== false,
      persistent: !!opts.persistent,
      onClose: opts.onClose || null
    };
    var modal = modalRoot.querySelector('.modal');
    requestAnimationFrame(function () {
      var target = null;
      if (opts.initialFocus) target = modalRoot.querySelector(opts.initialFocus);
      if (!target) target = modalRoot.querySelector('textarea, input:not([type="hidden"]):not([type="radio"]), button');
      if (!target) target = modal;
      if (target) {
        try { target.focus({preventScroll: true}); } catch (e) { target.focus(); }
        if (target.tagName === 'TEXTAREA' && opts.cursorEnd !== false) {
          var len = target.value.length;
          try { target.setSelectionRange(len, len); } catch (e) { /* ignore */ }
        }
      }
      modal.scrollTop = 0;
    });
  }

  function closeModal(force) {
    if (!modalRoot.innerHTML) return;
    if (modalCtx && modalCtx.persistent && !force) return;
    modalRoot.innerHTML = '';
    document.body.classList.remove('modal-open');
    var cb = modalCtx && modalCtx.onClose;
    modalCtx = null;
    if (!onboardingActive) activeModal = null;
    if (cb) { try { cb(); } catch (e) { /* ignore */ } }
    if (lastFocused && document.contains(lastFocused)) {
      try { lastFocused.focus({preventScroll: true}); } catch (e) { /* ignore */ }
    }
  }

  function modalCloseButton() {
    return '<button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="' + esc(x('close')) + '">' + icon('ic_close') + '</button>';
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function shareText(text, title) {
    if (navigator.share) {
      return navigator.share({title: title || appName(), text: text}).then(function () {
        return 'shared';
      }).catch(function (err) {
        if (err && err.name === 'AbortError') return 'cancelled';
        return copyText(text).then(function (ok) {
          toast(ok ? S.r('result_copied') : x('copyFailed'));
          return ok ? 'copied' : 'failed';
        });
      });
    }
    return copyText(text).then(function (ok) {
      toast(ok ? S.r('result_copied') : x('copyFailed'));
      return ok ? 'copied' : 'failed';
    });
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], {type: mime});
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  /* ------------------------------------------------------------------ */
  /* Onboarding (language -> disclaimer)                                */
  /* ------------------------------------------------------------------ */

  var LANG_NATIVE = {ru: 'Русский', en: 'English', de: 'Deutsch', fr: 'Français'};
  var LANG_SHORT = {ru: 'RU', en: 'EN', de: 'DE', fr: 'FR'};

  function showOnboarding() {
    onboardingActive = true;
    var settings = Store.getSettings();
    var lang = settings.lang || Store.initialLanguage();
    S.setLanguage(lang);
    document.documentElement.lang = lang;
    state.onboarding = {step: settings.lang ? 'disclaimer' : 'lang', lang: lang, initialLang: S.lang};
    renderOnboarding();
  }

  function onboardingLangHTML() {
    var selected = state.onboarding.lang;
    var items = S.LANGS.map(function (lang) {
      return '<label class="radio-row">' +
        '<input type="radio" name="onboarding-lang" value="' + lang + '"' + (lang === selected ? ' checked' : '') + '>' +
        '<span class="radio-mark" aria-hidden="true"></span><span class="radio-label">' + esc(LANG_NATIVE[lang]) + '</span></label>';
    }).join('');
    return '<div class="modal onboarding-modal">' +
      '<h2 class="modal-title" id="onboard-title">' + esc(S.r('language_title')) + '</h2>' +
      '<p class="modal-text">' + newline(S.r('language_message')) + '</p>' +
      '<div class="radio-list" role="radiogroup" aria-labelledby="onboard-title">' + items + '</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary" data-action="onboard-continue">' +
      esc(S.r('language_continue')) + '</button></div></div>';
  }

  function onboardingDisclaimerHTML() {
    return '<div class="modal onboarding-modal">' +
      '<h2 class="modal-title" id="onboard-title">' + esc(S.r('disclaimer_title')) + '</h2>' +
      '<p class="modal-text disclaimer-text">' + newline(S.r('disclaimer_message')) + '</p>' +
      '<div class="modal-actions"><button type="button" class="text-btn" data-action="onboard-terms">' +
      esc(S.r('disclaimer_terms')) + '</button><button type="button" class="btn btn-primary" data-action="onboard-accept">' +
      esc(S.r('disclaimer_accept')) + '</button></div></div>';
  }

  function onboardingTermsHTML() {
    return '<div class="modal onboarding-modal modal-legal">' +
      '<h2 class="modal-title" id="onboard-title">' + esc(S.r('ui_terms_of_use')) + '</h2>' +
      '<div class="modal-scroll legal-text">' + newline(S.r('terms_body')) + '</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary" data-action="onboard-terms-back">' +
      esc(S.r('action_back')) + '</button></div></div>';
  }

  function renderOnboarding() {
    if (!state.onboarding) return;
    var step = state.onboarding.step;
    modalRoot.innerHTML = '<div class="modal-backdrop onboarding-backdrop">' +
      (step === 'lang' ? onboardingLangHTML() : step === 'terms' ? onboardingTermsHTML() : onboardingDisclaimerHTML()) +
      '</div>';
    document.body.classList.add('modal-open');
    modalCtx = {persistent: true, dismissible: false, onClose: null};
    requestAnimationFrame(function () {
      var target = modalRoot.querySelector('input[type="radio"]:checked, button.btn-primary, .modal');
      if (target) { try { target.focus({preventScroll: true}); } catch (e) { target.focus(); } }
    });
  }

  function finishOnboarding() {
    Store.saveSettings({disclaimerAccepted: true});
    onboardingActive = false;
    state.onboarding = null;
    closeModal(true);
    renderCurrent({keepScroll: true});
  }

  /* ------------------------------------------------------------------ */
  /* Footer                                                             */
  /* ------------------------------------------------------------------ */

  function footerHTML() {
    return '<footer class="site-footer">' +
      '<a class="support-pill" href="' + SUPPORT_URL + '" target="_blank" rel="noopener noreferrer">' +
      esc(S.r('support_project')) + '</a>' +
      '<div class="footer-links"><a href="#/terms">' + esc(S.r('ui_terms_of_use')) + '</a><span aria-hidden="true">·</span>' +
      '<a href="#/privacy">' + esc(S.r('ui_privacy_policy')) + '</a></div>' +
      '<button type="button" class="footer-version" data-action="changelog">' +
      esc(S.r('version_label', I18N.version)) + ' <span aria-hidden="true">·</span> ' + esc(x('whatsNew')) +
      '</button></footer>';
  }

  /* ------------------------------------------------------------------ */
  /* Home Screen guide and app download                                 */
  /* ------------------------------------------------------------------ */

  function shortcutAdded() {
    try { return localStorage.getItem(SHORTCUT_ADDED) === '1'; } catch (e) { return false; }
  }

  function installButtonHTML() {
    if (standalone) return '';
    if (isAndroid) return '<a class="hero-install" href="' + RUSTORE_URL + '" target="_blank" rel="noopener noreferrer">' +
      DOWNLOAD_ICON + esc(x('appPromoRuStore')) + '</a>';
    if (!isIOS || shortcutAdded()) return '';
    return '<button type="button" class="hero-install" data-action="show-app-promo">' +
      '<span aria-hidden="true">＋</span>' + esc(x('shortcutButton')) + '</button>';
  }

  function shortcutHTML() {
    // Safari 26+ can still report iPhone OS 18.6 in the user agent.
    var version = safariVersion ? Number(safariVersion[1]) : 0;
    var steps = [];
    if (!safariVersion) steps.push('shortcutSafari');
    steps.push(version && version < 26 ? 'shortcutShare' : 'shortcutMenu', 'shortcutHome');
    if (version >= 26) steps.push('shortcutWebApp');
    steps.push('shortcutAdd');
    return '<ol class="shortcut-steps" tabindex="0" aria-label="' + esc(x('shortcutTitle')) + '">' + steps.map(function (key) {
      return '<li>' + esc(x(key)) + '</li>';
    }).join('') + '</ol><button type="button" class="text-btn" data-action="shortcut-added">' +
      esc(x('shortcutDone')) + '</button>';
  }

  function appPromoHTML() {
    var header = '<aside class="app-promo' + (isIOS ? ' app-promo--shortcut' : '') + '" aria-labelledby="app-promo-title">' +
      '<div class="app-promo-head">' +
      '<img class="app-promo-icon" src="assets/icon-192.png" alt="" width="38" height="38">' +
      '<h2 class="app-promo-title" id="app-promo-title">' + esc(x(isIOS ? 'shortcutTitle' : 'appPromoTitle')) + '</h2>' +
      '<button type="button" class="icon-btn app-promo-close" data-action="dismiss-app-promo" aria-label="' +
      esc(x('appPromoDismiss')) + '">' + icon('ic_close') + '</button></div>';
    if (isIOS) return header + shortcutHTML() + '</aside>';
    var download = '<a class="app-promo-store app-promo-store--live" href="' + RUSTORE_URL +
      '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(x('appPromoRuStore')) + '">' +
      DOWNLOAD_ICON + '<span>' + (isAndroid ? esc(x('appPromoRuStore')) : 'RuStore') + '</span></a>';
    if (isAndroid) return header + download + '</aside>';
    return header + '<div class="app-promo-stores">' + download +
      '<button type="button" class="app-promo-store" disabled><span>Google Play</span> ' +
      '<span class="app-promo-soon">' + esc(x('appPromoSoon')) + '</span></button>' +
      '<button type="button" class="app-promo-store" disabled><span>App Store</span> ' +
      '<span class="app-promo-soon">' + esc(x('appPromoSoon')) + '</span></button>' +
      '</div></aside>';
  }

  function showAppPromo() {
    promoRoot.innerHTML = appPromoHTML();
    requestAnimationFrame(function () {
      var promo = promoRoot.querySelector('.app-promo');
      if (promo) promo.classList.add('show');
    });
  }

  function dismissAppPromo() {
    if (promoRoot) promoRoot.innerHTML = '';
  }

  function emptyStateHTML(title, text, extra) {
    return '<div class="empty-state"><div class="empty-icon">' + icon('ic_history') + '</div>' +
      '<div class="empty-title">' + esc(title) + '</div>' +
      '<p class="empty-text">' + esc(text) + '</p>' + (extra || '') + '</div>';
  }

  function searchFieldHTML(id, value, placeholder, clearAction, extraClass) {
    return '<div class="search-field ' + (extraClass || '') + '">' + icon('ic_search') +
      '<input id="' + id + '" class="search-input ym-disable-keys" type="search" value="' + esc(value) + '" placeholder="' +
      esc(placeholder) + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="' +
      esc(placeholder) + '">' +
      '<button type="button" class="search-clear' + (value ? '' : ' hidden') + '" data-action="' + clearAction +
      '" aria-label="' + esc(S.r('ui_clear_search')) + '">' + icon('ic_close') + '</button></div>';
  }

  function scaleCardHTML(scale, enterIndex) {
    var title = scale.title;
    var entering = enterIndex === undefined ? '' : ' is-entering';
    var style = catStyle(scale) + (enterIndex === undefined ? '' : ';--card-index:' + Math.min(enterIndex, 11));
    return '<a class="scale-card' + entering + '" style="' + style + '" href="#/scale/' + encodeURIComponent(scale.tag) + '">' +
      '<span class="scale-badge">' + icon(scale.icon) + '</span>' +
      '<span class="scale-text"><span class="scale-title">' + esc(title) + '</span>' +
      '<span class="scale-subtitle">' + esc(subtitleFor(scale)) + '</span></span>' +
      '<span class="scale-chevron">' + icon('ic_chevron_right') + '</span></a>';
  }

  function allScalesSorted() {
    return S.sortedScales();
  }

  /* ------------------------------------------------------------------ */
  /* Home                                                               */
  /* ------------------------------------------------------------------ */

  function lastReopenableEntry() {
    var entries = Store.getHistory();
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (Store.canReopen(e) && e.tag && S.scaleByTag(e.tag)) return e;
    }
    return null;
  }

  function renderHome() {
    var animateEnter = !homeEntered;
    homeEntered = true;
    var total = (S.meta.scales || []).length;
    var html = '<main class="page home-page" id="main-content">' +
      '<section class="hero-card home-hero" ' + heroStyle('icu') + '>' +
      installButtonHTML() +
      '<div class="hero-top"><div class="hero-copy"><h1 class="home-title"><span>' + esc(S.tr('Калькулятор')) +
      '</span><span>' + esc(S.tr('Реаниматолога')) + '</span></h1>' +
      '<p class="hero-count">' + esc(S.rp('scale_count_menu', total)) + '</p></div>' +
      '<a class="hero-circle" href="mailto:' + EMAIL + '?subject=' + encodeURIComponent(S.tr('Идея для приложения Калькулятор Реаниматолога')) +
      '" aria-label="' + esc(S.r('ui_suggest_an_idea')) + '">' + icon('ic_mail') + '</a></div>' +
      searchFieldHTML('home-search', state.homeQuery, S.r('ui_search_scores'), 'clear-home-search', 'hero-search') +
      '</section>' +
      '<div id="home-searchall-slot"></div>' +
      '<div id="continue-slot"></div>' +
      '<div class="list-heading"><h2 class="eyebrow">' + esc(S.r('ui_scores_and_calculators')) + '</h2>' +
      '<div class="heading-actions">' +
      '<a class="icon-btn" href="#/history" aria-label="' + esc(S.r('history_hero_title')) + '">' + icon('ic_history') + '</a>' +
      '<a class="icon-btn" href="#/settings" aria-label="' + esc(S.r('settings_title')) + '">' + icon('ic_tune') + '</a>' +
      '</div></div>' +
      '<div id="home-results"></div>' +
      footerHTML() +
      (Store.hiddenTags().length ? '<a class="fab-all" href="#/all" aria-label="' + esc(S.r('ui_all_scores')) + '">' + icon('ic_apps') + '</a>' : '') +
      '</main>';
    root.innerHTML = html;
    renderHomeResults(animateEnter);
  }

  function updateContinueSlot() {
    var slot = document.getElementById('continue-slot');
    if (!slot) return;
    var entry = lastReopenableEntry();
    if (!entry) { slot.innerHTML = ''; return; }
    var scale = S.scaleByTag(entry.tag);
    if (!scale) { slot.innerHTML = ''; return; }
    var time = S.formatDate(entry.time, false);
    slot.innerHTML = '<a class="continue-card ym-hide-content" href="#/scale/' + encodeURIComponent(entry.tag) + '?h=' + encodeURIComponent(entry.id) + '">' +
      '<span class="continue-icon">' + icon('ic_history') + '</span>' +
      '<span class="continue-text"><span class="continue-eyebrow">' + esc(S.r('last_calc_eyebrow')) + '</span>' +
      '<span class="continue-title">' + esc(entry.scale || scale.title) + '</span>' +
      '<span class="continue-time">' + esc(S.r('last_calc_subtitle', time)) + '</span></span>' +
      '<span class="continue-chevron">' + icon('ic_chevron_right') + '</span></a>';
  }

  function renderHomeResults(animateEnter) {
    var resultsEl = document.getElementById('home-results');
    var slot = document.getElementById('home-searchall-slot');
    if (!resultsEl) return;
    var query = state.homeQuery;
    var trimmed = query.trim();
    var all = allScalesSorted();
    var hidden = Store.hiddenTags();
    if (!hidden.length) state.homeSearchAll = false;
    var candidates = state.homeSearchAll ? all : all.filter(function (s) { return Store.isMenuVisible(s.tag); });
    var shown = trimmed ? S.searchScales(candidates, trimmed) : candidates;
    var searchAllVisible = !!trimmed && hidden.length > 0 && (state.homeSearchAll || shown.length === 0);
    if (slot) {
      if (searchAllVisible) {
        slot.innerHTML = '<div class="search-all-row">' +
          '<span class="search-all-label">' + esc(S.r('search_all_scales')) + '</span>' +
          '<label class="switch switch-inline"><input type="checkbox" id="home-search-all-toggle"' + (state.homeSearchAll ? ' checked' : '') + '>' +
          '<span class="switch-track" aria-hidden="true"></span></label></div>';
      } else {
        slot.innerHTML = '';
      }
    }
    updateContinueSlot();
    if (!shown.length) {
      var html;
      if (!trimmed && hidden.length) {
        html = emptyStateHTML(x('allHidden'), x('allHiddenHint'),
          '<div class="empty-actions"><a class="btn btn-tonal" href="#/settings">' + esc(S.r('settings_title')) + '</a>' +
          '<a class="btn btn-primary" href="#/all">' + esc(S.r('ui_all_scores')) + '</a></div>');
      } else {
        var msg = trimmed && hidden.length && !state.homeSearchAll ? S.r('settings_empty_search_hidden') : S.r('settings_empty_search');
        html = emptyStateHTML(x('nothingFound'), msg);
      }
      resultsEl.innerHTML = html;
      return;
    }
    resultsEl.innerHTML = '<div class="scale-list">' + shown.map(function (s, i) {
      return scaleCardHTML(s, animateEnter === true && i < 12 ? i : undefined);
    }).join('') + '</div>';
  }

  function clearHomeSearch() {
    state.homeQuery = '';
    state.homeSearchAll = false;
    var input = document.getElementById('home-search');
    if (input) { input.value = ''; toggleClearButton(input); input.focus(); }
    renderHomeResults();
  }

  /* ------------------------------------------------------------------ */
  /* All scales                                                         */
  /* ------------------------------------------------------------------ */

  function renderAllScalesPage() {
    var animateEnter = !allEntered;
    allEntered = true;
    var count = (S.meta.scales || []).length;
    root.innerHTML = '<main class="page all-page" id="main-content">' +
      '<div class="sticky-header all-header"><div class="topbar">' +
      '<button type="button" class="icon-btn" data-action="back" aria-label="' + esc(S.r('action_back')) + '">' + icon('ic_back') + '</button>' +
      '<div class="topbar-titles"><h1 class="topbar-title">' + esc(S.r('ui_all_scores')) + '</h1>' +
      '<div class="topbar-subtitle">' + esc(S.rp('scale_count_all', count)) + '</div></div></div>' +
      searchFieldHTML('all-search', state.allQuery, S.r('ui_search_scores'), 'clear-all-search') +
      '</div><div id="all-results" class="page-body"></div>' + footerHTML() + '</main>';
    renderAllResults(animateEnter);
  }

  function renderAllResults(animateEnter) {
    var el = document.getElementById('all-results');
    if (!el) return;
    var all = allScalesSorted();
    var q = state.allQuery.trim();
    var shown = q ? S.searchScales(all, q) : all;
    if (!shown.length) {
      el.innerHTML = emptyStateHTML(x('nothingFound'), S.r('settings_empty_search'));
      return;
    }
    el.innerHTML = '<div class="scale-list">' + shown.map(function (s, i) {
      return scaleCardHTML(s, animateEnter === true && i < 12 ? i : undefined);
    }).join('') + '</div>';
  }

  function clearAllSearch() {
    state.allQuery = '';
    var input = document.getElementById('all-search');
    if (input) { input.value = ''; toggleClearButton(input); input.focus(); }
    renderAllResults();
  }

  /* ------------------------------------------------------------------ */
  /* Scale form                                                         */
  /* ------------------------------------------------------------------ */

  function normalizeDataFields(rawFields) {
    return (rawFields || []).map(function (f) {
      var type = String(f.type || '').toLowerCase();
      var out = {
        id: f.id,
        type: type,
        label: S.tr(f.label || ''),
        unit: f.unit ? S.tr(f.unit) : '',
        optional: !!f.optional,
        defaultChecked: !!f.defaultChecked,
        required: !!f.requiredChoice,
        options: type === 'choice' ? (f.options || []).map(function (o) { return S.tr(o); }) : null,
        optionPoints: f.optionPoints || [],
        points: f.points || 0,
        min: f.min,
        max: f.max,
        decimals: f.decimals === undefined ? 0 : f.decimals,
        units: f.units ? f.units.map(function (u) {
          return {label: S.tr(u.label), hint: u.hint || '', factor: u.factor, offset: u.offset || 0,
            decimals: u.decimals === undefined ? 2 : u.decimals, key: u.key || u.label};
        }) : null,
        unitPrefKey: f.unitPrefKey || '',
        style: 'select',
        when: null,
        placeholder: '',
        hint: ''
      };
      if (type === 'choice') {
        out.placeholder = out.required ? S.r('scale_choice_placeholder') : '';
      }
      if (type === 'number' && !out.units) out.placeholder = out.unit || '';
      return out;
    });
  }

  function normalizeManualFields(rawFields) {
    return (rawFields || []).map(function (f) {
      if (f.type === 'section' || f.type === 'info') {
        return Object.assign({}, f);
      }
      var out = Object.assign({}, f);
      if (out.type === 'choice') {
        out.required = !!f.required;
        out.style = f.style || 'select';
        out.options = f.options || [];
        out.placeholder = f.placeholder || (out.required ? S.r('scale_choice_placeholder') : '');
      } else if (out.type === 'number') {
        out.optional = !!f.optional;
        out.decimals = f.decimals === undefined ? 2 : f.decimals;
        if (out.units) {
          out.units = out.units.map(function (u) {
            return Object.assign({}, u, {label: S.tr(u.label), key: u.key || u.label});
          });
        }
        out.placeholder = f.placeholder || (out.units ? '' : (f.unit || ''));
      } else if (out.type === 'check') {
        out.defaultChecked = !!f.defaultChecked;
        out.style = f.style || 'check';
      }
      return out;
    });
  }

  function scaleDefinition(tag) {
    var raw = S.scaleByTag(tag);
    if (!raw) return null;
    var meta = S.localizedScale(tag);
    if (raw.legacy) {
      var m = S.manualScales[tag];
      if (!m) return {meta: meta, fields: [], compute: null, isLegacy: true, source: '', intro: '', calculateLabel: S.r('ui_calculate_score')};
      return {
        meta: meta,
        fields: normalizeManualFields(m.fields),
        compute: m.compute,
        isLegacy: true,
        source: S.tr(m.source || meta.source || ''),
        intro: S.tr(m.intro || ''),
        calculateLabel: m.calculateLabel || (m.calculateKey ? S.r(m.calculateKey) : S.r('ui_calculate_score'))
      };
    }
    return {
      meta: meta,
      rawFields: raw.fields || [],
      fields: normalizeDataFields(raw.fields),
      compute: S.evaluators[tag] || null,
      isLegacy: false,
      source: meta.source || '',
      intro: '',
      calculateLabel: S.r('action_calculate')
    };
  }

  function unitFor(field, stateScale) {
    if (!field.units) return null;
    var idx = stateScale.unitIndex[field.id] || 0;
    return field.units[idx] || field.units[0];
  }

  function fromBase(field, value, stateScale) {
    if (!field.units) return value;
    var u = unitFor(field, stateScale);
    return (value - (u.offset || 0)) / u.factor;
  }

  function toBase(field, value, stateScale) {
    if (!field.units) return value;
    var u = unitFor(field, stateScale);
    return value * u.factor + (u.offset || 0);
  }

  function initScaleState(tag, historyId, example) {
    var def = scaleDefinition(tag);
    var fields = def.fields;
    var unitIndex = {};
    fields.forEach(function (f) {
      if (f.type === 'number' && f.units) unitIndex[f.id] = Store.getUnitIndex(f, tag);
    });
    var entry = null;
    if (historyId) {
      entry = Store.getHistory().find(function (e) { return e.id === historyId && e.tag === tag && Store.canReopen(e); }) || null;
    }
    var draft = null;
    if (!example && !historyId) try { draft = JSON.parse(localStorage.getItem('shkala.draft.' + tag)); } catch (e) {}
    if (!entry && draft && draft.version === CALCULATION_VERSION && draft.unitIndex) fields.forEach(function (f) { var idx = draft.unitIndex[f.id]; if (f.units && Number.isInteger(idx) && idx >= 0 && idx < f.units.length) unitIndex[f.id] = idx; });
    var inputs = entry ? Store.normalizeInputs(entry.inputs) : draft && draft.version === CALCULATION_VERSION ? Store.normalizeInputs(draft.inputs) : null;
    var initial = {};
    if (example) {
      inputs = {choices: example.values, numbers: example.values};
      // Use base units so the example does not depend on saved preferences.
      fields.forEach(function (f) {
        if (f.units) unitIndex[f.id] = Math.max(0, f.units.findIndex(function (u) { return u.factor === 1 && !u.offset; }));
      });
    }
    fields.forEach(function (f) {
      if (f.type === 'section' || f.type === 'info') return;
      var saved = inputs ? (f.type === 'number' ? inputs.numbers[f.id] : inputs.choices[f.id]) : undefined;
      if (f.type === 'check') {
        initial[f.id] = saved !== undefined ? (Number(saved) ? 1 : 0) : (f.defaultChecked ? 1 : 0);
      } else if (f.type === 'choice') {
        var count = f.options ? f.options.length : 0;
        if (saved !== undefined && isFinite(Number(saved)) && Number(saved) >= 0 && Number(saved) < count) {
          initial[f.id] = Math.trunc(Number(saved));
        } else {
          initial[f.id] = f.required ? -1 : 0;
        }
      } else if (f.type === 'number') {
        if (saved !== undefined && isFinite(Number(saved))) {
          initial[f.id] = fromBase(f, Number(saved), {unitIndex: {[f.id]: unitIndex[f.id] || 0}});
        } else {
          initial[f.id] = null;
        }
      }
    });
    return {
      tag: tag,
      def: def,
      fields: fields,
      unitIndex: unitIndex,
      initial: initial,
      example: example,
      reopened: !!entry,
      originalEntry: entry,
      draft: !entry && draft && draft.version === CALCULATION_VERSION ? draft : null,
      result: null,
      savedAt: null,
      savedEntryId: null,
      error: null
    };
  }

  function initialRawValues(scaleState) {
    var choices = {}, numbers = {};
    scaleState.fields.forEach(function (f) {
      if (f.type === 'section' || f.type === 'info') return;
      var v = scaleState.initial[f.id];
      if (f.type === 'check') choices[f.id] = v ? 1 : 0;
      else if (f.type === 'choice') choices[f.id] = v === undefined ? (f.required ? -1 : 0) : v;
      else if (f.type === 'number' && v !== null && v !== undefined && isFinite(Number(v))) {
        numbers[f.id] = toBase(f, Number(v), scaleState);
      }
    });
    return S.values(choices, numbers);
  }

  function isFieldInitiallyVisible(field, scaleState) {
    if (!field.when) return true;
    try { return !!field.when(initialRawValues(scaleState)); } catch (e) { return true; }
  }

  function formatDisplayNumber(field, displayValue, scaleState) {
    if (displayValue === null || displayValue === undefined || !isFinite(Number(displayValue))) return '';
    var decimals = field.units ? unitFor(field, scaleState).decimals : (field.decimals === undefined ? 4 : field.decimals);
    return S.fmtTrim(Number(displayValue), decimals);
  }

  function fieldPlaceholder(field, scaleState) {
    if (field.type === 'number') {
      if (field.units) {
        var u = unitFor(field, scaleState);
        return u && u.hint ? String(u.hint) : '';
      }
      return field.placeholder || '';
    }
    return field.placeholder || '';
  }

  function unitButtonHTML(field, scaleState) {
    if (!field.units) return '';
    var u = unitFor(field, scaleState);
    return '<button type="button" class="unit-btn" data-action="open-unit" data-field="' + esc(field.id) +
      '" aria-label="' + esc(field.label + ' — ' + u.label) + '">' + esc(u.label) + icon('ic_arrow_down') + '</button>';
  }

  function labelHTML(field, forId) {
    return '<div class="field-head"><label class="field-label"' + (forId ? ' for="' + forId + '"' : '') + '>' +
      esc(field.label) + '</label></div>';
  }

  function fieldHTML(field, scaleState, tag) {
    if (field.type === 'section') {
      return '<h2 class="form-section-title">' + esc(field.label) + '</h2>' +
        (field.hint ? '<p class="form-section-hint">' + esc(field.hint) + '</p>' : '');
    }
    if (field.type === 'info') {
      return '<div class="info-box tone-' + esc(field.tone || 'info') + '">' + newline(field.text) + '</div>';
    }
    var visible = isFieldInitiallyVisible(field, scaleState);
    var hiddenAttr = visible ? '' : ' hidden';
    var fid = 'f-' + tag + '-' + field.id;
    var v = scaleState.initial[field.id];
    var inner = '';
    if (field.type === 'check') {
      var checked = v ? ' checked' : '';
      if (field.style === 'switch') {
        inner = '<label class="switch-row" for="' + fid + '"><span class="switch-label">' + esc(field.label) + '</span>' +
          '<input id="' + fid + '" type="checkbox" data-field-id="' + esc(field.id) + '" data-field-type="check"' + checked + '>' +
          '<span class="switch-track" aria-hidden="true"></span></label>';
      } else {
        inner = '<label class="check-row" for="' + fid + '"><input id="' + fid + '" type="checkbox" data-field-id="' + esc(field.id) +
          '" data-field-type="check"' + checked + '><span class="checkbox-box" aria-hidden="true">' + CHECK_PATH + '</span>' +
          '<span class="check-label">' + esc(field.label) + '</span></label>';
      }
    } else if (field.type === 'choice') {
      if (field.style === 'radio') {
        var name = 'radio-' + tag + '-' + field.id;
        inner = (field.label ? '<div class="field-head"><span class="field-label">' + esc(field.label) + '</span></div>' : '') +
          '<div class="radio-group" role="radiogroup" aria-label="' + esc(field.label || field.groupLabel || field.id) + '">' +
          field.options.map(function (opt, i) {
            var isChecked = Number(v) === i;
            return '<label class="radio-row"><input type="radio" name="' + name + '" value="' + i +
              '" data-field-id="' + esc(field.id) + '" data-field-type="choice"' + (isChecked ? ' checked' : '') + '>' +
              '<span class="radio-mark" aria-hidden="true"></span><span class="radio-label">' + esc(opt) + '</span></label>';
          }).join('') + '</div>';
      } else {
        var idx = Number(v);
        var hasVal = idx >= 0 && idx < field.options.length;
        var text = hasVal ? field.options[idx] : (field.placeholder || S.r('scale_choice_placeholder'));
        inner = labelHTML(field) +
          '<button type="button" class="select-btn' + (hasVal ? '' : ' placeholder') + '" data-field-id="' + esc(field.id) +
          '" data-field-type="choice" data-action="open-options" data-selected="' + (hasVal ? idx : -1) +
          '" aria-haspopup="listbox" aria-expanded="false" aria-label="' + esc(field.label) + '">' +
          '<span class="select-value">' + esc(text) + '</span>' + icon('ic_arrow_down', 'select-arrow') + '</button>';
      }
    } else if (field.type === 'number') {
      var u = unitFor(field, scaleState);
      var displayVal = formatDisplayNumber(field, v, scaleState);
      inner = '<div class="field-head"><label class="field-label" for="' + fid + '">' + esc(field.label) + '</label>' +
        unitButtonHTML(field, scaleState) + '</div>' +
        '<input id="' + fid + '" class="input ym-disable-keys" type="text" inputmode="decimal" autocomplete="off" ' +
        'data-field-id="' + esc(field.id) + '" data-field-type="number" value="' + esc(displayVal) + '" placeholder="' +
        esc(fieldPlaceholder(field, scaleState)) + '" aria-label="' + esc(field.label) + '"' +
        (field.optional ? ' data-optional="true"' : '') +
        (field.min !== undefined && field.min !== null ? ' data-min="' + esc(field.min) + '"' : '') +
        (field.max !== undefined && field.max !== null ? ' data-max="' + esc(field.max) + '"' : '') + '>' +
        (field.hint ? '<div class="field-hint">' + esc(field.hint) + '</div>' : '');
    }
    var wrapClass = 'field-wrap field-' + field.type + (field.style === 'switch' ? ' field-switch' : '');
    return '<div class="' + wrapClass + '" data-field-wrap="' + esc(field.id) + '"' + hiddenAttr + '>' + inner + '</div>';
  }

  function formGroupsHTML(fields, scaleState, tag) {
    var groups = [];
    var cur = {title: '', hint: '', items: []};
    fields.forEach(function (f) {
      if (f.type === 'section') {
        if (cur.title || cur.items.length) groups.push(cur);
        cur = {title: f.label, hint: f.hint || '', items: []};
      } else {
        if (!f.label && cur.title) f.groupLabel = cur.title;
        cur.items.push(f);
      }
    });
    if (cur.title || cur.items.length) groups.push(cur);
    return groups.map(function (g) {
      var inner = g.items.map(function (f) { return fieldHTML(f, scaleState, tag); }).join('');
      if (!inner && !g.title) return '';
      return '<section class="form-card">' +
        (g.title ? '<div class="form-section-head"><h2 class="form-section-title">' + esc(g.title) + '</h2>' +
          (g.hint ? '<p class="form-section-hint">' + esc(g.hint) + '</p>' : '') + '</div>' : '') +
        '<div class="form-fields">' + inner + '</div></section>';
    }).join('');
  }

  function sourceHTML(def, forPrint) {
    var src = def.source || '';
    var parts = '<div class="source-block">';
    if (src) parts += '<p class="source-text">' + esc(S.r('score_source_prefix', src)) + '</p>';
    parts += '<p class="source-disclaimer">' + esc(S.r('score_disclaimer')) + '</p>';
    var subject = S.r('score_feedback_subject', def.meta.title);
    if (!forPrint) parts += '<a class="feedback-link" href="mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '">' + esc(S.r('score_feedback_link')) + '</a>';
    return parts + '</div>';
  }

  function relatedFor(tag) {
    var self = S.scaleByTag(tag);
    if (!self) return [];
    var out = [];
    var seen = {};
    seen[tag] = true;
    var add = function (t) {
      if (!t || seen[t] || out.length >= 3) return;
      var s = S.scaleByTag(t);
      if (!s) return;
      seen[t] = true;
      out.push(s);
    };
    (S.meta.related && S.meta.related[tag] || []).forEach(add);
    allScalesSorted().forEach(function (s) {
      if (s.category === self.category) add(s.tag);
    });
    return out;
  }

  function bmiScaleHTML(scaleState) {
    var data = scaleState.resultInputs;
    if (scaleState.tag !== 'bmi' || !data || data.numbers.age < 18) return '';
    var height = data.numbers.height / 100;
    var bmi = data.numbers.weight / (height * height);
    if (!isFinite(bmi)) return '';
    var position = (Math.max(15, Math.min(40, bmi)) - 15) * 4;
    return '<figure class="bmi-scale" aria-label="' + esc(S.r('bmi_scale_label')) + '">' +
      '<figcaption>' + esc(S.r('bmi_scale_label')) + '</figcaption>' +
      '<div class="bmi-scale-track"><span class="bmi-scale-marker" style="left:clamp(7px, ' + position + '%, calc(100% - 7px))" aria-hidden="true">▼</span></div>' +
      '<div class="bmi-scale-ticks" aria-hidden="true">' + [15, 18.5, 25, 30, 35, 40].map(function (tick) {
        return '<span style="left:' + ((tick - 15) * 4) + '%">' + tick + '</span>';
      }).join('') + '</div></figure>';
  }

  function resultHTML(scaleState) {
    var result = scaleState.result;
    var notice = scaleState.example ? '<p class="info-box">' + esc(x('example_mode')) + '</p>' : '';
    if (!result && notice) return notice;
    if (!result) {
      return '<div class="result-placeholder" id="result-placeholder">' + esc(S.r('result_placeholder')) + '</div>' +
        '<div class="result-meta-row"><span class="autosave-state" id="autosave-state">' + esc(S.r('result_autosave_hint')) + '</span>' +
        '<button type="button" class="btn btn-tonal btn-share" data-action="share-result">' + icon('ic_share') +
        '<span>' + esc(S.r('result_share')) + '</span></button></div>';
    }
    var level = result.level || 0;
    var html = '<div class="result-score level-' + level + '">' + esc(result.score) + '</div>';
    if (result.interpretation) html += '<div class="result-interpretation">' + newline(result.interpretation) + '</div>';
    if (result.recommendation) html += '<div class="result-recommendation rec-level-' + level + '">' + newline(result.recommendation) + '</div>';
    if (result.details && result.details.length) {
      html += '<div class="result-details">' + result.details.map(function (d) { return '<p>' + newline(d) + '</p>'; }).join('') + '</div>';
    }
    html += bmiScaleHTML(scaleState);
    if (scaleState.stale) return notice + '<strong role="status">' + esc(x('result_old')) + '</strong>' + html;
    if (scaleState.example) {
      var selected = scaleState.fields.filter(function (field) {
        return field.type === 'check' && scaleState.example.values[field.id];
      }).map(function (field) { return esc(field.label); });
      var math = scaleState.edited ? '' : '<p><strong>' + esc(x('example_math')) + '</strong><br>' +
        (selected.length ? selected.join(' · ') + '<br>' : '') + esc(scaleState.example.math) + '</p>';
      return notice + html + math;
    }
    var savedLabel = scaleState.savedAt ? S.r('result_saved_at', S.formatDate(scaleState.savedAt, false).split(' ')[1]) : S.r('result_autosave_hint');
    html += '<div class="result-meta-row"><span class="autosave-state' + (scaleState.savedAt ? ' is-saved' : '') + '" id="autosave-state">' +
      esc(savedLabel) + '</span>' +
      '<button type="button" class="btn btn-tonal btn-share" data-action="share-result">' + icon('ic_share') +
      '<span>' + esc(S.r('result_share')) + '</span></button></div>';
    html += '<button type="button" class="btn btn-tonal" data-action="print-report">' + esc(x('printReport')) + '</button>';
    var related = relatedFor(scaleState.tag);
    if (related.length) {
      html += '<div class="related-section"><h3 class="related-title">' + esc(S.r('related_title')) + '</h3><div class="chips">' +
        related.map(function (s) {
          return '<a class="chip" href="#/scale/' + encodeURIComponent(s.tag) + '">' + esc(S.tr(s.title)) + '</a>';
        }).join('') + '</div></div>';
    }
    return html;
  }

  function renderScalePage(parsed, example) {
    var raw = S.scaleByTag(parsed.tag);
    if (!raw) { renderNotFound(); return; }
    var def = scaleDefinition(parsed.tag);
    if (!def || (def.isLegacy && !def.compute) || (!def.isLegacy && !def.compute)) {
      renderNotFound();
      return;
    }
    var scaleState = initScaleState(parsed.tag, example ? null : parsed.historyId, example);
    state.scale = scaleState;
    var meta = def.meta;
    var body = '';
    body += '<div class="form-tools">' +
      (example ? '<strong>' + esc(x('example_mode')) + '</strong>' : '') +
      '<button type="button" class="btn btn-tonal" data-action="example">' +
      esc(x(example ? 'example_end' : 'example_load')) + '</button></div>';
    if (def.intro) body += '<div class="info-box intro-box tone-info">' + newline(def.intro) + '</div>';
    body += '<div class="form-tools"><span id="form-progress" role="status"></span><button type="button" class="text-btn" data-action="next-missing">' + esc(x('nextMissing')) + '</button><span id="draft-status"></span></div>';
    if (scaleState.draft) body += '<div class="info-box tone-info" id="restored-input">' + esc(x('restoredInput')) +
      ' <button type="button" class="text-btn" data-action="reset-scale">' + esc(x('startOver')) + '</button></div>';
    var original = scaleState.originalEntry;
    var changed = original && original.calculationVersion !== CALCULATION_VERSION;
    if (changed) body += '<div class="info-box tone-info" role="status">' + esc(x('changedVersion')) + '</div>';
    body += '<form id="scale-form" novalidate>' +
      formGroupsHTML(def.fields, scaleState, parsed.tag) +
      '<div id="form-error" class="form-error" role="alert" hidden></div>' +
      '<button type="submit" class="btn btn-primary btn-calculate">' + esc(def.calculateLabel) + '</button>' +
      '</form>' +
      '<div id="result-region" class="result-region" aria-live="polite">' + resultHTML(scaleState) + '</div>' +
      (original ? '<details class="original-result"' + (changed ? ' open' : '') + '><summary>' + esc(x('oldResult')) +
        ' · ' + esc(S.formatDate(original.time, true)) + ' · ' + esc(x('algorithm')) + ': ' +
        esc(original.calculationVersion || x('unknownVersion')) + '</summary><p>' + newline(original.body) + '</p></details>' : '') +
      '<button type="button" class="btn btn-tonal btn-reset" data-action="reset-scale">' + esc(example ? x('example_end') : S.r('action_reset')) + '</button>' +
      sourceHTML(def) +
      '<div class="scale-support"><a class="support-pill" href="' + SUPPORT_URL + '" target="_blank" rel="noopener noreferrer">' +
      esc(S.r('support_project')) + '</a></div>';
    root.innerHTML = '<main class="page scale-page ym-hide-content' + (def.isLegacy ? ' legacy-scale' : '') + '" id="main-content">' +
      '<div class="float-back-wrap"><button type="button" class="icon-btn back-fab" data-action="back" aria-label="' +
      esc(S.r('action_back')) + '">' + icon('ic_back') + '</button></div>' +
      '<div class="page-body scale-body">' +
      '<section class="hero-card scale-hero" ' + heroStyle(meta.hero) + '>' +
      '<div class="hero-copy"><div class="hero-eyebrow">' + esc(meta.eyebrow) + '</div>' +
      '<h1 class="hero-title">' + esc(meta.title) + '</h1>' +
      '<p class="hero-subtitle">' + esc(meta.subtitle) + '</p></div>' +
      '<span class="hero-icon-badge">' + icon(meta.icon) + '</span></section>' +
      body + '</div></main>';
    document.title = meta.title + ' — ' + appName();
    if (scaleState.draft && scaleState.draft.display) scaleState.fields.forEach(function (f) { var w = fieldWrap(f.id); var input = w && w.querySelector('input[data-field-type=number]'); if (input && Object.prototype.hasOwnProperty.call(scaleState.draft.display, f.id)) input.value = scaleState.draft.display[f.id]; });
    updateProgress();
    if (scaleState.reopened) {
      // Поля восстановлены из истории; расчёт выполняется по кнопке, как в приложении.
    }
  }

  function findField(fieldId) {
    if (!state.scale) return null;
    return state.scale.fields.find(function (f) { return f.id === fieldId; }) || null;
  }

  function fieldWrap(fieldId) {
    var wraps = root.querySelectorAll('[data-field-wrap]');
    for (var i = 0; i < wraps.length; i++) {
      if (wraps[i].getAttribute('data-field-wrap') === fieldId) return wraps[i];
    }
    return null;
  }

  /** Read the form DOM. Hidden fields are omitted unless includeHidden. */
  function collectValues(includeHidden) {
    var scaleState = state.scale;
    var choices = {}, numbers = {}, display = {};
    if (!scaleState) return {choices: choices, numbers: numbers, display: display, values: S.values(choices, numbers)};
    scaleState.fields.forEach(function (f) {
      if (f.type === 'section' || f.type === 'info') return;
      var wrap = fieldWrap(f.id);
      if (!wrap) return;
      if (!includeHidden && wrap.hidden) return;
      if (f.type === 'check') {
        var cb = wrap.querySelector('input[type="checkbox"]');
        choices[f.id] = cb && cb.checked ? 1 : 0;
      } else if (f.type === 'choice') {
        if (f.style === 'radio') {
          var checked = wrap.querySelector('input[type="radio"]:checked');
          choices[f.id] = checked ? Number(checked.value) : (f.required ? -1 : 0);
        } else {
          var btn = wrap.querySelector('[data-action="open-options"]');
          var sel = btn ? Number(btn.getAttribute('data-selected')) : (f.required ? -1 : 0);
          choices[f.id] = isFinite(sel) ? sel : (f.required ? -1 : 0);
        }
      } else if (f.type === 'number') {
        var input = wrap.querySelector('input[data-field-type="number"]');
        var raw = input ? input.value : '';
        var parsed = S.parseNumber(raw);
        display[f.id] = raw;
        if (raw.trim() !== '' && isFinite(parsed)) {
          numbers[f.id] = toBase(f, parsed, scaleState);
        }
      }
    });
    return {choices: choices, numbers: numbers, display: display, values: S.values(choices, numbers)};
  }

  function updateConditionalFields() {
    if (!state.scale) return;
    var raw = collectValues(true).values;
    state.scale.fields.forEach(function (f) {
      if (f.type === 'section' || f.type === 'info' || typeof f.when !== 'function') return;
      var wrap = fieldWrap(f.id);
      if (!wrap) return;
      var visible;
      try { visible = !!f.when(raw); } catch (e) { visible = true; }
      wrap.hidden = !visible;
      // Disable hidden controls so keyboard navigation skips them.
      wrap.querySelectorAll('input, button').forEach(function (el) { el.disabled = !visible; });
    });
  }

  function showFormErrors(errors) {
    var box = document.getElementById('form-error');
    root.querySelectorAll('.field-wrap.field-invalid').forEach(function (w) { w.classList.remove('field-invalid'); });
    if (!box) return;
    if (!errors || !errors.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.innerHTML = '<div class="form-error-title">' + esc(errors.length > 1 ? x('formCheck') : errors[0].message) + '</div>' +
      (errors.length > 1 ? '<ul>' + errors.map(function (e) { return '<li>' + esc(e.message) + '</li>'; }).join('') + '</ul>' : '');
    box.hidden = false;
    errors.forEach(function (e) {
      if (e.fieldId) {
        var w = fieldWrap(e.fieldId);
        if (w) w.classList.add('field-invalid');
      }
    });
    var first = errors[0].fieldId ? fieldWrap(errors[0].fieldId) : null;
    if (first) {
      var ctl = first.querySelector('input:not([type="hidden"]), button, textarea');
      if (ctl) {
        try { ctl.focus({preventScroll: true}); } catch (e) { ctl.focus(); }
      }
      first.scrollIntoView({block: 'center', behavior: prefersReduced() ? 'auto' : 'smooth'});
    } else {
      box.scrollIntoView({block: 'center', behavior: prefersReduced() ? 'auto' : 'smooth'});
    }
  }

  function clearFormErrors() {
    var box = document.getElementById('form-error');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    root.querySelectorAll('.field-wrap.field-invalid').forEach(function (w) { w.classList.remove('field-invalid'); });
  }

  function prefersReduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function validateAndRead() {
    var scaleState = state.scale;
    var errors = [];
    var collected = collectValues(false);
    scaleState.fields.forEach(function (f) {
      if (f.type === 'section' || f.type === 'info') return;
      var wrap = fieldWrap(f.id);
      if (!wrap || wrap.hidden) return;
      if (f.type === 'choice') {
        var idx = collected.choices[f.id];
        if (f.required && (idx === undefined || idx < 0)) {
          errors.push({fieldId: f.id, message: S.r('scale_choice_required', f.label || f.groupLabel || '')});
        }
      } else if (f.type === 'number') {
        var raw = (collected.display[f.id] || '').trim();
        if (raw === '') {
          if (!f.optional) errors.push({fieldId: f.id, message: S.r('scale_field_required', f.label)});
          return;
        }
        var val = S.parseNumber(raw);
        if (!isFinite(val)) {
          errors.push({fieldId: f.id, message: S.r('scale_field_required', f.label)});
          return;
        }
        var base = toBase(f, val, scaleState);
        if ((f.min !== undefined && f.min !== null && base < f.min - 1e-9) ||
            (f.max !== undefined && f.max !== null && base > f.max + 1e-9)) {
          var minD = (f.min === undefined || f.min === null) ? null : fromBase(f, f.min, scaleState);
          var maxD = (f.max === undefined || f.max === null) ? null : fromBase(f, f.max, scaleState);
          var dec = f.units ? unitFor(f, scaleState).decimals : (f.decimals || 0);
          var minText = minD === null ? '—' : S.fmtTrim(minD, dec);
          var maxText = maxD === null ? '—' : S.fmtTrim(maxD, dec);
          errors.push({fieldId: f.id, message: S.r('scale_field_out_of_range', f.label, minText, maxText)});
        }
      }
    });
    return {errors: errors, collected: collected};
  }

  function dataSum(rawFields, values) {
    var total = 0;
    (rawFields || []).forEach(function (f) {
      if (f.type === 'CHECK') {
        if (values.checked(f.id)) total += f.points || 0;
      } else if (f.type === 'CHOICE') {
        var idx = values.choice(f.id);
        if (idx >= 0 && idx < (f.optionPoints || []).length) total += f.optionPoints[idx];
      }
    });
    return total;
  }

  function updateProgress() {
    if (!document.getElementById('scale-form') || !state.scale) return;
    var errors = validateAndRead().errors;
    var total = state.scale.fields.filter(function (f) { var w = fieldWrap(f.id); return w && !w.hidden && (f.type === 'number' && !f.optional || f.type === 'choice' && f.required); }).length;
    var el = document.getElementById('form-progress');
    if (el) el.textContent = x('progress') + ': ' + Math.max(0, total - errors.length) + ' / ' + total;
  }

  function markPrevious() {
    var scale = state.scale;
    if (!scale || !scale.result || scale.stale) return;
    scale.stale = true;
    document.getElementById('result-region').innerHTML = resultHTML(scale);
    document.querySelector('.btn-calculate').textContent = x('recalculate');
    var report = document.getElementById('print-report');
    if (report) report.remove();
  }

  function saveDraft(edited) {
    if (!document.getElementById('scale-form') || !state.scale) return;
    if (edited) {
      state.scale.edited = true;
      markPrevious();
    }
    if (state.scale.example) { updateProgress(); return; }
    var data = collectValues(true);
    var cleanHash = '#/scale/' + encodeURIComponent(state.scale.tag);
    if (currentRouteHash().indexOf('?h=') >= 0) { history.replaceState({depth: navDepth}, '', cleanHash); renderedHash = cleanHash; }
    try {
      localStorage.setItem('shkala.draft.' + state.scale.tag, JSON.stringify({version: CALCULATION_VERSION, time: Date.now(), inputs: {choices: data.choices, numbers: data.numbers}, display: data.display, unitIndex: state.scale.unitIndex}));
      var el = document.getElementById('draft-status');
      if (el) el.textContent = x('draftSaved') + ' · ' + S.formatDate(Date.now(), true);
    } catch (e) { /* Storage can be unavailable; the current form stays usable. */ }
    updateProgress();
  }

  function printReport() {
    if (!state.scale || !state.scale.result || state.scale.stale || state.scale.example) { toast(S.r('result_need_calc')); return; }
    var old = document.getElementById('print-report'); if (old) old.remove();
    var report = document.createElement('article'); report.id = 'print-report';
    report.className = 'ym-hide-content';
    var data = state.scale.resultInputs;
    report.innerHTML = '<h1>' + esc(state.scale.def.meta.title) + '</h1><p>' + esc(S.formatDate(state.scale.savedAt, true)) + ' · ' + esc(x('algorithm')) + ': ' + CALCULATION_VERSION + '</p>' +
      state.scale.fields.map(function (f) {
        if (!data || !Object.prototype.hasOwnProperty.call(data.numbers, f.id) && !Object.prototype.hasOwnProperty.call(data.choices, f.id)) return '';
        var value = f.type === 'number' ? data.display[f.id] + ' ' + (f.units ? unitFor(f, {unitIndex: state.scale.resultUnitIndex}).label || '' : '') : f.type === 'choice' ? f.options[data.choices[f.id]] : String(data.choices[f.id]);
        return '<p>' + esc(String(f.label || f.id).replace(/[\s:：]+$/, '')) + ': ' + esc(value) + '</p>';
      }).join('') + '<hr><div>' + newline(S.outcomeBody(state.scale.result)) + '</div>' + sourceHTML(state.scale.def, true);
    document.body.appendChild(report); window.print();
  }

  function calculateScale() {
    if (!state.scale) return;
    var checked = validateAndRead();
    if (checked.errors.length) {
      markPrevious();
      showFormErrors(checked.errors);
      return;
    }
    clearFormErrors();
    var scaleState = state.scale;
    var def = scaleState.def;
    var values = checked.collected.values;
    var outcome;
    try {
      if (def.isLegacy) {
        outcome = def.compute(values, {tag: scaleState.tag, meta: def.meta});
      } else {
        var sum = dataSum(def.rawFields, values);
        outcome = def.compute(values, sum);
      }
      outcome = S.outcome(outcome);
    } catch (err) {
      markPrevious();
      showFormErrors([{message: (err && err.message) ? err.message : x('errorGeneric')}]);
      return;
    }
    var body = S.outcomeBody(outcome);
    var inputs = {choices: checked.collected.choices, numbers: checked.collected.numbers};
    var entry = scaleState.example ? null : Store.addHistory({
      tag: scaleState.tag,
      calculationVersion: CALCULATION_VERSION,
      scale: def.meta.title,
      body: body,
      inputs: inputs,
      time: Date.now()
    });
    scaleState.stale = false;
    document.querySelector('.btn-calculate').textContent = def.calculateLabel;
    scaleState.result = outcome;
    scaleState.resultInputs = checked.collected;
    scaleState.resultUnitIndex = Object.assign({}, scaleState.unitIndex);
    var restored = document.getElementById('restored-input');
    if (restored) restored.remove();
    if (!scaleState.example && (!scaleState.originalEntry || scaleState.edited)) try { localStorage.removeItem("shkala.draft." + scaleState.tag); } catch (e) {}
    scaleState.savedAt = entry ? entry.time : Date.now();
    scaleState.savedEntryId = entry ? entry.id : null;
    if (entry) {
      // Keep a deep link pointed at the freshly saved inputs, so reload and
      // «Продолжить» reopen the current calculation rather than an older one.
      var savedHash = '#/scale/' + encodeURIComponent(scaleState.tag) + '?h=' + encodeURIComponent(entry.id);
      if (currentRouteHash() !== savedHash) {
        try {
          history.replaceState({depth: navDepth}, '', savedHash);
          renderedHash = savedHash;
        } catch (e) { /* ignore: URL sync is a nicety */ }
      }
    }
    var region = document.getElementById('result-region');
    if (region) region.innerHTML = resultHTML(scaleState);
    requestAnimationFrame(function () {
      var el = document.getElementById('result-placeholder') || region;
      var target = region ? region.querySelector('.result-score') || region : null;
      if (target) {
        var rect = target.getBoundingClientRect();
        if (rect.top < 72 || rect.bottom > window.innerHeight - 16) {
          target.scrollIntoView({block: 'center', behavior: prefersReduced() ? 'auto' : 'smooth'});
        }
      }
    });
  }

  function shareCurrentResult() {
    if (!state.scale || !state.scale.result || state.scale.stale || state.scale.example) {
      toast(S.r('result_need_calc'));
      return;
    }
    var def = state.scale.def;
    var text = def.meta.title + '\n' + S.formatDate(Date.now(), true) + '\n\n' + S.outcomeBody(state.scale.result) + '\n\n' + S.r('result_share_footer');
    shareText(text, def.meta.title);
  }

  function resetScale() {
    if (!state.scale) return;
    if (state.scale.example) {
      var previous = state.scale.previous;
      state.scale = previous.scale;
      root.replaceChildren(previous.page);
      window.scrollTo(0, previous.scroll);
      return;
    }
    var tag = state.scale.tag;
    try { localStorage.removeItem('shkala.draft.' + tag); } catch (e) {}
    var cleanHash = '#/scale/' + encodeURIComponent(tag);
    if (currentRouteHash() !== cleanHash) {
      try {
        history.replaceState({depth: navDepth}, '', cleanHash);
        renderedHash = cleanHash;
      } catch (e) { /* ignore */ }
    }
    clearFormErrors();
    var prevScroll = window.scrollY;
    renderCurrent({keepScroll: true});
    // Keep the user near the form rather than jumping abruptly to the top.
    requestAnimationFrame(function () { window.scrollTo(0, Math.min(prevScroll, 120)); });
  }

  function updateUnitUI(fieldId, newIndex) {
    var field = findField(fieldId);
    if (!field || !field.units || !field.units[newIndex]) return;
    var scaleState = state.scale;
    var wrap = fieldWrap(fieldId);
    if (!wrap) return;
    var input = wrap.querySelector('input[data-field-type="number"]');
    var oldUnit = unitFor(field, scaleState);
    var newUnit = field.units[newIndex];
    if (input && input.value.trim() !== '') {
      var displayVal = S.parseNumber(input.value);
      if (isFinite(displayVal)) {
        var base = displayVal * oldUnit.factor + (oldUnit.offset || 0);
        var converted = (base - (newUnit.offset || 0)) / newUnit.factor;
        input.value = S.fmtTrim(converted, newUnit.decimals);
      }
    }
    if (input) input.placeholder = newUnit.hint || '';
    scaleState.unitIndex[fieldId] = newIndex;
    if (!scaleState.example) Store.setUnitIndex(field, scaleState.tag, newIndex);
    var btn = wrap.querySelector('[data-action="open-unit"]');
    if (btn) {
      btn.innerHTML = esc(newUnit.label) + icon('ic_arrow_down');
      btn.setAttribute('aria-label', field.label + ' — ' + newUnit.label);
    }
    clearFormErrors();
  }

  function openChoiceSheet(fieldId) {
    var field = findField(fieldId);
    if (!field) return;
    var btn = root.querySelector('[data-action="open-options"][data-field="' + cssEscape(fieldId) + '"]');
    if (!btn) {
      var wrap = fieldWrap(fieldId);
      btn = wrap ? wrap.querySelector('[data-action="open-options"]') : null;
    }
    var current = btn ? Number(btn.getAttribute('data-selected')) : 0;
    var options = field.options.map(function (o) { return {label: o}; });
    activeModal = {type: 'choices', fieldId: fieldId};
    optionsSheetHTML('', field.label, options, current, 'pick-choice');
  }

  function openUnitSheet(fieldId) {
    var field = findField(fieldId);
    if (!field || !field.units) return;
    var current = state.scale.unitIndex[fieldId] || 0;
    activeModal = {type: 'units', fieldId: fieldId};
    optionsSheetHTML('', field.label, field.units.map(function (u) { return {label: u.label}; }), current, 'pick-unit');
  }

  function optionsSheetHTML(eyebrow, title, options, current, action) {
    var html = '<div class="sheet-handle" aria-hidden="true"></div>' +
      '<div class="sheet-head"><div><div class="sheet-title" id="sheet-title">' + esc(title) + '</div></div>' +
      '<button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="' + esc(x('close')) + '">' + icon('ic_close') + '</button></div>' +
      '<div class="option-list" role="listbox" aria-labelledby="sheet-title">' +
      options.map(function (opt, i) {
        return '<button type="button" class="option-item' + (i === current ? ' selected' : '') + '" style="--option-index:' + Math.min(i, 10) +
          '" role="option" aria-selected="' + (i === current) + '" data-action="' + action + '" data-index="' + i + '"><span>' + esc(opt.label) + '</span>' +
          (i === current ? CHECK_PATH : '') + '</button>';
      }).join('') + '</div>';
    showModal(html, {className: 'sheet', backdropClass: 'sheet-backdrop', ariaLabel: title, initialFocus: '.option-item.selected'});
  }

  function pickChoice(index) {
    if (!activeModal) return;
    var fieldId = activeModal.fieldId;
    var field = findField(fieldId);
    if (!field || !field.options[index]) { closeModal(true); return; }
    var wrap = fieldWrap(fieldId);
    var btn = wrap ? wrap.querySelector('[data-action="open-options"]') : null;
    if (btn) {
      btn.setAttribute('data-selected', String(index));
      btn.classList.remove('placeholder');
      var v = btn.querySelector('.select-value');
      if (v) v.textContent = field.options[index];
    }
    closeModal(true);
    clearFormErrors();
    updateConditionalFields();
    saveDraft(true);
  }

  function pickUnit(index) {
    if (!activeModal) return;
    var fieldId = activeModal.fieldId;
    closeModal(true);
    updateUnitUI(fieldId, index);
    updateConditionalFields();
    saveDraft(true);
  }

  function cssEscape(value) {
    if (window.CSS && CSS.escape) return CSS.escape(value);
    return String(value).replace(/["\\]/g, '\\$&');
  }

  /* ------------------------------------------------------------------ */
  /* History                                                            */
  /* ------------------------------------------------------------------ */

  function resolveHistoryScale(entry) {
    if (!entry) return null;
    if (entry.tag && S.scaleByTag(entry.tag)) return S.scaleByTag(entry.tag);
    var wanted = String(entry.scale || '').trim().toLowerCase().replace(/^шкала\s+/, '=');
    if (!wanted) return null;
    wanted = wanted.replace(/^=/, '');
    var scales = S.meta.scales || [];
    for (var i = 0; i < scales.length; i++) {
      var s = scales[i];
      var titles = [s.title, S.tr(s.title)];
      for (var j = 0; j < titles.length; j++) {
        var norm = String(titles[j]).trim().toLowerCase().replace(/^шкала\s+/, '');
        if (norm === wanted) return s;
      }
      var aliases = s.aliases || [];
      for (var k = 0; k < aliases.length; k++) {
        if (String(aliases[k]).toLowerCase() === wanted) return s;
      }
    }
    return null;
  }

  function renderHistoryPage() {
    var total = Store.getHistory().length;
    root.innerHTML = '<main class="page history-page ym-hide-content" id="main-content">' +
      '<div class="sticky-header history-header"><div class="topbar">' +
      '<button type="button" class="icon-btn" data-action="back" aria-label="' + esc(S.r('action_back')) + '">' + icon('ic_back') + '</button>' +
      '<div class="topbar-titles"><h1 class="topbar-title">' + esc(S.r('history_title')) + '</h1></div>' +
      '<div class="topbar-actions"><button type="button" class="icon-btn danger-icon' + (total ? '' : ' hidden') +
      '" id="history-clear-btn" data-action="clear-history" aria-label="' + esc(S.r('history_clear')) + '">' + icon('ic_trash') + '</button></div></div>' +
      searchFieldHTML('history-search', state.historyQuery, S.r('history_search_hint'), 'clear-history-search') +
      '</div>' +
      '<div class="page-body history-body">' +
      '<section class="hero-card scale-hero history-hero" ' + heroStyle('icu') + '>' +
      '<div class="hero-copy"><div class="hero-eyebrow">' + esc(S.r('history_eyebrow')) + '</div>' +
      '<h1 class="hero-title">' + esc(S.r('history_hero_title')) + '</h1>' +
      '<p class="hero-subtitle">' + esc(S.r('history_hero_subtitle')) + '</p></div>' +
      '<span class="hero-icon-badge">' + icon('ic_history') + '</span></section>' +
      '<div class="history-count-row"><div class="eyebrow history-count" id="history-count"></div>' +
      '<div class="history-tools"><button type="button" class="text-btn" id="history-export-btn" data-action="export">' +
      esc(S.r('history_export')) + '</button><button type="button" class="text-btn" data-action="import">' +
      esc(S.r('history_import')) + '</button></div></div>' +
      '<div id="history-list"></div>' +
      '<div class="history-empty-hint hidden" id="history-no-results">' + esc(S.r('history_no_results')) + '</div>' +
      '</div></main>';
    refreshHistoryView();
  }

  function historyEntryHTML(entry, expanded) {
    var canOpen = !!resolveHistoryScale(entry);
    var noteText = entry.note ? S.r('history_note_share', entry.note) : S.r('history_add_note');
    var bodyClamped = expanded ? '' : ' clamped';
    return '<article class="history-card" data-history-card="' + esc(entry.id) + '">' +
      '<button type="button" class="history-card-main" data-action="toggle-history" data-id="' + esc(entry.id) + '" aria-expanded="' + (expanded ? 'true' : 'false') + '">' +
      '<span class="history-card-head"><span class="history-scale">' + esc(entry.scale || appName()) + '</span>' +
      '<span class="history-time">' + esc(S.formatDate(entry.time, true)) + '</span></span>' +
      '<span class="history-body' + bodyClamped + '">' + newline(entry.body || '') + '</span></button>' +
      '<button type="button" class="history-note' + (entry.note ? ' has-note' : '') + '" data-action="edit-note" data-id="' + esc(entry.id) + '">' +
      (entry.note ? icon('ic_save', 'note-icon') : '') + esc(noteText) + '</button>' +
      '<div class="history-actions">' +
      (canOpen ? '<button type="button" class="text-btn" data-action="open-history" data-id="' + esc(entry.id) + '">' +
        esc(S.r('history_open')) + icon('ic_chevron_right', 'btn-chevron') + '</button>' : '') +
      '<button type="button" class="text-btn" data-action="share-history" data-id="' + esc(entry.id) + '">' +
      icon('ic_share') + esc(S.r('result_share')) + '</button>' +
      '<button type="button" class="text-btn" data-action="pdf-history" data-id="' + esc(entry.id) + '">' + esc(x('pdfExport')) + '</button>' +
      '<button type="button" class="text-btn danger" data-action="delete-history" data-id="' + esc(entry.id) + '">' +
      icon('ic_trash') + esc(S.r('history_delete')) + '</button>' +
      '</div></article>';
  }

  function refreshHistoryView() {
    var all = Store.getHistory();
    var total = all.length;
    var q = state.historyQuery.trim();
    var filtered = q ? S.filterHistory(all, q) : all;
    var countEl = document.getElementById('history-count');
    if (countEl) {
      countEl.textContent = total === 0 ? S.r('history_count_empty') :
        (q ? S.r('history_found', filtered.length, total) : S.r('history_count', total));
    }
    var clearBtn = document.getElementById('history-clear-btn');
    if (clearBtn) clearBtn.classList.toggle('hidden', total === 0);
    var exportBtn = document.getElementById('history-export-btn');
    if (exportBtn) exportBtn.classList.toggle('hidden', total === 0);
    var noResults = document.getElementById('history-no-results');
    if (noResults) noResults.classList.toggle('hidden', !(total > 0 && filtered.length === 0));
    var list = document.getElementById('history-list');
    if (!list) return;
    if (total === 0) {
      list.innerHTML = '<div class="empty-state history-empty">' +
        '<div class="empty-icon">' + icon('ic_history') + '</div>' +
        '<div class="empty-title">' + esc(S.r('history_empty')) + '</div>' +
        '<p class="empty-text">' + esc(S.r('history_empty_hint')) + '</p>' +
        '<p class="empty-text muted">' + esc(S.r('history_empty_restore_hint')) + '</p></div>';
      return;
    }
    if (!filtered.length) { list.innerHTML = ''; return; }
    list.innerHTML = filtered.map(function (e) {
      return historyEntryHTML(e, !!state.historyExpanded[e.id]);
    }).join('');
  }

  function clearHistorySearch() {
    state.historyQuery = '';
    var input = document.getElementById('history-search');
    if (input) { input.value = ''; toggleClearButton(input); input.focus(); }
    refreshHistoryView();
  }

  function openHistoryEntry(id) {
    var entry = Store.getHistory().find(function (e) { return e.id === id; });
    if (!entry) return;
    var scale = resolveHistoryScale(entry);
    if (!scale) { toast(S.r('history_open_unavailable')); return; }
    if (Store.canReopen(entry)) {
      navigate('/scale/' + encodeURIComponent(scale.tag) + '?h=' + encodeURIComponent(entry.id));
    } else {
      toast(S.r('history_open_empty'), {duration: 4500});
      navigate('/scale/' + encodeURIComponent(scale.tag));
    }
  }

  function shareHistoryEntry(id) {
    var entry = Store.getHistory().find(function (e) { return e.id === id; });
    if (!entry) return;
    shareText(Store.formatShareText(entry, true), entry.scale || appName());
  }

  function deleteHistoryEntry(id) {
    var removed = Store.removeHistory(id);
    if (!removed) return;
    delete state.historyExpanded[id];
    refreshHistoryView();
    toast(S.r('history_deleted'), {
      actionLabel: S.r('history_undo'),
      onAction: function () {
        Store.restoreHistory(removed.entry, removed.index);
        refreshHistoryView();
      }
    });
  }

  function openNoteModal(id) {
    var entry = Store.getHistory().find(function (e) { return e.id === id; });
    if (!entry) return;
    activeModal = {type: 'note', id: id};
    var html = '<div class="modal-head"><h2 class="modal-title" id="modal-title">' + esc(S.r('history_note_title')) + '</h2>' +
      modalCloseButton() + '</div>' +
      '<textarea id="note-input" class="textarea ym-disable-keys" maxlength="' + Store.MAX_NOTE + '" placeholder="' +
      esc(S.r('history_note_hint')) + '">' + esc(entry.note || '') + '</textarea>' +
      '<div class="note-privacy">' + icon('ic_shield', 'tiny-icon') + '<span>' + esc(S.r('history_note_privacy_hint')) + '</span></div>' +
      '<div class="modal-actions note-actions">' +
      (entry.note ? '<button type="button" class="text-btn danger" data-action="note-remove">' + esc(S.r('history_note_remove')) + '</button>' : '') +
      '<span class="flex-spacer"></span>' +
      '<button type="button" class="btn btn-tonal" data-action="close-modal">' + esc(S.r('history_cancel')) + '</button>' +
      '<button type="button" class="btn btn-primary" data-action="note-save">' + esc(S.r('history_note_save')) + '</button>' +
      '</div>';
    showModal(html, {ariaLabel: S.r('history_note_title'), initialFocus: '#note-input'});
  }

  function saveNote() {
    if (!activeModal || activeModal.type !== 'note') return;
    var input = document.getElementById('note-input');
    var value = input ? input.value.trim() : '';
    Store.setNote(activeModal.id, value);
    closeModal(true);
    refreshHistoryView();
    toast(S.r('history_note_saved'));
  }

  function removeNote() {
    if (!activeModal || activeModal.type !== 'note') return;
    Store.setNote(activeModal.id, '');
    closeModal(true);
    refreshHistoryView();
  }

  function openExportModal() {
    if (!Store.getHistory().length) { toast(S.r('history_export_empty')); return; }
    activeModal = {type: 'export'};
    var html = '<div class="modal-head"><h2 class="modal-title" id="modal-title">' + esc(S.r('history_export_title')) + '</h2>' +
      modalCloseButton() + '</div>' +
      '<div class="export-options">' +
      '<button type="button" class="export-option" data-action="export-json">' + '<span class="export-icon">' + icon('ic_save') + '</span>' +
      '<span class="export-text"><span class="export-name">' + esc(S.r('history_export_json')) + '</span><span class="export-hint">.json</span></span>' +
      icon('ic_chevron_right') + '</button>' +
      '<button type="button" class="export-option" data-action="export-csv">' + '<span class="export-icon">' + icon('ic_save') + '</span>' +
      '<span class="export-text"><span class="export-name">' + esc(S.r('history_export_csv')) + '</span><span class="export-hint">.csv</span></span>' +
      icon('ic_chevron_right') + '</button>' +
      '<button type="button" class="export-option" data-action="export-pdf"><span class="export-icon">' + icon('ic_save') + '</span>' +
      '<span class="export-text"><span class="export-name">' + esc(x('pdfExport')) + '</span><span class="export-hint">.pdf</span></span>' + icon('ic_chevron_right') + '</button></div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-tonal" data-action="close-modal">' + esc(S.r('history_cancel')) + '</button></div>';
    showModal(html, {ariaLabel: S.r('history_export_title')});
  }

  function exportJSONFile() {
    if (!Store.getHistory().length) { closeModal(true); toast(S.r('history_export_empty')); return; }
    downloadFile(S.r('history_export_file_name', S.today()), Store.exportJSON(), 'application/json;charset=utf-8');
    closeModal(true);
    toast(S.r('history_export_done'));
  }

  function exportCSVFile() {
    if (!Store.getHistory().length) { closeModal(true); toast(S.r('history_export_empty')); return; }
    downloadFile(S.r('history_export_csv_file_name', S.today()), Store.toCSV(), 'text/csv;charset=utf-8');
    closeModal(true);
    toast(S.r('history_export_csv_done'));
  }

  function exportHistoryPdf(id) {
    var entries = Store.getHistory().filter(function (entry) { return !id || entry.id === id; });
    if (!entries.length) { toast(S.r('history_export_empty')); return; }
    try {
      var pdf = S.historyPdf(entries, {title: appName(), version: x('algorithm'), unknown: x('unknownVersion'), note: x('pdfNote')});
      downloadFile('history-' + S.today() + '.pdf', pdf, 'application/pdf');
      closeModal(true);
    } catch (e) { toast(x('pdfError')); }
  }

  function confirmClearHistory() {
    if (!Store.getHistory().length) return;
    activeModal = {type: 'confirm-clear'};
    var html = '<div class="modal-head"><h2 class="modal-title" id="modal-title">' + esc(S.r('history_clear_title')) + '</h2>' +
      modalCloseButton() + '</div>' +
      '<p class="modal-text">' + esc(S.r('history_clear_message')) + '</p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-tonal" data-action="close-modal">' + esc(S.r('history_cancel')) + '</button>' +
      '<button type="button" class="btn btn-danger" data-action="confirm-clear">' + esc(S.r('history_clear_confirm')) + '</button></div>';
    showModal(html, {ariaLabel: S.r('history_clear_title')});
  }

  function doClearHistory() {
    Store.clearHistory();
    state.historyExpanded = {};
    closeModal(true);
    refreshHistoryView();
    toast(x('clearHistoryDone'));
  }

  function readImportFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var added = Store.importJSON(String(reader.result || ''));
        refreshHistoryView();
        toast(added > 0 ? S.r('history_import_done', added) : S.r('history_import_nothing'), {duration: 4000});
      } catch (e) {
        toast(S.r('history_import_failed'), {duration: 5000});
      }
    };
    reader.onerror = function () { toast(S.r('history_import_failed'), {duration: 5000}); };
    reader.readAsText(file, 'utf-8');
  }

  /* ------------------------------------------------------------------ */
  /* Settings / menu personalization                                    */
  /* ------------------------------------------------------------------ */

  function settingsSummaryText() {
    var selected = 0;
    Object.keys(state.settingsSelection).forEach(function (tag) { if (state.settingsSelection[tag]) selected++; });
    return S.r('settings_selection_summary', selected, (S.meta.scales || []).length);
  }

  function renderSettingsPage() {
    var settings = Store.getSettings();
    state.settingsSelection = {};
    (S.meta.scales || []).forEach(function (s) {
      state.settingsSelection[s.tag] = settings.menu[s.tag] !== false;
    });
    try {
      var draft = sessionStorage.getItem('shkala.settingsDraft');
      if (draft) {
        var parsed = JSON.parse(draft);
        Object.keys(state.settingsSelection).forEach(function (tag) {
          if (parsed && typeof parsed[tag] === 'boolean') state.settingsSelection[tag] = parsed[tag];
        });
        sessionStorage.removeItem('shkala.settingsDraft');
      }
    } catch (e) { /* ignore */ }
    state.settingsQuery = '';
    root.innerHTML = '<main class="page settings-page" id="main-content">' +
      '<div class="sticky-header settings-header"><div class="topbar settings-topbar">' +
      '<button type="button" class="icon-btn" data-action="back" aria-label="' + esc(S.r('action_back')) + '">' + icon('ic_back') + '</button>' +
      '<div class="topbar-titles"><h1 class="topbar-title">' + esc(S.r('settings_title')) + '</h1>' +
      '<div class="topbar-subtitle" id="settings-summary">' + esc(settingsSummaryText()) + '</div></div>' +
      '<div class="topbar-actions">' +
      '<button type="button" class="lang-btn" data-action="open-language" aria-label="' + esc(S.r('language_title')) + '">' +
      icon('ic_language') + '<span>' + esc(LANG_SHORT[S.lang] || S.lang.toUpperCase()) + '</span>' + icon('ic_arrow_down') + '</button>' +
      '<button type="button" class="icon-btn subtle" data-action="reset-settings" aria-label="' + esc(S.r('ui_reset_settings')) + '">' + icon('ic_refresh_custom') + '</button>' +
      '</div></div>' +
      searchFieldHTML('settings-search', '', S.r('settings_search_hint'), 'clear-settings-search') +
      '</div>' +
      '<div class="page-body settings-body">' +
      '<section class="theme-card">' +
      '<div class="eyebrow theme-eyebrow">' + esc(S.r('ui_design')) + '</div>' +
      '<label class="theme-row" for="theme-switch">' +
      '<span class="theme-icon">' + icon('ic_theme_dark') + '</span>' +
      '<span class="theme-text"><span class="theme-title">' + esc(S.r('ui_dark_theme')) + '</span>' +
      '<span class="theme-state" id="theme-state-label">' + esc(themeStateText()) + '</span></span>' +
      '<span class="switch"><input type="checkbox" id="theme-switch"' + (isDarkNow() ? ' checked' : '') + '>' +
      '<span class="switch-track" aria-hidden="true"></span></span></label>' +
      '</section>' +
      '<p class="settings-hint">' + esc(S.r('settings_hint')) + '</p>' +
      '<div class="settings-quick-actions"><button type="button" class="btn btn-tonal btn-small" data-action="enable-all">' +
      esc(S.r('action_enable_all')) + '</button><button type="button" class="btn btn-tonal btn-small" data-action="disable-all">' +
      esc(S.r('action_disable_all')) + '</button></div>' +
      '<div class="settings-list-card"><div id="settings-list"></div></div>' +
      '<div class="sticky-save"><button type="button" class="btn btn-primary btn-save" data-action="save-settings">' +
      esc(S.r('ui_save')) + '</button></div>' +
      '</div></main>';
    refreshSettingsList();
  }

  function refreshSettingsList() {
    var list = document.getElementById('settings-list');
    if (!list) return;
    var all = allScalesSorted();
    var q = state.settingsQuery.trim();
    var shown = q ? S.searchScales(all, q) : all;
    var summary = document.getElementById('settings-summary');
    if (summary) summary.textContent = settingsSummaryText();
    if (!shown.length) {
      list.innerHTML = '<div class="settings-empty">' + esc(S.r('settings_empty_search')) + '</div>';
      return;
    }
    list.innerHTML = shown.map(function (s) {
      var checked = !!state.settingsSelection[s.tag];
      return '<label class="check-list-row" for="setting-' + esc(s.tag) + '">' +
        '<input id="setting-' + esc(s.tag) + '" type="checkbox" data-setting-tag="' + esc(s.tag) + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="checkbox-box" aria-hidden="true">' + CHECK_PATH + '</span>' +
        '<span class="check-list-label">' + esc(s.title) + '</span></label>';
    }).join('');
  }

  function updateSettingsSummary() {
    var summary = document.getElementById('settings-summary');
    if (summary) summary.textContent = settingsSummaryText();
  }

  function setAllSettings(flag) {
    Object.keys(state.settingsSelection).forEach(function (tag) { state.settingsSelection[tag] = flag; });
    root.querySelectorAll('[data-setting-tag]').forEach(function (cb) { cb.checked = flag; });
    updateSettingsSummary();
  }

  function clearSettingsSearch() {
    state.settingsQuery = '';
    var input = document.getElementById('settings-search');
    if (input) { input.value = ''; toggleClearButton(input); input.focus(); }
    refreshSettingsList();
  }

  function saveSettingsAndClose() {
    Store.setMenuSelection(state.settingsSelection);
    var visible = 0;
    Object.keys(state.settingsSelection).forEach(function (tag) { if (state.settingsSelection[tag]) visible++; });
    goBack();
    if (visible === 0) {
      toast(S.tr('Все шкалы скрыты. Открыть их можно кнопкой «Все шкалы» в углу меню.'), {duration: 5000});
    }
  }

  function resetSettingsSelection() {
    setAllSettings(true);
    state.settingsQuery = '';
    var input = document.getElementById('settings-search');
    if (input) { input.value = ''; toggleClearButton(input); }
    refreshSettingsList();
    if (themeMode() !== 'system') setTheme('system');
    toast(S.tr('Все шкалы включены, тема — как в системе. Не забудьте сохранить!'), {duration: 4000});
  }

  function openLanguageModal() {
    activeModal = {type: 'language', lang: S.lang};
    var items = S.LANGS.map(function (lang) {
      return '<label class="radio-row"><input type="radio" name="settings-lang" value="' + lang + '"' +
        (lang === S.lang ? ' checked' : '') + '><span class="radio-mark" aria-hidden="true"></span>' +
        '<span class="radio-label">' + esc(LANG_NATIVE[lang]) + '</span></label>';
    }).join('');
    var html = '<div class="modal-head"><h2 class="modal-title" id="modal-title">' + esc(S.r('language_title')) + '</h2>' +
      modalCloseButton() + '</div>' +
      '<div class="radio-list" role="radiogroup" aria-labelledby="modal-title">' + items + '</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-tonal" data-action="close-modal">' +
      esc(S.r('history_cancel')) + '</button><button type="button" class="btn btn-primary" data-action="apply-language">' +
      esc(x('apply')) + '</button></div>';
    showModal(html, {ariaLabel: S.r('language_title')});
  }

  function applyLanguageFromModal() {
    var selected = modalRoot.querySelector('input[name="settings-lang"]:checked');
    var lang = selected ? selected.value : S.lang;
    if (lang === S.lang) { closeModal(true); return; }
    try { sessionStorage.setItem('shkala.settingsDraft', JSON.stringify(state.settingsSelection)); } catch (e) { /* ignore */ }
    Store.setLanguage(lang);
    location.reload();
  }

  /* ------------------------------------------------------------------ */
  /* Legal pages, changelog, not found                                  */
  /* ------------------------------------------------------------------ */

  function openChangelog() {
    activeModal = {type: 'changelog'};
    var items = (I18N.changelog && I18N.changelog[S.lang]) || [];
    var html = '<div class="modal-head"><h2 class="modal-title" id="modal-title">' +
      esc(S.r('changelog_title', I18N.version)) + '</h2>' + modalCloseButton() + '</div>' +
      '<ul class="changelog-list">' + items.map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('') + '</ul>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary" data-action="close-modal">' +
      esc(S.r('changelog_ok')) + '</button></div>';
    showModal(html, {ariaLabel: S.r('changelog_title', I18N.version)});
  }

  function renderLegalPage(kind) {
    var isPrivacy = kind === 'privacy';
    var title = isPrivacy ? S.r('ui_privacy_policy') : S.r('ui_terms_of_use');
    var lines = (POLICIES[kind] && (POLICIES[kind][S.lang] || POLICIES[kind].ru)) || [];
    var content = '<p class="preline">' + newline(lines.join('\n')) + '</p>';
    root.innerHTML = '<main class="page legal-page" id="main-content">' +
      '<div class="sticky-header"><div class="topbar">' +
      '<button type="button" class="icon-btn" data-action="back" aria-label="' + esc(S.r('action_back')) + '">' + icon('ic_back') + '</button>' +
      '<div class="topbar-titles"><h1 class="topbar-title">' + esc(title) + '</h1></div></div></div>' +
      '<div class="page-body legal-body">' +
      '<section class="hero-card scale-hero legal-hero" ' + heroStyle('icu') + '>' +
      '<div class="hero-copy"><div class="hero-eyebrow">' + esc(S.tr('Калькулятор Реаниматолога')) + '</div>' +
      '<h1 class="hero-title">' + esc(title) + '</h1></div>' +
      '<span class="hero-icon-badge">' + icon(isPrivacy ? 'ic_shield' : 'ic_save') + '</span></section>' +
      '<article class="form-card legal-card">' + content + '</article>' +
      footerHTML() + '</div></main>';
  }

  function renderNotFound() {
    root.innerHTML = '<main class="page legal-page" id="main-content">' +
      '<div class="sticky-header"><div class="topbar">' +
      '<button type="button" class="icon-btn" data-action="back" aria-label="' + esc(S.r('action_back')) + '">' + icon('ic_back') + '</button>' +
      '<div class="topbar-titles"><h1 class="topbar-title">' + esc(S.r('scale_not_found')) + '</h1></div></div></div>' +
      '<div class="page-body"><div class="empty-state"><div class="empty-icon">' + icon('ic_search') + '</div>' +
      '<div class="empty-title">' + esc(S.r('scale_not_found')) + '</div>' +
      '<div class="empty-actions"><a class="btn btn-primary" href="#/">' + esc(S.r('ui_all_scores')) + '</a></div></div>' + footerHTML() + '</div></main>';
  }

  /* ------------------------------------------------------------------ */
  /* Router and lifecycle                                               */
  /* ------------------------------------------------------------------ */

  var lastMetrikaUrl;
  function trackPage(parsed) {
    if (Store.getSettings().analytics === false || location.protocol === 'file:') return;
    // Keep saved calculation IDs out of page views and virtual referrers.
    var route = parsed.name === 'home' ? '' : parsed.name;
    if (parsed.name === 'scale' && state.scale) route += '/' + encodeURIComponent(state.scale.tag);
    var url = location.origin + location.pathname + location.search + '#/' + route;
    if (url === lastMetrikaUrl) return;

    if (!lastMetrikaUrl) {
      window.ym = window.ym || function () {
        (window.ym.a = window.ym.a || []).push(arguments);
      };
      window.ym.l = Date.now();
      var tag = document.createElement('script');
      tag.async = true;
      tag.src = 'https://mc.yandex.ru/metrika/tag.js?id=116129477';
      document.head.appendChild(tag);
      window.ym(116129477, 'init', {
        ssr: true, webvisor: true, clickmap: true, ecommerce: 'dataLayer',
        referrer: document.referrer, url: url, accurateTrackBounce: true, trackLinks: true
      });
    } else {
      window.ym(116129477, 'hit', url, {title: document.title, referer: lastMetrikaUrl});
    }
    lastMetrikaUrl = url;
  }

  function renderCurrent(opts) {
    opts = opts || {};
    if (renderedHash !== null && !opts.keepScroll) scrollMemory[renderedHash] = window.scrollY;
    document.getElementById('print-report')?.remove();
    var hash = currentRouteHash();
    var parsed = parseRoute();
    document.documentElement.lang = S.lang;
    state.scale = null;
    if (parsed.name === 'home') {
      renderHome();
      document.title = appName();
    } else if (parsed.name === 'all') {
      renderAllScalesPage();
      document.title = S.r('ui_all_scores') + ' — ' + appName();
    } else if (parsed.name === 'history') {
      renderHistoryPage();
      document.title = S.r('history_hero_title') + ' — ' + appName();
    } else if (parsed.name === 'settings') {
      renderSettingsPage();
      document.title = S.r('settings_title') + ' — ' + appName();
    } else if (parsed.name === 'scale') {
      renderScalePage(parsed);
      if (!document.title) document.title = appName();
    } else if (parsed.name === 'terms' || parsed.name === 'privacy') {
      renderLegalPage(parsed.name);
      document.title = (parsed.name === 'terms' ? S.r('ui_terms_of_use') : S.r('ui_privacy_policy')) + ' — ' + appName();
    } else {
      renderNotFound();
      document.title = S.r('scale_not_found') + ' — ' + appName();
    }
    renderedHash = hash;
    trackPage(parsed);
    if (!opts.keepScroll) {
      var y = scrollMemory[hash] || 0;
      requestAnimationFrame(function () { window.scrollTo(0, y); });
    }
    requestAnimationFrame(syncBackVisibility);
  }

  function toggleClearButton(input) {
    if (!input) return;
    var field = input.closest('.search-field');
    var btn = field ? field.querySelector('.search-clear') : null;
    if (btn) btn.classList.toggle('hidden', input.value.length === 0);
  }

  function syncBackVisibility() {
    var fab = document.querySelector('.back-fab');
    if (!fab) return;
    // The back button shares the top edge with the hero; hide it as soon as
    // content starts scrolling under it (same behaviour as in the app).
    var hidden = window.scrollY > 4;
    fab.classList.toggle('is-hidden', hidden);
    fab.tabIndex = hidden ? -1 : 0;
    fab.setAttribute('aria-hidden', hidden ? 'true' : 'false');
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                             */
  /* ------------------------------------------------------------------ */

  function closeModalAndMaybeOnboarding() {
    if (onboardingActive) {
      if (state.onboarding && state.onboarding.step === 'terms') {
        state.onboarding.step = 'disclaimer';
        renderOnboarding();
      }
      return;
    }
    closeModal();
  }

  document.addEventListener('click', function (e) {
    var skip = e.target.closest('.skip-link');
    if (skip) {
      e.preventDefault();
      var main = document.getElementById('main-content');
      if (main) {
        main.setAttribute('tabindex', '-1');
        try { main.focus({preventScroll: true}); } catch (err) { main.focus(); }
        main.scrollIntoView({block: 'start', behavior: prefersReduced() ? 'auto' : 'smooth'});
      }
      return;
    }
    // External/modal backdrop clicks.
    if (e.target.closest('[data-modal-backdrop]') && e.target.matches('[data-modal-backdrop]')) {
      if (onboardingActive) {
        if (state.onboarding && state.onboarding.step === 'terms') {
          state.onboarding.step = 'disclaimer';
          renderOnboarding();
        }
      } else {
        closeModal();
      }
      return;
    }

    var actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      var action = actionEl.getAttribute('data-action');
      var handled = true;
      switch (action) {
        case 'back': goBack(); break;
        case 'close-modal': closeModalAndMaybeOnboarding(); break;
        case 'onboard-terms':
          if (state.onboarding) { state.onboarding.step = 'terms'; renderOnboarding(); }
          break;
        case 'onboard-terms-back':
          if (state.onboarding) { state.onboarding.step = 'disclaimer'; renderOnboarding(); }
          break;
        case 'onboard-continue':
          if (state.onboarding) {
            var chosen = modalRoot.querySelector('input[name="onboarding-lang"]:checked');
            var lang = chosen ? chosen.value : state.onboarding.lang;
            if (lang !== state.onboarding.initialLang) {
              // Manual-form labels are built at script load; reload so every
              // scale is rebuilt in the selected language.
              Store.setLanguage(lang);
              location.reload();
              break;
            }
            Store.setLanguage(lang);
            S.setLanguage(lang);
            document.documentElement.lang = lang;
            state.onboarding.lang = lang;
            state.onboarding.step = 'disclaimer';
            renderCurrent({keepScroll: true});
            renderOnboarding();
          }
          break;
        case 'onboard-accept': finishOnboarding(); break;
        case 'clear-home-search': clearHomeSearch(); break;
        case 'clear-all-search': clearAllSearch(); break;
        case 'clear-history-search': clearHistorySearch(); break;
        case 'clear-settings-search': clearSettingsSearch(); break;
        case 'open-options': openChoiceSheet(actionEl.getAttribute('data-field') || actionEl.getAttribute('data-field-id')); break;
        case 'open-unit': openUnitSheet(actionEl.getAttribute('data-field')); break;
        case 'pick-choice':
          if (activeModal && activeModal.type === 'choices') pickChoice(Number(actionEl.getAttribute('data-index')));
          else closeModal(true);
          break;
        case 'pick-unit':
          if (activeModal && activeModal.type === 'units') pickUnit(Number(actionEl.getAttribute('data-index')));
          else closeModal(true);
          break;
        case 'share-result': shareCurrentResult(); break;
        case 'example':
          if (state.scale.example) resetScale();
          else {
            document.getElementById('print-report')?.remove();
            // Retain the live form, including incomplete text and any previous result.
            var previous = {scale: state.scale, page: root.firstElementChild, scroll: window.scrollY};
            renderScalePage(parseRoute(), S.examples[state.scale.tag]);
            state.scale.previous = previous;
            updateConditionalFields();
            calculateScale();
          }
          break;
        case 'reset-scale': resetScale(); break;
        case 'changelog': openChangelog(); break;
        case 'show-app-promo': showAppPromo(); break;
        case 'shortcut-added':
          try { localStorage.setItem(SHORTCUT_ADDED, '1'); } catch (e) { /* storage unavailable */ }
          dismissAppPromo();
          var installButton = root.querySelector('.hero-install');
          if (installButton) installButton.remove();
          break;
        case 'dismiss-app-promo': dismissAppPromo(); break;
        case 'export': openExportModal(); break;
        case 'import': {
          var file = document.getElementById('import-file');
          if (file) { file.value = ''; file.click(); }
          break;
        }
        case 'export-json': exportJSONFile(); break;
        case 'export-csv': exportCSVFile(); break;
        case 'export-pdf': exportHistoryPdf(); break;
        case 'pdf-history': exportHistoryPdf(actionEl.getAttribute('data-id')); break;
        case 'clear-history': confirmClearHistory(); break;
        case 'confirm-clear': doClearHistory(); break;
        case 'toggle-history': {
          var id = actionEl.getAttribute('data-id');
          if (id) {
            state.historyExpanded[id] = !state.historyExpanded[id];
            var card = actionEl.closest('.history-card');
            if (card) {
              var body = card.querySelector('.history-body');
              if (body) body.classList.toggle('clamped', !state.historyExpanded[id]);
              actionEl.setAttribute('aria-expanded', state.historyExpanded[id] ? 'true' : 'false');
            }
          }
          break;
        }
        case 'print-report': printReport(); break;
        case 'next-missing': showFormErrors(validateAndRead().errors.slice(0, 1)); break;
        case 'edit-note': openNoteModal(actionEl.getAttribute('data-id')); break;
        case 'note-save': saveNote(); break;
        case 'note-remove': removeNote(); break;
        case 'open-history': openHistoryEntry(actionEl.getAttribute('data-id')); break;
        case 'share-history': shareHistoryEntry(actionEl.getAttribute('data-id')); break;
        case 'delete-history': deleteHistoryEntry(actionEl.getAttribute('data-id')); break;
        case 'open-language': openLanguageModal(); break;
        case 'apply-language': applyLanguageFromModal(); break;
        case 'reset-settings': resetSettingsSelection(); break;
        case 'save-settings': saveSettingsAndClose(); break;
        case 'enable-all': setAllSettings(true); break;
        case 'disable-all': setAllSettings(false); break;
        default: handled = false;
      }
      if (handled) { e.preventDefault(); return; }
    }

    var anchor = e.target.closest('a[href]');
    if (anchor) {
      var href = anchor.getAttribute('href');
      if (href && href.indexOf('#/') === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        if (anchor.target === '_blank') return;
        e.preventDefault();
        navigate(href.slice(1));
      }
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === 'home-search-all-toggle') {
      state.homeSearchAll = !!t.checked;
      renderHomeResults();
      return;
    }
    if (t.id === 'theme-switch') {
      setTheme(t.checked ? 'dark' : 'light');
      return;
    }
    if (t.matches && t.matches('input[name="onboarding-lang"]')) {
      if (state.onboarding) {
        var nextLang = t.value;
        state.onboarding.lang = nextLang;
        S.loadLanguage(nextLang, function (ok) {
          if (!ok || !state.onboarding || state.onboarding.lang !== nextLang) return;
          S.setLanguage(nextLang);
          document.documentElement.lang = nextLang;
          renderCurrent({keepScroll: true});
          renderOnboarding();
        });
      }
      return;
    }
    if (t.matches && t.matches('input[name="settings-lang"]')) {
      if (activeModal) activeModal.lang = t.value;
      return;
    }
    if (t.matches && t.matches('[data-setting-tag]')) {
      state.settingsSelection[t.getAttribute('data-setting-tag')] = !!t.checked;
      updateSettingsSummary();
      return;
    }
    if (t.matches && t.matches('[data-field-id]')) {
      clearFormErrors();
      updateConditionalFields();
      saveDraft(true);
      return;
    }
    if (t.id === 'import-file') {
      readImportFile(t.files && t.files[0]);
      t.value = '';
    }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === 'home-search') {
      state.homeQuery = t.value;
      if (!t.value.trim()) state.homeSearchAll = false;
      toggleClearButton(t);
      renderHomeResults();
      return;
    }
    if (t.id === 'all-search') {
      state.allQuery = t.value;
      toggleClearButton(t);
      renderAllResults();
      return;
    }
    if (t.id === 'history-search') {
      state.historyQuery = t.value;
      toggleClearButton(t);
      refreshHistoryView();
      return;
    }
    if (t.id === 'settings-search') {
      state.settingsQuery = t.value;
      toggleClearButton(t);
      refreshSettingsList();
      return;
    }
    if (t.matches && t.matches('[data-field-type="number"]')) {
      saveDraft(true);
      clearFormErrors();
    }
  });

  document.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'scale-form') {
      e.preventDefault();
      calculateScale();
    }
  });

  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (e.key === 'Escape') {
      if (onboardingActive) {
        if (state.onboarding && state.onboarding.step === 'terms') {
          state.onboarding.step = 'disclaimer';
          renderOnboarding();
        }
        return;
      }
      if (modalRoot.innerHTML) {
        if (t && (t.id === 'note-input' || t.classList.contains('textarea'))) {
          // First Escape blurs the textarea, second closes the dialog.
          t.blur();
          return;
        }
        closeModal();
      }
      return;
    }
    if (e.key === 'Tab' && modalRoot.innerHTML) {
      var focusables = Array.prototype.slice.call(modalRoot.querySelectorAll(
        'button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      )).filter(function (el) { return el.offsetParent !== null; });
      if (focusables.length) {
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !modalRoot.contains(document.activeElement))) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !modalRoot.contains(document.activeElement))) {
          e.preventDefault(); first.focus();
        }
      }
      return;
    }
    if (e.key === 'Enter' && t && t.classList && t.classList.contains('search-input')) {
      e.preventDefault();
      t.blur();
    }
  });

  window.addEventListener('popstate', function (e) {
    navDepth = (e.state && typeof e.state.depth === 'number') ? e.state.depth : 0;
    if (!onboardingActive) closeModal(true);
    renderCurrent();
  });

  window.addEventListener('hashchange', function () {
    if (location.hash && location.hash.indexOf('#/') !== 0) return;
    if (currentRouteHash() === renderedHash) return;
    if (!onboardingActive) closeModal(true);
    renderCurrent();
  });

  window.addEventListener('scroll', syncBackVisibility, {passive: true});

  /* ------------------------------------------------------------------ */
  /* Start                                                              */
  /* ------------------------------------------------------------------ */

  Store.clearCache();
  S.setLanguage(Store.initialLanguage());
  document.documentElement.lang = S.lang;
  applyTheme();
  if (!location.hash || location.hash.indexOf('#/') !== 0) {
    history.replaceState({depth: 0}, '', '#/');
  } else {
    history.replaceState({depth: 0}, '', location.hash);
  }
  navDepth = 0;
  renderCurrent();
  if (!Store.getSettings().disclaimerAccepted) {
    showOnboarding();
  }

  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && !/[?&]nosw=1(?:&|$)/.test(location.search)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').then(function (registration) {
        var updateRequested = false;
        var checking = false;
        var lastCheck = Date.now(); // Registration already checks on page load.
        function checkForUpdate() {
          if (document.visibilityState !== 'visible' || !navigator.onLine || checking || registration.waiting || registration.installing || Date.now() - lastCheck < 60000) return;
          lastCheck = Date.now();
          checking = true;
          registration.update().catch(function () {}).finally(function () { checking = false; });
        }
        function offerUpdate() {
          if (!registration.waiting) return;
          var button = document.getElementById('update-button');
          if (!button) { button = document.createElement('button'); button.type = 'button'; button.id = 'update-button'; button.className = 'btn btn-primary update-button'; document.body.appendChild(button); document.body.classList.add('has-update'); }
          button.textContent = x('updateReady');
          button.onclick = function () { saveDraft(); updateRequested = true; if (registration.waiting) registration.waiting.postMessage({type: 'APPLY_UPDATE'}); };
        }
        offerUpdate();
        window.setInterval(checkForUpdate, 5 * 60 * 1000);
        document.addEventListener('visibilitychange', checkForUpdate);
        window.addEventListener('online', checkForUpdate);
        registration.addEventListener('updatefound', function () { var worker = registration.installing; if (worker) worker.addEventListener('statechange', function () { if (worker.state === 'installed') { if (navigator.serviceWorker.controller) offerUpdate(); else toast(x('offlineReady')); } }); });
        navigator.serviceWorker.addEventListener('controllerchange', function () { if (updateRequested) { saveDraft(); location.reload(); } });
      }).catch(function () {});
    });
  }
})();
