// V1.4 job 10j (round 5): summary of v14/job10j/games.js's part files (measurements 2, 4 and 5) and the serial-vs-parallel
// check (pass rule 11).
//   node v14/job10j/games_summary.js [--parts <dir>]          -> v14/job10j/games_summary.json and v14/job10j/games_summary.md
//   node v14/job10j/games_summary.js --serial <dir> --tasks 0,108,120,144 [--parts <dir>]   -> compares part files' sha256
// Sets: e10 P / e10 R (job 10e's games, measurement 2); alone P / R (pitcher 10 alone, 4 (i)); change P / R for each order
// 10-8, 8-10, 10-2, 2-10 (4 (ii)). A call "changes" when pitch or intent differs (also shown: pitch, intent or spot).
// Checks (pass rules 5-9): every task's header counters hard_bad, new_vs_start5_differ, pool_bad, brake_bad,
// changed_same_flags and result_differs_same_flags are 0; e10: 0 calls changed (pitch, intent or spot) START -> NEW; all
// 168 tasks present.
// Readings 5 and 6 (job B's columns and its definition in v14/job10d_finish/PASS_RULES.md, "How changed under ruling 1 is
// decided", rule (b), with job B's NEW replaced by START as the round 5 prompt says): for flip f, the states where E+f's
// pitch or intent differs from E's; the verdict per world (P, R) over the two-fastball games (alone and change sets)
// compares the set of (state, E's call, E+f's call) under OLD and under START. Rule (a) (read-through rows) is read from
// v14/job10j/readthrough.json.
'use strict';
const fs = require('fs');
const path = require('path');
const X = require('./engines.js');
const { N_TASKS, partName, taskInfo } = require('./games.js');

const argv = process.argv.slice(2);
const A = {};
for (let i = 0; i < argv.length; i += 2) A[argv[i].slice(2)] = argv[i + 1];
const PARTS = A.parts || path.join(X.dataDir(), 'games', 'parts');

if (A.serial) {
  const tasks = (A.tasks || '0,108,120,144').split(',').map(Number);
  let same = 0;
  tasks.forEach((t) => {
    const a = X.fileSha(path.join(PARTS, partName(t))), b = X.fileSha(path.join(A.serial, partName(t)));
    console.log(`task ${t}: parallel ${a} serial ${b} ${a === b ? 'same' : 'DIFFERENT'}`);
    if (a === b) same++;
  });
  console.log(`serial = parallel on ${same} of ${tasks.length} tasks`);
  if (same !== tasks.length) process.exitCode = 1;
  return;
}

