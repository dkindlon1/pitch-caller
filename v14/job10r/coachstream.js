// V1.4 job 10r, measurement 5 (copied from v14/job10o/coachstream.js, the same stream): a coach-choice stream at the five
// counts, START's engine (job 10q's) against this job's (same bundle).
//   node v14/job10r/coachstream.js  -> v14/job10r/coachstream.json and v14/job10r/coachstream.md   (nothing else is written)
// The test file's own generator (lib.GEN: random situations with random coach choices: pitch-around 15%, off today 15%, a
// coach spot 20%, half of them chase spots), r = rngFrom(20261212), one stream; situations that are over are skipped; a
// situation is kept only if its own count is one of the five counts (0-0, 1-0, 1-1, 2-0, 2-1), until 2,000 at each. Each is
// called with its own generated seed and its own coach choices by START, NEW and NOFILTER (START's engine without job 10o's
// filter line). A situation where START gives an error (a coach chase spot at 2-0 without pitch-around) is kept and
// counted; NEW and NOFILTER must give the same error.
// Shown by count: calls, errors, calls changed, chase calls old vs new, draws that became mixed, chase calls given back to
// the draw, and the same for the calls under pitch-around in force (coach pitch_around with first base open), under a coach
// chase spot, under either (exempt), under neither; also pitch-around picked but ignored (first base occupied, reading C1)
// and pitch-around in force with a coach zone spot (reading C2).
// Checks: (a) every error is the same error on all three engines; (b) on every exempt state NEW's result equals NOFILTER's
// in every field but code_version (engines.js exemptBad); (c) every change is in an exempt state (engines.js outsideBad);
// (d) hard rules (engines.js hardBad, with the coach choices) on every call of START and NEW.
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
const grp = () => ({ n: 0, changed: 0, pitch: 0, other: 0, chase_old: 0, chase_new: 0, mixed: 0, given_back: 0, states_given_back: 0 });
const out = Object.fromEntries(FIVE.map((c) => [c, { n: 0, errors: 0, all: grp(), pa: grp(), chase_spot: grp(), either: grp(), neither: grp(),
  pa_ignored: grp(), pa_zone_spot: grp() }]));
let hardCalls = 0, errBad = 0, exemptBadN = 0, outBadN = 0, hardBadN = 0;
const bad = [];
const push = (it, why) => { if (bad.length < 20) bad.push({ index: it.index, why }); };
items.forEach((it) => {
  const ro = X.callOne(EN.START, it.s, it.seed, it.coach), rn = X.callOne(EN.NEW, it.s, it.seed, it.coach), rf = X.callOne(EN.NOFILTER, it.s, it.seed, it.coach);
  const o = out[it.count];
  o.n++;
  if (ro.error || rn.error || rf.error) {
    o.errors++;
    if (!(ro.error && ro.error === rn.error && ro.error === rf.error)) { errBad++; push(it, `error START ${ro.error}, NEW ${rn.error}, NOFILTER ${rf.error}`); }
    return;
  }
  [ro, rn].forEach((x) => { hardCalls++; const h = X.hardBad(it.s, it.coach, x); if (h) { hardBadN++; push(it, h); } });
  const ex = X.exempt(it.s, it.coach);
  if (ex) { const eb = X.exemptBad(rf, rn); if (eb) { exemptBadN++; push(it, eb); } }
  const ob = X.outsideBad(it.s, it.coach, ro, rn);
  if (ob) { outBadN++; push(it, ob); }
  const c = X.compare(ro, rn);
  const pa = X.paInForce(it.s, it.coach), cs = X.chaseSpot(it.coach);
  const ign = !!(it.coach.pitch_around && it.s.bases.first), pz = pa && !!(it.coach.spot && X.ZONE_SPOTS[it.coach.spot]);
  const back = X.addedChase(ro, rn);
  const gs = [o.all, pa ? o.pa : null, cs ? o.chase_spot : null, (pa || cs) ? o.either : o.neither, ign ? o.pa_ignored : null, pz ? o.pa_zone_spot : null];
  gs.forEach((g) => {
    if (!g) return;
    g.n++;
    if (c.call) g.changed++;
    if (c.pitch) g.pitch++;
    if (c.other) g.other++;
    if (X.CHASE[ro.call.intent]) g.chase_old++;
    if (X.CHASE[rn.call.intent]) g.chase_new++;
    if (!ro.why.mixed && rn.why.mixed) g.mixed++;
    if (back.length) { g.states_given_back++; g.given_back += back.length; }
  });
});
const checks = { a: errBad === 0, b: exemptBadN === 0, c: outBadN === 0, d: hardBadN === 0 };
const J = { run: X.runInfo(), engines: { START: EN.START.E.CODE_VERSION, NEW: EN.NEW.E.CODE_VERSION, NOFILTER: EN.NOFILTER.E.CODE_VERSION },
  generator_seed: 20261212, per_count: PER, situations_drawn: drawn, game_over_skipped: over, kept_beyond_2000_dropped: dropped,
  hard_rule_calls_checked: hardCalls, checks, failures: bad, by_count: out };
