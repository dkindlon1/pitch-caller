// V1.4 job 10o, measurement 5: a coach-choice stream at the five counts, START's engine (job 10n's) against this job's (same
// bundle). Shows reading E2 (the ruling applies whatever the coach chose).
//   node v14/job10o/coachstream.js  -> v14/job10o/coachstream.json and v14/job10o/coachstream.md   (nothing else is written)
// The test file's own generator (lib.GEN: random situations with random coach choices: pitch-around 15%, off today 15%, a
// coach spot 20%, half of them chase spots), r = rngFrom(20261212), one stream; situations that are over are skipped; a
// situation is kept only if its own count is one of the five counts (0-0, 1-0, 1-1, 2-0, 2-1), until 2,000 at each. Each is
// called with its own generated seed and its own coach choices by START and NEW. A situation where START gives an error (a
// coach chase spot at 2-0 without pitch-around) is kept and counted; NEW must give the same error.
// Shown by count: calls, errors, calls changed, chase calls old vs new, mixed draws that became unmixed, and the same for the
// calls under pitch-around in force (coach pitch_around with first base open) and under a coach chase spot.
// Checks: (a) every error is the same error on both engines; (b) engines.js poolBad on every call; (c) hard rules
// (engines.js hardBad, with the coach choices) on every call of both engines.
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('../job10e/lib.js');
const X = require('./engines.js');

const EN = X.load();
const GEN = lib.GEN;
const PER = 2000;
const FIVE = ['0-0', '1-0', '1-1', '2-0', '2-1'];
const r = GEN.rngFrom(20261212);
const kept = Object.fromEntries(FIVE.map((c) => [c, 0]));
const items = [];
let drawn = 0, over = 0, dropped = 0;
while (FIVE.some((c) => kept[c] < PER)) {
  const { s, coach, seed } = GEN.randomSituation(r);
  drawn++;
  if (GEN.gameOver(s)) { over++; continue; }
  const c = lib.cnt(s);
  if (FIVE.indexOf(c) < 0) continue;
  if (kept[c] >= PER) { dropped++; continue; }
  kept[c]++;
  items.push({ index: items.length, count: c, s, coach, seed });
}
const grp = () => ({ n: 0, changed: 0, chase_old: 0, chase_new: 0, unmixed: 0, left: 0 });
const out = Object.fromEntries(FIVE.map((c) => [c, { n: 0, errors: 0, all: grp(), pa: grp(), chase_spot: grp(), either: grp(), neither: grp() }]));
let hardCalls = 0, errBad = 0, poolBadN = 0, hardBadN = 0;
const bad = [];
items.forEach((it) => {
  let ro = null, rn = null, eo = null, en = null;
  try { ro = EN.START.E.call_v14(X.copy(it.s), EN.START.B, it.seed, X.copy(it.coach)); } catch (e) { eo = e.message; }
  try { rn = EN.NEW.E.call_v14(X.copy(it.s), EN.NEW.B, it.seed, X.copy(it.coach)); } catch (e) { en = e.message; }
  const o = out[it.count];
  o.n++;
  if (eo !== null || en !== null) {
    o.errors++;
    if (eo !== en) { errBad++; if (bad.length < 20) bad.push({ index: it.index, why: `error START ${eo}, NEW ${en}` }); }
    return;
  }
  [ro, rn].forEach((x) => { hardCalls++; const h = X.hardBad(it.s, it.coach, x); if (h) { hardBadN++; if (bad.length < 20) bad.push({ index: it.index, why: h }); } });
  const pb = X.poolBad(it.s, ro, rn);
  if (pb) { poolBadN++; if (bad.length < 20) bad.push({ index: it.index, why: pb }); }
  const c = X.compare(ro, rn);
  const pa = X.paInForce(it.s, it.coach), cs = X.chaseSpot(it.coach);
  const gs = [o.all, pa ? o.pa : null, cs ? o.chase_spot : null, (pa || cs) ? o.either : o.neither];
  gs.forEach((g) => {
    if (!g) return;
    g.n++;
    if (c.call) g.changed++;
    if (X.CHASE[ro.call.intent]) g.chase_old++;
    if (X.CHASE[rn.call.intent]) g.chase_new++;
    if (ro.why.mixed && !rn.why.mixed) g.unmixed++;
    if (X.leftOut(it.s, ro).length) g.left++;
  });
});
const checks = { a: errBad === 0, b: poolBadN === 0, c: hardBadN === 0 };
const J = { run: X.runInfo(), engines: { START: EN.START.E.CODE_VERSION, NEW: EN.NEW.E.CODE_VERSION }, generator_seed: 20261212, per_count: PER,
  situations_drawn: drawn, game_over_skipped: over, kept_beyond_2000_dropped: dropped, hard_rule_calls_checked: hardCalls, checks,
  failures: bad, by_count: out };
fs.writeFileSync(path.join(__dirname, 'coachstream.json'), JSON.stringify(J, null, 1) + '\n');
const f = (n) => n.toLocaleString('en-US');
const g = (x) => `${f(x.changed)} of ${f(x.n)}`;
const md = `# V1.4 job 10o: a coach-choice stream at the five counts, START's engine (job 10n's) against job 10o's (same bundle)

Engines: START \`${J.run.START}\` (${J.engines.START}); new \`${J.run.NEW}\` (${J.engines.NEW}). Bundle own hash ${J.run.bundle_hash}, sha256 ${J.run.bundle}. Script commit ${J.run.commit}.

The test file's own generator with its random coach choices, seed 20261212, one stream: ${f(drawn)} situations drawn, ${f(over)} skipped (game over), ${f(dropped)} dropped (beyond ${f(PER)} for their count). Each kept situation called with its own seed and its own coach choices. "Pitch-around" = pitch-around in force (first base open). A call changes when pitch, intent or spot differs.

| Count | Situations | Errors (same on both) | Calls changed | Chase calls old -> new | Mixed became unmixed | START's close list held a non-best chase call | Under pitch-around: changed of calls | Under a coach chase spot: changed of calls | Under either: changed of calls | Under neither: changed of calls |
|---|---|---|---|---|---|---|---|---|---|---|
${FIVE.map((c) => { const o = out[c]; return `| ${c} | ${f(o.n)} | ${f(o.errors)} | ${g(o.all)} | ${f(o.all.chase_old)} -> ${f(o.all.chase_new)} | ${f(o.all.unmixed)} | ${f(o.all.left)} | ${g(o.pa)} | ${g(o.chase_spot)} | ${g(o.either)} | ${g(o.neither)} |`; }).join('\n')}

Checks: (a) every error the same on both engines: ${checks.a ? 'ok' : 'FAIL'}; (b) the new pool is START's minus its chase calls other than the best legal call, nothing else changes: ${checks.b ? 'ok' : 'FAIL'}; (c) hard rules on ${f(hardCalls)} calls: ${checks.c ? 'ok' : 'FAIL'}.
`;
fs.writeFileSync(path.join(__dirname, 'coachstream.md'), md);
console.log(md);
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
