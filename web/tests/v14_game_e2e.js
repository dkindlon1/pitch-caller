/*
 * V1.4 app hookup H6 (round 2b): a full 7-inning high school game through the built page (the installed game app at
 * /app/game/, built from app/dist/pitch-caller.html), against a real Supabase and the built site:
 *   1. a high school team: sign in on the iPad, two pitchers, the coach confirms every strike grade (the HP2 rule
 *      keeps a coach's confirmations), prep for offline;
 *   2. game 1 (dated yesterday): seven innings with shake-offs, the coach's own pitches, a spot from the coach,
 *      pitch-around, off today, undo (of a pitch and of a shake-off), a pitching change in the 5th, the "where it went"
 *      tap; from the 3rd inning on with no signal (the page reloads from the service worker mid-game);
 *   3. the signal comes back: every pitch is on the server with its V1.4 fields, the undone pitch marked deleted;
 *   4. game 2 (today), two innings, so outcome tracking has a normal to compare with;
 *   5. the portal, as the coach: each outing report's line matches what happened on the field (counted here, not read
 *      from the logs), the game summary lists both pitchers, and outcome tracking (the outing report and the season
 *      recap) matches the shared outcome code (app/peak.js) run here on the server's raw events.
 *
 * Local (default): run from the repo root after `npm run build` in web/, with `npx supabase@2.122.1 start` running:
 *   node web/tests/v14_game_e2e.js
 * Dev project (job H6's sync to pitch-caller): a coach account and an active high school team made beforehand, then
 *   PC_E2E_DEV=1 PC_E2E_URL=... PC_E2E_KEY=<publishable key> PC_E2E_EMAIL=... PC_E2E_PASS=... PC_E2E_TEAM=<team name> node web/tests/v14_game_e2e.js
 * It refuses pitchiq-prod's URL, and refuses a team that already has pitchers or games (the test clears the iPad's
 * staff, which syncs): use a fresh test team only.
 */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { spawn, execFileSync } = require("child_process");
const PCPeak = require("../../app/peak.js");

