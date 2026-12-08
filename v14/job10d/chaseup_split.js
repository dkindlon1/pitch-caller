// V1.4 job 10d, after review 2: every changed call in chaseup.js's grid, sorted by old call -> new call (reads only;
// writes nothing in the repo).
//   node v14/job10d/chaseup_split.js > v14/job10d/chaseup_split.txt
// Same grid, same states, same seeds, same old and new engines as v14/job10d/chaseup.js (its code copied here, not
// edited there): 12 counts x 4 arsenals x 720 situations, seed 20261208 + cell number. A call is "changed" exactly as in
// chaseup.js (pitch, intent or spot differs). Each changed call is keyed by pitch, intent and the group it was drawn
// among, in each engine; for the starts group, the setups still open in the pool (not yet used against this hitter) are
// shown, e.g. "starts: 9", and how many were drawn from a pool of one call. Totals per arsenal add up to chaseup.js's "calls changed".
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const OLD_COMMIT = '367c4b72';
const BTEXT = fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10d-chaseup-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), execFileSync('git', ['show', `${OLD_COMMIT}:app/engine_v14.js`], { cwd: ROOT, maxBuffer: 1 << 28 }));
const OE = require(path.join(tmp, 'engine_v14.js'));
const NE = require(path.join(ROOT, 'app', 'engine_v14.js'));
const EN = { old: { E: OE, B: OE.load_bundle(BTEXT) }, new: { E: NE, B: NE.load_bundle(BTEXT) } };
const copy = (x) => JSON.parse(JSON.stringify(x));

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

// the pool the draw was made among (same logic as the test file's drawPool and v14/job10e/lib.js poolOf)
function poolOf(d, B) {
  const NUM = Object.fromEntries(B.setups.map((t) => [t.id, t.number]));
  const used = new Set(d.used || []);
  if (d.among === 'finishes') return d.close.filter((c) => c.finishes.some((id) => !used.has(NUM[id])));
  if (d.among === 'missed') return d.close.filter((c) => c.missed);
  if (d.among === 'starts') return d.close.filter((c) => c.starts.some((n) => !used.has(n)));
  return d.close;
}

// ------------------------------------------------------------------------------------------------ part A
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


const pickGroup = (res, B) => {
  const d = res.draw;
  let g = d.among;
  if (g === 'starts') {
    const NUM = Object.fromEntries(B.setups.map((t) => [t.id, t.number]));
    const used = new Set(d.used || []);
    const open = new Set();
    poolOf(d, B).forEach((c) => c.starts.forEach((n) => { if (!used.has(n)) open.add(n); }));
    g += ': ' + [...open].sort((a, b) => a - b).join(',');
  }
  return g;
};
const label = (res, B) => `${res.call.pitch} ${res.call.intent} (${pickGroup(res, B)})`;
console.log('Every changed call in the chaseup.js grid, by old call -> new call. Call = pitch, intent (drawn among: group;');
console.log('for "starts", the setups open in the pool). "spot only" = same pitch and intent, different spot (none if no line says so).');
console.log('"old pool 1" / "new pool 1" = how many of them were drawn from a pool of one call (drawn 100%) in that engine.');
ARSENALS.forEach(([an, ars], ai) => {
  const groups = new Map();
  let total = 0;
  COUNTS.forEach((count, ci) => {
    const cell = ai * 12 + ci;
    const r = rngFrom(20261208 + cell);
    for (let k = 0; k < PER_CELL; k++) {
      const { s, seed } = situation(r, count, ars);
      const out = {};
      for (const nm of ['old', 'new']) {
        const en = EN[nm];
        out[nm] = { res: en.E.call_v14(copy(s), en.B, seed, coach()), B: en.B };
      }
      if (callKey(out.old.res.call) === callKey(out.new.res.call)) continue;
      total++;
      let key = `${label(out.old.res, out.old.B)} -> ${label(out.new.res, out.new.B)}`;
      if (out.old.res.call.pitch === out.new.res.call.pitch && out.old.res.call.intent === out.new.res.call.intent) key += ' [spot only]';
      if (!groups.has(key)) groups.set(key, { n: 0, by: {}, p1o: 0, p1n: 0 });
      const g = groups.get(key);
      g.n++; g.by[count] = (g.by[count] || 0) + 1;
      if (poolOf(out.old.res.draw, out.old.B).length === 1) g.p1o++;
      if (poolOf(out.new.res.draw, out.new.B).length === 1) g.p1n++;
    }
  });
  console.log(`\n${an}: ${total} changed calls of 8,640`);
  [...groups.entries()].sort((a, b) => b[1].n - a[1].n).forEach(([k, g]) => {
    const by = COUNTS.filter((c) => g.by[c]).map((c) => `${c} ${g.by[c]}`).join(', ');
    console.log(`  ${String(g.n).padStart(5)}  ${k}   [${by}]  old pool 1: ${g.p1o}, new pool 1: ${g.p1n}`);
  });
  const sum = [...groups.values()].reduce((x, g) => x + g.n, 0);
  console.log(`  total ${sum}`);
});
