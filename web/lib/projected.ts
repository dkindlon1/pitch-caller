// Projected v1 (analytics A3b; docs/PLAN_analytics_expansion_2026-12-16.md sections 4 "Projected" and 6, with the A0 report
// and Drew's rulings of Dec 17, third set). Pure: no database, no page. The background job (A3c) calls `project` and caches
// the result; the dashboard only reads that cache.
//
// For one pitcher's own logged game pitches, in the situations he faced:
//   1. read his record the engine's way: a history summary by pitch family (the engine's pull toward his own pitches),
//      his mix of calls (pitch and intent) by count, and his share of opposite-side hitters;
//   2. change one thing on one pitch: command (strike grade +1), missing bats (confidence grade +1), or for a fastball
//      +2 mph. Command and missing bats are the engine's own one-grade step applied AFTER the pull toward his record
//      (ruling 5, A0's second method); +2 mph is A0's HS association (2022 fit, 2023 check), a whiff ratio;
//   3. re-compute each call's chances with the engine's own tables (projected_tables.ts, read only) and chain them through
//      counts and plate appearances with his own mix: strikeouts, walks, strike %, quality strike % and runs per 7;
//   4. a range for each change: 200 resamples of his plate appearances, each with his recorded grades moved by the coach's
//      grade-entry error and, for +2 mph, the association's own spread; the 10th to 90th percentile widened (or narrowed)
//      by a smooth function of his pitch count, fitted on simulated pitchers so the range holds the true change about 80%
//      of the time (third set ruling 7, fourth set rulings 1 and 4; v14/analytics/a3/PASS_RULES_a3b_recal.md).
// Minimums (ruling 6): command from 50 pitches of that pitch, missing bats from 100, "early" until double that. Under its
// minimum a lever carries its count and nothing else: no number is computed for it at all.
// Every result carries its range, its sample and an evidence label ("measured" or "HS data"), nothing else. There is no
// "clear" label anywhere. HS/travel only (ruling 8): the caller passes only HS/travel teams.
import { COUNTS, HS_KIND, RES, summary, type Bundle, type Model, type PitcherHist, type ProjPitch, type Summary } from "./projected_tables.ts";

export const MODEL_VERSION = "projected-v1";
export type Res = (typeof RES)[number];
export type ArsenalPitch = { id: string; name: string; kind: string; shape?: string | null; strike_grade?: number | null; confidence_grade?: number | null };
/** one logged game pitch: its plate appearance (any id shared by the pitches of one at-bat), count before it, hitter side
 * against him, called intent (strike or a chase), and result in the engine's words */
export type ProjRow = { pa: string; pitch_id: string; cnt: string; side: "same" | "opp"; intent: string; res: Res };
export type LeverKey = "command" | "missing_bats" | "velocity";
export type MetricKey = "runs_per_7" | "K_pct" | "BB_pct" | "strike_pct" | "quality_strike_pct";
export const METRICS: MetricKey[] = ["runs_per_7", "K_pct", "BB_pct", "strike_pct", "quality_strike_pct"];
export type Range = { mid: number; lo: number; hi: number };
export type CountGain = { cnt: string; share: number };
export type LeverResult = {
  lever: LeverKey; pitch_id: string; pitch: string; kind: string; n: number; min: number; status: "not enough yet" | "early" | "shown";
  evidence: "measured" | "HS data"; ranges: Record<MetricKey, Range> | null; coverage: Coverage | null; counts: CountGain[] | null; top: string[] | null;
};
export type Projection = { model: string; pitches: number; pas: number; levers: LeverResult[]; biggest: { lever: LeverKey; pitch_id: string } | null; resamples: number };

