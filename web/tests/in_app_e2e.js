/*
 * The iPad app's user agent (PitchIQApp): no sign-up, price or billing anywhere it goes, signing in stays, and the website
 * without that word is as before. Against a real local Supabase and the built site.
 * Run from the repo root after `npm run build` in web/, with `npx supabase@2.122.1 start` running:
 *   node web/tests/in_app_e2e.js
 */
const { chromium } = require("playwright");
const { Client } = require("pg");
const path = require("path"), { execFileSync } = require("child_process"), { serve } = require("./serve");

const ROOT = path.join(__dirname, "../.."), PORT = 3198, SITE = `http://localhost:${PORT}`;
const CLI = ["-y", "supabase@2.122.1"];
let fails = 0;
const check = (ok, msg) => { console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };
const MONEY = /billing|pay by card|paid up|not paid|make (an )?account|start an organization|per team|\$\d/i;

(async () => {
  const S = JSON.parse(execFileSync("npx", [...CLI, "status", "-o", "json"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString());
  const API = S.API_URL, PUB = S.PUBLISHABLE_KEY, SECRET = S.SECRET_KEY;
  if (!/127\.0\.0\.1|localhost/.test(API)) throw new Error("refusing to run against a non-local Supabase: " + API);
  const db = new Client({ connectionString: S.DB_URL }); await db.connect();
  const http = async (url, key, token, body) => {
    for (let i = 0; ; i++) {
      const res = await fetch(API + url, { method: "POST", headers: { apikey: key, authorization: `Bearer ${token || key}`, "content-type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json().catch(() => null);
      if (res.status === 503 && i < 20) { await new Promise((r) => setTimeout(r, 500)); continue; }
      if (!res.ok) throw new Error(`${url}: ${res.status} ${JSON.stringify(json)}`);
      return json;
    }
  };
  const EMAIL = `inapp-${Date.now()}@test.local`, PASS = "test-pass-1234";
  await http("/auth/v1/admin/users", SECRET, null, { email: EMAIL, password: PASS, email_confirm: true });
  const token = (await http("/auth/v1/token?grant_type=password", PUB, null, { email: EMAIL, password: PASS })).access_token;
  const org = await http("/rest/v1/rpc/pc_create_org", PUB, token, { name: "In App HS", level: "hs" });
  const team = await http("/rest/v1/rpc/pc_create_team", PUB, token, { org, name: "In App Team", level: "hs", timezone: "America/New_York", join_as: "head" });
  await db.end();   // the team is left unpaid: that's where the billing words are

  const web = serve(PORT, { SUPABASE_URL: API, SUPABASE_PUBLISHABLE_KEY: PUB, SUPABASE_SERVICE_ROLE_KEY: SECRET });
  await web.ready();
  const browser = await chromium.launch();
  const open = async (inApp) => {
    const agent = "Mozilla/5.0 (iPad; CPU OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148" + (inApp ? " PitchIQApp" : "");
    return (await browser.newContext({ userAgent: agent, viewport: { width: 1180, height: 820 } })).newPage();
  };
  const at = async (page, url) => { await page.goto(SITE + url, { waitUntil: "networkidle" }); return { path: new URL(page.url()).pathname, text: await page.locator("body").innerText() }; };
  const signIn = async (page) => {
    await page.goto(SITE + "/login");
    await page.getByLabel("Email").first().fill(EMAIL);
    await page.getByLabel("Password").first().fill(PASS);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL((u) => u.pathname.startsWith("/app"));
  };
  try {
    const app = await open(true), site = await open(false);
    let a = await at(app, "/login?mode=signup");
    check(!MONEY.test(a.text) && /Sign in/.test(a.text), "app: sign-in has no account making");
    check(/Make an account/.test((await at(site, "/login")).text), "website: sign-in still offers an account");
    check((await at(app, "/")).path === "/login", "app: the home page (it has the price) goes to sign-in");
    check((await at(site, "/")).path === "/", "website: the home page is as before");
    await signIn(app); await signIn(site);
    for (const url of ["/app", `/app/t/${team}`, `/app/t/${team}/settings?error=locked`, `/app/t/${team}/roster`, `/app/t/${team}/games`, `/app/t/${team}/staff`]) {
      a = await at(app, url);
      const hit = a.text.match(MONEY);
      check(a.path === url.split("?")[0] && !hit, `app: ${url.replace(team, "<team>")} loads with no billing words${hit ? ` (found "${hit[0]}")` : ""}`);
      check(await app.locator('a[href^="/app/billing"], a[href="/app/new"]').count() === 0, "  and no link to billing or a new organization");
    }
    for (const url of ["/app/billing", "/app/new", `/app/billing?org=${org}`]) check((await at(app, url)).path === "/app", `app: ${url.split("?")[0]} goes to your teams`);
    a = await at(site, "/app");
    check(/Start an organization/.test(a.text) && /Not paid yet/.test(a.text), "website: your teams still shows the organization and billing");
    check((await at(site, "/app/billing")).path === "/app/billing", "website: billing still opens");
    a = await at(app, "/app/game/");
    await app.waitForFunction(() => typeof DB !== "undefined" && DB.ready, null, { timeout: 15000 });
    const words = await app.evaluate(() => [START_MSG.locked(), HOLD_MSG.locked, LOCKED].join(" "));
    check(!/paid|billing|pay /i.test(words), "app: the game's switched-off messages say nothing about paying");
    await at(site, "/app/game/");
    await site.waitForFunction(() => typeof DB !== "undefined" && DB.ready, null, { timeout: 15000 });
    check(/billing page/.test(await site.evaluate(() => START_MSG.locked())), "website: the game's message is as before");
  } catch (e) { check(false, e.message.split("\n")[0]); }
  await browser.close(); web.kill();
  console.log(fails ? `\n${fails} FAILED` : "\nall in-app checks passed");
  process.exit(fails ? 1 : 0);
})();
