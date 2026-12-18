// A1b: who can read a pitcher's dashboard data, against the LOCAL Supabase seeded by web/tests/dash_seed.js (TEST DATA).
// The read (web/lib/dash_fetch.ts) runs with each person's own token, so the database's rules decide:
//   - a player sees only himself (his own pitcher: everything; another pitcher: nothing, by either path);
//   - another team's coach sees nothing; a signed-out request gets nothing;
//   - the player's numbers equal the coach's for the same pitcher (the called-spot lookup adds back every aim, nothing else);
//   - the called-spot lookup returns nothing for ids that are not this pitcher's;
//   - A2 History (upload shapes and pitch-version marks) follows the same rules, and only the team's coaches and the
//     pitcher himself can mark or unmark his pitches.
//   - A3a "not a change" (pc_pitch_version_dismiss) follows the marking rules; a dismissed day can still be marked later.
//   node web/tests/dash_access_e2e.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { dashRows, aimLookup, movementDots, historyUploads, versionMarks } from "../lib/dash_fetch.ts";
import { now, pickSource } from "../lib/dash_now.ts";
const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");
const here = path.dirname(fileURLToPath(import.meta.url));
const seed = JSON.parse(fs.readFileSync(path.join(here, "screens/dash_seed.json"), "utf8"));
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: path.join(here, "../.."), shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(S.API_URL)) throw new Error("local Supabase only");

let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) { pass++; console.log(`  ok   ${what}`); } else { fail++; console.log(`  FAIL ${what}`); } };
const clientFor = async (who) => {
  if (!who) return createClient(S.API_URL, S.PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const c = createClient(S.API_URL, S.PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email: `${who}@test.local`, password: seed.pass });
  if (error) throw error;
  return c;
};
const db = { id: (p) => ({ id: p, hand: p === "pit_sim22" ? "L" : "R", pitches: [] }) };
// what each path returns, or "error: ..." (an error is also nothing)
const read = async (sb, pitcher, who, aims) => {
  try { const r = await dashRows(sb, seed.team, db.id(pitcher), who, aims); return { piq: r.piq.length, tm: r.tm.length, games: r.games, rows: r, aims: r.aims }; }
  catch (e) { return { piq: 0, tm: 0, games: 0, error: String(e.message || e) }; }
};
const lookup = (pitcher) => aimLookup(S.API_URL, S.SECRET_KEY, seed.team, pitcher);
const nothing = (r) => r.piq === 0 && r.tm === 0;

const coach = await clientFor("coach"), player = await clientFor("player"), newbie = await clientFor("newbie"), other = await clientFor("other"), anon = await clientFor(null);

console.log("1. The pitcher himself");
const mine = await read(player, "pit_sim14", "player", lookup("pit_sim14"));
check(mine.piq === seed.pitchers.pit_sim14.pitches, `player sees his own ${mine.piq} called pitches (seeded ${seed.pitchers.pit_sim14.pitches})`);
check(mine.tm > 0, `player sees his own TrackMan game pitches (${mine.tm})`);
check(mine.aims.asked === mine.piq && mine.aims.added === mine.piq, `called spots added back for his own pitches only: asked ${mine.aims.asked}, added ${mine.aims.added}`);
check((await movementDots(player, seed.team, "pit_sim14")).length > 0, "player sees his own movement dots");
const nb = await read(newbie, "pit_sim40", "player", lookup("pit_sim40"));
check(nb.piq === 7, `the new pitcher sees his own 7 pitches (${nb.piq})`);

console.log("2. A player asking for someone else");
for (const [who, c, target] of [["player", player, "pit_sim22"], ["player", player, "pit_sim40"], ["newbie", newbie, "pit_sim14"]]) {
  const a = await read(c, target, "player", lookup(target)), b = await read(c, target, "staff");
  check(nothing(a) && nothing(b), `${who} asking for ${target}: nothing by his own path (${a.piq}/${a.tm}${a.error ? ", " + a.error : ""}) or the coach path (${b.piq}/${b.tm}${b.error ? ", " + b.error : ""})`);
  check((await movementDots(c, seed.team, target).catch(() => [])).length === 0, `${who} gets no movement dots of ${target}`);
}

