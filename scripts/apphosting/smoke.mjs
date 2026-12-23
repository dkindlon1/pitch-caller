// Smoke test for a deployed address: the pages everybody needs, and the game app with every file it's made of. Anything but
// a 200 fails, a redirect too. It only reads, so it's safe on production.
// Usage: node scripts/apphosting/smoke.mjs https://THE-ADDRESS     (from the repository, Node 22; nothing to install)
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

let site;
try { site = new URL(process.argv[2]).origin; } catch { console.log("Usage: node scripts/apphosting/smoke.mjs https://THE-ADDRESS"); process.exit(2); }
const GAME = "/app/game/";
const repo = join(dirname(fileURLToPath(import.meta.url)), "../../web/public/app/game");
let ok = 0, failed = 0;

// must(text, type) returns what's wrong with a 200 answer, or nothing
async function check(path, must) {
  let why, text = "", status = "no answer";
  try {
    const r = await fetch(site + path, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(30000) });
    status = r.status;
    text = await r.text();
    if (status !== 200) why = r.headers.get("location") ? `goes to ${r.headers.get("location")}` : "not a 200";
    else if (!text.length) why = "empty";
    else why = must?.(text, r.headers.get("content-type") || "");
  } catch (e) { why = e.cause?.code || e.message; }
  if (why) failed++; else ok++;
  console.log(`  ${why ? "FAIL" : "ok  "} ${status} ${path}${why ? `  (${why})` : ""}`);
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

console.log(failed ? `SMOKE TEST FAILED: ${failed} of ${ok + failed}` : `all ${ok} smoke checks passed`);
process.exit(failed ? 1 : 0);
