// V1.4 job 10k, measurement 2 (summary): calls and labels that change in whole games, START's engine against this job's.
//   node v14/job10k/games_summary.js --parts <dir with part_000..part_107.jsonl> [--serial <dir with serial part files>]
//   -> v14/job10k/games.json and v14/job10k/games.md   (nothing else is written)
// Reads the part files of v14/job10k/games.js. Per world (P plain, R real): states (calls), calls changed (pitch, intent or
// spot), draws changed (close list, values, weights, marks, u, group), other output fields changed (anything but the label
// and code_version), labels changed, labels changed that are not the setup 4 rewording, and how many changed labels sit
// on a third-or-later off-speed pitch in a row (test 41's measure: the two pitches before the call, this at-bat, this
// pitcher, both off-speed, and the call off-speed). Hard rules on both engines' calls. With --serial: every part file in
// that folder must have the same sha256 as the parallel run's part file of the same name (pass rule 8).
'use strict';
const fs = require('fs');
const path = require('path');
const X = require('./engines.js');
const { N_TASKS, partName } = require('./games.js');

const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) A[argv[i].slice(2)] = argv[i + 1];
if (!A.parts) throw new Error('--parts is required');
const acc = () => ({ states: 0, hard_calls: 0, hard_bad: 0, call: 0, draw: 0, other: 0, label: 0, label_bad: 0, label_third_off: 0,
  label_seen: 0, rows_check: 0, pairs: {} });
const W = { P: acc(), R: acc() };
let header = null;
const counterBad = [];
for (let t = 0; t < N_TASKS; t++) {
  const lines = fs.readFileSync(path.join(A.parts, partName(t)), 'utf8').split('\n').filter(Boolean);
  const head = JSON.parse(lines[0]);
  if (!header) header = head.run;
  if (JSON.stringify(head.run) !== JSON.stringify(header)) throw new Error('part ' + t + ' has a different run header');
  const x = W[head.world];
  const own = { states: 0, call: 0, draw: 0, other: 0, label: 0, label_bad: 0, label_third_off: 0 };
  for (let i = 1; i < lines.length; i++) {
    const r = JSON.parse(lines[i]);
    own.states++;
    if (r[8]) own.call++;
    if (r[9]) own.draw++;
    if (r[10]) own.other++;
    if (r[11]) {
      own.label++;
      const k = `${r[14]} -> ${r[15]}`;
      x.pairs[k] = (x.pairs[k] || 0) + 1;
      if (/he's seen this one/.test(r[15] || '')) x.label_seen++;
    }
    if (!r[12]) own.label_bad++;
    if (r[13]) own.label_third_off++;
  }
  Object.keys(own).forEach((k) => { if (own[k] !== head.counters[k]) counterBad.push(`part ${t} ${k}: rows ${own[k]}, header ${head.counters[k]}`); });
  ['states', 'hard_calls', 'hard_bad', 'call', 'draw', 'other', 'label', 'label_bad', 'label_third_off'].forEach((k) => { x[k] += head.counters[k]; });
  x.rows_check += own.states;
}
let serial = null;
if (A.serial) {
  const names = fs.readdirSync(A.serial).filter((f) => /^part_\d{3}\.jsonl$/.test(f)).sort();
  const res = names.map((f) => ({ f, same: X.fileSha(path.join(A.serial, f)) === X.fileSha(path.join(A.parts, f)) }));
  serial = { files: names.length, equal: res.filter((r) => r.same).length, differ: res.filter((r) => !r.same).map((r) => r.f) };
}
const all = (k) => W.P[k] + W.R[k];
const checks = {
  zero_calls_changed: all('call') === 0, zero_draws_changed: all('draw') === 0, zero_other_fields: all('other') === 0,
  every_label_is_the_rewording: all('label_bad') === 0, hard_rules: all('hard_bad') === 0, headers_match_rows: counterBad.length === 0,
  serial_equals_parallel: serial ? serial.files > 0 && serial.differ.length === 0 : null,
};
const J = { run: header, checks, counter_mismatches: counterBad, serial, worlds: W };
fs.writeFileSync(path.join(__dirname, 'games.json'), JSON.stringify(J, null, 1) + '\n');
const f = (n) => n.toLocaleString('en-US');
const rowOf = (name, x) => `| ${name} | ${f(x.states)} | ${f(x.call)} | ${f(x.draw)} | ${f(x.other)} | ${f(x.label)} (with "(he's seen this one)" ${f(x.label_seen)}) | ${f(x.label_bad)} | ${f(x.label_third_off)} | ${f(x.hard_bad)} of ${f(x.hard_calls)} |`;
const pairs = (x) => Object.entries(x.pairs).map(([k, v]) => `  - ${f(v)}: ${k}`).join('\n') || '  - none';
const md = `# V1.4 job 10k: whole games, START's engine against job 10k's (same bundle, same states and seeds)

Engines: START \`${header.START}\`; new \`${header.NEW}\`. Bundle own hash ${header.bundle_hash}, sha256 ${header.bundle}. Script commit ${header.commit}. Job 10e's games (tasks 0-17 World P plain, 18-107 World R real 2022-23 game situations), played by START's engine; the new engine called on every state with the same seed. A call changes when pitch, intent or spot differs.

| World | Calls | Calls changed | Draws changed | Other fields changed | Labels changed | Changed labels that are not the setup 4 rewording | Changed labels on a third-or-later off-speed pitch in a row | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|
${rowOf('P (plain)', W.P)}
${rowOf('R (real)', W.R)}

Changed labels, old -> new:
- World P:
${pairs(W.P)}
- World R:
${pairs(W.R)}

Checks: ${Object.entries(checks).map(([k, v]) => `${k} ${v === null ? 'not run' : v ? 'ok' : 'FAIL'}`).join('; ')}.${serial ? ` Serial run: ${serial.equal} of ${serial.files} part files equal to the parallel run's.` : ''}
`;
fs.writeFileSync(path.join(__dirname, 'games.md'), md);
console.log(md);
if (Object.values(checks).some((v) => v === false)) process.exitCode = 1;
