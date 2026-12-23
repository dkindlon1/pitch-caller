import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { siteOrigin } from "./site.ts";

const h = (o: Record<string, string>) => new Headers(o);
const withSite = (v: string | undefined, fn: () => void) => { const was = process.env.SITE_URL; if (v === undefined) delete process.env.SITE_URL; else process.env.SITE_URL = v; try { fn(); } finally { if (was === undefined) delete process.env.SITE_URL; else process.env.SITE_URL = was; } };

test("SITE_URL wins over whatever address the request arrived with", () => withSite("https://pitchiq.example/", () => {
  assert.equal(siteOrigin(h({ host: "t-1---web-abc-uc.a.run.app", "x-forwarded-proto": "http" })), "https://pitchiq.example");
}));
test("without it, the address in use", () => withSite(undefined, () => {
  assert.equal(siteOrigin(h({ host: "localhost:3000" })), "http://localhost:3000");
  assert.equal(siteOrigin(h({ host: "preview.vercel.app", "x-forwarded-proto": "https" })), "https://preview.vercel.app");
  assert.equal(siteOrigin(h({ host: "a.example", "x-forwarded-proto": "https,http" })), "https://a.example");
}));
test("nothing else in the site works out its own address", () => {
  const root = join(import.meta.dirname, ".."), bad: string[] = [];
  const walk = (d: string) => { for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (!/\.tsx?$/.test(e.name) || /\.test\.ts$/.test(e.name) || p === join(root, "lib", "site.ts")) continue;
    const s = readFileSync(p, "utf8");
    if (/process\.env\.(SITE_URL|VERCEL_URL)|get\("(x-forwarded-)?host"\)|x-forwarded-proto|\bu(rl)?\.origin\b|new URL\([^)]*\breq(uest)?\.url\)(?!\.searchParams)/.test(s)) bad.push(p.slice(root.length + 1));
  } };
  for (const d of ["app", "lib"]) walk(join(root, d));
  assert.deepEqual(bad, []);
});
