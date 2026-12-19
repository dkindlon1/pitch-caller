// A4e: every A4 screen at laptop, iPad and iPhone sizes, through the real pages (local production server on 3120,
// LOCAL Supabase seeded by web/tests/dash_seed.js and then v14/analytics/a4/seed_a4.mjs, TEST DATA). For each screen it
// checks what the screen must show and that nothing is wider than the screen, every control is 44 px or more, measured is
// solid and borrowed (fit notes) dashed; and it saves a screenshot for Drew to a folder outside the repo (never committed).
//   node web/tests/a4_screens.mjs [--url http://localhost:3120] [--out <folder outside the repo>]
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
const OUT = path.resolve(arg("--out", path.join(process.env.TEMP || "/tmp", "a4_screens")));
if (OUT.toLowerCase().startsWith(path.resolve(ROOT).toLowerCase())) throw new Error("screenshots go outside the repo");
fs.mkdirSync(OUT, { recursive: true });
const seed = JSON.parse(fs.readFileSync(path.join(here, "screens/dash_seed.json"), "utf8"));
// A4e review 2: this test lays its own TEST DATA and takes it away in its finally, so the other suites never see it
const SEED_A4 = path.join(ROOT, "v14/analytics/a4/seed_a4.mjs");
const seedA4 = (...a) => console.log(execFileSync(process.execPath, [SEED_A4, ...a], { cwd: ROOT, stdio: ["ignore", "pipe", "inherit"] }).toString().trim());
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) throw new Error("local Supabase only");
const db = new Client({ connectionString: S.DB_URL }); await db.connect();
const T = seed.team, TO = seed.otherTeam;
let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) { pass++; console.log(`  ok   ${what}`); } else { fail++; console.log(`  FAIL ${what}`); } };
const SIZES = [["laptop", { width: 1366, height: 900 }], ["ipad", { width: 820, height: 1180 }], ["iphone", { width: 390, height: 844 }]];

const b = await chromium.launch();
const login = async (email, viewport) => {
  const ctx = await b.newContext({ viewport, deviceScaleFactor: viewport.width < 500 ? 2 : 1 }), page = await ctx.newPage();
  await page.goto(URL_ + "/login");
  await page.getByLabel("Email").first().fill(email); await page.getByLabel("Password").first().fill(seed.pass);
  await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/\/app/, { timeout: 30000 });
  return { ctx, page };
};
const small = async (page, sel) => page.$$eval(`${sel} :is(a, button, label, input[type=radio])`, (els) => els.filter((e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; if (e.matches("input[type=radio]")) return false; return r.height < 44; }).map((e) => (e.textContent || e.getAttribute("aria-label") || e.tagName).trim().slice(0, 30)));
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const shot = async (page, name, sel) => {
  const file = path.join(OUT, `${name}.png`);
  if (sel) { const el = page.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: file }); } else await page.screenshot({ path: file });
  return file;
};
const style = (page, sel) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).borderStyle);
const sw0 = (await db.query("select projected_players from public.programs where id = $1", [T])).rows[0].projected_players;

