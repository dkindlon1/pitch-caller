import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { CONTACT_EMAIL, CONTACT_TEXT, LEGAL_VERSION } from "./legal.ts";

const WEB = join(import.meta.dirname, "..");
const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [join(d, e.name)] : []));
const all = [...files(join(WEB, "app")), ...files(join(WEB, "lib")), join(WEB, "../app/index.src.html"), join(WEB, "../app/roster.js")].map((f) => ({ f, s: readFileSync(f, "utf8") }));
const others = all.filter(({ f }) => !f.endsWith(join("lib", "legal.ts")));

test("the Terms version is written in lib/legal.ts and nowhere else", () => {
  assert.deepEqual(others.filter(({ s }) => s.includes(LEGAL_VERSION)).map(({ f }) => f), []);
});
test("so is the contact address: no page types one in, or tells people to write to an address it doesn't give", () => {
  const own = CONTACT_EMAIL ?? CONTACT_TEXT;
  assert.deepEqual(others.filter(({ s }) => s.includes(own) || /mailto:(?!\$\{CONTACT_EMAIL\})/.test(s) || /\bemail support\b/i.test(s)).map(({ f }) => f), []);
  for (const p of ["terms", "privacy"]) { const s = readFileSync(join(WEB, `app/${p}/page.tsx`), "utf8"); assert.match(s, /<ContactAddress \/>/); assert.match(s, /<LegalVersion /); }
});
