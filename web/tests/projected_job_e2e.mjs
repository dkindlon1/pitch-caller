// A3c: the Projected background job, its cache and the team switch, against the LOCAL Supabase seeded by
// web/tests/dash_seed.js (TEST DATA). Run with the react-server condition (lib/projected_store.ts is server-only):
//   node --conditions=react-server web/tests/projected_job_e2e.mjs
// Checks:
//   1. the team switch is off by default; a coach who manages the roster turns it on and off; a player and another team's
//      coach can't; nothing but on/off is accepted;
//   2. the first run writes one cache row per pitcher (HS team), keyed by the bundle's own hash + his data version; a second
//      run with nothing new writes nothing (every key unchanged);
//   3. a new PitchIQ-called pitch for one pitcher rebuilds only him; a pitch the coach called by hand changes nothing;
//   4. a bundle change rebuilds (a stored key under another bundle hash is recomputed);
//   5. a failed run keeps the last good result and its date and records the failure; the next good run clears it;
//   6. a college team is skipped (nothing stored); an unconsented minor is skipped and his row is dropped;
//   7. a signed-in person can't write the cache (only the job's server key can).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");
const { Client } = require("pg");
const here = path.dirname(fileURLToPath(import.meta.url));
const seed = JSON.parse(fs.readFileSync(path.join(here, "screens/dash_seed.json"), "utf8"));
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: path.join(here, "../.."), shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(S.API_URL) || !/@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) throw new Error("local Supabase only");
process.env.SUPABASE_URL = S.API_URL; process.env.SUPABASE_SERVICE_ROLE_KEY = S.SECRET_KEY;
const { storeProjections, storeAllProjections } = await import("../lib/projected_store.ts");
const bundle = JSON.parse(fs.readFileSync(path.join(here, "../lib/engine_v14_bundle.json"), "utf8"));

let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) { pass++; console.log(`  ok   ${what}`); } else { fail++; console.log(`  FAIL ${what}`); } };
const signIn = async (who) => { const c = createClient(S.API_URL, S.PUBLISHABLE_KEY, { auth: { persistSession: false } }); const { error } = await c.auth.signInWithPassword({ email: `${who}@test.local`, password: seed.pass }); if (error) throw error; return c; };
const db = new Client({ connectionString: S.DB_URL }); await db.connect();
const T = seed.team;
const rows = async (team = T) => (await db.query("select pitcher_id, cache_key, data, built_at, failed_at, fail_reason from public.projections where program_id = $1 order by pitcher_id", [team])).rows;
const switchOf = async () => (await db.query("select projected_players from public.programs where id = $1", [T])).rows[0].projected_players;

const seedPitches14 = (await db.query("select doc->'pitches' p from public.pitchers where program_id = $1 and id = 'pit_sim14'", [T])).rows[0].p;
if (!Array.isArray(seedPitches14) || !seedPitches14.length) throw new Error("pit_sim14's pitches aren't the seed's (an earlier run died mid-test): run web/tests/dash_seed.js again");
await db.query("delete from public.events where program_id = $1 and id like 'ev_a3c_%'", [T]);   // a failed earlier run's leftovers
await db.query("delete from public.minors where program_id = $1 and pitcher_id = 'pit_sim31'", [T]);
await db.query("update public.pitchers set doc = doc - 'deletedAt' where program_id = $1 and id = 'pit_sim53'", [T]);
const coach = await signIn("coach"), player = await signIn("player"), other = await signIn("other");

console.log("1. The team switch");
check((await switchOf()) === false, "off by default (a new team: only coaches see Projected)");
const set = (c, v) => c.rpc("pc_set_projected_players", { p: T, players_see: v });
check((await set(player, true)).error?.code === "42501", "a player can't turn it on");
check((await set(other, true)).error?.code === "42501", "another team's coach can't turn it on");
check((await switchOf()) === false, "still off");
check(!(await set(coach, true)).error && (await switchOf()) === true, "the head coach turns it on");
check((await set(coach, null)).error?.code === "22023", "nothing but on or off");
check(!(await set(coach, false)).error && (await switchOf()) === false, "and off again");

