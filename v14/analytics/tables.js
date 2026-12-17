// A0 question 2: the engine's per-pitch chances from the bundle's own tables, outside the engine (read-only).
// Reads app/engine_v14_bundle.json only. Does NOT import app/engine_v14.js (the check script compares against it).
//
//   chances(B, pitch, ctx)  -> six chances [ball, hbp, called, whiff, foul, inplay] for one call
//     pitch: { kind: FB|SI|FC|SL|CB|CH, shape, strike_grade, confidence_grade }
//     ctx:   { cnt: '2-1', side: 'same'|'opp', intent: 'strike'|'chase_*', groups: {contact, eye} (default 'any'),
//              pitcherHist: {by_kind:{<HS kind>:{n,O[6],E[6]}}} | null, hitterHist: {n,O,E} | null,
//              today: {s,n} | null, missed: bool, late: bool,
//              prev: {kind, shape, result, intent, spot, count:{balls,strikes}} | null, prev2: same | null }
//   chainPA(B, model)        -> per-plate-appearance chain (K, BB, HBP, in play, pitches, strikes) with setups
//   runsPer7(B, pa)          -> expected runs per 7 innings from the PA outcome chances and the bundle's run tables
'use strict';
const fs = require('fs');
const path = require('path');

const HS_KIND = { FB: 'Fastball', SI: 'Fastball', FC: 'Fastball', SL: 'Slider', CB: 'Curveball', CH: 'Change-Up' };
const CLIP_LO = 1e-12, CLIP_HI = 1 - 1e-9;
const FASTBALLS = { FB: 1, SI: 1, FC: 1 };
const SPEED_EXEMPT = { 'CH firm': 1, 'CB power': 1 };
const MOVE = { FB: ['up', 'arm'], SI: ['down', 'arm'], FC: ['up', 'glove'], SL: ['down', 'glove'], CB: ['down', 'glove'], CH: ['down', 'arm'] };
const MOVE_TAG = { 'FB cuts': [null, 'glove'], 'FB straight': [null, ''], 'SI two-seam': ['up', null], 'FC big': ['down', null],
  'SL gyro': [null, ''], 'CB 12-6': [null, ''] };
const ZONE_UP = { up: 1, up_in: 1, up_away: 1 };
const AREA = { up: { up: 1, up_in: 1, up_away: 1 }, down: { down: 1, down_in: 1, down_away: 1 }, in: { in: 1, up_in: 1, down_in: 1 },
  away: { away: 1, up_away: 1, down_away: 1 } };
const RES = ['ball', 'hbp', 'called', 'whiff', 'foul', 'inplay'];

function loadBundle(p) {
  return JSON.parse(fs.readFileSync(p || path.join(__dirname, '..', '..', 'app', 'engine_v14_bundle.json'), 'utf8'));
}
const logit = (p) => Math.log(p / (1 - p));
const sig = (x) => 1 / (1 + Math.exp(-x));
function rescale(v) { const t = v.reduce((a, b) => a + b, 0); return v.map((x) => x / t); }
function shiftLogit(p, d) { const q = Math.min(Math.max(p, CLIP_LO), CLIP_HI); return sig(logit(q) + d); }

// grade terms: strike grade on the ball chance, confidence grade on the whiff chance (bundle.grades)
function gradeStart(pitch, t, B) {
  const r = [1, 1, 1, 1, 1, 1], c = B.grades.center;
  if (pitch.strike_grade != null) r[0] = Math.exp(-B.grades.g_ball[t] * (pitch.strike_grade - c));
  if (pitch.confidence_grade != null) r[3] = Math.exp(B.grades.g_miss[t] * (pitch.confidence_grade - c));
  return r;
}
function pull(start, h, k) {
  if (!h || !(h.n > 0)) return start.slice();
  return start.map((s, o) => s + (h.n / (h.n + k[o])) * (h.O[o] / h.E[o] - s));
}

