/* Compare JS data-scale evaluators with the Java baseline oracle (min values). */
const fs = require('fs');
const path = require('path');
const {root, Shkala, loadFiles, makeDataValues, sumFor, evaluateRegistered} = require('./_load.cjs');

loadFiles(['scale-data-a.js', 'scale-data-b.js', 'scale-data-c.js', 'scale-data-d.js'].filter(f =>
  fs.existsSync(path.join(root, 'js', f))));
const oracle = JSON.parse(fs.readFileSync(path.join(root, 'data/oracle-blank.json'), 'utf8'));
const only = process.argv.slice(2);
let ok = 0, fail = 0, missing = 0;
for (const [tag, expected] of Object.entries(oracle)) {
  if (only.length && !only.includes(tag)) continue;
  let actual;
  try {
    actual = evaluateRegistered(tag);
  } catch (e) {
    missing++;
    console.log(`MISSING/ERROR ${tag}: ${e.message}`);
    continue;
  }
  const diff = [];
  for (const key of ['score', 'interpretation', 'recommendation', 'level', 'scoreValue']) {
    if ((actual[key] ?? null) !== (expected[key] ?? null)) diff.push(`${key}:\n   exp ${JSON.stringify(expected[key])}\n   got ${JSON.stringify(actual[key])}`);
  }
  if (JSON.stringify(actual.details || []) !== JSON.stringify(expected.details || [])) {
    diff.push(`details:\n   exp ${JSON.stringify(expected.details)}\n   got ${JSON.stringify(actual.details)}`);
  }
  if (diff.length) {
    fail++;
    console.log(`FAIL ${tag}\n  ${diff.join('\n  ')}`);
  } else {
    ok++;
  }
}
console.log(`\nBaseline: ${ok} match, ${fail} differ, ${missing} missing/error`);
process.exitCode = fail || missing ? 1 : 0;
