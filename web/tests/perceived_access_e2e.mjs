// A4b: who may read and change a pitcher's perceived shapes and arm slot (Drew's seventh set, ruling 7), against the LOCAL
// Supabase seeded by web/tests/dash_seed.js (TEST DATA), migration 20261219000000_perceived_shape.sql applied (the seed
// resets the database with every migration). Each call uses that person's own session, so the database decides:
//   1. the player: his own pitches only (reads and writes), recorded as the player;
//   2. a player asking for another pitcher: nothing read, nothing written;
//   3. his team's coach (head coach): every pitcher, recorded as a coach;
//   4. a viewer on his team's staff: reads, never writes (the dashboard's rule: only coaches who review uploads change things);
//   5. another team's coach and a signed-out visitor: nothing read, nothing written;
//   6. a parent: one signed in as the child (an under-13 player's parent) is the player's own account (case 1); a parent's
//      own account (a guardian who gave consent, no player link) reads nothing and writes nothing;
//   7. a college team: input and display work at every level (ruling 9), with the same rules;
//   8. an unconsented minor: his rows are removed when he's held, nothing can be read or written for him, and writing works
//      again once a parent consents; withdrawing consent removes them again;
//   9. a child a parent deleted: his rows are removed and nothing can be read or written for him;
//   9b-9e (review 1): a pitching coach saves and a caller only reads; a billing-locked or ended team reads and writes
//      nothing; a pitcher taken off the roster reads and writes nothing; a pitch taken out of his arsenal takes no card;
//  10. the cards: only a card of the pitch's own kind; an unknown card, card id or how-much is refused; a words-only card is
//      stored with no tag; arm side or glove side for both hands (a lefty's card is the same row value as a righty's);
//  11. no direct writes to either table; and the pitcher records (what reach the game app and the engine) are byte for
//      byte the same across every A4 save and clear (ruling 6: portal only), checked after 1-5 and across 10-11 (6-9 touch
//      the consent, hold and delete tables, whose own triggers rewrite records).
//   node web/tests/perceived_access_e2e.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { loadPerceived } from "../lib/perceived.ts";
const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");
const { Client } = require("pg");
const here = path.dirname(fileURLToPath(import.meta.url));
const seed = JSON.parse(fs.readFileSync(path.join(here, "screens/dash_seed.json"), "utf8"));
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: path.join(here, "../.."), shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(S.API_URL) || !/@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) throw new Error("local Supabase only");

let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) { pass++; console.log(`  ok   ${what}`); } else { fail++; console.log(`  FAIL ${what}`); } };
const db = new Client({ connectionString: S.DB_URL }); await db.connect();
const T = seed.team;
const admin = createClient(S.API_URL, S.SECRET_KEY, { auth: { persistSession: false } });
const signIn = async (email) => { const c = createClient(S.API_URL, S.PUBLISHABLE_KEY, { auth: { persistSession: false } }); if (!email) return c; const { error } = await c.auth.signInWithPassword({ email, password: seed.pass }); if (error) throw error; return c; };
// two more TEST DATA accounts: a viewer on the team's staff and a parent's own account (a guardian, no player link)
const mkUser = async (n) => { const { data, error } = await admin.auth.admin.createUser({ email: `${n}@test.local`, password: seed.pass, email_confirm: true }); if (error && !/already/i.test(error.message)) throw error;
  return data?.user?.id || (await db.query("select id from auth.users where email = $1", [`${n}@test.local`])).rows[0].id; };
const viewerId = await mkUser("viewer_a4"), guardianId = await mkUser("guardian_a4");
await db.query("insert into public.members (program_id, user_id, role) values ($1, $2, 'viewer') on conflict do nothing", [T, viewerId]);
const coach = await signIn("coach@test.local"), player = await signIn("player@test.local"), newbie = await signIn("newbie@test.local"), other = await signIn("other@test.local");
const viewer = await signIn("viewer_a4@test.local"), guardian = await signIn("guardian_a4@test.local"), anon = await signIn(null);

