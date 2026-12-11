// Report T2 (today's sizes), prompt section 3: how today's results move a pitch's strike chance under the three sizes.
//   node v14/today2/table.js   -> v14/today2/table.json and v14/today2/table.md (nothing else is written)
// Situation: a plain pitcher (Fastball FB and Curveball CB, no grades, no history), a hitter with no grades, no history and
// no lineup slot (group 'any', ratio 1), no on-deck hitter, nobody on, 0 outs, 3rd inning, tie, our home game. The game log
// holds only today's record of the one kind: s pitches 'called' and n - s 'ball', thrown by this pitcher to another hitter
// (so pieces 4 and 6 are 0). Rows 2 of 8, 4 of 10, 13 of 17, 6 of 20, 25 of 30 and no results (empty log).
// Table 1: strike chance = 1 - P[ball] - P[hbp] of explain(...).chances_intent at intent strike (= chances_pre_intent),
//   at 0-0 and 3-0, under each size (the variant bundle; the measured size is START's bundle), checked against a direct
//   computation from the bundle: base[count][kind], rescale, clip, ball log-odds + p2_ball * x2, rescale (check 3).
// Table 2 (3-0 only): the strike measure (explain(...).strike_measure; the pooled table, contract 4.2a) of each kind with
//   that record, checked against a direct computation from base_pooled; and the engine's 3-0 call (call_v14, seed 1, no
//   coach choices) when (a) both pitches have the record, (b) only the fastball has it, (c) only the curveball has it; the
//   call must be the pitch with the higher measure (exact tie: the higher HS count-table strike chance) (check 3).
'use strict';
const fs = require('fs');
const path = require('path');
const C = require('./common.js');

const ROWS = [[2, 8], [4, 10], [13, 17], [6, 20], [25, 30]];
const KINDS = [['Fastball', 'FB', 'Fastball'], ['Curveball', 'CB', 'Curveball']];   // name, app kind, HS kind
const COUNTS = [[0, 0], [3, 0]];
const TOL = 1e-12;
const CLIP_LO = 1e-12, CLIP_HI = 1 - 1e-9;
const P = (name, kind) => ({ name, kind, shape: null, velo: null, strike_grade: null, confidence_grade: null });
const logit = (p) => Math.log(p / (1 - p));
const sig = (x) => 1 / (1 + Math.exp(-x));
const rescale = (v) => { const t = v.reduce((a, x) => a + x, 0); return v.map((x) => x / t); };
const clip = (p) => Math.min(Math.max(p, CLIP_LO), CLIP_HI);
function record(name, kind, s, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ pitcher_id: 'p1', hitter_id: 'h-earlier', pitch: name, kind, result: i < s ? 'called' : 'ball',
    source: 'engine', shaken_off: [], aim: { intent: 'strike', spot: null }, inning: 3 });
  return out;
}
function sit(b, st, log) {
  return { count: { balls: b, strikes: st }, outs: 0, bases: { first: false, second: false, third: false }, inning: 3, we_are_home: true,
    score_diff: 0,
    hitter: { id: 'h1', hand: 'R', lineup_slot: null, opp_grades: { contact: null, power: null, eye: null }, history: null,
      taps: { late_fastball: false, out_front_offspeed: false, crowds_plate: false } },
    on_deck: null,
    pitcher: { id: 'p1', hand: 'R', history: null, arsenal: [P('Fastball', 'FB'), P('Curveball', 'CB')] },
    game_log: log, shaken_off_now: [] };
}
const x2Of = (B, t, s, n) => (n > 0 ? logit((s + B.settings.today_pseudo * B.strike_rate[t]) / (n + B.settings.today_pseudo)) - logit(B.strike_rate[t]) : 0);
function directStrike(B, cnt, t, s, n) {
  const pulled = rescale(B.base[cnt][t].slice());
  const Q = pulled.slice();
  Q[0] = sig(logit(clip(pulled[0])) + B.pieces.p2_ball * x2Of(B, t, s, n));
  const pre = rescale(Q);
  return 1 - pre[0] - pre[1];
}
function directMeasure(B, t, s, n) {
  const v = rescale(B.base_pooled['3-0'].slice());
  v[0] = sig(logit(clip(v[0])) + B.pieces.p2_ball * x2Of(B, t, s, n));
  const p = rescale(v);
  return 1 - p[0] - p[1];
}

