// Merge-readiness pass, M7 (Drew's ninth set, ruling 4): the unknown-tag question, READ-ONLY, on local TEST DATA only.
// No engine, bundle or adapter change; nothing is written anywhere.
//   1. How many pitcher records on the local database hold a shape tag the frozen bundle doesn't know for that kind.
//   2. What each engine does with one: the frozen V1.4 engine through its adapter (HS and travel) and the V1.3 engine's
//      input check (app/engine.js checkInputs; every other level).
//   node v14/analytics/merge/m7_unknown_tags.mjs
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const require = createRequire(import.meta.url);
const pg = require(join(root, "node_modules", "pg"));
const PG = process.env.PGURL || "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
if (!/@(127\.0\.0\.1|localhost):/.test(PG)) { console.error("local database only"); process.exit(2); }

// the bundle's tags per kind, from its profile rows (as v14/analytics/a4/check_cards.mjs reads them)
const bundle = JSON.parse(readFileSync(join(root, "app/engine_v14_bundle.json"), "utf8"));
const tags = {};
for (const p of bundle.profiles) (tags[p.kind] ||= new Set()).add(p.tag);
const known = (kind, shape) => !shape || (tags[kind] && tags[kind].has(shape));

console.log("1. Pitcher records on the local database (TEST DATA)");
const db = new pg.Client({ connectionString: PG });
await db.connect();
const rows = (await db.query("select p.program_id, p.id, p.doc, t.level, t.name team from public.pitchers p join public.programs t on t.id = p.program_id order by t.name, p.id")).rows;
let bad = 0, badMarked = 0, pitchesN = 0;
for (const r of rows) {
  const ps = Array.isArray(r.doc?.pitches) ? r.doc.pitches : [];
  pitchesN += ps.length;
  const u = ps.filter((d) => !known(d.kind, d.shape || ""));
  if (u.length) {
    bad++; if (r.doc.kindsV === 11) badMarked++;
    console.log(`   ${r.team} (${r.level}) ${r.id}: ${u.map((d) => `${d.name} ${d.kind} "${d.shape}"`).join("; ")}; record ${r.doc.kindsV === 11 ? "already marked migrated (kindsV 11)" : "not yet migrated"}`);
  }
}
console.log(`   ${rows.length} pitcher records, ${pitchesN} pitches; ${bad} record(s) hold a tag the bundle doesn't know (${badMarked} already marked migrated)`);
await db.end();

console.log("2. What the engines do with one (a test arsenal, nothing stored)");
// 2a. the frozen V1.4 engine through its adapter: the fixture's fastball with an unknown tag, against the same pitch with
// no tag ("typical"), same seed
const E = require(join(root, "app/engine_v14.js")), A = require(join(root, "app/engine_v14_adapter.js"));
const B = E.load_bundle(readFileSync(join(root, "app/engine_v14_bundle.json"), "utf8"));
const FIX = JSON.parse(readFileSync(join(root, "app/fixtures/engine_v14_adapter_app.json"), "utf8"));
const noCoach = { pitch_around: false, off_today: [], spot: null };
const withShape = (shape) => { const a = JSON.parse(JSON.stringify(FIX.app)); a.pitcher.pitches[0].shape = shape; return a; };
const callOf = (shape) => { const r = A.create({ engine: E, bundle: B, random: () => 0.123456789 }).call(withShape(shape), noCoach, { seed: 12345 }); return r.ok ? `call "${r.display.pitch}: ${r.display.words}"; engine values ${JSON.stringify(r.result.values).length} chars, sha ${createHash("sha256").update(JSON.stringify(r.result.values)).digest("hex").slice(0, 12)}` : `no call: ${JSON.stringify(r.error || r).slice(0, 200)}`; };
const unknownCall = callOf("sinking"), typicalCall = callOf(""), ridesCall = callOf("rides");
console.log(`   V1.4 (HS, travel): fastball "sinking" (unknown) -> ${unknownCall}`);
console.log(`                      fastball "" (typical)       -> ${typicalCall}`);
console.log(`                      fastball "rides" (known)    -> ${ridesCall}`);
console.log(`   unknown tag gives the same call as no tag: ${unknownCall === typicalCall ? "yes" : "NO"}`);
// 2b. the V1.3 engine's input check, on a record already marked migrated (so the app's migration doesn't blank the tag)
const E13 = require(join(root, "app/engine.js"));
E13.init(JSON.parse(readFileSync(join(root, "app/engine_data.json"), "utf8")));
const s = E13.Situation({ balls: 0, strikes: 0, outs: 0, bases: [false, false, false], inning: 1, level: "college_d3", same_side: true, timing: {}, hitter_damage: {}, landing_today: {} });
const ars = (shape) => [["Fastball", "FB", shape], ["Slider", "SL", "tight"], ["Changeup", "CH", "fade"]].map(([name, kind, sh]) => E13.Pitch({ name, kind, shape: sh, velo: 86, grade: 3, command: 3, conf: 0.7, base_conf: 0.7 }));
const try13 = (shape) => { try { E13.v08.solveTable(ars(shape), s); return "a call is made"; } catch (e) { return `stops: ${e.message}`; } };
console.log(`   V1.3 (other levels): fastball "sinking" (unknown) -> ${try13("sinking")}`);
console.log(`                        fastball "rides" (known)    -> ${try13("rides")}`);
// 2c. the iPad's one-time v1.1 migration (app/db.js migratePitcherV11) blanks an unknown tag on a record not yet marked
// migrated (kindsV 11); a record already marked keeps whatever it holds. Read from the code, not run here.
console.log("   (app/db.js migratePitcherV11 blanks an unknown tag once, on a record not yet marked migrated; a marked record keeps it)");