console.log("3. Another team's coach");
for (const target of ["pit_sim14", "pit_sim22"]) {
  const a = await read(other, target, "staff"), b = await read(other, target, "player", lookup(target));
  check(nothing(a) && a.games === 0 && nothing(b), `other team's coach, ${target}: nothing (coach path ${a.piq}/${a.tm}/${a.games} games${a.error ? ", " + a.error : ""}; player path ${b.piq}/${b.tm}${b.error ? ", " + b.error : ""})`);
  check((await movementDots(other, seed.team, target).catch(() => [])).length === 0, `other team's coach gets no movement dots of ${target}`);
}

console.log("4. Signed out");
for (const target of ["pit_sim14", "pit_sim40"]) {
  const a = await read(anon, target, "staff"), b = await read(anon, target, "player", lookup(target));
  check(nothing(a) && nothing(b), `signed out, ${target}: nothing (${a.error || a.piq + "/" + a.tm}; ${b.error || b.piq + "/" + b.tm})`);
  check((await movementDots(anon, seed.team, target).catch(() => [])).length === 0, `signed out: no movement dots of ${target}`);
}

console.log("5. The coach, and the same numbers on both paths");
const staff = await read(coach, "pit_sim14", "staff");
check(staff.piq === mine.piq && staff.tm === mine.tm, `coach sees the same ${staff.piq} + ${staff.tm} pitches`);
let same = true;
for (const kind of ["outing", "last5", "season"]) for (const src of ["all", "pitchiq", "trackman"]) {
  const a = JSON.stringify(now(pickSource(mine.rows.piq, mine.rows.tm, src), { kind, seasonStart: mine.rows.seasonStart }));
  const b = JSON.stringify(now(pickSource(staff.rows.piq, staff.rows.tm, src), { kind, seasonStart: staff.rows.seasonStart }));
  if (a !== b) { same = false; console.log(`    differs: ${kind} ${src}`); }
}
check(same, "every number on the player's dashboard equals the coach's (9 window x source views)");
const noAim = await read(player, "pit_sim14", "player");
check(JSON.stringify(now(noAim.rows.piq, { kind: "season" }).command) !== JSON.stringify(now(mine.rows.piq, { kind: "season" }).command),
  "without the called-spot lookup, the player's command numbers differ (the lookup is what makes them equal)");

console.log("6. The called-spot lookup takes only this pitcher's ids");
const theirIds = (await read(coach, "pit_sim22", "staff")).rows.piq.length ? (await coach.from("events").select("id").eq("program_id", seed.team).eq("pitcher_id", "pit_sim22").limit(50)).data.map((r) => r.id) : [];
check(theirIds.length === 50 && (await lookup("pit_sim14")(theirIds)).size === 0, `50 of Sim Pitcher 22's event ids asked under Sim Pitcher 14: 0 returned`);
check((await lookup("pit_sim14")(['x") or (true', "ev_pit_sim14_00001"])).size === 1, "an id that isn't an id is dropped; a real one comes back");