console.log("2. First run, then a run with nothing new");
await db.query("delete from public.projections where program_id = $1", [T]);   // start from an empty cache
let t0 = Date.now();
const r1 = await storeProjections(T);
const ms1 = Date.now() - t0;
const after1 = await rows();
check(r1.pitchers === 8 && r1.written === 8 && r1.failed === 0, `first run: ${r1.written} of ${r1.pitchers} pitchers written, ${r1.failed} failed (${(ms1 / 1000).toFixed(1)} s)`);
check(after1.length === 8 && after1.every((x) => x.cache_key.startsWith(bundle.hash + ":") && x.built_at && !x.failed_at), "one row per pitcher, keyed by the bundle's own hash + his data version, with its date");
const p14 = after1.find((x) => x.pitcher_id === "pit_sim14"), p53 = after1.find((x) => x.pitcher_id === "pit_sim53");
check(p14.data.pitches > 0 && p14.data.levers.some((l) => l.status !== "not enough yet"), `Sim Pitcher 14: ${p14.data.pitches} PitchIQ-called pitches, levers ${p14.data.levers.map((l) => `${l.lever}/${l.pitch}:${l.status}`).join(", ")}`);
check(p53.data.pitches === 0 && p53.data.levers.every((l) => l.status === "not enough yet"), "Sim Pitcher 53 (nothing yet): stored, every lever not enough yet");
t0 = Date.now();
const r2 = await storeProjections(T);
check(r2.written === 0 && r2.unchanged === 8, `second run with nothing new: ${r2.written} written, ${r2.unchanged} unchanged (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
check(JSON.stringify(await rows()) === JSON.stringify(after1), "the cache is byte-identical after it");

console.log("3. A new pitch rebuilds only that pitcher");
const last = (await db.query("select id, game_id, doc from public.events where program_id = $1 and pitcher_id = 'pit_sim14' and deleted_at is null and doc->>'source' = 'engine' order by (doc->>'n')::int desc limit 1", [T])).rows[0];
const addEv = async (id, extra) => db.query("insert into public.events (program_id, id, doc) values ($1, $2, $3)", [T, id, { ...last.doc, id, n: Number(last.doc.n) + 1000 + extra.n, count: "0-0", res: "ball", paEnd: null, ...extra }]);
await addEv("ev_a3c_manual", { n: 1, source: "manual" });
const before3 = await rows();
const r3 = await storeProjections(T);
const changed3 = (await rows()).filter((x, i) => x.cache_key !== before3[i]?.cache_key).map((x) => x.pitcher_id);
check(r3.written === 0 && !changed3.length, `(rebuilt: ${changed3.join(", ") || "none"}) ` + "a pitch the coach called by hand: nothing rebuilt (the projection uses PitchIQ-called pitches only)");
await addEv("ev_a3c_engine", { n: 2 });
const r4 = await storeProjections(T);
const after4 = await rows();
check(r4.written === 1 && r4.unchanged === 7, `a new PitchIQ-called pitch: ${r4.written} rebuilt, ${r4.unchanged} unchanged`);
check(after4.find((x) => x.pitcher_id === "pit_sim14").cache_key !== p14.cache_key, "his cache key changed");

console.log("4. A bundle change rebuilds");
await db.query("update public.projections set cache_key = $2 || substr(cache_key, 65) where program_id = $1 and pitcher_id = 'pit_sim22'", [T, "f".repeat(64)]);
const r5 = await storeProjections(T);
check(r5.written === 1 && (await rows()).find((x) => x.pitcher_id === "pit_sim22").cache_key.startsWith(bundle.hash + ":"), "a row stored under another bundle's hash is recomputed under this one");

console.log("5. A failed run keeps the last good result");
const good = (await rows()).find((x) => x.pitcher_id === "pit_sim14");
await addEv("ev_a3c_engine2", { n: 3 });
const r6 = await storeProjections(T, "pit_sim14", () => { throw new Error("simulated failure"); });
const failed = (await rows()).find((x) => x.pitcher_id === "pit_sim14");
check(r6.failed === 1, "the run failed for him");
check(JSON.stringify(failed.data) === JSON.stringify(good.data) && +failed.built_at === +good.built_at, "his last good result and its date are kept");
check(failed.failed_at && failed.fail_reason === "simulated failure", "the failure is recorded (when and why)");
const r7 = await storeProjections(T, "pit_sim14");
const fixed = (await rows()).find((x) => x.pitcher_id === "pit_sim14");
check(r7.written === 1 && !fixed.failed_at && !fixed.fail_reason && fixed.built_at > good.built_at, "the next good run replaces it and clears the failure");

console.log("6. Levels and minors");
const orgC = (await db.query("select org_id from public.programs where id = $1", [T])).rows[0].org_id;
const college = (await db.query("insert into public.programs (name, level, org_id, timezone, status) values ('College TEST DATA', 'college', $1, 'America/New_York', 'active') returning id", [orgC])).rows[0].id;
await db.query("insert into public.pitchers (program_id, id, doc) select $2, id, doc from public.pitchers where program_id = $1 and id = 'pit_sim14'", [T, college]);
await db.query("insert into public.games (program_id, id, doc) select $2, id, doc from public.games where program_id = $1", [T, college]);
await db.query("insert into public.events (program_id, id, doc) select $2, id, doc from public.events where program_id = $1 and pitcher_id = 'pit_sim14'", [T, college]);
const rc = await storeProjections(college);
check(rc.skipped_level && (await rows(college)).length === 0, "a college team: skipped, nothing stored");
await db.query("insert into public.projections (program_id, pitcher_id, cache_key, data, built_at) values ($1, 'pit_sim14', 'x', '{}'::jsonb, now())", [college]);
await db.query("insert into public.members (program_id, user_id, role) values ($1, $2, 'head')", [college, seed.users.coach.id]);
const seenC = async () => (await coach.from("projections").select("pitcher_id").eq("program_id", college)).data?.length ?? -1;
check((await seenC()) === 0, "and a row stored there anyway is never readable, by a head coach of that team (the read rule checks the level)");
await db.query("update public.programs set level = 'hs' where id = $1", [college]);
check((await seenC()) === 1, "(control: the same team at HS level, the same coach reads it, so the check above can fail)");
await db.query("delete from public.events where program_id = $1", [college]); await db.query("delete from public.games where program_id = $1", [college]);
await db.query("delete from public.pitchers where program_id = $1", [college]); await db.query("delete from public.projections where program_id = $1", [college]);
await db.query("delete from public.members where program_id = $1", [college]);
await db.query("delete from public.programs where id = $1", [college]);
await db.query("insert into public.minors (program_id, pitcher_id) values ($1, 'pit_sim31')", [T]);
check(!(await rows()).some((x) => x.pitcher_id === "pit_sim31"), "a player marked as a minor without consent: his row is dropped at once");
const rm = await storeProjections(T);
check(rm.pitchers === 7 && !(await rows()).some((x) => x.pitcher_id === "pit_sim31"), "and the job skips him");
// review 1: a run that was going while he was held writes his row back after the trigger deleted it
const r31 = (await db.query("select cache_key, data from public.projections where program_id = $1 and pitcher_id = 'pit_sim22'", [T])).rows[0];
await db.query("insert into public.projections (program_id, pitcher_id, cache_key, data, built_at) values ($1, 'pit_sim31', $2, $3, now())", [T, r31.cache_key, r31.data]);
check(((await coach.from("projections").select("pitcher_id").eq("program_id", T).eq("pitcher_id", "pit_sim31")).data || []).length === 0
  && ((await coach.from("projections").select("pitcher_id").eq("program_id", T).eq("pitcher_id", "pit_sim22")).data || []).length === 1,
  "a row written back for him by a run already going: his coach can't read it (and reads another pitcher's on the same team)");
const rm2 = await storeProjections(T);
check(rm2.removed === 1 && !(await rows()).some((x) => x.pitcher_id === "pit_sim31"), "and the next run deletes it");
await db.query("delete from public.minors where program_id = $1 and pitcher_id = 'pit_sim31'", [T]);
// review 2: a child deleted at a parent's request while a run was going (the run writes his row back after the trigger)
await db.query("insert into public.purged (program_id, pitcher_id) values ($1, 'pit_sim52')", [T]);
check(!(await rows()).some((x) => x.pitcher_id === "pit_sim52"), "a child deleted at a parent's request: his row goes at once");
await db.query("insert into public.projections (program_id, pitcher_id, cache_key, data, built_at) values ($1, 'pit_sim52', $2, $3, now())", [T, r31.cache_key, r31.data]);
check(((await coach.from("projections").select("pitcher_id").eq("program_id", T).eq("pitcher_id", "pit_sim52")).data || []).length === 0, "a row written back for him by a run already going: his coach can't read it");
const rp = await storeProjections(T, "pit_sim14");
check(rp.removed === 1 && !(await rows()).some((x) => x.pitcher_id === "pit_sim52"), "and the next run, even one for another pitcher, deletes it and doesn't compute him");
await db.query("delete from public.purged where program_id = $1 and pitcher_id = 'pit_sim52'", [T]);
// review 4: a malformed pitcher record (his pitches not a list) fails him alone; the rest of the team still runs
const before22 = (await rows()).find((x) => x.pitcher_id === "pit_sim22");
await db.query("update public.pitchers set doc = doc || jsonb_build_object('pitches', '{}'::jsonb) where program_id = $1 and id = 'pit_sim14'", [T]);
await db.query("update public.projections set cache_key = 'stale-for-test' where program_id = $1 and pitcher_id = 'pit_sim22'", [T]);
const rb = await storeProjections(T);
const after = await rows(), r14b = after.find((x) => x.pitcher_id === "pit_sim14"), r22b = after.find((x) => x.pitcher_id === "pit_sim22");
check(rb.failed === 1 && r14b.failed_at && r14b.fail_reason === "bad pitcher record" && r14b.data, "a bad pitcher record: he alone fails, his last good result kept and the failure recorded");
check(r22b.cache_key === before22.cache_key && !r22b.failed_at, "and a pitcher after him in the run is still recomputed");
await db.query("update public.pitchers set doc = doc || jsonb_build_object('pitches', $2::jsonb) where program_id = $1 and id = 'pit_sim14'", [T, JSON.stringify(seedPitches14)]);
check(!(await storeProjections(T, "pit_sim14")).failed && !(await rows()).find((x) => x.pitcher_id === "pit_sim14").failed_at, "put right, his next run clears the failure");
// a pitcher taken off the roster: no longer computed, and his row goes
await db.query(`update public.pitchers set doc = doc || jsonb_build_object($$deletedAt$$, 1) where program_id = $1 and id = $$pit_sim53$$`, [T]);
const rd = await storeProjections(T);
check(rd.removed === 1 && !(await rows()).some((x) => x.pitcher_id === "pit_sim53"), "a pitcher off the roster: his row is deleted, he is not computed");
await db.query("update public.pitchers set doc = doc - 'deletedAt' where program_id = $1 and id = 'pit_sim53'", [T]);

console.log("6b. More teams than one run has time for: the next run starts where this one stopped");
{
  const org = (await db.query("select org_id from public.programs where id = $1", [T])).rows[0].org_id;
  const extra = (await db.query("insert into public.programs (org_id, name, level, status) select $1, 'Budget ' || g, 'hs', 'active' from generate_series(1, 2) g returning id", [org])).rows.map((x) => x.id);
  const want = (await db.query("select id from public.programs where status in ('active', 'ending') and level in ('hs', 'travel') order by id")).rows.map((x) => x.id);
  const got = []; let next, runs = 0;
  do { const r = await storeAllProjections(next, 0); got.push(...r.runs.map((x) => x.team)); next = r.next; runs++; } while (next && runs < 20);   // no time at all: one team a run
  check(want.length >= 3 && got.join() === want.join() && runs === want.length, `every team once, in order (${got.length} teams in ${runs} runs)`);
  await db.query("delete from public.programs where id = any($1)", [extra]);
}

console.log("7. Only the job writes the cache");
const w1 = await coach.from("projections").update({ cache_key: "hacked" }).eq("program_id", T).select();
const w2 = await coach.from("projections").insert({ program_id: T, pitcher_id: "zz", cache_key: "x" });
check((w1.error || (w1.data || []).length === 0) && !!w2.error && !(await rows()).some((x) => x.cache_key === "hacked" || x.pitcher_id === "zz"), "a coach can't change or add a cache row");

// leave the seed as it was: drop the added events, rebuild
await db.query("delete from public.events where program_id = $1 and id like 'ev_a3c_%'", [T]);
await storeProjections(T);
await db.end();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
