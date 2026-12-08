// V1.4 job 10d, after review: the fastball chase-up pattern (reads only; writes nothing in the repo).
//   node v14/job10d/chaseup.js > v14/job10d/chaseup.txt
// Old engine: `git show 367c4b72:app/engine_v14.js`, written to a temp folder outside the repo. New engine:
// app/engine_v14.js. Both load the same bundle text (app/engine_v14_bundle.json) and get the same states and seeds.
//
// Part A, the grid. 12 counts x 4 arsenals (FB+SL, FB+CB, FB+CH, FB+SL+CH), 720 situations per cell.
//   Arsenal: names Fastball (FB), Slider (SL), Curveball (CB), Changeup (CH); shape null, strike and confidence grades
//   blank. No coach choices (no pitch-around, nothing off today, no spot). No hitter grades, no lineup slot, no on deck.
//   At-bat log: only this hitter (h1) and this pitcher (p1), plain fastballs with no aim, one per ball / strike of the
//   count, so it replays to the count: called strike and ball alternating, strike first, the rest at the end
//   (e.g. 1-2: called, ball, called). Each log entry carries the situation's inning.
//   Varied per situation by a fixed-seed generator (one seed per cell, 20261208 + cell number): outs 0-2; each base
//   occupied with chance 1/2; inning 1-6; score -3..+3; we are home or away (1/2); hitter L or R (pitcher R);
//   the engine's draw seed.
// Part B, the test file's own generator: test 38's (randomSituation with its tags and aims, seed 20261209, 20,000
//   draws), copied here; the test file is not touched. Counts fastball chase-ups picked from the starts group.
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

console.log('Part A. Grid: 12 counts x 4 arsenals x 720 situations, blank grades, no tags, no coach choices, plain-fastball at-bat log.');
console.log('Columns per engine: CU = fastball chase-up called; WHOLE = the chase-up is the whole pool while a better-valued');
console.log('fastball strike is close and left out; minW = the chase-up\'s smallest draw weight before narrowing in those WHOLE cases');
console.log('(weight = 1 - gap / margin); minShare = the same as a share of all close weights (what it would get drawn among all).');
const changed = {}, changed8 = {};
let decidedN = 0;
ARSENALS.forEach(([an, ars], ai) => {
  changed[an] = 0; changed8[an] = 0;
  console.log(`\n${an}`);
  console.log('count | CU old -> new | WHOLE old -> new | minW old / new | minShare old / new | call changed');
  COUNTS.forEach((count, ci) => {
    const cell = ai * 12 + ci;
    const r = rngFrom(20261208 + cell);
    const acc = { old: { cu: 0, whole: 0, minW: Infinity, minS: Infinity }, new: { cu: 0, whole: 0, minW: Infinity, minS: Infinity } };
    let ch = 0;
    for (let k = 0; k < PER_CELL; k++) {
      const { s, seed } = situation(r, count, ars);
      const out = {};
      for (const nm of ['old', 'new']) {
        const en = EN[nm];
        const res = en.E.call_v14(copy(s), en.B, seed, coach());
        const m = measure(en, res);
        if (m.decided) decidedN++;
        const a = acc[nm];
        if (m.picked) a.cu++;
        if (m.whole) { a.whole++; a.minW = Math.min(a.minW, m.cuWeight); a.minS = Math.min(a.minS, m.cuShare); }
        out[nm] = callKey(res.call);
      }
      if (out.old !== out.new) ch++;
    }
    changed[an] += ch;
    if (!['2-0', '2-1', '3-0', '3-1'].includes(count)) changed8[an] += ch;
    const f = (x) => (x === Infinity ? '-' : x.toFixed(4));
    console.log(`${count} | ${acc.old.cu} -> ${acc.new.cu} | ${acc.old.whole} -> ${acc.new.whole} | ${f(acc.old.minW)} / ${f(acc.new.minW)} | ${f(acc.old.minS)} / ${f(acc.new.minS)} | ${ch}`);
  });
});
console.log('\nCalls changed old -> new (pitch, intent or spot), of 8,640 per arsenal (12 counts); in brackets of 5,760 (the 8 counts where setups can start):');
ARSENALS.forEach(([an]) => console.log(`  ${an}: ${changed[an]} (${changed8[an]})`));
console.log(`Decided-game situations in the grid (both engines together): ${decidedN}`);

