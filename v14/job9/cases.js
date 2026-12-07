// V1.4 job 9: the job 6 read-through situations (copied unchanged from v14/job6/readthrough.js) plus 10 new ones whose
// game logs set up setups 1, 2, 3, 4, 7 and 9 and both doors. Used by v14/job9/tilt.js and v14/job9/readthrough.js.
'use strict';
const SEED = 20261205;
const P = (name, kind, sg, cg) => ({ name, kind, shape: null, velo: null, strike_grade: sg, confidence_grade: cg });
const ARS3 = () => [P('Fastball', 'FB', 6, 5), P('Curveball', 'CB', 5, 6), P('Changeup', 'CH', 5, 5)];
const ARS_SL = () => [P('Fastball', 'FB', 6, 5), P('Slider', 'SL', 5, 6), P('Changeup', 'CH', 5, 5)];
const log = (name, kind, result, extra) => Object.assign({ pitcher_id: 'p1', hitter_id: 'h-earlier', pitch: name, kind, result, source: 'engine', shaken_off: [] }, extra || {});
const today = (name, kind, strikes, balls) => {
  const out = [];
  for (let i = 0; i < strikes; i++) out.push(log(name, kind, ['called', 'foul', 'whiff', 'inplay'][i % 4]));
  for (let i = 0; i < balls; i++) out.push(log(name, kind, 'ball'));
  return out;
};
function S(o) {
  const s = {
    count: { balls: 0, strikes: 0 }, outs: 0, bases: { first: false, second: false, third: false }, inning: 3, we_are_home: true, score_diff: 0,
    hitter: { id: 'h1', hand: 'R', lineup_slot: 5, opp_grades: { contact: null, power: null, eye: null }, history: null,
      taps: { late_fastball: false, out_front_offspeed: false, crowds_plate: false } },
    on_deck: { lineup_slot: 6, opp_grades: { contact: null, power: null, eye: null } },
    pitcher: { id: 'p1', hand: 'R', arsenal: ARS3(), history: null },
    game_log: today('Fastball', 'FB', 9, 6).concat(today('Curveball', 'CB', 3, 3), today('Changeup', 'CH', 2, 2)),
    shaken_off_now: [],
  };
  for (const k of Object.keys(o)) {
    if (k === 'hitter') Object.assign(s.hitter, o.hitter);
    else s[k] = o[k];
  }
  return s;
}
const bases = (f, s2, t) => ({ first: f, second: s2, third: t });
const C = (o) => Object.assign({ pitch_around: false, off_today: [], spot: null }, o || {});