// steps 1-3 (base, grade, pitcher and hitter pull, today / missed / late), before intent
function preIntent(B, pitch, ctx) {
  const t = HS_KIND[pitch.kind];
  const A = B.base[ctx.cnt][t];
  const rp = pull(gradeStart(pitch, t, B), ctx.pitcherHist && ctx.pitcherHist.by_kind ? ctx.pitcherHist.by_kind[t] : null, B.k);
  // A0 projection levers (not engine inputs): a ratio on his pulled ball / whiff chance, applied after the pull toward
  // his history. Absent = 1, so the engine's chances are unchanged (check_q2_tables.js).
  if (pitch.ball_mult != null) rp[0] *= pitch.ball_mult;
  if (pitch.whiff_mult != null) rp[3] *= pitch.whiff_mult;
  const g = ctx.groups || { contact: 'any', eye: 'any' };
  const qc = B.groups.ratio[g.contact], qe = B.groups.ratio[g.eye];
  const rh = pull([qe[0], qe[1], qc[2], qc[3], qc[4], qc[5]], ctx.hitterHist || null, B.k);
  const pulled = rescale(A.map((a, o) => a * rp[o] * rh[o]));
  const td = ctx.today || { s: 0, n: 0 };
  const m = B.strike_rate[t], L4 = B.settings.today_pseudo;
  const x2 = td.n > 0 ? logit((td.s + L4 * m) / (td.n + L4)) - logit(m) : 0;
  const x4 = ctx.missed ? 1 : 0;
  const x6 = ctx.late && t !== 'Fastball' && t !== 'other' ? 1 : 0;
  const Q = pulled.slice();
  Q[0] = shiftLogit(pulled[0], B.settings.today_scale * B.pieces.p2_ball * x2);
  Q[3] = shiftLogit(pulled[3], B.pieces.p4_whiff * x4 + B.pieces.p6_whiff * x6);
  return rescale(Q);
}

function withIntent(B, pre, t, intent, cnt) {
  if (intent === 'strike') return pre;
  const ratio = B.chase[t][intent][B.count_groups[cnt]];
  return rescale(pre.map((p, o) => p * ratio[o]));
}

// ---- setup and profile terms (bundle.setups, bundle.profiles)
const tagOf = (kind, shape) => (shape == null || shape === '') ? null : kind + ' ' + shape;
function movement(kind, shape) {
  const m = MOVE[kind].slice(), t = MOVE_TAG[tagOf(kind, shape)];
  if (t) { if (t[0] !== null) m[0] = t[0]; if (t[1] !== null) m[1] = t[1]; }
  return { v: m[0], h: m[1] || null };
}
function contrast(x, y) {
  const fx = !!FASTBALLS[x.kind], fy = !!FASTBALLS[y.kind];
  if (fx !== fy) { const off = fx ? y : x; if (!SPEED_EXEMPT[tagOf(off.kind, off.shape)]) return true; }
  const mx = movement(x.kind, x.shape), my = movement(y.kind, y.shape);
  return mx.v !== my.v || (mx.h !== null && my.h !== null && mx.h !== my.h);
}
function areasOf(p) {
  const sp = p.spot || null;
  return { up: !!(sp && AREA.up[sp]) || p.intent === 'chase_up', down: !!(sp && AREA.down[sp]) || p.intent === 'chase_down',
    in: !!(sp && AREA.in[sp]), away: !!(sp && AREA.away[sp]) || p.intent === 'chase_away' };
}
const inList = (l, x) => !l || l.indexOf(x) >= 0;
function setupApplies(T, a, intent, ctx) {
  const sp = T.setup, pa = T.payoff, p = ctx.prev;
  if (!p || !inList(sp.kinds, p.kind)) return false;
  if (sp.pitches === 2 && !(ctx.prev2 && inList(sp.kinds, ctx.prev2.kind))) return false;
  const ar = areasOf(p);
  if (sp.area === 'up' && !ar.up) return false;
  if (sp.area === 'in' && !ar.in) return false;
  if (sp.area === 'zone_up' && !(p.spot && ZONE_UP[p.spot])) return false;
  if ((sp.strikes !== null || sp.count !== null) && ctx.replay_ok === false) return false;
  if (sp.strikes !== null && p.count.strikes !== sp.strikes) return false;
  if (sp.count !== null && (p.count.balls + '-' + p.count.strikes) !== sp.count) return false;
  if (sp.result !== null && p.result !== sp.result) return false;
  if (!inList(pa.kinds, a.kind)) return false;
  if (pa.intent !== null && pa.intent !== intent) return false;
  if (pa.count !== null && pa.count !== ctx.cnt) return false;
  if (T.side !== 'any' && T.side !== ctx.side) return false;
  if (T.kind === 'bonus') {
    const ct = tagOf(a.kind, a.shape), pt = tagOf(p.kind, p.shape);
    if (!ct) return false;
    return T.pairs.some((q) => (q.setup === null || q.setup === pt) && q.payoff === ct && (q.side === 'any' || q.side === ctx.side));
  }
  return true;
}
function profileApplies(P, a, intent, ctx) {
  if (P.kind !== a.kind || P.tag !== a.shape || !a.shape) return false;
  if (P.applies === 'platoon') return P.side === ctx.side;
  if (P.applies === 'chase') return P.intent === intent;
  return false;   // location terms are in the bundle but not used by the engine (contract rev 17)
}
function terms(B, a, intent, ctx) {
  const ratio = [1, 1, 1, 1, 1, 1], ids = [];
  let ip = 0;
  for (const T of B.setups) if (setupApplies(T, a, intent, ctx)) { ids.push(T.id); for (let o = 0; o < 6; o++) ratio[o] *= T.ratio[o]; ip += T.inplay_runs; }
  for (const P of B.profiles) if (profileApplies(P, a, intent, ctx)) { ids.push(P.id); for (let o = 0; o < 6; o++) ratio[o] *= P.ratio[o]; ip += P.inplay_runs; }
  return { ids, ratio, ip_runs: ip };
}

