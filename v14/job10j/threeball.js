// V1.4 job 10j, measurement 3: the 3-0 / 3-1 stream, START's engine against this job's (same bundle), and job B's flips 5
// and 6 on it (for measurement 5's 3-0 / 3-1 column).
//   node v14/job10j/threeball.js  -> v14/job10j/threeball.json and v14/job10j/threeball.md   (nothing else is written)
// As v14/job10i/threeball.js: the test file's own generator (lib.GEN), r = rngFrom(20261207), one stream; situations that are
// over are skipped; a situation is kept only if its own count is 3-0 or 3-1, until 2,000 at each. Each is called with its
// own generated seed and no coach choices by every engine of v14/job10j/engines.js.
// A call changes when pitch, intent or spot differs (as job 10i and job B at 3-0 / 3-1).
// Checks: (a) hard rules (intent strike, spot null; so no chase pitch) on every call of every engine; (b) NEW equals START+5
// on every situation (whole result, code_version out); (c) every situation whose NEW result differs from START's has group-2
// members that differ; (d) lib.poolOf equals START's and NEW's own pools (pool_check) on every situation.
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
const FL = ['OLD+5', 'OLD+6', 'START+5', 'START+6', 'NEW+6'];
const out = {};
['3-0', '3-1'].forEach((c) => {
  out[c] = { n: 0, changed: 0, two_fastball: 0, changed_two_fastball: 0, group2_START: 0, group2_NEW: 0, chase_calls: 0, flips: Object.fromEntries(FL.map((f) => [f, 0])) };
});
let hardCalls = 0;
const hardBad = [], bBad = [], cBad = [], dBad = [], examples = [];
items.forEach((it) => {
  const R = {};
  X.NAMES.forEach((n) => { R[n] = EN[n].E.call_v14(X.copy(it.s), EN[n].B, it.seed, X.noCoach()); });
  X.NAMES.forEach((n) => {
    hardCalls++;
    if (R[n].call.intent !== 'strike' || R[n].call.spot !== null) hardBad.push(`${n} index ${it.index}`);
  });
  if (X.strip(R.NEW) !== X.strip(R['START+5'])) bBad.push(it.index);
  ['START', 'NEW'].forEach((n) => { if (JSON.stringify(lib.poolOf(R[n].draw, EN[n].B, R[n].why.game.decided).map((c) => c.pitch + '|' + c.intent)) !== JSON.stringify(R[n].draw.pool_check)) dBad.push(`${n} index ${it.index}`); });
  if (X.strip(R.NEW) !== X.strip(R.START) && X.flagsOf(R.NEW) === X.flagsOf(R.START)) cBad.push(it.index);
  const o = out[it.count];
  o.n++;
  const two = X.twoFast(it.s);
  if (two) o.two_fastball++;
  if (R.START.draw.among === 'missed') o.group2_START++;
  if (R.NEW.draw.among === 'missed') o.group2_NEW++;
  if (['chase_up', 'chase_down', 'chase_away'].includes(R.NEW.call.intent)) o.chase_calls++;
  if (X.ck(R.NEW.call) !== X.ck(R.START.call)) {
    o.changed++;
    if (two) o.changed_two_fastball++;
    if (examples.length < 3) examples.push({ index: it.index, count: it.count, arsenal: it.s.pitcher.arsenal.map((a) => a.name + ' ' + a.kind).join(', '), START: X.ck(R.START.call), NEW: X.ck(R.NEW.call) });
  }
  FL.forEach((f) => { if (X.ck(R[f].call) !== X.ck(R[f.split('+')[0]].call)) o.flips[f]++; });
});
const checks = { a: hardBad.length === 0, b: bBad.length === 0, c: cBad.length === 0, d: dBad.length === 0 };
const J = { run: X.runInfo(), engines: Object.fromEntries(X.NAMES.map((n) => [n, EN[n].E.CODE_VERSION])), generator_seed: 20261207, per_count: PER,
  situations_drawn: drawn, game_over_skipped: over, kept_beyond_2000_dropped: dropped, hard_rule_calls_checked: hardCalls, checks,
  failures: { a: hardBad.slice(0, 20), b: bBad.slice(0, 20), c: cBad.slice(0, 20), d: dBad.slice(0, 20) }, paired: out, examples };
fs.writeFileSync(path.join(__dirname, 'threeball.json'), JSON.stringify(J, null, 1) + '\n');
const md = `# V1.4 job 10j: calls at 3-0 and 3-1, START's engine against job 10j's (same bundle)

Reported, not judged (the checks below are pass rules). Engines: START \`${J.run.START}\` (${J.engines.START}); new \`${J.run.NEW}\` (${J.engines.NEW}); OLD \`${J.run.OLD}\` (${J.engines.OLD}). Bundle own hash ${J.run.bundle_hash}, sha256 ${J.run.bundle}. Script commit ${J.run.commit}.

The test file's own generator, seed 20261207, one stream: ${drawn.toLocaleString('en-US')} situations drawn, ${over.toLocaleString('en-US')} skipped (game over), ${dropped.toLocaleString('en-US')} dropped (beyond ${PER.toLocaleString('en-US')} for their count). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs.

Checks: (a) hard rules (intent strike, no spot) on ${hardCalls.toLocaleString('en-US')} calls of every engine: ${checks.a ? 'ok' : 'FAIL'}; (b) new = START + flip 5 on every situation: ${checks.b ? 'ok' : 'FAIL'}; (c) every changed result has different group-2 members: ${checks.c ? 'ok' : 'FAIL'}; (d) poolOf equals the engines' own pools: ${checks.d ? 'ok' : 'FAIL'}.

| Count | Situations | Calls changed (START -> new) | Situations with two fastball kinds (arsenal and log together, or two fastball pitches) | Changed among them | Group 2 decided (START / new) | Chase calls (new) |
|---|---|---|---|---|---|---|
${['3-0', '3-1'].map((c) => `| ${c} | ${out[c].n} | ${out[c].changed} | ${out[c].two_fastball} | ${out[c].changed_two_fastball} | ${out[c].group2_START} / ${out[c].group2_NEW} | ${out[c].chase_calls} |`).join('\n')}

No chase pitch is called at 3-0 or 3-1 by any engine (hard rule 1; check (a)).

Job B's flips on this stream (calls changed against the flip's own engine, pitch, intent or spot):

| Count | OLD+5 | START+5 | OLD+6 | START+6 | NEW+6 |
|---|---|---|---|---|---|
${['3-0', '3-1'].map((c) => `| ${c} | ${out[c].flips['OLD+5']} | ${out[c].flips['START+5']} | ${out[c].flips['OLD+6']} | ${out[c].flips['START+6']} | ${out[c].flips['NEW+6']} |`).join('\n')}
`;
fs.writeFileSync(path.join(__dirname, 'threeball.md'), md);
console.log(`drawn ${drawn}, game over ${over}, dropped ${dropped}; kept 3-0 ${kept['3-0']}, 3-1 ${kept['3-1']}`);
console.log(`checks ${JSON.stringify(checks)}`);
['3-0', '3-1'].forEach((c) => console.log(`${c}: ${JSON.stringify(out[c])}`));
console.log('-> v14/job10j/threeball.json, v14/job10j/threeball.md');
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