const cases = [
  ['First pitch to a new hitter', '0-0, nobody on, nobody out, 1st inning, tie, leadoff hitter (no grades), our home game. Nothing thrown yet today.',
    S({ inning: 1, hitter: { lineup_slot: 1 }, on_deck: { lineup_slot: 2, opp_grades: {} }, game_log: [] }), C()],
  ['0-2, two strikes', '0-2, nobody on, 1 out, 3rd inning, tie, 5-hole hitter.', S({ count: { balls: 0, strikes: 2 }, outs: 1 }), C()],
  ['1-2, two strikes, runner on first', '1-2, runner on first, 1 out, 4th, up 1.', S({ count: { balls: 1, strikes: 2 }, outs: 1, bases: bases(true, false, false), inning: 4, score_diff: 1 }), C()],
  ['3-0, fastball landing', '3-0, nobody on, 0 outs, 4th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6; changeup 1 of 4.',
    S({ count: { balls: 3, strikes: 0 }, inning: 4, game_log: today('Fastball', 'FB', 10, 2).concat(today('Curveball', 'CB', 2, 4), today('Changeup', 'CH', 1, 3)) }), C()],
  ['3-0, breaking ball landing better today', '3-0, nobody on, 0 outs, 4th, tie. Fastball 3 of 10 for strikes today; slider 8 of 9; changeup 2 of 4.',
    S({ count: { balls: 3, strikes: 0 }, inning: 4, pitcher: { id: 'p1', hand: 'R', arsenal: ARS_SL(), history: null },
      game_log: today('Fastball', 'FB', 3, 7).concat(today('Slider', 'SL', 8, 1), today('Changeup', 'CH', 2, 2)) }), C()],
  ['3-1, fastball landing', '3-1, runner on first, 1 out, 5th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6.',
    S({ count: { balls: 3, strikes: 1 }, outs: 1, bases: bases(true, false, false), inning: 5, game_log: today('Fastball', 'FB', 10, 2).concat(today('Curveball', 'CB', 2, 4), today('Changeup', 'CH', 1, 3)) }), C()],
  ['3-1, breaking ball landing better today', '3-1, runner on first, 1 out, 5th, tie. Fastball 3 of 10 today; slider 8 of 9.',
    S({ count: { balls: 3, strikes: 1 }, outs: 1, bases: bases(true, false, false), inning: 5, pitcher: { id: 'p1', hand: 'R', arsenal: ARS_SL(), history: null },
      game_log: today('Fastball', 'FB', 3, 7).concat(today('Slider', 'SL', 8, 1), today('Changeup', 'CH', 2, 2)) }), C()],
  ['2-2 late', '2-2, runner on second, 2 outs, 7th, tie, our home game (we pitch the top).', S({ count: { balls: 2, strikes: 2 }, outs: 2, bases: bases(false, true, false), inning: 7 }), C()],
  ['3-2 late', '3-2, runners on first and second, 2 outs, 7th, up 1, away game (we pitch the bottom).',
    S({ count: { balls: 3, strikes: 2 }, outs: 2, bases: bases(true, true, false), inning: 7, we_are_home: false, score_diff: 1 }), C()],
  ['Runner on third, 1 out', '1-1, runner on third, 1 out, 5th, tie.', S({ count: { balls: 1, strikes: 1 }, outs: 1, bases: bases(false, false, true), inning: 5 }), C()],
  ['Runner on third, nobody out', '0-0, runner on third, 0 outs, 6th, down 1.', S({ count: { balls: 0, strikes: 0 }, bases: bases(false, false, true), inning: 6, score_diff: -1 }), C()],
  ['Bases loaded', '2-1, bases loaded, 1 out, 6th, down 1.', S({ count: { balls: 2, strikes: 1 }, outs: 1, bases: bases(true, true, true), inning: 6, score_diff: -1 }), C()],
  ['Bases loaded, full count, late', '3-2, bases loaded, 2 outs, 7th, tie, our home game.', S({ count: { balls: 3, strikes: 2 }, outs: 2, bases: bases(true, true, true), inning: 7 }), C()],
  ['A pitch shaken off', '1-1, nobody on, 1 out, 4th, tie. He just shook off the fastball.', S({ count: { balls: 1, strikes: 1 }, outs: 1, inning: 4, shaken_off_now: ['Fastball'] }), C()],
  ['Hitter who missed a slider earlier', '0-1, nobody on, 0 outs, 5th, tie. This hitter swung through a slider in his first at-bat.',
    S({ count: { balls: 0, strikes: 1 }, inning: 5, pitcher: { id: 'p1', hand: 'R', arsenal: ARS_SL(), history: null },
      game_log: today('Fastball', 'FB', 9, 6).concat(today('Slider', 'SL', 3, 3), [log('Slider', 'SL', 'whiff', { hitter_id: 'h1' })]) }), C()],
  ['Pitch-around on', '1-0, runner on second, 1 out, 6th, tie, 3-hole hitter. Coach pressed pitch-around (first base open).',
    S({ count: { balls: 1, strikes: 0 }, outs: 1, bases: bases(false, true, false), inning: 6, hitter: { lineup_slot: 3 } }), C({ pitch_around: true })],
  ['A two-pitch pitcher', '1-1, nobody on, 0 outs, 2nd, tie. Fastball and changeup only.',
    S({ count: { balls: 1, strikes: 1 }, inning: 2, pitcher: { id: 'p1', hand: 'R', arsenal: [P('Fastball', 'FB', 6, 5), P('Changeup', 'CH', 5, 5)], history: null },
      game_log: today('Fastball', 'FB', 6, 4).concat(today('Changeup', 'CH', 2, 1)) }), C()],
  ['Every grade blank', '0-0, nobody on, 0 outs, 1st, tie. Fastball, curveball, changeup with no grades entered; first batter of the game.',
    S({ inning: 1, hitter: { lineup_slot: 1 }, pitcher: { id: 'p1', hand: 'R', arsenal: [P('Fastball', 'FB', null, null), P('Curveball', 'CB', null, null), P('Changeup', 'CH', null, null)], history: null }, game_log: [] }), C()],
  ['3-1, tie game in the 7th', '3-1, runner on second, 1 out, 7th, tie, our home game.', S({ count: { balls: 3, strikes: 1 }, outs: 1, bases: bases(false, true, false), inning: 7 }), C()],
  ['The same 3-1, up 8 in the 2nd', '3-1, runner on second, 1 out, 2nd, up 8, our home game.', S({ count: { balls: 3, strikes: 1 }, outs: 1, bases: bases(false, true, false), inning: 2, score_diff: 8 }), C()],
  ['Power-5 hitter, first base open, 9-hole on deck', '2-1, runner on second, 2 outs, 6th, tie. 8-hole hitter graded power 5; the 9-hole hitter is on deck.',
    S({ count: { balls: 2, strikes: 1 }, outs: 2, bases: bases(false, true, false), inning: 6, hitter: { lineup_slot: 8, opp_grades: { contact: null, power: 5, eye: null } }, on_deck: { lineup_slot: 9, opp_grades: {} } }), C()],
  ['Contact-5 leadoff hitter at 1-2', '1-2, nobody on, 0 outs, 3rd, tie. Leadoff hitter graded contact 5.',
    S({ count: { balls: 1, strikes: 2 }, hitter: { lineup_slot: 1, opp_grades: { contact: 5, power: null, eye: null } }, on_deck: { lineup_slot: 2, opp_grades: {} } }), C()],
  ['Up 11 in the 7th (blowout)', '1-1, runner on first, 1 out, 7th, up 11, our home game.', S({ count: { balls: 1, strikes: 1 }, outs: 1, bases: bases(true, false, false), inning: 7, score_diff: 11 }), C()],
  ['Up 12 in the 7th (decided game)', '1-1, runner on first, 1 out, 7th, up 12, our home game.', S({ count: { balls: 1, strikes: 1 }, outs: 1, bases: bases(true, false, false), inning: 7, score_diff: 12 }), C()],
  ['2-0, nobody on', '2-0, nobody on, 1 out, 3rd, tie.', S({ count: { balls: 2, strikes: 0 }, outs: 1 }), C()],
  ['Coach picks the spot (down and away)', '0-0, nobody on, 0 outs, 4th, tie. Coach picked down-and-away; the engine picks the pitch.', S({ inning: 4 }), C({ spot: 'down_away' })],
  ['Curveball off today', '1-1, nobody on, 1 out, 4th, tie. Coach marked the curveball "off today".', S({ count: { balls: 1, strikes: 1 }, outs: 1, inning: 4 }), C({ off_today: ['Curveball'] })],
  ['Strong slider, wild fastball (grades)', '0-2, nobody on, 1 out, 2nd, tie. Fastball strike grade 3; slider confidence grade 9. Nothing thrown yet.',
    S({ count: { balls: 0, strikes: 2 }, outs: 1, inning: 2, pitcher: { id: 'p1', hand: 'R', arsenal: [P('Fastball', 'FB', 3, 5), P('Slider', 'SL', 6, 9), P('Changeup', 'CH', 5, 5)], history: null }, game_log: [] }), C()],
  ['Switch hitter at 1-1', '1-1, nobody on, 0 outs, 3rd, tie. Switch hitter (bats left against our right-hander).', S({ count: { balls: 1, strikes: 1 }, hitter: { hand: 'S' } }), C()],
  ['Coach tap: late on the fastball', '1-1, runner on first, 1 out, 4th, tie. Coach tapped "late on the fastball".',
    S({ count: { balls: 1, strikes: 1 }, outs: 1, bases: bases(true, false, false), inning: 4, hitter: { taps: { late_fastball: true, out_front_offspeed: false, crowds_plate: false } } }), C()],
  // job 6: test 20 (1) and (2), with test 20's set-up (3-hole hitter up, 4-hole on deck)
  ['Walk spot: tie, runner on third, bottom 7th', '3-0, runner on third, 0 outs, bottom of the 7th, tie, away game (we pitch the bottom). 3-hole hitter up, 4-hole on deck.',
    S({ count: { balls: 3, strikes: 0 }, bases: bases(false, false, true), inning: 7, we_are_home: false, score_diff: 0, hitter: { lineup_slot: 3 }, on_deck: { lineup_slot: 4, opp_grades: {} } }), C()],
  ['Walk spot: up 1, second and third, bottom 7th', '3-0, runners on second and third, 0 outs, bottom of the 7th, up 1, away game. 3-hole hitter up, 4-hole on deck.',
    S({ count: { balls: 3, strikes: 0 }, bases: bases(false, true, true), inning: 7, we_are_home: false, score_diff: 1, hitter: { lineup_slot: 3 }, on_deck: { lineup_slot: 4, opp_grades: {} } }), C()],
];

