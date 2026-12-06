// V1.4 job 7: 1,000 random 2024 rows, Python's V1.4 chances against the JavaScript engine's explain() (to 1e-12).
// Situations are built the way test 8 builds them (app/engine_v14_test.js). usage: node v14/job7/check_js.js cases.json
'use strict';
const fs = require('fs');
const path = require('path');
const APP = path.join(__dirname, '..', '..', 'app');
const E = require(path.join(APP, 'engine_v14.js'));
const B = E.load_bundle(fs.readFileSync(path.join(APP, 'engine_v14_bundle.json'), 'utf8'));
const F = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (F.bundle_hash !== B.hash) throw new Error('cases built on another bundle');

const Z6 = [0, 0, 0, 0, 0, 0];
const logEntry = (pid, hid, name, kind, result) => ({ pitcher_id: pid, hitter_id: hid, pitch: name, kind, result, source: 'engine', shaken_off: [] });
let worst = 0, bad = 0, groupMismatch = 0;
for (const c of F.cases) {
  const s = {
    count: { balls: c.count[0], strikes: c.count[1] }, outs: 0, bases: { first: false, second: false, third: false },
    inning: 1, we_are_home: true, score_diff: 0,
    hitter: { id: 'h1', hand: 'R', lineup_slot: c.lineup_slot == null ? null : Math.min(c.lineup_slot, 20),
      opp_grades: { contact: null, power: null, eye: null }, history: null,
      taps: { late_fastball: false, out_front_offspeed: false, crowds_plate: false } },
    on_deck: null,
    pitcher: { id: 'p1', hand: 'R', history: null,
      arsenal: [{ name: 'P', kind: c.app_kind, shape: null, velo: null, strike_grade: null, confidence_grade: null }] },
    game_log: [], shaken_off_now: [],
  };
  if (c.pitcher_summary) s.pitcher.history = { by_kind: { [c.kind]: c.pitcher_summary }, all: { n: 0, O: Z6, E: Z6 }, bundle_hash: B.hash };
  if (c.hitter_summary) s.hitter.history = { by_kind: {}, all: c.hitter_summary, bundle_hash: B.hash };
  for (let j = 0; j < c.today_pitches; j++) s.game_log.push(logEntry('p1', 'h-other', 'P', c.app_kind, j < c.today_strikes ? 'called' : 'ball'));
  if (c.missed_before) s.game_log.push(logEntry('p-other', 'h1', 'Q', c.app_kind, 'whiff'));
  const x = E.explain(s, B, 'P', 'strike');
  if (x.groups.lineup !== c.group) groupMismatch++;
  const d = Math.max(...x.chances_pre_intent.map((v, i) => Math.abs(v - c.expect[i])));
  worst = Math.max(worst, d);
  if (!(d <= 1e-12)) bad++;
}
const out = { rows: F.cases.length, max_abs_diff: worst, over_1e12: bad, group_mismatch: groupMismatch, ok: bad === 0 && groupMismatch === 0 };
console.log(`JS check: ${out.rows} rows, max |Python - explain()| = ${worst.toExponential(2)}, over 1e-12: ${bad}, group mismatches: ${groupMismatch}`);
console.log(JSON.stringify(out));
process.exitCode = out.ok ? 0 : 1;
