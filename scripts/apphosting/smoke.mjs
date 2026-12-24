// Smoke test for a deployed address: the pages everybody needs, and the game app with every file it's made of. Anything but
// a 200 fails, a redirect too. Then: the security headers on every answer; search engines kept out (or, with "indexed", let
// in); and that the pages Google's edge keeps for a year are the ones this version serves, with every file they name.
// It only reads, so it's safe on production.
// Usage: node scripts/apphosting/smoke.mjs https://THE-ADDRESS [indexed]     (from the repository, Node 22; nothing to install)
//   indexed: only for production once SEARCH_INDEXING is on there. Without it, a site search engines may list fails.
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

let site;
try { site = new URL(process.argv[2]).origin; } catch { console.log("Usage: node scripts/apphosting/smoke.mjs https://THE-ADDRESS"); process.exit(2); }
const indexed = process.argv[3] === "indexed";
if (process.argv[3] && !indexed) { console.log(`"${process.argv[3]}" isn't something this knows: only "indexed"`); process.exit(2); }
const GAME = "/app/game/";
const repo = join(dirname(fileURLToPath(import.meta.url)), "../../web/public/app/game");
let ok = 0, failed = 0;
const say = (why, what) => { if (why) failed++; else ok++; console.log(`  ${why ? "FAIL" : "ok  "} ${what}${why ? `  (${why})` : ""}`); };
// what every answer must carry (web/next.config.ts); collected here from every request below, and reported once
const HEADERS = { "strict-transport-security": /^max-age=31536000$/, "x-content-type-options": /^nosniff$/, "referrer-policy": /^strict-origin-when-cross-origin$/, "content-security-policy": /^frame-ancestors 'self'$/ };
const bare = [], robots = [];
let answers = 0;
function headers(path, r) {
  answers++;
  const bad = Object.keys(HEADERS).filter((h) => !HEADERS[h].test(r.headers.get(h) || ""));
  if (r.headers.get("x-powered-by")) bad.push("x-powered-by is there");
  if (bad.length) bare.push(`${path}: ${bad.join(", ")}`);
  if ((r.headers.get("x-robots-tag") === "noindex, nofollow") === indexed) robots.push(path);
}

// must(text, type) returns what's wrong with a 200 answer, or nothing
async function check(path, must) {
  let why, text = "", status = "no answer";
  try {
    const r = await fetch(site + path, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(30000) });
    status = r.status;
    headers(path, r);
    text = await r.text();
    if (status !== 200) why = r.headers.get("location") ? `goes to ${r.headers.get("location")}` : "not a 200";
    else if (!text.length) why = "empty";
    else why = must?.(text, r.headers.get("content-type") || "");
  } catch (e) { why = e.cause?.code || e.message; }
  say(why, `${status} ${path}`);
  return why ? "" : text;
}
const page = (_, type) => (type.includes("text/html") ? "" : `not a page: ${type}`);

console.log(`smoke test of ${site}`);
await check("/", page);
await check("/login", page);
await check("/terms", page);
await check("/privacy", page);
await check(GAME, (t, type) => page(t, type) || (t.includes("<title>PitchIQ Game</title>") ? "" : "not the game app"));
await check(GAME + "config.json", (t) => {
  try { const c = JSON.parse(t); return c.url && c.apiKey ? "" : "url or apiKey is missing"; } catch { return "not JSON"; }
});
const sw = await check(GAME + "sw.js", (t, type) => (!type.includes("javascript") ? `not a script: ${type}` : t.includes("pitchiq-game-") ? "" : "not the game's worker"));
const manifest = await check(GAME + "manifest.webmanifest", (t) => { try { return JSON.parse(t).icons.length ? "" : "no icons"; } catch { return "not a manifest"; } });
// the rest: what's in the repository's folder, what the worker keeps for offline use, and the manifest's icons
const files = new Set([...readdirSync(repo).map((f) => GAME + f), GAME + "index.html"]);
for (const m of (sw.match(/const SHELL = (\[.*?\]);/)?.[1] || "").matchAll(/"([^"]+)"/g)) files.add(m[1]);
if (manifest) for (const i of JSON.parse(manifest).icons) files.add(i.src);
for (const done of ["", "sw.js", "manifest.webmanifest"]) files.delete(GAME + done);
for (const f of [...files].sort()) await check(f, f.endsWith(".png") ? (_, type) => (type.includes("image/png") ? "" : `not a picture: ${type}`) : page);

// the pages Google's edge may keep for a year: a new version must replace them, and the files they name must exist
const get = (path) => fetch(site + path, { cache: "no-store", signal: AbortSignal.timeout(30000) });
const loaded = new Map();
for (const path of ["/", "/terms", "/privacy"]) {
  let why = "", n = 0, how = "";
  try {
    const kept = await get(path); how = kept.headers.get("cdn-cache-status") || "no edge"; const text = await kept.text();
    const fresh = await (await get(`${path}?smoke=${Date.now()}`)).text();   // an address nobody has asked for: the server's own answer
    const names = [...new Set([...text.matchAll(/\/_next\/static\/[^"'\\ )<>?]+\.(?:js|css|woff2)/g)].map((m) => m[0]))]; n = names.length;
    await Promise.all(names.filter((f) => !loaded.has(f)).map(async (f) => { const r = await get(f); headers(f, r); await r.arrayBuffer(); loaded.set(f, r.status); }));
    const gone = names.filter((f) => loaded.get(f) !== 200);
    why = text !== fresh ? "the edge has another version than the server" : !names.some((f) => f.endsWith(".js")) ? "it names no scripts" : gone.length ? `${gone.length} don't load: ${gone.slice(0, 3).join(", ")}` : "";
  } catch (e) { why = e.cause?.code || e.message; }
  say(why, `${path} is this version's page, and the ${n} scripts, styles and fonts it names load (edge: ${how})`);
}

// search engines
try {
  const r = await get("/robots.txt"), t = (await r.text()).trim(); headers("/robots.txt", r);
  const closed = /^User-Agent: \*\s+Disallow: \/$/i.test(t);
  say(indexed ? (/^Allow: \/$/m.test(t) && /^Sitemap: https:/m.test(t) ? "" : "it keeps search engines out: is SEARCH_INDEXING on, and was the site rolled out after?") : closed ? "" : "it lets search engines in", `robots.txt ${indexed ? "lets search engines in" : "keeps every search engine out"}`);
  const none = await get(`/no-such-page-${Date.now()}`); headers("a page that isn't there", none); say(none.status === 404 ? "" : `${none.status}`, "404 for a page that isn't there");
} catch (e) { say(e.message, "robots.txt and the 404 page"); }
say(robots.slice(0, 3).join(", "), indexed ? "no answer says noindex" : `all ${answers} answers say noindex, nofollow`);
say(bare.slice(0, 3).join("; "), `all ${answers} answers carry the four security headers, and none says what the site is built with`);

console.log(failed ? `SMOKE TEST FAILED: ${failed} of ${ok + failed}` : `all ${ok} smoke checks passed`);
process.exit(failed ? 1 : 0);
