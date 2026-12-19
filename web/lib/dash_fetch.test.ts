// A1b: the dashboard's data never flows into the public link, the recaps, the PDFs, the exports or the emails. Every
// file the A0 report lists (v14/analytics/out/q7_surfaces.txt, 36 files) is followed through its imports inside the
// repo; none may reach a dashboard module. And buildRecap's output keeps exactly the keys it had before A1.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import ts from "typescript";
import { buildRecap } from "./report_data.ts";

const WEB = join(import.meta.dirname, ".."), ROOT = join(WEB, "..");
// a dashboard module by path or by specifier, with or without its extension ("@/lib/dash_now" is this app's usual form)
// A3c: and every Projected module (the projection, its tables, its input, its job and store, the bundle copy it reads, and
// the one route that runs the job), so the same follow-every-import check covers Projected (Drew's ruling 6)
// A4 (Drew's seventh set, ruling 10): and every A4 module (the shape cards, the perceived-shape read, the fit notes; the
// screens and actions live under _dash/ already), so the same check covers perceived shape and fit notes
// A4f (Drew's eighth set, ruling 3): and the read of the record's own shape tag (record_shape), dashboard code only
const DASH = /(^|[\\/])(dash_now|dash_fetch|dash_server|dash_history|projected|projected_[a-z_]+|shape_cards|fit_notes|record_shape|perceived|perceived_[a-z_]+)(\.[mc]?[jt]sx?)?$|(^|[\\/])_dash([\\/]|$)|[\\/]dashboard([\\/]|$)|(^|[\\/])engine_v14_bundle\.json$|[\\/]api[\\/]projections([\\/]|$)/i;   // i: Windows resolves "Dash_Now.ts" too