const ZERO = ['hard_bad', 'new_vs_start5_differ', 'pool_bad', 'brake_bad', 'changed_same_flags', 'result_differs_same_flags'];
const groups = {};
const counters = {};
ZERO.concat(['hard_calls', 'states']).forEach((k) => { counters[k] = 0; });
const examples = [];
const pi = (ck) => ck.split('|').slice(0, 2).join('|');
const FLIP = ['OLD+5', 'START+5', 'OLD+6', 'START+6', 'NEW+6'];
const BASE = { 'OLD+5': 11, 'START+5': 9, 'OLD+6': 11, 'START+6': 9, 'NEW+6': 10 };   // row index of the base engine's call
// pairs for job B's rule (b): per world, per flip f in 5, 6: Map state -> pair string, under OLD and under START
const pairs = { P: {}, R: {} };
['P', 'R'].forEach((w) => ['5', '6'].forEach((f) => { pairs[w][f] = { OLD: new Map(), START: new Map() }; }));
let missing = [];
let runInfo = null;
for (let t = 0; t < N_TASKS; t++) {
  const file = path.join(PARTS, partName(t));
  if (!fs.existsSync(file)) { missing.push(t); continue; }
  const lines = fs.readFileSync(file, 'utf8').split('\n').filter((l) => l);
  const head = JSON.parse(lines[0]);
  if (!runInfo) runInfo = head.run;
  if (JSON.stringify(head.run) !== JSON.stringify(runInfo)) throw new Error('task ' + t + ': run info differs between parts');
  Object.keys(counters).forEach((k) => { counters[k] += head.counters[k]; });
  const info = taskInfo(t);
  const gname = info.set === 'change' ? `change ${info.order} ${info.world}` : `${info.set} ${info.world}`;
  const G = groups[gname] = groups[gname] || { set: info.set, world: info.world, order: info.order, tasks: 0, games: 0, states: 0,
    changed_pi: 0, changed_ck: 0, group2_START: 0, group2_NEW: 0, kinds_START: {}, kinds_NEW: {}, flips: Object.fromEntries(FLIP.map((f) => [f, 0])),
    changed_by_pitcher: {} };
  G.tasks++; G.games += head.games;
  Object.keys(head.examples).forEach((k) => { if (head.examples[k] && info.set !== 'e10') examples.push(Object.assign({ task: t, group: gname, kind: k }, head.examples[k])); });
  for (let i = 1; i < lines.length; i++) {
    const r = JSON.parse(lines[i]);
    // [set, world, unit, order, game, ab, ab_pitch, count, pitcher_id, START ck, NEW ck, OLD ck, START among, NEW among, START kind, NEW kind, flagsDiffer, diff]
    G.states++;
    const startCk = r[9], newCk = r[10], oldCk = r[11], diff = r[17];
    if (pi(startCk) !== pi(newCk)) { G.changed_pi++; G.changed_by_pitcher[r[8]] = (G.changed_by_pitcher[r[8]] || 0) + 1; }
    if (startCk !== newCk) G.changed_ck++;
    if (r[12] === 'missed') G.group2_START++;
    if (r[13] === 'missed') G.group2_NEW++;
    G.kinds_START[r[14]] = (G.kinds_START[r[14]] || 0) + 1;
    G.kinds_NEW[r[15]] = (G.kinds_NEW[r[15]] || 0) + 1;
    const base = { 9: startCk, 10: newCk, 11: oldCk };
    const flipCall = {};
    FLIP.forEach((f) => {
      flipCall[f] = diff[f] || base[BASE[f]];
      if (pi(flipCall[f]) !== pi(base[BASE[f]])) G.flips[f]++;
    });
    if (info.set !== 'e10') {
      const sk = `${t}|${r[4]}|${r[5]}|${r[6]}`;
      ['5', '6'].forEach((f) => {
        if (pi(flipCall['OLD+' + f]) !== pi(oldCk)) pairs[info.world][f].OLD.set(sk, pi(oldCk) + ' -> ' + pi(flipCall['OLD+' + f]));
        if (pi(flipCall['START+' + f]) !== pi(startCk)) pairs[info.world][f].START.set(sk, pi(startCk) + ' -> ' + pi(flipCall['START+' + f]));
      });
    }
  }
}
if (missing.length) throw new Error('missing part files: ' + missing.join(', '));
const share = (a, b) => (b ? (100 * a / b).toFixed(2) + '%' : 'n/a');
// job B's rule (b) verdicts and the split of states
const verdict = {};
['5', '6'].forEach((f) => {
  verdict[f] = {};
  ['P', 'R'].forEach((w) => {
    const o = pairs[w][f].OLD, s = pairs[w][f].START;
    let same = 0, otherPair = 0, onlyOld = 0, onlyStart = 0;
    o.forEach((v, k) => { if (!s.has(k)) onlyOld++; else if (s.get(k) === v) same++; else otherPair++; });
    s.forEach((v, k) => { if (!o.has(k)) onlyStart++; });
    verdict[f][w] = { OLD: o.size, START: s.size, same_pair: same, other_pair: otherPair, only_OLD: onlyOld, only_START: onlyStart, changed: otherPair + onlyOld + onlyStart > 0 };
  });
});
let rtFlips = null;
const rtPath = path.join(__dirname, 'readthrough.json');
if (fs.existsSync(rtPath)) rtFlips = JSON.parse(fs.readFileSync(rtPath, 'utf8')).flip_rows;
const e10Changed = Object.values(groups).filter((g) => g.set === 'e10').reduce((a, g) => a + g.changed_ck, 0);
const checks = { all_tasks: missing.length === 0, counters_zero: ZERO.every((k) => counters[k] === 0), e10_zero_changed: e10Changed === 0 };
const J = { run: runInfo, parts: PARTS, checks, counters, e10_calls_changed_ck: e10Changed, groups, readings: verdict, readthrough_flip_rows: rtFlips, examples };
fs.writeFileSync(path.join(__dirname, 'games_summary.json'), JSON.stringify(J, null, 1) + '\n');

