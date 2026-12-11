// V1.4 job 10n, measurement 3 (shape of v14/job10m/threeball.js): the 3-0 / 3-1 stream, START's engine against this job's
// (same new bundle).
//   node v14/job10n/threeball.js  -> v14/job10n/threeball.json and v14/job10n/threeball.md   (nothing else is written)
// As v14/job10m/threeball.js: the test file's own generator (lib.GEN), r = rngFrom(20261207), one stream; situations that
// are over are skipped; a situation is kept only if its own count is 3-0 or 3-1, until 2,000 at each. Each is called with
// its own generated seed and no coach choices by START and NEW (so every kept situation is a rule state).
// Shown: calls changed by count (and how many of them bases loaded), pitch mix (app kind and intent) old vs new, how often
// the new call is not a fastball, how often START's call was already the best strike pitch.
// Checks: (a) hard rules on every call of both engines (intent strike, spot null; so no chase pitch at 3-0 or 3-1);
// (b) every situation whose result differs (any field but code_version) is a rule state (engines.js ruleState);
// (c) in every rule state NEW calls the best strike pitch recomputed from the bundle (engines.js ruleBad).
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
['3-0', '3-1'].forEach((c) => { out[c] = { n: 0, call: 0, draw: 0, other: 0, out_change: 0, blt: 0, blt_call: 0, rule_bad: 0, old_best: 0,
  not_fb_old: 0, not_fb_new: 0, chase_calls: 0, hard_bad: 0, mix_old: {}, mix_new: {} }; });
let hardCalls = 0;
const bad = [], ruleBadList = [];
items.forEach((it) => {
  const ro = EN.START.E.call_v14(X.copy(it.s), EN.START.B, it.seed, X.noCoach());
  const rn = EN.NEW.E.call_v14(X.copy(it.s), EN.NEW.B, it.seed, X.noCoach());
  const o = out[it.count];
  o.n++;
  [ro, rn].forEach((x) => {
    hardCalls++;
    if (x.call.intent !== 'strike' || x.call.spot !== null) o.hard_bad++;
    if (X.CHASE[x.call.intent]) o.chase_calls++;
  });
  const c = X.compare(ro, rn);
  const blt = X.blt(it.s), rs = X.ruleState(it.s, X.noCoach());
  ['call', 'draw', 'other'].forEach((k) => { if (c[k]) o[k]++; });
  if (c.other && !rs) { o.out_change++; if (bad.length < 20) bad.push(it.index); }
  if (blt) { o.blt++; if (c.call) o.blt_call++; }
  if (rs) {
    const rb = X.ruleBad(EN.NEW, it.s, X.noCoach(), rn);
    if (rb) { o.rule_bad++; if (ruleBadList.length < 20) ruleBadList.push({ index: it.index, why: rb }); }
    const bs = X.bestStrike(EN.NEW, it.s, X.noCoach());
    if (ro.call.intent === 'strike' && ro.call.pitch === bs.best) o.old_best++;
  }
  if (!X.FAST[ro.call.kind]) o.not_fb_old++;
  if (!X.FAST[rn.call.kind]) o.not_fb_new++;
  const ko = `${ro.call.kind} ${ro.call.intent}`, kn = `${rn.call.kind} ${rn.call.intent}`;
  o.mix_old[ko] = (o.mix_old[ko] || 0) + 1;
  o.mix_new[kn] = (o.mix_new[kn] || 0) + 1;
});
const sum = (k) => out['3-0'][k] + out['3-1'][k];
const checks = { a: sum('hard_bad') === 0 && sum('chase_calls') === 0, b: sum('out_change') === 0, c: sum('rule_bad') === 0 };
const J = { run: X.runInfo(), engines: { START: EN.START.E.CODE_VERSION, NEW: EN.NEW.E.CODE_VERSION }, generator_seed: 20261207, per_count: PER,
  situations_drawn: drawn, game_over_skipped: over, kept_beyond_2000_dropped: dropped, hard_rule_calls_checked: hardCalls, checks,
  failures_b: bad, failures_c: ruleBadList, paired: out };
fs.writeFileSync(path.join(__dirname, 'threeball.json'), JSON.stringify(J, null, 1) + '\n');
const f = (n) => n.toLocaleString('en-US');
const mix = (o) => Array.from(new Set(Object.keys(o.mix_old).concat(Object.keys(o.mix_new)))).sort()
  .map((q) => `${q} ${f(o.mix_old[q] || 0)} -> ${f(o.mix_new[q] || 0)}`).join('; ');
const md = `# V1.4 job 10n: calls at 3-0 and 3-1, START's engine against job 10n's (same bundle)

Engines: START \`${J.run.START}\` (${J.engines.START}); new \`${J.run.NEW}\` (${J.engines.NEW}). Bundle own hash ${J.run.bundle_hash}, sha256 ${J.run.bundle}. Script commit ${J.run.commit}.

The test file's own generator, seed 20261207, one stream: ${f(drawn)} situations drawn, ${f(over)} skipped (game over), ${f(dropped)} dropped (beyond ${f(PER)} for their count). Each kept situation called with its own seed and no coach choices (so each is a rule state). A call changes when pitch, intent or spot differs. "BL3" = bases loaded with three balls.

| Count | Situations | Calls changed | Of them BL3 | Draws changed | Other fields changed | Changes outside a rule state | BL3 situations | START already the best strike pitch | Rule check fails | New call not a fastball (START) | Chase calls (both engines) | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
${['3-0', '3-1'].map((c) => { const o = out[c]; return `| ${c} | ${f(o.n)} | ${f(o.call)} | ${f(o.blt_call)} | ${f(o.draw)} | ${f(o.other)} | ${f(o.out_change)} | ${f(o.blt)} | ${f(o.old_best)} of ${f(o.n)} | ${f(o.rule_bad)} | ${f(o.not_fb_new)} (${f(o.not_fb_old)}) | ${f(o.chase_calls)} | ${f(o.hard_bad)} |`; }).join('\n')}

Pitch mix (app kind and intent), old -> new:
${['3-0', '3-1'].map((c) => `- ${c}: ${mix(out[c])}`).join('\n')}

Checks: (a) hard rules on ${f(hardCalls)} calls (intent strike, no spot, no chase pitch): ${checks.a ? 'ok' : 'FAIL'}; (b) every changed result is in a rule state: ${checks.b ? 'ok' : 'FAIL'}; (c) every rule-state call is the best strike pitch (recomputed from the bundle): ${checks.c ? 'ok' : 'FAIL'}.
`;
fs.writeFileSync(path.join(__dirname, 'threeball.md'), md);
console.log(md);
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
