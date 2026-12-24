/*
 * Go-live fix 11: a new coach follows the quick start (/app/start) on the real screens. Every button, field and line the
 * page names in bold is read from the page and used by that name in the game app; a name the screen doesn't have fails.
 * Makes its own account and team, so it doesn't reset the database. Not covered: Safari's own Share menu (step 1).
 * Run from the repo root after `npm run build` in web/, with the local Supabase running:
 *   node web/tests/quick_start_e2e.js
 */
const { chromium } = require("playwright");
const { Client } = require("pg");
const path = require("path"), { spawn, execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "../.."), WEB = path.join(__dirname, ".."), PORT = 3233, SITE = `http://localhost:${PORT}`;
let fails = 0;
const check = (ok, msg) => { console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString());
  if (!/127\.0\.0\.1|localhost/.test(S.API_URL)) throw new Error("refusing to run against a non-local Supabase: " + S.API_URL);
  const db = new Client({ connectionString: S.DB_URL }); await db.connect();
  const post = async (url, key, token, body) => {
    const r = await fetch(S.API_URL + url, { method: "POST", headers: { apikey: key, authorization: `Bearer ${token || key}`, "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => null); if (!r.ok) throw new Error(`${url}: ${r.status} ${JSON.stringify(j)}`); return j;
  };
  const tag = Date.now().toString(36), EMAIL = `new-coach-${tag}@test.local`, PASS = "test-pass-1234", TEAM = `First High ${tag}`;
  await post("/auth/v1/admin/users", S.SECRET_KEY, null, { email: EMAIL, password: PASS, email_confirm: true });
  const token = (await post("/auth/v1/token?grant_type=password", S.PUBLISHABLE_KEY, null, { email: EMAIL, password: PASS })).access_token;
  const org = await post("/rest/v1/rpc/pc_create_org", S.PUBLISHABLE_KEY, token, { name: TEAM, level: "hs" });
  const team = await post("/rest/v1/rpc/pc_create_team", S.PUBLISHABLE_KEY, token, { org, name: TEAM, level: "hs", timezone: "America/New_York", join_as: "head" });
  await db.query("update public.organizations set billing_status = 'active' where id = $1", [org]); await db.query("update public.programs set status = 'active' where id = $1", [team]);

  const web = spawn(process.execPath, [path.join(WEB, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT), "-H", "localhost"], {
    cwd: WEB, env: { ...process.env, SUPABASE_URL: S.API_URL, SUPABASE_PUBLISHABLE_KEY: S.PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY: S.SECRET_KEY, NODE_ENV: "production" }, stdio: ["ignore", "ignore", "pipe"] });
  const browser = await chromium.launch();
  try {
    for (let i = 0; i < 60; i++) { try { if ((await fetch(SITE + "/login")).ok) break; } catch {} await wait(500); }
    const site = await browser.newContext({ viewport: { width: 1180, height: 820 } }), w = await site.newPage(); w.setDefaultTimeout(10000);
    await w.goto(SITE + "/login?next=/app"); const f = w.locator("form", { has: w.locator('input[autocomplete="current-password"]') }).first();
    await f.locator('input[name="email"]').fill(EMAIL); await f.locator('input[type="password"]').fill(PASS); await f.locator('button[type="submit"]').first().click();
    await w.waitForURL((u) => u.pathname.startsWith("/app"), { timeout: 15000 });

    console.log("The way there");
    await w.goto(`${SITE}/app/billing?org=${org}`);
    check(await w.locator('main a[href="/app/start"], a[href="/app/start"]').count() === 1, "the paid billing page links to the quick start");
    await w.goto(`${SITE}/app/t/${team}`); await w.locator('a[href="/app/start"]').click(); await w.waitForURL(/\/app\/start$/);
    check(await w.getByRole("heading", { level: 1, name: "Quick start" }).isVisible(), "so does the coach's home page");
    const words = await w.locator("[data-step]").evaluateAll((els) => els.map((e) => [...e.querySelectorAll("b")].map((b) => b.textContent.replace(/’/g, "'"))));
    check(words.length === 7, `seven steps (${words.length})`);
    const phone = await site.newPage(); await phone.setViewportSize({ width: 390, height: 800 }); await phone.goto(SITE + "/app/start");
    check(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "it fits a phone"); await phone.close();

    // the iPad: a new device, landscape. The words of step n, each used at least once
    const ipad = await browser.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: "allow", hasTouch: true }), p = await ipad.newPage(), errs = [];
    p.setDefaultTimeout(8000); p.on("pageerror", (e) => errs.push(String(e)));
    let n = 0, used = new Set();
    const step = (k) => { if (n) { const left = words[n - 1].filter((x) => !used.has(x)); check(!left.length, `step ${n}: every name on the page is on the screen${left.length ? `, except ${left.join(", ")}` : ""}`); } n = k; used = new Set(); if (k) console.log(`Step ${k}`); };
    const say = (x) => { if (!words[n - 1].includes(x)) check(false, `step ${n} doesn't name "${x}"`); used.add(x); return x; };
    const btn = (x, scope = p) => scope.getByRole("button", { name: say(x), exact: true });
    const tab = async (x) => { await p.locator(".tabs button", { hasText: say(x) }).click(); await wait(250); };
    const sees = async (x) => { await p.locator("main").getByText(say(x)).first().waitFor({ timeout: 15000 }); };

    const open = await w.locator('[data-step="1"] a').getAttribute("href");
    step(1); await p.goto(SITE + open); await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 20000 }).catch(() => {}); await wait(1000);   // the first install reloads the page once
    await p.waitForFunction(() => typeof DB !== "undefined" && DB.ready && SYNC.checked, null, { timeout: 20000 });
    check(await p.locator('link[rel="manifest"]').count() === 1 && await p.locator('meta[name="apple-mobile-web-app-capable"]').count() === 1, "the link opens the game app, ready for the home screen");

    step(2); const m = p.locator("main");
    await m.getByLabel(say("Email")).fill(EMAIL); await m.getByLabel(say("Password")).fill(PASS); await btn("Sign in", m).click();
    await p.getByRole("button", { name: new RegExp(TEAM) }).click(); await p.waitForFunction(() => SYNC.cfg.programId && !SYNC.busy, null, { timeout: 15000 });

    step(3); await tab("Roster");
    const card = (x) => p.locator(".pcard").filter({ has: p.locator(".pc-top b", { hasText: new RegExp("(^|#\\d+ )" + x + "$") }) });
    check(await p.locator(".pcard").count() === 0, "a new team's roster is empty: no sample pitchers");
    await btn("Add your first pitcher").click(); await wait(200); await p.getByRole("textbox", { name: say("Name"), exact: true }).first().fill("Sam Ortiz"); await p.keyboard.press("Tab"); await wait(200);
    await p.getByLabel(say("Number"), { exact: true }).first().fill("12"); await p.keyboard.press("Tab"); await wait(200);
    await btn("Add a pitcher").click(); await wait(200); await p.getByRole("textbox", { name: "Name", exact: true }).first().fill("Alex Kim"); await p.keyboard.press("Tab"); await wait(200);
    const names3 = await p.evaluate(() => rosterPitchers().map((x) => x.name));
    check(names3.length === 2 && names3.includes("Sam Ortiz") && names3.includes("Alex Kim") && await p.locator(".pcard").count() === 2, `on the roster: ${names3.join(", ")}`);

    step(4); for (const x of ["Sam Ortiz", "Alex Kim"]) { await card(x).click(); await wait(200); await btn("Confirm the suggested grades").click(); await sees("Every strike grade is confirmed"); }

    step(5); await tab("Setup");
    await p.getByRole("button", { name: new RegExp("^" + say("Travel ball")) }).click(); await wait(150); await p.getByRole("button", { name: new RegExp("^" + say("High school")) }).click(); await wait(150);
    await btn("Away").click(); await wait(100); await btn("Home").click();
    await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 20000 });
    await btn("Get ready for offline").click(); await sees("Ready as of");
    check(await p.evaluate(() => PREP.ready), "ready, the first time it's tapped");

    step(6); await ipad.setOffline(true); await tab("Game"); await sees("Who's pitching?");
    check(await p.locator('#who-starts [aria-pressed="true"]').count() === 0, "nobody is picked for him");
    await p.locator("#who-starts button", { hasText: "Sam Ortiz" }).click(); await btn("Start the game").click();
    await p.waitForFunction(() => gameStarted() && !!G().call, null, { timeout: 15000 }); check(true, "with no signal, the game starts and the first call is up");
    const settle = () => p.waitForFunction(() => !document.body.classList.contains("thinking") && !!G().call, null, { timeout: 10000 });
    for (const x of ["Ball", "Called strike", "Swinging strike", "Foul", "In play"]) {
      await settle(); const k = await p.evaluate(() => G().pitchNo); await p.locator(".gs-results .key", { hasText: say(x) }).click(); await wait(200);
      if (x === "In play") await p.getByRole("group", { name: "Result" }).getByRole("button", { name: "Out", exact: true }).click();
      const log = p.getByRole("button", { name: "Log pitch" }); if (await log.count()) await log.click();
      await p.waitForFunction((was) => G().pitchNo > was, k, { timeout: 8000 });
    }
    check(await p.evaluate(() => G().log.length) === 5, "five pitches in, one of each");

    await settle(); say("Coach"); await p.locator(".gs-coach").click(); await wait(200); await btn("Pitching change").click(); await wait(200);
    await p.locator("#gs-tray .who", { hasText: "Alex Kim" }).click(); await p.waitForFunction(() => pitcherDef().name === "Alex Kim" && !!G().call, null, { timeout: 8000 }); check(true, "a pitcher who wasn't on today's staff comes in");

    step(7); await settle(); await p.getByRole("button", { name: new RegExp("^" + say("Menu")) }).click(); await wait(250);
    for (let i = 0; i < 2; i++) { await btn("End game").click(); await wait(250); }
    await p.waitForFunction(() => !G().dbId, null, { timeout: 10000 });
    await ipad.setOffline(false); await wait(400); await tab("Setup"); await btn("Sync now").click(); await sees("Nothing waiting to go up");
    const up = +(await db.query("select count(*) n from public.events where program_id = $1 and type = 'pitch'", [team])).rows[0].n;
    check(up === 5, `all five pitches are saved (${up})`);
    const names = (await db.query("select doc->>'name' as name from public.pitchers where program_id = $1 and doc->>'deletedAt' is null order by 1", [team])).rows.map((r) => r.name);
    check(names.join() === "Alex Kim,Sam Ortiz", `the team's roster has the coach's own pitchers and no samples (${names.join(", ")})`);
    await w.goto(`${SITE}/app/t/${team}`);
    const recent = w.getByRole("region", { name: "Recent games" }).getByRole("listitem"); await recent.first().waitFor({ timeout: 10000 }).catch(() => {});
    check(await recent.count() === 1, "and the game is under Recent games on the team's page");
    step(0);
    check(!errs.length, `no page errors${errs.length ? ": " + errs[0] : ""}`);
  } catch (e) { fails++; console.error("  FAIL", e); }
  finally { await browser.close(); web.kill(); await db.end(); }
  console.log(fails ? `\n${fails} quick start check(s) FAILED` : "\nall quick start checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