console.log("7. History (A2): upload shapes and pitch-version marks");
const H = seed.history, hist = async (c, target) => {
  const u = await historyUploads(c, seed.team, target).catch((e) => ({ error: String(e.message || e) }));
  const m = await versionMarks(c, seed.team, target).catch((e) => ({ error: String(e.message || e) }));
  return { ups: Array.isArray(u) ? u.length : 0, marks: m.marks ? m.marks.length : 0, ready: m.ready, err: u.error || m.error };
};
const cH = await hist(coach, H.planted), cM = await hist(coach, H.manual);
check(cH.ups > 0 && cM.marks === 1 && cM.ready === true, `coach sees Sim Pitcher 50's ${cH.ups} upload pitches and Sim Pitcher 51's 1 mark`);
const own = await hist(player, "pit_sim14");
check(own.ups === (await historyUploads(coach, seed.team, "pit_sim14")).length && own.ups > 0, `player sees his own ${own.ups} upload pitches, the same as the coach`);
for (const [who, c] of [["player", player], ["newbie", newbie], ["other team's coach", other], ["signed out", anon]]) for (const target of [H.planted, H.manual]) {
  const r = await hist(c, target);
  check(r.ups === 0 && r.marks === 0, `${who}, ${target}: no upload shapes, no marks (${r.ups}/${r.marks}${r.err ? ", " + r.err : ""})`);
}
console.log("8. Marking (A2): pc_pitch_version_mark / pc_pitch_version_unmark");
const pitchOf = async (target) => (await coach.from("pitchers").select("doc").eq("program_id", seed.team).eq("id", target).single()).data.doc.pitches[0].id;
const p14 = await pitchOf("pit_sim14"), p50 = await pitchOf(H.planted);
const mark = (c, target, pitch, starts, note = null) => c.rpc("pc_pitch_version_mark", { p: seed.team, pitcher: target, pitch, starts, note });
const unmark = (c, id) => c.rpc("pc_pitch_version_unmark", { mark: id });
const mine14 = await mark(player, "pit_sim14", p14, "2026-04-02", "access check");
check(!mine14.error && mine14.data > 0, `player marks his own pitch (${mine14.error ? mine14.error.message : "mark " + mine14.data}); he is recorded as the player`);
const asRow = (await coach.from("pitch_versions").select("marked_as, created_by, source").eq("id", mine14.data).single()).data;
check((await versionMarks(player, seed.team, "pit_sim14")).marks.some((m) => m.id === mine14.data), "the player reads his own mark");
check(asRow && asRow.marked_as === "player" && asRow.created_by === seed.users.player.id && asRow.source === "manual", `the mark says who marked it: ${JSON.stringify(asRow)}`);
const dup = await mark(coach, "pit_sim14", p14, "2026-04-02");
check(!!dup.error, `a second mark on the same pitch and date is refused (${dup.error && dup.error.code})`);
for (const [who, c, target, pitch] of [["player", player, H.planted, p50], ["newbie", newbie, "pit_sim14", p14], ["other team's coach", other, "pit_sim14", p14], ["signed out", anon, "pit_sim14", p14]]) {
  const r = await mark(c, target, pitch, "2026-04-03");
  check(!!r.error, `${who} cannot mark ${target} (${r.error ? r.error.message : "MARKED " + r.data})`);
}
for (const [what, args] of [["a pitch he doesn't have", [coach, "pit_sim14", "p_not_his", "2026-04-04"]], ["a date before 2000", [coach, "pit_sim14", p14, "1999-12-31"]],
  ["a date after tomorrow", [coach, "pit_sim14", p14, "2099-01-01"]], ["a 201-letter note", [coach, "pit_sim14", p14, "2026-04-05", "x".repeat(201)]]]) {
  const r = await mark(...args);
  check(!!r.error, `refused: ${what} (${r.error ? r.error.message : "MARKED"})`);
}
for (const [who, c] of [["newbie", newbie], ["other team's coach", other], ["signed out", anon]]) {
  await unmark(c, mine14.data);
  check((await coach.from("pitch_versions").select("id").eq("id", mine14.data)).data.length === 1, `${who} cannot unmark it (still there)`);
}
const un = await unmark(coach, mine14.data);
check(!un.error && (await coach.from("pitch_versions").select("id").eq("id", mine14.data)).data.length === 0, `the coach can unmark it (${un.error ? un.error.message : "gone"})`);
const direct = await player.from("pitch_versions").insert({ program_id: seed.team, pitcher_id: "pit_sim14", pitch_id: p14, starts_on: "2026-04-06", source: "manual", marked_as: "coach", created_by: seed.users.player.id });
check(!!direct.error, `no direct writes to the table, only through the function (${direct.error && direct.error.message})`);

