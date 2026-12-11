// V1.4 job 10r, measurements 2 and 4 (summary; copied from v14/job10p/games_summary.js): calls that change in whole games,
// START's engine (job 10q's) against this job's.
//   node v14/job10r/games_summary.js --parts <dir with part_000..part_167.jsonl> [--serial <dir with serial part files>]
//   -> v14/job10r/games.json and v14/job10r/games.md   (nothing else is written)
// Reads the part files of v14/job10r/games.js. Per world (P plain and R real: job 10e's games, set e10, tasks 0-107; TF:
// E3's two-fastball games, tasks 108-167, also split by set, order and world): states (calls), calls changed (pitch, intent
// or spot), pitch changed, draws changed, other output fields changed (anything but code_version), states Drew's ruling
// touches (exempt: one of the five counts with pitch-around in force or a coach chase spot; none here, no coach choices)
// and calls changed there, rule states (bases loaded with three balls, or 3-0 / 3-1) and calls changed there; by count
// (all 12) the same; the pitch mix at the rule states old vs new; checks: every change in an exempt state (engines.js
// outsideBad), NEW equals NOFILTER on every exempt state (engines.js exemptBad), hard rules on both engines' calls.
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
const KEYS = ['states', 'hard_calls', 'hard_bad', 'call', 'draw', 'other', 'touched', 'touched_call', 'size_bad', 'out_bad', 'rule', 'rule_call', 'pitch'];
const acc = () => Object.assign(Object.fromEntries(KEYS.map((k) => [k, 0])), { rows_check: 0,
  by_count: Object.fromEntries(X.COUNTS.map((c) => [c, { n: 0, changed: 0, pitch: 0, touched: 0, touched_changed: 0 }])),
  rule_mix_old: {}, rule_mix_new: {}, rule_not_fb_old: 0, rule_not_fb_new: 0, size_bad_rows: [], out_bad_rows: [], hard_bad_rows: [] });