// ------------------------------------------------------------------------------------------------ part B
// test 38's generator, copied from app/engine_v14_test.js (baseSituation, randomSituation, gameOver, test 38's loop)
const RESULTS = ['ball', 'hbp', 'called', 'whiff', 'foul', 'inplay'];
const CHASE = ['chase_up', 'chase_down', 'chase_away'];
const ZONE_SPOTS = ['up', 'down', 'in', 'away', 'up_in', 'up_away', 'down_in', 'down_away'];
const APP_KINDS = ['FB', 'SI', 'FC', 'SL', 'CB', 'CH'];
const STRIKE_ONLY = new Set(['2-0', '3-0', '3-1']);
const NAMES = ['Fastball', 'Sinker', 'Cutter', 'Slider', 'Curveball', 'Changeup', 'Splitter', 'Sweeper', 'Two-seam', 'Knuckle-curve'];
function baseSituation() {
  return {
    count: { balls: 0, strikes: 0 }, outs: 0, bases: { first: false, second: false, third: false },
    inning: 1, we_are_home: true, score_diff: 0,
    hitter: { id: 'h1', hand: 'R', lineup_slot: null, opp_grades: { contact: null, power: null, eye: null }, history: null,
      taps: { late_fastball: false, out_front_offspeed: false, crowds_plate: false } },
    on_deck: null,
    pitcher: { id: 'p1', hand: 'R', history: null, arsenal: [
      { name: 'Fastball', kind: 'FB', shape: null, velo: null, strike_grade: null, confidence_grade: null },
      { name: 'Slider', kind: 'SL', shape: null, velo: null, strike_grade: null, confidence_grade: null },
      { name: 'Changeup', kind: 'CH', shape: null, velo: null, strike_grade: null, confidence_grade: null }] },
    game_log: [], shaken_off_now: [],
  };
}
const noCoach = () => ({ pitch_around: false, off_today: [], spot: null });
function logEntry(pid, hid, name, kind, result, extra) {
  return Object.assign({ pitcher_id: pid, hitter_id: hid, pitch: name, kind, result, source: 'engine', shaken_off: [] }, extra || {});
}
function gameOver(s) {
  return (!s.we_are_home && s.inning >= 7 && s.score_diff < 0) || (s.we_are_home && s.inning >= 8 && s.score_diff > 0);
}
function randomSituation(r) {
  const s = baseSituation();
  s.count = { balls: ri(r, 0, 3), strikes: ri(r, 0, 2) };
  s.outs = ri(r, 0, 2);
  s.bases = { first: r() < 0.4, second: r() < 0.3, third: r() < 0.25 };
  s.inning = ri(r, 1, 9);
  s.we_are_home = r() < 0.5;
  s.score_diff = ri(r, -12, 12);
  const slot = () => (r() < 0.15 ? null : ri(r, 1, 12));
  const g5 = () => (r() < 0.4 ? null : ri(r, 1, 5));
  s.hitter.id = 'h' + ri(r, 1, 4);
  s.hitter.hand = pickOne(r, ['L', 'R', 'S']);
  s.hitter.lineup_slot = slot();
  s.hitter.opp_grades = { contact: g5(), power: g5(), eye: g5() };
  s.hitter.taps = { late_fastball: r() < 0.05, out_front_offspeed: r() < 0.05, crowds_plate: r() < 0.05 };
  s.on_deck = r() < 0.2 ? null : { lineup_slot: slot(), opp_grades: { contact: g5(), power: g5(), eye: g5() } };
  s.pitcher.hand = pickOne(r, ['L', 'R']);
  const n = ri(r, 1, 6);
  const names = NAMES.slice();
  for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
  const g10 = () => (r() < 0.3 ? null : ri(r, 1, 10));
  s.pitcher.arsenal = names.slice(0, n).map((nm) => ({ name: nm, kind: pickOne(r, APP_KINDS), shape: null,
    velo: r() < 0.5 ? null : 60 + ri(r, 0, 30), strike_grade: g10(), confidence_grade: g10() }));
  const L = ri(r, 0, 120);
  s.game_log = [];
  for (let i = 0; i < L; i++) {
    const mine = r() < 0.7;
    const a = mine ? pickOne(r, s.pitcher.arsenal) : { name: 'Other pitch', kind: pickOne(r, APP_KINDS) };
    const sh = mine && r() < 0.05 ? [pickOne(r, s.pitcher.arsenal).name] : [];
    s.game_log.push(logEntry(mine ? 'p1' : 'p2', 'h' + ri(r, 1, 4), a.name, a.kind, pickOne(r, RESULTS),
      { source: r() < 0.2 ? 'manual' : 'engine', shaken_off: sh }));
  }
  s.shaken_off_now = r() < 0.15 ? [pickOne(r, s.pitcher.arsenal).name] : [];
  const c = noCoach();
  c.pitch_around = r() < 0.15;
  c.off_today = r() < 0.15 ? [pickOne(r, s.pitcher.arsenal).name] : [];
  const sp = r();
  c.spot = sp < 0.8 ? null : (sp < 0.9 ? pickOne(r, ZONE_SPOTS) : pickOne(r, CHASE));
  const seed = Math.floor(r() * 4294967296);
  return { s, coach: c, seed };
}
const TAGS = { FB: ['rides', 'runs', 'cuts', 'straight'], SI: ['run', 'drop', 'two-seam'], FC: ['hard', 'big', 'ride'],
  SL: ['gyro', 'tight', 'sweeper', 'slurve'], CB: ['12-6', 'sweeping', 'power', 'slow'], CH: ['fade', 'drop', 'split', 'firm'] };
