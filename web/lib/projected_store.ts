import "server-only";
import bundleJson from "./engine_v14_bundle.json" with { type: "json" };
import type { Ev } from "./report_data.ts";
import { arsenalOf, projRowsOf, type PitcherPitch } from "./projected_input.ts";
import { projectedLevel, stepFor, type Stored } from "./projected_job.ts";
import { project } from "./projected.ts";
import type { Bundle } from "./projected_tables.ts";
import { alertOwner, errorDetail } from "./alerts.ts";

// Projected v1 (A3c): the background job. Run ONLY by app/api/projections/run/route.ts (checked by
// dash_fetch.test.ts). That route is called over HTTP, never imported, by the two trigger files Drew approved
// (fifth set, ruling 4): app/api/reports/run/route.ts (after End game sync, from the game app, and the daily cron) and
// app/app/_uploads/actions.ts (after an upload is added, reviewed or deleted, or a proposal accepted). The upload actions
// are reached by a fenced page (the player's uploads page, through _uploads/panels.tsx), so no trigger file imports any
// Projected module (ruling 6: "use a different trigger").
// It reuses the report jobs' pattern (server-key REST writes with an on_conflict merge) in its own module: report_jobs.ts
// is one of A0's 36 fenced files.
// Per pitcher: his PitchIQ-called game pitches and his pitch grades -> cache key (bundle hash + data version) -> computed
// only when the key changed. A failure keeps the last good result and records when and why (projected_job.ts stepFor).
// HS/travel teams only (ruling 8); an unconsented minor is skipped (his data stays out, as the purge triggers keep it out).

// the web's byte copy of the frozen bundle (projected.test.ts checks it is the game app's, byte for byte); imported, so the
// server build carries it
const B = () => bundleJson as unknown as Bundle & { hash?: string };

