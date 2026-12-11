// V1.4 job 10o (copied from v14/job10n/breakages.js): break the rule on purpose and show each breakage fails at least one
// test (pass rule 8). Written after the engine change (it edits the engine's text) and committed before it is run.
//   node v14/job10o/breakages.js --out <folder outside the repo>   -> prints one line per breakage
// For each breakage: this job's engine text with one edit is written to <out>/<name>/engine_v14.js; a copy of the whole test
// file whose ENGINE_PATH points there is written next to it and run with node (all tests, 1-88). The five runs go in
// parallel (one process each). Nothing in the repo is changed. A breakage "fails a test" when that run does not end
// ALL TESTS PASSED; the unbroken engine must pass.
// The four breakages (prompt section 4):
//   rule_off                  - the rule off (every close chase call kept at the five counts, as at START);
//   rule_at_0_1_0_2_1_2_2_2   - the rule also applied at 0-1, 0-2, 1-2 and 2-2;
//   best_chase_removed        - the best call is left out too when it is a chase call (every chase call left out);
//   strikes_best_only         - strike calls also cut to the best only (at the five counts only the best call is kept).
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) A[argv[i].slice(2)] = argv[i + 1];
if (!A.out) throw new Error('--out is required');
const APP = path.join(__dirname, '..', '..', 'app');
const ENG = fs.readFileSync(path.join(APP, 'engine_v14.js'), 'utf8');
const TST = fs.readFileSync(path.join(APP, 'engine_v14_test.js'), 'utf8');
const RULE = '      if (EARLY_COUNTS[cnt] && CHASE[lc.calls[j].intent] && j !== bi) return;\n';
const COUNTS = "var EARLY_COUNTS = { '0-0': true, '1-0': true, '1-1': true, '2-0': true, '2-1': true };";
const BREAK = {
  unbroken_baseline: [RULE, RULE],
  rule_off: [RULE, ''],
  rule_at_0_1_0_2_1_2_2_2: [COUNTS, "var EARLY_COUNTS = { '0-0': true, '1-0': true, '1-1': true, '2-0': true, '2-1': true, '0-1': true, '0-2': true, '1-2': true, '2-2': true };"],
  best_chase_removed: [RULE, '      if (EARLY_COUNTS[cnt] && CHASE[lc.calls[j].intent]) return;\n'],
  strikes_best_only: [RULE, '      if (EARLY_COUNTS[cnt] && j !== bi) return;\n'],
};
const names = Object.keys(BREAK);
const results = {};
let left = names.length;
names.forEach((name) => {
  const [from, to] = BREAK[name];
  if (ENG.split(from).length !== 2) throw new Error(name + ': the text to break is not found once');
  const dir = path.join(A.out, name);
  fs.mkdirSync(dir, { recursive: true });
  const ep = path.join(dir, 'engine_v14.js');
  fs.writeFileSync(ep, ENG.replace(from, to));
  const t = TST.replace('const APP = __dirname;', `const APP = ${JSON.stringify(APP)};`)
    .replace("const ENGINE_PATH = path.join(APP, 'engine_v14.js');", `const ENGINE_PATH = ${JSON.stringify(ep)};`);
  if (t === TST || !t.includes(JSON.stringify(ep))) throw new Error('the test file copy was not changed');
  const tp = path.join(dir, 'engine_v14_test_copy.js');
  fs.writeFileSync(tp, t);
  const ch = spawn(process.execPath, [tp], { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '', err = '';
  ch.stdout.on('data', (d) => { out += d; });
  ch.stderr.on('data', (d) => { err += d; });
  ch.on('close', () => {
    fs.writeFileSync(path.join(dir, 'test_output.txt'), out);
    results[name] = { out, err };
    if (--left === 0) finish();
  });
});
function finish() {
  let bad = false;
  const lines = names.map((name) => {
    const { out, err } = results[name];
    const ls = out.split('\n');
    const ran = ls.filter((l) => /^(ok|FAIL) /.test(l)).length;
    const fails = ls.filter((l) => l.startsWith('FAIL')).map((l) => l.slice(0, 260));
    const caught = !out.includes('ALL TESTS PASSED');
    if (name === 'unbroken_baseline' ? caught : !caught) bad = true;
    return `${name}: ${caught ? 'caught' : 'NOT CAUGHT'} (${ran} tests run); failing: ${fails.length ? fails.join(' || ') : 'none'}${err ? ' (stderr: ' + err.slice(0, 200) + ')' : ''}`;
  });
  console.log(lines.join('\n'));
  if (bad) process.exitCode = 1;
}
