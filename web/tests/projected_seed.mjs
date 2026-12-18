// TEST DATA ONLY (A3e). The Projected screens' seed pitchers, added to the LOCAL Supabase after web/tests/dash_seed.js
// (and after the Projected e2e tests, which count the dashboard seed's own pitchers). It never resets anything. On the
// coach's TEST DATA organization it makes:
//   "Projected demo (TEST DATA)", an HS team the coach heads, with
//     pit_cmd60  Sim Pitcher 60 (command): Sim Pitcher 14's 608 simulated pitches with a planted fastball whose strike
//                grade is low (3) and confidence grade high (8): his command rows show with plenty of pitches (280 fastballs).
//                The model still ranks missing bats first for him (as for every full simulated pitcher; tried 3/8, 2/6,
//                1/5 and 3/10), so command sits under "Also in range" (flagged to Drew);
//     pit_early61 Sim Pitcher 61 (early): Sim Pitcher 31's 99 pitches, so his rows show "early (shows from 50)";
//     pit_few62  Sim Pitcher 62 (under the minimum): Sim Pitcher 40's 7 pitches, every row "not enough yet";
//   "Sim College (TEST DATA)", a college team the coach heads, with pit_col63 (Sim Pitcher 14's pitches): no Projected.
// Then it runs the job for both teams (the college one stores nothing). Writes web/tests/screens/projected_seed.json.
//   node --conditions=react-server web/tests/projected_seed.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { Client } = require("pg");
const { standardSet } = require("../../v14/analytics/a1/sim_games.js");
const here = path.dirname(fileURLToPath(import.meta.url));
const seed = JSON.parse(fs.readFileSync(path.join(here, "screens/dash_seed.json"), "utf8"));
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: path.join(here, "../.."), shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(S.API_URL) || !/@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) throw new Error("local Supabase only");
process.env.SUPABASE_URL = S.API_URL; process.env.SUPABASE_SERVICE_ROLE_KEY = S.SECRET_KEY;
const { storeProjections } = await import("../lib/projected_store.ts");

