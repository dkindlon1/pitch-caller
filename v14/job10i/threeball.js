// V1.4 job 10i, measurement 3: the 3-0 / 3-1 paired run, START's engine against job 10i's (same bundle).
//   node v14/job10i/threeball.js --old-engine <file> --engine <file> --bundle <file>
//   -> v14/job10i/threeball.json and v14/job10i/threeball.md   (nothing else is written)
// As v14/job10g/threeball.js: the test file's own generator (lib.GEN), r = rngFrom(20261207), one stream; situations that
// are over are skipped; a situation is kept only if its own count is 3-0 or 3-1, until 2,000 at each. Each is called with
// its own generated seed and no coach choices, once with the old engine and once with the new.
// Two checks: (a) the hard rules on all 8,000 calls (intent strike, spot null); (b) where the new result is not a group-3
// call whose pool keeps a better call that starts nothing, the new result equals the old once code_version is taken out.
// Group 3 cannot apply at 3-0 or 3-1 (contract 4.2 step 4 (a): no setup starts there), so 0 changed calls are expected.
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('../job10e/lib.js');
const C = require('./common.js');

const A = C.argsOf(['old-engine', 'engine', 'bundle']);
const OLD = lib.loadEngine(A['old-engine'], A.bundle, 'on');
const NEW = lib.loadEngine(A.engine, A.bundle, 'on');
const GEN = lib.GEN;
const copy = C.copy;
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
const viol = [], bBad = [];
const out = {};
['3-0', '3-1'].forEach((c) => { out[c] = { n: 0, call_changed: 0, any_changed: 0, group3_old: 0, group3_new: 0, keeps: 0 }; });
items.forEach((it) => {
  const ro = OLD.E.call_v14(copy(it.s), OLD.B, it.seed, lib.noCoach());
  const rn = NEW.E.call_v14(copy(it.s), NEW.B, it.seed, lib.noCoach());
  [['old', ro], ['new', rn]].forEach(([b, x]) => { if (x.call.intent !== 'strike' || x.call.spot !== null) viol.push(`${b} index ${it.index}: ${JSON.stringify(x.call)}`); });
  const k = C.keeps(rn.draw, lib.poolOf(rn.draw, NEW.B, rn.why.game.decided));
  if (!k && C.strip(rn) !== C.strip(ro)) bBad.push(it.index);
  const o = out[it.count];
  o.n++;
  if (ro.draw.among === 'starts') o.group3_old++;
  if (rn.draw.among === 'starts') o.group3_new++;
  if (k) o.keeps++;
  if (ro.call.pitch !== rn.call.pitch || ro.call.intent !== rn.call.intent || ro.call.spot !== rn.call.spot) o.call_changed++;
  if (C.strip(rn) !== C.strip(ro)) o.any_changed++;
});
const checkA = viol.length === 0, checkB = bBad.length === 0;
const J = { old_engine: { sha256: C.fileSha(A['old-engine']), code_version: OLD.E.CODE_VERSION }, new_engine: { sha256: C.fileSha(A.engine), code_version: NEW.E.CODE_VERSION },
  bundle: { sha256: C.fileSha(A.bundle), hash: NEW.B.hash }, generator_seed: 20261207, per_count: PER, situations_drawn: drawn, game_over_skipped: over,
  kept_beyond_2000_dropped: dropped, checks: { a: checkA, b: checkB }, hard_rule_calls_checked: 2 * items.length, hard_rule_violations: viol.length,
  not_group3_but_changed: bBad, paired: out };
fs.writeFileSync(path.join(__dirname, 'threeball.json'), JSON.stringify(J, null, 1) + '\n');
const md = `# V1.4 job 10i: calls at 3-0 and 3-1, START's engine against job 10i's (same bundle)

Reported, not judged. ${lib.headerLine(lib.runHeader({ engine: A.engine, bundle: A.bundle }))}

Old engine \`${J.old_engine.sha256.slice(0, 12)}…\` (${OLD.E.CODE_VERSION}); new engine \`${J.new_engine.sha256.slice(0, 12)}…\` (${NEW.E.CODE_VERSION}); bundle \`${NEW.B.hash.slice(0, 12)}…\`.

The test file's own generator, seed 20261207, one stream: ${drawn.toLocaleString('en-US')} situations drawn, ${over.toLocaleString('en-US')} skipped (game over),
${dropped.toLocaleString('en-US')} dropped (beyond ${PER.toLocaleString('en-US')} for their count). Each kept situation called with its own seed and no coach choices.

Checks: (a) hard rules (intent strike, no spot) on ${(2 * items.length).toLocaleString('en-US')} calls: ${checkA ? 'ok' : 'FAIL'}; (b) only group-3 calls whose pool keeps a better call that starts nothing may change: ${checkB ? 'ok' : 'FAIL'}.

| Count | Situations | Call changed (pitch, intent or spot) | Any part of the result changed | Group 3 decided (old / new) | New pool keeps a better non-starter |
|---|---|---|---|---|---|
${['3-0', '3-1'].map((c) => `| ${c} | ${out[c].n} | ${out[c].call_changed} | ${out[c].any_changed} | ${out[c].group3_old} / ${out[c].group3_new} | ${out[c].keeps} |`).join('\n')}

Group 3 cannot apply at 3-0 or 3-1: no setup starts there (contract 4.2 step 4 (a)).
`;
fs.writeFileSync(path.join(__dirname, 'threeball.md'), md);
console.log(`drawn ${drawn}, game over ${over}, dropped ${dropped}; kept 3-0 ${kept['3-0']}, 3-1 ${kept['3-1']}`);
console.log(`(a) hard rules on ${2 * items.length} calls: ${checkA ? 'ok' : 'FAIL ' + viol.slice(0, 5).join('; ')}`);
console.log(`(b) not group 3 with a kept better call, but changed: ${checkB ? 'ok (none)' : 'FAIL indexes ' + bBad.slice(0, 20).join(', ')}`);
['3-0', '3-1'].forEach((c) => { const o = out[c]; console.log(`${c}: ${o.n} situations; call changed ${o.call_changed}; any change ${o.any_changed}; group 3 old ${o.group3_old} new ${o.group3_new}; keeps ${o.keeps}`); });
console.log('-> v14/job10i/threeball.json, v14/job10i/threeball.md');
if (!(checkA && checkB)) process.exitCode = 1;
