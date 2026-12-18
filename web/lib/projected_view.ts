// Projected v1 (A3d): who sees the Projected card, and what it reads. It only reads the cache the background job wrote
// (public.projections), with the signed-in person's own session, so the database's read rule decides; nothing is computed
// here or on any page (projected_job.test.ts checks that no page imports the projection, the job or the store).
// Visibility (Drew's A3d rules):
//   - a coach on the team: the card (the last good result, or "not enough yet" when the job has none yet);
//   - the pitcher, or the parent signed in as him: nothing at all (no card, no empty box) while the team switch is off;
//     with it on, only his own (the read rule allows no other row);
//   - another team's coach and a signed-out visitor never reach a dashboard (uploadAccess), and the read rule returns
//     them nothing anyway;
//   - a team at any level but HS or travel: nothing, for anyone;
//   - a team that isn't switched on (billing locked or ended): nothing, for anyone (Drew's sixth set, ruling 4). The
//     dashboard has no locked state of its own (the shell's banner says the team is off), so the card is hidden rather
//     than saying "not enough yet" for a pitcher the read rule simply can't see.
import type { SB } from "./report_fetch.ts";
import type { Projection } from "./projected.ts";

// The card's labels: the minimums and the measured coverage, copied from projected.ts so a page never loads the
// computation (projected_job.test.ts checks they stay equal).
export const MIN_VIEW = { command: 50, missing_bats: 100, velocity: 100 } as const;
export const MEASURED_COVERAGE_VIEW = {
  command: { lo: 78, hi: 85, tested_to: 400 }, missing_bats: { lo: 78, hi: 85, tested_to: 400 }, velocity: { lo: 79, hi: 88, tested_to: 400 } } as const;

/** HS/travel only (Drew's ruling 8) */
export const LEVELS = new Set(["hs", "travel"]);
export const projectedLevel = (level: string | null | undefined) => LEVELS.has(String(level ?? ""));

export type CacheRow = { cache_key: string; data: Projection | null; built_at: string | null; failed_at?: string | null; fail_reason?: string | null } | null;
export type CacheView = { state: "none" } | { state: "result"; data: Projection; built_at: string; stale: boolean };
/** what the dashboard shows from the cache row: the result and its date, or nothing yet (never computed on the page) */
export function readCache(row: CacheRow): CacheView {
  if (!row || !row.data || !row.built_at) return { state: "none" };
  return { state: "result", data: row.data, built_at: row.built_at, stale: !!row.failed_at };
}

export type ProjectedState = { show: false } | ({ show: true } & (CacheView | { state: "error" }));
/** the card's state for this viewer: { show: false } means render nothing at all */
export function visibleTo(level: string | null | undefined, asPlayer: boolean, playersSee: boolean, row: CacheRow): ProjectedState {
  if (!projectedLevel(level)) return { show: false };
  if (asPlayer && !playersSee) return { show: false };
  return { show: true, ...readCache(row) };
}

/** read the switch and his cache row as the signed-in person (the read rule applies), then decide */
export async function loadProjected(sb: SB, team: string, level: string | null | undefined, pitcher: string, asPlayer: boolean, active: boolean): Promise<ProjectedState> {
  if (!projectedLevel(level) || !active) return { show: false };
  let playersSee = false;
  if (asPlayer) {
    const t = await sb.from("programs").select("projected_players").eq("id", team).limit(1);
    playersSee = !t.error && (t.data as { projected_players?: boolean }[] | null)?.[0]?.projected_players === true;
    if (!playersSee) return { show: false };
  }
  const r = await sb.from("projections").select("cache_key,data,built_at,failed_at,fail_reason").eq("program_id", team).eq("pitcher_id", pitcher).limit(1);
  // a read that fails: nothing for a player (never an empty box); a coach is told it couldn't be read, never "not enough yet"
  if (r.error) return asPlayer ? { show: false } : { show: true, state: "error" };
  const row = ((r.data as CacheRow[] | null) || [])[0] ?? null;
  return visibleTo(level, asPlayer, asPlayer ? playersSee : true, row);
}

/** The card's one axis (Drew's sixth set, ruling 3), in points better (strikeouts up, walks down), shared by every bar
 *  on the card. Ticks fall on 1, 2 or 5 times a power of ten, at most 5 spaces between them, so labels never crowd:
 *  - nothing below 0: from 0 up to the next round number (1, 2 or 5 times a power of ten) above the largest range end;
 *  - a range below 0: the axis reaches left by whole ticks so it shows, and the top is the next whole tick above the
 *    largest range end (a round number on the same ticks). `ends` are the ranges' ends, points. */
export type Axis = { lo: number; hi: number; ticks: number[] };
export function cardAxis(ends: number[]): Axis {
  const fin = ends.filter((x) => Number.isFinite(x));
  const M = Math.max(0, ...fin), N = Math.max(0, ...fin.map((x) => -x));
  const r = (x: number) => +x.toPrecision(12);
  const up = (x: number, st: number) => r(Math.ceil(x / st - 1e-9) * st);
  const nice = (x: number) => { const p = 10 ** Math.floor(Math.log10(x)); return [1, 2, 5, 10].map((k) => r(k * p)).find((c) => x <= c * (1 + 1e-9))!; };
  let lo = 0, hi: number, step: number;
  if (!(M > 0) && !(N > 0)) return { lo: 0, hi: 1, ticks: [0, 1] };
  if (!(N > 0)) {
    hi = nice(M);
    const mant = Math.round(hi / 10 ** Math.floor(Math.log10(hi) + 1e-9));
    step = r(hi / (mant === 2 ? 4 : 5));   // 1: fifths (0, 0.2 ... 1); 2: quarters (0, 0.5 ... 2); 5: fifths (0, 1 ... 5)
  } else {
    // the smallest 1-2-5 step that spans both sides in at most 5 spaces
    step = nice((M + N) / 5);
    for (;;) { if (Math.round(up(M, step) / step) + Math.round(up(N, step) / step) <= 5) break; step = nice(step * 1.0001); }
    hi = M > 0 ? up(M, step) : 0;
    lo = -up(N, step);
  }
  const ticks: number[] = [];
  for (let i = Math.round(lo / step); i <= Math.round(hi / step); i++) ticks.push(r(i * step));
  return { lo, hi, ticks };
}
