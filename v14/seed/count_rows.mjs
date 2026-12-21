// Demo world, S1b (D1): per-table row counts of the LOCAL Supabase database, read only.
//   node v14/seed/count_rows.mjs [--json out.json] [--nonzero]
// Every base table in the public and private schemas, plus auth.users (sign-in accounts). Refuses anything not on
// 127.0.0.1 or localhost. Prints no key, password or connection string.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { Client } = require("pg");
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : null;
const nonzero = args.includes("--nonzero");

const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^postgres(ql)?:\/\/[^@]*@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) { console.error("refusing: the database is not local"); process.exit(2); }
const db = new Client({ connectionString: S.DB_URL });
await db.connect();
const tables = (await db.query(`select table_schema s, table_name t from information_schema.tables
  where table_schema in ('public','private') and table_type = 'BASE TABLE' order by 1, 2`)).rows;
const counts = {};
for (const { s, t } of tables) counts[`${s}.${t}`] = Number((await db.query(`select count(*) n from "${s}"."${t}"`)).rows[0].n);
counts["auth.users"] = Number((await db.query("select count(*) n from auth.users")).rows[0].n);
await db.end();
let total = 0;
for (const [k, n] of Object.entries(counts)) { total += n; if (!nonzero || n) console.log(`${String(n).padStart(7)}  ${k}`); }
console.log(`${String(total).padStart(7)}  (all ${Object.keys(counts).length} tables)`);
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(counts, null, 2) + "\n");
