/*
 * Demo world S1 spikes (throwaway): shared pieces. LOCAL Supabase only (refuses anything not on 127.0.0.1 or localhost).
 * Uses only the existing pieces: the built site (web/.next, serving the game app at /app/game/), the game app's own
 * functions in the page, app/chart_driver.js (playGame, seededRandomInit), and the app's own database functions.
 * Prints no key, password or connection string. Mail is off: RESEND_API_KEY is never set for the site it starts.
 */
"use strict";
const { chromium } = require("playwright");
const { Client } = require("pg");
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { spawn, execFileSync } = require("child_process");
const { playGame, seededRandomInit } = require("../../../app/chart_driver");

const ROOT = path.join(__dirname, "../../.."), WEB = path.join(ROOT, "web");
const CLI = ["-y", "supabase@2.122.1"], PASS = "p-" + crypto.randomBytes(12).toString("hex");   // a new random password each run, never printed or stored
const CRON = "local-cron-secret-s1-" + crypto.randomBytes(6).toString("hex");   // a throwaway local secret, never printed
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
  const user = async (email) => (await http("POST", "/auth/v1/admin/users", { key: SECRET, body: { email, password: PASS, email_confirm: true } })).id;
  const tokenOf = async (email) => tokens[email] || (tokens[email] = (await http("POST", "/auth/v1/token?grant_type=password", { body: { email, password: PASS } })).access_token);
  const rpc = async (email, fn, args = {}) => http("POST", `/rest/v1/rpc/${fn}`, { token: await tokenOf(email), body: args });
  return { API, PUB, SECRET, db, http, user, tokenOf, rpc };
}

// one coach, one organization, one team at a level; billing switched on the way every existing seed does (a direct update)
async function coachTeam(st, { email, org: orgName, team: teamName, level }) {
  await st.user(email);
  const ver = (fs.readFileSync(path.join(WEB, "lib/legal.ts"), "utf8").match(/LEGAL_VERSION = "([^"]+)"/) || [])[1];
  const org = await st.rpc(email, "pc_create_org", { name: orgName, level });
  const team = await st.rpc(email, "pc_create_team", { org, name: teamName, level, timezone: "America/New_York", join_as: "head" });
  await st.db.query("update public.organizations set billing_status = 'active' where id = $1", [org]);
  await st.db.query("update public.programs set status = 'active' where id = $1", [team]);
  const uid = (await st.db.query("select id from auth.users where email = $1", [email])).rows[0].id;
  for (const d of ["terms", "privacy"]) await st.db.query("insert into public.legal_acceptances (user_id, doc, version, via) values ($1, $2, $3, 'portal') on conflict do nothing", [uid, d, ver]);
  return { org, team, uid };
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
  // the served game app must be this tree's app/dist (npm run build in web/ copies it)
  s.checkBuild = async () => {
    const dist = fs.readFileSync(path.join(ROOT, "app/dist/pitch-caller.html"), "utf8"), shell = await (await fetch(s.url + "/app/game/")).text();
    if (!shell.includes(dist)) throw new Error("the served game app isn't this tree's app/dist (run npm run build in web/)");
  };
  return s;
}

