// V1.4 job 10j (round 5): pass rules 1, 3, 4 and the 20,000-situation part of rules 7, 9 and 13 (v14/job10j/PASS_RULES.md).
//   node v14/job10j/checks.js   -> prints; nothing is written
// (1) step 1: the engine's kinds (HS_KIND at app/engine_v14.js:23) and the app's KINDS (app/index.src.html:79) hold FB, SI
//     and FC as separate keys; the engine checks the arsenal, game log and history kinds against HS_KIND; the app's game
//     log keeps each pitch's kind (kind: called.kind); two-seam is a shape tag of SI (SHAPE_OPTS).
// (3) tests 19 and 20: their text is the same as at START. (4) the bundle and app/engine.js are byte-identical to START.
// (7, 9, 13) test 71's stream (the test file's randomSituation, rngFrom(20261210), 20,000 draws, its skips), each called
//     with its own seed and coach choices by START and NEW: lib.poolOf equals each engine's own pool (pool_check); NEW's
//     group 2 equals the app-kind brake recomputed; every changed call (pitch, intent or spot) has group-2 members that
//     differ, and meets ruling 1's condition (X.twoFast).
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const X = require('./engines.js');
const ROOT = X.ROOT;
const git = (args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
const bad = [];
// (1)
const eng = fs.readFileSync(path.join(ROOT, 'app', 'engine_v14.js'), 'utf8').split('\n');
const app = fs.readFileSync(path.join(ROOT, 'app', 'index.src.html'), 'utf8').split('\n');
const lineOf = (lines, re) => { const i = lines.findIndex((l) => re.test(l)); return i < 0 ? null : i + 1; };
const hk = lineOf(eng, /^var HS_KIND = \{ FB: 'Fastball', SI: 'Fastball', FC: 'Fastball', SL: 'Slider', CB: 'Curveball', CH: 'Change-Up' \};/);
const ck1 = lineOf(eng, /HS_KIND\.hasOwnProperty\(a\.kind\)/), ck2 = lineOf(eng, /HS_KIND\.hasOwnProperty\(e\.kind\)/), ck3 = lineOf(eng, /HS_KIND\.hasOwnProperty\(p\.kind\)/);
const ak = lineOf(app, /^const KINDS = \{ FB: "Fastball", SI: "Sinker", FC: "Cutter", SL: "Slider", CB: "Curveball", CH: "Changeup" \};/);
const tw = lineOf(app, /SI: \["run", "drop", "two-seam", ""\]/);
const lk = app.map((l, i) => (l.includes('kind: called.kind') ? i + 1 : null)).filter((x) => x);
const step1 = !!(hk && ck1 && ck2 && ck3 && ak && tw && lk.length >= 2);
console.log(`(1) step 1: engine HS_KIND :${hk}, checked at :${ck1} (arsenal), :${ck2} (game log), :${ck3} (history); app KINDS :${ak}; two-seam a shape tag of SI :${tw}; game log keeps kind at :${lk.join(', :')} -> ${step1 ? 'holds' : 'FAILS'}`);
if (!step1) bad.push('step 1');
// (3)
const block = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b); if (i < 0 || j < 0 || j < i) throw new Error('block not found: ' + a); return t.slice(i, j); };
const now = fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_test.js'), 'utf8'), then = git(['show', `${X.START}:app/engine_v14_test.js`]);
const B19 = ['// 19 ----', '// 20 ----'], B20 = ['// 20 ----', '// 21 ----'];
const ok19 = block(now, ...B19) === block(then, ...B19), ok20 = block(now, ...B20) === block(then, ...B20);
console.log(`(3) test 19 text same as START: ${ok19} (${block(now, ...B19).length} chars); test 20: ${ok20} (${block(now, ...B20).length} chars)`);
if (!ok19 || !ok20) bad.push('tests 19/20 text');
// (4)
const BUNDLE = '7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3', OWN = '74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266';
const ENGJS = '6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165';
const bsha = X.fileSha(X.PATHS.bundle()), own = JSON.parse(fs.readFileSync(X.PATHS.bundle(), 'utf8')).hash;
const esha = X.fileSha(path.join(ROOT, 'app', 'engine.js'));
const bStart = X.sha(execFileSync('git', ['show', `${X.START}:app/engine_v14_bundle.json`], { cwd: ROOT, maxBuffer: 1 << 28 }));
const eStart = X.sha(execFileSync('git', ['show', `${X.START}:app/engine.js`], { cwd: ROOT, maxBuffer: 1 << 28 }));
const sStart = X.sha(execFileSync('git', ['show', `${X.START}:app/engine_v14.js`], { cwd: ROOT, maxBuffer: 1 << 28 }));
const okB = bsha === BUNDLE && bStart === BUNDLE && own === OWN, okE = esha === ENGJS && eStart === ENGJS, okS = X.fileSha(X.PATHS.START()) === sStart;
console.log(`(4) bundle sha256 now ${bsha}, at START ${bStart}, own hash ${own}: ${okB ? 'unchanged' : 'CHANGED'}; app/engine.js now ${esha}, at START ${eStart}: ${okE ? 'unchanged' : 'CHANGED'}`);
console.log(`    saved START engine (${X.PATHS.START()}) sha256 ${X.fileSha(X.PATHS.START())} equals git show START: ${okS}`);
if (!okB || !okE || !okS) bad.push('hashes');
// (7, 9, 13)
const EN = X.load(['START', 'NEW']);
const G = lib.GEN;
const r = G.rngFrom(20261210);
const n = { calls: 0, changed: 0, pool_bad: 0, brake_bad: 0, changed_same_flags: 0, result_differs_same_flags: 0, changed_not_two_fast: 0, group2_START: 0, group2_NEW: 0 };
const firstBad = [];
for (let i = 0; i < 20000; i++) {
  const { s, coach, seed } = G.randomSituation(r);
  if (G.gameOver(s)) continue;
  const c = lib.cnt(s);
  if (coach.spot && G.CHASE.includes(coach.spot) && G.STRIKE_ONLY.has(c) && !(coach.pitch_around && !s.bases.first)) continue;
  n.calls++;
  const R = { START: EN.START.E.call_v14(X.copy(s), EN.START.B, seed, X.copy(coach)), NEW: EN.NEW.E.call_v14(X.copy(s), EN.NEW.B, seed, X.copy(coach)) };
  ['START', 'NEW'].forEach((k) => {
    if (JSON.stringify(lib.poolOf(R[k].draw, EN[k].B, R[k].why.game.decided).map((x) => x.pitch + '|' + x.intent)) !== JSON.stringify(R[k].draw.pool_check)) { n.pool_bad++; firstBad.push(`case ${i} ${k} pool`); }
  });
  const br = X.brakeApp(s);
  if (R.NEW.draw.close.some((x) => x.missed !== br(x.pitch))) { n.brake_bad++; firstBad.push(`case ${i} brake`); }
  if (R.START.draw.among === 'missed') n.group2_START++;
  if (R.NEW.draw.among === 'missed') n.group2_NEW++;
  const flagsDiffer = X.flagsOf(R.NEW) !== X.flagsOf(R.START);
  if (!flagsDiffer && X.strip(R.NEW) !== X.strip(R.START)) { n.result_differs_same_flags++; firstBad.push(`case ${i} result differs, same group 2`); }
  if (X.ck(R.NEW.call) !== X.ck(R.START.call)) {
    n.changed++;
    if (!flagsDiffer) { n.changed_same_flags++; firstBad.push(`case ${i} changed, same group 2`); }
    if (!X.twoFast(s)) { n.changed_not_two_fast++; firstBad.push(`case ${i} changed without two fastball kinds or pitches`); }
  }
}
const ok7 = n.pool_bad === 0 && n.brake_bad === 0 && n.changed_same_flags === 0 && n.result_differs_same_flags === 0 && n.changed_not_two_fast === 0;
console.log(`(7, 9, 13) test 71's stream: ${JSON.stringify(n)} -> ${ok7 ? 'ok' : 'FAIL ' + firstBad.slice(0, 10).join('; ')}`);
if (!ok7) bad.push('20,000 stream');
console.log(`engines: START ${EN.START.E.CODE_VERSION} ${X.fileSha(X.PATHS.START())}; NEW ${EN.NEW.E.CODE_VERSION} ${X.fileSha(X.PATHS.NEW())}; commit ${git(['rev-parse', 'HEAD']).trim()}`);
console.log(bad.length ? 'FAILED: ' + bad.join(', ') : 'all checks ok');
if (bad.length) process.exitCode = 1;
