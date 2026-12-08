// V1.4 job 10g, step 7: the 3-0 / 3-1 paired run, old engine and bundle against new (piece 6).
//   node v14/job10g/threeball.js --old-engine <file> --old-bundle <file> --engine <file> --bundle <file>
//   -> v14/job10g/threeball.json and v14/job10g/threeball.md   (nothing else is written)
// As v14/job10c2/threeball.js:36-65: the test file's own generator (lib.GEN), r = rngFrom(20261207), one stream;
// situations that are over are skipped; a situation is kept only if its own count is 3-0 or 3-1, until 2,000 at each.
// Each is called with its own generated seed and no coach choices, once with the old engine and bundle and once with
// the new. Engines are loaded from their file text (lib.loadEngine(.., 'on'), v14/job10e/lib.js:47-60).
// Two checks (pass rule 9): (a) the hard rules on all 8,000 calls (intent strike, spot null); (b) where the new
// result's why.pieces.late_fastball is false, the new result equals the old once bundle_hash, code_version and
// why.pieces.late_fastball are taken out.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const lib = require('../job10e/lib.js');

const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) {
  if (!argv[i].startsWith('--') || i + 1 >= argv.length) throw new Error('usage: --old-engine F --old-bundle F --engine F --bundle F');
  A[argv[i].slice(2)] = argv[i + 1];
}
['old-engine', 'old-bundle', 'engine', 'bundle'].forEach((k) => { if (!A[k]) throw new Error('--' + k + ' is required'); });
const OLD = lib.loadEngine(A['old-engine'], A['old-bundle'], 'on');
const NEW = lib.loadEngine(A.engine, A.bundle, 'on');
const fileSha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p, 'utf8'), 'utf8').digest('hex');
const GEN = lib.GEN;
const copy = (x) => JSON.parse(JSON.stringify(x));
const PER = 2000;
const strip = (res) => { const o = copy(res); delete o.bundle_hash; delete o.code_version; if (o.why && o.why.pieces) delete o.why.pieces.late_fastball; return JSON.stringify(o); };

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
const kindOf = (s, name) => s.pitcher.arsenal.find((a) => a.name === name).kind;
const closeKey = (res) => JSON.stringify(res.draw.close.map((x) => [x.pitch, x.intent, x.weight, x.finishes, x.missed, x.starts]));
const out = {};
['3-0', '3-1'].forEach((c) => { out[c] = { n: 0, trigger: 0, call_changed: 0, pitch_changed: 0, intent_changed: 0, spot_changed: 0, same_call_close_or_group_changed: 0, groups: {} }; });
const changedList = [];
items.forEach((it) => {
  const ro = OLD.E.call_v14(copy(it.s), OLD.B, it.seed, lib.noCoach());
  const rn = NEW.E.call_v14(copy(it.s), NEW.B, it.seed, lib.noCoach());
  [['old', ro], ['new', rn]].forEach(([b, x]) => { if (x.call.intent !== 'strike' || x.call.spot !== null) viol.push(`${b} index ${it.index}: ${JSON.stringify(x.call)}`); });
  if (!rn.why.pieces.late_fastball && strip(rn) !== strip(ro)) bBad.push(it.index);
  const o = out[it.count];
  o.n++;
  if (rn.why.pieces.late_fastball) o.trigger++;
  const pc = ro.call.pitch !== rn.call.pitch, ic = ro.call.intent !== rn.call.intent, sc = ro.call.spot !== rn.call.spot;
  if (pc || ic || sc) {
    o.call_changed++; if (pc) o.pitch_changed++; if (ic) o.intent_changed++; if (sc) o.spot_changed++;
    const key = `${kindOf(it.s, ro.call.pitch)} ${ro.call.intent} -> ${kindOf(it.s, rn.call.pitch)} ${rn.call.intent}`;
    o.groups[key] = (o.groups[key] || 0) + 1;
    changedList.push({ index: it.index, count: it.count, trigger: rn.why.pieces.late_fastball, kinds: it.s.pitcher.arsenal.map((a) => a.kind).join(','),
      old: `${ro.call.pitch} (${kindOf(it.s, ro.call.pitch)}) ${ro.call.intent}`, new: `${rn.call.pitch} (${kindOf(it.s, rn.call.pitch)}) ${rn.call.intent}`,
      old_among: ro.draw.among, new_among: rn.draw.among });
  } else if (closeKey(ro) !== closeKey(rn) || ro.draw.among !== rn.draw.among) o.same_call_close_or_group_changed++;
});
const checkA = viol.length === 0, checkB = bBad.length === 0;
Object.values(out).forEach((o) => { o.groups = Object.fromEntries(Object.entries(o.groups).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))); });
const J = { old_engine: { sha256: fileSha(A['old-engine']), code_version: OLD.E.CODE_VERSION, bundle: OLD.B.hash },
  new_engine: { sha256: fileSha(A.engine), code_version: NEW.E.CODE_VERSION, bundle: NEW.B.hash }, p6_whiff: NEW.B.pieces.p6_whiff,
  generator_seed: 20261207, per_count: PER, situations_drawn: drawn, game_over_skipped: over, kept_beyond_2000_dropped: dropped,
  checks: { a: checkA, b: checkB }, hard_rule_calls_checked: 2 * items.length, hard_rule_violations: viol.length, no_trigger_but_changed: bBad,
  paired: out, changed: changedList };
