import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parse } from "yaml";

// Firebase readiness: the settings Firebase App Hosting reads (web/apphosting*.yaml) and the build settings it needs.
const WEB = resolve(import.meta.dirname, "..");
type Env = { variable: string; value?: string; secret?: string; availability?: string[] };
type File = { runConfig?: Record<string, unknown>; env?: Env[] };
const load = (f: string) => parse(readFileSync(join(WEB, f), "utf8")) as File;
const base = load("apphosting.yaml"), staging = load("apphosting.staging.yaml");
const merged = [...(base.env || []).filter((e) => !(staging.env || []).some((x) => x.variable === e.variable)), ...(staging.env || [])];

// read by the code, and set by nobody on Firebase: the host sets them, or they're for tests, or for Vercel
const NOT_OURS = new Set(["NODE_ENV", "K_SERVICE", "VERCEL", "STRIPE_FAKE_API", "RESEND_FAKE_API", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]);
const read = () => {
  const names = new Set<string>();
  const walk = (d: string) => { for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(tsx?|mjs|js)$/.test(e.name) && !/\.test\.ts$/.test(e.name)) for (const m of readFileSync(p, "utf8").matchAll(/\b(?:process\.)?env\.([A-Z][A-Z0-9_]+)\b/g)) names.add(m[1]);
  } };
  for (const d of ["app", "lib"]) walk(join(WEB, d));
  for (const f of ["proxy.ts", "next.config.ts"]) for (const m of readFileSync(join(WEB, f), "utf8").matchAll(/process\.env\.([A-Z][A-Z0-9_]+)/g)) names.add(m[1]);
  return [...names].filter((n) => !NOT_OURS.has(n)).sort();
};

test("every setting the site reads is in apphosting.yaml, and nothing it doesn't read", () => {
  assert.deepEqual((base.env || []).map((e) => e.variable).sort(), read());
  assert.deepEqual(merged.map((e) => e.variable).sort(), read());
});
test("no key, address or email in either file: those are names of secrets", () => {
  for (const f of ["apphosting.yaml", "apphosting.staging.yaml"]) assert.doesNotMatch(readFileSync(join(WEB, f), "utf8"), /@|sk_|whsec_|sb_|re_[A-Za-z0-9]{6}|supabase\.co|https:\/\/(?!firebase\.google\.com)/);
  const plain = merged.filter((e) => e.value !== undefined).map((e) => e.variable).sort();
  assert.deepEqual(plain, ["RETENTION_DELETE", "SEARCH_INDEXING", "TRUSTED_PROXIES"]);
  for (const e of merged) assert.ok((e.value === undefined) !== (e.secret === undefined), e.variable);
});
test("the visitor's address is where staging showed it to be: two of Google's own after it", () => {
  assert.equal(base.env?.find((e) => e.variable === "TRUSTED_PROXIES")?.value, "2");
});
test("SITE_URL and SEARCH_INDEXING are there for the build and at run time; the keys only at run time", () => {
  for (const e of merged) assert.deepEqual(e.availability, ["SITE_URL", "SEARCH_INDEXING"].includes(e.variable) ? ["BUILD", "RUNTIME"] : ["RUNTIME"], e.variable);
});
test("the server's size: what the projections job needs, always awake while it's up, and a low ceiling", () => {
  assert.deepEqual({ ...base.runConfig, maxInstances: 0 }, { cpu: 2, memoryMiB: 1024, cpuAlwaysAllocated: true, minInstances: 0, maxInstances: 0, concurrency: 80 });
  for (const f of [base, staging]) assert.ok(Number(f.runConfig?.maxInstances) >= 1 && Number(f.runConfig?.maxInstances) <= 5);
});

const config = async (site?: string) => {
  const was = process.env.SITE_URL; if (site === undefined) delete process.env.SITE_URL; else process.env.SITE_URL = site;
  try { return (await import(`../next.config.ts?${encodeURIComponent(site || "none")}`)).default as { outputFileTracingRoot?: string; turbopack?: { root?: string }; experimental: { serverActions: { allowedOrigins?: string[] } } }; }
  finally { if (was === undefined) delete process.env.SITE_URL; else process.env.SITE_URL = was; }
};
test("the build's root is the web folder (Firebase's build tool looks for .next/standalone/.next)", async () => {
  const c = await config();
  assert.equal(resolve(c.outputFileTracingRoot || "/none"), WEB); assert.equal(resolve(c.turbopack?.root || "/none"), WEB);
});
test("Server Actions accept SITE_URL's own address as well as the request's, and never everyone's", async () => {
  assert.deepEqual((await config("https://pitchiq.example/")).experimental.serverActions.allowedOrigins, ["pitchiq.example"]);
  assert.deepEqual((await config("http://localhost:3299")).experimental.serverActions.allowedOrigins, ["localhost:3299"]);
  assert.deepEqual((await config()).experimental.serverActions.allowedOrigins, []);
  await assert.rejects(config("https://*.example"), /SITE_URL/);
  await assert.rejects(config("pitchiq.example"), /SITE_URL/);
});

// go-live: what every answer carries, and search engines kept out unless one setting says otherwise
const everywhere = async (indexing?: string) => {
  const was = process.env.SEARCH_INDEXING; if (indexing === undefined) delete process.env.SEARCH_INDEXING; else process.env.SEARCH_INDEXING = indexing;
  try {
    const c = (await import(`../next.config.ts?indexing=${encodeURIComponent(String(indexing))}`)).default as { poweredByHeader?: boolean; headers(): Promise<{ source: string; headers: { key: string; value: string }[] }[]> };
    return { c, all: Object.fromEntries((await c.headers()).filter((r) => r.source === "/:path*").flatMap((r) => r.headers).map((h) => [h.key, h.value])) };
  } finally { if (was === undefined) delete process.env.SEARCH_INDEXING; else process.env.SEARCH_INDEXING = was; }
};
const SECURITY = { "Strict-Transport-Security": "max-age=31536000", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "Content-Security-Policy": "frame-ancestors 'self'" };
test("every path gets the security headers, and nothing says what the site is built with", async () => {
  const { c, all } = await everywhere("on");
  assert.deepEqual(all, SECURITY); assert.equal(c.poweredByHeader, false);
});
test("search engines are kept out unless SEARCH_INDEXING is exactly on, and neither file turns it on", async () => {
  for (const v of [undefined, "", "off", "ON", "true", "yes", "on "]) assert.deepEqual((await everywhere(v)).all, { ...SECURITY, "X-Robots-Tag": "noindex, nofollow" }, String(v));
  assert.equal(base.env?.find((e) => e.variable === "SEARCH_INDEXING")?.value, "off");
  assert.equal(staging.env?.some((e) => e.variable === "SEARCH_INDEXING") ?? false, false);
});
