/* End-to-end browser smoke test: drives the real site through Chrome DevTools.
 *
 * Run from the Site directory:  node tests/browser-smoke.mjs
 * Requires local Chrome at the standard Windows path. Everything runs locally.
 */
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = process.env.SMOKE_SHOTS || path.join(ROOT, 'tests', 'screenshots');
fs.mkdirSync(SHOTS, {recursive: true});
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const DEBUG_PORT = 9333;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

const sleep = ms => new Promise(r => setTimeout(r, ms));
let checks = 0;
function ok(condition, message) {
  checks++;
  if (!condition) throw new Error('ASSERT: ' + message);
}

/* --- static server ------------------------------------------------------ */
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://localhost');
    let rel = decodeURIComponent(u.pathname);
    if (rel === '/') rel = '/index.html';
    const file = path.resolve(ROOT, '.' + rel);
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    const data = fs.readFileSync(file);
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(data);
  } catch (e) {
    res.writeHead(404, {'Content-Type': 'text/plain'});
    res.end('not found');
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const BASE = `http://127.0.0.1:${server.address().port}`;
const START = BASE + '/index.html?nosw=1';

/* --- Chrome + CDP ------------------------------------------------------- */
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'shkala-e2e-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${DEBUG_PORT}`, '--remote-allow-origins=*',
  `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--disable-sync', '--disable-gpu', '--hide-scrollbars',
  '--window-size=500,900', 'about:blank'
], {stdio: 'ignore'});

async function getTarget() {
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
      const page = list.find(t => t.type === 'page');
      if (page) return page;
    } catch (e) { /* not ready */ }
    await sleep(100);
  }
  throw new Error('Chrome DevTools endpoint did not start');
}
const target = await getTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, {once: true});
  ws.addEventListener('error', reject, {once: true});
});
let seq = 0;
const pending = new Map();
const pageErrors = [];
const badResponses = [];
ws.addEventListener('message', ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const {resolve, reject} = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
    else resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    pageErrors.push(d.exception?.description || d.text || 'exception');
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    pageErrors.push('console.error: ' + msg.params.args.map(a => a.value || a.description || '').join(' '));
  } else if (msg.method === 'Network.responseReceived') {
    const r = msg.params.response;
    if (r.status >= 400) badResponses.push(r.status + ' ' + r.url);
  }
});
function send(method, params = {}) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, {resolve, reject});
    ws.send(JSON.stringify({id, method, params}));
  });
}
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true, userGesture: true});
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || 'eval error');
  }
  return result.result.value;
}
async function waitFor(expression, label = expression, timeout = 6000) {
  const until = Date.now() + timeout;
  let lastErr;
  while (Date.now() < until) {
    try { if (await evaluate(expression)) return true; }
    catch (e) { lastErr = e; }
    await sleep(60);
  }
  throw new Error('waitFor timeout: ' + label + (lastErr ? ' (' + lastErr.message + ')' : ''));
}
async function click(selector) {
  const res = await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return 'missing'; el.click(); return 'ok'; })()`);
  if (res !== 'ok') throw new Error('click: element not found ' + selector);
  await sleep(70);
}
async function setValue(selector, value) {
  const res = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return 'missing';
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('input', {bubbles: true}));
    return 'ok';
  })()`);
  if (res !== 'ok') throw new Error('setValue: element not found ' + selector);
  await sleep(70);
}
async function textOf(selector) {
  return evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); return el ? el.innerText.trim() : null; })()`);
}
async function count(selector) {
  return evaluate(`document.querySelectorAll(${JSON.stringify(selector)}).length`);
}
async function hash() { return evaluate('location.hash'); }
async function goHash(value) { await evaluate(`location.hash = ${JSON.stringify(value)}`); await sleep(220); }
async function shot(name) {
  const res = await send('Page.captureScreenshot', {format: 'png', captureBeyondViewport: false});
  fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(res.data, 'base64'));
}
async function noOverflow(label) {
  const info = await evaluate('({sw: document.documentElement.scrollWidth, iw: window.innerWidth})');
  ok(info.sw <= info.iw + 1, `${label}: horizontal overflow (${info.sw} > ${info.iw})`);
}

async function choose(field, index) {
  await click(`[data-action="open-options"][data-field-id="${field}"]`);
  await waitFor(`!!document.querySelector('.option-item[data-index="${index}"]')`, 'options sheet for ' + field);
  await click(`.option-item[data-index="${index}"]`);
  await waitFor(`!document.querySelector('.modal-backdrop')`, 'sheet closed');
}
async function chooseUnit(field, index) {
  await click(`[data-action="open-unit"][data-field="${field}"]`);
  await waitFor(`!!document.querySelector('.option-item[data-index="${index}"]')`, 'unit sheet for ' + field);
  await click(`.option-item[data-index="${index}"]`);
  await waitFor(`!document.querySelector('.modal-backdrop')`, 'unit sheet closed');
}

