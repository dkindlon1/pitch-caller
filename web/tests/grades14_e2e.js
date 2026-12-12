/*
 * V1.4 round 2, job HP (Drew, Dec 12, answer 3): the portal's arsenal forms get Strike and Confidence 1-10, coach and
 * player views, same permissions as the existing grade fields, and what they save syncs to the iPad. Against a real
 * local Supabase and the built site:
 *   1. a high school team's coach sees both boxes with the suggestion (twice command / stuff), ticks Confirmed on one
 *      pitch and types his own strike grade on another: both count; the iPad's own check (app/v14_data.js) on what it
 *      pulls through pc_pull says the game can start;
 *   2. the player changes a strike grade: it saves, the history shows it, it waits for the coach ("Waiting"), and the
 *      iPad holds the game on that pitch; his confidence change alone keeps the confirmation;
 *   3. the coach sees "changed by player" and confirms it again; a viewer sees the boxes but can't change them;
 *   4. a college team has no boxes, and saving its form leaves the fields as they were.
 * Screenshots go to web/tests/screens (not committed).
 * Run from the repo root after `npm run build` in web/, with `npx supabase@2.122.1 start` running:
 *   node web/tests/grades14_e2e.js
 */
const { chromium } = require("playwright");
const { Client } = require("pg");
const path = require("path"), fs = require("fs"), { spawn, execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "../.."), WEB = path.join(__dirname, ".."), PORT = 3197, SITE = `http://localhost:${PORT}`;
const CLI = ["-y", "supabase@2.122.1"];
const D14 = require(path.join(ROOT, "app/v14_data.js"));
let fails = 0;
const check = (ok, msg) => { console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const status = () => JSON.parse(execFileSync("npx", [...CLI, "status", "-o", "json"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString());

(async () => {
  let S = status();
  if (!/127\.0\.0\.1|localhost/.test(S.API_URL)) throw new Error("refusing to run against a non-local Supabase: " + S.API_URL);
  console.log("(resetting the local database: migrations applied fresh)");
  execFileSync("npx", [...CLI, "db", "reset", "--local"], { cwd: ROOT, stdio: ["ignore", "ignore", "inherit"] });
  S = status();
  const API = S.API_URL, PUB = S.PUBLISHABLE_KEY, SECRET = S.SECRET_KEY;
  const db = new Client({ connectionString: S.DB_URL }); await db.connect();
  const http = async (method, url, { key = PUB, token, body } = {}) => {
    for (let i = 0; ; i++) {
      const res = await fetch(API + url, { method, headers: { apikey: key, authorization: `Bearer ${token || key}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => null);
      if (res.status === 503 && i < 20) { await wait(500); continue; }
      if (!res.ok) throw new Error(`${method} ${url}: ${res.status} ${JSON.stringify(json)}`);
      return json;
    }
  };
  const PASS = "test-pass-1234", U = {};
  for (const n of ["coach", "kid", "viewer", "ccoach"]) U[n] = (await http("POST", "/auth/v1/admin/users", { key: SECRET, body: { email: `${n}@test.local`, password: PASS, email_confirm: true } })).id;
  const tokenOf = async (n) => (await http("POST", "/auth/v1/token?grant_type=password", { body: { email: `${n}@test.local`, password: PASS } })).access_token;
  const rpc = async (n, fn, args = {}) => http("POST", `/rest/v1/rpc/${fn}`, { token: await tokenOf(n), body: args });
  const newTeam = async (n, name, level) => {
    const org = await rpc(n, "pc_create_org", { name, level });
    const team = await rpc(n, "pc_create_team", { org, name, level, timezone: "America/New_York", join_as: "head" });
    await db.query("update public.organizations set billing_status = 'active' where id = $1", [org]);
    await db.query("update public.programs set status = 'active' where id = $1", [team]);
    return team;
  };
  const team = await newTeam("coach", "Lakeside Hawks", "hs"), college = await newTeam("ccoach", "RIT Tigers", "college_d3");
  const t0 = Date.now(), P1 = "pit_ace1aaaaaaaaaaaaaaaaaaaaaaaa", PC = "pit_col1cccccccccccccccccccccccc", OURS = "tea_ours0000000000000000000000";
  const pitch = (id, name, type, kind, grade, command, extra = {}) => ({ id, type, name, kind, shape: "", grade, command, feel: 0.7, velo: "", ivb: "", hb: "", spin: "",
    active: true, strike_grade: "", confidence_grade: "", strike_confirmed: false, ...extra });
  await rpc("coach", "pc_push", { p: team, tbl: "teams", rows: [{ id: OURS, createdAt: t0, updatedAt: t0, name: "Lakeside Hawks", isOurs: true }] });
  await rpc("coach", "pc_push", { p: team, tbl: "pitchers", rows: [{ id: P1, createdAt: t0, updatedAt: t0, teamId: OURS, name: "Avery Brooks", number: "21", hand: "R", role: "SP",
    pitches: [pitch("pt_fb1", "Fastball", "Four-seam", "FB", 3, 3), pitch("pt_sl1", "Slider", "Slider", "SL", 4, 2), pitch("pt_ch1", "Changeup", "Changeup", "CH", 2, 4, { active: false })] }] });
  await rpc("ccoach", "pc_push", { p: college, tbl: "pitchers", rows: [{ id: PC, createdAt: t0, updatedAt: t0, teamId: "tea_col", name: "Sam Lee", number: "7", hand: "L", role: "RP",
    pitches: [pitch("pt_fbc", "Fastball", "Four-seam", "FB", 3, 3, { strike_grade: 5, confidence_grade: 4, strike_confirmed: true })] }] });
  const tok = await rpc("coach", "pc_invite", { p: team, member_role: "player", pitcher: P1, invite_email: null, under13: false });
  await rpc("kid", "pc_accept_invite", { tok });
  const tokV = await rpc("coach", "pc_invite", { p: team, member_role: "viewer", pitcher: null, invite_email: null, under13: false });
  await rpc("viewer", "pc_accept_invite", { tok: tokV });

  const web = spawn(process.execPath, [path.join(WEB, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT), "-H", "localhost"], {
    cwd: WEB, env: { ...process.env, SUPABASE_URL: API, SUPABASE_PUBLISHABLE_KEY: PUB, SUPABASE_SERVICE_ROLE_KEY: SECRET, NODE_ENV: "production" }, stdio: ["ignore", "pipe", "pipe"] });
  let webLog = ""; web.stdout.on("data", (d) => (webLog += d)); web.stderr.on("data", (d) => (webLog += d));
  for (let i = 0; i < 60; i++) { try { if ((await fetch(SITE + "/login")).ok) break; } catch {} await wait(500); }

  const browser = await chromium.launch();
  const errs = [];
  const fresh = async (w = 1180, h = 900) => { const p = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage(); p.on("pageerror", (e) => errs.push(String(e))); return p; };
  const settle = async (p) => { await p.waitForLoadState("networkidle").catch(() => {}); };
  const text = async (p, re) => { let t = ""; for (let i = 0; i < 50; i++) { t = (await p.locator("main:visible").first().innerText().catch(() => "")).replace(/\s+/g, " "); if (!re || re.test(t)) return t; await wait(200); } return t; };
  const goto = async (p, u) => { const r = await p.goto(SITE + u); await settle(p); return r; };
  const submit = async (p, form, button, to) => {
    const before = p.url();
    await p.getByRole("form", { name: form, exact: true }).getByRole("button", { name: button }).first().click();
    await p.waitForURL(to || ((u) => u.href !== before), { timeout: 15000 }).catch(() => {});
    await settle(p);
  };
  const signIn = async (p, n) => {
    await goto(p, "/login?next=/app");
    const f = p.getByRole("form", { name: "Sign in" });
    await f.getByLabel("Email").fill(`${n}@test.local`); await f.getByLabel("Password").fill(PASS);
    await f.getByRole("button", { name: "Sign in" }).click(); await p.waitForURL((u) => u.pathname === "/app", { timeout: 10000 }).catch(() => {}); await settle(p);
  };
  const doc = async (t, id) => (await db.query("select doc from public.pitchers where program_id = $1 and id = $2", [t, id])).rows[0].doc;
  // what the iPad gets: the coach's own pc_pull, as JSON, read with the app's own V1.4 check
  const ipad = async () => { const r = await rpc("coach", "pc_pull", { p: team, tbl: "pitchers", after_xid: 0, after_id: "", lim: 500 }); return r.rows.find((x) => x.id === P1); };
  const shots = path.join(ROOT, "web/tests/screens"); fs.mkdirSync(shots, { recursive: true });
  // the portal fades rows in: wait for every animation to end before a screenshot
  const shoot = async (p, name) => { await p.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect && a.effect.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})))); await p.screenshot({ path: path.join(shots, name), fullPage: true }); };
  const fits = async (p) => p.evaluate(() => { const w = document.querySelector(".tbl-scroll"); return w ? w.scrollWidth <= w.clientWidth + 1 : false; });
  const box = (p, label) => p.getByRole("form", { name: "Pitcher", exact: true }).getByLabel(label, { exact: false });

  try {
    console.log("1. The coach (high school): suggestion, Confirmed, his own number; the iPad can start the game");
    let pull = await ipad();
    check(JSON.stringify(D14.missingGrades(pull)) === JSON.stringify(["Fastball", "Slider"]), "before: the iPad holds the game on both pitches in use (" + D14.missingGrades(pull).join(", ") + ")");
    const coach = await fresh();
    await signIn(coach, "coach");
    await goto(coach, `/app/t/${team}/roster/${P1}`);
    const heads = await coach.getByRole("table", { name: "Arsenal" }).locator("th").allInnerTexts();
    check(["Strike", "Confidence", "Confirmed"].every((h) => heads.includes(h)), "the arsenal table has Strike, Confidence and Confirmed (" + heads.join(" | ") + ")");
    const s1 = coach.getByLabel(/^Pitch 1 strike, 1 to 10/), s2 = coach.getByLabel(/^Pitch 2 strike, 1 to 10/), c2 = coach.getByLabel(/^Pitch 2 confidence, 1 to 10/);
    check(await s1.getAttribute("placeholder") === "6" && await s2.getAttribute("placeholder") === "4" && await c2.getAttribute("placeholder") === "8" && await s1.inputValue() === "",
      "blank boxes show the suggestion: twice command (strike 6, 4) and twice stuff (confidence 8)");
    check(/suggested 6/.test(await s1.getAttribute("aria-label")), "and a screen reader hears it as a suggestion");
    check(!(await coach.getByLabel("Pitch 1 strike grade confirmed").isChecked()), "not confirmed yet");
    check(await fits(coach), "on a laptop-wide screen the whole arsenal table fits, no sideways scroll to reach Confirmed");
    const roomy = await coach.evaluate(() => [...document.querySelectorAll(".arsenal input[name^=name_], .arsenal input[name^=velo_]")].every((e) => e.scrollWidth <= e.clientWidth + 1 && e.clientWidth >= (e.name.startsWith("velo") ? 40 : 100)));
    check(roomy, "and the pitch names and the velo boxes still have room (not cut off)");
    await shoot(coach, "grades14-coach-before.png");
    await coach.getByLabel("Pitch 1 strike grade confirmed").check();
    await s2.fill("7");
    await submit(coach, "Pitcher", "Save", (u) => /ok=saved/.test(u.search));
    let d = await doc(team, P1);
    check(d.pitches[0].strike_grade === 6 && d.pitches[0].confidence_grade === 6 && d.pitches[0].strike_confirmed === true, "Confirmed on a blank pitch: it takes the suggestion (6 and 6), confirmed");
    check(d.pitches[1].strike_grade === 7 && d.pitches[1].confidence_grade === "" && d.pitches[1].strike_confirmed === true, "his own strike grade is confirmed by typing it; the blank confidence stays blank");
    check(d.pitches[2].strike_grade === "" && d.pitches[2].strike_confirmed === false && d.pitches[0].grade === 3 && d.pitches[1].command === 2, "the pitch not in use and the 1-5 grades are untouched");
    pull = await ipad();
    check(D14.missingGrades(pull).length === 0 && pull.pitches.slice(0, 2).every((x) => D14.pitchGrades(x).strike_confirmed), "the iPad pulls it: every pitch in use confirmed, the game can start");
    check(await coach.getByLabel("Pitch 2 strike grade confirmed").isChecked() && await s2.inputValue() === "7", "the page shows what was saved");
    await shoot(coach, "grades14-coach-saved.png");
    await coach.goto(SITE + `/app/t/${team}/roster/${P1}`); await settle(coach);
    await submit(coach, "Pitcher", "Save", (u) => /ok=saved/.test(u.search));
    d = await doc(team, P1);
    check(d.pitches[1].confidence_grade === "" && d.pitches[1].strike_confirmed === true && d.pitches[0].confidence_grade === 6,
      "saving again without touching anything fills nothing: the blank confidence stays blank (review 1)");

    console.log("2. The player changes his numbers");
    const kid = await fresh();
    await signIn(kid, "kid");
    await goto(kid, `/app/me/${team}/${P1}/arsenal`);
    const kt = await text(kid, /Strike/);
    check(/Your coach confirms strike grades/.test(kt) && /Confirmed/.test(kt), "his arsenal has both boxes, says his coach confirms, and shows them confirmed");
    const kf = kid.getByRole("form", { name: "Arsenal" });
    await kf.getByLabel(/^Pitch 1 confidence, 1 to 10/).fill("9");
    await kf.getByLabel(/^Pitch 2 strike, 1 to 10/).fill("9");
    await submit(kid, "Arsenal", "Save", (u) => /ok=saved/.test(u.search));
    d = await doc(team, P1);
    check(d.pitches[0].confidence_grade === 9 && d.pitches[0].strike_confirmed === true, "his confidence change alone keeps the pitch confirmed");
    check(d.pitches[1].strike_grade === 9 && d.pitches[1].strike_confirmed === false, "his strike grade change saves and waits for the coach");
    const h = (await db.query("select field, old_value, new_value, by_role from public.grade_history where program_id = $1 and pitcher_id = $2 order by id", [team, P1])).rows;
    check(h.some((x) => x.field === "strike_grade" && +x.old_value === 7 && +x.new_value === 9 && x.by_role === "player")
      && h.some((x) => x.field === "confidence_grade" && +x.old_value === 6 && +x.new_value === 9 && x.by_role === "player"), "both changes are in the grade history, by the player");
    const kt2 = await text(kid, /Waiting for your coach/);
    check(/Waiting for your coach/.test(kt2) && /No strike grade yet/.test(kt2) && /Slider strike grade 7 → 9 · you/.test(kt2), "he sees \"Waiting for your coach\" (and a dash that reads \"No strike grade yet\" on the pitch with none) and his change in the history");
    await shoot(kid, "grades14-player.png");
    const kphone = await fresh(390, 844); await signIn(kphone, "kid"); await goto(kphone, `/app/me/${team}/${P1}/arsenal`);
    await shoot(kphone, "grades14-player-phone.png");
    pull = await ipad();
    check(JSON.stringify(D14.missingGrades(pull)) === JSON.stringify(["Slider"]), "the iPad pulls it: the game waits on the Slider (" + D14.missingGrades(pull).join(", ") + ")");

    console.log("3. A coach page opened before the player's change; then the coach confirms it again; a viewer can't change anything");
    // the coach's page still shows the Slider at 7, confirmed (opened before the player's 9): he saves it for a velo change
    await coach.getByLabel("Pitch 1 velocity, mph").fill("84");
    await submit(coach, "Pitcher", "Save", (u) => /ok=saved_stale14/.test(u.search));
    d = await doc(team, P1);
    check(/saved_stale14/.test(coach.url()) && d.pitches[0].velo === 84 && d.pitches[1].strike_grade === 9 && d.pitches[1].strike_confirmed === false,
      "an old page saved: the velo saves, the player's 9 stays and stays unconfirmed (review 2) (" + coach.url().split("?")[1] + " " + JSON.stringify(d.pitches.map((x) => [x.velo, x.strike_grade, x.strike_confirmed])) + ")");
    check(/changed somewhere else after you opened this page/.test(await text(coach, /somewhere else/)), "and the page says the newer numbers were kept");

    await goto(coach, `/app/t/${team}/roster/${P1}`);
    const ct = await text(coach, /changed by player/i);
    check(/2 changed by player/i.test(ct) && /Slider strike grade 7 → 9/.test(ct), "his page: \"changed by player\", with the strike grade change");
    check(!(await coach.getByLabel("Pitch 2 strike grade confirmed").isChecked()) && await coach.getByLabel("Pitch 1 strike grade confirmed").isChecked(), "Confirmed is off on the Slider only");
    await coach.getByLabel("Pitch 2 strike grade confirmed").check();
    await submit(coach, "Pitcher", "Save", (u) => /ok=saved/.test(u.search));
    d = await doc(team, P1);
    check(d.pitches[1].strike_grade === 9 && d.pitches[1].strike_confirmed === true && D14.missingGrades(await ipad()).length === 0, "confirmed at 9: the iPad can start the game again");
    const viewer = await fresh();
    await signIn(viewer, "viewer");
    await goto(viewer, `/app/t/${team}/roster/${P1}`);
    check(await viewer.getByLabel(/^Pitch 1 strike, 1 to 10/).isDisabled() && await viewer.getByLabel("Pitch 1 strike grade confirmed").isDisabled()
      && await viewer.getByRole("button", { name: "Save" }).count() === 0, "a viewer sees the boxes but can't change them (as the 1-5 grades)");
    // the iPad removes the Fastball while the coach's page is open; he renames the Changeup and saves
    await goto(coach, `/app/t/${team}/roster/${P1}`);
    const cur = await doc(team, P1);
    await rpc("coach", "pc_push", { p: team, tbl: "pitchers", rows: [{ ...cur, pitches: cur.pitches.slice(1), updatedAt: Date.now() }] });
    await coach.getByLabel("Pitch 3 name").fill("Circle change");
    await submit(coach, "Pitcher", "Save", (u) => /ok=saved/.test(u.search));
    d = await doc(team, P1);
    check(d.pitches.length === 2 && d.pitches[0].name === "Slider" && d.pitches[0].strike_grade === 9 && d.pitches[0].strike_confirmed === true && d.pitches[0].active === true
      && d.pitches[1].name === "Circle change" && d.pitches[1].active === false && d.pitches[1].strike_confirmed === false,
      "a pitch removed on the iPad while the page was open: every row still lands on its own pitch (review 3) (" + JSON.stringify(d.pitches.map((x) => [x.name, x.strike_grade, x.strike_confirmed, x.active])) + ")");
    // the iPad's Setup added a pitch with no id: its row is locked until a save gives it one (review 4)
    const cur2 = await doc(team, P1);
    await rpc("coach", "pc_push", { p: team, tbl: "pitchers", rows: [{ ...cur2, updatedAt: Date.now(), pitches: cur2.pitches.concat({ name: "Changeup 2", kind: "CH", type: "Changeup", grade: 3, command: 3, feel: 0.6, shape: "fade", velo: "", strike_grade: "", confidence_grade: "", strike_confirmed: false }) }] });
    await goto(coach, `/app/t/${team}/roster/${P1}`);
    check(await coach.getByLabel("Pitch 3 name").isDisabled() && await coach.getByLabel(/^Pitch 3 strike, 1 to 10/).isDisabled() && /without an id of its own is shown locked here: change it on the iPad/.test(await text(coach, /locked/)),
      "a pitch with no id: its row is locked, and the page says to change it on the iPad");
    await coach.getByLabel("Pitch 1 velocity, mph").fill("85");
    await submit(coach, "Pitcher", "Save", (u) => /ok=saved/.test(u.search));
    d = await doc(team, P1);
    check(d.pitches[2].id === undefined && d.pitches[2].name === "Changeup 2" && d.pitches[2].grade === 3 && d.pitches[2].active !== false && d.pitches[0].velo === 85 && d.pitches[0].strike_grade === 9,
      "a save keeps it exactly as it is, with no id given (the iPad's learner keys it by name) (review 5)");
    // the player gives his confirmed Slider another type: it waits for the coach again (review 6)
    await goto(kid, `/app/me/${team}/${P1}/arsenal`);
    await kid.getByRole("form", { name: "Arsenal" }).getByLabel("Pitch 1 type").selectOption("Curveball");
    await submit(kid, "Arsenal", "Save", (u) => /ok=saved/.test(u.search));
    d = await doc(team, P1);
    check(d.pitches[0].kind === "CB" && d.pitches[0].strike_grade === 9 && d.pitches[0].strike_confirmed === false, "a player who changes a pitch's type: its strike grade waits for the coach again");
    // his page is open; the coach (on the iPad) makes it a sweeper and confirms it; he saves his old page untouched (review 8)
    await goto(kid, `/app/me/${team}/${P1}/arsenal`);
    const cur3 = await doc(team, P1);
    await rpc("coach", "pc_push", { p: team, tbl: "pitchers", rows: [{ ...cur3, updatedAt: Date.now(), pitches: cur3.pitches.map((x, j) => j === 0 ? { ...x, type: "Sweeper", kind: "SL", shape: "sweep", strike_confirmed: true } : x) }] });
    await submit(kid, "Arsenal", "Save", (u) => /ok=saved/.test(u.search));
    d = await doc(team, P1);
    check(/saved_stale14/.test(kid.url()) && d.pitches[0].type === "Sweeper" && d.pitches[0].strike_confirmed === true,
      "an old player page saved: the coach's newer type and confirmation stay, and the page says so (" + JSON.stringify([d.pitches[0].type, d.pitches[0].strike_confirmed]) + ")");
    const cphone = await fresh(390, 844); await signIn(cphone, "coach"); await goto(cphone, `/app/t/${team}/roster/${P1}`);
    check(await cphone.evaluate(() => [...document.querySelectorAll(".arsenal input[name^=name_], .arsenal select")].every((e) => e.clientWidth >= 100)), "on a phone the pitch name and type boxes keep their width (the table scrolls sideways)");
    await shoot(cphone, "grades14-coach-phone.png");

    console.log("4. A college team: no boxes, nothing changed");
    const cc = await fresh();
    await signIn(cc, "ccoach");
    await goto(cc, `/app/t/${college}/roster/${PC}`);
    const cheads = await cc.getByRole("table", { name: "Arsenal" }).locator("th").allInnerTexts();
    check(!cheads.includes("Strike") && !cheads.includes("Confidence") && !cheads.includes("Confirmed"), "no Strike, Confidence or Confirmed columns (" + cheads.join(" | ") + ")");
    await cc.getByLabel("Pitch 1 stuff").fill("4");
    await submit(cc, "Pitcher", "Save", (u) => /ok=saved/.test(u.search));
    const dc = await doc(college, PC);
    check(dc.pitches[0].grade === 4 && dc.pitches[0].strike_grade === 5 && dc.pitches[0].confidence_grade === 4 && dc.pitches[0].strike_confirmed === true, "saving its form keeps the 1-10 fields as they were");

    check(errs.length === 0, "no page errors" + (errs.length ? ": " + errs.join(" | ") : ""));
  } catch (e) { fails++; console.log("  FAIL " + (e && e.stack || e)); console.log(webLog.slice(-2000)); }
  finally { await browser.close(); web.kill(); await db.end(); }
  console.log(fails ? `${fails} FAILED` : "ALL V1.4 PORTAL GRADE BOX CHECKS PASSED");
  process.exit(fails ? 1 : 0);
})();
