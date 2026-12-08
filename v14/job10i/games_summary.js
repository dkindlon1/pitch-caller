// V1.4 job 10i, measurement 2: calls that change in whole games (World P plain / World R real 2022-23 game situations).
//   node v14/job10i/games_summary.js --parts <dir with part_000..part_107.jsonl> --c2check <new engine file>
//   -> v14/job10i/games.json and v14/job10i/games.md   (nothing else is written)
// Reads the part files of v14/job10e/games.js run on START's engine with --c2check (job 10e's games, seeds and shells). Only
// the `on` path is read: each of its rows is today's call (pitch, kind, intent, group) on a state of today's games, with the
// calls of variant c2 (revision 19's group 3, lib.VARIANTS.c2) and of version (c) startlabel on the same state and seed.
'use strict';
const fs = require('fs');
const path = require('path');
const C = require('./common.js');
const { N_TASKS, partName } = require('../job10e/games.js');

const A = C.argsOf(['parts', 'c2check']);
const FAST = { FB: 1, SI: 1, FC: 1 };
const acc = () => ({ calls: 0, c2_call_differs: 0, c2_kind_differs: 0, c2_vs_sl_call_differs: 0, c2_vs_sl_kind_differs: 0, on_vs_sl_call_differs: 0,
  fb_on: 0, fb_c2: 0, fb_sl: 0, fbcu_on: 0, fbcu_c2: 0, fbcu_sl: 0, g3_on: 0, g3_c2: 0, g3_c2_keeps: 0, hard_rule_bad_c2: 0, hard_rule_bad_on: 0,
  changed_not_g3: 0, changed_by: {} });