fs.writeFileSync(path.join(__dirname, 'coachstream.json'), JSON.stringify(J, null, 1) + '\n');
const f = (n) => n.toLocaleString('en-US');
const g = (x) => `${f(x.changed)} of ${f(x.n)}`;
const tot = (k, q) => FIVE.reduce((a, c) => a + out[c][k][q], 0);
const md = `# V1.4 job 10r: a coach-choice stream at the five counts, START's engine (job 10q's) against job 10r's (same bundle)

Engines: START \`${J.run.START}\` (${J.engines.START}); new \`${J.run.NEW}\` (${J.engines.NEW}); NOFILTER = START's text without job 10o's filter line. Bundle own hash ${J.run.bundle_hash}, sha256 ${J.run.bundle}. Script commit ${J.run.commit}.

The test file's own generator with its random coach choices, seed 20261212, one stream (job 10o's): ${f(drawn)} situations drawn, ${f(over)} skipped (game over), ${f(dropped)} dropped (beyond ${f(PER)} for their count). Each kept situation called with its own seed and its own coach choices. "Pitch-around" = pitch-around in force (first base open). "Exempt" = pitch-around in force or a coach chase spot. A call changes when pitch, intent or spot differs. "Given back" = chase calls in the new close list that START's close list did not hold.

| Count | Situations | Errors (same on all three) | Calls changed | Chase calls old -> new | Draws that became mixed | States with chase calls given back (calls) | Under pitch-around: changed of calls | Under a coach chase spot: changed of calls | Exempt (either): changed of calls | Neither: changed of calls | Pitch-around ignored (first occupied): changed of calls | Pitch-around + zone spot: changed of calls |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
${FIVE.map((c) => { const o = out[c]; return `| ${c} | ${f(o.n)} | ${f(o.errors)} | ${g(o.all)} | ${f(o.all.chase_old)} -> ${f(o.all.chase_new)} | ${f(o.all.mixed)} | ${f(o.all.states_given_back)} (${f(o.all.given_back)}) | ${g(o.pa)} | ${g(o.chase_spot)} | ${g(o.either)} | ${g(o.neither)} | ${g(o.pa_ignored)} | ${g(o.pa_zone_spot)} |`; }).join('\n')}
| all | ${f(FIVE.reduce((a, c) => a + out[c].n, 0))} | ${f(FIVE.reduce((a, c) => a + out[c].errors, 0))} | ${f(tot('all', 'changed'))} of ${f(tot('all', 'n'))} | ${f(tot('all', 'chase_old'))} -> ${f(tot('all', 'chase_new'))} | ${f(tot('all', 'mixed'))} | ${f(tot('all', 'states_given_back'))} (${f(tot('all', 'given_back'))}) | ${f(tot('pa', 'changed'))} of ${f(tot('pa', 'n'))} | ${f(tot('chase_spot', 'changed'))} of ${f(tot('chase_spot', 'n'))} | ${f(tot('either', 'changed'))} of ${f(tot('either', 'n'))} | ${f(tot('neither', 'changed'))} of ${f(tot('neither', 'n'))} | ${f(tot('pa_ignored', 'changed'))} of ${f(tot('pa_ignored', 'n'))} | ${f(tot('pa_zone_spot', 'changed'))} of ${f(tot('pa_zone_spot', 'n'))} |

Results changed in any field (but code_version): all ${f(tot('all', 'other'))}, exempt ${f(tot('either', 'other'))}, neither ${f(tot('neither', 'other'))}.

Checks: (a) every error the same on all three engines: ${checks.a ? 'ok' : 'FAIL'}; (b) on every exempt state the new result equals NOFILTER's (every field but code_version): ${checks.b ? 'ok' : 'FAIL'}; (c) every change in an exempt state: ${checks.c ? 'ok' : 'FAIL'}; (d) hard rules on ${f(hardCalls)} calls: ${checks.d ? 'ok' : 'FAIL'}.
`;
fs.writeFileSync(path.join(__dirname, 'coachstream.md'), md);
console.log(md);
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
