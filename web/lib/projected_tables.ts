// Projected (analytics A3b): the frozen V1.4 engine's per-pitch chances and the chain through counts, from the bundle's
// own tables, outside the engine. A TypeScript copy of A0's v14/analytics/tables.js (checked there against the engine's
// own explain(): largest difference 0 on 3,000 random situations); A3b checks this copy the same way
// (v14/analytics/a3/check_tables.js) and against an independent Python recompute (recompute_chances.py).
// Read only: the bundle is passed in (web/lib/engine_v14_bundle.json, a byte-for-byte copy of app/engine_v14_bundle.json,
// checked by projected.test.ts). Nothing here changes the engine or the bundle.
//
// The one thing that is not engine math: `ball_mult` / `whiff_mult` on a pitch, a ratio on his ball or whiff chance applied
// AFTER the pull toward his own record (Drew's ruling 5, Dec 17, third set: A0's second method). Absent, the chances are
// the engine's own.

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Bundle = any;
export type Six = number[];
export type HistKind = { n: number; O: Six; E: Six };
export type PitcherHist = { by_kind: Record<string, HistKind> } | null;
export type ProjPitch = { kind: string; shape: string | null; strike_grade: number | null; confidence_grade: number | null; ball_mult?: number; whiff_mult?: number };
export type Prev = { kind: string; shape: string | null; result: string; intent: string; spot: string | null; count: { balls: number; strikes: number } };
export type Ctx = { cnt: string; side?: "same" | "opp"; intent?: string; groups?: { contact: string; eye: string }; pitcherHist?: PitcherHist; hitterHist?: HistKind | null;
  today?: { s: number; n: number } | null; missed?: boolean; late?: boolean; prev?: Prev | null; prev2?: Prev | null; replay_ok?: boolean };

export const HS_KIND: Record<string, string> = { FB: "Fastball", SI: "Fastball", FC: "Fastball", SL: "Slider", CB: "Curveball", CH: "Change-Up" };
export const RES = ["ball", "hbp", "called", "whiff", "foul", "inplay"] as const;
export const COUNTS = ["0-0", "0-1", "0-2", "1-0", "1-1", "1-2", "2-0", "2-1", "2-2", "3-0", "3-1", "3-2"] as const;
const CLIP_LO = 1e-12, CLIP_HI = 1 - 1e-9;
const ZONE_UP: Record<string, 1> = { up: 1, up_in: 1, up_away: 1 };
const AREA: Record<string, Record<string, 1>> = { up: { up: 1, up_in: 1, up_away: 1 }, down: { down: 1, down_in: 1, down_away: 1 }, in: { in: 1, up_in: 1, down_in: 1 },
  away: { away: 1, up_away: 1, down_away: 1 } };

const logit = (p: number) => Math.log(p / (1 - p));
const sig = (x: number) => 1 / (1 + Math.exp(-x));
function rescale(v: number[]) { const t = v.reduce((a, b) => a + b, 0); return v.map((x) => x / t); }
function shiftLogit(p: number, d: number) { const q = Math.min(Math.max(p, CLIP_LO), CLIP_HI); return sig(logit(q) + d); }

function gradeStart(pitch: ProjPitch, t: string, B: Bundle) {
  const r = [1, 1, 1, 1, 1, 1], c = B.grades.center;
  if (pitch.strike_grade != null) r[0] = Math.exp(-B.grades.g_ball[t] * (pitch.strike_grade - c));
  if (pitch.confidence_grade != null) r[3] = Math.exp(B.grades.g_miss[t] * (pitch.confidence_grade - c));
  return r;
}
function pull(start: number[], h: HistKind | null | undefined, k: number[]) {
  if (!h || !(h.n > 0)) return start.slice();
  return start.map((s, o) => s + (h.n / (h.n + k[o])) * (h.O[o] / h.E[o] - s));
}

