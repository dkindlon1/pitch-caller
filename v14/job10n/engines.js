// V1.4 job 10n (round 7, job S30): the two engines every measurement of this job runs, and the checks it judges.
// (Shape of v14/job10m/engines.js; START, the data folder, the rule states and the best strike pitch changed.)
//   START = 8c79297a's app/engine_v14.js (the frozen engine, revision 23), saved as $PITCHIQ_DATA/fits/v14/job10n/engine_old.js (sha256 cfc2c6c5...)
//   NEW   = this job's app/engine_v14.js (revision 24: the best strike pitch at 3-0 and 3-1, Drew's ruling 1 of Dec 11)
// Both are loaded from their text with the same bundle text (app/engine_v14_bundle.json, the new bundle with base_pooled).
// compare(a, b) -> what differs between START's result a and NEW's result b on the same state, seed and coach choices:
//   call (pitch, intent or spot), draw (the whole draw object), other (any output field but code_version).
// blt(s): a walk forces in a run: bases loaded (first, second and third) and 3 balls.
// ruleState(s, coach): blt(s), or a 3-0 / 3-1 count with pitch-around not in force (coach.pitch_around with first open).
// measure(B, s, a): the strike measure of prompt 3b for arsenal pitch a, from the bundle and the situation only (own code):
//   v = base_pooled[count]; v[0] *= exp(-g_ball[t] (strike_grade - center)) when graded; rescale; piece 2 on the ball chance
//   (x2 from this pitcher's game log with shake-offs as the engine counts them, blended toward strike_rate[t] with
//   today_pseudo; size pieces.p2_ball; clip 1e-12 / 1 - 1e-9); rescale; measure = 1 - P[ball] - P[hbp].
// bestStrike(en, s, coach): among the pitches legal at intent strike (off today and shake-off as contract 4.1, each ignored
//   when it would leave no pitch) the highest measure; an exact tie goes to the higher HS count-table strike chance
//   1 - base[cnt][t][0] - base[cnt][t][1], then the better explain().value (lower in a decided game), then arsenal order.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const START = '8c79297a963a61f40cd68203e56251cd08100c56';
const START_SHA = 'cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee';

function dataDir() {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10n');
}
const PATHS = {
  START: () => path.join(dataDir(), 'engine_old.js'),
  NEW: () => path.join(ROOT, 'app', 'engine_v14.js'),
  bundle: () => path.join(ROOT, 'app', 'engine_v14_bundle.json'),
};
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const fileSha = (p) => sha(fs.readFileSync(p));
let BTEXT = null;
function loadOne(name, bundleText) {
  const src = fs.readFileSync(PATHS[name](), 'utf8');
  if (name === 'START' && sha(src) !== START_SHA) throw new Error("START's engine is not cfc2c6c5: " + sha(src));
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);
  const E = mod.exports;
  if (!BTEXT) BTEXT = fs.readFileSync(PATHS.bundle(), 'utf8');
  return { E, B: E.load_bundle(bundleText || BTEXT), name };
}
const load = () => ({ START: loadOne('START'), NEW: loadOne('NEW') });
const copy = (x) => JSON.parse(JSON.stringify(x));
const ck = (c) => c.pitch + '|' + c.intent + '|' + c.spot;
const noCv = (res) => { const o = copy(res); delete o.code_version; return JSON.stringify(o); };
function compare(a, b) {
  return { call: ck(a.call) !== ck(b.call), draw: JSON.stringify(a.draw) !== JSON.stringify(b.draw), other: noCv(a) !== noCv(b) };
}
const cntOf = (s) => s.count.balls + '-' + s.count.strikes;
const blt = (s) => !!(s.bases.first && s.bases.second && s.bases.third) && s.count.balls === 3;
const paInForce = (s, coach) => !!(coach && coach.pitch_around && !s.bases.first);
const ruleState = (s, coach) => blt(s) || ((cntOf(s) === '3-0' || cntOf(s) === '3-1') && !paInForce(s, coach));
const noCoach = () => ({ pitch_around: false, off_today: [], spot: null });
const STRICT = { '2-0': true, '3-0': true, '3-1': true };
const CHASE = { chase_up: true, chase_down: true, chase_away: true };
const ZONE_SPOTS = { up: true, down: true, in: true, away: true, up_in: true, up_away: true, down_in: true, down_away: true };
const HS = { FB: 'Fastball', SI: 'Fastball', FC: 'Fastball', SL: 'Slider', CB: 'Curveball', CH: 'Change-Up' };
const FAST = { FB: true, SI: true, FC: true };
const STRIKE_RESULTS = { called: true, whiff: true, foul: true, inplay: true };
// the hard rules with no coach choices: at 2-0, 3-0, 3-1 intent strike and no spot (so no chase at 3-0 or 3-1)
const hardBad = (count, call) => STRICT[count] && (call.intent !== 'strike' || call.spot !== null);

