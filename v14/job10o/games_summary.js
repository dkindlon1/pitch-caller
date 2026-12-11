// V1.4 job 10o, measurements 2 and 4 (summary; shape of v14/job10n/games_summary.js): calls that change in whole games,
// START's engine (job 10n's) against this job's.
//   node v14/job10o/games_summary.js --parts <dir with part_000..part_167.jsonl> [--serial <dir with serial part files>]
//   -> v14/job10o/games.json and v14/job10o/games.md   (nothing else is written)
// Reads the part files of v14/job10o/games.js. Per world (P plain and R real: job 10e's games, set e10, tasks 0-107; TF:
// E3's two-fastball games, tasks 108-167, also split by set, order and world): states (calls), calls changed (pitch, intent
// or spot), draws changed, other output fields changed (anything but code_version), and by count (all 12): calls, calls
// changed, chase calls old vs new (share of all calls at that count), mixed draws old vs new and how many mixed draws became
// unmixed, states where START's close list held a chase call other than the best (left out by NEW); changes outside the five
// counts; the pool check (engines.js poolBad); hard rules on both engines' calls.
// With --serial: every part file in that folder must have the same sha256 as the parallel run's part file of the same name
// (pass rule 7).
'use strict';
const fs = require('fs');
const path = require('path');
const X = require('./engines.js');
const { N_TASKS, partName } = require('./games.js');

const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) A[argv[i].slice(2)] = argv[i + 1];
if (!A.parts) throw new Error('--parts is required');
const KEYS = ['states', 'hard_calls', 'hard_bad', 'call', 'draw', 'other', 'early', 'early_call', 'out_change', 'pool_bad', 'left',
  'chase_old', 'chase_new', 'mixed_old', 'mixed_new', 'unmixed'];
const acc = () => Object.assign(Object.fromEntries(KEYS.map((k) => [k, 0])), { rows_check: 0,
  by_count: Object.fromEntries(X.COUNTS.map((c) => [c, { n: 0, changed: 0, chase_old: 0, chase_new: 0, mixed_old: 0, mixed_new: 0, unmixed: 0, left: 0 }])),
  pool_bad_rows: [], hard_bad_rows: [] });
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
    if (r[11]) { own.early++; if (r[8]) own.early_call++; }
    if (r[10] && !r[11]) own.out_change++;
    if (r[12] !== null) own.pool_bad++;
    if (r[13]) own.left++;
    own.chase_old += r[14]; own.chase_new += r[15]; own.mixed_old += r[16]; own.mixed_new += r[17];
    if (r[16] && !r[17]) own.unmixed++;
    own.hard_bad += (r[23] !== null ? 1 : 0) + (r[24] !== null ? 1 : 0);
    [x, xs].forEach((y) => {
      if (!y) return;
      const bc = y.by_count[r[5]];
      bc.n++;
      if (r[8]) bc.changed++;
      bc.chase_old += r[14]; bc.chase_new += r[15]; bc.mixed_old += r[16]; bc.mixed_new += r[17];
      if (r[16] && !r[17]) bc.unmixed++;
      if (r[13]) bc.left++;
      if (r[12] !== null && y.pool_bad_rows.length < 20) y.pool_bad_rows.push({ task: t, row: i, why: r[12] });
      if ((r[23] !== null || r[24] !== null) && y.hard_bad_rows.length < 20) y.hard_bad_rows.push({ task: t, row: i, why: [r[23], r[24]] });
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
  every_change_at_the_five_counts: all('out_change') === 0,
  pool_is_start_minus_non_best_chase: all('pool_bad') === 0,
  hard_rules: all('hard_bad') === 0, headers_match_rows: counterBad.length === 0,
  serial_equals_parallel: serial ? serial.files > 0 && serial.differ.length === 0 : null,
};
const J = { run: header, checks, counter_mismatches: counterBad, serial, worlds: W, two_fastball_split: SUB };
fs.writeFileSync(path.join(__dirname, 'games.json'), JSON.stringify(J, null, 1) + '\n');
const f = (n) => n.toLocaleString('en-US');
const pc = (a, n) => (n ? (100 * a / n).toFixed(1) + '%' : '-');
const rowOf = (name, x) => `| ${name} | ${f(x.states)} | ${f(x.call)} | ${f(x.draw)} | ${f(x.other)} | ${f(x.out_change)} | ${f(x.early)} | ${f(x.early_call)} | ${f(x.left)} | ${f(x.chase_old)} -> ${f(x.chase_new)} | ${f(x.unmixed)} | ${f(x.pool_bad)} | ${f(x.hard_bad)} of ${f(x.hard_calls)} |`;
const countTable = (x) => `| Count | Calls | Calls changed | Chase calls old (share) | Chase calls new (share) | Mixed draws old -> new | Mixed became unmixed | START's close list held a non-best chase call |
|---|---|---|---|---|---|---|---|
${X.COUNTS.map((c) => { const b = x.by_count[c]; return `| ${c}${X.EARLY[c] ? ' *' : ''} | ${f(b.n)} | ${f(b.changed)} | ${f(b.chase_old)} (${pc(b.chase_old, b.n)}) | ${f(b.chase_new)} (${pc(b.chase_new, b.n)}) | ${f(b.mixed_old)} -> ${f(b.mixed_new)} | ${f(b.unmixed)} | ${f(b.left)} |`; }).join('\n')}
`;
const md = `# V1.4 job 10o: whole games, START's engine (job 10n's) against job 10o's (same bundle, same states and seeds)

Engines: START \`${header.START}\`; new \`${header.NEW}\`. Bundle own hash ${header.bundle_hash}, sha256 ${header.bundle}. Script commit ${header.commit}. Job 10e's games (tasks 0-17 World P plain, 18-107 World R real 2022-23 game situations) and E3's two-fastball games (tasks 108-167 of v14/job10j/games.js: pitcher 10 alone; pitching changes 10-8, 8-10, 10-2, 2-10), played by START's engine; the new engine called on every state with the same seed and no coach choices. A call changes when pitch, intent or spot differs. The five counts of Drew's ruling 3 (0-0, 1-0, 1-1, 2-0, 2-1) are marked *.

| World | Calls | Calls changed | Draws changed | Other fields changed | Changes outside the five counts | Calls at the five counts | Of them changed | START's close list held a non-best chase call | Chase calls old -> new (all counts) | Mixed draws became unmixed | Pool check fails | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
${rowOf('P (plain)', W.P)}
${rowOf('R (real)', W.R)}
${rowOf('TF (two-fastball games, all)', W.TF)}
${Object.keys(SUB).map((k) => rowOf('TF: ' + k, SUB[k])).join('\n')}

## By count, World P (plain)

${countTable(W.P)}
## By count, World R (real)

${countTable(W.R)}
## By count, two-fastball games

${countTable(W.TF)}
Checks: ${Object.entries(checks).map(([k, v]) => `${k} ${v === null ? 'not run' : v ? 'ok' : 'FAIL'}`).join('; ')}.${serial ? ` Serial run: ${serial.equal} of ${serial.files} part files equal to the parallel run's.` : ''}
`;
fs.writeFileSync(path.join(__dirname, 'games.md'), md);
console.log(md);
if (Object.values(checks).some((v) => v === false)) process.exitCode = 1;
