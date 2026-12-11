// Report T2 (today's sizes), prompt section 4: the summary of v14/today2/games.js.
//   node v14/today2/games_summary.js --parts <dir with part_000..part_107.jsonl> [--serial <dir with serial part files>]
//   -> v14/today2/games.json and v14/today2/games.md   (nothing else is written)
// Per world (P plain, R real): states (calls); calls changed (pitch, intent or spot) by 2x and by one-for-one, of the
// total, by count (all 12), and how many of them are at 3-0 / 3-1 or with the bases loaded and three balls ("today picks
// the pitch": the best strike pitch rule, contract 4.2a); of the changed calls, how many changed the pitch. Check 4: the
// measured variant changed 0 calls and every result equals START's in every field. Check 5 (with --serial): every part
// file in that folder has the same sha256 as the parallel run's part file of the same name.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { N_TASKS, partName } = require('./games.js');

const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) A[argv[i].slice(2)] = argv[i + 1];
if (!A.parts) throw new Error('--parts is required');
const COUNTS = ['0-0', '0-1', '0-2', '1-0', '1-1', '1-2', '2-0', '2-1', '2-2', '3-0', '3-1', '3-2'];
const Z = ['2x', 'one'];
const zc = () => ({ changed: 0, pitch: 0, picks: 0 });
const acc = () => ({ states: 0, picks_states: 0, meas_call: 0, meas_any: 0, '2x': zc(), one: zc(),
  by_count: Object.fromEntries(COUNTS.map((c) => [c, { n: 0, '2x': 0, one: 0 }])), wfr_other: { n: 0, '2x': 0, one: 0 } });
const W = { P: acc(), R: acc() };
let header = null;
const counterBad = [];
for (let t = 0; t < N_TASKS; t++) {
  const lines = fs.readFileSync(path.join(A.parts, partName(t)), 'utf8').split('\n').filter(Boolean);
  const head = JSON.parse(lines[0]);
  if (!header) header = head.run;
  if (JSON.stringify(head.run) !== JSON.stringify(header)) throw new Error('part ' + t + ' has a different run header');
  const x = W[head.world];
  const own = { states: 0, meas_call: 0, meas_any: 0, c2x: 0, cone: 0 };
  for (let i = 1; i < lines.length; i++) {
    const r = JSON.parse(lines[i]);
    const cnt = r[5], wfr = r[6] === 1, picks = cnt === '3-0' || cnt === '3-1' || wfr;
    own.states++; x.states++;
    if (picks) x.picks_states++;
    if (r[8] !== r[7]) { own.meas_call++; x.meas_call++; }
    if (!r[11]) { own.meas_any++; x.meas_any++; }
    x.by_count[cnt].n++;
    if (wfr && cnt === '3-2') x.wfr_other.n++;
    [['2x', 9, 'c2x'], ['one', 10, 'cone']].forEach(([z, col, ok]) => {
      if (r[col] === r[7]) return;
      own[ok]++;
      x[z].changed++;
      if (r[col].split('|')[0] !== r[7].split('|')[0]) x[z].pitch++;
      if (picks) x[z].picks++;
      x.by_count[cnt][z]++;
      if (wfr && cnt === '3-2') x.wfr_other[z]++;
    });
  }
  Object.keys(own).forEach((k) => { if (own[k] !== head.counters[k]) counterBad.push(`part ${t} ${k}`); });
}
const check4 = W.P.meas_call === 0 && W.R.meas_call === 0 && W.P.meas_any === 0 && W.R.meas_any === 0;
let serial = null;
if (A.serial) {
  const files = fs.readdirSync(A.serial).filter((f) => f.endsWith('.jsonl')).sort();
  const sh = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  const diff = files.filter((f) => sh(path.join(A.serial, f)) !== sh(path.join(A.parts, f)));
  serial = { files, same: files.length - diff.length, differ: diff };
}
const out = { run: header, worlds: W, check4_measured_reproduces_start: check4, counter_mismatches: counterBad, serial };
fs.writeFileSync(path.join(__dirname, 'games.json'), JSON.stringify(out, null, 1) + '\n');
const f = (n) => n.toLocaleString('en-US');
const L = ['# Report T2: calls changed in whole games (written by v14/today2/games_summary.js)', ''];
L.push('| Games | Calls | 2x changes | One-for-one changes |', '|---|---|---|---|');
['P', 'R'].forEach((w) => {
  const x = W[w];
  L.push(`| World ${w} (${w === 'P' ? 'plain' : 'real'}) | ${f(x.states)} | ${f(x['2x'].changed)} (${(100 * x['2x'].changed / x.states).toFixed(1)}%) | ${f(x.one.changed)} (${(100 * x.one.changed / x.states).toFixed(1)}%) |`);
});
L.push('');
L.push('| Games | Where | 2x | One-for-one |', '|---|---|---|---|');
['P', 'R'].forEach((w) => {
  const x = W[w];
  L.push(`| ${w} | 3-0 / 3-1 or bases loaded with 3 balls (${f(x.picks_states)} calls) | ${f(x['2x'].picks)} | ${f(x.one.picks)} |`);
  L.push(`| ${w} | pitch changed (of all changes) | ${f(x['2x'].pitch)} | ${f(x.one.pitch)} |`);
});
L.push('', '**By count** (calls changed / calls at that count)', '');
L.push('| Count | P 2x | P one | R 2x | R one |', '|---|---|---|---|---|');
COUNTS.forEach((c) => {
  const p = W.P.by_count[c], r = W.R.by_count[c];
  L.push(`| ${c} | ${f(p['2x'])} / ${f(p.n)} | ${f(p.one)} | ${f(r['2x'])} / ${f(r.n)} | ${f(r.one)} |`);
});
L.push('', `Bases loaded at 3-2: P ${f(W.P.wfr_other.n)} calls (2x ${W.P.wfr_other['2x']}, one ${W.P.wfr_other.one}); R ${f(W.R.wfr_other.n)} calls (2x ${W.R.wfr_other['2x']}, one ${W.R.wfr_other.one}).`);
L.push('', `Check 4 (measured size reproduces START, every field, every state): ${check4 ? 'holds' : 'FAILS'} (P calls changed ${W.P.meas_call}, results differing ${W.P.meas_any}; R ${W.R.meas_call}, ${W.R.meas_any}). Part counters match rows: ${counterBad.length === 0}.`);
if (serial) L.push(`Check 5 (serial equals parallel): ${serial.differ.length === 0 ? 'holds' : 'FAILS'} (${serial.same} of ${serial.files.length} part files the same: ${serial.files.join(', ')}).`);
fs.writeFileSync(path.join(__dirname, 'games.md'), L.join('\n') + '\n');
console.log(L.join('\n'));
if (!check4 || counterBad.length || (serial && serial.differ.length)) process.exitCode = 1;
