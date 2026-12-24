/*
 * iPad fixes, round 2 (Dec 24, 2026), on the built site and the local Supabase, with slow and lost answers:
 *   1  picking a team: while it downloads the screen says so and nothing can be tapped; a failure says why, with Try again;
 *      Start a team asks for a name and a second tap; no try, however unlucky, makes a second organization
 *   2  one sign-in: the portal's Game app button signs that person in on that team, once, for two minutes; the device never
 *      switches team or account quietly; no signal opens the last person's app; signing out of one says how the other stands
 *   3  the results: bigger, each its colour, the last pitch beside the count, the score kept, nothing cut off
 * Makes its own accounts and teams, so it doesn't reset the database. Not covered: a real iPad.
 * Run from the repo root after `npm run build` in web/, with the local Supabase running: node web/tests/ipad_round2_e2e.js
 */
const { chromium, webkit } = require("playwright");
const { Client } = require("pg");
const path = require("path"), crypto = require("crypto"), { execFileSync } = require("child_process"), { serve } = require("./serve");
const ROOT = path.join(__dirname, "../.."), PORT = 3236, SITE = `http://localhost:${PORT}`;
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
  const tag = Date.now().toString(36), PASS = "test-pass-1234", mail = (n) => `r2-${n}-${tag}@test.local`, id = {}, tok = {};
  await Promise.all(["head", "helper", "third", "solo"].map(async (n) => {
    id[n] = (await http("/auth/v1/admin/users", { key: S.SECRET_KEY, body: { email: mail(n), password: PASS, email_confirm: true } })).id;
    tok[n] = (await http("/auth/v1/token?grant_type=password", { body: { email: mail(n), password: PASS } })).access_token;
  }));
  const rpc = (who, fn, body) => http(`/rest/v1/rpc/${fn}`, { token: tok[who], body });
  const makeTeam = async (name) => {
    const org = await rpc("head", "pc_create_org", { name, level: "hs" }), team = await rpc("head", "pc_create_team", { org, name, level: "hs", timezone: "America/New_York", join_as: "head" });
    await db.query("update public.organizations set billing_status = 'active' where id = $1", [org]); await db.query("update public.programs set status = 'active' where id = $1", [team]);
    for (const n of ["helper", "third"]) await db.query("insert into public.members (program_id, user_id, role) values ($1, $2, 'pitching')", [team, id[n]]);
    const now = Date.now(), ours = `tea_${tag}${name[0].toLowerCase()}00000000000000`;
    await rpc("head", "pc_push", { p: team, tbl: "teams", rows: [{ id: ours, name, isOurs: true, level: "hs", createdAt: now, updatedAt: now }] });
    await rpc("head", "pc_push", { p: team, tbl: "pitchers", rows: ["Al", "Bo"].map((f, i) => ({ id: `pit_${tag}${name[0].toLowerCase()}${i}0000000000000`, teamId: ours, name: `${f} ${name.split(" ")[0]}`, number: String(11 + i), hand: "R", kindsV: 11, createdAt: now, updatedAt: now, pitches: ["Four-seam", "Curveball", "Changeup"].map((t, k) => ({ id: `pt_${i}${k}`, type: t, name: ["Fastball", "Curveball", "Changeup"][k], kind: ["FB", "CB", "CH"][k], shape: ["rides", "", "fade"][k], grade: 50, command: 50, feel: 50, strike_grade: 5, strike_confirmed: true, active: true })) })) });
    return team;
  };
  const A = `Alder High ${tag}`, B = `Birch High ${tag}`, teamA = await makeTeam(A), teamB = await makeTeam(B);
  const orgs = async (who) => (await db.query("select name from public.organizations where owner_id = $1 order by created_at", [id[who]])).rows.map((r) => r.name);
  const teams = async (who) => (await db.query("select t.name from public.programs t join public.organizations o on o.id = t.org_id where o.owner_id = $1", [id[who]])).rows.map((r) => r.name);

  const web = serve(PORT, { SUPABASE_URL: S.API_URL, SUPABASE_PUBLISHABLE_KEY: S.PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY: S.SECRET_KEY }, { stdio: ["ignore", "ignore", "pipe"] });
  await web.ready();
  const browser = await chromium.launch(), errs = [];
  const part = async (name, fn) => { try { await fn(); } catch (e) { check(false, `${name}: ${String(e.message || e).split("\n")[0]}`); } };
  const page = async (ctx) => { const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", (e) => { if (!/(portal-sw\.js|_rsc=\S+) due to access control/.test(String(e)))   /* WebKit: what was still loading when the page was left */  errs.push(String(e)); }); return p; };
  const ready = (p) => p.waitForFunction(() => typeof DB !== "undefined" && DB.ready && SYNC.checked && SYNC.cfg && SYNC.cfg.managed && !(typeof JOIN !== "undefined" && JOIN.busy), null, { timeout: 25000 });
  // the first visit reloads once, when the offline worker takes over: let that pass
  const settled = async (p) => { await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {}); await wait(700); await ready(p); };
  const device = async (eng = browser) => { const ctx = await eng.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: "allow", hasTouch: true }); return { ctx, p: await page(ctx) }; };
  const app = async () => { const d = await device(); await d.p.goto(SITE + "/app/game/"); await settled(d.p); return d; };
  const main = (p) => p.locator("main").innerText();
  const signIn = async (p, who) => { await p.locator("#sync-email").fill(mail(who)); await p.locator("#sync-pass").fill(PASS); await p.locator("main").getByRole("button", { name: "Sign in", exact: true }).click(); };
  const teamBtn = (p, name) => p.locator("main .staffpick").getByRole("button", { name: new RegExp(name) });
  const portal = async (p, who) => {
    await p.goto(SITE + "/login?next=/app"); const f = p.locator("form", { has: p.locator('input[autocomplete="current-password"]') }).first();
    await f.locator('input[name="email"]').fill(mail(who)); await f.locator('input[type="password"]').fill(PASS); await f.locator('button[type="submit"]').first().click(); await p.waitForURL((u) => u.pathname.startsWith("/app"), { timeout: 15000 });
  };
  const gameApp = async (p, team) => { await p.goto(`${SITE}/app/t/${team}`); await p.locator(".pq-tiles").getByRole("link", { name: "Game app" }).click(); await p.waitForURL((u) => u.pathname === "/app/game/", { timeout: 15000 }); await settled(p); };
  const st = (p) => p.evaluate(async () => ({ who: SYNC.authSession && SYNC.authSession.email, team: (SYNC.cfg && SYNC.cfg.programId) || null, bound: ((await DB.D.get("meta", "boundProgram")) || {}).programId || null, ours: (await DB.D.all("teams")).filter((x) => x.isOurs).map((x) => x.name), pitchers: rosterPitchers().map((x) => x.name), msg: PORTAL.msg }));
  const pulls = "**/rest/v1/rpc/pc_pull", tappable = (p) => p.evaluate(() => [...document.querySelectorAll("button, a, input, select")].filter((e) => !e.disabled && e.getClientRects().length).map((e) => e.textContent.trim()));

  // ---- 1
  const one = () => part("1. While a team downloads", async () => {
    const { ctx, p } = await app(); let slow = 1200; await ctx.route(pulls, async (r) => { await wait(slow); await r.continue().catch(() => {}); });
    await signIn(p, "head"); await teamBtn(p, A).waitFor();
    const order = await p.evaluate(() => { const t = document.querySelector("main .staffpick .choice:not(:empty)"), s = document.getElementById("start-team"); return !!(t && s) && s.classList.contains("text") && !!(t.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING); });
    check(order, "1. his teams come first, and Start a team is a small link under them");
    await teamBtn(p, A).click(); await wait(400);
    const t = await main(p), can = await tappable(p);
    check(t.includes(`Getting ${A}…`), "1. the screen says Getting the team while it downloads"); check(!can.length, `1. and nothing on it can be tapped (${can.slice(0, 6).join(", ")})`);
    await p.evaluate(() => startProgram("Sneaky").catch(() => {})); await wait(300);
    await p.getByRole("button", { name: "Start a team" }).click({ timeout: 500 }).catch(() => {});
    slow = 0; await p.waitForFunction((x) => SYNC.cfg.programId === x && !SYNC.busy, teamA, { timeout: 25000 });
    const s = await st(p); check((await orgs("head")).join() === [A, B].join(), `1. Start a team during a download makes no organization (${(await orgs("head")).length})`);
    check(s.team === teamA && s.bound === teamA && s.ours.join() === A && s.pitchers.length === 2, `1. the device is set to the team whose data it holds (${JSON.stringify(s.ours)})`); await ctx.close();
  });
  const failing = () => part("1. A download that fails", async () => {
    const { ctx, p } = await app(); let n = 0, mode = "half"; await ctx.route(pulls, (r) => (mode === "half" && ++n > 3 ? r.abort() : r.continue()));
    await signIn(p, "head"); await teamBtn(p, A).click(); await p.locator("#join-failed").waitFor();
    const t = await main(p); check(/didn't come down/.test(t) && /couldn't be reached/.test(t) && await p.getByRole("button", { name: "Try again" }).count() === 1, "1. a download cut off halfway says why, with Try again");
    await p.getByRole("button", { name: "Go back" }).click(); await teamBtn(p, B).waitFor(); let s = await st(p);
    check(!s.bound && !s.team && !s.pitchers.length && !s.ours.includes(A), `1. Go back leaves nothing of that team on the device (${JSON.stringify(s.ours)})`);
    n = 0; await teamBtn(p, B).click(); await p.locator("#join-failed").waitFor(); mode = "ok"; await p.getByRole("button", { name: "Try again" }).click();
    await p.waitForFunction((x) => SYNC.cfg.programId === x && !SYNC.busy, teamB, { timeout: 15000 }); s = await st(p);
    check(s.bound === teamB && s.ours.join() === B && s.pitchers.length === 2, `1. Try again gets the other team whole, with no placeholder left to go up (${JSON.stringify(s.ours)})`);
    const up = (await db.query("select doc->>'name' as n from public.teams where program_id = $1", [teamB])).rows.map((r) => r.n); check(up.join() === B, `1. and the server still has only its own team record (${up.join()})`); await ctx.close();
  });
  const starting = () => part("1. Start a team", async () => {
    const { ctx, p } = await app(), NAME = `Cedar Travel ${tag}`; await signIn(p, "solo"); const first = p.locator("#start-team"); await first.waitFor();
    check(!(await first.getAttribute("class")).includes("text"), "1. an account on no team sees Start a team as a button"); await first.click(); await wait(200);
    check((await orgs("solo")).length === 0 && await p.locator("#start-team-make").isDisabled() && /paid for before it can call games/.test(await main(p)), "1. one tap makes nothing: it asks for a name, and says it has to be paid for");
    await p.locator("#start-team-name").fill(NAME); let lost = 2;   // the first answers get lost on the way back, though the server did it
    const lose = async (r) => { const a = await r.fetch(); if (lost-- > 0) await r.abort(); else await r.fulfill({ response: a }); };
    await ctx.route("**/rest/v1/rpc/pc_create_org", async (r) => { await wait(300); await lose(r); }); await ctx.route("**/rest/v1/rpc/pc_create_team", lose);
    await p.locator("#start-team-make").dblclick();
    await p.locator("#join-failed").waitFor(); await p.getByRole("button", { name: "Try again" }).click(); await wait(500); await p.locator("#join-failed").waitFor(); await p.getByRole("button", { name: "Try again" }).click();
    await p.waitForFunction(() => SYNC.cfg.programId && !SYNC.busy, null, { timeout: 15000 });
    const o = await orgs("solo"), t = await teams("solo"); check(o.join() === NAME && t.join() === NAME, `1. two quick taps and two lost answers still make one organization and one team, by his name (${o.length}, ${t.length})`);
    check((await st(p)).ours.join() === NAME, "1. the team on the device has that name too"); await ctx.close();
  });

  // ---- 2
  const hop = (eng, name) => part(`2. One sign-in, ${name}`, async () => {
    const { ctx, p } = await device(eng); await portal(p, "head"); let link = ""; p.on("response", (r) => { if (/\/t\/[^/]+\/open$/.test(r.url())) link = r.headers().location || link; });
    await gameApp(p, teamA); await p.waitForFunction((x) => SYNC.cfg.programId === x && !SYNC.busy, teamA, { timeout: 20000 }); const s = await st(p);
    check(s.who === mail("head") && s.team === teamA && s.pitchers.length === 2 && /Who's pitching/.test(await main(p)), `2. ${name}: Game app opens signed in as the same person, on that team, at Who's pitching`);
    check(!/pq=|@|pass/i.test(p.url()) && /#pq=[0-9a-f]+$/.test(link) && !link.includes("@"), `2. ${name}: nothing is left in the address, and the link names nobody`);
    if (eng !== browser) { await ctx.close(); return; }
    const again = await device(); await again.p.goto(SITE + link); await settled(again.p); check(!(await st(again.p)).who && /expired/.test(await main(again.p)), "2. the same link a second time signs nobody in"); await again.ctx.close();
    // an unused link, three minutes old
    const key = crypto.createHash("sha256").update("pitchiq-handoff:" + S.SECRET_KEY).digest(), hash = (await http("/auth/v1/admin/generate_link", { key: S.SECRET_KEY, body: { type: "magiclink", email: mail("helper") } })).hashed_token;
    const box = (at) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", key, iv), b = Buffer.concat([c.update(JSON.stringify({ hash, user: id.helper, email: mail("helper"), at })), c.final()]); return Buffer.concat([iv, c.getAuthTag(), b]).toString("hex"); };
    const ask = async (at) => (await fetch(SITE + "/api/handoff", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pq: box(at) }) })).status;
    check(await ask(Date.now() - 181000) === 410 && await ask(Date.now()) === 200, "2. an unused link is dead after two minutes");
    // the device holds team A, with a change that hasn't gone up: team B's button changes nothing
    await ctx.route("**/rest/v1/rpc/pc_push", (r) => r.abort());
    await p.evaluate(async () => { const x = rosterPitchers()[0]; x.notes = "unsent"; await dbPut("pitchers", x); });
    await gameApp(p, teamB); let t = await main(p), q = await st(p);
    check(q.team === teamA && q.bound === teamA && q.who === mail("head") && t.includes(`holds ${A}'s data`) && /hasn't gone up yet/.test(t) && /start this iPad fresh/.test(t), "2. a device holding another team keeps it, unsent change and all, and says what to do");
    // another coach on the same team, with this one's change still waiting
    const swap = async (who) => { await ctx.clearCookies(); await portal(p, who); await gameApp(p, teamA); return [await main(p), await st(p)]; };
    [t, q] = await swap("helper"); check(q.who === mail("head") && t.includes(mail("head")) && /hasn't gone up yet/.test(t), "2. another coach's sign-in doesn't take over while changes wait, and it says whose they are");
    await ctx.unroute("**/rest/v1/rpc/pc_push"); await p.evaluate(() => syncNow(true));
    [t, q] = await swap("helper"); check(q.who === mail("helper") && t.includes(`Now signed in as ${mail("helper")}`) && q.pitchers.length === 2, "2. once they're up he's signed in, and it says who it was before");
    const noteUp = (await db.query("select count(*)::int as n from public.pitchers where program_id = $1 and doc->>'notes' = 'unsent'", [teamA])).rows[0].n; check(noteUp === 1, "2. and the change that waited is on the server");
    // no signal, days later: the last person
    await p.evaluate(async () => { const s = await DB.D.get("meta", "auth"); s.expiresAt = Date.now() - 864e5; await DB.D.put("meta", s); }); await ctx.setOffline(true);
    await p.goto(SITE + `/app/t/${teamA}/open`).catch(() => {}); await p.waitForURL((u) => u.pathname === "/app/game/", { timeout: 10000 }); await p.waitForFunction(() => typeof DB !== "undefined" && DB.ready && SYNC.checked, null, { timeout: 15000 });
    q = await st(p); check(q.who === mail("helper") && q.team === teamA && /Who's pitching/.test(await main(p)), "2. with no signal it opens with whoever was signed in last"); await ctx.setOffline(false);
    // signing out of one, then the other
    await p.goto(`${SITE}/app`); await p.getByRole("button", { name: "Sign out" }).first().click(); await p.waitForURL(/\/login/); await p.getByText(/game app here/).waitFor();
    check((await p.locator("body").innerText()).includes(`still signed in as ${mail("helper")}`), "2. signing out of the team pages says the game app is still signed in, and as whom");
    await p.goto(SITE + "/app/game/"); await ready(p); const alive = await p.evaluate(async () => { const s = await DB.D.get("meta", "auth"); s.expiresAt = 0; await DB.D.put("meta", s); return !!(await syncNow(true)); }); check(alive, "2. and it really is: it still renews its sign-in and syncs");
    await portal(p, "head"); await p.goto(SITE + "/app/game/"); await ready(p);
    const out = async () => { await p.evaluate(() => { S.view = "setup"; render(); }); await p.locator("main").getByRole("button", { name: "Sign out", exact: true }).click(); await p.waitForFunction(() => /team pages/.test((document.getElementById("signed-out") || {}).textContent || "")); return p.locator("#signed-out").first().innerText(); };
    check((await out()).includes(`still signed in as ${mail("head")}`), "2. signing out of the game app says the team pages are still signed in, and as whom");
    await p.goto(`${SITE}/app`); await p.getByRole("button", { name: "Sign out" }).first().click(); await p.waitForURL(/\/login/); await p.getByText("The game app here is signed out too").waitFor(); check(true, "2. with both signed out, it says so");
    await p.goto(`${SITE}/app/t/${teamA}/open`); const f = p.locator("form", { has: p.locator('input[autocomplete="current-password"]') }).first();
    await f.locator('input[name="email"]').fill(mail("head")); await f.locator('input[type="password"]').fill(PASS); await f.locator('button[type="submit"]').first().click();
    await p.waitForURL((u) => u.pathname === "/app/game/", { timeout: 15000 }); await settled(p); q = await st(p); check(q.who === mail("head") && q.team === teamA, "2. Game app with the website's sign-in run out: one sign-in there, and the game app opens signed in"); await ctx.close();
  });
  const midGame = () => part("2. Mid-game", async () => {
    const { ctx, p } = await device(); await portal(p, "third"); await gameApp(p, teamA); await p.waitForFunction((x) => SYNC.cfg.programId === x && !SYNC.busy, teamA, { timeout: 20000 });
    await p.evaluate(() => { S.setup.level = "hs"; S.setup.home = true; S.setup.lineup = "RRLRLRRLR".split("").map((hand, i) => ({ name: `Hitter ${i + 1}`, hand, hitterId: null })); save(); render(); });
    await p.locator("#who-starts button").first().click(); await p.locator("#start-game").click(); await p.waitForFunction(() => gameStarted() && !!G().call, null, { timeout: 20000 }).catch(async (e) => { console.log("     (no call:", (await main(p)).slice(0, 400), ")"); throw e; });
    const pitch = async (k) => { const n = await p.evaluate(() => G().pitchNo); await p.locator(".gs-results .key", { hasText: k }).click(); await p.waitForFunction((m) => G().pitchNo > m && !!G().call && !document.body.classList.contains("thinking"), n); };
    await pitch("Ball"); await pitch("Called strike"); await p.evaluate(() => { G().us = 12; G().them = 10; save(); render(); }); const at = await p.evaluate(() => G().pitchNo);
    await gameApp(p, teamA); check(await p.evaluate((n) => gameStarted() && G().pitchNo === n && G().log.length === 2, at), "2. Game app during a game goes straight back to it, same count");
    await gameApp(p, teamB); check(await p.evaluate((n) => gameStarted() && G().pitchNo === n, at) && /game is going on it/.test(await main(p)), "2. another team's button leaves the game alone, and says to end it first");
    await p.evaluate(() => { PORTAL.msg = null; render(); });
    // ---- 3
    for (const [w, h, min] of [[1180, 820, 110], [1180, 740, 90], [1133, 744, 90], [1080, 810, 110], [1024, 768, 95], [1024, 698, 75], [820, 1180, 110], [744, 1133, 110], [768, 1024, 90], [390, 844, 60], [844, 390, 60]]) {
      await p.setViewportSize({ width: w, height: h }); await wait(250);
      const r = await p.evaluate(() => {
        const seen = (e) => { if (!e) return false; const q = e.getBoundingClientRect(); return q.width > 0 && q.left >= 0 && q.right <= innerWidth + 0.5 && q.top >= 0 && q.bottom <= innerHeight + 0.5 && e.scrollWidth <= e.clientWidth + 1; };
        const strip = document.querySelector(".gs-strip"), s = strip.getBoundingClientRect(), inStrip = (e) => { const q = e.getBoundingClientRect(); return seen(e) && q.top >= s.top && q.bottom <= s.bottom; };
        const last = document.querySelector(".gs-last"), score = document.querySelector(".gs-score"), keys = [...document.querySelectorAll(".gs-results .key")], phone = !!document.querySelector(".gs.phone");
        const boxes = phone ? [] : [...document.querySelectorAll(".gs-main, .gs-rail, .port .gs-cols, .gs-zone")];
        return { last: last && last.innerText.replace(/\s+/g, " "), lastIn: !!last && inStrip(last), px: last ? parseFloat(getComputedStyle(last.querySelector("b")).fontSize) : 0, score: score && score.textContent, scoreIn: !!score && inStrip(score), order: keys.map((k) => k.textContent).join(), keysIn: keys.every(seen), h: Math.min(...keys.map((k) => k.getBoundingClientRect().height)),
          colours: new Set(keys.map((k) => getComputedStyle(k).backgroundColor)).size, cut: boxes.filter((b) => b.scrollHeight > b.clientHeight + 1).map((b) => b.className), side: document.documentElement.scrollWidth > innerWidth };
      });
      check(/^Last pitch: .+ Called strike$/.test(r.last || "") && r.lastIn && r.px >= 22 && r.score === "Us 12 · Them 10" && r.scoreIn && r.order === "Ball,Called strike,Swinging strike,Foul,In play" && r.keysIn && r.h >= min && r.colours === 4 && !r.cut.length && !r.side, `3. ${w} by ${h}: the last pitch and the score at the top, big results in the same order, nothing cut off (${JSON.stringify(r)})`);
    }
    await ctx.close();
  });
  const wk = await webkit.launch();
  // each part has its own device, so they run side by side
  await Promise.all([(async () => { await one(); await failing(); await starting(); })(), (async () => { await hop(browser, "Chromium"); await hop(wk, "WebKit"); })(), midGame()]);
  await wk.close();
  check(!errs.length, `no page errors${errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""}`);
  await browser.close(); web.kill(); await db.end();
  console.log(fails ? `\n${fails} iPad round 2 check(s) FAILED` : "\nall iPad round 2 checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
