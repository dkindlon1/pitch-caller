// V1.4 job 10j: why test 71 failed (loop rule A stop). Test 71's stream (app/engine_v14_test.js randomSituation,
// rngFrom(20261210), 20,000 draws, the same skips), START's engine against this job's, same seed and coach choices.
//   node v14/job10j/case12609.js > v14/job10j/case12609.txt
// Prints case 12609 in full, then over all calls that change (pitch, intent or spot): how many meet test 71's condition as
// the prompt words it (two or more fastball pitches in the arsenal, or two fastball kinds in the game log), how many meet
// the wider one (two fastball app kinds among the arsenal and the game log together), and how many have different group-2
// members (START vs new).
'use strict';
const fs = require('fs');
const path = require('path');
const X = require('./engines.js');
const T = fs.readFileSync(path.join(X.ROOT, 'app', 'engine_v14_test.js'), 'utf8');
const ga = T.indexOf("// ------------------------------------------------------------------ the test's own random numbers");
const gb = T.indexOf('const cnt = (s) =>');
const G = new Function(T.slice(ga, gb) + '\nreturn { rngFrom, randomSituation, gameOver, CHASE, STRIKE_ONLY };')();
const EN = X.load(['START', 'NEW']);
const r = G.rngFrom(20261210);
let calls = 0, changed = 0, prompt = 0, wider = 0, flags = 0;
const misses = [];
for (let i = 0; i < 20000; i++) {
  const { s, coach, seed } = G.randomSituation(r);
  if (G.gameOver(s)) continue;
  const c = `${s.count.balls}-${s.count.strikes}`;
  if (coach.spot && G.CHASE.includes(coach.spot) && G.STRIKE_ONLY.has(c) && !(coach.pitch_around && !s.bases.first)) continue;
  calls++;
  const a = EN.START.E.call_v14(X.copy(s), EN.START.B, seed, X.copy(coach)), b = EN.NEW.E.call_v14(X.copy(s), EN.NEW.B, seed, X.copy(coach));
  if (i === 12609) {
    console.log(`case 12609: arsenal ${s.pitcher.arsenal.map((x) => x.name + ' ' + x.kind).join(', ')}; hitter ${s.hitter.id}; count ${c}`);
    console.log(`  this hitter's log: ${s.game_log.filter((e) => e.hitter_id === s.hitter.id).map((e) => `${e.pitcher_id} ${e.pitch} (${e.kind}) ${e.result}`).join('; ')}`);
    console.log(`  fastball kinds in the whole log: ${[...new Set(s.game_log.filter((e) => X.FAST[e.kind]).map((e) => e.kind))].join(', ')}`);
    console.log(`  START: ${X.ck(a.call)} among ${a.draw.among}; close (pitch, intent, missed) ${JSON.stringify(a.draw.close.map((x) => [x.pitch, x.intent, x.missed]))}`);
    console.log(`  new:   ${X.ck(b.call)} among ${b.draw.among}; close (pitch, intent, missed) ${JSON.stringify(b.draw.close.map((x) => [x.pitch, x.intent, x.missed]))}`);
  }
  if (X.ck(a.call) === X.ck(b.call)) continue;
  changed++;
  const p = X.twoFast(s);
  const kinds = new Set(s.pitcher.arsenal.filter((x) => X.FAST[x.kind]).map((x) => x.kind).concat(s.game_log.filter((e) => X.FAST[e.kind]).map((e) => e.kind)));
  if (p) prompt++; else misses.push(i);
  if (kinds.size >= 2 || s.pitcher.arsenal.filter((x) => X.FAST[x.kind]).length >= 2) wider++;
  if (X.flagsOf(a) !== X.flagsOf(b)) flags++;
}
console.log(`${calls} calls; ${changed} change (pitch, intent or spot); meet the prompt's condition ${prompt}; meet the wider condition ${wider}; group-2 members differ ${flags}`);
console.log(`cases that change but miss the prompt's condition: ${misses.length} (${misses.slice(0, 30).join(', ')}${misses.length > 30 ? ', ...' : ''})`);
