// V1.4 job 10n, measurements 2 and 4 (summary; shape of v14/job10m/games_summary.js): calls that change in whole games,
// START's engine against this job's.
//   node v14/job10n/games_summary.js --parts <dir with part_000..part_167.jsonl> [--serial <dir with serial part files>]
//   -> v14/job10n/games.json and v14/job10n/games.md   (nothing else is written)
// Reads the part files of v14/job10n/games.js. Per world (P plain and R real: job 10e's games, set e10, tasks 0-107; TF:
// E3's two-fastball games, tasks 108-167, also split by set, order and world): states (calls), calls changed (pitch, intent
// or spot), draws changed, other output fields changed (anything but code_version); rule states (bases loaded with three
// balls, or 3-0 / 3-1; no coach choices here), how many change, by count (3-0 / 3-1 / 3-2) and of them bases loaded, the
// pitch mix there old vs new, how often the new call is not a fastball and how often START's call was already the best
// strike pitch; changes outside a rule state; the rule check on NEW (engines.js ruleBad); hard rules on both engines' calls.
// With --serial: every part file in that folder must have the same sha256 as the parallel run's part file of the same name
// (pass rule 8).
'use strict';
const fs = require('fs');
const path = require('path');
const X = require('./engines.js');
const { N_TASKS, partName } = require('./games.js');

const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) A[argv[i].slice(2)] = argv[i + 1];
if (!A.parts) throw new Error('--parts is required');
const KEYS = ['states', 'hard_calls', 'hard_bad', 'call', 'draw', 'other', 'rs', 'rs_call', 'rs_other', 'blt', 'blt_call', 'out_change',
  'rule_bad', 'old_best', 'not_fb_old', 'not_fb_new'];
const C3 = ['3-0', '3-1', '3-2'];
const acc = () => Object.assign(Object.fromEntries(KEYS.map((k) => [k, 0])), { rows_check: 0,
  by_count: Object.fromEntries(C3.map((c) => [c, { n: 0, changed: 0, bl_n: 0, bl_changed: 0, not_fb_new: 0, not_fb_old: 0 }])),
  mix_old: {}, mix_new: {}, rule_bad_rows: [] });
