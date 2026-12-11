// V1.4 job 10q, the bases-loaded three-ball stream (copied from v14/job10p/blstream.js; job 10m's seed): START's engine
// (job 10p's) against this job's (same bundle).
//   node v14/job10q/blstream.js  -> v14/job10q/blstream.json and v14/job10q/blstream.md   (nothing else is written)
// The test file's own generator (lib.GEN), r = rngFrom(20261210), one stream. Each drawn situation gets the bases loaded
// (first, second and third true) and the next count in turn (3-0, 3-1, 3-2, 3-0, ...); situations that are then over are
// skipped (the count moves on only when a situation is kept), until 2,000 at each count. Each is called with its own
// generated seed and no coach choices by START and NEW.
// Shown: calls changed by count, pitch mix (app kind and intent) old vs new by count, how often the new call is not a
// fastball, exact ties on the shared measure and the step that settled them. Checks: (a) hard rules on both engines' calls
// (engines.js hardBad); (b) the rule holds on every call with the shared numbers, recomputed independently (engines.js
// ruleBad); (c) every change is in a rule state (engines.js outsideBad; every state here is one).
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('../job10e/lib.js');
const X = require('./engines.js');

const EN = X.load();
const GEN = lib.GEN;
const PER = 2000;
const COUNTS = ['3-0', '3-1', '3-2'];
const r = GEN.rngFrom(20261210);
const items = [];
let drawn = 0, over = 0, k = 0;
while (items.length < 3 * PER) {
  const { s, seed } = GEN.randomSituation(r);
  drawn++;
  const c = COUNTS[k % 3];
  s.bases = { first: true, second: true, third: true };
  s.count = { balls: 3, strikes: Number(c[2]) };
  if (GEN.gameOver(s)) { over++; continue; }
  k++;
  items.push({ index: items.length, count: c, s, seed });
}
const out = {};
COUNTS.forEach((c) => { out[c] = { n: 0, touched: 0, call: 0, pitch: 0, other: 0, size_bad: 0, out_bad: 0, hard_bad: 0, not_fb_old: 0, not_fb_new: 0, ties: 0, tie_by: {}, mix_old: {}, mix_new: {} }; });
let hardCalls = 0;
const bad = [];
items.forEach((it) => {
  const ro = EN.START.E.call_v14(X.copy(it.s), EN.START.B, it.seed, X.noCoach());
  const rn = EN.NEW.E.call_v14(X.copy(it.s), EN.NEW.B, it.seed, X.noCoach());
  const o = out[it.count];
  o.n++;
  if (X.ruleState(it.s, X.noCoach())) o.touched++;
  const bs = X.bestStrike(EN.NEW, it.s, X.noCoach());
  if (bs.tie_by) { o.ties++; o.tie_by[bs.tie_by] = (o.tie_by[bs.tie_by] || 0) + 1; }
  const c = X.compare(ro, rn);
  ['call', 'pitch', 'other'].forEach((q) => { if (c[q]) o[q]++; });
  const sb = X.ruleBad(EN.NEW, it.s, X.noCoach(), rn), ob = X.outsideBad(it.s, X.noCoach(), ro, rn);
  if (sb) { o.size_bad++; if (bad.length < 20) bad.push({ index: it.index, why: sb }); }
  if (ob) { o.out_bad++; if (bad.length < 20) bad.push({ index: it.index, why: ob }); }
  [ro, rn].forEach((x) => { hardCalls++; const h = X.hardBad(it.s, X.noCoach(), x); if (h) { o.hard_bad++; if (bad.length < 20) bad.push({ index: it.index, why: h }); } });
  if (!X.FAST[ro.call.kind]) o.not_fb_old++;
  if (!X.FAST[rn.call.kind]) o.not_fb_new++;
  const ko = `${ro.call.kind} ${ro.call.intent}`, kn = `${rn.call.kind} ${rn.call.intent}`;
  o.mix_old[ko] = (o.mix_old[ko] || 0) + 1;
  o.mix_new[kn] = (o.mix_new[kn] || 0) + 1;
});
const sum = (q) => COUNTS.reduce((a, c) => a + out[c][q], 0);
const checks = { a: sum('hard_bad') === 0, b: sum('size_bad') === 0, c: sum('out_bad') === 0 };
const J = { run: X.runInfo(), engines: { START: EN.START.E.CODE_VERSION, NEW: EN.NEW.E.CODE_VERSION }, generator_seed: 20261210, per_count: PER,
  situations_drawn: drawn, game_over_skipped: over, hard_rule_calls_checked: hardCalls, checks, failures: bad, paired: out };
fs.writeFileSync(path.join(__dirname, 'blstream.json'), JSON.stringify(J, null, 1) + '\n');
const f = (n) => n.toLocaleString('en-US');
const mix = (o) => Array.from(new Set(Object.keys(o.mix_old).concat(Object.keys(o.mix_new)))).sort()
  .map((q) => `${q} ${f(o.mix_old[q] || 0)} -> ${f(o.mix_new[q] || 0)}`).join('; ');
const md = `# V1.4 job 10q: bases loaded with three balls, START's engine (job 10p's) against job 10q's (same bundle)

Engines: START \`${J.run.START}\` (${J.engines.START}); new \`${J.run.NEW}\` (${J.engines.NEW}). Bundle own hash ${J.run.bundle_hash}, sha256 ${J.run.bundle}. Script commit ${J.run.commit}.

The test file's own generator, seed 20261210, one stream: ${f(drawn)} situations drawn, each given the bases loaded and the next count in turn; ${f(over)} skipped (game over). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs. The pitch mix is by app kind (FB, SI, FC, SL, CB, CH) and intent.

| Count | Situations | Rule states | Calls changed | Pitch changed | Results changed (any field) | New call not a fastball (START) | Rule fails (shared numbers, recomputed) | Changes outside rule states | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|
${COUNTS.map((c) => { const o = out[c]; return `| ${c} | ${f(o.n)} | ${f(o.touched)} | ${f(o.call)} | ${f(o.pitch)} | ${f(o.other)} | ${f(o.not_fb_new)} (${f(o.not_fb_old)}) | ${f(o.size_bad)} | ${f(o.out_bad)} | ${f(o.hard_bad)} |`; }).join('\n')}

Pitch mix, old -> new:
${COUNTS.map((c) => `- ${c}: ${mix(out[c])}`).join('\n')}

Exact ties on the shared strike measure among the best (settled by the tie rule): ${COUNTS.map((c) => `${c} ${f(out[c].ties)}${out[c].ties ? ' (' + Object.entries(out[c].tie_by).map(([k, v]) => `${k} ${f(v)}`).join(', ') + ')' : ''}`).join('; ')}.

Checks: (a) hard rules on ${f(hardCalls)} calls (no chase pitch or chase call in the draw with the bases loaded and three balls; at 3-0 and 3-1 intent strike, no spot): ${checks.a ? 'ok' : 'FAIL'}; (b) the rule holds with the shared numbers, recomputed: ${checks.b ? 'ok' : 'FAIL'}; (c) every change in a rule state: ${checks.c ? 'ok' : 'FAIL'}.
`;
fs.writeFileSync(path.join(__dirname, 'blstream.md'), md);
console.log(md);
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
