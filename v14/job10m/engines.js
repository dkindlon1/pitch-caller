// V1.4 job 10m (round 6, job R13): the two engines every measurement of this job runs, and the checks it judges.
// (Shape of v14/job10l/engines.js; START, the data folder and the comparison changed.)
//   START = 520a7fba's app/engine_v14.js (revision 22, job 10l), saved as $PITCHIQ_DATA/fits/v14/job10m/engine_old.js (sha256 b8edccec...)
//   NEW   = this job's app/engine_v14.js (revision 23: best strike pitch when a walk forces in a run, Drew's ruling 2 of Dec 10, round 6)
// Both are loaded from their text with the same bundle text (app/engine_v14_bundle.json). Nothing in the repo is changed.
// compare(a, b) -> what differs between START's result a and NEW's result b on the same state, seed and coach choices:
//   call (pitch, intent or spot), draw (the whole draw object), other (any output field but code_version).
// blt(s): a walk forces in a run: bases loaded (first, second and third) and 3 balls.
// bestStrike(en, s, coach): the best strike pitch recomputed independently of call_v14, from explain() only: the pitches
//   legal at intent strike (off today and shake-off as contract 4.1, each ignored when it would leave no pitch), strike
//   chance 1 - P[ball] - P[hbp] of explain(s, pitch, 'strike').chances; highest wins; an exact tie goes to the better
//   explain().value (lower in a decided game), then the first in the arsenal.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const START = '520a7fbaf795a3d45faa47c10db561b82c0ec9e0';
const START_SHA = 'b8edccec9de971a3f6f47b43f062467e691cf8b81359017878d278b71248c31c';

function dataDir() {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10m');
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
  if (name === 'START' && sha(src) !== START_SHA) throw new Error("START's engine is not b8edccec: " + sha(src));
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);
  const E = mod.exports;
  if (!BTEXT) BTEXT = fs.readFileSync(PATHS.bundle(), 'utf8');
  return { E, B: E.load_bundle(BTEXT), name };
}
const load = () => ({ START: loadOne('START'), NEW: loadOne('NEW') });
const copy = (x) => JSON.parse(JSON.stringify(x));
const ck = (c) => c.pitch + '|' + c.intent + '|' + c.spot;
const noCv = (res) => { const o = copy(res); delete o.code_version; return JSON.stringify(o); };
function compare(a, b) {
  return { call: ck(a.call) !== ck(b.call), draw: JSON.stringify(a.draw) !== JSON.stringify(b.draw), other: noCv(a) !== noCv(b) };
}
const blt = (s) => !!(s.bases.first && s.bases.second && s.bases.third) && s.count.balls === 3;
const noCoach = () => ({ pitch_around: false, off_today: [], spot: null });
const STRICT = { '2-0': true, '3-0': true, '3-1': true };
const CHASE = { chase_up: true, chase_down: true, chase_away: true };
const ZONE_SPOTS = { up: true, down: true, in: true, away: true, up_in: true, up_away: true, down_in: true, down_away: true };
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
// independent recomputation of the best strike pitch from explain() (see the header)
function bestStrike(en, s, coach) {
  const legal = strikeLegal(s, coach);
  const rows = legal.map((n) => {
    const x = en.E.explain(copy(s), en.B, n, 'strike', copy(coach));
    return { pitch: n, strike_chance: 1 - x.chances[0] - x.chances[1], value: x.value, decided: x.decided, P: x.chances };
  });
  let best = null;
  rows.forEach((r) => {
    if (!best) { best = r; return; }
    if (r.strike_chance > best.strike_chance) best = r;
    else if (r.strike_chance === best.strike_chance && (r.decided ? r.value < best.value : r.value > best.value)) best = r;
  });
  return { best: best ? best.pitch : null, rows };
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
module.exports = { ROOT, START, START_SHA, PATHS, dataDir, sha, fileSha, load, loadOne, copy, ck, noCv, compare, blt, noCoach, STRICT,
  CHASE, ZONE_SPOTS, hardBad, strikeLegal, bestStrike, ruleBad, runInfo };
