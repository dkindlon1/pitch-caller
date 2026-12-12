/*
 * What `supabase db push --dry-run` would decide, from the repo's migration files and a project's history (the version
 * list, e.g. from `select version from supabase_migrations.schema_migrations order by 1`, one per line on stdin):
 * files not applied yet (db push would apply them), files older than the last applied version that are missing (db push
 * would stop and ask for --include-all), and history entries no file matches (db push would stop and ask for a repair).
 * Run from the repo root: node scripts/dev_project/pending.js < versions.txt
 */
const fs = require("fs"), path = require("path");
const files = fs.readdirSync(path.join(__dirname, "../../supabase/migrations")).filter((f) => /^\d{14}_.+\.sql$/.test(f)).sort();
const local = new Map(files.map((f) => [f.slice(0, 14), f]));
const remote = fs.readFileSync(0, "utf8").split(/\s+/).filter((v) => /^\d{14}$/.test(v)).sort();
const last = remote[remote.length - 1] || "";
const unknown = remote.filter((v) => !local.has(v));
const todo = [...local.keys()].filter((v) => !remote.includes(v));
const older = todo.filter((v) => v < last);
console.log(`repo files ${local.size}, project history ${remote.length}`);
for (const v of unknown) console.log(`  history entry with no file (db push stops: repair needed): ${v}`);
for (const v of older) console.log(`  file older than the last applied, not applied (db push stops: --include-all): ${local.get(v)}`);
for (const v of todo.filter((v) => v >= last)) console.log(`  would apply: ${local.get(v)}`);
console.log(unknown.length || todo.length ? `NOT UP TO DATE: ${unknown.length} unknown, ${todo.length} to apply` : "Remote database is up to date: nothing to apply, nothing unknown");
process.exit(unknown.length || todo.length ? 1 : 0);