export function preIntent(B: Bundle, pitch: ProjPitch, ctx: Ctx) {
  const t = HS_KIND[pitch.kind];
  const A = B.base[ctx.cnt][t];
  const rp = pull(gradeStart(pitch, t, B), ctx.pitcherHist && ctx.pitcherHist.by_kind ? ctx.pitcherHist.by_kind[t] : null, B.k);
  if (pitch.ball_mult != null) rp[0] *= pitch.ball_mult;
  if (pitch.whiff_mult != null) rp[3] *= pitch.whiff_mult;
  const g = ctx.groups || { contact: "any", eye: "any" };
  const qc = B.groups.ratio[g.contact], qe = B.groups.ratio[g.eye];
  const rh = pull([qe[0], qe[1], qc[2], qc[3], qc[4], qc[5]], ctx.hitterHist || null, B.k);
  const pulled = rescale(A.map((a: number, o: number) => a * rp[o] * rh[o]));
  const td = ctx.today || { s: 0, n: 0 };
  const m = B.strike_rate[t], L4 = B.settings.today_pseudo;
  const x2 = td.n > 0 ? logit((td.s + L4 * m) / (td.n + L4)) - logit(m) : 0;
  const x4 = ctx.missed ? 1 : 0;
  const x6 = ctx.late && t !== "Fastball" && t !== "other" ? 1 : 0;
  const Q = pulled.slice();
  Q[0] = shiftLogit(pulled[0], B.settings.today_scale * B.pieces.p2_ball * x2);
  Q[3] = shiftLogit(pulled[3], B.pieces.p4_whiff * x4 + B.pieces.p6_whiff * x6);
  return rescale(Q);
}
export function withIntent(B: Bundle, pre: number[], t: string, intent: string, cnt: string) {
  if (intent === "strike") return pre;
  const ratio = B.chase[t][intent][B.count_groups[cnt]];
  return rescale(pre.map((p, o) => p * ratio[o]));
}

const tagOf = (kind: string, shape: string | null | undefined) => (shape == null || shape === "" ? null : kind + " " + shape);
function areasOf(p: Prev) {
  const sp = p.spot || null;
  return { up: !!(sp && AREA.up[sp]) || p.intent === "chase_up", down: !!(sp && AREA.down[sp]) || p.intent === "chase_down",
    in: !!(sp && AREA.in[sp]), away: !!(sp && AREA.away[sp]) || p.intent === "chase_away" };
}
const inList = (l: string[] | null | undefined, x: string) => !l || l.indexOf(x) >= 0;
function setupApplies(T: any, a: ProjPitch, intent: string, ctx: Ctx) {
  const sp = T.setup, pa = T.payoff, p = ctx.prev;
  if (!p || !inList(sp.kinds, p.kind)) return false;
  if (sp.pitches === 2 && !(ctx.prev2 && inList(sp.kinds, ctx.prev2.kind))) return false;
  const ar = areasOf(p);
  if (sp.area === "up" && !ar.up) return false;
  if (sp.area === "in" && !ar.in) return false;
  if (sp.area === "zone_up" && !(p.spot && ZONE_UP[p.spot])) return false;
  if ((sp.strikes !== null || sp.count !== null) && ctx.replay_ok === false) return false;
  if (sp.strikes !== null && p.count.strikes !== sp.strikes) return false;
  if (sp.count !== null && p.count.balls + "-" + p.count.strikes !== sp.count) return false;
  if (sp.result !== null && p.result !== sp.result) return false;
  if (!inList(pa.kinds, a.kind)) return false;
  if (pa.intent !== null && pa.intent !== intent) return false;
  if (pa.count !== null && pa.count !== ctx.cnt) return false;
  if (T.side !== "any" && T.side !== ctx.side) return false;
  if (T.kind === "bonus") {
    const ct = tagOf(a.kind, a.shape), pt = tagOf(p.kind, p.shape);
    if (!ct) return false;
    return T.pairs.some((q: any) => (q.setup === null || q.setup === pt) && q.payoff === ct && (q.side === "any" || q.side === ctx.side));
  }
  return true;
}
function profileApplies(P: any, a: ProjPitch, intent: string, ctx: Ctx) {
  if (P.kind !== a.kind || P.tag !== a.shape || !a.shape) return false;
  if (P.applies === "platoon") return P.side === ctx.side;
  if (P.applies === "chase") return P.intent === intent;
  return false;   // location terms are in the bundle but not used by the engine (contract rev 17)
}
export function terms(B: Bundle, a: ProjPitch, intent: string, ctx: Ctx) {
  const ratio = [1, 1, 1, 1, 1, 1], ids: string[] = [];
  let ip = 0;
  for (const T of B.setups) if (setupApplies(T, a, intent, ctx)) { ids.push(T.id); for (let o = 0; o < 6; o++) ratio[o] *= T.ratio[o]; ip += T.inplay_runs; }
  for (const P of B.profiles) if (profileApplies(P, a, intent, ctx)) { ids.push(P.id); for (let o = 0; o < 6; o++) ratio[o] *= P.ratio[o]; ip += P.inplay_runs; }
  return { ids, ratio, ip_runs: ip };
}
/** one call's six chances [ball, hbp, called, whiff, foul, inplay] */
export function chances(B: Bundle, pitch: ProjPitch, ctx: Ctx) {
  const t = HS_KIND[pitch.kind];
  const intent = ctx.intent || "strike";
  const P = withIntent(B, preIntent(B, pitch, ctx), t, intent, ctx.cnt);
  const tm = terms(B, pitch, intent, ctx);
  return { P: tm.ids.length ? rescale(P.map((p, o) => p * tm.ratio[o])) : P, terms: tm.ids, kind: t };
}

