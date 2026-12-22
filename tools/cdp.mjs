/* Minimal Chrome DevTools helper used while testing the site.
 * Usage: node tools/cdp.mjs goto URL [width] [height]
 *        node tools/cdp.mjs eval "expression"
 *        node tools/cdp.mjs shot path.png [full]
 *        node tools/cdp.mjs reset
 */
import fs from 'node:fs';

const PORT = 9222;
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const target = list.find(t => t.type === 'page' && !t.url.startsWith('chrome-extension://'));
if (!target) throw new Error('No Chrome page target; start Chrome with --remote-debugging-port=9222');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, {once: true});
  ws.addEventListener('error', reject, {once: true});
});
let nextId = 1;
const pending = new Map();
ws.addEventListener('message', ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const {resolve, reject} = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
    else resolve(msg.result);
  }
});
function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, {resolve, reject});
    ws.send(JSON.stringify({id, method, params}));
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const [vpW, vpH] = (process.env.SHKALA_VP || '390x844').split('x').map(Number);
await send('Emulation.setDeviceMetricsOverride', {
  width: vpW, height: vpH, deviceScaleFactor: 1, mobile: vpW < 600, screenWidth: vpW, screenHeight: vpH
});
try {
  await send('Network.enable');
  await send('Network.setCacheDisabled', {cacheDisabled: true});
} catch (e) { /* optional */ }

const [cmd, ...args] = process.argv.slice(2);

async function evalExpr(expression) {
  const result = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true, userGesture: true});
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || 'Evaluation error');
  }
  return result.result.value;
}

if (cmd === 'goto') {
  const url = args[0];
  await send('Page.enable');
  await send('Page.navigate', {url});
  await sleep(1400);
  const title = await evalExpr('document.title');
  console.log('navigated', url, '→', title);
} else if (cmd === 'eval') {
  const expression = args.join(' ');
  const value = await evalExpr(expression);
  console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2));
} else if (cmd === 'evalfile') {
  const expression = fs.readFileSync(args[0], 'utf8');
  const value = await evalExpr(expression);
  console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2));
} else if (cmd === 'shot') {
  const path = args[0];
  const full = args[1] === 'full';
  let params = {format: 'png', captureBeyondViewport: full};
  if (full) {
    const metrics = await send('Page.getLayoutMetrics');
    const size = metrics.cssContentSize || metrics.contentSize;
    params.clip = {x: 0, y: 0, width: size.width, height: Math.min(size.height, 12000), scale: 1};
  }
  const res = await send('Page.captureScreenshot', params);
  fs.writeFileSync(path, Buffer.from(res.data, 'base64'));
  console.log('screenshot', path);
} else if (cmd === 'reset') {
  await evalExpr('localStorage.clear(); sessionStorage.clear(); location.hash = "#/"; location.reload();');
  await sleep(1300);
  console.log('reset', await evalExpr('document.title'));
} else if (cmd === 'clear-storage') {
  await evalExpr('localStorage.clear(); sessionStorage.clear();');
  console.log('storage cleared');
} else if (cmd === 'reload') {
  await send('Page.reload', {ignoreCache: true});
  await sleep(1200);
  console.log('reloaded');
} else if (cmd === 'metrics') {
  await sleep(250);
  const dims = await evalExpr('({w:innerWidth,h:innerHeight,dpr:devicePixelRatio,ow:outerWidth,oh:outerHeight})');
  console.log(JSON.stringify(dims));
} else {
  console.error('Unknown command', cmd);
  process.exitCode = 1;
}
ws.close();
