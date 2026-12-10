// V1.4 job 10l, measurement 3 (copied from v14/job10k/threeball.js): the 3-0 / 3-1 stream, START's engine against this job's (same bundle).
//   node v14/job10l/threeball.js  -> v14/job10l/threeball.json and v14/job10l/threeball.md   (nothing else is written)
// As v14/job10i/threeball.js and v14/job10j/threeball.js: the test file's own generator (lib.GEN), r = rngFrom(20261207), one
// stream; situations that are over are skipped; a situation is kept only if its own count is 3-0 or 3-1, until 2,000 at
// each. Each is called with its own generated seed and no coach choices by START and NEW.
// Checks: (a) hard rules on every call of both engines (intent strike, spot null; so no chase pitch at 3-0 or 3-1);
// (b) 0 calls changed (pitch, intent or spot), 0 draws changed, nothing but the label and code_version differs, and every
// changed label is the setup 4 rewording.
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
['3-0', '3-1'].forEach((c) => { out[c] = { n: 0, call: 0, draw: 0, other: 0, label: 0, label_bad: 0, chase_calls: 0, hard_bad: 0 }; });
let hardCalls = 0;
const bad = [];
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
  ['call', 'draw', 'other', 'label'].forEach((k) => { if (c[k]) o[k]++; });
  if (!c.labelOk) o.label_bad++;
  if ((c.call || c.draw || c.other || !c.labelOk) && bad.length < 20) bad.push(it.index);
});
const sum = (k) => out['3-0'][k] + out['3-1'][k];
const checks = { a: sum('hard_bad') === 0 && sum('chase_calls') === 0, b: sum('call') === 0 && sum('draw') === 0 && sum('other') === 0 && sum('label_bad') === 0 };
const J = { run: X.runInfo(), engines: { START: EN.START.E.CODE_VERSION, NEW: EN.NEW.E.CODE_VERSION }, generator_seed: 20261207, per_count: PER,
  situations_drawn: drawn, game_over_skipped: over, kept_beyond_2000_dropped: dropped, hard_rule_calls_checked: hardCalls, checks,
  failures_b: bad, paired: out };
fs.writeFileSync(path.join(__dirname, 'threeball.json'), JSON.stringify(J, null, 1) + '\n');
const md = `# V1.4 job 10l: calls at 3-0 and 3-1, START's engine against job 10l's (same bundle)

Engines: START \`${J.run.START}\` (${J.engines.START}); new \`${J.run.NEW}\` (${J.engines.NEW}). Bundle own hash ${J.run.bundle_hash}, sha256 ${J.run.bundle}. Script commit ${J.run.commit}.

The test file's own generator, seed 20261207, one stream: ${drawn.toLocaleString('en-US')} situations drawn, ${over.toLocaleString('en-US')} skipped (game over), ${dropped.toLocaleString('en-US')} dropped (beyond ${PER.toLocaleString('en-US')} for their count). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs.

| Count | Situations | Calls changed | Draws changed | Other fields changed | Labels changed | Changed labels not the rewording | Chase calls (both engines) | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|
${['3-0', '3-1'].map((c) => { const o = out[c]; return `| ${c} | ${o.n} | ${o.call} | ${o.draw} | ${o.other} | ${o.label} | ${o.label_bad} | ${o.chase_calls} | ${o.hard_bad} |`; }).join('\n')}

Checks: (a) hard rules on ${hardCalls.toLocaleString('en-US')} calls (intent strike, no spot, no chase pitch): ${checks.a ? 'ok' : 'FAIL'}; (b) 0 calls, 0 draws, 0 other fields changed, every changed label the rewording: ${checks.b ? 'ok' : 'FAIL'}.
`;
fs.writeFileSync(path.join(__dirname, 'threeball.md'), md);
console.log(md);
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
