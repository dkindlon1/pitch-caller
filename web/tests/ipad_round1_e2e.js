/*
 * iPad fixes, round 1 (Dec 24, 2026), on the built site and the local Supabase:
 *   1  who's pitching: nobody picked for the coach; any pitcher on the roster starts or comes in, with no signal; his name shows
 *   2  no sample players on the site; signed out, the team's screens say to sign in; what's on a device stays reachable
 *   3  a pitching coach adds pitchers (app and portal) and they sync; others are told who can
 *   4  one window: the two manifests, the way back to the team page, no signal from the portal icon, no portal page stored
 *   5  the sign-in pages have no bar, in WebKit
 * Makes its own accounts and teams, so it doesn't reset the database. Not covered: a real iPad's home screen and keyboard.
 * Run from the repo root after `npm run build` in web/, with the local Supabase running: node web/tests/ipad_round1_e2e.js
 */
const { chromium, webkit } = require("playwright");
const { Client } = require("pg");
const path = require("path"), { execFileSync } = require("child_process"), { serve } = require("./serve");
const ROOT = path.join(__dirname, "../.."), PORT = 3235, SITE = `http://localhost:${PORT}`;
let fails = 0;
const check = (ok, msg) => { console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString());
  if (!/127\.0\.0\.1|localhost/.test(S.API_URL)) throw new Error("refusing to run against a non-local Supabase: " + S.API_URL);
  const db = new Client({ connectionString: S.DB_URL }); await db.connect();
  const http = async (url, { key = S.PUBLISHABLE_KEY, token, body }) => {
    const r = await fetch(S.API_URL + url, { method: "POST", headers: { apikey: key, authorization: `Bearer ${token || key}`, "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => null); if (!r.ok) throw new Error(`${url}: ${r.status} ${JSON.stringify(j)}`); return j;
  };
  const tag = Date.now().toString(36), PASS = "test-pass-1234", mail = (n) => `r1-${n}-${tag}@test.local`, id = {}, tok = {};
  for (const n of ["head", "pitching", "caller"]) {
    id[n] = (await http("/auth/v1/admin/users", { key: S.SECRET_KEY, body: { email: mail(n), password: PASS, email_confirm: true } })).id;
    tok[n] = (await http("/auth/v1/token?grant_type=password", { body: { email: mail(n), password: PASS } })).access_token;
  }
  const rpc = (who, fn, body) => http(`/rest/v1/rpc/${fn}`, { token: tok[who], body }), TEAM = `Round One ${tag}`;
  const org = await rpc("head", "pc_create_org", { name: TEAM, level: "hs" });
  const team = await rpc("head", "pc_create_team", { org, name: TEAM, level: "hs", timezone: "America/New_York", join_as: "head" });
  await db.query("update public.organizations set billing_status = 'active' where id = $1", [org]); await db.query("update public.programs set status = 'active' where id = $1", [team]);
  for (const n of ["pitching", "caller"]) await db.query("insert into public.members (program_id, user_id, role) values ($1, $2, $3)", [team, id[n], n]);
  const roster = async () => (await db.query("select doc->>'name' as name from public.pitchers where program_id = $1 and doc->>'deletedAt' is null order by 1", [team])).rows.map((r) => r.name);

  const web = serve(PORT, { SUPABASE_URL: S.API_URL, SUPABASE_PUBLISHABLE_KEY: S.PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY: S.SECRET_KEY }, { stdio: ["ignore", "ignore", "pipe"] });
  await web.ready();
  const browser = await chromium.launch(), errs = [];
  const part = async (name, fn) => { console.log(name); try { await fn(); } catch (e) { check(false, `${name}: ${String(e.message || e).split("\n")[0]}`); } };
  // WebKit reports a worker file still loading when the page is left as an error; part 5 checks the worker does turn on there
  const LEFT = /^(Error: )?Cannot load \S+ ?\S*\/portal-sw\.js due to access control checks\.?$/;
  const page = async (ctx) => { const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on("pageerror", (e) => { if (!LEFT.test(String(e))) errs.push(String(e)); }); return p; };
  // waitForFunction takes an async check's promise as a yes, so an async check is asked again until its answer is yes
  const until = async (p, fn, what, ms = 30000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(150)) if (await p.evaluate(fn)) return; throw new Error("still waiting for " + what); };
  const ready = (p) => p.waitForFunction(() => typeof DB !== "undefined" && DB.ready && SYNC.checked && SYNC.cfg && SYNC.cfg.managed, null, { timeout: 20000 });
  const device = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: "allow", hasTouch: true }), p = await page(ctx);
    await p.goto(SITE + "/app/game/"); await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
    await wait(800); await ready(p); return { ctx, p };
  };
  const tab = async (p, v) => { await p.evaluate((x) => { S.view = x; menuOpen = false; coachOpen = false; render(); }, v); await wait(120); };
  const main = (p) => p.locator("main").innerText();
  const signIn = async (p, who) => {
    await p.locator("#sync-email").fill(mail(who)); await p.locator("#sync-pass").fill(PASS); await p.locator("main").getByRole("button", { name: "Sign in", exact: true }).click();
    await p.getByRole("button", { name: new RegExp(TEAM) }).click({ timeout: 10000 }); await p.waitForFunction(() => SYNC.cfg.programId && !SYNC.busy, null, { timeout: 15000 }); await wait(300);
  };
  const portal = async (p, who) => {
    await p.goto(SITE + "/login?next=/app"); const f = p.locator("form", { has: p.locator('input[autocomplete="current-password"]') }).first();
    await f.locator('input[name="email"]').fill(mail(who)); await f.locator('input[type="password"]').fill(PASS); await f.locator('button[type="submit"]').first().click(); await p.waitForURL((u) => u.pathname.startsWith("/app"), { timeout: 15000 });
  };
  const VIEWS = ["roster", "data", "bullpen", "setup"];
  let a = null;

  await part("2. No made-up pitchers", async () => {
    a = await device(); const p = a.p;
    for (const v of VIEWS) { await tab(p, v); const t = await main(p); check(/Sign in/.test(t) && await p.locator("#sync-email").count() === 1 && !/Starter|Reliever|Pitcher 1/.test(t), `signed out, ${v} says to sign in, with the form and no sample pitchers`); }
    check(await p.evaluate(() => DB.pitchers.size) === 0, "a new device has no pitchers on it");
    // a device from before: the samples, untouched, and one pitcher the coach added
    // (made by the app's own step that wrote them)
    await p.evaluate(async () => { const D = DB.D; await D.forget("teams", ourTeam().id); await D.forget("meta", "migrated"); const m = await PCDB.migrateLegacy(D, { setup: sampleSetup() }); await D.put("pitchers", PCDB.newPitcher(m.ourTeamId, { name: "Kept Kid", number: "9" })); window.__n = (await D.all("pitchers")).length; if (window.__n !== 3) throw new Error("setup"); });
    await p.reload(); await ready(p); await tab(p, "roster"); const t = await main(p);
    const names = await p.locator(".pcard .pc-top b").allInnerTexts(); check(names.length === 1 && /Kept Kid/.test(names[0]) && /Sign in/.test(t), "on an older device the untouched samples go, and a pitcher the coach added stays reachable under the sign-in");
    await a.ctx.close(); a = await device(); await tab(a.p, "roster"); await signIn(a.p, "head"); await tab(a.p, "roster");
    check(await a.p.getByRole("button", { name: "Add your first pitcher" }).count() === 1 && await a.p.evaluate(() => DB.pitchers.size) === 0, "a new team starts empty, with Add your first pitcher");
  });

  // four pitchers with their grades confirmed, one (Dan Diaz) without
  await a.p.evaluate(async () => {
    for (const [name, number] of [["Al Avila", "11"], ["Bo Burke", "22"], ["Cy Castellanos-Montgomery", "33"], ["Dan Diaz", "44"]]) {
      const x = PCDB.newPitcher(ourTeam().id, { name, number, hand: "R", pitches: [["Four-seam", "Fastball"], ["Curveball", "Curveball"], ["Changeup", "Changeup"]].map(([ty, nm]) => Object.assign(PCDB.newPitch(ty, { name: nm }), name === "Dan Diaz" ? {} : { strike_grade: 5, strike_confirmed: true })) });
      const s = await dbPut("pitchers", x); DB.pitchers.set(s.id, s);
    }
    await syncNow(true);
  });

  await part("1. Who's pitching", async () => {
    await a.ctx.close(); a = await device(); const p = a.p; await tab(p, "live"); await signIn(p, "head");
    await p.evaluate(() => { S.setup.level = "hs"; S.setup.home = true; S.setup.lineup = "RRLRLRRLR".split("").map((hand, i) => ({ name: `Hitter ${i + 1}`, hand, hitterId: null })); save(); render(); });
    await tab(p, "live"); let t = await main(p);
    check(await p.evaluate(() => S.setup.staffIds.length) === 0, "joining the team puts nobody on today's staff");
    check(/Who's pitching\?/.test(t) && ["#11 Al Avila", "#22 Bo Burke", "#33 Cy", "#44 Dan Diaz"].every((x) => t.includes(x)) && await p.locator('#who-starts [aria-pressed="true"]').count() === 0, "the start screen lists the whole roster by number and name, with nobody chosen");
    check(await p.locator("#start-game").isDisabled(), "and Start waits for a choice");
    await p.evaluate(() => prepGame()); await a.ctx.setOffline(true);
    await p.locator("#who-starts button", { hasText: "Dan Diaz" }).click(); await wait(150);
    check(await p.locator("#start-game").isDisabled() && await p.getByRole("button", { name: "Confirm the suggested grades" }).count() === 1, "one without confirmed strike grades: they're confirmed right there");
    await p.locator("#who-starts button", { hasText: "Bo Burke" }).click(); await wait(150);
    check(await p.evaluate(() => S.setup.staff.map((x) => x.name).join()) === "Bo Burke", "a change of mind leaves only the starter on the staff");
    await p.locator("#start-game").click(); await p.waitForFunction(() => gameStarted() && !!G().call, null, { timeout: 15000 });
    check(await p.evaluate(() => pitcherDef().name) === "Bo Burke", "with no signal, the chosen starter starts");
    const next = async (k) => { const n = await p.evaluate(() => G().pitchNo); await p.keyboard.press(k); await p.waitForFunction((m) => G().pitchNo > m && !!G().call && !document.body.classList.contains("thinking"), n); };
    await next("b"); await next("c");
    const list = async () => { await p.locator(".gs-coach").click(); await wait(150); await p.getByRole("button", { name: "Pitching change", exact: true }).click(); await wait(150); };
    await list(); t = await p.locator("#gs-tray").innerText();
    check(/everyone else/i.test(t) && /Al Avila/.test(t) && /Dan Diaz/.test(t) && /Bo Burke is on the mound/.test(t), "Pitching change opens the same list");
    await p.locator("#gs-tray .who", { hasText: "Dan Diaz" }).click(); await wait(150);
    check(await p.evaluate(() => pitcherDef().name) === "Bo Burke" && await p.getByRole("button", { name: "Bring in Dan Diaz" }).isDisabled(), "not confirmed: he waits for his grades");
    await p.getByRole("button", { name: "Confirm the suggested grades" }).click(); await wait(200); await p.getByRole("button", { name: "Bring in Dan Diaz" }).click();
    await p.waitForFunction(() => pitcherDef().name === "Dan Diaz" && !!G().call, null, { timeout: 8000 });
    check(await p.evaluate(() => S.setup.staff.map((x) => x.name).join()) === "Bo Burke,Dan Diaz", "confirmed there, he comes in and joins today's staff, with a call up");
    await next("b"); await list(); t = await p.locator("#gs-tray").innerText();
    check(/today's staff[\s\S]*Bo Burke[\s\S]*everyone else[\s\S]*Al Avila/i.test(t), "then today's staff is first, everyone else after");
    await p.locator("#gs-tray .who", { hasText: "Cy" }).click(); await p.waitForFunction(() => /^Cy/.test(pitcherDef().name) && !!G().call, null, { timeout: 8000 });
    await p.evaluate(() => undoLast()); await wait(300); check(await p.evaluate(() => pitcherDef().name) === "Dan Diaz", "undo puts the last pitcher back on the mound");
    await p.evaluate(() => toggleStaff(S.setup.staffIds[0])); await wait(150); check(await p.evaluate(() => pitcherDef().name) === "Dan Diaz", "taking another pitcher off the staff doesn't change who's on the mound");
    await list(); await p.locator("#gs-tray .who", { hasText: "Cy" }).click(); await p.waitForFunction(() => /^Cy/.test(pitcherDef().name) && !!G().call, null, { timeout: 8000 });
    await p.waitForFunction(() => !document.body.classList.contains("thinking")); await p.reload(); await p.waitForFunction(() => typeof DB !== "undefined" && DB.ready && DB.warm, null, { timeout: 20000 }); await tab(p, "live"); await wait(500);
    check(await p.evaluate(() => /^Cy/.test(pitcherDef().name) && !!G().call), "a reload with no signal keeps him in, still calling");
    for (const [w, h] of [[1180, 820], [820, 1180], [390, 844], [844, 390]]) {
      await p.setViewportSize({ width: w, height: h }); await wait(250);
      const n = await p.evaluate(() => { const e = document.querySelector(".gs-pn"); if (!e) return null; const r = e.getBoundingClientRect(), o = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { t: e.textContent, w: r.width, seen: r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth && !!o && (e.contains(o) || o.contains(e)), fits: document.documentElement.scrollWidth <= innerWidth }; });
      check(n && /Castellanos/.test(n.t) && n.w > 50 && n.seen && n.fits, `his name is on the game screen at ${w} by ${h} (${JSON.stringify(n)})`);
    }
    await p.setViewportSize({ width: 1180, height: 820 });
    await p.evaluate(async () => { PREP.date = "2020-01-01"; await DB.D.put("meta", PREP); render(); });
    check(await p.locator("#prep-notice").count() === 0, "a game already going doesn't say the iPad isn't ready for offline");
  });

  await part("4. One window, and a way back", async () => {
    const p = a.p; await a.ctx.setOffline(true); await wait(200);
    const back = async () => { await p.evaluate(() => { menuOpen = true; render(); }); await p.locator("#gs-menu .team-page").click(); await wait(400); };
    await back(); check(new URL(p.url()).pathname === "/app/game/" && await p.evaluate(() => gameStarted()), "with no signal, Team page stays in the game");
    await a.ctx.setOffline(false); await wait(300); const n = await p.evaluate(() => G().pitchNo);
    await back(); check(new URL(p.url()).pathname === "/app/game/", "one stray tap during a game doesn't leave it");
    await p.locator("#gs-menu .team-page").click(); await p.waitForURL((u) => !u.pathname.startsWith("/app/game"), { timeout: 10000 });
    check(true, `the second tap goes to the team's page, or its sign-in (${new URL(p.url()).pathname})`);
    await p.goto(SITE + "/app/game/"); await ready(p); check(await p.evaluate((k) => G().pitchNo === k && gameStarted(), n), "and the game is still there afterwards");
    const [pm, gm] = await Promise.all(["/app.webmanifest", "/app/game/manifest.webmanifest"].map(async (u) => (await fetch(SITE + u)).json()));
    check(pm.scope === "/" && pm.start_url === "/app" && pm.display === "standalone" && gm.scope === "/" && gm.start_url === "/app/game/" && gm.display === "standalone", "both icons open full screen and cover the whole site");
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: "allow" }), q = await page(ctx);
    await portal(q, "head"); await q.goto(`${SITE}/app/t/${team}`);
    check(await q.locator('link[rel="manifest"]').getAttribute("href") === "/app.webmanifest" && await q.locator('meta[name="apple-mobile-web-app-capable"], meta[name="mobile-web-app-capable"]').count() > 0, "the portal's pages carry its manifest");
    check(await q.locator('a[href^="/app/game"][target]').count() === 0, "Game app opens in the same window");
    await until(q, async () => (await navigator.serviceWorker.getRegistrations()).filter((r) => r.active).length === 2 && !!(await caches.match("/app/game/")), "both workers and the stored game app");
    await q.goto(`${SITE}/app/t/${team}/roster`); await wait(500);
    const kept = await q.evaluate(async () => { const out = []; for (const c of await caches.keys()) for (const r of await (await caches.open(c)).keys()) out.push(new URL(r.url).pathname); return out; });
    check(kept.length > 0 && kept.every((u) => u.startsWith("/app/game/")), `no portal page is stored on the device (${kept.length} files, all the game app's)`);
    await ctx.setOffline(true); await q.goto(SITE + "/app"); await q.waitForURL(/\/app\/game\/$/, { timeout: 10000 }); await q.waitForFunction(() => typeof DB !== "undefined" && DB.ready, null, { timeout: 15000 });
    check(true, "with no signal, the portal's icon opens the game app, though it was never opened before"); await ctx.close();
  });

  await part("3. Adding a pitcher", async () => {
    const b = await device(); await tab(b.p, "roster"); await signIn(b.p, "pitching"); await tab(b.p, "roster");
    await b.p.getByRole("button", { name: "Add a pitcher", exact: true }).click(); await wait(300);
    await b.p.getByRole("textbox", { name: "Name", exact: true }).first().fill("Eli Added"); await b.p.keyboard.press("Tab"); await wait(300);
    const no = await b.p.evaluate(async () => { await syncNow(true); return (await SYNC.sync.pending()).pitchers || 0; });
    check((await roster()).includes("Eli Added") && !no, "a pitching coach's new pitcher is on the server");
    check(await b.p.getByRole("button", { name: "Remove pitcher" }).count() === 0 && /Ask your head coach to remove/.test(await main(b.p)), "removing one is the head coach's, and it says so"); await b.ctx.close();
    const c = await device(); await tab(c.p, "roster"); await signIn(c.p, "caller"); await tab(c.p, "roster");
    check(await c.p.getByRole("button", { name: /^Add (a|your first) pitcher$/ }).count() === 0 && /Ask your head coach to add a pitcher/.test(await main(c.p)), "a pitch caller sees who can, not a button that fails"); await c.ctx.close();
    for (const who of ["pitching", "caller"]) {
      const ctx = await browser.newContext(), q = await page(ctx); await portal(q, who); await q.goto(`${SITE}/app/t/${team}/roster`); await q.getByRole("heading", { level: 1 }).waitFor();
      const form = q.getByRole("form", { name: "Add pitchers" });
      if (who === "caller") check(await form.count() === 0 && /Ask your head coach to add a pitcher/.test(await main(q)), "in the portal, a pitch caller sees who can");
      else { await form.getByLabel(/Paste your pitchers/).fill("55 Fay Portal"); await form.getByRole("button", { name: "Add pitchers" }).click(); await q.waitForURL(/\?/, { timeout: 10000 });
        check((await roster()).includes("Fay Portal"), "in the portal, a pitching coach adds one"); check(await q.getByRole("form", { name: "Invite a coach" }).count() === 0, "inviting coaches is still the head coach's"); }
      await ctx.close();
    }
  });

  await part("5. The sign-in pages, in WebKit", async () => {
    const wk = await webkit.launch();
    try {
      const ctx = await wk.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), q = await page(ctx);
      for (const u of ["/login", "/login?mode=signup", "/login/reset"]) for (const [w, h] of [[1180, 820], [820, 1180], [1180, 420]]) {
        await q.setViewportSize({ width: w, height: h }); await q.goto(SITE + u); await q.locator("input").first().focus(); await wait(80);
        const r = await q.evaluate(() => { const m = document.querySelector('a[aria-label="PitchIQ home"]'), x = m && m.getBoundingClientRect(); return { bar: document.querySelectorAll(".pq-bar").length, mark: !!m && m.getAttribute("href") === "/" && x.x < 60 && x.y + scrollY < 60 && /PitchIQ/.test(m.innerText) }; });
        check(r.bar === 0 && r.mark, `${u} at ${w} by ${h}: no bar, and a PitchIQ mark at the top left that goes home`);
      }
      await q.setViewportSize({ width: 1180, height: 820 }); await portal(q, "head");
      for (const u of ["/app", `/app/t/${team}`, `/app/t/${team}/roster`, `/app/t/${team}/games`, "/app/start", "/"]) {
        await q.setViewportSize({ width: 1180, height: 420 }); await q.goto(SITE + u); await q.locator(".pq-bar-in, header").first().waitFor(); await wait(300); const f = q.locator("main input:not([type=hidden]), main textarea").last(); if (await f.count()) await f.focus().catch(() => {}); await wait(200);
        const h = await q.evaluate(() => { const b = document.querySelector(".pq-bar-in, header"); return b ? Math.round(b.getBoundingClientRect().height) : 0; });
        check(h >= 50, `${u}: the bar keeps its height with the window as short as the keyboard leaves it (${h})`);
      }
      await q.goto(`${SITE}/app/t/${team}`); await until(q, async () => (await navigator.serviceWorker.getRegistrations()).some((r) => r.active && r.active.scriptURL.endsWith("/portal-sw.js")), "the portal's worker in WebKit");
      check(true, "the portal's no-signal worker turns on in WebKit, the iPad's browser engine");
    } finally { await wk.close(); }
  });

  check(!errs.length, `no page errors${errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""}`);
  await browser.close(); web.kill(); await db.end();
  console.log(fails ? `\n${fails} iPad round 1 check(s) FAILED` : "\nall iPad round 1 checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
