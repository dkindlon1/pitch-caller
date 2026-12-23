// Every file of public/ must be in the bundle Firebase serves (.next/standalone/public), with the same content. Google's
// build tool 14.0.21 skips its own copy of public/ when Next has already put a few of the files there, and the game app
// was a 404 on staging because of it (Dec 23, 2026). The Dockerfile here runs this after the build; CI runs that.
// Usage: node check_public.mjs <the web folder, built>
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const web = process.argv[2] || ".";
const from = join(web, "public"), to = join(web, ".next/standalone/public");
const files = readdirSync(from, { recursive: true, withFileTypes: true }).filter((e) => !e.isDirectory()).map((e) => relative(from, join(e.parentPath, e.name))).sort();
// written by scripts/game-shell.mjs during the build: without them here, the check would pass on a build that never made them
for (const f of ["app/game/index.html", "app/game/sw.js"]) if (!existsSync(join(from, f))) { console.log(`  FAIL public/${f} was never made`); process.exit(1); }
const missing = files.filter((f) => !existsSync(join(to, f)));
const differ = files.filter((f) => !missing.includes(f) && (statSync(join(from, f)).size !== statSync(join(to, f)).size || !readFileSync(join(from, f)).equals(readFileSync(join(to, f)))));
for (const [what, list] of [["missing", missing], ["different", differ]]) {
  for (const f of list.slice(0, 20)) console.log(`  FAIL ${what}: public/${f}`);
  if (list.length > 20) console.log(`  FAIL ${what}: and ${list.length - 20} more`);
}
const bad = missing.length + differ.length;
console.log(`${bad ? "  FAIL" : "  ok  "} ${files.length - bad} of ${files.length} files of public/ are in .next/standalone/public`);
process.exit(bad ? 1 : 0);