export const MIN: Record<LeverKey, number> = { command: 50, missing_bats: 100, velocity: 100 };
export const EARLY_UNTIL = (l: LeverKey) => 2 * MIN[l];
/** A0 q5_plus2.txt: whiffs per swing on the fastball 23.0% at his norm, +2.1 points at +2 mph; +1.85 to +2.47 by fit choice */
export const VELO = { base: 23.0, points: 2.1, lo: 1.85, hi: 2.47 };
const Z80 = 1.2815515655446004;
/** the widening of the 10th-90th percentile, a smooth function of n (the pitches of that pitch; Drew's fourth set, ruling
 * 1): W(n) = exp(a + b ln(n / 100)), n held between the lever's minimum and 400 (the curve isn't extended past what was
 * fitted). One (a, b) per lever and measure, fitted on simulated pitchers (PASS_RULES_a3b_recal.md; fit seeds 400000 to
 * 400699, v14/analytics/a3/out/a3b_fit_summary.txt). Velocity is never narrowed: W = 1 (ruling 4). */
export type Curve = { a: number; b: number };
export const WIDEN_CURVE: Record<"command" | "missing_bats", Record<MetricKey, Curve>> = {
  command: { runs_per_7: { a: 0.134, b: 0.102 }, K_pct: { a: 0.12, b: 0.018 }, BB_pct: { a: 0.13, b: 0.098 }, strike_pct: { a: 0.06, b: 0.052 }, quality_strike_pct: { a: 0.054, b: 0.046 } },
  missing_bats: { runs_per_7: { a: 0.128, b: 0.022 }, K_pct: { a: 0.15, b: -0.02 }, BB_pct: { a: 0.16, b: 0.008 }, strike_pct: { a: 0.122, b: 0.054 }, quality_strike_pct: { a: 0.112, b: 0.05 } },
};
export const N_MAX = 400;
export const RESAMPLES = 200, SEED = 20261217;   // the defaults project() uses (part of the cache key)
export const curveAt = (c: Curve, n: number, min: number) => Math.exp(c.a + c.b * Math.log(Math.min(N_MAX, Math.max(min, n)) / 100));
export type WidenFn = (lever: LeverKey, k: MetricKey, n: number) => number;
export const widenAt: WidenFn = (lever, k, n) => lever === "velocity" ? 1 : curveAt(WIDEN_CURVE[lever][k], n, MIN[lever]);
// Measured coverage on the A3b-recal verify set (1,100 fresh pitchers; out/a3b_reverify_summary.txt), as a range across
// sizes, in Drew's figures (fifth set, ruling 3). Shown only on the "How we estimate this" sheet, never on the card face.
export type Coverage = { lo: number; hi: number; tested_to: number };
export const MEASURED_COVERAGE: Record<LeverKey, Coverage> = {
  command: { lo: 78, hi: 85, tested_to: 400 }, missing_bats: { lo: 78, hi: 85, tested_to: 400 }, velocity: { lo: 79, hi: 88, tested_to: 400 } };

