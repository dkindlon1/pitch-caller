import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { storeAllProjections, storeProjectionsSafely } from "@/lib/projected_store";
import { alertOwner, errorDetail } from "@/lib/alerts";
import { siteOrigin } from "@/lib/site";

// Projected v1 (A3c): the only place the projection job runs (lib/projected_store.ts). It is called over HTTP, never
// imported, by the two trigger files (Drew's fifth set, ruling 4), so none of A0's 36 fenced files reaches a Projected
// module (ruling 6; dash_fetch.test.ts):
// - POST from app/api/reports/run/route.ts right after the game app's End game sync calls it, and from
//   app/app/_uploads/actions.ts after an upload changes, each with the signed-in person's own access token: only an active
//   member of that team can start it, and it runs for that team (an upload: that pitcher) only.
// - GET from the reports route's daily cron, with "Authorization: Bearer $CRON_SECRET": every HS/travel team it reaches
//   within its time budget; for the rest it calls itself again (?from=the first team left; storeAllProjections).
// It answers at once (202) and computes after the answer (next/server after()), so a trigger never waits for it. Nothing
// is computed on a page load: the dashboard only reads the cache (public.projections). A run with nothing new skips every
// pitcher (cache key unchanged); a failed run keeps the last good result.
export const maxDuration = 300;
const reply = (body: Record<string, unknown>, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

function cronAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(request.headers.get("authorization") || ""), want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function GET(request: Request) {
  if (!process.env.CRON_SECRET) return reply({ error: "not_configured" }, 503);
  if (!cronAuthorized(request)) return reply({ error: "unauthorized" }, 401);
  const q = new URL(request.url).searchParams.get("from"), from = q && /^[0-9a-f-]{36}$/.test(q) ? q : undefined, site = siteOrigin(request.headers);
  after(async () => { try {
    const { next } = await storeAllProjections(from);
    if (next) { const r = await fetch(`${site}/api/projections/run?from=${next}`, { cache: "no-store", headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } }); if (!r.ok) throw new Error(`the next run answered ${r.status}`); }
  } catch (e) { console.error("projections run failed", (e as Error).message); await alertOwner("projections_run", errorDetail(e)); } });
  return reply({ started: "all" }, 202);
}

export async function POST(request: Request) {
  const url = process.env.SUPABASE_URL, pub = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !pub) return reply({ error: "not_configured" }, 503);
  const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  const body = (await request.json().catch(() => null)) as { team?: unknown; pitcher?: unknown } | null;
  const team = typeof body?.team === "string" && /^[0-9a-f-]{36}$/.test(body.team) ? body.team : null;
  const pitcher = body?.pitcher === undefined ? undefined : typeof body.pitcher === "string" && /^[\w:-]{1,80}$/.test(body.pitcher) ? body.pitcher : null;
  if (!token || !team || pitcher === null) return reply({ error: "bad_request" }, 400);
  // the caller's own teams, as the caller (their token), as the reports route checks
  const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/pc_my_teams`, { method: "POST", cache: "no-store",
    headers: { apikey: pub, authorization: `Bearer ${token}`, "content-type": "application/json" }, body: "{}" });
  if (!res.ok) return reply({ error: "unauthorized" }, 401);
  const teams = (await res.json().catch(() => [])) as { team_id: string; role: string | null; active: boolean }[];
  if (!teams.some((t) => t.team_id === team && t.role && t.active)) return reply({ error: "forbidden" }, 403);
  after(() => storeProjectionsSafely(team, pitcher).then(() => undefined));
  return reply({ started: team, pitcher: pitcher ?? null }, 202);
}
