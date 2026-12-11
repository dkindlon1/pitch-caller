// V1.4 job 10p (copied from v14/job10o/breakages.js): break the change on purpose and show each breakage fails at least one
// test (pass rule 9). Written after the engine change (it edits the engine's text) and committed before it is run.
//   node v14/job10p/breakages.js --out <folder outside the repo>   -> prints one line per breakage
// For each breakage: this job's engine text with one edit is written to <out>/<name>/engine_v14.js; a copy of the whole test
// file whose ENGINE_PATH points there is written next to it and run with node (all tests, 1-91). The runs go in parallel
// (one process each). Nothing in the repo is changed. A breakage "fails a test" when that run does not end
// ALL TESTS PASSED; the unbroken engine must pass.
// The three breakages (prompt section 1):
//   scale_out_of_pitch_chances - piece 2 at the measured size in pitch_chances (every pitch's chances), 2x in the measure;
//   scale_out_of_measure       - piece 2 at the measured size in the strike measure, 2x in pitch_chances;
//   scale_applied_twice        - the scale applied twice (4x the measured size) in both places.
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
const PC = '  var shifts = [[0, 0 + (b.settings.today_scale * b.pieces.p2_ball) * x2], [3, 0 + b.pieces.p4_whiff * x4 + b.pieces.p6_whiff * x6]];\n';
const SM = '(0 + (b.settings.today_scale * b.pieces.p2_ball) * pc.x2)';
const TWICE = (x) => x.replace('(b.settings.today_scale * b.pieces.p2_ball)', '(b.settings.today_scale * b.settings.today_scale * b.pieces.p2_ball)');
const BREAK = {
  unbroken_baseline: [[PC, PC]],
  scale_out_of_pitch_chances: [[PC, PC.replace('(b.settings.today_scale * b.pieces.p2_ball)', 'b.pieces.p2_ball')]],
  scale_out_of_measure: [[SM, '(0 + b.pieces.p2_ball * pc.x2)']],
  scale_applied_twice: [[PC, TWICE(PC)], [SM, TWICE(SM)]],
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
