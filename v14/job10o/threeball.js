// V1.4 job 10o, measurement 3 (shape of v14/job10n/threeball.js): the 3-0 / 3-1 stream, START's engine (job 10n's) against
// this job's (same bundle).
//   node v14/job10o/threeball.js  -> v14/job10o/threeball.json and v14/job10o/threeball.md   (nothing else is written)
// As v14/job10n/threeball.js: the test file's own generator (lib.GEN), r = rngFrom(20261207), one stream; situations that
// are over are skipped; a situation is kept only if its own count is 3-0 or 3-1, until 2,000 at each. Each is called with
// its own generated seed and no coach choices by START and NEW.
// Shown: calls changed by count (expected 0: 3-0 and 3-1 are not among the five counts), pitch mix (app kind and intent).
// Checks: (a) hard rules on every call of both engines (engines.js hardBad: intent strike, no spot, so no chase pitch) and
// no chase call in either engine's draw; (b) engines.js poolBad on every situation (outside the five counts: NEW's result
// equals START's in every field but code_version).
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('../job10e/lib.js');
const X = require('./engines.js');

const EN = X.load();
const GEN = lib.GEN;
const PER = 2000;
const r = GEN.rngFrom(20261207);
const kept = { '3-0': 0, '3-1': 0 };
const items = [];
let drawn = 0, over = 0, dropped = 0;
while (kept['3-0'] < PER || kept['3-1'] < PER) {
  const { s, seed } = GEN.randomSituation(r);
  drawn++;
  if (GEN.gameOver(s)) { over++; continue; }
  const c = lib.cnt(s);
  if (c !== '3-0' && c !== '3-1') continue;
  if (kept[c] >= PER) { dropped++; continue; }
  kept[c]++;
  items.push({ index: items.length, count: c, s, seed });
}
const out = {};
['3-0', '3-1'].forEach((c) => { out[c] = { n: 0, call: 0, draw: 0, other: 0, pool_bad: 0, chase_calls: 0, chase_in_draw: 0, hard_bad: 0, mix_old: {}, mix_new: {} }; });
let hardCalls = 0;
const bad = [];
items.forEach((it) => {
  const ro = EN.START.E.call_v14(X.copy(it.s), EN.START.B, it.seed, X.noCoach());
  const rn = EN.NEW.E.call_v14(X.copy(it.s), EN.NEW.B, it.seed, X.noCoach());
  const o = out[it.count];
  o.n++;
  [ro, rn].forEach((x) => {
    hardCalls++;
    if (X.hardBad(it.s, X.noCoach(), x)) o.hard_bad++;
    if (X.CHASE[x.call.intent]) o.chase_calls++;
    if (x.draw.close.some((c) => X.CHASE[c.intent])) o.chase_in_draw++;
  });
  const c = X.compare(ro, rn);
  ['call', 'draw', 'other'].forEach((k) => { if (c[k]) o[k]++; });
  const pb = X.poolBad(it.s, ro, rn);
  if (pb) { o.pool_bad++; if (bad.length < 20) bad.push({ index: it.index, why: pb }); }
  const ko = `${ro.call.kind} ${ro.call.intent}`, kn = `${rn.call.kind} ${rn.call.intent}`;
  o.mix_old[ko] = (o.mix_old[ko] || 0) + 1;
  o.mix_new[kn] = (o.mix_new[kn] || 0) + 1;
});
const sum = (k) => out['3-0'][k] + out['3-1'][k];
const checks = { a: sum('hard_bad') === 0 && sum('chase_calls') === 0 && sum('chase_in_draw') === 0, b: sum('pool_bad') === 0 };
const J = { run: X.runInfo(), engines: { START: EN.START.E.CODE_VERSION, NEW: EN.NEW.E.CODE_VERSION }, generator_seed: 20261207, per_count: PER,
  situations_drawn: drawn, game_over_skipped: over, kept_beyond_2000_dropped: dropped, hard_rule_calls_checked: hardCalls, checks,
  failures_b: bad, paired: out };
fs.writeFileSync(path.join(__dirname, 'threeball.json'), JSON.stringify(J, null, 1) + '\n');
const f = (n) => n.toLocaleString('en-US');
const mix = (o) => Array.from(new Set(Object.keys(o.mix_old).concat(Object.keys(o.mix_new)))).sort()
  .map((q) => `${q} ${f(o.mix_old[q] || 0)} -> ${f(o.mix_new[q] || 0)}`).join('; ');
const md = `# V1.4 job 10o: calls at 3-0 and 3-1, START's engine (job 10n's) against job 10o's (same bundle)

Engines: START \`${J.run.START}\` (${J.engines.START}); new \`${J.run.NEW}\` (${J.engines.NEW}). Bundle own hash ${J.run.bundle_hash}, sha256 ${J.run.bundle}. Script commit ${J.run.commit}.

The test file's own generator, seed 20261207, one stream: ${f(drawn)} situations drawn, ${f(over)} skipped (game over), ${f(dropped)} dropped (beyond ${f(PER)} for their count). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs.

| Count | Situations | Calls changed | Draws changed | Other fields changed | Pool check fails | Chase calls (both engines) | Draws holding a chase call (both engines) | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|
${['3-0', '3-1'].map((c) => { const o = out[c]; return `| ${c} | ${f(o.n)} | ${f(o.call)} | ${f(o.draw)} | ${f(o.other)} | ${f(o.pool_bad)} | ${f(o.chase_calls)} | ${f(o.chase_in_draw)} | ${f(o.hard_bad)} |`; }).join('\n')}

Pitch mix (app kind and intent), old -> new:
${['3-0', '3-1'].map((c) => `- ${c}: ${mix(out[c])}`).join('\n')}

Checks: (a) hard rules on ${f(hardCalls)} calls (intent strike, no spot, no chase pitch, no chase call in the draw): ${checks.a ? 'ok' : 'FAIL'}; (b) START's result exactly (every field but code_version): ${checks.b ? 'ok' : 'FAIL'}.
`;
fs.writeFileSync(path.join(__dirname, 'threeball.md'), md);
console.log(md);
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