function chances(B, pitch, ctx) {
  const t = HS_KIND[pitch.kind];
  const intent = ctx.intent || 'strike';
  const P = withIntent(B, preIntent(B, pitch, ctx), t, intent, ctx.cnt);
  const tm = terms(B, pitch, intent, ctx);
  return { P: tm.ids.length ? rescale(P.map((p, o) => p * tm.ratio[o])) : P, terms: tm.ids, kind: t };
}

// ---- chaining. A "model" is one pitcher vs one hitter side:
//   calls: [{ pitch: {kind, shape, strike_grade, confidence_grade}, intent }]
//   mix:   { '<cnt>': [share per call] }  (his own mix by count; shares sum to 1)
//   side, pitcherHist (engine-style history summary, may be null)
// The chain state is (count, previous call, previous result): every setup term except the two that look two pitches
// back (one base, one bonus) can apply. Today's record, missed-before and late-on-the-fastball are in-game pieces and are
// left at zero for a projection.
const COUNTS = ['0-0', '0-1', '0-2', '1-0', '1-1', '1-2', '2-0', '2-1', '2-2', '3-0', '3-1', '3-2'];
function nextCount(b, s, r) {
  if (r === 'ball') return b === 3 ? 'BB' : (b + 1) + '-' + s;
  if (r === 'hbp') return 'HBP';
  if (r === 'called' || r === 'whiff') return s === 2 ? 'K' : b + '-' + (s + 1);
  if (r === 'foul') return b + '-' + Math.min(2, s + 1);
  return 'IP';
}

// P table: P[cnt][prevKey][callIdx] = six chances. prevKey = 'none' or `${callIdx}|${result}`
function chanceTable(B, model, opt) {
  const useSetups = !(opt && opt.noSetups);
  const tab = {};
  const prevKeys = ['none'];
  model.calls.forEach((c, i) => RES.forEach((r) => prevKeys.push(i + '|' + r)));
  // previous pitch's count is needed for two setup terms (strikes, count): it is determined by (cnt, result) only up to
  // ambiguity, so the chain carries it per (cnt, prevKey) through `prevCount` (see chainPA).
  for (const cnt of COUNTS) {
    tab[cnt] = {};
    const base = model.calls.map((c) => {
      const t = HS_KIND[c.pitch.kind];
      return withIntent(B, preIntent(B, c.pitch, { cnt, pitcherHist: model.pitcherHist || null }), t, c.intent, cnt);
    });
    tab[cnt].base = base;
  }
  return { tab, prevKeys, useSetups };
}

// The setup and profile terms depend only on the arsenal's kinds and shapes, the side, the count and the previous call,
// never on grades or history, so they are cached on model.termCache (shared by clones of one pitcher-side).
function callP(B, model, T, cnt, i, prev, key) {
  const c = model.calls[i];
  const P = T.tab[cnt].base[i];
  const tc = model.termCache || (model.termCache = new Map());
  const k = (T.useSetups ? 'S' : 'N') + cnt + '#' + i + '#' + key;
  let tm = tc.get(k);
  if (!tm) {
    tm = T.useSetups ? terms(B, c.pitch, c.intent, { cnt, side: model.side, prev, prev2: null, replay_ok: true })
      : terms(B, c.pitch, c.intent, { cnt, side: model.side, prev: null, prev2: null });   // profile terms need no previous pitch
    tc.set(k, tm);
  }
  return tm.ids.length ? rescale(P.map((p, o) => p * tm.ratio[o])) : P;
}

