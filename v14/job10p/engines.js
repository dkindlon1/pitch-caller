// V1.4 job 10p (round 7, job TODAY): the engines every measurement of this job runs, and the checks it judges.
// (Shape of v14/job10o/engines.js; START, the data folder and the checks changed.)
//   START  = fb788319's app/engine_v14.js (job 10o's engine, revision 25), saved as $PITCHIQ_DATA/fits/v14/job10p/engine_old.js
//            (sha256 46d60ac9...)
//   NEW    = this job's app/engine_v14.js (revision 26: today's results at 2x the measured size, Drew's step B ruling 1)
//   DOUBLE = START's engine text with its piece-2 size doubled: each of its two `b.pieces.p2_ball` (pitch_chances and the
//            strike measure) replaced by `(2 * b.pieces.p2_ball)`. Nothing else edited. (Prompt test 91's "copy of START's
//            engine whose piece-2 size is doubled".)
// All three are loaded from their text with the same bundle text (app/engine_v14_bundle.json; after the bundle step START's
// bundle plus settings.today_scale, which START's and DOUBLE's code do not read; v14/job10p/checks.js shows START gives the
// same output on both bundles).
// compare(a, b) -> what differs between START's result a and NEW's result b on the same state, seed and coach choices:
//   call (pitch, intent or spot), pitch (pitch only), draw (the whole draw object), other (any output field but code_version).
// touched(B, s): the states Drew's ruling touches: piece 2 is in use for at least one arsenal pitch, i.e. this pitcher has
//   today's record (n > 0, his pitches this game plus shake-offs, counted as v14/job10n/engines.js todayOf counts them) for
//   the HS kind of at least one pitch in his arsenal. Elsewhere piece 2 is 0 for every pitch and nothing may change.
// sizeBad(rd, rn): pass rule 4: null when NEW's result equals DOUBLE's in every field but code_version, else words.
// outsideBad(B, s, ro, rn): pass rule 3: null unless the result changed (any field but code_version) in a state not touched.
// hardBad(s, coach, res): test 1's hard rules (as v14/job10o/engines.js hardBad), plus: with the bases loaded and three
//   balls (a walk forces in a run) no chase intent and no chase call in the draw; at 3-0 / 3-1 with pitch-around not in
//   force no chase call in the draw.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const N = require('../job10n/engines.js');                                   // todayOf, HS (code only; it loads no engine)

const ROOT = path.join(__dirname, '..', '..');
const START = 'fb788319b28c1a4843d4a30b7a114897e1676b87';
const START_SHA = '46d60ac9d67d145780cad539d8dc393c51ccb3a34c4953492635ab78c46df05b';
const START_BUNDLE_SHA = 'c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717';
const P2 = 'b.pieces.p2_ball', P2_DOUBLE = '(2 * b.pieces.p2_ball)';

