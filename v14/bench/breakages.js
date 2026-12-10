// V1.4 job BENCH, pass rule 8: the strengthened test 13 fails on a stale page and passes on the rebuilt one.
//   node v14/bench/breakages.js --out <folder outside the repo>  -> prints one line per case; writes v14/bench/breakages.txt
// For each case a page is written to <out>/<case>/engine_v14_bench.html, with a copy of the test file whose BENCH_PATH
// points there and whose test() runs only test 13; it is run with node. Nothing in the repo is changed.
//   old_page                 START's page (job 10f's build, job 10g's engine)            -> must fail
//   engine_char_changed      the rebuilt page with one character of its engine changed
//                            ('V1.4' -> 'V1.5' in the engine's first line, far above its last 30 lines) -> must fail
//   rebuilt_page_unchanged   the rebuilt page as it is                                    -> must pass
// Shown, not judged: START's test file (old test 13: the engine's last 30 lines and the bundle hash) on the same pages.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const L = require('./lib.js');
const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) A[argv[i].slice(2)] = argv[i + 1];
if (!A.out) throw new Error('--out is required');
if (path.resolve(A.out).toLowerCase().startsWith(path.resolve(L.ROOT).toLowerCase())) throw new Error('--out must be outside the repo');
const APP = path.join(L.ROOT, 'app');
const NEWPAGE = fs.readFileSync(L.PATHS.page, 'utf8');
const OLDPAGE = L.git(['show', `${L.START}:app/engine_v14_bench.html`]);
const FROM = '// V1.4 pitch-calling engine (', TO = '// V1.5 pitch-calling engine (';
if (NEWPAGE.split(FROM).length !== 2) throw new Error('the character to change is not found once');
const CASES = {
  old_page: [OLDPAGE, true],
  engine_char_changed: [NEWPAGE.replace(FROM, TO), true],
  rebuilt_page_unchanged: [NEWPAGE, false],
};
const TNOW = fs.readFileSync(path.join(APP, 'engine_v14_test.js'), 'utf8');
const TOLD = L.git(['show', `${L.START}:app/engine_v14_test.js`]);
function runTest13(T, page, dir, tag) {
  const t = T.replace('const APP = __dirname;', `const APP = ${JSON.stringify(APP)};`)
    .replace("const BENCH_PATH = path.join(APP, 'engine_v14_bench.html');", `const BENCH_PATH = ${JSON.stringify(page)};`)
    .replace('function test(name, fn) {', 'function test(name, fn) {\n  if (!/^13 /.test(name)) return;');
  if (t.split(JSON.stringify(page)).length !== 2 || !t.includes("if (!/^13 /.test(name)) return;")) throw new Error('the test file copy was not changed');
  const tp = path.join(dir, `engine_v14_test_13_${tag}.js`);
  fs.writeFileSync(tp, t);
  const r = spawnSync(process.execPath, [tp], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const lines = (r.stdout || '').split('\n');
  return { ran: lines.filter((l) => /^(ok|FAIL) /.test(l)).length, failed: !(r.stdout || '').includes('ALL TESTS PASSED'),
    line: lines.filter((l) => /^(ok +|FAIL )13 /.test(l)).join(' ').slice(0, 300), stderr: (r.stderr || '').slice(0, 200) };
}
const out = [];
let bad = false;
Object.entries(CASES).forEach(([name, [page, mustFail]]) => {
  const dir = path.join(A.out, name);
  fs.mkdirSync(dir, { recursive: true });
  const pp = path.join(dir, 'engine_v14_bench.html');
  fs.writeFileSync(pp, page);
  const n = runTest13(TNOW, pp, dir, 'new'), o = runTest13(TOLD, pp, dir, 'start');
  if (n.ran !== 1 || n.failed !== mustFail) bad = true;
  out.push(`${name} (page sha256 ${L.sha(page).slice(0, 12)}): new test 13 ${n.failed ? 'FAILS' : 'passes'} (must ${mustFail ? 'fail' : 'pass'}; ${n.ran} test run): ${n.line}${n.stderr ? ' (stderr: ' + n.stderr + ')' : ''}`);
  out.push(`  shown, not judged: START's test 13 ${o.failed ? 'fails' : 'passes'}: ${o.line}`);
});
out.push(`pass rule 8: ${bad ? 'FAIL' : 'ok'}; commit ${L.runInfo().commit}`);
console.log(out.join('\n'));
fs.writeFileSync(path.join(__dirname, 'breakages.txt'), out.join('\n') + '\n');
if (bad) process.exitCode = 1;