const ROOT = path.join(__dirname, "../.."), WEB = path.join(__dirname, ".."), PORT = 3213, SITE = `http://localhost:${PORT}`;
const CLI = ["-y", "supabase@2.122.1"], DEV = process.env.PC_E2E_DEV === "1";
const ENGINE = "1.4.0", BUNDLE = "09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d";
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  let API, PUB, SECRET = null, EMAIL, PASS, TEAMNAME, db = null, team = null;
  if (DEV) {
    API = process.env.PC_E2E_URL; PUB = process.env.PC_E2E_KEY; EMAIL = process.env.PC_E2E_EMAIL; PASS = process.env.PC_E2E_PASS; TEAMNAME = process.env.PC_E2E_TEAM;
    if (!API || !PUB || !EMAIL || !PASS || !TEAMNAME) throw new Error("dev run: PC_E2E_URL, PC_E2E_KEY, PC_E2E_EMAIL, PC_E2E_PASS and PC_E2E_TEAM are needed");
    if (/csjgwpgqxaywgspxakfs/.test(API)) throw new Error("refusing to run against pitchiq-prod");
    console.log("(dev project run: " + new URL(API).host + ")");
  } else {
    const status = () => JSON.parse(execFileSync("npx", [...CLI, "status", "-o", "json"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString());
    let S = status();
    if (!/127\.0\.0\.1|localhost/.test(S.API_URL)) throw new Error("refusing to run against a non-local Supabase: " + S.API_URL);
    console.log("(resetting the local database: migrations applied fresh)");
    execFileSync("npx", [...CLI, "db", "reset", "--local"], { cwd: ROOT, stdio: ["ignore", "ignore", "inherit"] });
    S = status(); API = S.API_URL; PUB = S.PUBLISHABLE_KEY; SECRET = S.SECRET_KEY;
    const { Client } = require("pg"); db = new Client({ connectionString: S.DB_URL }); await db.connect();
    EMAIL = "hscoach@test.local"; PASS = "test-pass-1234"; TEAMNAME = "Westfield Eagles";
  }
  const http = async (method, url, { key = PUB, token, body } = {}) => {
    for (let i = 0; ; i++) {
      const res = await fetch(API + url, { method, headers: { apikey: key, authorization: `Bearer ${token || key}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => null);
      if (res.status === 503 && i < 20) { await wait(500); continue; }
      if (!res.ok) throw new Error(`${method} ${url}: ${res.status} ${JSON.stringify(json)}`);
      return json;
    }
  };
  if (!DEV) {
    await http("POST", "/auth/v1/admin/users", { key: SECRET, body: { email: EMAIL, password: PASS, email_confirm: true } });
    const t0 = (await http("POST", "/auth/v1/token?grant_type=password", { body: { email: EMAIL, password: PASS } })).access_token;
    const rpc = (fn, args) => http("POST", `/rest/v1/rpc/${fn}`, { token: t0, body: args });
    const org = await rpc("pc_create_org", { name: "Westfield High Baseball", level: "hs" });
    team = await rpc("pc_create_team", { org, name: TEAMNAME, level: "hs", timezone: "America/New_York", join_as: "head" });
    await db.query("update public.organizations set billing_status = 'active' where id = $1", [org]);
    await db.query("update public.programs set status = 'active' where id = $1", [team]);
  }
  const token = (await http("POST", "/auth/v1/token?grant_type=password", { body: { email: EMAIL, password: PASS } })).access_token;
  if (DEV) {
    const mine = await http("POST", "/rest/v1/rpc/pc_my_teams", { token, body: {} }).catch(() => null);
    const t = (mine || []).find((x) => x.team_name === TEAMNAME || x.name === TEAMNAME);
    team = t && (t.team_id || t.id);
    if (!team) throw new Error("dev run: no team named " + TEAMNAME + " for this account");
    const have = (await http("GET", `/rest/v1/pitchers?program_id=eq.${team}&deleted_at=is.null&select=id`, { token })).length + (await http("GET", `/rest/v1/games?program_id=eq.${team}&deleted_at=is.null&select=id`, { token })).length;
    if (have) throw new Error(`dev run: ${TEAMNAME} already has pitchers or games; use a fresh test team`);
  }
  // the server's rows, read as the coach (row level security decides), the way the portal reads them
  const rows = async (gid) => http("GET", `/rest/v1/events?program_id=eq.${team}&game_id=eq.${encodeURIComponent(gid)}&select=id,doc,deleted_at,pitcher_id,type,v14_source,v14_seed,v14_bundle&order=id`, { token });

  const web = spawn(process.execPath, [path.join(WEB, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT), "-H", "localhost"], {
    cwd: WEB, env: { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/RESEND|STRIPE|SERVICE_ROLE|SECRET|CRON|SUPABASE/i.test(k))), SUPABASE_URL: API, SUPABASE_PUBLISHABLE_KEY: PUB, ...(SECRET ? { SUPABASE_SERVICE_ROLE_KEY: SECRET } : {}), NODE_ENV: "production" }, stdio: ["ignore", "pipe", "pipe"] });
  let webLog = ""; web.stdout.on("data", (d) => (webLog += d)); web.stderr.on("data", (d) => (webLog += d));
  for (let i = 0; i < 60; i++) { try { if ((await fetch(SITE + "/login")).ok) break; } catch {} await wait(500); }

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 900 }, serviceWorkers: "allow" });   // no V1.3 switch: the V1.4 app
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  const ready = () => page.waitForFunction(() => typeof DB !== "undefined" && DB.ready, null, { timeout: 20000 });
  const tab = async (name) => { if (!(await page.locator(".tabs button").first().isVisible().catch(() => false))) { await page.getByRole("button", { name: /^Menu/ }).click(); await page.waitForTimeout(200); }   // GS1: on the game screen the screens are in the menu
    await page.locator(".tabs button", { hasText: name }).click(); await page.waitForTimeout(250); };
  // GS1: the coach's choices are in the Coach tray (opened for the choice, closed after it)
  const inTray = async (fn) => { await page.locator(".gs-coach").click(); await page.waitForTimeout(150); await fn(); await page.waitForTimeout(200); await page.locator("#gs-tray .gs-x").click(); await page.waitForTimeout(150); };
  const live = async () => { await page.evaluate(() => { S.view = "live"; save(); render(); }); await page.waitForTimeout(150);
    if (await page.locator("#start-game").count()) { if (!(await page.locator('#who-starts [aria-pressed="true"]').count())) await page.locator("#who-starts button").first().click(); await page.locator("#start-game").click(); await page.waitForFunction(() => gameStarted() && !START.busy, null, { timeout: 15000 }); await page.waitForTimeout(150); } };   // go-live fix 1: each game is started once

  // ------------------------------------------------------------------------------------ the field, counted here
  // Each pitch goes in with the on-screen result buttons (the in-play result with its button); this test keeps its own count and line, and
  // checks the app agrees after every batter, so the report is compared with what happened, not with the log.
  const T = {};            // pitcher id -> { pitches, strikes, k, bb, h, outs }
  const tl = (pid) => (T[pid] = T[pid] || { pitches: 0, strikes: 0, k: 0, bb: 0, h: 0, outs: 0 });
  let balls = 0, strikes = 0, outs = 0;
  const KEY = { b: "b", c: "c", s: "s", f: "f", o: "x", 1: "x", h: "h" };
  // the app makes the next call a moment after a pitch or a shake-off (recall: a 15 ms timer, the body marked "thinking"):
  // wait for it, so the test never reads the call before last
  const settle = () => page.waitForFunction(() => !document.body.classList.contains("thinking") && (S.view !== "live" || G().inningOver || !!G().call), null, { timeout: 8000 });
  const cur = async () => { await settle(); return page.evaluate(() => { const g = G(), c = g.call; return { pid: pitcherDef().id, name: pitcherDef().name, n: g.pitchNo, inning: g.inning, balls: g.balls, strikes: g.strikes, outs: g.outs,
    over: !!g.inningOver, call: c && { pitch: c.pitch, quad: c.quad, source: c.v14 && c.v14.source, intent: c.v14 && c.v14.intent, spot: c.v14 && c.v14.spot, controls: c.v14 && c.v14.controls } }; }); };
  const calls = [];        // every call a pitch was thrown to: { inning, pid, pitch, source, intent, spot, pa, off }
  let GI = 1;              // which game: 1 or 2
  const pre = {};          // "game:n" -> the count and outs before that pitch, by this test's own count
  const ownMix = {};       // "game:n" -> the engine mix on screen when the coach entered his own pitch
  let lastOwnMix = null;
  async function pitch(step, o = {}) {
    const b = await cur();
    if (!b.call) throw new Error(`no call on screen (inning ${b.inning}, pitch ${b.n + 1})`);
    pre[`${GI}:${b.n + 1}`] = { count: `${balls}-${strikes}`, outs };
    if (b.call.source === "manual") ownMix[`${GI}:${b.n + 1}`] = lastOwnMix;
    calls.push(Object.assign({ inning: b.inning, pid: b.pid, n: b.n + 1 }, b.call, { pa: !!(b.call.controls && b.call.controls.pitch_around), off: (b.call.controls && b.call.controls.off_today) || [] }));
    if (o.loc !== undefined) await page.locator(".locpick .lc").nth(o.loc).click();
    await page.locator(`.key[aria-keyshortcuts="${KEY[step].toUpperCase()}"]`).click();   // the on-screen result buttons (GS1: Hit by pitch sits in the rail)
    if (step === "o" || step === "1") {
      await page.getByRole("group", { name: "Result" }).getByRole("button", { name: step === "o" ? "Out" : "Single" }).click();
      await page.getByRole("button", { name: "Log pitch" }).click();
    } else if (await page.evaluate(() => !!pending)) await page.getByRole("button", { name: "Log pitch" }).click();   // a swing or a foul at this logging level waits for its optional detail
    await page.waitForFunction((n) => G().pitchNo === n + 1, b.n, { timeout: 8000 }).catch(async (e) => {
      const st = await page.evaluate(() => ({ view: S.view, pending: typeof pending !== "undefined" ? pending : null, pickMode: typeof pickMode !== "undefined" ? pickMode : null, toast: (document.querySelector(".toast") || {}).textContent || "", active: document.activeElement && document.activeElement.outerHTML.slice(0, 120) }));
      throw new Error(`pitch ${b.n + 1} (${step}) didn't register: ${JSON.stringify({ before: b, st })}`);
    });
    const t = tl(b.pid); t.pitches++;
    if (step === "b") { balls++; if (balls === 4) { t.bb++; balls = strikes = 0; return "end"; } return null; }
    if (step === "h") { balls = strikes = 0; return "end"; }
    t.strikes++;
    if (step === "c" || step === "s") { strikes++; if (strikes === 3) { t.k++; t.outs++; outs++; balls = strikes = 0; return "end"; } return null; }
    if (step === "f") { if (strikes < 2) strikes++; return null; }
    if (step === "o") { t.outs++; outs++; } else t.h++;
    balls = strikes = 0; return "end";
  }
  async function batter(plan, hooks = {}) {
    for (let i = 0; i < plan.length; i++) {
      if (hooks[i]) await hooks[i]();
      const end = await pitch(plan[i], { loc: i % 3 === 0 ? 12 : undefined });
      if ((end === "end") !== (i === plan.length - 1)) throw new Error(`plan ${plan}: the batter ended at pitch ${i + 1}`);
    }
    const a = await cur();
    if (a.balls !== 0 || a.strikes !== 0 || (a.over ? 3 : a.outs) !== outs) throw new Error(`the app's count differs after ${plan}: ${JSON.stringify({ app: a, outs })}`);
  }
  async function inning(plans, hooks = {}) {
    for (let i = 0; i < plans.length; i++) await batter(plans[i], hooks[i] || {});
    const a = await cur();
    if (!a.over || outs !== 3) throw new Error(`inning ${a.inning} didn't end on the third out (${outs})`);
  }
  async function nextInning() { outs = 0; await page.getByRole("button", { name: /^Take the field for the/ }).click(); await page.waitForTimeout(250); }
  // Sync now, on the Setup screen, as the coach taps it; returns the sync section's text
  const syncTap = async () => {
    await tab("Setup"); await page.getByRole("button", { name: "Sync now" }).click();
    await page.waitForFunction(() => !SYNC.busy, null, { timeout: 30000 }); await page.waitForTimeout(400);
    return page.locator("main").innerText();
  };
  const shake = async () => { const b = await cur(); await page.getByRole("button", { name: "He shook it off" }).click(); await page.waitForTimeout(200); const a = await cur(); return { from: b.call.pitch, to: a.call.pitch }; };

  try {
    console.log("1. A high school team on the iPad");
    await page.goto(SITE + "/app/game/"); await ready();
    await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
    await page.waitForFunction(() => typeof SYNC !== "undefined" && SYNC.cfg && SYNC.cfg.managed, null, { timeout: 10000 }).catch(() => {});
    await tab("Setup");
    await page.locator("#sync-email").fill(EMAIL); await page.locator("#sync-pass").fill(PASS);
    await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForTimeout(1500);
    await page.getByRole("button", { name: new RegExp(TEAMNAME) }).click(); await page.waitForTimeout(2500);
    check(await page.evaluate(() => S.setup.level === "hs" && v14On()), "signed in on a high school team: the V1.4 app is on");
    // the staff and the other team's lineup (the roster screens have their own tests)
    const pids = await page.evaluate(async () => {
      const mk = async (name, number, hand, list) => {
        const p = PCDB.newPitcher(ourTeam().id, { name, number, hand, pitches: list.map(([t, nm]) => PCDB.newPitch(t, { name: nm })) });
        const s = await dbPut("pitchers", p); DB.pitchers.set(s.id, s); return s.id;
      };
      for (const p of [...DB.pitchers.values()]) { await DB.D.del("pitchers", p.id); DB.pitchers.delete(p.id); }
      const a = await mk("Cole Ramsey", "21", "R", [["Four-seam", "Fastball"], ["Curveball", "Curveball"], ["Changeup", "Changeup"]]);
      const b = await mk("Luis Vega", "34", "L", [["Four-seam", "Fastball"], ["Slider", "Slider"], ["Changeup", "Changeup"]]);
      S.setup.staffIds = [a, b]; attachStaff();
      const names = ["Tyler Brooks", "Marcus Hill", "Devin Shaw", "Owen Park", "Jalen Cruz", "Nate Fowler", "Caleb Ruiz", "Eli Grant", "Sam Ortega"];
      S.setup.lineup = names.map((name, i) => ({ name, hand: i % 3 === 2 ? "L" : "R", hitterId: null }));
      save(); render(); return [a, b];
    });
    await page.getByRole("group", { name: "Home or away" }).getByRole("button", { name: "Home" }).click(); await page.waitForTimeout(200);
    await tab("Game");
    const blocked = await page.evaluate(() => PCV14Game.blockers(S.setup, S.setup.staff).map((x) => x.code));
    check(blocked.length === 2 && blocked.every((x) => x === "grades"), `before the grades are confirmed the game can't start: ${blocked.join(", ")}`);
    await tab("Roster");
    for (const name of ["Cole Ramsey", "Luis Vega"]) {
      await page.locator("button.pcard", { hasText: name }).click(); await page.waitForTimeout(200);
      for (let guard = 0; guard < 6; guard++) {
        const btn = page.getByRole("button", { name: /^Confirm .+: strike \d+/ }).first();
        if (!(await btn.count())) break;
        await btn.click(); await page.waitForTimeout(200);
      }
    }
    check((await page.evaluate(() => PCV14Game.blockers(S.setup, S.setup.staff))).length === 0, "the coach confirms each strike grade on the Roster screen: nothing blocks the game");
    await tab("Setup");
    await page.locator("#prep-game").click(); await page.waitForFunction(() => !PREP_BUSY && PREP, null, { timeout: 20000 });
    const prep = await page.evaluate(() => PREP);
    check(prep.ready, `prep for offline: ${prep.checks.map((c) => (c.ok ? "ok " : "NO ") + c.text).join(" | ")}`);
    const srvP = await http("GET", `/rest/v1/pitchers?program_id=eq.${team}&deleted_at=is.null&select=id,doc`, { token });
    const conf = srvP.filter((r) => pids.includes(r.id)).flatMap((r) => r.doc.pitches.map((d) => d.strike_confirmed === true && d.strike_grade !== "" && d.strike_grade != null));
    check(conf.length === 6 && conf.every(Boolean), `on the server, all 6 pitches are confirmed: the coach's confirmations stand (HP2) (${conf.filter(Boolean).length}/6)`);

    console.log("2. Game 1, dated yesterday: seven innings");
    await tab("Game"); await live();
    await page.evaluate(() => { window.__realToday = PCDB.today; const real = PCDB.today; PCDB.today = (tz) => { const t = real(tz); const d = new Date(t + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }; });
    // the 1st: a shake-off on the first pitch, then the engine's next call
    let sh = null;
    await inning([["c", "s", "f", "s"], ["c", "1"], ["b", "o"], ["f", "f", "o"]], { 0: { 0: async () => { sh = await shake(); } } });
    const g1 = await page.evaluate(() => G().dbId);
    await page.evaluate(() => { PCDB.today = window.__realToday; });
    check(!!g1 && sh && sh.from, `the first pitch: ${sh.from} shaken off, ${sh.to} thrown`);
    await nextInning();
    // the 2nd: the coach's own pitch twice (one aimed, one "strike, anywhere"), then a spot from him, then his own pitch
    // entered over another of his own (the engine's mix from before both goes with it)
    const own = async (name, aim) => {
      await page.getByRole("button", { name: "My own pitch" }).click();
      await page.getByRole("group", { name: "Pitch" }).getByRole("button", { name, exact: true }).click();
      if (aim) await page.getByLabel("Where he's aiming it").selectOption(aim);
      lastOwnMix = await page.evaluate(() => (G().call && G().call.mix) || []);   // the call he sets aside
      await page.getByRole("button", { name: "Use this pitch" }).click(); await page.waitForTimeout(200);
    };
    await inning([["b", "c", "o"], ["c", "c", "b", "s"], ["o"]], {
      0: { 0: () => own("Changeup", "down_away"), 1: () => own("Curveball", "") },
      1: { 0: async () => { await inTray(() => page.locator('#gs-tray [data-spot="up_in"]').click()); } },
      2: { 0: async () => { await own("Fastball", ""); await own("Changeup", "down_away"); } },
    });
    await nextInning();

    console.log("3. No signal from the 3rd inning: the page reloads from the service worker mid-game");
    await ctx.setOffline(true);
    await page.reload(); await ready();
    check(await page.evaluate(() => navigator.onLine === false && !!navigator.serviceWorker.controller && G().dbId), "with no signal the app reloads and the game is still there");
    await live();
    // the 3rd: pitch around the cleanup hitter (first base open), walk him
    await inning([["c", "o"], ["b", "b", "c", "b", "b"], ["f", "s", "s"], ["o"]], {
      1: { 0: async () => { await inTray(() => page.getByRole("button", { name: "Pitch around him" }).click()); } },
    });
    await nextInning();
    // the 4th: the curveball off today all inning; undo a pitch, and undo a shake-off
    await inTray(() => page.getByRole("button", { name: "Curveball off today" }).click());
    const undone = [];
    await inning([["c", "b", "o"], ["s", "s", "f", "c"], ["1"], ["b", "o"]], {
      0: { 1: async () => {
        const b = await cur(); await page.locator('.keys .key[aria-keyshortcuts="B"]').click(); await page.waitForFunction((n) => G().pitchNo === n + 1, b.n);
        undone.push(await page.evaluate(() => G().evIds[G().evIds.length - 1]));
        await page.getByRole("button", { name: "Undo", exact: true }).click(); await page.waitForTimeout(250);
        const a = await cur(); check(a.n === b.n && a.balls === b.balls && a.call && a.call.pitch === b.call.pitch, `undo takes the ball back: pitch ${a.n + 1} again, ${a.balls}-${a.strikes}, the same call (${a.call.pitch})`);
      } },
      2: { 0: async () => {
        const shakenN = () => page.evaluate(() => v14Shaken().length);
        const b = await cur(), s0 = await shakenN(); await shake(); const s1 = await shakenN();
        await page.getByRole("button", { name: "Undo", exact: true }).click(); await page.waitForTimeout(250);
        const a = await cur(), s2 = await shakenN();
        check(s1 === s0 + 1 && s2 === s0 && a.call && a.call.pitch === b.call.pitch && a.call.quad === b.call.quad,
          `undo of a shake-off takes it back (shaken this at-bat: ${s0}, ${s1}, then ${s2}) and brings back the call he shook (${b.call.pitch} ${b.call.quad} -> ${a.call && a.call.pitch} ${a.call && a.call.quad})`);
      } },
    });
    await nextInning();   // off today lasts the game (Cole Ramsey is done for it)
    // the 5th: a pitching change after the first out (the innings split: 4.1 and 2.2)
    await inning([["c", "c", "s"], ["b", "1"], ["o"], ["f", "o"]], { 1: { 0: async () => {
      await page.locator(".gs-coach").click(); await page.waitForTimeout(150);   // GS1: Pitching change is in the Coach tray (its name says who comes in)
      await page.getByRole("button", { name: "Pitching change", exact: true }).click(); await page.waitForTimeout(150); await page.locator("#gs-tray .who", { hasText: "Luis Vega" }).click(); await page.waitForTimeout(300);
      check((await cur()).name === "Luis Vega", "Luis Vega comes in with one out in the 5th");
    } } });
    await nextInning();
    // the 6th: two shake-offs on one pitch
    let sh2 = [];
    await inning([["b", "b", "c", "o"], ["c", "s", "b", "s"], ["o"]], { 1: { 2: async () => { sh2.push(await shake()); sh2.push(await shake()); } } });
    await nextInning();
    await inning([["s", "o"], ["c", "c", "c"], ["b", "b", "b", "b"], ["o"]]);
    const local = await page.evaluate(async (gid) => (await DB.D.byIndex("events", "gameId", gid)).filter((e) => PCDB.isPitch(e) && !e.deletedAt).length, g1);
    const thrown1 = Object.values(T).reduce((a, t) => a + t.pitches, 0);
    check(local === thrown1, `seven innings, ${thrown1} pitches; the iPad has ${local}`);
    // End game: two taps (no dialog)
    await tab("Log").catch(() => {});
    await page.evaluate(() => { S.view = "live"; render(); });
    if (!(await page.locator("#gs-menu").count())) { await page.getByRole("button", { name: /^Menu/ }).click(); await page.waitForTimeout(200); }   // GS1: End game is in the menu, under the pitch log
    const endBtn = page.getByRole("button", { name: "End game" });
    await endBtn.click(); await page.waitForTimeout(150); await endBtn.click().catch(() => {}); await page.waitForTimeout(800);
    check(await page.evaluate((gid) => G().dbId !== gid && G().pitchNo === 0, g1), "End game: the game is saved and a new one is up");
    const off1 = await syncTap();
    check(/No signal/.test(off1) && /No signal/.test(await page.evaluate(() => SYNC.error || "")), "Sync now with no signal says so on the screen");
    const T1 = JSON.parse(JSON.stringify(T)); for (const k of Object.keys(T)) delete T[k];

    console.log("4. Game 2 starts with no signal; the signal comes back mid-game; Sync now");
    GI = 2; balls = strikes = outs = 0;
    await tab("Game"); await live();
    await pitch("b");   // game 2's first pitch, still offline (today's date)
    const g2 = await page.evaluate(() => G().dbId);
    // learning from game 1 runs in the background and then sends the finished game up (by design): let it finish
    // while there's still no signal, so only Sync now can send it
    await page.waitForFunction(() => !window.PC_BUSY, null, { timeout: 60000 }); await page.waitForTimeout(500);
    await ctx.setOffline(false); await page.waitForTimeout(2500);
    const waiting = (await rows(g1)).filter((r) => r.type === "pitch" && !r.deleted_at).length;
    check(waiting === 0, `with a game under way the app doesn't sync by itself when the signal comes back: game 1 isn't on the server yet (${waiting})`);
    const on1 = await syncTap();
    check(!/No signal|Couldn.t/.test(on1) && !(await page.evaluate(() => SYNC.error)), "Sync now with the signal back: no error");
    const r1 = await rows(g1), p1 = r1.filter((r) => r.type === "pitch"), live1 = p1.filter((r) => !r.deleted_at);
    check(live1.length === thrown1, `all ${thrown1} pitches are on the server (${live1.length})`);
    check(undone.length === 1 && p1.some((r) => r.id === undone[0] && r.deleted_at), "the undone pitch is there, marked deleted (no report counts it)");
    const ev = live1.map((r) => r.doc);
    check(ev.every((e) => (e.source === "engine" || e.source === "manual") && e.v14 && e.v14.engine === ENGINE && e.v14.bundle_hash === BUNDLE), `every pitch says where its call came from, with engine ${ENGINE} and the bundle's hash`);
    check(ev.filter((e) => e.source === "engine").every((e) => Number.isInteger(e.seed)) && ev.filter((e) => e.source === "manual").every((e) => e.seed === null), "engine calls carry their seed; the coach's own pitches none");
    const man = ev.filter((e) => e.source === "manual");
    check(man.length === 3 && man.filter((e) => e.pitchName === "Changeup" && e.aim && e.aim.spot === "down_away").length === 2 && man.some((e) => e.pitchName === "Curveball" && e.aim && e.aim.intent === "strike" && e.aim.spot === null),
      `the coach's three pitches as entered: ${man.map((e) => `${e.pitchName} ${e.aim && e.aim.intent}/${e.aim && e.aim.spot}`).join(", ")}`);
    const mixOk = man.map((e) => { const want = ownMix[`1:${e.n}`] || [], got = (e.mix || []).map((m) => [m[1], m[2], m[3]]);
      const pairs = got.map((m) => m[0] + "|" + m[1]); return want.length > 0 && JSON.stringify(got) === JSON.stringify(want) && new Set(pairs).size === pairs.length; });
    check(mixOk.length === 3 && mixOk.every(Boolean), `each of his own pitches logs exactly the engine's mix from the call he set aside, one entry per pitch and spot (${mixOk.join(", ")})`);
    const cBad = ev.filter((e) => { const w = pre[`1:${e.n}`]; return !w || e.count !== w.count || (e.sit && (`${e.sit.balls}-${e.sit.strikes}` !== w.count || e.sit.outs !== w.outs)); });
    check(cBad.length === 0, `every logged pitch has the count and outs before it, as counted here (${ev.length - cBad.length}/${ev.length}${cBad.length ? "; first off: " + JSON.stringify({ n: cBad[0].n, count: cBad[0].count, sit: cBad[0].sit && [cBad[0].sit.balls, cBad[0].sit.strikes, cBad[0].sit.outs], want: pre[`1:${cBad[0].n}`] }) : ""})`);
    check(ev.some((e) => e.source === "engine" && e.aim && e.aim.spot === "up_in" && e.inning === 2), `the coach's spot (up and in) went with the engine's pitch (the 2nd: ${ev.filter((e) => e.inning === 2).map((e) => `${e.source} ${e.aim && e.aim.intent}/${e.aim && e.aim.spot}`).join(", ")})`);
    const shook = ev.filter((e) => (e.shaken_off || []).length);
    check(shook.length === 2 && shook.some((e) => e.inning === 1 && e.shaken_off.length === 1 && e.shaken_off[0] === sh.from) && shook.some((e) => e.inning === 6 && JSON.stringify(e.shaken_off) === JSON.stringify(sh2.map((x) => x.from))),
      `the shake-offs are on the pitches thrown after them (${shook.map((e) => `${e.inning}: ${e.shaken_off.join("+")}`).join("; ")}); the undone one isn't`);
    const offCalls = calls.filter((c) => c.inning === 4 && c.source === "engine");
    check(offCalls.length > 0 && offCalls.every((c) => c.pitch !== "Curveball" && c.off.includes("Curveball")), `with the curveball off today, none of the 4th's ${offCalls.length} engine calls is a curveball`);
    const paCalls = calls.filter((c) => c.inning === 3 && c.pa);
    check(paCalls.length === 5, `pitch around: the call knew it for all five pitches of the walk (${paCalls.map((c) => `${c.pitch} ${c.intent}${c.spot ? " " + c.spot : ""}`).join(", ")})`);
    check(paCalls.filter((c) => c.intent !== "strike").length >= 3, "and most of them are aimed off the plate");
    check(JSON.stringify([...new Set(ev.map((e) => e.inning))]) === "[1,2,3,4,5,6,7]" && ev.filter((e) => e.inning >= 6).every((e) => e.pitcherId === pids[1]) && ev.filter((e) => e.inning <= 4).every((e) => e.pitcherId === pids[0])
      && ev.filter((e) => e.inning === 5).some((e) => e.pitcherId === pids[0]) && ev.filter((e) => e.inning === 5).some((e) => e.pitcherId === pids[1]),
      "innings 1 to 7, Cole Ramsey to one out in the 5th, Luis Vega from there");
    check(live1.every((r) => r.v14_source === r.doc.source && r.v14_bundle === BUNDLE && (r.v14_seed === null ? r.doc.seed === null : Number(r.v14_seed) === r.doc.seed)), "the server's V1.4 columns (source, seed, bundle) match each pitch");
    const engMix = ev.filter((e) => e.source === "engine").map((e) => (e.mix || []).map((m) => [m[1], m[2], m[3]]));
    check(engMix.every((m) => { const t = m.reduce((a, x) => a + x[2], 0), pairs = m.map((x) => x[0] + "|" + x[1]);
      return m.length > 0 && Math.abs(t - 1) < 1e-6 && m.every((x, j) => !j || m[j - 1][2] >= x[2]) && new Set(pairs).size === pairs.length; }),
      "each engine pitch logs its mix in the reports' spot words: one entry per pitch and spot, highest share first, adding up to 1");
    check(ev.every((e) => e.quad && e.res && e.count), "each pitch keeps the V1.3 fields the reports read (spot code, result, count)");

    console.log("5. Game 2, today: two innings for Cole Ramsey");
    await tab("Game"); await live();
    await inning([["c", "o"], ["s", "s", "s"], ["b", "c", "1"], ["f", "o"]]);   // the first batter's ball was thrown offline
    await nextInning();
    await inning([["c", "s", "c"], ["o"], ["b", "b", "c", "o"]]);
    await page.evaluate(() => { S.view = "live"; render(); });
    if (!(await page.locator("#gs-menu").count())) { await page.getByRole("button", { name: /^Menu/ }).click(); await page.waitForTimeout(200); }   // GS1: End game is in the menu
    const end2 = page.getByRole("button", { name: "End game" });
    await end2.click(); await page.waitForTimeout(150); await end2.click().catch(() => {}); await page.waitForTimeout(800);
    // no tap: with a signal, the finished game goes up by itself once its learning is done
    let auto = 0;
    for (let i = 0; i < 60 && auto < T[pids[0]].pitches; i++) { await wait(1000); auto = (await rows(g2)).filter((r) => r.type === "pitch" && !r.deleted_at).length; }
    check(auto === T[pids[0]].pitches, `End game with a signal: game 2's pitches go up by themselves, no tap (${auto})`);
    const T2 = JSON.parse(JSON.stringify(T));
    const live2 = (await rows(g2)).filter((r) => r.type === "pitch" && !r.deleted_at);
    check(live2.length === T2[pids[0]].pitches, `game 2's ${T2[pids[0]].pitches} pitches are on the server (${live2.length})`);

    console.log("6. The portal, as the coach");
    const sb = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const pp = await sb.newPage();
    pp.on("pageerror", (e) => errs.push("portal: " + String(e)));
    await pp.goto(SITE + "/login"); await pp.getByLabel(/email/i).first().fill(EMAIL); await pp.getByLabel(/password/i).first().fill(PASS);
    await pp.getByRole("button", { name: /sign in|log in/i }).first().click(); await pp.waitForURL(/\/app/, { timeout: 15000 }).catch(() => {});
    const dv = async (url) => { const r = await pp.goto(SITE + url); await pp.waitForLoadState("networkidle").catch(() => {});
      const kv = await pp.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-k]")].map((x) => [x.getAttribute("data-k"), x.getAttribute("data-v")]))); const ov = await pp.evaluate(() => [...document.querySelectorAll('tr[data-k^="ov."]')].map((x) => ({ k: x.getAttribute("data-k"), had: (x.querySelector("td.had") || {}).textContent || "" })));
      return { status: r.status(), kv, ov, text: await pp.locator("main").innerText().catch(() => "") }; };
    const lineOk = (kv, t) => { const ip = `${Math.floor(t.outs / 3)}.${t.outs % 3}`;
      const want = { "line.pitches": t.pitches, "line.strikes": t.strikes, "line.k": t.k, "line.bb": t.bb, "line.h": t.h, "line.ip": ip };
      const bad = Object.entries(want).filter(([k, v]) => String(kv[k]) !== String(v)); return { ok: !bad.length, msg: Object.entries(want).map(([k, v]) => `${k.slice(5)} ${kv[k]}${String(kv[k]) === String(v) ? "" : " (want " + v + ")"}`).join(", ") }; };
    const g1pages = [];
    const sum = await dv(`/app/t/${team}/reports/${g1}`);
    check(sum.status === 200 && /Cole Ramsey/.test(sum.text) && /Luis Vega/.test(sum.text), "game 1's summary lists both pitchers");
    for (const [i, who] of [[0, "Cole Ramsey"], [1, "Luis Vega"]]) {
      const r = await dv(`/app/t/${team}/reports/${g1}/${pids[i]}`), l = lineOk(r.kv, T1[pids[i]]);
      check(r.status === 200 && l.ok, `game 1, ${who}'s report: the line matches the field: ${l.msg}`);
      g1pages[i] = r;
      // the coach's calls and shake-offs, from the V1.4 log: his own pitches with what the engine had (top three by share),
      // and the shake-offs with the pitches he shook
      const mine = ev.filter((e) => e.pitcherId === pids[i]);
      const want = [...mine.filter((e) => e.source === "manual").map((e) => `ov.${g1}.${e.n}.coach`), ...mine.filter((e) => (e.shaken_off || []).length).map((e) => `ov.${g1}.${e.n}.shake`)].sort();
      const got = r.ov.map((x) => x.k).sort();
      const shares = (t) => (t.match(/(\d+)%/g) || []).map((x) => parseInt(x, 10));
      const coachRows = r.ov.filter((x) => x.k.endsWith(".coach")), shakeRows = r.ov.filter((x) => x.k.endsWith(".shake"));
      check(JSON.stringify(got) === JSON.stringify(want), `game 1, ${who}: the coach's calls and shake-offs table has exactly his ${coachRows.length} own pitch(es) and ${shakeRows.length} shake-off(s)`);
      check(coachRows.every((x) => !/Not logged/.test(x.had) && shares(x.had).length >= 1 && shares(x.had).every((v, j, a) => !j || a[j - 1] >= v)),
        `and for his own pitches, what the engine had, highest share first: ${coachRows.map((x) => x.had.trim()).join(" | ") || "(none)"}`);
      check(shakeRows.every((x) => mine.some((e) => `ov.${g1}.${e.n}.shake` === x.k && e.shaken_off.every((nm) => x.had.includes(nm)))), `and each shake-off row names the pitches he shook: ${shakeRows.map((x) => x.had.trim()).join(" | ") || "(none)"}`);
    }
    // outcome tracking: the shared code (app/peak.js, identical to web/lib/peak.js) on the server's raw events
    const games = await http("GET", `/rest/v1/games?program_id=eq.${team}&deleted_at=is.null&select=id,doc`, { token });
    const gl = games.map((x) => ({ id: x.id, date: String(x.doc.date) }));
    const cellsOf = (kv) => Object.entries(kv).filter(([k]) => /^oc\.\d+\.cell$/.test(k)).map(([, v]) => v);
    const driftOf = (kv) => Object.entries(kv).filter(([k]) => /^drift\.\d+$/.test(k)).map(([, v]) => v);
    const cellStr = (c) => `${c.pitch}|${c.variable}|${c.bucket}|${c.metric}|${c.k}/${c.n}|${c.base.toFixed(4)}`;
    const kindsOf = (pid) => Object.fromEntries(srvP.find((r) => r.id === pid).doc.pitches.map((d) => [d.id, d.kind]));
    const orderedOf = async (pid) => {
      const all = [];
      for (const g of gl) for (const r of await rows(g.id)) if (!r.deleted_at && r.pitcher_id === pid) all.push(r.doc);
      const o = all.filter((e) => (e.type === undefined || e.type === "pitch") && !e.deletedAt).sort((a, b) => String(a.gameId).localeCompare(String(b.gameId)) || (Number(a.n) || 0) - (Number(b.n) || 0));
      const seen = {}; return o.map((e) => { const g = String(e.gameId), i = seen[g] || 0; seen[g] = i + 1; return typeof e.pcRaw === "number" ? e : { ...e, pcRaw: i }; });
    };
    for (const [i, who] of [[0, "Cole Ramsey"], [1, "Luis Vega"]]) {   // game 1: no earlier outing, so his normal starts from typical numbers
      const k = kindsOf(pids[i]), t = (await orderedOf(pids[i])).filter((e) => e.gameId === g1), b0 = PCPeak.baseline([], { season: "so far", kinds: k });
      const f = PCPeak.findings(t, b0, { kinds: k }), d = PCPeak.driftLog(t, b0, { kinds: k }), r = g1pages[i];
      check(JSON.stringify(cellsOf(r.kv)) === JSON.stringify(f.shown.map(cellStr)) && JSON.stringify(driftOf(r.kv)) === JSON.stringify(d.map((n) => `${n.pitch}|${n.metric}|${n.k}/${n.n}|${n.at}`))
        && (f.tested ? r.text.includes(`${f.tested} situations checked`) : /first charted outing/i.test(r.text)),
        `game 1, ${who}: outcome tracking (no earlier outing) matches the shared code on the raw events: ${f.shown.length} finding(s), ${f.tested} situations checked, ${d.length} drift note(s)`);
    }
    const kinds = kindsOf(pids[0]);
    const allEv = await orderedOf(pids[0]);
    const ord = allEv.filter((e) => (e.type === undefined || e.type === "pitch") && !e.deletedAt).sort((a, b) => String(a.gameId).localeCompare(String(b.gameId)) || (Number(a.n) || 0) - (Number(b.n) || 0));
    const seen = {}; const evs = ord.map((e) => { const g = String(e.gameId), i = seen[g] || 0; seen[g] = i + 1; return typeof e.pcRaw === "number" ? e : { ...e, pcRaw: i }; });
    const gd2 = gl.find((x) => x.id === g2), gd1 = gl.find((x) => x.id === g1);
    check(gd1.date < gd2.date, `game 1 is the day before game 2 (${gd1.date}, ${gd2.date})`);
    const before = [{ date: gd1.date, season: "so far", pitches: evs.filter((e) => e.gameId === g1) }];
    const base = PCPeak.baseline(before, { season: "so far", kinds }), tonight = evs.filter((e) => e.gameId === g2);
    const fx = PCPeak.findings(tonight, base, { kinds }), dr = PCPeak.driftLog(tonight, base, { kinds });
    const r2 = await dv(`/app/t/${team}/reports/${g2}/${pids[0]}`), l2 = lineOk(r2.kv, T2[pids[0]]);
    check(r2.status === 200 && l2.ok, `game 2, Cole Ramsey's report: the line matches the field: ${l2.msg}`);
    const pageCells = Object.entries(r2.kv).filter(([k]) => /^oc\.\d+\.cell$/.test(k)).map(([, v]) => v);
    const wantCells = fx.shown.map((c) => `${c.pitch}|${c.variable}|${c.bucket}|${c.metric}|${c.k}/${c.n}|${c.base.toFixed(4)}`);
    check(!/first charted outing/i.test(r2.text) && JSON.stringify(pageCells) === JSON.stringify(wantCells),
      `game 2's outcome tracking compares with game 1 and matches the shared code on the raw events: ${wantCells.length} finding(s), ${fx.tested} situations checked`);
    check(fx.tested ? r2.text.includes(`${fx.tested} situations checked`) : /Not enough of any pitch/.test(r2.text), `the page says the same number of situations checked (${fx.tested})`);
    const pageDrift = Object.entries(r2.kv).filter(([k]) => /^drift\.\d+$/.test(k)).map(([, v]) => v);
    check(JSON.stringify(pageDrift) === JSON.stringify(dr.map((n) => `${n.pitch}|${n.metric}|${n.k}/${n.n}|${n.at}`)), `the drift notes match too (${pageDrift.length})`);
    // the season recap: both outings, and the season's findings
    const rc = await dv(`/app/t/${team}/roster/${pids[0]}/recap`);
    const sBase = PCPeak.baseline([before[0], { date: gd2.date, season: "so far", pitches: tonight }], { kinds, flat: true });
    const sFx = PCPeak.findings(evs, sBase, { kinds });
    const rcCells = Object.entries(rc.kv).filter(([k]) => /\.cell$/.test(k)).map(([, v]) => v);
    check(rc.status === 200 && String(rc.kv[`out.${g1}.pitches`]) === String(T1[pids[0]].pitches) && String(rc.kv[`out.${g2}.pitches`]) === String(T2[pids[0]].pitches) && String(rc.kv[`out.${g1}.k`]) === String(T1[pids[0]].k),
      `his recap lists both outings with the right pitches (and game 1's strikeouts) (${rc.kv[`out.${g1}.pitches`]}, ${rc.kv[`out.${g2}.pitches`]})`);
    check(JSON.stringify(rcCells) === JSON.stringify(sFx.shown.map((c) => `${c.pitch}|${c.variable}|${c.bucket}|${c.metric}|${c.k}/${c.n}|${c.base.toFixed(4)}`)),
      `the recap's outcome findings match the shared code on the season's raw events (${sFx.shown.length} shown)`);
    check(sFx.tested > 0 && rc.text.includes(`${sFx.tested} situations checked`), `and the recap says ${sFx.tested} situations checked, as the shared code does`);
    // go-live fix 3: what the engine learned, from the record this app wrote after game 2 and synced
    const lr = (await http("GET", `/rest/v1/learned?program_id=eq.${team}&id=eq.${encodeURIComponent("v2:" + pids[0])}&select=doc`, { token }))[0];
    const prof = (lr && lr.doc.profile && lr.doc.profile.pitches) || {}, nm = Object.fromEntries(srvP.find((r) => r.id === pids[0]).doc.pitches.map((d) => [d.id, d.name]));
    check(Object.values(prof).some((x) => x.n > 0), "the app's learned record for Cole Ramsey is on the server");
    const cellsIn = (p, label) => p.locator(`table[aria-label="${label}"] tbody tr`).evaluateAll((trs) => trs.map((tr) => [...tr.children].map((td) => td.textContent.trim())));
    const ids3 = Object.keys(prof).filter((id) => nm[id]);
    const same = (rows3) => ids3.length > 0 && rows3.length === ids3.length && ids3.every((id) => { const x = prof[id], c = rows3.find((r) => r[0] === nm[id]);
      return !!c && parseInt(c[1], 10) === x.n && c[2].endsWith("→ " + x.talent.grade.toFixed(1)) && c[3].endsWith("→ " + x.talent.command.toFixed(1)); });
    await dv(`/app/t/${team}/roster/${pids[0]}/stats`);
    const cc = await cellsIn(pp, "Learned values and grades");
    check(same(cc), `the coach's stats page shows what it learned, pitch by pitch (${cc.map((r) => r.join(" ")).join("; ") || "nothing"})`);
    if (db) {   // and the player's own page, through pc_my_learned
      const u3 = await http("POST", "/auth/v1/admin/users", { key: SECRET, body: { email: "cole@test.local", password: PASS, email_confirm: true } });
      await db.query("insert into public.members (program_id, user_id, role) values ($1, $2, 'player')", [team, u3.id]);
      await db.query("insert into public.player_links (program_id, user_id, pitcher_id) values ($1, $2, $3)", [team, u3.id, pids[0]]);
      const pc = await browser.newContext({ viewport: { width: 1280, height: 900 } }), pl = await pc.newPage();
      await pl.goto(SITE + "/login"); await pl.getByLabel(/email/i).first().fill("cole@test.local"); await pl.getByLabel(/password/i).first().fill(PASS);
      await pl.getByRole("button", { name: /sign in|log in/i }).first().click(); await pl.waitForURL(/\/app/, { timeout: 15000 }).catch(() => {});
      await pl.goto(SITE + `/app/me/${team}/${pids[0]}/learned`); await pl.waitForLoadState("networkidle").catch(() => {});
      const mine3 = await cellsIn(pl, "What the engine learned");
      check(same(mine3), `the player's own page shows the same (${mine3.map((r) => r.join(" ")).join("; ") || "nothing"})`);
      await pc.close();
    }
    await sb.close();

    check(!errs.length, "no page errors" + (errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""));
    check(!/Error:|⨯/.test(webLog), "no server errors" + (/Error:|⨯/.test(webLog) ? ":\n" + webLog.split("\n").filter((l) => /Error|⨯/.test(l)).slice(0, 5).join("\n") : ""));
    console.log(`\n(game 1: ${g1}, game 2: ${g2}, team ${team})`);
  } finally {
    await browser.close(); web.kill(); if (db) await db.end();
  }
  console.log(fails ? `\n${fails} of ${checks} V1.4 game check(s) FAILED` : `\nall ${checks} V1.4 game checks passed`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
