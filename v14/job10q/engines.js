// V1.4 job 10q (round 7, job SCALE): the engines every measurement of this job runs, and the checks it judges.
// (Shape of v14/job10p/engines.js; START, the data folder and the checks changed; bestStrike / ruleBad as v14/job10n/engines.js.)
//   START  = a9685694's app/engine_v14.js (job 10p's engine, revision 26), saved as $PITCHIQ_DATA/fits/v14/job10q/engine_old.js
//            (sha256 e39fe608...)
//   NEW    = this job's app/engine_v14.js (revision 27: in the strike measure only, one shared step per strike-grade point and
//            one shared strike rate for today's blend, Drew's step B ruling 2)
//   EVERY  = report only ("grades everywhere", never committed into app/): NEW's text with grade_start's strike-grade step
//            `b.grades.g_ball[t]` replaced by `b.grades.g_ball_shared` (the strike grade means the same for every kind
//            everywhere in the engine). EVERY2 = EVERY with grade_start's confidence-grade step `b.grades.g_miss[t]` also
//            replaced by the pooled g_miss (same B3 method over every kind's units, v14/job10q/shared.json g_miss_shared,
//            written into the text as a number; it is not in the bundle).
// All are loaded from their text with the same bundle text (app/engine_v14_bundle.json; after the bundle step START's bundle
// plus strike_rate_shared and grades.g_ball_shared, which START's code does not read; v14/job10q/checks.js shows START gives
// the same output on both bundles).
// compare(a, b) -> call (pitch, intent or spot), pitch, draw (the whole draw object), other (any output field but code_version).
// ruleState(s, coach): the states Drew's ruling touches, where the best strike pitch decides: bases loaded with three balls,
//   or 3-0 / 3-1 with pitch-around not in force. Elsewhere the strike measure is not used and nothing may change.
// outsideBad(s, coach, ro, rn): pass rule 3: null unless the result changed (any field but code_version) outside a rule state.
// measure(B, s, a, today): the strike measure of prompt section 2 for arsenal pitch a, own code (not the engine's function):
//   v = base_pooled[count]; v[0] *= exp(-g_ball_shared (strike_grade - center)) when graded; rescale; piece 2 on the ball
//   chance: x2 = logit((s + L4 m) / (n + L4)) - logit(m) with m = strike_rate_shared, L4 = today_pseudo, s of n = this
//   pitcher's record today for the pitch's HS kind (shake-offs counted as the engine counts them, v14/job10n/engines.js
//   todayOf); size today_scale x p2_ball; clip 1e-12 / 1 - 1e-9; rescale; measure = 1 - P[ball] - P[hbp].
// bestStrike(en, s, coach): among the pitches legal at intent strike (contract 4.1) the highest measure; an exact tie goes to
//   the higher HS count-table strike chance 1 - base[cnt][t][0] - base[cnt][t][1], then the better explain().value (lower in
//   a decided game), then arsenal order. tie_by = the step that settled an exact tie, else null.
// ruleBad(en, s, coach, res): pass rule 4: intent strike, the best strike pitch (bestStrike), no spot unless a coach zone
//   spot (then that spot, source coach), the draw holds that one call (among 'best_strike'), no chase call in it.
// hardBad(s, coach, res): as v14/job10p/engines.js hardBad.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const N = require('../job10n/engines.js');                                   // todayOf, strikeLegal, HS (code only; it loads no engine)
const P = require('../job10p/engines.js');                                   // hardBad, constants (code only; it loads no engine)

const ROOT = path.join(__dirname, '..', '..');
const START = 'a9685694715b2263a6161617d8e8a5a644a8a9cc';
const START_SHA = 'e39fe60877e32e10003a1b13de930e4050c9b53b493d860444d14d804ed6d249';
const START_BUNDLE_SHA = 'dca86f5bc47ca9144b3cf6c60662dea824be950b513518c5d1e4528efe624dc9';
const GB = 'r[0] = Math.exp(-b.grades.g_ball[t] * (a.strike_grade - c));';
const GB_SHARED = 'r[0] = Math.exp(-b.grades.g_ball_shared * (a.strike_grade - c));';
const GM = 'r[3] = Math.exp(b.grades.g_miss[t] * (a.confidence_grade - c));';

