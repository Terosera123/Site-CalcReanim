/* Website-specific legal pages cover every language and do not describe the Android app. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const context = {window: {}};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, 'js', 'web-policies.js'), 'utf8'), context);
const policies = context.window.ShkalaWebPolicies;

for (const kind of ['privacy', 'terms']) {
  for (const lang of ['ru', 'en', 'de', 'fr']) {
    const lines = policies[kind] && policies[kind][lang];
    assert(Array.isArray(lines) && lines.length > 10, `${kind}.${lang} exists`);
    const text = lines.join('\n');
    assert(/Яндекс Метрик|Yandex Metrica/.test(text), `${kind}.${lang} describes analytics`);
    if (kind === 'privacy') assert(text.includes('116129477') && /cookie/i.test(text));
    assert(text.includes('localStorage'), `${kind}.${lang} describes browser storage`);
    assert(!/AppMetrica|Firebase|Android|widget|виджет|Google Drive/i.test(text),
      `${kind}.${lang} has no app-only services`);
  }
}

assert(policies.privacy.ru.join('\n').includes('service worker'), 'privacy describes the offline cache');
assert(policies.terms.ru.join('\n').includes('сайта «Калькулятор Реаниматолога»'), 'terms describe the website');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert(html.includes("'js/web-policies.js'"), 'index.html loads web policies');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
assert(sw.includes('./js/web-policies.js'), 'service worker precaches web policies');

console.log('policies: privacy and terms in 4 languages describe the website');