// ---------------------------------------------------------------- the chain (one pitcher against one hitter side)
export type Model = { side: "same" | "opp"; pitcherHist: PitcherHist; calls: { pitch: ProjPitch; intent: string }[]; mix: Record<string, number[]>; termCache?: Map<string, { ids: string[]; ratio: number[] }> };
export function nextCount(b: number, s: number, r: string) {
  if (r === "ball") return b === 3 ? "BB" : b + 1 + "-" + s;
  if (r === "hbp") return "HBP";
  if (r === "called" || r === "whiff") return s === 2 ? "K" : b + "-" + (s + 1);
  if (r === "foul") return b + "-" + Math.min(2, s + 1);
  return "IP";
}
type ByCount = Record<string, { pitches: number; strikes: number; balls: number }>;
export type PA = { K: number; BB: number; HBP: number; IP: number; pitches: number; strikes: number; byCount: ByCount };
/** Exact forward chain of one plate appearance (A0's chainPA, with numbered states instead of string keys). The state
 * is (count, previous call, its result, the previous count), so every setup term except the two that look two pitches
 * back can apply. The shared term cache is keyed by what a call is (family, shape, intent), never by its place in the
 * list, so models with different call lists can share it. */
export function chainPA(B: Bundle, model: Model): PA {
  const C = model.calls.length, NC = COUNTS.length, S = 1 + C * 6 * NC;
  const cIx: Record<string, number> = {}; COUNTS.forEach((c, k) => { cIx[c] = k; });
  const base = COUNTS.map((cnt) => model.calls.map((c) => withIntent(B, preIntent(B, c.pitch, { cnt, pitcherHist: model.pitcherHist || null }), HS_KIND[c.pitch.kind], c.intent, cnt)));
  const sig = model.calls.map((c) => `${c.pitch.kind}/${c.pitch.shape ?? ""}/${c.intent}`);
  const tc = model.termCache || (model.termCache = new Map());
  // the terms by numbered state, kept with the shared cache for this exact call list (they never depend on grades or
  // history), so a second chain on the same calls does no lookups by name
  const arrKey = "#arr#" + sig.join(",");
  type TM = { ids: string[]; ratio: number[] };
  const tcAny = tc as unknown as Map<string, TM | (TM | undefined)[]>;
  let byState = tcAny.get(arrKey) as (TM | undefined)[] | undefined;
  if (!byState) { byState = new Array(NC * C * S); tcAny.set(arrKey, byState); }
  const local: (number[] | undefined)[] = new Array(NC * C * S);
  const prevOf = (st: number): Prev | null => {
    if (st === 0) return null;
    const x = st - 1, pc = x % NC, o = Math.floor(x / NC) % 6, i = Math.floor(x / NC / 6), [b, s] = COUNTS[pc].split("-").map(Number), c = model.calls[i];
    return { kind: c.pitch.kind, shape: c.pitch.shape, result: RES[o], intent: c.intent, spot: null, count: { balls: b, strikes: s } };
  };
  const getP = (ci: number, i: number, st: number) => {
    const k = (ci * C + i) * S + st;
    let v = local[k];
    if (!v) {
      const P = base[ci][i];
      let tm = byState![k];
      if (!tm) {
        let tk = "S" + COUNTS[ci] + "#" + sig[i] + "#";
        if (st !== 0) { const x = st - 1; tk += sig[Math.floor(x / NC / 6)] + "|" + RES[Math.floor(x / NC) % 6] + "@" + COUNTS[x % NC]; }
        tm = tc.get(tk);
        if (!tm) { const c = model.calls[i]; tm = terms(B, c.pitch, c.intent, { cnt: COUNTS[ci], side: model.side, prev: prevOf(st), prev2: null, replay_ok: true }); tc.set(tk, tm); }
        byState![k] = tm;
      }
      v = tm.ids.length ? rescale(P.map((p, o) => p * tm!.ratio[o])) : P;
      local[k] = v;
    }
    return v;
  };
  // where each (count, result) goes: next count index, or -1 K, -2 BB, -3 HBP, -4 in play
  const dest: number[][] = COUNTS.map((cnt) => { const [b, s] = cnt.split("-").map(Number);
    return RES.map((r) => { const nc = nextCount(b, s, r); return nc === "K" ? -1 : nc === "BB" ? -2 : nc === "HBP" ? -3 : nc === "IP" ? -4 : cIx[nc]; }); });
  let cur: (Float64Array | null)[] = new Array(NC).fill(null);
  cur[0] = new Float64Array(S); cur[0][0] = 1;
  const out: PA = { K: 0, BB: 0, HBP: 0, IP: 0, pitches: 0, strikes: 0, byCount: {} };
  for (let step = 0; step < 60; step++) {
    let any = false;
    const next: (Float64Array | null)[] = new Array(NC).fill(null);
    for (let ci = 0; ci < NC; ci++) {
      const w0 = cur[ci];
      if (!w0) continue;
      const mix = model.mix[COUNTS[ci]], d = dest[ci];
      let bc = out.byCount[COUNTS[ci]];
      for (let st = 0; st < S; st++) {
        const ws = w0[st];
        if (!(ws >= 1e-14)) continue;
        for (let i = 0; i < C; i++) {
          const wi = ws * mix[i];
          if (!(wi > 0)) continue;
          any = true;
          const P = getP(ci, i, st);
          out.pitches += wi;
          if (!bc) bc = out.byCount[COUNTS[ci]] = { pitches: 0, strikes: 0, balls: 0 };
          bc.pitches += wi;
          for (let o = 0; o < 6; o++) {
            const w = wi * P[o];
            if (o >= 2) { out.strikes += w; bc.strikes += w; } else if (o === 0) bc.balls += w;
            const nx = d[o];
            if (nx === -1) out.K += w; else if (nx === -2) out.BB += w; else if (nx === -3) out.HBP += w; else if (nx === -4) out.IP += w;
            else { const arr = next[nx] || (next[nx] = new Float64Array(S)); arr[1 + (i * 6 + o) * NC + ci] += w; }
          }
        }
      }
    }
    cur = next;
    if (!any) break;
  }
  return out;
}

