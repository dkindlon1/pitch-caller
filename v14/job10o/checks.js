// V1.4 job 10o (shape of v14/job10n/checks.js): pass rule 2.
//   node v14/job10o/checks.js   -> prints; writes nothing
// (1) tests 19 and 20: their text in app/engine_v14_test.js is the same as at START (2d181785);
// (2) app/engine.js sha256 at START and now (6ed771bb...);
// (3) app/engine_v14_bundle.json sha256 at START and now (c58e9454..., own hash 505f1228...): unchanged.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const X = require('./engines.js');
const ROOT = X.ROOT;
const gitBuf = (args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 });
const block = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b); if (i < 0 || j < 0 || j < i) throw new Error('block not found: ' + a); return t.slice(i, j); };
const now = fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_test.js'), 'utf8'), then = gitBuf(['show', `${X.START}:app/engine_v14_test.js`]).toString('utf8');
const B19 = ['// 19 ----', '// 20 ----'], B20 = ['// 20 ----', '// 21 ----'];
const ok19 = block(now, ...B19) === block(then, ...B19), ok20 = block(now, ...B20) === block(then, ...B20);
console.log(`test 19 text same as START: ${ok19} ${block(now, ...B19).length} chars`);
console.log(`test 20 text same as START: ${ok20} ${block(now, ...B20).length} chars`);
const ENGJS = '6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165';
const esha = X.fileSha(path.join(ROOT, 'app', 'engine.js'));
const eStart = X.sha(gitBuf(['show', `${X.START}:app/engine.js`]));
const okE = esha === ENGJS && eStart === ENGJS;
console.log(`app/engine.js sha256 now ${esha}, at START ${eStart}: ${okE ? 'unchanged' : 'CHANGED'}`);
const BUN = 'c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717';
const bsha = X.fileSha(X.PATHS.bundle());
const bStart = X.sha(gitBuf(['show', `${X.START}:app/engine_v14_bundle.json`]));
const okB = bsha === BUN && bStart === BUN;
console.log(`app/engine_v14_bundle.json sha256 now ${bsha}, at START ${bStart} (own hash ${JSON.parse(fs.readFileSync(X.PATHS.bundle(), 'utf8')).hash}): ${okB ? 'unchanged' : 'CHANGED'}`);
console.log(`commit ${gitBuf(['rev-parse', 'HEAD']).toString().trim()}`);
if (!(ok19 && ok20 && okE && okB)) process.exitCode = 1;