const docs = async () => JSON.stringify((await db.query("select id, doc, updated_at from public.pitchers where program_id = $1 order by id", [T])).rows);
const docsBefore = await docs();
const set = (c, pit, pitch, card, how = null) => c.rpc("pc_perceived_shape_set", { p: T, pitcher: pit, pitch, card_id: card, how });
const clear = (c, pit, pitch) => c.rpc("pc_perceived_shape_clear", { p: T, pitcher: pit, pitch });
const slotSet = (c, pit, pick) => c.rpc("pc_perceived_slot_set", { p: T, pitcher: pit, pick });
const slotClear = (c, pit) => c.rpc("pc_perceived_slot_clear", { p: T, pitcher: pit });
const rows = async (pit) => (await db.query("select pitch_id, card, kind, tag, side, how_much, set_as from public.perceived_shapes where program_id = $1 and pitcher_id = $2 order by pitch_id", [T, pit])).rows;
const slotRow = async (pit) => (await db.query("select slot, set_as from public.perceived_slots where program_id = $1 and pitcher_id = $2", [T, pit])).rows[0] || null;
const seen = async (c, pit) => { const r = await loadPerceived(c, T, pit).catch((e) => ({ err: String(e.message || e) })); return r.err ? { n: 0, slot: false, err: r.err } : { n: r.shapes.length, slot: !!r.slot, ready: r.ready }; };
// review 3: an access refusal must be the permission error (42501: the functions' own check, or no grant for anon and
// for direct writes); a bad card, pitch or arm slot is any error (bad)
const refused = (r) => !!r.error && r.error.code === "42501";
const bad = (r) => !!r.error;

console.log("1. The player: his own");
let r = await set(player, "pit_sim14", "pt_pit_sim14_SL", "SL sweeper", "a lot");
check(!r.error, `saves a card on his own slider (${r.error ? r.error.message : "saved"})`);
check(!(await slotSet(player, "pit_sim14", "three-quarters")).error, "saves his own arm slot");
const own = await rows("pit_sim14");
check(own.length === 1 && own[0].card === "SL sweeper" && own[0].tag === "sweeper" && own[0].side === "glove" && own[0].how_much === "a lot" && own[0].set_as === "player", `stored with the tag and side from the card, recorded as the player: ${JSON.stringify(own[0])}`);
check(JSON.stringify(await slotRow("pit_sim14")) === '{"slot":"three-quarters","set_as":"player"}', "the arm slot recorded as the player");
const pv = await loadPerceived(player, T, "pit_sim14");
check(pv.ready && pv.shapes.length === 1 && pv.slot?.slot === "three-quarters", "he reads his own card and arm slot back");
check(!(await set(player, "pit_sim14", "pt_pit_sim14_SL", "SL gyro")).error && (await rows("pit_sim14"))[0].card === "SL gyro" && (await rows("pit_sim14"))[0].how_much === null, "saving again replaces it (one card per pitch; no how-much clears it)");

console.log("2. A player asking for another pitcher");
r = await set(player, "pit_sim40", "pt_pit_sim40_FB", "FB runs");
check(refused(r) && (await rows("pit_sim40")).length === 0, `can't save a card for Sim Pitcher 40 (${r.error && r.error.message})`);
check(refused(await slotSet(player, "pit_sim40", "sidearm")) && !(await slotRow("pit_sim40")), "nor his arm slot");

