// V1.4 job 10c part 2, step 6c: every call at 3-0 or 3-1 that changes with the base refit.
//   node v14/job10c2/threeball.js <START>
//   -> v14/job10c2/threeball.md, v14/job10c2/threeball.json   (nothing else is written)
// (a) the read-through rows at 3-0 or 3-1 (from v14/job10c2/readthrough.json, written by readthrough.js);
// (b) a paired run: the test file's own generator (lib.GEN, as v14/job10e/lib.js takes it), r = rngFrom(20261207), one
//     stream; situations that are over are skipped; a situation is kept only if its own count is 3-0 or 3-1, until 2,000
//     at each. Each is called with its own generated seed and no coach choices, once on the old bundle
//     (git show <START>:app/engine_v14_bundle.json) and once on the new (app/engine_v14_bundle.json), same engine.
// Hard rules on all 8,000 calls: intent strike, spot null. One violation stops the script (PARK).
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const ROOT = lib.ROOT;
const START = process.argv[2];
if (!START || process.argv.length !== 3) throw new Error('usage: node v14/job10c2/threeball.js <START>');
try { execFileSync('git', ['diff', '--quiet', START, '--', 'app/engine_v14.js'], { cwd: ROOT }); }
catch (e) { throw new Error('PARK: app/engine_v14.js differs from START'); }
const E = require(path.join(ROOT, 'app', 'engine_v14.js'));
const Bold = E.load_bundle(execFileSync('git', ['show', `${START}:app/engine_v14_bundle.json`], { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8'));
const Bnew = E.load_bundle(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8'));
if (!Bold.hash.startsWith('bf8e56d9')) throw new Error('the old bundle is not bf8e56d9: ' + Bold.hash);
if (Bnew.hash === Bold.hash) throw new Error('the working-tree bundle is still the old bundle');
const GEN = lib.GEN;
const copy = (x) => JSON.parse(JSON.stringify(x));
const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const PER = 2000;

// (a) read-through rows
const RT = JSON.parse(fs.readFileSync(path.join(__dirname, 'readthrough.json'), 'utf8'));
const rtRows = RT.filter((o) => o.count === '3-0' || o.count === '3-1').map((o) => ({ n: o.n, title: o.title, count: o.count,
  before: `${o.before_call}${o.before_spot ? ', spot ' + o.before_spot : ', no spot'}`, after: `${o.call}${o.spot ? ', spot ' + o.spot : ', no spot'}`,
  changed: o.call_changed, fields: o.changed }));

// (b) the paired run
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
  items.push({ index: items.length, gen_index: drawn - 1, count: c, s, seed });
}
const viol = [];
const kindOf = (s, name) => s.pitcher.arsenal.find((a) => a.name === name).kind;
const closeTxt = (res) => res.draw.close.map((x) => `${x.pitch} ${INT[x.intent]}`).join('; ');
const res = items.map((it) => {
  const ro = E.call_v14(copy(it.s), Bold, it.seed, lib.noCoach());
  const rn = E.call_v14(copy(it.s), Bnew, it.seed, lib.noCoach());
  [['old', ro], ['new', rn]].forEach(([b, x]) => {
    if (x.call.intent !== 'strike' || x.call.spot !== null) viol.push({ index: it.index, bundle: b, count: it.count, call: x.call, seed: it.seed, s: it.s });
  });
  return { it, ro, rn };
});
if (viol.length) {
  fs.writeFileSync(path.join(__dirname, 'threeball_violations.json'), JSON.stringify(viol.slice(0, 20), null, 1) + '\n');
  throw new Error(`PARK: ${viol.length} hard-rule violations at 3-0 / 3-1 (first: ${JSON.stringify(viol[0].call)} on the ${viol[0].bundle} bundle, index ${viol[0].index})`);
}
const out = { '3-0': { n: 0, pitch_changed: 0, intent_or_spot_changed: 0, same_call_close_or_group_changed: 0, groups: {} },
  '3-1': { n: 0, pitch_changed: 0, intent_or_spot_changed: 0, same_call_close_or_group_changed: 0, groups: {} } };
const changedList = [];
res.forEach(({ it, ro, rn }) => {
  const o = out[it.count];
  o.n++;
  const pc = ro.call.pitch !== rn.call.pitch;
  const isc = ro.call.intent !== rn.call.intent || ro.call.spot !== rn.call.spot;
  if (isc) o.intent_or_spot_changed++;
  if (pc || isc) {
    o.pitch_changed += pc ? 1 : 0;
    const key = `${kindOf(it.s, ro.call.pitch)} ${ro.call.intent} -> ${kindOf(it.s, rn.call.pitch)} ${rn.call.intent}`;
    o.groups[key] = (o.groups[key] || 0) + 1;
    changedList.push({ index: it.index, count: it.count, kinds: it.s.pitcher.arsenal.map((a) => a.kind).join(','),
      old: `${ro.call.pitch} (${kindOf(it.s, ro.call.pitch)}) ${ro.call.intent}`, new: `${rn.call.pitch} (${kindOf(it.s, rn.call.pitch)}) ${rn.call.intent}`,
      old_close: closeTxt(ro), new_close: closeTxt(rn), old_among: ro.draw.among, new_among: rn.draw.among });
  } else if (closeTxt(ro) !== closeTxt(rn) || ro.draw.among !== rn.draw.among) o.same_call_close_or_group_changed++;
});
Object.values(out).forEach((o) => { o.groups = Object.fromEntries(Object.entries(o.groups).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))); });
const J = { start: START, old_bundle: Bold.hash, new_bundle: Bnew.hash, generator_seed: 20261207, per_count: PER, situations_drawn: drawn,
  game_over_skipped: over, kept_beyond_2000_dropped: dropped, hard_rule_calls_checked: 2 * items.length, hard_rule_violations: 0,
  read_through_rows: rtRows, paired: out };
fs.writeFileSync(path.join(__dirname, 'threeball.json'), JSON.stringify(J, null, 1) + '\n');
const grp = (c) => Object.entries(out[c].groups).map(([k, v]) => `| ${c} | ${k} | ${v} |`).join('\n');
const md = `# Job 10c part 2: calls at 3-0 and 3-1 that change with the base refit

Engine \`app/engine_v14.js\` (unchanged since \`${START.slice(0, 8)}\`). Old bundle \`${Bold.hash.slice(0, 12)}…\`, new bundle \`${Bnew.hash.slice(0, 12)}…\`.

## (a) Read-through rows at 3-0 or 3-1

${rtRows.map((x) => `- Row ${x.n} (${x.count}, "${x.title}"): before ${x.before}; after ${x.after}: ${x.changed ? 'changed' : 'did not change'}${!x.changed && x.fields.length ? ` (same call; changed: ${x.fields.join(', ')})` : ''}.`).join('\n')}

## (b) Paired run: ${PER.toLocaleString('en-US')} situations at 3-0 and ${PER.toLocaleString('en-US')} at 3-1

The test file's own generator, seed 20261207, one stream: ${drawn.toLocaleString('en-US')} situations drawn, ${over.toLocaleString('en-US')} skipped (game over),
${dropped.toLocaleString('en-US')} dropped (beyond ${PER.toLocaleString('en-US')} for their count). Each kept situation called with its own seed and no coach choices,
on both bundles. Hard rules (intent strike, no spot): ${(2 * items.length).toLocaleString('en-US')} of ${(2 * items.length).toLocaleString('en-US')} calls hold.

| Count | Calls | Pitch changed | Intent or spot changed | Same call, close list or group changed |
|---|---|---|---|---|
| 3-0 | ${out['3-0'].n} | ${out['3-0'].pitch_changed} | ${out['3-0'].intent_or_spot_changed} | ${out['3-0'].same_call_close_or_group_changed} |
| 3-1 | ${out['3-1'].n} | ${out['3-1'].pitch_changed} | ${out['3-1'].intent_or_spot_changed} | ${out['3-1'].same_call_close_or_group_changed} |

Changes grouped by old call -> new call (app kind of the pitch and intent):

| Count | Old -> new | Calls |
|---|---|---|
${grp('3-0')}
${grp('3-1')}

## Every changed situation

| # | Count | Arsenal kinds | Old call | New call | Old close list (group) | New close list (group) |
|---|---|---|---|---|---|---|
${changedList.map((x) => `| ${x.index} | ${x.count} | ${x.kinds} | ${x.old} | ${x.new} | ${x.old_close} (${x.old_among}) | ${x.new_close} (${x.new_among}) |`).join('\n')}
`;
fs.writeFileSync(path.join(__dirname, 'threeball.md'), md);
console.log(`drawn ${drawn}, game over ${over}, dropped ${dropped}; kept 3-0 ${kept['3-0']}, 3-1 ${kept['3-1']}`);
console.log(`hard rules: ${2 * items.length} calls checked, 0 violations`);
['3-0', '3-1'].forEach((c) => {
  console.log(`${c}: ${out[c].pitch_changed} of ${out[c].n} change pitch; intent/spot changed ${out[c].intent_or_spot_changed}; same call but close list or group changed ${out[c].same_call_close_or_group_changed}`);
  Object.entries(out[c].groups).forEach(([k, v]) => console.log(`   ${k}: ${v}`));
});
console.log('read-through rows at 3-0 / 3-1:');
rtRows.forEach((x) => console.log(`   row ${x.n} ${x.count}: ${x.before} -> ${x.after}: ${x.changed ? 'changed' : 'did not change'}`));
console.log('-> v14/job10c2/threeball.md, v14/job10c2/threeball.json');
