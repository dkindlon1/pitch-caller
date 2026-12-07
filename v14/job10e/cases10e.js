// V1.4 job 10e (measuring only): the 42 read-through rows of v14/job9/cases.js, each with an at-bat log.
//   build(en) -> [{ n, title, words, s, coach, source, try, at_bat }]
//   source: 'job9' (rows 33-42: the at-bat is already in the log, unchanged), 'first' (0-0: no pitch yet),
//           'made' (the other 28 rows: the at-bat is made by the engine itself, job 9b's way of simulating a pitch).
// A made at-bat: start from the row's situation at 0-0 with shaken_off_now empty and the row's own coach choices; try
// t = 0, 1, 2, ...: pitch j has seed 20261205 + 1000 (t + 1) + j; the try fails when the at-bat ends or the balls or
// strikes pass the row's count; it succeeds the first time the count equals the row's count. The first try that
// succeeds is used. No try in 5,000: an error that names the row (a PARK).
// Rows 1-32: entries of this hitter already in the log are an earlier at-bat and are moved to the front of the log, in
// order (only row 15 has any).
'use strict';
const lib = require('./lib.js');
const { cases, N_JOB6, SEED } = require('../job9/cases.js');
const MAX_TRIES = 5000;
const copy = (x) => JSON.parse(JSON.stringify(x));

function atBatOf(s) {                                                      // the hitter's entries at the end of the log
  const out = [];
  for (let j = s.game_log.length - 1; j >= 0 && s.game_log[j].hitter_id === s.hitter.id; j--) out.unshift(s.game_log[j]);
  return out;
}

function build(en) {
  return cases.map(([title, words, s0, coach], i) => {
    const n = i + 1;
    const s = copy(s0);
    if (i >= N_JOB6) return { n, title, words, s, coach, source: 'job9', try: null, at_bat: atBatOf(s) };
    const his = s.game_log.filter((e) => e.hitter_id === s.hitter.id);
    const moved = his.length;
    s.game_log = his.concat(s.game_log.filter((e) => e.hitter_id !== s.hitter.id));
    const target = s.count;
    if (target.balls === 0 && target.strikes === 0) return { n, title, words, s, coach, source: 'first', try: null, at_bat: [], moved };
    for (let t = 0; t < MAX_TRIES; t++) {
      const x = copy(s);
      x.count = { balls: 0, strikes: 0 };
      x.shaken_off_now = [];
      const before = x.game_log.length;
      let ok = false;
      for (let j = 0; ; j++) {
        const p = lib.throwPitch(en, x, SEED + 1000 * (t + 1) + j, coach);
        if (p.ended || x.count.balls > target.balls || x.count.strikes > target.strikes) break;
        if (x.count.balls === target.balls && x.count.strikes === target.strikes) { ok = true; break; }
        lib.tooLong(j);
      }
      if (!ok) continue;
      x.shaken_off_now = copy(s.shaken_off_now);                             // a shake-off in the row applies only to the row's call
      return { n, title, words, s: x, coach, source: 'made', try: t, at_bat: x.game_log.slice(before), moved };
    }
    throw new Error(`PARK: read-through row ${n} (${title}) got no at-bat log in ${MAX_TRIES} tries`);
  });
}

module.exports = { build, SEED, N_JOB6 };