fs.writeFileSync(path.join(__dirname, 'threeball.json'), JSON.stringify(J, null, 1) + '\n');
const grp = (c) => Object.entries(out[c].groups).map(([k, v]) => `| ${c} | ${k} | ${v} |`).join('\n');
const md = `# V1.4 job 10g: calls at 3-0 and 3-1, old engine and bundle against new (piece 6)

Reported, not judged. Old engine \`${J.old_engine.sha256.slice(0, 12)}…\` (${OLD.E.CODE_VERSION}) on bundle \`${OLD.B.hash.slice(0, 12)}…\`;
new engine \`${J.new_engine.sha256.slice(0, 12)}…\` (${NEW.E.CODE_VERSION}) on bundle \`${NEW.B.hash.slice(0, 12)}…\`; \`p6_whiff\` ${J.p6_whiff}.

The test file's own generator, seed 20261207, one stream: ${drawn.toLocaleString('en-US')} situations drawn, ${over.toLocaleString('en-US')} skipped (game over),
${dropped.toLocaleString('en-US')} dropped (beyond ${PER.toLocaleString('en-US')} for their count). Each kept situation called with its own seed and no coach choices.

Checks: (a) hard rules (intent strike, no spot) on ${(2 * items.length).toLocaleString('en-US')} calls: ${checkA ? 'ok' : 'FAIL'}; (b) no trigger, no change: ${checkB ? 'ok' : 'FAIL'}.

| Count | Situations | Trigger held | Call changed | Pitch changed | Intent changed | Spot changed | Same call, close list or group changed |
|---|---|---|---|---|---|---|---|
${['3-0', '3-1'].map((c) => `| ${c} | ${out[c].n} | ${out[c].trigger} | ${out[c].call_changed} | ${out[c].pitch_changed} | ${out[c].intent_changed} | ${out[c].spot_changed} | ${out[c].same_call_close_or_group_changed} |`).join('\n')}

Changed calls by old call -> new call (app kind and intent):

| Count | Old -> new | Calls |
|---|---|---|
${[grp('3-0'), grp('3-1')].filter(Boolean).join(String.fromCharCode(10))}

## Every changed call

| # | Count | Trigger | Arsenal kinds | Old call (group) | New call (group) |
|---|---|---|---|---|---|
${changedList.map((x) => `| ${x.index} | ${x.count} | ${x.trigger ? 'yes' : 'no'} | ${x.kinds} | ${x.old} (${x.old_among}) | ${x.new} (${x.new_among}) |`).join('\n')}
`;
fs.writeFileSync(path.join(__dirname, 'threeball.md'), md);
console.log(`drawn ${drawn}, game over ${over}, dropped ${dropped}; kept 3-0 ${kept['3-0']}, 3-1 ${kept['3-1']}`);
console.log(`(a) hard rules on ${2 * items.length} calls: ${checkA ? 'ok' : 'FAIL ' + viol.slice(0, 5).join('; ')}`);
console.log(`(b) no trigger, no change: ${checkB ? 'ok' : 'FAIL indexes ' + bBad.slice(0, 20).join(', ')}`);
['3-0', '3-1'].forEach((c) => {
  const o = out[c];
  console.log(`${c}: ${o.n} situations; trigger held ${o.trigger}; call changed ${o.call_changed} (pitch ${o.pitch_changed}, intent ${o.intent_changed}, spot ${o.spot_changed}); same call but close list or group changed ${o.same_call_close_or_group_changed}`);
  Object.entries(o.groups).forEach(([k, v]) => console.log(`   ${k}: ${v}`));
});
console.log('-> v14/job10g/threeball.json, v14/job10g/threeball.md');
if (!(checkA && checkB)) process.exitCode = 1;