const N_JOB6 = cases.length;
// ---- job 9: 10 new situations (this hitter's at-bat at the end of the log, with aims; the replay reaches the count)
const T = (name, kind, shape, sg, cg) => ({ name, kind, shape, velo: null, strike_grade: sg, confidence_grade: cg });
const ab = (name, kind, result, aim) => log(name, kind, result, { hitter_id: 'h1', aim });
const earlier = () => today('Fastball', 'FB', 9, 6).concat(today('Curveball', 'CB', 3, 3), today('Changeup', 'CH', 2, 2));
const UP = { intent: 'strike', spot: 'up' }, IN = { intent: 'strike', spot: 'in' }, ZONE = { intent: 'strike', spot: null };
cases.push(
  ['Setup 1: fastball up, then off-speed', '0-1, nobody on, 0 outs, 3rd, tie. Pitch 1 of this at-bat: fastball aimed up, called strike.',
    S({ count: { balls: 0, strikes: 1 }, game_log: earlier().concat([ab('Fastball', 'FB', 'called', UP)]) }), C()],
  ['Setup 1 bonus: riding fastball up, then 12-6 curve or split', '1-1, nobody on, 1 out, 4th, tie. Riding fastball, 12-6 curveball, split changeup. This at-bat: curveball in the dirt (ball), riding fastball aimed up (called strike).',
    S({ count: { balls: 1, strikes: 1 }, outs: 1, inning: 4, pitcher: { id: 'p1', hand: 'R', arsenal: [T('Fastball', 'FB', 'rides', 6, 5), T('Curveball', 'CB', '12-6', 5, 6), T('Splitter', 'CH', 'split', 5, 5)], history: null },
      game_log: earlier().concat([ab('Curveball', 'CB', 'ball', { intent: 'chase_down', spot: null }), ab('Fastball', 'FB', 'called', UP)]) }), C()],
  ['Setup 2: fastball in, then off-speed away', '0-1, nobody on, 0 outs, 2nd, tie. Fastball, slider, changeup. This at-bat: fastball aimed in, called strike.',
    S({ count: { balls: 0, strikes: 1 }, inning: 2, pitcher: { id: 'p1', hand: 'R', arsenal: ARS_SL(), history: null },
      game_log: earlier().concat([ab('Fastball', 'FB', 'called', IN)]) }), C()],
  ['Setup 2 bonus: hard cutter in to a lefty, then fading changeup', '1-1, runner on first, 1 out, 5th, up 1. Left-handed hitter. Hard cutter, fading changeup, slider. This at-bat: changeup (ball), hard cutter aimed in (called strike).',
    S({ count: { balls: 1, strikes: 1 }, outs: 1, bases: bases(true, false, false), inning: 5, score_diff: 1, hitter: { hand: 'L' },
      pitcher: { id: 'p1', hand: 'R', arsenal: [T('Cutter', 'FC', 'hard', 6, 5), T('Changeup', 'CH', 'fade', 5, 6), T('Slider', 'SL', 'tight', 5, 5)], history: null },
      game_log: earlier().concat([ab('Changeup', 'CH', 'ball', ZONE), ab('Cutter', 'FC', 'called', IN)]) }), C()],
  ['Setup 3: fastball, then changeup', '1-0, nobody on, 1 out, 3rd, tie. This at-bat: fastball for a strike that missed (ball).',
    S({ count: { balls: 1, strikes: 0 }, outs: 1, game_log: earlier().concat([ab('Fastball', 'FB', 'ball', ZONE)]) }), C()],
  ['Setup 4: two off-speed, then the fastball', '1-1, nobody on, 0 outs, 4th, tie. This at-bat: curveball (called strike), changeup in the dirt (ball).',
    S({ count: { balls: 1, strikes: 1 }, inning: 4, game_log: earlier().concat([ab('Curveball', 'CB', 'called', { intent: 'strike', spot: 'down' }), ab('Changeup', 'CH', 'ball', { intent: 'chase_down', spot: null })]) }), C()],
  ['Setup 7: two strikes, fastball high in the zone, then above it', '1-2, nobody on, 2 outs, 5th, tie. This at-bat: fastball (called), curveball (foul), fastball above the zone (ball), fastball aimed up in the zone (foul).',
    S({ count: { balls: 1, strikes: 2 }, outs: 2, inning: 5, game_log: earlier().concat([ab('Fastball', 'FB', 'called', ZONE), ab('Curveball', 'CB', 'foul', ZONE),
      ab('Fastball', 'FB', 'ball', { intent: 'chase_up', spot: null }), ab('Fastball', 'FB', 'foul', UP)]) }), C()],
  ['Setup 9: first-pitch curveball taken for a strike', '0-1, nobody on, 0 outs, 6th, down 1. This at-bat: curveball aimed down, called strike.',
    S({ count: { balls: 0, strikes: 1 }, inning: 6, score_diff: -1, game_log: earlier().concat([ab('Curveball', 'CB', 'called', { intent: 'strike', spot: 'down' })]) }), C()],
  ['Front door: sinker to a lefty', '1-2, nobody on, 1 out, 3rd, tie. Left-handed hitter. Sinker and changeup. This at-bat: sinker (called), changeup (foul), changeup in the dirt (ball).',
    S({ count: { balls: 1, strikes: 2 }, outs: 1, hitter: { hand: 'L' }, pitcher: { id: 'p1', hand: 'R', arsenal: [T('Sinker', 'SI', 'drop', 6, 5), T('Changeup', 'CH', 'fade', 5, 5)], history: null },
      game_log: today('Sinker', 'SI', 9, 6).concat(today('Changeup', 'CH', 3, 3), [ab('Sinker', 'SI', 'called', ZONE), ab('Changeup', 'CH', 'foul', ZONE), ab('Changeup', 'CH', 'ball', { intent: 'chase_down', spot: null })]) }), C()],
  ['Back door: slider to a lefty', '0-1, nobody on, 0 outs, 4th, tie. Left-handed hitter. Fastball, sweeper, changeup. This at-bat: fastball aimed in, called strike.',
    S({ count: { balls: 0, strikes: 1 }, inning: 4, hitter: { hand: 'L' }, pitcher: { id: 'p1', hand: 'R', arsenal: [T('Fastball', 'FB', 'runs', 6, 5), T('Slider', 'SL', 'sweeper', 5, 6), T('Changeup', 'CH', 'fade', 5, 5)], history: null },
      game_log: earlier().concat([ab('Fastball', 'FB', 'called', IN)]) }), C()]
);
module.exports = { cases, N_JOB6, SEED };