function surfaces(): string[] {
  const txt = readFileSync(join(ROOT, "v14/analytics/out/q7_surfaces.txt"), "utf8");
  return txt.split(/\r?\n/).filter((l) => /^(web|supabase|app)\//.test(l)).map((l) => l.split(/\s{2,}/)[0].trim());
}
// files Next renders around or instead of a page with no import: layouts, templates, loading/error/not-found states,
// slot defaults, and the metadata images and icons (review fix: only layout and template were scanned)
// (the metadata images take a one-digit suffix: opengraph-image1.tsx, as next/dist/lib/metadata/is-metadata-route.js allows)
const SPECIAL = /^(layout|template|loading|error|global-error|not-found|global-not-found|forbidden|unauthorized|default|(opengraph-image|twitter-image|icon|apple-icon)\d?|sitemap|robots|manifest)\.[mc]?[jt]sx?$/;
function walk(d: string): string[] {
  return readdirSync(d).flatMap((w) => { const f = join(d, w); return statSync(f).isDirectory() ? walk(f) : /\.[mc]?[jt]sx?$/.test(w) ? [f] : []; });
}
// every file the specifier could mean (review fix: a bundler may pick x.tsx where the test picked x.ts, so follow all)
function resolveAll(from: string, spec: string): string[] | null {
  const base = spec.startsWith("@/") ? join(WEB, spec.slice(2)) : spec.startsWith(".") ? resolve(dirname(from), spec) : null;
  if (!base) return null;   // a package
  const noJs = base.replace(/\.([mc]?jsx?)$/, "");   // "./x.js" written for "./x.ts"
  const exts = [".tsx", ".ts", ".jsx", ".js", ".mjs", ".cjs", ".mts", ".cts"];
  const cands = [base, ...exts.map((e) => base + e), ...exts.map((e) => noJs + e), ...exts.map((e) => join(base, "index" + e))];
  return [...new Set(cands.filter((c) => existsSync(c) && statSync(c).isFile()))];
}
function resolveImport(from: string, spec: string): string | null { const r = resolveAll(from, spec); return r && r.length ? r[0] : null; }
// every module a file names, from TypeScript's full parse (JSX-aware for .tsx/.jsx, so an apostrophe in JSX text or a
// quote in a regex literal can't hide an import): import / export from / import x = require / import() / require(),
// with a string or a plain template literal (review fix: preProcessFile's quick scanner missed both of those cases)
function specifiers(src: string, file = "x.ts"): string[] {
  const kind = /\.[jt]sx$/.test(file) ? ts.ScriptKind.TSX : /\.[mc]?js$/.test(file) ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, kind), out: string[] = [];
  // a module path the parser can't read (a variable, `./x/${key}`, require.context) can't be followed: it is recorded and
  // the test fails on it, closed rather than open (review fix: a template with a variable was silently skipped)
  const lit = (n: ts.Node | undefined) => { if (n && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n))) out.push(n.text); else dynamic.push(`${file}: ${n ? n.getText(sf) : "(no argument)"}`); };
  const visit = (n: ts.Node): void => {
    if (ts.isImportDeclaration(n)) lit(n.moduleSpecifier);
    else if (ts.isExportDeclaration(n)) { if (n.moduleSpecifier) lit(n.moduleSpecifier); }   // "export { x };" names no module (review fix)
    else if (ts.isImportEqualsDeclaration(n) && ts.isExternalModuleReference(n.moduleReference)) lit(n.moduleReference.expression);
    else if (ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(n.expression) && n.expression.text === "require"))) lit(n.arguments[0]);
    else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument)) lit(n.argument.literal);
    else if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === "context" && ts.isIdentifier(n.expression.expression) && n.expression.expression.text === "require") dynamic.push(`${file}: require.context`);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return [...new Set(out)];
}
// a second, dumb guard: no reached file's text may name a dashboard module at all
const NAMES = /\b(dash_now|dash_fetch|dash_server|dash_history|projected_tables|projected_input|projected_job|projected_store|engine_v14_bundle|shape_cards|fit_notes|record_shape|perceived_[a-z_]+)\b|[\\/]_dash[\\/"'`]|lib[\\/](projected|perceived)\b/i;
// Files whose text names a dashboard module (e.g. import(m) with m a variable, which no parser can follow); must stay empty.
// Limits, said plainly: a name split on purpose ("da" + "sh_now") and a fetch over HTTP are not import checks' business.
const named: string[] = [];
const dynamic: string[] = [];   // imports whose path isn't a plain string: must stay empty
const unresolved: string[] = [];
const parsed = new Map<string, { names: boolean; specs: string[] }>();   // A3c: each repo file parsed once per run
function reach(start: string): Set<string> {
  const seen = new Set<string>(), todo = [start];
  while (todo.length) {
    const f = todo.pop()!;
    if (seen.has(f)) continue;
    seen.add(f);
    if (!/\.([mc]?[jt]sx?)$/.test(f)) continue;
    let p = parsed.get(f);
    if (!p) { const src = readFileSync(f, "utf8"); p = { names: NAMES.test(src), specs: specifiers(src, f) }; if (!f.startsWith(tmpdir())) parsed.set(f, p); }
    if (p.names && !DASH.test(f) && !named.includes(f)) named.push(f);   // review fix: this used to be a marker nothing ever failed on
    for (const spec of p.specs) {
      // a dashboard module is caught even when it can't be resolved; any other in-repo path must resolve (no silent drop)
      if (DASH.test(spec)) { seen.add(spec); continue; }
      const r = resolveAll(f, spec);
      if (r && r.length) todo.push(...r);
      else if (spec.startsWith(".") || spec.startsWith("@/") || spec.startsWith("#")) unresolved.push(`${f}: ${spec}`);   // "#x" is a package.json subpath import: in the repo, never skipped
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
  // every intercepting-route folder under app/ ((.)x, (..)x, (..)(..)x, (...)x)
  const intercepting = (function find(d: string): string[] {
    return readdirSync(d).flatMap((w) => { const f = join(d, w); if (!statSync(f).isDirectory()) return []; return /^\(\.{1,3}\)/.test(w) ? [f] : find(f); });
  })(join(WEB, "app"));
  // what Next renders around a folder without an import: the special files and @slot folders of it and every folder above
  function around(dir: string): Set<string> {
    const out = new Set<string>();
    for (let d = dir; d.startsWith(join(WEB, "app")); d = dirname(d)) {
      for (const w of readdirSync(d)) {
        const full = join(d, w);
        if (SPECIAL.test(w)) for (const x of reach(full)) out.add(x);
        if (w.startsWith("@") && statSync(full).isDirectory()) for (const g of walk(full)) for (const x of reach(g)) out.add(x);
      }
    }
    return out;
  }
  for (const rel of files) {
    const f = join(ROOT, rel);
    assert.ok(existsSync(f), `${rel} exists`);
    const all = reach(f);
    // Next.js wraps a page in every layout/template above it without an import: scan those too (review fix)
    // and renders parallel-route slots (@name folders) beside it: every file in those is scanned as well
    if (rel.startsWith("web/app/")) for (const x of around(dirname(f))) all.add(x);
    // intercepting routes ((.)x, (..)x, (...)x, anywhere under app/) can show in place of a surface's page: scan them all
    // (with whatever wraps them: the special files and slots on their own path, review fix)
    if (rel.startsWith("web/app/")) for (const dir of intercepting) { for (const g of walk(dir)) for (const x of reach(g)) all.add(x); for (const x of around(dirname(dir))) all.add(x); }
    // and the files that run on every request, beside app/
    if (rel.startsWith("web/app/")) for (const w of readdirSync(WEB)) if (/^(proxy|middleware|instrumentation(-client)?)\.[mc]?[jt]sx?$/.test(w)) for (const x of reach(join(WEB, w))) all.add(x);
    followed += all.size;
    const bad = [...all].filter((x) => DASH.test(x));
    assert.deepEqual(bad, [], `${rel} reaches ${bad.join(", ")}`);
  }
  assert.ok(followed > 100, `followed ${followed} files`);
  assert.deepEqual(unresolved, [], "every in-repo import resolves");
  assert.deepEqual(named, [], "no reached file names a dashboard module");
  assert.deepEqual(dynamic, [], "every import in a reached file names its module plainly");
});

test("the import scanner sees the forms a regex misses", () => {
  const src = `import {\n  a, // the pitcher's rows\n  b } from "@/lib/dash_fetch.ts";\nimport "./side.css";\nconst m = await import(\`@/lib/dash_now.ts\`);\nexport * from "./x.js";\nconst r = require("../y");`;
  assert.deepEqual(specifiers(src).sort(), ["../y", "./side.css", "./x.js", "@/lib/dash_fetch.ts", "@/lib/dash_now.ts"]);
  // review cases that hid imports from TypeScript's quick scanner: an apostrophe in JSX text, a quote or backtick in a regex
  assert.deepEqual(specifiers(`import a from "./a";\nexport function X(){ return <p>He's out {lazy(() => import("@/lib/dash_now.ts"))}</p>; }`, "p.tsx").sort(), ["./a", "@/lib/dash_now.ts"]);
  assert.deepEqual(specifiers("const re = /`/;\nimport b from \"@/lib/dash_fetch.ts\";\nconst q = ``;"), ["@/lib/dash_fetch.ts"]);
  assert.deepEqual(specifiers(`const re = /"/; const m = import("@/lib/dash_now.ts");`), ["@/lib/dash_now.ts"]);
  assert.ok(NAMES.test(`const x = "@/lib/dash_now";`) && !NAMES.test(`import { dashes } from "./stats";`));
  // a path the parser can't read is recorded, so the main test fails on it
  const before = dynamic.length;
  assert.deepEqual(specifiers("const zz = 1;\nexport { zz };\nexport {};\nexport * from \"./y\";"), ["./y"]);   // local export lists name no module
  assert.equal(dynamic.length, before);
  specifiers("export const load = (key: string) => import(`./sections/${key}.tsx`);\nconst ctx = require.context(\"../lib\", true, /x/);", "d.ts");
  assert.equal(dynamic.length, before + 2);
  dynamic.splice(before);
});

test("the dashboard modules exist and are what the check looks for (so the check above can fail)", () => {
  for (const f of ["lib/dash_now.ts", "lib/dash_fetch.ts", "lib/dash_history.ts", "app/app/_dash/dashboard.tsx", "app/app/me/[team]/[pitcher]/dashboard/page.tsx", "app/app/t/[team]/roster/[pitcher]/dashboard/page.tsx"]) assert.ok(DASH.test(join(WEB, f)) && existsSync(join(WEB, f)), f);
  // every way of naming a dashboard module is caught, resolved or not (review fix: "@/lib/dash_now" slipped through)
  for (const spec of ["@/lib/dash_now", "@/lib/dash_fetch.ts", "@/lib/dash_history", "./dash_history.ts", "./dash_now.js", "../_dash/dashboard", "@/app/app/_dash/dashboard.tsx", "./dashboard/page"]) assert.ok(DASH.test(spec), spec);
  for (const spec of ["@/lib/stats", "./report_data.ts", "@/lib/dashes"]) assert.ok(!DASH.test(spec), spec);
  // a file whose text names a dashboard module without a followable import lands in `named` (so that guard can fail)
  const tmp = join(tmpdir(), `dash_probe_${process.pid}_${Date.now()}.ts`);   // outside the repo (review fix)
  writeFileSync(tmp, `const m = "@/lib/dash_now.ts";\nexport const load = () => import(m);\n`);
  const dynBefore = dynamic.length;
  try { const before = named.length; reach(tmp); assert.equal(named.length, before + 1); assert.equal(named.pop(), tmp); } finally { rmSync(tmp); dynamic.splice(dynBefore); }
  assert.ok(DASH.test("@/lib/Dash_Now.ts") && NAMES.test(`import "@/lib/Dash_Fetch"`));
  for (const w of ["loading.tsx", "not-found.tsx", "global-not-found.tsx", "error.tsx", "global-error.tsx", "opengraph-image.tsx", "opengraph-image1.tsx", "icon2.tsx", "apple-icon.tsx", "twitter-image3.ts", "default.tsx", "layout.js", "template.jsx"]) assert.ok(SPECIAL.test(w), w);
  assert.ok(!SPECIAL.test("page.tsx") && !SPECIAL.test("panels.tsx") && !SPECIAL.test("opengraph-image12.tsx"));
  // a file that does import the dashboard is caught
  assert.ok([...reach(join(WEB, "lib/dash_fetch.ts"))].some((x) => DASH.test(x) && x.endsWith("dash_now.ts")));
});

test("buildRecap's output has exactly the keys it had before A1", () => {
  const r = buildRecap([], [], { id: "x", name: "X" }, { name: "Season so far", final: false }, "public", "hs");
  assert.deepEqual(Object.keys(r), ["meta", "line", "pitchMix", "heat", "trends", "outings", "comparison", "completeness", "pitchByPitch"]);
});

// ---------------------------------------------------------------------------------------------------------------- A3c
// The projection job (Drew's ruling 6 and fifth set, ruling 4). The two approved trigger files call the job's route over
// HTTP; neither, nor anything either reaches, imports a Projected module. The only file under app/ that reaches the job's
// store is the job's own route. And the import paths between the trigger files and A0's fenced files, in either direction
// and through any third file, are exactly the ones that exist today (listed below): a new one, such as a fenced file
// reaching a trigger file through a helper, fails.
const TRIGGERS = ["app/api/reports/run/route.ts", "app/app/_uploads/actions.ts"];
const COMPUTE = /[\\/](projected|projected_tables|projected_input|projected_job|projected_store)\.ts$/;
// value imports only (an `import type` or `export type` carries no code), followed through every in-repo file
function valueSpecs(src: string, file: string): string[] {
  const kind = /\.[jt]sx$/.test(file) ? ts.ScriptKind.TSX : /\.[mc]?js$/.test(file) ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, kind), out: string[] = [];
  const allTypes = (n: ts.ImportDeclaration) => !!n.importClause && (n.importClause.isTypeOnly ||
    (!n.importClause.name && !!n.importClause.namedBindings && ts.isNamedImports(n.importClause.namedBindings) && n.importClause.namedBindings.elements.length > 0 && n.importClause.namedBindings.elements.every((e) => e.isTypeOnly)));
  const visit = (n: ts.Node): void => {
    if (ts.isImportDeclaration(n)) { if (!allTypes(n) && ts.isStringLiteral(n.moduleSpecifier)) out.push(n.moduleSpecifier.text); }
    else if (ts.isExportDeclaration(n)) { if (!n.isTypeOnly && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) out.push(n.moduleSpecifier.text); }
    else if (ts.isImportEqualsDeclaration(n) && !n.isTypeOnly && ts.isExternalModuleReference(n.moduleReference) && ts.isStringLiteral(n.moduleReference.expression)) out.push(n.moduleReference.expression.text);
    else if (ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(n.expression) && n.expression.text === "require")) && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) out.push(n.arguments[0].text);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}
