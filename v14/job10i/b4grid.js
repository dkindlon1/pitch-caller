// V1.4 job 10i, measurement 4: B4 on job 10d's grid, START's engine (today) against job 10i's (same bundle).
//   node v14/job10i/b4grid.js --old-engine <file> --engine <file> --bundle <file>
//   -> v14/job10i/b4grid.md and v14/job10i/b4grid.json   (nothing else is written)
// The grid is v14/job10e2/b4grid.js's (job 10d's, v14/job10d/chaseup.js part A): 12 counts x 4 arsenals, 720 situations per
// cell, seed 20261208 + cell number, no coach choices, an at-bat log of plain fastballs. The grid code below is copied from
// v14/job10e2/b4grid.js (rngFrom, ri, pickOne, COUNTS, ARSENALS, PER_CELL, logFor, situation, isCU, isFS, measure's WHOLE).
// Each situation and seed go to both engines, each on its own copy. The engines are loaded with one read-only line that
// reports the pool they drew from (v14/job10i/common.js instrumented); that pool is the one judged.
// Columns: CU = Fastball chase-up calls; WHOLE = the chase-up is the whole pool while a better Fastball strike is close and
// left out (job 10d's definition); LEFT = a Fastball chase-up is called while a close call that starts no open setup and is
// better than the chase-up is outside the pool (pass rule: 0 on the new engine); FS = Fastball strike calls; Changed =
// pitch, intent or spot differs from today's call.
// Check: today's CU and WHOLE in every cell equal the "(a) filter on" side of v14/job10e2/b4grid.json when that file was made
// on the same engine and bundle (otherwise reported as not comparable).
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('../job10e/lib.js');
const C = require('./common.js');

const A = C.argsOf(['old-engine', 'engine', 'bundle']);
const VERS = ['old', 'new'];
const VNAME = { old: 'today (START)', new: 'job 10i' };
const EN = { old: C.instrumented(A['old-engine'], A.bundle, 'on'), new: C.instrumented(A.engine, A.bundle, 'on') };
const copy = C.copy;