const W = { P: acc(), R: acc() };
let c2calls = 0, c2differ = 0, parts = 0, header = null;
for (let t = 0; t < N_TASKS; t++) {
  const lines = fs.readFileSync(path.join(A.parts, partName(t)), 'utf8').split('\n').filter(Boolean);
  const head = JSON.parse(lines[0]);
  parts++;
  if (!header) header = head.run;
  if (JSON.stringify(head.run) !== JSON.stringify(header)) throw new Error('part ' + t + ' has a different run header');
  if (!head.c2check || head.c2check.engine !== A.c2check) throw new Error('part ' + t + ' was not run with --c2check ' + A.c2check);
  c2calls += head.c2check.calls; c2differ += head.c2check.differ;
  const col = Object.fromEntries(head.columns.map((k, i) => [k, i]));
  for (let i = 1; i < lines.length; i++) {
    const r = JSON.parse(lines[i]);
    if (r[col.variant] !== 'on') continue;
    const x = W[r[col.world]];
    x.calls++;
    const on = [r[col.pitch], r[col.intent]], c2 = [r[col.c2_pitch], r[col.c2_intent]], sl = [r[col.sl_pitch], r[col.sl_intent]];
    const same = (a, b) => a[0] === b[0] && a[1] === b[1];
    if (!same(on, c2)) {
      x.c2_call_differs++;
      if (r[col.c2_among] !== 'starts' || !r[col.c2_better]) x.changed_not_g3++;
      const k = `${r[col.kind]} ${r[col.intent]} -> ${r[col.c2_kind]} ${r[col.c2_intent]}`;
      x.changed_by[k] = (x.changed_by[k] || 0) + 1;
    }
    if (r[col.kind] !== r[col.c2_kind]) x.c2_kind_differs++;
    if (!same(c2, sl)) x.c2_vs_sl_call_differs++;
    if (r[col.c2_kind] !== r[col.sl_kind]) x.c2_vs_sl_kind_differs++;
    if (!same(on, sl)) x.on_vs_sl_call_differs++;
    if (FAST[r[col.kind]]) x.fb_on++;
    if (FAST[r[col.c2_kind]]) x.fb_c2++;
    if (FAST[r[col.sl_kind]]) x.fb_sl++;
    if (FAST[r[col.kind]] && r[col.intent] === 'chase_up') x.fbcu_on++;
    if (FAST[r[col.c2_kind]] && r[col.c2_intent] === 'chase_up') x.fbcu_c2++;
    if (FAST[r[col.sl_kind]] && r[col.sl_intent] === 'chase_up') x.fbcu_sl++;
    if (r[col.among] === 'starts') x.g3_on++;
    if (r[col.c2_among] === 'starts') { x.g3_c2++; if (r[col.c2_better]) x.g3_c2_keeps++; }
    const cnt = r[col.count];
    if ((cnt === '2-0' || cnt === '3-0' || cnt === '3-1') && (r[col.c2_intent] !== 'strike' || r[col.c2_spot] !== null)) x.hard_rule_bad_c2++;
    if ((cnt === '2-0' || cnt === '3-0' || cnt === '3-1') && (r[col.intent] !== 'strike' || r[col.spot] !== null)) x.hard_rule_bad_on++;
  }
}
Object.values(W).forEach((x) => { x.changed_by = Object.fromEntries(Object.entries(x.changed_by).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))); });
const pc = (n, d) => (d ? (100 * n / d).toFixed(2) + '%' : '-');
const J = { run: header, parts, c2check: { engine: A.c2check, engine_sha256: C.fileSha(A.c2check), calls: c2calls, differ: c2differ }, worlds: W };
fs.writeFileSync(path.join(__dirname, 'games.json'), JSON.stringify(J, null, 1) + '\n');
const row = (label, f) => `| ${label} | ${f(W.P)} | ${f(W.R)} |`;
const md = `# V1.4 job 10i: calls that change in whole games (plain and real 2022-23 game situations)

Reported, not judged. ${require('../job10e/lib.js').headerLine(header)}

Job 10e's games (\`v14/job10e/games.js\`: same games, seeds and shells), run on START's engine; on every pitch of the \`on\`
path (today's engine) the same state and seed were also called with variant \`c2\` (job 10i's group 3 and reason line,
applied to START's engine text) and with version (c) \`startlabel\` ("starting a setup only labels the call"). World P =
plain situations (inning 3, tie, empty bases, nine hitters three times); World R = real 2022-23 game situations.

Variant check: the new engine file \`${A.c2check}\` (sha256 ${J.c2check.engine_sha256}) called on the same ${c2calls.toLocaleString('en-US')} states and seeds gives a
result equal to \`c2\`'s (code_version taken out) in ${(c2calls - c2differ).toLocaleString('en-US')} of ${c2calls.toLocaleString('en-US')} (${c2differ} differ).

| | World P (plain) | World R (real) |
|---|---|---|
${row('Calls on the `on` path', (x) => x.calls.toLocaleString('en-US'))}
${row('Pitch or intent differs from today (job 10i against START)', (x) => `${x.c2_call_differs} (${pc(x.c2_call_differs, x.calls)})`)}
${row('Pitch kind differs from today', (x) => `${x.c2_kind_differs} (${pc(x.c2_kind_differs, x.calls)})`)}
${row('Of the changed calls, not a group-3 call whose pool keeps a better non-starter', (x) => String(x.changed_not_g3))}
${row('Pitch or intent differs between job 10i and version (c) startlabel', (x) => `${x.c2_vs_sl_call_differs} (${pc(x.c2_vs_sl_call_differs, x.calls)})`)}
${row('Pitch kind differs between job 10i and version (c)', (x) => `${x.c2_vs_sl_kind_differs} (${pc(x.c2_vs_sl_kind_differs, x.calls)})`)}
${row('(reference) pitch or intent differs between today and version (c)', (x) => `${x.on_vs_sl_call_differs} (${pc(x.on_vs_sl_call_differs, x.calls)})`)}
${row('Fastball share (FB, SI, FC): today / job 10i / version (c)', (x) => `${pc(x.fb_on, x.calls)} / ${pc(x.fb_c2, x.calls)} / ${pc(x.fb_sl, x.calls)}`)}
${row('Fastball chase-up share of calls: today / job 10i / version (c)', (x) => `${pc(x.fbcu_on, x.calls)} / ${pc(x.fbcu_c2, x.calls)} / ${pc(x.fbcu_sl, x.calls)}`)}
${row('Group 3 decides: today / job 10i', (x) => `${x.g3_on} (${pc(x.g3_on, x.calls)}) / ${x.g3_c2} (${pc(x.g3_c2, x.calls)})`)}
${row('Job 10i: group 3 decides and its pool keeps a better call that starts nothing', (x) => `${x.g3_c2_keeps} (${pc(x.g3_c2_keeps, x.calls)} of calls; ${pc(x.g3_c2_keeps, x.g3_c2)} of group-3 calls)`)}
${row('Calls breaking a hard rule (at 2-0, 3-0, 3-1: intent not strike, or a spot): today / job 10i', (x) => `${x.hard_rule_bad_on} / ${x.hard_rule_bad_c2}`)}

Changed calls by today's call -> job 10i's call (app kind and intent):

| World | Today -> job 10i | Calls |
|---|---|---|
${['P', 'R'].map((w) => Object.entries(W[w].changed_by).map(([k, v]) => `| ${w} | ${k} | ${v} |`).join('\n')).join('\n')}
`;
fs.writeFileSync(path.join(__dirname, 'games.md'), md);
console.log(`parts ${parts}; c2check ${c2calls} calls, ${c2differ} differ`);
['P', 'R'].forEach((w) => { const x = W[w]; console.log(`World ${w}: ${x.calls} calls; changed ${x.c2_call_differs} (${pc(x.c2_call_differs, x.calls)}), kind ${x.c2_kind_differs} (${pc(x.c2_kind_differs, x.calls)}); changed not group 3 with a kept better call ${x.changed_not_g3}; vs startlabel ${x.c2_vs_sl_call_differs} (${pc(x.c2_vs_sl_call_differs, x.calls)}), kind ${x.c2_vs_sl_kind_differs}; FB ${pc(x.fb_on, x.calls)} -> ${pc(x.fb_c2, x.calls)}; FB chase-up ${pc(x.fbcu_on, x.calls)} -> ${pc(x.fbcu_c2, x.calls)}; group 3 ${x.g3_on} -> ${x.g3_c2}, keeps ${x.g3_c2_keeps}; hard-rule breaks today ${x.hard_rule_bad_on}, job 10i ${x.hard_rule_bad_c2}`); });
console.log('-> v14/job10i/games.json, v14/job10i/games.md');
if (c2differ !== 0 || W.P.changed_not_g3 + W.R.changed_not_g3 !== 0 || W.P.hard_rule_bad_c2 + W.R.hard_rule_bad_c2 + W.P.hard_rule_bad_on + W.R.hard_rule_bad_on !== 0) process.exitCode = 1;