const vunresolved: string[] = [];
const vparsed = new Map<string, string[]>();
function valueReach(start: string): Set<string> {
  const seen = new Set<string>(), todo = [start];
  while (todo.length) {
    const f = todo.pop()!;
    if (seen.has(f)) continue;
    seen.add(f);
    if (!/\.([mc]?[jt]sx?)$/.test(f)) continue;
    let specs = vparsed.get(f);
    if (!specs) { specs = valueSpecs(readFileSync(f, "utf8"), f); if (!f.startsWith(tmpdir())) vparsed.set(f, specs); }
    for (const spec of specs) {
      const r = resolveAll(f, spec);
      if (r && r.length) todo.push(...r);
      else if (spec.startsWith(".") || spec.startsWith("@/") || spec.startsWith("#")) vunresolved.push(`${f}: ${spec}`);   // never dropped silently
    }
  }
  return seen;
}
const JOB_ROUTE = "app/api/projections/run/route.ts";
const rel = (f: string) => f.slice(ROOT.length + 1).replace(/\\/g, "/");
function connections(): string[] {
  const fenced = [...new Set(surfaces())], out: string[] = [];
  for (const t of TRIGGERS) {
    const tf = join(WEB, t), fromT = reach(tf);
    for (const r of fenced) {
      const f = join(ROOT, r);
      if (fromT.has(f)) out.push(`web/${t} -> ${r}`);
      if (reach(f).has(tf)) out.push(`${r} -> web/${t}`);
    }
  }
  return out.sort();
}
// as of A3c (Dec 18): the reports route builds reports with report_jobs.ts, which reaches the report modules; the
// player's uploads page reaches the upload actions through _uploads/panels.tsx. Neither path carries a Projected module.
const KNOWN_CONNECTIONS: string[] = JSON.parse(readFileSync(join(import.meta.dirname, "projected_fence_known.json"), "utf8"));

