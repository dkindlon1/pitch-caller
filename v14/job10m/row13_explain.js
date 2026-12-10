// V1.4 job 10m, step 1 (report only; reads START's engine only and judges nothing): why START called the changeup in
// read-through row 13 (3-2, bases loaded, 2 outs, tie, 7th).
//   node v14/job10m/row13_explain.js  -> v14/job10m/row13_explain.json and prints a plain table   (nothing else is written)
// Row 13 is built as v14/job10l/readthrough.js builds it (cases10e.build on job 10e's engine 367c4b72 and its bundle),
// called with seed 20261205 and the row's coach choices. For every arsenal pitch and all four intents explain() on
// START's engine gives the chances, the worth after each outcome, the value and the piece inputs. Piece 2's move of the
// ball chance is shown as the ball chance before piece 2 (chances_pulled[0]) and after pieces 2/4/6 and the rescale.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const X = require('./engines.js');
const { build, SEED } = require('../job10e/cases10e.js');
const ROOT = X.ROOT;
const LOG_ENGINE = '367c4b7299d1ed2a89ae125b0bedc1c0837265e1';
const git = (args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10m-367c4b72-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
const LOGEN = lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on');
const rows = build(LOGEN);
const row = rows.find((r) => r.n === 13);
const en = X.loadOne('START');
const s = row.s, coach = row.coach;
const res = en.E.call_v14(X.copy(s), en.B, SEED, X.copy(coach));
const INT = ['strike', 'chase_up', 'chase_down', 'chase_away'];
const O = ['ball', 'hbp', 'called', 'whiff', 'foul', 'inplay'];
const out = [];
s.pitcher.arsenal.forEach((a) => INT.forEach((it) => {
  const x = en.E.explain(X.copy(s), en.B, a.name, it, X.copy(coach));
  const v = res.values.find((q) => q.pitch === a.name && q.intent === it);
  out.push({ pitch: a.name, kind: a.kind, hs_kind: x.kind, intent: it, legal: v.legal, removed_by: v.removed_by,
    chances: Object.fromEntries(O.map((o, k) => [o, x.chances[k]])), strike_chance: 1 - x.chances[0] - x.chances[1],
    ball_before_piece2: x.chances_pulled[0], ball_after_pieces: x.chances_pre_intent[0], x2: x.x2, x4: x.x4, x6: x.x6,
    today: x.today, after: x.after, ball_term: x.ball_term,
    terms: Object.fromEntries(O.map((o, k) => [o, (k === 0 ? x.ball_term : x.chances[k] * (k === 5 ? x.after.inplay : x.after[o]))])),
    value: x.value, call_value_in_result: v.value, setup_terms: x.setup.terms, setup_ratio: x.setup.ratio });
}));
const mine = s.game_log.filter((e) => e.pitcher_id === s.pitcher.id);
const byKind = {};
mine.forEach((e, i) => {
  const k = e.pitch; byKind[k] = byKind[k] || { n: 0, s: 0, entries: [] };
  byKind[k].n++; if (['called', 'whiff', 'foul', 'inplay'].includes(e.result)) byKind[k].s++;
  byKind[k].entries.push({ log_index: s.game_log.indexOf(e), hitter_id: e.hitter_id, result: e.result });
});
const J = { row: 13, title: row.title, words: row.words, seed: SEED, coach, engine: { sha256: X.fileSha(X.PATHS.START()), code_version: en.E.CODE_VERSION },
  situation: { count: s.count, outs: s.outs, bases: s.bases, inning: s.inning, score_diff: s.score_diff, we_are_home: s.we_are_home,
    pitcher: s.pitcher, hitter: s.hitter, on_deck: s.on_deck, game_log_length: s.game_log.length },
  game_log: s.game_log, todays_log_by_pitch: byKind, p2_ball: en.B.pieces.p2_ball, today_pseudo: en.B.settings.today_pseudo,
  strike_rate: en.B.strike_rate, close_runs: en.B.settings.close_runs, run_worth: res.why.game.run_worth, decided: res.why.game.decided,
  win_chance_now: res.why.game.win_chance_now, call: res.call, draw: res.draw, reason_line: res.why.line, calls: out };
fs.writeFileSync(path.join(__dirname, 'row13_explain.json'), JSON.stringify(J, null, 1) + '\n');
const f = (x) => x.toFixed(4);
console.log(`row 13 START call ${res.call.pitch} ${res.call.intent} spot ${res.call.spot}; run worth ${f(res.why.game.run_worth)}; decided ${res.why.game.decided}; win now ${f(res.why.game.win_chance_now)}`);
console.log('worth after: ' + O.map((o) => `${o} ${f(out[0].after[o])}`).join(', ') + ` (in play shown per call)`);
console.log('pitch|intent|legal|ball|hbp|called|whiff|foul|inplay|strike chance|ball before p2|x2|today|value');
out.forEach((r) => console.log([r.pitch, r.intent, r.legal ? 'legal' : r.removed_by, ...O.map((o) => f(r.chances[o])), f(r.strike_chance),
  f(r.ball_before_piece2), f(r.x2), `${r.today.strikes}/${r.today.pitches}`, f(r.value)].join('|')));
console.log("today's log by pitch (this pitcher): " + Object.entries(byKind).map(([k, v]) => `${k} ${v.s} of ${v.n}`).join('; '));
console.log('-> v14/job10m/row13_explain.json');
