'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const E = require(path.join(ROOT, 'app', 'engine_v14.js'));
const B = E.load_bundle(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8'));
const P = (name, kind, sg, cg) => ({ name, kind, shape: null, velo: null, strike_grade: sg, confidence_grade: cg });
const lg = (name, kind, result) => ({ pitcher_id: 'p1', hitter_id: 'h-earlier', pitch: name, kind, result, source: 'engine', shaken_off: [] });
const today = (name, kind, st, bl) => { const o = []; for (let i = 0; i < st; i++) o.push(lg(name, kind, ['called', 'foul', 'whiff', 'inplay'][i % 4])); for (let i = 0; i < bl; i++) o.push(lg(name, kind, 'ball')); return o; };
const s = { count: { balls: 3, strikes: 2 }, outs: 2, bases: { first: true, second: true, third: true }, inning: 7, we_are_home: true, score_diff: 0,
  hitter: { id: 'h1', hand: 'R', lineup_slot: 5, opp_grades: { contact: null, power: null, eye: null }, history: null, taps: { late_fastball: false, out_front_offspeed: false, crowds_plate: false } },
  on_deck: { lineup_slot: 6, opp_grades: { contact: null, power: null, eye: null } },
  pitcher: { id: 'p1', hand: 'R', arsenal: [P('Fastball', 'FB', 6, 5), P('Curveball', 'CB', 5, 6), P('Changeup', 'CH', 5, 5)], history: null },
  game_log: today('Fastball', 'FB', 9, 6).concat(today('Curveball', 'CB', 3, 3), today('Changeup', 'CH', 2, 2)), shaken_off_now: [] };
if (process.argv[2]) Object.assign(s, JSON.parse(process.argv[2]));
const f = (a) => a.map((x) => x.toFixed(3)).join(' ');
for (const nm of ['Fastball', 'Curveball', 'Changeup']) for (const it of ['strike', 'chase_up', 'chase_down', 'chase_away']) {
  const x = E.explain(s, B, nm, it);
  console.log(`${nm.padEnd(9)} ${it.padEnd(10)} value ${x.value.toFixed(5)}  chances [b h c w f ip] ${f(x.chances)}  pre-intent ${f(x.chances_pre_intent)}`);
}
const x = E.explain(s, B, 'Fastball', 'strike');
console.log('worth after: ball', x.after.ball.toFixed(4), 'strike', x.after.called.toFixed(4), 'foul', x.after.foul.toFixed(4), 'inplay', x.after.inplay.toFixed(4), 'now', x.win_chance_now.toFixed(4), 'L', x.run_worth.toFixed(4));
