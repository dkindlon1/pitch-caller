// V1.4 job 10e2 (measuring only): B4's size under the three versions, on job 10d's grid.
//   node v14/job10e2/b4grid.js --engine app/engine_v14.js --bundle app/engine_v14_bundle.json --chaseup v14/job10e2/chaseup_today.txt
//   -> v14/job10e2/b4grid.md and v14/job10e2/b4grid.json   (nothing else is written)
// Part A of v14/job10d/chaseup.js copied verbatim (rngFrom, ri, pickOne: its lines 33-44; COUNTS to measure: its lines
// 57-107; the cell loop's seed 20261208 + ai * 12 + ci: its lines 115-121), with the engines replaced by
// lib.loadEngine(engine, bundle, v) for v = on (a), off (b), startlabel (c). One situation and seed per k, called on all
// three versions, each on its own copy. poolOf is lib.poolOf (the same logic as chaseup.js:47-54).
// Check (pass rule 8): version (a)'s CU and WHOLE in every cell equal the "new" side of the --chaseup file
// (job 10d's own script run on today's files).
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('../job10e/lib.js');

const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) {
  if (!argv[i].startsWith('--') || i + 1 >= argv.length) throw new Error('usage: --engine F --bundle F --chaseup F');
  A[argv[i].slice(2)] = argv[i + 1];
}
['engine', 'bundle', 'chaseup'].forEach((k) => { if (!A[k]) throw new Error('--' + k + ' is required'); });
const VERS = ['on', 'off', 'startlabel'];
const VNAME = { on: '(a) filter on', off: '(b) filter off', startlabel: '(c) starts only label' };
const EN = {};
VERS.forEach((v) => { EN[v] = lib.loadEngine(A.engine, A.bundle, v); });
const copy = (x) => JSON.parse(JSON.stringify(x));
const poolOf = lib.poolOf18;

// ------------------------------------------------------------------ copied from v14/job10d/chaseup.js:33-44
// the test file's random numbers (app/engine_v14_test.js rngFrom), copied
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

// ------------------------------------------------------------------ copied from v14/job10d/chaseup.js:57-107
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

function measure(en, res) {
  const d = res.draw, decided = res.why.game.decided;
  const better = (x, y) => (decided ? x.value < y.value : x.value > y.value);
  const pool = poolOf(d, en.B);
  const cu = d.close.find(isCU), fs_ = d.close.find(isFS);
  const tot = d.close.reduce((x, c) => x + c.weight, 0);
  const whole = pool.length === 1 && isCU(pool[0]) && fs_ && better(fs_, cu);
  return { picked: isCU(res.call), whole, cuWeight: whole ? cu.weight : null, cuShare: whole ? cu.weight / tot : null, decided };
}

// ------------------------------------------------------------------ the grid under the three versions
const NO_START = ['2-0', '2-1', '3-0', '3-1'];                            // app/engine_v14.js:675
const FASTK = { FB: 1, SI: 1, FC: 1 };
const newAcc = () => ({ cu: 0, whole: 0, minW: null, open: 0, open_off: 0, fs: 0, changed: 0, decided: 0 });
const GRID = {};
ARSENALS.forEach(([an, ars], ai) => {
  GRID[an] = { cells: {}, total12: {}, total8: {} };
  VERS.forEach((v) => { GRID[an].total12[v] = newAcc(); GRID[an].total8[v] = newAcc(); });
  COUNTS.forEach((count, ci) => {
    const cell = ai * 12 + ci;
    const r = rngFrom(20261208 + cell);
    const acc = {};
    VERS.forEach((v) => { acc[v] = newAcc(); });
    for (let k = 0; k < PER_CELL; k++) {
      const { s, seed } = situation(r, count, ars);
      const keyA = {};
      VERS.forEach((v) => {
        const en = EN[v];
        const res = en.E.call_v14(copy(s), en.B, seed, coach());
        const m = measure(en, res);
        const x = acc[v];
        if (m.decided) x.decided++;
        if (m.picked) x.cu++;
        if (m.whole) { x.whole++; x.minW = x.minW === null ? m.cuWeight : Math.min(x.minW, m.cuWeight); }
        if (res.draw.among === 'all' && res.draw.close.length >= 2) { x.open++; if (!FASTK[res.call.kind]) x.open_off++; }
        if (isFS(res.call)) x.fs++;
        keyA[v] = callKey(res.call);
        if (v !== 'on' && keyA[v] !== keyA.on) x.changed++;
      });
    }
    GRID[an].cells[count] = acc;
    VERS.forEach((v) => {
      ['cu', 'whole', 'open', 'open_off', 'fs', 'changed', 'decided'].forEach((f) => {
        GRID[an].total12[v][f] += acc[v][f];
        if (!NO_START.includes(count)) GRID[an].total8[v][f] += acc[v][f];
      });
      const mw = (t) => { if (acc[v].minW !== null) t.minW = t.minW === null ? acc[v].minW : Math.min(t.minW, acc[v].minW); };
      mw(GRID[an].total12[v]);
      if (!NO_START.includes(count)) mw(GRID[an].total8[v]);
    });
  });
});