const order = Object.keys(groups);
const kindShare = (k, g) => ['FB', 'FC', 'SI'].map((x) => `${x} ${share(k[x] || 0, g.states)}`).join(', ');
const md = `# V1.4 job 10j: whole games, START's engine against job 10j's, and job B's flips 5 and 6

Engines: OLD \`${runInfo.OLD}\`; START \`${runInfo.START}\`; NEW \`${runInfo.NEW}\`. Bundle own hash ${runInfo.bundle_hash}, sha256 ${runInfo.bundle}. Script commit ${runInfo.commit}. Games played by START's engine; every engine asked for its call on every state, same seed, no coach choices. A call changes when pitch or intent differs (column "with spot" also counts the spot).

Checks: all ${N_TASKS} tasks present: ${checks.all_tasks ? 'ok' : 'FAIL'}; header counters ${ZERO.join(', ')} all 0 over ${counters.states.toLocaleString('en-US')} states (${counters.hard_calls.toLocaleString('en-US')} calls checked for hard rules): ${checks.counters_zero ? 'ok' : 'FAIL ' + JSON.stringify(counters)}; job 10e's games 0 calls changed: ${checks.e10_zero_changed ? 'ok' : 'FAIL ' + e10Changed}.

| Set | Games | States | Calls changed START -> new (share) | With spot | Group 2 decides, START / new | Fastball kinds of START's calls | Of new's calls |
|---|---|---|---|---|---|---|---|
${order.map((n) => { const g = groups[n]; return `| ${n} | ${g.games} | ${g.states.toLocaleString('en-US')} | ${g.changed_pi} (${share(g.changed_pi, g.states)}) | ${g.changed_ck} | ${g.group2_START} (${share(g.group2_START, g.states)}) / ${g.group2_NEW} (${share(g.group2_NEW, g.states)}) | ${kindShare(g.kinds_START, g)} | ${kindShare(g.kinds_NEW, g)} |`; }).join('\n')}

Changed calls by the pitcher on the mound: ${order.filter((n) => groups[n].changed_pi).map((n) => `${n}: ${JSON.stringify(groups[n].changed_by_pitcher)}`).join('; ') || 'none'}.

## Readings 5 and 6: calls each flip changes (pitch or intent), per set

| Set | OLD+5 | START+5 | OLD+6 | START+6 | NEW+6 |
|---|---|---|---|---|---|
${order.map((n) => { const g = groups[n]; return `| ${n} | ${FLIP.map((f) => `${g.flips[f]} (${share(g.flips[f], g.states)})`).join(' | ')} |`; }).join('\n')}

Job B's rule (b) on the two-fastball games (alone and change sets), states that change with their pair of calls, OLD against START:

| Flip | World | Under OLD | Under START | Same state, same pair | Same state, other pair | Only OLD | Only START | Changed? |
|---|---|---|---|---|---|---|---|---|
${['5', '6'].map((f) => ['P', 'R'].map((w) => { const v = verdict[f][w]; return `| ${f} | ${w} | ${v.OLD} | ${v.START} | ${v.same_pair} | ${v.other_pair} | ${v.only_OLD} | ${v.only_START} | ${v.changed ? 'yes' : 'no'} |`; }).join('\n')).join('\n')}

Read-through rows (rule (a)): ${rtFlips ? FLIP.map((f) => `${f} ${rtFlips[f].join(', ') || 'none'}`).join('; ') : 'readthrough.json not found'}.

## Examples (first per task)

${examples.filter((e) => e.kind === 'NEW_other_pitcher_fastball' || e.kind === 'NEW_other_pitcher_fastball_decides').slice(0, 12).map((e) => `- ${e.group} (task ${e.task}) ${e.kind}: game ${e.game}, at-bat ${e.ab}, pitch ${e.ab_pitch}, count ${e.count}, on the mound ${e.pitcher}; close call ${e.close_call} in group 2 because of ${e.by.pitcher_id}'s ${e.by.pitch} (${e.by.kind}) ${e.by.result}; this hitter's log ${e.hitter_log.map((h) => `${h.pitcher_id} ${h.pitch} ${h.kind} ${h.result}`).join(' / ')}; new: group ${e.NEW_among}, call ${e.NEW}; new + flip 6: group ${e.NEW6_among}, call ${e.NEW6}`).join('\n') || 'none'}
`;
fs.writeFileSync(path.join(__dirname, 'games_summary.md'), md);
console.log(`checks ${JSON.stringify(checks)}; counters ${JSON.stringify(counters)}`);
order.forEach((n) => { const g = groups[n]; console.log(`${n}: games ${g.games}, states ${g.states}, changed ${g.changed_pi} (ck ${g.changed_ck}), g2 ${g.group2_START}/${g.group2_NEW}, flips ${JSON.stringify(g.flips)}`); });
console.log(`readings: ${JSON.stringify(verdict)}`);
console.log('-> v14/job10j/games_summary.json, v14/job10j/games_summary.md');
if (Object.values(checks).some((v) => !v)) process.exitCode = 1;
