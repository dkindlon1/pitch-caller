// Job H3 (V1.4 app hookup): setup and roster rules. Levels on / off, the prefill and confirmation of the strike and
// confidence grades, the game-start checklist, 7 innings, and the adapter's input built from the game on screen.
//   node app/v14_game_test.js
'use strict';
const fs = require('fs');
const path = require('path');
const G = require('./v14_game.js');
const E = require('./engine_v14.js');
const A = require('./engine_v14_adapter.js');
const B = E.load_bundle(fs.readFileSync(path.join(__dirname, 'engine_v14_bundle.json'), 'utf8'));

let fails = 0, n = 0;
const check = (ok, msg) => { n++; console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails++; };

console.log('1. Levels: high school and travel ball only');
check(G.isOn('hs') && G.isOn('travel'), 'hs and travel are on');
check(['college_d3', 'college_d2', 'college_d1', 'mlb', '', undefined].every((l) => !G.isOn(l)), 'college, pro and no level are off');
const lvl = G.blockers({ level: 'college_d3', home: true }, []);
check(lvl.length === 1 && lvl[0].code === 'level' && /turned off/.test(lvl[0].text) && /High school or Travel ball/.test(lvl[0].text), 'a college setup gets one plain message: ' + lvl[0].text);

console.log('2. Prefill (the loop\'s proposal): strike = 2 x Command, confidence = 2 x Stuff, blank = 6');
check(JSON.stringify(G.prefill({ command: 3, grade: 3 })) === '{"strike":6,"confidence":6}', 'average 3 / 3 -> 6 / 6');
check(JSON.stringify(G.prefill({ command: 1, grade: 5 })) === '{"strike":2,"confidence":10}', '1 -> 2 and 5 -> 10');
check(G.prefill({ command: 2.5, grade: 4.5 }).strike === 5 && G.prefill({ command: 2.5, grade: 4.5 }).confidence === 9, 'half steps land on whole numbers');
check(JSON.stringify(G.prefill({ command: '', grade: null })) === '{"strike":6,"confidence":6}', 'blank 1-5 boxes suggest 6');
check(G.prefill({ command: 9, grade: 0 }).strike === 6 && G.prefill({ command: 9, grade: 0 }).confidence === 6, 'out-of-range 1-5 values count as blank');

console.log('3. Showing, confirming and typing');
const d = { name: 'Curve', command: 4, grade: 2, strike_grade: '', confidence_grade: '', strike_confirmed: false };
let v = G.shown(d);
check(v.strike === 8 && v.strikePrefill && v.confidence === 4 && v.confidencePrefill && !v.confirmed, 'blank boxes show the prefill, marked, not confirmed');
G.confirm(d);
check(d.strike_grade === 8 && d.confidence_grade === 4 && d.strike_confirmed === true && G.confirmed(d), 'Confirm stores what was shown and confirms it');
d.command = 1;
check(G.shown(d).strike === 8 && G.confirmed(d), 'a later Command change doesn\'t move a confirmed strike grade');
const t = { name: 'Change', command: 3, grade: 3, strike_grade: '', confidence_grade: '', strike_confirmed: false };
check(G.setGrade(t, 'strike_grade', '7') && t.strike_grade === 7 && t.strike_confirmed === true, 'typing a strike grade confirms it');
check(!G.setGrade(t, 'strike_grade', '11') && t.strike_grade === '' && t.strike_confirmed === false, 'a number outside 1-10 clears it and unconfirms (the screen says why)');
check(G.setGrade(t, 'strike_grade', '') && t.strike_confirmed === false, 'clearing the box: unconfirmed, no complaint');
check(G.setGrade(t, 'confidence_grade', '3') && t.confidence_grade === 3 && t.strike_confirmed === false, 'confidence alone doesn\'t confirm the pitch');
G.setGrade(t, 'strike_grade', 6.6);
check(t.strike_grade === 7, 'whole numbers: 6.6 -> 7');
let threw = false; try { G.setGrade(t, 'grade', 3); } catch (e) { threw = true; }
check(threw, 'only the two V1.4 boxes');
const p = { name: 'Ace', pitches: [{ name: 'FB', command: 4, grade: 3, strike_grade: 9, strike_confirmed: true }, { name: 'SL', command: 2, grade: 4 }, { name: 'CT', active: false, command: 1, grade: 1 }] };
const done = G.confirmAll(p);
check(JSON.stringify(done) === '["SL"]' && p.pitches[0].strike_grade === 9 && p.pitches[1].strike_grade === 4 && p.pitches[1].confidence_grade === 8 && p.pitches[2].strike_confirmed === undefined,
  'Confirm all: only the unconfirmed active pitches, a coach\'s own number kept');

console.log('4. The game-start checklist');
const staff = [{ id: 'p1', name: 'Ace', pitches: [{ name: 'Fastball', strike_grade: 7, strike_confirmed: true }, { name: 'Curve', strike_grade: '', strike_confirmed: false }, { name: 'Change' }] },
  { id: 'p2', name: 'Pen', pitches: [{ name: 'Fastball', strike_grade: 6, strike_confirmed: true }] }];
let b = G.blockers({ level: 'hs', home: null }, staff);
check(b.length === 2 && b[0].code === 'home' && b[1].code === 'grades' && b[1].id === 'p1', 'home / away not set and one pitcher with unconfirmed grades');
check(b[1].text === 'Ace: confirm the strike grades for Curve and Change.', 'plain words: ' + b[1].text);
staff[0].pitches.slice(1).forEach(G.confirm);
check(G.blockers({ level: 'travel', home: false }, staff).length === 0, 'everything set: the game can start (away counts as set)');
check(G.blockers({ level: 'hs', home: true }, [{ name: 'X', pitches: [{ name: 'Splitter', strike_grade: 5, strike_confirmed: false }] }])[0].text === 'X: confirm the strike grade for Splitter.', 'one pitch: singular');

