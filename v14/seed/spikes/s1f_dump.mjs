// Demo world S1 spike U3 (read only; LOCAL only): the job tables and the games of the build now in the local database,
// with database-made ids and clock columns taken out, so two builds can be compared.
//   node v14/seed/spikes/s1f_dump.mjs <label>     -> v14/seed/spikes/out/<label>.tables.json, prints a hash per table
// Ids are replaced by stable labels: a game by "game <date>#<n>", a pitcher, team or hitter by its name, an arsenal pitch
// by "pitch <pitcher>/<pitch>". Dropped columns
// (clock or database-made): id, built_at, failed_at, created_at, updated_at, decided_at, synced_at, sync_xid, synced_by,
// cache_key (it holds a data version stamped from sync times), and inside documents createdAt, updatedAt, ts, at,
// startedAt, endedAt, deviceId, seed fields. Events are summarised per pitch (date, pitch number, pitcher, pitch, spot,
// result, contact, landing cell, choice, thrown).
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { Client } = require("pg");
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..", "..");
const LABEL = process.argv[2]; if (!LABEL) { console.error("usage: s1f_dump.mjs <label>"); process.exit(2); }
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^postgres(ql)?:\/\/[^@]*@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) { console.error("refusing: the database is not local"); process.exit(2); }
const db = new Client({ connectionString: S.DB_URL }); await db.connect();
const q = async (sql) => (await db.query(sql)).rows;

const names = new Map();
for (const r of await q("select id, doc->>'name' n, doc->'pitches' ps from public.pitchers")) {
  names.set(r.id, "pitcher " + r.n);
  for (const x of r.ps || []) if (x && x.id) names.set(x.id, `pitch ${r.n}/${x.name}`);   // each arsenal pitch's own id
}
for (const r of await q("select id, doc->>'name' n from public.teams")) names.set(r.id, "team " + r.n);
for (const r of await q("select id, doc->>'name' n from public.hitters")) names.set(r.id, "hitter " + r.n);
const games = await q("select id, doc->>'date' d from public.games order by doc->>'date', (doc->>'endedAt')::bigint");
const seen = {}; for (const g of games) { seen[g.d] = (seen[g.d] || 0) + 1; names.set(g.id, `game ${g.d}#${seen[g.d]}`); }
for (const r of await q("select id, name from public.programs")) names.set(r.id, "program " + r.name);
const ids = [...names.keys()].sort((a, b) => b.length - a.length);
const DROP = new Set(["id", "built_at", "failed_at", "created_at", "updated_at", "decided_at", "synced_at", "sync_xid", "synced_by", "cache_key",
  "createdAt", "updatedAt", "ts", "at", "startedAt", "endedAt", "deviceId", "seed", "v14_seed", "user_id"]);
const clean = (x) => Array.isArray(x) ? x.map(clean) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().filter((k) => !DROP.has(k)).map((k) => [k, clean(x[k])])) : x;
const relabel = (s) => { for (const id of ids) s = s.split(id).join(names.get(id)); return s; };
const canonRows = (rows) => rows.map((r) => relabel(JSON.stringify(clean(r)))).sort();

const out = {};
for (const t of ["outcome_findings", "peak_baselines", "projections", "recap_versions", "opp_suggestions", "report_mail", "packs", "learned"]) {
  const rows = t === "packs" || t === "learned" ? (await q(`select doc from public.${t} where deleted_at is null`)).map((r) => r.doc) : await q(`select * from public.${t}`);
  out[t] = canonRows(rows);
}
out.events = (await q(`select g.doc->>'date' d, (e.doc->>'n')::int n, e.doc->>'pitcherId' p, e.doc->>'pitchName' pitch, e.doc->>'quad' quad, e.doc->>'res' res,
  e.doc->>'contact' contact, e.doc->'locCell' cell, e.doc->>'choice' choice, e.doc->>'thrown' thrown, e.v14_source src
  from public.events e join public.games g on g.id = e.game_id where e.deleted_at is null and coalesce(e.doc->>'type','pitch') = 'pitch' order by 1, 2`)).map((r) => relabel(JSON.stringify(r)));
await db.end();
const hashes = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { rows: v.length, sha: crypto.createHash("sha256").update(v.join("\n")).digest("hex").slice(0, 16) }]));
fs.writeFileSync(path.join(HERE, "out", `${LABEL}.tables.json`), JSON.stringify({ hashes, tables: out }, null, 2) + "\n");
for (const [k, v] of Object.entries(hashes)) console.log(`${k.padEnd(18)} ${String(v.rows).padStart(5)} rows  ${v.sha}`);