const FBK = new Set(['FB', 'SI', 'FC']);
const B_COUNT = { old: { calls: 0, cuStarts: 0, cuAll: 0, cuStartsFB: 0 }, new: { calls: 0, cuStarts: 0, cuAll: 0, cuStartsFB: 0 } };
const r = rngFrom(20261209);
for (let i = 0; i < 20000; i++) {
  const { s, coach: c, seed } = randomSituation(r);
  if (gameOver(s)) continue;
  const cn = `${s.count.balls}-${s.count.strikes}`;
  const paOn = c.pitch_around && !s.bases.first;
  if (c.spot && CHASE.includes(c.spot) && STRIKE_ONLY.has(cn) && !paOn) continue;
  s.pitcher.arsenal.forEach((a) => { a.shape = r() < 0.3 ? null : pickOne(r, TAGS[a.kind]); });
  s.game_log.forEach((e) => {
    if (r() < 0.8) e.inning = ri(r, Math.max(1, s.inning - 3), s.inning);
    const x = r(); e.aim = x < 0.2 ? null : (x < 0.6 ? { intent: 'strike', spot: r() < 0.3 ? null : pickOne(r, ZONE_SPOTS) } : { intent: pickOne(r, CHASE), spot: null });
  });
  for (const nm of ['old', 'new']) {
    const en = EN[nm];
    const res = en.E.call_v14(copy(s), en.B, seed, copy(c));
    const x = B_COUNT[nm];
    x.calls++;
    const cu = FBK.has(res.call.kind) && res.call.intent === 'chase_up';
    if (cu) x.cuAll++;
    if (cu && res.draw.among === 'starts') { x.cuStarts++; if (res.call.kind === 'FB') x.cuStartsFB++; }
  }
}
console.log('\nPart B. Test 38\'s generator (seed 20261209, 20,000 draws, copied; test file untouched):');
for (const nm of ['old', 'new']) {
  const x = B_COUNT[nm];
  console.log(`  ${nm}: ${x.calls} calls; fastball-type (FB, SI, FC) chase-ups picked ${x.cuAll}, of them from the starts group ${x.cuStarts} (kind FB alone: ${x.cuStartsFB})`);
}