const W = { P: acc(), R: acc(), TF: acc() };
const SUB = {};                                                             // TF split: '<set> <order> <world>'
let header = null;
const counterBad = [];
for (let t = 0; t < N_TASKS; t++) {
  const lines = fs.readFileSync(path.join(A.parts, partName(t)), 'utf8').split('\n').filter(Boolean);
  const head = JSON.parse(lines[0]);
  if (!header) header = head.run;
  if (JSON.stringify(head.run) !== JSON.stringify(header)) throw new Error('part ' + t + ' has a different run header');
  const x = head.set === 'e10' ? W[head.world] : W.TF;
  const subKey = `${head.set} ${head.order} ${head.world}`;
  if (head.set !== 'e10' && !SUB[subKey]) SUB[subKey] = acc();
  const xs = head.set !== 'e10' ? SUB[subKey] : null;
  const own = Object.fromEntries(KEYS.filter((k) => k !== 'hard_calls').map((k) => [k, 0]));
  for (let i = 1; i < lines.length; i++) {
    const r = JSON.parse(lines[i]);
    own.states++;
    if (r[8]) own.call++;
    if (r[9]) own.draw++;
    if (r[10]) own.other++;
    if (r[11]) { own.touched++; if (r[8]) own.touched_call++; }
    if (r[12] !== null) own.size_bad++;
    if (r[13] !== null) own.out_bad++;
    if (r[14]) { own.rule++; if (r[8]) own.rule_call++; }
    if (r[15]) own.pitch++;
    own.hard_bad += (r[21] !== null ? 1 : 0) + (r[22] !== null ? 1 : 0);
    [x, xs].forEach((y) => {
      if (!y) return;
      const bc = y.by_count[r[5]];
      bc.n++;
      if (r[8]) bc.changed++;
      if (r[15]) bc.pitch++;
      if (r[11]) { bc.touched++; if (r[8]) bc.touched_changed++; }
      if (r[14]) {
        y.rule_mix_old[r[16]] = (y.rule_mix_old[r[16]] || 0) + 1;
        y.rule_mix_new[r[17]] = (y.rule_mix_new[r[17]] || 0) + 1;
        if (!X.FAST[r[16]]) y.rule_not_fb_old++;
        if (!X.FAST[r[17]]) y.rule_not_fb_new++;
      }
      if (r[12] !== null && y.size_bad_rows.length < 20) y.size_bad_rows.push({ task: t, row: i, why: r[12] });
      if (r[13] !== null && y.out_bad_rows.length < 20) y.out_bad_rows.push({ task: t, row: i, why: r[13] });
      if ((r[21] !== null || r[22] !== null) && y.hard_bad_rows.length < 20) y.hard_bad_rows.push({ task: t, row: i, why: [r[21], r[22]] });
    });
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
  every_change_in_an_exempt_state: all('out_bad') === 0,
  new_equals_nofilter_on_exempt_states: all('size_bad') === 0,
  hard_rules: all('hard_bad') === 0, headers_match_rows: counterBad.length === 0,
  serial_equals_parallel: serial ? serial.files > 0 && serial.differ.length === 0 : null,
};
const T2 = null;
const J = { run: header, checks, counter_mismatches: counterBad, serial, worlds: W, two_fastball_split: SUB };
fs.writeFileSync(path.join(__dirname, 'games.json'), JSON.stringify(J, null, 1) + '\n');
const f = (n) => (n === undefined || n === null ? '-' : n.toLocaleString('en-US'));
const pc = (a, n) => (n ? (100 * a / n).toFixed(1) + '%' : '-');
const rowOf = (name, x) => `| ${name} | ${f(x.states)} | ${f(x.call)} (${pc(x.call, x.states)}) | ${f(x.pitch)} | ${f(x.draw)} | ${f(x.other)} | ${f(x.touched)} | ${f(x.touched_call)} | ${f(x.rule)} | ${f(x.rule_call)} | ${f(x.out_bad)} | ${f(x.size_bad)} | ${f(x.hard_bad)} of ${f(x.hard_calls)} |`;
const countTable = (x, t2) => `| Count | Calls | Calls changed | Pitch changed | Exempt states | Of them changed |${t2 ? ' T2 2x: calls / changed |' : ''}
|---|---|---|---|---|---|${t2 ? '---|' : ''}
${X.COUNTS.map((c) => { const b = x.by_count[c]; return `| ${c} | ${f(b.n)} | ${f(b.changed)} | ${f(b.pitch)} | ${f(b.touched)} | ${f(b.touched_changed)} |${t2 ? ` ${f(t2.by_count[c].n)} / ${f(t2.by_count[c].changed)} |` : ''}`; }).join('\n')}
`;
const mix = (x) => Array.from(new Set(Object.keys(x.rule_mix_old).concat(Object.keys(x.rule_mix_new)))).sort()
  .map((q) => `${q} ${f(x.rule_mix_old[q] || 0)} -> ${f(x.rule_mix_new[q] || 0)}`).join('; ');
const t2ok = T2 && !T2.error;
const md = `# V1.4 job 10r: whole games, START's engine (job 10q's) against job 10r's (same bundle, same states and seeds)

Engines: START \`${header.START}\`; new \`${header.NEW}\`; NOFILTER = START's text without job 10o's filter line. Bundle own hash ${header.bundle_hash}, sha256 ${header.bundle}. Script commit ${header.commit}. Job 10e's games (tasks 0-17 World P plain, 18-107 World R real 2022-23 game situations) and E3's two-fastball games (tasks 108-167 of v14/job10j/games.js: pitcher 10 alone; pitching changes 10-8, 8-10, 10-2, 2-10), played by START's engine; the new engine and NOFILTER called on every state with the same seed and no coach choices. A call changes when pitch, intent or spot differs. "Exempt" = one of the five counts (0-0, 1-0, 1-1, 2-0, 2-1) with pitch-around in force or a coach chase spot (none here: no coach choices). "Rule state" = bases loaded with three balls, or 3-0 / 3-1 (the best strike pitch decides there).

| World | Calls | Calls changed | Pitch changed | Draws changed | Other fields changed | Exempt states | Of them changed | Rule states | Of them changed | Changes outside exempt states | NEW differs from NOFILTER (exempt states) | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
${rowOf('P (plain)', W.P)}
${rowOf('R (real)', W.R)}
${rowOf('TF (two-fastball games, all)', W.TF)}
${Object.keys(SUB).map((k) => rowOf('TF: ' + k, SUB[k])).join('\n')}
Pitch mix at the rule states (app kind of the call), old -> new: P ${mix(W.P)}; R ${mix(W.R)}; TF ${mix(W.TF)}. New call not a fastball at the rule states (START): P ${f(W.P.rule_not_fb_new)} (${f(W.P.rule_not_fb_old)}), R ${f(W.R.rule_not_fb_new)} (${f(W.R.rule_not_fb_old)}), TF ${f(W.TF.rule_not_fb_new)} (${f(W.TF.rule_not_fb_old)}).

## By count, World P (plain)

${countTable(W.P, t2ok ? T2.P : null)}
## By count, World R (real)

${countTable(W.R, t2ok ? T2.R : null)}
## By count, two-fastball games

${countTable(W.TF, null)}
Checks: ${Object.entries(checks).map(([k, v]) => `${k} ${v === null ? 'not run' : v ? 'ok' : 'FAIL'}`).join('; ')}.${serial ? ` Serial run: ${serial.equal} of ${serial.files} part files equal to the parallel run's.` : ''}
`;
fs.writeFileSync(path.join(__dirname, 'games.md'), md);
console.log(md);
if (Object.values(checks).some((v) => v === false)) process.exitCode = 1;
