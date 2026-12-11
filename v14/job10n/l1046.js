// V1.4 job 10n (round 7, job S30), prompt section 2: blind-set situation L1-046 rebuilt in full, START's call and the pieces
// behind each pitch's strike chance. Report only; it judges nothing.
//   node v14/job10n/l1046.js   -> v14/job10n/l1046.json (the situation written out in full, START's call, explain() per pitch;
//                                 and, once app/engine_v14.js is this job's engine and the bundle has base_pooled, the new
//                                 engine's call and the strike measure of each pitch, recomputed here from the bundle)
// The situation is rebuilt by the blind set's own code (v14/blind/lib.js: prep, sit14, seedOf) from the blind set's data
// ($PITCHIQ_DATA/fits/v14/blind/sides.json, pools_audit.json: item L1-046 of list 1). START = 8c79297a's app/engine_v14.js
// (the frozen engine, sha256 cfc2c6c5...), saved as $PITCHIQ_DATA/fits/v14/job10n/engine_old.js. Both engines run on the
// repo's bundle file (at START that is the frozen bundle; after section 3a it has base_pooled added).
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const L = require('../blind/lib.js');

const ROOT = path.join(__dirname, '..', '..');
const START_SHA = 'cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee';
const DATA = () => { if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set'); return process.env.PITCHIQ_DATA; };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const copy = (x) => JSON.parse(JSON.stringify(x));
const BTEXT = fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8');
function load(p, want) {
  const src = fs.readFileSync(p, 'utf8');
  if (want && sha(src) !== want) throw new Error(p + ' is not ' + want);
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);
  return { E: mod.exports, B: mod.exports.load_bundle(BTEXT), sha: sha(src) };
}
const START = load(path.join(DATA(), 'fits', 'v14', 'job10n', 'engine_old.js'), START_SHA);
const newSrcSha = sha(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14.js')));
const NEW = newSrcSha === START_SHA ? null : load(path.join(ROOT, 'app', 'engine_v14.js'));

const audit = JSON.parse(fs.readFileSync(path.join(DATA(), 'fits', 'v14', 'blind', 'pools_audit.json'), 'utf8'));
const item = audit.audit[1].find((x) => x.id === 'L1-046');
if (!item) throw new Error('L1-046 not found');
const D = JSON.parse(fs.readFileSync(path.join(DATA(), 'fits', 'v14', 'blind', 'sides.json'), 'utf8'));
const side = L.prep(D.sides.find((s) => s.key === item.side));
const s = L.sit14(side, item.j);
const seed = L.seedOf(side, item.j);
const coach = { pitch_around: false, off_today: [], spot: null };
const cnt = s.count.balls + '-' + s.count.strikes;

// today's strikes / pitches by HS kind, this pitcher's log (as the engine counts it; no shake-offs here)
const HS = { FB: 'Fastball', SI: 'Fastball', FC: 'Fastball', SL: 'Slider', CB: 'Curveball', CH: 'Change-Up' };
const STRIKE = { called: 1, whiff: 1, foul: 1, inplay: 1 };
const today = {};
s.game_log.forEach((e) => { if (e.pitcher_id !== s.pitcher.id) return; const t = HS[e.kind]; today[t] = today[t] || { s: 0, n: 0 }; today[t].n++; if (STRIKE[e.result]) today[t].s++; });

function sideOf(en, name) {
  const r = en.E.call_v14(copy(s), en.B, seed, copy(coach));
  const per = s.pitcher.arsenal.map((a) => {
    const x = en.E.explain(copy(s), en.B, a.name, 'strike', copy(coach));
    const t = HS[a.kind], B = en.B;
    const gradeTerm = a.strike_grade === null ? 0 : -B.grades.g_ball[t] * (a.strike_grade - B.grades.center);
    return { pitch: a.name, kind: a.kind, hs_kind: t, strike_grade: a.strike_grade,
      strike_chance: 1 - x.chances[0] - x.chances[1], chances: x.chances, value: x.value,
      base_row: x.chances_base, base_strike_chance: 1 - x.chances_base[0] - x.chances_base[1],
      grade_term_ball_logodds: gradeTerm, rho_p: x.rho_p, x2: x.x2, today: x.today,
      today_term_ball_logodds: B.pieces.p2_ball * x.x2, grade_plus_today: gradeTerm + B.pieces.p2_ball * x.x2,
      strike_measure_engine: x.strike_measure === undefined ? null : x.strike_measure };
  });
  return { engine: name, code_version: r.code_version, call: r.call, line: r.why.line, among: r.draw.among,
    close: r.draw.close.map((c) => ({ pitch: c.pitch, intent: c.intent, weight: c.weight, value: c.value })), rules: r.why.rules, per_pitch: per };
}
// the strike measure (prompt 3b), recomputed here from the bundle only (own code), when the bundle has base_pooled
function measures(B) {
  if (!B.base_pooled) return null;
  return s.pitcher.arsenal.map((a) => {
    const t = HS[a.kind];
    let v = B.base_pooled[cnt].slice();
    if (a.strike_grade !== null && a.strike_grade !== undefined) v[0] *= Math.exp(-B.grades.g_ball[t] * (a.strike_grade - B.grades.center));
    let tot = v.reduce((x, y) => x + y, 0); v = v.map((x) => x / tot);
    const td = today[t] || { s: 0, n: 0 }, m = B.strike_rate[t], L4 = B.settings.today_pseudo;
    const lg = (p) => Math.log(p / (1 - p));
    const x2 = td.n > 0 ? lg((td.s + L4 * m) / (td.n + L4)) - lg(m) : 0;
    const p = Math.min(Math.max(v[0], 1e-12), 1 - 1e-9);
    v[0] = 1 / (1 + Math.exp(-(lg(p) + (0 + B.pieces.p2_ball * x2))));
    tot = v.reduce((x, y) => x + y, 0); v = v.map((x) => x / tot);
    return { pitch: a.name, pooled_row: B.base_pooled[cnt], x2, chances: v, strike_measure: 1 - v[0] - v[1] };
  });
}
const out = { item: { id: item.id, side: item.side, j: item.j, seed }, count: cnt, situation: s, coach, today,
  bundle_hash: START.B.hash, START: sideOf(START, 'START ' + START.sha.slice(0, 8)),
  NEW: NEW ? sideOf(NEW, 'NEW ' + NEW.sha.slice(0, 8)) : null, measure_recomputed: measures(START.B) };
fs.writeFileSync(path.join(__dirname, 'l1046.json'), JSON.stringify(out, null, 1) + '\n');
const f4 = (x) => x.toFixed(4);
for (const k of ['START', 'NEW']) {
  const x = out[k];
  if (!x) continue;
  console.log(`${x.engine} (${x.code_version}): call ${x.call.pitch} ${x.call.intent} spot ${x.call.spot}; among ${x.among}; close ${x.close.map((c) => c.pitch + ' ' + c.intent + ' w ' + f4(c.weight)).join(', ')}`);
  console.log(`  reason line: "${x.line}"`);
  x.per_pitch.forEach((p) => console.log(`  ${p.pitch} (grade ${p.strike_grade}, today ${p.today.strikes} of ${p.today.pitches}): strike chance ${f4(p.strike_chance)}; base row ball ${f4(p.base_row[0])} hbp ${f4(p.base_row[1])} (HS table strike ${f4(p.base_strike_chance)}); grade term ${f4(p.grade_term_ball_logodds)}, today term ${f4(p.today_term_ball_logodds)} (x2 ${f4(p.x2)}), sum ${f4(p.grade_plus_today)}; value ${f4(p.value)}${p.strike_measure_engine === null ? '' : '; engine strike_measure ' + p.strike_measure_engine}`));
}
if (out.measure_recomputed) out.measure_recomputed.forEach((m) => console.log(`  measure (own code) ${m.pitch}: ${m.strike_measure} (ball ${f4(m.chances[0])}, hbp ${f4(m.chances[1])})`));
console.log(`situation: ${cnt}, outs ${s.outs}, bases ${JSON.stringify(s.bases)}, inning ${s.inning}, home ${s.we_are_home}, diff ${s.score_diff}, log ${s.game_log.length} pitches; today ${JSON.stringify(today)}`);
console.log('-> v14/job10n/l1046.json');