function dataDir() {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10p');
}
const PATHS = {
  START: () => path.join(dataDir(), 'engine_old.js'),
  DOUBLE: () => path.join(dataDir(), 'engine_old.js'),
  NEW: () => path.join(ROOT, 'app', 'engine_v14.js'),
  bundle: () => path.join(ROOT, 'app', 'engine_v14_bundle.json'),
  bundle_old: () => path.join(dataDir(), 'bundle_old.json'),
};
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const fileSha = (p) => sha(fs.readFileSync(p));
function doubleText(src) {
  if (src.split(P2).length !== 3) throw new Error("START's engine does not hold b.pieces.p2_ball exactly twice");
  return src.split(P2).join(P2_DOUBLE);
}
let BTEXT = null;
function loadOne(name, bundleText) {
  let src = fs.readFileSync(PATHS[name](), 'utf8');
  if ((name === 'START' || name === 'DOUBLE') && sha(src) !== START_SHA) throw new Error("START's engine is not 46d60ac9: " + sha(src));
  if (name === 'DOUBLE') src = doubleText(src);
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);
  const E = mod.exports;
  if (!BTEXT) BTEXT = fs.readFileSync(PATHS.bundle(), 'utf8');
  return { E, B: E.load_bundle(bundleText || BTEXT), name };
}
const load = () => ({ START: loadOne('START'), NEW: loadOne('NEW'), DOUBLE: loadOne('DOUBLE') });
const copy = (x) => JSON.parse(JSON.stringify(x));
const ck = (c) => c.pitch + '|' + c.intent + '|' + c.spot;
const key = (c) => c.pitch + '|' + c.intent;
const noCv = (res) => { const o = copy(res); delete o.code_version; return JSON.stringify(o); };
function compare(a, b) {
  return { call: ck(a.call) !== ck(b.call), pitch: a.call.pitch !== b.call.pitch, draw: JSON.stringify(a.draw) !== JSON.stringify(b.draw),
    other: noCv(a) !== noCv(b) };
}
const cntOf = (s) => s.count.balls + '-' + s.count.strikes;
const COUNTS = ['0-0', '0-1', '0-2', '1-0', '1-1', '1-2', '2-0', '2-1', '2-2', '3-0', '3-1', '3-2'];
const blt = (s) => !!(s.bases.first && s.bases.second && s.bases.third) && s.count.balls === 3;
const paInForce = (s, coach) => !!(coach && coach.pitch_around && !s.bases.first);
const ruleState = (s, coach) => blt(s) || ((cntOf(s) === '3-0' || cntOf(s) === '3-1') && !paInForce(s, coach));
const noCoach = () => ({ pitch_around: false, off_today: [], spot: null });
const STRICT = { '2-0': true, '3-0': true, '3-1': true };
const NO_CHASE = { '3-0': true, '3-1': true };
const CHASE = { chase_up: true, chase_down: true, chase_away: true };
const ZONE_SPOTS = { up: true, down: true, in: true, away: true, up_in: true, up_away: true, down_in: true, down_away: true };
const FAST = { FB: true, SI: true, FC: true };

function touched(B, s) {
  const t = N.todayOf(B, s);
  return s.pitcher.arsenal.some((a) => t[N.HS[a.kind]].n > 0);
}
function sizeBad(rd, rn) { return noCv(rd) === noCv(rn) ? null : "NEW's result differs from DOUBLE's (START with piece 2 doubled)"; }
function outsideBad(B, s, ro, rn) {
  if (noCv(ro) === noCv(rn) || touched(B, s)) return null;
  return `changed at ${cntOf(s)} with no record today for any arsenal pitch`;
}
function hardBad(s, coach, res) {
  const c = cntOf(s), it = res.call.intent, pa = paInForce(s, coach);
  if (blt(s)) {
    if (CHASE[it]) return `chase intent ${it} with the bases loaded at ${c}`;
    if (res.draw.close.some((x) => CHASE[x.intent])) return `a chase call in the draw with the bases loaded at ${c}`;
  }
  if (!pa) {
    if (NO_CHASE[c] && CHASE[it]) return `chase intent ${it} at ${c}`;
    if (NO_CHASE[c] && res.draw.close.some((x) => CHASE[x.intent])) return `a chase call in the draw at ${c}`;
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
// call one engine; an error is returned as { error: message } so that both sides can be compared
function callOne(en, s, seed, coach) {
  try { return en.E.call_v14(copy(s), en.B, seed, copy(coach)); } catch (e) { return { error: e.message }; }
}
function runInfo() {
  return { START: fileSha(PATHS.START()), NEW: fileSha(PATHS.NEW()), DOUBLE_from: fileSha(PATHS.START()), bundle: fileSha(PATHS.bundle()),
    bundle_hash: JSON.parse(fs.readFileSync(PATHS.bundle(), 'utf8')).hash, engines_js: fileSha(__filename),
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).toString().trim() };
}
module.exports = { ROOT, START, START_SHA, START_BUNDLE_SHA, PATHS, dataDir, sha, fileSha, doubleText, load, loadOne, copy, ck, key, noCv,
  compare, cntOf, COUNTS, blt, paInForce, ruleState, noCoach, STRICT, NO_CHASE, CHASE, ZONE_SPOTS, FAST, touched, sizeBad, outsideBad,
  hardBad, callOne, runInfo, todayOf: N.todayOf, HS: N.HS };
