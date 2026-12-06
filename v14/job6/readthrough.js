// V1.4 job 6, Part 3: writes v14/READTHROUGH_job6.md: the same 30 situations (copied from v14/job5/readthrough.js unchanged)
// plus test 20's two walk-option spots, the walk option wherever it appears, a table of every call that changed from
// READTHROUGH_job5.md (pitch, intent or spot; close lists compared too) and a table of every situation showing a walk option.
//   node v14/job6/readthrough.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');   // v14/job6 -> repo root
const E = require(path.join(ROOT, 'app', 'engine_v14.js'));
const B = E.load_bundle(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8'));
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
const N_OLD = 30;

const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down (in the dirt)', chase_away: 'chase away' };
const pct = (x) => (100 * x).toFixed(1) + '%';
const OLD = fs.readFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job5.md'), 'utf8');
const oldCalls = [...OLD.matchAll(/^## (\d+)\. .*\n[\s\S]*?- \*\*Call: ([^*]+)\*\*(, spot \*\*([^*]+)\*\*)?/gm)].map((m) => m[2].trim() + (m[4] ? `, spot ${m[4]}` : ''));
const changed = [], closeChanged = [], walks = [];
let md = `# V1.4 job 6: read-through for Drew (the same 30 situations as jobs 3 to 5, plus two walk spots)

**For Drew to grade. Nothing here is marked right or wrong.** Engine \`app/engine_v14.js\` (${E.CODE_VERSION}), bundle
\`${B.hash.slice(0, 12)}…\`, seed ${SEED} for every call (a different seed can change a drawn call, never the close list).

Default set-up unless the situation says otherwise: right-handed pitcher with fastball (strike grade 6, confidence 5),
curveball (5, 6) and changeup (5, 5); earlier today he threw fastballs 9 of 15 for strikes, curveballs 3 of 6, changeups 2 of 4;
right-handed hitter batting 5th with no grades, 6-hole hitter on deck; 3rd inning, tie, our home game.

How to read each one: **the call** (pitch, intent, spot), **the reason line** the coach would see, **the close calls**
(every call within 0.010 runs of the best, with the chance it is drawn), and **the runner-up** (the best call with a
different pitch, and how far behind it is in runs). "Win chance" is our chance of winning from this pitch. **Walk option**
(new in job 6, contract 4.4a): shown only when putting the hitter on is worth at least the best call minus the close
margin; it is information for the coach and never the call.

`;
cases.forEach(([title, words, s, coach], i) => {
  const r = E.call_v14(s, B, SEED, coach);
  const tot = r.draw.close.reduce((a, c) => a + c.weight, 0);
  md += `## ${i + 1}. ${title}\n${words}\n\n`;
  const newCall = `${r.call.pitch}, ${INT[r.call.intent]}` + (r.call.spot ? `, spot ${r.call.spot.replace('_', ' ')}` : '');
  const oldSec = OLD.split(/^## /m).find((x) => x.startsWith(`${i + 1}. `)) || '';
  const oldClose = oldSec.match(/- Close calls: (.*)/);
  const closeTxt = r.draw.close.map((c) => `${c.pitch} ${INT[c.intent]} ${pct(c.weight / tot)}`).join('; ');
  if (i < N_OLD && newCall !== oldCalls[i]) changed.push({ n: i + 1, title, old: oldCalls[i], now: newCall });
  if (i < N_OLD && (!oldClose || oldClose[1] !== closeTxt)) closeChanged.push({ n: i + 1, old: oldClose ? oldClose[1] : '', now: closeTxt });
  if (r.walk_option) walks.push({ n: i + 1, title, call: newCall, wo: r.walk_option, decided: r.why.game.decided });
  md += `- **Call: ${r.call.pitch}, ${INT[r.call.intent]}**${r.call.spot ? `, spot **${r.call.spot.replace('_', ' ')}** (${r.call.spot_source})` : ', no spot'}\n`;
  md += `- Reason line: "${r.why.line}"\n`;
  md += `- Close calls: ${r.draw.close.map((c) => `${c.pitch} ${INT[c.intent]} ${pct(c.weight / tot)}`).join('; ')}\n`;
  if (r.walk_option) md += `- **Walk option:** "${r.walk_option.line}" (better by ${r.walk_option.better_by.toFixed(3)} ${r.why.game.decided ? 'runs' : 'points'}; reasons: ${r.walk_option.reasons.length ? r.walk_option.reasons.join(' / ') : 'none'})
`;
  else md += `- Walk option: none
`;
  md += `- Runner-up: ${r.runner_up ? `${r.runner_up.pitch} ${INT[r.runner_up.intent]}, ${r.runner_up.runs_behind.toFixed(3)} runs behind` : 'none (one pitch left)'}\n`;
  const g = r.why.game;
  md += `- Win chance now ${pct(g.win_chance_now)}; one run is worth ${(100 * g.run_worth).toFixed(2)} points${g.decided ? '; **decided game: ranked by runs allowed**' : ''}`;
  if (r.why.rules.length) md += `; rule that removed the best call: ${r.why.rules.map((x) => x.rule + ' (' + x.removed.map((c) => c.pitch + ' ' + INT[c.intent]).join(', ') + ')').join('; ')}`;
  if (r.why.borrowed.length) md += `; borrowed: ${r.why.borrowed.join(', ')}`;
  md += '\n';
  const notes = r.why.notes.filter((n) => !/7-inning game/.test(n));
  if (notes.length) md += `- Notes: ${notes.join(' ')}\n`;
  md += '\n';
});
let top = `## Calls that changed from job 5 (seed ${SEED} both times; a call is pitch, intent and spot)

`;
if (changed.length) {
  top += `| # | Situation | Job 5 call | Job 6 call |
|---|---|---|---|
`;
  for (const c of changed) top += `| ${c.n} | ${c.title} | ${c.old} | ${c.now} |
`;
} else top += `**None.** All ${N_OLD} calls are the same as in job 5.
`;
top += closeChanged.length ? `
Close lists that changed: ${closeChanged.map((c) => `#${c.n}: ${c.old} → ${c.now}`).join('; ')}
`
  : `The close lists and their draw chances are the same as in job 5 for all ${N_OLD} as well.
`;
top += `
## Situations that show a walk option

| # | Situation | Call (unchanged) | Better by | Reasons |
|---|---|---|---|---|
`;
for (const w of walks) top += `| ${w.n} | ${w.title} | ${w.call} | ${w.wo.better_by.toFixed(3)} ${w.decided ? 'runs' : 'points'} | ${w.wo.reasons.length ? w.wo.reasons.join(' / ') : 'none'} |
`;
top += `
${walks.length} of ${cases.length} situations show a walk option (${walks.filter((w) => w.n <= N_OLD).length} of the original ${N_OLD}).
`;
md = md.replace('How to read each one:', top + '\nHow to read each one:');
md += `---\nEvery result also carries the note "Winning chance assumes a 7-inning game with plain extra innings"; it is left out above.\n`;
fs.writeFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job6.md'), md);
console.log('v14/READTHROUGH_job6.md written; calls changed:', changed.length, '; close lists changed:', closeChanged.length, '; walk options:', walks.map((w) => w.n).join(', '));
