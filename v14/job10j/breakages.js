// V1.4 job 10j (round 5): break the change on purpose four ways (prompt section 5) and show each breakage fails at least
// one test (as v14/job10k/breakages.js).
//   node v14/job10j/breakages.js --out <folder outside the repo>   -> prints one line per breakage
// For each breakage: this job's engine text with its edits is written to <out>/<name>/engine_v14.js; a copy of the test
// file whose ENGINE_PATH points there and whose test() runs only tests 42, 65 and 67-72 (the tests that read the brake or
// compare with an older engine) is written next to it and run with node. Nothing in the repo is changed. A breakage
// "fails a test" when that run does not end ALL TESTS PASSED; the unbroken engine must pass.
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
const LOG = "  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && SWING_RESULTS[e.result]) missLast[e.kind] = e.result === 'whiff'; });";
const POOL = '    c.missed = !!prep.pin.miss_last[a0.kind];';
const P4A = "  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && e.result === 'whiff') missed[HS_KIND[e.kind]] = true; });";
const P4B = '  var x4 = pin.missed[t] ? 1 : 0;';
const BREAK = {
  unbroken_baseline: [],
  // 1. the game log side keyed back to the HS kind, the pool side left by the app kind
  log_side_back_to_hs_kind: [[LOG, LOG.replace('missLast[e.kind]', 'missLast[HS_KIND[e.kind]]')]],
  // 2. the pool side keyed back to the HS kind, the game log side left by the app kind
  pool_side_back_to_hs_kind: [[POOL, '    c.missed = !!prep.pin.miss_last[HS_KIND[a0.kind]];']],
  // 3. SI split from its two-seam tag: a sinker tagged two-seam is its own pitch in the brake (both sides)
  si_split_from_two_seam: [
    [LOG, "  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && SWING_RESULTS[e.result]) { var tg = (s.pitcher.arsenal.filter(function (a) { return a.name === e.pitch; })[0] || {}).shape; missLast[e.kind === 'SI' && tg === 'two-seam' ? 'SI2' : e.kind] = e.result === 'whiff'; } });"],
    [POOL, "    c.missed = !!prep.pin.miss_last[a0.kind === 'SI' && a0.shape === 'two-seam' ? 'SI2' : a0.kind];"]],
  // 4. piece 4 keyed by the app kind (job 10g2's option (a2) piece 4 edit, v14/job10g2/options.js P4)
  piece4_by_app_kind: [
    [P4A, "  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && e.result === 'whiff') { missed[HS_KIND[e.kind]] = true; missed['@' + e.kind] = true; } });"],
    [P4B, "  var x4 = pin.missed['@' + a.kind] ? 1 : 0;"]],
};
const outLines = [];
let bad = false;
Object.keys(BREAK).forEach((name) => {
  let src = ENG;
  BREAK[name].forEach(([from, to]) => {
    if (src.split(from).length !== 2) throw new Error(name + ': the text to break is not found once: ' + from.slice(0, 60));
    src = src.replace(from, to);
  });
  if (name !== 'unbroken_baseline' && src === ENG) throw new Error(name + ': nothing changed');
  const dir = path.join(A.out, name);
  fs.mkdirSync(dir, { recursive: true });
  const ep = path.join(dir, 'engine_v14.js');
  fs.writeFileSync(ep, src);
  const t = TST.replace("const APP = __dirname;", `const APP = ${JSON.stringify(APP)};`)
    .replace("const ENGINE_PATH = path.join(APP, 'engine_v14.js');", `const ENGINE_PATH = ${JSON.stringify(ep)};`)
    .replace('function test(name, fn) {', 'function test(name, fn) {\n  if (!/^(42|65|67|68|69|70|71|72) /.test(name)) return;');
  if (t === TST) throw new Error('the test file copy was not changed');
  const tp = path.join(dir, 'engine_v14_test_brake.js');
  fs.writeFileSync(tp, t);
  const r = spawnSync(process.execPath, [tp], { encoding: 'utf8', maxBuffer: 1 << 28, cwd: path.join(APP, '..') });
  const lines = (r.stdout || '').split('\n');
  const ran = lines.filter((l) => /^(ok|FAIL) /.test(l)).length;
  const fails = lines.filter((l) => l.startsWith('FAIL')).map((l) => l.slice(0, 220));
  const caught = !(r.stdout || '').includes('ALL TESTS PASSED');
  if (name === 'unbroken_baseline' ? caught : !caught) bad = true;
  outLines.push(`${name}: ${caught ? 'caught' : 'NOT CAUGHT'} (${ran} tests run); failing: ${fails.length ? fails.join(' || ') : 'none'}${r.stderr ? ' (stderr: ' + r.stderr.slice(0, 200) + ')' : ''}`);
});
console.log(outLines.join('\n'));
if (bad) process.exitCode = 1;