const API = S.API_URL, PUB = S.PUBLISHABLE_KEY;
const http = async (method, url, { token, body } = {}) => {
  const res = await fetch(API + url, { method, headers: { apikey: PUB, authorization: `Bearer ${token || PUB}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${url}: ${res.status} ${JSON.stringify(json)}`);
  return json;
};
const token = (await http("POST", "/auth/v1/token?grant_type=password", { body: { email: "coach@test.local", password: seed.pass } })).access_token;
const rpc = (fn, args) => http("POST", `/rest/v1/rpc/${fn}`, { token, body: args });
const db = new Client({ connectionString: S.DB_URL }); await db.connect();

const old = (await db.query("select id from public.programs where org_id = $1 and name in ('Projected demo (TEST DATA)', 'Sim College (TEST DATA)')", [seed.org])).rows;
if (old.length) throw new Error("already seeded: run web/tests/dash_seed.js first (it resets the local database)");
const t0 = Date.UTC(2026, 4, 1);
const push = async (p, tbl, rows) => {
  for (let i = 0; i < rows.length; i += 100) {
    const r = await http("POST", "/rest/v1/rpc/pc_push", { token, body: { p, tbl, rows: rows.slice(i, i + 100).map((x) => ({ createdAt: t0, updatedAt: t0, ...x })) } });
    if (r.rejected && r.rejected.length) throw new Error(`${tbl}: ${JSON.stringify(r.rejected).slice(0, 400)}`);
  }
};
const TYPE = { FB: "Four-seam", SL: "Slider", CB: "Curveball", CH: "Changeup", SI: "Sinker" }, SHAPE = { FB: "rides", SL: "gyro", CB: "12-6", CH: "fade", SI: "run" };
const base = Object.fromEntries(standardSet(0).map((p) => [p.id, p]));
// a copy of a simulated pitcher under a new id (every id that names him is rewritten)
const copy = (from, id, name, grades = {}) => {
  const p = JSON.parse(JSON.stringify(base[from]).split(from).join(id));
  p.name = name;
  for (const x of p.pitches) Object.assign(x, grades[x.kind] || {});
  return p;
};
async function team(name, level, list) {
  const t = await rpc("pc_create_team", { org: seed.org, name, level, timezone: "America/New_York", join_as: "head" });
  await db.query("update public.programs set status = 'active' where id = $1", [t]);
  const OURS = `tea_${level}_demo_ours_000000001`, OPP = `tea_${level}_demo_opp_0000000001`;
  await push(t, "teams", [{ id: OURS, name, isOurs: true, level }, { id: OPP, name: "Sim Opponents (TEST DATA)", isOurs: false, level, notes: "" }]);
  await push(t, "pitchers", list.map((p, i) => ({ id: p.id, teamId: OURS, name: p.name, number: String(60 + i), hand: p.hand, role: "SP", slot: "three-quarter", notes: "TEST DATA: simulated pitcher",
    pitchLimit: "", useLearned: true, pitches: p.pitches.map((x) => ({ id: x.id, type: TYPE[x.kind], name: x.name, kind: x.kind, shape: SHAPE[x.kind], grade: 3, command: 3, feel: 0.6, active: true,
      strike_grade: x.strike_grade, confidence_grade: x.confidence_grade, strike_confirmed: true })) })));
  await push(t, "games", list.flatMap((p) => p.games.map((g) => ({ id: g.id, date: g.date, level, inputs: 3, logLoc: true, radar: false, status: "final", time: "16:00", sim: true,
    opponentId: OPP, staffIds: [p.id], starterId: p.id, lineup: [], catcherId: null, deviceId: "dev_sim_test_0001", setup: { engine: "v14", home: true, innings: 7, extrasRunner: false, umpSeed: "normal" } }))));
  await push(t, "events", list.flatMap((p) => p.events));
  return t;
}
const demo = await team("Projected demo (TEST DATA)", "hs", [
  copy("pit_sim14", "pit_cmd60", "Sim Pitcher 60 (command)", { FB: { strike_grade: +(process.env.PJ_SG || 3), confidence_grade: +(process.env.PJ_CG || 8) } }),
  copy("pit_sim31", "pit_early61", "Sim Pitcher 61 (early)"),
  copy("pit_sim40", "pit_few62", "Sim Pitcher 62 (under the minimum)"),
]);
const college = await team("Sim College (TEST DATA)", "college", [copy("pit_sim14", "pit_col63", "Sim Pitcher 63 (college)")]);
await storeProjections(seed.team);   // the dashboard seed's own team too (the screens show it)
const r1 = await storeProjections(demo), r2 = await storeProjections(college);
const rows = (await db.query("select pitcher_id, data from public.projections where program_id = $1 order by pitcher_id", [demo])).rows;
const sum = rows.map((x) => `${x.pitcher_id}: ${x.data ? `${x.data.pitches} pitches, biggest ${x.data.biggest ? `${x.data.biggest.lever} ${x.data.biggest.pitch_id}` : "none"}; ${x.data.levers.map((l) => `${l.lever}/${l.pitch} ${l.status} ${l.n}`).join(", ")}` : "no data"}`);
const nCol = (await db.query("select count(*)::int n from public.projections where program_id = $1", [college])).rows[0].n;
fs.writeFileSync(path.join(here, "screens/projected_seed.json"), JSON.stringify({ testData: "simulated, local only", demo, college, command: "pit_cmd60", early: "pit_early61", few: "pit_few62", collegePitcher: "pit_col63" }, null, 2));
await db.end();
console.log(`TEST DATA (local only): demo team ${demo} (job ${JSON.stringify(r1)}), college team ${college} (job ${JSON.stringify(r2)}, ${nCol} rows stored)`);
for (const s of sum) console.log("  " + s);
