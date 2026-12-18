// Projected v1 (A3c): what the background job computes for one pitcher, and when. Pure (the database reads and writes are
// in projected_store.ts, run only by app/api/projections/run/route.ts). Never run on a page load: the dashboard reads the cache.
//
// Cache key = the engine bundle's own hash + his data version. The data version is a hash of exactly what the projection
// reads (his usable rows, his pitches' kinds, shapes and grades, and the model version), so a run with nothing new does
// nothing, and any change to his called pitches or grades recomputes him.
import { createHash } from "node:crypto";
import { MODEL_VERSION, project, usable, type ArsenalPitch, type ProjRow, type Projection } from "./projected.ts";
import type { Bundle } from "./projected_tables.ts";

/** HS/travel only (Drew's ruling 8) */
export const LEVELS = new Set(["hs", "travel"]);
export const projectedLevel = (level: string | null | undefined) => LEVELS.has(String(level ?? ""));

export function dataVersion(arsenal: ArsenalPitch[], rows: ProjRow[]): string {
  const use = usable(arsenal, rows);
  const h = createHash("sha256");
  h.update(MODEL_VERSION + "\n");
  for (const p of arsenal) h.update(JSON.stringify([p.id, p.kind, p.shape ?? null, p.strike_grade ?? null, p.confidence_grade ?? null]) + "\n");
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
  let key: string;
  try { key = cacheKey(B, arsenal, rows); } catch (e) { return { kind: "fail", cache_key: stored?.cache_key || "unknown", reason: short(e) }; }
  if (stored && stored.cache_key === key && stored.data && !stored.failed_at) return { kind: "skip" };
  try { return { kind: "write", cache_key: key, data: run(B, arsenal, rows) }; }
  catch (e) { return { kind: "fail", cache_key: key, reason: short(e) }; }
}
const short = (e: unknown) => String((e as Error)?.message || e).slice(0, 200);

/** what the dashboard shows from the cache row: the result and its date, or nothing yet (never computed on the page) */
export function readCache(row: Stored): { state: "none" } | { state: "result"; data: Projection; built_at: string; stale: boolean } {
  if (!row || !row.data || !row.built_at) return { state: "none" };
  return { state: "result", data: row.data, built_at: row.built_at, stale: !!row.failed_at };
}