console.log("3. His team's coach");
check(!(await set(coach, "pit_sim40", "pt_pit_sim40_FB", "FB runs", "normal")).error && (await rows("pit_sim40"))[0]?.set_as === "coach", "saves for any pitcher on the roster, recorded as a coach");
check(!(await slotSet(coach, "pit_sim40", "sidearm")).error && (await slotRow("pit_sim40"))?.set_as === "coach", "and his arm slot");
const cs = await seen(coach, "pit_sim14"), cs40 = await seen(coach, "pit_sim40");
check(cs.n === 1 && cs.slot && cs40.n === 1 && cs40.slot, "reads every pitcher's");
check((await seen(player, "pit_sim40")).n === 0 && !(await seen(player, "pit_sim40")).slot, "the player still reads nothing of Sim Pitcher 40's");
check((await seen(newbie, "pit_sim40")).n === 1 && (await seen(newbie, "pit_sim14")).n === 0, "Sim Pitcher 40's own account reads his, not Sim Pitcher 14's");

console.log("4. A viewer on the team's staff");
const vs = await seen(viewer, "pit_sim14");
check(vs.n === 1 && vs.slot, "reads (the team's coaches read the dashboard)");
for (const [what, call] of [["a card", () => set(viewer, "pit_sim14", "pt_pit_sim14_SL", "SL tight")], ["clearing a card", () => clear(viewer, "pit_sim14", "pt_pit_sim14_SL")], ["an arm slot", () => slotSet(viewer, "pit_sim14", "sidearm")], ["clearing the arm slot", () => slotClear(viewer, "pit_sim14")]])
  check(refused(await call()), `can't change it: ${what}`);
check((await rows("pit_sim14"))[0].card === "SL gyro" && (await slotRow("pit_sim14")).slot === "three-quarters", "nothing changed");

console.log("5. Another team's coach, signed out");
for (const [who, c] of [["another team's coach", other], ["signed out", anon]]) {
  const s = await seen(c, "pit_sim14");
  check(s.n === 0 && !s.slot, `${who} reads nothing (${s.err || "no rows"})`);
  for (const [what, call] of [["a card", () => set(c, "pit_sim14", "pt_pit_sim14_SL", "SL tight")], ["clearing", () => clear(c, "pit_sim14", "pt_pit_sim14_SL")], ["an arm slot", () => slotSet(c, "pit_sim14", "sidearm")], ["clearing the slot", () => slotClear(c, "pit_sim14")]])
    check(refused(await call()), `${who} can't change it: ${what}`);
}
check((await rows("pit_sim14"))[0].card === "SL gyro" && (await slotRow("pit_sim14")).slot === "three-quarters", "nothing changed");

check((await docs()) === docsBefore, "after every save and refusal above, each pitcher record (what the game app and the engine read) is byte for byte as before");

console.log("6. A parent's own account (a guardian who gave consent, no player link)");
await db.query("insert into public.guardian_consents (program_id, pitcher_id, guardian_user_id, method) values ($1, 'pit_sim40', $2, 'TEST DATA: A4 access check') on conflict do nothing", [T, guardianId]);
try {
  const g = await seen(guardian, "pit_sim40");
  check(g.n === 0 && !g.slot, "reads nothing (a parent of a child under 13 signs in as the child: case 1)");
  check(refused(await set(guardian, "pit_sim40", "pt_pit_sim40_FB", "FB cuts")) && refused(await slotSet(guardian, "pit_sim40", "over the top")), "writes nothing");
} finally { await db.query("delete from public.guardian_consents where program_id = $1 and pitcher_id = 'pit_sim40' and guardian_user_id = $2", [T, guardianId]); }
check((await rows("pit_sim40")).length === 1, "(a consent row removed for a pitcher never held leaves his rows alone)");

console.log("7. A college team: the same rules, at every level");
const lvl0 = (await db.query("select level from public.programs where id = $1", [T])).rows[0].level;
await db.query("update public.programs set level = 'college' where id = $1", [T]);
try {
  check(!(await set(player, "pit_sim14", "pt_pit_sim14_CB", "CB slow")).error && !(await set(coach, "pit_sim40", "pt_pit_sim40_CH", "CH firm")).error, "the player and the coach save at a college level");
  check((await seen(player, "pit_sim14")).n === 2 && (await seen(coach, "pit_sim40")).n === 2, "and read them back");
  check((await seen(other, "pit_sim14")).n === 0 && refused(await set(other, "pit_sim14", "pt_pit_sim14_CB", "CB power")), "another team's coach still nothing");
  check((await seen(player, "pit_sim40")).n === 0, "another pitcher's still nothing");
} finally { await db.query("update public.programs set level = $2 where id = $1", [T, lvl0]); }

