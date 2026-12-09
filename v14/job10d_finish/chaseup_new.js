// V1.4 job 10d finish: job 10d's chase-up split (v14/job10d/chaseup_split.js, review 3's table) re-run with NEW.
//   node v14/job10d_finish/chaseup_new.js > v14/job10d_finish/chaseup_new.txt
// Same grid, states and seeds as v14/job10d/chaseup_split.js (its grid code copied below, not edited there): 12 counts x
// 4 arsenals x 720 situations, seed 20261208 + cell number, no coach choices, an at-bat log of plain fastballs.
// Engines: PRE = the pre-10d engine 367c4b72; D = job 10d's engine (ccd61c9c, the same text as 9257637a); NEW = START's.
// Part A: PRE and D on the bundle chaseup_split.js ran on (bf8e56d9..., git show ccd61c9c) give back its 1,307 / 1,435
//   changed calls, by the same keys (old call -> new call, group, open setups). NEW cannot be run on that bundle (it needs
//   piece 6's number, test 49), so:
// Part B: for exactly those situations, PRE and NEW on today's bundle (74ae6669...): does NEW's call still differ from
//   PRE's (pitch, intent or spot, as chaseup_split.js), grouped by the job 10d cause key of part A; and is NEW's call the
//   one job 10d made (same pitch, intent and spot). D on today's bundle is shown beside, for the bundle's own effect.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const F = require('./flips.js');
const ROOT = lib.ROOT;
const ED = path.join(F.dataDir(), 'engines');
fs.mkdirSync(ED, { recursive: true });
const gitShow = (spec) => execFileSync('git', ['show', spec], { cwd: ROOT, maxBuffer: 1 << 28 });
[['367c4b72', 'engine_367c4b72.js'], ['ccd61c9c', 'engine_ccd61c9c.js']].forEach(([c, f]) => fs.writeFileSync(path.join(ED, f), gitShow(`${c}:app/engine_v14.js`)));
fs.writeFileSync(path.join(ED, 'bundle_bf8e56d9.json'), gitShow('ccd61c9c:app/engine_v14_bundle.json'));
const OLDB = path.join(ED, 'bundle_bf8e56d9.json'), NOWB = F.PATHS.bundle();
const ld = (e, b) => F.loadPlain(e, b);
const EN = {
  preA: ld(path.join(ED, 'engine_367c4b72.js'), OLDB), dA: ld(path.join(ED, 'engine_ccd61c9c.js'), OLDB),
  preB: ld(path.join(ED, 'engine_367c4b72.js'), NOWB), dB: ld(path.join(ED, 'engine_ccd61c9c.js'), NOWB), newB: ld(F.PATHS.NEW(), NOWB),
};
if (!EN.preA.B.hash.startsWith('bf8e56d9') || !EN.newB.B.hash.startsWith('74ae6669')) throw new Error('bundles');
const copy = (x) => JSON.parse(JSON.stringify(x));
// ------------------------------------------------------------------ copied from v14/job10d/chaseup_split.js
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
const callKey = (c) => `${c.pitch}|${c.intent}|${c.spot}`;
// group label as chaseup_split.js pickGroup; the pool rule of revision 19 (lib.poolOf) for NEW, revision 18 for the others
const pickGroup = (res, B, rev19) => {
  const d = res.draw;
  let g = d.among;
  if (g === 'starts') {
    const used = new Set(d.used || []);
    const open = new Set();
    (rev19 ? lib.poolOf(d, B, res.why.game.decided) : lib.poolOf18(d, B)).forEach((c) => c.starts.forEach((n) => { if (!used.has(n)) open.add(n); }));
    g += ': ' + [...open].sort((a, b) => a - b).join(',');
  }
  return g;
};
const label = (res, B, rev19) => `${res.call.pitch} ${res.call.intent} (${pickGroup(res, B, rev19)})`;
// ------------------------------------------------------------------ run
const REF = { 'FB+SL': 1307, 'FB+CB': 1435, 'FB+CH': 0, 'FB+SL+CH': 0 };
let allOk = true;
const lines = [];
ARSENALS.forEach(([an, ars], ai) => {
  const groups = new Map();
  let total = 0, still = 0, sameAsD = 0, dStill = 0, fullPreNew = 0, fullPreD = 0;
  COUNTS.forEach((count, ci) => {
    const r = rngFrom(20261208 + ai * 12 + ci);
    for (let k = 0; k < PER_CELL; k++) {
      const { s, seed } = situation(r, count, ars);
      const R = {};
      Object.keys(EN).forEach((n) => { R[n] = EN[n].E.call_v14(copy(s), EN[n].B, seed, coach()); });
      if (callKey(R.preB.call) !== callKey(R.newB.call)) fullPreNew++;
      if (callKey(R.preB.call) !== callKey(R.dB.call)) fullPreD++;
      if (callKey(R.preA.call) === callKey(R.dA.call)) continue;
      total++;
      let key = `${label(R.preA, EN.preA.B)} -> ${label(R.dA, EN.dA.B)}`;
      if (R.preA.call.pitch === R.dA.call.pitch && R.preA.call.intent === R.dA.call.intent) key += ' [spot only]';
      if (!groups.has(key)) groups.set(key, { n: 0, still: 0, same: 0, dstill: 0, nw: new Map() });
      const g = groups.get(key);
      g.n++;
      const st = callKey(R.preB.call) !== callKey(R.newB.call);
      if (st) { g.still++; still++; }
      if (callKey(R.newB.call) === callKey(R.dA.call)) { g.same++; sameAsD++; }
      if (callKey(R.preB.call) !== callKey(R.dB.call)) { g.dstill++; dStill++; }
      const nk = st ? label(R.newB, EN.newB.B, true) : 'same as pre-10d';
      g.nw.set(nk, (g.nw.get(nk) || 0) + 1);
    }
  });
  const ok = total === REF[an];
  if (!ok) allOk = false;
  lines.push(`\n${an}: part A ${total} changed calls of 8,640 (chaseup_split.txt: ${REF[an]}; ${ok ? 'ok' : 'DIFFERS'}). Part B: still differ from pre-10d under NEW ${still}; NEW's call = job 10d's ${sameAsD}; under job 10d's engine on today's bundle still differ ${dStill}.`);
  lines.push(`  Whole grid on today's bundle: NEW differs from pre-10d on ${fullPreNew}; job 10d's engine differs from pre-10d on ${fullPreD}.`);
  [...groups.entries()].sort((a, b) => b[1].n - a[1].n).forEach(([key, g]) => {
    lines.push(`  ${String(g.n).padStart(5)}  ${key}: still differ under NEW ${g.still}, NEW = job 10d's call ${g.same} (job 10d's engine, today's bundle: ${g.dstill})`);
    [...g.nw.entries()].sort((a, b) => b[1] - a[1]).forEach(([k, v]) => lines.push(`           NEW: ${String(v).padStart(4)}  ${k}`));
  });
});
console.log(`Engines: pre-10d ${EN.preA.E.CODE_VERSION}; job 10d ${EN.dA.E.CODE_VERSION}; NEW ${EN.newB.E.CODE_VERSION}. Bundles: part A ${EN.preA.B.hash.slice(0, 12)}, part B ${EN.newB.B.hash.slice(0, 12)}.`);
console.log(`Part A reproduces chaseup_split.txt's totals: ${allOk ? 'ok' : 'FAIL'}`);
lines.forEach((l) => console.log(l));
if (!allOk) process.exitCode = 1;