const W = { P: acc(), R: acc(), TF: acc() };
const SUB = {};                                                             // TF split: '<set> <order> <world>'
let header = null;
const counterBad = [];
const pitchOf = (ck) => ck.split('|')[0] + ' ' + ck.split('|')[1];
for (let t = 0; t < N_TASKS; t++) {
  const lines = fs.readFileSync(path.join(A.parts, partName(t)), 'utf8').split('\n').filter(Boolean);
  const head = JSON.parse(lines[0]);
  if (!header) header = head.run;
  if (JSON.stringify(head.run) !== JSON.stringify(header)) throw new Error('part ' + t + ' has a different run header');
  const x = head.set === 'e10' ? W[head.world] : W.TF;
  const subKey = `${head.set} ${head.order} ${head.world}`;
  if (head.set !== 'e10' && !SUB[subKey]) SUB[subKey] = acc();
  const xs = head.set !== 'e10' ? SUB[subKey] : null;
  const own = Object.fromEntries(KEYS.filter((k) => k !== 'hard_calls' && k !== 'hard_bad').map((k) => [k, 0]));
  for (let i = 1; i < lines.length; i++) {
    const r = JSON.parse(lines[i]);
    own.states++;
    if (r[8]) own.call++;
    if (r[9]) own.draw++;
    if (r[10]) own.other++;
    if (r[10] && !r[11]) own.out_change++;
    if (r[12]) { own.blt++; if (r[8]) own.blt_call++; }
    if (r[11]) {
      own.rs++;
      if (r[8]) own.rs_call++;
      if (r[10]) own.rs_other++;
      if (r[13] !== null) own.rule_bad++;
      own.old_best += r[14];
      if (!X.FAST[r[15]]) own.not_fb_old++;
      if (!X.FAST[r[16]]) own.not_fb_new++;
      [x, xs].forEach((y) => {
        if (!y) return;
        const bc = y.by_count[r[5]];
        bc.n++;
        if (r[8]) bc.changed++;
        if (r[12]) { bc.bl_n++; if (r[8]) bc.bl_changed++; }
        if (!X.FAST[r[16]]) bc.not_fb_new++;
        if (!X.FAST[r[15]]) bc.not_fb_old++;
        const po = `${r[5]} ${pitchOf(r[6])}`, pn = `${r[5]} ${pitchOf(r[7])}`;
        y.mix_old[po] = (y.mix_old[po] || 0) + 1;
        y.mix_new[pn] = (y.mix_new[pn] || 0) + 1;
        if (r[13] !== null && y.rule_bad_rows.length < 20) y.rule_bad_rows.push({ task: t, row: i, why: r[13] });
      });
    }
  }
  Object.keys(own).forEach((k) => { if (own[k] !== head.counters[k]) counterBad.push(`part ${t} ${k}: rows ${own[k]}, header ${head.counters[k]}`); });
  KEYS.forEach((k) => { x[k] += head.counters[k]; if (xs) xs[k] += head.counters[k]; });
  x.rows_check += own.states;
  if (xs) xs.rows_check += own.states;
}
let serial = null;
if (A.serial) {
  const names = fs.readdirSync(A.serial).filter((f) => /^part_\d{3}\.jsonl$/.test(f)).sort();
  const res = names.map((f) => ({ f, same: X.fileSha(path.join(A.serial, f)) === X.fileSha(path.join(A.parts, f)) }));
  serial = { files: names.length, equal: res.filter((r) => r.same).length, differ: res.filter((r) => !r.same).map((r) => r.f) };
}
const all = (k) => W.P[k] + W.R[k] + W.TF[k];
const checks = {
  every_change_in_a_rule_state: all('out_change') === 0,
  rule_holds_in_every_rule_state: all('rule_bad') === 0,
  hard_rules: all('hard_bad') === 0, headers_match_rows: counterBad.length === 0,
  serial_equals_parallel: serial ? serial.files > 0 && serial.differ.length === 0 : null,
};
const J = { run: header, checks, counter_mismatches: counterBad, serial, worlds: W, two_fastball_split: SUB };
fs.writeFileSync(path.join(__dirname, 'games.json'), JSON.stringify(J, null, 1) + '\n');
const f = (n) => n.toLocaleString('en-US');
const rowOf = (name, x) => `| ${name} | ${f(x.states)} | ${f(x.call)} | ${f(x.draw)} | ${f(x.other)} | ${f(x.out_change)} | ${f(x.rs)} | ${f(x.rs_call)} | ${C3.map((c) => `${f(x.by_count[c].changed)} of ${f(x.by_count[c].n)}`).join(' / ')} | ${C3.map((c) => `${f(x.by_count[c].bl_changed)} of ${f(x.by_count[c].bl_n)}`).join(' / ')} | ${f(x.not_fb_new)} (${f(x.not_fb_old)}) | ${f(x.old_best)} of ${f(x.rs)} | ${f(x.rule_bad)} | ${f(x.hard_bad)} of ${f(x.hard_calls)} |`;
const mixList = (x) => {
  const keys = Array.from(new Set(Object.keys(x.mix_old).concat(Object.keys(x.mix_new)))).sort();
  return keys.length ? keys.map((k) => `  - ${k}: old ${f(x.mix_old[k] || 0)}, new ${f(x.mix_new[k] || 0)}`).join('\n') : '  - no rule states';
};
const md = `# V1.4 job 10n: whole games, START's engine against job 10n's (same bundle, same states and seeds)

Engines: START \`${header.START}\`; new \`${header.NEW}\`. Bundle own hash ${header.bundle_hash}, sha256 ${header.bundle}. Script commit ${header.commit}. Job 10e's games (tasks 0-17 World P plain, 18-107 World R real 2022-23 game situations) and E3's two-fastball games (tasks 108-167 of v14/job10j/games.js: pitcher 10 alone; pitching changes 10-8, 8-10, 10-2, 2-10), played by START's engine; the new engine called on every state with the same seed. A call changes when pitch, intent or spot differs. "Rule state" = 3-0 or 3-1 (no coach choices, so pitch-around is never in force), or bases loaded with three balls (BL3, which adds 3-2).

| World | Calls | Calls changed | Draws changed | Other fields changed | Changes outside a rule state | Rule states | Rule-state calls changed | Changed by count (3-0 / 3-1 / 3-2) | Of them bases loaded (3-0 / 3-1 / 3-2) | New call not a fastball (START) | START already the best strike pitch | Rule check fails | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
${rowOf('P (plain)', W.P)}
${rowOf('R (real)', W.R)}
${rowOf('TF (two-fastball games, all)', W.TF)}
${Object.keys(SUB).map((k) => rowOf('TF: ' + k, SUB[k])).join('\n')}

Pitch mix in rule states (count, pitch, intent), old -> new:
- World P:
${mixList(W.P)}
- World R:
${mixList(W.R)}
- Two-fastball games:
${mixList(W.TF)}

Checks: ${Object.entries(checks).map(([k, v]) => `${k} ${v === null ? 'not run' : v ? 'ok' : 'FAIL'}`).join('; ')}.${serial ? ` Serial run: ${serial.equal} of ${serial.files} part files equal to the parallel run's.` : ''}
`;
fs.writeFileSync(path.join(__dirname, 'games.md'), md);
console.log(md);
if (Object.values(checks).some((v) => v === false)) process.exitCode = 1;
