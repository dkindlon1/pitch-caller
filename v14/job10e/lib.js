// V1.4 job 10e (measuring only): the shared library. Nothing here changes a file in the repo.
//   loadEngine(enginePath, bundlePath, variant) -> { E, B, name, edits }   the engine's source text, edited in memory
//   GEN: the test file's own generator, taken from its text (as v14/job9c/predictability.js:14-18 does)
//   throwPitch(en, s, seed, coach): one simulated pitch, job 9b's definition (v14/job9c/predictability.js:42-56)
//   poolOf(draw, B): the calls the draw was made among (text of v14/job9c/tilt.js:15-22)
//   poolStats(res, arsenal, B): pool concentration of one result
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');

// ---------------------------------------------------------------- arguments every script takes
function args(argv) {
  const a = { engine: 'app/engine_v14.js', bundle: 'app/engine_v14_bundle.json', label: null };
  const v = argv || process.argv.slice(2);
  for (let i = 0; i < v.length; i++) {
    if (!v[i].startsWith('--')) throw new Error('unknown argument ' + v[i]);
    const k = v[i].slice(2);
    if (k === 'serial') a.serial = true;
    else { if (i + 1 >= v.length) throw new Error('--' + k + ' needs a value'); a[k] = v[++i]; }
  }
  if (!a.label) throw new Error('--label is required');
  return a;
}
const labelDir = (label) => path.join(__dirname, label);
function dataDir(label) {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10e', label);
}
function shellsPath() {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10e', 'shells.json');
}

// ---------------------------------------------------------------- the three variants (prompt step 2)
const L1 = "if (fin.length) { among = 'finishes'; pool = fin; }";
const L2 = "else if (mis.length) { among = 'missed'; pool = mis; }";
const L3 = "else if (sta.length) { among = 'starts'; pool = sta; }";
const VARIANTS = {
  on: [],
  off: [[L1, ''], [L2, "if (mis.length) { among = 'missed'; pool = mis; }"], [L3, '']],
  none: [[L1, ''], [L2, ''], [L3, '']],
};
const VARIANT_NAMES = ['on', 'off', 'none'];
function lineCounts(src) { return [L1, L2, L3].map((l) => src.split(l).length - 1); }

function loadEngine(enginePath, bundlePath, variant) {
  if (!VARIANTS[variant]) throw new Error('unknown variant ' + variant);
  let src = fs.readFileSync(enginePath, 'utf8');
  const n = lineCounts(src);
  if (n.some((x) => x !== 1)) throw new Error('PARK: the three filter lines are not each found exactly once (found ' + n.join(', ') + ')');
  const edits = VARIANTS[variant];
  // every edit is applied to the original positions: the lines do not overlap, and each was found exactly once
  edits.forEach(([from, to]) => { src = src.split(from).join(to); });
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);                 // as app/engine_v14_test.js:1138-1143
  const E = mod.exports;
  const B = E.load_bundle(fs.readFileSync(bundlePath, 'utf8'));
  return { E, B, name: variant, edits };
}

// ---------------------------------------------------------------- the test file's own generator, from its text
const T = fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_test.js'), 'utf8');
const ga = T.indexOf('// ------------------------------------------------------------------ the test\'s own random numbers');
const gb = T.indexOf('const cnt = (s) =>');
if (ga < 0 || gb < 0 || gb < ga) throw new Error('the generator was not found in the test file');
const GEN = new Function(T.slice(ga, gb) + '\nreturn { rngFrom, mulberryFirstU, randomSituation, gameOver, OUTC, CHASE, STRIKE_ONLY };')();
const cnt = (s) => `${s.count.balls}-${s.count.strikes}`;                    // app/engine_v14_test.js:157
const OUT = GEN.OUTC;
const FAST = { FB: 1, SI: 1, FC: 1 };
const noCoach = () => ({ pitch_around: false, off_today: [], spot: null });

