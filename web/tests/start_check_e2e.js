/*
 * Go-live fix 1: starting a game needs a signed-in member of a paid-up team, checked once, right before the game starts.
 * CALL_DAYS (3) after the start its calls stop until the team passes the check again; entering, ending and syncing go on.
 * Drives the production game app (/app/game/, the built shell) against the local Supabase and the built site.
 * It makes its own accounts and teams, so it doesn't reset the database.
 * Run from the repo root after `npm run build` in web/, with the local Supabase running:
 *   node web/tests/start_check_e2e.js
 */
const { chromium } = require("playwright");
const { Client } = require("pg");
const fs = require("fs"), path = require("path"), { spawn, execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "../.."), WEB = path.join(__dirname, ".."), PORT = 3231, SITE = `http://localhost:${PORT}`;
let fails = 0;
const check = (ok, msg) => { console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString());
  if (!/127\.0\.0\.1|localhost/.test(S.API_URL)) throw new Error("refusing to run against a non-local Supabase: " + S.API_URL);
  const API = S.API_URL, PUB = S.PUBLISHABLE_KEY, SECRET = S.SECRET_KEY, tag = Date.now().toString(36);
  const db = new Client({ connectionString: S.DB_URL }); await db.connect();
  const http = async (url, { key = PUB, token, body }) => {
    const res = await fetch(API + url, { method: "POST", headers: { apikey: key, authorization: `Bearer ${token || key}`, "content-type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => null); if (!res.ok) throw new Error(`${url}: ${res.status} ${JSON.stringify(json)}`); return json;
  };
  const PASS = "test-pass-1234", mail = (n) => `${n}-${tag}@test.local`, tokens = {};
  for (const n of ["coach", "viewer"]) {
    await http("/auth/v1/admin/users", { key: SECRET, body: { email: mail(n), password: PASS, email_confirm: true } });
    tokens[n] = (await http("/auth/v1/token?grant_type=password", { body: { email: mail(n), password: PASS } })).access_token;
  }
  const rpc = (who, fn, body) => http(`/rest/v1/rpc/${fn}`, { token: tokens[who], body });
  const NAME = `Gate High ${tag}`;
  const org = await rpc("coach", "pc_create_org", { name: NAME, level: "hs" });
  const team = await rpc("coach", "pc_create_team", { org, name: NAME, level: "hs", timezone: "America/New_York", join_as: "head" });
  const pay = async (on) => {
    await db.query("update public.organizations set billing_status = $2 where id = $1", [org, on ? "active" : "locked"]);
    await db.query("update public.programs set status = $2 where id = $1", [team, "active"]);
  };
  const served = async (gid) => +(await db.query("select count(*) n from public.events where program_id = $1 and game_id = $2 and type = 'pitch'", [team, gid])).rows[0].n;

  const web = spawn(process.execPath, [path.join(WEB, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT), "-H", "localhost"], {
    cwd: WEB, env: { ...process.env, SUPABASE_URL: API, SUPABASE_PUBLISHABLE_KEY: PUB, SUPABASE_SERVICE_ROLE_KEY: SECRET, NODE_ENV: "production" }, stdio: ["ignore", "ignore", "pipe"] });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(SITE + "/login")).ok) break; } catch {} await wait(500); }
  const browser = await chromium.launch(), errs = [];
  const device = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 900 }, serviceWorkers: "allow" });
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", (e) => errs.push(String(e)));
    await p.goto(SITE + "/app/game/"); await ready(p);
    await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
    await ready(p); await p.waitForFunction(() => typeof SYNC !== "undefined" && SYNC.cfg && SYNC.cfg.managed, null, { timeout: 10000 }).catch(() => {});
    return { ctx, p };
  };
  const ready = (p) => p.waitForFunction(() => typeof DB !== "undefined" && DB.ready && DB.warm, null, { timeout: 20000 });
  const tab = (p, n) => p.evaluate((v) => { S.view = v; menuOpen = false; coachOpen = false; save(); render(); }, n);
  const main = (p) => p.locator("main").innerText();
  const signIn = async (p, who) => {
    await p.locator("#sync-email").fill(mail(who)); await p.locator("#sync-pass").fill(PASS);
    await p.locator("main").getByRole("button", { name: "Sign in" }).click();
    await p.getByRole("button", { name: new RegExp(NAME) }).click({ timeout: 10000 });
    await p.waitForFunction(() => SYNC.cfg && SYNC.cfg.programId && !SYNC.busy, null, { timeout: 15000 });
  };
  // a full high school setup: the screens that make it have their own tests
  const setUp = (p) => p.evaluate(async () => {
    const x = PCDB.newPitcher(ourTeam().id, { name: "Gate Tester", hand: "R", pitches: [["Four-seam", "Fastball"], ["Curveball", "Curveball"], ["Changeup", "Changeup"]].map(([t, nm]) => Object.assign(PCDB.newPitch(t, { name: nm }), { strike_grade: 3, strike_confirmed: true })) });
    const s = await dbPut("pitchers", x); DB.pitchers.set(s.id, s);
    S.setup.level = "hs"; S.setup.home = true; S.setup.staffIds = [s.id]; attachStaff();
    S.setup.lineup = "RRLRLRRLR".split("").map((hand, i) => ({ name: `Hitter ${i + 1}`, hand, hitterId: null }));
    save(); render(); return v14Blockers().map((b) => b.text);
  });
  const st = (p) => p.evaluate(() => ({ call: !!G().call, n: G().pitchNo, dbId: G().dbId || null, inning: G().inning, over: !!G().inningOver }));
  const tryCall = (p) => p.evaluate(() => { S.view = "live"; render(); makeCall(); render(); return { call: !!G().call, dbId: G().dbId || null }; });
  const start = async (p) => { await tab(p, "live"); await p.locator("#start-game").click({ timeout: 5000 }).catch(() => {}); await p.waitForFunction(() => typeof START === "undefined" || !START.busy, null, { timeout: 15000 }).catch(() => {}); await wait(400); return st(p); };
  const pitch = async (p, k) => { const n = (await st(p)).n; await p.keyboard.press(k); await p.waitForFunction((m) => G().pitchNo > m || G().inningOver, n, { timeout: 5000 }).catch(() => {}); await wait(120); };
  const strikeouts = async (p) => { for (let i = 0; i < 9; i++) await pitch(p, "c"); };

  try {
    console.log("1. Signed out");
    const a = await device();
    await tab(a.p, "live");
    let r = await tryCall(a.p); await a.p.keyboard.press("c"); await wait(200);
    const s1 = await st(a.p);
    check(!r.call && !s1.dbId && s1.n === 0, `no call and nothing recorded (${JSON.stringify(s1)})`);
    check(await a.p.locator("#sync-email").count() === 1 && /Sign in/.test(await main(a.p)), "the Game screen shows the sign-in form");
    const v13 = await browser.newContext({ serviceWorkers: "block" });
    await v13.addInitScript(() => { window.PC_V13_LEVELS = true; });
    const vp = await v13.newPage(); await vp.goto(SITE + "/app/game/"); await ready(vp);
    check(!(await tryCall(vp)).call, "the older test switch (PC_V13_LEVELS) doesn't get a call either"); await v13.close();
    const page = await (await fetch(SITE + "/app/game/")).text(), dist = fs.readFileSync(path.join(ROOT, "app/dist/pitch-caller.html"), "utf8");
    check(/PC_TEST_ONLY/.test(dist) && !/PC_TEST_ONLY/.test(page) && /const START_CHECK_OFF = false;/.test(page), "the test-only way in is in the test build and not in the page the site serves");

    console.log("2. Signed in, team not paid");
    await signIn(a.p, "coach");
    const blk = await setUp(a.p); if (blk.length) throw new Error("setup: " + blk.join(" "));
    let s = await start(a.p), t = await main(a.p);
    check(!s.call && !s.dbId && /isn.t paid up/.test(t), `no call, and it says why (${(t.match(/[^\n]*isn.t paid up[^\n]*/) || [""])[0]})`);
    check(await a.p.locator('main a[href="/app/billing"]').count() === 1, "with a link to billing");

    console.log("3. Paid: it starts, and payment never matters again for that game");
    await pay(true);
    s = await start(a.p); check(s.call, "paid: the first call is up");
    await pitch(a.p, "b");
    await pay(false);
    s = await st(a.p); check(s.call && s.n === 1, "locked after the first pitch: the next call is up");
    await a.p.reload(); await ready(a.p); await tab(a.p, "live"); s = await st(a.p);
    check(s.call && s.n === 1, "still calling after a reload on the locked team");
    await a.ctx.setOffline(true); await a.p.reload(); await ready(a.p); await tab(a.p, "live"); s = await st(a.p);
    check(s.call, "and after a reload with no signal");
    await strikeouts(a.p); s = await st(a.p); check(s.over, "the first inning ends");
    await a.p.getByRole("button", { name: /^Take the field for the/ }).click(); await wait(300);
    s = await st(a.p); check(s.call && s.inning === 2, "the second inning has its calls");
    await a.p.evaluate(() => { for (let i = 0; i < 1; i++) undoLast(); }); await wait(200);
    await a.p.evaluate(() => { S.view = "live"; render(); }); check((await st(a.p)).dbId === s.dbId, "undo keeps the game started");

    console.log("4. Its pitches stay on the device and sync once the team is paid");
    await a.ctx.setOffline(false); await wait(300);
    const gid = (await st(a.p)).dbId;
    const local = await a.p.evaluate(async (g) => (await DB.D.byIndex("events", "gameId", g)).filter((e) => PCDB.isPitch(e) && !e.deletedAt).length, gid);
    const r1 = await a.p.evaluate(async () => { const x = await syncNow(true); return { locked: x && x.locked, pending: (await SYNC.sync.pending()).events }; });
    check(r1.locked && r1.pending >= local && await served(gid) === 0, `locked: ${local} pitches kept on the device, none on the server`);
    await a.p.evaluate(() => endGame()); await wait(400);
    s = await start(a.p); check(!s.call && /isn.t paid up/.test(await main(a.p)), "the next game needs its own start, and is refused");
    await pay(true); await a.p.evaluate(() => syncNow(true)); await wait(300);
    check(await served(gid) === local && local > 5, `paid again: all ${local} are on the server (${await served(gid)})`);

    console.log("5. No signal at the start");
    await a.ctx.setOffline(true);
    s = await start(a.p); t = await main(a.p);
    check(!s.call && /needs a signal once to start/.test(t), "with no check today it says it needs a signal once");
    await a.ctx.setOffline(false); await wait(300);
    await a.p.evaluate(() => prepGame()); const prep = await a.p.evaluate(() => PREP);
    check(prep.ready && prep.checks.some((c) => /paid up/.test(c.text) && c.ok), "Get ready for offline checks that the team is paid up");
    await a.ctx.setOffline(true);
    await a.p.evaluate(() => prepGame());   // tapped again at the field: it can't undo the morning's
    s = await start(a.p); check(s.call, "after Get ready earlier today, a game starts with no signal");
    await pitch(a.p, "b"); await a.p.evaluate(() => endGame()); await wait(300);
    await a.p.evaluate(async () => { PREP.date = "2020-01-01"; await DB.D.put("meta", PREP); render(); });
    s = await start(a.p); check(!s.call && /needs a signal once/.test(await main(a.p)), "yesterday's Get ready doesn't count");
    await a.p.evaluate(async () => { PREP.date = todayT(); await DB.D.put("meta", PREP); });
    await a.ctx.setOffline(false); await wait(300); await pay(false);
    s = await start(a.p); check(!s.call, "(online, locked since: refused)");
    await a.ctx.setOffline(true); s = await start(a.p);
    check(!s.call, "and going offline afterwards doesn't bring the morning's check back");
    await a.ctx.setOffline(false); await wait(300);

    console.log("6. A game planned on the website");
    const planned = await a.p.evaluate(async () => {
      const g = await dbPut("games", { id: PCDB.uid("gam"), status: "planned", date: todayT(), level: "hs", inputs: 1, staffIds: S.setup.staffIds.slice(), lineup: S.setup.lineup, setup: { home: true } });
      let msg = null; try { await startPlanned(g); } catch (e) { msg = e.message; }
      return { msg, dbId: G().dbId || null, id: g.id };
    });
    check(!planned.dbId && /isn.t paid up/.test(planned.msg || ""), `refused on a locked team (${planned.msg})`);
    await pay(true);
    const ok = await a.p.evaluate(async (id) => { await startPlanned(await DB.D.get("games", id)); render(); return { dbId: G().dbId, call: !!G().call }; }, planned.id);
    check(ok.dbId === planned.id && ok.call, "and starts once the team is paid");

    console.log("6b. Calls stop 3 days after the start, until the team is checked again");
    const edge = await a.p.evaluate(() => { const D = 86400000, at = 1e12; return [CALL_DAYS, callsHeldAt({ at }, at + 3 * D - 1), callsHeldAt({ at }, at + 3 * D), callsHeldAt({ at, checked: at + 5 * D }, at + 8 * D - 1), callsHeldAt({ at, checked: at + 5 * D }, at + 8 * D)]; });
    check(JSON.stringify(edge) === "[3,false,true,false,true]", `one setting, 3 days: calls a millisecond before, none at 3 days; the same after a new check (${edge})`);
    // the game began this long ago; the call on screen is used up, so the next one has to be made
    const began = (p, ms) => p.evaluate((d) => { const g = G(); g.started = { at: Date.now() - d, team: g.started.team, by: g.started.by }; g.call = null; g.v14err = null; engineDown = null; HOLD.at = 0; HOLD.no = null; S.view = "live"; save(); render(); }, ms);
    const settled = (p) => p.waitForFunction(() => !HOLD.busy && HOLD.at > 0, null, { timeout: 15000 }).then(() => wait(150));
    const DAYS3 = 3 * 86400000, held = () => a.p.locator("#calls-held").count();
    const byHand = async (k) => {
      await a.p.locator(".v14-manual").first().getByRole("group", { name: "Pitch" }).getByRole("button").first().click();
      await a.p.locator(".v14-manual").first().getByRole("button", { name: "Use this pitch" }).click(); await pitch(a.p, k);
    };
    await pay(false); await a.ctx.setOffline(true);
    await a.p.evaluate(async () => { if (PREP) { PREP.pass = null; await DB.D.put("meta", PREP); } });
    await began(a.p, DAYS3 - 60000); s = await st(a.p);
    check(s.call && !(await held()), "a minute before 3 days, not paid and with no signal: the call is up");
    const n0 = s.n; await pitch(a.p, "b"); check((await st(a.p)).call && (await st(a.p)).n === n0 + 1, "and so is the next one");
    await began(a.p, DAYS3 + 1000); await settled(a.p); s = await st(a.p); t = await main(a.p);
    check(!s.call && /Calls have stopped/.test(t) && /check needs a signal/.test(t), "just after 3 days with no signal: no new call, and it says why");
    const n1 = s.n; await byHand("b"); await byHand("c"); s = await st(a.p);
    check(!s.call && s.n === n1 + 2, "pitches entered by hand are logged, and no call comes back");
    await a.p.reload(); await ready(a.p); await tab(a.p, "live"); await settled(a.p);
    check(!(await st(a.p)).call && await held() === 1, "a reload doesn't bring the calls back");
    await a.ctx.setOffline(false); await wait(300);
    await a.p.locator("#check-team").click(); await settled(a.p); t = await main(a.p);
    check(!(await st(a.p)).call && /isn.t paid up/.test(t) && await a.p.locator('#calls-held a[href="/app/billing"]').count() === 1, "online and not paid: still none, with a link to billing");
    await pay(true); await a.p.locator("#check-team").click(); await settled(a.p);
    s = await st(a.p); check(s.call && !(await held()), "paid: Check the team again brings the calls back");
    await pay(false); await a.ctx.setOffline(true); await pitch(a.p, "b"); await a.p.reload(); await ready(a.p); await tab(a.p, "live");
    check((await st(a.p)).call, "that check is good for days: not paid, no signal and reloaded, the next call is up");
    await a.ctx.setOffline(false); await pay(true); await wait(300);
    await began(a.p, DAYS3 + 1000); await settled(a.p);
    check((await st(a.p)).call, "a paid-up team with a signal gets its calls back without tapping anything");
    await pay(false); await began(a.p, DAYS3 + 1000); await settled(a.p); await byHand("b");
    const g2 = (await st(a.p)).dbId, mine = await a.p.evaluate(async (g) => (await DB.D.byIndex("events", "gameId", g)).filter((e) => PCDB.isPitch(e) && !e.deletedAt).length, g2);
    check(!(await st(a.p)).call, "(stopped again)");
    await a.p.evaluate(() => endGame()); await wait(400);
    const over = await a.p.evaluate(async (g) => (await DB.D.get("games", g)).status, g2);
    check(over === "final" && !(await st(a.p)).dbId, "the stopped game ends and is saved as final");
    const kept2 = await a.p.evaluate(async () => { const x = await syncNow(true); return !!(x && x.locked); });
    await pay(true); await a.p.evaluate(() => syncNow(true)); await wait(300);
    const up = await served(g2); check(kept2 && mine === 5 && up === mine, `and syncs like any game: kept on the device while the team is locked, all ${mine} on the server once it is paid (${up})`);
    // a game already going when the app was updated has no start time kept: its 3 days count from now
    s = await start(a.p);
    const legacy = await a.p.evaluate(() => { const g = G(); delete g.started; g.dbId = g.dbId || ensureGameRecord() || PCDB.uid("gam"); g.call = null; makeCall(); return { call: !!g.call, at: Date.now() - g.started.at < 5000 }; });
    check(legacy.call && legacy.at, "a game from before this update keeps its calls; its days count from now");

    console.log("7. Someone who isn't allowed to call games");
    const tok = await rpc("coach", "pc_invite", { p: team, member_role: "viewer", pitcher: null, invite_email: null, under13: false });
    await rpc("viewer", "pc_accept_invite", { tok });
    const b = await device(); await tab(b.p, "live"); await signIn(b.p, "viewer"); await setUp(b.p);
    s = await start(b.p); check(!s.call && /can.t call games/.test(await main(b.p)), "a viewer on a paid team gets no calls, and is told why");
    await b.p.evaluate(async () => { await SYNC.auth.signOut(); await syncSetup(); render(); });
    check(!(await tryCall(b.p)).call && await b.p.locator("#sync-email").count() === 1, "signed out again: back to the sign-in form");
    check(!errs.length, "no page errors" + (errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""));
  } catch (e) { fails++; console.error(e); }
  finally { await browser.close(); web.kill(); await db.end(); }
  console.log(fails ? `\n${fails} start check(s) FAILED` : "\nall start checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
