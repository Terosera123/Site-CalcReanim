/* Sweep all 62 scales through the real browser UI.
 *  - every scale screen renders without uncaught errors / horizontal overflow
 *  - every data-driven scale can be filled with valid required input (min values)
 *    and calculated in the UI
 *  - legacy forms are additionally attempted with a generic valid filler; any
 *    form-specific validation problems are reported for manual review.
 *
 * Run: node tests/browser-all-scales.mjs
 */
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const META = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'site-meta.json'), 'utf8'));
const scores = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'oracle-examples.json'), 'utf8'));
const boundaries = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'oracle-boundaries.json'), 'utf8'));
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const DEBUG_PORT = 9334;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png'};

const server = http.createServer((req, res) => {
  try {
    let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (rel === '/') rel = '/index.html';
    const file = path.resolve(ROOT, '.' + rel);
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    res.writeHead(200, {'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store'});
    res.end(fs.readFileSync(file));
  } catch (e) { res.writeHead(404); res.end('not found'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const BASE = `http://127.0.0.1:${server.address().port}`;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'shkala-sweep-'));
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
let errors = [];
ws.addEventListener('message', ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const p = pending.get(msg.id); pending.delete(msg.id);
    msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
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
async function waitFor(expression, timeout = 3000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    try { if (await evaluate(expression)) return true; } catch (e) { /* context switch */ }
    await sleep(40);
  }
  return false;
}

const results = [];
let hardFailures = 0;

async function fillRequired() {
  // Iterate until no new conditional fields appear (handles `when` reveals).
  for (let pass = 0; pass < 4; pass++) {
    const fields = await evaluate(`[...document.querySelectorAll('.field-wrap')].filter(w => !w.hidden).map(w => w.dataset.fieldWrap)`);
    let changed = false;
    for (const id of fields) {
      const wrap = `[data-field-wrap="${id}"]`;
      const info = await evaluate(`(() => {
        const w = document.querySelector(${JSON.stringify(wrap)});
        if (!w) return null;
        const cb = w.querySelector('input[type="checkbox"]');
        if (cb) return {type:'check', id:${JSON.stringify(id)}};
        const radios = [...w.querySelectorAll('input[type="radio"]')];
        if (radios.length) return {type:'radio', id:${JSON.stringify(id)}, checked: !!radios.find(r=>r.checked), first: radios[0].value};
        const sel = w.querySelector('[data-action="open-options"]');
        if (sel) return {type:'select', id:${JSON.stringify(id)}, selected: Number(sel.dataset.selected || -1)};
        const num = w.querySelector('input[data-field-type="number"]');
        if (num) return {type:'number', id:${JSON.stringify(id)}, value:num.value, optional:num.dataset.optional === 'true', min:num.dataset.min, max:num.dataset.max, placeholder:num.placeholder};
        return null;
      })()`);
      if (!info) continue;
      if (info.type === 'radio' && !info.checked) {
        await evaluate(`document.querySelector(${JSON.stringify(wrap)}).querySelector('input[type="radio"]').click()`);
        await sleep(30);
        changed = true;
      } else if (info.type === 'select' && info.selected < 0) {
        await evaluate(`document.querySelector(${JSON.stringify(wrap)}).querySelector('[data-action="open-options"]').click()`);
        await sleep(50);
        await evaluate(`document.querySelector('.option-item[data-index="0"]').click()`);
        await sleep(50);
        changed = true;
      } else if (info.type === 'number' && info.value.trim() === '' && !info.optional) {
        let v;
        if (info.min !== undefined && info.min !== '') v = Number(info.min);
        else if (info.max !== undefined && info.max !== '') v = Math.min(10, Number(info.max));
        else if (Number(info.placeholder)) v = Number(info.placeholder);
        else v = 10;
        await evaluate(`(() => {
          const el = document.querySelector(${JSON.stringify(wrap)}).querySelector('input[data-field-type="number"]');
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(String(v))});
          el.dispatchEvent(new Event('input', {bubbles:true}));
          el.dispatchEvent(new Event('change', {bubbles:true}));
        })()`);
        await sleep(30);
        changed = true;
      }
    }
    if (!changed) break;
  }
}

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenWidth: 390, screenHeight: 844});
  await send('Network.enable');
  await send('Network.setBlockedURLs', {urls: ['*://mc.yandex.ru/*']});
  await send('Page.navigate', {url: BASE + '/index.html?nosw=1'});
  await waitFor(`!!window.Shkala && !!window.Shkala.store`, 8000);
  await evaluate(`localStorage.setItem('shkala.settings.v1', JSON.stringify({theme:'light', lang:'ru', disclaimerAccepted:true, menu:{}, unitPrefs:{}, analytics:true})); location.hash='#/'; location.reload();`);
  await sleep(900);
  await waitFor(`!!document.querySelector('.home-title')`, 8000);

  for (const scale of META.scales) {
    errors = [];
    await evaluate(`location.hash = ${JSON.stringify('#/scale/' + scale.tag)}`);
    const rendered = await waitFor(`document.querySelector('.hero-title')?.textContent === ${JSON.stringify(scale.title)} && !!document.querySelector('.scale-page')`, 3500);
    let row = {tag: scale.tag, legacy: scale.legacy, rendered, status: ''};
    if (!rendered) {
      row.status = 'RENDER_FAIL';
      hardFailures++;
      results.push(row);
      continue;
    }
    await sleep(120);
    const info = await evaluate(`(() => ({
      wraps: document.querySelectorAll('.field-wrap').length,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      hasForm: !!document.getElementById('scale-form'),
      hasCalculate: !!document.querySelector('button.btn-calculate')
    }))()`);
    if (!info.wraps || !info.hasForm || !info.hasCalculate || info.overflow) {
      row.status = `RENDER_BAD wraps=${info.wraps} form=${info.hasForm} calc=${info.hasCalculate} overflow=${info.overflow}`;
      hardFailures++;
      results.push(row);
      continue;
    }
    if (errors.length) {
      row.status = 'RENDER_ERROR ' + errors[0].slice(0, 160);
      hardFailures++;
      results.push(row);
      continue;
    }
    row.status = 'RENDER_OK';

    const demo = await evaluate(`(() => {
      const storage = JSON.stringify(localStorage);
      document.querySelector('[data-action=example]').click();
      const result = document.querySelector('.result-score')?.textContent;
      const error = document.getElementById('form-error').textContent;
      const math = document.getElementById('result-region').textContent.includes(Shkala.examples['${scale.tag}'].math);
      document.querySelector('[data-action=reset-scale]').click();
      return {result, error, math, preserved: storage === JSON.stringify(localStorage)};
    })()`);
    if (demo.result !== scores[scale.tag] || !demo.math || !demo.preserved || errors.length) {
      console.error('Example failed', scale.tag, demo, errors);
      hardFailures++;
    }

    if (boundaries[scale.tag]) {
      const count = await evaluate(`(() => {
        const tag = '${scale.tag}';
        const rows = ${JSON.stringify(boundaries[scale.tag])};
        const find = selector => document.querySelector(selector);
        function set(id, value) {
          const field = document.getElementById('f-' + tag + '-' + id);
          field.value = value;
          field.dispatchEvent(new Event('input', {bubbles:true}));
        }
        if (tag === 'news2') {
          set('spo2', 97); set('hr', 80); set('sbp', 120);
          find('input[type=radio]').click();
        }
        let unit = 0;
        for (const [i, row] of rows.entries()) {
          if (tag === 'news2' && unit !== row.unit) {
            find('[data-action=open-unit]').click();
            find('[data-action=pick-unit][data-index="' + row.unit + '"]').click();
            unit = row.unit;
          }
          set('rr', row.rr);
          if (tag === 'news2') set('temperature', row.temperature);
          else set('vt', row.vt);
          const stale = () => find('.btn-calculate').textContent === 'Пересчитать' &&
              !find('[data-action=share-result]') && !find('[data-action=print-report]');
          if (i && !stale()) throw Error(tag + ' stale ' + i);
          find('.btn-calculate').click();
          if (row.error) {
            if (find('#form-error').hidden || !stale()) throw Error(tag + ' validation ' + i);
          } else if (find('.result-score')?.textContent !== row.score ||
              find('.result-interpretation')?.textContent !== row.interpretation || stale()) {
            throw Error(tag + ' ' + i + ' ' + find('#result-region').textContent);
          }
        }
        const oldScore = find('.result-score').textContent;
        set('rr', '');
        const draft = JSON.stringify(localStorage);
        find('[data-action=example]').click();
        set('rr', '18');
        find('.btn-calculate').click();
        find('[data-action=reset-scale]').click();
        if (draft !== JSON.stringify(localStorage) || find('.result-score').textContent !== oldScore ||
            find('[data-field-id=rr]').value !== '' || find('[data-action=print-report]')) {
          throw Error(tag + ' example changed the draft');
        }
        find('[data-action=reset-scale]').click();
        return rows.length;
      })()`);
      console.log(scale.tag, count, 'boundary cases');
    }

    // Attempt calculation for all scales.
    try {
      await fillRequired();
      const before = errors.length;
      await evaluate(`document.querySelector('button.btn-calculate').click()`);
      const done = await waitFor(`!!document.querySelector('.result-score') || (!document.getElementById('form-error').hidden)`, 2500);
      const outcome = await evaluate(`(() => ({
        score: document.querySelector('.result-score')?.innerText || '',
        err: document.getElementById('form-error').hidden ? '' : document.getElementById('form-error').innerText
      }))()`);
      if (outcome.score) row.status += ' | CALC_OK: ' + outcome.score.replace(/\\n/g, ' / ').slice(0, 80);
      else if (outcome.err) row.status += ' | CALC_ERROR: ' + outcome.err.replace(/\\n/g, ' / ').slice(0, 130);
      else row.status += ' | CALC_NO_RESULT' + (done ? '' : ' (timeout)');
      if (errors.length > before) row.status += ' | PAGE_ERROR: ' + errors[before].slice(0, 100);
      if (!scale.legacy && !outcome.score) hardFailures++;
    } catch (e) {
      row.status += ' | CALC_EXCEPTION: ' + String(e.message).slice(0, 120);
      if (!scale.legacy) hardFailures++;
    }
    results.push(row);
    console.log(`${scale.tag.padEnd(12)} ${row.status}`);
  }

  const dataBad = results.filter(r => !r.legacy && !r.status.includes('CALC_OK'));
  const legacyBad = results.filter(r => r.legacy && !r.status.includes('CALC_OK'));
  console.log('\n--- summary ---');
  console.log(`scales: ${results.length}; data fail: ${dataBad.length}; legacy without generic calc: ${legacyBad.length}; hardFailures: ${hardFailures}`);
  if (dataBad.length) console.log('DATA FAILURES:', dataBad.map(r => r.tag + ': ' + r.status).join('\n  '));
  if (legacyBad.length) console.log('LEGACY NEEDS TARGETED FILL:', legacyBad.map(r => r.tag + ': ' + r.status).join('\n  '));
  fs.writeFileSync(path.join(ROOT, 'tests', 'all-scales-report.json'), JSON.stringify(results, null, 2));
  if (hardFailures) process.exitCode = 1;
} catch (e) {
  console.error('Sweep crashed:', e.stack || e);
  process.exitCode = 1;
} finally {
  try { ws.close(); } catch (e) { /* ignore */ }
  try { chrome.kill(); } catch (e) { /* ignore */ }
  server.close();
  await sleep(100);
  try { fs.rmSync(profile, {recursive: true, force: true}); } catch (e) { /* ignore */ }
}