try {
  seedA4();
  const TC = JSON.parse(fs.readFileSync(path.join(here, "screens/a4_seed.json"), "utf8")).college;
  for (const [size, vp] of SIZES) {
    console.log(`== ${size} (${vp.width} x ${vp.height})`);
    // 1. the shape input: the player's own slider sheet
    {
      const { ctx, page } = await login("player@test.local", vp);
      await page.goto(`${URL_}/app/me/${T}/pit_sim14/dashboard?pitch=pt_pit_sim14_SL#pw-h`, { waitUntil: "networkidle" });
      const sec = page.locator(".pv-sheet .pw-sec");
      check(!/\bhis\b/i.test(await sec.innerText()) && (await sec.locator(".pw-card").count()) === 4 && (await small(page, ".pv-sheet .pw-sec")).length === 0 && await fits(page), `${size}: the shape input (his slider: four cards, how much, 44 px, fits)`);
      await shot(page, `${size}-01-input`, ".pv-sheet .pw-sec");
      // his own pitch that only he described (A4e review 1): the player is linked to Sim Pitcher 22 for this look only
      await db.query("insert into public.player_links (program_id, user_id, pitcher_id) values ($1, $2, 'pit_sim22') on conflict do nothing", [T, seed.users.player.id]);
      try {
        await page.goto(`${URL_}/app/me/${T}/pit_sim22/dashboard?pitch=pt_pit_sim22_CB#pw-h`, { waitUntil: "networkidle" });
        const own = await page.locator(".pv-sheet .pw-sec").innerText();
        check(/Your coach said: sweeping, a lot/.test(own) && /toward your glove side \(away from a same-handed hitter\)/.test(own) && !/left-handed|right-handed/.test(own) && !/\bhis\b/i.test(own) && await fits(page), `${size}: his own pitch, shape only, a coach's pick: "Your coach said", "your glove side", no "his" (A4f ruling 2)`);
        await shot(page, `${size}-01b-own-shape-only`, ".pv-sheet .pw-sec");
      } finally { await db.query("delete from public.player_links where program_id = $1 and user_id = $2 and pitcher_id = 'pit_sim22'", [T, seed.users.player.id]); }
      await page.goto(`${URL_}/app/me/${T}/pit_sim14/dashboard#h-words`, { waitUntil: "networkidle" });
      const pw = await page.locator("section.pw").innerText();
      check(/Measured release height/.test(pw) && /Shapes in words/.test(pw) && !/in (his|your) words/i.test(pw) && !/\bhis\b/i.test(pw) && (await small(page, "section.pw")).length === 0, `${size}: Shapes in words (merge pass: neutral heading), the arm slot (measured release height, his pick superseded; "you" throughout on his own screen)`);
      await shot(page, `${size}-02-arm-slot-both`, "section.pw");
      await ctx.close();
    }
    // 2. the four states, as his coach
    {
      const { ctx, page } = await login("coach@test.local", vp);
      await page.goto(`${URL_}/app/t/${T}/roster/pit_sim22/dashboard`, { waitUntil: "networkidle" });
      check(/Coach set: sweeping, a lot/.test(await page.locator(".pw-ars").innerText()) && await fits(page), `${size}: shape only (Sim Pitcher 22, lefty, no uploads): the chip under the map`);
      await shot(page, `${size}-03-shape-only-arsenal`, 'section[aria-labelledby="h-ars"]');
      await page.goto(`${URL_}/app/t/${T}/roster/pit_sim22/dashboard?pitch=pt_pit_sim22_CB`, { waitUntil: "networkidle" });
      { const now = await page.locator(".pv-sheet .pw-now").innerText(); check(/toward his glove side \(away from a same-handed hitter\)/.test(now) && !/left-handed|right-handed/.test(now), `${size}: shape only, the sheet: the chip and the side for a lefty (a same-handed hitter, no named hand: merge pass)`); }
      await shot(page, `${size}-04-shape-only-sheet`, ".pv-sheet .pw-sec");
      await page.goto(`${URL_}/app/t/${T}/roster/pit_sim50/dashboard#h-words`, { waitUntil: "networkidle" });
      check(((await page.locator("section.pw").innerText()).match(/Measured from his uploads/g) || []).length === 3 && (await page.locator(".pw-ars").count()) === 0, `${size}: measured only (Sim Pitcher 50): no chips, each pitch measured`);
      await shot(page, `${size}-05-measured-only`, "section.pw");
      await page.goto(`${URL_}/app/t/${T}/roster/pit_sim14/dashboard`, { waitUntil: "networkidle" });
      check(/Measured from his uploads; Fastball: coach set running; Slider: coach set sweeper/.test(await page.locator(".pw-muted-line").innerText()) && (await page.locator(".pw-ars .pw-chip").count()) === 0, `${size}: both (Sim Pitcher 14): a muted line under the map, no chip`);
      check(/solid/.test(await style(page, 'section[aria-labelledby="h-ars"]')), `${size}: the measured card is solid`);
      await shot(page, `${size}-06-both-arsenal`, 'section[aria-labelledby="h-ars"]');
      // 3. fit notes as his coach (the team switch off)
      await db.query("update public.programs set projected_players = false where id = $1", [T]);
      await page.goto(`${URL_}/app/t/${T}/roster/pit_sim14/dashboard#h-fit`, { waitUntil: "networkidle" });
      const cn = await page.locator("section.fit li").count();
      check(cn === 2 && /dashed/.test(await style(page, "section.fit")) && (await small(page, "section.fit")).length === 0 && await fits(page), `${size}: fit notes as his coach, switch off: ${cn} notes, dashed (borrowed)`);
      await shot(page, `${size}-07-fit-coach`, "section.fit");
      await ctx.close();
    }
    // 3b. fit notes as the player: switch off, then on
    {
      const { ctx, page } = await login("player@test.local", vp);
      await page.goto(`${URL_}/app/me/${T}/pit_sim14/dashboard`, { waitUntil: "networkidle" });
      check((await page.locator("section.fit").count()) === 0, `${size}: fit notes as the player, switch off: none`);
      await shot(page, `${size}-08-fit-player-off`, "section.pw");
      await db.query("update public.programs set projected_players = true where id = $1", [T]);
      await page.reload({ waitUntil: "networkidle" });   // the same page, read again with the switch on
      check((await page.locator("section.fit li").count()) === 2 && /not measured from your pitches/.test(await page.locator("section.fit").innerText()), `${size}: fit notes as the player, switch on: the same notes, in "your" words`);
      await shot(page, `${size}-09-fit-player-on`, "section.fit");
      await db.query("update public.programs set projected_players = $2 where id = $1", [T, sw0]);
      await ctx.close();
    }
    // 4. a lefty (the other school's team) and 5. a college team, as their head coach
    {
      const { ctx, page } = await login("other@test.local", vp);
      await page.goto(`${URL_}/app/t/${TO}/roster/pit_a4_lefty/dashboard#h-fit`, { waitUntil: "networkidle" });
      const lt = (await page.locator("section.fit").count()) ? await page.locator("section.fit").innerText() : "";
      check(/run in on a same-handed hitter/.test(lt) && /away from a same-handed hitter/.test(lt) && !/right-handed|left-handed/.test(lt) && /Coach set: running/.test(await page.locator(".pw-ars").innerText()), `${size}: the lefty: his chips, and notes 1 and 4 in their one text, "a same-handed hitter" (A4f ruling 4)`);
      await shot(page, `${size}-10-lefty-fit`, "section.fit");
      await shot(page, `${size}-11-lefty-arsenal`, 'section[aria-labelledby="h-ars"]');
      // A4f-2 (Drew's eighth set, ruling 3): the record's own shape tag, "In his record", beside what was said
      await page.goto(`${URL_}/app/t/${TO}/roster/pit_a4_record/dashboard#h-words`, { waitUntil: "networkidle" });
      const row = async (name) => page.locator("section.pw li", { hasText: name }).innerText();
      const rows = { FB: await row("Fastball"), SL: await row("Slider"), CB: await row("Curveball"), CH: await row("Changeup"), SI: await row("Sinker"), CH2: await row("Splitter"), FC: await row("Cutter") };
      // (the chip is an inline-flex box: the page's text puts a line break after it, hence \s*)
      check(/Coach set: running\s*· In his record: riding/.test(rows.FB) && /Coach set: sweeper\s*· In his record: sweeper/.test(rows.SL) && /Coach set: slow\s*· In his record: 12-6/.test(rows.CB), `${size}: record and pick on one row each: differ (fastball), agree (slider), differ (curve)`);
      check(/nothing picked · In his record: fade/.test(rows.CH) && /Coach set: sinking/.test(rows.SI) && !/record/.test(rows.SI) && /nothing picked/.test(rows.CH2) && !/record/.test(rows.CH2), `${size}: record only (changeup), perceived only (sinker), none (splitter)`);
      check(/nothing picked · In his record: sinking \(words only, not used by the engine\)/.test(rows.FC), `${size}: a record tag with no card (cutter "sinking"): in words only`);
      check((await small(page, "section.pw")).length === 0 && await fits(page), `${size}: the card's controls 44 px, nothing wider than the screen`);
      await shot(page, `${size}-14-record-words`, "section.pw");
      const fitT = (await page.locator("section.fit h3").allInnerTexts()).join(" | ");
      check(fitT === "Riding fastball and straight-down curve | Low three-quarters and a slider", `${size}: fit notes follow the record (riding fastball, 12-6 curve), not the picks (running, slow): ${fitT}`);
      check(/the shape tags in his record \(or, where it has none, the words picked for them\)/.test(await page.locator("section.fit").innerText()), `${size}: the fit card says it reads the record first`);
      await shot(page, `${size}-15-record-fit`, "section.fit");
      const sheetT = async (suf) => { await page.goto(`${URL_}/app/t/${TO}/roster/pit_a4_record/dashboard?pitch=pt_pit_a4_record_${suf}#pw-h`, { waitUntil: "networkidle" }); return page.locator(".pv-sheet .pw-sec").innerText(); };
      const fbS = await sheetT("FB");
      check(/Coach set: running/.test(fbS) && /In his record: riding\. The pick and the record differ; fit notes follow the record, which is what the engine uses\./.test(fbS) && await fits(page), `${size}: the fastball's sheet shows both, and says the notes follow the record`);
      await shot(page, `${size}-16-record-both-sheet`, ".pv-sheet .pw-sec");
      check(/The pick and the record agree\./.test(await sheetT("SL")), `${size}: the slider's sheet: they agree`);
      const chS = await sheetT("CH");
      check(/Nothing picked yet\./.test(chS) && /In his record: fade\. This is the tag the engine uses\./.test(chS), `${size}: the changeup's sheet: record only`);
      const siS = await sheetT("SI"), c2S = await sheetT("CH2"), fcS = await sheetT("FC");
      check(/Coach set: sinking/.test(siS) && !/record/.test(siS) && /Nothing picked yet\./.test(c2S) && !/record/.test(c2S) && /In his record: sinking \(words only, not used by the engine\)\. The engine has no tag by this name for this kind of pitch, so it doesn’t use it; while it is in the record, fit notes don’t use this pitch’s shape\./.test(fcS) && !/the tag the engine uses|what the engine uses/.test(fcS), `${size}: the sheets: perceived only, none, a record tag with no card (never "the tag the engine uses": A4f-2 review 2)`);
      await page.goto(`${URL_}/app/t/${TC}/roster/pit_a4_college/dashboard#h-words`, { waitUntil: "networkidle" });
      check((await page.locator("section.fit").count()) === 0 && /Coach set: riding/.test(await page.locator(".pw-ars").innerText()) && /Coach set: over the top/.test(await page.locator("section.pw").innerText()), `${size}: the college team: his words and arm slot show, no fit notes`);
      await shot(page, `${size}-12-college`, "section.pw");
      await shot(page, `${size}-13-college-page`);
      await ctx.close();
    }
  }
} finally {
  await db.query("update public.programs set projected_players = $2 where id = $1", [T, sw0]);
  await b.close(); await db.end();
  seedA4("--undo");
}
console.log(`\nscreenshots: ${OUT}`);
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