test("A3c: the trigger files call the job over HTTP and reach no Projected module; only the job's route reaches its store", () => {
  for (const t of TRIGGERS) {
    const f = join(WEB, t);
    assert.ok(readFileSync(f, "utf8").includes("/api/projections/run"), `${t} calls the job's route`);
    const bad = [...reach(f)].filter((x) => DASH.test(x));
    assert.deepEqual(bad, [], `${t} reaches ${bad.join(", ")}`);
  }
  // every file under app/, followed through Projected modules too (review 1: reach() stops at the first one), by value
  // imports only: nothing but the job's route may reach the computation (the projection, its tables, its input, the job,
  // the store). A page may reach projected_view.ts, which only reads the cache.
  // (and the files that run on every request beside app/: proxy, middleware, instrumentation; review 2)
  const everyRequest = readdirSync(WEB).filter((w) => /^(proxy|middleware|instrumentation(-client)?)\.[mc]?[jt]sx?$/.test(w)).map((w) => join(WEB, w));
  assert.ok(everyRequest.some((f) => f.endsWith("proxy.ts")), "proxy.ts is walked");
  const computing = [...walk(join(WEB, "app")), ...everyRequest].filter((f) => [...valueReach(f)].some((x) => COMPUTE.test(x))).map(rel);
  assert.deepEqual(computing, ["web/" + JOB_ROUTE], "only the job's route reaches the computation");
  assert.deepEqual(vunresolved, [], "every in-repo value import resolves");
  assert.deepEqual(unresolved, [], "every in-repo import resolves");
  assert.deepEqual(dynamic, [], "every import names its module plainly");
});