console.log("8. An unconsented minor (Sim Pitcher 40)");
// review 3: holding him (and withdrawing consent) is the platform's own rule: it strips his record to the placeholder and
// moves his game events under a held id. On the seed those are the only two things he has (no check-ins, sessions,
// readings, learned model or packs), so take a copy of both and put them back afterwards, then check they match.
const doc40 = (await db.query("select doc from public.pitchers where program_id = $1 and id = 'pit_sim40'", [T])).rows[0].doc;
const ev40 = (await db.query("select id, doc from public.events where program_id = $1 and pitcher_id = 'pit_sim40' order by id", [T])).rows;
// everything the hold, or a parent's deletion, clears through this and older triggers (A4b review 6: uploads, grades,
// proposals, versions and projections too); the seed must have none of it for the pitcher, since the test can't put it back
const otherOf = async (pid) => Number((await db.query(`select ${["checkins", "sessions", "readings", "uploads", "grade_history", "proposals", "pitch_versions", "projections"].map((t) => `(select count(*) from public.${t} where program_id = $1 and pitcher_id = $2)`).join(" + ")} + (select count(*) from public.learned where program_id = $1 and (pitcher_id = $2 or id in ('p:' || $2, 'p2:' || $2))) + (select count(*) from public.packs where program_id = $1 and private.pc_pack_names(doc, $2)) n`, [T, pid])).rows[0].n);
const other40 = () => otherOf("pit_sim40");
// merge pass M3b (Drew's ninth set, item 6; test setup only): a projection row is a cache the job builds for every
// HS/travel pitcher, so after the projection job has run he has one. The test can put that one back exactly, so it is
// set aside before the guard and put back afterwards (checked below); the guard itself is unchanged.
const setAside = async (pid) => {
  const kept = (await db.query("select * from public.projections where program_id = $1 and pitcher_id = $2", [T, pid])).rows;
  await db.query("delete from public.projections where program_id = $1 and pitcher_id = $2", [T, pid]);
  const putBack = async () => {
    await db.query("delete from public.projections where program_id = $1 and pitcher_id = $2", [T, pid]);
    for (const r of kept) { const cols = Object.keys(r); await db.query(`insert into public.projections (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")})`, cols.map((c) => r[c])); }
    const now = (await db.query("select * from public.projections where program_id = $1 and pitcher_id = $2", [T, pid])).rows;
    return JSON.stringify(now) === JSON.stringify(kept);
  };
  return { n: kept.length, putBack, ok: false };
};
const aside40 = await setAside("pit_sim40");
check((await other40()) === 0 && ev40.length > 0, `on the seed he has only his record and ${ev40.length} game events (nothing else the hold would remove)`);
check((await rows("pit_sim40")).length === 2 && !!(await slotRow("pit_sim40")), "he has two cards and an arm slot before");
await db.query("insert into public.minors (program_id, pitcher_id) values ($1, 'pit_sim40')", [T]);
try {
  check((await rows("pit_sim40")).length === 0 && !(await slotRow("pit_sim40")), "held: his cards and arm slot are removed");
  check((await seen(coach, "pit_sim40")).n === 0 && (await seen(newbie, "pit_sim40")).n === 0, "nothing read by his coach or his own account");
  check(refused(await set(coach, "pit_sim40", "pt_pit_sim40_FB", "FB runs")) && refused(await set(newbie, "pit_sim40", "pt_pit_sim40_FB", "FB runs")) && refused(await slotSet(coach, "pit_sim40", "sidearm")), "nothing written by either");
  // a row written by the server key while he's held still can't be read (the read rule checks consent itself)
  await db.query("insert into public.perceived_shapes (program_id, pitcher_id, pitch_id, card, kind, tag, side, set_as) values ($1, 'pit_sim40', 'pt_pit_sim40_FB', 'FB runs', 'FB', 'runs', 'arm', 'coach')", [T]);
  check((await seen(coach, "pit_sim40")).n === 0, "a row that got there anyway isn't readable while he's held");
  await db.query("delete from public.perceived_shapes where program_id = $1 and pitcher_id = 'pit_sim40'", [T]);
  await db.query("insert into public.guardian_consents (program_id, pitcher_id, guardian_user_id, method) values ($1, 'pit_sim40', $2, 'TEST DATA: A4 access check')", [T, guardianId]);
  check(!(await set(coach, "pit_sim40", "pt_pit_sim40_FB", "FB cuts")).error && (await seen(newbie, "pit_sim40")).n === 1, "a parent consents: the coach can save again, and his own account reads it");
  await db.query("delete from public.guardian_consents where program_id = $1 and pitcher_id = 'pit_sim40'", [T]);
  check((await rows("pit_sim40")).length === 0, "consent withdrawn: removed again");
} finally {
  await db.query("delete from public.guardian_consents where program_id = $1 and pitcher_id = 'pit_sim40'", [T]);
  await db.query("delete from public.minors where program_id = $1 and pitcher_id = 'pit_sim40'", [T]);
  await db.query("update public.pitchers set doc = $2 where program_id = $1 and id = 'pit_sim40'", [T, doc40]);
  for (const e of ev40) await db.query("update public.events set doc = $3 where program_id = $1 and id = $2", [T, e.id, e.doc]);
  aside40.ok = await aside40.putBack();   // M3b review 1: inside finally, so a throw above can't lose the cache row
}
{
  const d = (await db.query("select doc from public.pitchers where program_id = $1 and id = 'pit_sim40'", [T])).rows[0].doc;
  const e = (await db.query("select id, doc from public.events where program_id = $1 and pitcher_id = 'pit_sim40' order by id", [T])).rows;
  check(JSON.stringify(d) === JSON.stringify(doc40) && JSON.stringify(e) === JSON.stringify(ev40), "afterwards his record and game events are as the seed had them (the sync stamps moved; test data only)");
}
check(aside40.ok, `(his projection cache row, set aside before the guard, is back value for value: ${aside40.n} row)`);

