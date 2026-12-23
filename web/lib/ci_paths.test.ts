import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";

// The long engine suites skip a push that can't change their result (.github/workflows/engine.yml). GitHub reads the list
// top to bottom and the last pattern that matches a file decides.
const ROOT = resolve(import.meta.dirname, "../.."), wf = (f: string) => parse(readFileSync(resolve(ROOT, ".github/workflows", f), "utf8"));
const engine = wf("engine.yml"), ci = wf("ci.yml"), list = engine.on.push.paths as string[];
const re = (g: string) => new RegExp(`^${g.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\/|\*\*|\*/g, (m) => (m === "**/" ? "(.*/)?" : m === "**" ? ".*" : "[^/]*"))}$`);
const runs = (f: string) => list.reduce((on, p) => (p[0] === "!" ? (re(p.slice(1)).test(f) ? false : on) : re(p).test(f) ? true : on), false);

test("a file the engine suites read starts them", () => {
  for (const f of ["engine.py", "tests_v11.py", "requirements-dev.txt", "package-lock.json", "app/engine_v14.js", "app/dist/pitch-caller.html", "golden/fast.py", "v14/gates.py", "data_tables/v12/zone.json",
    "watch/bangle/test.js", "web/lib/engine.js", "web/lib/engine_data.json", "web/lib/engine_v14_bundle.json", "web/lib/peak.js", "web/lib/demo.ts", "web/lib/demo.test.ts",
    "supabase/migrations/20261115000000_v11_kinds.sql", "supabase/gen_v11_kinds_sql.py", "scripts/test-app.sh", "scripts/run-check.sh", ".github/workflows/engine.yml"]) assert.ok(runs(f), f);
});
test("the website, the docs and the database's own tests don't", () => {
  for (const f of ["web/app/page.tsx", "web/lib/site.ts", "web/tests/shell_e2e.js", "web/package.json", "web/apphosting.yaml", "docs/RUNBOOK_firebase_2026.md", "README.md", "supabase/migrations/20261223040000_mail_claims.sql", "scripts/test-sql.sh", ".github/workflows/ci.yml"]) assert.ok(!runs(f), f);
});
test("main always runs them, once; the web, database and security suites run on every push", () => {
  assert.equal(ci.jobs.engine.uses, "./.github/workflows/engine.yml"); assert.equal(ci.jobs.engine.if, "github.ref == 'refs/heads/main'");
  assert.deepEqual(engine.on.push["branches-ignore"], ["main"]); assert.ok("workflow_dispatch" in engine.on);
  assert.deepEqual(Object.keys(ci.on), ["push"]); assert.equal(ci.on.push, null);
  for (const j of ["sql", "web", "web-shell"]) assert.equal(ci.jobs[j].if, undefined, j);
});
test("the scripts the workflows run are marked executable in git (Windows doesn't do it, and GitHub's machines refuse them)", () => {
  const run = ["ci.yml", "engine.yml", "promote.yml"].flatMap((f) => [...readFileSync(resolve(ROOT, ".github/workflows", f), "utf8").matchAll(/\bscripts\/[\w./-]+\.sh\b/g)].map((m) => m[0])).filter((f, i, a) => a.indexOf(f) === i);
  assert.ok(run.includes("scripts/release/promote.sh"));
  for (const l of execFileSync("git", ["ls-files", "-s", ...run], { cwd: ROOT, encoding: "utf8" }).trim().split("\n")) assert.match(l, /^100755 /, l);
});
