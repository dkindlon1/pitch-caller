// V1.4 job BENCH, pass rules 2 and 3: the engine taken out of the page against app/engine_v14.js, whole result, on
// (a) 20,000 random situations, (b) the 42 read-through states, (c) the 3-0 / 3-1 stream (2,000 each); hard rules at 3-0 / 3-1.
//   node v14/bench/calls.js  -> prints; writes v14/bench/calls.json
// (a) the test file's generator (v14/job10e/lib.js GEN), rngFrom(20261210), over situations skipped, own seed and coach choices.
// (b) rows built as v14/job10l/readthrough.js builds them: cases10e.build(en), en = job 10e's engine 367c4b72 on its own
//     bundle (from `git show`, into a temp folder outside the repo); seed 20261205 and each row's coach choices.
// (c) as v14/job10l/threeball.js: rngFrom(20261207), one stream, kept only at 3-0 / 3-1 until 2,000 each, own seed, no coach.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const lib = require('../job10e/lib.js');
const { build, SEED } = require('../job10e/cases10e.js');
const L = require('./lib.js');

const EN = L.load();
const GEN = lib.GEN;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const ck = (c) => c.pitch + '|' + c.intent + '|' + c.spot;
// The generator can draw coach choices the engine refuses (a chase spot at 2-0, 3-0 or 3-1 without pitch-around; the test
// file skips those). Here a refusal is that engine's output: { refused: message }, compared like any result.
function run(en, s, seed, coach) {
  try { return en.E.call_v14(L.copy(s), en.B, seed, L.copy(coach)); } catch (e) { return { refused: String(e && e.message) }; }
}
function pair(s, seed, coach) {
  const a = run(EN.PAGE, s, seed, coach), b = run(EN.FILE, s, seed, coach);
  const refused = !!(a.refused || b.refused);
  return { a, b, refused, whole: !same(a, b), call: refused ? !same(a, b) : ck(a.call) !== ck(b.call) };
}

// (a)
const ra = GEN.rngFrom(20261210);
const A = { n: 0, drawn: 0, over: 0, refused_by_both: 0, results_differ: 0, calls_changed: 0, first_bad: [] };
while (A.n < 20000) {
  const { s, coach, seed } = GEN.randomSituation(ra);
  A.drawn++;
  if (GEN.gameOver(s)) { A.over++; continue; }
  const x = pair(s, seed, coach);
  if (x.whole) { A.results_differ++; if (A.first_bad.length < 10) A.first_bad.push(A.n); }
  if (x.call) A.calls_changed++;
  if (x.a.refused && x.b.refused) A.refused_by_both++;
  A.n++;
}

// (b)
const LOG_ENGINE = '367c4b7299d1ed2a89ae125b0bedc1c0837265e1';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-367c4b72-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), L.git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), L.git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
const LOGEN = lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on');
if (!LOGEN.B.hash.startsWith('bf8e56d9')) throw new Error("job 10e's bundle is not bf8e56d9: " + LOGEN.B.hash);
const rows = build(LOGEN);
if (rows.length !== 42) throw new Error('not 42 rows');
const R = { n: 0, refused: 0, results_differ: 0, calls_changed: 0, bad_rows: [] };
rows.forEach((row) => {
  const x = pair(row.s, SEED, row.coach);
  R.n++;
  if (x.whole) { R.results_differ++; R.bad_rows.push(row.n); }
  if (x.call) R.calls_changed++;
  if (x.refused) R.refused++;
});

// (c)
const rc = GEN.rngFrom(20261207);
const PER = 2000;
const kept = { '3-0': 0, '3-1': 0 };
const C = { drawn: 0, over: 0, dropped: 0, hard_rule_calls_checked: 0 };
['3-0', '3-1'].forEach((c) => { C[c] = { n: 0, refused: 0, results_differ: 0, calls_changed: 0, chase_calls: 0, hard_bad: 0 }; });
while (kept['3-0'] < PER || kept['3-1'] < PER) {
  const { s, seed } = GEN.randomSituation(rc);
  C.drawn++;
  if (GEN.gameOver(s)) { C.over++; continue; }
  const c = lib.cnt(s);
  if (c !== '3-0' && c !== '3-1') continue;
  if (kept[c] >= PER) { C.dropped++; continue; }
  kept[c]++;
  const x = pair(s, seed, L.noCoach());
  const o = C[c];
  o.n++;
  if (x.whole) o.results_differ++;
  if (x.call) o.calls_changed++;
  [x.a, x.b].forEach((r) => {
    C.hard_rule_calls_checked++;
    if (r.refused) { o.refused++; o.hard_bad++; return; }
    if (r.call.intent !== 'strike' || r.call.spot !== null) o.hard_bad++;
    if (r.call.intent !== 'strike') o.chase_calls++;
  });
}

const checks = {
  random_0_changed: A.results_differ === 0 && A.calls_changed === 0 && A.n === 20000,
  readthrough_0_changed: R.results_differ === 0 && R.calls_changed === 0 && R.n === 42,
  threeball_0_changed: ['3-0', '3-1'].every((c) => C[c].results_differ === 0 && C[c].calls_changed === 0 && C[c].n === PER),
  threeball_hard_rules: ['3-0', '3-1'].every((c) => C[c].hard_bad === 0 && C[c].chase_calls === 0) && C.hard_rule_calls_checked === 8000,
};
const J = { run: L.runInfo(), engines: { PAGE: EN.PAGE.E.CODE_VERSION, FILE: EN.FILE.E.CODE_VERSION }, bundle_hash: EN.FILE.B.hash,
  checks, random: A, readthrough: R, threeball: C };
fs.writeFileSync(path.join(__dirname, 'calls.json'), JSON.stringify(J, null, 1) + '\n');
console.log(`engines: page '${J.engines.PAGE}', file '${J.engines.FILE}'; bundle ${J.bundle_hash}; commit ${J.run.commit}`);
console.log(`(a) random: ${A.n} situations (${A.drawn} drawn, ${A.over} over skipped; ${A.refused_by_both} refused by both engines for their coach choices, the refusal compared as the output): whole results differing ${A.results_differ}, calls changed ${A.calls_changed}`);
console.log(`(b) read-through: ${R.n} states: refused ${R.refused}, whole results differing ${R.results_differ}, calls changed ${R.calls_changed}${R.bad_rows.length ? ' rows ' + R.bad_rows.join(',') : ''}`);
['3-0', '3-1'].forEach((c) => console.log(`(c) ${c}: ${C[c].n} situations: refused ${C[c].refused}, whole results differing ${C[c].results_differ}, calls changed ${C[c].calls_changed}, chase calls (both engines) ${C[c].chase_calls}, hard-rule breaks (both engines) ${C[c].hard_bad}`));
console.log(`    stream: ${C.drawn} drawn, ${C.over} over skipped, ${C.dropped} dropped beyond 2,000; hard rules checked on ${C.hard_rule_calls_checked} calls`);
console.log(`checks ${JSON.stringify(checks)}`);
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