// ---------------------------------------------------------------- one simulated pitch (job 9b's definition)
// Returns { res, result, ended }. s.game_log and s.count are changed. The caller counts pitches and calls tooLong(j).
function throwPitch(en, s, seed, coach) {
  const res = en.E.call_v14(s, en.B, seed, coach);
  const P = en.E.explain(s, en.B, res.call.pitch, res.call.intent).chances;
  const u = GEN.mulberryFirstU(seed + 7);
  let acc = 0, o = OUT.length - 1;
  for (let k = 0; k < OUT.length; k++) { acc += P[k]; if (u < acc) { o = k; break; } }
  const out = OUT[o];
  s.game_log.push({ pitcher_id: s.pitcher.id, hitter_id: s.hitter.id, pitch: res.call.pitch, kind: res.call.kind, result: out,
    source: 'engine', shaken_off: [], aim: { intent: res.call.intent, spot: res.call.spot }, inning: s.inning });
  let ended = false;
  if (out === 'hbp' || out === 'inplay') ended = true;
  else if (out === 'ball') { if (++s.count.balls === 4) ended = true; }
  else if (out === 'called' || out === 'whiff') { if (++s.count.strikes === 3) ended = true; }
  else if (out === 'foul' && s.count.strikes < 2) s.count.strikes++;
  return { res, result: out, ended };
}
// as v14/job9c/predictability.js:57: j counted from 0, checked after the pitch is thrown and the at-bat has not ended
function tooLong(j) { if (j > 60) throw new Error('at-bat did not end'); }

// ---------------------------------------------------------------- the pool (text of v14/job9c/tilt.js:15-22)
const poolOf = (d, B) => {
  const NUM = Object.fromEntries((B.setups || []).map((t) => [t.id, t.number]));
  const used = new Set(d.used || []);
  if (d.among === 'finishes') return d.close.filter((c) => c.finishes.some((id) => !used.has(NUM[id])));
  if (d.among === 'missed') return d.close.filter((c) => c.missed);
  if (d.among === 'starts') return d.close.filter((c) => c.starts.some((n) => !used.has(n)));
  return d.close;
};

// ---------------------------------------------------------------- pool concentration of one result (prompt step 6 B)
function poolStats(res, arsenal, B) {
  const kindOf = {};
  arsenal.forEach((a) => { kindOf[a.name] = a.kind; });
  const d = res.draw;
  const pool = poolOf(d, B);
  let tot = 0;
  pool.forEach((c) => { tot += c.weight; });
  const closeKinds = {}, kindChance = {};
  d.close.forEach((c) => { closeKinds[kindOf[c.pitch]] = true; });
  let maxCall = 0;
  pool.forEach((c) => {
    const p = c.weight / tot;
    if (p > maxCall) maxCall = p;
    kindChance[kindOf[c.pitch]] = (kindChance[kindOf[c.pitch]] || 0) + p;
  });
  let maxKind = 0, sumsq = 0;
  Object.values(kindChance).forEach((p) => { if (p > maxKind) maxKind = p; sumsq += p * p; });
  return { close_n: d.close.length, pool_n: pool.length, close_kinds: Object.keys(closeKinds).length,
    pool_kinds: Object.keys(kindChance).length, max_call: maxCall, max_kind: maxKind, sumsq: sumsq,
    narrowed: pool.length < d.close.length && d.among !== 'all' };
}

// ---------------------------------------------------------------- the nine pitchers (the read-through's arsenals)
function pitchers() {
  const { cases } = require('../job9/cases.js');
  const seen = {}, out = [];
  cases.forEach((c, i) => {
    const k = JSON.stringify(c[2].pitcher.arsenal);
    if (seen[k]) return;
    seen[k] = true;
    out.push({ row: i + 1, pitcher: { id: 'p1', hand: 'R', arsenal: JSON.parse(k), history: null } });
  });
  const want = [1, 5, 17, 18, 28, 34, 36, 41, 42];
  if (out.length !== 9 || out.some((p, i) => p.row !== want[i])) throw new Error('the nine arsenals were not found in rows ' + want.join(', ') + ': got rows ' + out.map((p) => p.row).join(', '));
  return out;
}
// the kinds of an arsenal in its own order (first appearance): the tie-break order of the guessers
function kindOrder(arsenal) {
  const o = [];
  arsenal.forEach((a) => { if (o.indexOf(a.kind) < 0) o.push(a.kind); });
  return o;
}

module.exports = { ROOT, args, labelDir, dataDir, shellsPath, L1, L2, L3, VARIANTS, VARIANT_NAMES, lineCounts, loadEngine, GEN, cnt,
  OUT, FAST, noCoach, throwPitch, tooLong, poolOf, poolStats, pitchers, kindOrder };
