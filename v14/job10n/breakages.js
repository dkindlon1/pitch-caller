// V1.4 job 10n (copied from v14/job10m/breakages.js): break the rule on purpose and show each breakage fails at least one
// test (pass rule 9). Written after the engine change (it edits the engine's text) and committed before it is run.
//   node v14/job10n/breakages.js --out <folder outside the repo>   -> prints one line per breakage
// For each breakage: this job's engine text with one edit is written to <out>/<name>/engine_v14.js; a copy of the whole test
// file whose ENGINE_PATH points there is written next to it and run with node (all tests, 1-85). The six runs go in
// parallel (one process each). Nothing in the repo is changed. A breakage "fails a test" when that run does not end
// ALL TESTS PASSED; the unbroken engine must pass.
// The five breakages (prompt section 5):
//   rule_off_3_0_3_1          - the rule off at 3-0 / 3-1 (it applies only when a walk forces in a run, as at START);
//   measure_on_hs_table       - the measure starts from the HS count table base[cnt][kind] instead of base_pooled[cnt];
//   grade_left_out            - the strike grade's ball term left out of the measure;
//   today_left_out            - today's results (piece 2) left out of the measure;
//   tie_straight_to_value     - an exact tie on the measure goes straight to the value (the HS count table skipped).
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
const RULE = '  var bsRule = lc.wfr || (NO_CHASE[cnt] && !lc.paOn);';
const POOL = '  var v = b.base_pooled[cnt].slice();';
const GRADE = '  v[0] = v[0] * grade_start(a, pc.kind, b)[0];\n';
const TODAY = '(0 + b.pieces.p2_ball * pc.x2)';
const TIE = '(sc === bsc && (ht > bht || (ht === bht && (decided ? vals[j] < vals[bsj] : vals[j] > vals[bsj]))))';
const BREAK = {
  unbroken_baseline: [RULE, RULE],
  rule_off_3_0_3_1: [RULE, '  var bsRule = lc.wfr;'],
  measure_on_hs_table: [POOL, '  var v = b.base[cnt][pc.kind].slice();'],
  grade_left_out: [GRADE, ''],
  today_left_out: [TODAY, '(0)'],
  tie_straight_to_value: [TIE, '(sc === bsc && (decided ? vals[j] < vals[bsj] : vals[j] > vals[bsj]))'],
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