console.log("9. A child a parent deleted (Sim Pitcher 53)");
// merge pass M3b (Drew's ninth set, item 6; test setup only): Sim Pitcher 53, who owns nothing on the seed. It was Sim
// Pitcher 52, whose seeded upload a parent's deletion removes and the test can't put back, so the guard below failed on
// every fresh seed and passed only after the projection job's own test had removed that upload. Same steps, on his
// changeup; his projection cache row (if the job has run) is set aside and put back, as in section 8.
const aside53 = await setAside("pit_sim53");
check((await otherOf("pit_sim53")) === 0, "on the seed he has nothing else a parent's deletion would remove (the test can't put it back)");
check(!(await set(coach, "pit_sim53", "pt_pit_sim53_CH", "CH split")).error && !(await slotSet(coach, "pit_sim53", "over the top")).error, "his coach saves a card and an arm slot");
await db.query("insert into public.purged (program_id, pitcher_id) values ($1, 'pit_sim53')", [T]);
try {
  check((await rows("pit_sim53")).length === 0 && !(await slotRow("pit_sim53")), "deleted at a parent's request: removed");
  check(refused(await set(coach, "pit_sim53", "pt_pit_sim53_CH", "CH fade")) && refused(await slotSet(coach, "pit_sim53", "sidearm")), "nothing can be written for him (his record is still there in this test)");
  await db.query("insert into public.perceived_slots (program_id, pitcher_id, slot, set_as) values ($1, 'pit_sim53', 'sidearm', 'coach')", [T]);
  check(!(await seen(coach, "pit_sim53")).slot, "and a row that got there anyway isn't readable");
} finally {
  await db.query("delete from public.perceived_slots where program_id = $1 and pitcher_id = 'pit_sim53'", [T]);
  await db.query("delete from public.purged where program_id = $1 and pitcher_id = 'pit_sim53'", [T]);
  aside53.ok = await aside53.putBack();   // M3b review 1: inside finally
}
check(aside53.ok, `(his projection cache row is back value for value: ${aside53.n} row)`);

