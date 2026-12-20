// Pre-launch fixes F3 (Drew's tenth set, ruling 3, Dec 20, 2026): a pitcher's pitch-version marks when a parent has his
// data deleted, while he's held as a minor without consent, and when consent is withdrawn. In the pattern of
// perceived_access_e2e (its sections 8 and 9), against the LOCAL Supabase seeded by web/tests/dash_seed.js (TEST DATA),
// migration 20261217000000_pitch_versions.sql applied (the seed resets the database with every migration).
// The test makes its own three TEST DATA pitchers on the seeded team (copies of Sim Pitcher 53's record, sent through the
// sync function pc_push like the seed's), each with his own player account, and removes everything it made at the end,
// so no seeded pitcher is touched and it can run alone or after the other suites. Each call uses that person's own
// session, so the database decides:
//   1. before: the coach and the player mark (and the coach dismisses a day); both read them; an outside coach reads
//      nothing and can't mark (as before any deletion);
//   2. a parent's deletion, through the real function (pc_delete_minor, by the consenting parent): his marks are
//      removed; afterwards reading gives nothing and marking (and "not a change", and taking a mark back) is refused for
//      the pitcher's own account, his coach and an outside coach; nothing else in the database is removed or changed;
//   3. held as a minor without consent (the coach marks him a minor, pc_mark_minor): the same;
//   4. a parent consents (the consent row, then pc_release_minor, as pc_record_guardian_consent does; holding him left
//      only the placeholder record, so a coach's iPad sends his record again through pc_push, as it would after
//      consent): marking works again; consent withdrawn (the row deleted, as perceived_access_e2e does; there is no
//      function for it): his marks are removed again, and the same refusals;
//   5. (eleventh set, ruling 1: the new read rule doesn't over-hide) a healthy pitcher (a third TEST DATA pitcher with
//      his own account): his marks are readable by his own account and his coach, refused for an outside coach (reads
//      nothing, can't mark); the seeded Sim Pitcher 51's marks stay readable by his coach; then soft-deleted (a coach's
//      iPad sends his record with deletedAt, the app's delete): his marks are hidden from his own account and his
//      coach, though the rows are still there; restored (the record sent again without deletedAt): readable again.
// Sections 2 and 3 also check that a row that gets there anyway isn't readable (the read rule's own hold-and-deletion
// check, eleventh set ruling 0). "Nothing else": every table in the public schema, with the test's own rows left out
// (its three pitchers, its four accounts), hashes the same before and after each step.
//   node web/tests/pitch_versions_access_e2e.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { versionMarks } from "../lib/dash_fetch.ts";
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
const signIn = async (email) => { const c = createClient(S.API_URL, S.PUBLISHABLE_KEY, { auth: { persistSession: false } }); const { error } = await c.auth.signInWithPassword({ email, password: seed.pass }); if (error) throw error; return c; };
const mkUser = async (n) => { const { data, error } = await admin.auth.admin.createUser({ email: `${n}@test.local`, password: seed.pass, email_confirm: true }); if (error && !/already/i.test(error.message)) throw error;
  return data?.user?.id || (await db.query("select id from auth.users where email = $1", [`${n}@test.local`])).rows[0].id; };

const DEL = "pit_pv_del", HOLD = "pit_pv_hold", SOFT = "pit_pv_soft", PITS = [DEL, HOLD, SOFT];
const users = { delPlayer: await mkUser("pv_del_player"), holdPlayer: await mkUser("pv_hold_player"), guardian: await mkUser("pv_guardian"), softPlayer: await mkUser("pv_soft_player") };
const UIDS = Object.values(users);
const ver = (fs.readFileSync(path.join(here, "../lib/legal.ts"), "utf8").match(/LEGAL_VERSION = "([^"]+)"/) || [])[1];
for (const id of UIDS) for (const d of ["terms", "privacy"]) await db.query("insert into public.legal_acceptances (user_id, doc, version, via) values ($1, $2, $3, 'portal') on conflict do nothing", [id, d, ver]);
const coach = await signIn("coach@test.local"), other = await signIn("other@test.local");