test("A3c: the import paths between the trigger files and the fenced files, through any third file, are the known ones", () => {
  assert.deepEqual(connections(), KNOWN_CONNECTIONS);
});

test("A3c: a planted Projected import is caught directly and through a third file (probes outside the repo)", () => {
  const dir = join(tmpdir(), `proj_probe_${process.pid}_${Date.now()}`);
  mkdirSync(dir);
  try {
    writeFileSync(join(dir, "direct.ts"), `import { project } from "@/lib/projected";\nexport const x = project;\n`);
    writeFileSync(join(dir, "third.ts"), `export * from "@/lib/projected_store";\n`);
    writeFileSync(join(dir, "via_third.ts"), `import "./third";\n`);
    writeFileSync(join(dir, "via_route.ts"), `export { POST } from "@/app/api/projections/run/route";\n`);
    for (const w of ["direct.ts", "via_third.ts", "via_route.ts"]) assert.ok([...reach(join(dir, w))].some((x) => DASH.test(x)), w);
    // review 1: a page reaching the computation through another Projected module is caught by the value walk
    writeFileSync(join(dir, "page_via_helper.tsx"), `import { stepFor } from "./helper";\nexport default function P() { return String(stepFor); }\n`);
    writeFileSync(join(dir, "helper.ts"), `export { readCache } from "@/lib/projected_view";\nexport { stepFor } from "@/lib/projected_job";\n`);
    assert.ok([...valueReach(join(dir, "page_via_helper.tsx"))].some((x) => COMPUTE.test(x)), "page -> helper -> job");
    writeFileSync(join(dir, "page_types.tsx"), `import type { Projection } from "@/lib/projected";\nimport { readCache } from "@/lib/projected_view";\nexport const x = readCache;\nexport type Y = Projection;\n`);
    assert.ok(![...valueReach(join(dir, "page_types.tsx"))].some((x) => COMPUTE.test(x)), "a type import and the cache reader carry no computation");
    // and the trigger files themselves are no probe: they reach nothing of Projected (above)
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