// ------------------------------------------------------------------ check against job 10d's own script on today's files
const lines = fs.readFileSync(A.chaseup, 'utf8').split(/\r?\n/);
const REF = {};
let curA = null;
lines.forEach((l) => {
  const t = l.trim();
  if (ARSENALS.some(([an]) => an === t)) { curA = t; REF[curA] = {}; return; }
  const m = /^(\d-\d) \| (\d+) -> (\d+) \| (\d+) -> (\d+) \|/.exec(t);
  if (m && curA && !REF[curA][m[1]]) REF[curA][m[1]] = { cu: Number(m[3]), whole: Number(m[5]) };
});
let checked = 0, agree = 0;
const bad = [];
ARSENALS.forEach(([an]) => COUNTS.forEach((count) => {
  checked++;
  const ref = REF[an] && REF[an][count], x = GRID[an].cells[count].on;
  if (ref && ref.cu === x.cu && ref.whole === x.whole) agree++;
  else bad.push(`${an} ${count}: (a) CU ${x.cu} WHOLE ${x.whole}; chaseup new ${ref ? `CU ${ref.cu} WHOLE ${ref.whole}` : 'not found'}`);
}));
const ok = agree === 48 && checked === 48;
const CHECK = `${ok ? 'ok' : 'FAIL'} version (a)'s CU and WHOLE equal the "new" side of ${A.chaseup} in ${agree} of ${checked} cells${bad.length ? ': ' + bad.slice(0, 5).join('; ') : ''}`;

// ------------------------------------------------------------------ writing
const f4 = (x) => (x === null ? '-' : x.toFixed(4));
const cellTxt = (x, v) => `${x.cu} | ${x.whole} | ${f4(x.minW)} | ${x.open} | ${x.open_off} | ${x.fs} | ${v === 'on' ? '—' : x.changed} | ${x.decided}`;
const HEAD = '| Count | Version | CU | WHOLE | minW | OPEN | OPEN, off-speed called | FS | Changed from (a) | Decided |\n|---|---|---|---|---|---|---|---|---|---|';
let md = `# V1.4 job 10e2: B4's size under the three versions (job 10d's grid)

${lib.headerLine(lib.runHeader({ engine: A.engine, bundle: A.bundle }))}

Reported, not judged. Job 10d's grid (\`v14/job10d/chaseup.js\` part A, copied verbatim): 12 counts x 4 arsenals (FB+SL,
FB+CB, FB+CH, FB+SL+CH; no shape tags, blank grades), 720 situations per cell, seed 20261208 + cell number, no coach
choices, an at-bat log of plain fastballs (no swings: the missed group never steps in and piece 6 never fires). The
same situation and seed go to all three versions: (a) filter on, (b) filter off, (c) starts only label.

Columns: **CU** = calls that are Fastball, chase up; **WHOLE** = the chase-up is the whole pool while a better-valued
Fastball strike is close and left out (job 10d's definition, \`chaseup.js:99-107\`); **minW** = the smallest such
chase-up weight (1 - gap / margin); **OPEN** = drawn among all close calls with two or more of them; **OPEN, off-speed
called** = of those, the call's kind is not FB, SI or FC; **FS** = calls that are Fastball, strike; **Changed from (a)**
= pitch, intent or spot differs from version (a)'s call in the same situation; **Decided** = decided-game situations.
Totals: over the 12 counts, and over the 8 counts where setups can start (all but 2-0, 2-1, 3-0, 3-1;
\`NO_START\`, \`app/engine_v14.js:675\`).

Check (pass rule 8): ${CHECK}

`;
ARSENALS.forEach(([an]) => {
  const G = GRID[an];
  md += `## ${an}\n\n${HEAD}\n`;
  COUNTS.forEach((count) => VERS.forEach((v) => { md += `| ${count} | ${VNAME[v]} | ${cellTxt(G.cells[count][v], v)} |\n`; }));
  VERS.forEach((v) => { md += `| **8 counts where setups can start** | ${VNAME[v]} | ${cellTxt(G.total8[v], v)} |\n`; });
  VERS.forEach((v) => { md += `| **all 12 counts** | ${VNAME[v]} | ${cellTxt(G.total12[v], v)} |\n`; });
  md += '\n';
});
md += `## Totals per arsenal (8 counts where setups can start / all 12 counts)\n\n| Arsenal | Version | CU | WHOLE | OPEN | OPEN, off-speed called | FS | Changed from (a) |\n|---|---|---|---|---|---|---|---|\n`;
ARSENALS.forEach(([an]) => VERS.forEach((v) => {
  const a8 = GRID[an].total8[v], a12 = GRID[an].total12[v];
  md += `| ${an} | ${VNAME[v]} | ${a8.cu} / ${a12.cu} | ${a8.whole} / ${a12.whole} | ${a8.open} / ${a12.open} | ${a8.open_off} / ${a12.open_off} | ${a8.fs} / ${a12.fs} | ${v === 'on' ? '—' : `${a8.changed} / ${a12.changed}`} |\n`;
}));
const outDir = __dirname;
fs.writeFileSync(path.join(outDir, 'b4grid.md'), md);
fs.writeFileSync(path.join(outDir, 'b4grid.json'), JSON.stringify({ engine: A.engine, bundle: A.bundle, code_version: EN.on.E.CODE_VERSION,
  bundle_hash: EN.on.B.hash, per_cell: PER_CELL, versions: VERS, check: { ok, agree, checked, bad }, grid: GRID }, null, 1) + '\n');
console.log(CHECK);
ARSENALS.forEach(([an]) => VERS.forEach((v) => {
  const a8 = GRID[an].total8[v];
  console.log(`${an} ${VNAME[v]} (8 counts): CU ${a8.cu}, WHOLE ${a8.whole}, OPEN ${a8.open} (off-speed ${a8.open_off}), FS ${a8.fs}, changed ${v === 'on' ? '-' : a8.changed}`);
}));
console.log('-> v14/job10e2/b4grid.md, v14/job10e2/b4grid.json');
if (!ok) process.exitCode = 1;
