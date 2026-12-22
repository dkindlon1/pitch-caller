/*
 * Demo world S2c: shared pieces for the build (adapted from v14/seed/spikes/spike_lib.js, which stays as it was).
 * LOCAL Supabase only: refuses anything not on 127.0.0.1 or localhost. Uses only existing pieces: the built site
 * (web/.next, serving the game app at /app/game/), the game app's own functions in the page, and the app's own
 * database functions. Prints no key, password or connection string. Mail is off: no RESEND_* variable reaches the site.
 *
 * The seed accounts' password is made once and kept in v14/seed/.local/seed_pass (git-ignored), so later steps can sign
 * in; it is never printed.
 */
"use strict";
const { chromium } = require("playwright");
const { Client } = require("pg");
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { spawn, execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "../.."), WEB = path.join(ROOT, "web"), LOCAL = path.join(__dirname, ".local");
const CLI = ["-y", "supabase@2.122.1"];
fs.mkdirSync(LOCAL, { recursive: true });
const PASS_FILE = path.join(LOCAL, "seed_pass");
if (!fs.existsSync(PASS_FILE)) fs.writeFileSync(PASS_FILE, "p-" + crypto.randomBytes(12).toString("hex"));
const PASS = fs.readFileSync(PASS_FILE, "utf8").trim();
const CRON = "local-cron-secret-seed-" + crypto.randomBytes(6).toString("hex");   // throwaway, never printed
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const local = (u) => /^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(u) || /^postgres(ql)?:\/\/[^@]*@(127\.0\.0\.1|localhost)[:/]/.test(u);
const npx = (args, o = {}) => execFileSync("npx", [...CLI, ...args], { cwd: ROOT, shell: process.platform === "win32", ...o });
const status = () => JSON.parse(npx(["status", "-o", "json"], { stdio: ["ignore", "pipe", "ignore"] }).toString());