// "nothing else": one hash per public table over every row that isn't the test's own (its pitchers by pitcher id or
// record id, its accounts by any user column)
const tables = (await db.query("select tablename from pg_tables where schemaname = 'public' order by 1")).rows.map((r) => r.tablename);
const snapshot = async () => {
  const out = {};
  for (const t of tables) {
    out[t] = (await db.query(`select count(*)::int n, md5(coalesce(string_agg(x::text, '|' order by x::text), '')) h from public.${t} x
      where not (coalesce(to_jsonb(x) ->> 'pitcher_id', '') = any($1) or (coalesce(to_jsonb(x) ->> 'id', '') = any($1))
              or coalesce(to_jsonb(x) ->> 'user_id', '') = any($2) or coalesce(to_jsonb(x) ->> 'guardian_user_id', '') = any($2)
              or coalesce(to_jsonb(x) ->> 'requested_by', '') = any($2))`, [PITS, UIDS])).rows[0];
  }
  return out;
};
const changed = (a, b) => tables.filter((t) => a[t].h !== b[t].h).map((t) => `${t} ${a[t].n}->${b[t].n}`);

const marks = async (pit) => (await db.query("select id, pitch_id, starts_on::text, source, marked_as, status from public.pitch_versions where program_id = $1 and pitcher_id = $2 order by id", [T, pit])).rows;
const read = async (c, pit) => { try { const r = await versionMarks(c, T, pit); return r.ready ? r.marks.length : "not ready"; } catch (e) { return "error: " + (e.message || e); } };
const mark = (c, pit, day, src = "manual") => c.rpc("pc_pitch_version_mark", { p: T, pitcher: pit, pitch: `pt_${pit}_CH`, starts: day, note: "TEST DATA: F3", src });
const dismiss = (c, pit, day) => c.rpc("pc_pitch_version_dismiss", { p: T, pitcher: pit, pitch: `pt_${pit}_CH`, day });
const unmark = (c, id) => c.rpc("pc_pitch_version_unmark", { mark: id });
const refused = (r) => !!r.error && r.error.code === "42501";
// the refusals after each step, for one pitcher: reading gives nothing and marking is refused for each of the three
const refusals = async (who, pit, oldIds) => {
  const [own, ownName] = who;
  check((await read(own, pit)) === 0 && (await read(coach, pit)) === 0 && (await read(other, pit)) === 0, `reading gives nothing for ${ownName}, his coach and an outside coach`);
  const rs = [await mark(own, pit, "2026-06-01"), await mark(coach, pit, "2026-06-02"), await mark(other, pit, "2026-06-03")];
  check(rs.every(refused), `marking is refused for all three (${rs.map((r) => r.error ? r.error.code : "saved").join(", ")})`);
  const ds = [await dismiss(own, pit, "2026-06-04"), await dismiss(coach, pit, "2026-06-05"), await dismiss(other, pit, "2026-06-06")];
  check(ds.every(refused), `"not a change" is refused for all three (${ds.map((r) => r.error ? r.error.code : "saved").join(", ")})`);
  const us = [];
  for (const id of oldIds) for (const c of [own, coach, other]) us.push(await unmark(c, id));
  check(us.length > 0 && us.every((r) => !!r.error && r.error.code === "P0002"), `taking an old mark back finds nothing for all three (${us.length} tries: ${[...new Set(us.map((r) => r.error ? r.error.code : "removed"))].join(", ")})`);
  check((await marks(pit)).length === 0, "and no row was written");
};
// F3 review 1 (NOT CLEAN): in perceived_access_e2e's pattern (sections 8 and 9, "a row that got there anyway isn't
// readable"), a check, not a note: a row written for him anyway (by the server key here; in the app also a mark that
// lands at the same moment as a hold, after its delete trigger ran) must not be readable by his coach. Removed after.
const gotThereAnyway = async (pit, when) => {
  await db.query("insert into public.pitch_versions (program_id, pitcher_id, pitch_id, starts_on, source, marked_as) values ($1, $2, $3, '2026-07-01', 'manual', 'coach')", [T, pit, `pt_${pit}_CH`]);
  try { const n = await read(coach, pit); check(n === 0, `${when}: a row that got there anyway isn't readable by his coach (his coach reads ${n})`); }
  finally { await db.query("delete from public.pitch_versions where program_id = $1 and pitcher_id = $2", [T, pit]); }
};

