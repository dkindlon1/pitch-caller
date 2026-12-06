'use strict';
// Job 5: check 1's situation (3-2, bases loaded, 2 outs, tie, 7th, home) worked out with the job 4 bundle and the job 5 one.
//   node v14/job5/explain_c1.js <job 4 bundle path>
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const E = require(path.join(ROOT, 'app', 'engine_v14.js'));
const NEW = E.load_bundle(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8'));
const OLD = E.load_bundle(fs.readFileSync(process.argv[2], 'utf8'));
const P = (name, kind, sg, cg) => ({ name, kind, shape: null, velo: null, strike_grade: sg, confidence_grade: cg });
const lg = (name, kind, result) => ({ pitcher_id: 'p1', hitter_id: 'h-earlier', pitch: name, kind, result, source: 'engine', shaken_off: [] });
const today = (name, kind, st, bl) => { const o = []; for (let i = 0; i < st; i++) o.push(lg(name, kind, ['called', 'foul', 'whiff', 'inplay'][i % 4])); for (let i = 0; i < bl; i++) o.push(lg(name, kind, 'ball')); return o; };
const s = { count: { balls: 3, strikes: 2 }, outs: 2, bases: { first: true, second: true, third: true }, inning: 7, we_are_home: true, score_diff: 0,
  hitter: { id: 'h1', hand: 'R', lineup_slot: 5, opp_grades: { contact: null, power: null, eye: null }, history: null, taps: { late_fastball: false, out_front_offspeed: false, crowds_plate: false } },
  on_deck: { lineup_slot: 6, opp_grades: { contact: null, power: null, eye: null } },
  pitcher: { id: 'p1', hand: 'R', arsenal: [P('Fastball', 'FB', 6, 5), P('Curveball', 'CB', 5, 6), P('Changeup', 'CH', 5, 5)], history: null },
  game_log: today('Fastball', 'FB', 9, 6).concat(today('Curveball', 'CB', 3, 3), today('Changeup', 'CH', 2, 2)), shaken_off_now: [] };
const f = (a) => a.map((x) => x.toFixed(3)).join(' ');
for (const [lab, B] of [['job 4', OLD], ['job 5', NEW]]) {
  console.log(`--- ${lab} bundle ${B.hash.slice(0, 12)}`);
  for (const nm of ['Fastball', 'Curveball', 'Changeup']) for (const it of ['strike', 'chase_up', 'chase_down', 'chase_away']) {
    const x = E.explain(s, B, nm, it);
    console.log(`${nm.padEnd(9)} ${it.padEnd(10)} value ${x.value.toFixed(4)}  chances [b h c w f ip] ${f(x.chances)}`);
  }
}
