// A0 questions 2-4: simulated HS pitchers, pitch-by-pitch simulation, and the projection estimator.
// Read-only on the engine and bundle (uses tables.js, which reads the bundle file).
'use strict';
const T = require('./tables.js');
const { HS_KIND, COUNTS, RES, nextCount } = T;

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function normal(r) { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const pick = (r, l) => l[Math.floor(r() * l.length)];

// Decided by the loop (flagged in the report): four HS pitch mixes, shapes drawn from the bundle's profile tags.
const MIXES = { 'FB-SL-CH': ['FB', 'SL', 'CH'], 'FB-CB-CH': ['FB', 'CB', 'CH'], 'FB-SL': ['FB', 'SL'], 'FB-SI-SL-CH': ['FB', 'SI', 'SL', 'CH'] };
const COUNT_GROUP = { '0-0': 'first', '0-1': 'ahead', '0-2': 'two', '1-0': 'behind', '1-1': 'even', '1-2': 'two', '2-0': 'behind', '2-1': 'behind',
  '2-2': 'two', '3-0': 'behind', '3-1': 'behind', '3-2': 'two' };
const FB_SHARE = { first: 0.62, behind: 0.72, even: 0.55, ahead: 0.48, two: 0.45 };
const CHASE_SHARE = { first: 0.03, behind: 0.02, even: 0.08, ahead: 0.18, two: 0.32 };

// A simulated pitcher. Recorded grades are what the coach entered (whole numbers 3-8); true grades = recorded + N(0, 1)
// (coach error, decided by the loop). Calls: each pitch with intent strike, plus one chase intent (FB up, others down).
function makePitcher(B, seed, mixName) {
  const r = mulberry(seed);
  const kinds = MIXES[mixName];
  const shapes = {};
  B.profiles.forEach((p) => { (shapes[p.kind] = shapes[p.kind] || new Set()).add(p.tag); });
  const pitches = kinds.map((k, i) => {
    const sg = 3 + Math.floor(r() * 6), cg = 3 + Math.floor(r() * 6);
    return { name: k + i, kind: k, shape: r() < 0.75 ? pick(r, [...shapes[k]]) : null, rec: { strike_grade: sg, confidence_grade: cg },
      truth: { strike_grade: Math.min(10, Math.max(1, sg + normal(r))), confidence_grade: Math.min(10, Math.max(1, cg + normal(r))) } };
  });
  const calls = [];
  pitches.forEach((p, i) => { calls.push({ p: i, intent: 'strike' }); calls.push({ p: i, intent: p.kind === 'FB' || p.kind === 'SI' || p.kind === 'FC' ? 'chase_up' : 'chase_down' }); });
  // his true mix by count: fastball share and chase share by count group, each jittered per pitcher
  const fbJ = 0.08 * normal(r), chJ = 0.05 * normal(r);
  const offW = pitches.map((p) => (HS_KIND[p.kind] === 'Fastball' ? 0 : 0.5 + r()));
  const fbW = pitches.map((p) => (HS_KIND[p.kind] === 'Fastball' ? 0.5 + r() : 0));
  const mix = {};
  for (const cnt of COUNTS) {
    const g = COUNT_GROUP[cnt];
    const fb = Math.min(0.92, Math.max(0.25, FB_SHARE[g] + fbJ));
    const ch = cnt === '3-0' || cnt === '3-1' ? 0 : Math.min(0.5, Math.max(0, CHASE_SHARE[g] + chJ));
    const sfb = fbW.reduce((a, b) => a + b, 0), soff = offW.reduce((a, b) => a + b, 0);
    const w = calls.map((c) => {
      const pw = soff > 0 ? (HS_KIND[pitches[c.p].kind] === 'Fastball' ? fb * fbW[c.p] / sfb : (1 - fb) * offW[c.p] / soff) : fbW[c.p] / sfb;
      return pw * (c.intent === 'strike' ? 1 - ch : ch);
    });
    const t = w.reduce((a, b) => a + b, 0);
    mix[cnt] = w.map((x) => x / t);
  }
  const oppShare = 0.45 + 0.2 * r();
  return { seed, mixName, pitches, calls, mix, oppShare, hand: 'R' };
}

// A chain model for one side. grades: 'truth' or 'rec'; plant: { p, field, by }; hist: per-kind history summary or null.
function modelFor(P, side, grades, plant, hist, mix, termCache) {
  return {
    side, pitcherHist: hist || null, mix: mix || P.mix, termCache,
    calls: P.calls.map((c) => {
      const pp = P.pitches[c.p];
      const g = Object.assign({}, pp[grades]);
      const pitch = { kind: pp.kind, shape: pp.shape, strike_grade: g.strike_grade, confidence_grade: g.confidence_grade };
      if (plant && plant.p === c.p) {
        if (plant.ratio) {   // the engine's one-grade step as a ratio on his pulled chance (A0 ratio method)
          const t = T.HS_KIND[pp.kind], B = plant.B;
          if (plant.field === 'strike_grade') pitch.ball_mult = Math.exp(-B.grades.g_ball[t] * plant.by);
          else pitch.whiff_mult = Math.exp(B.grades.g_miss[t] * plant.by);
        } else pitch[plant.field] = g[plant.field] + plant.by;   // the grade term is used as written past 10
      }
      return { pitch, intent: c.intent };
    }),
  };
}

// both sides together, weighted by the share of plate appearances against opposite-side hitters
function summaryBoth(B, P, grades, plant, est, caches) {
  const out = {};
  const sides = [['opp', est ? est.oppShare : P.oppShare], ['same', 1 - (est ? est.oppShare : P.oppShare)]];
  for (const [side, w] of sides) {
    const m = modelFor(P, side, grades, plant, est ? est.hist : null, est ? est.mix : null, caches[side]);
    const s = T.summary(B, m);
    for (const k of ['K_pct', 'BB_pct', 'strike_pct', 'runs_per_7', 'pitches_per_pa']) out[k] = (out[k] || 0) + w * s[k];
  }
  return out;
}

// Pitch-by-pitch simulation of plate appearances from the TRUE pitcher, using tables.chances with the real previous
// pitches (both of them: the chain's two-pitches-back gap is part of what the check measures).
function simulate(B, P, nPitches, r, plant, opts) {
  const pas = [];
  let n = 0;
  const truthPitch = P.pitches.map((pp, i) => {
    const g = Object.assign({}, pp.truth);
    if (plant && plant.p === i) g[plant.field] += plant.by;
    return { kind: pp.kind, shape: pp.shape, strike_grade: g.strike_grade, confidence_grade: g.confidence_grade };
  });
  const cache = (opts && opts.cache) || new Map();
  while (n < nPitches) {
    const side = r() < P.oppShare ? 'opp' : 'same';
    let b = 0, s = 0, prev = null, prev2 = null;
    const pitches = [];
    let end = null;
    while (!end) {
      const cnt = b + '-' + s;
      const mix = P.mix[cnt];
      let u = r(), i = 0;
      for (; i < mix.length - 1; i++) { u -= mix[i]; if (u < 0) break; }
      const c = P.calls[i];
      const pk = side + cnt + i + '|' + (prev ? prev.ci + prev.result + prev.count.balls + prev.count.strikes : '-') + '|' + (prev2 ? prev2.ci : '-');
      let ch = cache.get(pk);
      if (!ch) { ch = T.chances(B, truthPitch[c.p], { cnt, side, intent: c.intent, prev, prev2: (opts && opts.noPrev2) || process.env.A0_NO_PREV2 ? null : prev2, replay_ok: true }).P; cache.set(pk, ch); }
      let v = r(), o = 0;
      for (; o < 5; o++) { v -= ch[o]; if (v < 0) break; }
      const res = RES[o];
      pitches.push({ cnt, call: i, kind: P.pitches[c.p].kind, res });
      const nc = nextCount(b, s, res);
      if (nc.indexOf('-') < 0) end = nc;
      else {
        prev2 = prev;
        prev = { ci: i, kind: P.pitches[c.p].kind, shape: P.pitches[c.p].shape, result: res, intent: c.intent, spot: null, count: { balls: b, strikes: s } };
        [b, s] = nc.split('-').map(Number);
      }
    }
    pas.push({ side, pitches, end });
    n += pitches.length;
  }
  return pas;
}

// ---- the estimator (what a projection would compute from his logged pitches)
// history: the engine's contract 2.3 summary by HS kind (O = counts of results, E = sums of the base table rows)
function historyOf(B, P, pas) {
  const by = {};
  for (const pa of pas) for (const x of pa.pitches) {
    const t = HS_KIND[x.kind];
    const h = by[t] || (by[t] = { n: 0, O: [0, 0, 0, 0, 0, 0], E: [0, 0, 0, 0, 0, 0] });
    const A = B.base[x.cnt][t];
    h.n++; h.O[RES.indexOf(x.res)]++;
    for (let o = 0; o < 6; o++) h.E[o] += A[o];
  }
  return { by_kind: by };
}
// his mix by count, each count blended toward his overall mix with 5 pseudo-pitches (decided by the loop)
function mixOf(P, pas, alpha) {
  const a = alpha === undefined ? 5 : alpha;
  const nc = P.calls.length;
  const tot = new Array(nc).fill(0), by = {};
  for (const pa of pas) for (const x of pa.pitches) { tot[x.call]++; (by[x.cnt] = by[x.cnt] || new Array(nc).fill(0))[x.call]++; }
  const T0 = tot.reduce((x, y) => x + y, 0) || 1;
  const overall = tot.map((x) => (x + 0.5) / (T0 + 0.5 * nc));
  const mix = {};
  for (const cnt of COUNTS) {
    const c = by[cnt] || new Array(nc).fill(0);
    const n = c.reduce((x, y) => x + y, 0);
    let w = c.map((x, i) => (x + a * overall[i]) / (n + a));
    if (cnt === '3-0' || cnt === '3-1') { // a chase call is never made at 3-0 / 3-1 (engine hard rule 1)
      w = w.map((x, i) => (P.calls[i].intent === 'strike' ? x : 0));
    }
    const t = w.reduce((x, y) => x + y, 0);
    mix[cnt] = w.map((x) => x / t);
  }
  return mix;
}
function estimateOf(B, P, pas) {
  const opp = pas.filter((p) => p.side === 'opp').length;
  return { hist: historyOf(B, P, pas), mix: mixOf(P, pas), oppShare: (opp + 1) / (pas.length + 2) };
}

module.exports = { mulberry, normal, MIXES, makePitcher, modelFor, summaryBoth, simulate, historyOf, mixOf, estimateOf };
