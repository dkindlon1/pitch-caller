// A1b: the public recap is unchanged by the dashboard. On the local TEST DATA seed (web/tests/dash_seed.js):
//   1. read the seeded public link through pc_public_recap, as the public page does (lib/public_recap.ts);
//   2. build the public recap from it twice, the way app/r/[token]/page.tsx does: once with web/lib as it was on
//      feat/analytics-a0 (before A1), once with the working tree; the two outputs must be byte-identical;
//   3. read the link again after the player and the coach have loaded the dashboard (A2: History too) and a pitch
//      version has been marked and unmarked: the database output must be byte-identical too (the dashboard writes
//      nothing the recap reads).
//   node web/tests/dash_recap_diff.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { dashRows, aimLookup, historyUploads, versionMarks } from "../lib/dash_fetch.ts";
import { loadPerceived } from "../lib/perceived.ts";
import { cardsFor } from "../lib/shape_cards.ts";
const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "../..");
const seed = JSON.parse(fs.readFileSync(path.join(here, "screens/dash_seed.json"), "utf8"));
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: root, shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(S.API_URL)) throw new Error("local Supabase only");
const BASE = process.env.BASE_REF || "feat/analytics-a0";
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");

// web/lib as it was before A1, extracted to a temporary folder
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "a1-recap-base-"));
for (const f of ["report_data.ts", "report_outcomes.ts", "stats.ts"]) {
  fs.writeFileSync(path.join(tmp, f), execFileSync("git", ["show", `${BASE}:web/lib/${f}`], { cwd: root }));
}
const before = await import(pathToFileURL(path.join(tmp, "report_data.ts")).href);
const after = await import(pathToFileURL(path.join(here, "../lib/report_data.ts")).href);

// as lib/public_recap.ts readPublicRecap(): the website's server calls it with the server key (signed-out callers can't)
const server = createClient(S.API_URL, S.SECRET_KEY, { auth: { persistSession: false } });
const readLink = async () => { const { data, error } = await server.rpc("pc_public_recap", { tok: seed.shareToken }); if (error) throw error; return data; };
const build = (lib, d) => {   // as app/r/[token]/page.tsx Body()
  const games = (d.games || []).map((g, i) => ({ ...g, date: g.date || `#${String(i + 1).padStart(3, "0")}` }));
  return lib.buildRecap(d.events || [], games, { id: "public", name: d.pitcher.name || "Pitcher", hand: d.pitcher.hand, pitches: d.pitcher.pitches },
    { name: d.season.name, start: d.season.start, end: d.season.end ?? null, final: d.season.final }, "public", d.level);
};

const d1 = await readLink();
if (!d1 || !d1.pitcher || !(d1.events || []).length) throw new Error("the seeded public link returned no recap");
const raw1 = JSON.stringify(d1), out0 = JSON.stringify(build(before, d1)), out1 = JSON.stringify(build(after, d1));
console.log(`public link: ${d1.events.length} events, sections ${JSON.stringify(d1.sections)}`);
console.log(`recap built with web/lib from ${BASE}: ${out0.length} bytes, sha256 ${sha(out0)}`);
console.log(`recap built with the working tree:        ${out1.length} bytes, sha256 ${sha(out1)}`);
const sameBuild = out0 === out1;
console.log(sameBuild ? "  byte-identical" : "  DIFFERENT");

// the dashboard loaded by the player and the coach, then the link read again
const sign = async (who) => { const c = createClient(S.API_URL, S.PUBLISHABLE_KEY, { auth: { persistSession: false } }); await c.auth.signInWithPassword({ email: `${who}@test.local`, password: seed.pass }); return c; };
const P = { id: seed.full, hand: "R", pitches: [] };
await dashRows(await sign("player"), seed.team, P, "player", aimLookup(S.API_URL, S.SECRET_KEY, seed.team, seed.full));
const coachC = await sign("coach"), playerC = await sign("player");
await dashRows(coachC, seed.team, P, "staff");
// A2: History, read by both, and a mark made and taken back (the only thing A2 writes)
for (const c of [playerC, coachC]) { await historyUploads(c, seed.team, seed.full); await versionMarks(c, seed.team, seed.full); }
const pitch = (await coachC.from("pitchers").select("doc").eq("program_id", seed.team).eq("id", seed.full).single()).data.doc.pitches[0].id;
const { data: mk, error: mkErr } = await playerC.rpc("pc_pitch_version_mark", { p: seed.team, pitcher: seed.full, pitch, starts: "2026-04-01", note: "recap check" });
if (mkErr) throw mkErr;
console.log(`History read by the player and the coach; mark ${mk} made (the link is read again while it exists, then it's taken back)`);
// A4 (Drew's seventh set, ruling 10): his perceived shapes and arm slot read by both, then a card and an arm slot saved by
// the player and a card by the coach (what A4 writes), the link read while they exist, then cleared
for (const c of [playerC, coachC]) await loadPerceived(c, seed.team, seed.full);
const pits = (await coachC.from("pitchers").select("doc").eq("program_id", seed.team).eq("id", seed.full).single()).data.doc.pitches;
const E = require("../lib/engine.js");   // the migration table only (as lib/engine_server.ts v11Pitch), to pick a card of the pitch's v1.1 kind
const cardFor = (k) => cardsFor(E.migratePitch(k.kind, k.shape || "", k.type || null)[0])[0]?.id;
const [pa, pb] = [pits[0], pits[1] || pits[0]];
for (const [c, pt] of [[playerC, pa], [coachC, pb]]) { const { error } = await c.rpc("pc_perceived_shape_set", { p: seed.team, pitcher: seed.full, pitch: pt.id, card_id: cardFor(pt), how: "a lot" }); if (error) throw error; }
{ const { error } = await playerC.rpc("pc_perceived_slot_set", { p: seed.team, pitcher: seed.full, pick: "low three-quarters" }); if (error) throw error; }
const saved = await loadPerceived(coachC, seed.team, seed.full);
if (saved.shapes.length < 1 || !saved.slot) throw new Error("A4: the perceived rows weren't saved");
console.log(`A4: ${saved.shapes.length} card(s) and an arm slot saved (the link is read again while they exist, then they're cleared)`);
const raw2 = JSON.stringify(await readLink());
const { error: unErr } = await playerC.rpc("pc_pitch_version_unmark", { mark: mk });
if (unErr) throw unErr;
for (const pt of [pa, pb]) { const { error } = await coachC.rpc("pc_perceived_shape_clear", { p: seed.team, pitcher: seed.full, pitch: pt.id }); if (error) throw error; }
{ const { error } = await coachC.rpc("pc_perceived_slot_clear", { p: seed.team, pitcher: seed.full }); if (error) throw error; }
const raw3 = JSON.stringify(await readLink());
console.log(`database output of the link before the dashboard reads: sha256 ${sha(raw1)}`);
console.log(`database output of the link after the dashboard reads:  sha256 ${sha(raw2)}`);
console.log(`database output of the link after everything was cleared: sha256 ${sha(raw3)}`);
const sameRaw = raw1 === raw2 && raw1 === raw3;
console.log(sameRaw ? "  byte-identical" : "  DIFFERENT");
fs.rmSync(tmp, { recursive: true, force: true });
console.log(sameBuild && sameRaw ? "RESULT: public recap unchanged" : "RESULT: PUBLIC RECAP CHANGED");
process.exit(sameBuild && sameRaw ? 0 : 1);