console.log("9. Not a change (A3a, ruling 9): pc_pitch_version_dismiss");
const dismiss = (c, target, pitch, day) => c.rpc("pc_pitch_version_dismiss", { p: seed.team, pitcher: target, pitch, day });
const no14 = await dismiss(player, "pit_sim14", p14, "2026-04-08");
check(!no14.error && no14.data > 0, `player calls his own suggestion not a change (${no14.error ? no14.error.message : "row " + no14.data})`);
const noRow = (await coach.from("pitch_versions").select("status, source, marked_as, note").eq("id", no14.data).single()).data;
check(noRow && noRow.status === "dismissed" && noRow.source === "suggested" && noRow.marked_as === "player" && noRow.note === null, `saved as dismissed, from a suggestion, by the player: ${JSON.stringify(noRow)}`);
const vm = (await versionMarks(player, seed.team, "pit_sim14")).marks.find((m) => m.id === no14.data);
check(vm && vm.status === "dismissed", "the page's read carries the status");
check(!!(await dismiss(coach, "pit_sim14", p14, "2026-04-08")).error, "a second dismissal on the same day is refused");
for (const [who, c, target, pitch] of [["player", player, H.planted, p50], ["newbie", newbie, "pit_sim14", p14], ["other team's coach", other, "pit_sim14", p14], ["signed out", anon, "pit_sim14", p14]]) {
  const r = await dismiss(c, target, pitch, "2026-04-09");
  check(!!r.error, `${who} cannot dismiss for ${target} (${r.error ? r.error.message : "DISMISSED " + r.data})`);
}
for (const [what, args] of [["a pitch he doesn't have", [coach, "pit_sim14", "p_not_his", "2026-04-10"]], ["a date before 2000", [coach, "pit_sim14", p14, "1999-12-31"]], ["a date after tomorrow", [coach, "pit_sim14", p14, "2099-01-01"]]]) {
  const r = await dismiss(...args);
  check(!!r.error, `refused: dismissing ${what} (${r.error ? r.error.message : "DISMISSED"})`);
}
// a day already marked as a version can't be dismissed
const v11 = await mark(coach, "pit_sim14", p14, "2026-04-11");
check(!!(await dismiss(coach, "pit_sim14", p14, "2026-04-11")).error, "a day that is already a version can't be called not a change");
await unmark(coach, v11.data);
// marking a dismissed day later turns that row into a version (same id), by whoever marks it
const up8 = await mark(coach, "pit_sim14", p14, "2026-04-08", "changed our minds");
const upRow = (await coach.from("pitch_versions").select("id, status, source, marked_as, note").eq("program_id", seed.team).eq("pitcher_id", "pit_sim14").eq("starts_on", "2026-04-08")).data;
check(!up8.error && up8.data === no14.data && upRow.length === 1 && upRow[0].status === "version" && upRow[0].marked_as === "coach" && upRow[0].note === "changed our minds",
  `marking a dismissed day makes it the version (${up8.error ? up8.error.message : JSON.stringify(upRow)})`);
// undo: a dismissal is taken back with unmark, by the same people only
const no12 = await dismiss(coach, "pit_sim14", p14, "2026-04-12");
await unmark(other, no12.data);
check((await coach.from("pitch_versions").select("id").eq("id", no12.data)).data.length === 1, "another team's coach cannot undo it");
const undo = await unmark(player, no12.data);
check(!undo.error && (await coach.from("pitch_versions").select("id").eq("id", no12.data)).data.length === 0, `the player can undo it (${undo.error ? undo.error.message : "gone"})`);
await unmark(coach, up8.data);
const directNo = await coach.from("pitch_versions").insert({ program_id: seed.team, pitcher_id: "pit_sim14", pitch_id: p14, starts_on: "2026-04-13", source: "manual", marked_as: "coach", status: "dismissed" });
check(!!directNo.error, `no direct writes of a dismissal either (${directNo.error && directNo.error.message})`);

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