let stage = 'start';
async function step(name, fn) {
  stage = name;
  await fn();
  console.log('  ✓ ' + name);
}

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', {urls: ['*://mc.yandex.ru/*']});
  await send('Network.setCacheDisabled', {cacheDisabled: true});
  await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenWidth: 390, screenHeight: 844});

  await step('first-run onboarding: language step and live switch to English', async () => {
    await send('Page.navigate', {url: START});
    await waitFor(`!!document.querySelector('.onboarding-modal')`, 'onboarding modal');
    const initial = await textOf('.onboarding-modal .modal-title');
    ok(initial === 'Язык приложения', 'language dialog in Russian first, got: ' + initial);
    await click('input[name="onboarding-lang"][value="en"]');
    await waitFor(`document.querySelector('.onboarding-modal .modal-title')?.textContent === 'App language'`, 'English language step');
    await shot('01-onboarding-language');
    await click('[data-action="onboard-continue"]');
    // Changing language reloads the page so legacy definitions are rebuilt.
    await waitFor(`document.querySelector('.onboarding-modal .modal-title')?.textContent === 'Before you start'`, 'English disclaimer after reload', 8000);
    ok((await textOf('.onboarding-modal')).includes('I accept'), 'English disclaimer buttons');
    await shot('02-disclaimer');
    await click('[data-action="onboard-terms"]');
    await waitFor(`document.querySelector('.onboarding-modal .modal-title')?.textContent === 'Terms of use'`, 'onboarding terms view');
    ok((await textOf('.onboarding-modal .legal-text')).length > 200, 'terms text is shown inside onboarding');
    await click('[data-action="onboard-terms-back"]');
    await waitFor(`document.querySelector('.onboarding-modal .modal-title')?.textContent === 'Before you start'`, 'back to disclaimer');
    await click('[data-action="onboard-accept"]');
    await waitFor(`!document.querySelector('.onboarding-modal')`, 'onboarding closed');
    ok((await evaluate('document.title')) === 'Intensivist Calculator', 'English app title after onboarding');
    ok((await textOf('.home-title')).includes('Calculator'), 'English home headline');
    ok((await textOf('.hero-count')).includes('62 ICU scores and calculators'), 'English scale count');
    const uncolored = await evaluate(`Array.from(document.querySelectorAll('.scale-card')).filter(function (card) {
      const badge = card.querySelector('.scale-badge');
      const cardStyle = getComputedStyle(card);
      const badgeStyle = getComputedStyle(badge);
      return badgeStyle.color === cardStyle.color || badgeStyle.backgroundColor === cardStyle.backgroundColor;
    }).length`);
    ok(uncolored === 0, 'animated scale cards keep their category icon colours');
    await sleep(1100);
    ok(!await count('.app-promo'), 'no automatic notice after first launch');
  });

  await step('mobile install instructions', async () => {
    const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 ';
    async function reloadAs(userAgent, hidden = false) {
      await send('Network.setUserAgentOverride', {userAgent});
      await evaluate("window.oldPage = true");
      await send('Page.reload');
      await waitFor("!window.oldPage && !!document.querySelector('.home-hero')", userAgent);
      await sleep(1100);
      ok(!await count('.app-promo'), 'no automatic notice on any platform');
      if (hidden || userAgent.includes('Android')) {
        if (hidden) {
          ok(!await count('.hero-install'), 'hide install button');
        }
        return;
      }
      await click('.home-hero [data-action="show-app-promo"]');
      await waitFor("!!document.querySelector('.app-promo.show')", userAgent);
    }
    for (const version of [18, 26, 27]) {
      await reloadAs(iphone + 'Version/' + version + '.0 Mobile/15E148 Safari/604.1');
      const guide = await textOf('.shortcut-steps');
      ok(guide.includes('Add to Home Screen') && !await count('.app-promo-store'), 'iPhone guide');
      ok(guide.includes('Open as Web App') === (version >= 26), 'Safari ' + version);
      ok(guide.includes('⋯') === (version >= 26), 'Safari toolbar ' + version);
      ok(await evaluate(`document.querySelector('.app-promo').getBoundingClientRect().height <= Math.min(188, innerHeight * .28) + 1`), 'install guide stays compact');
      ok(await evaluate(`getComputedStyle(document.querySelector('.shortcut-steps')).overflowY === 'auto'`), 'guide steps scroll within the card');
      await evaluate(`document.querySelector('.shortcut-steps').scrollTop = 10000`);
      ok(await evaluate(`document.querySelector('.app-promo-close').getBoundingClientRect().top >= document.querySelector('.app-promo').getBoundingClientRect().top`), 'close stays visible after scrolling the steps');
      if (version === 26) await shot('ios-compact-install-guide');
      await click('[data-action="dismiss-app-promo"]');
      await click('[data-action="show-app-promo"]');
      ok(await count('.shortcut-steps') === 1, 'reopen guide');
      await click('[data-action="dismiss-app-promo"]');
    }
    await send('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 5});
    await reloadAs('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15');
    ok(await count('.shortcut-steps') === 1 && !await count('.app-promo-store'), 'desktop site on touch Safari');
    await click('[data-action="dismiss-app-promo"]');
    await send('Emulation.setTouchEmulationEnabled', {enabled: false});
    await reloadAs(iphone + 'CriOS/140.0 Mobile/15E148 Safari/604.1');
    ok((await textOf('.shortcut-steps')).startsWith('Open this page in Safari'), 'other iPhone browser');
    await click('[data-action="shortcut-added"]');
    const safari = iphone + 'Version/26.0 Mobile/15E148 Safari/604.1';
    await reloadAs(safari, true);
    await evaluate("localStorage.removeItem('shkala.shortcutAdded')");
    const script = await send('Page.addScriptToEvaluateOnNewDocument', {
      source: "Object.defineProperty(navigator, 'standalone', {value: true})"
    });
    await reloadAs(safari, true);
    await send('Page.removeScriptToEvaluateOnNewDocument', {identifier: script.identifier});
    await reloadAs('Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile Safari/537.36');
    ok(await count('.home-hero a.hero-install[href*="rustore.ru"]') === 1, 'Android header download');
    ok(!await count('.app-promo'), 'Android keeps only the header download');
    await send('Network.setUserAgentOverride', {userAgent: ''});
    await evaluate('window.scrollTo(0, 0)');
  });

  await step('language switch in settings reloads and keeps settings page', async () => {
    await click('a[href="#/settings"]');
    await waitFor(`location.hash === '#/settings' && !!document.querySelector('.settings-topbar')`, 'settings page');
    ok((await textOf('.settings-topbar .topbar-title')) === 'Customise menu', 'English settings title');
    await click('[data-action="open-language"]');
    await waitFor(`!!document.querySelector('input[name="settings-lang"][value="ru"]')`, 'language dialog');
    await click('input[name="settings-lang"][value="ru"]');
    await click('[data-action="apply-language"]');
    await sleep(1100);
    await waitFor(`document.querySelector('.settings-topbar .topbar-title')?.textContent === 'Настроить меню'`, 'Russian settings after reload', 8000);
    ok((await evaluate('document.documentElement.lang')) === 'ru', 'html lang set to ru');
    ok(!await count('.app-promo'), 'language reload does not open app notice');
    await shot('03-settings-light');
    await click('[data-action="back"]');
    await waitFor(`location.hash === '#/' && !!document.querySelector('.home-title')`, 'back to home');
    ok((await textOf('.home-title')).includes('Реаниматолога'), 'Russian home restored');
  });

  await step('search: abbreviations, typo tolerance, glued spelling and clearing', async () => {
    await setValue('#home-search', 'шкг');
    await waitFor(`document.querySelector('.scale-card .scale-title')?.textContent === 'Шкала Ком Глазго'`, 'search шкг');
    ok((await count('.scale-card')) < 62, 'single query narrows list');
    await click('[data-action="clear-home-search"]');
    await setValue('#home-search', 'капрни');
    await waitFor(`[...document.querySelectorAll('.scale-title')].some(x => x.textContent === 'Шкала Caprini')`, 'typo finds Caprini');
    await click('[data-action="clear-home-search"]');
    await setValue('#home-search', 'curb65');
    await waitFor(`[...document.querySelectorAll('.scale-title')].some(x => x.textContent === 'Шкала CURB-65')`, 'glued query finds CURB');
    await click('[data-action="clear-home-search"]');
    ok((await count('.scale-card')) === 62, 'clearing search restores all visible scales');
  });

  await step('data scale 4T: dropdowns, calculation, result state, history and back', async () => {
    await setValue('#home-search', '4t');
    await waitFor(`document.querySelectorAll('.scale-card').length === 1`, '4T search');
    await click('.scale-card');
    await waitFor(`location.hash === '#/scale/hit4t' && document.querySelector('.hero-title')?.textContent === '4T (ГИТ)'`, '4T screen');
    await noOverflow('4T form');
    await choose('thrombocytopenia', 1);
    await send('Page.reload', {});
    await waitFor(`!!document.querySelector('#restored-input button')`, 'draft notice');
    await click('#restored-input button');
    await waitFor(`!document.querySelector('#restored-input') && !localStorage.getItem('shkala.draft.hit4t')`, 'discard draft');
    await choose('thrombocytopenia', 1);
    await choose('timing', 2);
    await choose('thrombosis', 0);
    await choose('other', 0);
    ok((await textOf('#form-progress')).includes('4 / 4'), 'required form progress is complete');
    await send('Page.reload', {});
    await waitFor(`document.querySelector('[data-field-id="timing"]')?.dataset.selected === '2'`, 'draft restored after reload');
    ok((await textOf('[data-action="open-options"][data-field-id="thrombocytopenia"]')).includes('30–50%'), 'selected option label updates');
    await click('button.btn-calculate');
    await waitFor(`!!document.querySelector('.result-score')`, '4T result');
    ok((await textOf('.result-score')) === 'Сумма баллов: 3', '4T score 3');
    ok((await textOf('.result-interpretation')) === 'Низкая вероятность (0–3)', '4T interpretation');
    ok((await textOf('#autosave-state')).includes('Сохранено в историю'), 'autosave note');
    ok((await count('.related-section .chip')) === 3, 'related chips shown');
    ok((await textOf('.source-text')).startsWith('Источник:'), 'source visible');
    const hist = JSON.parse(await evaluate(`localStorage.getItem('shkala.history.v1')`));
    ok(hist.length === 1 && hist[0].tag === 'hit4t', 'history saved');
    ok(hist[0].calculationVersion === '2026-12-26.1', 'calculation version saved');
    await evaluate('window.print = function () {}');
    await click('[data-action="print-report"]');
    ok((await textOf('[data-action="print-report"]')) === 'Печать', 'print button has an unambiguous label');
    ok((await textOf('#print-report')).includes('Сумма баллов: 3'), 'print report contains calculated result');
    ok((await textOf('#print-report')).includes('2026-12-26.1'), 'print report contains version');
    ok(hist[0].inputs.choices.thrombocytopenia === 1 && hist[0].inputs.choices.timing === 2, 'inputs saved');
    await noOverflow('4T result');
    await sleep(600);
    await evaluate('window.scrollTo(0, 0)');
    await sleep(150);
    await click('.back-fab');
    await waitFor(`location.hash === '#/' && document.querySelector('#home-search')?.value === ''`, 'back returns home after reload');
    ok((await textOf('.continue-card')).includes('4T (ГИТ)'), 'continue card shows the latest calculation');
    await click('[data-action="clear-home-search"]');
  });

  await step('manual scale GCS: required validation, conditional fields, calculation and reset', async () => {
    await setValue('#home-search', 'gcs');
    await waitFor(`[...document.querySelectorAll('.scale-title')].some(x => x.textContent === 'Шкала Ком Глазго')`, 'GCS search');
    await click('.scale-card');
    await waitFor(`location.hash === '#/scale/glasgow'`, 'GCS screen');
    ok(await evaluate(`window.ym.a.filter(([id, action]) => id === 116129477 && action === 'init').length === 1`), 'one Metrica initialization');
    ok(await evaluate(`window.ym.a.at(-1)[1] === 'hit' && window.ym.a.at(-1)[2] === location.href`), 'virtual page view for GCS');
    ok(await evaluate(`!JSON.stringify(window.ym.a).includes('?h=')`), 'no history IDs in Metrica calls');
    ok(await evaluate(`!!document.querySelector('#scale-form').closest('.ym-hide-content')`), 'mask clinical form in Session Replay');
    await shot('04-gcs-form');
    await click('button.btn-calculate');
    await waitFor(`!document.getElementById('form-error').hidden`, 'validation error shown');
    const err = await textOf('#form-error');
    ok(err.includes('Проверьте заполнение формы') && err.includes('Выберите вариант:'), 'required errors listed');
    ok((await count('.field-wrap.field-invalid')) === 3, 'three required choice fields marked');
    await click('input[data-field-id="pupils"]');
    await waitFor(`!document.querySelector('[data-field-wrap="pupilReaction"]').hidden`, 'pupil radio appears');
    await choose('eye', 0);
    await choose('motor', 2);
    await choose('verbal', 1);
    await click('input[name="radio-glasgow-pupilReaction"][value="1"]');
    await click('button.btn-calculate');
    await waitFor(`!!document.querySelector('.result-score')`, 'GCS result');
    ok((await textOf('.result-score')) === 'ШКГ: 12 баллов', 'GCS total 12');
    ok((await textOf('.result-interpretation')) === 'Уровень комы: Сопор', 'GCS coma level');
    const region = await textOf('#result-region');
    ok(region.includes('Расчет GCS-P: 12 - 1') && region.includes('GCS-P (с учетом зрачков): 11'), 'GCS-P line');
    ok(region.includes('Шкала FOUR'), 'related scale FOUR');
    ok((await count('.result-score.level-2')) === 1, 'GCS warning level style');
    ok((await textOf('.source-block')).split('Источник:').length === 2, 'single source prefix');
    const hist = JSON.parse(await evaluate(`localStorage.getItem('shkala.history.v1')`));
    ok(hist.length === 2 && hist[0].tag === 'glasgow', 'GCS saved to history');
    ok(hist[0].inputs.choices.pupils === 1 && hist[0].inputs.choices.eye === 0 && hist[0].inputs.choices.motor === 2, 'GCS inputs saved');
    await sleep(450);
    await shot('05-gcs-result');
    await click('[data-action="reset-scale"]');
    await waitFor(`!document.querySelector('.result-score') && !!document.querySelector('.result-placeholder')`, 'reset clears result');
    ok((await evaluate(`document.querySelector('input[data-field-id="pupils"]').checked`)) === false, 'reset clears switch');
    ok((await evaluate(`document.querySelector('[data-field-wrap="pupilReaction"]').hidden`)) === true, 'reset hides conditional field');
    ok((await evaluate(`document.querySelector('[data-action="open-options"][data-field-id="eye"]').dataset.selected`)) === '-1', 'reset clears required select');
    await click('.back-fab');
    await waitFor(`location.hash === '#/'`, 'back from GCS');
    await click('[data-action="clear-home-search"]');
  });

  await step('returning from a scale does not replay the list entrance', async () => {
    await evaluate('window.scrollTo(0, 900)');
    await sleep(150);
    await evaluate(`document.querySelectorAll('.scale-card')[8].click()`);
    await waitFor(`location.hash.startsWith('#/scale/') && !!document.querySelector('.back-fab')`, 'opened lower scale from scrolled home');
    await sleep(180);
    await click('.back-fab');
    await waitFor(`location.hash === '#/' && document.querySelectorAll('.scale-card').length === 62`, 'back to full home list');
    await sleep(180);
    const entering = await count('.scale-card.is-entering');
    ok(entering === 0, 'returning from a scale does not replay the first cards entrance');
    ok((await evaluate('window.scrollY')) > 0, 'home scroll position restored after returning from a scale');
  });

  await step('history: search, note, delete/undo, export dialog, clear dialog, reopen', async () => {
    await click('a[href="#/history"]');
    await waitFor(`location.hash === '#/history' && document.querySelectorAll('.history-card').length === 2`, 'history with two entries');
    ok((await textOf('#history-count')) === 'ЗАПИСЕЙ: 2', 'records count');
    await noOverflow('history');
    await setValue('#history-search', 'Сопор');
    await waitFor(`document.querySelectorAll('.history-card').length === 1`, 'history search');
    ok((await textOf('#history-count')) === 'НАЙДЕНО: 1 ИЗ 2', 'found count');
    await click('[data-action="clear-history-search"]');
    await waitFor(`document.querySelectorAll('.history-card').length === 2`, 'history search cleared');
    await click('.history-card [data-action="edit-note"]');
    await waitFor(`!!document.getElementById('note-input')`, 'note dialog');
    await setValue('#note-input', 'Контроль утром; повторно оценить');
    await click('[data-action="note-save"]');
    await waitFor(`!document.querySelector('.modal-backdrop')`, 'note dialog closed');
    ok((await textOf('.history-card .history-note')).includes('Контроль утром'), 'note shown');
    await shot('06-history');
    const beforeDelete = await count('.history-card');
    await click('.history-card:last-child [data-action="delete-history"]');
    await waitFor(`document.querySelectorAll('.history-card').length === ${beforeDelete - 1}`, 'entry deleted');
    await click('#toast-action');
    await waitFor(`document.querySelectorAll('.history-card').length === ${beforeDelete}`, 'delete undone');
    await click('#history-export-btn');
    await waitFor(`!!document.querySelector('.export-options')`, 'export dialog');
    ok((await count('.export-option')) === 3, 'JSON, CSV and PDF export options');
    await evaluate(`(() => {
      const original = URL.createObjectURL;
      URL.createObjectURL = function(blob) { window.__lastDownload = blob; return original.call(URL, blob); };
      window.print = function() { throw new Error('PDF export must not open print'); };
    })()`);
    await click('[data-action="export-pdf"]');
    await waitFor(`window.__lastDownload?.type === 'application/pdf'`, 'PDF blob created for history');
    const pdfDir = path.join(ROOT, 'tmp', 'pdfs');
    fs.mkdirSync(pdfDir, {recursive: true});
    async function readDownloadedPdf() {
      const base64 = await evaluate(`window.__lastDownload.arrayBuffer().then(buffer => { let text = ''; for (const byte of new Uint8Array(buffer)) text += String.fromCharCode(byte); return btoa(text); })`);
      return Buffer.from(base64, 'base64');
    }
    const pdf = await readDownloadedPdf();
    ok(pdf.subarray(0, 8).toString() === '%PDF-1.4', 'download is a real PDF');
    ok((pdf.toString('latin1').match(/\/Type \/Page\b/g) || []).length === 1, 'two short records share one PDF page');
    fs.writeFileSync(path.join(pdfDir, 'history.pdf'), pdf);
    await click('.history-card [data-action="pdf-history"]');
    const singlePdf = await readDownloadedPdf();
    ok((singlePdf.toString('latin1').match(/\/Type \/Page\b/g) || []).length === 1, 'entry button exports only that record');
    fs.writeFileSync(path.join(pdfDir, 'entry.pdf'), singlePdf);
    const longPdf = await evaluate(`(() => {
      const blob = Shkala.historyPdf([{scale:'Проверка кириллицы: SOFA, SpO₂, ≥ 3', time:Date.now(), body:('Длинный результат с единицами ммоль/л и символами ≤ ≥ —. ').repeat(300), note:'Контроль утром'}], {title:'Калькулятор', version:'Версия', unknown:'неизвестна', note:'Заметка'});
      return blob.arrayBuffer().then(buffer => { let text=''; for (const byte of new Uint8Array(buffer)) text += String.fromCharCode(byte); return btoa(text); });
    })()`);
    const longBytes = Buffer.from(longPdf, 'base64');
    ok((longBytes.toString('latin1').match(/\/Type \/Page\b/g) || []).length > 2, 'long text continues onto further pages');
    fs.writeFileSync(path.join(pdfDir, 'long.pdf'), longBytes);
    await click('#history-clear-btn');
    await waitFor(`!!document.querySelector('[data-action="confirm-clear"]')`, 'clear confirmation');
    await click('.modal [data-action="close-modal"]');
    await waitFor(`!document.querySelector('.modal-backdrop')`, 'clear dialog closed');
    ok((await count('.history-card')) === 2, 'cancel keeps history');
    await evaluate(`(() => {
      const entries = JSON.parse(localStorage.getItem('shkala.history.v1'));
      entries[0].calculationVersion = 'old';
      Shkala.store.saveHistory(entries);
    })()`);
    await click('.history-card [data-action="open-history"]');
    await waitFor(`location.hash.startsWith('#/scale/glasgow?h=')`, 'reopen GCS from history');
    await waitFor(`!!document.querySelector('input[data-field-id="pupils"]')`, 'GCS form loaded');
    ok(await count('.original-result[open]') === 1, 'older version expanded');
    ok((await textOf('.scale-body')).includes('Версия расчёта отличается'), 'recalculation warning');
    ok((await evaluate(`document.querySelector('input[data-field-id="pupils"]').checked`)) === true, 'reopened pupils switch');
    ok((await evaluate(`document.querySelector('[data-action="open-options"][data-field-id="eye"]').dataset.selected`)) === '0', 'reopened eye selection');
    ok((await evaluate(`document.querySelector('input[name="radio-glasgow-pupilReaction"]:checked')?.value`)) === '1', 'reopened pupil radio');
    const previous = await textOf('.original-result p');
    await click('button.btn-calculate');
    await waitFor(`!!document.querySelector('.result-score')`, 'recalculated GCS');
    ok((await textOf('.original-result p')) === previous, 'original still visible after recalculation');
    await click('.back-fab');
    await waitFor(`location.hash === '#/history'`, 'back to history');
  });

  await step('settings: hide scales, search all toggle, all scales, reset and save', async () => {
    await click('[data-action="back"]');
    await waitFor(`location.hash === '#/'`, 'home from history');
    await click('a[href="#/settings"]');
    await waitFor(`location.hash === '#/settings' && !!document.querySelector('.settings-topbar')`, 'settings');
    await click('input[data-setting-tag="hit4t"]');
    await click('input[data-setting-tag="aldrete"]');
    ok((await textOf('#settings-summary')) === 'Выбрано 60 из 62', 'settings summary updates');
    await setValue('#settings-search', 'капр');
    await waitFor(`document.querySelectorAll('.check-list-row').length === 1`, 'settings search filters');
    ok((await textOf('.check-list-row')).includes('Caprini'), 'settings search result');
    await shot('07-settings');
    await click('[data-action="clear-settings-search"]');
    await waitFor(`document.querySelectorAll('.check-list-row').length === 62`, 'settings search cleared');
    await click('[data-action="save-settings"]');
    await waitFor(`location.hash === '#/' && document.querySelectorAll('.scale-card').length === 60`, 'home shows 60 scales');
    ok(!!(await evaluate(`!!document.querySelector('.fab-all')`)), 'all-scales FAB visible');
    await setValue('#home-search', '4t');
    await waitFor(`!!document.getElementById('home-search-all-toggle')`, 'search-all toggle appears');
    ok((await count('.scale-card')) === 0, 'hidden scale is not found by normal search');
    ok((await textOf('.empty-state')).includes('Искать во всех шкалах'), 'hidden-search hint shown');
    await click('#home-search-all-toggle');
    await waitFor(`document.querySelectorAll('.scale-card').length === 1`, 'search all reveals hidden scale');
    await shot('08-home-hidden-search');
    await click('[data-action="clear-home-search"]');
    await click('.fab-all');
    await waitFor(`location.hash === '#/all' && document.querySelectorAll('.scale-card').length === 62`, 'all scales page shows 62');
    await shot('09-all-scales');
    await click('[data-action="back"]');
    await waitFor(`location.hash === '#/'`, 'back from all scales');
    await click('a[href="#/settings"]');
    await waitFor(`!!document.querySelector('.settings-topbar')`, 'settings again');
    // All disabled: home must explain what happened and keep a way back.
    await click('[data-action="disable-all"]');
    ok((await textOf('#settings-summary')) === 'Выбрано 0 из 62', 'disable all updates summary');
    await click('[data-action="save-settings"]');
    await waitFor(`location.hash === '#/' && document.querySelectorAll('.scale-card').length === 0`, 'home with all scales hidden');
    ok((await textOf('.empty-state')).includes('Все шкалы скрыты'), 'all-hidden explanation shown');
    ok(!!(await evaluate(`!!document.querySelector('.fab-all')`)), 'all-scales FAB remains when all hidden');
    await click('.empty-state a[href="#/settings"]');
    await waitFor(`location.hash === '#/settings' && !!document.querySelector('.settings-topbar')`, 'settings from all-hidden state');
    await click('[data-action="reset-settings"]');
    await sleep(150);
    ok((await textOf('#settings-summary')) === 'Выбрано 62 из 62', 'reset selects all');
    await click('[data-action="save-settings"]');
    await waitFor(`location.hash === '#/' && document.querySelectorAll('.scale-card').length === 62`, 'reset saved: all visible');
    ok(!(await evaluate(`!!document.querySelector('.fab-all')`)), 'FAB hidden when nothing hidden');
  });

  await step('theme switch applies immediately and persists', async () => {
    await click('a[href="#/settings"]');
    await waitFor(`!!document.getElementById('theme-switch')`, 'theme switch');
    const before = await evaluate(`document.documentElement.getAttribute('data-theme')`);
    await click('#theme-switch');
    const after = await evaluate(`document.documentElement.getAttribute('data-theme')`);
    ok(before !== after, 'theme actually changed');
    ok((await evaluate(`JSON.parse(localStorage.getItem('shkala.settings.v1')).theme`)) === (after === 'dark' ? 'dark' : 'light'), 'theme persisted');
    await shot('10-settings-' + after);
    await click('[data-action="back"]');
    await waitFor(`location.hash === '#/'`, 'home after theme check');
  });

  await step('unit conversion on Parkland formula keeps the clinical result stable', async () => {
    await goHash('#/scale/parkland');
    await waitFor(`document.querySelector('.hero-title')?.textContent === 'Паркленд'`, 'Parkland screen');
    ok((await evaluate(`document.querySelector('[data-action="open-unit"][data-field="weight"]').textContent.trim()`)).startsWith('кг'), 'kg default');
    const cases = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/parkland-cases.json'), 'utf8'));
    for (const c of cases) {
      await setValue('#f-parkland-weight', c.weight);
      await setValue('#f-parkland-tbsa', c.tbsa);
      await click('button.btn-calculate');
      if (c.ml === null) {
        ok(await evaluate(`!document.querySelector('#form-error').hidden`), 'invalid input ' + JSON.stringify(c));
      } else {
        ok((await textOf('.result-score')).includes(String(c.ml)), 'Parkland ' + JSON.stringify(c));
      }
      if (!c.switchToLb) await click('[data-action="reset-scale"]');
    }
    await chooseUnit('weight', 1);
    await waitFor(`Math.abs(parseFloat(document.querySelector('#f-parkland-weight').value.replace(',', '.')) - 154.32) < 0.05`, 'weight converted to lb');
    ok((await evaluate(`document.querySelector('[data-action="open-unit"][data-field="weight"]').textContent.trim()`)).startsWith('lb'), 'unit button shows lb');
    ok((await evaluate(`document.querySelector('#f-parkland-weight').placeholder`)) === '154', 'placeholder follows the selected unit');
    await click('button.btn-calculate');
    await sleep(200);
    const scoreLb = await textOf('.result-score');
    ok(scoreLb.includes('5600'), 'converted pounds still give 5600 ml, got: ' + scoreLb);
    await click('button.btn-calculate');
    await goHash('#/');
  });

  await step('legal pages, changelog modal and persistence across reload', async () => {
    await goHash('#/privacy');
    await waitFor(`document.querySelector('.hero-title')?.textContent === 'Политика конфиденциальности'`, 'privacy page');
    const privacyText = await textOf('.legal-card');
    ok(privacyText.includes('localStorage'), 'web privacy describes browser storage');
    ok(privacyText.includes('service worker'), 'web privacy describes the offline cache');
    ok(!/AppMetrica|Firebase|Android/.test(privacyText), 'web privacy does not mention app-only services');
    await noOverflow('privacy');
    await goHash('#/terms');
    await waitFor(`document.querySelector('.hero-title')?.textContent === 'Пользовательское соглашение'`, 'terms page');
    const termsText = await textOf('.legal-card');
    ok(termsText.includes('ОТКАЗ ОТ МЕДИЦИНСКОЙ ОТВЕТСТВЕННОСТИ'), 'terms content');
    ok(termsText.includes('разработчиком сайта «Калькулятор Реаниматолога»'), 'terms are adapted to the website');
    await noOverflow('terms');
    await goHash('#/');
    await waitFor(`!!document.querySelector('.site-footer')`, 'home footer');
    await click('.footer-version');
    await waitFor(`!!document.querySelector('.changelog-list')`, 'changelog modal');
    ok((await textOf('.modal-title')).includes('2.2'), 'changelog version title');
    ok((await count('.changelog-list li')) >= 5, 'changelog items');
    await click('.modal [data-action="close-modal"]');
    await waitFor(`!document.querySelector('.modal-backdrop')`, 'changelog closed');
    await send('Page.reload', {ignoreCache: true});
    await sleep(900);
    await waitFor(`!!document.querySelector('.home-title')`, 'home after reload', 8000);
    ok((await evaluate(`document.querySelectorAll('.scale-card').length`)) === 62, 'menu selection persisted after reload');
    ok(!(await evaluate(`!!document.querySelector('.onboarding-modal')`)), 'onboarding is not shown again');
    ok((await evaluate(`JSON.parse(localStorage.getItem('shkala.history.v1')).length`)) === 6, 'history persisted: 4T, both GCS versions and three Parkland results');
    // Clear-all confirmation and import through the real hidden file input.
    await click('a[href="#/history"]');
    await waitFor(`location.hash === '#/history' && document.querySelectorAll('.history-card').length === 6`, 'history before clear');
    await click('#history-clear-btn');
    await waitFor(`!!document.querySelector('[data-action="confirm-clear"]')`, 'clear confirmation');
    await click('[data-action="confirm-clear"]');
    await waitFor(`document.querySelectorAll('.history-card').length === 0 && !!document.querySelector('.history-empty')`, 'history cleared');
    ok((await textOf('#history-count')) === 'ЗАПИСЕЙ: 0', 'count resets to 0');
    await evaluate(`(() => {
      const raw = {
        format: 'shkala-kom-glazgo-history', version: 2, exportedAt: Date.now(),
        entries: [{
          id: 'e2e-import-1', tag: 'bmi', scale: 'Индекс Массы Тела', body: 'ИМТ: 25,00',
          inputs: '{"choices":{},"numbers":{"weight":70,"height":170,"age":30}}',
          note: 'Импортированная заметка', time: Date.now()
        }]
      };
      const dt = new DataTransfer();
      dt.items.add(new File([JSON.stringify(raw)], 'history.json', {type: 'application/json'}));
      const inp = document.getElementById('import-file');
      inp.files = dt.files;
      inp.dispatchEvent(new Event('change', {bubbles: true}));
    })()`);
    await waitFor(`document.querySelectorAll('.history-card').length === 1`, 'history import through file input');
    ok((await textOf('.history-card')).includes('Импортированная заметка'), 'imported note shown');
    await goHash('#/');
    await waitFor(`location.hash === '#/' && !!document.querySelector('.home-title')`, 'home before desktop check');
  });

  await step('desktop viewport renders the centered shell without overflow', async () => {
    await sleep(3800); // let the import toast fade before the screenshot
    await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 900, deviceScaleFactor: 1, mobile: false, screenWidth: 1280, screenHeight: 900});
    await sleep(250);
    await noOverflow('desktop');
    const shell = await evaluate(`(() => { const r = document.querySelector('.app-shell').getBoundingClientRect(); return {w: r.width, left: r.left, right: r.right}; })()`);
    ok(Math.abs(shell.w - 1100) < 2, 'desktop shell is 1100px wide, got ' + shell.w);
    ok(Math.abs((shell.left + shell.right) / 2 - 640) < 2, 'desktop shell centered');
    await shot('11-desktop-home');
  });

  await step('BMI gradient follows calculated value and viewport', async () => {
    await goHash('#/scale/bmi');
    await waitFor(`!!document.querySelector('#f-bmi-age')`, 'BMI form');
    for (const id of ['weight', 'height']) {
      await click('[data-field-wrap="' + id + '"] [data-action="open-unit"]');
      await click('[data-action="pick-unit"][data-index="0"]');
    }
    await setValue('#f-bmi-age', '40');
    await setValue('#f-bmi-height', '200');
    for (const bmi of [10, 15, 18.5, 25, 30, 35, 40, 50]) {
      await setValue('#f-bmi-weight', String(bmi * 4));
      await click('.btn-calculate');
      for (const width of [320, 390, 1280]) {
        await send('Emulation.setDeviceMetricsOverride', {width, height:900, deviceScaleFactor:1, mobile:width < 600});
        const geometry = await evaluate(`(() => {
          const track = document.querySelector('.bmi-scale-track');
          const marker = document.querySelector('.bmi-scale-marker').getBoundingClientRect();
          const box = track.getBoundingClientRect();
          return {x:(marker.left + marker.right)/2-box.left, width:box.width,
            gradient:getComputedStyle(track).backgroundImage};
        })()`);
        const expected = Math.max(7, Math.min(geometry.width - 7, (Math.max(15, Math.min(40, bmi))-15)/25*geometry.width));
        ok(Math.abs(geometry.x-expected) < 1 && geometry.gradient.includes('linear-gradient'), 'BMI ' + bmi + ' pointer at width ' + width + ' ' + JSON.stringify(geometry) + ' expected ' + expected);
      }
    }
    await setValue('#f-bmi-weight', '70');
    ok((await count('.bmi-scale')) === 1, 'previous BMI scale remains with stale result');
    await setValue('#f-bmi-age', '10');
    await click('.btn-calculate');
    ok((await count('.bmi-scale')) === 0, 'adult scale is hidden for a child');
    await setValue('#f-bmi-age', '40');
    await click('.btn-calculate');
    ok((await count('.bmi-scale')) === 1, 'adult scale returns');
    await click('[data-action=example]');
    ok((await count('.bmi-scale')) === 1, 'example includes BMI scale');
    await shot('bmi-gradient');
    await click('[data-action=reset-scale]');
    await click('[data-action=reset-scale]');
    ok((await count('.bmi-scale')) === 0, 'reset removes previous scale');
  });

  await step('BMI print is one clean page on desktop and mobile', async () => {
    await goHash('#/scale/bmi');
    await waitFor(`!!document.querySelector('#f-bmi-age')`, 'BMI form');
    await setValue('#f-bmi-age', '30');
    await setValue('#f-bmi-height', '170');
    await setValue('#f-bmi-weight', '70');
    await click('.btn-calculate');
    await waitFor(`!!document.querySelector('.result-score')`, 'BMI result');
    await evaluate('window.print = function () {}');
    await click('[data-action="print-report"]');
    ok(!(await textOf('#print-report')).includes('::'), 'labels have a single colon');
    ok((await count('#print-report a, #print-report button')) === 0, 'printed source has no links or buttons');
    ok((await textOf('#print-report')).includes('Источник:'), 'printed source is retained');
    const pdfDir = path.join(ROOT, 'tmp', 'pdfs');
    fs.mkdirSync(pdfDir, {recursive:true});
    for (const width of [1280, 390]) {
      await send('Emulation.setDeviceMetricsOverride', {width, height:900, deviceScaleFactor:1, mobile:width < 600});
      const printed = await send('Page.printToPDF', {preferCSSPageSize:true, displayHeaderFooter:false});
      const bytes = Buffer.from(printed.data, 'base64');
      ok((bytes.toString('latin1').match(/\/Type \/Page\b/g) || []).length === 1, 'BMI prints on one page at width ' + width);
      fs.writeFileSync(path.join(pdfDir, 'bmi-print-' + width + '.pdf'), bytes);
    }
  });

  ok(pageErrors.length === 0, 'no uncaught page errors: ' + pageErrors.join(' | '));
  ok(badResponses.length === 0, 'no failed network requests: ' + badResponses.join(' | '));
  console.log(`\nBrowser smoke: ${checks} checks passed across all stages. Screenshots: tests/screenshots/`);
} catch (e) {
  try { await shot('e2e-failure-' + stage.replace(/[^a-z0-9]+/gi, '-').slice(0, 40)); } catch (err) { /* ignore */ }
  console.error('\nE2E FAILED at stage:', stage);
  console.error(e.stack || e);
  if (pageErrors.length) console.error('page errors:', pageErrors);
  if (badResponses.length) console.error('bad responses:', badResponses);
  process.exitCode = 1;
} finally {
  try { ws.close(); } catch (e) { /* ignore */ }
  try { chrome.kill(); } catch (e) { /* ignore */ }
  server.close();
  await sleep(150);
  try { fs.rmSync(profile, {recursive: true, force: true}); } catch (e) { /* ignore */ }
}
