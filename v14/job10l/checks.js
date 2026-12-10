// V1.4 job 10l (copied from v14/job10k/checks.js): pass rules 2 and 3 (tests 19 and 20 unchanged since START; bundle and app/engine.js unchanged).
//   node v14/job10l/checks.js   -> prints; nothing is written
'use strict';
const path = require('path');
const { execFileSync } = require('child_process');
const X = require('./engines.js');
const ROOT = X.ROOT;
const git = (args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
const block = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b); if (i < 0 || j < 0 || j < i) throw new Error('block not found: ' + a); return t.slice(i, j); };
const now = require('fs').readFileSync(path.join(ROOT, 'app', 'engine_v14_test.js'), 'utf8'), then = git(['show', `${X.START}:app/engine_v14_test.js`]);
const B19 = ['// 19 ----', '// 20 ----'], B20 = ['// 20 ----', '// 21 ----'];
const ok19 = block(now, ...B19) === block(then, ...B19), ok20 = block(now, ...B20) === block(then, ...B20);
console.log(`test 19 text same as START: ${ok19} ${block(now, ...B19).length} chars`);
console.log(`test 20 text same as START: ${ok20} ${block(now, ...B20).length} chars`);
const BUNDLE = '7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3', OWN = '74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266';
const ENGJS = '6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165';
const bsha = X.fileSha(X.PATHS.bundle()), own = JSON.parse(require('fs').readFileSync(X.PATHS.bundle(), 'utf8')).hash;
const esha = X.fileSha(path.join(ROOT, 'app', 'engine.js'));
const bStart = X.sha(execFileSync('git', ['show', `${X.START}:app/engine_v14_bundle.json`], { cwd: ROOT, maxBuffer: 1 << 28 }));
const eStart = X.sha(execFileSync('git', ['show', `${X.START}:app/engine.js`], { cwd: ROOT, maxBuffer: 1 << 28 }));
const okB = bsha === BUNDLE && bStart === BUNDLE && own === OWN, okE = esha === ENGJS && eStart === ENGJS;
console.log(`bundle sha256 now ${bsha}, at START ${bStart}, own hash ${own}: ${okB ? 'unchanged' : 'CHANGED'}`);
console.log(`app/engine.js sha256 now ${esha}, at START ${eStart}: ${okE ? 'unchanged' : 'CHANGED'}`);
console.log(`commit ${git(['rev-parse', 'HEAD']).trim()}`);
if (!(ok19 && ok20 && okB && okE)) process.exitCode = 1;
