// LEDGER REPRODUCTION, TEST DATA ONLY, LOCAL SUPABASE ONLY (pre-launch fixes, Drew's eleventh set ruling 0, Dec 20,
// 2026). main's uploads, upload_pitches, proposals and grade_history read rules (pc_read: the team's coaches or the
// pitcher's own links) don't check a hold, a parent's deletion or a soft delete themselves; they rely on clean-up
// triggers deleting the rows at that moment. This shows what a row that lands afterwards (a write that races the hold,
// or one written by server code bypassing row security) looks like to the pitcher's coach. pitch_versions, which got
// the hold-and-deletion check in the eleventh set, is the control. Changes nothing in the app; everything it makes is
// removed at the end (checked).
// Needs the dashboard seed: node web/tests/dash_seed.js, then
//   node v14/analytics/merge/repro_main_read_gap.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "../../..");
const require = createRequire(path.join(root, "web/tests/x.js"));   // resolve packages as the web tests do
const { createClient } = require("@supabase/supabase-js");
const { Client } = require("pg");
const seed = JSON.parse(fs.readFileSync(path.join(root, "web/tests/screens/dash_seed.json"), "utf8"));
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: root, shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(S.API_URL) || !/@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) throw new Error("local Supabase only");
const db = new Client({ connectionString: S.DB_URL }); await db.connect();
const T = seed.team, PIT = "pit_ledger_gap";
const coach = createClient(S.API_URL, S.PUBLISHABLE_KEY, { auth: { persistSession: false } });
{ const { error } = await coach.auth.signInWithPassword({ email: "coach@test.local", password: seed.pass }); if (error) throw error; }
const TABLES = ["uploads", "upload_pitches", "proposals", "grade_history", "pitch_versions"];
const coachReads = async () => { const out = {}; for (const t of TABLES) { const { data, error } = await coach.from(t).select("pitcher_id").eq("program_id", T).eq("pitcher_id", PIT); out[t] = error ? `error ${error.code}` : data.length; } return out; };
const countAll = async () => { const out = {}; for (const t of TABLES) out[t] = (await db.query(`select count(*)::int n from public.${t} where program_id = $1 and pitcher_id = $2`, [T, PIT])).rows[0].n; return out; };
// one row in each table, written straight into the database (as a racing write that commits after the clean-up
// trigger, or server code using the service key, would leave it)
const land = async () => {
  const up = (await db.query("insert into public.uploads (program_id, pitcher_id, source, session_type, session_date, file_name, n_pitches) values ($1, $2, 'trackman', 'bullpen', '2026-05-01', 'SIM_TEST_ledger_gap.csv', 1) returning id", [T, PIT])).rows[0].id;
  await db.query("insert into public.upload_pitches (upload_id, idx, program_id, pitcher_id, pitch_type, kind, velo_mph) values ($1, 0, $2, $3, 'Fastball', 'FB', 80)", [up, T, PIT]);
  await db.query("insert into public.proposals (program_id, pitcher_id, pitch_id, pitch_name, field, value) values ($1, $2, $3, 'Fastball', 'velo', '80')", [T, PIT, `pt_${PIT}_FB`]);
  await db.query("insert into public.grade_history (program_id, pitcher_id, pitch_id, pitch_name, field, old_value, new_value) values ($1, $2, $3, 'Fastball', 'grade', 3, 4)", [T, PIT, `pt_${PIT}_FB`]);
  await db.query("insert into public.pitch_versions (program_id, pitcher_id, pitch_id, starts_on, source, marked_as) values ($1, $2, $3, '2026-05-01', 'manual', 'coach')", [T, PIT, `pt_${PIT}_FB`]);
};
const wipe = async () => { for (const t of ["upload_pitches", "uploads", "proposals", "grade_history", "pitch_versions", "minors", "guardian_consents", "purged"]) await db.query(`delete from public.${t} where program_id = $1 and pitcher_id = $2`, [T, PIT]); };
const base = (await db.query("select doc from public.pitchers where program_id = $1 and id = 'pit_sim53'", [T])).rows[0].doc;
const docOf = (extra = {}) => ({ ...JSON.parse(JSON.stringify(base).replaceAll("pit_sim53", PIT)), name: "Ledger gap (TEST DATA)", number: "", createdAt: Date.now(), updatedAt: Date.now(), ...extra });
const push = async (doc) => { const r = await coach.rpc("pc_push", { p: T, tbl: "pitchers", rows: [doc] }); if (r.error || (r.data?.rejected || []).length) throw new Error("pc_push: " + JSON.stringify(r.error || r.data.rejected)); };
const line = (label, reads, rows) => console.log(`${label}\n  rows in the table: ${JSON.stringify(rows)}\n  his coach reads:   ${JSON.stringify(reads)}`);
try {
  await push(docOf());
  await land();
  line("A. healthy pitcher (control: everyone readable by his coach)", await coachReads(), await countAll());

  await db.query("insert into public.minors (program_id, pitcher_id) values ($1, $2)", [T, PIT]);   // held, no consent: the triggers clean up now
  line("B1. held as a minor without consent, right after the hold (the triggers deleted his rows)", await coachReads(), await countAll());
  await land();
  line("B2. held: one row per table lands after the hold", await coachReads(), await countAll());
  await wipe();

  await push(docOf({ updatedAt: Date.now() + 1000 }));
  await db.query("insert into public.purged (program_id, pitcher_id) values ($1, $2)", [T, PIT]);   // a parent's deletion: the triggers clean up
  await db.query("delete from public.pitchers where program_id = $1 and id = $2", [T, PIT]);         // and pc_delete_minor removes his record
  await land();
  line("C. a child a parent deleted: one row per table lands afterwards", await coachReads(), await countAll());
  await wipe();

  await push(docOf({ updatedAt: Date.now() + 2000 }));
  await land();
  await push(docOf({ updatedAt: Date.now() + 3000, deletedAt: Date.now() }));                        // soft-deleted by a coach's iPad
  line("D. soft-deleted (no clean-up trigger runs on a soft delete; rows stay)", await coachReads(), await countAll());
} finally {
  await wipe();
  await db.query("delete from public.pitchers where program_id = $1 and id = $2", [T, PIT]);
  const left = await countAll();
  const rec = (await db.query("select count(*)::int n from public.pitchers where program_id = $1 and id = $2", [T, PIT])).rows[0].n;
  console.log(`clean-up: ${Object.values(left).every((n) => n === 0) && rec === 0 ? "nothing of the reproduction left" : "LEFT: " + JSON.stringify(left) + " record " + rec}`);
  await db.end();
}
