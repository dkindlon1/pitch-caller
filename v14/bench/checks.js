// V1.4 job BENCH, pass rule 7 (part): tests 19 and 20 unchanged since START; app/engine_v14.js, the bundle and app/engine.js
// the same bytes as at START. (As v14/job10l/checks.js.)
//   node v14/bench/checks.js  -> prints; nothing is written
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const L = require('./lib.js');
const block = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b); if (i < 0 || j < 0 || j < i) throw new Error('block not found: ' + a); return t.slice(i, j); };
const now = fs.readFileSync(path.join(L.ROOT, 'app', 'engine_v14_test.js'), 'utf8'), then = L.git(['show', `${L.START}:app/engine_v14_test.js`]);
const B19 = ['// 19 ----', '// 20 ----'], B20 = ['// 20 ----', '// 21 ----'];
const ok19 = block(now, ...B19) === block(then, ...B19), ok20 = block(now, ...B20) === block(then, ...B20);
console.log(`test 19 text same as START: ${ok19} (${block(now, ...B19).length} chars)`);
console.log(`test 20 text same as START: ${ok20} (${block(now, ...B20).length} chars)`);
let ok = ok19 && ok20;
['app/engine_v14.js', 'app/engine_v14_bundle.json', 'app/engine.js'].forEach((f) => {
  const a = L.sha(fs.readFileSync(path.join(L.ROOT, f))), b = L.sha(execFileSync('git', ['show', `${L.START}:${f}`], { cwd: L.ROOT, maxBuffer: 1 << 28 }));
  console.log(`${f} sha256 now ${a}, at START ${b}: ${a === b ? 'unchanged' : 'CHANGED'}`);
  if (a !== b) ok = false;
});
console.log(`commit ${L.runInfo().commit}`);
console.log(`checks: ${ok ? 'ok' : 'FAIL'}`);
if (!ok) process.exitCode = 1;
