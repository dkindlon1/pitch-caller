// Merge-readiness pass, M4: the stack's code against a schema that is missing some or all of the three analytics
// migrations. Visits each page as the seeded coach, the seeded player and signed out, and calls the job and trigger
// routes, against the LOCAL production server and the LOCAL Supabase (TEST DATA). Writes nothing itself (the routes it
// calls may write projection rows where that table exists). Prints one line per page or call.
//   node v14/analytics/merge/m4_probe.mjs <label> [--url http://localhost:3120]
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "../../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const LABEL = process.argv[2] || "probe", URL_ = arg("--url", "http://localhost:3120");
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(URL_)) throw new Error("local servers only");
const seed = JSON.parse(fs.readFileSync(path.join(root, "web/tests/screens/dash_seed.json"), "utf8"));
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: root, shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(S.API_URL)) throw new Error("local Supabase only");
const T = seed.team, CRON = process.env.CRON_SECRET_TEST;
const BROKE = /Application error|server-side exception|Internal Server Error|This page couldn.t load|Something went wrong/i;
const out = [];
const say = (s) => { out.push(s); console.log(s); };
say(`== ${LABEL}: migrations on the database: ${(await (await fetch(`${S.API_URL}/rest/v1/`, { headers: { apikey: S.SECRET_KEY } })).text()).match(/"\/(pitch_versions|projections|perceived_shapes|perceived_slots)"/g)?.join(" ") || "(no analytics tables in the API)"}`);

const b = await chromium.launch();
async function visit(who, pages) {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }), page = await ctx.newPage();
  if (who !== "signed out") {
    await page.goto(URL_ + "/login");
    await page.getByLabel("Email").first().fill(`${who}@test.local`); await page.getByLabel("Password").first().fill(seed.pass);
    await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/\/app/, { timeout: 30000 });
  }
  for (const [name, p, look] of pages) {
    let status = 0, text = "";
    try {
      if (/\/pdf$/.test(p)) {   // a PDF downloads in the browser: fetch it with the same session instead
        const r = await page.request.get(URL_ + p); status = r.status();
        text = /pdf/.test(r.headers()["content-type"] || "") && (await r.body()).subarray(0, 5).toString() === "%PDF-" ? "(a PDF)" : (await r.text()).slice(0, 200);
      } else {
      const res = await page.goto(URL_ + p, { waitUntil: "networkidle", timeout: 60000 });
      status = res ? res.status() : 0;
      text = (res && /pdf/.test(res.headers()["content-type"] || "")) ? "(a PDF)" : await page.locator("body").innerText();
      }
    } catch (e) { text = "NAVIGATION FAILED " + e.message.split("\n")[0]; }
    const broke = BROKE.test(text) || status >= 500 || /NAVIGATION FAILED/.test(text);
    const seen = (look || []).map((w) => `${w}: ${new RegExp(w, "i").test(text) ? "shown" : "not shown"}`).join("; ");
    say(`${who.padEnd(10)} ${name.padEnd(28)} HTTP ${status} ${broke ? "BROKEN" : "loads"}${broke ? ` (${(text.match(BROKE) || [text.slice(0, 80)])[0]})` : ""}${seen ? " | " + seen : ""}`);
  }
  await ctx.close();
}
const c = `/app/t/${T}`, cp = `${c}/roster/pit_sim14`, m = `/app/me/${T}/pit_sim14`;
const CARDS = ["Pitch versions", "Projected", "Shapes in words", "Rule of thumb", "Season"];
await visit("coach", [
  ["team home", c], ["roster", `${c}/roster`], ["pitcher profile", cp], ["pitcher dashboard", `${cp}/dashboard`, CARDS],
  ["dashboard, a pitch sheet", `${cp}/dashboard?pitch=pt_pit_sim14_SL`, ["How it moves"]], ["uploads", `${cp}/uploads`], ["stats", `${cp}/stats`],
  ["recap (coach)", `${cp}/recap`], ["team settings", `${c}/settings`, ["Projected"]], ["reports", `${c}/reports`], ["games", `${c}/games`]]);
await visit("player", [
  ["his home", m], ["his dashboard", `${m}/dashboard`, CARDS], ["his uploads", `${m}/uploads`], ["his stats", `${m}/stats`],
  ["his arsenal", `${m}/arsenal`], ["his recap", `${m}/recap`], ["his profile", `${m}/profile`]]);
await visit("signed out", [["public recap link", `/r/${seed.shareToken}`], ["public recap PDF", `/r/${seed.shareToken}/pdf`]]);
await b.close();

// the job and trigger routes
const tok = async (who) => (await (await fetch(`${S.API_URL}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: S.PUBLISHABLE_KEY, "content-type": "application/json" }, body: JSON.stringify({ email: `${who}@test.local`, password: seed.pass }) })).json()).access_token;
const coach = await tok("coach");
const call = async (name, p, init) => { const r = await fetch(URL_ + p, init); say(`route      ${name.padEnd(28)} HTTP ${r.status} ${(await r.text()).slice(0, 160).replace(/\s+/g, " ")}`); };
const J = (t, body) => ({ method: "POST", headers: { authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify(body) });
await call("job: coach, one pitcher", "/api/projections/run", J(coach, { team: T, pitcher: "pit_sim22" }));
await call("job: coach, whole team", "/api/projections/run", J(coach, { team: T }));
if (CRON) await call("job: daily cron GET", "/api/projections/run", { headers: { authorization: `Bearer ${CRON}` } });
await call("reports: app after a sync", "/api/reports/run", J(coach, { team: T }));
if (CRON) await call("reports: daily cron GET", "/api/reports/run", { headers: { authorization: `Bearer ${CRON}` } });
await new Promise((r) => setTimeout(r, 8000));   // let the after() calls and background runs finish before the log is read
try { fs.writeFileSync(arg("--out", path.join(process.env.TEMP || ".", `m4_${LABEL}.txt`)), out.join("\n") + "\n"); } catch (e) { console.log("(could not write --out: " + e.message + ")"); }
