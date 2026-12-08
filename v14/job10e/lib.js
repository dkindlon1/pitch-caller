// V1.4 job 10e (measuring only): the shared library. Nothing here changes a file in the repo.
//   loadEngine(enginePath, bundlePath, variant) -> { E, B, name, edits }   the engine's source text, edited in memory
//   GEN: the test file's own generator, taken from its text (as v14/job9c/predictability.js:14-18 does)
//   throwPitch(en, s, seed, coach): one simulated pitch, job 9b's definition (v14/job9c/predictability.js:42-56)
//   poolOf(draw, B, decided): the calls the draw was made among, contract revision 19 (job 10i); decided = why.game.decided
//   poolOf18(draw, B): the same under revision 18 and before (text of v14/job9c/tilt.js:15-22), for engines before job 10i
//   poolStats(res, arsenal, B): pool concentration of one result
//   runHeader(a): the inputs of a run (engine, bundle, code version, test file, generator slice, commit), for output headers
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
// job 10e2: --outdir <dir> puts a label's outputs in that folder; without it, v14/job10e/<label> as before
const labelDir = (label, a) => (a && a.outdir ? path.resolve(a.outdir) : path.join(__dirname, label));
function dataDir(label) {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10e', label);
}
function shellsPath() {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10e', 'shells.json');
}

// ---------------------------------------------------------------- the variants (prompt step 2; job 10e2 adds startlabel)
const L1 = "if (fin.length) { among = 'finishes'; pool = fin; }";
const L2 = "else if (mis.length) { among = 'missed'; pool = mis; }";
const L3 = "else if (sta.length) { among = 'starts'; pool = sta; }";
// job 10i: c2 = contract revision 19's group 3 and its reason line (Drew, Dec 8, ruling 1), the exact text of job 10i's
// engine, applied to an engine of revision 18 (app/engine_v14.js at job 10i's START)
const C2_L3 = `  else if (sta.length) {
    // rev 19 (Drew, Dec 8, ruling 1): starting a setup never overrides a better pitch. A close call that starts no open
    // setup leaves the draw only when every close call that starts one is at least as good, i.e. when it is no better
    // than the worst-valued of them (a tie goes to the setup).
    var lowSta = sta[0];
    sta.forEach(function (c) { if (gap(c.j) > gap(lowSta.j)) lowSta = c; });
    among = 'starts';
    pool = close.filter(function (c) { return sta.indexOf(c) >= 0 || gap(c.j) < gap(lowSta.j); });
  }`;
const C2_R_FROM = "      parts.push(r.close.length > 1 ? 'Mixing only among the close calls that ' + what + ' a setup.' : 'Of the close calls, this one ' + (r.among === 'finishes' ? 'finishes' : 'starts') + ' a setup.');";
const C2_R_TO = `      // rev 19: the pool can hold a close call that starts no open setup but is better than one that does
      if (r.better) parts.push('Mixing among the close calls that start a setup and the ones better than at least one of them.');
      else parts.push(r.close.length > 1 ? 'Mixing only among the close calls that ' + what + ' a setup.' : 'Of the close calls, this one ' + (r.among === 'finishes' ? 'finishes' : 'starts') + ' a setup.');`;
const C2_C_FROM = '    among: among, n_close: close.length,\n';
const C2_C_TO = "    among: among, n_close: close.length, better: among === 'starts' && pool.length > sta.length,\n";
const VARIANTS = {
  on: [],
  off: [[L1, ''], [L2, "if (mis.length) { among = 'missed'; pool = mis; }"], [L3, '']],
  none: [[L1, ''], [L2, ''], [L3, '']],
  startlabel: [[L3, '']],                                                   // job 10e2, version (c): starting a setup only labels the call
  c2: [['  ' + L3, C2_L3], [C2_R_FROM, C2_R_TO], [C2_C_FROM, C2_C_TO]],     // job 10i: revision 19's group 3 (paired on the on path)
};
const VARIANT_NAMES = ['on', 'off', 'none', 'startlabel'];                // the paths games.js plays (c2 is paired on on, not played)
function lineCounts(src) { return [L1, L2, L3].map((l) => src.split(l).length - 1); }

