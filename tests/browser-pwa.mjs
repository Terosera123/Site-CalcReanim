/* Verifies the service worker: after one online visit the whole SPA works offline. */
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const DEBUG_PORT = 9335;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png'};

let upgrade = false;
const server = http.createServer((req, res) => {
  try {
    let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (rel === '/') rel = '/index.html';
    const file = path.resolve(ROOT, '.' + rel);
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    res.writeHead(200, {'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store'});
    const data = fs.readFileSync(file);
    res.end(upgrade && rel === '/sw.js' ? data.toString('utf8').replace(/shkala-kom-glazgo-v\d+/, 'shkala-kom-glazgo-test-update') :
      upgrade && rel === '/js/app.js' ? data.toString('utf8') + '\nwindow.__pwaRelease = "updated";' : data);
  } catch (e) { res.writeHead(404); res.end('not found'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const BASE = `http://127.0.0.1:${server.address().port}`;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'shkala-pwa-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${DEBUG_PORT}`, '--remote-allow-origins=*',
  `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync',
  '--disable-gpu', '--hide-scrollbars', '--window-size=500,900', 'about:blank'], {stdio: 'ignore'});

async function getTarget() {
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
      const page = list.find(t => t.type === 'page');
      if (page) return page;
    } catch (e) { /* not ready */ }
    await sleep(100);
  }
  throw new Error('Chrome did not start');
}
const target = await getTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, {once: true}); ws.addEventListener('error', reject, {once: true}); });
let seq = 0;
const pending = new Map();
const pageErrors = [];
ws.addEventListener('message', ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const p = pending.get(msg.id); pending.delete(msg.id);
    msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    pageErrors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
  }
});
function send(method, params = {}) {
  const id = ++seq;
  return new Promise((resolve, reject) => { pending.set(id, {resolve, reject}); ws.send(JSON.stringify({id, method, params})); });
}
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true, userGesture: true});
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function waitFor(expression, timeout = 8000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    try { if (await evaluate(expression)) return true; } catch (e) { /* navigation */ }
    await sleep(80);
  }
  return false;
}
let checks = 0;
function ok(cond, msg) { checks++; if (!cond) throw new Error('ASSERT: ' + msg); }

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', {urls: ['*://mc.yandex.ru/*']});
  // Accelerate only the five-minute poll and its clock after the simulated deploy.
  await send('Page.addScriptToEvaluateOnNewDocument', {source: `
    if (typeof ServiceWorkerRegistration !== 'undefined') {
      const realNow = Date.now;
      const realInterval = window.setInterval;
      const realUpdate = ServiceWorkerRegistration.prototype.update;
      window.__pwaChecks = 0;
      ServiceWorkerRegistration.prototype.update = function () {
        window.__pwaChecks++;
        return realUpdate.call(this);
      };
      window.__pwaClock = 0;
      Date.now = () => realNow() + window.__pwaClock;
      window.setInterval = function (fn, ms, ...args) {
        if (ms !== 5 * 60 * 1000) return realInterval(fn, ms, ...args);
        window.__pwaPollInstalled = true;
        return realInterval(() => {
          if (window.__pwaPoll) { window.__pwaClock += ms; fn(...args); }
        }, 100);
      };
    }
  `});
  await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenWidth: 390, screenHeight: 844});
  await send('Page.navigate', {url: BASE + '/index.html'});
  ok(await waitFor(`!!window.Shkala && !!window.Shkala.store`), 'app scripts loaded online');
  await evaluate(`localStorage.setItem('shkala.settings.v1', JSON.stringify({theme:'light', lang:'ru', disclaimerAccepted:true, menu:{}, unitPrefs:{}, analytics:true}));`);
  ok(await waitFor(`navigator.serviceWorker.ready.then(() => true)`, 8000), 'service worker ready');
  await sleep(400);
  await send('Page.reload', {ignoreCache: false});
  ok(await waitFor(`!!document.querySelector('.home-title')`), 'home after install reload');
  ok(await waitFor(`!!navigator.serviceWorker.controller`, 5000), 'page is controlled by the service worker');
  ok(await waitFor(`window.__pwaPollInstalled`), 'automatic update checks are registered');
  ok(await evaluate(`!document.querySelector('#update-button')`), 'no update button when already current');
  const requestsBeforeBurst = await evaluate(`window.__pwaChecks`);
  await evaluate(`for (let i=0; i<5; i++) { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('online')); }`);
  await sleep(250);
  ok(await evaluate(`window.__pwaChecks === ${requestsBeforeBurst}`), 'resume events within one minute do not repeat registration check');
  await evaluate(`window.__pwaClock += 60000; for (let i=0; i<5; i++) { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('online')); }`);
  ok(await waitFor(`navigator.serviceWorker.getRegistration().then(r => !r.installing)`), 'resume check completes');
  await sleep(250);
  ok(await evaluate(`window.__pwaChecks === ${requestsBeforeBurst + 1}`), 'returning to tab checks once after cooldown despite event burst');
  ok(await evaluate(`!document.querySelector('#update-button')`), 'unchanged release does not offer update after checking');
  await evaluate(`window.__reloadSentinel = true; navigator.serviceWorker.dispatchEvent(new Event('controllerchange'));`);
  await sleep(500);
  ok(await evaluate(`window.__reloadSentinel === true`), 'background controller change does not reload the page');
  const cached = await evaluate(`caches.keys().then(async keys => { let n=0; for (const k of keys) n += (await (await caches.open(k)).keys()).length; return {keys, n}; })`);
  ok(cached.n >= 20, 'all assets are precached (' + cached.n + ')');

  await send('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0, connectionType: 'none'});
  const requestsOffline = await evaluate(`window.__pwaChecks`);
  await evaluate(`window.__pwaPoll = true`);
  await sleep(350);
  await evaluate(`window.__pwaPoll = false`);
  ok(await evaluate(`window.__pwaChecks === ${requestsOffline}`), 'scheduled checks skip the offline page');
  await send('Page.reload', {ignoreCache: true});
  const offlineHome = await waitFor(`!!document.querySelector('.home-title') && document.querySelectorAll('.scale-card').length === 62`, 8000);
  ok(offlineHome, 'home and all 62 scales load offline');
  ok((await evaluate('navigator.onLine')) === false, 'browser really is offline');
  await evaluate(`location.hash='#/scale/glasgow'`);
  ok(await waitFor(`document.querySelector('.hero-title')?.textContent === 'Шкала Ком Глазго'`), 'GCS form loads offline');
  ok((await evaluate(`document.querySelectorAll('.field-wrap').length`)) === 5, 'GCS fields rendered offline');
  ok(await evaluate(`Shkala.historyPdf([{scale:'ШКГ', time:Date.now(), body:'Результат: 15'}], {title:'Калькулятор', version:'Версия', unknown:'?', note:'Заметка'}).type === 'application/pdf'`), 'real PDF can be created offline');
  await evaluate(`location.hash='#/history'`);
  ok(await waitFor(`document.querySelector('.history-title') || document.querySelector('.topbar-title')?.textContent === 'История'`), 'history loads offline');
  const requestsBeforeOnline = await evaluate(`window.__pwaChecks`);
  ok(await waitFor(`window.__pwaPollInstalled`), 'offline page registers automatic checks');
  await evaluate(`window.__pwaClock += 60000`);
  await send('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1, connectionType: 'wifi'});
  await sleep(400);
  ok(await evaluate(`window.__pwaChecks === ${requestsBeforeOnline + 1}`), 'restoring network automatically checks for an update');
  await evaluate(`location.hash='#/scale/glasgow'`);
  ok(await waitFor(`!!document.querySelector('[data-field-id="eye"]')`), 'form before upgrade');
  await evaluate(`document.querySelector('[data-field-id="eye"]').dataset.selected = '1'`);
  const history = JSON.stringify([{id: 'pwa-history', tag: 'glasgow', time: 1700000000000, body: 'Saved result', note: 'Keep me'}]);
  await evaluate(`Shkala.store.saveHistory(${history}); window.__reloadSentinel = true;`);
  upgrade = true;
  await evaluate(`window.__pwaPoll = true`);
  ok(await waitFor(`!!document.querySelector('#update-button')`, 10000), 'scheduled poll automatically offers the deployed update');
  await evaluate(`window.__pwaPoll = false`);
  ok(await evaluate(`window.__reloadSentinel === true && document.querySelectorAll('#update-button').length === 1`), 'one update button and no automatic reload');
  ok(await evaluate(`document.querySelector('#update-button').textContent === 'Обновить'`), 'concise Russian update label');
  const requestsWithUpdate = await evaluate(`window.__pwaChecks`);
  await evaluate(`window.__pwaClock += 60000; document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('online'));`);
  await sleep(200);
  ok(await evaluate(`window.__pwaChecks === ${requestsWithUpdate}`), 'waiting update prevents redundant checks');
  for (const width of [320, 390, 1280]) {
    await send('Emulation.setDeviceMetricsOverride', {width, height: 844, deviceScaleFactor: 1, mobile: width < 600});
    ok(await evaluate(`(() => {
      const b = document.querySelector('#update-button').getBoundingClientRect();
      const back = document.querySelector('.back-fab').getBoundingClientRect();
      return b.top >= 0 && b.top < 20 && b.right <= innerWidth && innerWidth - b.right < 25 && b.left >= 0 && b.bottom <= back.top;
    })()`), 'update button stays at top right without covering back button at width ' + width);
  }
  await evaluate(`document.querySelector('#update-button').click()`);
  ok(await waitFor(`document.querySelector('[data-field-id="eye"]')?.dataset.selected === '1' && !document.querySelector('#update-button')`, 10000), 'unfinished form survives applying update');
  ok(await evaluate(`window.__pwaRelease === 'updated'`), 'new JavaScript release is applied');
  ok(await evaluate(`JSON.stringify(Shkala.store.getHistory()) === ${JSON.stringify(history)}`), 'history and note survive update');
  ok(await evaluate(`caches.keys().then(keys => keys.length === 1 && keys[0] === 'shkala-kom-glazgo-test-update')`), 'only the new offline cache remains');
  await send('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0, connectionType: 'none'});
  await send('Page.reload', {ignoreCache: true});
  ok(await waitFor(`window.__pwaRelease === 'updated' && document.querySelector('[data-field-id="eye"]')?.dataset.selected === '1'`, 10000), 'updated release and draft load offline');
  ok(await evaluate(`!document.querySelector('#update-button') && JSON.stringify(Shkala.store.getHistory()) === ${JSON.stringify(history)}`), 'offline reload keeps history without update button');
  ok(pageErrors.length === 0, 'no page errors: ' + pageErrors.join(' | '));
  console.log(`PWA offline test: ${checks} checks passed (${cached.n} cached assets).`);
} catch (e) {
  console.error('PWA TEST FAILED:', e.stack || e);
  if (pageErrors.length) console.error(pageErrors);
  process.exitCode = 1;
} finally {
  try { ws.close(); } catch (e) { /* ignore */ }
  try { chrome.kill(); } catch (e) { /* ignore */ }
  server.close();
  await sleep(100);
  try { fs.rmSync(profile, {recursive: true, force: true}); } catch (e) { /* ignore */ }
}
