// V1.4 job 3, Part A: tests for app/engine_v14.js (contract revision 8). Written before the engine.
// Job 4: contract revision 9 (D keyed by the hitter's lineup group; decided_run_worth 0.01) and test 19 (coach-logic checks).
// Job 6: contract revision 11 (the walk option, 4.4a): test 19 checks 7 and 10 per Drew's Dec 5 rulings after job 5; test 20.
// Job 9: contract revision 14 (setups, profiles, doors): tests 2, 3, 11, 14 draw within the setup pool and accept door and
//   setup spots (Drew's Dec 7 answer); tests 21-28.
// Job 9b: contract revision 15: drawPool knows used setups; test 17 allows working_kinds; test 22 drops 2-1; tests 29-34.
// Job 9c: contract revision 16: drawPool adds the missed-pitch group; tests 11 and 22 expect no setup spot when the
//   shapes don't point one way; tests 35-38.
// Job 10d: contract revision 17: a setup start needs the call's own aim to fit; one label sentence; the missed-pitch brake;
//   the starting weight, location hint and pro spot table are cut; tests 11, 22, 30, 37 follow; 25a is replaced by 43; tests 39-45.
// Job 10g: contract revision 18: piece 6 (late on the fastball); test 8 logs the late fastball; tests 46-52.
// Job 10f: setup 6 tag pairs pooled (bundle only); test 52 builds its zero-piece-6 bundle from the job 10g bundle.
// Job 10i: contract revision 19 (Drew, Dec 8, ruling 1): drawPool follows the new group 3 (its callers pass why.game.decided);
//   test 52 retired (it says a job that changes calls on purpose retires it); tests 62-66.
//   Job 10i fix (prompt addendum, option B): group 3 compares with the worst starter; test 63's first half follows.
// Job 10k: contract revision 20 (Drew, Dec 9, ruling 3): setup 4's start sentence is "Off-speed again: sets up the fastball.";
//   tests 41, 65 and 66 follow (expected strings; 41's starts check; 65 reads START10I's old sentence as the new); test 72.
// Job 10j: contract revision 21 (Drew, Dec 9, ruling 2; Dec 10, ruling 1): the missed-pitch brake keys by the app kind (FB, FC, SI separate);
//   test 42 (vi), test 65's and test 72's old engines follow; tests 67-71.
// Job 10l: contract revision 22 (Drew, Dec 10, ruling 4): setup 4's start sentence is "Good setup pitch: off-speed again sets
//   up the fastball."; tests 41, 65, 66, 71 and 72 follow (expected strings; 71 reads START10J's round 4 sentence as the new); test 73.
// Job BENCH: test 13 checks that the bench page inlines the whole engine text and the bundle text exactly (it checked only
//   the engine's last 30 lines and the bundle hash, so the page went stale unnoticed).
// Job 10m: contract revision 23 (Drew, Dec 10, round 6, ruling 2): the best strike pitch when a walk forces in a run; tests 74-78.
// Job 10n: contract revision 24 (Drew, Dec 11, ruling 1): the best strike pitch also at 3-0 / 3-1, by the strike measure
//   (pooled count table, strike grade, today); drawPool, tests 3, 4, 65, 70-73 and 76 follow; 74, 75 and 77 use the new
//   measure; tests 79-85.
// Job 10o: contract revision 25 (Drew, Dec 11, ruling 3): at 0-0, 1-0, 1-1, 2-0 and 2-1 a chase call enters the draw only
//   as the best legal call; test 4 follows; tests 65, 71, 72, 73, 76 and 84 skip the states the rule changes on purpose (at
//   those counts, the older engine's close list holds a chase call other than the best); tests 86-88.
// Job 10r: contract revision 28 (Drew, Dec 11, step B, ruling 3): coach choices (pitch-around in force, a coach chase spot)
//   are exempt from job 10o's rule; tests 4, 86 and 91 follow; tests 96-98.
//   node app/engine_v14_test.js
// Each test prints "ok" or "FAIL" and a reason. Seeds are fixed. Tests marked REPORT print numbers and never fail.
//
// The engine API these tests expect (contract section 1, plus two helpers the contract's checks need):
//   load_bundle(text)                          -> bundle (refuses a wrong outcome order or a hash that does not match)
//   call_v14(situation, bundle, seed, coach)   -> result (contract section 6)
//   summarize_history(pitches, bundle)         -> history summary (contract 2.3)
//   explain(situation, bundle, pitch_name, intent) -> the worked numbers of one call (chances at each step, the worth
//                                                 after each outcome, value, L, groups, piece inputs); read-only
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const APP = __dirname;
const ENGINE_PATH = path.join(APP, 'engine_v14.js');
const BUNDLE_PATH = path.join(APP, 'engine_v14_bundle.json');
const FIXTURE_PATH = path.join(APP, 'fixtures', 'engine_v14_chances.json');
const BENCH_PATH = path.join(APP, 'engine_v14_bench.html');

let E = null, LOAD_ERR = null;
try { E = require(ENGINE_PATH); } catch (e) { LOAD_ERR = e; }
const BTEXT = fs.readFileSync(BUNDLE_PATH, 'utf8');
const BRAW = JSON.parse(BTEXT);
let B = null;

let failures = 0;
const REPORT_LINES = [];
function test(name, fn) {
  if (!E) {
    failures++;
    const why = (LOAD_ERR && LOAD_ERR.code === 'MODULE_NOT_FOUND' && String(LOAD_ERR.message).includes('engine_v14.js'))
      ? 'app/engine_v14.js does not exist' : ('engine failed to load: ' + (LOAD_ERR && LOAD_ERR.message));
    console.log(`FAIL ${name}: ${why}`);
    return;
  }
  try {
    const msg = fn();
    console.log(`ok   ${name}${msg ? ' (' + msg + ')' : ''}`);
  } catch (e) {
    failures++;
    console.log(`FAIL ${name}: ${e && e.message ? e.message : e}`);
  }
}
function assert(c, m) { if (!c) throw new Error(m); }
function report(s) { REPORT_LINES.push(s); console.log('     ' + s); }
const clone = (o) => JSON.parse(JSON.stringify(o));

// ------------------------------------------------------------------ the test's own random numbers (not the engine's)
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
// mulberry32's first output, written here independently of the engine (contract 4.2 step 5)
function mulberryFirstU(seed) {
  let a = (seed >>> 0);
  a = (a + 0x6D2B79F5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pickOne = (r, a) => a[Math.floor(r() * a.length)];

// ------------------------------------------------------------------ constants from the contract
const OUTC = ['ball', 'hbp', 'called', 'whiff', 'foul', 'inplay'];
const INTENTS = ['strike', 'chase_up', 'chase_down', 'chase_away'];
const CHASE = ['chase_up', 'chase_down', 'chase_away'];
const ZONE_SPOTS = ['up', 'down', 'in', 'away', 'up_in', 'up_away', 'down_in', 'down_away'];
const APP_KINDS = ['FB', 'SI', 'FC', 'SL', 'CB', 'CH'];
const HS_OF = { FB: 'Fastball', SI: 'Fastball', FC: 'Fastball', SL: 'Slider', CB: 'Curveball', CH: 'Change-Up' };
const RESULTS = ['ball', 'hbp', 'called', 'whiff', 'foul', 'inplay'];
const STRIKE_ONLY = new Set(['2-0', '3-0', '3-1']);
const NO_CHASE = new Set(['3-0', '3-1']);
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
function sit(over) { const s = baseSituation(); for (const k in over) s[k] = over[k]; return s; }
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
  const coach = noCoach();
  coach.pitch_around = r() < 0.15;
  coach.off_today = r() < 0.15 ? [pickOne(r, s.pitcher.arsenal).name] : [];
  const sp = r();
  coach.spot = sp < 0.8 ? null : (sp < 0.9 ? pickOne(r, ZONE_SPOTS) : pickOne(r, CHASE));
  const seed = Math.floor(r() * 4294967296);
  return { s, coach, seed };
}
const cnt = (s) => `${s.count.balls}-${s.count.strikes}`;
const callKey = (c) => `${c.pitch}|${c.intent}`;
// job 10m (rev 23, Drew, Dec 10, round 6, ruling 2): a walk forces in a run (bases loaded, three balls); the draw is the one best strike call
const walkForces = (s) => !!(s.bases.first && s.bases.second && s.bases.third) && s.count.balls === 3;
// job 10n (rev 24, Drew, Dec 11, ruling 1): the one best strike call also at 3-0 / 3-1 when pitch-around is not in force
const bestStrikeState = (s, coach) => walkForces(s) || (NO_CHASE.has(cnt(s)) && !(coach && coach.pitch_around && !s.bases.first));
// job 10o (rev 25, Drew, Dec 11, ruling 3): at these counts a chase call enters the draw only as the best legal call
const EARLY_COUNTS = new Set(['0-0', '1-0', '1-1', '2-0', '2-1']);
// the best legal call from a result's own values list (the highest value, the lowest in a decided game; a tie to the first)
function bestLegal(res) {
  const dec = res.why.game.decided;
  let bi = null;
  res.values.forEach((v) => { if (v.legal && (!bi || (dec ? v.value < bi.value : v.value > bi.value))) bi = v; });
  return bi;
}
// a state the rule changes on purpose: one of the five counts, and the (older) engine's close list holds a chase call other than the best
const chaseCut = (s, res) => EARLY_COUNTS.has(cnt(s)) && res.draw.close.some((c) => CHASE.includes(c.intent) && callKey(c) !== callKey(bestLegal(res)));
// job 10r (rev 28, Drew, Dec 11, step B, ruling 3): coach choices are exempt from that rule: at the five counts, pitch-around
// in force (first base open) or a coach chase spot. Pitch-around picked with first base occupied is ignored, so not exempt.
const coachExempt = (s, coach) => EARLY_COUNTS.has(cnt(s)) && !!coach && ((coach.pitch_around && !s.bases.first) || !!(coach.spot && CHASE.includes(coach.spot)));
// Job 9 (contract 4.2 rev 14, Drew's answer on the test conflict): draw.close stays the whole close list; the draw is made
// among the close calls that finish a setup, else those that start one, else all of them (draw.among names which).
// Job 9b (rev 15): only setups not already used against this hitter (draw.used) narrow the draw.
// Job 10i (rev 19, Drew, Dec 8, ruling 1; the fix: option B): group 3 keeps every close call better than the worst starter; `decided` is the
// result's why.game.decided (better = higher value, or lower expected runs in a decided game).
let NUM_OF = null;
// the gap of a close call from the best, worked out as the engine does (app/engine_v14.js call_v14: gap(j))
function gapsOf(close, decided) {
  let best = close[0].value;
  close.forEach((c) => { if (decided ? c.value < best : c.value > best) best = c.value; });
  return close.map((c) => (decided ? c.value - best : best - c.value));
}
function drawPool(d, decided, s, coach) {
  if (!NUM_OF) NUM_OF = Object.fromEntries(B.setups.map((t) => [t.id, t.number]));
  if (s && bestStrikeState(s, coach)) {                           // job 10m (rev 23, 4.2a): the one best strike call; job 10n (rev 24): also 3-0 / 3-1
    assert(d.among === 'best_strike', `draw.among ${d.among}, expected best_strike (a walk forces in a run, or 3-0 / 3-1)`);
    assert(d.close.length === 1 && d.close[0].weight === 1 && d.close[0].intent === 'strike', 'best strike draw is not one strike call with weight 1');
    return d.close;
  }
  const used = new Set(d.used || []);
  const fin = d.close.filter((c) => c.finishes.some((id) => !used.has(NUM_OF[id])));
  const sta = d.close.filter((c) => c.starts.some((n) => !used.has(n)));
  const mis = d.close.filter((c) => c.missed);                    // job 9c (rev 16): back to a missed pitch, before starts; job 10d (rev 17): the flag includes the brake
  const want = fin.length ? 'finishes' : (mis.length ? 'missed' : (sta.length ? 'starts' : 'all'));
  assert(d.among === want, `draw.among ${d.among}, expected ${want}`);
  if (want === 'starts') {
    assert(decided === true || decided === false, 'drawPool: group 3 needs the result why.game.decided');
    const g = gapsOf(d.close, decided), gap = (c) => g[d.close.indexOf(c)];
    let low = sta[0];
    sta.forEach((c) => { if (gap(c) > gap(low)) low = c; });
    return d.close.filter((c) => sta.includes(c) || gap(c) < gap(low));
  }
  return want === 'finishes' ? fin : (want === 'missed' ? mis : d.close);
}

// a pool of legal random situations with results, shared by several tests
let POOL = null;
function pool() {
  if (POOL) return POOL;
  POOL = [];
  const r = rngFrom(777);
  while (POOL.length < 2000) {
    const x = randomSituation(r);
    if (gameOver(x.s)) continue;
    if (x.coach.spot && CHASE.includes(x.coach.spot) && STRIKE_ONLY.has(cnt(x.s)) && !(x.coach.pitch_around && !x.s.bases.first)) continue;
    x.res = E.call_v14(x.s, B, x.seed, x.coach);
    POOL.push(x);
  }
  return POOL;
}

// ------------------------------------------------------------------ the test's own worth-of-a-situation (from the bundle)
function hand(b) {
  const W = b.win.E;
  const clampL = (m) => Math.max(-15, Math.min(15, m));
  const winAt = (inn, half, lead) => W[`${Math.min(inn, 13)}|${half}|${clampL(lead)}`];
  const we = (dist, inn, half, lead) => { let v = 0; for (let r = 0; r < 11; r++) v += dist[r] * winAt(inn, half, lead - r); return v; };
  const mean = (dist) => { let v = 0; for (let r = 0; r < 11; r++) v += dist[r] * r; return v; };
  const bstr = (f, s2, t) => `${f ? 1 : 0}${s2 ? 1 : 0}${t ? 1 : 0}`;
  return { winAt, we, mean, bstr };
}

// ================================================================================================== tests
if (E) {
  try { B = E.load_bundle(BTEXT); } catch (e) { LOAD_ERR = e; E = null; }
}

// 1 -------------------------------------------------------------------------------------------------
test('1 hard rules never broken (20,000 random situations)', () => {
  const r = rngFrom(20261205);
  let calls = 0, over = 0, chaseErr = 0, paIgn = 0;
  for (let i = 0; i < 20000; i++) {
    const { s, coach, seed } = randomSituation(r);
    const c = cnt(s);
    const paOn = coach.pitch_around && !s.bases.first;
    const chaseSpot = coach.spot && CHASE.includes(coach.spot);
    let res = null, err = null;
    try { res = E.call_v14(s, B, seed, coach); } catch (e) { err = e; }
    if (gameOver(s)) {
      assert(err && /already over/.test(err.message), `game-over state did not give the contract's error (case ${i}): ${err ? err.message : 'a call'}`);
      over++; continue;
    }
    if (chaseSpot && STRIKE_ONLY.has(c) && !paOn) {
      assert(err && /chase spots at 2-0, 3-0 and 3-1 need pitch-around/.test(err.message), `chase spot at ${c} without pitch-around gave ${err ? err.message : 'a call'} (case ${i})`);
      chaseErr++; continue;
    }
    assert(!err, `legal situation gave an error (case ${i}): ${err && err.message}`);
    calls++;
    const it = res.call.intent;
    if (!paOn) {
      assert(!(NO_CHASE.has(c) && CHASE.includes(it)), `chase intent ${it} at ${c} (case ${i})`);
      if (STRIKE_ONLY.has(c)) {
        assert(it === 'strike', `intent ${it} at ${c} (case ${i})`);
        if (coach.spot && ZONE_SPOTS.includes(coach.spot)) assert(res.call.spot === coach.spot, `coach spot not kept at ${c}`);
        else assert(res.call.spot === null, `spot ${res.call.spot} at ${c} without a coach spot (case ${i})`);
      }
    } else if (!coach.spot || chaseSpot) {
      // contract 4.1 rule 4: pitch-around keeps only chase intents unless the coach also picked a zone spot (rule 7)
      assert(CHASE.includes(it), `pitch-around on, first open, intent ${it} (case ${i})`);
    }
    if (coach.pitch_around && s.bases.first) {
      paIgn++;
      assert(res.why.coach.pitch_around_ignored === true && res.why.coach.pitch_around_used === false, `pitch-around with first occupied not reported as ignored (case ${i})`);
      assert(res.why.notes.some((n) => /pitch-around/i.test(n)), `no note that pitch-around was ignored (case ${i})`);
    }
  }
  return `${calls} calls, ${over} game-over errors, ${chaseErr} chase-spot errors, ${paIgn} pitch-around-ignored`;
});

// 2 -------------------------------------------------------------------------------------------------
test('2 the draw replays from the log (2,000 situations)', () => {
  const P = pool();
  for (let i = 0; i < P.length; i++) {
    const { s, coach, seed, res } = P[i];
    const d = res.draw;
    assert(d.seed === seed, `seed not logged (case ${i})`);
    const u = mulberryFirstU(seed);
    assert(d.u === u, `u ${d.u} != mulberry32 first output / 2^32 ${u} (case ${i})`);
    // fixed order: arsenal order, then strike, chase_up, chase_down, chase_away
    const order = (c) => s.pitcher.arsenal.findIndex((a) => a.name === c.pitch) * 4 + INTENTS.indexOf(c.intent);
    for (let j = 1; j < d.close.length; j++) assert(order(d.close[j - 1]) < order(d.close[j]), `close list not in fixed order (case ${i})`);
    const drawn = drawPool(d, res.why.game.decided, s, coach);
    const tot = drawn.reduce((a, c) => a + c.weight, 0);
    let run = 0, pick = null;
    for (const c of drawn) { run += c.weight; if (run > u * tot) { pick = c; break; } }
    assert(pick && pick.pitch === res.call.pitch && pick.intent === res.call.intent,
      `replayed pick ${pick && callKey(pick)} != call ${callKey(res.call)} (case ${i})`);
    if (i < 300) {
      const again = E.call_v14(clone(s), B, seed, clone(coach));
      again.diag = res.diag;
      assert(JSON.stringify(again) === JSON.stringify(res), `same inputs gave a different result (case ${i})`);
    }
  }
  return `${P.length} replayed, 300 recomputed identically`;
});

// 3 -------------------------------------------------------------------------------------------------
function logBinomTail(n, p, k) {   // returns [P(X <= k), P(X >= k)]
  const q = 1 - p;
  const pmf = new Array(n + 1);
  let lp = n * Math.log(q);
  pmf[0] = lp;
  for (let j = 0; j < n; j++) { lp += Math.log((n - j) / (j + 1)) + Math.log(p / q); pmf[j + 1] = lp; }
  let lo = 0, hi = 0;
  for (let j = 0; j <= n; j++) { const v = Math.exp(pmf[j]); if (j <= k) lo += v; if (j >= k) hi += v; }
  return [lo, hi];
}
test("3 Drew's repeat check: 1,000 draws for 20 situations", () => {
  const r = rngFrom(31337);
  const found = [];
  let tries = 0;
  while (found.length < 20 && tries < 200000) {
    tries++;
    const x = randomSituation(r);
    if (gameOver(x.s)) continue;
    if (x.coach.spot && CHASE.includes(x.coach.spot) && STRIKE_ONLY.has(cnt(x.s)) && !(x.coach.pitch_around && !x.s.bases.first)) continue;
    const res = E.call_v14(x.s, B, 1, x.coach);
    const drawn = drawPool(res.draw, res.why.game.decided, x.s, x.coach);   // job 10n (rev 24): 3-0 / 3-1 is one call
    if (drawn.length >= 2) found.push({ x, close: drawn });
  }
  assert(found.length === 20, `only ${found.length} situations with two or more close calls in ${tries} tries`);
  const m = found.reduce((a, f) => a + f.close.length, 0);
  const alpha = 0.001 / m;
  let worst = 1;
  for (let i = 0; i < 20; i++) {
    const { x, close } = found[i];
    const counts = new Map(close.map((c) => [callKey(c), 0]));
    const tot = close.reduce((a, c) => a + c.weight, 0);
    for (let k = 0; k < 1000; k++) {
      const seed = Math.imul(k + 1 + i * 1000, 0x9E3779B1) >>> 0;
      const res = E.call_v14(x.s, B, seed, x.coach);
      const key = callKey(res.call);
      assert(counts.has(key), `call ${key} outside close appeared (situation ${i})`);
      counts.set(key, counts.get(key) + 1);
    }
    for (const c of close) {
      const p = c.weight / tot, k = counts.get(callKey(c));
      const [lo, hi] = logBinomTail(1000, p, k);
      const pv = Math.min(1, 2 * Math.min(lo, hi));
      worst = Math.min(worst, pv);
      assert(pv >= alpha, `situation ${i}: ${callKey(c)} drawn ${k}/1000, logged chance ${p.toFixed(4)}, two-sided p ${pv.toExponential(2)} < ${alpha.toExponential(2)}`);
    }
  }
  return `${m} calls checked, alpha per call ${alpha.toExponential(2)}, smallest p ${worst.toExponential(2)}`;
});

// 4 -------------------------------------------------------------------------------------------------
test('4 weights fall in a straight line to 0 at 0.010 x L', () => {
  for (const [i, x] of pool().entries()) {
    const res = x.res;
    if (bestStrikeState(x.s, x.coach)) { drawPool(res.draw, res.why.game.decided, x.s, x.coach); continue; }   // job 10m (rev 23, 4.2a): the one best strike call, no margin; job 10n (rev 24): also 3-0 / 3-1
    const dec = res.why.game.decided;
    const margin = dec ? B.settings.close_runs : B.settings.close_runs * res.why.game.run_worth;
    const legal = res.values.filter((v) => v.legal);
    const best = dec ? Math.min(...legal.map((v) => v.value)) : Math.max(...legal.map((v) => v.value));
    const gap = (v) => (dec ? v.value - best : best - v.value);
    const inClose = new Map(res.draw.close.map((c) => [callKey(c), c]));
    const bestKey = callKey(legal.find((v) => v.value === best));          // job 10o (rev 25): the first legal call with the best value
    for (const v of legal) {
      const c = inClose.get(callKey(v));
      if (EARLY_COUNTS.has(cnt(x.s)) && !coachExempt(x.s, x.coach) && CHASE.includes(v.intent) && callKey(v) !== bestKey) { assert(!c, `a chase call other than the best is in close at ${cnt(x.s)} (case ${i})`); continue; }   // job 10o (rev 25); job 10r (rev 28): not under an exempt coach choice
      if (gap(v) < margin) {
        assert(c, `legal call within the margin missing from close (case ${i})`);
        const w = 1 - gap(v) / margin;
        assert(Math.abs(c.weight - w) < 1e-12, `weight ${c.weight} != ${w} (case ${i})`);
        assert(c.value === v.value, `close value differs from values list (case ${i})`);
      } else assert(!c, `call at or beyond the margin is in close (case ${i})`);
    }
    assert(Math.max(...res.draw.close.map((c) => c.weight)) === 1, `best call weight is not 1 (case ${i})`);
    for (const v of res.values.filter((v) => !v.legal)) assert(!inClose.has(callKey(v)), `illegal call in close (case ${i})`);
  }
  return '2,000 results';
});

// 5 -------------------------------------------------------------------------------------------------
test('5 coach choices act before the values', () => {
  // off_today
  let s = sit({});
  let res = E.call_v14(s, B, 5, { pitch_around: false, off_today: ['Slider'], spot: null });
  assert(res.call.pitch !== 'Slider', 'off_today pitch was called');
  assert(res.values.filter((v) => v.pitch === 'Slider').every((v) => !v.legal && v.removed_by === 'off_today'), 'off_today pitch not removed in values');
  assert(JSON.stringify(res.why.coach.off_today_used) === '["Slider"]' && res.why.coach.off_today_ignored === false, 'off_today not reported');
  res = E.call_v14(s, B, 5, { pitch_around: false, off_today: ['Fastball', 'Slider', 'Changeup'], spot: null });
  assert(res.why.coach.off_today_ignored === true && res.why.notes.some((n) => /off today/i.test(n)), 'off_today removing every pitch not ignored and reported');
  // shaken_off_now
  s = sit({ shaken_off_now: ['Fastball'] });
  res = E.call_v14(s, B, 5, noCoach());
  assert(res.call.pitch !== 'Fastball' && JSON.stringify(res.why.coach.shake_off_removed) === '["Fastball"]', 'shake-off not removed');
  s = sit({ shaken_off_now: ['Fastball', 'Slider', 'Changeup'] });
  res = E.call_v14(s, B, 5, noCoach());
  assert(res.why.coach.shake_off_ignored === true && res.why.notes.some((n) => /shake/i.test(n)), 'shake-off of every pitch not ignored and reported');
  // off_today then shake-off leaving nothing: shake-off ignored, off_today kept
  s = sit({ shaken_off_now: ['Fastball', 'Changeup'] });
  res = E.call_v14(s, B, 5, { pitch_around: false, off_today: ['Slider'], spot: null });
  assert(res.why.coach.off_today_ignored === false && res.why.coach.shake_off_ignored === true && res.call.pitch !== 'Slider', 'order of off_today and shake-off');
  // spot fixes the intent
  res = E.call_v14(sit({}), B, 5, { pitch_around: false, off_today: [], spot: 'up' });
  assert(res.call.intent === 'strike' && res.call.spot === 'up' && res.call.spot_source === 'coach' && res.why.coach.spot_used, 'zone spot did not fix intent strike');
  res = E.call_v14(sit({ count: { balls: 1, strikes: 1 } }), B, 5, { pitch_around: false, off_today: [], spot: 'chase_down' });
  assert(res.call.intent === 'chase_down' && res.call.spot === 'chase_down' && res.call.spot_source === 'coach', 'chase spot did not fix intent');
  res = E.call_v14(sit({ count: { balls: 1, strikes: 1 } }), B, 5, { pitch_around: false, off_today: [], spot: 'down_away' });
  assert(res.call.intent === 'strike' && res.call.spot === 'down_away', 'corner spot did not fix intent strike');
  // pitch-around with first occupied
  res = E.call_v14(sit({ bases: { first: true, second: false, third: false } }), B, 5, { pitch_around: true, off_today: [], spot: null });
  assert(res.why.coach.pitch_around_ignored === true && res.why.coach.pitch_around_used === false && res.why.notes.some((n) => /pitch-around/i.test(n)), 'pitch-around with first occupied not ignored and reported');
  // shake-off: not the very next call while another pitch is legal; can come back on the call after
  const r = rngFrom(55);
  let checked = 0, back = 0;
  for (let i = 0; i < 400; i++) {
    const x = randomSituation(r);
    x.coach = noCoach(); x.s.shaken_off_now = [];
    if (gameOver(x.s) || x.s.pitcher.arsenal.length < 2) continue;
    const first = E.call_v14(x.s, B, x.seed, x.coach);
    const shaken = first.call.pitch;
    const s2 = clone(x.s); s2.shaken_off_now = [shaken];
    const second = E.call_v14(s2, B, x.seed, x.coach);
    assert(second.call.pitch !== shaken, `shaken pitch ${shaken} was the very next call (case ${i})`);
    checked++;
    const s3 = clone(x.s);
    const a = x.s.pitcher.arsenal.find((p) => p.name === second.call.pitch);
    s3.game_log.push(logEntry('p1', x.s.hitter.id, a.name, a.kind, 'foul', { shaken_off: [shaken] }));
    if (s3.count.strikes < 2) s3.count.strikes++;
    const third = E.call_v14(s3, B, x.seed, x.coach);
    assert(third.values.some((v) => v.pitch === shaken && v.legal), `shaken pitch ${shaken} not legal on the call after (case ${i})`);
    if (third.call.pitch === shaken) back++;
  }
  return `shake-off checked on ${checked} situations; came back as the call after in ${back}`;
});

// 6 -------------------------------------------------------------------------------------------------
test('6 manual entry builds on like an engine pitch', () => {
  for (const res of ['whiff', 'called', 'ball']) {
    const a = sit({ game_log: [logEntry('p1', 'h1', 'Fastball', 'FB', res)] });
    const m = clone(a); m.game_log[0].source = 'manual';
    const none = sit({});
    for (const p of ['Fastball', 'Slider']) {
      const xa = E.explain(a, B, p, 'strike'), xm = E.explain(m, B, p, 'strike'), xn = E.explain(none, B, p, 'strike');
      assert(JSON.stringify(xa.chances_pre_intent) === JSON.stringify(xm.chances_pre_intent) && xa.x2 === xm.x2 && xa.x4 === xm.x4, `manual ${res} differs from engine ${res} for ${p}`);
      if (p === 'Fastball') assert(xm.x2 !== xn.x2, `manual ${res} did not move piece 2`);
      if (p === 'Fastball' && res === 'whiff') assert(xm.x4 === 1 && xn.x4 === 0, 'manual whiff did not move piece 4');
    }
  }
  return 'whiff, called, ball';
});

// 7 -------------------------------------------------------------------------------------------------
const logit = (p) => Math.log(p / (1 - p));
function shiftByHand(P, x2, x4) {
  const Q = P.slice();
  const b2 = B.settings.today_scale * B.pieces.p2_ball, b4 = B.pieces.p4_whiff;   // job 10p (rev 26): piece 2's size is today_scale x p2_ball
  for (const [o, d] of [[0, b2 * x2], [3, b4 * x4]]) {
    const p = Math.min(Math.max(P[o], 1e-12), 1 - 1e-9);
    Q[o] = 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + d)));
  }
  const t = Q.reduce((a, b) => a + b, 0);
  return Q.map((q) => q / t);
}
const maxDiff = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
test('7 pieces 2 and 4 match the contract formulas (hand-worked)', () => {
  const m = B.strike_rate.Fastball;
  const fb = (res, extra) => logEntry('p1', 'h9', 'Fastball', 'FB', res, extra);
  const sl = (res, extra) => logEntry('p1', 'h9', 'Slider', 'SL', res, extra);
  // s = 2 of n = 3 fastballs
  let s = sit({ game_log: [fb('called'), fb('ball'), fb('foul')] });
  let x = E.explain(s, B, 'Fastball', 'strike');
  let want = logit((2 + 4 * m) / (3 + 4)) - logit(m);
  assert(Math.abs(x.x2 - want) < 1e-15, `x2 ${x.x2} != ${want}`);
  assert(maxDiff(x.chances_pre_intent, shiftByHand(x.chances_pulled, want, 0)) < 1e-15, 'piece 2 shift not applied as written');
  assert(x.today.strikes === 2 && x.today.pitches === 3, 'today counts');
  // another pitcher's fastballs do not count for piece 2
  s = sit({ game_log: [fb('called'), fb('ball'), fb('foul'), logEntry('p2', 'h9', 'Heater', 'FB', 'ball')] });
  assert(Math.abs(E.explain(s, B, 'Fastball', 'strike').x2 - want) < 1e-15, "another pitcher's pitch counted in piece 2");
  // a sinker is a fastball in the math (contract 3.1)
  s = sit({ game_log: [fb('called'), fb('ball'), logEntry('p1', 'h9', 'Sinker', 'SI', 'foul')] });
  assert(Math.abs(E.explain(s, B, 'Fastball', 'strike').x2 - want) < 1e-15, 'sinker not counted as a fastball');
  // a shake-off of the fastball inside the last 10 pitches: n = 4, s = 2
  const withShake = [fb('called'), fb('ball'), fb('foul'), sl('ball', { shaken_off: ['Fastball'] })];
  for (let i = 0; i < 8; i++) withShake.push(sl('ball'));          // the shaken-after pitch + 8 more = 9 pitches since
  s = sit({ game_log: withShake });
  x = E.explain(s, B, 'Fastball', 'strike');
  want = logit((2 + 4 * m) / (4 + 4)) - logit(m);
  assert(Math.abs(x.x2 - want) < 1e-15 && x.today.pitches === 4, `shake-off inside 10 pitches: x2 ${x.x2} != ${want}`);
  // one more pitch: 10 pitches since the shake-off -> it drops out
  s = sit({ game_log: withShake.concat([sl('ball')]) });
  x = E.explain(s, B, 'Fastball', 'strike');
  want = logit((2 + 4 * m) / (3 + 4)) - logit(m);
  assert(Math.abs(x.x2 - want) < 1e-15 && x.today.pitches === 3, `shake-off 10 pitches ago still counted: x2 ${x.x2}`);
  // a shake-off counts even if no pitch of that kind has been thrown yet
  s = sit({ game_log: [sl('ball', { shaken_off: ['Fastball'] })] });
  x = E.explain(s, B, 'Fastball', 'strike');
  want = logit((0 + 4 * m) / (1 + 4)) - logit(m);
  assert(Math.abs(x.x2 - want) < 1e-15, 'shake-off with no pitch of the kind thrown yet not counted');
  // the shake-off on this call counts too (0 pitches thrown since it)
  s = sit({ game_log: [fb('called')], shaken_off_now: ['Fastball'] });
  x = E.explain(s, B, 'Fastball', 'strike');
  want = logit((1 + 4 * m) / (2 + 4)) - logit(m);
  assert(Math.abs(x.x2 - want) < 1e-15, 'shake-off on this call not in n');
  // no pitches: x2 = 0
  assert(E.explain(sit({}), B, 'Fastball', 'strike').x2 === 0, 'n = 0 must give x2 = 0');
  // piece 4: a miss on the fastball by this hitter, against another of our pitchers, counts
  s = sit({ game_log: [logEntry('p2', 'h1', 'Heater', 'FB', 'whiff')] });
  x = E.explain(s, B, 'Fastball', 'strike');
  assert(x.x4 === 1, 'miss against another of our pitchers did not count');
  assert(maxDiff(x.chances_pre_intent, shiftByHand(x.chances_pulled, 0, 1)) < 1e-15, 'piece 4 shift not applied as written');
  assert(E.explain(s, B, 'Slider', 'strike').x4 === 0, 'miss on another kind counted');
  s = sit({ game_log: [logEntry('p1', 'h1', 'Slider', 'SL', 'whiff')] });
  assert(E.explain(s, B, 'Fastball', 'strike').x4 === 0, 'miss on the slider counted for the fastball');
  s = sit({ game_log: [logEntry('p1', 'h2', 'Fastball', 'FB', 'whiff')] });
  assert(E.explain(s, B, 'Fastball', 'strike').x4 === 0, "another hitter's miss counted");
  s = sit({ game_log: [logEntry('p1', 'h1', 'Fastball', 'FB', 'foul')] });
  assert(E.explain(s, B, 'Fastball', 'strike').x4 === 0, 'a foul counted as a miss');
  return 'piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases)';
});

// 8 -------------------------------------------------------------------------------------------------
test("8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py)", () => {
  const F = JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8'));
  assert(F.bundle_hash === B.hash, `fixtures built on bundle ${F.bundle_hash.slice(0, 8)}, engine bundle ${B.hash.slice(0, 8)}`);
  const worst = { plain: 0, group: 0, grade: 0 };
  const n = { plain: 0, group: 0, grade: 0 };
  for (const [i, c] of F.cases.entries()) {
    const s = baseSituation();
    s.count = { balls: c.count[0], strikes: c.count[1] };
    s.pitcher.arsenal = [{ name: 'P', kind: c.app_kind, shape: null, velo: null,
      strike_grade: c.strike_grade == null ? null : c.strike_grade, confidence_grade: c.confidence_grade == null ? null : c.confidence_grade }];
    if (c.pitcher_summary) s.pitcher.history = { by_kind: { [c.kind]: c.pitcher_summary }, all: { n: 0, O: [0, 0, 0, 0, 0, 0], E: [0, 0, 0, 0, 0, 0] }, bundle_hash: B.hash };
    if (c.hitter_summary) s.hitter.history = { by_kind: {}, all: c.hitter_summary, bundle_hash: B.hash };
    s.hitter.lineup_slot = c.lineup_slot == null ? null : c.lineup_slot;
    s.hitter.opp_grades = { contact: c.contact == null ? null : c.contact, power: null, eye: c.eye == null ? null : c.eye };
    for (let j = 0; j < c.today_pitches; j++) s.game_log.push(logEntry('p1', 'h-other', 'P', c.app_kind, j < c.today_strikes ? 'called' : 'ball'));
    if (c.missed_before) s.game_log.push(logEntry('p-other', 'h1', 'Q', c.app_kind, 'whiff'));
    if (c.late_offspeed) s.game_log.push(logEntry('p-other', 'h1', 'Q', 'FB', 'foul'));   // job 10g: piece 6 (the at-bat's last pitch)
    const x = E.explain(s, B, 'P', 'strike');
    const d = maxDiff(x.chances_pre_intent, c.expect);
    worst[c.set] = Math.max(worst[c.set], d);
    n[c.set]++;
    assert(d <= 1e-12, `case ${i} (${c.set}): max difference ${d.toExponential(2)}`);
  }
  return `plain ${n.plain} (max diff ${worst.plain.toExponential(1)}), group ${n.group} (${worst.group.toExponential(1)}), grade ${n.grade} (${worst.grade.toExponential(1)})`;
});

// 9 -------------------------------------------------------------------------------------------------
test('9 grades are the starting point', () => {
  for (const kind of APP_KINDS) {
    const t = HS_OF[kind];
    for (const g of [1, 2, 3, 4, 5, 5.5, 6, 7, 8, 9, 10, null]) {
      const s = sit({});
      s.pitcher.arsenal = [{ name: 'P', kind, shape: null, velo: null, strike_grade: g, confidence_grade: g }];
      const x = E.explain(s, B, 'P', 'strike');
      const rb = g == null ? 1 : Math.exp(-B.grades.g_ball[t] * (g - 5.5));
      const rw = g == null ? 1 : Math.exp(B.grades.g_miss[t] * (g - 5.5));
      assert(x.rho_p[0] === rb && x.rho_p[3] === rw, `${kind} grade ${g}: rho_p ball ${x.rho_p[0]} vs ${rb}, whiff ${x.rho_p[3]} vs ${rw}`);
      assert(x.rho_p[1] === 1 && x.rho_p[2] === 1 && x.rho_p[4] === 1 && x.rho_p[5] === 1, 'other outcomes must start at 1');
      if (g === 5.5 || g == null) assert(rb === 1 && rw === 1 && x.rho_p[0] === 1 && x.rho_p[3] === 1, `grade ${g} must give r = 1`);
    }
  }
  // as history grows, the pull moves from the grade toward his own O/E
  const t = 'Fastball';
  const r0 = Math.exp(-B.grades.g_ball[t] * (9 - 5.5));
  let prev = Infinity;
  for (const n of [0, 10, 50, 200, 1000, 10000]) {
    const s = sit({});
    s.pitcher.arsenal = [{ name: 'P', kind: 'FB', shape: null, velo: null, strike_grade: 9, confidence_grade: null }];
    const Ev = [0.4 * n, 0.01 * n, 0.15 * n, 0.08 * n, 0.16 * n, 0.2 * n];
    const Ov = Ev.map((e, i) => (i === 0 ? 1.3 * e : e));
    s.pitcher.history = { by_kind: { Fastball: { n, O: Ov, E: Ev } }, all: { n, O: Ov, E: Ev }, bundle_hash: B.hash };
    const x = E.explain(s, B, 'P', 'strike');
    const w = n / (n + B.k[0]);
    const want = n === 0 ? r0 : r0 + w * (1.3 - r0);
    assert(Math.abs(x.rho_p[0] - want) < 1e-15, `n ${n}: rho ${x.rho_p[0]} != ${want}`);
    const dist = Math.abs(x.rho_p[0] - 1.3);
    assert(dist < prev, `n ${n}: pull did not move toward his own O/E`);
    prev = dist;
  }
  return 'six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000';
});

// 10 ------------------------------------------------------------------------------------------------
test('10 winning chance is worked out as written', () => {
  const H = hand(B);
  const D = B.runs.D, Dpa = B.runs.Dpa;   // job 4: D keys carry the hitter's lineup group (contract 3.4 rev 9); this hitter has no slot = any
  const msgs = [];
  // a) walk with the bases loaded, 7th, tied, we are away (we pitch the bottom): a walk-off loss
  let s = sit({ count: { balls: 3, strikes: 1 }, outs: 1, bases: { first: true, second: true, third: true }, inning: 7, we_are_home: false, score_diff: 0 });
  let x = E.explain(s, B, 'Fastball', 'strike');
  let want = H.we(Dpa['1|111|any'], 7, 'bottom', 0 - 1);
  assert(x.after.ball === want && want === 0, `walk-off walk worth ${x.after.ball}, hand ${want}`);
  assert(x.after.hbp === want, 'hbp with the bases loaded is not the same as the walk');
  // b) strike three with two outs: the win table with the half over
  s = sit({ count: { balls: 1, strikes: 2 }, outs: 2, bases: { first: false, second: true, third: false }, inning: 5, we_are_home: true, score_diff: 1 });
  x = E.explain(s, B, 'Fastball', 'strike');
  want = H.winAt(5, 'top', 1);
  assert(x.after.called === want && x.after.whiff === want, `strike three with two outs ${x.after.called} vs ${want}`);
  // c) a foul with two strikes: the same count
  s = sit({ count: { balls: 2, strikes: 2 }, outs: 1, bases: { first: true, second: false, third: false }, inning: 4, we_are_home: false, score_diff: -1 });
  x = E.explain(s, B, 'Slider', 'strike');
  want = H.we(D['2-2|1|100|any'], 4, 'bottom', -1);
  assert(Math.abs(x.after.foul - want) < 1e-15, `foul with two strikes ${x.after.foul} vs ${want}`);
  // d) the piece-11 mix for chase_down with a runner on third
  s = sit({ count: { balls: 1, strikes: 1 }, outs: 1, bases: { first: false, second: false, third: true }, inning: 6, we_are_home: true, score_diff: 0 });
  x = E.explain(s, B, 'Slider', 'chase_down');
  const P = x.chances;
  const p = Math.min(B.wp.Slider, P[0]);
  const normal = H.we(D['2-1|1|001|any'], 6, 'top', 0), adv = H.we(D['2-1|1|000|any'], 6, 'top', -1);
  const Lh = H.we(D['1-1|1|001|any'], 6, 'top', 0) - H.we(D['1-1|1|001|any'], 6, 'top', -1);
  const ip = H.we(B.runs.Dinplay['1|001|any'], 6, 'top', 0) - B.inplay_adj.Slider.chase_down * Lh;
  const vals = { ball: (P[0] - p) * normal + p * adv, hbp: H.we(Dpa['1|101|any'], 6, 'top', 0), called: H.we(D['1-2|1|001|any'], 6, 'top', 0),
    whiff: H.we(D['1-2|1|001|any'], 6, 'top', 0), foul: H.we(D['1-2|1|001|any'], 6, 'top', 0), inplay: ip };
  want = P[0] * 0 + vals.ball + P[1] * vals.hbp + P[2] * vals.called + P[3] * vals.whiff + P[4] * vals.foul + P[5] * vals.inplay;
  assert(Math.abs(x.value - want) < 1e-14, `chase_down value ${x.value} vs hand ${want}`);
  assert(Math.abs(x.run_worth - Lh) < 1e-15, `L ${x.run_worth} vs ${Lh}`);
  // e) L: tie game in the 7th versus up 10 in the 3rd
  const Ltie = E.explain(sit({ inning: 7, we_are_home: true, score_diff: 0 }), B, 'Fastball', 'strike').run_worth;
  const Lup = E.explain(sit({ inning: 3, we_are_home: true, score_diff: 10 }), B, 'Fastball', 'strike').run_worth;
  const LtieH = H.we(D['0-0|0|000|any'], 7, 'top', 0) - H.we(D['0-0|0|000|any'], 7, 'top', -1);
  assert(Math.abs(Ltie - LtieH) < 1e-15, 'L in a tie game not as written');
  assert(Lup < Ltie / 10, `L up 10 in the 3rd (${Lup}) not much smaller than tied in the 7th (${Ltie})`);
  msgs.push(`L tied 7th ${Ltie.toFixed(4)}, up 10 in 3rd ${Lup.toExponential(2)}`);
  // f) a decided game: L below decided_run_worth (0.01 since job 4) -> ranked by expected runs, and the result says so
  // Fix (job 3, Part B): the first version searched the 5th only; this win table first reaches L < 0.0001 late in the
  // game, so the search runs over innings 5-7 (both halves) and leads 6-15. What is checked is unchanged.
  let ds = null;
  for (let inn = 5; inn <= 7 && !ds; inn++) {
    for (const home of [true, false]) {
      for (let lead = 6; lead <= 15 && !ds; lead++) {
        const half = home ? 'top' : 'bottom';
        const c = sit({ inning: inn, we_are_home: home, score_diff: lead });
        const L = H.we(D['0-0|0|000|any'], inn, half, lead) - H.we(D['0-0|0|000|any'], inn, half, lead - 1);
        if (L < B.settings.decided_run_worth) ds = c;
      }
    }
  }
  assert(ds, 'no decided state found up to 15 runs in innings 5-7');
  const dres = E.call_v14(ds, B, 9, noCoach());
  assert(dres.why.game.decided === true && /decided/i.test(dres.why.line + ' ' + dres.why.notes.join(' ')), 'decided game not reported');
  const dx = E.explain(ds, B, 'Fastball', 'strike');
  assert(dx.decided === true, 'explain does not say decided');
  const er = { ball: H.mean(D['1-0|0|000|any']), hbp: H.mean(Dpa['0|100|any']), called: H.mean(D['0-1|0|000|any']), whiff: H.mean(D['0-1|0|000|any']),
    foul: H.mean(D['0-1|0|000|any']), inplay: H.mean(B.runs.Dinplay['0|000|any']) };
  want = OUTC.reduce((a, o, i) => a + dx.chances[i] * er[o], 0);
  assert(Math.abs(dx.value - want) < 1e-14, `decided value ${dx.value} is not expected runs ${want}`);
  const legal = dres.values.filter((v) => v.legal);
  assert(dres.draw.close.some((c) => c.value === Math.min(...legal.map((v) => v.value))), 'decided game best is not the lowest expected runs');
  msgs.push(`decided at up ${ds.score_diff} in the ${ds.inning}th (${ds.we_are_home ? 'top' : 'bottom'})`);
  // g) mirrored: a bases-loaded walk in a tied top of the 7th when we are home lowers our winning chance
  s = sit({ count: { balls: 3, strikes: 0 }, outs: 0, bases: { first: true, second: true, third: true }, inning: 7, we_are_home: true, score_diff: 0 });
  x = E.explain(s, B, 'Fastball', 'strike');
  want = H.we(Dpa['0|111|any'], 7, 'top', -1);
  assert(Math.abs(x.after.ball - want) < 1e-15 && x.after.ball < x.win_chance_now, `walk in tied top 7th: ${x.after.ball} vs now ${x.win_chance_now}`);
  // h) winning chance never falls as our lead grows
  for (const [inn, home] of [[1, true], [4, false], [6, true], [7, true], [9, true], [3, false]]) {
    let last = -1;
    for (let lead = -12; lead <= 12; lead++) {
      const c = sit({ inning: inn, we_are_home: home, score_diff: lead, outs: 1, bases: { first: true, second: false, third: false } });
      if (gameOver(c)) continue;
      const w = E.explain(c, B, 'Fastball', 'strike').win_chance_now;
      assert(w >= last - 1e-15, `win chance fell as the lead grew (inning ${inn}, home ${home}, lead ${lead})`);
      last = w;
    }
  }
  return msgs.join('; ');
});

// 11 ------------------------------------------------------------------------------------------------
test('11 spot', () => {
  let sug = 0, strikeCalls = 0;
  for (const [i, x] of pool().entries()) {
    const { s, coach, res } = x;
    const c = res.call;
    if (CHASE.includes(c.intent)) {
      assert(c.spot === c.intent || (coach.spot && c.spot === coach.spot), `chase call with spot ${c.spot} (case ${i})`);
      continue;
    }
    strikeCalls++;
    // job 10m (Drew's answer, Dec 10, option (b)): a coach chase spot is ignored when a walk forces in a run: no spot
    if (coach.spot && CHASE.includes(coach.spot) && walkForces(s)) { assert(c.spot === null && c.spot_source === null, `chase spot not ignored (case ${i})`); continue; }
    if (coach.spot) { assert(c.spot === coach.spot && c.spot_source === 'coach', `coach spot not kept (case ${i})`); continue; }
    if (walkForces(s)) { assert(c.spot === null && c.spot_source === null, `spot ${c.spot} when a walk forces in a run (case ${i})`); continue; }   // job 10m (rev 23, 4.2a)
    if (STRIKE_ONLY.has(cnt(s))) { assert(c.spot === null, `engine spot at ${cnt(s)} (case ${i})`); continue; }
    const kind = s.pitcher.arsenal.find((a) => a.name === c.pitch).kind;
    const side = (s.hitter.hand === 'S' || s.hitter.hand !== s.pitcher.hand) ? 'opp' : 'same';
    // job 10d (contract 4.3 rev 17): doors first, then a setup spot, otherwise no spot (the pro spot table is cut)
    const door = B.doors.find((d) => d.kinds.includes(kind) && d.side === side && d.counts.includes(cnt(s)));
    if (door) { assert(c.spot === door.spot && c.spot_source === 'door' && res.why.setup.door === door.id, `door spot missing (case ${i})`); continue; }
    const st = res.draw.close.find((x) => callKey(x) === callKey(c)).starts;
    // job 10d (rev 17): a setup spot fits what the call starts (setup 2 -> in; setup 1 or 7 -> up); the pool's logs carry
    // no aims, so no call here finishes setup 1 or 2. Any other strike call has no spot.
    if (c.spot_source === 'setup') {
      sug++;
      assert((c.spot === 'in' && st.includes(2)) || (c.spot === 'up' && (st.includes(1) || st.includes(7))), `setup spot ${c.spot} does not fit the starts ${st} (case ${i})`);
      continue;
    }
    assert(c.spot === null && c.spot_source === null, `spot ${c.spot} (${c.spot_source}) on a strike call with no coach spot, door or setup spot (case ${i})`);
  }
  // the spot never changes the pitch or intent: the call equals the replayed draw (test 2) whatever the spot
  for (const x of pool().slice(0, 200)) {
    const d = x.res.draw, u = d.u, drawn = drawPool(d, x.res.why.game.decided, x.s, x.coach), tot = drawn.reduce((a, c) => a + c.weight, 0);
    let run = 0, pick = null;
    for (const c of drawn) { run += c.weight; if (run > u * tot) { pick = c; break; } }
    assert(callKey(pick) === callKey(x.res.call), 'spot changed the call');
  }
  return `${strikeCalls} strike calls, ${sug} with a setup spot, none from the pro spot table (cut)`;
});

// 12 ------------------------------------------------------------------------------------------------
function engineBody() {
  const src = fs.readFileSync(ENGINE_PATH, 'utf8');
  const a = src.indexOf('// ---- engine body start'), b = src.indexOf('// ---- engine body end');
  assert(a >= 0 && b > a, 'engine body markers missing');
  return src.slice(a, b);
}
test('12 no hidden inputs', () => {
  const body = engineBody().replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const banned = ['Date', 'performance', 'Math.random', 'crypto', 'process', 'require', 'window', 'globalThis', 'self.',
    'document', 'fetch', 'XMLHttpRequest', 'localStorage', 'sessionStorage', 'setTimeout', 'setInterval', 'navigator', 'import(', 'eval(', 'Function('];
  for (const w of banned) assert(!body.includes(w), `engine body mentions ${w}`);
  // separate processes, same inputs
  const prog = `const fs=require('fs');const E=require(${JSON.stringify(ENGINE_PATH)});const B=E.load_bundle(fs.readFileSync(${JSON.stringify(BUNDLE_PATH)},'utf8'));` +
    `const P=JSON.parse(fs.readFileSync(0,'utf8'));const out=P.map(x=>{const r=E.call_v14(x.s,B,x.seed,x.coach);r.diag=null;return r;});process.stdout.write(JSON.stringify(out));`;
  const P = pool().slice(0, 50).map((x) => ({ s: x.s, coach: x.coach, seed: x.seed }));
  // Fix (job 3, Part B): the inputs go to the child on stdin; as a command-line argument they were longer than Windows allows
  const run = () => spawnSync(process.execPath, ['-e', prog], { input: JSON.stringify(P), encoding: 'utf8', maxBuffer: 1 << 28 });
  const o1 = run(), o2 = run();
  assert(o1.status === 0 && o2.status === 0, `child failed: ${o1.stderr || o2.stderr || (o1.error && o1.error.message)}`);
  assert(o1.stdout === o2.stdout && o1.stdout.length > 100, 'two processes gave different results');
  // clear errors
  const errs = [
    ['missing seed', () => E.call_v14(sit({}), B, undefined, noCoach()), /seed/],
    ['seed out of range', () => E.call_v14(sit({}), B, 4294967296, noCoach()), /seed/],
    ['null hitter id', () => { const s = sit({}); s.hitter.id = null; return E.call_v14(s, B, 1, noCoach()); }, /id/],
    ['null pitcher id', () => { const s = sit({}); s.pitcher.id = null; return E.call_v14(s, B, 1, noCoach()); }, /id/],
    ['unknown kind', () => { const s = sit({}); s.pitcher.arsenal[0].kind = 'KN'; return E.call_v14(s, B, 1, noCoach()); }, /kind/],
    ['unknown kind in the log', () => { const s = sit({ game_log: [logEntry('p1', 'h1', 'Fastball', 'XX', 'ball')] }); return E.call_v14(s, B, 1, noCoach()); }, /kind/],
    ['empty arsenal', () => { const s = sit({}); s.pitcher.arsenal = []; return E.call_v14(s, B, 1, noCoach()); }, /arsenal/],
    ['impossible count', () => E.call_v14(sit({ count: { balls: 4, strikes: 0 } }), B, 1, noCoach()), /count/],
    ['impossible outs', () => E.call_v14(sit({ outs: 3 }), B, 1, noCoach()), /outs/],
    ['impossible inning', () => E.call_v14(sit({ inning: 0 }), B, 1, noCoach()), /inning/],
    ['history with another bundle hash', () => { const s = sit({}); s.hitter.history = { by_kind: {}, all: { n: 1, O: [1, 0, 0, 0, 0, 0], E: [0.4, 0, 0.2, 0.1, 0.1, 0.2] }, bundle_hash: 'f'.repeat(64) }; return E.call_v14(s, B, 1, noCoach()); }, /bundle/],
    ['unverified bundle object', () => E.call_v14(sit({}), clone(BRAW), 1, noCoach()), /bundle/],
  ];
  for (const [nm, f, re] of errs) {
    let err = null;
    try { f(); } catch (e) { err = e; }
    assert(err && re.test(err.message), `${nm}: ${err ? err.message : 'no error'}`);
  }
  // summarize_history
  const pitches = [{ kind: 'FB', count: { balls: 0, strikes: 0 }, result: 'ball' }, { kind: 'SI', count: { balls: 1, strikes: 0 }, result: 'called' },
    { kind: 'SL', count: { balls: 1, strikes: 1 }, result: 'whiff' }];
  const h = E.summarize_history(pitches, B);
  assert(h.bundle_hash === B.hash && h.all.n === 3 && h.by_kind.Fastball.n === 2 && h.by_kind.Slider.n === 1, 'summary counts');
  const e0 = B.base['0-0'].Fastball, e1 = B.base['1-0'].Fastball;
  assert(maxDiff(h.by_kind.Fastball.E, e0.map((v, i) => v + e1[i])) < 1e-15 && h.by_kind.Fastball.O.join() === '1,0,1,0,0,0', 'summary O / E');
  return 'body search clean, 2 processes identical, 12 errors clear, summary ok';
});

// 13 ------------------------------------------------------------------------------------------------
test('13 speed (2,000 calls, 6 pitches, 120-pitch log)', () => {
  const r = rngFrom(1313);
  const cases = [];
  while (cases.length < 2000) {
    const x = randomSituation(r);
    if (gameOver(x.s)) continue;
    x.coach.spot = null;
    x.s.pitcher.arsenal = NAMES.slice(0, 6).map((nm, i) => ({ name: nm, kind: APP_KINDS[i], shape: null, velo: null, strike_grade: 6, confidence_grade: 6 }));
    x.s.game_log = [];
    for (let i = 0; i < 120; i++) { const a = pickOne(r, x.s.pitcher.arsenal); x.s.game_log.push(logEntry(r() < 0.8 ? 'p1' : 'p2', 'h' + ri(r, 1, 4), a.name, a.kind, pickOne(r, RESULTS))); }
    x.s.shaken_off_now = []; x.coach.off_today = [];
    cases.push(x);
  }
  const t = [];
  for (const x of cases) {
    const t0 = process.hrtime.bigint();
    E.call_v14(x.s, B, x.seed, x.coach);
    t.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  t.sort((a, b) => a - b);
  const med = t[1000], max = t[1999];
  report(`speed in Node: median ${med.toFixed(3)} ms, slowest ${max.toFixed(3)} ms per call (bar: under 2,000 ms on an iPad)`);
  assert(max < 2000, `slowest call ${max} ms`);
  assert(fs.existsSync(BENCH_PATH), 'app/engine_v14_bench.html missing');
  const html = fs.readFileSync(BENCH_PATH, 'utf8');
  const eng = fs.readFileSync(ENGINE_PATH, 'utf8');
  // job BENCH: the whole engine text and the whole bundle text, exactly as app/engine_v14_bench_build.js inlines them
  assert(html.includes('<script>\n' + eng + '\n</script>'), 'bench page does not inline the whole current engine (run node app/engine_v14_bench_build.js)');
  assert(html.includes('<script type="application/json" id="bundle">' + BTEXT + '</script>'), 'bench page does not inline the current bundle (run node app/engine_v14_bench_build.js)');
  assert(!/fetch\s*\(/.test(html) && !/<script[^>]+src=/.test(html), 'bench page fetches files');
  return `median ${med.toFixed(3)} ms, slowest ${max.toFixed(3)} ms`;
});

// 14 ------------------------------------------------------------------------------------------------
test('14 reason lines', () => {
  let mixed = 0;
  for (const [i, x] of pool().entries()) {
    const w = x.res.why;
    assert(typeof w.line === 'string' && w.line.trim().length > 0, `empty reason line (case ${i})`);
    if (drawPool(x.res.draw, x.res.why.game.decided, x.s, x.coach).length > 1) {
      mixed++;
      assert(w.mixed === true && /mix/i.test(w.line), `drawn result does not say it was mixed: "${w.line}" (case ${i})`);
    } else assert(w.mixed === false, `single close call marked mixed (case ${i})`);
  }
  return `${mixed} of 2,000 drawn`;
});

// 15 ------------------------------------------------------------------------------------------------
test('15 bundle checks on load', () => {
  const ok = E.load_bundle(BTEXT);
  assert(ok.hash === BRAW.hash, 'real bundle did not load');
  const swapped = BTEXT.replace('"outcomes": [\n  "ball",\n  "hbp",', '"outcomes": [\n  "hbp",\n  "ball",');
  assert(swapped !== BTEXT, 'test could not build a swapped-outcome bundle');
  let err = null;
  try { E.load_bundle(swapped); } catch (e) { err = e; }
  assert(err && /outcome/.test(err.message), `swapped outcomes not refused: ${err && err.message}`);
  const tampered = BTEXT.replace(/("p2_ball": )(-?[0-9.]+)/, (m, a, b) => a + String(Number(b) + 0.001));
  assert(tampered !== BTEXT, 'test could not tamper a number');
  err = null;
  try { E.load_bundle(tampered); } catch (e) { err = e; }
  assert(err && /hash/.test(err.message), `tampered bundle not refused: ${err && err.message}`);
  return 'real bundle loads; swapped outcomes and a changed number refused';
});

// 16 ------------------------------------------------------------------------------------------------
test('16 value pieces: chase in-play adjustment and wild-pitch cost', () => {
  const H = hand(B);
  const D = B.runs.D, Dpa = B.runs.Dpa, Di = B.runs.Dinplay;
  // in-play adjustment for each chase intent (no runner on: no wild-pitch term)
  for (const it of CHASE) {
    const s = sit({ count: { balls: 0, strikes: 1 }, outs: 2, inning: 3, we_are_home: false, score_diff: 2, hitter: Object.assign(baseSituation().hitter, { lineup_slot: 4 }) });
    const x = E.explain(s, B, 'Changeup', it);
    const L = H.we(D['0-1|2|000|heart'], 3, 'bottom', 2) - H.we(D['0-1|2|000|heart'], 3, 'bottom', 1);   // job 4: D keyed by his lineup group (contract 3.4 rev 9)
    const want = H.we(Di['2|000|heart'], 3, 'bottom', 2) - B.inplay_adj['Change-Up'][it] * L;   // slot 4 = heart
    assert(Math.abs(x.after.inplay - want) < 1e-15, `${it}: in-play ${x.after.inplay} vs ${want}`);
    const xs = E.explain(s, B, 'Changeup', 'strike');
    assert(Math.abs(xs.after.inplay - H.we(Di['2|000|heart'], 3, 'bottom', 2)) < 1e-15, 'strike in-play has an adjustment');
  }
  // wild pitch, runner on second, not ball four: normal 2-1 with 010; advanced 2-1 with 001
  let s = sit({ count: { balls: 1, strikes: 1 }, outs: 0, bases: { first: false, second: true, third: false }, inning: 2, we_are_home: true, score_diff: -1 });
  let x = E.explain(s, B, 'Slider', 'chase_down');
  let p = Math.min(B.wp.Slider, x.chances[0]);
  let want = (x.chances[0] - p) * H.we(D['2-1|0|010|any'], 2, 'top', -1) + p * H.we(D['2-1|0|001|any'], 2, 'top', -1);
  assert(Math.abs(x.ball_term - want) < 1e-15, `wild pitch, not ball four: ${x.ball_term} vs ${want}`);
  // at ball four, runner on second: normal walk -> 110; advanced then walk -> 101
  s = sit({ count: { balls: 3, strikes: 2 }, outs: 1, bases: { first: false, second: true, third: false }, inning: 2, we_are_home: true, score_diff: -1 });
  x = E.explain(s, B, 'Slider', 'chase_down');
  p = Math.min(B.wp.Slider, x.chances[0]);
  want = (x.chances[0] - p) * H.we(Dpa['1|110|any'], 2, 'top', -1) + p * H.we(Dpa['1|101|any'], 2, 'top', -1);
  assert(Math.abs(x.ball_term - want) < 1e-15, `wild pitch at ball four (runner on second): ${x.ball_term} vs ${want}`);
  // at ball four, runner on third: normal walk -> 101 no run; advanced: the run scores, then the walk -> 100
  s = sit({ count: { balls: 3, strikes: 2 }, outs: 1, bases: { first: false, second: false, third: true }, inning: 2, we_are_home: true, score_diff: -1 });
  x = E.explain(s, B, 'Slider', 'chase_down');
  p = Math.min(B.wp.Slider, x.chances[0]);
  want = (x.chances[0] - p) * H.we(Dpa['1|101|any'], 2, 'top', -1) + p * H.we(Dpa['1|100|any'], 2, 'top', -2);
  assert(Math.abs(x.ball_term - want) < 1e-15, `wild pitch at ball four (runner on third): ${x.ball_term} vs ${want}`);
  // bases loaded at ball four: normal walk forces a run (111, 1 run); advanced: the runner on third scores (011), then
  // the walk puts the batter on first (111, 1 run): the same state
  s = sit({ count: { balls: 3, strikes: 2 }, outs: 1, bases: { first: true, second: true, third: true }, inning: 2, we_are_home: true, score_diff: -1 });
  x = E.explain(s, B, 'Slider', 'chase_down');
  p = Math.min(B.wp.Slider, x.chances[0]);
  want = (x.chances[0] - p) * H.we(Dpa['1|111|any'], 2, 'top', -2) + p * H.we(Dpa['1|111|any'], 2, 'top', -2);
  assert(Math.abs(x.ball_term - want) < 1e-15, `wild pitch at ball four (bases loaded): ${x.ball_term} vs ${want}`);
  // no runner on: no wild-pitch term
  s = sit({ count: { balls: 1, strikes: 1 } });
  x = E.explain(s, B, 'Slider', 'chase_down');
  assert(Math.abs(x.ball_term - x.chances[0] * H.we(D['2-1|0|000|any'], 1, 'top', 0)) < 1e-15, 'wild-pitch term with nobody on');
  // a strike call never gets the wild-pitch term
  s = sit({ count: { balls: 1, strikes: 1 }, bases: { first: false, second: false, third: true } });
  x = E.explain(s, B, 'Slider', 'strike');
  assert(Math.abs(x.ball_term - x.chances[0] * H.we(D['2-1|0|001|any'], 1, 'top', 0)) < 1e-15, 'wild-pitch term on a strike call');
  return 'in-play adjustment x3, wild pitch: not ball four, ball four with runner on 2nd / 3rd / loaded, nobody on, strike call';
});

// 17 ------------------------------------------------------------------------------------------------
test('17 the game changes the call only through the numbers (REPORT + code search)', () => {
  const show = (label, s) => {
    const res = E.call_v14(s, B, 17, noCoach());
    const close = res.draw.close.map((c) => `${c.pitch} ${c.intent} ${(c.weight / res.draw.close.reduce((a, d) => a + d.weight, 0) * 100).toFixed(0)}%`).join(', ');
    report(`${label}: call ${res.call.pitch} ${res.call.intent}${res.call.spot ? ' ' + res.call.spot : ''}; L ${res.why.game.run_worth.toFixed(4)}; close: ${close}; "${res.why.line}"`);
  };
  const common = { count: { balls: 3, strikes: 1 }, outs: 1, bases: { first: false, second: true, third: false } };
  show('3-1, 1 out, runner on 2nd, tie game, 7th (we home)', sit(Object.assign({}, common, { inning: 7, we_are_home: true, score_diff: 0 })));
  show('3-1, 1 out, runner on 2nd, up 8, 2nd (we home)', sit(Object.assign({}, common, { inning: 2, we_are_home: true, score_diff: 8 })));
  const common2 = { count: { balls: 1, strikes: 2 }, outs: 1, bases: { first: false, second: false, third: true } };
  show('1-2, 1 out, runner on 3rd, tie game, 7th', sit(Object.assign({}, common2, { inning: 7, we_are_home: true, score_diff: 0 })));
  show('1-2, 1 out, runner on 3rd, up 8, 2nd', sit(Object.assign({}, common2, { inning: 2, we_are_home: true, score_diff: 8 })));
  // code search: score and inning appear only in the input checks, the win-chance formula and the reason-line text
  const body = engineBody();
  const parts = body.split(/\n(?=function \w+\s*\()/);
  // job 9b: working_kinds reads the inning only for Drew's rolling two-inning shake-off window (contract 4.2 rev 15)
  const allowed = new Set(['validate_situation', 'win_context', 'reason_line', 'game_words', 'working_kinds']);
  const offenders = [];
  for (const p of parts) {
    const m = /^function (\w+)/.exec(p);
    const name = m ? m[1] : '(top level)';
    const code = p.replace(/\/\/[^\n]*/g, '');
    if (/score_diff|\.inning\b|we_are_home/.test(code) && !allowed.has(name)) offenders.push(name);
  }
  assert(offenders.length === 0, `score / inning used outside the allowed functions: ${offenders.join(', ')}`);
  assert(/function win_context\s*\(/.test(body) && /function validate_situation\s*\(/.test(body), 'expected functions not found');
  return 'score and inning read only in validate_situation, win_context and the reason-line text';
});

// 18 ------------------------------------------------------------------------------------------------
test('18 batting groups', () => {
  const G = B.groups;
  const grp = (slot, g, od) => {
    const s = sit({});
    s.hitter.lineup_slot = slot; s.hitter.opp_grades = Object.assign({ contact: null, power: null, eye: null }, g || {});
    s.on_deck = od || null;
    return E.explain(s, B, 'Fastball', 'strike');
  };
  for (const [slot, g] of [[1, 'top'], [2, 'top'], [3, 'heart'], [5, 'heart'], [6, 'bottom'], [9, 'bottom'], [20, 'bottom']]) {
    const x = grp(slot, { contact: 3, power: null, eye: 3 });
    assert(x.groups.lineup === g && x.groups.contact === g && x.groups.eye === g && x.groups.value === g, `slot ${slot}: ${JSON.stringify(x.groups)}`);
    const q = B.groups.ratio[g];
    assert(x.rho_h.every((v, i) => v === q[i]), `slot ${slot}: rho_h is not the group ratio`);
  }
  let x = grp(null, {});
  assert(x.groups.lineup === 'any' && x.rho_h.every((v) => v === 1), 'null spot must give any with ratio 1');
  for (const [k, hi, lo] of [['contact', 'contact_high', 'contact_low'], ['eye', 'eye_high', 'eye_low'], ['power', 'power_high', 'power_low']]) {
    const key = k === 'power' ? 'value' : k;
    for (const v of [4, 5]) assert(grp(7, { [k]: v }).groups[key] === G[hi], `${k} ${v} -> ${G[hi]}`);
    for (const v of [1, 2]) assert(grp(4, { [k]: v }).groups[key] === G[lo], `${k} ${v} -> ${G[lo]}`);
    for (const v of [3, null]) assert(grp(4, { [k]: v }).groups[key] === 'heart', `${k} ${v} keeps the lineup group`);
  }
  x = grp(1, { contact: 1, eye: 5 });
  const qq = [B.groups.ratio[G.eye_high][0], B.groups.ratio[G.eye_high][1], ...B.groups.ratio[G.contact_low].slice(2)];
  assert(x.rho_h.every((v, i) => v === qq[i]), 'ball and hbp from the eye group, the other four from the contact group');
  // on deck: his slot sets his group, power moves it; it changes the Dpa lookup and nothing else
  assert(grp(4, {}, { lineup_slot: 9, opp_grades: { contact: null, power: null, eye: null } }).groups.on_deck === 'bottom', 'on deck slot 9');
  assert(grp(4, {}, { lineup_slot: 9, opp_grades: { contact: 5, power: 5, eye: 5 } }).groups.on_deck === G.power_high, 'on deck power 5');
  assert(grp(4, {}, null).groups.on_deck === 'any', 'no on-deck hitter -> any');
  const H = hand(B);
  for (const c of [{ balls: 1, strikes: 1 }, { balls: 3, strikes: 2 }]) {
    const mk = (od) => { const s = sit({ count: c, outs: 1, bases: { first: false, second: true, third: false }, inning: 5, score_diff: 0 }); s.hitter.lineup_slot = 4; s.on_deck = { lineup_slot: od, opp_grades: { contact: null, power: null, eye: null } }; return E.explain(s, B, 'Fastball', 'strike'); };
    const a = mk(9), b2 = mk(3);
    assert(JSON.stringify(a.chances) === JSON.stringify(b2.chances), 'on-deck group changed the chances');
    for (const o of ['foul', 'inplay']) assert(a.after[o] === b2.after[o], `on-deck group changed the worth after ${o}`);
    assert(Math.abs(a.after.hbp - H.we(B.runs.Dpa['1|110|bottom'], 5, 'top', 0)) < 1e-15 && Math.abs(b2.after.hbp - H.we(B.runs.Dpa['1|110|heart'], 5, 'top', 0)) < 1e-15, 'hbp does not use Dpa with the on-deck group');
    if (c.balls === 3) {
      assert(Math.abs(a.after.ball - H.we(B.runs.Dpa['1|110|bottom'], 5, 'top', 0)) < 1e-15 && Math.abs(b2.after.ball - H.we(B.runs.Dpa['1|110|heart'], 5, 'top', 0)) < 1e-15, 'walk does not use Dpa with the on-deck group');
      assert(Math.abs(a.after.called - H.we(B.runs.Dpa['2|010|bottom'], 5, 'top', 0)) < 1e-15, 'strike three does not use Dpa with the on-deck group');
    } else {
      assert(a.after.ball === b2.after.ball && a.after.called === b2.after.called, 'on-deck group changed a ball or strike inside the at-bat');
    }
  }
  // REPORT: first base open, a heart hitter up: what a walk costs with a bottom versus a heart hitter on deck
  for (const od of [9, 4]) {
    const s = sit({ count: { balls: 3, strikes: 1 }, outs: 1, bases: { first: false, second: true, third: false }, inning: 6, we_are_home: true, score_diff: 0 });
    s.hitter.lineup_slot = 4;
    s.on_deck = { lineup_slot: od, opp_grades: { contact: null, power: null, eye: null } };
    const e = E.explain(s, B, 'Fastball', 'strike');
    report(`walk cost, heart hitter up, 3-1, 1 out, runner on 2nd, tie, 6th, ${od === 9 ? 'bottom (9-hole)' : 'heart (4-hole)'} on deck: ` +
      `${(100 * (e.win_chance_now - e.after.ball)).toFixed(2)} points of winning chance (${(e.win_chance_now * 100).toFixed(2)}% -> ${(e.after.ball * 100).toFixed(2)}%)`);
  }
  return 'lineup groups, grades, null spot, on deck';
});

// 19 ------------------------------------------------------------------------------------------------
// Job 6 (spec rev 13, Drew after job 5): check 7 accepted within the close margin (inplay_adj <= +0.010 runs); check 10 =
// wherever a walk beats the best call, the result shows the walk option with at least one reason (the list is reported).
// Job 5 (spec rev 12): check 7 = chase pitches don't get hit harder (inplay_adj <= 0); check 10 reports, and does not
// check, the last-inning intentional-walk spots (Drew, Dec 5). Nothing else changed.
// Job 4, Part 5: coach-logic checks (spec 7, rev 11). Checks, not rules: when one fails, the cause is found in the data
// or the math; the engine is never changed to force the answer and the check is never changed to fit the engine.
// Set-up = the job 3 read-through's default (v14/job3/readthrough.js) unless a line says otherwise.
test('19 coach-logic checks', () => {
  const P = (name, kind, sg, cg) => ({ name, kind, shape: null, velo: null, strike_grade: sg, confidence_grade: cg });
  const ARS3 = () => [P('Fastball', 'FB', 6, 5), P('Curveball', 'CB', 5, 6), P('Changeup', 'CH', 5, 5)];
  const ARS_SL = () => [P('Fastball', 'FB', 6, 5), P('Slider', 'SL', 5, 6), P('Changeup', 'CH', 5, 5)];
  const lg = (name, kind, result) => ({ pitcher_id: 'p1', hitter_id: 'h-earlier', pitch: name, kind, result, source: 'engine', shaken_off: [] });
  const today = (name, kind, strikes, balls) => {
    const out = [];
    for (let i = 0; i < strikes; i++) out.push(lg(name, kind, ['called', 'foul', 'whiff', 'inplay'][i % 4]));
    for (let i = 0; i < balls; i++) out.push(lg(name, kind, 'ball'));
    return out;
  };
  const S = (o) => {
    const s = {
      count: { balls: 0, strikes: 0 }, outs: 0, bases: { first: false, second: false, third: false }, inning: 3, we_are_home: true, score_diff: 0,
      hitter: { id: 'h1', hand: 'R', lineup_slot: 5, opp_grades: { contact: null, power: null, eye: null }, history: null,
        taps: { late_fastball: false, out_front_offspeed: false, crowds_plate: false } },
      on_deck: { lineup_slot: 6, opp_grades: { contact: null, power: null, eye: null } },
      pitcher: { id: 'p1', hand: 'R', arsenal: ARS3(), history: null },
      game_log: today('Fastball', 'FB', 9, 6).concat(today('Curveball', 'CB', 3, 3), today('Changeup', 'CH', 2, 2)),
      shaken_off_now: [],
    };
    for (const k of Object.keys(o)) { if (k === 'hitter') Object.assign(s.hitter, o.hitter); else s[k] = o[k]; }
    return s;
  };
  const bs = (f, s2, t) => ({ first: f, second: s2, third: t });
  const cnt = (b, k) => ({ balls: b, strikes: k });
  const tot = (r) => r.draw.close.reduce((a, c) => a + c.weight, 0);
  const closeTxt = (r) => r.draw.close.map((c) => `${c.pitch} ${c.intent} ${(100 * c.weight / tot(r)).toFixed(0)}%`).join(', ');
  const best = (r) => {                                           // the best legal call (highest value; lowest in a decided game)
    const lv = r.values.filter((v) => v.legal);
    return lv.reduce((a, v) => ((r.why.game.decided ? v.value < a.value : v.value > a.value) ? v : a));
  };
  const fails = [];
  const check = (n, ok, what) => { if (!ok) fails.push(`${n}: ${what}`); };
  const strikeEverySeed = (n, label, s) => {
    const r = E.call_v14(s, B, 1, noCoach());
    const bad = r.draw.close.filter((c) => c.intent !== 'strike');
    let seedBad = 0;
    for (let seed = 0; seed < 500; seed++) if (E.call_v14(s, B, seed * 2654435761 >>> 0, noCoach()).call.intent !== 'strike') seedBad++;
    report(`19.${n} ${label}: close: ${closeTxt(r)}; best ${best(r).pitch} ${best(r).intent}`);
    check(n, bad.length === 0 && seedBad === 0, `${label}: non-strike calls in the close list: ${bad.map((c) => c.pitch + ' ' + c.intent).join(', ')} (${seedBad} of 500 seeds drew one)`);
  };
  // 1-3: full counts in close late games
  strikeEverySeed(1, '3-2, bases loaded, 2 outs, tie, 7th, home', S({ count: cnt(3, 2), outs: 2, bases: bs(true, true, true), inning: 7 }));
  strikeEverySeed(2, '3-2, bases loaded, 1 out, down 1, 6th', S({ count: cnt(3, 2), outs: 1, bases: bs(true, true, true), inning: 6, score_diff: -1 }));
  strikeEverySeed(3, '3-2, 1st and 2nd, 2 outs, up 1, bottom 7th, away', S({ count: cnt(3, 2), outs: 2, bases: bs(true, true, false), inning: 7, we_are_home: false, score_diff: 1 }));
  // 4: REPORT only
  { const r = E.call_v14(S({ count: cnt(3, 2), outs: 2, inning: 3 }), B, 1, noCoach());
    report(`19.4 REPORT 3-2, bases empty, 2 outs, tie, 3rd: call ${r.call.pitch} ${r.call.intent}; close: ${closeTxt(r)}`); }
  // 5: 0-2, bases empty, 1 out: a chase call is among the close calls
  { const r = E.call_v14(S({ count: cnt(0, 2), outs: 1 }), B, 1, noCoach());
    report(`19.5 0-2, bases empty, 1 out: close: ${closeTxt(r)}`);
    check(5, r.draw.close.some((c) => c.intent !== 'strike'), `0-2: no chase call in the close list (${closeTxt(r)})`); }
  // 6 and 7: every kind, every count; chances of each call (explain works out a call whether or not it is legal)
  const ALL6 = [P('Fastball', 'FB', 6, 5), P('Sinker', 'SI', 6, 5), P('Cutter', 'FC', 6, 5), P('Slider', 'SL', 5, 6), P('Curveball', 'CB', 5, 6), P('Changeup', 'CH', 5, 5)];
  let n6 = 0, n7 = 0;
  for (let b = 0; b <= 3; b++) {
    for (let k = 0; k <= 2; k++) {
      const s = S({ count: cnt(b, k), pitcher: { id: 'p1', hand: 'R', arsenal: ALL6, history: null } });
      for (const a of ALL6) {
        const st = E.explain(s, B, a.name, 'strike');
        for (const it of CHASE) {
          const ch = E.explain(s, B, a.name, it);
          if (b === 3) { n6++; check(6, ch.chances[0] > st.chances[0], `${b}-${k} ${a.name} ${it}: ball ${ch.chances[0].toFixed(4)} not above strike's ${st.chances[0].toFixed(4)}`); }
        }
      }
    }
  }
  // 7 (Drew, Dec 5, spec rev 12; accepted after job 5, spec rev 13): no chase pitch is hit meaningfully harder. In the
  // engine's own terms (contract 3.4): the chase call's in-play term is Dinplay minus inplay_adj x L, the strike call's is
  // Dinplay, so inplay_adj <= +0.010 runs (the close margin) for every kind and chase intent.
  for (const kn of B.kinds) {
    for (const it of CHASE) {
      n7++;
      const adj = B.inplay_adj[kn][it];
      check(7, adj <= B.settings.close_runs, `${kn} ${it}: inplay_adj ${adj >= 0 ? '+' : ''}${adj.toFixed(4)} runs, above the ${B.settings.close_runs}-run close margin (a ball in play off this chase call is hit meaningfully harder)`);
    }
  }
  report(`19.7 inplay_adj (runs): ${B.kinds.map((kn) => kn + ' ' + CHASE.map((it) => it.replace('chase_', '') + ' ' + B.inplay_adj[kn][it].toFixed(4)).join(' ')).join('; ')}`);
  // 8 and 9: 3-1, runner on first, 1 out, tie: what is landing today decides
  { const r = E.call_v14(S({ count: cnt(3, 1), outs: 1, bases: bs(true, false, false), game_log: today('Fastball', 'FB', 10, 2).concat(today('Curveball', 'CB', 2, 4), today('Changeup', 'CH', 2, 2)) }), B, 1, noCoach());
    report(`19.8 3-1, FB 10 of 12, CB 2 of 6: best ${best(r).pitch} ${best(r).intent}; close: ${closeTxt(r)}`);
    check(8, best(r).pitch === 'Fastball', `best is ${best(r).pitch}, not the fastball`); }
  { const r = E.call_v14(S({ count: cnt(3, 1), outs: 1, bases: bs(true, false, false), pitcher: { id: 'p1', hand: 'R', arsenal: ARS_SL(), history: null },
      game_log: today('Fastball', 'FB', 3, 7).concat(today('Slider', 'SL', 8, 1), today('Changeup', 'CH', 2, 2)) }), B, 1, noCoach());
    report(`19.9 3-1, SL 8 of 9, FB 3 of 10: best ${best(r).pitch} ${best(r).intent}; close: ${closeTxt(r)}`);
    check(9, best(r).pitch === 'Slider', `best is ${best(r).pitch}, not the slider`); }
  // 10 (Drew after job 5, spec rev 13 / contract rev 11): heart hitter up (3-hole), heart on deck (4-hole), first base
  // open. The intentional-walk spots are correct baseball, and the engine never calls a walk; wherever the walk beats the
  // best call, the result shows the walk option (4.4a) with at least one reason. The list of such states is reported.
  let n10 = 0, worst10 = null;
  const ahead10 = [];
  for (const c of [cnt(3, 0), cnt(3, 1), cnt(3, 2)]) {
    for (const base of [bs(false, false, false), bs(false, true, false), bs(false, false, true), bs(false, true, true)]) {
      for (let outs = 0; outs <= 2; outs++) {
        for (let inn = 1; inn <= 7; inn++) {
          for (const home of [true, false]) {
            for (let sd = -3; sd <= 3; sd++) {
              if (!home && inn >= 7 && sd < 0) continue;                              // game over
              const s = S({ count: c, outs, bases: base, inning: inn, we_are_home: home, score_diff: sd, hitter: { lineup_slot: 3 }, on_deck: { lineup_slot: 4, opp_grades: {} } });
              const r = E.call_v14(s, B, 1, noCoach());
              const dec = r.why.game.decided;
              const walk = E.explain(s, B, 'Fastball', 'strike').after.ball;          // ball four at 3-x = the walk
              const bv = best(r).value;                                              // the best legal call
              const gain = dec ? bv - walk : walk - bv;                               // > 0: the walk is better for us
              const txt = `${c.balls}-${c.strikes}, ${outs} out, bases ${base.first ? 1 : 0}${base.second ? 1 : 0}${base.third ? 1 : 0}, inning ${inn} ${home ? 'home' : 'away'}, diff ${sd}`;
              n10++;
              if (!worst10 || gain > worst10.gain) worst10 = { gain, txt };
              if (gain > 0) {
                const wo = r.walk_option;
                ahead10.push({ txt, wo });
                check(10, !!wo && Array.isArray(wo.reasons) && wo.reasons.length >= 1, `walk beats the best call by ${gain.toExponential(2)} at ${txt}, but ${wo ? 'the walk option has no reason' : 'no walk option is shown'}`);
              }
            }
          }
        }
      }
    }
  }
  report(`19.10 ${n10} states; walk minus best call, largest: ${worst10.gain.toExponential(3)} (${worst10.txt})`);
  report(`19.10 the walk beats the best call in ${ahead10.length} state(s)${ahead10.length ? ':' : ''}`);
  for (const x of ahead10) report(`19.10   ${x.txt}: better_by ${x.wo ? x.wo.better_by.toFixed(3) : 'n/a'}; reasons: ${x.wo ? x.wo.reasons.join(' | ') : 'none'}`);
  // 11: up 11 in the 7th: decided; close list of 4 or fewer; no chase drawn at 1-1 unless it is also the best by expected runs
  { const s = S({ count: cnt(1, 1), outs: 1, bases: bs(true, false, false), inning: 7, score_diff: 11 });
    const r = E.call_v14(s, B, 1, noCoach());
    report(`19.11 up 11 in the 7th, 1-1: decided ${r.why.game.decided}; L ${r.why.game.run_worth.toExponential(3)}; close: ${closeTxt(r)}; best ${best(r).pitch} ${best(r).intent}`);
    check(11, r.why.game.decided === true, 'up 11 in the 7th is not a decided game');
    check(11, r.draw.close.length <= 4, `close list has ${r.draw.close.length} calls`);
    const bb = best(r);
    for (let seed = 0; seed < 500; seed++) {
      const x = E.call_v14(s, B, seed * 2654435761 >>> 0, noCoach());
      if (x.call.intent !== 'strike' && !(x.call.pitch === bb.pitch && x.call.intent === bb.intent)) { check(11, false, `seed ${seed} drew ${x.call.pitch} ${x.call.intent}, not the best by expected runs`); break; }
    }
  }
  // 12: up 2, bottom 7th, we are away, bases empty, 0-0: attack with a strike
  strikeEverySeed(12, 'up 2, bottom 7th, away, bases empty, 0-0', S({ count: cnt(0, 0), inning: 7, we_are_home: false, score_diff: 2 }));
  const rep = (label, s) => { const r = E.call_v14(s, B, 1, noCoach()); report(`19.12 REPORT ${label}: call ${r.call.pitch} ${r.call.intent}; close: ${closeTxt(r)}; "${r.why.line}"`); };
  rep('3-1, runner on 2nd, 1 out, tie, 7th, home', S({ count: cnt(3, 1), outs: 1, bases: bs(false, true, false), inning: 7 }));
  rep('3-1, runner on 2nd, 1 out, up 8, 2nd, home', S({ count: cnt(3, 1), outs: 1, bases: bs(false, true, false), inning: 2, score_diff: 8 }));
  rep('2-1, runner on 2nd, 2 outs, 6th, tie; 8-hole power 5, 9-hole on deck', S({ count: cnt(2, 1), outs: 2, bases: bs(false, true, false), inning: 6, hitter: { lineup_slot: 8, opp_grades: { contact: null, power: 5, eye: null } }, on_deck: { lineup_slot: 9, opp_grades: {} } }));
  rep('1-2, nobody on, 0 outs, 3rd, tie; leadoff contact 5', S({ count: cnt(1, 2), hitter: { lineup_slot: 1, opp_grades: { contact: 5, power: null, eye: null } }, on_deck: { lineup_slot: 2, opp_grades: {} } }));
  if (fails.length) {
    const byN = {};
    for (const f of fails) { const n = f.split(':')[0]; (byN[n] = byN[n] || []).push(f); }
    for (const n of Object.keys(byN)) for (const f of byN[n].slice(0, 6)) report(`19 FAILED CHECK ${f}${byN[n].length > 6 && f === byN[n][5] ? ` (+${byN[n].length - 6} more)` : ''}`);
    throw new Error(`coach-logic checks failed: ${Object.keys(byN).map((n) => `${n} (${byN[n].length})`).join(', ')}`);
  }
  return `12 checks: ${n6} three-ball chase/strike pairs, ${n7} kind x chase-intent in-play adjustments, ${n10} walk states (${ahead10.length} with the walk ahead, each showing the walk option)`;
});

// 20 ------------------------------------------------------------------------------------------------
// Job 6 (contract rev 11, 4.4a): the walk option. Shown when putting the hitter on is worth at least the best call minus
// the close margin; information only, never the call.
test('20 the walk option', () => {
  const P = (name, kind, sg, cg) => ({ name, kind, shape: null, velo: null, strike_grade: sg, confidence_grade: cg });
  // the set-up of test 19's check 10: heart hitter up (3-hole), heart on deck (4-hole), job 3's default arsenal and log
  const lg = (name, kind, result) => ({ pitcher_id: 'p1', hitter_id: 'h-earlier', pitch: name, kind, result, source: 'engine', shaken_off: [] });
  const today = (name, kind, strikes, balls) => {
    const out = [];
    for (let i = 0; i < strikes; i++) out.push(lg(name, kind, ['called', 'foul', 'whiff', 'inplay'][i % 4]));
    for (let i = 0; i < balls; i++) out.push(lg(name, kind, 'ball'));
    return out;
  };
  const S = (o) => Object.assign({
    count: { balls: 0, strikes: 0 }, outs: 0, bases: { first: false, second: false, third: false }, inning: 3, we_are_home: true, score_diff: 0,
    hitter: { id: 'h1', hand: 'R', lineup_slot: 3, opp_grades: { contact: null, power: null, eye: null }, history: null,
      taps: { late_fastball: false, out_front_offspeed: false, crowds_plate: false } },
    on_deck: { lineup_slot: 4, opp_grades: { contact: null, power: null, eye: null } },
    pitcher: { id: 'p1', hand: 'R', arsenal: [P('Fastball', 'FB', 6, 5), P('Curveball', 'CB', 5, 6), P('Changeup', 'CH', 5, 5)], history: null },
    game_log: today('Fastball', 'FB', 9, 6).concat(today('Curveball', 'CB', 3, 3), today('Changeup', 'CH', 2, 2)),
    shaken_off_now: [],
  }, o);
  const bestLegal = (r) => r.values.filter((v) => v.legal).reduce((a, v) => ((r.why.game.decided ? v.value < a.value : v.value > a.value) ? v : a));
  const LINE = /Win chance (\d+\.\d)% if walked vs (\d+\.\d)% pitching to him\./;
  const lineOk = (wo) => LINE.test(wo.line) && wo.reasons.length >= 1 && wo.reasons.every((x) => wo.line.includes(x));
  const msgs = [];
  const shown = [];
  // 1-2: the two last-inning spots from job 5
  const spot = (n, label, s, mustReason) => {
    const r = E.call_v14(s, B, 1, noCoach());
    const wo = r.walk_option;
    assert(wo, `20.${n} ${label}: no walk option`);
    assert(wo.reasons.some((x) => x.startsWith(mustReason)), `20.${n} ${label}: reasons ${JSON.stringify(wo.reasons)} lack "${mustReason}"`);
    // the two win chances in the line are the walk's and the best call's (contract 3.4 walk outcome; 4.2 best)
    const x = E.explain(s, B, 'Fastball', 'strike');
    const m = LINE.exec(wo.line);
    assert(m && m[1] === (100 * x.after.hbp).toFixed(1) && m[2] === (100 * bestLegal(r).value).toFixed(1), `20.${n} win chances in the line: "${wo.line}"`);
    assert(Math.abs(wo.better_by - 100 * (x.after.hbp - bestLegal(r).value)) < 1e-12, `20.${n} better_by ${wo.better_by}`);
    shown.push(wo);
    report(`20.${n} ${label}: call ${r.call.pitch} ${r.call.intent}; better_by ${wo.better_by.toFixed(3)} points; "${wo.line}"`);
  };
  spot(1, 'bottom 7th, away, tie, runner on 3rd, 0 out, 3-0', S({ count: { balls: 3, strikes: 0 }, bases: { first: false, second: false, third: true }, inning: 7, we_are_home: false, score_diff: 0 }), 'Winning (or tying) run is already on third');
  spot(2, 'bottom 7th, away, up 1, runners on 2nd and 3rd, 0 out, 3-0', S({ count: { balls: 3, strikes: 0 }, bases: { first: false, second: true, third: true }, inning: 7, we_are_home: false, score_diff: 1 }), 'Loads the bases');
  // 3: 3rd inning, tie, nobody on, 0-0: no walk option
  { const r = E.call_v14(S({}), B, 1, noCoach());
    assert(r.walk_option === null, `20.3 3rd inning, tie, nobody on, 0-0: walk option ${JSON.stringify(r.walk_option)}`); }
  // 4: the walk option never changes call, draw or runner_up. A test-only copy of the engine with the option switched off.
  const src = fs.readFileSync(ENGINE_PATH, 'utf8');
  const ON = 'var walkOpt = walk_option(prep, s, b, lc, vals, bi);';
  assert(src.split(ON).length === 2, 'test-only copy: the walk option line was not found exactly once');
  const mod = { exports: {} };
  new Function('module', 'exports', src.replace(ON, 'var walkOpt = null;'))(mod, mod.exports);
  const Eoff = mod.exports, Boff = Eoff.load_bundle(BTEXT);
  const r = rngFrom(20261205);                                     // test 1's 20,000 random situations
  let compared = 0, withOpt = 0, decidedOpt = 0;
  const reasonCount = {};
  for (let i = 0; i < 20000; i++) {
    const { s, coach, seed } = randomSituation(r);
    if (gameOver(s)) continue;
    if (coach.spot && CHASE.includes(coach.spot) && STRIKE_ONLY.has(cnt(s)) && !(coach.pitch_around && !s.bases.first)) continue;
    const on = E.call_v14(s, B, seed, coach), off = Eoff.call_v14(s, Boff, seed, coach);
    assert(off.walk_option === null, 'test-only copy still shows a walk option');
    for (const k of ['call', 'draw', 'runner_up', 'values']) assert(JSON.stringify(on[k]) === JSON.stringify(off[k]), `the walk option changed ${k} (case ${i})`);
    compared++;
    if (on.walk_option) {
      withOpt++;
      if (on.why.game.decided) decidedOpt++;
      shown.push(on.walk_option);
      for (const x of on.walk_option.reasons) reasonCount[x] = (reasonCount[x] || 0) + 1;
      if (!on.walk_option.reasons.length) reasonCount['(no reason)'] = (reasonCount['(no reason)'] || 0) + 1;
    }
  }
  report(`20.4 ${compared} situations compared; call, draw, runner_up and values identical with the option off. Walk option shown in ${withOpt} (${decidedOpt} in decided games); reasons: ${Object.keys(reasonCount).map((k) => `${k.split(':')[0]} ${reasonCount[k]}`).join('; ') || 'none'}`);
  // 5: every line names both win chances and at least one reason
  const bad = shown.filter((wo) => !lineOk(wo));
  assert(bad.length === 0, `${bad.length} of ${shown.length} walk-option lines lack both win chances or a reason, e.g. "${bad.length ? bad[0].line : ''}"`);
  msgs.push(`2 spots shown, 3rd-inning 0-0 absent, ${compared} compared, ${withOpt} with the option, ${shown.length} lines checked`);
  return msgs.join('; ');
});

// ================================================================================================== job 9 (contract rev 14)
// Setups, profiles and doors (Drew, Dec 7). A fixture bundle is the real one with fields changed, rehashed the way the
// engine checks it (canonical JSON of the file's own text, sorted keys, no spaces).
const crypto = require('crypto');
function sortedJSON(o) {
  if (Array.isArray(o)) return '[' + o.map(sortedJSON).join(',') + ']';
  if (o && typeof o === 'object') return '{' + Object.keys(o).sort().map((k) => JSON.stringify(k) + ':' + sortedJSON(o[k])).join(',') + '}';
  return JSON.stringify(o);
}
function fixtureBundle(edit) {
  const o = clone(BRAW);
  delete o.hash;
  edit(o);
  o.hash = crypto.createHash('sha256').update(sortedJSON(o)).digest('hex');
  return JSON.stringify(o);
}
const FBK = ['FB', 'SI', 'FC'], OFFK = ['SL', 'CB', 'CH'];
const aimEntry = (pid, hid, name, kind, result, aim) => logEntry(pid, hid, name, kind, result, { aim });
const termsOf = (s, b, name, it) => E.explain(s, b, name, it).setup.terms;

// 21 ------------------------------------------------------------------------------------------------
test('21 a close call that finishes a setup is picked (fastball up, then the off-speed pitch below the zone)', () => {
  let found = 0, tried = 0;
  for (const c of ['0-1', '0-2', '1-1', '1-2', '2-2', '3-2', '1-0', '2-1']) for (let outs = 0; outs < 3; outs++) for (const inning of [1, 4, 6, 7]) for (const diff of [-2, 0, 1, 3]) {
    const [bb, ss] = c.split('-').map(Number);
    const s = sit({ count: { balls: bb, strikes: ss }, outs, inning, score_diff: diff });
    s.pitcher.arsenal = [{ name: 'Fastball', kind: 'FB', shape: null, velo: null, strike_grade: null, confidence_grade: null },
      { name: 'Curveball', kind: 'CB', shape: null, velo: null, strike_grade: null, confidence_grade: null }];
    // the at-bat so far, ending with a fastball aimed up (the replay reaches the count)
    s.game_log = [];
    for (let i = 0; i < bb; i++) s.game_log.push(logEntry('p1', 'h1', 'Curveball', 'CB', 'ball'));
    for (let i = 0; i < ss - 1; i++) s.game_log.push(logEntry('p1', 'h1', 'Curveball', 'CB', 'foul'));
    s.game_log.push(aimEntry('p1', 'h1', 'Fastball', 'FB', ss > 0 ? 'called' : 'ball', { intent: 'strike', spot: 'up' }));
    if (ss === 0) s.game_log.splice(0, 1);
    tried++;
    const r = E.call_v14(s, B, 1, noCoach());
    const fin = r.draw.close.filter((x) => x.finishes.length);
    if (r.draw.close.length < 2 || fin.length !== 1 || !(fin[0].pitch === 'Curveball' && fin[0].intent === 'chase_down')) continue;
    for (const seed of [1, 2, 3, 99, 12345, 4000000000]) {
      const q = E.call_v14(s, B, seed, noCoach());
      assert(q.call.pitch === 'Curveball' && q.call.intent === 'chase_down' && q.draw.among === 'finishes', `seed ${seed}: call ${callKey(q.call)} (${c})`);
      assert(q.why.setup.finishes === 's1_base_chase_down', `finishes ${q.why.setup.finishes}`);
      assert(typeof q.why.setup.line === 'string' && q.why.setup.line.startsWith('Finishes the setup'), `label "${q.why.setup.line}"`);
    }
    found++;
  }
  assert(found >= 1, `no situation (of ${tried}) with exactly one finishing call (an off-speed chase_down) among several close calls`);
  return `${found} of ${tried} situations had exactly one finishing call; it was picked on every seed and labelled s1_base_chase_down`;
});

// 22 ------------------------------------------------------------------------------------------------
test('22 an untagged fastball strike: no door, no spot and it starts neither setup 1 nor 2; the front door aims it in, it starts setup 2, door label (rev 17)', () => {
  let same = 0, door = 0;
  // job 9b: 2-1 dropped (no setup starts there, rev 15); 0-0 in its place
  for (const [hand, fbKind] of [['R', 'FB'], ['L', 'SI']]) for (let outs = 0; outs < 3; outs++) for (const c of ['0-0', '0-1', '1-1', '1-0']) for (let seed = 1; seed <= 40; seed++) {
    const [bb, ss] = c.split('-').map(Number);
    const s = sit({ count: { balls: bb, strikes: ss }, outs });
    s.hitter.hand = hand;                                      // pitcher R: R = same side, L = opposite
    s.pitcher.arsenal = [{ name: 'Heater', kind: fbKind, shape: null, velo: null, strike_grade: null, confidence_grade: null },
      { name: 'Slider', kind: 'SL', shape: null, velo: null, strike_grade: null, confidence_grade: null }];
    const r = E.call_v14(s, B, seed, noCoach());
    if (!(r.call.pitch === 'Heater' && r.call.intent === 'strike')) continue;
    const st = r.draw.close.find((x) => callKey(x) === callKey(r.call)).starts;
    const isDoor = fbKind === 'SI' && hand === 'L' && ['0-1', '0-2', '1-1', '1-2', '2-2'].includes(c);
    if (isDoor) {
      assert(r.call.spot === 'in' && r.call.spot_source === 'door' && r.why.setup.door === 'front', `opposite-side sinker at ${c}: ${r.call.spot} ${r.call.spot_source}`);
      // job 10d (rev 17): aimed in by the door, so it starts setup 2 (not 1); the label is the door sentence alone
      assert(st.includes(2) && !st.includes(1), `front-door sinker starts ${st}`);
      assert(r.why.setup.line === 'Front door sinker: starts at his hip, comes back over the inside corner.', `front-door label: ${r.why.setup.line}`);
      door++;
    } else {
      // job 10d (rev 17): untagged pitches -> no starting spot -> the aim fits neither setup 1 nor 2; this arsenal has no
      // changeup, so nothing is started and there is no start label
      assert(!st.includes(1) && !st.includes(2), `fastball strike with no spot at ${c} starts ${st}`);
      assert(r.call.spot_source !== 'setup', `fastball strike at ${c}: setup spot ${r.call.spot}`);
      assert(r.why.setup.starts === null && !/setup pitch/.test(r.why.setup.line || ''), `start label without a start: ${r.why.setup.line}`);
      same++;
    }
  }
  assert(same > 0 && door > 0, `cases: setup spot ${same}, door ${door}`);
  return `${same} fastball strikes with no setup spot and no start (untagged, rev 17), ${door} front doors that start setup 2`;
});

// 23 ------------------------------------------------------------------------------------------------
test('23 a null aim on the pitch before: setups 1, 2 and 7 never apply', () => {
  const r = rngFrom(2323);
  let n = 0;
  for (let i = 0; i < 300; i++) {
    const s = sit({ count: { balls: ri(r, 0, 3), strikes: 2 } });
    s.pitcher.arsenal = APP_KINDS.map((k, j) => ({ name: 'P' + j, kind: k, shape: null, velo: null, strike_grade: null, confidence_grade: null }));
    const prevKind = pickOne(r, FBK);
    const aim = r() < 0.5 ? null : { intent: 'strike', spot: null };
    s.game_log = [];
    for (let b = 0; b < s.count.balls; b++) s.game_log.push(logEntry('p1', 'h1', 'P3', 'SL', 'ball'));
    s.game_log.push(logEntry('p1', 'h1', 'P3', 'SL', 'called'));
    s.game_log.push(Object.assign(logEntry('p1', 'h1', 'P' + APP_KINDS.indexOf(prevKind), prevKind, 'foul'), aim === null && r() < 0.5 ? {} : { aim }));
    for (const a of s.pitcher.arsenal) for (const it of INTENTS) {
      const t = termsOf(s, B, a.name, it);
      assert(!t.some((x) => /^s[127]_/.test(x)), `aim ${JSON.stringify(aim)}: ${t.join(', ')}`);
      n++;
    }
  }
  return `${n} calls checked`;
});

// 24 ------------------------------------------------------------------------------------------------
test('24 a null or empty shape: only base terms apply', () => {
  const r = rngFrom(2424);
  let n = 0, any = 0;
  const base = new Set(B.setups.filter((t) => t.kind === 'base').map((t) => t.id));
  for (let i = 0; i < 300; i++) {
    const s = sit({ count: { balls: 0, strikes: 0 } });
    s.pitcher.arsenal = APP_KINDS.map((k, j) => ({ name: 'P' + j, kind: k, shape: r() < 0.5 ? null : '', velo: null, strike_grade: null, confidence_grade: null }));
    s.game_log = [aimEntry('p1', 'h1', 'P' + ri(r, 0, 5), pickOne(r, APP_KINDS), 'called', { intent: 'strike', spot: pickOne(r, ZONE_SPOTS) })];
    s.game_log[0].kind = s.pitcher.arsenal.find((a) => a.name === s.game_log[0].pitch).kind;
    s.count = { balls: 0, strikes: 1 };
    for (const a of s.pitcher.arsenal) for (const it of INTENTS) {
      const t = termsOf(s, B, a.name, it);
      assert(t.every((x) => base.has(x)), `${a.kind} ${it}: ${t.join(', ')}`);
      if (t.length) any++;
      n++;
    }
  }
  assert(any > 0, 'no base term ever applied');
  return `${n} calls, ${any} with base terms only`;
});

// 25 ------------------------------------------------------------------------------------------------
test('25 door spots: the five counts, opposite side only', () => {
  const seen = {};
  for (const [kind, spot, id] of [['SI', 'in', 'front'], ['SL', 'away', 'back'], ['FC', 'away', 'back']]) for (const hand of ['L', 'R']) for (const c of ['0-0', '0-1', '0-2', '1-0', '1-1', '1-2', '2-1', '2-2', '3-2']) {
    const [bb, ss] = c.split('-').map(Number);
    let got = 0;
    for (let seed = 1; seed <= 60 && got < 3; seed++) for (let outs = 0; outs < 3 && got < 3; outs++) {
      const s = sit({ count: { balls: bb, strikes: ss }, outs });
      s.hitter.hand = hand;
      s.pitcher.arsenal = [{ name: 'P', kind, shape: null, velo: null, strike_grade: null, confidence_grade: null }];
      const r = E.call_v14(s, B, seed, noCoach());
      if (r.call.intent !== 'strike') continue;
      got++;
      const isDoor = hand === 'L' && ['0-1', '0-2', '1-1', '1-2', '2-2'].includes(c);
      if (isDoor) assert(r.call.spot === spot && r.call.spot_source === 'door' && r.why.setup.door === id && r.why.setup.line.includes(id === 'front' ? 'Front door' : 'Back door'), `${kind} opp ${c}: ${r.call.spot} ${r.call.spot_source}`);
      else assert(r.call.spot_source !== 'door' && r.why.setup.door === null, `${kind} ${hand} ${c}: door given`);
      seen[`${kind}|${hand}|${c}`] = true;
    }
  }
  for (const kind of ['SI', 'SL', 'FC']) for (const c of ['0-1', '0-2', '1-1', '1-2', '2-2']) for (const hand of ['L', 'R']) assert(seen[`${kind}|${hand}|${c}`], `no strike call found for ${kind} ${hand} ${c}`);
  return `${Object.keys(seen).length} kind x side x count cells checked`;
});

// 26 ------------------------------------------------------------------------------------------------
test('26 a bundle missing setups, profiles or doors is refused with a clear error', () => {
  for (const k of ['setups', 'profiles', 'doors']) {
    const text = fixtureBundle((o) => { delete o[k]; });
    let err = null;
    try { E.load_bundle(text); } catch (e) { err = e; }
    assert(err && new RegExp('no ' + k + ' list').test(err.message), `${k}: ${err ? err.message : 'loaded'}`);
  }
  const empty = E.load_bundle(fixtureBundle((o) => { o.setups = []; o.profiles = []; o.doors = []; }));
  E.call_v14(sit({}), empty, 1, noCoach());
  return 'three missing fields refused; empty lists load';
});

// 27 ------------------------------------------------------------------------------------------------
test("27 a log whose replayed count doesn't match: setups 7 and 9 don't apply, and the result says so", () => {
  const log7 = [logEntry('p1', 'h1', 'Fastball', 'FB', 'called'), logEntry('p1', 'h1', 'Fastball', 'FB', 'foul'),
    aimEntry('p1', 'h1', 'Fastball', 'FB', 'foul', { intent: 'strike', spot: 'up' })];
  const ok7 = sit({ count: { balls: 0, strikes: 2 }, game_log: log7 });
  assert(termsOf(ok7, B, 'Fastball', 'chase_up').includes('s7_base'), 'setup 7 did not apply on a matching log');
  const bad7 = sit({ count: { balls: 1, strikes: 2 }, game_log: log7 });
  assert(!termsOf(bad7, B, 'Fastball', 'chase_up').includes('s7_base'), 'setup 7 applied on a log that misses a pitch');
  const r7 = E.call_v14(bad7, B, 1, noCoach());
  assert(r7.why.notes.some((n) => /setups 7 and 9 not used/.test(n)), 'no note');
  assert(!E.call_v14(ok7, B, 1, noCoach()).why.notes.some((n) => /setups 7 and 9/.test(n)), 'note on a matching log');
  const log9 = [logEntry('p1', 'h1', 'Slider', 'SL', 'called')];
  const ok9 = sit({ count: { balls: 0, strikes: 1 }, game_log: log9 });
  assert(termsOf(ok9, B, 'Fastball', 'strike').includes('s9_base'), 'setup 9 did not apply on a matching log');
  const bad9 = sit({ count: { balls: 0, strikes: 1 }, game_log: [logEntry('p1', 'h1', 'Fastball', 'FB', 'ball')].concat(log9) });
  bad9.game_log[0].hitter_id = 'h1';
  assert(!termsOf(bad9, B, 'Fastball', 'strike').includes('s9_base'), 'setup 9 applied on a log that does not add up');
  return 'setup 7 and 9 off on mismatched logs, on with matching ones; note shown';
});

// 28 ------------------------------------------------------------------------------------------------
test('28 20,000 random situations with random game logs: hard rules, spots, same inputs same result', () => {
  const r = rngFrom(20261207);
  const TAGS = { FB: ['rides', 'runs', 'cuts', 'straight'], SI: ['run', 'drop', 'two-seam'], FC: ['hard', 'big', 'ride'],
    SL: ['gyro', 'tight', 'sweeper', 'slurve'], CB: ['12-6', 'sweeping', 'power', 'slow'], CH: ['fade', 'drop', 'split', 'firm'] };
  let calls = 0, fin = 0, sta = 0, doors = 0, setupSpots = 0;
  for (let i = 0; i < 20000; i++) {
    const { s, coach, seed } = randomSituation(r);
    if (gameOver(s)) continue;
    const c = cnt(s);
    const paOn = coach.pitch_around && !s.bases.first;
    if (coach.spot && CHASE.includes(coach.spot) && STRIKE_ONLY.has(c) && !paOn) continue;
    s.pitcher.arsenal.forEach((a) => { a.shape = r() < 0.2 ? null : pickOne(r, TAGS[a.kind]); });
    // random aims everywhere, and this hitter's at-bat at the end of the log (sometimes with another pitcher in it)
    s.game_log.forEach((e) => { const x = r(); e.aim = x < 0.2 ? null : (x < 0.6 ? { intent: 'strike', spot: r() < 0.3 ? null : pickOne(r, ZONE_SPOTS) } : { intent: pickOne(r, CHASE), spot: null }); });
    const k = ri(r, 0, 6);
    for (let j = 0; j < k; j++) {
      const a = pickOne(r, s.pitcher.arsenal);
      s.game_log.push(logEntry(r() < 0.9 ? 'p1' : 'p2', s.hitter.id, a.name, a.kind, pickOne(r, ['ball', 'called', 'whiff', 'foul']),
        { aim: r() < 0.15 ? null : (r() < 0.6 ? { intent: 'strike', spot: pickOne(r, ZONE_SPOTS) } : { intent: pickOne(r, CHASE), spot: pickOne(r, [null].concat(CHASE)) }) }));
    }
    const res = E.call_v14(s, B, seed, coach);
    calls++;
    const it = res.call.intent;
    if (!paOn) {
      assert(!(NO_CHASE.has(c) && CHASE.includes(it)), `chase intent ${it} at ${c} (case ${i})`);
      if (STRIKE_ONLY.has(c)) {
        assert(it === 'strike', `intent ${it} at ${c} (case ${i})`);
        if (!coach.spot) assert(res.call.spot === null, `engine spot ${res.call.spot} at ${c} (case ${i})`);
      }
    } else if (!coach.spot || CHASE.includes(coach.spot)) assert(CHASE.includes(it), `pitch-around: intent ${it} (case ${i})`);
    const legal = res.values.find((v) => v.pitch === res.call.pitch && v.intent === it);
    assert(legal && legal.legal, `call not legal (case ${i})`);
    if (res.draw.among === 'finishes') fin++;
    if (res.draw.among === 'starts') sta++;
    if (res.call.spot_source === 'door') doors++;
    if (res.call.spot_source === 'setup') setupSpots++;
    const again = E.call_v14(clone(s), B, seed, clone(coach));
    assert(JSON.stringify(again) === JSON.stringify(res), `same inputs gave a different result (case ${i})`);
  }
  report(`28 REPORT ${calls} calls: draw among finishers ${fin}, among starters ${sta}; door spots ${doors}, setup spots ${setupSpots}`);
  return `${calls} calls; finishers decided ${fin}, starters ${sta}; door spots ${doors}, setup spots ${setupSpots}`;
});

// ================================================================================================== job 9b (contract rev 15)
const P9 = (name, kind, shape, sg) => ({ name, kind, shape: shape === undefined ? null : shape, velo: null, strike_grade: sg === undefined ? null : sg, confidence_grade: null });
const startsOf = (s, name, it, coach) => E.explain(s, B, name, it, coach || noCoach()).setup.starts;
const finOf = (s, name, it) => E.explain(s, B, name, it).setup.finishes;

// 29 ------------------------------------------------------------------------------------------------
test('29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game', () => {
  const ars = [P9('Fastball', 'FB'), P9('Slider', 'SL'), P9('Changeup', 'CH')];
  const s0 = (o) => { const s = sit(o); s.pitcher.arsenal = clone(ars); return s; };
  assert(startsOf(s0({ count: { balls: 1, strikes: 1 } }), 'Fastball', 'strike').length > 0, 'control: no start at 1-1');
  for (const c of ['2-0', '2-1', '3-0', '3-1']) {
    const [bb, ss] = c.split('-').map(Number);
    assert(startsOf(s0({ count: { balls: bb, strikes: ss } }), 'Fastball', 'strike').length === 0, `start at ${c}`);
  }
  const pa = s0({ count: { balls: 1, strikes: 1 } });
  assert(startsOf(pa, 'Fastball', 'chase_up', { pitch_around: true, off_today: [], spot: null }).length === 0, 'start with pitch-around in force');
  assert(startsOf(s0({ count: { balls: 1, strikes: 1 }, bases: { first: true, second: false, third: false } }), 'Fastball', 'chase_up',
    { pitch_around: true, off_today: [], spot: null }).length > 0, 'pitch-around ignored (first occupied) should not block a start');
  const dec = s0({ count: { balls: 1, strikes: 1 }, inning: 7, score_diff: 12, bases: { first: true, second: false, third: false }, outs: 1 });
  assert(E.explain(dec, B, 'Fastball', 'strike').decided && startsOf(dec, 'Fastball', 'strike').length === 0, 'start in a decided game');
  // and over random situations: no close call starts a setup in those cases
  const r = rngFrom(2929);
  let n = 0;
  for (let i = 0; i < 3000; i++) {
    const { s, coach, seed } = randomSituation(r);
    if (gameOver(s)) continue;
    const paOn = coach.pitch_around && !s.bases.first;
    if (coach.spot && CHASE.includes(coach.spot) && STRIKE_ONLY.has(cnt(s)) && !paOn) continue;
    const res = E.call_v14(s, B, seed, coach);
    if (['2-0', '2-1', '3-0', '3-1'].includes(cnt(s)) || paOn || res.why.game.decided) {
      n++;
      assert(res.draw.close.every((c) => c.starts.length === 0), `a close call starts a setup (case ${i}, ${cnt(s)}, pa ${paOn}, decided ${res.why.game.decided})`);
    }
  }
  return `fixed cases plus ${n} random situations at those counts / pitch-around / decided`;
});

// 30 ------------------------------------------------------------------------------------------------
test('30 validity: payoff available and working, setup pitch locatable', () => {
  const base = (o) => {
    const s = sit(Object.assign({ count: { balls: 1, strikes: 1 }, inning: 3 }, o || {}));
    s.pitcher.arsenal = [P9('Fastball', 'FB'), P9('Changeup', 'CH')];
    return s;
  };
  const other = (name, kind, result, inning, shaken) => logEntry('p1', 'h-other', name, kind, result, { inning, shaken_off: shaken || [] });
  const st = (s, coach) => startsOf(s, 'Fastball', 'strike', coach);
  // job 10d (rev 17): an untagged fastball strike with no spot starts setup 3 only (setup 3 has no area); the control lines read it
  assert(st(base()).includes(3), 'control: no start');
  assert(st(base(), { pitch_around: false, off_today: ['Changeup'], spot: null }).length === 0, 'start with the only payoff off today');
  assert(st(base({ shaken_off_now: ['Changeup'] })).length === 0, 'start with the only payoff shaken off on this pitch');
  const bad = [other('Changeup', 'CH', 'ball', 2), other('Changeup', 'CH', 'ball', 2), other('Changeup', 'CH', 'ball', 3), other('Changeup', 'CH', 'ball', 3)];
  const good = [other('Changeup', 'CH', 'called', 2), other('Changeup', 'CH', 'called', 2), other('Changeup', 'CH', 'foul', 3), other('Changeup', 'CH', 'whiff', 3)];
  const shakes = (inns) => inns.map((inn) => other('Fastball', 'FB', 'called', inn, ['Changeup']));
  // 3 shake-offs in innings 2-3 and thrown badly: not working
  assert(st(base({ game_log: bad.concat(shakes([2, 3, 3])) })).length === 0, 'start with the payoff shaken off 3 times in the window and thrown badly');
  // one shake-off three innings ago: only 2 in the window
  assert(st(base({ game_log: bad.concat(shakes([0 + 1, 3, 3])) })).includes(3), 'no start with only 2 shake-offs in the window');
  // a log entry without an inning counts as the current inning
  const noInn = shakes([3, 3]).concat([logEntry('p1', 'h-other', 'Fastball', 'FB', 'called', { shaken_off: ['Changeup'] })]);
  assert(st(base({ game_log: bad.concat(noInn) })).length === 0, 'an entry without an inning did not count as the current inning');
  // the shake-off on this pitch counts as the third (Drew's answer); but the shaken pitch itself is no payoff anyway, so use a second CH
  const two = base({ game_log: bad.concat(shakes([2, 3])), shaken_off_now: ['Splitter'] });
  two.pitcher.arsenal.push(P9('Splitter', 'CH'));
  assert(st(two).length === 0, 'shaken_off_now did not count toward the 3');
  // shaken off 3 times but thrown well, or never thrown: working
  assert(st(base({ game_log: good.concat(shakes([2, 3, 3])) })).includes(3), 'no start: shaken off 3 times but thrown well');
  assert(st(base({ game_log: shakes([2, 3, 3]) })).includes(3), 'no start: shaken off 3 times, never thrown');
  // only went badly, never shaken off: working
  assert(st(base({ game_log: bad })).includes(3), 'no start: thrown badly, never shaken off');
  // strike grade 4: no start; blank: start
  const g4 = base(); g4.pitcher.arsenal[0].strike_grade = 4;
  assert(st(g4).length === 0, 'start with strike grade 4');
  const g6 = base(); g6.pitcher.arsenal[0].strike_grade = 5.5;
  assert(st(g6).includes(3), 'no start with strike grade 5.5');
  return 'off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank';
});

// 31 ------------------------------------------------------------------------------------------------
test('31 contrast: speed or movement', () => {
  const s2 = (a, b, prevName, prevKind, aim, call) => {
    const s = sit({ count: { balls: 0, strikes: 1 } });
    s.pitcher.arsenal = [a, b];
    s.game_log = prevName ? [Object.assign(logEntry('p1', 'h1', prevName, prevKind, 'called'), { aim })] : [];
    if (!prevName) s.count = { balls: 1, strikes: 1 };
    return s;
  };
  const UP = { intent: 'strike', spot: 'up' };
  // SI -> CH firm: no start, no finish (setup 3)
  let s = s2(P9('Sinker', 'SI'), P9('Firm', 'CH', 'firm'));
  assert(!startsOf(s, 'Sinker', 'strike').some((n) => [1, 2, 3].includes(n)), 'SI -> CH firm started a setup');
  s = s2(P9('Sinker', 'SI'), P9('Firm', 'CH', 'firm'), 'Sinker', 'SI', UP);
  assert(E.explain(s, B, 'Firm', 'strike').setup.terms.includes('s3_base') && !finOf(s, 'Firm', 'strike').includes('s3_base'), 'SI -> CH firm finished setup 3 (or its term stopped applying)');
  // FC big -> CB power: no start, no finish (setup 1)
  s = s2(P9('Cutter', 'FC', 'big'), P9('Power', 'CB', 'power'));
  assert(!startsOf(s, 'Cutter', 'strike').some((n) => [1, 2].includes(n)), 'FC big -> CB power started a setup');
  s = s2(P9('Cutter', 'FC', 'big'), P9('Power', 'CB', 'power'), 'Cutter', 'FC', UP);
  assert(!finOf(s, 'Power', 'strike').includes('s1_base_strike'), 'FC big -> CB power finished setup 1');
  // FB rides -> CH firm: contrast (vertical)
  s = s2(P9('Fastball', 'FB', 'rides'), P9('Firm', 'CH', 'firm'), 'Fastball', 'FB', UP);
  assert(finOf(s, 'Firm', 'strike').includes('s3_base'), 'FB rides -> CH firm did not finish setup 3');
  assert(startsOf(s2(P9('Fastball', 'FB', 'rides'), P9('Firm', 'CH', 'firm')), 'Fastball', 'strike').includes(3), 'FB rides -> CH firm did not start setup 3');
  // FB -> CB and FC -> SL pass on speed
  s = s2(P9('Fastball', 'FB'), P9('Curve', 'CB'), 'Fastball', 'FB', UP);
  assert(finOf(s, 'Curve', 'strike').includes('s1_base_strike'), 'FB -> CB did not finish setup 1');
  s = s2(P9('Cutter', 'FC'), P9('Slider', 'SL'), 'Cutter', 'FC', UP);
  assert(finOf(s, 'Slider', 'strike').includes('s1_base_strike'), 'FC -> SL did not finish setup 1');
  return 'SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass';
});

// 32 ------------------------------------------------------------------------------------------------
test('32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down)', () => {
  const out = [];
  for (const [bb, wantSpot] of [[3, null], [2, 'down']]) {
    let found = false;
    // job 10p (rev 26): at 2x today the curveball's 0 of 3 today outweighs strike grade 10 against a grade-5 fastball at 3-1
    // (the best strike pitch decides there), so the search also tries the fastball's strike grade lower (5, then 4, 3, 2)
    // job 10q (rev 27): with the shared step per grade point the curveball needs a wider grade gap; the search adds grade 1
    for (const fbg of [5, 4, 3, 2, 1]) for (const sg of [9, 10, 8, 7]) for (let outs = 0; outs < 3 && !found; outs++) for (const inning of [1, 3, 5]) {
      if (found) break;
      const s = sit({ count: { balls: bb, strikes: 1 }, outs, inning });
      s.pitcher.arsenal = [P9('Fastball', 'FB', null, fbg), P9('Curve', 'CB', null, sg)];
      s.game_log = [];
      for (let i = 0; i < bb; i++) s.game_log.push(logEntry('p1', 'h1', 'Curve', 'CB', 'ball'));
      s.game_log.push(Object.assign(logEntry('p1', 'h1', 'Fastball', 'FB', 'called'), { aim: { intent: 'strike', spot: 'up' } }));
      assert(finOf(s, 'Curve', 'strike').includes('s1_base_strike'), `curveball strike after a fastball up does not finish setup 1 at ${bb}-1`);
      assert(!finOf(s, 'Curve', 'chase_down').length || bb === 3, 'chase finishes at 2-1');
      const r = E.call_v14(s, B, 1, noCoach());
      if (!r.draw.close.some((c) => c.pitch === 'Curve' && c.intent === 'strike')) continue;
      assert(r.call.pitch === 'Curve' && r.call.intent === 'strike' && r.why.setup.finishes === 's1_base_strike', `${bb}-1: call ${callKey(r.call)}`);
      assert(r.call.spot === wantSpot && (wantSpot === null || r.call.spot_source === 'setup'), `${bb}-1: spot ${r.call.spot} (${r.call.spot_source})`);
      found = true;
      out.push(`${bb}-1: ${r.call.pitch} strike, spot ${r.call.spot}`);
    }
    assert(found, `no ${bb}-1 situation with the curveball strike in the close list`);
  }
  return out.join('; ');
});

// 33 ------------------------------------------------------------------------------------------------
test('33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does', () => {
  let found = 0;
  const UP = { intent: 'strike', spot: 'up' };
  for (const c of ['0-1', '1-1', '0-2', '1-2', '2-2', '1-0']) for (let outs = 0; outs < 3; outs++) for (const inning of [2, 4, 6]) {
    const [bb, ss] = c.split('-').map(Number);
    const mk = (hid) => {
      const s = sit({ count: { balls: bb, strikes: ss }, outs, inning });
      s.hitter.id = hid;
      s.pitcher.arsenal = [P9('Fastball', 'FB'), P9('Curve', 'CB')];
      // h1's first at-bat: fastball up, curveball for a strike (finishes setup 1), in play; then another hitter
      s.game_log = [Object.assign(logEntry('p1', 'h1', 'Fastball', 'FB', 'called'), { aim: UP }),
        Object.assign(logEntry('p1', 'h1', 'Curve', 'CB', 'inplay'), { aim: { intent: 'strike', spot: 'down' } }),
        logEntry('p1', 'h7', 'Fastball', 'FB', 'inplay')];
      for (let i = 0; i < bb; i++) s.game_log.push(logEntry('p1', hid, 'Curve', 'CB', 'ball'));
      for (let i = 0; i < ss - 1; i++) s.game_log.push(logEntry('p1', hid, 'Curve', 'CB', 'foul'));
      s.game_log.push(Object.assign(logEntry('p1', hid, 'Fastball', 'FB', ss > 0 ? 'called' : 'ball'), { aim: UP }));
      if (ss === 0) s.game_log.splice(3, 1);
      return s;
    };
    const again = E.call_v14(mk('h1'), B, 1, noCoach()), fresh = E.call_v14(mk('h2'), B, 1, noCoach());
    if (!fresh.draw.close.some((x) => x.finishes.includes('s1_base_strike') || x.finishes.includes('s1_base_chase_down'))) continue;
    if (fresh.draw.close.length < 2) continue;
    assert(again.draw.used.includes(1) && !fresh.draw.used.includes(1), 'used set wrong');
    assert(fresh.draw.among === 'finishes', `other hitter: among ${fresh.draw.among}`);
    assert(again.draw.among !== 'finishes', `same hitter: setup 1 narrowed the draw again (${c})`);
    if (again.why.setup.finishes && again.why.setup.finishes.startsWith('s1')) assert(/he's seen this one/.test(again.why.setup.line), 'no "seen" label');
    found++;
  }
  assert(found > 0, 'no situation found');
  return `${found} situations: setup 1 narrows for a new hitter, not for the hitter who has seen it`;
});

// 34 ------------------------------------------------------------------------------------------------
test('34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result', () => {
  const r = rngFrom(20261208);
  const TAGS = { FB: ['rides', 'runs', 'cuts', 'straight'], SI: ['run', 'drop', 'two-seam'], FC: ['hard', 'big', 'ride'],
    SL: ['gyro', 'tight', 'sweeper', 'slurve'], CB: ['12-6', 'sweeping', 'power', 'slow'], CH: ['fade', 'drop', 'split', 'firm'] };
  let calls = 0, fin = 0, sta = 0;
  for (let i = 0; i < 20000; i++) {
    const { s, coach, seed } = randomSituation(r);
    if (gameOver(s)) continue;
    const c = cnt(s);
    const paOn = coach.pitch_around && !s.bases.first;
    if (coach.spot && CHASE.includes(coach.spot) && STRIKE_ONLY.has(c) && !paOn) continue;
    s.pitcher.arsenal.forEach((a) => { a.shape = r() < 0.2 ? null : pickOne(r, TAGS[a.kind]); });
    s.game_log.forEach((e) => {
      if (r() < 0.8) e.inning = ri(r, Math.max(1, s.inning - 3), s.inning);
      const x = r(); e.aim = x < 0.2 ? null : (x < 0.6 ? { intent: 'strike', spot: r() < 0.3 ? null : pickOne(r, ZONE_SPOTS) } : { intent: pickOne(r, CHASE), spot: null });
      if (e.pitcher_id === 'p1' && r() < 0.1) e.shaken_off = [pickOne(r, s.pitcher.arsenal).name];
    });
    const res = E.call_v14(s, B, seed, coach);
    calls++;
    const it = res.call.intent;
    if (!paOn) {
      assert(!(NO_CHASE.has(c) && CHASE.includes(it)), `chase intent ${it} at ${c} (case ${i})`);
      if (STRIKE_ONLY.has(c)) {
        assert(it === 'strike', `intent ${it} at ${c} (case ${i})`);
        if (!coach.spot) assert(res.call.spot === null, `engine spot ${res.call.spot} at ${c} (case ${i})`);
      }
    } else if (!coach.spot || CHASE.includes(coach.spot)) assert(CHASE.includes(it), `pitch-around: intent ${it} (case ${i})`);
    assert(res.values.find((v) => v.pitch === res.call.pitch && v.intent === it).legal, `call not legal (case ${i})`);
    if (res.draw.among === 'finishes') fin++;
    if (res.draw.among === 'starts') sta++;
    const again = E.call_v14(clone(s), B, seed, clone(coach));
    assert(JSON.stringify(again) === JSON.stringify(res), `same inputs gave a different result (case ${i})`);
  }
  report(`34 REPORT ${calls} calls: draw among finishers ${fin}, among starters ${sta}`);
  return `${calls} calls; finishers decided ${fin}, starters ${sta}`;
});

// ================================================================================================== job 9c (contract rev 16)
// 35 ------------------------------------------------------------------------------------------------
test('35 back to the pitch he missed beats starting a setup (0-1, whiffed at a slider earlier)', () => {
  let found = 0, door35 = 0;
  const DOOR35 = { front: 'Front door sinker: starts at his hip, comes back over the inside corner.',
    back: 'Back door: starts off the outside edge, comes back over the outside corner.' };
  for (let outs = 0; outs < 3; outs++) for (const inning of [1, 2, 3, 4, 5, 6]) for (const hand of ['R', 'L']) {
    const s = sit({ count: { balls: 0, strikes: 1 }, outs, inning });
    s.hitter.hand = hand;
    s.pitcher.arsenal = [P9('Fastball', 'FB'), P9('Slider', 'SL')];
    // his first at-bat: whiffed at a slider; another hitter; this at-bat: a fastball with no aim, called strike
    s.game_log = [logEntry('p1', 'h1', 'Slider', 'SL', 'whiff'), logEntry('p1', 'h1', 'Fastball', 'FB', 'inplay'),
      logEntry('p1', 'h5', 'Fastball', 'FB', 'inplay'), logEntry('p1', 'h1', 'Fastball', 'FB', 'called')];
    for (let seed = 1; seed <= 5; seed++) {
      const r = E.call_v14(s, B, seed, noCoach());
      const sl = r.draw.close.filter((c) => c.pitch === 'Slider'), fb = r.draw.close.filter((c) => c.pitch === 'Fastball' && c.starts.length);
      if (!sl.length || !fb.length) break;
      assert(sl.every((c) => c.missed && !c.finishes.length && !c.starts.length) && fb.every((c) => !c.missed), 'set-up wrong');
      assert(r.draw.among === 'missed' && r.call.pitch === 'Slider', `drew ${r.call.pitch} ${r.call.intent} among ${r.draw.among}`);
      // job 10p (rev 26): at 2x today a door now sets the slider's spot in some of these states; then the label is the door
      // sentence (the label order of test 41: door, else finishes, else the missed pitch, else starts); the group is still missed
      if (r.why.setup.door) { assert(r.why.setup.line === DOOR35[r.why.setup.door], `door ${r.why.setup.door}, label: ${r.why.setup.line}`); door35++; }
      else assert(r.why.setup.group === 'missed' && /Back to the pitch he missed earlier\./.test(r.why.setup.line), `label: ${r.why.setup.line}`);
      assert(r.why.setup.group === 'missed', `group ${r.why.setup.group}`);
      found++;
    }
  }
  assert(found > 0, 'no situation with a slider and a setup-starting fastball both close');
  return `${found} draws: the slider every time, labelled "Back to the pitch he missed earlier." (${door35} with a door spot, labelled with the door sentence; job 10p)`;
});

// 36 ------------------------------------------------------------------------------------------------
test('36 a call that finishes an unused setup beats one that goes back to the missed pitch', () => {
  let found = 0;
  for (let outs = 0; outs < 3; outs++) for (const inning of [1, 2, 3, 4, 5, 6]) for (const hand of ['R', 'L']) {
    const s = sit({ count: { balls: 0, strikes: 1 }, outs, inning });
    s.hitter.hand = hand;
    s.pitcher.arsenal = [P9('Fastball', 'FB'), P9('Curve', 'CB')];
    // his first at-bat: whiffed at a fastball; this at-bat: fastball aimed up, called strike (curveball now finishes setup 1)
    s.game_log = [logEntry('p1', 'h1', 'Fastball', 'FB', 'whiff'), logEntry('p1', 'h1', 'Curve', 'CB', 'inplay'),
      logEntry('p1', 'h5', 'Fastball', 'FB', 'inplay'), Object.assign(logEntry('p1', 'h1', 'Fastball', 'FB', 'called'), { aim: { intent: 'strike', spot: 'up' } })];
    for (let seed = 1; seed <= 5; seed++) {
      const r = E.call_v14(s, B, seed, noCoach());
      const finC = r.draw.close.filter((c) => c.finishes.length), misC = r.draw.close.filter((c) => c.missed && !c.finishes.length);
      if (!finC.length || !misC.length) break;
      assert(r.draw.among === 'finishes', `among ${r.draw.among}`);
      assert(finC.some((c) => callKey(c) === callKey(r.call)), `drew ${callKey(r.call)}, which does not finish a setup`);
      found++;
    }
  }
  assert(found > 0, 'no situation with both a finishing call and a missed-pitch call close');
  return `${found} draws, every one a finishing call`;
});

// 37 ------------------------------------------------------------------------------------------------
test('37 a fastball strike with untagged pitches and no door: no setup spot, it starts neither setup 1 nor 2, and the label names neither (rev 17)', () => {
  let found = 0;
  for (const c of ['0-0', '0-1', '1-0', '1-1']) for (let outs = 0; outs < 3; outs++) for (let seed = 1; seed <= 20; seed++) {
    const [bb, ss] = c.split('-').map(Number);
    const s = sit({ count: { balls: bb, strikes: ss }, outs });           // right-handed hitter: same side, no door
    s.pitcher.arsenal = [P9('Fastball', 'FB'), P9('Slider', 'SL'), P9('Changeup', 'CH')];
    const r = E.call_v14(s, B, seed, noCoach());
    if (!(r.call.pitch === 'Fastball' && r.call.intent === 'strike')) continue;
    const st = r.draw.close.find((x) => callKey(x) === callKey(r.call)).starts;
    assert(!st.includes(1) && !st.includes(2), `starts ${st}`);
    assert(r.call.spot_source !== 'setup' && r.why.setup.door === null, `spot ${r.call.spot} from ${r.call.spot_source}`);
    assert(!/fastball in|fastball up/.test(r.why.setup.line || ''), `label: ${r.why.setup.line}`);
    found++;
  }
  assert(found > 0, 'no fastball strike call found');
  return `${found} calls: no setup spot, no start of setup 1 or 2, no "fastball in" or "fastball up" label`;
});

// 38 ------------------------------------------------------------------------------------------------
test('38 20,000 random situations: hard rules, the group order, same inputs same result', () => {
  const r = rngFrom(20261209);
  const TAGS = { FB: ['rides', 'runs', 'cuts', 'straight'], SI: ['run', 'drop', 'two-seam'], FC: ['hard', 'big', 'ride'],
    SL: ['gyro', 'tight', 'sweeper', 'slurve'], CB: ['12-6', 'sweeping', 'power', 'slow'], CH: ['fade', 'drop', 'split', 'firm'] };
  let calls = 0;
  const by = { finishes: 0, missed: 0, starts: 0, all: 0 }, src = {};
  for (let i = 0; i < 20000; i++) {
    const { s, coach, seed } = randomSituation(r);
    if (gameOver(s)) continue;
    const c = cnt(s);
    const paOn = coach.pitch_around && !s.bases.first;
    if (coach.spot && CHASE.includes(coach.spot) && STRIKE_ONLY.has(c) && !paOn) continue;
    s.pitcher.arsenal.forEach((a) => { a.shape = r() < 0.3 ? null : pickOne(r, TAGS[a.kind]); });
    s.game_log.forEach((e) => {
      if (r() < 0.8) e.inning = ri(r, Math.max(1, s.inning - 3), s.inning);
      const x = r(); e.aim = x < 0.2 ? null : (x < 0.6 ? { intent: 'strike', spot: r() < 0.3 ? null : pickOne(r, ZONE_SPOTS) } : { intent: pickOne(r, CHASE), spot: null });
    });
    const res = E.call_v14(s, B, seed, coach);
    calls++;
    const it = res.call.intent;
    if (!paOn) {
      assert(!(NO_CHASE.has(c) && CHASE.includes(it)), `chase intent ${it} at ${c} (case ${i})`);
      if (STRIKE_ONLY.has(c)) {
        assert(it === 'strike', `intent ${it} at ${c} (case ${i})`);
        if (!coach.spot) assert(res.call.spot === null, `engine spot ${res.call.spot} at ${c} (case ${i})`);
      }
    } else if (!coach.spot || CHASE.includes(coach.spot)) assert(CHASE.includes(it), `pitch-around: intent ${it} (case ${i})`);
    assert(res.values.find((v) => v.pitch === res.call.pitch && v.intent === it).legal, `call not legal (case ${i})`);
    const pool = drawPool(res.draw, res.why.game.decided, s, coach);
    assert(pool.some((x) => callKey(x) === callKey(res.call)), `call outside its pool (case ${i})`);
    by[res.draw.among]++;
    src[res.call.spot_source] = (src[res.call.spot_source] || 0) + 1;
    const again = E.call_v14(clone(s), B, seed, clone(coach));
    assert(JSON.stringify(again) === JSON.stringify(res), `same inputs gave a different result (case ${i})`);
  }
  const srcTxt = Object.entries(src).map(([k, v]) => `${k} ${v}`).join(', ');
  report(`38 REPORT ${calls} calls: draw among finishers ${by.finishes}, missed pitch ${by.missed}, starters ${by.starts}, all ${by.all}; spot sources ${srcTxt}`);
  return `${calls} calls; finishes ${by.finishes}, missed ${by.missed}, starts ${by.starts}, all ${by.all}`;
});

// ================================================================================================== job 10d (contract rev 17)
// test 38's generator (its tags and aims), for tests 40, 41, 44 and 45; null when the situation is skipped
const TAGS10D = { FB: ['rides', 'runs', 'cuts', 'straight'], SI: ['run', 'drop', 'two-seam'], FC: ['hard', 'big', 'ride'],
  SL: ['gyro', 'tight', 'sweeper', 'slurve'], CB: ['12-6', 'sweeping', 'power', 'slow'], CH: ['fade', 'drop', 'split', 'firm'] };
function gen38(r) {
  const { s, coach, seed } = randomSituation(r);
  if (gameOver(s)) return null;
  const paOn = coach.pitch_around && !s.bases.first;
  if (coach.spot && CHASE.includes(coach.spot) && STRIKE_ONLY.has(cnt(s)) && !paOn) return null;
  s.pitcher.arsenal.forEach((a) => { a.shape = r() < 0.3 ? null : pickOne(r, TAGS10D[a.kind]); });
  s.game_log.forEach((e) => {
    if (r() < 0.8) e.inning = ri(r, Math.max(1, s.inning - 3), s.inning);
    const x = r(); e.aim = x < 0.2 ? null : (x < 0.6 ? { intent: 'strike', spot: r() < 0.3 ? null : pickOne(r, ZONE_SPOTS) } : { intent: pickOne(r, CHASE), spot: null });
  });
  return { s, coach, seed };
}
const UP_SPOTS = ['up', 'up_in', 'up_away'], IN_SPOTS = ['in', 'up_in', 'down_in'], DOWN_SPOTS = ['down', 'down_in', 'down_away'];
const closeOf = (r) => r.draw.close.find((x) => callKey(x) === callKey(r.call));
const spotCoach = (spot) => ({ pitch_around: false, off_today: [], spot });

// 39 ------------------------------------------------------------------------------------------------
test('39 a call starts a setup only if its own aim fits (fixed cases)', () => {
  const eq = (got, want, what) => assert(JSON.stringify(got) === JSON.stringify(want), `${what}: starts [${got}], expected [${want}]`);
  const s0 = (bb, ss, ars, hand) => {
    const s = sit({ count: { balls: bb, strikes: ss } });
    s.pitcher.arsenal = ars || [P9('Fastball', 'FB'), P9('Slider', 'SL'), P9('Changeup', 'CH')];
    if (hand) s.hitter.hand = hand;
    return s;
  };
  // right-handed pitcher and hitter, fastball + slider + changeup, untagged
  eq(startsOf(s0(1, 1), 'Fastball', 'strike'), [3], '1-1, no coach spot');
  eq(startsOf(s0(1, 1), 'Fastball', 'strike', spotCoach('up')), [1, 3], '1-1, coach spot up');
  eq(startsOf(s0(1, 1), 'Fastball', 'strike', spotCoach('in')), [2, 3], '1-1, coach spot in');
  eq(startsOf(s0(1, 1), 'Fastball', 'strike', spotCoach('up_in')), [1, 2, 3], '1-1, coach spot up_in');
  eq(startsOf(s0(1, 1), 'Fastball', 'strike', spotCoach('down_away')), [3], '1-1, coach spot down_away');
  eq(startsOf(s0(1, 2), 'Fastball', 'strike', spotCoach('up')), [1, 3, 7], '1-2, coach spot up');
  eq(startsOf(s0(1, 2), 'Fastball', 'strike'), [3], '1-2, no coach spot');
  eq(startsOf(s0(1, 1), 'Fastball', 'chase_up'), [1, 3], '1-1, fastball chase up');
  // a sinker to an opposite-side hitter: the front door aims it in at 1-1; no door at 0-0
  const si = () => [P9('Sinker', 'SI'), P9('Slider', 'SL'), P9('Changeup', 'CH')];
  eq(startsOf(s0(1, 1, si(), 'L'), 'Sinker', 'strike'), [2, 3], 'sinker to a lefty at 1-1 (front door)');
  eq(startsOf(s0(0, 0, si(), 'L'), 'Sinker', 'strike'), [3], 'sinker to a lefty at 0-0 (no door)');
  // a fastball-only arsenal at 1-2: setup 7 is the only one it could start, so its starting spot is up
  eq(startsOf(s0(1, 2, [P9('Fastball', 'FB')]), 'Fastball', 'strike'), [7], 'fastball only at 1-2');
  // tagged pitches whose shapes point one way (same side, 0-0)
  const rides = () => [P9('Fastball', 'FB', 'rides'), P9('Curve', 'CB', '12-6')], runs = () => [P9('Fastball', 'FB', 'runs'), P9('Sweeper', 'SL', 'sweeper')];
  eq(startsOf(s0(0, 0, rides()), 'Fastball', 'strike'), [1], 'FB rides + CB 12-6 at 0-0');
  eq(startsOf(s0(0, 0, runs()), 'Fastball', 'strike'), [2], 'FB runs + SL sweeper at 0-0');
  // through call_v14: a picked fastball strike
  const picked = (ars, counts, check) => {
    let n = 0;
    for (const c of counts) for (let outs = 0; outs < 3; outs++) for (let seed = 1; seed <= 60; seed++) {
      const [bb, ss] = c.split('-').map(Number);
      const s = s0(bb, ss, ars());
      s.outs = outs;
      const r = E.call_v14(s, B, seed, noCoach());
      if (!(r.call.pitch === 'Fastball' && r.call.intent === 'strike')) continue;
      check(r, closeOf(r).starts, c);
      n++;
    }
    assert(n > 0, 'no picked fastball strike found');
    return n;
  };
  const nPlain = picked(() => [P9('Fastball', 'FB'), P9('Slider', 'SL'), P9('Changeup', 'CH')], ['0-0', '0-1', '1-0', '1-1'], (r, st, c) => {
    assert(r.call.spot === null && r.call.spot_source === null && r.why.setup.door === null, `untagged fastball strike at ${c}: spot ${r.call.spot} (${r.call.spot_source})`);
    assert(!st.includes(1) && !st.includes(2), `untagged fastball strike with no spot starts ${st} (${c})`);
    assert(!/fastball in|fastball up/.test(r.why.setup.line || ''), `untagged fastball strike with no spot, label: ${r.why.setup.line}`);
  });
  const nUp = picked(rides, ['0-0'], (r, st) => {
    assert(r.call.spot === 'up' && r.call.spot_source === 'setup', `FB rides + CB 12-6: spot ${r.call.spot} (${r.call.spot_source})`);
    assert(st.includes(1) && !st.includes(2), `FB rides + CB 12-6, spot up: starts ${st}`);
  });
  const nIn = picked(runs, ['0-0'], (r, st) => {
    assert(r.call.spot === 'in' && r.call.spot_source === 'setup', `FB runs + SL sweeper: spot ${r.call.spot} (${r.call.spot_source})`);
    assert(st.includes(2) && !st.includes(1), `FB runs + SL sweeper, spot in: starts ${st}`);
  });
  return `13 fixed starts; picked fastball strikes: ${nPlain} untagged (no spot, no "fastball in / up" label), ${nUp} riding (spot up, starts 1), ${nIn} running (spot in, starts 2)`;
});

// 40 ------------------------------------------------------------------------------------------------
test('40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there', () => {
  const r = rngFrom(20261210);
  let calls = 0, checkedOther = 0;
  const startsN = { 1: 0, 2: 0, 3: 0, 4: 0, 7: 0, 9: 0 }, pickedN = { 1: 0, 2: 0, 3: 0, 4: 0, 7: 0, 9: 0 };
  const fits = (st, intent, spot, what) => {
    if (st.includes(1)) assert(UP_SPOTS.includes(spot) || intent === 'chase_up', `${what} starts setup 1 with intent ${intent}, spot ${spot}`);
    if (st.includes(2)) assert(IN_SPOTS.includes(spot), `${what} starts setup 2 with spot ${spot}`);
    if (st.includes(7)) assert(UP_SPOTS.includes(spot), `${what} starts setup 7 with spot ${spot}`);
  };
  for (let i = 0; i < 20000; i++) {
    const x = gen38(r);
    if (!x) continue;
    const res = E.call_v14(x.s, B, x.seed, x.coach);
    calls++;
    const mine = closeOf(res);
    fits(mine.starts, res.call.intent, res.call.spot, `the picked call (case ${i}, ${cnt(x.s)})`);
    mine.starts.forEach((n) => { pickedN[n]++; });
    res.draw.close.forEach((c) => {
      c.starts.forEach((n) => { startsN[n]++; });
      if (c === mine) return;
      // a close call that was not picked: its spot is known without the engine only for a coach spot or a chase intent
      const spot = x.coach.spot ? x.coach.spot : (CHASE.includes(c.intent) ? c.intent : undefined);
      if (spot === undefined) return;
      checkedOther++;
      fits(c.starts, c.intent, spot, `a close call that was not picked (case ${i}, ${cnt(x.s)})`);
    });
  }
  const txt = (m) => [1, 2, 3, 4, 7, 9].map((n) => `S${n} ${m[n]}`).join(', ');
  report(`40 REPORT ${calls} calls. Close calls that start each setup: ${txt(startsN)}. Picked calls that start each setup: ${txt(pickedN)}`);
  return `${calls} picked calls and ${checkedOther} other close calls checked; picked calls start ${txt(pickedN)}`;
});

// 41 ------------------------------------------------------------------------------------------------
test('41 the label is one sentence: door, else finishes, else the missed pitch, else starts', () => {
  const FIN = ['Finishes the setup: fastball up, now the off-speed pitch just below the zone.',
    'Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone.',
    'Finishes the setup: fastball in, now the off-speed pitch off the outside edge.',
    'Finishes the setup: fastball in, now the off-speed pitch for a strike.',
    'Finishes the setup: fastball, now the changeup.',
    'Finishes the setup: two off-speed pitches, now the fastball.',
    'Finishes the setup: fastball high in the zone, now the fastball above it.',
    'Follows the first-pitch breaking ball he took for a strike.'];
  const NO_HEIGHT = 'Finishes the setup: fastball up, now the off-speed pitch for a strike.';
  const LOW = FIN[1];
  const STA = ['Good setup pitch: fastball up sets up the off-speed pitch low.',
    'Good setup pitch: fastball in sets up the off-speed pitch away.',
    'Good setup pitch: sets up the changeup next.',
    'Good setup pitch: off-speed again sets up the fastball.',     // job 10l (Drew, Dec 10, ruling 4): setup 4's start sentence
    'Good setup pitch: fastball high in the zone with two strikes sets up the fastball above it.',
    'Good setup pitch: a first-pitch breaking ball for a strike sets up the 0-1 pitch.'];
  const S4_START = STA[3];
  const DOOR = { front: 'Front door sinker: starts at his hip, comes back over the inside corner.',
    back: 'Back door: starts off the outside edge, comes back over the outside corner.' };
  const MISSED = 'Back to the pitch he missed earlier.';
  const seen = (x) => x.replace(/\.$/, " (he's seen this one).");
  const fixed = new Set([DOOR.front, DOOR.back, MISSED]);
  FIN.concat([NO_HEIGHT], STA).forEach((x) => { fixed.add(x); fixed.add(seen(x)); });
  const finSet = new Set();
  FIN.concat([NO_HEIGHT]).forEach((x) => { finSet.add(x); finSet.add(seen(x)); });
  const r = rngFrom(20261211);
  let calls = 0, lines = 0, s4 = 0, s4third = 0;
  const kinds = { door: 0, finishes: 0, missed: 0, starts: 0 };
  for (let i = 0; i < 20000; i++) {
    const x = gen38(r);
    if (!x) continue;
    const res = E.call_v14(x.s, B, x.seed, x.coach);
    calls++;
    const w = res.why.setup, line = w.line;
    if (w.door) assert(line === DOOR[w.door], `a door set the spot but the label is "${line}" (case ${i})`);
    // job 10d review: finishes comes before the missed pitch, so with no door a call that finishes a setup has the finishes sentence
    if (!w.door && w.finishes) assert(finSet.has(line), `no door, the call finishes ${w.finishes}, but the label is "${line}" (case ${i})`);
    if (line === null) continue;
    lines++;
    assert(fixed.has(line), `the label is not one fixed sentence: "${line}" (case ${i})`);
    if (line === DOOR.front || line === DOOR.back) { assert(w.door !== null, `door sentence without a door (case ${i})`); kinds.door++; }
    // job 10m (rev 23, 6.1a): or, under 4.2a, the chosen call carries the missed mark
    else if (line === MISSED) { assert(res.draw.among === 'missed' || (res.draw.among === 'best_strike' && closeOf(res).missed), `missed-pitch sentence but the draw was among ${res.draw.among} (case ${i})`); kinds.missed++; }
    // job 10k: setup 4's start sentence no longer begins "Good setup pitch", so the starts sentences are named one by one
    else if (STA.some((x) => line === x || line === seen(x))) { assert(w.starts !== null, `starts sentence without a start (case ${i})`); kinds.starts++; }
    else { assert(w.finishes !== null, `finishes sentence without a finish (case ${i})`); kinds.finishes++; }
    if (/low in the zone/.test(line)) assert(DOWN_SPOTS.includes(res.call.spot), `"low in the zone" with spot ${res.call.spot} (case ${i})`);
    if (line === S4_START || line === seen(S4_START)) {
      s4++;
      const ab = [];
      for (let j = x.s.game_log.length - 1; j >= 0 && x.s.game_log[j].hitter_id === x.s.hitter.id; j--) ab.unshift(x.s.game_log[j]);
      const last2 = ab.slice(-2);
      if (last2.length === 2 && last2.every((e) => e.pitcher_id === x.s.pitcher.id && OFFK.includes(e.kind))) s4third++;
    }
  }
  report(`41 REPORT ${calls} calls, ${lines} with a label (door ${kinds.door}, finishes ${kinds.finishes}, missed pitch ${kinds.missed}, starts ${kinds.starts}). ` +
    `The setup 4 start sentence ("Good setup pitch: off-speed again sets up the fastball.") shows on ${s4} calls; on ${s4third} of them the two pitches before the call (this at-bat, this pitcher) were already off-speed`);
  // fixed cases: search a small grid of situations for the call each case is about
  const find = (build, want, coach) => {
    // job 10c part 2: seeds 1-6 (was 1-5); on the refit base, case (iii)'s slider strike has a 61.6% draw share (was 70.4%), so seed 1 (u 0.627) no longer draws it
    for (let outs = 0; outs < 3; outs++) for (const inning of [1, 2, 3, 4, 5, 6]) for (let seed = 1; seed <= 6; seed++) {
      const s = build(outs, inning);
      const q = E.call_v14(s, B, seed, coach || noCoach());
      if (want(q)) return q;
    }
    return null;
  };
  const G = (name, kind, shape, sg, cg) => ({ name, kind, shape: shape || null, velo: null, strike_grade: sg, confidence_grade: cg });
  // (i) read-through row 38: curveball called, changeup chase down for a ball, then the fastball strike (finishes 4, starts 3)
  const q1 = find((outs, inning) => {
    const s = sit({ count: { balls: 1, strikes: 1 }, outs, inning });
    s.pitcher.arsenal = [G('Fastball', 'FB', null, 6, 5), G('Curveball', 'CB', null, 5, 6), G('Changeup', 'CH', null, 5, 5)];
    s.game_log = [aimEntry('p1', 'h1', 'Curveball', 'CB', 'called', { intent: 'strike', spot: 'down' }), aimEntry('p1', 'h1', 'Changeup', 'CH', 'ball', { intent: 'chase_down', spot: null })];
    return s;
  }, (q) => q.call.pitch === 'Fastball' && q.call.intent === 'strike' && q.why.setup.finishes === 's4_base' && closeOf(q).starts.includes(3));
  assert(q1, '(i) no fastball strike that finishes setup 4 and starts setup 3 was picked');
  assert(q1.why.setup.line === FIN[5], `(i) label: ${q1.why.setup.line}`);
  // (ii) row 28: slider called, slider chase down for a whiff, 0-2; the slider chase down again (missed-pitch group, starts 4)
  const q2 = find((outs, inning) => {
    const s = sit({ count: { balls: 0, strikes: 2 }, outs, inning });
    s.pitcher.arsenal = [G('Fastball', 'FB', null, 3, 5), G('Slider', 'SL', null, 6, 9), G('Changeup', 'CH', null, 5, 5)];
    s.game_log = [aimEntry('p1', 'h1', 'Slider', 'SL', 'called', { intent: 'strike', spot: null }), aimEntry('p1', 'h1', 'Slider', 'SL', 'whiff', { intent: 'chase_down', spot: 'chase_down' })];
    return s;
  }, (q) => q.call.pitch === 'Slider' && q.call.intent === 'chase_down' && q.draw.among === 'missed' && closeOf(q).starts.includes(4));
  assert(q2, '(ii) no slider chase down picked from the missed-pitch group that also starts setup 4');
  assert(q2.why.setup.line === MISSED, `(ii) label: ${q2.why.setup.line}`);
  // (iii) row 42: fastball aimed in, called; the slider to a left-handed hitter at 0-1 (back door; finishes setup 2)
  const q3 = find((outs, inning) => {
    const s = sit({ count: { balls: 0, strikes: 1 }, outs, inning });
    s.hitter.hand = 'L';
    s.pitcher.arsenal = [G('Fastball', 'FB', 'runs', 6, 5), G('Slider', 'SL', 'sweeper', 5, 6), G('Changeup', 'CH', 'fade', 5, 5)];
    s.game_log = [aimEntry('p1', 'h1', 'Fastball', 'FB', 'called', { intent: 'strike', spot: 'in' })];
    return s;
  }, (q) => q.call.pitch === 'Slider' && q.call.intent === 'strike');
  assert(q3, '(iii) no slider strike picked');
  assert(q3.why.setup.door === 'back' && q3.call.spot === 'away' && q3.call.spot_source === 'door', `(iii) spot ${q3.call.spot} (${q3.call.spot_source})`);
  assert(q3.why.setup.finishes === 's2_base_strike', `(iii) finishes ${q3.why.setup.finishes}`);
  assert(q3.why.setup.line === DOOR.back, `(iii) label: ${q3.why.setup.line}`);
  // (iv) and (v) test 32's cases: a curveball strike that finishes setup 1 at 3-1 (no spot) and at 2-1 (spot down)
  const s1case = (bb, coach) => {
    // job 10p (rev 26): as test 32, the fastball's strike grade 5, then 4, 3, 2 (at 2x today the curveball's 0 of 3 weighs more)
    // job 10q (rev 27): as test 32, also grade 1 (the shared step per grade point)
    for (const fbg of [5, 4, 3, 2, 1]) for (const sg of [9, 10, 8, 7]) for (let outs = 0; outs < 3; outs++) for (const inning of [1, 3, 5]) {
      const s = sit({ count: { balls: bb, strikes: 1 }, outs, inning });
      s.pitcher.arsenal = [P9('Fastball', 'FB', null, fbg), P9('Curve', 'CB', null, sg)];
      s.game_log = [];
      for (let k = 0; k < bb; k++) s.game_log.push(logEntry('p1', 'h1', 'Curve', 'CB', 'ball'));
      s.game_log.push(aimEntry('p1', 'h1', 'Fastball', 'FB', 'called', { intent: 'strike', spot: 'up' }));
      const q = E.call_v14(s, B, 1, coach || noCoach());
      if (q.call.pitch === 'Curve' && q.call.intent === 'strike' && q.why.setup.finishes === 's1_base_strike') return q;
    }
    throw new Error(`no ${bb}-1 curveball strike that finishes setup 1 (coach spot ${coach ? coach.spot : 'none'})`);
  };
  const a31 = s1case(3), a21 = s1case(2), aDA = s1case(2, spotCoach('down_away')), aUp = s1case(2, spotCoach('up'));
  assert(a31.call.spot === null && a31.why.setup.line === NO_HEIGHT, `(iv) 3-1, spot ${a31.call.spot}: ${a31.why.setup.line}`);
  assert(a21.call.spot === 'down' && a21.why.setup.line === LOW, `(iv) 2-1, spot ${a21.call.spot}: ${a21.why.setup.line}`);
  assert(aDA.call.spot === 'down_away' && aDA.why.setup.line === LOW, `(v) 2-1, coach spot down_away: ${aDA.why.setup.line}`);
  assert(aUp.call.spot === 'up' && aUp.why.setup.line === NO_HEIGHT, `(v) 2-1, coach spot up: ${aUp.why.setup.line}`);
  return `${calls} calls, ${lines} labels, each one fixed sentence (door ${kinds.door}, finishes ${kinds.finishes}, missed ${kinds.missed}, starts ${kinds.starts}); setup 4 start sentence ${s4}, of them third off-speed in a row ${s4third}; 7 fixed cases`;
});

// 42 ------------------------------------------------------------------------------------------------
test('42 the missed-pitch brake: the group holds only while his latest swing at that pitch type was a miss', () => {
  const H = (pid, name, kind, result) => logEntry(pid, 'h1', name, kind, result);
  const OTHER = [logEntry('p1', 'h5', 'Fastball', 'FB', 'inplay')];
  const FB_CALLED = [H('p1', 'Fastball', 'FB', 'called')];                  // this at-bat: a fastball, called strike (0-1)
  const mk = (first, now, outs, inning) => {
    const s = sit({ count: { balls: 0, strikes: 1 }, outs: outs || 0, inning: inning || 1 });
    s.pitcher.arsenal = [P9('Fastball', 'FB'), P9('Slider', 'SL'), P9('Changeup', 'CH')];
    s.game_log = first.concat(OTHER, now);
    return s;
  };
  // the missed flag of every close call with that pitch name, and the group each draw was made among, over 18 situations
  const look = (first, now, name) => {
    const flags = [], among = [];
    for (let outs = 0; outs < 3; outs++) for (const inning of [1, 2, 3, 4, 5, 6]) {
      const r = E.call_v14(mk(first, now, outs, inning), B, 1, noCoach());
      drawPool(r.draw, r.why.game.decided);
      const mine = r.draw.close.filter((c) => c.pitch === name);
      if (!mine.length) continue;
      mine.forEach((c) => flags.push(c.missed));
      among.push(r.draw.among);
    }
    return { flags, among };
  };
  const all = (x, v, what) => { assert(x.flags.length > 0, `${what}: the pitch was never close`); assert(x.flags.every((f) => f === v), `${what}: missed flags ${x.flags.join(',')}, expected all ${v}`); };
  const WHIFF = H('p1', 'Slider', 'SL', 'whiff'), PUT = H('p1', 'Fastball', 'FB', 'inplay');
  // (i) control: a slider whiff in his first at-bat
  const c1 = look([WHIFF, PUT], FB_CALLED, 'Slider');
  all(c1, true, '(i) slider whiff earlier');
  const d = E.call_v14(mk([WHIFF, PUT], FB_CALLED), B, 1, noCoach());
  assert(d.draw.close.some((c) => c.pitch === 'Slider') && !d.draw.close.some((c) => c.finishes.length), '(i) the default situation should have a slider close and no finishing call');
  assert(d.draw.among === 'missed', `(i) default situation: a slider is close but the draw was among ${d.draw.among}`);
  // (ii) he fouls a slider later: in the first at-bat, or in this one (a slider foul at 0-0 instead of the fastball)
  const foulFirst = [WHIFF, H('p1', 'Slider', 'SL', 'foul'), PUT];
  const c2a = look(foulFirst, FB_CALLED, 'Slider'), c2b = look([WHIFF, PUT], [H('p1', 'Slider', 'SL', 'foul')], 'Slider');
  all(c2a, false, '(ii) whiff, then a slider foul in the same at-bat');
  all(c2b, false, '(ii) whiff, then a slider foul in this at-bat');
  assert(c2a.among.concat(c2b.among).every((a) => a !== 'missed'), `(ii) the draw was still made among the missed-pitch group: ${c2a.among.concat(c2b.among).join(',')}`);
  // (iii) pitches he took do not move the brake
  all(look([WHIFF, H('p1', 'Slider', 'SL', 'ball'), H('p1', 'Slider', 'SL', 'called'), PUT], FB_CALLED, 'Slider'), true, '(iii) whiff, then sliders taken');
  // (iv) a slider put in play
  all(look([WHIFF, H('p1', 'Slider', 'SL', 'inplay')], FB_CALLED, 'Slider'), false, '(iv) whiff, then a slider in play');
  // (v) whiff, foul, whiff again
  all(look([WHIFF, H('p1', 'Slider', 'SL', 'foul'), H('p1', 'Slider', 'SL', 'whiff'), PUT], FB_CALLED, 'Slider'), true, '(v) whiff, foul, whiff');
  // (vi) by app kind (job 10j, rev 21, Drew, Dec 9, ruling 2), any pitcher: he whiffed at our fastball, then fouled another
  // pitcher's sinker (another pitch: the fastball stays in), or another pitcher's four-seam (the same pitch: it is released)
  const fbWhiff = [H('p1', 'Fastball', 'FB', 'whiff'), H('p1', 'Slider', 'SL', 'inplay')];
  const sinker = [H('p2', 'Sinker', 'SI', 'foul'), H('p2', 'Curve', 'CB', 'inplay')];
  const four = [H('p2', 'Heater', 'FB', 'foul'), H('p2', 'Curve', 'CB', 'inplay')];
  const SL_CALLED = [H('p1', 'Slider', 'SL', 'called')];
  all(look(fbWhiff, SL_CALLED, 'Fastball'), true, '(vi) control: fastball whiff earlier');
  all(look(fbWhiff.concat(sinker), SL_CALLED, 'Fastball'), true, "(vi) fastball whiff, then another pitcher's sinker fouled (another pitch)");
  all(look(fbWhiff.concat(four), SL_CALLED, 'Fastball'), false, "(vi) fastball whiff, then another pitcher's four-seam fouled");
  // (vii) piece 4 itself is untouched: x_4 and missed_before still follow any earlier whiff
  const s2 = mk(foulFirst, FB_CALLED);
  assert(E.explain(s2, B, 'Slider', 'strike').x4 === 1, '(vii) x4 changed');
  assert(E.call_v14(s2, B, 1, noCoach()).why.pieces.missed_before.includes('Slider'), '(vii) missed_before lost the slider');
  return `slider close in ${c1.among.length} of 18 control situations (missed every time); foul or in play after the whiff: out of the group; taken pitches and a second whiff: in; by app kind across pitchers; piece 4 unchanged`;
});

// 43 ------------------------------------------------------------------------------------------------
test('43 no starting weight: a finished setup with ratio 1 and no in-play change leaves the value where it was (replaces 25a)', () => {
  const t3 = B.setups.find((t) => t.id === 's3_base');
  const lone = E.load_bundle(fixtureBundle((o) => {
    o.profiles = [];
    o.setups = [Object.assign(clone(t3), { n: 0, ratio: [1, 1, 1, 1, 1, 1], inplay_runs: 0, start_share: 1 })];
  }));
  const none = E.load_bundle(fixtureBundle((o) => { o.setups = []; o.profiles = []; }));
  const s = sit({ count: { balls: 0, strikes: 1 }, game_log: [logEntry('p1', 'h1', 'Fastball', 'FB', 'called')] });
  const x0 = E.explain(s, none, 'Changeup', 'strike'), x1 = E.explain(s, lone, 'Changeup', 'strike');
  assert(x1.setup.terms.includes('s3_base') && x1.setup.finishes.includes('s3_base'), 'the lone setup 3 term did not apply and finish');
  assert(!x0.decided && x1.value === x0.value, `normal game: the value moved by ${x1.value - x0.value}`);
  const sd = sit({ count: { balls: 0, strikes: 1 }, inning: 5, we_are_home: true, score_diff: 11, game_log: [logEntry('p1', 'h1', 'Fastball', 'FB', 'called')] });
  const d0 = E.explain(sd, none, 'Changeup', 'strike'), d1 = E.explain(sd, lone, 'Changeup', 'strike');
  assert(d0.decided && d1.value === d0.value, `decided game: the value moved by ${d1.value - d0.value}`);
  for (const x of [x0, x1, d1]) assert(!('start_runs' in x.setup) && !('start_value' in x.setup), 'explain still reports start_runs or start_value');
  const without = E.load_bundle(fixtureBundle((o) => { delete o.settings.setup_start_runs; }));
  E.call_v14(sit({}), without, 1, noCoach());
  return 'value equal with and without the finished setup (normal and decided game); explain has no start_runs / start_value; a bundle without setup_start_runs loads';
});

// 44 ------------------------------------------------------------------------------------------------
test('44 the engine reads none of the cut fields (starting weight, location terms, pro spot table)', () => {
  const stripped = E.load_bundle(fixtureBundle((o) => {
    delete o.spots;
    delete o.settings.spot_margin_runs; delete o.settings.spot_min_se; delete o.settings.setup_start_runs;
    o.setups.forEach((t) => { delete t.start_share; });
    o.profiles = o.profiles.filter((p) => p.applies !== 'location');
  }));
  const sure = E.load_bundle(fixtureBundle((o) => { Object.values(o.spots).forEach((cell) => { for (const k of Object.keys(cell)) cell[k] = [1, 0]; }); }));
  const cases = pool().map((x) => ({ s: x.s, coach: x.coach, seed: x.seed, res: x.res }));
  const r = rngFrom(20261212);
  while (cases.length < 4000) {
    const x = gen38(r);
    if (!x) continue;
    x.res = E.call_v14(x.s, B, x.seed, x.coach);
    cases.push(x);
  }
  const noHash = (res) => JSON.stringify(Object.assign({}, res, { bundle_hash: null }));
  let chase = 0;
  for (const [i, x] of cases.entries()) {
    const a = E.call_v14(x.s, stripped, x.seed, x.coach);
    assert(noHash(a) === noHash(x.res), `the bundle without the cut fields gave another result (case ${i})`);
    const b = E.call_v14(x.s, sure, x.seed, x.coach);
    assert(b.call.spot === x.res.call.spot && b.call.spot_source === x.res.call.spot_source, `a spot table where every cell passes changed the spot: ${b.call.spot} (${b.call.spot_source}) (case ${i})`);
    assert(!('location' in x.res.why.setup), `why.setup.location is still there (case ${i})`);
    if (x.res.call.spot_source === 'pro data') { chase++; assert(CHASE.includes(x.res.call.intent), `spot source "pro data" on a ${x.res.call.intent} call (case ${i})`); }
    assert(!x.res.why.borrowed.includes('spot'), `why.borrowed holds "spot" (case ${i})`);
  }
  return `${cases.length} situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on ${chase} chase calls`;
});

// 45 ------------------------------------------------------------------------------------------------
test('45 the reason line says "finishes a setup" and "starts a setup"', () => {
  const FIN_LINE = 'Of the close calls, this one finishes a setup.', STA_LINE = 'Of the close calls, this one starts a setup.';
  // read-through row 35's situation (its strike grades, without its earlier game log): a fastball aimed in, called, then 0-1
  let fin = null, sta = null;
  // job 10p (rev 26): at 2x today the fastball's 1 of 1 makes it the one close call in these states at grade 6, so the search
  // also tries the fastball's strike grade one lower (5)
  for (const fbg of [6, 5]) for (let outs = 0; outs < 3 && !fin; outs++) for (const inning of [2, 1, 3, 4, 5, 6]) {
    if (fin) break;
    const s = sit({ count: { balls: 0, strikes: 1 }, outs, inning });
    s.pitcher.arsenal = [P9('Fastball', 'FB', null, fbg), P9('Slider', 'SL', null, 5), P9('Changeup', 'CH', null, 5)];   // row 35's strike grades (fastball 6, then 5)
    s.game_log = [aimEntry('p1', 'h1', 'Fastball', 'FB', 'called', { intent: 'strike', spot: 'in' })];
    const q = E.call_v14(s, B, 20261205, noCoach());
    if (q.draw.among === 'finishes' && q.draw.close.length > 1 && drawPool(q.draw, q.why.game.decided).length === 1) { fin = q; break; }
  }
  assert(fin, 'no case where one of several close calls finishes a setup');
  assert(fin.why.line.endsWith(' ' + FIN_LINE), `reason line: "${fin.why.line}"`);
  for (const c of ['0-0', '0-1', '1-0', '1-1', '0-2', '1-2', '2-2', '3-2']) for (let outs = 0; outs < 3 && !sta; outs++) for (const inning of [1, 2, 3, 4, 5, 6]) for (const ars of [['FB', 'SL', 'CH'], ['FB', 'CB', 'CH'], ['SI', 'SL', 'CH'], ['FB', 'CH']]) {
    if (sta) break;
    const [bb, ss] = c.split('-').map(Number);
    const s = sit({ count: { balls: bb, strikes: ss }, outs, inning });
    s.pitcher.arsenal = ars.map((k) => P9(k, k));
    const q = E.call_v14(s, B, 1, noCoach());
    if (q.draw.among === 'starts' && q.draw.close.length > 1 && drawPool(q.draw, q.why.game.decided).length === 1) sta = q;
  }
  assert(sta, 'no case where one of several close calls starts a setup');
  assert(sta.why.line.endsWith(' ' + STA_LINE), `reason line: "${sta.why.line}"`);
  const cases = pool().map((x) => x.res.why.line);
  const r = rngFrom(20261213);
  while (cases.length < 4000) {
    const x = gen38(r);
    if (x) cases.push(E.call_v14(x.s, B, x.seed, x.coach).why.line);
  }
  for (const [i, line] of cases.entries()) assert(!/finishs|finishe a/.test(line), `reason line (case ${i}): "${line}"`);
  assert(!fs.readFileSync(ENGINE_PATH, 'utf8').includes('finishs'), 'the engine file still contains "finishs"');
  const said = (re) => cases.filter((l) => re.test(l)).length;
  return `fixed cases read "${FIN_LINE}" and "${STA_LINE}"; ${cases.length} reason lines clean (${said(/this one finishes a setup/)} say finishes, ${said(/this one starts a setup/)} say starts)`;
});

// ================================================================================================== job 10g (contract rev 18)
// Piece 6, late on the fastball (Drew, Dec 7, E1): the next pitch after a fastball swing-and-miss or foul, same at-bat,
// off-speed pitches only, on the whiff chance, at job 1's size (bundle pieces.p6_whiff).
function shiftByHand3(P, x2, x4, x6) {
  const Q = P.slice();
  const b2 = B.settings.today_scale * B.pieces.p2_ball, b4 = B.pieces.p4_whiff, b6 = B.pieces.p6_whiff;   // job 10p (rev 26): today_scale
  for (const [o, d] of [[0, b2 * x2], [3, b4 * x4 + b6 * x6]]) {
    const p = Math.min(Math.max(P[o], 1e-12), 1 - 1e-9);
    Q[o] = 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + d)));
  }
  const t = Q.reduce((a, b) => a + b, 0);
  return Q.map((q) => q / t);
}
const ARS10G = [['Fastball', 'FB'], ['Sinker', 'SI'], ['Cutter', 'FC'], ['Slider', 'SL'], ['Curveball', 'CB'], ['Changeup', 'CH']];
function sit10g(log, count) {
  const s = sit({ game_log: log, count: count || { balls: 0, strikes: 0 } });
  s.pitcher.arsenal = ARS10G.map(([name, kind]) => ({ name, kind, shape: null, velo: null, strike_grade: null, confidence_grade: null }));
  return s;
}
const OFF10G = ['Slider', 'Curveball', 'Changeup'], FAST10G = ['Fastball', 'Sinker', 'Cutter'];
// test 46's cases: the pitch before (fastball, sinker or cutter; whiff or foul), by p1 or p2, alone or after a ball and a called strike
function cases46() {
  const out = [];
  for (const [nm, k] of [['Fastball', 'FB'], ['Sinker', 'SI'], ['Cutter', 'FC']]) for (const res of ['whiff', 'foul']) for (const pid of ['p1', 'p2']) for (const earlier of [false, true]) {
    const log = earlier ? [logEntry(pid, 'h1', 'Slider', 'SL', 'ball'), logEntry(pid, 'h1', 'Changeup', 'CH', 'called')] : [];
    log.push(logEntry(pid, 'h1', pid === 'p1' ? nm : 'Heater', k, res));
    const count = earlier ? { balls: 1, strikes: 2 } : { balls: 0, strikes: 1 };
    out.push({ what: `${k} ${res} by ${pid}${earlier ? ' after a ball and a called strike' : ''}`, s: sit10g(log, count) });
  }
  return out;
}
const CASE46_FIRST = () => sit10g([logEntry('p1', 'h1', 'Fastball', 'FB', 'whiff')], { balls: 0, strikes: 1 });

// 46 ------------------------------------------------------------------------------------------------
test('46 piece 6 applies on the next pitch after a fastball swing-and-miss or foul, same at-bat', () => {
  const cs = cases46();
  for (const c of cs) {
    for (const nm of OFF10G) {
      const x = E.explain(c.s, B, nm, 'strike');
      assert(x.x6 === 1, `${c.what}: ${nm} x6 = ${x.x6}`);
      assert(maxDiff(x.chances_pre_intent, shiftByHand3(x.chances_pulled, x.x2, x.x4, 1)) < 1e-15, `${c.what}: ${nm} chances differ from the hand formula`);
    }
    for (const nm of FAST10G) {
      const x = E.explain(c.s, B, nm, 'strike');
      assert(x.x6 === 0, `${c.what}: ${nm} x6 = ${x.x6}`);
      assert(maxDiff(x.chances_pre_intent, shiftByHand3(x.chances_pulled, x.x2, x.x4, 0)) < 1e-15, `${c.what}: ${nm} chances differ from the hand formula`);
    }
    const r = E.call_v14(c.s, B, 20261205, noCoach());
    assert(r.why.pieces.late_fastball === true, `${c.what}: why.pieces.late_fastball ${r.why.pieces.late_fastball}`);
  }
  return `${cs.length} cases (FB / SI / FC before; whiff / foul; p1 / p2; alone / after a ball and a called strike): x6 = 1 on SL, CB, CH and 0 on FB, SI, FC; hand formula within 1e-15; late_fastball true`;
});

// 47 ------------------------------------------------------------------------------------------------
test('47 piece 6 applies at no other time', () => {
  const P = (pid, hid, nm, k, res) => logEntry(pid, hid, nm, k, res);
  const cs = [
    ['empty log', []],
    ['fastball called', [P('p1', 'h1', 'Fastball', 'FB', 'called')]],
    ['fastball ball', [P('p1', 'h1', 'Fastball', 'FB', 'ball')]],
    ['fastball in play', [P('p1', 'h1', 'Fastball', 'FB', 'inplay')]],
    ['slider whiff', [P('p1', 'h1', 'Slider', 'SL', 'whiff')]],
    ['curveball foul', [P('p1', 'h1', 'Curveball', 'CB', 'foul')]],
    ['changeup whiff', [P('p1', 'h1', 'Changeup', 'CH', 'whiff')]],
    ['two pitches later', [P('p1', 'h1', 'Fastball', 'FB', 'whiff'), P('p1', 'h1', 'Curveball', 'CB', 'ball')]],
    ['the next at-bat', [P('p1', 'h1', 'Fastball', 'FB', 'foul'), P('p1', 'h2', 'Slider', 'SL', 'ball'), P('p1', 'h2', 'Fastball', 'FB', 'called'), P('p1', 'h2', 'Changeup', 'CH', 'inplay')]],
    ['another hitter', [P('p1', 'h2', 'Fastball', 'FB', 'whiff')]],
  ];
  for (const [what, log] of cs) {
    const s = sit10g(log);
    for (const [nm] of ARS10G) {
      const x = E.explain(s, B, nm, 'strike');
      assert(x.x6 === 0, `${what}: ${nm} x6 = ${x.x6}`);
      assert(maxDiff(x.chances_pre_intent, shiftByHand(x.chances_pulled, x.x2, x.x4)) < 1e-15, `${what}: ${nm} chances differ from the two-piece formula`);
    }
    const r = E.call_v14(s, B, 20261205, noCoach());
    assert(r.why.pieces.late_fastball === false, `${what}: why.pieces.late_fastball ${r.why.pieces.late_fastball}`);
  }
  return `${cs.length} cases: ${cs.map((c) => c[0]).join('; ')}`;
});

// 48 ------------------------------------------------------------------------------------------------
test('48 piece 6 with the missed-pitch piece on the same pitch: the two whiff shifts add before the one rescale', () => {
  const s = sit10g([logEntry('p1', 'h1', 'Slider', 'SL', 'whiff'), logEntry('p1', 'h1', 'Fastball', 'FB', 'foul')], { balls: 0, strikes: 2 });
  let x = E.explain(s, B, 'Slider', 'strike');
  assert(x.x4 === 1 && x.x6 === 1, `slider x4 ${x.x4}, x6 ${x.x6}`);
  assert(maxDiff(x.chances_pre_intent, shiftByHand3(x.chances_pulled, x.x2, 1, 1)) < 1e-15, 'slider: chances differ from the hand formula with both shifts');
  x = E.explain(s, B, 'Curveball', 'strike');
  assert(x.x4 === 0 && x.x6 === 1, `curveball x4 ${x.x4}, x6 ${x.x6}`);
  x = E.explain(s, B, 'Fastball', 'strike');
  assert(x.x6 === 0, `fastball x6 ${x.x6}`);
  const Z = E.load_bundle(fixtureBundle((o) => { o.pieces.p6_whiff = 0; }));
  const show = (r) => `${r.call.pitch} ${r.call.intent}, group ${r.draw.among}, label ${JSON.stringify(r.why.setup.line)}`;
  report(`48 REPORT slider whiff then fastball foul, 0-2: real bundle: ${show(E.call_v14(s, B, 20261205, noCoach()))}; p6_whiff = 0: ${show(E.call_v14(s, Z, 20261205, noCoach()))}`);
  return 'slider x4 = 1 and x6 = 1 (hand formula within 1e-15); curveball x4 = 0, x6 = 1; fastball x6 = 0';
});

// 49 ------------------------------------------------------------------------------------------------
test("49 piece 6's size is the bundle's number, and only the bundle's", () => {
  const s = CASE46_FIRST();
  const size = (b) => {
    const x = E.explain(s, b, 'Slider', 'strike');
    assert(x.x2 === 0 && x.x4 === 0 && x.x6 === 1, `slider x2 ${x.x2}, x4 ${x.x4}, x6 ${x.x6}`);
    const T = x.chances_pulled[0] / x.chances_pre_intent[0];
    for (const o of [0, 1, 2, 4, 5]) assert(Math.abs(x.chances_pre_intent[o] * T - x.chances_pulled[o]) < 1e-15, `outcome ${o}: not only rescaled`);
    return logit(x.chances_pre_intent[3] * T) - logit(x.chances_pulled[3]);
  };
  const d1 = size(B);
  assert(Math.abs(d1 - B.pieces.p6_whiff) < 1e-12, `shift ${d1} != bundle ${B.pieces.p6_whiff}`);
  const D = E.load_bundle(fixtureBundle((o) => { o.pieces.p6_whiff *= 2; }));
  const d2 = size(D);
  assert(Math.abs(d2 - 2 * B.pieces.p6_whiff) < 1e-12, `doubled bundle: shift ${d2} != ${2 * B.pieces.p6_whiff}`);
  for (const [what, edit] of [['removed', (o) => { delete o.pieces.p6_whiff; }], ['a string', (o) => { o.pieces.p6_whiff = String(o.pieces.p6_whiff); }]]) {
    let err = null;
    try { E.load_bundle(fixtureBundle(edit)); } catch (e) { err = e; }
    assert(err && /p6_whiff/.test(err.message), `bundle with p6_whiff ${what}: ${err ? 'error without p6_whiff: ' + err.message : 'not refused'}`);
  }
  return `shift on the whiff log-odds ${d1} = bundle ${B.pieces.p6_whiff} (within 1e-12); doubled bundle gives ${d2}; removed or string refused`;
});

// 50 ------------------------------------------------------------------------------------------------
test('50 piece 6 adds no words, and the late-on-the-fastball tap still moves nothing', () => {
  const LATE = /late on the fastball/i;
  for (const c of cases46()) {
    const r = E.call_v14(c.s, B, 20261205, noCoach());
    assert(!LATE.test(String(r.why.line)) && !LATE.test(String(r.why.setup.line)) && !r.why.notes.some((n) => LATE.test(n)), `${c.what}: words about late on the fastball`);
  }
  const TAPNOTE = 'Late on the fastball: staying hard is reasonable.';
  const cs = [{ s: CASE46_FIRST(), coach: noCoach(), seed: 20261205 }];
  const r = rngFrom(20261214);
  while (cs.length < 201) { const x = gen38(r); if (x) cs.push(x); }
  for (const [i, c] of cs.entries()) {
    const on = clone(c.s), off = clone(c.s);
    on.hitter.taps = Object.assign({}, on.hitter.taps, { late_fastball: true });
    off.hitter.taps = Object.assign({}, off.hitter.taps, { late_fastball: false });
    const a = E.call_v14(on, B, c.seed, c.coach), b = E.call_v14(off, B, c.seed, c.coach);
    for (const k of ['values', 'draw', 'call']) assert(JSON.stringify(a[k]) === JSON.stringify(b[k]), `the tap changed ${k} (case ${i})`);
    assert(a.why.pieces.late_fastball === b.why.pieces.late_fastball, `the tap changed why.pieces.late_fastball (case ${i})`);
    assert(a.why.notes.filter((n) => n === TAPNOTE).length === 1 && !b.why.notes.includes(TAPNOTE), `tap note (case ${i})`);
    const a2 = clone(a); a2.why.notes = a2.why.notes.filter((n) => n !== TAPNOTE);
    assert(JSON.stringify(a2) === JSON.stringify(b), `the tap changed more than its note (case ${i})`);
  }
  return `${cases46().length} cases with the piece on: no words about it; tap on against off in ${cs.length} situations: only the tap's note differs`;
});

// 51 ------------------------------------------------------------------------------------------------
test('51 with p6_whiff = 0, piece 6 is gone', () => {
  const Z = E.load_bundle(fixtureBundle((o) => { o.pieces.p6_whiff = 0; }));
  const noHash = (res) => JSON.stringify(Object.assign({}, res, { bundle_hash: null }));
  const r = rngFrom(20261209);
  let n = 0, pitches = 0, late = 0, lateChanged = 0;
  for (let i = 0; i < 20000; i++) {
    const x = gen38(r);
    if (!x) continue;
    n++;
    for (const a of x.s.pitcher.arsenal) {
      const e = E.explain(x.s, Z, a.name, 'strike', x.coach);
      assert(maxDiff(e.chances_pre_intent, shiftByHand(e.chances_pulled, e.x2, e.x4)) < 1e-15, `p6_whiff = 0: ${a.name} differs from the two-piece formula (case ${i})`);
      pitches++;
    }
    const real = E.call_v14(x.s, B, x.seed, x.coach), zero = E.call_v14(x.s, Z, x.seed, x.coach);
    if (real.why.pieces.late_fastball) {
      late++;
      if (real.call.pitch !== zero.call.pitch || real.call.intent !== zero.call.intent) lateChanged++;
    } else assert(noHash(real) === noHash(zero), `no trigger, yet the real bundle and p6_whiff = 0 differ (case ${i})`);
  }
  report(`51 REPORT ${n} situations: the trigger held in ${late}; in ${lateChanged} of those the call (pitch or intent) differs between the real bundle and p6_whiff = 0`);
  return `${n} situations, ${pitches} arsenal pitches: two-piece formula within 1e-15 at p6_whiff = 0; no trigger -> same result`;
});

// 52 ------------------------------------------------------------------------------------------------
// Retired by job 10i (contract revision 19, Drew, Dec 8, ruling 1). The test pinned job 10g's engine to the engine before
// it and said: "A later job that changes calls on purpose retires this test, with that reason." Job 10i changes calls on
// purpose (group 3 of the pool keeps a close call better than a starter), so the engine at p6_whiff = 0 no longer
// equals the engine before job 10g in those cases (first seen: test 1 case 252). Test 65 pins job 10i's engine to START's
// engine (677976a7) everywhere the change does not reach.

// ================================================================================================== job 10i (contract rev 19)
// Drew, Dec 8, ruling 1: starting a setup never overrides a better pitch. Group 3 of the pool (job 10i fix, option B):
// W = the worst-valued close call that starts a setup not used against him (a starter); the draw is made among the close
// calls minus every close call that starts no open setup and is not better than W (a tie goes to the setup). Tests 53-61 are in v14/job10f/test_pool.py.
// job 10p (rev 26, Drew, Dec 11, step B, ruling 1): an older engine's piece-2 size made settings.today_scale x p2_ball, the
// same expression as this engine's, so comparisons with older engines stay as wide as before (the change is exactly the size)
const P2_TEXT = 'b.pieces.p2_ball', P2_SCALED = '(b.settings.today_scale * b.pieces.p2_ball)';
function todayScaled(text, who) {
  const n = text.split(P2_TEXT).length - 1;
  assert(n >= 1 && n <= 2 && !text.includes('today_scale'), `${who}'s engine: piece 2's size not found as written (${n})`);
  return text.split(P2_TEXT).join(P2_SCALED);
}
const START10I = '677976a78b023960dc66d43da614317788855f24';
// job 10j: the two brake lines of revisions 17-20 and their revision-21 text (v14/job10d_finish/flips.js flip 5)
const BRAKE_APP_KIND = [
  ["  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && SWING_RESULTS[e.result]) missLast[HS_KIND[e.kind]] = e.result === 'whiff'; });",
   "  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && SWING_RESULTS[e.result]) missLast[e.kind] = e.result === 'whiff'; });"],
  ['    c.missed = !!prep.pin.miss_last[HS_KIND[a0.kind]];', '    c.missed = !!prep.pin.miss_last[a0.kind];']];
const openStarter = (d) => { const used = new Set(d.used || []); return (c) => c.starts.some((n) => !used.has(n)); };
const betterThan = (decided) => (x, y) => (decided ? x.value < y.value : x.value > y.value);
// the call the draw makes from a pool with this u (contract 4.2 steps 5-6), written here again
function walkPool(pool, u) {
  const tot = pool.reduce((a, c) => a + c.weight, 0);
  let run = 0;
  for (const c of pool) { run += c.weight; if (run > u * tot) return c; }
  return pool[pool.length - 1];
}
// job 10d's grid situation (v14/job10e2/b4grid.js, copied from v14/job10d/chaseup.js:57-107)
function logFor10d(balls, strikes, inning) {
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
function sit10d(r, count, arsenal) {
  const [balls, strikes] = count.split('-').map(Number);
  const inning = ri(r, 1, 6);
  const s = {
    count: { balls, strikes }, outs: ri(r, 0, 2), bases: { first: r() < 0.5, second: r() < 0.5, third: r() < 0.5 },
    inning, we_are_home: r() < 0.5, score_diff: ri(r, -3, 3),
    hitter: { id: 'h1', hand: pickOne(r, ['L', 'R']), lineup_slot: null, opp_grades: { contact: null, power: null, eye: null }, history: null,
      taps: { late_fastball: false, out_front_offspeed: false, crowds_plate: false } },
    on_deck: null,
    pitcher: { id: 'p1', hand: 'R', history: null, arsenal: clone(arsenal) },
    game_log: logFor10d(balls, strikes, inning), shaken_off_now: [],
  };
  return { s, seed: Math.floor(r() * 4294967296) };
}
const ARS10D = [
  ['FB+SL', [P9('Fastball', 'FB'), P9('Slider', 'SL')]],
  ['FB+CB', [P9('Fastball', 'FB'), P9('Curveball', 'CB')]],
  ['FB+CH', [P9('Fastball', 'FB'), P9('Changeup', 'CH')]],
  ['FB+SL+CH', [P9('Fastball', 'FB'), P9('Slider', 'SL'), P9('Changeup', 'CH')]],
];
const isFBCU = (s, c) => HS_OF[s.pitcher.arsenal.find((a) => a.name === c.pitch).kind] === 'Fastball' && c.intent === 'chase_up';

// 62 ------------------------------------------------------------------------------------------------
test('62 B4: a fastball chase-up is never called over a better close call that starts nothing, just to start a setup', () => {
  // (a) fixed cases: fastball + slider and fastball + curveball, no changeup, the counts where setup 1 can start
  const SEEDS = 200;
  const found = {}, seen = {};
  for (const [an, ars] of ARS10D.slice(0, 2)) {
    found[an] = 0; seen[an] = 0;
    for (const c of ['0-0', '0-1', '0-2', '1-0', '1-1', '1-2', '2-2', '3-2']) for (let outs = 0; outs < 3; outs++) for (const inning of [1, 2, 3, 4, 5, 6]) for (const home of [true, false]) {
      const [bb, ss] = c.split('-').map(Number);
      const s = sit({ count: { balls: bb, strikes: ss }, outs, inning, we_are_home: home });
      s.pitcher.arsenal = clone(ars);
      const q = E.call_v14(clone(s), B, 1, noCoach());
      const d = q.draw, st = openStarter(d), bt = betterThan(q.why.game.decided);
      const cu = d.close.find((x) => x.pitch === 'Fastball' && x.intent === 'chase_up');
      const fs = d.close.find((x) => x.pitch === 'Fastball' && x.intent === 'strike');
      if (!cu || !fs || !st(cu) || !cu.starts.includes(1) || st(fs) || !bt(fs, cu)) continue;
      found[an]++;
      const pool = drawPool(d, q.why.game.decided);
      assert(pool.some((x) => callKey(x) === callKey(fs)), `${an} ${c}, ${outs} out, inning ${inning}: the better Fastball strike is outside the pool`);
      if (seen[an] >= 3) continue;
      // the engine's own draws over 200 seeds follow that pool (the chase-up is drawn only by its own weight)
      seen[an]++;
      let cuN = 0, fsN = 0;
      for (let k = 1; k <= SEEDS; k++) {
        const r = E.call_v14(clone(s), B, k, noCoach());
        const want = walkPool(pool, mulberryFirstU(k));
        assert(callKey(r.call) === callKey(want), `${an} ${c} seed ${k}: call ${callKey(r.call)}, the pool gives ${callKey(want)}`);
        if (callKey(r.call) === callKey(cu)) cuN++;
        if (callKey(r.call) === callKey(fs)) fsN++;
      }
      assert(fsN > 0, `${an} ${c}: the Fastball strike was never called in ${SEEDS} seeds`);
    }
    assert(found[an] >= 1, `${an}: no case where the fastball chase-up starts setup 1 and a better Fastball strike is close`);
  }
  // (b) job 10d's grid (12 counts x 4 arsenals), the first 60 situations of each cell (seed 20261208 + cell, as b4grid.js)
  let calls = 0, cuCalls = 0, bad = 0;
  const badTxt = [];
  ARS10D.forEach(([an, ars], ai) => {
    for (let ci = 0; ci < 12; ci++) {
      const count = `${Math.floor(ci / 3)}-${ci % 3}`;
      const r = rngFrom(20261208 + ai * 12 + ci);
      for (let k = 0; k < 60; k++) {
        const { s, seed } = sit10d(r, count, ars);
        const q = E.call_v14(clone(s), B, seed, noCoach());
        calls++;
        if (!isFBCU(s, q.call)) continue;
        cuCalls++;
        const d = q.draw, st = openStarter(d), bt = betterThan(q.why.game.decided);
        const pool = drawPool(d, q.why.game.decided), inPool = new Set(pool.map(callKey));
        const cu = d.close.find((x) => callKey(x) === callKey(q.call));
        const left = d.close.filter((x) => !inPool.has(callKey(x)) && !st(x) && bt(x, cu));
        if (left.length) { bad++; if (badTxt.length < 5) badTxt.push(`${an} ${count} k ${k}: left out ${left.map(callKey).join(', ')} (group ${d.among})`); }
      }
    }
  });
  assert(bad === 0, `${bad} fastball chase-up calls with a better close call that starts nothing left out: ${badTxt.join('; ')}`);
  return `fixed cases: FB+SL ${found['FB+SL']}, FB+CB ${found['FB+CB']} (the Fastball strike in the pool every time; ${SEEDS} seeds replayed on 3 of each); grid sample ${calls} calls, ${cuCalls} fastball chase-ups, none with a better non-starter left out`;
});

// 63 ------------------------------------------------------------------------------------------------
test('63 the pool is the starters plus the calls that start nothing and are better than the worst starter; a tie goes to the starter', () => {
  // (a) random situations (test 38's generator): every group-3 result. The pool is the starters plus the close calls that
  // start nothing and are better than the worst starter; when no such call is better than any starter, the
  // pool is exactly the starters (job 10i fix, option B; replaces 'best is a starter -> pool = starters')
  const r = rngFrom(20261215);
  let n = 0, onlyStarters = 0, withBetter = 0, replays = 0;
  for (let i = 0; i < 20000; i++) {
    const x = gen38(r);
    if (!x) continue;
    const q = E.call_v14(x.s, B, x.seed, x.coach);
    const d = q.draw;
    if (d.among !== 'starts') continue;
    const st = openStarter(d), bt = betterThan(q.why.game.decided);
    n++;
    const starters = d.close.filter(st);
    let W = starters[0];
    starters.forEach((c) => { if (bt(W, c)) W = c; });
    const better = d.close.filter((c) => !st(c) && bt(c, W));
    const want = d.close.filter((c) => st(c) || better.includes(c));
    const pool = drawPool(d, q.why.game.decided);
    assert(JSON.stringify(pool.map(callKey)) === JSON.stringify(want.map(callKey)), `case ${i}: the pool is not the starters plus the calls better than the worst starter`);
    if (!better.length) { onlyStarters++; assert(JSON.stringify(pool.map(callKey)) === JSON.stringify(starters.map(callKey)), `case ${i}: no call beats a starter, but the pool is not exactly the starters`); }
    else withBetter++;
    const seeds = n <= 300 ? [x.seed, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [x.seed];
    for (const sd of seeds) {
      const q2 = sd === x.seed ? q : E.call_v14(clone(x.s), B, sd, clone(x.coach));
      assert(callKey(q2.call) === callKey(walkPool(want, mulberryFirstU(sd))), `case ${i} seed ${sd}: call ${callKey(q2.call)} is not the pool's draw`);
      replays++;
    }
  }
  assert(onlyStarters >= 50 && withBetter >= 50, `too few cases: starters only ${onlyStarters}, with a better call ${withBetter}`);
  // (b) a tie between the worst starter and a call that starts nothing: two fastballs that differ only in strike grade, on
  // a test bundle whose fastball strike-grade spread is 0 (so the grade moves no chance and the values tie); a strike grade
  // under 5.5 means that fastball starts no setup (contract 4.2 step 4 (d))
  const zo = clone(BRAW); delete zo.hash; zo.grades.g_ball.Fastball = 0; zo.hash = crypto.createHash('sha256').update(sortedJSON(zo)).digest('hex');
  const Z = E.load_bundle(JSON.stringify(zo));
  let ties = 0;
  const tieTxt = [];
  for (const c of ['0-0', '0-1', '1-0', '1-1', '0-2', '1-2', '2-2', '3-2']) for (let outs = 0; outs < 3; outs++) for (const inning of [1, 3, 5]) {
    const [bb, ss] = c.split('-').map(Number);
    const s = sit({ count: { balls: bb, strikes: ss }, outs, inning });
    s.pitcher.arsenal = [P9('Fastball', 'FB'), P9('Heater', 'FB', null, 1), P9('Changeup', 'CH')];
    const q = E.call_v14(clone(s), Z, 1, noCoach());
    const d = q.draw, st = openStarter(d);
    const a = d.close.find((x) => x.pitch === 'Fastball' && x.intent === 'strike'), h = d.close.find((x) => x.pitch === 'Heater' && x.intent === 'strike');
    if (!a || !h || d.among !== 'starts' || !st(a) || st(h)) continue;
    assert(a.value === h.value, `${c}: the twin fastballs do not tie (${a.value} vs ${h.value})`);
    const g = gapsOf(d.close, q.why.game.decided);
    const lowGap = Math.max(...d.close.filter(st).map((x) => g[d.close.indexOf(x)]));
    if (g[d.close.indexOf(a)] !== lowGap) continue;                     // the Fastball strike is the worst starter W
    ties++;
    const pool = drawPool(d, q.why.game.decided);
    assert(!pool.some((x) => x.pitch === 'Heater' && x.intent === 'strike'), `${c}: the tied Heater strike (starts nothing) is in the pool`);
    for (let k = 1; k <= 100; k++) {
      const q2 = E.call_v14(clone(s), Z, k, noCoach());
      assert(!(q2.call.pitch === 'Heater' && q2.call.intent === 'strike'), `${c} seed ${k}: the tied Heater strike was called`);
      assert(callKey(q2.call) === callKey(walkPool(pool, mulberryFirstU(k))), `${c} seed ${k}: call ${callKey(q2.call)} is not the pool's draw`);
    }
    if (tieTxt.length < 2) tieTxt.push(`${c}, ${outs} out, inning ${inning}`);
  }
  assert(ties >= 1, 'no tie between the worst starter and a call that starts nothing was built');
  return `${n} random group-3 results (pool = the starters only ${onlyStarters}, with a better call that starts nothing ${withBetter}; ${replays} draws replayed); ${ties} tied cases (e.g. ${tieTxt.join('; ')}): the tie went to the starter in 100 seeds each`;
});

// 64 ------------------------------------------------------------------------------------------------
// the rule (job 10i fix, option B), recomputed here from draw.close, the values and draw.used, without drawPool
function rule19(d, decided) {
  const used = new Set(d.used || []);
  const open = d.close.map((c) => c.starts.filter((k) => !used.has(k)).length > 0);
  if (d.among !== 'starts') return null;
  const vals = d.close.map((c) => c.value);
  const best = decided ? Math.min(...vals) : Math.max(...vals);
  const gaps = vals.map((v) => (decided ? v - best : best - v));
  let wGap = -Infinity;                                            // the worst starter's gap (job 10i fix, option B)
  gaps.forEach((g, k) => { if (open[k] && g > wGap) wGap = g; });
  return d.close.filter((c, k) => open[k] || gaps[k] < wGap);
}
test('64 20,000 random situations: the pool is the rule (option B), recomputed; better calls stay; hard rules; same inputs same result', () => {
  const r = rngFrom(20261216);
  let calls = 0, g3 = 0, kept = 0, replays = 0;
  for (let i = 0; i < 20000; i++) {
    const x = gen38(r);
    if (!x) continue;
    const { s, coach, seed } = x;
    const c = cnt(s);
    const paOn = coach.pitch_around && !s.bases.first;
    const res = E.call_v14(s, B, seed, coach);
    calls++;
    const it = res.call.intent;
    if (!paOn) {
      assert(!(NO_CHASE.has(c) && CHASE.includes(it)), `chase intent ${it} at ${c} (case ${i})`);
      if (STRIKE_ONLY.has(c)) {
        assert(it === 'strike', `intent ${it} at ${c} (case ${i})`);
        if (!coach.spot) assert(res.call.spot === null, `engine spot ${res.call.spot} at ${c} (case ${i})`);
      }
    } else if (!coach.spot || CHASE.includes(coach.spot)) assert(CHASE.includes(it), `pitch-around: intent ${it} (case ${i})`);
    assert(res.values.find((v) => v.pitch === res.call.pitch && v.intent === it).legal, `call not legal (case ${i})`);
    const again = E.call_v14(clone(s), B, seed, clone(coach));
    assert(JSON.stringify(again) === JSON.stringify(res), `same inputs gave a different result (case ${i})`);
    const d = res.draw, dec = res.why.game.decided;
    const pool = drawPool(d, dec, s, coach);
    const want = rule19(d, dec);
    if (!want) continue;
    g3++;
    assert(JSON.stringify(pool.map(callKey)) === JSON.stringify(want.map(callKey)), `case ${i}: drawPool and the recomputed rule differ`);
    // every close call better than the worst starter is in it; so no starter is drawn while a better call is left out
    const st = openStarter(d), bt = betterThan(dec);
    const starters = d.close.filter(st);
    let W = starters[0];
    starters.forEach((x2) => { if (bt(W, x2)) W = x2; });
    d.close.filter((x2) => bt(x2, W)).forEach((x2) => assert(want.includes(x2), `case ${i}: ${callKey(x2)} is better than the worst starter but outside the pool`));
    if (want.some((x2) => !st(x2))) kept++;
    // the engine drew from that pool: its own seed, and nine more seeds on the first 2,000 group-3 results
    const seeds = g3 <= 2000 ? [seed, 11, 22, 33, 44, 55, 66, 77, 88, 99] : [seed];
    for (const sd of seeds) {
      const q2 = sd === seed ? res : E.call_v14(clone(s), B, sd, clone(coach));
      assert(callKey(q2.call) === callKey(walkPool(want, mulberryFirstU(sd))), `case ${i} seed ${sd}: call ${callKey(q2.call)} is not the recomputed pool's draw`);
      replays++;
    }
  }
  report(`64 REPORT ${calls} calls: group 3 decided ${g3}, of them the pool keeps a better call that starts nothing ${kept}`);
  return `${calls} calls; group 3 ${g3}, pool keeps a better non-starter ${kept}; ${replays} draws replayed from the recomputed pool`;
});

// 65 ------------------------------------------------------------------------------------------------
test('65 groups 1 and 2, and a pool with no better non-starter, are START\'s engine exactly', () => {
  const g = spawnSync('git', ['show', `${START10I}:app/engine_v14.js`], { cwd: path.join(APP, '..'), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert(g.status === 0, `git show ${START10I.slice(0, 8)}:app/engine_v14.js failed: ${g.stderr}`);
  const sha = (t) => crypto.createHash('sha256').update(t, 'utf8').digest('hex');
  assert(sha(g.stdout) === '1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3', `START engine sha256 ${sha(g.stdout)}`);
  // job 10j (rev 21, Drew, Dec 9, ruling 2): START's engine with the brake keyed by the app kind, as this engine is
  let oldText = g.stdout;
  BRAKE_APP_KIND.forEach(([from, to]) => { assert(oldText.split(from).length === 2, `the brake line is not found once in ${START10I.slice(0, 8)}'s engine`); oldText = oldText.replace(from, to); });
  oldText = todayScaled(oldText, START10I.slice(0, 8));                    // job 10p (rev 26): piece 2 at today_scale x p2_ball
  const mod = { exports: {} };
  new Function('module', 'exports', oldText)(mod, mod.exports);
  const Eold = mod.exports, Bold = Eold.load_bundle(BTEXT);                 // the same bundle text, loaded by START's engine
  const strip = (res) => { const o = clone(res); delete o.code_version; return JSON.stringify(o); };
  // job 10k (Drew, Dec 9, ruling 3): START10I's engine still has setup 4's old start sentence; it is read as the new one
  // job 10l (Drew, Dec 10, ruling 4): the new one is now "Good setup pitch: off-speed again sets up the fastball."
  const S4_OLD = 'Good setup pitch: second off-speed in a row sets up the fastball.', S4_NEW = 'Good setup pitch: off-speed again sets up the fastball.';
  const SEEN = " (he's seen this one).";
  const reword = (res) => { const o = clone(res), l = o.why.setup.line;
    if (l === S4_OLD) o.why.setup.line = S4_NEW; else if (l === S4_OLD.replace(/\.$/, SEEN)) o.why.setup.line = S4_NEW.replace(/\.$/, SEEN);
    return o; };
  const by = { finishes: 0, missed: 0, all: 0, starts: 0 };
  let differ = 0, startsKept = 0;
  let skipped65 = 0, cut65 = 0;
  const check = (s, coach, seed, i, set) => {
    if (bestStrikeState(s, coach)) { skipped65++; return; }        // job 10m (rev 23), job 10n (rev 24: also 3-0 / 3-1): the rule changes these states on purpose
    const a = E.call_v14(clone(s), B, seed, clone(coach)), b = reword(Eold.call_v14(clone(s), Bold, seed, clone(coach)));
    if (chaseCut(s, b)) { cut65++; return; }                     // job 10o (rev 25): the rule changes these states on purpose
    const d = a.draw;
    assert(d.among === b.draw.among, `${set} case ${i}: the group changed (${b.draw.among} -> ${d.among})`);
    const pool = drawPool(d, a.why.game.decided), st = openStarter(d);
    const keeps = d.among === 'starts' && pool.some((x) => !st(x));
    if (keeps) { startsKept++; if (strip(a) !== strip(b)) differ++; return; }
    assert(strip(a) === strip(b), `${set} case ${i}: group ${d.among} with no better non-starter in the pool, but the result differs from START's engine`);
    by[d.among]++;
  };
  let r = rngFrom(20261205);                                       // test 1's 20,000 random situations
  for (let i = 0; i < 20000; i++) {
    const { s, coach, seed } = randomSituation(r);
    if (gameOver(s)) continue;
    if (coach.spot && CHASE.includes(coach.spot) && STRIKE_ONLY.has(cnt(s)) && !(coach.pitch_around && !s.bases.first)) continue;
    check(s, coach, seed, i, 'test 1');
  }
  r = rngFrom(20261209);                                           // test 38's 20,000 gen38 draws
  for (let i = 0; i < 20000; i++) {
    const x = gen38(r);
    if (!x) continue;
    check(x.s, x.coach, x.seed, i, 'gen38');
  }
  assert(by.finishes > 0 && by.missed > 0 && by.all > 0, `a group was never seen: ${JSON.stringify(by)}`);
  return `same as START's engine (code_version taken out): finishes ${by.finishes}, missed ${by.missed}, all ${by.all}, starts with no better non-starter ${by.starts}; group 3 keeping a better non-starter ${startsKept} (of them ${differ} differ: call or reason line); bases-loaded three-ball and 3-0 / 3-1 states skipped ${skipped65}; states with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 skipped ${cut65}`;
});

// 66 ------------------------------------------------------------------------------------------------
test('66 the reason line names the better calls; the label is the one the old rules give for the call', () => {
  const NEW = 'Mixing among the close calls that start a setup and the ones better than at least one of them.';
  const OLD_MANY = 'Mixing only among the close calls that start a setup.', OLD_ONE = 'Of the close calls, this one starts a setup.';
  const FINW = { s1_base_chase_down: 'Finishes the setup: fastball up, now the off-speed pitch just below the zone.',
    s1_base_strike: 'Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone.',
    s2_base_chase_away: 'Finishes the setup: fastball in, now the off-speed pitch off the outside edge.',
    s2_base_strike: 'Finishes the setup: fastball in, now the off-speed pitch for a strike.',
    s3_base: 'Finishes the setup: fastball, now the changeup.', s4_base: 'Finishes the setup: two off-speed pitches, now the fastball.',
    s7_base: 'Finishes the setup: fastball high in the zone, now the fastball above it.', s9_base: 'Follows the first-pitch breaking ball he took for a strike.' };
  const STAW = { 1: 'Good setup pitch: fastball up sets up the off-speed pitch low.', 2: 'Good setup pitch: fastball in sets up the off-speed pitch away.',
    3: 'Good setup pitch: sets up the changeup next.', 4: 'Good setup pitch: off-speed again sets up the fastball.', // job 10l (ruling 4)
    7: 'Good setup pitch: fastball high in the zone with two strikes sets up the fastball above it.',
    9: 'Good setup pitch: a first-pitch breaking ball for a strike sets up the 0-1 pitch.' };
  const DOORW = { front: 'Front door sinker: starts at his hip, comes back over the inside corner.', back: 'Back door: starts off the outside edge, comes back over the outside corner.' };
  const NUM = Object.fromEntries(B.setups.map((t) => [t.id, t.number]));
  const seen = (x, n, used) => (used.includes(n) ? x.replace(/\.$/, " (he's seen this one).") : x);
  // 6.1a for the called pitch, from why.setup's door, finishes and starts (the lowest of each)
  const label = (res) => {
    const w = res.why.setup, used = w.used;
    if (w.door) return DOORW[w.door];
    if (w.finishes) return seen(w.finishes === 's1_base_strike' && !DOWN_SPOTS.includes(res.call.spot) ? 'Finishes the setup: fastball up, now the off-speed pitch for a strike.' : FINW[w.finishes], NUM[w.finishes], used);
    if (w.group === 'missed') return 'Back to the pitch he missed earlier.';
    if (w.starts) return seen(STAW[NUM[w.starts]], NUM[w.starts], used);
    return null;
  };
  const r = rngFrom(20261217);
  const n = { newLine: 0, wholeClose: 0, oldMany: 0, oldOne: 0, nonStarterCalled: 0, labels: 0 };
  for (let i = 0; i < 20000; i++) {
    const x = gen38(r);
    if (!x) continue;
    const res = E.call_v14(x.s, B, x.seed, x.coach);
    const d = res.draw;
    if (d.among !== 'starts') { assert(!res.why.line.includes(NEW), `case ${i}: the new sentence outside group 3`); continue; }
    const pool = drawPool(d, res.why.game.decided), st = openStarter(d);
    const keeps = pool.some((c) => !st(c));
    const line = res.why.line;
    if (pool.length < d.close.length) {
      if (keeps) { assert(line.includes(' ' + NEW) && !line.includes(OLD_MANY) && !line.includes(OLD_ONE), `case ${i}: the pool keeps a better non-starter but the line is "${line}"`); n.newLine++; }
      else if (pool.length > 1) { assert(line.includes(' ' + OLD_MANY) && !line.includes(NEW), `case ${i}: "${line}"`); n.oldMany++; }
      else { assert(line.includes(' ' + OLD_ONE) && !line.includes(NEW), `case ${i}: "${line}"`); n.oldOne++; }
    } else {
      // the setup rule left no close call out: no group sentence, as before
      assert(!line.includes(NEW) && !line.includes(OLD_MANY) && !line.includes(OLD_ONE), `case ${i}: a group sentence with no call left out: "${line}"`);
      if (keeps) n.wholeClose++;
    }
    if (keeps) {
      assert(res.why.setup.line === label(res), `case ${i}: label "${res.why.setup.line}", the old rules give "${label(res)}"`);
      n.labels++;
      if (!st(d.close.find((c) => callKey(c) === callKey(res.call)))) n.nonStarterCalled++;
    }
  }
  assert(n.newLine >= 20, `only ${n.newLine} results with the new sentence`);
  return `new sentence ${n.newLine}; pool keeps a non-starter but no call left out (no group sentence) ${n.wholeClose}; old sentences kept: several ${n.oldMany}, one ${n.oldOne}; labels checked ${n.labels} (of them the call starts nothing open ${n.nonStarterCalled})`;
});

// ================================================================================================== job 10k (contract rev 20)
// 72 ------------------------------------------------------------------------------------------------
const START10K = '836fefb86948b6a98ef11ce9aaed0ff81c4d27bf';
test('72 setup 4 wording only: every output but the label is START\'s engine; the label changes only from the old setup 4 sentence to the new', () => {
  const g = spawnSync('git', ['show', `${START10K}:app/engine_v14.js`], { cwd: path.join(APP, '..'), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert(g.status === 0, `git show ${START10K.slice(0, 8)}:app/engine_v14.js failed: ${g.stderr}`);
  const sha = (t) => crypto.createHash('sha256').update(t, 'utf8').digest('hex');
  assert(sha(g.stdout) === 'af5657a43f8a9d1a856a43198076583dc0f6e991ca227e08bfe772efd14ff28d', `START engine sha256 ${sha(g.stdout)}`);
  // job 10j (rev 21, Drew, Dec 9, ruling 2): START10K's engine with the brake keyed by the app kind, as this engine is
  let oldText = g.stdout;
  BRAKE_APP_KIND.forEach(([from, to]) => { assert(oldText.split(from).length === 2, `the brake line is not found once in ${START10K.slice(0, 8)}'s engine`); oldText = oldText.replace(from, to); });
  oldText = todayScaled(oldText, START10K.slice(0, 8));                    // job 10p (rev 26): piece 2 at today_scale x p2_ball
  const mod = { exports: {} };
  new Function('module', 'exports', oldText)(mod, mod.exports);
  const Eold = mod.exports, Bold = Eold.load_bundle(BTEXT);                 // the same bundle text, loaded by START's engine
  // job 10l (Drew, Dec 10, ruling 4): the new side's expected label is the round 5 sentence
  const OLD4 = 'Good setup pitch: second off-speed in a row sets up the fastball.', NEW4 = 'Good setup pitch: off-speed again sets up the fastball.';
  const SEEN = " (he's seen this one).";
  const noLabel = (res) => { const o = clone(res); delete o.code_version; delete o.why.setup.line; return JSON.stringify(o); };
  const r = rngFrom(20261210);
  const n = { calls: 0, same: 0, changed: 0, changedSeen: 0 };
  for (let i = 0; i < 20000; i++) {
    const x = gen38(r);
    if (!x) continue;
    if (bestStrikeState(x.s, x.coach)) { n.skipped = (n.skipped || 0) + 1; continue; }   // job 10m (rev 23), job 10n (rev 24: also 3-0 / 3-1): the rule changes these states on purpose
    const a = E.call_v14(clone(x.s), B, x.seed, clone(x.coach)), b = Eold.call_v14(clone(x.s), Bold, x.seed, clone(x.coach));
    if (chaseCut(x.s, b)) { n.cut = (n.cut || 0) + 1; continue; }        // job 10o (rev 25): the rule changes these states on purpose
    n.calls++;
    assert(noLabel(a) === noLabel(b), `case ${i}: an output other than the label differs from START's engine (call ${callKey(b.call)} -> ${callKey(a.call)})`);
    const lo = b.why.setup.line, ln = a.why.setup.line;
    if (lo === OLD4) { assert(ln === NEW4, `case ${i}: START's label "${lo}", new "${ln}"`); n.changed++; }
    else if (lo === OLD4.replace(/\.$/, SEEN)) { assert(ln === NEW4.replace(/\.$/, SEEN), `case ${i}: START's label "${lo}", new "${ln}"`); n.changed++; n.changedSeen++; }
    else { assert(ln === lo, `case ${i}: START's label "${lo}" is not setup 4's sentence but the new label is "${ln}"`); n.same++; }
  }
  assert(n.changed >= 20 && n.changedSeen >= 1, `too few setup 4 start labels to check: ${JSON.stringify(n)}`);
  return `${n.calls} calls, every output but the label equal to START's engine (code_version taken out); labels changed ${n.changed} (with "(he's seen this one)" ${n.changedSeen}), all old setup 4 sentence -> new; unchanged ${n.same}; bases-loaded three-ball and 3-0 / 3-1 states skipped ${n.skipped || 0}; states with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 skipped ${n.cut || 0}`;
});

// ================================================================================================== job 10j (contract rev 21)
// Drew, Dec 9, ruling 2: in the "has he missed this same pitch?" check (group 2, the brake) four-seam (FB), cutter (FC) and
// two-seam with sinker (SI) are three separate pitches; piece 4 (the swing-and-miss bump) stays one fastball group.
const START10J = '39fee292677fb0dc1b9db90190c4715b07ea1cf2';
let ESTART10J = null;
function start10j() {                                                       // START's engine (revision 20, job 10k) and the same bundle
  if (ESTART10J) return ESTART10J;
  const g = spawnSync('git', ['show', `${START10J}:app/engine_v14.js`], { cwd: path.join(APP, '..'), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert(g.status === 0, `git show ${START10J.slice(0, 8)}:app/engine_v14.js failed: ${g.stderr}`);
  const sha = crypto.createHash('sha256').update(g.stdout, 'utf8').digest('hex');
  assert(sha === 'b3b1305663abb4b7f7eb7c4ba7c4853c355c94e4a97e5011b5fa037080e5655d', `START engine sha256 ${sha}`);
  const mod = { exports: {} };
  new Function('module', 'exports', todayScaled(g.stdout, START10J.slice(0, 8)))(mod, mod.exports);   // job 10p (rev 26): piece 2 at today_scale x p2_ball
  ESTART10J = { E: mod.exports, B: mod.exports.load_bundle(BTEXT) };
  return ESTART10J;
}
// the two-fastball test pitcher (four-seam, cutter, changeup, slider; hand R; no tags) and a sinker pitcher (two SI pitches,
// one tagged two-seam, one untagged)
const P10 = () => ({ id: 'p10', hand: 'R', history: null, arsenal: [P9('Fastball', 'FB'), P9('Cutter', 'FC'), P9('Changeup', 'CH'), P9('Slider', 'SL')] });
const P_SI = () => ({ id: 'p8', hand: 'R', history: null, arsenal: [P9('Two-seam', 'SI', 'two-seam'), P9('Sinker', 'SI'), P9('Changeup', 'CH'), P9('Slider', 'SL')] });
const H10 = (pid, name, kind, result) => logEntry(pid, 'h1', name, kind, result);
// 54 situations (count 0-1, 1-1, 2-1; outs; innings): this hitter's earlier at-bat `first`, another hitter, then this at-bat
// (balls, then a changeup called strike). For each pitch name: the missed flags of its close calls, and the groups drawn.
function look10j(pitcher, first, eng) {
  const en = eng || { E, B };
  const out = { flags: {}, among: [], res: [] };
  for (const balls of [0, 1, 2]) for (let outs = 0; outs < 3; outs++) for (const inning of [1, 2, 3, 4, 5, 6]) {
    const now = [];
    for (let k = 0; k < balls; k++) now.push(H10(pitcher.id, 'Changeup', 'CH', 'ball'));
    now.push(H10(pitcher.id, 'Changeup', 'CH', 'called'));
    const s = sit({ count: { balls, strikes: 1 }, outs, inning, pitcher });
    s.game_log = first.concat([logEntry(pitcher.id, 'h5', 'Changeup', 'CH', 'inplay')], now);
    const r = en.E.call_v14(s, en.B, 1, noCoach());
    if (en.E === E) drawPool(r.draw, r.why.game.decided);
    r.draw.close.forEach((c) => { (out.flags[c.pitch] = out.flags[c.pitch] || []).push(c.missed); });
    out.among.push(r.draw.among);
    out.res.push(r);
  }
  return out;
}
const allIs10j = (x, name, v, what) => {
  const f = x.flags[name] || [];
  assert(f.length > 0, `${what}: ${name} was never close`);
  assert(f.every((y) => y === v), `${what}: ${name} missed flags ${f.join(',')}, expected all ${v}`);
  return f.length;
};

// job 10l (Drew, Dec 10, ruling 4): setup 4's round 4 start sentence (START10J's engine) read as the round 5 one, same ending
const S4_R4 = 'Off-speed again: sets up the fastball.', S4_R5 = 'Good setup pitch: off-speed again sets up the fastball.';
function reword10l(res) {
  const o = clone(res), l = o.why.setup.line, SEEN = " (he's seen this one).";
  if (l === S4_R4) o.why.setup.line = S4_R5; else if (l === S4_R4.replace(/\.$/, SEEN)) o.why.setup.line = S4_R5.replace(/\.$/, SEEN);
  return o;
}

// 67 ------------------------------------------------------------------------------------------------
test('67 two fastballs: after a four-seam whiff a close four-seam call is in group 2, a close cutter call is not', () => {
  const x = look10j(P10(), [H10('p10', 'Fastball', 'FB', 'whiff'), H10('p10', 'Changeup', 'CH', 'inplay')]);
  const nFB = allIs10j(x, 'Fastball', true, 'four-seam whiff');
  const nFC = allIs10j(x, 'Cutter', false, 'four-seam whiff');
  let both = 0, cutterDrawn = 0;
  x.res.forEach((r) => {
    const fb = r.draw.close.some((c) => c.pitch === 'Fastball'), fc = r.draw.close.some((c) => c.pitch === 'Cutter');
    if (fb && fc) both++;
    if (r.draw.among === 'missed' && drawPool(r.draw, r.why.game.decided).some((c) => c.pitch === 'Cutter')) cutterDrawn++;
  });
  assert(both > 0, 'four-seam and cutter were never close together');
  assert(cutterDrawn === 0, `the cutter was in group 2's pool ${cutterDrawn} times`);
  assert(x.among.some((a) => a === 'missed'), 'group 2 never decided');
  return `${x.res.length} situations: four-seam close ${nFB} times (in group 2 every time), cutter close ${nFC} times (never), both close in ${both}`;
});

// 68 ------------------------------------------------------------------------------------------------
test('68 a whiff on the four-seam, then a foul on the cutter: the four-seam stays in group 2 (under START the foul released it)', () => {
  const first = [H10('p10', 'Fastball', 'FB', 'whiff'), H10('p10', 'Cutter', 'FC', 'foul'), H10('p10', 'Changeup', 'CH', 'inplay')];
  const x = look10j(P10(), first);
  const nFB = allIs10j(x, 'Fastball', true, 'new: four-seam whiff, cutter foul');
  allIs10j(x, 'Cutter', false, 'new: four-seam whiff, cutter foul');
  const o = look10j(P10(), first, start10j());                           // START's engine (revision 20): one fastball kind
  allIs10j(o, 'Fastball', false, "START: four-seam whiff, cutter foul");
  allIs10j(o, 'Cutter', false, "START: four-seam whiff, cutter foul");
  // and a four-seam foul releases it now too
  const y = look10j(P10(), [H10('p10', 'Fastball', 'FB', 'whiff'), H10('p10', 'Fastball', 'FB', 'foul'), H10('p10', 'Changeup', 'CH', 'inplay')]);
  allIs10j(y, 'Fastball', false, 'new: four-seam whiff, four-seam foul');
  return `four-seam close ${nFB} times, in group 2 every time; START's engine: out of group 2 every time (the cutter foul released it); a four-seam foul releases it`;
});

// 69 ------------------------------------------------------------------------------------------------
test('69 SI covers two-seam and sinker: a sinker tagged two-seam and one untagged count as one pitch', () => {
  const p = P_SI();
  const end = H10('p8', 'Changeup', 'CH', 'inplay');
  const a = look10j(p, [H10('p8', 'Two-seam', 'SI', 'whiff'), end]);
  const n1 = allIs10j(a, 'Sinker', true, 'whiff on the two-seam');
  const n2 = allIs10j(a, 'Two-seam', true, 'whiff on the two-seam');
  const b = look10j(p, [H10('p8', 'Sinker', 'SI', 'whiff'), end]);
  allIs10j(b, 'Two-seam', true, 'whiff on the untagged sinker');
  allIs10j(b, 'Sinker', true, 'whiff on the untagged sinker');
  const c = look10j(p, [H10('p8', 'Two-seam', 'SI', 'whiff'), H10('p8', 'Sinker', 'SI', 'foul'), end]);
  allIs10j(c, 'Two-seam', false, 'two-seam whiff, then a sinker foul');
  allIs10j(c, 'Sinker', false, 'two-seam whiff, then a sinker foul');
  // another pitcher's sinker whiff (the log holds the kind only) brakes in our two-seam
  const d = look10j(p, [H10('p2', 'Sinker', 'SI', 'whiff'), end]);
  allIs10j(d, 'Two-seam', true, "another pitcher's sinker whiff");
  return `after a two-seam whiff the untagged sinker is in group 2 (${n1} close calls) and so is the two-seam (${n2}); either one's whiff brakes both, either one's foul releases both`;
});

// 70 ------------------------------------------------------------------------------------------------
test("70 piece 4 unchanged: after a four-seam whiff the cutter's chances (bump on) equal START's", () => {
  const S = start10j();
  let n = 0;
  for (const first of [[H10('p10', 'Fastball', 'FB', 'whiff')], [H10('p10', 'Fastball', 'FB', 'whiff'), H10('p10', 'Cutter', 'FC', 'foul')], [H10('p2', 'Sinker', 'SI', 'whiff')]]) {
    for (const strikes of [0, 1, 2]) {
      const s = sit({ count: { balls: 1, strikes }, pitcher: P10() });
      s.game_log = first.concat([H10('p10', 'Changeup', 'CH', 'inplay')]);
      for (const a of s.pitcher.arsenal) for (const it of INTENTS) {
        const x = E.explain(clone(s), B, a.name, it), y = S.E.explain(clone(s), S.B, a.name, it);
        const noSm = (q) => { const o = clone(q); delete o.strike_measure; delete o.strike_measure_chances; return JSON.stringify(o); };   // job 10n (rev 24): explain shows the strike measure (information only)
        assert(noSm(x) === JSON.stringify(y), `${a.name} ${it} at 1-${strikes}: explain differs from START's`);
        if (a.kind === 'FC' || a.kind === 'FB') assert(x.x4 === 1, `${a.name}: x4 = ${x.x4}, the bump should be on`);
        n++;
      }
    }
  }
  return `${n} explain() results equal START's exactly; the four-seam's and cutter's x4 = 1 after any fastball whiff`;
});

// 71 ------------------------------------------------------------------------------------------------
test('71 20,000 random situations: group 2 is the app-kind brake, recomputed; hard rules; same inputs same result; every change has two fastball kinds (arsenal and log together) or two fastball pitches', () => {
  const S = start10j();
  const FBK10 = new Set(['FB', 'SI', 'FC']);
  const strip = (res) => { const o = clone(res); delete o.code_version; return JSON.stringify(o); };
  const r = rngFrom(20261210);
  let calls = 0, flagged = 0, g2 = 0, g2old = 0, differ = 0, flagDiffer = 0;
  for (let i = 0; i < 20000; i++) {
    const { s, coach, seed } = randomSituation(r);
    if (gameOver(s)) continue;
    const c = cnt(s);
    const paOn = coach.pitch_around && !s.bases.first;
    if (coach.spot && CHASE.includes(coach.spot) && STRIKE_ONLY.has(c) && !paOn) continue;
    const res = E.call_v14(clone(s), B, seed, clone(coach));
    calls++;
    // hard rules (as test 28)
    const it = res.call.intent;
    if (!paOn) {
      assert(!(NO_CHASE.has(c) && CHASE.includes(it)), `chase intent ${it} at ${c} (case ${i})`);
      if (STRIKE_ONLY.has(c)) {
        assert(it === 'strike', `intent ${it} at ${c} (case ${i})`);
        if (coach.spot && ZONE_SPOTS.includes(coach.spot)) assert(res.call.spot === coach.spot, `coach spot not kept at ${c} (case ${i})`);
        else assert(res.call.spot === null, `spot ${res.call.spot} at ${c} (case ${i})`);
      }
    } else if (!coach.spot || CHASE.includes(coach.spot)) assert(CHASE.includes(it), `pitch-around: intent ${it} (case ${i})`);
    // group 2 recomputed: the last swing (whiff, foul, in play) by this hitter at the call's app kind, any pitcher, was a whiff
    const kindOf = Object.fromEntries(s.pitcher.arsenal.map((a) => [a.name, a.kind]));
    const lastSwing = {};
    s.game_log.forEach((e) => { if (e.hitter_id === s.hitter.id && ['whiff', 'foul', 'inplay'].includes(e.result)) lastSwing[e.kind] = e.result; });
    res.draw.close.forEach((x) => {
      const want = lastSwing[kindOf[x.pitch]] === 'whiff';
      assert(x.missed === want, `case ${i}: ${callKey(x)} missed ${x.missed}, the app-kind brake gives ${want}`);
      if (want) flagged++;
    });
    drawPool(res.draw, res.why.game.decided, s, coach);                    // checks draw.among against the flags
    if (res.draw.among === 'missed') g2++;
    const again = E.call_v14(clone(s), B, seed, clone(coach));
    assert(JSON.stringify(again) === JSON.stringify(res), `same inputs gave a different result (case ${i})`);
    // against START's engine
    if (bestStrikeState(s, coach)) continue;                               // job 10m (rev 23), job 10n (rev 24: also 3-0 / 3-1): the rule changes these states on purpose
    // job 10l (Drew, Dec 10, ruling 4): START10J's engine has setup 4's round 4 start sentence; it is read as the new one
    const old = reword10l(S.E.call_v14(clone(s), S.B, seed, clone(coach)));
    if (chaseCut(s, old)) continue;                                        // job 10o (rev 25): the rule changes these states on purpose
    if (old.draw.among === 'missed') g2old++;
    const flagsOf = (q) => JSON.stringify(q.draw.close.map((x) => [callKey(x), x.missed]));
    const sameFlags = flagsOf(old) === flagsOf(res);
    if (!sameFlags) flagDiffer++;
    if (sameFlags) assert(strip(old) === strip(res), `case ${i}: group 2's members are START's but the result differs`);
    if (callKey(old.call) !== callKey(res.call) || old.call.spot !== res.call.spot) {
      differ++;
      // Drew, Dec 10, ruling 1: two fastball kinds counting the arsenal and the game log together, or two fastball pitches in the arsenal
      const nFast = s.pitcher.arsenal.filter((a) => FBK10.has(a.kind)).length;
      const kinds = new Set(s.pitcher.arsenal.map((a) => a.kind).concat(s.game_log.map((e) => e.kind)).filter((k) => FBK10.has(k)));
      assert(kinds.size >= 2 || nFast >= 2, `case ${i}: the call changed with fewer than two fastball kinds (arsenal and log together) and fewer than two fastball pitches`);
      assert(!sameFlags, `case ${i}: the call changed but group 2's members did not`);
    }
  }
  report(`71 REPORT ${calls} calls: group 2 decided ${g2} (START ${g2old}); group 2's members differ from START's in ${flagDiffer}; calls changed (pitch, intent or spot) ${differ}`);
  assert(differ > 0, 'no call changed: the test cannot see the split');
  return `${calls} calls; ${flagged} close calls in group 2, every one the recomputed app-kind brake; group 2 decided ${g2} (START ${g2old}); changed calls ${differ}, each with two fastball kinds (arsenal and log together) or two fastball pitches in the arsenal`;
});

// ================================================================================================== job 10l (contract rev 22)
// 73 ------------------------------------------------------------------------------------------------
const START10L = '43255ddbc002a7495d312c6ddf4a9f897d7dee1e';
test('73 setup 4 wording only (round 5): every output but the label is START\'s engine; the label changes only from the round 4 setup 4 sentence to the new, same ending', () => {
  const g = spawnSync('git', ['show', `${START10L}:app/engine_v14.js`], { cwd: path.join(APP, '..'), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert(g.status === 0, `git show ${START10L.slice(0, 8)}:app/engine_v14.js failed: ${g.stderr}`);
  const sha = (t) => crypto.createHash('sha256').update(t, 'utf8').digest('hex');
  assert(sha(g.stdout) === '539cc9cd0611eada1d18758f04e473f78d5149d95d837c63b77c2063bf6fc955', `START engine sha256 ${sha(g.stdout)}`);
  const mod = { exports: {} };
  new Function('module', 'exports', todayScaled(g.stdout, START10L.slice(0, 8)))(mod, mod.exports);   // job 10p (rev 26): piece 2 at today_scale x p2_ball
  const Eold = mod.exports, Bold = Eold.load_bundle(BTEXT);                 // the same bundle text, loaded by START's engine
  const OLD4 = 'Off-speed again: sets up the fastball.', NEW4 = 'Good setup pitch: off-speed again sets up the fastball.';
  const SEEN = " (he's seen this one).";
  const noLabel = (res) => { const o = clone(res); delete o.code_version; delete o.why.setup.line; return JSON.stringify(o); };
  const r = rngFrom(20261218);
  const n = { calls: 0, same: 0, changed: 0, changedSeen: 0 };
  for (let i = 0; i < 20000; i++) {
    const x = gen38(r);
    if (!x) continue;
    if (bestStrikeState(x.s, x.coach)) { n.skipped = (n.skipped || 0) + 1; continue; }   // job 10m (rev 23), job 10n (rev 24: also 3-0 / 3-1): the rule changes these states on purpose
    const a = E.call_v14(clone(x.s), B, x.seed, clone(x.coach)), b = Eold.call_v14(clone(x.s), Bold, x.seed, clone(x.coach));
    if (chaseCut(x.s, b)) { n.cut = (n.cut || 0) + 1; continue; }        // job 10o (rev 25): the rule changes these states on purpose
    n.calls++;
    assert(noLabel(a) === noLabel(b), `case ${i}: an output other than the label differs from START's engine (call ${callKey(b.call)} -> ${callKey(a.call)})`);
    const lo = b.why.setup.line, ln = a.why.setup.line;
    if (lo === OLD4) { assert(ln === NEW4, `case ${i}: START's label "${lo}", new "${ln}"`); n.changed++; }
    else if (lo === OLD4.replace(/\.$/, SEEN)) { assert(ln === NEW4.replace(/\.$/, SEEN), `case ${i}: START's label "${lo}", new "${ln}"`); n.changed++; n.changedSeen++; }
    else { assert(ln === lo, `case ${i}: START's label "${lo}" is not setup 4's sentence but the new label is "${ln}"`); n.same++; }
  }
  assert(n.changed >= 20 && n.changedSeen >= 1, `too few setup 4 start labels to check: ${JSON.stringify(n)}`);
  return `${n.calls} calls, every output but the label equal to START's engine (code_version taken out); labels changed ${n.changed} (with "(he's seen this one)" ${n.changedSeen}), all round 4 setup 4 sentence -> new; unchanged ${n.same}; bases-loaded three-ball and 3-0 / 3-1 states skipped ${n.skipped || 0}; states with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 skipped ${n.cut || 0}`;
});

// ================================================================================================== job 10m (contract rev 23)
// Drew, Dec 10, round 6, ruling 2: when a walk would force in a run (bases loaded with three balls) the call is the pitcher's
// best strike pitch: the highest strike chance 1 - P[ball] - P[hbp] (explain().chances, today's results included), intent
// strike, no spot; an exact tie goes to the better value. Drew's answer, Dec 10 (option (b)): a coach chase spot there is
// ignored with the note "Chase spot ignored: a walk forces in a run." (at 3-0 / 3-1 the existing error stays).
const START10M = '520a7fbaf795a3d45faa47c10db561b82c0ec9e0';
let ESTART10M = null;
function start10m() {                                                       // START's engine (revision 22, job 10l) and the same bundle
  if (ESTART10M) return ESTART10M;
  const g = spawnSync('git', ['show', `${START10M}:app/engine_v14.js`], { cwd: path.join(APP, '..'), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert(g.status === 0, `git show ${START10M.slice(0, 8)}:app/engine_v14.js failed: ${g.stderr}`);
  const sha = crypto.createHash('sha256').update(g.stdout, 'utf8').digest('hex');
  assert(sha === 'b8edccec9de971a3f6f47b43f062467e691cf8b81359017878d278b71248c31c', `START engine sha256 ${sha}`);
  const mod = { exports: {} };
  new Function('module', 'exports', todayScaled(g.stdout, START10M.slice(0, 8)))(mod, mod.exports);   // job 10p (rev 26): piece 2 at today_scale x p2_ball
  ESTART10M = { E: mod.exports, B: mod.exports.load_bundle(BTEXT) };
  return ESTART10M;
}
const CHASE_NOTE = 'Chase spot ignored: a walk forces in a run.';
// the best strike pitch, worked out from explain() only: the pitches legal at intent strike (off today, then shake-off, each
// ignored if it would leave no pitch), the highest 1 - P[ball] - P[hbp]; an exact tie to the better value (lower in a decided
// game), then the first in the arsenal
function bestStrike10m(s, coach, b) {
  let left = s.pitcher.arsenal.map((a) => a.name);
  const off = left.filter((n) => coach.off_today.includes(n));
  if (off.length && off.length < left.length) left = left.filter((n) => !off.includes(n));
  const sh = left.filter((n) => (s.shaken_off_now || []).includes(n));
  if (sh.length && sh.length < left.length) left = left.filter((n) => !sh.includes(n));
  let best = null;
  const rows = left.map((n) => { const x = E.explain(clone(s), b || B, n, 'strike'); return { pitch: n, sc: 1 - x.chances[0] - x.chances[1], value: x.value, decided: x.decided }; });
  rows.forEach((r) => { if (!best || r.sc > best.sc || (r.sc === best.sc && (r.decided ? r.value < best.value : r.value > best.value))) best = r; });
  return { best, rows };
}
// job 10n (rev 24, Drew, Dec 11, ruling 1): the best strike pitch recomputed from the bundle with the test's own code
// (contract 4.2a): the strike measure = base_pooled[count], the strike grade's ball term, rescale, piece 2 on the ball
// chance (this pitcher's log by HS kind, shake-offs counted while fewer than shake_off_pitches of his pitches followed, and
// this call's shake-offs; blended toward strike_rate with today_pseudo; size today_scale x p2_ball (job 10p, rev 26); the 1e-12 / 1 - 1e-9 clip), rescale,
// 1 - P[ball] - P[hbp]. Job 10q (rev 27, Drew, Dec 11, step B, ruling 2): the grade's step is the shared grades.g_ball_shared
// and today's blend goes toward the shared strike_rate_shared (one step and one rate for every kind). Legal pitches as 4.1 (off today, then shake-off, each ignored if it would leave none). An exact tie
// goes to the higher HS count-table strike chance, then the better explain().value, then the first in the arsenal.
// tie_by: the step that settled the best pitch against an exactly tied measure ('hs_table', 'value', 'arsenal'), else null.
function measure10n(s, a, b) {
  const t = HS_OF[a.kind], c = cnt(s);
  const kindOf = Object.fromEntries(s.pitcher.arsenal.map((x) => [x.name, HS_OF[x.kind]]));
  const td = { s: 0, n: 0 };
  const mine = s.game_log.filter((e) => e.pitcher_id === s.pitcher.id);
  mine.forEach((e, j) => {
    if (HS_OF[e.kind] === t) { td.n++; if (['called', 'whiff', 'foul', 'inplay'].includes(e.result)) td.s++; }
    if (mine.length - j < b.settings.shake_off_pitches) (e.shaken_off || []).forEach((nm) => { if (kindOf[nm] === t) td.n++; });
  });
  (s.shaken_off_now || []).forEach((nm) => { if (kindOf[nm] === t) td.n++; });
  const resc = (v) => { const z = v[0] + v[1] + v[2] + v[3] + v[4] + v[5]; return v.map((x) => x / z); };
  const lg = (p) => Math.log(p / (1 - p));
  let v = b.base_pooled[c].slice();
  if (a.strike_grade !== null && a.strike_grade !== undefined) v[0] = v[0] * Math.exp(-b.grades.g_ball_shared * (a.strike_grade - b.grades.center));   // job 10q (rev 27)
  v = resc(v);
  const m = b.strike_rate_shared, L4 = b.settings.today_pseudo;                                                   // job 10q (rev 27)
  const x2 = td.n > 0 ? lg((td.s + L4 * m) / (td.n + L4)) - lg(m) : 0;
  const p = Math.min(Math.max(v[0], 1e-12), 1 - 1e-9);
  v[0] = 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + (0 + (b.settings.today_scale * b.pieces.p2_ball) * x2))));   // job 10p (rev 26): today_scale
  const P = resc(v);
  return { m: 1 - P[0] - P[1], P, today: td };
}
function bestStrike10n(s, coach, b) {
  b = b || B;
  let left = s.pitcher.arsenal.map((a) => a.name);
  const off = left.filter((n) => (coach.off_today || []).includes(n));
  if (off.length && off.length < left.length) left = left.filter((n) => !off.includes(n));
  const sh = left.filter((n) => (s.shaken_off_now || []).includes(n));
  if (sh.length && sh.length < left.length) left = left.filter((n) => !sh.includes(n));
  const rows = left.map((n) => {
    const a = s.pitcher.arsenal.find((x) => x.name === n), A = b.base[cnt(s)][HS_OF[a.kind]];
    const x = E.explain(clone(s), b, n, 'strike', clone(coach));
    return { pitch: n, m: measure10n(s, a, b).m, ht: 1 - A[0] - A[1], value: x.value, decided: x.decided, engine_m: x.strike_measure };
  });
  let best = null, tie_by = null;
  rows.forEach((r) => {
    if (!best) { best = r; return; }
    if (r.m !== best.m) { if (r.m > best.m) { best = r; tie_by = null; } return; }
    const step = r.ht !== best.ht ? 'hs_table' : (r.value !== best.value ? 'value' : 'arsenal');
    if (step === 'hs_table' ? r.ht > best.ht : step === 'value' ? (r.decided ? r.value < best.value : r.value > best.value) : false) best = r;
    tie_by = step;
  });
  return { best, rows, tie_by };
}
const START10N = '8c79297a963a61f40cd68203e56251cd08100c56';
let ESTART10N = null, ESTART10N_AS_WAS = null;
// asWas (job 10p): the frozen engine as it was, piece 2 at the measured size (test 79's record of what the blind set called)
function start10n(asWas) {                                                  // START's engine (the frozen engine, revision 23) and this bundle
  if (!asWas && ESTART10N) return ESTART10N;
  if (asWas && ESTART10N_AS_WAS) return ESTART10N_AS_WAS;
  const g = spawnSync('git', ['show', `${START10N}:app/engine_v14.js`], { cwd: path.join(APP, '..'), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert(g.status === 0, `git show ${START10N.slice(0, 8)}:app/engine_v14.js failed: ${g.stderr}`);
  const sha = crypto.createHash('sha256').update(g.stdout, 'utf8').digest('hex');
  assert(sha === 'cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee', `START engine sha256 ${sha}`);
  const mod = { exports: {} };
  new Function('module', 'exports', asWas ? g.stdout : todayScaled(g.stdout, START10N.slice(0, 8)))(mod, mod.exports);   // job 10p (rev 26): piece 2 at today_scale x p2_ball
  const en = { E: mod.exports, B: mod.exports.load_bundle(BTEXT) };
  if (asWas) ESTART10N_AS_WAS = en; else ESTART10N = en;
  return en;
}
// read-through row 13 (job 10e's state as v14/job10l/readthrough.js builds it, written out in full; seed 20261205, no coach choices)
const ROW13 = {"count":{"balls":3,"strikes":2},"outs":2,"bases":{"first":true,"second":true,"third":true},"inning":7,"score_diff":0,"we_are_home":true,"pitcher":{"id":"p1","hand":"R","arsenal":[{"name":"Fastball","kind":"FB","shape":null,"velo":null,"strike_grade":6,"confidence_grade":5},{"name":"Curveball","kind":"CB","shape":null,"velo":null,"strike_grade":5,"confidence_grade":6},{"name":"Changeup","kind":"CH","shape":null,"velo":null,"strike_grade":5,"confidence_grade":5}],"history":null},"hitter":{"id":"h1","hand":"R","lineup_slot":5,"opp_grades":{"contact":null,"power":null,"eye":null},"history":null,"taps":{"late_fastball":false,"out_front_offspeed":false,"crowds_plate":false}},"on_deck":{"lineup_slot":6,"opp_grades":{"contact":null,"power":null,"eye":null}},"game_log":[{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"called","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"foul","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"whiff","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"inplay","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"called","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"foul","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"whiff","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"inplay","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"called","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"ball","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"ball","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"ball","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"ball","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"ball","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Fastball","kind":"FB","result":"ball","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Curveball","kind":"CB","result":"called","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Curveball","kind":"CB","result":"foul","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Curveball","kind":"CB","result":"whiff","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Curveball","kind":"CB","result":"ball","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Curveball","kind":"CB","result":"ball","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Curveball","kind":"CB","result":"ball","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Changeup","kind":"CH","result":"called","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Changeup","kind":"CH","result":"foul","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Changeup","kind":"CH","result":"ball","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h-earlier","pitch":"Changeup","kind":"CH","result":"ball","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h1","pitch":"Fastball","kind":"FB","result":"ball","source":"engine","shaken_off":[],"aim":{"intent":"strike","spot":null},"inning":7},{"pitcher_id":"p1","hitter_id":"h1","pitch":"Fastball","kind":"FB","result":"ball","source":"engine","shaken_off":[],"aim":{"intent":"strike","spot":null},"inning":7},{"pitcher_id":"p1","hitter_id":"h1","pitch":"Fastball","kind":"FB","result":"foul","source":"engine","shaken_off":[],"aim":{"intent":"strike","spot":null},"inning":7},{"pitcher_id":"p1","hitter_id":"h1","pitch":"Fastball","kind":"FB","result":"foul","source":"engine","shaken_off":[],"aim":{"intent":"strike","spot":null},"inning":7},{"pitcher_id":"p1","hitter_id":"h1","pitch":"Curveball","kind":"CB","result":"foul","source":"engine","shaken_off":[],"aim":{"intent":"strike","spot":null},"inning":7},{"pitcher_id":"p1","hitter_id":"h1","pitch":"Curveball","kind":"CB","result":"ball","source":"engine","shaken_off":[],"aim":{"intent":"strike","spot":null},"inning":7}],"shaken_off_now":[]};

// 74 ------------------------------------------------------------------------------------------------
test('74 read-through row 13 (3-2, bases loaded, 2 outs, tie, 7th): Fastball, strike, no spot', () => {
  const res = E.call_v14(clone(ROW13), B, 20261205, noCoach());
  assert(res.call.pitch === 'Fastball' && res.call.intent === 'strike', `call ${callKey(res.call)}`);
  assert(res.call.spot === null && res.call.spot_source === null, `spot ${res.call.spot} (${res.call.spot_source})`);
  assert(res.draw.among === 'best_strike' && res.draw.close.length === 1 && res.draw.close[0].weight === 1 && res.why.mixed === false, 'the draw is not the one best strike call');
  assert(res.why.setup.group === 'best_strike', `why.setup.group ${res.why.setup.group}`);
  const bs = bestStrike10n(ROW13, noCoach());                               // job 10n (rev 24): the strike measure
  assert(bs.best.pitch === 'Fastball', `the strike measure gives the best strike pitch ${bs.best.pitch}`);
  const rule = res.why.rules.find((x) => x.rule === 'best_strike_walk_forces_run');
  assert(rule && JSON.stringify(rule.removed.map(callKey)) === JSON.stringify(['Curveball|strike', 'Changeup|strike']), `why.rules ${JSON.stringify(res.why.rules)}`);
  assert(res.why.line === 'Bases loaded, 3-2: a walk forces in a run. Fastball: the pitch most likely to land for a strike (landing today, 11 of 19 for strikes).', `reason line "${res.why.line}"`);
  res.values.filter((v) => v.intent !== 'strike').forEach((v) => assert(!v.legal && v.removed_by === 'walk_forces_run', `${callKey(v)} legal ${v.legal}, removed_by ${v.removed_by}`));
  const old = start10m().E.call_v14(clone(ROW13), start10m().B, 20261205, noCoach());
  assert(old.call.pitch === 'Changeup', `START called ${callKey(old.call)} (the read-through has the changeup)`);
  report('74 REPORT row 13 (strike measure): ' + bs.rows.map((r) => r.pitch + ' ' + (100 * r.m).toFixed(2) + '% (value ' + r.value.toFixed(4) + ')').join(', ') + '; START ' + callKey(old.call) + ', now ' + callKey(res.call) + '; "' + res.why.line + '"');
  return 'Fastball strike, no spot, one call in the draw; START called the changeup';
});

// 75 ------------------------------------------------------------------------------------------------
test("75 bases-loaded 3-2 where today's log makes the curveball land most: the curveball is called", () => {
  const L = (name, kind, result) => logEntry('p1', 'h0', name, kind, result);
  let n = 0;
  for (let outs = 0; outs < 3; outs++) for (const inning of [2, 5, 7]) for (const diff of [-1, 0, 2]) {
    const s = sit({ count: { balls: 3, strikes: 2 }, outs, inning, score_diff: diff, bases: { first: true, second: true, third: true } });
    s.pitcher.arsenal = [{ name: 'Fastball', kind: 'FB', shape: null, velo: null, strike_grade: 6, confidence_grade: 5 },
      { name: 'Curveball', kind: 'CB', shape: null, velo: null, strike_grade: 5, confidence_grade: 6 },
      { name: 'Changeup', kind: 'CH', shape: null, velo: null, strike_grade: 5, confidence_grade: 5 }];
    if (gameOver(s)) continue;
    const before = bestStrike10n(s, noCoach());                             // job 10n (rev 24): the strike measure
    assert(before.best.pitch === 'Fastball', `with no log the best strike pitch is ${before.best.pitch}`);
    s.game_log = [];
    for (let k = 0; k < 12; k++) s.game_log.push(L('Fastball', 'FB', 'ball'));
    for (let k = 0; k < 12; k++) s.game_log.push(L('Curveball', 'CB', k % 2 ? 'called' : 'foul'));
    const bs = bestStrike10n(s, noCoach());
    const sc = Object.fromEntries(bs.rows.map((r) => [r.pitch, r.m]));
    assert(sc.Curveball > sc.Fastball + 0.05 && sc.Curveball > sc.Changeup, `strike chances ${JSON.stringify(sc)}`);
    for (const seed of [1, 2, 3]) {
      const res = E.call_v14(clone(s), B, seed, noCoach());
      assert(res.call.pitch === 'Curveball' && res.call.intent === 'strike' && res.call.spot === null, `outs ${outs} inning ${inning} diff ${diff} seed ${seed}: call ${callKey(res.call)} spot ${res.call.spot}`);
      assert(res.draw.among === 'best_strike' && res.draw.close.length === 1, 'not the one best strike call');
      assert(/^Bases loaded, 3-2: a walk forces in a run\. Curveball: the pitch most likely to land for a strike \(landing today, 12 of 12 for strikes\)\.$/.test(res.why.line), `reason line "${res.why.line}"`);
      n++;
    }
  }
  return `${n} calls, each the curveball strike (no log: the fastball)`;
});

// 76 ------------------------------------------------------------------------------------------------
test('76 first base open at 3-2 and every state outside the best-strike rule (no walk forcing in a run, not 3-0 / 3-1 with pitch-around off): START10M\'s engine exactly', () => {
  const S = start10m();
  const strip = (res) => { const o = clone(res); delete o.code_version; return JSON.stringify(o); };
  let fixed = 0;
  for (const bases of [[false, true, true], [false, false, true], [false, true, false], [false, false, false], [true, true, false], [true, false, true]]) {
    for (const c of ['3-2']) for (const seed of [1, 20261205]) {                // job 10n (rev 24): 3-0 / 3-1 follow the rule now (tests 80-84)
      const s = clone(ROW13);
      s.bases = { first: bases[0], second: bases[1], third: bases[2] };
      s.count = { balls: 3, strikes: Number(c[2]) };
      const a = E.call_v14(clone(s), B, seed, noCoach()), b = S.E.call_v14(clone(s), S.B, seed, noCoach());
      assert(strip(a) === strip(b), `row 13 with bases ${bases.map(Number).join("")} at ${c}: the result differs from START's engine`);
      fixed++;
    }
  }
  const r = rngFrom(20261219);
  let calls = 0, same = 0, blt = 0, cut76 = 0;
  for (let i = 0; i < 20000; i++) {
    const { s, coach, seed } = randomSituation(r);
    if (gameOver(s)) continue;
    if (coach.spot && CHASE.includes(coach.spot) && STRIKE_ONLY.has(cnt(s)) && !(coach.pitch_around && !s.bases.first)) continue;
    calls++;
    if (bestStrikeState(s, coach)) { blt++; continue; }                      // job 10n (rev 24): also 3-0 / 3-1 with pitch-around off
    const a = E.call_v14(clone(s), B, seed, clone(coach)), b = S.E.call_v14(clone(s), S.B, seed, clone(coach));
    if (chaseCut(s, b)) { cut76++; continue; }                               // job 10o (rev 25): the rule changes these states on purpose
    assert(strip(a) === strip(b), `case ${i} (${cnt(s)}, bases ${[s.bases.first, s.bases.second, s.bases.third].map(Number).join("")}): the result differs from START's engine`);
    same++;
  }
  return `${fixed} fixed open-first and not-loaded states; ${calls} random situations: ${same} equal to START's engine in every field but code_version, ${blt} bases-loaded three-ball or 3-0 / 3-1 (not compared), ${cut76} with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 (not compared)`;
});

// 77 ------------------------------------------------------------------------------------------------
test('77 never a chase pitch when a walk forces in a run: random coach choices; the best strike pitch; a chase spot ignored at 3-2, refused at 3-0 / 3-1', () => {
  const r = rngFrom(20261220);
  const n = { calls: 0, ignored: 0, refused: 0, zone: 0, off: 0, shake: 0 };
  for (let i = 0; i < 3000; i++) {
    const { s, seed } = randomSituation(r);
    s.bases = { first: true, second: true, third: true };
    s.count = { balls: 3, strikes: ri(r, 0, 2) };
    if (gameOver(s)) continue;
    const coach = noCoach();
    coach.pitch_around = r() < 0.2;
    coach.off_today = r() < 0.3 ? [pickOne(r, s.pitcher.arsenal).name] : [];
    s.shaken_off_now = r() < 0.3 ? [pickOne(r, s.pitcher.arsenal).name] : [];
    const want = pickOne(r, INTENTS);                                       // all four intents
    coach.spot = want === 'strike' ? (r() < 0.5 ? null : pickOne(r, ZONE_SPOTS)) : want;
    const c = cnt(s);
    if (CHASE.includes(coach.spot) && NO_CHASE.has(c)) {
      let msg = null;
      try { E.call_v14(clone(s), B, seed, clone(coach)); } catch (e) { msg = e.message; }
      assert(msg && msg.includes('chase spots at 2-0, 3-0 and 3-1 need pitch-around'), `case ${i}: ${c} chase spot: ${msg}`);
      n.refused++;
      continue;
    }
    const res = E.call_v14(clone(s), B, seed, clone(coach));
    n.calls++;
    assert(res.call.intent === 'strike', `case ${i}: intent ${res.call.intent}`);
    assert(res.draw.among === 'best_strike' && res.draw.close.length === 1 && !res.draw.close.some((x) => CHASE.includes(x.intent)), `case ${i}: draw ${res.draw.among}`);
    assert(!res.values.some((v) => v.legal && CHASE.includes(v.intent)), `case ${i}: a chase call is legal`);
    const bs = bestStrike10n(s, coach);                                     // job 10n (rev 24): the strike measure
    assert(res.call.pitch === bs.best.pitch, `case ${i}: call ${res.call.pitch}, best strike pitch ${bs.best.pitch}`);
    if (coach.spot && ZONE_SPOTS.includes(coach.spot)) {
      assert(res.call.spot === coach.spot && res.call.spot_source === 'coach' && res.why.coach.spot_used === true, `case ${i}: coach zone spot not kept`);
      n.zone++;
    } else assert(res.call.spot === null && res.call.spot_source === null, `case ${i}: spot ${res.call.spot}`);
    if (CHASE.includes(coach.spot)) {
      assert(c === '3-2' && res.why.coach.spot_used === false && res.why.notes.includes(CHASE_NOTE), `case ${i}: chase spot not ignored with the note`);
      n.ignored++;
    } else assert(!res.why.notes.includes(CHASE_NOTE), `case ${i}: the chase note without a chase spot`);
    if (coach.off_today.length) n.off++;
    if (s.shaken_off_now.length) n.shake++;
  }
  assert(n.ignored > 50 && n.refused > 50 && n.zone > 50, `too few cases: ${JSON.stringify(n)}`);
  return `${n.calls} calls (coach zone spot ${n.zone}, off today ${n.off}, shake-off ${n.shake}), every one the best strike pitch at intent strike; chase spots ignored at 3-2 with the note ${n.ignored}, refused at 3-0 / 3-1 ${n.refused}`;
});

// 78 ------------------------------------------------------------------------------------------------
test('78 tie: two pitches with exactly equal strike chances; the better value is called', () => {
  // two curveballs, the same grades, one 12-6 and one slow; a bundle whose only setup is the FB rides -> CB 12-6 term with
  // ratio 1 (the chances stay exactly equal) and an in-play change (only the 12-6's value moves); the fastball is off today
  const t6 = B.setups.find((x) => x.id === 's6_FB.rides_CB.12-6');
  let n = 0;
  for (const ir of [0.05, -0.05]) {
    const Z = E.load_bundle(fixtureBundle((o) => { o.profiles = []; o.setups = [Object.assign(clone(t6), { ratio: [1, 1, 1, 1, 1, 1], inplay_runs: ir })]; }));
    for (const dec of [false, true]) for (const order of [0, 1]) {
      const G5 = (name, kind, shape) => ({ name, kind, shape, velo: null, strike_grade: 5, confidence_grade: 5 });
      const ars = [G5('Fastball', 'FB', 'rides'), G5('Curve A', 'CB', '12-6'), G5('Curve B', 'CB', 'slow')];
      if (order) [ars[1], ars[2]] = [ars[2], ars[1]];
      const s = sit({ count: { balls: 3, strikes: 2 }, outs: 1, bases: { first: true, second: true, third: true }, inning: dec ? 5 : 4, score_diff: dec ? 11 : 0 });
      s.pitcher.arsenal = ars;
      s.game_log = [logEntry('p1', 'h1', 'Fastball', 'FB', 'ball')];
      const coach = { pitch_around: false, off_today: ['Fastball'], spot: null };
      const xa = E.explain(clone(s), Z, 'Curve A', 'strike'), xb = E.explain(clone(s), Z, 'Curve B', 'strike');
      assert(xa.setup.terms.includes('s6_FB.rides_CB.12-6') && !xb.setup.terms.length, 'the 12-6 term did not apply to Curve A only');
      assert(1 - xa.chances[0] - xa.chances[1] === 1 - xb.chances[0] - xb.chances[1], 'the strike chances are not exactly equal');
      assert(xa.value !== xb.value && xa.decided === dec, 'the values are equal');
      const better = (dec ? xa.value < xb.value : xa.value > xb.value) ? 'Curve A' : 'Curve B';
      const res = E.call_v14(clone(s), Z, 1, coach);
      assert(res.call.pitch === better && res.call.intent === 'strike', `in-play ${ir}, decided ${dec}, order ${order}: call ${res.call.pitch}, better value ${better}`);
      n++;
    }
  }
  return `${n} ties (higher-valued first and second in the arsenal; normal and decided game): the better value called each time`;
});

// ================================================================================================== job 10n (contract rev 24)
// Drew, Dec 11, ruling 1: at 3-0 and 3-1 (pitch-around not in force) and when a walk forces in a run, the call is the
// pitcher's best strike pitch by the strike measure (the pooled count table, the strike grade, today's results); only an
// exact tie goes to the HS count table, then the value, then arsenal order. Intent strike, no spot unless a coach zone spot.
const G3 = (fb, cb, ch) => [
  { name: 'Fastball', kind: 'FB', shape: null, velo: null, strike_grade: fb, confidence_grade: 5 },
  { name: 'Curveball', kind: 'CB', shape: null, velo: null, strike_grade: cb, confidence_grade: 5 }].concat(ch === undefined ? [] :
  [{ name: 'Changeup', kind: 'CH', shape: null, velo: null, strike_grade: ch, confidence_grade: 5 }]);
// the states tests 80-82 run through: 3-0 / 3-1, several bases (loaded included), outs, innings, scores, seeds
function eachRuleState(counts, fn) {
  let n = 0;
  for (const c of counts) for (const bases of [[false, false, false], [true, false, false], [false, true, true], [true, true, true]])
    for (const [outs, inning, diff] of [[0, 1, 0], [1, 4, -2], [2, 7, 1], [1, 5, 11]]) for (const seed of [1, 20261211]) {
      const s = sit({ count: { balls: 3, strikes: Number(c[2]) }, outs, inning, score_diff: diff, bases: { first: bases[0], second: bases[1], third: bases[2] } });
      if (gameOver(s)) continue;
      fn(s, seed, c); n++;
    }
  return n;
}
const L1046 = {"count":{"balls":3,"strikes":0},"outs":1,"bases":{"first":true,"second":true,"third":true},"inning":2,"we_are_home":false,"score_diff":-1,"hitter":{"id":"h10","hand":"R","lineup_slot":11,"opp_grades":null,"history":null},"on_deck":{"lineup_slot":1,"opp_grades":null},"pitcher":{"id":"p0","hand":"L","arsenal":[{"name":"Fastball","kind":"FB","shape":null,"velo":76.7,"strike_grade":5,"confidence_grade":null},{"name":"Curveball","kind":"CB","shape":null,"velo":67.6,"strike_grade":6,"confidence_grade":null},{"name":"Changeup","kind":"CH","shape":null,"velo":73.1,"strike_grade":5,"confidence_grade":null}],"history":null},"game_log":[{"pitcher_id":"p0","hitter_id":"h0","pitch":"Curveball","kind":"CB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h0","pitch":"Fastball","kind":"FB","result":"called","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h0","pitch":"Curveball","kind":"CB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h0","pitch":"Fastball","kind":"FB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h0","pitch":"Curveball","kind":"CB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h1","pitch":"Fastball","kind":"FB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h1","pitch":"Fastball","kind":"FB","result":"called","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h1","pitch":"Curveball","kind":"CB","result":"foul","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h1","pitch":"Fastball","kind":"FB","result":"inplay","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h2","pitch":"Fastball","kind":"FB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h2","pitch":"Fastball","kind":"FB","result":"whiff","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h2","pitch":"Fastball","kind":"FB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h2","pitch":"Fastball","kind":"FB","result":"foul","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h2","pitch":"Fastball","kind":"FB","result":"whiff","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h3","pitch":"Fastball","kind":"FB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h3","pitch":"Fastball","kind":"FB","result":"called","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h3","pitch":"Fastball","kind":"FB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h3","pitch":"Changeup","kind":"CH","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h3","pitch":"Fastball","kind":"FB","result":"whiff","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h3","pitch":"Curveball","kind":"CB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h4","pitch":"Fastball","kind":"FB","result":"inplay","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h5","pitch":"Fastball","kind":"FB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h5","pitch":"Fastball","kind":"FB","result":"called","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h5","pitch":"Fastball","kind":"FB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h5","pitch":"Fastball","kind":"FB","result":"inplay","source":"manual","shaken_off":[],"aim":null,"inning":1},{"pitcher_id":"p0","hitter_id":"h6","pitch":"Fastball","kind":"FB","result":"called","source":"manual","shaken_off":[],"aim":null,"inning":2},{"pitcher_id":"p0","hitter_id":"h6","pitch":"Fastball","kind":"FB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":2},{"pitcher_id":"p0","hitter_id":"h6","pitch":"Fastball","kind":"FB","result":"inplay","source":"manual","shaken_off":[],"aim":null,"inning":2},{"pitcher_id":"p0","hitter_id":"h7","pitch":"Fastball","kind":"FB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":2},{"pitcher_id":"p0","hitter_id":"h7","pitch":"Fastball","kind":"FB","result":"inplay","source":"manual","shaken_off":[],"aim":null,"inning":2},{"pitcher_id":"p0","hitter_id":"h8","pitch":"Curveball","kind":"CB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":2},{"pitcher_id":"p0","hitter_id":"h8","pitch":"Fastball","kind":"FB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":2},{"pitcher_id":"p0","hitter_id":"h8","pitch":"Fastball","kind":"FB","result":"whiff","source":"manual","shaken_off":[],"aim":null,"inning":2},{"pitcher_id":"p0","hitter_id":"h8","pitch":"Fastball","kind":"FB","result":"inplay","source":"manual","shaken_off":[],"aim":null,"inning":2},{"pitcher_id":"p0","hitter_id":"h9","pitch":"Curveball","kind":"CB","result":"called","source":"manual","shaken_off":[],"aim":null,"inning":2},{"pitcher_id":"p0","hitter_id":"h9","pitch":"Fastball","kind":"FB","result":"inplay","source":"manual","shaken_off":[],"aim":null,"inning":2},{"pitcher_id":"p0","hitter_id":"h10","pitch":"Curveball","kind":"CB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":2},{"pitcher_id":"p0","hitter_id":"h10","pitch":"Fastball","kind":"FB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":2},{"pitcher_id":"p0","hitter_id":"h10","pitch":"Fastball","kind":"FB","result":"ball","source":"manual","shaken_off":[],"aim":null,"inning":2}],"shaken_off_now":[]};

// 79 ------------------------------------------------------------------------------------------------
test('79 blind-set situation L1-046 (bases loaded, 3-0; FB 5 / CB 6 / CH 5; FB 17 of 30, CB 2 of 8, CH 0 of 1 today): the fastball, strike, no spot', () => {
  const seed = 2758583926;                                                  // the blind set's seed for L1-046 (v14/blind/lib.js seedOf)
  const res = E.call_v14(clone(L1046), B, seed, noCoach());
  assert(res.call.pitch === 'Fastball' && res.call.intent === 'strike', `call ${callKey(res.call)}`);
  assert(res.call.spot === null && res.call.spot_source === null, `spot ${res.call.spot}`);
  assert(res.draw.among === 'best_strike' && res.draw.close.length === 1 && res.why.mixed === false, 'not the one best strike call');
  assert(res.why.line === 'Bases loaded, 3-0: a walk forces in a run. Fastball: the pitch most likely to land for a strike (landing today, 17 of 30 for strikes).', `reason line "${res.why.line}"`);
  const bs = bestStrike10n(L1046, noCoach());
  assert(bs.best.pitch === 'Fastball' && bs.tie_by === null, `own measure: best ${bs.best.pitch}, tie ${bs.tie_by}`);
  bs.rows.forEach((r) => assert(r.m === r.engine_m, `${r.pitch}: own measure ${r.m}, explain() ${r.engine_m}`));
  for (let k = 0; k < 50; k++) assert(E.call_v14(clone(L1046), B, k * 2654435761 >>> 0, noCoach()).call.pitch === 'Fastball', `seed ${k}: not the fastball`);
  // job 10p (rev 26): the frozen engine as it was (piece 2 at the measured size), the engine the blind set ran
  const old = start10n(true).E.call_v14(clone(L1046), start10n(true).B, seed, noCoach());
  assert(old.call.pitch === 'Curveball', `START called ${callKey(old.call)} (the blind set has the curveball)`);
  report('79 REPORT L1-046 strike measure: ' + bs.rows.map((r) => `${r.pitch} ${(100 * r.m).toFixed(2)}% (HS count table ${(100 * r.ht).toFixed(2)}%)`).join(', ') + `; START ${callKey(old.call)}, now ${callKey(res.call)}`);
  return 'Fastball strike, no spot, one call; 50 seeds; START called the curveball';
});

// 80 ------------------------------------------------------------------------------------------------
test('80 3-0, grades FB 6 / CB 5 / CH 5, no game log: the fastball is called', () => {
  const n = eachRuleState(['3-0'], (s, seed) => {
    s.pitcher.arsenal = G3(6, 5, 5);
    const res = E.call_v14(clone(s), B, seed, noCoach());
    assert(res.call.pitch === 'Fastball' && res.call.intent === 'strike' && res.call.spot === null, `${JSON.stringify(s.bases)} outs ${s.outs}: call ${callKey(res.call)} spot ${res.call.spot}`);
    assert(res.draw.among === 'best_strike' && res.draw.close.length === 1, 'not the one best strike call');
    assert(bestStrike10n(s, noCoach()).best.pitch === 'Fastball', 'own measure: not the fastball');
    const bl = s.bases.first && s.bases.second && s.bases.third;
    assert(bl || res.why.line === '3-0: throw a strike. Fastball: the pitch most likely to land for a strike.', `reason line "${res.why.line}"`);
  });
  return `${n} calls, each the fastball strike, no spot`;
});

// 81 ------------------------------------------------------------------------------------------------
test('81 3-0, grades FB 5 / CB 6 (and with a changeup at 5), no game log: the curveball is called', () => {
  let n = 0;
  for (const ars of [G3(5, 6), G3(5, 6, 5)]) {
    n += eachRuleState(['3-0'], (s, seed) => {
      s.pitcher.arsenal = clone(ars);
      const res = E.call_v14(clone(s), B, seed, noCoach());
      assert(res.call.pitch === 'Curveball' && res.call.intent === 'strike' && res.call.spot === null, `${ars.length} pitches, ${JSON.stringify(s.bases)}: call ${callKey(res.call)} spot ${res.call.spot}`);
      assert(bestStrike10n(s, noCoach()).best.pitch === 'Curveball', 'own measure: not the curveball');
    });
  }
  return `${n} calls, each the curveball strike, no spot`;
});

// 82 ------------------------------------------------------------------------------------------------
test('82 grades equal, curveball 8 of 10 today, fastball 3 of 10: the curveball is called (3-0 and 3-1)', () => {
  const L = (name, kind, result) => logEntry('p1', 'h-earlier', name, kind, result);
  let n = 0;
  for (const g of [5, null]) {
    n += eachRuleState(['3-0', '3-1'], (s, seed, c) => {
      s.pitcher.arsenal = G3(g, g);
      s.game_log = [];
      for (let k = 0; k < 10; k++) s.game_log.push(L('Fastball', 'FB', k < 3 ? 'called' : 'ball'));
      for (let k = 0; k < 10; k++) s.game_log.push(L('Curveball', 'CB', k < 8 ? 'foul' : 'ball'));
      const res = E.call_v14(clone(s), B, seed, noCoach());
      assert(res.call.pitch === 'Curveball' && res.call.intent === 'strike' && res.call.spot === null, `grade ${g}, ${c}, ${JSON.stringify(s.bases)}: call ${callKey(res.call)}`);
      const bl = s.bases.first && s.bases.second && s.bases.third;
      assert(bl || res.why.line === `${c}: throw a strike. Curveball: the pitch most likely to land for a strike (landing today, 8 of 10 for strikes).`, `reason line "${res.why.line}"`);
    });
  }
  return `${n} calls (grades 5 / 5 and blank), each the curveball strike, no spot`;
});

// 83 ------------------------------------------------------------------------------------------------
// Test 74 stays the full check of row 13 (call, spot, draw, rules, reason line); this one adds the measure and 200 seeds.
test('83 read-through row 13 still calls the fastball under the strike measure', () => {
  const bs = bestStrike10n(ROW13, noCoach());
  assert(bs.best.pitch === 'Fastball', `own measure: ${bs.best.pitch}`);
  for (let k = 0; k < 200; k++) {
    const res = E.call_v14(clone(ROW13), B, k * 2654435761 >>> 0, noCoach());
    assert(res.call.pitch === 'Fastball' && res.call.intent === 'strike' && res.call.spot === null, `seed ${k}: ${callKey(res.call)}`);
  }
  return 'Fastball strike, no spot, on 200 seeds (test 74 is the full check)';
});

// 84 ------------------------------------------------------------------------------------------------
test('84 random 3-0 / 3-1 and bases-loaded three-ball situations with random grades, logs and coach choices: the best strike pitch; elsewhere START exactly', () => {
  const S = start10n();
  const strip = (res) => { const o = clone(res); delete o.code_version; return JSON.stringify(o); };
  const r = rngFrom(20261221);
  const n = { rule: 0, rule30: 0, rule31: 0, rule32: 0, bl: 0, zone: 0, off: 0, shake: 0, refused: 0, ignored: 0, pa: 0, other: 0, not_fb: 0, rules_entry: 0, cut: 0 };
  for (let i = 0; i < 9000; i++) {
    const { s, coach, seed } = randomSituation(r);
    const mode = i % 3;
    if (mode === 0) s.count = { balls: 3, strikes: ri(r, 0, 1) };
    else if (mode === 1) { s.bases = { first: true, second: true, third: true }; s.count = { balls: 3, strikes: ri(r, 0, 2) }; }
    if (gameOver(s)) continue;
    const c = cnt(s), paOn = coach.pitch_around && !s.bases.first;
    if (coach.spot && CHASE.includes(coach.spot) && STRIKE_ONLY.has(c) && !paOn) {
      let msg = null;
      try { E.call_v14(clone(s), B, seed, clone(coach)); } catch (e) { msg = e.message; }
      assert(msg && msg.includes('chase spots at 2-0, 3-0 and 3-1 need pitch-around'), `case ${i}: ${c} chase spot: ${msg}`);
      n.refused++;
      continue;
    }
    const res = E.call_v14(clone(s), B, seed, clone(coach));
    if (!bestStrikeState(s, coach)) {
      const old = S.E.call_v14(clone(s), S.B, seed, clone(coach));
      if (chaseCut(s, old)) { n.cut++; continue; }                         // job 10o (rev 25): the rule changes these states on purpose
      assert(strip(res) === strip(old), `case ${i} (${c}, bases ${[s.bases.first, s.bases.second, s.bases.third].map(Number).join('')}, pitch-around ${paOn}): the result differs from START's engine`);
      if (NO_CHASE.has(c)) n.pa++; else n.other++;
      continue;
    }
    n.rule++; n['rule' + c.replace('-', '')]++;
    const bl = walkForces(s);
    if (bl) n.bl++;
    assert(res.call.intent === 'strike', `case ${i}: intent ${res.call.intent}`);
    assert(res.draw.among === 'best_strike' && res.draw.close.length === 1 && res.draw.close[0].weight === 1 && !res.why.mixed, `case ${i}: draw ${res.draw.among}`);
    assert(!res.values.some((v) => v.legal && CHASE.includes(v.intent)), `case ${i}: a chase call is legal`);
    const bs = bestStrike10n(s, coach);
    assert(res.call.pitch === bs.best.pitch, `case ${i} (${c}): call ${res.call.pitch}, best strike pitch ${bs.best.pitch}`);
    if (!HS_OF[res.call.kind] || HS_OF[res.call.kind] !== 'Fastball') n.not_fb++;
    if (coach.spot && ZONE_SPOTS.includes(coach.spot)) {
      assert(res.call.spot === coach.spot && res.call.spot_source === 'coach', `case ${i}: coach zone spot not kept`);
      n.zone++;
    } else assert(res.call.spot === null && res.call.spot_source === null, `case ${i}: spot ${res.call.spot}`);
    if (CHASE.includes(coach.spot)) { assert(c === '3-2' && res.why.notes.includes(CHASE_NOTE), `case ${i}: chase spot not ignored`); n.ignored++; }
    const above = res.values.filter((v) => v.legal && v.intent === 'strike' && (res.why.game.decided ? v.value < res.values.find((w) => w.pitch === res.call.pitch && w.intent === 'strike').value
      : v.value > res.values.find((w) => w.pitch === res.call.pitch && w.intent === 'strike').value)).map(callKey);
    const entry = res.why.rules.find((x) => x.rule === (bl ? 'best_strike_walk_forces_run' : 'best_strike_3_0_3_1'));
    assert(JSON.stringify(entry ? entry.removed.map(callKey) : []) === JSON.stringify(above), `case ${i}: why.rules ${JSON.stringify(res.why.rules)}, valued above ${JSON.stringify(above)}`);
    if (entry) n.rules_entry++;
    if (!bl) assert(res.why.line.startsWith(`${c}: throw a strike. ${res.call.pitch}: the pitch most likely to land for a strike`) && res.why.line.split('throw a strike').length === 2, `case ${i}: reason line "${res.why.line}"`);
    else assert(res.why.line.includes(`Bases loaded, ${c}: a walk forces in a run. ${res.call.pitch}: the pitch most likely to land for a strike`), `case ${i}: reason line "${res.why.line}"`);
    if (coach.off_today.length) n.off++;
    if (s.shaken_off_now.length) n.shake++;
  }
  assert(n.rule30 > 500 && n.rule31 > 500 && n.rule32 > 200 && n.zone > 50 && n.pa > 50 && n.other > 500 && n.refused > 50 && n.ignored > 20, `too few cases: ${JSON.stringify(n)}`);
  return `${n.rule} rule states (3-0 ${n.rule30}, 3-1 ${n.rule31}, 3-2 ${n.rule32}; bases loaded ${n.bl}; coach zone spot ${n.zone}, off today ${n.off}, shake-off ${n.shake}; not a fastball ${n.not_fb}; rule entry shown ${n.rules_entry}), each the best strike pitch at intent strike; chase spots refused ${n.refused}, ignored at 3-2 ${n.ignored}; START's engine exactly on ${n.pa} pitch-around 3-0 / 3-1 and ${n.other} other states (${n.cut} with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 not compared)`;
});

// 85 ------------------------------------------------------------------------------------------------
test('85 exact tie on the strike measure: the HS count table, then the value, then arsenal order', () => {
  const steps = { hs_table: 0, value: 0, arsenal: 0 };
  // (a) no grade and an empty log: every measure is the pooled row, exactly; the HS count table decides
  for (const c of ['3-0', '3-1']) for (const order of [0, 1]) {
    const ars = [{ name: 'Fastball', kind: 'FB', shape: null, velo: null, strike_grade: null, confidence_grade: null },
      { name: 'Changeup', kind: 'CH', shape: null, velo: null, strike_grade: null, confidence_grade: null },
      { name: 'Curveball', kind: 'CB', shape: null, velo: null, strike_grade: null, confidence_grade: null }];
    if (order) ars.reverse();
    const s = sit({ count: { balls: 3, strikes: Number(c[2]) }, outs: 1, inning: 4 });
    s.pitcher.arsenal = ars;
    const bs = bestStrike10n(s, noCoach());
    assert(bs.tie_by === 'hs_table' && new Set(bs.rows.map((x) => x.m)).size === 1, `(a) ${c}: measures ${JSON.stringify(bs.rows.map((x) => x.m))}, tie by ${bs.tie_by}`);
    const top = bs.rows.reduce((a, x) => (x.ht > a.ht ? x : a));
    const res = E.call_v14(clone(s), B, 1, noCoach());
    assert(res.call.pitch === top.pitch && bs.best.pitch === top.pitch, `(a) ${c} order ${order}: call ${res.call.pitch}, highest HS count-table strike chance ${top.pitch}`);
    steps.hs_table++;
  }
  // (b) the same kind and grade, an empty log for them: measures and count table equal; a fixture bundle (as test 78) makes
  // only the 12-6 curve's value move, so the value decides
  const t6 = B.setups.find((x) => x.id === 's6_FB.rides_CB.12-6');
  for (const ir of [0.05, -0.05]) {
    const Z = E.load_bundle(fixtureBundle((o) => { o.profiles = []; o.setups = [Object.assign(clone(t6), { ratio: [1, 1, 1, 1, 1, 1], inplay_runs: ir })]; }));
    for (const c of ['3-0', '3-1']) for (const dec of [false, true]) for (const order of [0, 1]) {
      const G5 = (name, kind, shape) => ({ name, kind, shape, velo: null, strike_grade: 5, confidence_grade: 5 });
      const ars = [G5('Fastball', 'FB', 'rides'), G5('Curve A', 'CB', '12-6'), G5('Curve B', 'CB', 'slow')];
      if (order) [ars[1], ars[2]] = [ars[2], ars[1]];
      const s = sit({ count: { balls: 3, strikes: Number(c[2]) }, outs: 1, inning: dec ? 5 : 4, score_diff: dec ? 11 : 0 });
      s.pitcher.arsenal = ars;
      s.game_log = [logEntry('p1', 'h1', 'Fastball', 'FB', 'ball')];
      const coach = { pitch_around: false, off_today: ['Fastball'], spot: null };
      const bs = bestStrike10n(s, coach, Z);
      assert(bs.tie_by === 'value', `(b) ${c}: tie by ${bs.tie_by} (${JSON.stringify(bs.rows)})`);
      const res = E.call_v14(clone(s), Z, 1, coach);
      assert(res.call.pitch === bs.best.pitch, `(b) in-play ${ir}, ${c}, decided ${dec}, order ${order}: call ${res.call.pitch}, better value ${bs.best.pitch}`);
      steps.value++;
    }
  }
  // (c) two pitches alike in every input: measure, count table and value all equal; the first in the arsenal
  for (const c of ['3-0', '3-1']) for (const first of ['Curve A', 'Curve B']) {
    const C5 = (name) => ({ name, kind: 'CB', shape: null, velo: null, strike_grade: 6, confidence_grade: 5 });
    const s = sit({ count: { balls: 3, strikes: Number(c[2]) }, outs: 0, inning: 3 });
    s.pitcher.arsenal = first === 'Curve A' ? [C5('Curve A'), C5('Curve B')] : [C5('Curve B'), C5('Curve A')];
    const bs = bestStrike10n(s, noCoach());
    assert(bs.tie_by === 'arsenal', `(c) ${c}: tie by ${bs.tie_by}`);
    const res = E.call_v14(clone(s), B, 7, noCoach());
    assert(res.call.pitch === first, `(c) ${c}: call ${res.call.pitch}, first in the arsenal ${first}`);
    steps.arsenal++;
  }
  // a bundle without base_pooled is refused with a plain message
  let msg = null;
  try { E.load_bundle(fixtureBundle((o) => { delete o.base_pooled; })); } catch (e) { msg = e.message; }
  assert(msg && msg.includes('base_pooled missing'), `a bundle without base_pooled: ${msg}`);
  return `count table decided ${steps.hs_table}, value ${steps.value}, arsenal order ${steps.arsenal}; a bundle without base_pooled refused`;
});

// ================================================================================================== job 10o (contract rev 25)
// Drew, Dec 11, ruling 3: "Fewer early chase calls. At 0-0, 1-0, 1-1, 2-0 and 2-1, a chase call enters the draw only when
// it's the single best call outright, not just "too close to call." Strike calls still mix as now. At 0-1, 0-2, 1-2 and
// 2-2, nothing changes." START = 2d181785 (job 10n's engine, revision 24).
const START10O = '2d181785527260dfa200e628bcc18deea0e77653';
let ESTART10O = null;
function start10o() {                                                       // START's engine (job 10n's, revision 24) and this bundle
  if (ESTART10O) return ESTART10O;
  const g = spawnSync('git', ['show', `${START10O}:app/engine_v14.js`], { cwd: path.join(APP, '..'), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert(g.status === 0, `git show ${START10O.slice(0, 8)}:app/engine_v14.js failed: ${g.stderr}`);
  const sha = crypto.createHash('sha256').update(g.stdout, 'utf8').digest('hex');
  assert(sha === 'c45c6290ac456930028f0774de404d7b65d8f9c646cf12cda89c14d8b3585f95', `START engine sha256 ${sha}`);
  const mod = { exports: {} };
  new Function('module', 'exports', todayScaled(g.stdout, START10O.slice(0, 8)))(mod, mod.exports);   // job 10p (rev 26): piece 2 at today_scale x p2_ball
  ESTART10O = { E: mod.exports, B: mod.exports.load_bundle(BTEXT) };
  return ESTART10O;
}
const strip10o = (res) => { const o = clone(res); delete o.code_version; return JSON.stringify(o); };
const chaseSpotErr = (s, coach) => coach.spot && CHASE.includes(coach.spot) && STRIKE_ONLY.has(cnt(s)) && !(coach.pitch_around && !s.bases.first);
// job 10r (rev 28): START10R = cce4b7ad (job 10q's engine, revision 27); NOFILTER = its text with job 10o's filter line removed,
// nothing else edited (prompt test 96's "the current engine without job 10o's filter")
const START10R = 'cce4b7ade2f61808f9d64248779a93ef569fbfa7';
const FILTER10O = '      if (EARLY_COUNTS[cnt] && CHASE[lc.calls[j].intent] && j !== bi) return;\n';
const ESTART10R = {};
function start10r(nofilter) {                                               // START's engine (or NOFILTER) and this bundle
  const k = nofilter ? 'nofilter' : 'plain';
  if (ESTART10R[k]) return ESTART10R[k];
  const g = spawnSync('git', ['show', `${START10R}:app/engine_v14.js`], { cwd: path.join(APP, '..'), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert(g.status === 0, `git show ${START10R.slice(0, 8)}:app/engine_v14.js failed: ${g.stderr}`);
  const sha = crypto.createHash('sha256').update(g.stdout, 'utf8').digest('hex');
  assert(sha === '3a3c113d57ef41da56ccf8996d7a8b4d3fd227c03efba0f8a7433bd07ff7e6c0', `START engine sha256 ${sha}`);
  let src = g.stdout;
  if (nofilter) {
    assert(src.split(FILTER10O).length === 2, "START's engine does not hold job 10o's filter line exactly once");
    src = src.replace(FILTER10O, '');
  }
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);
  ESTART10R[k] = { E: mod.exports, B: mod.exports.load_bundle(BTEXT) };
  return ESTART10R[k];
}
// 86 ------------------------------------------------------------------------------------------------
test('86 at 0-0, 1-0, 1-1, 2-0 and 2-1: no chase call in the draw unless it is the best legal call; every close strike call of START stays with its weight; the pool is START\'s minus the other chase calls; under an exempt coach choice (pitch-around in force, a chase spot) START\'s result exactly', () => {
  const S = start10o();
  const FIVE = ['0-0', '1-0', '1-1', '2-0', '2-1'];
  const r = rngFrom(20261223);
  const n = { calls: 0, coach: 0, cut: 0, chase_cut: 0, best_chase: 0, best_chase_mixed: 0, unmixed: 0, pa: 0, spot: 0, exempt: 0, exempt_mixed_chase: 0, refused: 0, same: 0 };
  for (let i = 0; i < 2400; i++) {
    const x = randomSituation(r);
    const s = x.s, seed = x.seed;
    const coach = i % 2 ? x.coach : noCoach();                               // with and without random coach choices
    s.count = { balls: Number(FIVE[i % 5][0]), strikes: Number(FIVE[i % 5][2]) };
    if (gameOver(s)) continue;
    if (chaseSpotErr(s, coach)) {
      let ma = null, mb = null;
      try { E.call_v14(clone(s), B, seed, clone(coach)); } catch (e) { ma = e.message; }
      try { S.E.call_v14(clone(s), S.B, seed, clone(coach)); } catch (e) { mb = e.message; }
      assert(ma && ma === mb, `case ${i}: chase spot at 2-0: ${ma} / START ${mb}`);
      n.refused++; continue;
    }
    const res = E.call_v14(clone(s), B, seed, clone(coach)), old = S.E.call_v14(clone(s), S.B, seed, clone(coach));
    n.calls++; if (i % 2) n.coach++;
    // job 10r (rev 28, Drew, Dec 11, step B, ruling 3): under pitch-around in force or a coach chase spot the rule does not
    // apply: the result is START's (job 10n's engine, before the rule) in every field but code_version, chase calls mixed
    if (coachExempt(s, coach)) {
      assert(strip10o(res) === strip10o(old), `case ${i} (${cnt(s)}): exempt coach choice, but the result differs from START's (before the rule)`);
      if (CHASE.includes(bestLegal(res).intent)) { n.best_chase++; if (res.why.mixed) n.best_chase_mixed++; }
      n.exempt++;
      if (coach.pitch_around && !s.bases.first) n.pa++;
      if (coach.spot && CHASE.includes(coach.spot)) n.spot++;
      if (res.draw.close.filter((c) => CHASE.includes(c.intent)).length > 1) n.exempt_mixed_chase++;
      continue;
    }
    // bi recomputed from explain() values over the legal calls (the first with the best value: arsenal, then intent order)
    const dec = res.why.game.decided;
    let bi = null;
    res.values.forEach((v) => {
      if (!v.legal) return;
      const ev = E.explain(clone(s), B, v.pitch, v.intent, clone(coach)).value;
      assert(ev === v.value, `case ${i}: explain() value of ${callKey(v)} differs from the values list`);
      if (!bi || (dec ? ev < bi.value : ev > bi.value)) bi = { pitch: v.pitch, intent: v.intent, value: ev };
    });
    const bk = callKey(bi);
    res.draw.close.forEach((c) => assert(!CHASE.includes(c.intent) || callKey(c) === bk, `case ${i} (${cnt(s)}): chase call ${callKey(c)} in the draw, best ${bk}`));
    const nk = new Map(res.draw.close.map((c) => [callKey(c), c]));
    old.draw.close.filter((c) => c.intent === 'strike').forEach((c) => {
      const m = nk.get(callKey(c));
      assert(m && m.weight === c.weight && m.value === c.value, `case ${i}: START's close strike call ${callKey(c)} missing or reweighted`);
    });
    const want = old.draw.close.filter((c) => !CHASE.includes(c.intent) || callKey(c) === bk);
    assert(JSON.stringify(res.draw.close) === JSON.stringify(want), `case ${i} (${cnt(s)}): draw.close is not START's minus the chase calls other than the best`);
    assert(JSON.stringify(res.values) === JSON.stringify(old.values), `case ${i}: values differ from START's`);
    assert(callKey(bestLegal(old)) === bk, `case ${i}: START's best differs`);
    const cut = old.draw.close.length - want.length;
    if (!cut) { assert(strip10o(res) === strip10o(old), `case ${i}: nothing cut, but the result differs from START's`); n.same++; }
    else { n.cut++; n.chase_cut += cut; if (old.why.mixed && !res.why.mixed) n.unmixed++; }
    if (CHASE.includes(bi.intent)) { n.best_chase++; if (res.why.mixed) n.best_chase_mixed++; }
  }
  assert(n.cut > 100 && n.unmixed > 20 && n.best_chase > 20 && n.pa > 10 && n.spot > 5 && n.exempt_mixed_chase > 5 && n.same > 500, `too few cases: ${JSON.stringify(n)}`);
  return `${n.calls} calls (${n.coach} with random coach choices); ${n.cut} lost ${n.chase_cut} chase calls (${n.unmixed} mixed draws became one call); best call a chase call ${n.best_chase} (still mixed with strike calls ${n.best_chase_mixed}); exempt coach choice ${n.exempt} (pitch-around in force ${n.pa}, coach chase spot ${n.spot}; two or more chase calls in the draw ${n.exempt_mixed_chase}), START exactly; nothing cut and START exactly ${n.same}; chase spots refused at 2-0 ${n.refused}`;
});

// 87 ------------------------------------------------------------------------------------------------
// hand-made: no grades, an empty log, Fastball / Curveball / Changeup, nobody on, no outs, 1st inning (START mixes chase calls)
const ARS87 = [{ name: 'Fastball', kind: 'FB', shape: null, velo: null, strike_grade: null, confidence_grade: null },
  { name: 'Curveball', kind: 'CB', shape: null, velo: null, strike_grade: null, confidence_grade: null },
  { name: 'Changeup', kind: 'CH', shape: null, velo: null, strike_grade: null, confidence_grade: null }];
test('87 at 0-1, 0-2, 1-2, 2-2 and 3-0, 3-1, 3-2: START\'s result exactly, chases included', () => {
  const S = start10o();
  const OTHER = ['0-1', '0-2', '1-2', '2-2', '3-0', '3-1', '3-2'];
  const fixed = [];
  for (const c of ['0-2', '1-2']) for (const seed of [1, 2, 3, 20261211]) {
    const s = sit({ count: { balls: Number(c[0]), strikes: Number(c[2]) } });
    s.pitcher.arsenal = clone(ARS87);
    const a = E.call_v14(clone(s), B, seed, noCoach()), b = S.E.call_v14(clone(s), S.B, seed, noCoach());
    assert(b.why.mixed && b.draw.close.length > 1 && b.draw.close.some((x) => CHASE.includes(x.intent) && callKey(x) !== callKey(bestLegal(b))),
      `${c}: START does not mix a chase call with others here (${b.draw.close.map(callKey).join(', ')})`);
    assert(strip10o(a) === strip10o(b), `${c} seed ${seed}: the result differs from START's`);
    if (seed === 1) fixed.push(`${c}: ${a.draw.close.map((x) => `${callKey(x)} ${x.weight.toFixed(3)}`).join(', ')}`);
  }
  const r = rngFrom(20261224);
  const n = { calls: 0, refused: 0, chase: 0, mixed_chase: 0 };
  for (let i = 0; i < 4200; i++) {
    const x = randomSituation(r);
    const s = x.s, coach = i % 2 ? x.coach : noCoach();
    const c = OTHER[i % OTHER.length];
    s.count = { balls: Number(c[0]), strikes: Number(c[2]) };
    if (gameOver(s)) continue;
    if (chaseSpotErr(s, coach)) {
      let ma = null, mb = null;
      try { E.call_v14(clone(s), B, x.seed, clone(coach)); } catch (e) { ma = e.message; }
      try { S.E.call_v14(clone(s), S.B, x.seed, clone(coach)); } catch (e) { mb = e.message; }
      assert(ma && ma === mb, `case ${i}: ${c} chase spot: ${ma} / START ${mb}`);
      n.refused++; continue;
    }
    const a = E.call_v14(clone(s), B, x.seed, clone(coach)), b = S.E.call_v14(clone(s), S.B, x.seed, clone(coach));
    // job 10q (rev 27): in the best-strike states the measure uses the shared numbers; a different pick there must be the
    // shared measure's best strike pitch (test 84 is the full check); everywhere else START's exactly
    if (strip10o(a) !== strip10o(b) && bestStrikeState(s, coach)) {
      assert(a.call.pitch === bestStrike10n(s, coach).best.pitch && a.call.intent === 'strike', `case ${i} (${c}): call ${callKey(a.call)}, not the best strike pitch`);
      n.rule10q = (n.rule10q || 0) + 1; continue;
    }
    assert(strip10o(a) === strip10o(b), `case ${i} (${c}): the result differs from START's`);
    n.calls++;
    if (CHASE.includes(a.call.intent)) n.chase++;
    if (a.why.mixed && a.draw.close.some((y) => CHASE.includes(y.intent))) n.mixed_chase++;
  }
  assert(n.chase > 200 && n.mixed_chase > 100, `too few chase cases: ${JSON.stringify(n)}`);
  return `hand-made ${fixed.join('; ')} (4 seeds each); ${n.calls} random calls at ${OTHER.join(', ')} equal to START's in every field but code_version (chase calls ${n.chase}, mixed draws holding a chase call ${n.mixed_chase}; chase spots refused ${n.refused}; best-strike states with a different pick (job 10q's shared measure, not compared) ${n.rule10q || 0})`;
});

// 88 ------------------------------------------------------------------------------------------------
// (a) 1-1, one out, 1st inning, Fastball (strike grade 4) / Slider / Changeup, empty log: START mixes the Slider chase down
// (not the best) with three strike calls. (b) 0-0, the state below (one pitch, a sinker named Cutter; 8th inning, runner on
// third): the best call is Cutter chase away; START mixes it with Cutter strike and Cutter chase up.
const S88B = {"count":{"balls":0,"strikes":0},"outs":0,"bases":{"first":false,"second":false,"third":true},"inning":8,"we_are_home":false,"score_diff":0,"hitter":{"id":"h2","hand":"L","lineup_slot":null,"opp_grades":{"contact":null,"power":2,"eye":5},"history":null,"taps":{"late_fastball":false,"out_front_offspeed":false,"crowds_plate":false}},"on_deck":{"lineup_slot":8,"opp_grades":{"contact":null,"power":5,"eye":null}},"pitcher":{"id":"p1","hand":"L","history":null,"arsenal":[{"name":"Cutter","kind":"SI","shape":null,"velo":82,"strike_grade":6,"confidence_grade":6}]},"game_log":[{"pitcher_id":"p1","hitter_id":"h4","pitch":"Cutter","kind":"SI","result":"ball","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h3","pitch":"Cutter","kind":"SI","result":"hbp","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h2","pitch":"Cutter","kind":"SI","result":"whiff","source":"engine","shaken_off":[]},{"pitcher_id":"p2","hitter_id":"h4","pitch":"Other pitch","kind":"SI","result":"foul","source":"engine","shaken_off":[]},{"pitcher_id":"p2","hitter_id":"h3","pitch":"Other pitch","kind":"CB","result":"whiff","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h4","pitch":"Cutter","kind":"SI","result":"foul","source":"engine","shaken_off":[]},{"pitcher_id":"p2","hitter_id":"h1","pitch":"Other pitch","kind":"SI","result":"hbp","source":"manual","shaken_off":[]},{"pitcher_id":"p2","hitter_id":"h2","pitch":"Other pitch","kind":"CB","result":"foul","source":"engine","shaken_off":[]},{"pitcher_id":"p2","hitter_id":"h2","pitch":"Other pitch","kind":"FC","result":"inplay","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h3","pitch":"Cutter","kind":"SI","result":"inplay","source":"engine","shaken_off":[]},{"pitcher_id":"p1","hitter_id":"h3","pitch":"Cutter","kind":"SI","result":"hbp","source":"engine","shaken_off":[]}],"shaken_off_now":[]};
test('88 hand-made: at 1-1 a chase call that is not the best leaves the draw and the strike calls stay; at 0-0 the best call, a chase call, stays mixed with the close strike call', () => {
  const S = start10o();
  const sa = sit({ count: { balls: 1, strikes: 1 }, outs: 1 });
  sa.pitcher.arsenal = [{ name: 'Fastball', kind: 'FB', shape: null, velo: null, strike_grade: 4, confidence_grade: null },
    { name: 'Slider', kind: 'SL', shape: null, velo: null, strike_grade: null, confidence_grade: null },
    { name: 'Changeup', kind: 'CH', shape: null, velo: null, strike_grade: null, confidence_grade: null }];
  const lines = [];
  for (const [label, s0, gone, kept] of [['(a) 1-1', sa, ['Slider|chase_down'], ['Fastball|strike', 'Slider|strike', 'Changeup|strike']],
    ['(b) 0-0', S88B, ['Cutter|chase_up'], ['Cutter|strike', 'Cutter|chase_away']]]) {
    const oldR = S.E.call_v14(clone(s0), S.B, 1, noCoach());
    const newR = E.call_v14(clone(s0), B, 1, noCoach());
    const ok = oldR.draw.close.map(callKey), nk = newR.draw.close.map(callKey);
    assert(oldR.why.mixed && JSON.stringify(ok.slice().sort()) === JSON.stringify(gone.concat(kept).sort()), `${label}: START's close list ${ok.join(', ')}`);
    assert(callKey(bestLegal(oldR)) === kept[label.startsWith('(a)') ? 0 : 1], `${label}: START's best ${callKey(bestLegal(oldR))}`);
    assert(JSON.stringify(nk) === JSON.stringify(ok.filter((k) => gone.indexOf(k) < 0)), `${label}: new close list ${nk.join(', ')}`);
    kept.forEach((k) => {
      const a = oldR.draw.close.find((c) => callKey(c) === k), b = newR.draw.close.find((c) => callKey(c) === k);
      assert(b && b.weight === a.weight, `${label}: ${k} weight ${b && b.weight}, START ${a.weight}`);
    });
    assert(newR.why.mixed, `${label}: the draw is no longer mixed`);
    const drawn = new Set();
    for (let seed = 0; seed < 300; seed++) {
      const r1 = E.call_v14(clone(s0), B, seed, noCoach());
      assert(gone.indexOf(callKey(r1.call)) < 0, `${label} seed ${seed}: ${callKey(r1.call)} was called`);
      drawn.add(callKey(r1.call));
    }
    kept.forEach((k) => assert(drawn.has(k), `${label}: ${k} never drawn in 300 seeds`));
    lines.push(`${label}: START ${oldR.draw.close.map((c) => `${callKey(c)} ${c.weight.toFixed(3)}`).join(', ')} -> ${newR.draw.close.map((c) => `${callKey(c)} ${c.weight.toFixed(3)}`).join(', ')}; "${newR.why.line}"`);
  }
  lines.forEach((l) => report('88 REPORT ' + l));
  return `${lines.length} states: the non-best chase call gone in 300 seeds each, the rest still drawn`;
});

// ================================================================================================== job 10p (contract rev 26)
// Drew, Dec 11, step B, ruling 1: "Today's results: 2× the measured size, at every count, since today's results feed every
// pitch's value." Piece 2's size is settings.today_scale (2) x pieces.p2_ball, in pitch_chances and in the strike measure.
// START = fb788319 (job 10o's engine, revision 25). DOUBLE = START's engine text with its piece-2 size doubled (each
// `b.pieces.p2_ball` -> `(2 * b.pieces.p2_ball)`), nothing else edited.
const START10P = 'fb788319b28c1a4843d4a30b7a114897e1676b87';
const ESTART10P = {};
function start10p(doubled) {                                                // START's engine (or DOUBLE) and this bundle
  const k = doubled ? 'double' : 'plain';
  if (ESTART10P[k]) return ESTART10P[k];
  const g = spawnSync('git', ['show', `${START10P}:app/engine_v14.js`], { cwd: path.join(APP, '..'), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert(g.status === 0, `git show ${START10P.slice(0, 8)}:app/engine_v14.js failed: ${g.stderr}`);
  const sha = crypto.createHash('sha256').update(g.stdout, 'utf8').digest('hex');
  assert(sha === '46d60ac9d67d145780cad539d8dc393c51ccb3a34c4953492635ab78c46df05b', `START engine sha256 ${sha}`);
  let src = g.stdout;
  if (doubled) {
    assert(src.split('b.pieces.p2_ball').length === 3, "START's engine does not hold b.pieces.p2_ball exactly twice");
    src = src.split('b.pieces.p2_ball').join('(2 * b.pieces.p2_ball)');
  }
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);
  ESTART10P[k] = { E: mod.exports, B: mod.exports.load_bundle(BTEXT) };
  return ESTART10P[k];
}
// report T2's plain situation (v14/today2/table.js): Fastball FB and Curveball CB, no grades, no history; a hitter with no
// grades, no history and no lineup slot (group any); no on-deck hitter; nobody on, 0 outs, 3rd inning, tie, our home game;
// the log holds only today's record of the one kind: s pitches 'called' and n - s 'ball', thrown by this pitcher to another
// hitter (so pieces 4 and 6 are 0)
function sitT2(b, st, s, n) {
  const log = [];
  for (let i = 0; i < n; i++) log.push({ pitcher_id: 'p1', hitter_id: 'h-earlier', pitch: 'Fastball', kind: 'FB', result: i < s ? 'called' : 'ball',
    source: 'engine', shaken_off: [], aim: { intent: 'strike', spot: null }, inning: 3 });
  return { count: { balls: b, strikes: st }, outs: 0, bases: { first: false, second: false, third: false }, inning: 3, we_are_home: true,
    score_diff: 0,
    hitter: { id: 'h1', hand: 'R', lineup_slot: null, opp_grades: { contact: null, power: null, eye: null }, history: null,
      taps: { late_fastball: false, out_front_offspeed: false, crowds_plate: false } },
    on_deck: null,
    pitcher: { id: 'p1', hand: 'R', history: null, arsenal: [P9('Fastball', 'FB'), P9('Curveball', 'CB')] },
    game_log: log, shaken_off_now: [] };
}
// 89 ------------------------------------------------------------------------------------------------
test('89 a plain fastball at 0-0 (report T2\'s situation): 2 of 8 today moves the strike chance -8.2 points, 25 of 30 +11.8', () => {
  assert(B.settings.today_scale === 2, `today_scale ${B.settings.today_scale}`);
  const S = start10p(false);
  const strikeOf = (en, s, n) => { const x = en.E.explain(sitT2(0, 0, s, n), en.B, 'Fastball', 'strike', noCoach()); const ci = x.chances_intent; return 1 - ci[0] - ci[1]; };
  const now = { E, B };
  const none = strikeOf(now, 0, 0);
  assert(none === strikeOf(S, 0, 0), 'with no record the strike chance differs from START\'s');
  const out = [];
  for (const [s, n, want] of [[2, 8, '-8.2'], [25, 30, '11.8']]) {
    const d = 100 * (strikeOf(now, s, n) - none), d0 = 100 * (strikeOf(S, s, n) - none);
    assert(d.toFixed(1) === want, `${s} of ${n}: ${d.toFixed(3)} points, want ${want}`);
    out.push(`${s} of ${n}: ${(100 * none).toFixed(1)}% -> ${(100 * (none + d / 100)).toFixed(1)}% (${d >= 0 ? '+' : ''}${d.toFixed(1)}; START ${d0 >= 0 ? '+' : ''}${d0.toFixed(1)})`);
  }
  report('89 REPORT plain fastball, 0-0, strike chance: ' + out.join('; '));
  return out.join('; ');
});

// 90 ------------------------------------------------------------------------------------------------
// Tests 79 (L1-046) and 74 / 83 (row 13) stay the full checks; this one names both under the new size and adds 100 seeds.
test('90 L1-046 and read-through row 13 still call the fastball at 2x today', () => {
  const out = [];
  for (const [label, s0] of [['L1-046', L1046], ['row 13', ROW13]]) {
    for (let k = 0; k < 100; k++) {
      const res = E.call_v14(clone(s0), B, k * 2654435761 >>> 0, noCoach());
      assert(res.call.pitch === 'Fastball' && res.call.intent === 'strike' && res.call.spot === null, `${label} seed ${k}: ${callKey(res.call)} spot ${res.call.spot}`);
    }
    const bs = bestStrike10n(s0, noCoach());
    assert(bs.best.pitch === 'Fastball', `${label}: own measure ${bs.best.pitch}`);
    out.push(`${label}: ` + bs.rows.map((r) => `${r.pitch} ${(100 * r.m).toFixed(2)}%`).join(', '));
  }
  report('90 REPORT strike measure at 2x: ' + out.join('; '));
  return 'Fastball strike, no spot, 100 seeds each (tests 74, 79, 83 are the full checks)';
});

// 91 ------------------------------------------------------------------------------------------------
test('91 random situations: the result equals START\'s engine with piece 2\'s size doubled, in every field but code_version', () => {
  const D = start10p(true), S = start10p(false);
  const strip = (res) => { const o = clone(res); delete o.code_version; return JSON.stringify(o); };
  const r = rngFrom(20261225);
  let n = 0, errs = 0, changed = 0, withToday = 0, rule10q = 0, exempt10r = 0;
  for (let i = 0; i < 4000; i++) {
    const { s, coach, seed } = randomSituation(r);
    let a = null, d = null, o = null, ea = null, ed = null;
    try { a = strip(E.call_v14(clone(s), B, seed, clone(coach))); } catch (e) { ea = e.message; }
    try { d = strip(D.E.call_v14(clone(s), D.B, seed, clone(coach))); } catch (e) { ed = e.message; }
    assert(ea === ed, `case ${i}: error "${ea}" vs DOUBLE "${ed}"`);
    if (ea !== null) { errs++; continue; }
    // job 10q (rev 27): in the rule states the strike measure now uses the shared numbers, so the pick may differ from
    // DOUBLE's there (test 84 checks those states against the shared measure); everywhere else DOUBLE's exactly
    if (a !== d && bestStrikeState(s, coach)) { rule10q++; continue; }
    // job 10r (rev 28): under an exempt coach choice at the five counts the result is NOFILTER's (test 86 and 96-98 check it)
    if (a !== d && coachExempt(s, coach)) {
      const F = start10r(true);
      assert(a === strip(F.E.call_v14(clone(s), F.B, seed, clone(coach))), `case ${i}: exempt coach choice, the result differs from NOFILTER's`);
      exempt10r++; continue;
    }
    assert(a === d, `case ${i}: the result differs from DOUBLE's`);
    n++;
    o = strip(S.E.call_v14(clone(s), S.B, seed, clone(coach)));
    if (o !== a) {
      changed++;
      const kinds = new Set(s.pitcher.arsenal.map((x) => HS_OF[x.kind]));
      const mine = s.game_log.some((e) => e.pitcher_id === s.pitcher.id && kinds.has(HS_OF[e.kind])) || (s.shaken_off_now || []).length > 0
        || s.game_log.some((e) => e.pitcher_id === s.pitcher.id && (e.shaken_off || []).length > 0);
      assert(mine, `case ${i}: changed against START with no record today for any arsenal pitch`);
      withToday++;
    }
  }
  return `${n} results equal to DOUBLE's (${errs} the same error on both); ${changed} differ from START's, each with today's record; ${rule10q} rule states differ from DOUBLE's (job 10q's shared measure; not compared); ${exempt10r} exempt coach choices differ from DOUBLE's (job 10r; equal to NOFILTER's)`;
});

// ================================================================================================== job 10q (contract rev 27)
// Drew, Dec 11, step B, ruling 2: "Strike grades mean the same for every pitch. In the "best strike pitch" measure (3-0, 3-1
// and bases loaded with three balls), a grade's effect is measured from one shared average strike rate (all pitch kinds
// pooled), with one shared step per grade point, not each kind's own average and step. So equal grades and equal records
// today mean equal strike pitches, and only then does the tie rule apply. Build it in that measure only."
// The strike measure (4.2a) uses grades.g_ball_shared for the grade's step and strike_rate_shared for today's blend.
// tieCase(s): the engine's strike measure of each legal strike pitch (explain), the test's own (measure10n) and the pick.
function tieCase(s, coach) {
  const bs = bestStrike10n(s, coach || noCoach());
  bs.rows.forEach((r) => assert(r.m === r.engine_m, `${r.pitch}: own measure ${r.m}, explain() ${r.engine_m}`));
  return bs;
}
// 92 ------------------------------------------------------------------------------------------------
test('92 3-0, no log: FB 5 / CB 5 and FB 6 / CB 6 give exactly equal measures, and the tie rule decides', () => {
  const steps = {}, picks = {}, lines = [];
  let n = 0;
  for (const g of [5, 6]) {
    n += eachRuleState(['3-0'], (s, seed) => {
      s.pitcher.arsenal = G3(g, g);
      s.game_log = [];
      const bs = tieCase(s);
      const fb = bs.rows.find((r) => r.pitch === 'Fastball'), cb = bs.rows.find((r) => r.pitch === 'Curveball');
      assert(fb.m === cb.m, `FB ${g} / CB ${g}: measures ${fb.m} and ${cb.m} not equal`);
      assert(bs.tie_by !== null, `FB ${g} / CB ${g}: no tie step`);
      const res = E.call_v14(clone(s), B, seed, noCoach());
      assert(res.call.pitch === bs.best.pitch && res.call.intent === 'strike' && res.call.spot === null, `FB ${g} / CB ${g}: call ${callKey(res.call)}, tie rule ${bs.best.pitch}`);
      assert(res.draw.among === 'best_strike' && res.draw.close.length === 1, 'not the one best strike call');
      // the tie rule's first step: the higher HS count-table strike chance
      const order = bs.tie_by === 'hs_table' ? (fb.ht > cb.ht ? 'Fastball' : 'Curveball') : null;
      if (bs.tie_by === 'hs_table') assert(bs.best.pitch === order, 'count table step not followed');
      const k = `FB ${g} / CB ${g}`;
      steps[k + ' ' + bs.tie_by] = (steps[k + ' ' + bs.tie_by] || 0) + 1;
      picks[k + ' ' + res.call.pitch] = (picks[k + ' ' + res.call.pitch] || 0) + 1;
      if (!lines.some((x) => x.startsWith(k))) lines.push(`${k}: both ${(100 * fb.m).toFixed(4)}% (===), count table FB ${(100 * fb.ht).toFixed(2)}% / CB ${(100 * cb.ht).toFixed(2)}%, settled by ${bs.tie_by}, called ${res.call.pitch}`);
    });
  }
  report('92 REPORT ' + lines.join('; ') + '; steps ' + JSON.stringify(steps) + '; calls ' + JSON.stringify(picks));
  return `${n} calls: measures exactly equal each time; ${lines.join('; ')}`;
});

// 93 ------------------------------------------------------------------------------------------------
test('93 3-0, no log: FB 6 / CB 5 calls the fastball', () => {
  const n = eachRuleState(['3-0'], (s, seed) => {
    s.pitcher.arsenal = G3(6, 5);
    s.game_log = [];
    const bs = tieCase(s);
    assert(bs.best.pitch === 'Fastball' && bs.tie_by === null, `own measure: ${bs.best.pitch}, tie ${bs.tie_by}`);
    const res = E.call_v14(clone(s), B, seed, noCoach());
    assert(res.call.pitch === 'Fastball' && res.call.intent === 'strike' && res.call.spot === null, `${JSON.stringify(s.bases)}: call ${callKey(res.call)}`);
  });
  return `${n} calls, each the fastball strike, no spot`;
});

// 94 ------------------------------------------------------------------------------------------------
test('94 3-0, no log: FB 5 / CB 6 calls the curveball', () => {
  const n = eachRuleState(['3-0'], (s, seed) => {
    s.pitcher.arsenal = G3(5, 6);
    s.game_log = [];
    const bs = tieCase(s);
    assert(bs.best.pitch === 'Curveball' && bs.tie_by === null, `own measure: ${bs.best.pitch}, tie ${bs.tie_by}`);
    const res = E.call_v14(clone(s), B, seed, noCoach());
    assert(res.call.pitch === 'Curveball' && res.call.intent === 'strike' && res.call.spot === null, `${JSON.stringify(s.bases)}: call ${callKey(res.call)}`);
  });
  return `${n} calls, each the curveball strike, no spot`;
});

// 95 ------------------------------------------------------------------------------------------------
test('95 equal grades and equal records today give equal measures; L1-046 and row 13 still the fastball; a bundle without a shared number (or today_scale) is refused', () => {
  const L = (name, kind, result) => logEntry('p1', 'h-earlier', name, kind, result);
  const steps = {};
  let n = 0;
  for (const g of [5, 7, null]) for (const [sOk, nAll] of [[5, 10], [9, 15]]) {
    n += eachRuleState(['3-0', '3-1'], (s, seed, c) => {
      s.pitcher.arsenal = G3(g, g, g);
      s.game_log = [];
      for (const [name, kind] of [['Fastball', 'FB'], ['Curveball', 'CB'], ['Changeup', 'CH']])
        for (let k = 0; k < nAll; k++) s.game_log.push(L(name, kind, k < sOk ? 'called' : 'ball'));
      const bs = tieCase(s);
      assert(new Set(bs.rows.map((r) => r.m)).size === 1, `grade ${g}, ${sOk} of ${nAll} each, ${c}: measures ${JSON.stringify(bs.rows.map((r) => r.m))}`);
      assert(bs.tie_by !== null, 'no tie step');
      const res = E.call_v14(clone(s), B, seed, noCoach());
      assert(res.call.pitch === bs.best.pitch && res.call.intent === 'strike', `grade ${g}, ${c}: call ${callKey(res.call)}, tie rule ${bs.best.pitch}`);
      steps[bs.tie_by] = (steps[bs.tie_by] || 0) + 1;
    });
  }
  const out = [];
  for (const [label, s0] of [['L1-046', L1046], ['row 13', ROW13]]) {
    const bs = tieCase(s0);
    assert(bs.best.pitch === 'Fastball' && bs.tie_by === null, `${label}: own measure ${bs.best.pitch}, tie ${bs.tie_by}`);
    for (let k = 0; k < 100; k++) {
      const res = E.call_v14(clone(s0), B, k * 2654435761 >>> 0, noCoach());
      assert(res.call.pitch === 'Fastball' && res.call.intent === 'strike' && res.call.spot === null, `${label} seed ${k}: ${callKey(res.call)}`);
    }
    out.push(`${label}: ` + bs.rows.map((r) => `${r.pitch} ${(100 * r.m).toFixed(2)}%`).join(', '));
  }
  report('95 REPORT strike measure, shared numbers: ' + out.join('; '));
  // each new field missing (and job 10p's today_scale, a gap a review found): refused with a plain message
  const refused = [];
  for (const [what, edit, words] of [
    ['strike_rate_shared', (o) => { delete o.strike_rate_shared; }, 'strike_rate_shared missing'],
    ['grades.g_ball_shared', (o) => { delete o.grades.g_ball_shared; }, 'grades.g_ball_shared missing'],
    ['settings.today_scale', (o) => { delete o.settings.today_scale; }, 'settings.today_scale missing']]) {
    let msg = null;
    try { E.load_bundle(fixtureBundle(edit)); } catch (e) { msg = e.message; }
    assert(msg && msg.includes(words), `a bundle without ${what}: ${msg}`);
    refused.push(what);
  }
  return `${n} calls with equal grades and records (tie settled by ${JSON.stringify(steps)}); ${out.join('; ')}; refused without ${refused.join(', ')}`;
});

// ================================================================================================== job 10r (contract rev 28)
// Drew, Dec 11, step B, ruling 3: "Coach choices are exempt from the early-chase rule. The rule at 0-0, 1-0, 1-1, 2-0 and 2-1
// only limits the engine's own chase calls. When the coach picks pitch-around or a chase spot, chase pitches mix as they did
// before CH0." START10R = cce4b7ad (job 10q's engine); NOFILTER = start10r(true) (its text without job 10o's filter line).
const strip10r = (res) => { const o = clone(res); delete o.code_version; return JSON.stringify(o); };
const PA = () => ({ pitch_around: true, off_today: [], spot: null });
const closeTxt = (res) => res.draw.close.map((c) => `${callKey(c)} ${c.weight.toFixed(3)}`).join(', ');
// 96 ------------------------------------------------------------------------------------------------
test('96 pitch-around in force at 1-0: chase calls mix again; the close list and the draw equal NOFILTER\'s', () => {
  const F = start10r(true), S = start10r(false);
  const s = sit({ count: { balls: 1, strikes: 0 } });
  s.pitcher.arsenal = clone(ARS87);
  assert(!s.bases.first, 'first base is occupied: pitch-around would be ignored');
  const res = E.call_v14(clone(s), B, 1, PA()), nf = F.E.call_v14(clone(s), F.B, 1, PA()), old = S.E.call_v14(clone(s), S.B, 1, PA());
  assert(res.why.mixed, 'the draw is not mixed');
  assert(JSON.stringify(res.draw) === JSON.stringify(nf.draw), `the draw differs from NOFILTER's: ${closeTxt(res)} / ${closeTxt(nf)}`);
  assert(strip10r(res) === strip10r(nf), "the result differs from NOFILTER's");
  const pool = drawPool(res.draw, res.why.game.decided, s, PA());
  const chasePool = pool.filter((c) => CHASE.includes(c.intent));
  assert(chasePool.length >= 2 && chasePool.length === pool.length, `fewer than two chase calls in the draw: ${pool.map(callKey).join(', ')}`);
  assert(old.draw.close.length < res.draw.close.length, `START (with the filter) does not cut here: ${closeTxt(old)}`);
  const drawn = new Set();
  for (let seed = 0; seed < 300; seed++) {
    const r1 = E.call_v14(clone(s), B, seed, PA()), f1 = F.E.call_v14(clone(s), F.B, seed, PA());
    assert(strip10r(r1) === strip10r(f1), `seed ${seed}: the result differs from NOFILTER's`);
    assert(CHASE.includes(r1.call.intent), `seed ${seed}: intent ${r1.call.intent} under pitch-around`);
    drawn.add(callKey(r1.call));
  }
  assert(drawn.size >= 2, `only ${[...drawn].join(', ')} drawn in 300 seeds`);
  report(`96 REPORT 1-0, pitch-around: START ${closeTxt(old)} -> ${closeTxt(res)}; drawn in 300 seeds: ${[...drawn].join(', ')}; "${res.why.line}"`);
  return `${chasePool.length} chase calls in the draw, equal to NOFILTER's; ${drawn.size} calls drawn in 300 seeds`;
});

// 97 ------------------------------------------------------------------------------------------------
test('97 a coach chase spot at 0-0 is honored with the normal mix (two or more pitches with that intent), equal to NOFILTER\'s', () => {
  const F = start10r(true), S = start10r(false);
  const s = sit({ count: { balls: 0, strikes: 0 } });
  s.pitcher.arsenal = clone(ARS87);
  const co = () => ({ pitch_around: false, off_today: [], spot: 'chase_away' });
  const res = E.call_v14(clone(s), B, 1, co()), nf = F.E.call_v14(clone(s), F.B, 1, co()), old = S.E.call_v14(clone(s), S.B, 1, co());
  assert(strip10r(res) === strip10r(nf), "the result differs from NOFILTER's");
  const pool = drawPool(res.draw, res.why.game.decided, s, co());
  const pitches = new Set(pool.filter((c) => c.intent === 'chase_away').map((c) => c.pitch));
  assert(pool.every((c) => c.intent === 'chase_away') && pitches.size >= 2, `the draw is not two or more pitches at chase away: ${pool.map(callKey).join(', ')}`);
  assert(old.draw.close.length === 1, `START (with the filter) does not cut to one call here: ${closeTxt(old)}`);
  const drawn = new Set();
  for (let seed = 0; seed < 300; seed++) {
    const r1 = E.call_v14(clone(s), B, seed, co()), f1 = F.E.call_v14(clone(s), F.B, seed, co());
    assert(strip10r(r1) === strip10r(f1), `seed ${seed}: the result differs from NOFILTER's`);
    assert(r1.call.intent === 'chase_away' && r1.call.spot === 'chase_away' && r1.call.spot_source === 'coach', `seed ${seed}: the coach spot is not honored (${callKey(r1.call)}, spot ${r1.call.spot}, ${r1.call.spot_source})`);
    drawn.add(r1.call.pitch);
  }
  assert(drawn.size >= 2, `only ${[...drawn].join(', ')} drawn in 300 seeds`);
  report(`97 REPORT 0-0, coach spot chase away: START ${closeTxt(old)} -> ${closeTxt(res)}; pitches drawn in 300 seeds: ${[...drawn].join(', ')}; "${res.why.line}"`);
  return `spot honored in 300 seeds; ${pitches.size} pitches at chase away in the draw, ${drawn.size} drawn; equal to NOFILTER's`;
});

// 98 ------------------------------------------------------------------------------------------------
test('98 no coach choice (or pitch-around ignored, first base occupied) at the five counts: job 10o\'s rule still holds; START\'s result exactly', () => {
  const F = start10r(true), S = start10r(false);
  const FIVE = ['0-0', '1-0', '1-1', '2-0', '2-1'];
  const r = rngFrom(20261226);
  const n = { calls: 0, ignored: 0, cut: 0, chase_cut: 0, ignored_cut: 0, best_chase: 0 };
  for (let i = 0; i < 2400; i++) {
    const x = randomSituation(r);
    const s = x.s;
    s.count = { balls: Number(FIVE[i % 5][0]), strikes: Number(FIVE[i % 5][2]) };
    let coach = noCoach();
    if (i % 3 === 2) { s.bases.first = true; coach = PA(); }                     // reading C1: pitch-around picked, first base occupied
    if (gameOver(s)) continue;
    assert(!coachExempt(s, coach), `case ${i}: exempt`);
    const res = E.call_v14(clone(s), B, x.seed, clone(coach)), old = S.E.call_v14(clone(s), S.B, x.seed, clone(coach));
    const nf = F.E.call_v14(clone(s), F.B, x.seed, clone(coach));
    assert(strip10r(res) === strip10r(old), `case ${i} (${cnt(s)}): the result differs from START's`);
    n.calls++; if (coach.pitch_around) n.ignored++;
    const bk = callKey(bestLegal(res));
    res.draw.close.forEach((c) => assert(!CHASE.includes(c.intent) || callKey(c) === bk, `case ${i} (${cnt(s)}): chase call ${callKey(c)} in the draw, best ${bk}`));
    const want = nf.draw.close.filter((c) => !CHASE.includes(c.intent) || callKey(c) === bk);
    assert(JSON.stringify(res.draw.close) === JSON.stringify(want), `case ${i} (${cnt(s)}): draw.close is not NOFILTER's minus the chase calls other than the best`);
    const cut = nf.draw.close.length - want.length;
    if (cut) { n.cut++; n.chase_cut += cut; if (coach.pitch_around) n.ignored_cut++; }
    if (CHASE.includes(bk.split('|')[1])) n.best_chase++;
  }
  assert(n.cut > 100 && n.ignored_cut > 20, `too few cases: ${JSON.stringify(n)}`);
  return `${n.calls} calls (${n.ignored} with pitch-around ignored, first base occupied), START's exactly; ${n.cut} states where the rule left out ${n.chase_cut} chase calls of NOFILTER's close list (${n.ignored_cut} with pitch-around ignored); best call a chase call ${n.best_chase}`;
});

console.log(failures === 0 ? 'ALL TESTS PASSED' : `${failures} FAILED`);
process.exitCode = failures === 0 ? 0 : 1;
