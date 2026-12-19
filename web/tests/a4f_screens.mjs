// A4f: the screens A4f changed, at laptop and iPhone sizes, for Drew (screenshots saved outside the repo, never committed).
// Local production server on 3120, LOCAL Supabase seeded by web/tests/dash_seed.js, TEST DATA. It lays its own data
// (v14/analytics/a4/seed_a4.mjs plus a few picks and a developing mark) and takes all of it away in its finally.
//   1. who set it (ruling 2): his pick and a coach's, as chips under the map and in the pitch sheet, on his own screen
//      (Sim Pitcher 40's account, which a parent of a child also signs in on) and on a coach's
//   2. a pitch whose only uploads are marked developing (ruling 1, question 3)
//   3. the record and the pick both shown in a sheet (ruling 3)
//   4. fit notes 1 and 4 in their one text (ruling 4)
//   node web/tests/a4f_screens.mjs [--url http://localhost:3120] [--out <folder outside the repo>]
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const { Client } = require("pg");
const here = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(here, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const URL_ = arg("--url", "http://localhost:3120");
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(URL_)) throw new Error("local servers only");
const OUT = path.resolve(arg("--out", path.join(process.env.TEMP || "/tmp", "a4f_screens")));
if (OUT.toLowerCase().startsWith(path.resolve(ROOT).toLowerCase() + path.sep)) throw new Error("screenshots go outside the repo");
fs.mkdirSync(OUT, { recursive: true });
const seed = JSON.parse(fs.readFileSync(path.join(here, "screens/dash_seed.json"), "utf8"));
const SEED_A4 = path.join(ROOT, "v14/analytics/a4/seed_a4.mjs");
const seedA4 = (...a) => console.log(execFileSync(process.execPath, [SEED_A4, ...a], { cwd: ROOT, stdio: ["ignore", "pipe", "inherit"] }).toString().trim());
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) throw new Error("local Supabase only");
const db = new Client({ connectionString: S.DB_URL }); await db.connect();
const T = seed.team, TO = seed.otherTeam;
let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) { pass++; console.log(`  ok   ${what}`); } else { fail++; console.log(`  FAIL ${what}`); } };
const SIZES = [["laptop", { width: 1366, height: 900 }], ["iphone", { width: 390, height: 844 }]];
const b = await chromium.launch();
const login = async (email, viewport) => {
  const ctx = await b.newContext({ viewport, deviceScaleFactor: viewport.width < 500 ? 2 : 1 }), page = await ctx.newPage();
  await page.goto(URL_ + "/login");
  await page.getByLabel("Email").first().fill(email); await page.getByLabel("Password").first().fill(seed.pass);
  await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/\/app/, { timeout: 30000 });
  return { ctx, page };
};
const shot = async (page, name, sel) => { const el = page.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: path.join(OUT, `${name}.png`) }); };
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const put = (pit, pitch, card, kind, tag, side, as) => db.query("insert into public.perceived_shapes (program_id, pitcher_id, pitch_id, card, kind, tag, side, set_as) values ($1, $2, $3, $4, $5, $6, $7, $8)", [T, pit, pitch, card, kind, tag, side, as]);
let devIds = [];
try {
  seedA4();
  // his pick and a coach's on Sim Pitcher 40 (no uploads: chips), and a coach's pick on Sim Pitcher 50's slider, whose
  // uploads are marked developing for this look only
  await db.query("delete from public.perceived_shapes where program_id = $1 and pitcher_id = any($2::text[])", [T, ["pit_sim40", "pit_sim50"]]);
  await put("pit_sim40", "pt_pit_sim40_FB", "FB runs", "FB", "runs", "arm", "player");
  await put("pit_sim40", "pt_pit_sim40_CH", "CH split", "CH", "split", "arm", "coach");
  await put("pit_sim50", "pt_pit_sim50_SL", "SL tight", "SL", "tight", "glove", "coach");
  devIds = (await db.query("update public.upload_pitches set developing = true where program_id = $1 and pitcher_id = 'pit_sim50' and pitch_type = 'Slider' and not developing returning upload_id || ':' || idx k", [T])).rows.map((r) => r.k);
  for (const [size, vp] of SIZES) {
    console.log(`== ${size}`);
    // 1a. his own screen
    { const { ctx, page } = await login("newbie@test.local", vp), base = `${URL_}/app/me/${T}/pit_sim40/dashboard`;
      await page.goto(base, { waitUntil: "networkidle" });
      const t = await page.locator(".pw-ars").innerText();
      check(/You said: running/.test(t) && /Your coach said: split/.test(t) && await fits(page), `${size}, his screen: chips "You said: running", "Your coach said: split"`);
      await shot(page, `${size}-1a-his-screen-chips`, ".pw-ars");
      await page.goto(`${base}?pitch=pt_pit_sim40_FB#pw-h`, { waitUntil: "networkidle" });
      check(/You said: running/.test(await page.locator(".pv-sheet .pw-sec").innerText()), `${size}, his screen: his pick's sheet, "You said"`);
      await shot(page, `${size}-1b-his-screen-his-pick-sheet`, ".pv-sheet .pw-sec");
      await page.goto(`${base}?pitch=pt_pit_sim40_CH#pw-h`, { waitUntil: "networkidle" });
      check(/Your coach said: split/.test(await page.locator(".pv-sheet .pw-sec").innerText()), `${size}, his screen: a coach's pick's sheet, "Your coach said"`);
      await shot(page, `${size}-1c-his-screen-coach-pick-sheet`, ".pv-sheet .pw-sec");
      await ctx.close(); }
    // 1b. a coach's screen
    { const { ctx, page } = await login("coach@test.local", vp), base = `${URL_}/app/t/${T}/roster/pit_sim40/dashboard`;
      await page.goto(base, { waitUntil: "networkidle" });
      const t = await page.locator(".pw-ars").innerText();
      check(/He said: running/.test(t) && /Coach set: split/.test(t) && await fits(page), `${size}, coach's screen: chips "He said: running", "Coach set: split"`);
      await shot(page, `${size}-1d-coach-screen-chips`, ".pw-ars");
      await page.goto(`${base}?pitch=pt_pit_sim40_FB#pw-h`, { waitUntil: "networkidle" });
      check(/He said: running/.test(await page.locator(".pv-sheet .pw-sec").innerText()), `${size}, coach's screen: his pick's sheet, "He said"`);
      await shot(page, `${size}-1e-coach-screen-his-pick-sheet`, ".pv-sheet .pw-sec");
      await page.goto(`${base}?pitch=pt_pit_sim40_CH#pw-h`, { waitUntil: "networkidle" });
      check(/Coach set: split/.test(await page.locator(".pv-sheet .pw-sec").innerText()), `${size}, coach's screen: a coach's pick's sheet, "Coach set"`);
      await shot(page, `${size}-1f-coach-screen-coach-pick-sheet`, ".pv-sheet .pw-sec");
      // 2. developing only
      await page.goto(`${URL_}/app/t/${T}/roster/pit_sim50/dashboard`, { waitUntil: "networkidle" });
      check(devIds.length > 0 && (await page.locator(".pw-muted-line .pw-dev").count()) === 1 && (await page.locator("section.pw .pw-dev").count()) === 1, `${size}: Sim Pitcher 50's slider, developing uploads only: tagged "developing" under the map and in its row`);
      await shot(page, `${size}-2a-developing-under-map`, ".pw-muted-line");
      await shot(page, `${size}-2b-developing-row`, "section.pw");
      await ctx.close(); }
    // 3 and 4: the other school's team
    { const { ctx, page } = await login("other@test.local", vp);
      await page.goto(`${URL_}/app/t/${TO}/roster/pit_a4_record/dashboard?pitch=pt_pit_a4_record_FB#pw-h`, { waitUntil: "networkidle" });
      const t = await page.locator(".pv-sheet .pw-sec").innerText();
      check(/Coach set: running/.test(t) && /In his record: riding\. The pick and the record differ; fit notes follow the record/.test(t), `${size}: the record and the pick both shown (fastball: record riding, coach set running)`);
      await shot(page, `${size}-3-record-and-pick-sheet`, ".pv-sheet .pw-sec");
      await page.goto(`${URL_}/app/t/${TO}/roster/pit_a4_lefty/dashboard#h-fit`, { waitUntil: "networkidle" });
      const f = await page.locator("section.fit").innerText();
      check(/run in on a same-handed hitter/.test(f) && /away from a same-handed hitter/.test(f) && !/right-handed|left-handed/.test(f), `${size}: fit notes 1 and 4, "a same-handed hitter" (a lefty)`);
      await shot(page, `${size}-4-fit-notes-1-and-4`, "section.fit");
      await ctx.close(); }
  }
} finally {
  await db.query("update public.upload_pitches set developing = false where program_id = $1 and upload_id || ':' || idx = any($2)", [T, devIds]);
  await db.query("delete from public.perceived_shapes where program_id = $1 and pitcher_id = any($2::text[])", [T, ["pit_sim40", "pit_sim50"]]);
  await b.close(); await db.end();
  seedA4("--undo");
}
console.log(`\nscreenshots: ${OUT}`);
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
