/* Runs all Node-only test suites in sequence. */
const {spawnSync} = require('child_process');
const path = require('path');
const tests = [
  'check-data-baseline.cjs',
  'test-data-a.cjs', 'test-data-b.cjs', 'test-data-c.cjs', 'test-data-d.cjs',
  'test-manual-a.cjs', 'test-manual-b.cjs', 'test-manual-c.cjs',
  'test-search.cjs', 'test-store.cjs', 'test-registration.cjs',
  'test-policies.cjs'
];
let failed = 0;
for (const test of tests) {
  console.log('\n=== ' + test + ' ===');
  const r = spawnSync(process.execPath, [path.join(__dirname, test)], {stdio: 'inherit', cwd: path.resolve(__dirname, '..')});
  if (r.status !== 0) failed++;
}
console.log('\n' + (failed ? `${failed} suite(s) FAILED` : `All ${tests.length} Node suites passed.`));
process.exitCode = failed ? 1 : 0;