// Exact forward chain of one plate appearance. Returns { K, BB, HBP, IP, pitches, strikes, inplay_runs_adj }.
function chainPA(B, model, opt) {
  const T = chanceTable(B, model, opt);
  const cache = new Map();
  const getP = (cnt, i, prevObj, key) => {
    const k = cnt + '#' + i + '#' + key;
    let v = cache.get(k);
    if (!v) { v = callP(B, model, T, cnt, i, prevObj, key); cache.set(k, v); }
    return v;
  };
  // state: cnt -> Map(prevKey -> {w, prev})
  let frontier = new Map([['0-0', new Map([['none', { w: 1, prev: null }]])]]);
  const out = { K: 0, BB: 0, HBP: 0, IP: 0, pitches: 0, strikes: 0, byCount: {} };
  for (let step = 0; step < 60 && frontier.size; step++) {
    const next = new Map();
    for (const [cnt, m] of frontier) {
      const [b, s] = cnt.split('-').map(Number);
      const mix = model.mix[cnt];
      for (const [key, st] of m) {
        if (st.w < 1e-14) continue;
        for (let i = 0; i < model.calls.length; i++) {
          const wi = st.w * mix[i];
          if (!(wi > 0)) continue;
          const P = getP(cnt, i, st.prev, key);
          out.pitches += wi;
          const bc = out.byCount[cnt] || (out.byCount[cnt] = { pitches: 0, strikes: 0, balls: 0 });
          bc.pitches += wi;
          for (let o = 0; o < 6; o++) {
            const w = wi * P[o];
            if (o >= 2) { out.strikes += w; bc.strikes += w; } else if (o === 0) bc.balls += w;
            const nc = nextCount(b, s, RES[o]);
            if (nc === 'K') out.K += w; else if (nc === 'BB') out.BB += w; else if (nc === 'HBP') out.HBP += w;
            else if (nc === 'IP') out.IP += w;
            else {
              const c = model.calls[i];
              const pk = i + '|' + RES[o];
              const prev = { kind: c.pitch.kind, shape: c.pitch.shape, result: RES[o], intent: c.intent, spot: null, count: { balls: b, strikes: s } };
              let nm = next.get(nc); if (!nm) { nm = new Map(); next.set(nc, nm); }
              // the same prevKey from two different counts would differ only in prev.count; keep them apart
              const k2 = pk + '@' + cnt;
              const e = nm.get(k2);
              if (e) e.w += w; else nm.set(k2, { w, prev });
            }
          }
        }
      }
    }
    frontier = next;
  }
  return out;
}

// Runs per 7 innings. Per-PA chances from chainPA; base-out chain; a ball in play is valued by the bundle's own
// rest-of-inning run table after a ball in play (runs.Dinplay, hitter group 'any'), as the engine values it.
function meanDist(d) { let v = 0; for (let r = 0; r < d.length; r++) v += r * d[r]; return v; }
function runsPer7(B, pa, group) {
  const g = group || 'any';
  const pK = pa.K, pW = pa.BB + pa.HBP, pI = pa.IP;
  const tot = pK + pW + pI;
  const k = pK / tot, w = pW / tot, ip = pI / tot;
  const bkey = (bs) => bs.map((x) => (x ? '1' : '0')).join('');
  const walk = (bs) => (!bs[0] ? [[true, bs[1], bs[2]], 0] : !bs[1] ? [[true, true, bs[2]], 0] : !bs[2] ? [[true, true, true], 0] : [[true, true, true], 1]);
  const states = [];
  for (let m = 0; m < 8; m++) states.push([!!(m & 1), !!(m & 2), !!(m & 4)]);
  const V = {};
  for (let o = 2; o >= 0; o--) {
    for (const bs of states) V[o + '|' + bkey(bs)] = 0;
    for (let it = 0; it < 400; it++) {
      for (const bs of states) {
        const after = o + 1 < 3 ? V[(o + 1) + '|' + bkey(bs)] : 0;
        const [wb, wr] = walk(bs);
        const vIP = meanDist(B.runs.Dinplay[o + '|' + bkey(bs) + '|' + g]);
        V[o + '|' + bkey(bs)] = k * after + w * (wr + V[o + '|' + bkey(wb)]) + ip * vIP;
      }
    }
  }
  return 7 * V['0|000'];
}

function summary(B, model, opt) {
  const pa = chainPA(B, model, opt);
  const tot = pa.K + pa.BB + pa.HBP + pa.IP;
  // quality strike % (chained): strikes minus balls in play that become hits; one HS hit chance on a ball in play
  // (q2_quality.py: 0.3484, HS 2022 fit; 0.3674 in 2023), since the bundle has no hit / out split
  const hit = opt && opt.hitOnBip != null ? opt.hitOnBip : 0.3484;
  return { K_pct: pa.K / tot, BB_pct: pa.BB / tot, strike_pct: pa.strikes / pa.pitches, pitches_per_pa: pa.pitches / tot,
    quality_strike_pct: (pa.strikes - pa.IP * hit) / pa.pitches,
    inplay_per_pitch: pa.IP / pa.pitches, runs_per_7: runsPer7(B, pa), mass: tot, raw: pa };
}

module.exports = { loadBundle, chances, preIntent, withIntent, terms, chainPA, runsPer7, summary, HS_KIND, COUNTS, RES, nextCount };
