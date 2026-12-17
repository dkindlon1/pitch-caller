// A1b: the dashboard's data never flows into the public link, the recaps, the PDFs, the exports or the emails. Every
// file the A0 report lists (v14/analytics/out/q7_surfaces.txt, 36 files) is followed through its imports inside the
// repo; none may reach a dashboard module. And buildRecap's output keeps exactly the keys it had before A1.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import ts from "typescript";
import { buildRecap } from "./report_data.ts";

const WEB = join(import.meta.dirname, ".."), ROOT = join(WEB, "..");
const DASH = /(^|[\\/])(dash_now|dash_fetch|dash_server)\.ts$|[\\/]_dash[\\/]|[\\/]dashboard[\\/]/;

function surfaces(): string[] {
  const txt = readFileSync(join(ROOT, "v14/analytics/out/q7_surfaces.txt"), "utf8");
  return txt.split(/\r?\n/).filter((l) => /^(web|supabase|app)\//.test(l)).map((l) => l.split(/\s{2,}/)[0].trim());
}
function resolveImport(from: string, spec: string): string | null {
  const base = spec.startsWith("@/") ? join(WEB, spec.slice(2)) : spec.startsWith(".") ? resolve(dirname(from), spec) : null;
  if (!base) return null;   // a package
  const noJs = base.replace(/\.(m?js)$/, "");   // "./x.js" written for "./x.ts"
  for (const c of [base, base + ".ts", base + ".tsx", base + ".js", base + ".mjs", noJs + ".ts", noJs + ".tsx", join(base, "index.ts"), join(base, "index.tsx")]) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
}
// every module a file names: TypeScript's own scanner (import / export from / side-effect import / import() / require),
// plus import(`...`) with a plain template string (review fix: a regex missed multi-line imports with an apostrophe)
function specifiers(src: string): string[] {
  const out = ts.preProcessFile(src, true, true).importedFiles.map((x) => x.fileName);
  for (const m of src.matchAll(/(?:import|require)\(\s*`([^`$]+)`\s*\)/g)) out.push(m[1]);
  return [...new Set(out)];
}
const unresolved: string[] = [];
function reach(start: string): Set<string> {
  const seen = new Set<string>(), todo = [start];
  while (todo.length) {
    const f = todo.pop()!;
    if (seen.has(f)) continue;
    seen.add(f);
    if (!/\.(tsx?|m?js)$/.test(f)) continue;
    const src = readFileSync(f, "utf8");
    for (const spec of specifiers(src)) {
      // a dashboard module is caught even when it can't be resolved; any other in-repo path must resolve (no silent drop)
      if (DASH.test(spec) || /(^|\/)(dash_now|dash_fetch|dash_server)(\.[mc]?[jt]sx?)?$/.test(spec)) { seen.add(spec); continue; }
      const r = resolveImport(f, spec);
      if (r) todo.push(r);
      else if (spec.startsWith(".") || spec.startsWith("@/")) unresolved.push(`${f}: ${spec}`);
    }
  }
  return seen;
}

test("the 36 places (35 files) Projected and the dashboard must never reach import no dashboard module, directly or through others", () => {
  const entries = surfaces(), files = [...new Set(entries)];
  // A0's "36 files" are 36 entries: the reports migration is listed twice (the public recap and the frozen keys)
  assert.equal(entries.length, 36, "q7_surfaces.txt has 36 entries");
  assert.equal(files.length, 35, "of 35 different files");
  let followed = 0;
  for (const rel of files) {
    const f = join(ROOT, rel);
    assert.ok(existsSync(f), `${rel} exists`);
    const all = reach(f);
    followed += all.size;
    const bad = [...all].filter((x) => DASH.test(x));
    assert.deepEqual(bad, [], `${rel} reaches ${bad.join(", ")}`);
  }
  assert.ok(followed > 100, `followed ${followed} files`);
  assert.deepEqual(unresolved, [], "every in-repo import resolves");
});

test("the import scanner sees the forms a regex misses", () => {
  const src = `import {\n  a, // the pitcher's rows\n  b } from "@/lib/dash_fetch.ts";\nimport "./side.css";\nconst m = await import(\`@/lib/dash_now.ts\`);\nexport * from "./x.js";\nconst r = require("../y");`;
  assert.deepEqual(specifiers(src).sort(), ["../y", "./side.css", "./x.js", "@/lib/dash_fetch.ts", "@/lib/dash_now.ts"]);
});

test("the dashboard modules exist and are what the check looks for (so the check above can fail)", () => {
  for (const f of ["lib/dash_now.ts", "lib/dash_fetch.ts", "app/app/_dash/dashboard.tsx"]) assert.ok(DASH.test(join(WEB, f)) && existsSync(join(WEB, f)), f);
  // a file that does import the dashboard is caught
  assert.ok([...reach(join(WEB, "lib/dash_fetch.ts"))].some((x) => DASH.test(x) && x.endsWith("dash_now.ts")));
});

test("buildRecap's output has exactly the keys it had before A1", () => {
  const r = buildRecap([], [], { id: "x", name: "X" }, { name: "Season so far", final: false }, "public", "hs");
  assert.deepEqual(Object.keys(r), ["meta", "line", "pitchMix", "heat", "trends", "outings", "comparison", "completeness", "pitchByPitch"]);
});
