// Demo world S1 spike U8 (read only; LOCAL only): after `spike_games.js --label s1e --days-ago 40 --people --jobs pergame`
// on a fresh database, read every date the app wrote and say whether it carries the iPad's faked date or the real "now".
//   node v14/seed/spikes/s1e_dates.mjs
// Every timestamp / date column of every table in public and private, auth.users, and the timestamp-like keys inside
// the synced documents (doc.createdAt, doc.updatedAt, doc.endedAt, doc.t ...). The database holds only the spike's rows.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { Client } = require("pg");
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..", "..");
const run = JSON.parse(fs.readFileSync(path.join(HERE, "out", "s1e.json"), "utf8"));
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^postgres(ql)?:\/\/[^@]*@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) { console.error("refusing: the database is not local"); process.exit(2); }
const db = new Client({ connectionString: S.DB_URL }); await db.connect();

const gameDate = run.games[0].date;                       // the faked day (the iPad's clock was set to this day)
const fakeLo = Date.parse(gameDate + "T00:00:00Z") - 2 * 86400e3, fakeHi = Date.parse(gameDate + "T23:59:59Z") + 2 * 86400e3;
const nowLo = Date.parse(run.runStart) - 60e3, nowHi = Date.now() + 60e3;
const kind = (ms) => ms == null || !Number.isFinite(ms) ? "empty" : ms >= fakeLo && ms <= fakeHi ? "FAKED (game day)" : ms >= nowLo && ms <= nowHi ? "REAL now" : "other";
const toMs = (v) => v == null ? null : typeof v === "string" && /^\d{10,13}$/.test(v) ? toMs(Number(v)) : v instanceof Date ? v.getTime() : typeof v === "number" ? (v > 1e12 ? v : v > 1e9 ? v * 1000 : null) : /^\d{4}-\d{2}-\d{2}/.test(String(v)) ? Date.parse(String(v).length === 10 ? v + "T12:00:00Z" : v) : null;

const cols = (await db.query(`select table_schema s, table_name t, column_name c, data_type d from information_schema.columns
  where ((table_schema in ('public','private')) or (table_schema = 'auth' and table_name in ('users','identities','sessions','refresh_tokens')))
    and (data_type in ('timestamp with time zone','timestamp without time zone','date') or (data_type = 'bigint' and column_name like '%\_at'))
    and table_name in (select table_name from information_schema.tables where table_type = 'BASE TABLE' and table_schema = columns.table_schema)
  order by 1, 2, 3`)).rows;
const out = [];
for (const { s, t, c, d } of cols) {
  const rows = (await db.query(`select "${c}" v from "${s}"."${t}"`)).rows;
  if (!rows.length) continue;
  const tally = {};
  for (const r of rows) { const k = kind(toMs(r.v)); tally[k] = (tally[k] || 0) + 1; }
  out.push({ col: `${s}.${t}.${c}`, type: d, rows: rows.length, ...tally });
}
// the synced documents: timestamp-like keys at the top level of doc
const docTables = (await db.query(`select table_name t from information_schema.columns where table_schema = 'public' and column_name = 'doc' order by 1`)).rows.map((r) => r.t);
for (const t of docTables) {
  const rows = (await db.query(`select doc from public."${t}"`)).rows;
  if (!rows.length) continue;
  const keys = {};
  for (const { doc } of rows) for (const [k, v] of Object.entries(doc || {})) {
    if (!/(At|^t|^ts|^date|Date|^time)$/i.test(k)) continue;
    const ms = toMs(v); if (ms === null) continue;
    const e = (keys[k] = keys[k] || { rows: 0 }); e.rows++; const kk = kind(ms); e[kk] = (e[kk] || 0) + 1;
  }
  for (const [k, e] of Object.entries(keys)) out.push({ col: `public.${t}.doc.${k}`, type: "json", ...e });
}
await db.end();
const fmt = (o) => ["FAKED (game day)", "REAL now", "other", "empty"].map((k) => o[k] ? `${k} ${o[k]}` : null).filter(Boolean).join(", ");
console.log(`faked game day ${gameDate} (window ${new Date(fakeLo).toISOString().slice(0, 10)} to ${new Date(fakeHi).toISOString().slice(0, 10)}); real run started ${run.runStart}`);
for (const o of out) console.log(`${o.col.padEnd(52)} ${String(o.rows).padStart(5)} rows: ${fmt(o)}`);
fs.writeFileSync(path.join(HERE, "out", "s1e_dates.json"), JSON.stringify({ gameDate, runStart: run.runStart, columns: out }, null, 2) + "\n");
