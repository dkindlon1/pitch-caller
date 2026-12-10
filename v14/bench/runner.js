// V1.4 job BENCH, pass rule 5: the page's own runner works. Runs the page's engine script and runner script in one Node
// vm context with a minimal stand-in for document (getElementById for 'out' and 'bundle'), performance (Node's) and
// navigator; counts the calls to call_v14. No browser.
//   node v14/bench/runner.js  -> prints the page's output; writes v14/bench/runner.txt
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { performance } = require('perf_hooks');
const L = require('./lib.js');

const html = fs.readFileSync(L.PATHS.page, 'utf8');
const p = L.pageParts(html);
const els = { out: { textContent: '' }, bundle: { textContent: p.bundle } };
const ctx = vm.createContext({
  document: { getElementById: (id) => { if (!els[id]) throw new Error('no element ' + id); return els[id]; } },
  performance: { now: () => performance.now() },
  navigator: { userAgent: `Node ${process.version} (vm stand-in, ${process.platform})` },
  Math, JSON,
});
let err = null, calls = 0;
try {
  vm.runInContext('\n' + p.engine + '\n', ctx, { filename: 'engine_v14_bench.html#engine' });
  const real = ctx.EngineV14.call_v14;
  ctx.EngineV14.call_v14 = function () { calls++; return real.apply(this, arguments); };
  vm.runInContext(p.runner, ctx, { filename: 'engine_v14_bench.html#runner' });
} catch (e) { err = e; }
const out = els.out.textContent;
const has = {
  bundle_line: /^bundle [0-9a-f]{12}\.\.\. loaded and hash checked in \d+ ms$/m.test(out),
  calls_200: /^200 calls \(6 pitches, 120-pitch log\):$/m.test(out),
  median: /^ {2}median {2}[\d.]+ ms$/m.test(out),
  slowest: /^ {2}slowest [\d.]+ ms$/m.test(out),
  bar: /^ {2}bar: under 2000 ms per call -> (PASS|FAIL)$/m.test(out),
};
const pass = !err && calls === 200 && Object.values(has).every(Boolean);
const lines = [`page sha256 ${L.sha(html)}; commit ${L.runInfo().commit}`, '--- the page\'s output ---', out.trimEnd(), '---',
  `error: ${err ? err.stack : 'none'}`, `call_v14 called ${calls} times`, `lines found: ${JSON.stringify(has)}`, `pass rule 5: ${pass ? 'ok' : 'FAIL'}`];
console.log(lines.join('\n'));
fs.writeFileSync(path.join(__dirname, 'runner.txt'), lines.join('\n') + '\n');
if (!pass) process.exitCode = 1;