console.log("9b. Each staff role (review 1): only coaches who review uploads change things");
const roleIds = { pitching: await mkUser("pitching_a4"), caller: await mkUser("caller_a4") };
for (const [role, id] of Object.entries(roleIds)) await db.query("insert into public.members (program_id, user_id, role) values ($1, $2, $3) on conflict (program_id, user_id) do update set role = excluded.role, perms = '{}'::jsonb", [T, id, role]);
try {
  const pitching = await signIn("pitching_a4@test.local"), caller = await signIn("caller_a4@test.local");
  check(!(await set(pitching, "pit_sim31", "pt_pit_sim31_SL", "SL tight")).error && (await rows("pit_sim31"))[0]?.set_as === "coach", "a pitching coach saves (recorded as a coach)");
  check(!(await slotSet(pitching, "pit_sim31", "over the top")).error, "and an arm slot");
  check((await seen(caller, "pit_sim31")).n === 1 && (await seen(caller, "pit_sim31")).slot, "a pitch caller reads");
  check(refused(await set(caller, "pit_sim31", "pt_pit_sim31_SL", "SL gyro")) && refused(await slotSet(caller, "pit_sim31", "sidearm")) && refused(await clear(caller, "pit_sim31", "pt_pit_sim31_SL")), "but changes nothing");
  check((await rows("pit_sim31"))[0].card === "SL tight" && (await slotRow("pit_sim31")).slot === "over the top", "nothing changed");
} finally { await db.query("delete from public.members where program_id = $1 and user_id = any($2)", [T, Object.values(roleIds)]); }

console.log("9c. A team that isn't switched on (review 1): billing locked, then the team ended");
const org = (await db.query("select org_id from public.programs where id = $1", [T])).rows[0].org_id;
const bill0 = (await db.query("select billing_status from public.organizations where id = $1", [org])).rows[0].billing_status;
const ends0 = (await db.query("select ends_at from public.programs where id = $1", [T])).rows[0].ends_at;
const p14rows = JSON.stringify(await rows("pit_sim14")), p14slot = JSON.stringify(await slotRow("pit_sim14"));
for (const [what, on, off] of [
  ["billing locked", () => db.query("update public.organizations set billing_status = 'locked' where id = $1", [org]), () => db.query("update public.organizations set billing_status = $2 where id = $1", [org, bill0])],
  ["the team ended", () => db.query("update public.programs set ends_at = now() - interval '1 day' where id = $1", [T]), () => db.query("update public.programs set ends_at = $2 where id = $1", [T, ends0])]]) {
  await on();
  try {
    check((await seen(coach, "pit_sim31")).n === 0 && (await seen(player, "pit_sim14")).n === 0 && !(await seen(coach, "pit_sim31")).slot, `${what}: the coach and the player read nothing`);
    check(refused(await set(coach, "pit_sim31", "pt_pit_sim31_SL", "SL gyro")) && refused(await set(player, "pit_sim14", "pt_pit_sim14_SL", "SL gyro"))
      && refused(await slotSet(coach, "pit_sim31", "sidearm")) && refused(await clear(coach, "pit_sim31", "pt_pit_sim31_SL")) && refused(await slotClear(player, "pit_sim14")), `${what}: every save and clear refused`);
  } finally { await off(); }
}
check((await seen(coach, "pit_sim31")).n === 1 && (await rows("pit_sim31"))[0].card === "SL tight", "switched back on: the rows are there and readable, unchanged");
check(JSON.stringify(await rows("pit_sim14")) === p14rows && JSON.stringify(await slotRow("pit_sim14")) === p14slot, "and the player's own rows and arm slot are untouched by his refused saves (review 3)");

