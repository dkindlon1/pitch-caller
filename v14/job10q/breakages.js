// V1.4 job 10q (copied from v14/job10p/breakages.js): break the change on purpose and show each breakage fails at least one
// test (pass rule 9). Written after the engine change (it edits the engine's text) and committed before it is run.
//   node v14/job10q/breakages.js --out <folder outside the repo>   -> prints one line per breakage
// For each breakage: this job's engine text with its edits is written to <out>/<name>/engine_v14.js; a copy of the whole test
// file whose ENGINE_PATH points there is written next to it and run with node (all tests, 1-95). The runs go in parallel
// (one process each). Nothing in the repo is changed. A breakage "fails a test" when that run does not end
// ALL TESTS PASSED; the unbroken engine must pass.
// The three breakages (prompt section 2):
//   kind_step_in_measure    - the strike measure's grade step back to the kind's own g_ball[t] (not g_ball_shared);
//   kind_rate_in_measure    - the strike measure's today blend back toward the kind's own strike_rate[t] (not strike_rate_shared);
//   shared_outside_measure  - the shared numbers also used outside the measure: grade_start's strike-grade step
//                             g_ball_shared and pitch_chances' today blend toward strike_rate_shared (every pitch's chances).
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
const SM_STEP = 'v[0] = v[0] * Math.exp(-b.grades.g_ball_shared * (a.strike_grade - b.grades.center));';
const SM_RATE = '  var m = b.strike_rate_shared, L4 = b.settings.today_pseudo;\n';
const GS = 'r[0] = Math.exp(-b.grades.g_ball[t] * (a.strike_grade - c));';
const PC_RATE = '  var m = b.strike_rate[t], L4 = b.settings.today_pseudo;\n';
const BREAK = {
  unbroken_baseline: [[SM_STEP, SM_STEP]],
  kind_step_in_measure: [[SM_STEP, SM_STEP.replace('b.grades.g_ball_shared', 'b.grades.g_ball[pc.kind]')]],
  kind_rate_in_measure: [[SM_RATE, SM_RATE.replace('b.strike_rate_shared', 'b.strike_rate[pc.kind]')]],
  shared_outside_measure: [[GS, GS.replace('b.grades.g_ball[t]', 'b.grades.g_ball_shared')], [PC_RATE, PC_RATE.replace('b.strike_rate[t]', 'b.strike_rate_shared')]],
};
const names = Object.keys(BREAK);
const results = {};
let left = names.length;
names.forEach((name) => {
  let text = ENG;
  BREAK[name].forEach(([from, to]) => {
    if (text.split(from).length !== 2) throw new Error(name + ': the text to break is not found once');
    text = text.replace(from, to);
  });
  if (name !== 'unbroken_baseline' && text === ENG) throw new Error(name + ': nothing changed');
  const dir = path.join(A.out, name);
  fs.mkdirSync(dir, { recursive: true });
  const ep = path.join(dir, 'engine_v14.js');
  fs.writeFileSync(ep, text);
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
