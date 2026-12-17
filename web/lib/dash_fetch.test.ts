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
// a dashboard module by path or by specifier, with or without its extension ("@/lib/dash_now" is this app's usual form)
const DASH = /(^|[\\/])(dash_now|dash_fetch|dash_server)(\.[mc]?[jt]sx?)?$|(^|[\\/])_dash([\\/]|$)|[\\/]dashboard([\\/]|$)/;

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
// every module a file names, from TypeScript's full parse (JSX-aware for .tsx/.jsx, so an apostrophe in JSX text or a
// quote in a regex literal can't hide an import): import / export from / import x = require / import() / require(),
// with a string or a plain template literal (review fix: preProcessFile's quick scanner missed both of those cases)
function specifiers(src: string, file = "x.ts"): string[] {
  const kind = /\.[jt]sx$/.test(file) ? ts.ScriptKind.TSX : /\.[mc]?js$/.test(file) ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, kind), out: string[] = [];
  const lit = (n: ts.Node | undefined) => { if (n && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n))) out.push(n.text); };
  const visit = (n: ts.Node): void => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) lit(n.moduleSpecifier);
    else if (ts.isImportEqualsDeclaration(n) && ts.isExternalModuleReference(n.moduleReference)) lit(n.moduleReference.expression);
    else if (ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(n.expression) && n.expression.text === "require"))) lit(n.arguments[0]);
    else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument)) lit(n.argument.literal);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return [...new Set(out)];
}
// a second, dumb guard: no reached file's text may name a dashboard module at all
const NAMES = /\b(dash_now|dash_fetch|dash_server)\b|[\\/]_dash[\\/"'`]/;
const unresolved: string[] = [];
function reach(start: string): Set<string> {
  const seen = new Set<string>(), todo = [start];
  while (todo.length) {
    const f = todo.pop()!;
    if (seen.has(f)) continue;
    seen.add(f);
    if (!/\.([mc]?[jt]sx?)$/.test(f)) continue;
    const src = readFileSync(f, "utf8");
    if (NAMES.test(src) && !DASH.test(f)) seen.add(`${f} (names a dashboard module)`);
    for (const spec of specifiers(src, f)) {
      // a dashboard module is caught even when it can't be resolved; any other in-repo path must resolve (no silent drop)
      if (DASH.test(spec)) { seen.add(spec); continue; }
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
    // Next.js wraps a page in every layout/template above it without an import: scan those too (review fix)
    if (rel.startsWith("web/app/")) for (let d = dirname(f); d.startsWith(join(WEB, "app")); d = dirname(d))
      for (const w of ["layout.tsx", "template.tsx", "layout.ts"]) if (existsSync(join(d, w))) for (const x of reach(join(d, w))) all.add(x);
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
  // review cases that hid imports from TypeScript's quick scanner: an apostrophe in JSX text, a quote or backtick in a regex
  assert.deepEqual(specifiers(`import a from "./a";\nexport function X(){ return <p>He's out {lazy(() => import("@/lib/dash_now.ts"))}</p>; }`, "p.tsx").sort(), ["./a", "@/lib/dash_now.ts"]);
  assert.deepEqual(specifiers("const re = /`/;\nimport b from \"@/lib/dash_fetch.ts\";\nconst q = ``;"), ["@/lib/dash_fetch.ts"]);
  assert.deepEqual(specifiers(`const re = /"/; const m = import("@/lib/dash_now.ts");`), ["@/lib/dash_now.ts"]);
  assert.ok(NAMES.test(`const x = "@/lib/dash_now";`) && !NAMES.test(`import { dashes } from "./stats";`));
});

test("the dashboard modules exist and are what the check looks for (so the check above can fail)", () => {
  for (const f of ["lib/dash_now.ts", "lib/dash_fetch.ts", "app/app/_dash/dashboard.tsx", "app/app/me/[team]/[pitcher]/dashboard/page.tsx", "app/app/t/[team]/roster/[pitcher]/dashboard/page.tsx"]) assert.ok(DASH.test(join(WEB, f)) && existsSync(join(WEB, f)), f);
  // every way of naming a dashboard module is caught, resolved or not (review fix: "@/lib/dash_now" slipped through)
  for (const spec of ["@/lib/dash_now", "@/lib/dash_fetch.ts", "./dash_now.js", "../_dash/dashboard", "@/app/app/_dash/dashboard.tsx", "./dashboard/page"]) assert.ok(DASH.test(spec), spec);
  for (const spec of ["@/lib/stats", "./report_data.ts", "@/lib/dashes"]) assert.ok(!DASH.test(spec), spec);
  // a file that does import the dashboard is caught
  assert.ok([...reach(join(WEB, "lib/dash_fetch.ts"))].some((x) => DASH.test(x) && x.endsWith("dash_now.ts")));
});

test("buildRecap's output has exactly the keys it had before A1", () => {
  const r = buildRecap([], [], { id: "x", name: "X" }, { name: "Season so far", final: false }, "public", "hs");
  assert.deepEqual(Object.keys(r), ["meta", "line", "pitchMix", "heat", "trends", "outings", "comparison", "completeness", "pitchByPitch"]);
});
