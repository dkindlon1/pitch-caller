import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { alertOwner, errorDetail } from "@/lib/alerts";
import { runReports } from "@/lib/report_jobs";
import { siteOrigin } from "@/lib/site";

// Builds and emails the outing reports and final recaps that are due (lib/report_jobs.ts).
// - POST from the game app right after a sync sends something up (app/roster.js reportsReady), with the signed-in
//   coach's own access token: only a member of that team can start it, and it runs for that team only.
// - GET from the host's daily scheduler with "Authorization: Bearer $CRON_SECRET": every team, so a report the app's call
//   missed (a closed tab, a dropped connection, a server that stopped) still goes out; and it calls the other
//   daily job (/api/cron/retention, over HTTP, never imported) for the lapse exports a stopped server left unfinished.
// Running twice is safe, also on two hosts at once: each email is claimed in report_mail before it's sent.
// Projected v1 (A3c): both also start the projection job, by calling /api/projections/run over HTTP after this answer
// (never by importing it: Drew's rulings 6 and fifth-set 4; dash_fetch.test.ts). It runs whether or not the reports
// run succeeds, and its own failure never touches this one.
export const maxDuration = 300;
const reply = (body: Record<string, unknown>, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

// the projection job's trigger: an HTTP call to its own route, after this response (next/server after()); never throws
function kickProjections(base: string, auth: string, body?: Record<string, unknown>) {
  after(async () => {
    try {
      const res = await fetch(`${base}/api/projections/run`, { method: body ? "POST" : "GET", cache: "no-store",
        headers: { authorization: auth, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
      if (!res.ok) { console.error("projections trigger refused", res.status); await alertOwner("projections_run", { code: res.status }); }
    } catch (e) { console.error("projections trigger failed", (e as Error).message); await alertOwner("projections_run", errorDetail(e)); }
  });
}

function cronAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(request.headers.get("authorization") || ""), want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function GET(request: Request) {
  if (!process.env.CRON_SECRET) return reply({ error: "not_configured" }, 503);
  if (!cronAuthorized(request)) return reply({ error: "unauthorized" }, 401);
  kickProjections(siteOrigin(request.headers), `Bearer ${process.env.CRON_SECRET}`);
  const site = siteOrigin(request.headers);
  const left = fetch(`${site}/api/cron/retention`, { cache: "no-store", headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } }).then((r) => r.ok, () => false);   // it tells the owner itself
  try { const done = await runReports(site), finished = await left; return reply({ ...done, finished }, finished ? 200 : 500); }
  catch (e) { console.error("reports run failed", (e as Error).message); await alertOwner("reports_run", errorDetail(e)); return reply({ error: "failed" }, 500); }
}

export async function POST(request: Request) {
  const url = process.env.SUPABASE_URL, pub = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !pub) return reply({ error: "not_configured" }, 503);
  const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  const body = (await request.json().catch(() => null)) as { team?: unknown } | null;
  const team = typeof body?.team === "string" && /^[0-9a-f-]{36}$/.test(body.team) ? body.team : null;
  if (!token || !team) return reply({ error: "bad_request" }, 400);
  // the caller's own teams, as the caller (his token): a coach or player on this team may start its run
  const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/pc_my_teams`, { method: "POST", cache: "no-store",
    headers: { apikey: pub, authorization: `Bearer ${token}`, "content-type": "application/json" }, body: "{}" });
  if (!res.ok) return reply({ error: "unauthorized" }, 401);
  const teams = (await res.json().catch(() => [])) as { team_id: string; role: string | null; active: boolean }[];
  if (!teams.some((t) => t.team_id === team && t.role && t.active)) return reply({ error: "forbidden" }, 403);
  kickProjections(siteOrigin(request.headers), `Bearer ${token}`, { team });
  try { return reply(await runReports(siteOrigin(request.headers), team)); }
  catch (e) { console.error("reports run failed", (e as Error).message); await alertOwner("reports_run", errorDetail(e)); return reply({ error: "failed" }, 500); }
}
