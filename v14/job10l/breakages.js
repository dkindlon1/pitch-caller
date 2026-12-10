// V1.4 job 10l (copied from v14/job10k/breakages.js): break the change on purpose and show each breakage fails at least one test (as v14/job10i/breakages.js).
//   node v14/job10l/breakages.js --out <folder outside the repo>   -> prints one line per breakage
// For each breakage: job 10l's engine text with one edit is written to <out>/<name>/engine_v14.js; a copy of the test file
// whose ENGINE_PATH points there and whose test() runs only tests 41, 65, 66, 71, 72 and 73 (the tests that read labels) is written
// next to it and run with node. Nothing in the repo is changed. A breakage "fails a test" when that run does not end
// ALL TESTS PASSED; the unbroken engine must pass.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) A[argv[i].slice(2)] = argv[i + 1];
if (!A.out) throw new Error('--out is required');
const APP = path.join(__dirname, '..', '..', 'app');
const ENG = fs.readFileSync(path.join(APP, 'engine_v14.js'), 'utf8');
const TST = fs.readFileSync(path.join(APP, 'engine_v14_test.js'), 'utf8');
const S4 = "  4: 'Good setup pitch: off-speed again sets up the fastball.',";
const END = "  else if (staT) sline = START_WORDS[staT.number].replace(/\\.$/, seen(staT.number) + '.');";
const S3 = "  3: 'Good setup pitch: sets up the changeup next.',";
const BREAK = {
  unbroken_baseline: [S4, S4],
  typo_in_the_new_words: [S4, "  4: 'Good setup pitch: off-speed again set up the fastball.',"],
  ending_dropped_for_setup_4: [END, "  else if (staT) sline = START_WORDS[staT.number].replace(/\\.$/, (staT.number === 4 ? '' : seen(staT.number)) + '.');"],
  setup_3_sentence_changed: [S3, "  3: 'Good setup pitch: sets up the changeup.',"],
};
const outLines = [];
let bad = false;
Object.keys(BREAK).forEach((name) => {
  const [from, to] = BREAK[name];
  if (ENG.split(from).length !== 2) throw new Error(name + ': the text to break is not found once');
  const dir = path.join(A.out, name);
  fs.mkdirSync(dir, { recursive: true });
  const ep = path.join(dir, 'engine_v14.js');
  fs.writeFileSync(ep, ENG.replace(from, to));
  const t = TST.replace("const APP = __dirname;", `const APP = ${JSON.stringify(APP)};`)
    .replace("const ENGINE_PATH = path.join(APP, 'engine_v14.js');", `const ENGINE_PATH = ${JSON.stringify(ep)};`)
    .replace('function test(name, fn) {', 'function test(name, fn) {\n  if (!/^(41|65|66|71|72|73) /.test(name)) return;');
  if (t === TST) throw new Error('the test file copy was not changed');
  const tp = path.join(dir, 'engine_v14_test_label.js');
  fs.writeFileSync(tp, t);
  const r = spawnSync(process.execPath, [tp], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const lines = (r.stdout || '').split('\n');
  const ran = lines.filter((l) => /^(ok|FAIL) /.test(l)).length;
  const fails = lines.filter((l) => l.startsWith('FAIL')).map((l) => l.slice(0, 260));
  const caught = !(r.stdout || '').includes('ALL TESTS PASSED');
  if (name === 'unbroken_baseline' ? caught : !caught) bad = true;
  outLines.push(`${name}: ${caught ? 'caught' : 'NOT CAUGHT'} (${ran} tests run); failing: ${fails.length ? fails.join(' || ') : 'none'}${r.stderr ? ' (stderr: ' + r.stderr.slice(0, 200) + ')' : ''}`);
});
console.log(outLines.join('\n'));
if (bad) process.exitCode = 1;