const base = (await db.query("select doc from public.pitchers where program_id = $1 and id = 'pit_sim53'", [T])).rows[0].doc;
try {
  console.log("0. Setup (TEST DATA): three pitchers, each with his own account; a parent's account");
  const now = Date.now();
  const docOf = (id, name) => ({ ...JSON.parse(JSON.stringify(base).replaceAll("pit_sim53", id)), name, number: "", createdAt: now, updatedAt: now });
  const pushed = await coach.rpc("pc_push", { p: T, tbl: "pitchers", rows: [docOf(DEL, "PV Deleted (TEST DATA)"), docOf(HOLD, "PV Held (TEST DATA)"), docOf(SOFT, "PV Healthy (TEST DATA)")] });
  check(!pushed.error && !(pushed.data?.rejected || []).length, `all three pitchers sent through pc_push (${pushed.error ? pushed.error.message : "accepted"})`);
  const link = async (pit, email) => { const tok = await coach.rpc("pc_invite", { p: T, member_role: "player", pitcher: pit, invite_email: null, under13: false });
    if (tok.error) throw tok.error; const c = await signIn(email); const a = await c.rpc("pc_accept_invite", { tok: tok.data }); if (a.error) throw a.error; return c; };
  const delPlayer = await link(DEL, "pv_del_player@test.local"), holdPlayer = await link(HOLD, "pv_hold_player@test.local"), softPlayer = await link(SOFT, "pv_soft_player@test.local");
  // the deleted pitcher is a minor his parent consented for (pc_delete_minor needs the consenting parent)
  await db.query("insert into public.minors (program_id, pitcher_id) values ($1, $2)", [T, DEL]);
  await db.query("insert into public.guardian_consents (program_id, pitcher_id, guardian_user_id, method) values ($1, $2, $3, 'TEST DATA: F3 access check')", [T, DEL, users.guardian]);
  const guardian = await signIn("pv_guardian@test.local");

  console.log("1. Before: the coach and the player mark; both read; an outside coach can't");
  for (const [pc, nm, pit] of [[delPlayer, "Deleted", DEL], [holdPlayer, "Held", HOLD]]) {
    const a = await mark(coach, pit, "2026-04-01"), b = await mark(pc, pit, "2026-04-15"), d = await dismiss(coach, pit, "2026-05-01");
    check(!a.error && !b.error && !d.error, `${nm}: the coach marks, he marks, the coach dismisses a day (${[a, b, d].map((r) => r.error ? r.error.message : "saved").join(", ")})`);
    const m = await marks(pit);
    check(m.length === 3 && m[0].marked_as === "coach" && m[1].marked_as === "player" && m[2].status === "dismissed", `${nm}: three rows, recorded as coach, player, and a dismissed day`);
    check((await read(pc, pit)) === 3 && (await read(coach, pit)) === 3, `${nm}: he and his coach read all three`);
    check((await read(other, pit)) === 0 && refused(await mark(other, pit, "2026-04-20")), `${nm}: an outside coach reads nothing and can't mark`);
  }

  console.log("2. A parent's deletion (pc_delete_minor, by the consenting parent)");
  const delIds = (await marks(DEL)).map((m) => Number(m.id));
  let before = await snapshot();
  const del = await guardian.rpc("pc_delete_minor", { p: T, pitcher: DEL });
  check(!del.error, `the parent deletes his data (${del.error ? del.error.message : "done"})`);
  check((await marks(DEL)).length === 0, "his marks are removed");
  check((await db.query("select count(*)::int n from public.pitchers where program_id = $1 and id = $2", [T, DEL])).rows[0].n === 0, "(his record is gone too, as the function does)");
  let after = await snapshot();
  check(changed(before, after).length === 0, `nothing else in the database is removed or changed (${changed(before, after).join("; ") || `${tables.length} tables the same`})`);
  await refusals([delPlayer, "his own account"], DEL, delIds);
  await gotThereAnyway(DEL, "after the deletion");
  check(changed(after, await snapshot()).length === 0, "the refused calls changed nothing else");

  console.log("3. Held as a minor without consent (the coach marks him a minor)");
  const holdIds = (await marks(HOLD)).map((m) => Number(m.id));
  before = await snapshot();
  const held = await coach.rpc("pc_mark_minor", { p: T, pitcher: HOLD });
  check(!held.error, `the coach marks him a minor (${held.error ? held.error.message : "done"})`);
  check((await marks(HOLD)).length === 0, "held: his marks are removed");
  after = await snapshot();
  check(changed(before, after).length === 0, `nothing else in the database is removed or changed (${changed(before, after).join("; ") || `${tables.length} tables the same`})`);
  await refusals([holdPlayer, "his own account"], HOLD, holdIds);
  await gotThereAnyway(HOLD, "while he's held");

  console.log("4. A parent consents, then withdraws consent");
  await db.query("insert into public.guardian_consents (program_id, pitcher_id, guardian_user_id, method) values ($1, $2, $3, 'TEST DATA: F3 access check')", [T, HOLD, users.guardian]);
  await db.query("select private.pc_release_minor($1, $2)", [T, HOLD]);
  const placeholder = (await db.query("select doc from public.pitchers where program_id = $1 and id = $2", [T, HOLD])).rows[0].doc;
  check(!placeholder.pitches, "(holding him had left only the placeholder record: no pitches)");
  const resent = await coach.rpc("pc_push", { p: T, tbl: "pitchers", rows: [{ ...docOf(HOLD, "PV Held (TEST DATA)"), updatedAt: Date.now() + 1000 }] });
  check(!resent.error && !(resent.data?.rejected || []).length, `consented: a coach's iPad sends his record again (${resent.error ? resent.error.message : "accepted"})`);
  const again = await mark(coach, HOLD, "2026-05-10");
  check(!again.error && (await read(holdPlayer, HOLD)) === 1, `consented: the coach marks again and his own account reads it (${again.error ? again.error.message : "saved"})`);
  const againIds = (await marks(HOLD)).map((m) => Number(m.id));
  before = await snapshot();
  await db.query("delete from public.guardian_consents where program_id = $1 and pitcher_id = $2", [T, HOLD]);
  check((await marks(HOLD)).length === 0, "consent withdrawn: his marks are removed again");
  after = await snapshot();
  check(changed(before, after).length === 0, `nothing else in the database is removed or changed (${changed(before, after).join("; ") || `${tables.length} tables the same`})`);
  await refusals([holdPlayer, "his own account"], HOLD, againIds);

  console.log("5. A healthy pitcher (the new read rule doesn't over-hide), then soft-deleted, then restored");
  const sa = await mark(coach, SOFT, "2026-04-02"), sb = await mark(softPlayer, SOFT, "2026-04-16");
  check(!sa.error && !sb.error, `the coach and he mark (${[sa, sb].map((r) => r.error ? r.error.message : "saved").join(", ")})`);
  check((await read(softPlayer, SOFT)) === 2 && (await read(coach, SOFT)) === 2, "healthy: his own account and his coach read both marks");
  const om = await mark(other, SOFT, "2026-04-20");
  check((await read(other, SOFT)) === 0 && refused(om), `healthy: an outside coach reads nothing and can't mark (${om.error ? om.error.code : "saved"})`);
  const seeded51 = (await db.query("select count(*)::int n from public.pitch_versions where program_id = $1 and pitcher_id = 'pit_sim51'", [T])).rows[0].n;
  check(seeded51 > 0 && (await read(coach, "pit_sim51")) === seeded51, `the seeded Sim Pitcher 51's ${seeded51} mark(s) stay readable by his coach`);
  const soft = await coach.rpc("pc_push", { p: T, tbl: "pitchers", rows: [{ ...docOf(SOFT, "PV Healthy (TEST DATA)"), updatedAt: Date.now() + 2000, deletedAt: Date.now() }] });
  check(!soft.error && !(soft.data?.rejected || []).length, `soft-deleted: a coach's iPad sends his record with deletedAt (${soft.error ? soft.error.message : "accepted"})`);
  check((await db.query("select deleted_at is not null d from public.pitchers where program_id = $1 and id = $2", [T, SOFT])).rows[0]?.d === true, "(his record is marked deleted)");
  check((await marks(SOFT)).length === 2, "his two marks are still there in the table");
  check((await read(softPlayer, SOFT)) === 0 && (await read(coach, SOFT)) === 0 && (await read(other, SOFT)) === 0, "soft-deleted: his marks are hidden from his own account, his coach and an outside coach");
  const back = await coach.rpc("pc_push", { p: T, tbl: "pitchers", rows: [{ ...docOf(SOFT, "PV Healthy (TEST DATA)"), updatedAt: Date.now() + 4000 }] });
  check(!back.error && !(back.data?.rejected || []).length && (await read(softPlayer, SOFT)) === 2 && (await read(coach, SOFT)) === 2, `restored (his record sent again without deletedAt): readable again by his own account and his coach (${back.error ? back.error.message : "accepted"})`);
} finally {
  // remove everything the test made (its three pitchers' rows anywhere, its four accounts)
  const keep = await snapshot();
  for (const t of tables) {
    const cols = (await db.query("select column_name from information_schema.columns where table_schema = 'public' and table_name = $1", [t])).rows.map((r) => r.column_name);
    if (!cols.includes("program_id")) continue;   // legal_acceptances below; platform_admins holds none of the test's rows
    const conds = [];
    if (cols.includes("pitcher_id")) conds.push("pitcher_id::text = any($2::text[])");
    if (t === "pitchers") conds.push("id = any($2::text[])");
    for (const c of ["user_id", "guardian_user_id", "requested_by"]) if (cols.includes(c)) conds.push(`${c}::text = any($3::text[])`);
    // every parameter is referenced (typed) in every query, so Postgres can always tell their types
    if (conds.length) await db.query(`delete from public.${t} where program_id = $1::uuid and $2::text[] is not null and $3::text[] is not null and (${conds.join(" or ")})`, [T, PITS, UIDS]).catch((e) => console.log(`  (clean-up ${t}: ${e.message})`));
  }
  for (const id of UIDS) await db.query("delete from public.legal_acceptances where user_id = $1", [id]);
  for (const id of UIDS) await admin.auth.admin.deleteUser(id);
  const end = await snapshot();
  check(changed(keep, end).length === 0, `clean-up removed only the test's own rows (${changed(keep, end).join("; ") || "every other row the same"})`);
  const left = [];
  for (const t of tables) { const n = (await db.query(`select count(*)::int n from public.${t} x where coalesce(to_jsonb(x) ->> 'pitcher_id', '') = any($1) or (coalesce(to_jsonb(x) ->> 'id', '') = any($1)) or coalesce(to_jsonb(x) ->> 'user_id', '') = any($2)`, [PITS, UIDS])).rows[0].n; if (n) left.push(`${t} ${n}`); }
  check(left.length === 0 && (await db.query("select count(*)::int n from auth.users where id = any($1)", [UIDS])).rows[0].n === 0, `nothing of the test's own is left (${left.join("; ") || "no rows, no accounts"})`);
}
console.log(`${pass} passed, ${fail} failed`);
await db.end();
process.exit(fail ? 1 : 0);
