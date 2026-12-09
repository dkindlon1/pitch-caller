// V1.4 job 10d finish: summary of the games part files (v14/job10d_finish/games.js).
//   node v14/job10d_finish/games_summary.js [--parts <dir>] > v14/job10d_finish/games_summary.txt   (also writes games_summary.json)
// For each flip f, world and engine E: the states where E+f's pitch or intent differs from E's (share of calls). Then the
// rule of PASS_RULES.md (b): the set of such states, each with its pair (E's call, E+f's call), under OLD and under NEW.
// "only OLD" / "only NEW" = states in one set only; "both, other pair" = in both sets with a different pair of calls. For
// the states that make the sets differ, how many have OLD's call different from NEW's on that state (ruling 1's own change).
'use strict';
const fs = require('fs');
const path = require('path');
const F = require('./flips.js');
const argv = process.argv.slice(2);
const dir = argv[0] === '--parts' ? argv[1] : path.join(F.dataDir(), 'games', 'parts');
const files = fs.readdirSync(dir).filter((f) => /^part_\d{3}\.jsonl$/.test(f)).sort();
const pi = (c) => c.split('|').slice(0, 2).join('|');
const W = {};
const H = { files: files.length, replay_differ: 0, c2_differ: 0, hard_rule_calls: 0, hard_rule_bad: 0, job10i_rows: 0, states: 0 };
['P', 'R'].forEach((w) => {
  W[w] = { calls: 0, base_differ: 0, flips: {} };
  F.IDS.forEach((id) => { W[w].flips[id] = { OLD: 0, NEW: 0, OLD_spot_only: 0, NEW_spot_only: 0, both_same: 0, both_other: 0, only_OLD: 0, only_NEW: 0, differ_base_same: 0, differ_base_differs: 0 }; });
});
files.forEach((f) => {
  const lines = fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter((x) => x);
  const h = JSON.parse(lines[0]);
  ['replay_differ', 'c2_differ', 'hard_rule_calls', 'hard_rule_bad', 'job10i_rows', 'states'].forEach((k) => { H[k] += h[k]; });
  for (let i = 1; i < lines.length; i++) {
    const r = JSON.parse(lines[i]);
    const w = W[r[0]];
    const old = r[7], nw = r[8], diff = r[9];
    w.calls++;
    const baseDiffer = pi(old) !== pi(nw);
    if (baseDiffer) w.base_differ++;
    F.IDS.forEach((id) => {
      const x = w.flips[id];
      const fo = diff['OLD+' + id], fn = diff['NEW+' + id];
      const dO = fo !== undefined && pi(fo) !== pi(old), dN = fn !== undefined && pi(fn) !== pi(nw);
      if (fo !== undefined && !dO) x.OLD_spot_only++;
      if (fn !== undefined && !dN) x.NEW_spot_only++;
      if (dO) x.OLD++;
      if (dN) x.NEW++;
      let differ = false;
      if (dO && dN) { if (pi(old) === pi(nw) && pi(fo) === pi(fn)) x.both_same++; else { x.both_other++; differ = true; } }
      else if (dO) { x.only_OLD++; differ = true; }
      else if (dN) { x.only_NEW++; differ = true; }
      if (differ) { if (baseDiffer) x.differ_base_differs++; else x.differ_base_same++; }
    });
  }
});
const pc = (a, b) => (100 * a / b).toFixed(2) + '%';
const out = { header: H, worlds: W, changed: {} };
F.IDS.forEach((id) => { out.changed[id] = ['P', 'R'].some((w) => { const x = W[w].flips[id]; return x.only_OLD + x.only_NEW + x.both_other > 0; }); });
fs.writeFileSync(path.join(__dirname, 'games_summary.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`part files ${H.files}; states ${H.states} (job 10i on-path rows ${H.job10i_rows}); replay differs from job 10i ${H.replay_differ}; NEW differs from job 10i's c2 columns ${H.c2_differ}; hard rules at 2-0 / 3-0 / 3-1 on ${H.hard_rule_calls} calls of every engine: ${H.hard_rule_bad} broken`);
['P', 'R'].forEach((w) => console.log(`World ${w}: ${W[w].calls} states; OLD's call differs from NEW's (pitch or intent) on ${W[w].base_differ} (${pc(W[w].base_differ, W[w].calls)})`));
F.IDS.forEach((id) => {
  console.log(`\nflip ${id}: ${F.byId[id].flip}`);
  ['P', 'R'].forEach((w) => {
    const x = W[w].flips[id], n = W[w].calls;
    console.log(`  World ${w}: OLD+${id} changes ${x.OLD} (${pc(x.OLD, n)}), NEW+${id} changes ${x.NEW} (${pc(x.NEW, n)}); both with the same pair ${x.both_same}, both with another pair ${x.both_other}, only OLD ${x.only_OLD}, only NEW ${x.only_NEW}` +
      ` (of these ${x.only_OLD + x.only_NEW + x.both_other}: OLD's call = NEW's on ${x.differ_base_same}, differs on ${x.differ_base_differs}); spot-only changes OLD ${x.OLD_spot_only}, NEW ${x.NEW_spot_only}`);
  });
  console.log(`  changed under ruling 1 by rule (b): ${out.changed[id] ? 'yes' : 'no'}`);
});
if (H.replay_differ || H.c2_differ || H.hard_rule_bad || H.states !== H.job10i_rows || H.files !== 108) process.exitCode = 1;
