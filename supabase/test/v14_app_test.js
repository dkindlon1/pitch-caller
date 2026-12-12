/*
 * V1.4 app hookup, job H2, at the database (20261211000000_v14_app.sql): the V1.4 game-log fields are queryable on
 * events (filled by a trigger from each doc; older events and odd values stay null), and the two new per-pitch grades
 * (strike_grade, confidence_grade) are logged in grade_history like stuff and command, and can be reverted.
 * Run from the repo root: PGURL=postgresql://postgres@localhost:5432/postgres node supabase/test/v14_app_test.js
 */
const { Client } = require("pg");
const crypto = require("crypto");
const FX = require("./teams_fixture.js");
const BASE = process.env.PGURL || "postgresql://postgres@localhost:5432/postgres";
const DB = "pc_v14_app_test";
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };
const dbUrl = (n) => { const u = new URL(BASE); u.pathname = "/" + n; return u.toString(); };

(async () => {
  const a = new Client({ connectionString: BASE }); await a.connect();
  await a.query(`drop database if exists ${DB}`); await a.query(`create database ${DB}`); await a.end();
  const su = new Client({ connectionString: dbUrl(DB) }); await su.connect();
  try {
    await FX.applyAll(su);
    await su.query("alter default privileges in schema public grant all on functions to anon, authenticated, service_role");
    const U = {};
    for (const n of ["head", "player", "viewer"]) { U[n] = crypto.randomUUID(); await su.query("insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())", [U[n], n + "@x.org"]); }
    const t = await FX.newTeam(su, U.head, "Hawks", "hs");
    await FX.addMember(su, t, U.player, "player", ["p1"]); await FX.addMember(su, t, U.viewer, "viewer");
    const push = async (who, tbl, rows) => (await FX.asUser(su, U[who], "select public.pc_push($1, $2, $3::jsonb) as r", [t, tbl, JSON.stringify(rows)])).rows[0].r;
    const now = Date.now();
    const B = "09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d";

    console.log("1. Events: the V1.4 fields are queryable");
    const ev = (id, extra) => Object.assign({ id, createdAt: now, updatedAt: now, gameId: "g1", pitcherId: "p1", type: "pitch", kind: "FB", count: "0-0", res: "ball" }, extra);
    let r = await push("head", "events", [
      ev("e1", { source: "engine", seed: 4294967295, aim: { intent: "strike", spot: "down" }, shaken_off: [], inning: 3, result14: "ball", v14: { engine: "1.4.0", bundle_hash: B } }),
      ev("e2", { source: "manual", seed: null, aim: { intent: "chase_up", spot: null }, v14: { engine: "1.4.0", bundle_hash: B } }),
      ev("e3", {}),                                                                 // an older app's event
      ev("e4", { source: "coach", seed: -5, v14: "x" }),                            // odd values
      ev("e5", { source: "engine", seed: 4294967296, v14: { bundle_hash: B } }),     // a seed past 2^32 - 1
      ev("e6", { source: "engine", seed: 12.5 })]);
    check(r && r.applied === 6, "six events pushed: " + JSON.stringify(r));
    const col = async (id) => (await su.query("select v14_source, v14_seed, v14_bundle, doc from public.events where program_id = $1 and id = $2", [t, id])).rows[0];
    let c = await col("e1");
    check(c.v14_source === "engine" && Number(c.v14_seed) === 4294967295 && c.v14_bundle === B, "an engine pitch: source, seed (up to 2^32 - 1) and bundle hash");
    check(c.doc.aim.spot === "down" && c.doc.inning === 3 && c.doc.result14 === "ball" && Array.isArray(c.doc.shaken_off), "aim, inning, result and shake-offs stay in the doc");
    c = await col("e2"); check(c.v14_source === "manual" && c.v14_seed === null && c.v14_bundle === B, "a manual pitch: no seed");
    c = await col("e3"); check(c.v14_source === null && c.v14_seed === null && c.v14_bundle === null, "an older event: all null");
    c = await col("e4"); check(c.v14_source === null && c.v14_seed === null && c.v14_bundle === null, "odd values: null, never an error");
    c = await col("e5"); check(c.v14_seed === null && c.v14_bundle === B, "a seed past 2^32 - 1: null");
    c = await col("e6"); check(c.v14_seed === null, "a fractional seed: null");
    r = await push("head", "events", [ev("e3", { updatedAt: now + 5, source: "engine", seed: 7, v14: { engine: "1.4.0", bundle_hash: B } })]);
    c = await col("e3"); check(c.v14_source === "engine" && Number(c.v14_seed) === 7, "an update of the doc refills the columns");
    const old = await su.query("select style_applied, has_mix from public.events where program_id = $1 and id = 'e1'", [t]);
    check(old.rows[0].has_mix === false, "the Build 1 logging trigger still runs beside it");

    console.log("2. Grade history: strike grade and confidence");
    await push("head", "pitchers", [{ id: "p1", createdAt: now, updatedAt: now, name: "Ace", hand: "R",
      pitches: [{ id: "pt1", name: "Fastball", kind: "FB", grade: 3, command: 3, strike_grade: "", confidence_grade: "", strike_confirmed: false },
        { id: "pt2", name: "Curve", kind: "CB", grade: 3, command: 3, strike_grade: 5, confidence_grade: 6, strike_confirmed: true }] }]);
    const doc = async () => (await su.query("select doc from public.pitchers where program_id = $1 and id = 'p1'", [t])).rows[0].doc;
    const hist = async () => (await su.query("select * from public.grade_history where program_id = $1 order by id", [t])).rows;
    check((await hist()).length === 0, "a new pitcher writes no history");
    let d = await doc(), tick = now + 100;
    d.pitches[0].strike_grade = 6; d.pitches[0].strike_confirmed = true; d.pitches[1].confidence_grade = 8; d.updatedAt = (tick += 10);
    r = await push("player", "pitchers", [d]);
    let h = await hist();
    check(h.length === 2, "a player sets two grades: two history rows (" + h.map((x) => x.field).join(", ") + ")");
    const sg = h.find((x) => x.field === "strike_grade"), cg = h.find((x) => x.field === "confidence_grade");
    check(sg && sg.old_value === null && +sg.new_value === 6 && sg.by_role === "player" && sg.pitch_name === "Fastball", "strike grade: blank -> 6, by the player");
    check(cg && +cg.old_value === 6 && +cg.new_value === 8, "confidence: 6 -> 8");
    d = await doc(); d.pitches[0].strike_confirmed = false; d.notes = "x"; d.updatedAt = (tick += 10);
    await push("head", "pitchers", [d]);
    check((await hist()).length === 2, "a change to the confirmation alone writes no grade history");
    const rv = await FX.asUser(su, U.head, "select public.pc_revert_grade($1)", [cg.id]).then(() => null, (e) => e.message);
    check(rv === null && (await doc()).pitches[1].confidence_grade === 6, "a coach reverts the player's confidence change: back to 6");
    const rv2 = await FX.asUser(su, U.head, "select public.pc_revert_grade($1)", [sg.id]).then(() => null, (e) => e.message);
    check(rv2 === null && (await doc()).pitches[0].strike_grade === null, "reverting a first strike grade puts it back to blank (null)");
    const bad = await su.query("insert into public.grade_history (program_id, pitcher_id, pitch_id, field) values ($1, 'p1', 'pt1', 'velo')", [t]).then(() => null, (e) => e.message);
    check(!!bad, "the field list still refuses anything else");
    const seen = (await FX.asUser(su, U.viewer, "select field from public.grade_history where program_id = $1", [t])).rows.length;
    check(seen >= 2, "the team's coaches see the new rows (" + seen + ")");
  } catch (e) { fails++; console.log("  FAIL " + (e && e.stack || e)); }
  finally {
    await su.end();
    const z = new Client({ connectionString: BASE }); await z.connect(); await z.query(`drop database if exists ${DB}`); await z.end();
  }
  console.log(fails ? `${fails} of ${checks} FAILED` : `ALL ${checks} V1.4 DATABASE CHECKS PASSED`);
  process.exit(fails ? 1 : 0);
})();
