// A4e: TEST DATA test pitchers for the A4 screens, on the LOCAL Supabase only, after web/tests/dash_seed.js. It adds
// nothing to the main test team's roster (so its recap, its other tests and its pages stay as they are). It writes:
//   on the main team (Sim Varsity, HS), through the real functions as its head coach:
//     shape only  Sim Pitcher 22 (lefty, no uploads): curve "sweeping, a lot"; arm slot sidearm
//     both        Sim Pitcher 14 (righty, uploads): fastball "running", slider "sweeper"; arm slot over the top
//                 (superseded by his measured release height)
//     measured    Sim Pitcher 50 (uploads): nothing said
//   on the other school's team (Other Varsity, HS), head coach other@test.local:
//     a lefty     "A4 Lefty (TEST DATA)": fastball "running", slider "sweeper"; arm slot low three-quarters
//                 (so the sided fit notes show their left-handed text on screen)
//     A4f         "A4 Record (TEST DATA)", a righty whose pitcher record carries shape tags (Drew's eighth set,
//                 ruling 3): fastball record "rides", said "running" (they differ); slider record and said "sweeper"
//                 (agree); curve record "12-6", said "slow" (differ); changeup record "fade", nothing said (record only);
//                 sinker no record tag, said "sinking" (perceived only); splitter neither (none); cutter record
//                 "sinking", a tag the bundle has no cutter tag for (words only); arm slot low three-quarters
//   a new college team for the other school ("A4 College (TEST DATA)", level college):
//     a college pitcher "A4 College Righty (TEST DATA)": fastball "riding", curve "12-6"; arm slot over the top
//                 (fit notes never show at college; his words do)
// Writes web/tests/screens/a4_seed.json (ignored by git). Refuses to run unless the Supabase API and database are local.
// The picks and the extra pitcher and team DO change what other suites see (perceived_access_e2e expects no picks on the
// main team; projected_trigger_e2e expects other@ to head one team with no pitchers), so web/tests/a4_screens.mjs runs
// this itself and runs --undo in its finally; run it by hand only with --undo after.
//   node v14/analytics/a4/seed_a4.mjs [--undo]
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(here, "../../..");
const { Client } = require(path.join(ROOT, "node_modules/pg"));
const local = (u) => /^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(u) || /^postgres(ql)?:\/\/[^@]*@(127\.0\.0\.1|localhost)[:/]/.test(u);
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!local(S.API_URL) || !local(S.DB_URL)) throw new Error("refusing to run against a non-local Supabase");
const seed = JSON.parse(fs.readFileSync(path.join(ROOT, "web/tests/screens/dash_seed.json"), "utf8"));
const API = S.API_URL, PUB = S.PUBLISHABLE_KEY, PASS = seed.pass;
const db = new Client({ connectionString: S.DB_URL }); await db.connect();
const http = async (method, url, { token, body } = {}) => {
  const res = await fetch(API + url, { method, headers: { apikey: PUB, authorization: `Bearer ${token || PUB}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${url}: ${res.status} ${JSON.stringify(json)}`);
  return json;
};
const tokens = {};
const tokenOf = async (n) => tokens[n] || (tokens[n] = (await http("POST", "/auth/v1/token?grant_type=password", { body: { email: `${n}@test.local`, password: PASS } })).access_token);
const rpc = async (n, fn, args = {}) => http("POST", `/rest/v1/rpc/${fn}`, { token: await tokenOf(n), body: args });
const t0 = Date.UTC(2026, 4, 1);
const push = async (who, p, tbl, rows) => {
  const r = await rpc(who, "pc_push", { p, tbl, rows: rows.map((x) => ({ createdAt: t0, updatedAt: t0, ...x })) });
  if (r.rejected && r.rejected.length) throw new Error(`${tbl}: ${JSON.stringify(r.rejected).slice(0, 400)}`);
};
const TYPE = { FB: "Four-seam", SL: "Slider", CB: "Curveball", CH: "Changeup" };
const pitcher = (id, teamId, name, hand, kinds) => ({ id, teamId, name, number: "", hand, role: "SP", slot: "three-quarter", notes: "TEST DATA: A4 test pitcher", pitchLimit: "", useLearned: true,
  pitches: kinds.map(([k, nm]) => ({ id: `pt_${id}_${k}`, type: TYPE[k], name: nm, kind: k, grade: 3, command: 3, feel: 0.6, active: true })) });

const T = seed.team, TO = seed.otherTeam;
// --undo (A4e review 2): take every row this script made away again, so the other suites see the database as
// dash_seed.js left it (no picks on the main team, the other school's team without a pitcher, one team for other@)
if (process.argv.includes("--undo")) {
  const col = (await db.query("select id from public.programs where org_id = $1 and name = 'A4 College (TEST DATA)'", [seed.otherOrg])).rows[0]?.id;
  await db.query("delete from public.perceived_shapes where program_id = any($1::uuid[])", [[T, TO]]);
  await db.query("delete from public.perceived_slots where program_id = any($1::uuid[])", [[T, TO]]);
  await db.query("delete from public.projections where program_id = $1 and pitcher_id = 'pit_a4_lefty'", [TO]);
  await db.query("delete from public.pitchers where program_id = $1 and id = any($2::text[])", [TO, ["pit_a4_lefty", "pit_a4_record"]]);
  await db.query("delete from public.projections where program_id = $1 and pitcher_id = 'pit_a4_record'", [TO]);
  await db.query("delete from public.teams where program_id = $1 and id = 'tea_a4_other_000000000000001'", [TO]);
  if (col) await db.query("delete from public.programs where id = $1", [col]);   // cascades to its members, teams, pitchers and picks
  try { fs.unlinkSync(path.join(ROOT, "web/tests/screens/a4_seed.json")); } catch { /* already gone */ }
  console.log("A4 TEST DATA removed");
  await db.end(); process.exit(0);
}
// the main team: picks through the real functions, as its head coach
const say = async (who, team, pit, kind, card, how = null) => { await rpc(who, "pc_perceived_shape_set", { p: team, pitcher: pit, pitch: `pt_${pit}_${kind}`, card_id: card, how }); };
const slot = async (who, team, pit, pick) => { await rpc(who, "pc_perceived_slot_set", { p: team, pitcher: pit, pick }); };
await db.query("delete from public.perceived_shapes where program_id = $1", [T]);
await db.query("delete from public.perceived_slots where program_id = $1", [T]);
await say("coach", T, "pit_sim22", "CB", "CB sweeping", "a lot"); await slot("coach", T, "pit_sim22", "sidearm");
await say("coach", T, "pit_sim14", "FB", "FB runs"); await say("coach", T, "pit_sim14", "SL", "SL sweeper"); await slot("coach", T, "pit_sim14", "over the top");

// the other school's HS team: a lefty
const OTEAM = "tea_a4_other_000000000000001", CTEAM = "tea_a4_college_0000000000001";
await push("other", TO, "teams", [{ id: OTEAM, name: "Other Varsity (TEST DATA)", isOurs: true, level: "hs" }]);
await push("other", TO, "pitchers", [pitcher("pit_a4_lefty", OTEAM, "A4 Lefty (TEST DATA)", "L", [["FB", "Fastball"], ["SL", "Slider"], ["CH", "Changeup"]])]);
// A4f: a pitcher whose record carries shape tags (each pitch: id suffix, kind, type, name, the record's shape)
const recPitcher = { ...pitcher("pit_a4_record", OTEAM, "A4 Record (TEST DATA)", "R", []), pitches: [
  ["FB", "FB", "Four-seam", "Fastball", "rides"], ["SL", "SL", "Slider", "Slider", "sweeper"], ["CB", "CB", "Curveball", "Curveball", "12-6"],
  ["CH", "CH", "Changeup", "Changeup", "fade"], ["SI", "SI", "Sinker", "Sinker", ""], ["CH2", "CH", "Splitter", "Splitter", ""], ["FC", "FC", "Cutter", "Cutter", "sinking"],
].map(([suf, kind, type, name, shape]) => ({ id: `pt_pit_a4_record_${suf}`, type, name, kind, shape, grade: 3, command: 3, feel: 0.6, active: true })) };
await push("other", TO, "pitchers", [recPitcher]);
await rpc("other", "pc_perceived_shape_set", { p: TO, pitcher: "pit_a4_record", pitch: "pt_pit_a4_record_FB", card_id: "FB runs", how: null });
await rpc("other", "pc_perceived_shape_set", { p: TO, pitcher: "pit_a4_record", pitch: "pt_pit_a4_record_SL", card_id: "SL sweeper", how: null });
await rpc("other", "pc_perceived_shape_set", { p: TO, pitcher: "pit_a4_record", pitch: "pt_pit_a4_record_CB", card_id: "CB slow", how: null });
await rpc("other", "pc_perceived_shape_set", { p: TO, pitcher: "pit_a4_record", pitch: "pt_pit_a4_record_SI", card_id: "SI drop", how: null });
await slot("other", TO, "pit_a4_record", "low three-quarters");
await say("other", TO, "pit_a4_lefty", "FB", "FB runs"); await say("other", TO, "pit_a4_lefty", "SL", "SL sweeper"); await slot("other", TO, "pit_a4_lefty", "low three-quarters");

// a college team for the other school (made once; found again on a rerun)
let college = (await db.query("select id from public.programs where org_id = $1 and name = 'A4 College (TEST DATA)'", [seed.otherOrg])).rows[0]?.id;
if (!college) {
  college = await rpc("other", "pc_create_team", { org: seed.otherOrg, name: "A4 College (TEST DATA)", level: "college", timezone: "America/New_York", join_as: "head" });
  await db.query("update public.programs set status = 'active' where id = $1", [college]);
}
await push("other", college, "teams", [{ id: CTEAM, name: "A4 College (TEST DATA)", isOurs: true, level: "college" }]);
await push("other", college, "pitchers", [pitcher("pit_a4_college", CTEAM, "A4 College Righty (TEST DATA)", "R", [["FB", "Fastball"], ["CB", "Curveball"]])]);
await say("other", college, "pit_a4_college", "FB", "FB rides"); await say("other", college, "pit_a4_college", "CB", "CB 12-6"); await slot("other", college, "pit_a4_college", "over the top");

const level = (await db.query("select level from public.programs where id = $1", [college])).rows[0].level;
const out = { testData: "simulated, local only", team: T, otherTeam: TO, college, collegeLevel: level,
  states: { shapeOnly: "pit_sim22", both: "pit_sim14", measured: "pit_sim50", lefty: "pit_a4_lefty", college: "pit_a4_college", record: "pit_a4_record" } };
fs.writeFileSync(path.join(ROOT, "web/tests/screens/a4_seed.json"), JSON.stringify(out, null, 2));
const n = (await db.query("select count(*) from public.perceived_shapes")).rows[0].count, m = (await db.query("select count(*) from public.perceived_slots")).rows[0].count;
console.log(`A4 TEST DATA seeded: ${n} shapes, ${m} arm slots; college team ${college} (level ${level})`);
await db.end();
