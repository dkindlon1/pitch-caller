// A3c: the projection job's triggers, end to end, against the local production server (web/tests/start_local.sh 3120) and
// the LOCAL Supabase seeded by web/tests/dash_seed.js (TEST DATA). Each check removes one pitcher's cache row and waits for
// the job to put it back, so it shows the trigger ran the job:
//   1. the job's route (/api/projections/run): who may start it; (sixth set, ruling 5) every refused call, signed out or
//      not, and a call that names another team's pitcher, leave a removed row absent, so none of them ran the job for
//      this team; the cron GET refuses a missing or wrong secret (start the server with CRON_SECRET and pass the same
//      value here as CRON_SECRET_TEST; without it the GET answers 503, not configured);
//   2. End game sync: POST /api/reports/run, as the game app calls it after a sync (app/roster.js reportsReady);
//   3. an upload change: the player saves his upload's review (app/app/_uploads/actions.ts);
//   4. a page load computes nothing: the dashboard pages, opened with no cache row, leave it absent.
//   node web/tests/projected_trigger_e2e.mjs [--url http://localhost:3120]
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { Client } = require("pg");
const { chromium } = require("playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const URL_ = arg("--url", "http://localhost:3120");
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(URL_)) throw new Error("local servers only");
const seed = JSON.parse(fs.readFileSync(path.join(here, "screens/dash_seed.json"), "utf8"));
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: path.join(here, "../.."), shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(S.API_URL) || !/@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) throw new Error("local Supabase only");
let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) { pass++; console.log(`  ok   ${what}`); } else { fail++; console.log(`  FAIL ${what}`); } };
const db = new Client({ connectionString: S.DB_URL }); await db.connect();
const T = seed.team;
const token = async (who) => (await (await fetch(`${S.API_URL}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: S.PUBLISHABLE_KEY, "content-type": "application/json" }, body: JSON.stringify({ email: `${who}@test.local`, password: seed.pass }) })).json()).access_token;
const has = async (pid) => (await db.query("select 1 from public.projections where program_id = $1 and pitcher_id = $2", [T, pid])).rowCount === 1;
const drop = (pid) => db.query("delete from public.projections where program_id = $1 and pitcher_id = $2", [T, pid]);
const waitFor = async (pid, ms = 90000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await has(pid)) return Date.now() - t0; await new Promise((r) => setTimeout(r, 500)); } return -1; };
const post = (p, tok, body) => fetch(URL_ + p, { method: "POST", headers: { ...(tok ? { authorization: `Bearer ${tok}` } : {}), "content-type": "application/json" }, body: JSON.stringify(body) });
const coach = await token("coach"), player = await token("player"), other = await token("other");
const otherTeam = (await db.query("select m.program_id from public.members m join auth.users u on u.id = m.user_id where u.email = 'other@test.local' and m.role <> 'player' limit 1")).rows[0].program_id;
const snap = async () => (await db.query("select program_id, pitcher_id, cache_key, built_at, failed_at from public.projections order by 1, 2")).rows.map((r) => JSON.stringify(r)).join("\n");

console.log("1. The job's route: who may start it");
check((await post("/api/projections/run", null, { team: T })).status === 400, "no token: refused (400)");
check((await post("/api/projections/run", coach, { team: "not-a-team" })).status === 400, "not a team id: refused (400)");
check((await post("/api/projections/run", coach, { team: T, pitcher: "bad id!" })).status === 400, "not a pitcher id: refused (400)");
check((await post("/api/projections/run", "not-a-token", { team: T })).status === 401, "a made-up token: refused (401)");
check((await post("/api/projections/run", other, { team: T })).status === 403, "another team's coach: refused (403)");
const CRON = process.env.CRON_SECRET_TEST;
if (CRON) {
  check((await fetch(URL_ + "/api/projections/run")).status === 401, "the cron GET with no secret: refused (401)");
  check((await fetch(URL_ + "/api/projections/run", { headers: { authorization: "Bearer not-the-secret" } })).status === 401, "the cron GET with a wrong secret: refused (401)");
  check((await fetch(URL_ + "/api/projections/run", { headers: { authorization: `Bearer ${coach}` } })).status === 401, "the cron GET with a coach's own token: refused (401)");
} else check((await fetch(URL_ + "/api/projections/run")).status === 503, "the cron GET with no CRON_SECRET set here: not configured (503), nothing run");

console.log("1b. Refused and cross-team calls run nothing (sixth set, ruling 5)");
// one of this team's pitchers, his row removed: any call below that ran the job for this team would put it back
// merge pass M3b (Drew's ninth set, item 6; test setup only): on a fresh seed the job has never run, so there is no row
// yet (minor 56: the first run failed here). Build it first with the coach's own call, as the restore below does; the
// check itself is unchanged.
if (!(await has("pit_sim51"))) { await post("/api/projections/run", coach, { team: T, pitcher: "pit_sim51" }); await waitFor("pit_sim51", 30000); }
check(await has("pit_sim51"), "Sim Pitcher 51 has a cache row to remove (TEST DATA)");
// his row as it is, so the seed comes back exactly even if the job's rebuild below fails (review 2)
const [kept51] = (await db.query("select * from public.projections where program_id = $1 and pitcher_id = 'pit_sim51'", [T])).rows;
await drop("pit_sim51");
try {
const before = await snap();
const anonKey = S.PUBLISHABLE_KEY;   // what a signed-out browser holds: the public key, no user
const refused = [
  ["signed out, no token at all", await post("/api/projections/run", null, { team: T, pitcher: "pit_sim51" }), [400, 401]],
  ["signed out, the public key as the token", await post("/api/projections/run", anonKey, { team: T, pitcher: "pit_sim51" }), [401, 403]],
  ["signed out, a session cookie but no token", await fetch(URL_ + "/api/projections/run", { method: "POST", headers: { "content-type": "application/json", cookie: "sb-127-auth-token=made-up" }, body: JSON.stringify({ team: T, pitcher: "pit_sim51" }) }), [400, 401]],
  ["a made-up token", await post("/api/projections/run", "eyJhbGciOiJIUzI1NiJ9.e30.made-up", { team: T, pitcher: "pit_sim51" }), [401]],
  ["another team's coach, naming this team", await post("/api/projections/run", other, { team: T, pitcher: "pit_sim51" }), [403]],
  ["another team's coach, this team, no pitcher", await post("/api/projections/run", other, { team: T }), [403]],
  ["another team's coach, this team's id in capitals", await post("/api/projections/run", other, { team: T.toUpperCase(), pitcher: "pit_sim51" }), [400, 403]],
];
for (const [what, res, ok] of refused) check(ok.includes(res.status), `${what}: refused (${res.status})`);
// accepted, but for the caller's own team only: the other coach names his own team and this team's pitcher
const cross = await post("/api/projections/run", other, { team: otherTeam, pitcher: "pit_sim51" });
check(cross.status === 202, `another team's coach naming his own team and this team's pitcher: accepted for his own team only (${cross.status})`);
const crossAll = await post("/api/projections/run", other, { team: otherTeam });
check(crossAll.status === 202, `and his whole own team (${crossAll.status})`);
await new Promise((res) => setTimeout(res, 12000));
check(!(await has("pit_sim51")), "12 s later this team's removed row is still absent: none of those calls ran the job for this team");
check((await snap()) === before, "every cached row on every team is exactly as before (cache key, built and failed times)");
check((await db.query("select count(*)::int as n from public.projections where program_id = $1", [otherTeam])).rows[0].n === 0, "and nothing was written under the other coach's team (it has no such pitcher)");
} finally {
  // the seed back, whatever happened above; and the proof that 12 s was long enough to see a run
  await post("/api/projections/run", coach, { team: T, pitcher: "pit_sim51" });
  const wr = await waitFor("pit_sim51", 30000);
  if (wr < 0) { const cols = Object.keys(kept51); await db.query(`insert into public.projections (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) on conflict do nothing`, cols.map((c) => kept51[c])); }
  check(wr >= 0 && wr < 12000, `(seed restored: the coach's own call rebuilds the row in ${(wr / 1000).toFixed(1)} s, under the 12 s waited above, so that wait could see a run)`);
}
await drop("pit_sim22");
const r = await post("/api/projections/run", coach, { team: T, pitcher: "pit_sim22" });
check(r.status === 202, `the coach starts it for one pitcher: answered at once (${r.status})`);
const w1 = await waitFor("pit_sim22");
check(w1 >= 0, `and his cache row is back (${(w1 / 1000).toFixed(1)} s)`);

console.log("2. End game sync: POST /api/reports/run (as the game app calls it)");
await drop("pit_sim50");
const rr = await post("/api/reports/run", coach, { team: T });
check(rr.status === 200, `the reports run answers (${rr.status})`);
const w2 = await waitFor("pit_sim50");
check(w2 >= 0, `and the projection job ran for the team (a removed row is back, ${(w2 / 1000).toFixed(1)} s)`);
check((await post("/api/reports/run", other, { team: T })).status === 403, "another team's coach can't start either");

console.log("3. An upload change: the player saves his upload's review");
const up = (await db.query("select id from public.uploads where program_id = $1 and pitcher_id = 'pit_sim14' order by created_at limit 1", [T])).rows[0];
check(!!up, "Sim Pitcher 14 has an upload (TEST DATA)");
await drop("pit_sim14");
const b = await chromium.launch(), page = await (await b.newContext()).newPage();
await page.goto(URL_ + "/login");
await page.getByLabel("Email").first().fill("player@test.local"); await page.getByLabel("Password").first().fill(seed.pass);
await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/\/app/, { timeout: 30000 });
await page.goto(`${URL_}/app/me/${T}/pit_sim14/uploads/${up.id}`, { waitUntil: "networkidle" });
await page.locator('form[aria-label="Review pitches"] button[type="submit"]').click();
await page.waitForURL(/ok=reviewed/, { timeout: 30000 });
check(true, "the review saved (ok=reviewed)");
const w3 = await waitFor("pit_sim14");
check(w3 >= 0, `and the projection job ran for him (${(w3 / 1000).toFixed(1)} s)`);

console.log("4. A page load computes nothing");
await drop("pit_sim52");
const cpage = await (await b.newContext()).newPage();
await cpage.goto(URL_ + "/login");
await cpage.getByLabel("Email").first().fill("coach@test.local"); await cpage.getByLabel("Password").first().fill(seed.pass);
await cpage.getByRole("button", { name: "Sign in" }).click(); await cpage.waitForURL(/\/app/, { timeout: 30000 });
for (const p of [`/app/t/${T}/roster/pit_sim52/dashboard`, `/app/t/${T}/roster/pit_sim52`, `/app/t/${T}`]) await cpage.goto(URL_ + p, { waitUntil: "networkidle" });
await new Promise((res) => setTimeout(res, 8000));
check(!(await has("pit_sim52")), "the coach opened his dashboard, his page and the team page: still no cache row after 8 s");
await b.close();
// put the seed back: rebuild the removed row
await post("/api/projections/run", coach, { team: T, pitcher: "pit_sim52" });
check((await waitFor("pit_sim52")) >= 0, "(seed restored: his row rebuilt by the job)");
await db.end();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