console.log("9d. A pitcher taken off the roster (soft-deleted; review 1)");
// deleted_at is generated from the record's deletedAt (what the app writes); the record is put back exactly afterwards
const doc31d = (await db.query("select doc from public.pitchers where program_id = $1 and id = 'pit_sim31'", [T])).rows[0].doc;
await db.query("update public.pitchers set doc = doc || jsonb_build_object('deletedAt', (extract(epoch from now()) * 1000)::bigint) where program_id = $1 and id = 'pit_sim31'", [T]);
try {
  check((await seen(coach, "pit_sim31")).n === 0 && !(await seen(coach, "pit_sim31")).slot, "his coach reads nothing (stricter than pitch versions)");
  check(refused(await set(coach, "pit_sim31", "pt_pit_sim31_SL", "SL gyro")) && refused(await clear(coach, "pit_sim31", "pt_pit_sim31_SL")) && refused(await slotSet(coach, "pit_sim31", "sidearm")), "and changes nothing");
} finally { await db.query("update public.pitchers set doc = $2 where program_id = $1 and id = 'pit_sim31'", [T, doc31d]); }
check((await seen(coach, "pit_sim31")).n === 1, "back on the roster: readable again");

console.log("9e. A pitch taken out of his arsenal (review 1)");
const doc31 = (await db.query("select doc from public.pitchers where program_id = $1 and id = 'pit_sim31'", [T])).rows[0].doc;
await db.query("update public.pitchers set doc = jsonb_set(doc, '{pitches}', (select coalesce(jsonb_agg(q), '[]'::jsonb) from jsonb_array_elements(doc -> 'pitches') q where q ->> 'id' <> 'pt_pit_sim31_SL')) where program_id = $1 and id = 'pit_sim31'", [T]);
try {
  const x = await set(coach, "pit_sim31", "pt_pit_sim31_SL", "SL gyro");
  check(bad(x), `saving a card for a pitch no longer in his arsenal is refused (${x.error && x.error.message})`);
  check((await rows("pit_sim31"))[0].card === "SL tight", "the old row stays as it was (the dashboard draws arsenal pitches only)");
  check(!(await clear(coach, "pit_sim31", "pt_pit_sim31_SL")).error && (await rows("pit_sim31")).length === 0, "and can still be cleared");
} finally { await db.query("update public.pitchers set doc = $2 where program_id = $1 and id = 'pit_sim31'", [T, doc31]); }
await slotClear(coach, "pit_sim31");