// ------------------------------------------------------------------ copied from v14/job10e2/b4grid.js (job 10d's grid)
function rngFrom(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pickOne = (r, a) => a[Math.floor(r() * a.length)];
const COUNTS = [];
for (let b = 0; b <= 3; b++) for (let s = 0; s <= 2; s++) COUNTS.push(`${b}-${s}`);
const P = (name, kind) => ({ name, kind, shape: null, velo: null, strike_grade: null, confidence_grade: null });
const ARSENALS = [
  ['FB+SL', [P('Fastball', 'FB'), P('Slider', 'SL')]],
  ['FB+CB', [P('Fastball', 'FB'), P('Curveball', 'CB')]],
  ['FB+CH', [P('Fastball', 'FB'), P('Changeup', 'CH')]],
  ['FB+SL+CH', [P('Fastball', 'FB'), P('Slider', 'SL'), P('Changeup', 'CH')]],
];
const PER_CELL = 720;
function logFor(balls, strikes, inning) {
  const out = [];
  let b = balls, s = strikes, next = 'called';
  while (b + s > 0) {
    let res = next;
    if (res === 'called' && s === 0) res = 'ball';
    if (res === 'ball' && b === 0) res = 'called';
    if (res === 'called') s--; else b--;
    out.push({ pitcher_id: 'p1', hitter_id: 'h1', pitch: 'Fastball', kind: 'FB', result: res, source: 'engine', shaken_off: [], inning });
    next = res === 'called' ? 'ball' : 'called';
  }
  return out;
}
function situation(r, count, arsenal) {
  const [balls, strikes] = count.split('-').map(Number);
  const inning = ri(r, 1, 6);
  const s = {
    count: { balls, strikes }, outs: ri(r, 0, 2), bases: { first: r() < 0.5, second: r() < 0.5, third: r() < 0.5 },
    inning, we_are_home: r() < 0.5, score_diff: ri(r, -3, 3),
    hitter: { id: 'h1', hand: pickOne(r, ['L', 'R']), lineup_slot: null, opp_grades: { contact: null, power: null, eye: null }, history: null,
      taps: { late_fastball: false, out_front_offspeed: false, crowds_plate: false } },
    on_deck: null,
    pitcher: { id: 'p1', hand: 'R', history: null, arsenal: copy(arsenal) },
    game_log: logFor(balls, strikes, inning), shaken_off_now: [],
  };
  return { s, seed: Math.floor(r() * 4294967296) };
}
const coach = () => ({ pitch_around: false, off_today: [], spot: null });
const isCU = (c) => c.pitch === 'Fastball' && c.intent === 'chase_up';
const isFS = (c) => c.pitch === 'Fastball' && c.intent === 'strike';
const callKey = (c) => `${c.pitch}|${c.intent}|${c.spot}`;

// ------------------------------------------------------------------ measuring one result
const poolRule = { old: (r) => lib.poolOf18(r.draw, EN.old.B), new: (r) => lib.poolOf(r.draw, EN.new.B, r.why.game.decided) };
let poolChecks = 0, poolBad = 0;
function measure(v, res) {
  const d = res.draw, decided = res.why.game.decided;
  const better = (x, y) => (decided ? x.value < y.value : x.value > y.value);
  const own = new Set(d.pool_check);
  poolChecks++;
  if (JSON.stringify(poolRule[v](res).map(C.key)) !== JSON.stringify(d.pool_check)) poolBad++;
  const pool = d.close.filter((c) => own.has(C.key(c)));
  const cu = d.close.find(isCU), fs_ = d.close.find(isFS);
  const whole = pool.length === 1 && isCU(pool[0]) && fs_ && better(fs_, cu);
  let left = false, leftG3 = false;
  if (isCU(res.call)) {
    const used = new Set(d.used || []);
    const own2 = d.close.find((c) => C.key(c) === C.key(res.call));
    left = d.close.some((c) => !own.has(C.key(c)) && !c.starts.some((n) => !used.has(n)) && better(c, own2));
    leftG3 = left && d.among === 'starts';
  }
  return { picked: isCU(res.call), whole, left, leftG3, decided, g3: d.among === 'starts',
    keeps: d.among === 'starts' && pool.some((c) => !c.starts.some((n) => !(d.used || []).includes(n))) };
}

const NO_START = ['2-0', '2-1', '3-0', '3-1'];
const newAcc = () => ({ cu: 0, whole: 0, left: 0, left_g3: 0, fs: 0, changed: 0, g3: 0, keeps: 0, hard_bad: 0 });
const F = ['cu', 'whole', 'left', 'left_g3', 'fs', 'changed', 'g3', 'keeps', 'hard_bad'];
const GRID = {};
ARSENALS.forEach(([an, ars], ai) => {
  GRID[an] = { cells: {}, total12: {}, total8: {} };
  VERS.forEach((v) => { GRID[an].total12[v] = newAcc(); GRID[an].total8[v] = newAcc(); });
  COUNTS.forEach((count, ci) => {
    const r = rngFrom(20261208 + ai * 12 + ci);
    const acc = {};
    VERS.forEach((v) => { acc[v] = newAcc(); });
    for (let k = 0; k < PER_CELL; k++) {
      const { s, seed } = situation(r, count, ars);
      const keyA = {};
      VERS.forEach((v) => {
        const en = EN[v];
        const res = en.E.call_v14(copy(s), en.B, seed, coach());
        const m = measure(v, res);
        const x = acc[v];
        if (m.picked) x.cu++;
        if (m.whole) x.whole++;
        if (m.left) x.left++;
        if (m.leftG3) x.left_g3++;
        if (isFS(res.call)) x.fs++;
        if (m.g3) x.g3++;
        if (m.keeps) x.keeps++;
        if (['2-0', '3-0', '3-1'].includes(count) && (res.call.intent !== 'strike' || res.call.spot !== null)) x.hard_bad++;
        keyA[v] = callKey(res.call);
        if (v !== 'old' && keyA[v] !== keyA.old) x.changed++;
      });
    }
    GRID[an].cells[count] = acc;
    VERS.forEach((v) => F.forEach((f) => {
      GRID[an].total12[v][f] += acc[v][f];
      if (!NO_START.includes(count)) GRID[an].total8[v][f] += acc[v][f];
    }));
  });
});
const ALL = {};
VERS.forEach((v) => { ALL[v] = newAcc(); ARSENALS.forEach(([an]) => F.forEach((f) => { ALL[v][f] += GRID[an].total12[v][f]; })); });

// ------------------------------------------------------------------ check against job 10e2's grid file
const REF = JSON.parse(fs.readFileSync(path.join(lib.ROOT, 'v14', 'job10e2', 'b4grid.json'), 'utf8'));
let refTxt;
if (REF.bundle_hash === EN.old.B.hash && REF.code_version === EN.old.E.CODE_VERSION) {
  let agree = 0;
  ARSENALS.forEach(([an]) => COUNTS.forEach((count) => { const a = REF.grid[an].cells[count].on, b = GRID[an].cells[count].old; if (a.cu === b.cu && a.whole === b.whole) agree++; }));
  refTxt = `${agree === 48 ? 'ok' : 'FAIL'} today's CU and WHOLE equal v14/job10e2/b4grid.json's (a) in ${agree} of 48 cells`;
} else refTxt = `not comparable: v14/job10e2/b4grid.json was made with ${REF.code_version} on bundle ${String(REF.bundle_hash).slice(0, 12)}, today is ${EN.old.E.CODE_VERSION} on ${EN.old.B.hash.slice(0, 12)}`;
const poolTxt = `${poolBad === 0 ? 'ok' : 'FAIL'} the pool rules (lib.poolOf18 for today, lib.poolOf for job 10i) equal the engines' own pools on ${poolChecks.toLocaleString('en-US')} calls (${poolBad} differ)`;
const leftOk = ALL.new.left === 0;
const hardOk = ALL.old.hard_bad === 0 && ALL.new.hard_bad === 0;

// ------------------------------------------------------------------ writing
const cellTxt = (x, v) => `${x.cu} | ${x.whole} | ${x.left} | ${x.fs} | ${x.g3} | ${x.keeps} | ${v === 'old' ? '—' : x.changed}`;
const HEAD = '| Count | Engine | CU | WHOLE | LEFT | FS | Group 3 | Group 3 keeps a better non-starter | Changed from today |\n|---|---|---|---|---|---|---|---|---|';
let md = `# V1.4 job 10i: B4 on job 10d's grid, today against job 10i

${lib.headerLine(lib.runHeader({ engine: A.engine, bundle: A.bundle }))}

Today = START's engine \`${C.fileSha(A['old-engine']).slice(0, 12)}…\` (${EN.old.E.CODE_VERSION}); job 10i = \`${C.fileSha(A.engine).slice(0, 12)}…\` (${EN.new.E.CODE_VERSION}); bundle \`${EN.new.B.hash.slice(0, 12)}…\`.
Job 10d's grid (\`v14/job10e2/b4grid.js\`): 12 counts x 4 arsenals, ${PER_CELL} situations per cell, seed 20261208 + cell number.

**CU** = Fastball chase-up calls; **WHOLE** = the chase-up is the whole pool while a better Fastball strike is close and left
out; **LEFT** = a Fastball chase-up is called while a close call that starts no open setup and is better than the chase-up is
outside the pool; **FS** = Fastball strike calls; **Changed** = pitch, intent or spot differs from today's call.

Checks: ${poolTxt}. ${refTxt}. LEFT on job 10i over all ${(48 * PER_CELL).toLocaleString('en-US')} situations: ${ALL.new.left} (${leftOk ? 'ok' : 'FAIL'}; of them in group 3: ${ALL.new.left_g3}). Hard rules at 2-0, 3-0, 3-1 (intent strike, no spot): ${hardOk ? 'ok' : 'FAIL'}.

## All 48 cells, both engines

| | CU | WHOLE | LEFT | FS | Group 3 | Keeps | Changed |
|---|---|---|---|---|---|---|---|
${VERS.map((v) => `| **all cells, ${VNAME[v]}** | ${cellTxt(ALL[v], v)} |`).join('\n')}

`;
ARSENALS.forEach(([an]) => {
  const G = GRID[an];
  md += `## ${an}\n\n${HEAD}\n`;
  COUNTS.forEach((count) => VERS.forEach((v) => { md += `| ${count} | ${VNAME[v]} | ${cellTxt(G.cells[count][v], v)} |\n`; }));
  VERS.forEach((v) => { md += `| **8 counts where setups can start** | ${VNAME[v]} | ${cellTxt(G.total8[v], v)} |\n`; });
  VERS.forEach((v) => { md += `| **all 12 counts** | ${VNAME[v]} | ${cellTxt(G.total12[v], v)} |\n`; });
  md += '\n';
});
fs.writeFileSync(path.join(__dirname, 'b4grid.md'), md);
fs.writeFileSync(path.join(__dirname, 'b4grid.json'), JSON.stringify({ old_engine: { sha256: C.fileSha(A['old-engine']), code_version: EN.old.E.CODE_VERSION },
  new_engine: { sha256: C.fileSha(A.engine), code_version: EN.new.E.CODE_VERSION }, bundle_hash: EN.new.B.hash, per_cell: PER_CELL,
  checks: { pool: poolBad === 0, ref: refTxt, left_zero: leftOk, hard_rules: hardOk }, all: ALL, grid: GRID }, null, 1) + '\n');
console.log(poolTxt);
console.log(refTxt);
VERS.forEach((v) => { const x = ALL[v]; console.log(`${VNAME[v]}: CU ${x.cu}, WHOLE ${x.whole}, LEFT ${x.left} (group 3 ${x.left_g3}), FS ${x.fs}, group 3 ${x.g3}, keeps ${x.keeps}, changed ${v === 'old' ? '-' : x.changed}, hard-rule breaks ${x.hard_bad}`); });
console.log('-> v14/job10i/b4grid.md, v14/job10i/b4grid.json');
if (!(poolBad === 0 && leftOk && hardOk)) process.exitCode = 1;