// ---------------------------------------------------------------- random numbers (fixed seed: the same input gives the same output)
export function mulberry(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function normal(r: () => number) { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function quantile(a: number[], p: number) { const s = a.slice().sort((x, y) => x - y); const k = (s.length - 1) * p, lo = Math.floor(k); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (k - lo); }

// ---------------------------------------------------------------- his record, the engine's way
export type Call = { pitch: number; intent: string };
export type Record_ = { hist: PitcherHist; mix: Record<string, number[]>; oppShare: number };
const INTENTS = new Set(["strike", "chase_up", "chase_down", "chase_away"]);
/** the rows the projection can use: a pitch in his arsenal with a pitch family the engine knows, a real count, a known
 * intent and result. The rest are left out and counted. */
export function usable(arsenal: ArsenalPitch[], rows: ProjRow[]) {
  const ok = new Set(arsenal.filter((p) => HS_KIND[p.kind]).map((p) => p.id));
  return rows.filter((r) => ok.has(r.pitch_id) && (COUNTS as readonly string[]).includes(r.cnt) && INTENTS.has(r.intent) && (RES as readonly string[]).includes(r.res) && (r.side === "same" || r.side === "opp"));
}
/** the calls: every pitch he can throw for a strike, plus each chase he was called for (fixed from all his pitches) */
export function callsOf(pitches: ArsenalPitch[], rows: ProjRow[]): Call[] {
  const out: Call[] = [];
  pitches.forEach((p, i) => {
    out.push({ pitch: i, intent: "strike" });
    for (const it of ["chase_up", "chase_down", "chase_away"]) if (rows.some((r) => r.pitch_id === p.id && r.intent === it)) out.push({ pitch: i, intent: it });
  });
  return out;
}
/** his history summary by family (contract 2.3: O = counts of results, E = sums of the base table rows at each count),
 * his mix by count (each count pulled toward his overall mix by 5 pitches; no chase at 3-0 or 3-1, engine hard rule 1),
 * and his share of plate appearances against opposite-side hitters (one in each side added) */
export function recordOf(B: Bundle, pitches: ArsenalPitch[], calls: Call[], pas: ProjRow[][]): Record_ {
  const by: Record<string, { n: number; O: number[]; E: number[] }> = {};
  const idx = new Map(pitches.map((p, i) => [p.id, i]));
  const callIx = new Map(calls.map((c, i) => [c.pitch + "|" + c.intent, i]));
  const nc = calls.length, tot = new Array(nc).fill(0), byCnt: Record<string, number[]> = {};
  let opp = 0;
  for (const pa of pas) {
    if (pa[0].side === "opp") opp++;
    for (const x of pa) {
      const p = idx.get(x.pitch_id) as number, t = HS_KIND[pitches[p].kind];
      const h = by[t] || (by[t] = { n: 0, O: [0, 0, 0, 0, 0, 0], E: [0, 0, 0, 0, 0, 0] });
      const A = B.base[x.cnt][t];
      h.n++; h.O[RES.indexOf(x.res)]++;
      for (let o = 0; o < 6; o++) h.E[o] += A[o];
      const ci = callIx.get(p + "|" + x.intent) as number;
      tot[ci]++; (byCnt[x.cnt] = byCnt[x.cnt] || new Array(nc).fill(0))[ci]++;
    }
  }
  const T0 = tot.reduce((a, b) => a + b, 0) || 1, overall = tot.map((x) => (x + 0.5) / (T0 + 0.5 * nc));
  const mix: Record<string, number[]> = {};
  for (const cnt of COUNTS) {
    const c = byCnt[cnt] || new Array(nc).fill(0), n = c.reduce((a, b) => a + b, 0);
    let w = c.map((x, i) => (x + 5 * overall[i]) / (n + 5));
    if (cnt === "3-0" || cnt === "3-1") w = w.map((x, i) => (calls[i].intent === "strike" ? x : 0));
    const t = w.reduce((a, b) => a + b, 0);
    mix[cnt] = w.map((x) => x / t);
  }
  return { hist: { by_kind: by }, mix, oppShare: (opp + 1) / (pas.length + 2) };
}

// ---------------------------------------------------------------- the chain for both hitter sides
type Lever = { lever: LeverKey; pitch: number } | null;
type Grades = { strike_grade: number | null; confidence_grade: number | null }[];
type Caches = { opp: Map<string, { ids: string[]; ratio: number[] }>; same: Map<string, { ids: string[]; ratio: number[] }> };
export type Both = Record<MetricKey, number> & { balls: Record<string, number> };
export function both(B: Bundle, pitches: ArsenalPitch[], calls: Call[], rec: Record_, grades: Grades, lever: Lever, veloPoints: number, caches: Caches): Both {
  const out = { runs_per_7: 0, K_pct: 0, BB_pct: 0, strike_pct: 0, quality_strike_pct: 0, balls: {} as Record<string, number> };
  for (const [side, w] of [["opp", rec.oppShare], ["same", 1 - rec.oppShare]] as const) {
    const model: Model = { side, pitcherHist: rec.hist, mix: rec.mix, termCache: caches[side], calls: calls.map((c) => {
      const p = pitches[c.pitch], t = HS_KIND[p.kind];
      const pitch: ProjPitch = { kind: p.kind, shape: p.shape ?? null, strike_grade: grades[c.pitch].strike_grade, confidence_grade: grades[c.pitch].confidence_grade };
      if (lever && lever.pitch === c.pitch) {
        if (lever.lever === "command") pitch.ball_mult = Math.exp(-B.grades.g_ball[t]);
        else if (lever.lever === "missing_bats") pitch.whiff_mult = Math.exp(B.grades.g_miss[t]);
        else pitch.whiff_mult = (VELO.base + veloPoints) / VELO.base;
      }
      return { pitch, intent: c.intent };
    }) };
    const s: Summary = summary(B, model);
    for (const k of METRICS) out[k] += w * s[k];
    const tot = s.raw.K + s.raw.BB + s.raw.HBP + s.raw.IP;
    for (const c in s.raw.byCount) out.balls[c] = (out.balls[c] || 0) + (w * s.raw.byCount[c].balls) / tot;
  }
  return out;
}

const isFastball = (k: string) => HS_KIND[k] === "Fastball";
/** the plate appearances, in the order first seen */
export function pasOf(rows: ProjRow[]): ProjRow[][] {
  const m = new Map<string, ProjRow[]>();
  for (const r of rows) (m.get(r.pa) || m.set(r.pa, []).get(r.pa)!).push(r);
  return [...m.values()];
}

export type ProjectOpts = { resamples?: number; seed?: number; widen?: WidenFn; raw?: boolean };
/** Raw output for the proof scripts: per lever the point change and every resample's change (opts.raw). */
export type RawLever = { lever: LeverKey; pitch: number; point: Record<MetricKey, number>; boot: Record<MetricKey, number>[] };

/** The projection for one pitcher. `arsenal`: his pitches with recorded grades; `rows`: his logged game pitches. */
export function project(B: Bundle, arsenal: ArsenalPitch[], rowsIn: ProjRow[], opts: ProjectOpts = {}): Projection & { raw?: RawLever[] } {
  const steps = projectSteps(B, arsenal, rowsIn, opts);
  for (;;) { const s = steps.next(); if (s.done) return s.value; }
}
/** The same steps in the same order, so the same numbers, but the server gets a turn every few milliseconds. It takes
 *  seconds per pitcher, and on Firebase the server doing it is also the one answering everybody's pages. */
export async function projectInTurns(B: Bundle, arsenal: ArsenalPitch[], rowsIn: ProjRow[], opts: ProjectOpts = {}): Promise<Projection & { raw?: RawLever[] }> {
  const steps = projectSteps(B, arsenal, rowsIn, opts);
  for (let t = Date.now(); ;) {
    const s = steps.next(); if (s.done) return s.value;
    if (Date.now() - t >= 15) { await new Promise((r) => setImmediate(r)); t = Date.now(); }
  }
}
function* projectSteps(B: Bundle, arsenal: ArsenalPitch[], rowsIn: ProjRow[], opts: ProjectOpts): Generator<void, Projection & { raw?: RawLever[] }> {
  const R = opts.resamples ?? RESAMPLES, W = opts.widen ?? widenAt;
  const pitches = arsenal.filter((p) => HS_KIND[p.kind]);
  const rows = usable(pitches, rowsIn), pas = pasOf(rows);
  const nOf = (id: string) => rows.filter((r) => r.pitch_id === id).length;
  const candidates: { lever: LeverKey; pitch: number }[] = [];
  pitches.forEach((p, i) => {
    candidates.push({ lever: "command", pitch: i }, { lever: "missing_bats", pitch: i });
    if (isFastball(p.kind)) candidates.push({ lever: "velocity", pitch: i });
  });
  const shown = candidates.filter((c) => nOf(pitches[c.pitch].id) >= MIN[c.lever]);
  const caches: Caches = { opp: new Map(), same: new Map() };
  const calls = callsOf(pitches, rows);
  const recGrades: Grades = pitches.map((p) => ({ strike_grade: p.strike_grade ?? null, confidence_grade: p.confidence_grade ?? null }));
  const raws: RawLever[] = [];
  const results: LeverResult[] = [];
  if (shown.length) {
    const rec = recordOf(B, pitches, calls, pas);
    const base = both(B, pitches, calls, rec, recGrades, null, VELO.points, caches);
    const point = shown.map((c) => both(B, pitches, calls, rec, recGrades, c, VELO.points, caches));
    const boot: Record<MetricKey, number>[][] = shown.map(() => []);
    const r = mulberry(opts.seed ?? SEED);
    const veloSd = (VELO.hi - VELO.lo) / 2 / Z80;
    for (let b = 0; b < R; b++) {
      yield;
      const sample = pas.map(() => pas[Math.floor(r() * pas.length)]);
      const g: Grades = recGrades.map((x) => ({ strike_grade: x.strike_grade === null ? null : Math.min(10, Math.max(1, x.strike_grade + normal(r))),
        confidence_grade: x.confidence_grade === null ? null : Math.min(10, Math.max(1, x.confidence_grade + normal(r))) }));
      const vp = VELO.points + veloSd * normal(r);
      const rb = recordOf(B, pitches, calls, sample);
      const b0 = both(B, pitches, calls, rb, g, null, vp, caches);
      shown.forEach((c, j) => { const x = both(B, pitches, calls, rb, g, c, vp, caches); boot[j].push(Object.fromEntries(METRICS.map((k) => [k, x[k] - b0[k]])) as Record<MetricKey, number>); });
    }
    shown.forEach((c, j) => {
      const p = pitches[c.pitch], n = nOf(p.id), pt = Object.fromEntries(METRICS.map((k) => [k, point[j][k] - base[k]])) as Record<MetricKey, number>;
      if (opts.raw) raws.push({ lever: c.lever, pitch: c.pitch, point: pt, boot: boot[j] });
      const ranges = Object.fromEntries(METRICS.map((k) => {
        const v = boot[j].map((x) => x[k]), q10 = quantile(v, 0.1), q90 = quantile(v, 0.9), w = W(c.lever, k, n);
        return [k, { mid: pt[k], lo: Math.min(pt[k], pt[k] - w * (pt[k] - q10)), hi: Math.max(pt[k], pt[k] + w * (q90 - pt[k])) }];
      })) as Record<MetricKey, Range>;
      // a command gain doesn't stay in one count: where the fewer balls come, by count, as shares of the whole drop
      let counts: CountGain[] | null = null, top: string[] | null = null;
      if (c.lever === "command") {
        const fewer = COUNTS.map((cnt) => ({ cnt, d: (base.balls[cnt] || 0) - (point[j].balls[cnt] || 0) })), tot = fewer.reduce((a, x) => a + x.d, 0);
        counts = fewer.map((x) => ({ cnt: x.cnt, share: tot > 0 ? x.d / tot : 0 }));
        const sorted = counts.slice().sort((a, b) => b.share - a.share || a.cnt.localeCompare(b.cnt));
        top = []; let acc = 0;
        for (const x of sorted) { if (acc >= 0.5) break; top.push(x.cnt); acc += x.share; }
      }
      results.push({ lever: c.lever, pitch_id: p.id, pitch: p.name, kind: p.kind, n, min: MIN[c.lever], status: n < EARLY_UNTIL(c.lever) ? "early" : "shown",
        evidence: c.lever === "velocity" ? "HS data" : "measured", ranges, coverage: MEASURED_COVERAGE[c.lever], counts, top });
    });
  }
  // the levers under their minimum: the count and nothing else
  for (const c of candidates) if (!shown.includes(c)) {
    const p = pitches[c.pitch];
    results.push({ lever: c.lever, pitch_id: p.id, pitch: p.name, kind: p.kind, n: nOf(p.id), min: MIN[c.lever], status: "not enough yet", evidence: c.lever === "velocity" ? "HS data" : "measured",
      ranges: null, coverage: null, counts: null, top: null });
  }
  // biggest lever: the largest drop in runs per 7 (its point estimate), among the levers shown; ties go to arsenal order
  const ranked = results.filter((x) => x.ranges).sort((a, b) => (a.ranges as Record<MetricKey, Range>).runs_per_7.mid - (b.ranges as Record<MetricKey, Range>).runs_per_7.mid);
  const order = (x: LeverResult) => pitches.findIndex((p) => p.id === x.pitch_id) * 3 + ["command", "missing_bats", "velocity"].indexOf(x.lever);
  const levers = [...ranked, ...results.filter((x) => !x.ranges).sort((a, b) => order(a) - order(b))];
  const best = ranked[0];
  return { model: MODEL_VERSION, pitches: rows.length, pas: pas.length, levers, biggest: best ? { lever: best.lever, pitch_id: best.pitch_id } : null, resamples: R, ...(opts.raw ? { raw: raws } : {}) };
}
