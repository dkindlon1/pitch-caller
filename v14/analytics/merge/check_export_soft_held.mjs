// LEDGER CHECK, TEST DATA ONLY, LOCAL SUPABASE ONLY (Drew's twelfth set, ruling 8, Dec 20, 2026). Read-only as far as
// the app goes: does a coach's team export (public.pc_export_rows(team, null), what a lapse's coach file is built from,
// web/lib/exports.ts) include rows of a soft-deleted, held or parent-deleted pitcher? It makes one TEST DATA pitcher (a
// copy of Sim Pitcher 53's record, sent through pc_push), writes one row for him into uploads, upload_pitches,
// grade_history, proposals and every pitcher-keyed document table the export reads (events, checkins, sessions, packs,
// readings, learned), then counts his rows in the team export for: A healthy; B held as a minor without consent, rows
// landing after the hold; C a parent's deletion (purged row plus his record removed), rows landing afterwards; D
// soft-deleted (rows written before the soft delete; no clean-up runs). Everything it made is removed at the end
// (checked). Changes no code, rule or migration.
// Needs the dashboard seed: node web/tests/dash_seed.js, then
//   node v14/analytics/merge/check_export_soft_held.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "../../..");
const require = createRequire(path.join(root, "web/tests/x.js"));
const { createClient } = require("@supabase/supabase-js");
const { Client } = require("pg");
const seed = JSON.parse(fs.readFileSync(path.join(root, "web/tests/screens/dash_seed.json"), "utf8"));
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: root, shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(S.API_URL) || !/@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) throw new Error("local Supabase only");
const db = new Client({ connectionString: S.DB_URL }); await db.connect();
const T = seed.team, PIT = "pit_export_check";
const coach = createClient(S.API_URL, S.PUBLISHABLE_KEY, { auth: { persistSession: false } });
{ const { error } = await coach.auth.signInWithPassword({ email: "coach@test.local", password: seed.pass }); if (error) throw error; }
const DOCS = ["events", "checkins", "sessions", "packs", "readings", "learned"];
const ROWS = ["uploads", "upload_pitches", "grade_history", "proposals"];

// his rows in the team export, by key (a row is his if it names his id anywhere: pitcher_id, pitcherId or a pitch id)
const exported = async () => {
  const r = (await db.query("select public.pc_export_rows($1, null) r", [T])).rows[0].r;
  const out = {};
  for (const k of Object.keys(r).sort()) out[k] = r[k].filter((x) => JSON.stringify(x).includes(PIT)).length;
  out["(proposals key in the export)"] = "proposals" in r ? "yes" : "no";
  return out;
};
const stored = async () => {
  const out = {};
  for (const t of [...ROWS, ...DOCS]) out[t] = (await db.query(`select count(*)::int n from public.${t} where program_id = $1 and pitcher_id = $2`, [T, PIT])).rows[0].n;
  out.pitchers = (await db.query("select count(*)::int n from public.pitchers where program_id = $1 and id = $2", [T, PIT])).rows[0].n;
  return out;
};
// one row per table, written straight into the database (as a write that commits after a clean-up trigger, or one made
// while he was healthy, would leave it)
const land = async (tag) => {
  const up = (await db.query("insert into public.uploads (program_id, pitcher_id, source, session_type, session_date, file_name, n_pitches) values ($1, $2, 'trackman', 'bullpen', '2026-05-01', $3, 1) returning id", [T, PIT, `SIM_TEST_export_check_${tag}.csv`])).rows[0].id;
  await db.query("insert into public.upload_pitches (upload_id, idx, program_id, pitcher_id, pitch_type, kind, velo_mph) values ($1, 0, $2, $3, 'Fastball', 'FB', 80)", [up, T, PIT]);
  await db.query("insert into public.proposals (program_id, pitcher_id, pitch_id, pitch_name, field, value) values ($1, $2, $3, 'Fastball', 'velo', '80')", [T, PIT, `pt_${PIT}_FB`]);
  await db.query("insert into public.grade_history (program_id, pitcher_id, pitch_id, pitch_name, field, old_value, new_value) values ($1, $2, $3, 'Fastball', 'grade', 3, 4)", [T, PIT, `pt_${PIT}_FB`]);
  for (const t of DOCS) {
    const id = `${t.slice(0, 3)}_${PIT}_${tag}`;
    await db.query(`insert into public.${t} (program_id, id, doc) values ($1, $2, $3)`, [T, id, { id, pitcherId: PIT, sim: true, note: "TEST DATA" }]);   // pitcher_id is generated from the doc
  }
};
const wipe = async () => {
  for (const t of ["upload_pitches", "uploads", "proposals", "grade_history", ...DOCS, "minors", "guardian_consents", "purged"]) await db.query(`delete from public.${t} where program_id = $1 and pitcher_id = $2`, [T, PIT]);
};
const base = (await db.query("select doc from public.pitchers where program_id = $1 and id = 'pit_sim53'", [T])).rows[0].doc;
const docOf = (extra = {}) => ({ ...JSON.parse(JSON.stringify(base).replaceAll("pit_sim53", PIT)), name: "Export check (TEST DATA)", number: "", createdAt: Date.now(), updatedAt: Date.now(), ...extra });
const push = async (doc) => { const r = await coach.rpc("pc_push", { p: T, tbl: "pitchers", rows: [doc] }); if (r.error || (r.data?.rejected || []).length) throw new Error("pc_push: " + JSON.stringify(r.error || r.data.rejected)); };
const line = async (label) => console.log(`${label}\n  stored:          ${JSON.stringify(await stored())}\n  in team export:  ${JSON.stringify(await exported())}`);
try {
  await push(docOf());
  await land("a");
  await line("A. healthy pitcher (control: his rows are in the team export)");
  await wipe();

  await db.query("insert into public.minors (program_id, pitcher_id) values ($1, $2)", [T, PIT]);   // held, no consent
  await land("b");
  await line("B. held as a minor without consent: one row per table lands after the hold");
  await wipe();

  await push(docOf({ updatedAt: Date.now() + 1000 }));
  await db.query("insert into public.purged (program_id, pitcher_id) values ($1, $2)", [T, PIT]);   // a parent's deletion
  await db.query("delete from public.pitchers where program_id = $1 and id = $2", [T, PIT]);         // pc_delete_minor removes his record
  await land("c");
  await line("C. a child a parent deleted: one row per table lands afterwards");
  await wipe();

  await push(docOf({ updatedAt: Date.now() + 2000 }));
  await land("d");
  await push(docOf({ updatedAt: Date.now() + 3000, deletedAt: Date.now() }));                        // soft-deleted
  await line("D. soft-deleted (rows written before the soft delete; no clean-up runs)");
} finally {
  await wipe();
  await db.query("delete from public.pitchers where program_id = $1 and id = $2", [T, PIT]);
  const left = await stored();
  console.log(`clean-up: ${Object.values(left).every((n) => n === 0) ? "nothing of the check left" : "LEFT: " + JSON.stringify(left)}`);
  await db.end();
}
