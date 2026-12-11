// V1.4 job 10o (round 7, job CH0): the two engines every measurement of this job runs, and the checks it judges.
// (Shape of v14/job10n/engines.js; START, the data folder and the checks changed.)
//   START = 2d181785's app/engine_v14.js (job 10n's engine, revision 24), saved as $PITCHIQ_DATA/fits/v14/job10o/engine_old.js
//           (sha256 c45c6290...)
//   NEW   = this job's app/engine_v14.js (revision 25: fewer early chase calls, Drew's ruling 3 of Dec 11)
// Both are loaded from their text with the same bundle text (app/engine_v14_bundle.json, unchanged in this job).
// compare(a, b) -> what differs between START's result a and NEW's result b on the same state, seed and coach choices:
//   call (pitch, intent or spot), draw (the whole draw object), other (any output field but code_version).
// EARLY = the five counts of the ruling: 0-0, 1-0, 1-1, 2-0, 2-1.
// bestOf(res): the best legal call recomputed from a result's own `values` list (legal calls only; the highest value, or the
//   lowest in a decided game, why.game.decided; on an exact tie the first in the list, which is arsenal then intent order,
//   as the engine's best_index). This is `bi` (prompt section 2, reading E1).
// expectedClose(ro): START's draw.close minus every chase call (chase_up, chase_down, chase_away) other than bestOf(ro); at
//   any other count START's draw.close itself.
// poolBad(s, ro, rn): pass rule 4 (and 3), null when it holds, else words. At every count but the five: NEW's result equals
//   START's in every field but code_version. At the five counts: (i) NEW's `values` equal START's; (ii) NEW's draw.close
//   equals expectedClose(ro) exactly (every field of every entry: pitch, intent, value, weight, finishes, starts, missed);
//   (iii) when expectedClose(ro) is START's whole close list (no chase call left out), NEW's whole result equals START's in
//   every field but code_version; (iv) NEW's call (pitch, intent) is one of NEW's draw.close entries; (v) no chase call in
//   NEW's draw.close except bestOf(rn), and bestOf(rn) equals bestOf(ro).
// hardBad(s, coach, res): test 1's hard rules (app/engine_v14_test.js test 1, as v14/job10i/compare.js test1Rule, extended to
//   every count): without pitch-around in force no chase at 3-0 / 3-1, and at 2-0, 3-0, 3-1 intent strike with no spot unless
//   a coach zone spot (then that spot); with pitch-around in force and no coach zone spot, a chase intent.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const START = '2d181785527260dfa200e628bcc18deea0e77653';
const START_SHA = 'c45c6290ac456930028f0774de404d7b65d8f9c646cf12cda89c14d8b3585f95';

function dataDir() {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10o');
}
const PATHS = {
  START: () => path.join(dataDir(), 'engine_old.js'),
  NEW: () => path.join(ROOT, 'app', 'engine_v14.js'),
  bundle: () => path.join(ROOT, 'app', 'engine_v14_bundle.json'),
};
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const fileSha = (p) => sha(fs.readFileSync(p));
let BTEXT = null;
function loadOne(name) {
  const src = fs.readFileSync(PATHS[name](), 'utf8');
  if (name === 'START' && sha(src) !== START_SHA) throw new Error("START's engine is not c45c6290: " + sha(src));
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);
  const E = mod.exports;
  if (!BTEXT) BTEXT = fs.readFileSync(PATHS.bundle(), 'utf8');
  return { E, B: E.load_bundle(BTEXT), name };
}
const load = () => ({ START: loadOne('START'), NEW: loadOne('NEW') });
const copy = (x) => JSON.parse(JSON.stringify(x));
const ck = (c) => c.pitch + '|' + c.intent + '|' + c.spot;
const key = (c) => c.pitch + '|' + c.intent;
const noCv = (res) => { const o = copy(res); delete o.code_version; return JSON.stringify(o); };
function compare(a, b) {
  return { call: ck(a.call) !== ck(b.call), draw: JSON.stringify(a.draw) !== JSON.stringify(b.draw), other: noCv(a) !== noCv(b) };
}
const cntOf = (s) => s.count.balls + '-' + s.count.strikes;
const EARLY = { '0-0': true, '1-0': true, '1-1': true, '2-0': true, '2-1': true };
const COUNTS = ['0-0', '0-1', '0-2', '1-0', '1-1', '1-2', '2-0', '2-1', '2-2', '3-0', '3-1', '3-2'];
const early = (s) => !!EARLY[cntOf(s)];
const paInForce = (s, coach) => !!(coach && coach.pitch_around && !s.bases.first);
const chaseSpot = (coach) => !!(coach && coach.spot && CHASE[coach.spot]);
const noCoach = () => ({ pitch_around: false, off_today: [], spot: null });
const STRICT = { '2-0': true, '3-0': true, '3-1': true };
const NO_CHASE = { '3-0': true, '3-1': true };
const CHASE = { chase_up: true, chase_down: true, chase_away: true };
const ZONE_SPOTS = { up: true, down: true, in: true, away: true, up_in: true, up_away: true, down_in: true, down_away: true };
const FAST = { FB: true, SI: true, FC: true };

