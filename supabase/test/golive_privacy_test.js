/*
 * Go-live fixes 3 and 4 at the database (20261223000000_my_learned_v2.sql, 20261223010000_removed_and_held_private.sql):
 *   - pc_my_learned reads the record the game app writes (v2:<pitcher>, values under profile), without its evidence;
 *   - the team export leaves out a removed, held or parent-deleted pitcher's rows, whenever they landed, and his id
 *     inside other records (a game's staffIds, a pack's staff); a player's file loses hidden teammates' ids too;
 *   - uploads, upload_pitches, proposals and grade_history can't be read for such a pitcher; everyone else's still can.
 * Run from the repo root: PGURL=postgresql://postgres@localhost:5432/postgres node supabase/test/golive_privacy_test.js
 */
const { Client } = require("pg");
const crypto = require("crypto");
const FX = require("./teams_fixture.js");
const BASE = process.env.PGURL || "postgresql://postgres@localhost:5432/postgres";
const DB = "pc_golive_privacy_test";
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };
const dbUrl = (n) => { const u = new URL(BASE); u.pathname = "/" + n; return u.toString(); };
const FOUR = ["uploads", "upload_pitches", "proposals", "grade_history"], DOCS = ["events", "checkins", "sessions", "packs", "readings", "learned"];