function env() {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("not_configured");
  return { url: url.replace(/\/$/, ""), key };
}
async function rest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { url, key } = env();
  const res = await fetch(`${url}/rest/v1/${path}`, { ...init, cache: "no-store",
    headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", ...(init.headers || {}) } });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(`${path.split("?")[0]}: ${res.status} ${json && (json.message || json.code) || ""}`);
  return json as T;
}
// pages of 1,000 in a stable order (each caller names its key): without an order the database may hand back overlapping or
// missing rows across pages when rows are added between them (found by projected_job_e2e.mjs)
async function restAll<T>(path: string): Promise<T[]> {
  if (!/[?&]order=/.test(path)) throw new Error("restAll needs an order");
  const out: T[] = [];
  for (let off = 0; ; off += 1000) {
    const rows = await rest<T[]>(`${path}${path.includes("?") ? "&" : "?"}limit=1000&offset=${off}`);
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

export type ProjRun = { team: string; skipped_level: boolean; pitchers: number; written: number; unchanged: number; failed: number; removed: number };

/** one team (optionally one pitcher). Never throws for one pitcher's failure: that pitcher's row records it. */
export async function storeProjections(teamId: string, onlyPitcher?: string, run: typeof project = project): Promise<ProjRun> {   // run: tests only
  const out: ProjRun = { team: teamId, skipped_level: false, pitchers: 0, written: 0, unchanged: 0, failed: 0, removed: 0 };
  const [team] = await rest<{ id: string; level: string | null }[]>(`programs?id=eq.${teamId}&select=id,level`);
  if (!team || !projectedLevel(team.level)) { out.skipped_level = true; return out; }
  const pf = onlyPitcher ? `&id=eq.${encodeURIComponent(onlyPitcher)}` : "";
  const [pitchers, roster, purged, minors, consents, stored] = await Promise.all([
    restAll<{ id: string; doc: { hand?: string; pitches?: PitcherPitch[] } }>(`pitchers?program_id=eq.${teamId}${pf}&deleted_at=is.null&select=id,doc&order=id`),
    restAll<{ id: string }>(`pitchers?program_id=eq.${teamId}&deleted_at=is.null&select=id&order=id`),
    restAll<{ pitcher_id: string }>(`purged?program_id=eq.${teamId}&select=pitcher_id&order=pitcher_id`),
    restAll<{ pitcher_id: string }>(`minors?program_id=eq.${teamId}&select=pitcher_id&order=pitcher_id`),
    restAll<{ pitcher_id: string }>(`guardian_consents?program_id=eq.${teamId}&select=pitcher_id&order=pitcher_id`),
    restAll<NonNullable<Stored> & { pitcher_id: string }>(`projections?program_id=eq.${teamId}&select=pitcher_id,cache_key,data,built_at,failed_at,fail_reason&order=pitcher_id`)]);
  const held = new Set(minors.map((m) => m.pitcher_id)), ok = new Set(consents.map((c) => c.pitcher_id));
  const have = new Map(stored.map((s) => [s.pitcher_id, s]));
  const games = (await restAll<{ id: string; doc: { date?: string; status?: string; dupOf?: string } }>(`games?program_id=eq.${teamId}&deleted_at=is.null&select=id,doc&order=id`))
    .filter((g) => !g.doc?.dupOf && g.doc?.status === "final" && /^\d{4}-\d{2}-\d{2}$/.test(String(g.doc.date)));
  const final = new Set(games.map((g) => g.id));
  const evs = (await restAll<{ doc: Ev }>(`events?program_id=eq.${teamId}&deleted_at=is.null${onlyPitcher ? `&pitcher_id=eq.${encodeURIComponent(onlyPitcher)}` : ""}&select=doc&order=id`)).map((r) => r.doc)
    .filter((e) => final.has(String(e.gameId ?? "")));
  const byPitcher = new Map<string, Ev[]>();
  for (const e of evs) if (e.pitcherId) (byPitcher.get(e.pitcherId) || byPitcher.set(e.pitcherId, []).get(e.pitcherId)!).push(e);
  // rows that must not be there, on every run (one pitcher's run too): an unconsented minor, a child deleted at a parent's
  // request, a pitcher off the roster. A run that was going when consent was withdrawn or a parent deleted him may have
  // written his row back after the trigger removed it; the read rule hides such a row meanwhile (reviews 1 and 2).
  const live = new Set(roster.map((p) => p.id)), gone = new Set(purged.map((p) => p.pitcher_id));
  for (const s of stored) {
    if ((held.has(s.pitcher_id) && !ok.has(s.pitcher_id)) || gone.has(s.pitcher_id) || !live.has(s.pitcher_id)) {
      try {   // one failed delete never stops the run; the next run tries again, and the read rule hides the row meanwhile
        await rest(`projections?program_id=eq.${teamId}&pitcher_id=eq.${encodeURIComponent(s.pitcher_id)}`, { method: "DELETE", headers: { prefer: "return=minimal" } });
        out.removed++;
      } catch (e) { console.error("projection delete failed", s.pitcher_id, (e as Error).message); }
    }
  }
  for (const p of pitchers) {
    if ((held.has(p.id) && !ok.has(p.id)) || gone.has(p.id)) continue;
    out.pitchers++;
    const prev = have.get(p.id) || null;
    let step: ReturnType<typeof stepFor>;
    try {   // a malformed pitcher record (his pitches not a list, say) fails him alone, recorded on his row (review 4)
      const raw = p.doc?.pitches ?? [];
      if (!Array.isArray(raw)) throw new Error("his pitches are not a list");   // never computed as if he had none
      const list = raw;
      step = stepFor(B(), arsenalOf(list), projRowsOf(byPitcher.get(p.id) || [], list, p.doc?.hand).rows, prev, run);
    } catch (e) {
      console.error("projection input failed", p.id, (e as Error).message);
      step = { kind: "fail", cache_key: prev?.cache_key || "unknown", reason: "bad pitcher record" };
    }
    if (step.kind === "skip") { out.unchanged++; continue; }
    const row = step.kind === "write"
      ? { program_id: teamId, pitcher_id: p.id, cache_key: step.cache_key, data: step.data, built_at: new Date().toISOString(), failed_at: null, fail_reason: null }
      : { program_id: teamId, pitcher_id: p.id, cache_key: prev?.cache_key || step.cache_key, data: prev?.data ?? null, built_at: prev?.built_at ?? null, failed_at: new Date().toISOString(), fail_reason: step.reason };
    try {
      await rest("projections?on_conflict=program_id,pitcher_id", { method: "POST", headers: { prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify([row]) });
      if (step.kind === "fail") out.failed++; else out.written++;
    } catch (e) {   // one pitcher's write failing (too big, a dropped connection) never stops the rest of the team
      out.failed++;
      console.error("projection write failed", p.id, (e as Error).message);
      if (prev) await rest(`projections?program_id=eq.${teamId}&pitcher_id=eq.${encodeURIComponent(p.id)}`, { method: "PATCH", headers: { prefer: "return=minimal" },
        body: JSON.stringify({ failed_at: new Date().toISOString(), fail_reason: "write failed" }) }).catch(() => undefined);
    }
  }
  if (out.failed) await alertOwner("projections_run", { team: teamId, failed: out.failed });
  return out;
}

/** the daily cron: every active HS/travel team, one after another (each pitcher still skips when his key is unchanged) */
// It stops starting new teams after BUDGET_MS so a slow day leaves time for the team it is on (a team started late can still be cut off at 300 s: each pitcher is one write, and the next run redoes any it didn't reach). next is the first team it
// didn't reach: the route starts another run from there, so every team gets its turn however many there are.
const BUDGET_MS = 240_000;
export async function storeAllProjections(from?: string, budget = BUDGET_MS): Promise<{ runs: ProjRun[]; next: string | null }> {
  const teams = await restAll<{ id: string }>(`programs?status=in.(active,ending)&level=in.(hs,travel)${from ? `&id=gte.${from}` : ""}&select=id&order=id`);
  const out: ProjRun[] = [], t0 = Date.now();
  for (const [i, t] of teams.entries()) {
    if (i && Date.now() - t0 >= budget) { console.log(`projections: ${teams.length - i} team(s) left for the next run`); return { runs: out, next: t.id }; }
    try { out.push(await storeProjections(t.id)); }
    catch (e) { console.error("projections failed", t.id, (e as Error).message); await alertOwner("projections_run", { team: t.id, ...errorDetail(e) }); }
  }
  return { runs: out, next: null };
}

/** for the route: never throws (a failed job never breaks the reports run, an upload, or the dashboard) */
export async function storeProjectionsSafely(teamId: string, onlyPitcher?: string): Promise<ProjRun | { team: string; error: string }> {
  try { return await storeProjections(teamId, onlyPitcher); }
  catch (e) { console.error("projections failed", (e as Error).message); await alertOwner("projections_run", { team: teamId, ...errorDetail(e) }); return { team: teamId, error: "failed" }; }
}
