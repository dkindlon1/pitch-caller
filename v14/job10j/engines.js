// V1.4 job 10j: the engines every measurement of this job runs, loaded from their text (nothing in the repo is changed).
//   OLD   = 677976a7's engine (revision 18), job 10d's F.PATHS.OLD()
//   START = 39fee292's engine (revision 20, job 10k), saved as $PITCHIQ_DATA/fits/v14/job10j/engine_old.js
//   NEW   = this job's app/engine_v14.js (revision 21)
// (round 5 restart: START moved from df92ef14 (revision 19) to 39fee292; START's engine differs from df92ef14's only in
// setup 4's start sentence (job 10k).)
//   E+5, E+6 = job B's flips 5 and 6 (v14/job10d_finish/flips.js) on OLD and START. Flip 5 cannot be put on NEW (NEW is
//   START + flip 5; its line is gone). NEW+6 = flip 6's own change (the brake counts only swings against the current
//   pitcher) written on NEW's brake line (NEW_FLIP6 below; flip 6's text is not found in NEW).
// Every engine is loaded with one read-only line added to its result, draw.pool_check = the pool it drew from
// (pitch|intent, in order), as v14/job10i/common.js does; strip() takes code_version and pool_check out before comparing.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const F = require('../job10d_finish/flips.js');

const ROOT = path.join(__dirname, '..', '..');
const START = '39fee292677fb0dc1b9db90190c4715b07ea1cf2';
const DRAW_LINE = '    draw: { seed: seed, u: u, close: closeOut, among: among, used: whySetup.used },';
const NEW_BRAKE = "  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && SWING_RESULTS[e.result]) missLast[e.kind] = e.result === 'whiff'; });";
const NEW_FLIP6 = [[NEW_BRAKE, "  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && e.pitcher_id === s.pitcher.id && SWING_RESULTS[e.result]) missLast[e.kind] = e.result === 'whiff'; });"]];

function dataDir() {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10j');
}
const PATHS = {
  OLD: () => F.PATHS.OLD(),
  START: () => path.join(dataDir(), 'engine_old.js'),
  NEW: () => path.join(ROOT, 'app', 'engine_v14.js'),
  bundle: () => path.join(ROOT, 'app', 'engine_v14_bundle.json'),
};
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const fileSha = (p) => sha(fs.readFileSync(p));
function edit(src, edits, what) {
  edits.forEach(([from]) => {
    const k = src.split(from).length - 1;
    if (k !== 1) throw new Error(what + ': an edit is found ' + k + ' times, not once: ' + from.slice(0, 70));
  });
  let out = src;
  edits.forEach(([from, to]) => { out = out.split(from).join(to); });
  if (out === src) throw new Error(what + ': the edit changes nothing');
  return out;
}
let BTEXT = null;
function loadText(src, what) {
  const k = src.split(DRAW_LINE).length - 1;
  if (k !== 1) throw new Error(what + ': the draw line is found ' + k + ' times');
  const src2 = src.replace(DRAW_LINE, DRAW_LINE.replace('used: whySetup.used }', "used: whySetup.used, pool_check: pool.map(function (c) { return c.pitch + '|' + c.intent; }) }"));
  const mod = { exports: {} };
  new Function('module', 'exports', src2)(mod, mod.exports);
  const E = mod.exports;
  if (!BTEXT) BTEXT = fs.readFileSync(PATHS.bundle(), 'utf8');
  return { E, B: E.load_bundle(BTEXT), name: what };
}
const text = (n) => fs.readFileSync(PATHS[n](), 'utf8');
// the source text of a named engine: 'OLD', 'START', 'NEW', 'OLD+5', 'OLD+6', 'START+5', 'START+6', 'NEW+6'
function sourceOf(name) {
  const [base, f] = name.split('+');
  const t = text(base);
  if (!f) return t;
  if (base === 'NEW') { if (f !== '6') throw new Error('only flip 6 is put on NEW'); return edit(t, NEW_FLIP6, name); }
  return edit(t, F.byId[f].edits, name);
}
const NAMES = ['OLD', 'START', 'NEW', 'OLD+5', 'OLD+6', 'START+5', 'START+6', 'NEW+6'];
function load(names) {
  const out = {};
  (names || NAMES).forEach((n) => { out[n] = loadText(sourceOf(n), n); });
  return out;
}
const copy = (x) => JSON.parse(JSON.stringify(x));
const strip = (res) => { const o = copy(res); delete o.code_version; if (o.draw) delete o.draw.pool_check; return JSON.stringify(o); };
const ck = (c) => c.pitch + '|' + c.intent + '|' + c.spot;
const pi = (c) => c.pitch + '|' + c.intent;
const flagsOf = (res) => JSON.stringify(res.draw.close.map((x) => [x.pitch, x.intent, x.missed]));
const FAST = { FB: true, SI: true, FC: true };
const STRICT = { '2-0': true, '3-0': true, '3-1': true };
const noCoach = () => ({ pitch_around: false, off_today: [], spot: null });
// the hard rules with no coach choices (at 2-0, 3-0, 3-1: intent strike and no spot; no chase at 3-0 / 3-1)
const hardBad = (count, call) => STRICT[count] && (call.intent !== 'strike' || call.spot !== null);
// Drew, Dec 10, ruling 1: two fastball kinds counting the arsenal and the game log together, or two fastball pitches in
// the arsenal (test 71's condition)
function twoFast(s) {
  const n = s.pitcher.arsenal.filter((a) => FAST[a.kind]).length;
  const k = new Set(s.pitcher.arsenal.map((a) => a.kind).concat(s.game_log.map((e) => e.kind)).filter((x) => FAST[x]));
  return n >= 2 || k.size >= 2;
}
// group 2 recomputed by the app kind (revision 21): the latest swing by this hitter at that kind, any pitcher, was a whiff
function brakeApp(s) {
  const last = {};
  s.game_log.forEach((e) => { if (e.hitter_id === s.hitter.id && (e.result === 'whiff' || e.result === 'foul' || e.result === 'inplay')) last[e.kind] = e.result; });
  const kindOf = Object.fromEntries(s.pitcher.arsenal.map((a) => [a.name, a.kind]));
  return (name) => last[kindOf[name]] === 'whiff';
}
function runInfo() {
  const { execFileSync } = require('child_process');
  return { OLD: fileSha(PATHS.OLD()), START: fileSha(PATHS.START()), NEW: fileSha(PATHS.NEW()), bundle: fileSha(PATHS.bundle()),
    bundle_hash: JSON.parse(fs.readFileSync(PATHS.bundle(), 'utf8')).hash, flips_js: fileSha(path.join(ROOT, 'v14', 'job10d_finish', 'flips.js')),
    engines_js: fileSha(__filename), commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).toString().trim() };
}
module.exports = { ROOT, START, PATHS, NAMES, NEW_FLIP6, dataDir, sha, fileSha, edit, loadText, sourceOf, load, copy, strip, ck, pi, flagsOf,
  FAST, STRICT, noCoach, hardBad, twoFast, brakeApp, runInfo };