function dataDir() {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10q');
}
const PATHS = {
  START: () => path.join(dataDir(), 'engine_old.js'),
  NEW: () => path.join(ROOT, 'app', 'engine_v14.js'),
  EVERY: () => path.join(ROOT, 'app', 'engine_v14.js'),
  EVERY2: () => path.join(ROOT, 'app', 'engine_v14.js'),
  bundle: () => path.join(ROOT, 'app', 'engine_v14_bundle.json'),
  bundle_old: () => path.join(dataDir(), 'bundle_old.json'),
  shared: () => path.join(__dirname, 'shared.json'),
};
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const fileSha = (p) => sha(fs.readFileSync(p));
const once = (src, a, what) => { if (src.split(a).length !== 2) throw new Error(what + ': the text is not found exactly once'); };
function gMissShared() {
  const g = JSON.parse(fs.readFileSync(PATHS.shared(), 'utf8')).g_miss_shared;
  if (typeof g !== 'number' || !isFinite(g)) throw new Error('v14/job10q/shared.json has no g_miss_shared');
  return g;
}
function everyText(src, both) {
  once(src, GB, 'grade_start strike-grade line');
  let t = src.replace(GB, GB_SHARED);
  if (both) { once(t, GM, 'grade_start confidence-grade line'); t = t.replace(GM, 'r[3] = Math.exp(' + JSON.stringify(gMissShared()) + ' * (a.confidence_grade - c));'); }
  return t;
}
let BTEXT = null;
function loadOne(name, bundleText) {
  let src = fs.readFileSync(PATHS[name](), 'utf8');
  if (name === 'START' && sha(src) !== START_SHA) throw new Error("START's engine is not e39fe608: " + sha(src));
  if (name === 'EVERY') src = everyText(src, false);
  if (name === 'EVERY2') src = everyText(src, true);
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);
  const E = mod.exports;
  if (!BTEXT) BTEXT = fs.readFileSync(PATHS.bundle(), 'utf8');
  return { E, B: E.load_bundle(bundleText || BTEXT), name };
}
const load = (withEvery) => {
  const o = { START: loadOne('START'), NEW: loadOne('NEW') };
  if (withEvery) { o.EVERY = loadOne('EVERY'); o.EVERY2 = loadOne('EVERY2'); }
  return o;
};
const copy = (x) => JSON.parse(JSON.stringify(x));
const ck = (c) => c.pitch + '|' + c.intent + '|' + c.spot;
const noCv = (res) => { const o = copy(res); delete o.code_version; return JSON.stringify(o); };
function compare(a, b) {
  return { call: ck(a.call) !== ck(b.call), pitch: a.call.pitch !== b.call.pitch, draw: JSON.stringify(a.draw) !== JSON.stringify(b.draw),
    other: noCv(a) !== noCv(b) };
}
const { cntOf, COUNTS, blt, paInForce, ruleState, noCoach, CHASE, ZONE_SPOTS, FAST, hardBad } = P;
function outsideBad(s, coach, ro, rn) {
  if (noCv(ro) === noCv(rn) || ruleState(s, coach)) return null;
  return `changed at ${cntOf(s)} outside a rule state`;
}
const logit = (p) => Math.log(p / (1 - p));
const rescale = (v) => { const t = v[0] + v[1] + v[2] + v[3] + v[4] + v[5]; return v.map((x) => x / t); };
function measure(B, s, a, today) {
  const t = N.HS[a.kind], cnt = cntOf(s);
  let v = B.base_pooled[cnt].slice();
  if (a.strike_grade !== null && a.strike_grade !== undefined) v[0] = v[0] * Math.exp(-B.grades.g_ball_shared * (a.strike_grade - B.grades.center));
  v = rescale(v);
  const td = (today || N.todayOf(B, s))[t], m = B.strike_rate_shared, L4 = B.settings.today_pseudo;
  const x2 = td.n > 0 ? logit((td.s + L4 * m) / (td.n + L4)) - logit(m) : 0;
  const p = Math.min(Math.max(v[0], 1e-12), 1 - 1e-9);
  const Q = v.slice();
  Q[0] = 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + (0 + (B.settings.today_scale * B.pieces.p2_ball) * x2))));
  const Pp = rescale(Q);
  return { measure: 1 - Pp[0] - Pp[1], P: Pp, x2 };
}
function bestStrike(en, s, coach) {
  const B = en.B, cnt = cntOf(s), today = N.todayOf(B, s);
  const rows = N.strikeLegal(s, coach).map((n) => {
    const a = s.pitcher.arsenal.find((x) => x.name === n);
    const base = B.base[cnt][N.HS[a.kind]];
    const x = en.E.explain(copy(s), B, n, 'strike', copy(coach));
    return { pitch: n, kind: a.kind, measure: measure(B, s, a, today).measure, hs_table: 1 - base[0] - base[1], value: x.value, decided: x.decided };
  });
  let best = null, tie_by = null;
  rows.forEach((r) => {
    if (!best) { best = r; return; }
    if (r.measure !== best.measure) { if (r.measure > best.measure) { best = r; tie_by = null; } return; }
    const step = r.hs_table !== best.hs_table ? 'hs_table' : (r.value !== best.value ? 'value' : 'arsenal');
    if (step === 'hs_table' ? r.hs_table > best.hs_table : step === 'value' ? (r.decided ? r.value < best.value : r.value > best.value) : false) best = r;
    tie_by = step;
  });
  return { best: best ? best.pitch : null, best_kind: best ? best.kind : null, rows, tie_by };
}
function ruleBad(en, s, coach, res) {
  if (!ruleState(s, coach)) return null;
  const bs = bestStrike(en, s, coach);
  if (res.call.intent !== 'strike') return 'intent ' + res.call.intent;
  if (res.call.pitch !== bs.best) return `pitch ${res.call.pitch}, best strike pitch ${bs.best}`;
  if (coach.spot && ZONE_SPOTS[coach.spot]) { if (res.call.spot !== coach.spot || res.call.spot_source !== 'coach') return 'coach zone spot not kept'; }
  else if (res.call.spot !== null || res.call.spot_source !== null) return 'spot ' + res.call.spot;
  if (res.draw.close.some((c) => CHASE[c.intent])) return 'a chase call in the draw';
  if (res.draw.close.length !== 1 || res.draw.among !== 'best_strike') return 'draw not the one best-strike call';
  return null;
}
function callOne(en, s, seed, coach) {
  try { return en.E.call_v14(copy(s), en.B, seed, copy(coach)); } catch (e) { return { error: e.message }; }
}
function runInfo() {
  return { START: fileSha(PATHS.START()), NEW: fileSha(PATHS.NEW()), bundle: fileSha(PATHS.bundle()),
    bundle_hash: JSON.parse(fs.readFileSync(PATHS.bundle(), 'utf8')).hash, engines_js: fileSha(__filename),
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).toString().trim() };
}
module.exports = { ROOT, START, START_SHA, START_BUNDLE_SHA, PATHS, dataDir, sha, fileSha, everyText, load, loadOne, copy, ck, noCv, compare,
  cntOf, COUNTS, blt, paInForce, ruleState, noCoach, CHASE, ZONE_SPOTS, FAST, outsideBad, measure, bestStrike, ruleBad, hardBad, callOne,
  runInfo, todayOf: N.todayOf, HS: N.HS };