function hardBad(s, coach, res) {
  const c = cntOf(s), it = res.call.intent, pa = paInForce(s, coach);
  if (!pa) {
    if (NO_CHASE[c] && CHASE[it]) return `chase intent ${it} at ${c}`;
    if (STRICT[c]) {
      if (it !== 'strike') return `intent ${it} at ${c}`;
      if (coach.spot && ZONE_SPOTS[coach.spot]) { if (res.call.spot !== coach.spot) return `coach spot not kept at ${c}`; }
      else if (res.call.spot !== null) return `spot ${res.call.spot} at ${c} without a coach spot`;
    }
  } else if (!coach.spot || CHASE[coach.spot]) {
    if (!CHASE[it]) return `pitch-around on, first open, intent ${it}`;
  }
  return null;
}
function bestOf(res) {
  const dec = res.why.game.decided;
  let bi = null;
  res.values.forEach((v) => {
    if (!v.legal) return;
    if (!bi || (dec ? v.value < bi.value : v.value > bi.value)) bi = v;
  });
  return bi ? { pitch: bi.pitch, intent: bi.intent, value: bi.value } : null;
}
function expectedClose(s, ro) {
  if (!early(s)) return ro.draw.close;
  const bk = key(bestOf(ro));
  return ro.draw.close.filter((c) => !CHASE[c.intent] || key(c) === bk);
}
function poolBad(s, ro, rn) {
  if (!early(s)) return noCv(ro) === noCv(rn) ? null : `changed at ${cntOf(s)} (not one of the five counts)`;
  if (JSON.stringify(ro.values) !== JSON.stringify(rn.values)) return 'values differ';
  const exp = expectedClose(s, ro);
  if (JSON.stringify(rn.draw.close) !== JSON.stringify(exp)) return 'draw.close is not START\'s minus the chase calls other than the best';
  if (exp.length === ro.draw.close.length && noCv(ro) !== noCv(rn)) return 'no chase call left out, yet the result changed';
  if (!rn.draw.close.some((c) => key(c) === key(rn.call))) return 'the call is not in the draw';
  const bo = bestOf(ro), bn = bestOf(rn);
  if (key(bo) !== key(bn)) return 'the best call differs';
  if (rn.draw.close.some((c) => CHASE[c.intent] && key(c) !== key(bn))) return 'a chase call other than the best in the draw';
  return null;
}
// the chase calls START's close list holds that NEW leaves out (at the five counts), and whether NEW's best call is a chase call
function leftOut(s, ro) {
  if (!early(s)) return [];
  const bk = key(bestOf(ro));
  return ro.draw.close.filter((c) => CHASE[c.intent] && key(c) !== bk).map(key);
}
function runInfo() {
  return { START: fileSha(PATHS.START()), NEW: fileSha(PATHS.NEW()), bundle: fileSha(PATHS.bundle()),
    bundle_hash: JSON.parse(fs.readFileSync(PATHS.bundle(), 'utf8')).hash, engines_js: fileSha(__filename),
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).toString().trim() };
}
module.exports = { ROOT, START, START_SHA, PATHS, dataDir, sha, fileSha, load, loadOne, copy, ck, key, noCv, compare, cntOf, EARLY, COUNTS,
  early, paInForce, chaseSpot, noCoach, STRICT, NO_CHASE, CHASE, ZONE_SPOTS, FAST, hardBad, bestOf, expectedClose, poolBad, leftOut, runInfo };