// the edited engine text of a variant (job 10e2 split this out of loadEngine; behaviour and messages unchanged)
function variantSource(enginePath, variant) {
  if (!VARIANTS[variant]) throw new Error('unknown variant ' + variant);
  let src = fs.readFileSync(enginePath, 'utf8');
  const edits = VARIANTS[variant];
  // job 10i: 'on' edits nothing, so it no longer needs the three lines (job 10i's engine of revision 19 has no line L3)
  if (!edits.length) return { src, edits };
  const n = lineCounts(src);
  if (n.some((x) => x !== 1)) throw new Error('PARK: the three filter lines are not each found exactly once (found ' + n.join(', ') + ')');
  // job 10i: every edit's text is found exactly once (c2 edits more than the three lines)
  edits.forEach(([from]) => { const k = src.split(from).length - 1; if (k !== 1) throw new Error('PARK: an edit of variant ' + variant + ' is found ' + k + ' times, not once: ' + from.slice(0, 60)); });
  // every edit is applied to the original positions: the lines do not overlap, and each was found exactly once
  edits.forEach(([from, to]) => { src = src.split(from).join(to); });
  return { src, edits };
}
function loadEngine(enginePath, bundlePath, variant) {
  const { src, edits } = variantSource(enginePath, variant);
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
// ---------------------------------------------------------------- the inputs of a run, for every output header (job 10f)
// Computed once per process and only when called; nothing in it depends on time, the output path or a random number, so two
// runs on the same inputs write the same header.
let HEADER = null;
function runHeader(a) {
  if (HEADER) return HEADER;
  const crypto = require('crypto');
  const { spawnSync } = require('child_process');
  const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
  const git = (v) => {
    const r = spawnSync('git', v, { cwd: ROOT, encoding: 'utf8' });
    if (r.status !== 0) throw new Error('git ' + v.join(' ') + ' failed: ' + r.stderr);
    return r.stdout;
  };
  const engineText = fs.readFileSync(a.engine);
  const bundleText = fs.readFileSync(a.bundle);
  const en = loadEngine(a.engine, a.bundle, 'on');
  HEADER = {
    engine: a.engine, engine_sha256: sha(engineText), code_version: en.E.CODE_VERSION,
    bundle: a.bundle, bundle_sha256: sha(bundleText), bundle_hash: JSON.parse(bundleText.toString('utf8')).hash,
    test_file: 'app/engine_v14_test.js', test_file_sha256: sha(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_test.js'))),
    generator_slice_sha256: sha(T.slice(ga, gb)),
    commit: git(['rev-parse', 'HEAD']).trim(),
    test_file_modified: git(['status', '--porcelain', '--', 'app/engine_v14_test.js']).trim() !== '',
  };
  return HEADER;
}
// the same values as one plain line, for the Markdown and text headers
function headerLine(h) {
  if (!h) return 'Run inputs: not recorded.';
  return `Run inputs: engine \`${h.engine}\` sha256 ${h.engine_sha256} (${h.code_version}); bundle \`${h.bundle}\` sha256 ${h.bundle_sha256}, own hash ${h.bundle_hash}; test file \`${h.test_file}\` sha256 ${h.test_file_sha256}; generator slice sha256 ${h.generator_slice_sha256}; commit ${h.commit} (test file modified: ${h.test_file_modified}).`;
}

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

// ---------------------------------------------------------------- the pool, revision 18 and before (text of v14/job9c/tilt.js:15-22)
const poolOf18 = (d, B) => {
  const NUM = Object.fromEntries((B.setups || []).map((t) => [t.id, t.number]));
  const used = new Set(d.used || []);
  if (d.among === 'finishes') return d.close.filter((c) => c.finishes.some((id) => !used.has(NUM[id])));
  if (d.among === 'missed') return d.close.filter((c) => c.missed);
  if (d.among === 'starts') return d.close.filter((c) => c.starts.some((n) => !used.has(n)));
  return d.close;
};
// ---------------------------------------------------------------- the pool, revision 19 (job 10i; Drew, Dec 8, ruling 1)
// Groups 1, 2 and 4 as poolOf18. Group 3 (job 10i fix, option B): W = the worst-valued close call that starts an open setup;
// the pool is the close calls minus every one that starts no open setup and is not better than W. Gaps are
// worked out as the engine's gap(j) (best - value; in a decided game value - best), from draw.close's values.
const poolOf = (d, B, decided) => {
  if (d.among !== 'starts') return poolOf18(d, B);
  if (decided !== true && decided !== false) throw new Error('poolOf: group 3 (revision 19) needs the result\'s why.game.decided');
  const used = new Set(d.used || []);
  const sta = d.close.filter((c) => c.starts.some((n) => !used.has(n)));
  let best = d.close[0].value;
  d.close.forEach((c) => { if (decided ? c.value < best : c.value > best) best = c.value; });
  const gap = (c) => (decided ? c.value - best : best - c.value);
  let low = sta[0];
  sta.forEach((c) => { if (gap(c) > gap(low)) low = c; });
  return d.close.filter((c) => sta.indexOf(c) >= 0 || gap(c) < gap(low));
};

// ---------------------------------------------------------------- pool concentration of one result (prompt step 6 B)
// job 10i: pf is the pool rule of the engine that made res (poolOf18 for engines before job 10i; else poolOf)
function poolStats(res, arsenal, B, pf) {
  const kindOf = {};
  arsenal.forEach((a) => { kindOf[a.name] = a.kind; });
  const d = res.draw;
  if (pf !== poolOf18 && pf !== poolOf) throw new Error('poolStats: name the pool rule (lib.poolOf18 or lib.poolOf)');
  const pool = pf === poolOf ? poolOf(d, B, res.why.game.decided) : poolOf18(d, B);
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

// ---------------------------------------------------------------- job 10e2: setup 3 finished by the call, and the missed group's pick
// fin3: 'open' when the called pitch's own draw.close entry (same pitch and intent) lists a finishes id whose setup number
// is 3 and 3 is not in draw.used (app/engine_v14.js:1169); 'used' when it lists one and 3 is in draw.used; '' otherwise.
function fin3(res, B) {
  const NUM = Object.fromEntries((B.setups || []).map((t) => [t.id, t.number]));
  const d = res.draw;
  const own = d.close.find((c) => c.pitch === res.call.pitch && c.intent === res.call.intent);
  if (!own || !own.finishes.some((id) => NUM[id] === 3)) return '';
  return (d.used || []).indexOf(3) >= 0 ? 'used' : 'open';
}
// missedPick: null when no close call is marked missed; else 'pitch|intent' of the call the engine's draw rule
// (app/engine_v14.js:1175-1179) picks among the missed entries, in their order, with draw.u and their weights.
function missedPick(res) {
  const d = res.draw;
  const pool = d.close.filter((c) => c.missed);
  if (!pool.length) return null;
  let tot = 0;
  pool.forEach((c) => { tot += c.weight; });
  let pick = pool[pool.length - 1], run = 0;
  for (let k = 0; k < pool.length; k++) { run += pool[k].weight; if (run > d.u * tot) { pick = pool[k]; break; } }
  return pick.pitch + '|' + pick.intent;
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

module.exports = { ROOT, args, labelDir, dataDir, shellsPath, L1, L2, L3, VARIANTS, VARIANT_NAMES, lineCounts, variantSource, loadEngine, GEN, cnt,
  OUT, FAST, noCoach, throwPitch, tooLong, poolOf, poolOf18, poolStats, C2_L3, C2_R_TO, C2_C_TO, pitchers, kindOrder, runHeader, headerLine, fin3, missedPick };
