import "server-only";
import bundleJson from "./engine_v14_bundle.json";
import type { Ev } from "./report_data.ts";
import { arsenalOf, projRowsOf, type PitcherPitch } from "./projected_input.ts";
import { projectedLevel, stepFor, type Stored } from "./projected_job.ts";
import type { Bundle } from "./projected_tables.ts";

// Projected v1 (A3c): the background job. It reuses the report jobs' pattern (lib/report_jobs.ts storeOutcomes): the same
// triggers (POST /api/reports/run from the game app right after a sync sends something up, Vercel's daily cron GET, and here
// also after an upload is added, reviewed or deleted) and the same server-key REST writes with an on_conflict merge. It is a
// separate module because report_jobs.ts is one of the 36 places the dashboard and Projected must never reach
// (dash_fetch.test.ts follows their imports); report_jobs.ts never imports this file.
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
async function restAll<T>(path: string): Promise<T[]> {
  const out: T[] = [];
  for (let off = 0; ; off += 1000) {
    const rows = await rest<T[]>(`${path}${path.includes("?") ? "&" : "?"}limit=1000&offset=${off}`);
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

export type ProjRun = { team: string; skipped_level: boolean; pitchers: number; written: number; unchanged: number; failed: number };

/** one team (optionally one pitcher). Never throws for one pitcher's failure: that pitcher's row records it. */
export async function storeProjections(teamId: string, onlyPitcher?: string): Promise<ProjRun> {
  const out: ProjRun = { team: teamId, skipped_level: false, pitchers: 0, written: 0, unchanged: 0, failed: 0 };
  const [team] = await rest<{ id: string; level: string | null }[]>(`programs?id=eq.${teamId}&select=id,level`);
  if (!team || !projectedLevel(team.level)) { out.skipped_level = true; return out; }
  const pf = onlyPitcher ? `&id=eq.${encodeURIComponent(onlyPitcher)}` : "";
  const [pitchers, minors, consents, stored] = await Promise.all([
    restAll<{ id: string; doc: { hand?: string; pitches?: PitcherPitch[] } }>(`pitchers?program_id=eq.${teamId}${pf}&select=id,doc`),
    restAll<{ pitcher_id: string }>(`minors?program_id=eq.${teamId}&select=pitcher_id`),
    restAll<{ pitcher_id: string }>(`guardian_consents?program_id=eq.${teamId}&select=pitcher_id`),
    restAll<NonNullable<Stored> & { pitcher_id: string }>(`projections?program_id=eq.${teamId}&select=pitcher_id,cache_key,data,built_at,failed_at,fail_reason`)]);
  const held = new Set(minors.map((m) => m.pitcher_id)), ok = new Set(consents.map((c) => c.pitcher_id));
  const have = new Map(stored.map((s) => [s.pitcher_id, s]));
  const games = (await restAll<{ id: string; doc: { date?: string; status?: string; dupOf?: string } }>(`games?program_id=eq.${teamId}&deleted_at=is.null&select=id,doc`))
    .filter((g) => !g.doc?.dupOf && g.doc?.status === "final" && /^\d{4}-\d{2}-\d{2}$/.test(String(g.doc.date)));
  const final = new Set(games.map((g) => g.id));
  const evs = (await restAll<{ doc: Ev }>(`events?program_id=eq.${teamId}&deleted_at=is.null${onlyPitcher ? `&pitcher_id=eq.${encodeURIComponent(onlyPitcher)}` : ""}&select=doc`)).map((r) => r.doc)
    .filter((e) => final.has(String(e.gameId ?? "")));
  const byPitcher = new Map<string, Ev[]>();
  for (const e of evs) if (e.pitcherId) (byPitcher.get(e.pitcherId) || byPitcher.set(e.pitcherId, []).get(e.pitcherId)!).push(e);
  for (const p of pitchers) {
    if (held.has(p.id) && !ok.has(p.id)) continue;
    out.pitchers++;
    const arsenal = arsenalOf(p.doc?.pitches || []);
    const { rows } = projRowsOf(byPitcher.get(p.id) || [], p.doc?.pitches || [], p.doc?.hand);
    const prev = have.get(p.id) || null;
    const step = stepFor(B(), arsenal, rows, prev);
    if (step.kind === "skip") { out.unchanged++; continue; }
    const row = step.kind === "write"
      ? { program_id: teamId, pitcher_id: p.id, cache_key: step.cache_key, data: step.data, built_at: new Date().toISOString(), failed_at: null, fail_reason: null }
      : { program_id: teamId, pitcher_id: p.id, cache_key: prev?.cache_key || step.cache_key, data: prev?.data ?? null, built_at: prev?.built_at ?? null, failed_at: new Date().toISOString(), fail_reason: step.reason };
    if (step.kind === "fail") out.failed++; else out.written++;
    await rest("projections?on_conflict=program_id,pitcher_id", { method: "POST", headers: { prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify([row]) });
  }
  return out;
}

/** for the triggers: never throws (a failed job never breaks the reports run, an upload, or the dashboard) */
export async function storeProjectionsSafely(teamId: string, onlyPitcher?: string): Promise<ProjRun | { team: string; error: string }> {
  try { return await storeProjections(teamId, onlyPitcher); }
  catch (e) { console.error("projections failed", (e as Error).message); return { team: teamId, error: "failed" }; }
}
