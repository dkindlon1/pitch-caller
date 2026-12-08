// V1.4 job 10i: break the change on purpose and show each breakage fails at least one of tests 62-66.
//   node v14/job10i/breakages.js --out <folder outside the repo> [--only <name>]   -> prints one line per breakage
// For each breakage: job 10i's engine text with one edit is written to <out>/<name>/engine_v14.js; a copy of the test file
// whose ENGINE_PATH points there and whose test() runs only tests 62-66 is written next to it and run with node. Nothing in
// the repo is changed. The breakage "fails a test" when that run does not end ALL TESTS PASSED.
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
const POOL = '    pool = close.filter(function (c) { return sta.indexOf(c) >= 0 || gap(c.j) < gap(lowSta.j); });';
const TOP = '    sta.forEach(function (c) { if (gap(c.j) > gap(lowSta.j)) lowSta = c; });';
const SENT = "      if (r.better) parts.push(";
const BREAK = {
  unbroken_baseline: [POOL, POOL],
  pool_is_starters_again: [POOL, '    pool = sta;'],
  group3_keeps_every_close_call: [POOL, '    pool = close;'],
  tie_goes_to_the_non_starter: [POOL, '    pool = close.filter(function (c) { return sta.indexOf(c) >= 0 || gap(c.j) <= gap(lowSta.j); });'],
  better_than_the_best_starter_option_A: [TOP, '    sta.forEach(function (c) { if (gap(c.j) < gap(lowSta.j)) lowSta = c; });'],
  new_sentence_never_shown: [SENT, '      if (false && r.better) parts.push('],
  new_sentence_for_every_group3_pool: [SENT, "      if (r.among === 'starts') parts.push("],
};
const names = A.only ? [A.only] : Object.keys(BREAK);
const outLines = [];
names.forEach((name) => {
  const [from, to] = BREAK[name];
  if (ENG.split(from).length !== 2) throw new Error(name + ': the text to break is not found once');
  const dir = path.join(A.out, name);
  fs.mkdirSync(dir, { recursive: true });
  const ep = path.join(dir, 'engine_v14.js');
  fs.writeFileSync(ep, ENG.replace(from, to));
  let t = TST.replace("const APP = __dirname;", `const APP = ${JSON.stringify(APP)};`)
    .replace("const ENGINE_PATH = path.join(APP, 'engine_v14.js');", `const ENGINE_PATH = ${JSON.stringify(ep)};`)
    .replace('function test(name, fn) {', 'function test(name, fn) {\n  if (!/^6[2-6] /.test(name)) return;');
  const tp = path.join(dir, 'engine_v14_test_62_66.js');
  fs.writeFileSync(tp, t);
  const r = spawnSync(process.execPath, [tp], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const fails = (r.stdout || '').split('\n').filter((l) => l.startsWith('FAIL')).map((l) => l.slice(0, 220));
  const caught = !(r.stdout || '').includes('ALL TESTS PASSED');
  outLines.push(`${name}: ${caught ? 'caught' : 'NOT CAUGHT'}; failing: ${fails.length ? fails.join(' || ') : 'none'}${r.stderr ? ' (stderr: ' + r.stderr.slice(0, 200) + ')' : ''}`);
});
console.log(outLines.join('\n'));