function meanDist(d: number[]) { let v = 0; for (let r = 0; r < d.length; r++) v += r * d[r]; return v; }
/** runs per 7 innings from the per-plate-appearance chances; a ball in play is valued by the bundle's own rest-of-inning
 * run table (runs.Dinplay, hitter group "any"), as the engine values it */
// the bundle's mean runs after a ball in play, by outs and bases (state m = first + 2 second + 4 third), read once per bundle
const vipCache = new WeakMap<object, Float64Array>();
function vipOf(B: Bundle) {
  let v = vipCache.get(B);
  if (!v) {
    v = new Float64Array(24);
    for (let o = 0; o < 3; o++) for (let m = 0; m < 8; m++) v[o * 8 + m] = meanDist(B.runs.Dinplay[o + "|" + (m & 1 ? "1" : "0") + (m & 2 ? "1" : "0") + (m & 4 ? "1" : "0") + "|any"]);
    vipCache.set(B, v);
  }
  return v;
}
// a walk: bases after it and runs forced in, by state
const WALK: [number, number][] = Array.from({ length: 8 }, (_, m) => { const f = !!(m & 1), s = !!(m & 2), t = !!(m & 4);
  const bs = !f ? [true, s, t] : !s ? [true, true, t] : !t ? [true, true, true] : [true, true, true];
  return [(bs[0] ? 1 : 0) + (bs[1] ? 2 : 0) + (bs[2] ? 4 : 0), f && s && t ? 1 : 0]; });
/** runs per 7 innings from the per-plate-appearance chances; a ball in play is valued by the bundle's own rest-of-inning
 * run table (runs.Dinplay, hitter group "any"), as the engine values it. The same 400 sweeps in the same order as A0's
 * tables.js runsPer7, on numbered states. */
export function runsPer7(B: Bundle, pa: PA) {
  const tot = pa.K + pa.BB + pa.HBP + pa.IP;
  const k = pa.K / tot, w = (pa.BB + pa.HBP) / tot, ip = pa.IP / tot;
  const vip = vipOf(B), V = new Float64Array(24);
  for (let o = 2; o >= 0; o--) {
    for (let it = 0; it < 400; it++) {
      for (let m = 0; m < 8; m++) {
        const after = o + 1 < 3 ? V[(o + 1) * 8 + m] : 0;
        const [wb, wr] = WALK[m];
        V[o * 8 + m] = k * after + w * (wr + V[o * 8 + wb]) + ip * vip[o * 8 + m];
      }
    }
  }
  return 7 * V[0];
}

/** A0 q2_quality.py: a ball in play is a hit 34.84% of the time (HS 2022 fit; 36.74% in 2023), the one number outside the bundle */
export const HIT_ON_BIP = 0.3484;
export type Summary = { K_pct: number; BB_pct: number; strike_pct: number; quality_strike_pct: number; runs_per_7: number; raw: PA };
export function summary(B: Bundle, model: Model): Summary {
  const pa = chainPA(B, model);
  const tot = pa.K + pa.BB + pa.HBP + pa.IP;
  return { K_pct: pa.K / tot, BB_pct: pa.BB / tot, strike_pct: pa.strikes / pa.pitches, quality_strike_pct: (pa.strikes - pa.IP * HIT_ON_BIP) / pa.pitches, runs_per_7: runsPer7(B, pa), raw: pa };
}
