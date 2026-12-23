// Projected v1 (A3c): what the background job computes for one pitcher, and when. Pure (the database reads and writes are
// in projected_store.ts, run only by app/api/projections/run/route.ts). Never run on a page load: the dashboard reads the cache.
//
// Cache key = the engine bundle's own hash + his data version. The data version is a hash of exactly what the projection
// reads or stores (his usable rows, his pitches' names, kinds, shapes and grades), the projection's own constants (minimums,
// widening curves, measured coverage, the velocity association) and the model version, so a run with nothing new does
// nothing, and a change to his pitches, his grades or those constants recomputes him. A change to the projection's code
// beyond those constants needs MODEL_VERSION bumped (projected.ts); the frozen engine tables come in through the bundle hash.
import { createHash } from "node:crypto";
import { EARLY_UNTIL, MEASURED_COVERAGE, MIN, MODEL_VERSION, N_MAX, RESAMPLES, SEED, VELO, WIDEN_CURVE, project, projectInTurns, usable, type ArsenalPitch, type ProjRow, type Projection } from "./projected.ts";
import type { Bundle } from "./projected_tables.ts";

// the level rule and the cache reader live with the dashboard's reader (projected_view.ts, which imports no computation)
export { LEVELS, projectedLevel, readCache } from "./projected_view.ts";

export function dataVersion(arsenal: ArsenalPitch[], rows: ProjRow[]): string {
  const use = usable(arsenal, rows);
  const h = createHash("sha256");
  h.update(MODEL_VERSION + "\n");
  h.update(JSON.stringify({ MIN, early: Object.keys(MIN).map((l) => EARLY_UNTIL(l as keyof typeof MIN)), N_MAX, VELO, WIDEN_CURVE, MEASURED_COVERAGE, RESAMPLES, SEED }) + "\n");
  for (const p of arsenal) h.update(JSON.stringify([p.id, p.name, p.kind, p.shape ?? null, p.strike_grade ?? null, p.confidence_grade ?? null]) + "\n");
  for (const r of use) h.update(JSON.stringify([r.pa, r.pitch_id, r.cnt, r.side, r.intent, r.res]) + "\n");
  return h.digest("hex").slice(0, 32);
}
export const cacheKey = (B: Bundle & { hash?: string }, arsenal: ArsenalPitch[], rows: ProjRow[]) => `${String(B.hash || "nohash").slice(0, 64)}:${dataVersion(arsenal, rows)}`;

export type Stored = { cache_key: string; data: Projection | null; built_at: string | null; failed_at?: string | null; fail_reason?: string | null } | null;
export type Step =
  | { kind: "skip" }                                         // the cache already holds this key's result
  | { kind: "write"; cache_key: string; data: Projection }   // a fresh result (it replaces the last good one)
  | { kind: "fail"; cache_key: string; reason: string };     // keep the last good result, record the failure

/** one pitcher: compute unless the cache holds this exact key; a failure never loses the last good result */
export function stepFor(B: Bundle & { hash?: string }, arsenal: ArsenalPitch[], rows: ProjRow[], stored: Stored,
  run: typeof project = project): Step {
  const due = keyFor(B, arsenal, rows, stored);
  if (typeof due !== "string") return due;
  try { return { kind: "write", cache_key: due, data: run(B, arsenal, rows) }; }
  catch (e) { return { kind: "fail", cache_key: due, reason: short(e) }; }
}
/** the same, for a computation that lets the server answer others meanwhile (projected.ts projectInTurns) */
export async function stepInTurns(B: Bundle & { hash?: string }, arsenal: ArsenalPitch[], rows: ProjRow[], stored: Stored, run: Compute = projectInTurns): Promise<Step> {
  const due = keyFor(B, arsenal, rows, stored);
  if (typeof due !== "string") return due;
  try { return { kind: "write", cache_key: due, data: await run(B, arsenal, rows) }; }
  catch (e) { return { kind: "fail", cache_key: due, reason: short(e) }; }
}
export type Compute = (B: Bundle, arsenal: ArsenalPitch[], rows: ProjRow[]) => Projection | Promise<Projection>;
/** his key, or the step when there's nothing to compute */
function keyFor(B: Bundle & { hash?: string }, arsenal: ArsenalPitch[], rows: ProjRow[], stored: Stored): string | Step {
  let key: string;
  try { key = cacheKey(B, arsenal, rows); } catch (e) { return { kind: "fail", cache_key: stored?.cache_key || "unknown", reason: short(e) }; }
  return stored && stored.cache_key === key && stored.data && !stored.failed_at ? { kind: "skip" } : key;
}
const short = (e: unknown) => String((e as Error)?.message || e).slice(0, 200);