// the pitch names legal at intent strike (contract 4.1: off today, then shake-off, each ignored if it would leave none)
function strikeLegal(s, coach) {
  let left = s.pitcher.arsenal.map((a) => a.name);
  const off = left.filter((n) => (coach.off_today || []).indexOf(n) >= 0);
  if (off.length && off.length < left.length) left = left.filter((n) => off.indexOf(n) < 0);
  const sh = left.filter((n) => (s.shaken_off_now || []).indexOf(n) >= 0);
  if (sh.length && sh.length < left.length) left = left.filter((n) => sh.indexOf(n) < 0);
  return left;
}
// today's strikes and pitches by HS kind for this pitcher (contract 3.2 piece 2: his pitches this game; a shake-off before
// one of his pitches counts in n while fewer than settings.shake_off_pitches of his pitches have been thrown since; the
// shake-offs of this call count in n)
function todayOf(B, s) {
  const kindOf = {};
  s.pitcher.arsenal.forEach((a) => { kindOf[a.name] = HS[a.kind]; });
  const t = {};
  B.kinds.forEach((k) => { t[k] = { s: 0, n: 0 }; });
  const mine = s.game_log.filter((e) => e.pitcher_id === s.pitcher.id);
  const keep = B.settings.shake_off_pitches;
  mine.forEach((e, j) => {
    const k = HS[e.kind];
    t[k].n += 1;
    if (STRIKE_RESULTS[e.result]) t[k].s += 1;
    if (mine.length - j < keep) (e.shaken_off || []).forEach((nm) => { t[kindOf[nm]].n += 1; });
  });
  (s.shaken_off_now || []).forEach((nm) => { t[kindOf[nm]].n += 1; });
  return t;
}
const logit = (p) => Math.log(p / (1 - p));
const rescale = (v) => { const t = v[0] + v[1] + v[2] + v[3] + v[4] + v[5]; return v.map((x) => x / t); };
function measure(B, s, a, today) {
  const t = HS[a.kind], cnt = cntOf(s);
  let v = B.base_pooled[cnt].slice();
  if (a.strike_grade !== null && a.strike_grade !== undefined) v[0] = v[0] * Math.exp(-B.grades.g_ball[t] * (a.strike_grade - B.grades.center));
  v = rescale(v);
  const td = (today || todayOf(B, s))[t], m = B.strike_rate[t], L4 = B.settings.today_pseudo;
  const x2 = td.n > 0 ? logit((td.s + L4 * m) / (td.n + L4)) - logit(m) : 0;
  const p = Math.min(Math.max(v[0], 1e-12), 1 - 1e-9);
  const Q = v.slice();
  Q[0] = 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + (0 + B.pieces.p2_ball * x2))));
  const P = rescale(Q);
  return { measure: 1 - P[0] - P[1], P, x2 };
}
// independent recomputation of the best strike pitch (see the header)
function bestStrike(en, s, coach) {
  const B = en.B, cnt = cntOf(s), today = todayOf(B, s);
  const legal = strikeLegal(s, coach);
  const rows = legal.map((n) => {
    const a = s.pitcher.arsenal.find((x) => x.name === n);
    const m = measure(B, s, a, today);
    const base = B.base[cnt][HS[a.kind]];
    const x = en.E.explain(copy(s), B, n, 'strike', copy(coach));
    return { pitch: n, kind: a.kind, measure: m.measure, hs_table: 1 - base[0] - base[1], value: x.value, decided: x.decided };
  });
  let best = null, by = null;
  rows.forEach((r) => {
    if (!best) { best = r; return; }
    if (r.measure > best.measure) { best = r; return; }
    if (r.measure !== best.measure) return;
    if (r.hs_table > best.hs_table) { best = r; by = 'hs_table'; return; }
    if (r.hs_table !== best.hs_table) { by = by || 'hs_table'; return; }
    if (r.decided ? r.value < best.value : r.value > best.value) { best = r; by = 'value'; return; }
    if (r.value !== best.value) { by = by || 'value'; return; }
    by = by || 'arsenal';
  });
  return { best: best ? best.pitch : null, best_kind: best ? best.kind : null, rows, tie_by: by };
}
// the new rule's output, judged against bestStrike (pass rule 4): intent strike, the best strike pitch, no spot unless a
// coach zone spot (then that spot, source coach), no chase anywhere in the draw. Returns null when it holds, else words.
function ruleBad(en, s, coach, res) {
  const bs = bestStrike(en, s, coach);
  if (res.call.intent !== 'strike') return 'intent ' + res.call.intent;
  if (res.call.pitch !== bs.best) return `pitch ${res.call.pitch}, best strike pitch ${bs.best}`;
  if (coach.spot && ZONE_SPOTS[coach.spot]) { if (res.call.spot !== coach.spot || res.call.spot_source !== 'coach') return 'coach zone spot not kept'; }
  else if (res.call.spot !== null || res.call.spot_source !== null) return 'spot ' + res.call.spot;
  if (res.draw.close.some((c) => CHASE[c.intent])) return 'a chase call in the draw';
  if (res.draw.close.length !== 1 || res.draw.among !== 'best_strike') return 'draw not the one best-strike call';
  return null;
}
function runInfo() {
  return { START: fileSha(PATHS.START()), NEW: fileSha(PATHS.NEW()), bundle: fileSha(PATHS.bundle()),
    bundle_hash: JSON.parse(fs.readFileSync(PATHS.bundle(), 'utf8')).hash, engines_js: fileSha(__filename),
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).toString().trim() };
}
module.exports = { ROOT, START, START_SHA, PATHS, dataDir, sha, fileSha, load, loadOne, copy, ck, noCv, compare, cntOf, blt, paInForce, ruleState,
  noCoach, STRICT, CHASE, ZONE_SPOTS, HS, FAST, hardBad, strikeLegal, todayOf, measure, bestStrike, ruleBad, runInfo };