// the coach's iPad: the V1.4 app (no V1.3 switch unless v13: true), its own Math.random seeded, the clock set
async function ipad(browser, s, { seed = 2026, at, v13 = false, blockReports = false, cryptoSeed = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 900 }, serviceWorkers: "block" });
  if (v13) await ctx.addInitScript(() => { window.PC_V13_LEVELS = true; });
  await ctx.addInitScript(seededRandomInit, seed);
  // S1f: the V1.4 adapter draws each call's seed from crypto.getRandomValues (app/engine_v14_adapter.js cryptoSeed); a
  // test page may seed it, as chart_driver.js seeds Math.random. Harness only: no app file changes.
  if (cryptoSeed !== null) await ctx.addInitScript((cs) => {
    let a = cs >>> 0 || 1;
    const next = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
    const g = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (arr) => { if (arr instanceof Uint32Array) { for (let i = 0; i < arr.length; i++) arr[i] = next(); return arr; } return g(arr); };
  }, cryptoSeed);
  const reportsCalls = [];
  await ctx.route("**/api/reports/run", async (route) => {
    const t0 = Date.now();
    if (blockReports) { reportsCalls.push({ blocked: true, at: t0 }); return route.abort(); }
    const resp = await route.fetch(); const body = await resp.text();
    reportsCalls.push({ blocked: false, at: t0, status: resp.status(), ms: Date.now() - t0, body: body.slice(0, 400) });
    return route.fulfill({ response: resp, body });
  });
  const page = await ctx.newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(String(e)));
  await page.clock.setSystemTime(at);
  await page.goto(s.url + "/app/game/");
  await page.waitForFunction(() => typeof DB !== "undefined" && DB.ready && DB.warm === true, null, { timeout: 30000 });
  await page.waitForFunction(() => typeof SYNC !== "undefined" && SYNC.cfg && SYNC.cfg.managed, null, { timeout: 15000 });
  return { ctx, page, errs, reportsCalls };
}
async function tab(page, name) {
  if (!(await page.locator(".tabs button").first().isVisible().catch(() => false))) { await page.getByRole("button", { name: /^Menu/ }).click(); await page.waitForTimeout(200); }
  await page.locator(".tabs button", { hasText: name }).click(); await page.waitForTimeout(300);
}
async function signIn(page, email, teamName) {
  await tab(page, "Setup");
  await page.locator("#sync-email").fill(email); await page.locator("#sync-pass").fill(PASS);
  await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForTimeout(1500);
  await page.getByRole("button", { name: new RegExp(teamName) }).click(); await page.waitForTimeout(2500);
  return page.evaluate(() => ({ level: S.setup.level, v14: typeof v14On === "function" ? v14On() : null, main: document.querySelector("main") ? document.querySelector("main").innerText.slice(0, 300) : "" }));
}
// roster through the app's own database calls (as season_seed.js does); strike grades confirmed with the app's own
// PCV14Game.confirmAll (the Confirm buttons' rule) when the V1.4 app is on
async function roster(page, { pitchers, opponents, level }) {
  return page.evaluate(async ({ pitchers, opponents, level }) => {
    const r = { pitchers: {}, opponents: {} };
    for (const k of Object.keys(pitchers)) {
      const d = pitchers[k];
      const p = PCDB.newPitcher(ourTeam().id, { name: d.name, hand: d.hand, number: d.number });
      p.pitches = d.pitches.map((x) => PCDB.newPitch(x.type, Object.assign({}, x)));
      if (typeof v14On === "function" && v14On() && typeof PCV14Game !== "undefined") PCV14Game.confirmAll(p);
      const np = await dbPut("pitchers", p); DB.pitchers.set(np.id, np); r.pitchers[k] = np.id;
    }
    for (const [tn, hs] of Object.entries(opponents)) {
      const t = await dbPut("teams", { name: tn, isOurs: false, level, notes: "" }); DB.teams.set(t.id, t); r.opponents[tn] = { id: t.id, hitters: [] };
      for (let i = 0; i < hs.length; i++) { const h = await dbPut("hitters", PCDB.newHitter(t.id, { name: hs[i][0], bats: hs[i][1], number: String(i + 1) })); DB.hitters.set(h.id, h); r.opponents[tn].hitters.push(h.id); }
    }
    await syncNow(true);
    return r;
  }, { pitchers, opponents, level });
}
// one game through the app: setup, then app/chart_driver.js playGame (the app's own makeCall, record, finishGameRecord)
async function playOne(page, ids, g, i, { level, at, truth }) {
  await page.clock.setSystemTime(at);
  const pre = await page.evaluate(({ g, ids, level }) => {
    const staff = [ids.pitchers[g.start]].concat(g.pen ? [ids.pitchers[g.pen]] : []);
    S.setup.staffIds = staff; attachStaff();
    S.setup.level = level; S.setup.logLoc = g.logLoc !== false; S.setup.inputs = g.inputs || 2;
    if (typeof v14On === "function" && v14On()) S.setup.home = g.home !== false;
    S.setup.lineup.forEach((b) => { b.hitterId = null; b.name = ""; });
    useOpponent(ids.opponents[g.opp].id);
    S.game = newGame(); S.view = "live"; G().pitcher = 0; save(); render();
    return { blockers: typeof v14Blockers === "function" ? v14Blockers() : [], v14: typeof v14On === "function" ? v14On() : null, level: S.setup.level, staff: S.setup.staff.length };
  }, { g, ids, level });
  if (pre.blockers.length) return { refused: true, pre };
  const r = await page.evaluate(playGame, Object.assign({ seed: 9001 + i * 7919, truth, innings: 7, maxPitches: 150 }, g));
  const game = await page.evaluate(async (date) => { const gs = (await DB.D.all("games")).filter((x) => x.date === date).sort((a, b) => (b.endedAt || 0) - (a.endedAt || 0)); return gs[0] && { id: gs[0].id, date: gs[0].date, pitches: gs[0].pitches, status: gs[0].status }; }, g.date);
  const sync = await page.evaluate(async () => { const r = await syncNow(true); return r && { applied: r.push.applied, rejected: r.push.rejected.length }; });
  return { ...r, game, sync, pre };
}
// the projection job answers 202 and works after its answer, and logs nothing when it finishes: wait until the team's
// projections rows stop changing (every built_at / failed_at and the row count the same for `quiet` ms: 20 s, longer than
// one pitcher takes; S1f found 3 s too short, the site was stopped mid-run), at most `max` ms
async function projectionsSettled(db, team, { since, quiet = 20000, max = 300000 } = {}) {
  const t0 = Date.now(); let last = null, lastChange = Date.now(), lastNew = null;
  for (;;) {
    const r = (await db.query("select count(*)::int n, max(built_at) b, max(failed_at) f, count(*) filter (where built_at >= $2 or failed_at >= $2)::int fresh from public.projections where program_id = $1", [team, new Date(since)])).rows[0];
    const sig = `${r.n}|${r.b && r.b.toISOString()}|${r.f && r.f.toISOString()}`;
    if (sig !== last) { last = sig; lastChange = Date.now(); if (r.fresh) lastNew = Date.now(); }
    if (Date.now() - lastChange >= quiet) return { rows: r.n, fresh: r.fresh, ms: lastNew ? lastNew - since : null, waited: Date.now() - t0 };
    if (Date.now() - t0 > max) return { rows: r.n, fresh: r.fresh, ms: null, waited: Date.now() - t0, timedOut: true };
    await wait(250);
  }
}
const hashes = () => execFileSync(process.execPath, [path.join(ROOT, "v14/analytics/a1/hashes.js")], { cwd: ROOT }).toString().trim();

module.exports = { ROOT, PASS, chromium, wait, stack, coachTeam, site, ipad, tab, signIn, roster, playOne, projectionsSettled, hashes };