(async () => {
  const a = new Client({ connectionString: BASE }); await a.connect();
  await a.query(`drop database if exists ${DB}`); await a.query(`create database ${DB}`); await a.end();
  const su = new Client({ connectionString: dbUrl(DB) }); await su.connect();
  try {
    await FX.applyAll(su);
    const U = {};
    for (const n of ["head", "ok", "gone", "xhead"]) { U[n] = crypto.randomUUID(); await su.query("insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())", [U[n], n + "@x.org"]); }
    const t = await FX.newTeam(su, U.head, "Hawks", "hs"); await FX.newTeam(su, U.xhead, "Rivals", "hs");
    await FX.addMember(su, t, U.ok, "player", ["pit_ok"]); await FX.addMember(su, t, U.gone, "player", ["pit_removed"]);
    const as = async (who, sql, params = []) => (await FX.asUser(su, U[who], sql, params)).rows;
    const push = async (tbl, rows) => { const r = (await as("head", "select public.pc_push($1, $2, $3::jsonb) as r", [t, tbl, JSON.stringify(rows)]))[0].r; if (r.rejected && r.rejected.length) throw new Error(JSON.stringify(r)); };
    const now = Date.now();
    const pit = (id, x = {}) => ({ id, name: `Name ${id}`, hand: "R", createdAt: now, updatedAt: Date.now(), pitches: [{ id: `pt_${id}`, name: "Fastball", kind: "FB", grade: 3, command: 3 }], ...x });
    const ALL = ["pit_ok", "pit_held", "pit_parentdel", "pit_removed"];
    await push("pitchers", ALL.map((id) => pit(id)));

    console.log("1. What the engine learned (fix 3)");
    const learned = (id) => ({ id: "v2:" + id, pitcherId: id, at: 5, data: "x", leans: null, served: { at: 1, games: ["g_secret"], learner: "2.0", pitches: { [`pt_${id}`]: { grade: 3.1, coach: 3 } } },
      profile: { at: 777, flags: ["flag"], games: [{ id: "g_secret", ts: 1 }], pitches: { [`pt_${id}`]: { n: 41, nLoc: 30, games: 2, entered: { grade: 3, command: 3 }, talent: { grade: 3.4, command: 2.8 }, sd: { grade: 0.3 }, traits: { x: 1 }, strike_rate: 0.61, evidence: { hitters: ["h_secret"] }, score: { m: 1 } } } }, createdAt: now, updatedAt: now });
    await su.query("insert into public.learned (program_id, id, doc) values ($1, $2, $3)", [t, "v2:pit_ok", learned("pit_ok")]);
    const L = (await as("ok", "select public.pc_my_learned($1, 'pit_ok') r", [t]))[0].r;
    check(L && L.at === 777 && L.learner === "2.0" && JSON.stringify(L.pitches) === JSON.stringify({ pt_pit_ok: { n: 41, games: 2, talent: { grade: 3.4, command: 2.8 }, entered: { grade: 3, command: 3 }, strike_rate: 0.61 } }) || (L && L.pitches.pt_pit_ok && L.pitches.pt_pit_ok.n === 41 && L.pitches.pt_pit_ok.games === 2 && L.pitches.pt_pit_ok.talent.grade === 3.4 && L.pitches.pt_pit_ok.entered.command === 3 && L.pitches.pt_pit_ok.strike_rate === 0.61 && L.at === 777),
      `a player reads his values from the record the app writes (${JSON.stringify(L)})`);
    check(!!L && !/secret|score|served|coach|traits|flag/.test(JSON.stringify(L)), "without the evidence, the games, the scoreboard or the coach's served values");
    check((await as("gone", "select public.pc_my_learned($1, 'pit_ok') r", [t]))[0].r === null, "a teammate gets nothing");

    console.log("2. The team export and the read rules (fix 4)");
    await su.query("delete from public.learned where program_id = $1", [t]);
    // held without consent; deleted by a parent; removed by a coach. Then one row per table lands for each, as a write
    // that commits after the clean-up would
    await su.query("insert into public.minors (program_id, pitcher_id) values ($1, 'pit_held')", [t]);
    await su.query("insert into public.purged (program_id, pitcher_id) values ($1, 'pit_parentdel')", [t]); await su.query("delete from public.pitchers where program_id = $1 and id = 'pit_parentdel'", [t]);
    await push("pitchers", [pit("pit_removed", { deletedAt: Date.now(), updatedAt: Date.now() + 5 })]);
    for (const id of ALL) {
      const up = (await su.query("insert into public.uploads (program_id, pitcher_id, source, session_type, session_date, file_name, n_pitches) values ($1, $2, 'trackman', 'bullpen', '2026-05-01', 'f.csv', 1) returning id", [t, id])).rows[0].id;
      await su.query("insert into public.upload_pitches (upload_id, idx, program_id, pitcher_id, pitch_type, kind, velo_mph) values ($1, 0, $2, $3, 'Fastball', 'FB', 80)", [up, t, id]);
      await su.query("insert into public.proposals (program_id, pitcher_id, pitch_id, pitch_name, field, value) values ($1, $2, $3, 'Fastball', 'velo', '80')", [t, id, `pt_${id}`]);
      await su.query("insert into public.grade_history (program_id, pitcher_id, pitch_id, pitch_name, field, old_value, new_value) values ($1, $2, $3, 'Fastball', 'grade', 3, 4)", [t, id, `pt_${id}`]);
      for (const d of DOCS) { const rid = d === "learned" ? `v2:${id}` : `${d}_${id}`; await su.query(`insert into public.${d} (program_id, id, doc) values ($1, $2, $3)`, [t, rid, { id: rid, pitcherId: id, gameId: "g1" }]); }
    }
    await su.query("insert into public.learned (program_id, id, doc) values ($1, 'v2:pit_removed_x', $2)", [t, { id: "v2:pit_removed_x" }]);
    await su.query("insert into public.games (program_id, id, doc) values ($1, 'g1', $2)", [t, { id: "g1", date: "2026-05-02", staffIds: ALL, starterId: "pit_held", lineup: [{ name: "Bat", hand: "R", hitterId: null }] }]);
    await su.query("insert into public.packs (program_id, id, doc) values ($1, 'pk1', $2)", [t, { id: "pk1", gameId: "g1", v: 1, staff: ALL.map((id) => ({ pitcherId: id, name: `Name ${id}`, hand: "R" })) }]);
    const team = (await su.query("select public.pc_export_rows($1, null) r", [t])).rows[0].r;
    for (const [id, what] of [["pit_held", "held as a minor"], ["pit_parentdel", "deleted by a parent"], ["pit_removed", "removed by a coach"]]) {
      const n = Object.entries(team).map(([k, rows]) => [k, rows.filter((x) => new RegExp(`"[^"]*${id}"`).test(JSON.stringify(x))).length]).filter(([, c]) => c);
      check(!n.length, `${what}: nothing in the team export names him (${n.map((x) => x.join(" ")).join(", ") || "0 rows"})`);
    }
    const held = (await su.query("select held_id from public.minors where program_id = $1", [t])).rows[0].held_id;
    check(!JSON.stringify(team).includes(held), "nor the stand-in id his game pitches are kept under");
    const tables = [...FOUR.filter((x) => x !== "proposals"), ...DOCS];
    check(tables.every((k) => team[k].some((x) => (x.pitcherId || x.pitcher_id) === "pit_ok")) && team.pitchers.length === 1, "the healthy pitcher's rows are all still there");
    const g = team.games[0], pk = team.packs.find((x) => x.id === "pk1");
    check(JSON.stringify(g.staffIds) === '["pit_ok"]' && g.starterId === null && g.date === "2026-05-02" && g.lineup.length === 1 && g.lineup[0].hitterId === null, `the game keeps the rest of its record (${JSON.stringify(g)})`);
    check(pk && pk.staff.length === 1 && pk.staff[0].name === "Name pit_ok", "the pack keeps the other pitcher");
    const own = (await su.query("select public.pc_export_rows($1, 'pit_ok') r", [t])).rows[0].r;
    check(own.pitchers.length === 1 && own.events.length === 1 && own.games.length === 1 && !/pit_held|pit_parentdel|pit_removed/.test(JSON.stringify(own)), "a player's own file has his rows, and no hidden teammate's id");

    const seen = async (who, id) => { const o = {}; for (const x of FOUR) o[x] = +(await as(who, `select count(*) n from public.${x} where program_id = $1 and pitcher_id = $2`, [t, id]))[0].n; return Object.values(o).join(" "); };
    for (const id of ["pit_held", "pit_parentdel", "pit_removed"]) check(await seen("head", id) === "0 0 0 0", `the coach can't read ${id}'s uploads, upload pitches, proposals or grade history (${await seen("head", id)})`);
    check(await seen("gone", "pit_removed") === "0 0 0 0", `nor can his own account once he's removed (${await seen("gone", "pit_removed")})`);
    check(await seen("head", "pit_ok") === "1 1 1 1" && await seen("ok", "pit_ok") === "1 1 1 1", "the coach and the player still read the healthy pitcher's");
    check(await seen("ok", "pit_held") === "0 0 0 0" && await seen("xhead", "pit_ok") === "0 0 0 0", "a teammate and another team's coach read nothing");
    await push("pitchers", [pit("pit_removed", { updatedAt: Date.now() + 50 })]);
    check(await seen("head", "pit_removed") !== "0 0 0 0", "put back on the roster, his rows are readable again (nothing was deleted)");
  } finally { await su.end(); }
  console.log(fails ? `\n${fails} of ${checks} go-live privacy check(s) FAILED` : `\nall ${checks} go-live privacy checks passed`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