async function stack({ reset = true } = {}) {
  let S = status();
  if (!local(S.API_URL) || !local(S.DB_URL)) throw new Error("refusing: the Supabase API or database is not local");
  if (reset) { npx(["db", "reset", "--local"], { stdio: ["ignore", "ignore", "ignore"] }); S = status(); }
  if (!local(S.API_URL) || !local(S.DB_URL)) throw new Error("refusing: the Supabase API or database is not local");
  const API = S.API_URL, PUB = S.PUBLISHABLE_KEY, SECRET = S.SECRET_KEY;
  const db = new Client({ connectionString: S.DB_URL }); await db.connect();
  const http = async (method, url, { key = PUB, token, body } = {}) => {
    for (let i = 0; ; i++) {
      const res = await fetch(API + url, { method, headers: { apikey: key, authorization: `Bearer ${token || key}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => null);
      if ((res.status === 503 || res.status === 502 || (json && json.code === "PGRST202")) && i < 120) { await wait(500); continue; }
      if (!res.ok) throw new Error(`${method} ${url}: ${res.status} ${JSON.stringify(json)}`);
      return json;
    }
  };
  const tokens = {};
  const user = async (email, name) => (await http("POST", "/auth/v1/admin/users", { key: SECRET, body: { email, password: PASS, email_confirm: true, user_metadata: name ? { name, seed: "Seed" } : { seed: "Seed" } } })).id;
  const tokenOf = async (email) => tokens[email] || (tokens[email] = (await http("POST", "/auth/v1/token?grant_type=password", { body: { email, password: PASS } })).access_token);
  const rpc = async (email, fn, args = {}) => http("POST", `/rest/v1/rpc/${fn}`, { token: await tokenOf(email), body: args });
  return { API, PUB, SECRET, db, http, user, tokenOf, rpc, DB_URL_LOCAL: true };
}

function site(st, port) {
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/RESEND|STRIPE|SERVICE_ROLE|SECRET|CRON|SUPABASE|EMAIL_FROM/i.test(k))),
    SUPABASE_URL: st.API, SUPABASE_PUBLISHABLE_KEY: st.PUB, SUPABASE_SERVICE_ROLE_KEY: st.SECRET, NODE_ENV: "production", SITE_URL: `http://localhost:${port}`, CRON_SECRET: CRON };
  const web = spawn(process.execPath, [path.join(WEB, "node_modules/next/dist/bin/next"), "start", "-p", String(port), "-H", "localhost"], { cwd: WEB, env, stdio: ["ignore", "pipe", "pipe"] });
  const s = { web, url: `http://localhost:${port}`, log: "", pid: web.pid };
  web.stdout.on("data", (d) => (s.log += d)); web.stderr.on("data", (d) => (s.log += d));
  s.ready = async () => { for (let i = 0; i < 120; i++) { try { if ((await fetch(s.url + "/login")).ok) return; } catch {} await wait(500); } throw new Error("the site did not start"); };
  s.cron = async (route = "/api/reports/run") => { const t0 = Date.now(); const r = await fetch(s.url + route, { headers: { authorization: `Bearer ${CRON}` } }); const body = await r.json().catch(() => null); return { status: r.status, body, ms: Date.now() - t0 }; };
  s.stop = () => new Promise((res) => { if (web.exitCode !== null) return res(); web.once("exit", () => res()); try { process.kill(web.pid); } catch { res(); } });
  s.checkBuild = async () => {
    const dist = fs.readFileSync(path.join(ROOT, "app/dist/pitch-caller.html"), "utf8"), shell = await (await fetch(s.url + "/app/game/")).text();
    if (!shell.includes(dist)) throw new Error("the served game app isn't this tree's app/dist (run npm run build in web/)");
  };
  return s;
}

// one coach's iPad: the V1.4 app (or the V1.3 test switch for college, A1), Math.random and crypto seeded, clock set
async function ipad(browser, s, { seed, cryptoSeed, at, v13 = false, tz = "America/New_York" }) {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 900 }, serviceWorkers: "block", timezoneId: tz });
  if (v13) await ctx.addInitScript(() => { window.PC_V13_LEVELS = true; });
  await ctx.addInitScript((a0) => {
    let a = a0 >>> 0 || 1;
    Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }, seed);
  await ctx.addInitScript((cs) => {   // A4: the V1.4 adapter's call seeds (harness only, no app file changes)
    let a = cs >>> 0 || 1;
    const next = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
    const g = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (arr) => { if (arr instanceof Uint32Array) { for (let i = 0; i < arr.length; i++) arr[i] = next(); return arr; } return g(arr); };
  }, cryptoSeed);
  const reportsCalls = [];
  await ctx.route("**/api/reports/run", async (route) => {
    const t0 = Date.now(), resp = await route.fetch(), body = await resp.text();
    reportsCalls.push({ at: t0, status: resp.status(), ms: Date.now() - t0 });
    return route.fulfill({ response: resp, body });
  });
  const page = await ctx.newPage();
  const errs = [], consoleErrors = []; page.on("pageerror", (e) => errs.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && consoleErrors.length < 50) consoleErrors.push(m.text().slice(0, 300)); });
  await page.clock.setSystemTime(at);
  await page.goto(s.url + "/app/game/");
  await page.waitForFunction(() => typeof DB !== "undefined" && DB.ready && DB.warm === true, null, { timeout: 30000 });
  await page.waitForFunction(() => typeof SYNC !== "undefined" && SYNC.cfg && SYNC.cfg.managed, null, { timeout: 15000 });
  await page.addScriptTag({ path: path.join(__dirname, "driver.js") });
  return { ctx, page, errs, consoleErrors, reportsCalls };
}
async function tab(page, name) {
  if (!(await page.locator(".tabs button").first().isVisible().catch(() => false))) { await page.getByRole("button", { name: /^Menu/ }).click(); await page.waitForTimeout(200); }
  await page.locator(".tabs button", { hasText: name }).click(); await page.waitForTimeout(300);
}
async function signIn(page, email, teamName) {
  await tab(page, "Setup");
  await page.locator("#sync-email").fill(email); await page.locator("#sync-pass").fill(PASS);
  await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForTimeout(1500);
  await page.getByRole("button", { name: new RegExp(teamName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).click(); await page.waitForTimeout(2500);
  return page.evaluate(() => ({ level: S.setup.level, v14: typeof v14On === "function" ? v14On() : null }));
}
// the projection job answers 202 and works after its answer: wait until the team's projections rows stop changing
// (every built_at / failed_at and the row count the same for `quiet` ms), at most `max` ms (S1f: 20 s quiet)
async function projectionsSettled(db, team, { since, quiet = 20000, max = 300000 } = {}) {
  const t0 = Date.now(); let last = null, lastChange = Date.now();
  for (;;) {
    const r = (await db.query("select count(*)::int n, max(built_at) b, max(failed_at) f, count(*) filter (where built_at >= $2 or failed_at >= $2)::int fresh from public.projections where program_id = $1", [team, new Date(since)])).rows[0];
    const sig = `${r.n}|${r.b && r.b.toISOString()}|${r.f && r.f.toISOString()}`;
    if (sig !== last) { last = sig; lastChange = Date.now(); }
    if (Date.now() - lastChange >= quiet) return { rows: r.n, fresh: r.fresh, waited: Date.now() - t0 };
    if (Date.now() - t0 > max) return { rows: r.n, fresh: r.fresh, waited: Date.now() - t0, timedOut: true };
    await wait(250);
  }
}
const hashes = () => execFileSync(process.execPath, [path.join(ROOT, "v14/analytics/a1/hashes.js")], { cwd: ROOT }).toString().trim();
const sha = (txt) => crypto.createHash("sha256").update(txt).digest("hex");

module.exports = { ROOT, PASS, chromium, wait, stack, site, ipad, tab, signIn, projectionsSettled, hashes, sha, local };
