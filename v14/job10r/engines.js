// V1.4 job 10r (round 7, step B, job CH0b): the engines every measurement of this job runs, and the checks it judges.
// (Shape of v14/job10p/engines.js, whose DOUBLE is this job's NOFILTER; START, the data folder and the checks changed.)
//   START    = cce4b7ad's app/engine_v14.js (job 10q's engine, revision 27), saved as
//              $PITCHIQ_DATA/fits/v14/job10r/engine_old.js (sha256 3a3c113d...)
//   NEW      = this job's app/engine_v14.js (revision 28: coach choices exempt from the early-chase rule, Drew's step B
//              ruling 3)
//   NOFILTER = START's engine text with job 10o's filter line removed (the one line
//              `      if (EARLY_COUNTS[cnt] && CHASE[lc.calls[j].intent] && j !== bi) return;`, found exactly once). Nothing else
//              edited. (Prompt test 96's "a copy of START's engine with the filter line removed".)
// All three are loaded from their text with the same bundle text (app/engine_v14_bundle.json, unchanged in this job).
// compare(a, b) -> what differs between START's result a and NEW's result b on the same state, seed and coach choices:
//   call (pitch, intent or spot), pitch (pitch only), draw (the whole draw object), other (any output field but code_version).
// exempt(s, coach): the states Drew's ruling touches: the count is one of the five (0-0, 1-0, 1-1, 2-0, 2-1) and the coach
//   picked pitch-around in force (coach.pitch_around with first base open) or a chase spot (coach.spot chase_up, chase_down
//   or chase_away). Pitch-around picked with first base occupied (ignored) is not exempt (reading C1).
// exemptBad(rf, rn): pass rule 4: null when NEW's result equals NOFILTER's in every field but code_version, else words.
// outsideBad(s, coach, ro, rn): pass rule 3: null unless the result changed (any field but code_version) in a state that is
//   not exempt.
// hardBad(s, coach, res): as v14/job10p/engines.js hardBad: test 1's hard rules, plus with the bases loaded and three balls
//   no chase intent and no chase call in the draw, and at 3-0 / 3-1 with pitch-around not in force no chase call in the draw.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const N = require('../job10n/engines.js');                                   // todayOf, HS (code only; it loads no engine)
const P = require('../job10p/engines.js');                                   // hardBad, constants (code only; it loads no engine)

const ROOT = path.join(__dirname, '..', '..');
const START = 'cce4b7ade2f61808f9d64248779a93ef569fbfa7';
const START_SHA = '3a3c113d57ef41da56ccf8996d7a8b4d3fd227c03efba0f8a7433bd07ff7e6c0';
const BUNDLE_SHA = 'cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705';
const FILTER = '      if (EARLY_COUNTS[cnt] && CHASE[lc.calls[j].intent] && j !== bi) return;\n';

function dataDir() {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10r');
}
const PATHS = {
  START: () => path.join(dataDir(), 'engine_old.js'),
  NOFILTER: () => path.join(dataDir(), 'engine_old.js'),
  NEW: () => path.join(ROOT, 'app', 'engine_v14.js'),
  bundle: () => path.join(ROOT, 'app', 'engine_v14_bundle.json'),
};
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const fileSha = (p) => sha(fs.readFileSync(p));
function nofilterText(src) {
  if (src.split(FILTER).length !== 2) throw new Error("START's engine does not hold job 10o's filter line exactly once");
  return src.replace(FILTER, '');
}
let BTEXT = null;
function loadOne(name, text) {
  let src = text || fs.readFileSync(PATHS[name](), 'utf8');
  if (!text && (name === 'START' || name === 'NOFILTER') && sha(src) !== START_SHA) throw new Error("START's engine is not 3a3c113d: " + sha(src));
  if (name === 'NOFILTER') src = nofilterText(src);
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);
  const E = mod.exports;
  if (!BTEXT) BTEXT = fs.readFileSync(PATHS.bundle(), 'utf8');
  return { E, B: E.load_bundle(BTEXT), name };
}
const load = () => ({ START: loadOne('START'), NEW: loadOne('NEW'), NOFILTER: loadOne('NOFILTER') });
const copy = (x) => JSON.parse(JSON.stringify(x));
const ck = (c) => c.pitch + '|' + c.intent + '|' + c.spot;
const key = (c) => c.pitch + '|' + c.intent;
const noCv = (res) => { const o = copy(res); delete o.code_version; return JSON.stringify(o); };
function compare(a, b) {
  return { call: ck(a.call) !== ck(b.call), pitch: a.call.pitch !== b.call.pitch, draw: JSON.stringify(a.draw) !== JSON.stringify(b.draw),
    other: noCv(a) !== noCv(b) };
}
const { cntOf, COUNTS, blt, paInForce, ruleState, noCoach, STRICT, NO_CHASE, CHASE, ZONE_SPOTS, FAST, hardBad } = P;
const EARLY = { '0-0': true, '1-0': true, '1-1': true, '2-0': true, '2-1': true };
const early = (s) => !!EARLY[cntOf(s)];
const chaseSpot = (coach) => !!(coach && coach.spot && CHASE[coach.spot]);
const exempt = (s, coach) => early(s) && (paInForce(s, coach) || chaseSpot(coach));
function exemptBad(rf, rn) { return noCv(rf) === noCv(rn) ? null : "NEW's result differs from NOFILTER's (START without job 10o's filter line)"; }
function outsideBad(s, coach, ro, rn) {
  if (noCv(ro) === noCv(rn) || exempt(s, coach)) return null;
  return `changed at ${cntOf(s)} without an exempt coach choice`;
}
// the chase calls in NEW's close list that START's close list does not hold (what the exemption gives back)
function addedChase(ro, rn) {
  const old = new Set(ro.draw.close.map(key));
  return rn.draw.close.filter((c) => CHASE[c.intent] && !old.has(key(c))).map(key);
}
function callOne(en, s, seed, coach) {
  try { return en.E.call_v14(copy(s), en.B, seed, copy(coach)); } catch (e) { return { error: e.message }; }
}
function runInfo() {
  return { START: fileSha(PATHS.START()), NEW: fileSha(PATHS.NEW()), NOFILTER_from: fileSha(PATHS.START()), bundle: fileSha(PATHS.bundle()),
    bundle_hash: JSON.parse(fs.readFileSync(PATHS.bundle(), 'utf8')).hash, engines_js: fileSha(__filename),
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).toString().trim() };
}
module.exports = { ROOT, START, START_SHA, BUNDLE_SHA, FILTER, PATHS, dataDir, sha, fileSha, nofilterText, load, loadOne, copy, ck,
  key, noCv, compare, cntOf, COUNTS, blt, paInForce, ruleState, noCoach, STRICT, NO_CHASE, CHASE, ZONE_SPOTS, FAST, EARLY, early, chaseSpot,
  exempt, exemptBad, outsideBad, addedChase, hardBad, callOne, runInfo, todayOf: N.todayOf, HS: N.HS };