console.log("10. The cards");
// sections 6 to 9 change the platform's own consent, hold and delete tables, whose triggers rewrite records; from here on
// only A4's functions run again, so the records are compared across 10 and 11
const docs10 = await docs();
for (const [what, call] of [["a sweeper on his changeup (another kind)", () => set(coach, "pit_sim14", "pt_pit_sim14_CH", "SL sweeper")], ["an unknown card", () => set(coach, "pit_sim14", "pt_pit_sim14_SL", "SL frisbee")],
  ["a bare tag instead of a card id", () => set(coach, "pit_sim14", "pt_pit_sim14_SL", "sweeper")], ["an unknown how-much", () => set(coach, "pit_sim14", "pt_pit_sim14_SL", "SL tight", "huge")],
  ["a pitch he doesn't have", () => set(coach, "pit_sim14", "p_not_his", "SL tight")], ["an arm slot outside the four (the record's six-choice 'submarine')", () => slotSet(coach, "pit_sim14", "submarine")],
  ["a blank arm slot", () => slotSet(coach, "pit_sim14", null)]]) {
  const x = await call();
  check(bad(x), `refused: ${what} (${x.error ? x.error.message : "SAVED"})`);
}
check(!(await set(coach, "pit_sim14", "pt_pit_sim14_FB", "FB words:sinking")).error && (await rows("pit_sim14")).find((x) => x.pitch_id === "pt_pit_sim14_FB")?.tag === null, "a words-only card (a fastball that sinks) is stored with no tag");
check(!(await set(coach, "pit_sim14", "pt_pit_sim14_CB", "CB words:slurve")).error && (await rows("pit_sim14")).find((x) => x.pitch_id === "pt_pit_sim14_CB")?.tag === null, "and a curve called a slurve");
// arm side and glove side for both hands: the same card on a righty (Sim Pitcher 14) and a lefty (Sim Pitcher 22)
const hands = (await db.query("select id, doc->>'hand' h from public.pitchers where program_id = $1 and id in ('pit_sim14', 'pit_sim22') order by id", [T])).rows.map((x) => x.h).join();
check(hands === "R,L", `Sim Pitcher 14 throws right, Sim Pitcher 22 left (${hands})`);
for (const [card, side] of [["CB sweeping", "glove"], ["FB runs", "arm"], ["CB 12-6", "none"]]) {
  const kind = card.slice(0, 2);
  await set(coach, "pit_sim14", `pt_pit_sim14_${kind}`, card); await set(coach, "pit_sim22", `pt_pit_sim22_${kind}`, card);
  const a = (await rows("pit_sim14")).find((x) => x.card === card), b = (await rows("pit_sim22")).find((x) => x.card === card);
  check(a && b && a.side === side && b.side === side && a.tag === b.tag, `${card}: stored as ${side} side for the righty and the lefty alike (never left or right)`);
}
const sides = (await db.query("select distinct side from public.perceived_shapes")).rows.map((x) => x.side).sort().join();
check(/^(arm|glove|none)(,(arm|glove|none))*$/.test(sides), `every stored side is arm, glove or none (${sides})`);

console.log("11. No direct writes; the pitcher record untouched");
for (const [who, c] of [["the player", player], ["the coach", coach]]) {
  const a = await c.from("perceived_shapes").insert({ program_id: T, pitcher_id: "pit_sim14", pitch_id: "pt_pit_sim14_SL", card: "SL tight", kind: "SL", tag: "tight", side: "glove", set_as: "coach" });
  const b = await c.from("perceived_slots").upsert({ program_id: T, pitcher_id: "pit_sim14", slot: "sidearm", set_as: "coach" });
  const d = await c.from("perceived_shapes").delete().eq("program_id", T).eq("pitcher_id", "pit_sim14").select();
  check(refused(a) && refused(b) && (refused(d) || (d.data || []).length === 0) && (await rows("pit_sim14")).length > 0, `${who}: no insert, upsert or delete straight into the tables`);
}
check(!(await clear(player, "pit_sim14", "pt_pit_sim14_SL")).error && !(await rows("pit_sim14")).some((x) => x.pitch_id === "pt_pit_sim14_SL"), "the player clears his own card");
check(!(await slotClear(coach, "pit_sim14")).error && !(await slotRow("pit_sim14")), "the coach clears his arm slot");
check((await docs()) === docs10, "across every save, clear and refusal in 10 and 11, each pitcher record is byte for byte as before");

// leave the tables as the seed had them (empty)
await db.query("delete from public.perceived_shapes where program_id = $1", [T]);
await db.query("delete from public.perceived_slots where program_id = $1", [T]);
await db.query("delete from public.members where program_id = $1 and user_id = $2", [T, viewerId]);
// the TEST DATA accounts this test made stay in auth.users (the next seed resets them)
await db.end();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
