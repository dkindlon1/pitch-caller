// V1.4 job 10i: option A (the first build) beside option B (the fix), for Drew. Not judged by any pass rule.
//   node v14/job10i/park_optionA.js --old-engine <START's engine> --engine <job 10i's engine> --bundle <file>
//   -> v14/job10i/park_optionA.md
// (First written as park_optionB.js for the park, when the engine held option A; turned round after the fix.)
// Option B = job 10i's engine as fixed: a close call that starts nothing stays when it is better than the WORST starter.
// Option A = the same engine with one comparison turned round in memory: it stays only when it is better than the BEST
// starter (the first build, which failed pass rule 5).
// Option C (review 2's other reading, in memory only): when any close call that starts nothing is better than a starter,
// the setup does not narrow the draw at all (all close calls); otherwise the pool is the starters. Both are compared with START's engine on job 10d's B4 grid (b4grid.js's code), on 20,000 situations of the test
// file's own generator (rngFrom(20261218), as checks.js), and on the 42 read-through rows (compare.js's states).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const C = require('./common.js');
const A = C.argsOf(['old-engine', 'engine', 'bundle']);
const FROM_B = "    var lowSta = sta[0];\n    sta.forEach(function (c) { if (gap(c.j) > gap(lowSta.j)) lowSta = c; });";
const TO_A = "    var lowSta = sta[0];\n    sta.forEach(function (c) { if (gap(c.j) < gap(lowSta.j)) lowSta = c; });   // option A: the best starter";
const srcB = fs.readFileSync(A.engine, 'utf8');
if (srcB.split(FROM_B).length !== 2) throw new Error('the rule line is not found once');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10i-optA-'));
const fileA = path.join(tmp, 'engine_v14_optionA.js');
fs.writeFileSync(fileA, srcB.replace(FROM_B, TO_A));
const POOL_B = "    pool = close.filter(function (c) { return sta.indexOf(c) >= 0 || gap(c.j) < gap(lowSta.j); });";
const POOL_C = "    pool = close.some(function (c) { return sta.indexOf(c) < 0 && gap(c.j) < gap(lowSta.j); }) ? close : sta;   // option C";
if (srcB.split(POOL_B).length !== 2) throw new Error('the pool line is not found once');
const fileC = path.join(tmp, 'engine_v14_optionC.js');
fs.writeFileSync(fileC, srcB.replace(POOL_B, POOL_C));
const EN = { old: C.instrumented(A['old-engine'], A.bundle, 'on'), a: C.instrumented(fileA, A.bundle, 'on'), b: C.instrumented(A.engine, A.bundle, 'on'), c: C.instrumented(fileC, A.bundle, 'on') };
const copy = C.copy;
// ---- the grid: b4grid.js's code, read from its text (rngFrom ... callKey), so it is the same grid
const G = fs.readFileSync(path.join(__dirname, 'b4grid.js'), 'utf8');
const g0 = G.indexOf('function rngFrom(seed)'), g1 = G.indexOf('// ------------------------------------------------------------------ measuring one result');
const grid = new Function('copy', G.slice(g0, g1) + '\nreturn { rngFrom, COUNTS, ARSENALS, PER_CELL, situation, coach, isCU, isFS, callKey };')(copy);
const acc = () => ({ calls: 0, cu: 0, whole: 0, left: 0, left_fs: 0, changed: 0, kind_changed: 0 });
const R = { a: acc(), b: acc(), c: acc() };
const measure = (res) => {
  const d = res.draw, dec = res.why.game.decided, used = new Set(d.used || []);
  const better = (x, y) => (dec ? x.value < y.value : x.value > y.value);
  const own = new Set(d.pool_check);
  const pool = d.close.filter((c) => own.has(C.key(c)));
  const cu = d.close.find(grid.isCU), fs_ = d.close.find(grid.isFS);
  const whole = pool.length === 1 && grid.isCU(pool[0]) && fs_ && better(fs_, cu);
  let left = false, leftFs = false;
  if (grid.isCU(res.call)) {
    const me = d.close.find((c) => C.key(c) === C.key(res.call));
    const out = d.close.filter((c) => !own.has(C.key(c)) && !c.starts.some((n) => !used.has(n)) && better(c, me));
    left = out.length > 0; leftFs = out.some(grid.isFS);
  }
  return { cu: grid.isCU(res.call), whole, left, leftFs };
};
grid.ARSENALS.forEach(([an, ars], ai) => grid.COUNTS.forEach((count, ci) => {
  const r = grid.rngFrom(20261208 + ai * 12 + ci);
  for (let k = 0; k < grid.PER_CELL; k++) {
    const { s, seed } = grid.situation(r, count, ars);
    const o = EN.old.E.call_v14(copy(s), EN.old.B, seed, grid.coach());
    ['a', 'b', 'c'].forEach((v) => {
      const res = EN[v].E.call_v14(copy(s), EN[v].B, seed, grid.coach()), m = measure(res), x = R[v];
      x.calls++; if (m.cu) x.cu++; if (m.whole) x.whole++; if (m.left) x.left++; if (m.leftFs) x.left_fs++;
      if (grid.callKey(res.call) !== grid.callKey(o.call)) x.changed++;
      if (res.call.kind !== o.call.kind) x.kind_changed++;
    });
  }
}));
// ---- the test file's generator
const GEN = lib.GEN, CHASE = ['chase_up', 'chase_down', 'chase_away'];
const RG = { a: { calls: 0, changed: 0, kind_changed: 0 }, b: { calls: 0, changed: 0, kind_changed: 0 }, c: { calls: 0, changed: 0, kind_changed: 0 } };
const rg = GEN.rngFrom(20261218);
for (let i = 0; i < 20000; i++) {
  const { s, coach, seed } = GEN.randomSituation(rg);
  if (GEN.gameOver(s) || (coach.spot && CHASE.includes(coach.spot) && GEN.STRIKE_ONLY.has(lib.cnt(s)) && !(coach.pitch_around && !s.bases.first))) continue;
  const o = EN.old.E.call_v14(copy(s), EN.old.B, seed, copy(coach));
  ['a', 'b', 'c'].forEach((v) => {
    const res = EN[v].E.call_v14(copy(s), EN[v].B, seed, copy(coach));
    RG[v].calls++;
    if (res.call.pitch !== o.call.pitch || res.call.intent !== o.call.intent) RG[v].changed++;
    if (res.call.kind !== o.call.kind) RG[v].kind_changed++;
  });
}
// ---- the read-through rows
const { build, SEED } = require('../job10e/cases10e.js');
const LOG_ENGINE = '367c4b7299d1ed2a89ae125b0bedc1c0837265e1';
const git = (args) => execFileSync('git', args, { cwd: lib.ROOT, maxBuffer: 1 << 28 }).toString('utf8');
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
const rows = build(lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on'));
const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const rtLines = [];
rows.forEach((row) => {
  const c = {};
  ['old', 'a', 'b', 'c'].forEach((v) => { c[v] = EN[v].E.call_v14(copy(row.s), EN[v].B, SEED, copy(row.coach)).call; });
  const t = (x) => `${x.pitch} ${INT[x.intent]}`;
  if (t(c.a) !== t(c.old) || t(c.b) !== t(c.old) || t(c.c) !== t(c.old)) rtLines.push(`| ${row.n} | ${t(c.old)} | ${t(c.a)} | ${t(c.b)} | ${t(c.c)} |`);
});
const pc = (n, d) => (100 * n / d).toFixed(2) + '%';
const md = `# V1.4 job 10i: option A (first build), option B (the fix) and option C (review 2's other reading)

Not judged by any pass rule. ${lib.headerLine(lib.runHeader({ engine: A.engine, bundle: A.bundle }))}

- **Option A** (the first build, in memory only here): a close call that starts no open setup stays in the draw only when
  it is better than the **best** close call that starts one.
- **Option B** (job 10i's engine as fixed): it stays when it is better than the **worst** close call that starts one; it
  leaves only when every such call is at least as good (a tie goes to the setup).
- **Option C** (review 2's other reading, in memory only): when any close call that starts nothing is better than a close
  call that starts one, the setup does not narrow the draw (all close calls are mixed); otherwise the draw is the setup calls.

## Job 10d's B4 grid (${R.a.calls.toLocaleString('en-US')} situations, same as b4grid.js)

| | Option A | Option B | Option C |
|---|---|---|---|
| Fastball chase-up calls (CU; today ${'1,090'}) | ${R.a.cu} | ${R.b.cu} | ${R.c.cu} |
| WHOLE (chase-up the whole pool, better Fastball strike left out; today 1,005) | ${R.a.whole} | ${R.b.whole} | ${R.c.whole} |
| LEFT (chase-up called, a better close call that starts nothing left out) | ${R.a.left} | ${R.b.left} | ${R.c.left} |
| of them, the call left out is the Fastball strike | ${R.a.left_fs} | ${R.b.left_fs} | ${R.c.left_fs} |
| Calls changed from today (pitch, intent or spot) | ${R.a.changed} (${pc(R.a.changed, R.a.calls)}) | ${R.b.changed} (${pc(R.b.changed, R.b.calls)}) | ${R.c.changed} (${pc(R.c.changed, R.c.calls)}) |
| Pitch kind changed from today | ${R.a.kind_changed} | ${R.b.kind_changed} | ${R.c.kind_changed} |

## The test file's generator (rngFrom(20261218), ${RG.a.calls.toLocaleString('en-US')} calls)

| | Option A | Option B | Option C |
|---|---|---|---|
| Pitch or intent changed from today | ${RG.a.changed} (${pc(RG.a.changed, RG.a.calls)}) | ${RG.b.changed} (${pc(RG.b.changed, RG.b.calls)}) | ${RG.c.changed} (${pc(RG.c.changed, RG.c.calls)}) |
| Pitch kind changed from today | ${RG.a.kind_changed} | ${RG.b.kind_changed} | ${RG.c.kind_changed} |

## Read-through rows whose call differs from today under either option (seed ${SEED})

| Row | Today | Option A | Option B | Option C |
|---|---|---|---|---|
${rtLines.join('\n')}
`;
fs.writeFileSync(path.join(__dirname, 'park_optionA.md'), md);
console.log(`grid A: CU ${R.a.cu} WHOLE ${R.a.whole} LEFT ${R.a.left} (FS ${R.a.left_fs}) changed ${R.a.changed}; B: CU ${R.b.cu} WHOLE ${R.b.whole} LEFT ${R.b.left} (FS ${R.b.left_fs}) changed ${R.b.changed}; C: CU ${R.c.cu} WHOLE ${R.c.whole} LEFT ${R.c.left} (FS ${R.c.left_fs}) changed ${R.c.changed}`);
console.log(`generator A changed ${RG.a.changed}/${RG.a.calls}, B ${RG.b.changed}/${RG.b.calls}, C ${RG.c.changed}/${RG.c.calls}`);
console.log('read-through rows: ' + rtLines.join(' '));
console.log('-> v14/job10i/park_optionA.md');