console.log('5. Seven innings, no extras runner');
const st = { level: 'hs', innings: 9, extrasRunner: true };
check(G.normalizeSetup(st) && st.innings === null && st.extrasRunner === false, 'HS: 9 innings and the runner are reset');
check(!G.normalizeSetup({ level: 'travel', innings: 7, extrasRunner: false }), 'already 7: nothing to change');
const col = { level: 'college_d3', innings: 9, extrasRunner: true };
check(!G.normalizeSetup(col) && col.innings === 9 && col.extrasRunner, 'a level that is off is left as it was');

console.log('6. The adapter\'s input from the game on screen');
const recs = { h7: { ratings: { power: 3, contact: 1, eye: 'unknown', speed: 2 }, crowd: true }, h8: { ratings: { power: 2 } } };
const pitcher = { id: 'p1', name: 'Ace', hand: 'R', pitches: [
  { name: 'Fastball', kind: 'FB', shape: 'ride', velo: 84, strike_grade: 7, strike_confirmed: true, confidence_grade: 6, grade: 3, command: 4, feel: 0.8 },
  { name: 'Curve', kind: 'CB', shape: 'loopy', velo: '', strike_grade: 5, strike_confirmed: true, confidence_grade: '' },
  { name: 'Cutter', kind: 'FC', shape: '', velo: 80, strike_grade: 6, strike_confirmed: true, active: false }] };
const lineup = Array.from({ length: 9 }, (_, i) => ({ name: 'H' + (i + 1), hand: i % 3 === 2 ? 'L' : 'R', hitterId: i === 6 ? 'h7' : i === 7 ? 'h8' : null }));
const game = { inning: 3, outs: 1, balls: 2, strikes: 1, bases: [true, false, true], us: 2, them: 1, batter: 6 };
const app = G.appState({ setup: { level: 'hs', home: false }, game, pitcher, lineup, hitterRecord: (x) => recs[x.hitterId] || null,
  history: { pitcher: null, hitter: null }, taps: { late_fastball: true }, gameLog: [null], shakenNow: ['Curve'] });
check(app.level === 'hs' && app.innings === 7 && app.we_are_home === false, 'level, 7 innings, away');
check(app.inning === 3 && app.outs === 1 && app.balls === 2 && app.strikes === 1 && JSON.stringify(app.bases) === '[true,false,true]' && app.us === 2 && app.them === 1, 'the situation');
check(app.hitter.slot === 7 && app.hitter.id === 'h7' && app.hitter.hand === 'R' && JSON.stringify(app.hitter.grades) === '{"power":3,"contact":1,"eye":"unknown"}', 'lineup slot 7 and his database ratings (speed left out)');
check(app.on_deck.slot === 8 && JSON.stringify(app.on_deck.grades) === '{"power":2,"contact":null,"eye":null}', 'on deck: slot 8 and his ratings');
check(app.taps.late_fastball && !app.taps.out_front_offspeed && app.taps.crowds_plate, 'taps; crowds the plate from his record');
check(app.pitcher.pitches.length === 3 && app.pitcher.pitches[2].active === false && !('grade' in app.pitcher.pitches[0]) && !('feel' in app.pitcher.pitches[0]), 'the arsenal: V1.4 fields only, inactive pitches marked');
check(app.game_log.length === 0 && app.shaken_off_now[0] === 'Curve', 'game log (empty entries dropped) and shake-offs');
const wrap = G.appState({ setup: { level: 'hs', home: true }, game: Object.assign({}, game, { batter: 8 }), pitcher, lineup, hitterRecord: () => null });
check(wrap.hitter.slot === 9 && wrap.on_deck.slot === 1, 'the 9th hitter: the leadoff man is on deck');
check(G.appState({ setup: { level: 'hs' }, game, pitcher, lineup: [] }).hitter === null, 'no lineup: no hitter (the adapter says so)');

console.log('7. The adapter accepts it and the engine calls');
const ad = A.create({ engine: E, bundle: B });
const r = ad.call(app, { pitch_around: false, off_today: [], spot: null });
check(r.ok, 'a call: ' + (r.ok ? `${r.result.call.pitch} ${r.result.call.intent}` : r.error && r.error.code + ' ' + r.message));
check(r.ok && r.situation.hitter.lineup_slot === 7 && r.situation.hitter.opp_grades.power === 4 && r.situation.hitter.opp_grades.contact === 2 && r.situation.hitter.opp_grades.eye === null,
  'slot 7; power 3 -> 4, contact 1 -> 2, eye unknown -> null');
check(r.ok && r.situation.on_deck.lineup_slot === 8 && r.situation.on_deck.opp_grades.power === null, 'on deck: power 2 -> null (average)');
check(r.ok && r.situation.we_are_home === false && r.situation.inning === 3, 'away, 3rd inning');
check(r.ok && r.situation.pitcher.arsenal.every((x) => x.name !== 'Cutter'), 'the inactive pitch isn\'t sent');
const unconf = JSON.parse(JSON.stringify(app)); unconf.pitcher.pitches[1].strike_confirmed = false;
const r2 = ad.call(unconf, { pitch_around: false, off_today: [], spot: null });
check(!r2.ok && r2.error.code === 'grades', 'an unconfirmed grade that slips through: the adapter refuses with its grades message');

console.log(fails ? `${fails} of ${n} FAILED` : `ALL ${n} V1.4 GAME SETUP CHECKS PASSED`);
process.exit(fails ? 1 : 0);
