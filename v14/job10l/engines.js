// V1.4 job 10l (round 5, job L5): the two engines every measurement of this job runs, and the comparison it judges.
// (Copied from v14/job10k/engines.js; only START, the two sentences and the data folder changed.)
//   START = 43255ddb's app/engine_v14.js (revision 21, job 10j), saved as $PITCHIQ_DATA/fits/v14/job10l/engine_old.js (sha256 539cc9cd...)
//   NEW   = this job's app/engine_v14.js (revision 22: setup 4's start sentence reworded, Drew's ruling 4 of Dec 10)
// Both are loaded from their text with the same bundle text (app/engine_v14_bundle.json). Nothing in the repo is changed.
// compare(a, b) -> what differs between START's result a and NEW's result b on the same state, seed and coach choices:
//   call  (pitch, intent or spot), draw (the whole draw object: close list with values, weights and marks, u, among, used),
//   other (anything but code_version and why.setup.line), label (why.setup.line), labelOk (the label is the same, or it
//   is START's setup 4 sentence and NEW's is the new sentence with the same ending).
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const START = '43255ddbc002a7495d312c6ddf4a9f897d7dee1e';
const START_SHA = '539cc9cd0611eada1d18758f04e473f78d5149d95d837c63b77c2063bf6fc955';
const OLD4 = 'Off-speed again: sets up the fastball.';
const NEW4 = 'Good setup pitch: off-speed again sets up the fastball.';
const SEEN = " (he's seen this one).";
const OLD4_SEEN = OLD4.replace(/\.$/, SEEN), NEW4_SEEN = NEW4.replace(/\.$/, SEEN);

function dataDir() {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10l');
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
  if (name === 'START' && sha(src) !== START_SHA) throw new Error("START's engine is not 539cc9cd: " + sha(src));
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);
  const E = mod.exports;
  if (!BTEXT) BTEXT = fs.readFileSync(PATHS.bundle(), 'utf8');
  return { E, B: E.load_bundle(BTEXT), name };
}
const load = () => ({ START: loadOne('START'), NEW: loadOne('NEW') });
const copy = (x) => JSON.parse(JSON.stringify(x));
const ck = (c) => c.pitch + '|' + c.intent + '|' + c.spot;
const noLabel = (res) => { const o = copy(res); delete o.code_version; delete o.why.setup.line; return JSON.stringify(o); };
function labelOk(lo, ln) {
  if (lo === OLD4) return ln === NEW4;
  if (lo === OLD4_SEEN) return ln === NEW4_SEEN;
  return ln === lo;
}
function compare(a, b) {
  return { call: ck(a.call) !== ck(b.call), draw: JSON.stringify(a.draw) !== JSON.stringify(b.draw), other: noLabel(a) !== noLabel(b),
    label: a.why.setup.line !== b.why.setup.line, labelOk: labelOk(a.why.setup.line, b.why.setup.line) };
}
const noCoach = () => ({ pitch_around: false, off_today: [], spot: null });
const STRICT = { '2-0': true, '3-0': true, '3-1': true };
const CHASE = { chase_up: true, chase_down: true, chase_away: true };
// the hard rules with no coach choices: at 2-0, 3-0, 3-1 intent strike and no spot (so no chase at 3-0 or 3-1)
const hardBad = (count, call) => STRICT[count] && (call.intent !== 'strike' || call.spot !== null);
const OFFK = { SL: true, CB: true, CH: true };                               // app/engine_v14_test.js:1205
// test 41's measure (app/engine_v14_test.js, the s4third count): the two pitches before the call, in this at-bat, were
// both thrown by this pitcher and both off-speed; with an off-speed call that makes the call a third-or-later in a row
function thirdOff(s, callKind) {
  const ab = [];
  for (let j = s.game_log.length - 1; j >= 0 && s.game_log[j].hitter_id === s.hitter.id; j--) ab.unshift(s.game_log[j]);
  const last2 = ab.slice(-2);
  return last2.length === 2 && last2.every((e) => e.pitcher_id === s.pitcher.id && OFFK[e.kind]) && !!OFFK[callKind];
}
function runInfo() {
  return { START: fileSha(PATHS.START()), NEW: fileSha(PATHS.NEW()), bundle: fileSha(PATHS.bundle()),
    bundle_hash: JSON.parse(fs.readFileSync(PATHS.bundle(), 'utf8')).hash, engines_js: fileSha(__filename),
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).toString().trim() };
}
module.exports = { ROOT, START, START_SHA, OLD4, NEW4, OLD4_SEEN, NEW4_SEEN, PATHS, dataDir, sha, fileSha, load, copy, ck, noLabel, labelOk,
  compare, noCoach, STRICT, CHASE, hardBad, OFFK, thirdOff, runInfo };
