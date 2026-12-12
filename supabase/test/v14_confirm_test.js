/*
 * V1.4 app hookup round 2b, job HP2, at the database (20261212000000_v14_strike_confirm.sql): a player's change to his
 * own strike grade is never saved as confirmed; only a coach who may edit grades (or the organization's owner) confirms.
 * A coach's put-back of a strike grade confirms the number it puts back.
 * Run from the repo root: PGURL=postgresql://postgres@localhost:5432/postgres node supabase/test/v14_confirm_test.js
 */
const { Client } = require("pg");
const crypto = require("crypto");
const FX = require("./teams_fixture.js");
const BASE = process.env.PGURL || "postgresql://postgres@localhost:5432/postgres";
const DB = "pc_v14_confirm_test";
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
    for (const n of ["owner", "head", "pitching", "caller", "player", "viewer"]) {
      U[n] = crypto.randomUUID(); await su.query("insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())", [U[n], n + "@x.org"]);
    }
    const t = await FX.newTeam(su, U.owner, "Hawks", "hs");
    await FX.addMember(su, t, U.head, "head"); await FX.addMember(su, t, U.pitching, "pitching"); await FX.addMember(su, t, U.caller, "caller");
    await FX.addMember(su, t, U.player, "player", ["p1"]); await FX.addMember(su, t, U.viewer, "viewer");
    await su.query("delete from public.members where program_id = $1 and user_id = $2", [t, U.owner]);   // the owner, off the staff
    const push = async (who, rows) => (await FX.asUser(su, U[who], "select public.pc_push($1, 'pitchers', $2::jsonb) as r", [t, JSON.stringify(rows)])).rows[0].r;
    // a write straight to the table as a signed-in person (no pc_push): the rule is the database's, whatever the path
    const direct = async (who, d) => {
      await su.query("begin");
      try {
        if (who) await su.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: U[who], role: "authenticated" })]);
        await su.query("update public.pitchers set doc = $3::jsonb where program_id = $1 and id = $2", [t, "p1", JSON.stringify(d)]);
        await su.query("commit");
      } catch (e) { await su.query("rollback"); throw e; }
    };
    const doc = async () => (await su.query("select doc from public.pitchers where program_id = $1 and id = 'p1'", [t])).rows[0].doc;
    const pitch = (d, key) => d.pitches.find((x) => (x.id || "name:" + x.name) === key);
    const conf = async (key) => { const x = pitch(await doc(), key); return x && x.strike_confirmed; };
    let tick = Date.now();
    const edit = async (f) => { const d = await doc(); f(d); d.updatedAt = (tick += 10); return d; };

    console.log("1. A coach confirms");
    let r = await push("head", [{ id: "p1", createdAt: tick, updatedAt: (tick += 10), name: "Ace", hand: "R", pitches: [
      { id: "pt1", name: "Fastball", kind: "FB", grade: 3, command: 3, strike_grade: 6, confidence_grade: 6, strike_confirmed: true },
      { id: "pt2", name: "Curve", kind: "CB", grade: 3, command: 3, strike_grade: 5, confidence_grade: 6, strike_confirmed: false },
      { name: "Change", kind: "CH", grade: 3, command: 3, strike_grade: 7, confidence_grade: 6, strike_confirmed: true }] }]);
    check(r.applied === 1 && (await conf("pt1")) === true && (await conf("name:Change")) === true, "a head coach's new pitcher keeps his confirmations (also a pitch with no id)");
    r = await push("pitching", [await edit((d) => { pitch(d, "pt2").strike_confirmed = true; })]);
    check((await conf("pt2")) === true, "a pitching coach (may edit grades) confirms a strike grade");

    console.log("2. A player can't confirm his own strike grade");
    r = await push("player", [await edit((d) => { d.name = "Ace J"; })]);
    let d = await doc();
    check(d.name === "Ace J" && pitch(d, "pt1").strike_confirmed && pitch(d, "pt2").strike_confirmed && pitch(d, "name:Change").strike_confirmed,
      "a player's save that leaves the strike grades alone keeps every confirmation");
    r = await push("player", [await edit((d) => { pitch(d, "pt1").strike_grade = 8; })]);
    check((await conf("pt1")) === false && pitch(await doc(), "pt1").strike_grade === 8, "he changes a confirmed strike grade (6 to 8), sending it as confirmed: saved as 8, unconfirmed");
    const echo = (r.server || []).find((x) => x.id === "p1");
    check(!!echo && pitch(echo.doc, "pt1").strike_confirmed === false, "the copy pc_push sends back says unconfirmed (the iPad and the portal take it)");
    r = await push("player", [await edit((d) => { pitch(d, "pt1").strike_confirmed = true; })]);
    check((await conf("pt1")) === false, "he ticks confirmed on his own number: stays unconfirmed");
    r = await push("head", [await edit((d) => { pitch(d, "pt1").strike_confirmed = true; })]);
    check((await conf("pt1")) === true, "his head coach confirms the 8");
    r = await push("player", [await edit((d) => { pitch(d, "name:Change").strike_grade = 4; })]);
    check((await conf("name:Change")) === false, "a pitch with no id, matched by name: his change unconfirms it");
    r = await push("player", [await edit((d) => { pitch(d, "pt2").strike_grade = null; })]);
    check((await conf("pt2")) === false, "he clears a confirmed strike grade (sent as confirmed): unconfirmed");
    r = await push("player", [await edit((d) => { d.pitches.push({ id: "pt4", name: "Slider", kind: "SL", grade: 3, command: 3, strike_grade: 9, strike_confirmed: true }); })]);
    check((await conf("pt4")) === false, "a pitch he adds as confirmed: unconfirmed");
    r = await push("player", [await edit((d) => { pitch(d, "pt1").strike_grade = "8"; })]);
    check((await conf("pt1")) === true, "the same number written as text (\"8\" for 8) is no change: still confirmed");
    r = await push("player", [await edit((d) => { pitch(d, "pt1").strike_grade = 8.4; })]);
    check((await conf("pt1")) === false, "8.4 for 8 is a change: unconfirmed");
    await push("head", [await edit((d) => { pitch(d, "pt1").strike_grade = 8; pitch(d, "pt1").strike_confirmed = true; })]);
    r = await push("player", [await edit((d) => { const x = pitch(d, "pt1"); x.name = "Curve 2"; x.kind = "CB"; x.type = "CB"; })]);
    d = await doc();
    check(pitch(d, "pt1").kind === "CB" && pitch(d, "pt1").strike_confirmed === false, "he keeps a confirmed pitch's id but gives it another type (Fastball to Curveball): unconfirmed (review 1)");
    await push("head", [await edit((d) => { const x = pitch(d, "pt1"); x.name = "Fastball"; x.kind = "FB"; x.type = "FB"; x.strike_confirmed = true; })]);
    r = await push("player", [await edit((d) => { pitch(d, "pt1").type = "SI"; })]);
    check((await conf("pt1")) === false, "only the type changed (kind left as it was): unconfirmed");
    await push("head", [await edit((d) => { pitch(d, "pt1").type = "FB"; pitch(d, "pt1").strike_confirmed = true; })]);
    r = await push("player", [await edit((d) => { pitch(d, "pt1").name = "Heater"; })]);
    check((await conf("pt1")) === true, "a new name alone (same id, same type and grade) keeps the confirmation");
    r = await push("player", [await edit((d) => { d.pitches.push(Object.assign({}, pitch(d, "pt1"), { name: "Sinker", shape: "sink" })); })]);
    d = await doc();
    check(d.pitches.filter((x) => x.id === "pt1").length === 2 && d.pitches.filter((x) => x.id === "pt1").every((x) => x.strike_confirmed === false),
      "he adds a copy of a confirmed pitch (same id): neither copy stays confirmed (review 2)");
    await push("head", [await edit((d) => { d.pitches = d.pitches.filter((x, i) => !(x.id === "pt1" && x.name === "Sinker")); pitch(d, "pt1").strike_confirmed = true; })]);
    check((await conf("pt1")) === true, "(his coach takes the copy out and confirms again)");
    await push("head", [await edit((d) => { const x = d.pitches.find((y) => !y.id && y.name === "Change"); x.strike_grade = 7; x.strike_confirmed = true; })]);
    r = await push("player", [await edit((d) => { d.pitches.push(Object.assign({}, d.pitches.find((y) => !y.id && y.name === "Change"))); })]);
    d = await doc();
    check(d.pitches.filter((x) => !x.id && x.name === "Change").length === 2 && d.pitches.filter((x) => !x.id && x.name === "Change").every((x) => x.strike_confirmed === false),
      "the same with a pitch that has no id (same name twice): neither stays confirmed");
    await push("head", [await edit((d) => { const i = d.pitches.findIndex((y) => !y.id && y.name === "Change"); d.pitches.splice(i, 1); })]);
    await push("head", [await edit((d) => { pitch(d, "pt1").type = null; pitch(d, "pt1").strike_confirmed = true; })]);
    r = await push("player", [await edit((d) => { delete pitch(d, "pt1").type; d.name = "Ace JR"; })]);
    check((await conf("pt1")) === true, "a type stored blank and sent left out is no change: still confirmed");
    await push("head", [await edit((d) => { pitch(d, "pt1").type = "FB"; pitch(d, "pt1").strike_confirmed = true; })]);

    console.log("3. Who else: not allowed to write, the owner, a write with no one signed in, a write not through pc_push");
    // (signed-in people have no write grant on the table and an owner off the staff can't pc_push pitchers; the direct
    // writes below run as the superuser with a signed-in person's claims, to show the trigger itself decides)
    await push("head", [await edit((d) => { pitch(d, "pt1").strike_grade = 8; pitch(d, "pt1").strike_confirmed = true; pitch(d, "pt2").strike_grade = 5; })]);
    r = await push("caller", [await edit((d) => { pitch(d, "pt2").strike_confirmed = true; })]);
    check(r.rejected.length === 1 && (await conf("pt2")) === false, "a coach who may only call games can't write the record at all");
    r = await push("viewer", [await edit((d) => { pitch(d, "pt2").strike_confirmed = true; })]);
    check(r.rejected.length === 1 && (await conf("pt2")) === false, "a viewer can't either");
    await direct("player", await edit((d) => { pitch(d, "pt2").strike_confirmed = true; }));
    check((await conf("pt2")) === false, "a player's write straight to the table (not through pc_push): unconfirmed all the same");
    await direct("owner", await edit((d) => { pitch(d, "pt2").strike_confirmed = true; }));
    check((await conf("pt2")) === true, "the organization's owner (off the staff) confirms");
    await direct(null, await edit((d) => { pitch(d, "pt4").strike_confirmed = true; }));
    check((await conf("pt4")) === true, "a server write with no one signed in is left alone");

    console.log("4. Put-back");
    await push("player", [await edit((d) => { pitch(d, "pt1").strike_grade = 3; })]);
    check((await conf("pt1")) === false, "the player changes the coach's 8 to 3: unconfirmed");
    const h = (await su.query("select id from public.grade_history where program_id = $1 and pitch_id = 'pt1' and field = 'strike_grade' and new_value = 3 order by id desc limit 1", [t])).rows[0];
    let e = await FX.asUser(su, U.head, "select public.pc_revert_grade($1)", [h.id]).then(() => null, (x) => x.message);
    d = await doc();
    check(e === null && pitch(d, "pt1").strike_grade === 8 && pitch(d, "pt1").strike_confirmed === true, "the coach puts it back: 8, confirmed (" + (e || "") + ")");
    await push("head", [await edit((d) => { d.pitches.push({ id: "pt5", name: "Splitter", kind: "CH", grade: 3, command: 3, strike_grade: null, strike_confirmed: false }); })]);
    await push("player", [await edit((d) => { pitch(d, "pt5").strike_grade = 6; })]);
    const h2 = (await su.query("select id from public.grade_history where program_id = $1 and pitch_id = 'pt5' and field = 'strike_grade' order by id desc limit 1", [t])).rows[0];
    e = await FX.asUser(su, U.head, "select public.pc_revert_grade($1)", [h2.id]).then(() => null, (x) => x.message);
    d = await doc();
    check(e === null && pitch(d, "pt5").strike_grade === null && pitch(d, "pt5").strike_confirmed === false, "a put-back to blank: blank, unconfirmed");
    await push("player", [await edit((d) => { pitch(d, "pt1").strike_grade = 2; })]);
    const h3 = (await su.query("select id from public.grade_history where program_id = $1 and pitch_id = 'pt1' and field = 'strike_grade' and new_value = 2 and reverted_at is null order by id desc limit 1", [t])).rows[0];
    e = await FX.asUser(su, U.player, "select public.pc_revert_grade($1)", [h3.id]).then(() => null, (x) => x.code);
    d = await doc();
    check(e === "42501" && pitch(d, "pt1").strike_grade === 2 && pitch(d, "pt1").strike_confirmed === false, "a player can't put a change back (refused: " + e + "), so he can't confirm that way either");
  } catch (e) {
    check(false, "stopped by an error: " + (e && e.message));
  } finally {
    await su.end();
    const z = new Client({ connectionString: BASE }); await z.connect(); await z.query(`drop database if exists ${DB}`); await z.end();
  }
  console.log(fails ? `${fails} of ${checks} FAILED` : `ALL ${checks} V1.4 STRIKE CONFIRM CHECKS PASSED`);
  process.exit(fails ? 1 : 0);
})();
