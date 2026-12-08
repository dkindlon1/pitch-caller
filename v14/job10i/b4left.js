// V1.4 job 10i: the evidence for the park. Every grid situation of v14/job10i/b4grid.js where job 10i's engine calls a
// Fastball chase-up while a close call that starts no open setup and is better than the chase-up is outside the pool
// (column LEFT), with its close list, values, setups started and pool, and the same situation on START's engine.
//   node v14/job10i/b4left.js --old-engine <file> --engine <file> --bundle <file>   -> v14/job10i/b4left.md
// The grid code is b4grid.js's own (this file is b4grid.js's top half, unchanged, then the listing).
// --- b4grid.js's header follows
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


const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const out = [];
ARSENALS.forEach(([an, ars], ai) => {
  COUNTS.forEach((count, ci) => {
    const r = rngFrom(20261208 + ai * 12 + ci);
    for (let k = 0; k < PER_CELL; k++) {
      const { s, seed } = situation(r, count, ars);
      const res = EN.new.E.call_v14(copy(s), EN.new.B, seed, coach());
      if (!isCU(res.call)) continue;
      const d = res.draw, dec = res.why.game.decided, used = new Set(d.used || []);
      const better = (x, y) => (dec ? x.value < y.value : x.value > y.value);
      const own = new Set(d.pool_check), cu = d.close.find((c) => C.key(c) === C.key(res.call));
      const open = (c) => c.starts.some((n) => !used.has(n));
      const left = d.close.filter((c) => !own.has(C.key(c)) && !open(c) && better(c, cu));
      if (!left.length) continue;
      const old = EN.old.E.call_v14(copy(s), EN.old.B, seed, coach());
      const tot = d.close.filter((c) => own.has(C.key(c))).reduce((a, c) => a + c.weight, 0);
      out.push(`| ${an} | ${count} | ${k} | ${s.outs} out, inning ${s.inning}, diff ${s.score_diff}, bases ${['first', 'second', 'third'].filter((b) => s.bases[b]).join('+') || 'empty'}, hitter ${s.hitter.hand}${dec ? ', decided' : ''} | ` +
        d.close.map((c) => `${c.pitch} ${INT[c.intent]} (value ${c.value.toFixed(6)}${open(c) ? `, starts ${c.starts.filter((n) => !used.has(n)).join(',')}` : ', starts nothing open'})${own.has(C.key(c)) ? ` in pool ${(100 * c.weight / tot).toFixed(1)}%` : ' OUT'}`).join('; ') +
        ` | ${left.map((c) => `${c.pitch} ${INT[c.intent]}`).join(', ')} | ${old.call.pitch} ${INT[old.call.intent]} |`);
    }
  });
});
const md = `# V1.4 job 10i: the B4 grid cases behind the park (column LEFT)

${lib.headerLine(lib.runHeader({ engine: A.engine, bundle: A.bundle }))}

Every situation of job 10d's grid where job 10i's engine calls a Fastball chase-up while a close call that starts no open
setup and is better than the chase-up is outside the pool. Close calls in fixed order with their values (higher is better),
the setups each starts that are not used against him, and whether the engine's own pool holds it (draw chance) or not (OUT).

| Arsenal | Count | k | Situation | Close calls (job 10i) | Better non-starter left out | START's call, same seed |
|---|---|---|---|---|---|---|
${out.join('\n')}

${out.length} situations.
`;
fs.writeFileSync(path.join(__dirname, 'b4left.md'), md);
console.log(out.length + ' situations -> v14/job10i/b4left.md');