function main() {
  const { E, B } = C.load();
  const BS = { measured: B.START, '2x': B['2x'], one: B.one };
  const bad = [];
  let maxDiff = 0, maxDiffM = 0, cells = 0, callsAsked = 0;
  const strikeOf = (Bv, b, st, name, kind, t, s, n) => {
    const log = n > 0 ? record(name, kind, s, n) : [];
    const ex = E.explain(sit(b, st, log), Bv, name, 'strike', C.noCoach());
    const ci = ex.chances_intent, pre = ex.chances_pre_intent;
    if (JSON.stringify(ci) !== JSON.stringify(pre)) bad.push('chances_intent differs from chances_pre_intent');
    if (ex.x4 !== 0 || ex.x6 !== 0) bad.push('piece 4 or 6 not 0');
    const v = 1 - ci[0] - ci[1];
    const d = Math.abs(v - directStrike(Bv, b + '-' + st, t, s, n));
    maxDiff = Math.max(maxDiff, d); cells++;
    if (d > TOL) bad.push(`strike chance ${name} ${s}/${n} at ${b}-${st}: explain ${v}, direct ${directStrike(Bv, b + '-' + st, t, s, n)}`);
    let m = null;
    if (b === 3 && st === 0) {
      m = ex.strike_measure;
      const dm = Math.abs(m - directMeasure(Bv, t, s, n));
      maxDiffM = Math.max(maxDiffM, dm);
      if (dm > TOL) bad.push(`measure ${name} ${s}/${n}: explain ${m}, direct ${directMeasure(Bv, t, s, n)}`);
    }
    return { strike: v, x2: ex.x2, measure: m };
  };
  const out = { start: C.START, run: C.runInfo(), p2_ball: Object.fromEntries(C.SIZES.map((z) => [z, BS[z].pieces.p2_ball])),
    strike_rate: { Fastball: B.START.strike_rate.Fastball, Curveball: B.START.strike_rate.Curveball }, today_pseudo: B.START.settings.today_pseudo,
    table1: [], table2: [] };
  // table 1
  COUNTS.forEach(([b, st]) => KINDS.forEach(([name, kind, t]) => {
    const none = strikeOf(B.START, b, st, name, kind, t, 0, 0);
    C.SIZES.forEach((z) => { const o = strikeOf(BS[z], b, st, name, kind, t, 0, 0); if (o.strike !== none.strike) bad.push('no-results chance differs by size'); });
    const rows = ROWS.map(([s, n]) => {
      const blend = (s + B.START.settings.today_pseudo * B.START.strike_rate[t]) / (n + B.START.settings.today_pseudo);
      const by = {};
      C.SIZES.forEach((z) => { const o = strikeOf(BS[z], b, st, name, kind, t, s, n); by[z] = { strike: o.strike, change_points: 100 * (o.strike - none.strike) }; });
      return { s, n, raw_rate: s / n, blended: blend, x2: x2Of(B.START, t, s, n), by_size: by };
    });
    out.table1.push({ count: b + '-' + st, kind: t, none: none.strike, rows });
  }));
  // table 2 (3-0)
  const callOf = (Bv, log) => {
    callsAsked++;
    const s = sit(3, 0, log);
    const res = E.call_v14(C.copy(s), Bv, 1, C.noCoach());
    const mf = E.explain(C.copy(s), Bv, 'Fastball', 'strike', C.noCoach()).strike_measure;
    const mc = E.explain(C.copy(s), Bv, 'Curveball', 'strike', C.noCoach()).strike_measure;
    const htF = 1 - Bv.base['3-0'].Fastball[0] - Bv.base['3-0'].Fastball[1], htC = 1 - Bv.base['3-0'].Curveball[0] - Bv.base['3-0'].Curveball[1];
    const want = mf > mc ? 'Fastball' : mc > mf ? 'Curveball' : (htF >= htC ? 'Fastball' : 'Curveball');
    if (res.call.pitch !== want || res.call.intent !== 'strike' || res.call.spot !== null) bad.push(`3-0 call ${C.ck(res.call)}, measures FB ${mf} CB ${mc}, want ${want}`);
    return res.call.pitch;
  };
  const noneCall = Object.fromEntries(C.SIZES.map((z) => [z, callOf(BS[z], [])]));
  const noneM = { Fastball: strikeOf(B.START, 3, 0, 'Fastball', 'FB', 'Fastball', 0, 0).measure, Curveball: strikeOf(B.START, 3, 0, 'Curveball', 'CB', 'Curveball', 0, 0).measure };
  out.table2_none = { measure: noneM, call: noneCall };
  ROWS.forEach(([s, n]) => {
    const by = {};
    C.SIZES.forEach((z) => {
      const mF = strikeOf(BS[z], 3, 0, 'Fastball', 'FB', 'Fastball', s, n).measure;
      const mC = strikeOf(BS[z], 3, 0, 'Curveball', 'CB', 'Curveball', s, n).measure;
      by[z] = { measure_fb: mF, measure_cb: mC,
        call_both: callOf(BS[z], record('Fastball', 'FB', s, n).concat(record('Curveball', 'CB', s, n))),
        call_only_fb: callOf(BS[z], record('Fastball', 'FB', s, n)),
        call_only_cb: callOf(BS[z], record('Curveball', 'CB', s, n)) };
    });
    out.table2.push({ s, n, by_size: by });
  });
  out.checks = { cells, max_diff_strike: maxDiff, max_diff_measure: maxDiffM, calls_asked: callsAsked, failures: bad };
  fs.writeFileSync(path.join(__dirname, 'table.json'), JSON.stringify(out, null, 1) + '\n');
  // markdown
  const pc = (x) => (100 * x).toFixed(1);
  const ch = (x) => (x >= 0 ? '+' : '') + x.toFixed(1);
  const L = [];
  L.push('# Report T2: the tables (written by v14/today2/table.js)', '');
  L.push(`Sizes (p2_ball): measured ${out.p2_ball.measured}, 2x ${out.p2_ball['2x']}, one-for-one ${out.p2_ball.one}.`, '');
  out.table1.forEach((blk) => {
    L.push(`**${blk.kind} at ${blk.count}** (no results today: ${pc(blk.none)}%)`, '');
    L.push('| Today | Blended | Measured | 2x | One-for-one |', '|---|---|---|---|---|');
    blk.rows.forEach((r) => L.push(`| ${r.s} of ${r.n} | ${pc(r.blended)}% | ${pc(r.by_size.measured.strike)} (${ch(r.by_size.measured.change_points)}) | ${pc(r.by_size['2x'].strike)} (${ch(r.by_size['2x'].change_points)}) | ${pc(r.by_size.one.strike)} (${ch(r.by_size.one.change_points)}) |`));
    L.push('');
  });
  const ab = (p) => (p === 'Fastball' ? 'FB' : 'CB');
  L.push(`**3-0 strike measure (decides the 3-0 / 3-1 pitch)**. No results today: FB ${pc(noneM.Fastball)}, CB ${pc(noneM.Curveball)}; called: ${C.SIZES.map((z) => ab(noneCall[z])).join(' / ')}.`, '');
  L.push('| Today | Size | FB | CB | Both have it | Only FB | Only CB |', '|---|---|---|---|---|---|---|');
  out.table2.forEach((r) => C.SIZES.forEach((z) => {
    const y = r.by_size[z];
    L.push(`| ${z === 'measured' ? r.s + ' of ' + r.n : ''} | ${C.SIZE_WORDS[z]} | ${pc(y.measure_fb)} | ${pc(y.measure_cb)} | ${ab(y.call_both)} | ${ab(y.call_only_fb)} | ${ab(y.call_only_cb)} |`);
  }));
  L.push('', `Checks: ${cells} strike chances, largest difference explain vs direct ${maxDiff.toExponential(2)}; measures ${maxDiffM.toExponential(2)}; ${callsAsked} 3-0 calls asked; failures ${bad.length}.`);
  fs.writeFileSync(path.join(__dirname, 'table.md'), L.join('\n') + '\n');
  console.log(L.join('\n'));
  if (bad.length) { console.log('CHECK 3 FAILS:\n' + bad.slice(0, 20).join('\n')); process.exitCode = 1; } else console.log('check 3 holds');
}
main();
