// A4b: the perceived-shape input, used through the real pages (local production server on 3120, LOCAL Supabase seeded
// by web/tests/dash_seed.js, TEST DATA). The player picks an arm slot and a card with "how much" for his slider, sees them
// saved, clears them; the coach saves one for him; a viewer on the staff sees no form. Every click target is checked at
// 44 px or more, on a laptop and a phone.
//   node web/tests/perceived_interact.mjs [--url http://localhost:3120]
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const { Client } = require("pg");
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const URL_ = arg("--url", "http://localhost:3120");
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(URL_)) throw new Error("local servers only");
const seed = JSON.parse(fs.readFileSync(path.join(here, "screens/dash_seed.json"), "utf8"));
const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: path.join(here, "../.."), shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }).toString());
if (!/@(127\.0\.0\.1|localhost)[:/]/.test(S.DB_URL)) throw new Error("local Supabase only");
const db = new Client({ connectionString: S.DB_URL }); await db.connect();
const T = seed.team;
let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) { pass++; console.log(`  ok   ${what}`); } else { fail++; console.log(`  FAIL ${what}`); } };
const rows = async (pit) => (await db.query("select pitch_id, card, how_much, set_as from public.perceived_shapes where program_id = $1 and pitcher_id = $2 order by pitch_id", [T, pit])).rows;
const slotOf = async (pit) => (await db.query("select slot, set_as from public.perceived_slots where program_id = $1 and pitcher_id = $2", [T, pit])).rows[0] || null;
// a viewer on the staff (TEST DATA), made by the access e2e or here
const vid = (await db.query("select id from auth.users where email = 'viewer_a4@test.local'")).rows[0]?.id;
if (vid) await db.query("insert into public.members (program_id, user_id, role) values ($1, $2, 'viewer') on conflict do nothing", [T, vid]);

const b = await chromium.launch();
const login = async (email, viewport) => {
  const ctx = await b.newContext({ viewport }), page = await ctx.newPage();
  await page.goto(URL_ + "/login");
  await page.getByLabel("Email").first().fill(email); await page.getByLabel("Password").first().fill(seed.pass);
  await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/\/app/, { timeout: 30000 });
  return { ctx, page };
};
// every visible control in a region is at least 44 px tall (and wide, for a lone control)
const small = async (page, sel) => page.$$eval(`${sel} :is(a, button, label, input[type=date], input[type=text])`, (els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 44) && !(e.tagName === "INPUT" && e.closest("label")); }).map((e) => `${e.tagName} "${(e.textContent || "").trim().slice(0, 30)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));

for (const [label, viewport] of [["laptop", { width: 1366, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
  console.log(`1. The player (${label})`);
  await db.query("delete from public.perceived_shapes where program_id = $1 and pitcher_id = 'pit_sim14'", [T]);
  await db.query("delete from public.perceived_slots where program_id = $1 and pitcher_id = 'pit_sim14'", [T]);
  const { ctx, page } = await login("player@test.local", viewport);
  await page.goto(`${URL_}/app/me/${T}/pit_sim14/dashboard`, { waitUntil: "networkidle" });
  const card = page.locator("#h-words").locator("xpath=ancestor::section[1]");
  check(await card.isVisible() && (await page.locator("#h-words").innerText()) === "Shapes in words", "the Shapes in words card shows (merge pass: a neutral heading)");
  check(/Measured release height/.test(await card.innerText()) && !/said: /i.test(await card.innerText()), "no arm slot picked yet (his release height is measured, A4c)");
  check((await small(page, "section.pw")).length === 0, `every control in the card is 44 px or more (${(await small(page, "section.pw")).join("; ")})`);
  await card.getByLabel("low three-quarters").check();
  await card.getByRole("button", { name: "Save arm slot" }).click();
  await page.waitForURL(/slot_ok=saved/, { timeout: 15000 });
  check(/Arm slot saved/.test(await page.locator("section.pw").innerText()) && /You said: low three-quarters, superseded by the measured release height\./.test(await page.locator("section.pw").innerText()), "saved, and the card says so (his uploads measure his release height, so it shows as superseded: A4c)");
  check(JSON.stringify(await slotOf("pit_sim14")) === '{"slot":"low three-quarters","set_as":"player"}', "stored as the player's pick");
  // into the slider's sheet from the card's row
  await page.locator("section.pw li", { hasText: "Slider" }).getByRole("link").click();
  await page.waitForURL(/pitch=pt_pit_sim14_SL/, { timeout: 15000 });
  const sheet = page.locator(".pv-sheet");
  await sheet.waitFor();
  check(/How it moves, in words/.test(await sheet.innerText()) && /Nothing picked in words/.test(await sheet.innerText()), "the slider's sheet opens at its shape section, nothing picked");
  const words = await sheet.locator(".pw-card .pw-word").allInnerTexts();
  check(words.join() === "gyro,tight,sweeper,slurve", `the slider's cards are the bundle's slider tags (${words.join(", ")})`);
  check((await small(page, ".pw-sec")).length === 0, `every control in the section is 44 px or more (${(await small(page, ".pw-sec")).join("; ")})`);
  await sheet.locator(".pw-card", { hasText: "sweeper" }).first().locator("input").check();
  await sheet.getByLabel("a lot").check();
  await sheet.getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForURL(/ok=shape_saved/, { timeout: 15000 });
  const t2 = await page.locator(".pv-sheet").innerText();
  check(/Saved\. It shows as what you said, in words only\./.test(t2) && /You said: sweeper, a lot\. Your uploads measure this pitch/.test(t2) && (await page.locator(".pv-sheet .pw-muted").count()) === 1, "saved, and the sheet shows it as a muted line (his slider is measured: A4c)");
  check(JSON.stringify(await rows("pit_sim14")) === '[{"pitch_id":"pt_pit_sim14_SL","card":"SL sweeper","how_much":"a lot","set_as":"player"}]', "stored as his card");
  await page.locator(".pv-sheet").getByRole("button", { name: "Clear your pick" }).click();
  await page.waitForURL(/ok=shape_cleared/, { timeout: 15000 });
  check((await rows("pit_sim14")).length === 0 && /Nothing picked in words/.test(await page.locator(".pv-sheet").innerText()), "cleared");
  // the fastball's sheet offers the words-only card, marked as such
  await page.goto(`${URL_}/app/me/${T}/pit_sim14/dashboard?pitch=pt_pit_sim14_FB`, { waitUntil: "networkidle" });
  const fb = await page.locator(".pv-sheet .pw-card", { hasText: "sinking" }).innerText();
  check(/words only, not used by the engine/.test(fb), "the fastball's \"sinking\" card says words only, not used by the engine");
  await ctx.close();
}

console.log("2. The coach saves for him");
{
  const { ctx, page } = await login("coach@test.local", { width: 1366, height: 900 });
  await page.goto(`${URL_}/app/t/${T}/roster/pit_sim14/dashboard?pitch=pt_pit_sim14_CB`, { waitUntil: "networkidle" });
  await page.locator(".pv-sheet .pw-card", { hasText: "slow and loopy" }).locator("input").check();
  await page.locator(".pv-sheet").getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForURL(/ok=shape_saved/, { timeout: 15000 });
  check(/Saved\. It shows as “Coach set”, in words only\./.test(await page.locator(".pv-sheet").innerText()) && /Coach set: slow\. His uploads measure this pitch/.test(await page.locator(".pv-sheet").innerText()), "saved and shown as \"Coach set\" (muted: his curve is measured; A4f ruling 2)");
  check((await rows("pit_sim14")).some((r) => r.card === "CB slow" && r.set_as === "coach"), "stored as the coach's");
  await ctx.close();
}

console.log("3. A viewer on the staff");
if (vid) {
  const { ctx, page } = await login("viewer_a4@test.local", { width: 1366, height: 900 });
  await page.goto(`${URL_}/app/t/${T}/roster/pit_sim14/dashboard?pitch=pt_pit_sim14_CB`, { waitUntil: "networkidle" });
  const txt = await page.locator(".pv-sheet").innerText();
  check(/Coach set: slow/.test(txt) && !/set by/.test(txt), "reads the coach's pick: \"Coach set\"");
  check((await page.locator(".pv-sheet form .pw-card").count()) === 0 && /Only his own account and his coaches who review uploads can set his shapes/.test(txt), "sees no form, and why");
  check((await page.locator("section.pw form").count()) === 0, "no arm slot form either");
  await ctx.close();
} else check(false, "the viewer account exists (run perceived_access_e2e.mjs first)");

console.log("4. On screen (A4c): the chip, the muted line, the arm slot line; words only");
{
  await db.query("delete from public.perceived_shapes where program_id = $1", [T]);
  await db.query("delete from public.perceived_slots where program_id = $1", [T]);
  // the movement map before any pick (review 2): its marks and its markup, to compare once the picks are in
  const mapOf = async (page) => page.locator('section[aria-labelledby="h-ars"] svg').evaluateAll((els) => els.map((e) => e.outerHTML).join(""));
  const before = {};
  { const me = await login("player@test.local", { width: 1366, height: 900 }); await me.page.goto(`${URL_}/app/me/${T}/pit_sim14/dashboard`, { waitUntil: "networkidle" }); before.p14 = await mapOf(me.page); await me.ctx.close(); }
  { const co = await login("coach@test.local", { width: 1366, height: 900 }); await co.page.goto(`${URL_}/app/t/${T}/roster/pit_sim22/dashboard`, { waitUntil: "networkidle" }); before.p22 = await mapOf(co.page); await co.ctx.close(); }
  check(before.p14.includes("<circle") || before.p14.includes("<path"), "Sim Pitcher 14's map has marks to compare");
  // TEST DATA picks written straight in (the input itself is tested above)
  const put = (pit, pitch, card, kind, tag, side, how, as) => db.query("insert into public.perceived_shapes (program_id, pitcher_id, pitch_id, card, kind, tag, side, how_much, set_as) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)", [T, pit, pitch, card, kind, tag, side, how, as]);
  await put("pit_sim22", "pt_pit_sim22_CB", "CB sweeping", "CB", "sweeping", "glove", "a lot", "coach"); // a lefty, no uploads: shape only
  await put("pit_sim14", "pt_pit_sim14_FB", "FB rides", "FB", "rides", "arm", null, "player");       // measured too: both
  await db.query("insert into public.perceived_slots (program_id, pitcher_id, slot, set_as) values ($1, 'pit_sim22', 'sidearm', 'coach'), ($1, 'pit_sim14', 'over the top', 'player')", [T]);
  const noDigits = (t) => !/\d/.test(t.replace(/\b12-6\b/g, "")); // 12-6 is a card name (the curve's), not a number
  for (const [label, viewport] of [["laptop", { width: 1366, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
    const coach = await login("coach@test.local", viewport);
    const pg = coach.page;
    await pg.goto(`${URL_}/app/t/${T}/roster/pit_sim22/dashboard`, { waitUntil: "networkidle" });
    const ars = pg.locator(".pw-ars");
    const at = (await ars.count()) ? await ars.innerText() : "";
    check(/No upload of this pitch yet, so only what a coach set\. Words only, never on the map\./.test(at) && (await ars.locator(".pw-chip", { hasText: "Curveball" }).count()) === 1 && /Coach set: sweeping, a lot/.test(at), `${label}: the lefty's curve, shape only, is a labeled chip under the map: "Coach set: sweeping, a lot"`);
    check((label === "phone" || (await mapOf(pg)) === before.p22) && (await pg.locator('section[aria-labelledby="h-ars"] svg .pw-chip').count()) === 0 && noDigits(at), `${label}: the map is unchanged by his pick (not a dot), and no numbers in the chips`);
    const w22 = await pg.locator("section.pw").innerText();
    check(/Coach set: sidearm\./.test(w22) && !/release height/i.test(w22), `${label}: no uploads, so his arm slot pick stands, with no release height`);
    await pg.goto(`${URL_}/app/t/${T}/roster/pit_sim22/dashboard?pitch=pt_pit_sim22_CB`, { waitUntil: "networkidle" });
    const sh = await pg.locator(".pv-sheet .pw-now").innerText();
    check(/Coach set: sweeping, a lot/.test(sh) && /toward his glove side \(away from a same-handed hitter\)/.test(sh) && !/left-handed|right-handed/.test(sh), `${label}: the sheet's chip, the side in words for a lefty (glove side, away from a same-handed hitter; merge pass: no named hand)`);
    await pg.goto(`${URL_}/app/t/${T}/roster/pit_sim50/dashboard`, { waitUntil: "networkidle" });
    const w50 = await pg.locator("section.pw").innerText();
    check((w50.match(/Measured from his uploads/g) || []).length === 3 && (await pg.locator(".pw-ars").count()) === 0, `${label}: measured only (Sim Pitcher 50): each pitch says measured, no chips`);
    await coach.ctx.close();
    const me = await login("player@test.local", viewport);
    await me.page.goto(`${URL_}/app/me/${T}/pit_sim14/dashboard`, { waitUntil: "networkidle" });
    const ml = await me.page.locator(".pw-muted-line").innerText();
    check(/Measured from your uploads; Fastball: you said riding/.test(ml) && (await me.page.locator(".pw-ars .pw-chip").count()) === 0, `${label}: both (his own fastball): a muted line, not a chip`);
    if (label === "laptop") check((await mapOf(me.page)) === before.p14, "laptop: his map is byte for byte the same with his fastball pick in (measured wins, nothing blended)");
    const w14 = await me.page.locator("section.pw").innerText();
    const ft = (w14.match(/Measured release height: about (\d+\.\d) ft \(from (\d+) upload pitches\)/) || []);
    const want = (await db.query("select round(avg(round(rel_height_ft::numeric, 2)), 1) ft, count(*) n from public.upload_pitches where program_id = $1 and pitcher_id = 'pit_sim14' and rel_height_ft is not null and not coalesce(excluded, false)", [T])).rows[0];
    check(ft[1] === Number(want.ft).toFixed(1) && ft[2] === String(want.n), `${label}: the arm slot line shows his measured release height (${ft[1]} ft from ${ft[2]}; the database says ${Number(want.ft).toFixed(1)} from ${want.n})`);
    check(/You said: over the top, superseded by the measured release height\./.test(w14) && (await me.page.locator("section.pw .pw-muted", { hasText: "over the top" }).count()) === 1, `${label}: his pick is a muted line, superseded`);
    check(noDigits(w14.replace(/Measured release height: about \d+\.\d ft \(from \d+ upload pitches\)/, "")), `${label}: no other number in the card`);
    check((await small(me.page, "section.pw")).length === 0, `${label}: every control in the card is still 44 px or more`);
    await me.ctx.close();
  }
  // review 1 and 2: the unmeasured states and a righty's side on screen; and a pitch whose only uploads are developing
  // counts as measured (ruling 5: as soon as an upload exists), so it is a muted line, never a chip
  await put("pit_sim31", "pt_pit_sim31_SL", "SL sweeper", "SL", "sweeper", "glove", null, "coach");                  // a righty, no uploads
  await put("pit_sim50", "pt_pit_sim50_SL", "SL tight", "SL", "tight", "glove", null, "coach");
  const devIds = (await db.query("update public.upload_pitches set developing = true where program_id = $1 and pitcher_id = 'pit_sim50' and pitch_type = 'Slider' and not developing returning upload_id || ':' || idx k", [T])).rows.map((r) => r.k);
  try {
    const co = await login("coach@test.local", { width: 1366, height: 900 });
    await co.page.goto(`${URL_}/app/t/${T}/roster/pit_sim31/dashboard?pitch=pt_pit_sim31_SL`, { waitUntil: "networkidle" });
    check(/Coach set: sweeper/.test(await co.page.locator(".pv-sheet .pw-now").innerText()) && /toward his glove side \(away from a same-handed hitter\)/.test(await co.page.locator(".pv-sheet .pw-now").innerText()) && !/left-handed|right-handed/.test(await co.page.locator(".pv-sheet .pw-now").innerText()), "a righty's sheet: glove side, away from a same-handed hitter, the same words as the lefty's (merge pass)");
    const w31 = await co.page.locator("section.pw").innerText();
    check(/No arm slot picked yet/.test(w31) && !/release height/i.test(w31), "no pick and no uploads: \"No arm slot picked yet\"");
    await co.page.goto(`${URL_}/app/t/${T}/roster/pit_sim31/dashboard?pitch=pt_pit_sim31_FB`, { waitUntil: "networkidle" });
    check(/Nothing picked yet\./.test(await co.page.locator(".pv-sheet .pw-sec").innerText()), "no card and no uploads: \"Nothing picked yet\"");
    await co.page.goto(`${URL_}/app/t/${T}/roster/pit_sim50/dashboard`, { waitUntil: "networkidle" });
    check(devIds.length > 0 && (await co.page.locator(".pw-ars .pw-chip").count()) === 0 && /Measured from his uploads; Slider developing: coach set tight/.test(await co.page.locator(".pw-muted-line").innerText()) && (await co.page.locator(".pw-muted-line .pw-dev").count()) === 1, `a slider whose only uploads are developing (${devIds.length} marked for this check) is measured: a muted line, no chip, tagged "developing" (A4f, ruling 1 question 3)`);
    check(/Measured from his uploads developing · Coach set: tight/.test(await co.page.locator("section.pw li", { hasText: "Slider" }).innerText()) && (await co.page.locator("section.pw .pw-dev").count()) === 1, "and its row in the Shapes in words card says \"developing\" (only the slider: the fastball and changeup have measured uploads)");
    await co.page.goto(`${URL_}/app/t/${T}/roster/pit_sim50/dashboard?pitch=pt_pit_sim50_SL`, { waitUntil: "networkidle" });
    check((await co.page.locator(".pv-sheet .pw-muted").count()) === 1 && !(await co.page.locator(".pv-sheet .pw-now").count()), "and its sheet shows the muted line, not the chip");
    check(/His only uploads of this pitch are marked developing \(hollow on the movement map, left out of Shape over time\); they still count as measured/.test(await co.page.locator(".pv-sheet .pw-sec").innerText()), "and says its only uploads are developing, left out of Shape over time (review 3)");
    await co.ctx.close();
  } finally { await db.query("update public.upload_pitches set developing = false where program_id = $1 and upload_id || ':' || idx = any($2)", [T, devIds]); }
}

console.log("5. Fit notes (A4d): coaches always, him only with the switch on, HS and travel only (the lefty mirror: lib/fit_notes.test.ts and A4e's seeded lefty)");
{
  await db.query("delete from public.perceived_shapes where program_id = $1", [T]);
  await db.query("delete from public.perceived_slots where program_id = $1", [T]);
  const put = (pit, pitch, card, kind, tag, side) => db.query("insert into public.perceived_shapes (program_id, pitcher_id, pitch_id, card, kind, tag, side, set_as) values ($1, $2, $3, $4, $5, $6, $7, 'coach')", [T, pit, pitch, card, kind, tag, side]);
  // Sim Pitcher 14 (R): a running fastball and a sweeper, over the top with a logged curve -> two notes
  await put("pit_sim14", "pt_pit_sim14_FB", "FB runs", "FB", "runs", "arm");
  await put("pit_sim14", "pt_pit_sim14_SL", "SL sweeper", "SL", "sweeper", "glove");
  await db.query("insert into public.perceived_slots (program_id, pitcher_id, slot, set_as) values ($1, 'pit_sim14', 'over the top', 'coach')", [T]);
  // the seed's lefties (22, 51) have no slider, so a lefty's sided note on screen waits for A4e's seeded lefty; the
  // mirror itself is checked note by note in lib/fit_notes.test.ts
  const sw0 = (await db.query("select projected_players, level from public.programs where id = $1", [T])).rows[0];
  const notes = async (page) => (await page.locator("section.fit").count()) ? (await page.locator("section.fit li").allInnerTexts()) : null;
  try {
    await db.query("update public.programs set projected_players = false where id = $1", [T]);
    const co = await login("coach@test.local", { width: 1366, height: 900 });
    await co.page.goto(`${URL_}/app/t/${T}/roster/pit_sim14/dashboard`, { waitUntil: "networkidle" });
    const cn = await notes(co.page);
    // A4f (eighth set, ruling 3): his record says his fastball rides, his slider is gyro and his curve 12-6, so the notes
    // follow the record (riding fastball and 12-6 curve), not the picks (running, sweeper)
    check(!!cn && cn.length === 2 && /Riding fastball and straight-down curve/.test(cn[0]) && /Over the top and a curve/.test(cn[1]) && !cn.some((t) => /Running fastball and sweeper/.test(t)), `the coach sees the two notes that apply, with the switch off, following his record (${cn ? cn.map((t) => t.split("\n")[0]).join(" | ") : "none"})`);
    check(!!cn && cn.every((t) => t.trim().endsWith("General baseball rule of thumb, not from your data.")), "each ends with the closing line");
    check(/rule of thumb/i.test(await co.page.locator("section.fit").innerText()) && /dashed/.test(await co.page.locator("section.fit").evaluate((e) => getComputedStyle(e).borderStyle)), "the card is marked as borrowed: dashed, Rule of thumb");
    await co.page.goto(`${URL_}/app/t/${T}/roster/pit_sim31/dashboard`, { waitUntil: "networkidle" });
    check((await notes(co.page)) === null, "a pitcher none of the notes fit (Sim Pitcher 31, nothing said): no card");
    const me = await login("player@test.local", { width: 390, height: 844 });
    await me.page.goto(`${URL_}/app/me/${T}/pit_sim14/dashboard`, { waitUntil: "networkidle" });
    check((await notes(me.page)) === null, "the player, switch off: no fit notes");
    await db.query("update public.programs set projected_players = true where id = $1", [T]);
    await me.page.goto(`${URL_}/app/me/${T}/pit_sim14/dashboard`, { waitUntil: "networkidle" });
    const pn = await notes(me.page);
    check(!!pn && pn.length === 2, "the player, switch on: the same two notes");
    check((await small(me.page, "section.fit")).length === 0 && await me.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "on a phone: one column, nothing wider than the screen");
    await me.ctx.close();
    await put("pit_sim22", "pt_pit_sim22_FB", "FB rides", "FB", "rides", "arm");
    await put("pit_sim22", "pt_pit_sim22_CB", "CB 12-6", "CB", "12-6", "none");
    await co.page.goto(`${URL_}/app/t/${T}/roster/pit_sim22/dashboard`, { waitUntil: "networkidle" });
    const ln = await notes(co.page);
    check(!!ln && ln.length === 1 && /Riding fastball and straight-down curve/.test(ln[0]), "a lefty with a riding fastball and a 12-6 curve: that note");
    // review 2: a curve he has thrown in games (no uploads, no card) counts for the slot note
    await db.query("delete from public.perceived_shapes where program_id = $1 and pitcher_id = 'pit_sim22'", [T]);
    await db.query("insert into public.perceived_slots (program_id, pitcher_id, slot, set_as) values ($1, 'pit_sim22', 'over the top', 'coach')", [T]);
    await co.page.goto(`${URL_}/app/t/${T}/roster/pit_sim22/dashboard`, { waitUntil: "networkidle" });
    const gn = await notes(co.page);
    check(!!gn && gn.length === 2 && /Riding fastball and straight-down curve/.test(gn[0]) && /Over the top and a curve/.test(gn[1]), `a curve thrown in games only (Sim Pitcher 22: no uploads, no card) counts: the over-the-top note shows, with the riding note from his record's riding fastball and 12-6 curve, both thrown (${gn ? gn.length : 0} notes)`);
    for (const w of [660, 1000]) {
      await co.page.setViewportSize({ width: w, height: 900 });
      const top = await co.page.evaluate(() => { const f = document.querySelector("section.fit"), first = document.querySelector(".pd-grid > *"); return f && first ? f === first : null; });
      check(top === false, `at ${w} px the fit card isn't the first thing on the page`);
    }
    await co.page.setViewportSize({ width: 1366, height: 900 });
    await db.query("update public.programs set level = 'college' where id = $1", [T]);
    await co.page.goto(`${URL_}/app/t/${T}/roster/pit_sim14/dashboard`, { waitUntil: "networkidle" });
    check((await notes(co.page)) === null && (await co.page.locator("section.pw").count()) === 1, "a college team: no fit notes, but his words still show (ruling 9)");
    await co.ctx.close();
  } finally { await db.query("update public.programs set projected_players = $2, level = $3 where id = $1", [T, sw0.projected_players, sw0.level]); }
}

console.log("6. Who set it (A4f, Drew's eighth set, ruling 2): his pick and a coach's, on his screen and a coach's; a parent on his account");
{
  await db.query("delete from public.perceived_shapes where program_id = $1", [T]);
  await db.query("delete from public.perceived_slots where program_id = $1", [T]);
  const put = (pit, pitch, card, kind, tag, side, as) => db.query("insert into public.perceived_shapes (program_id, pitcher_id, pitch_id, card, kind, tag, side, set_as) values ($1, $2, $3, $4, $5, $6, $7, $8)", [T, pit, pitch, card, kind, tag, side, as]);
  // chips (no uploads): Sim Pitcher 40, his fastball his own pick, his changeup a coach's; his arm slot a coach's
  await put("pit_sim40", "pt_pit_sim40_FB", "FB runs", "FB", "runs", "arm", "player");
  await put("pit_sim40", "pt_pit_sim40_CH", "CH split", "CH", "split", "arm", "coach");
  await db.query("insert into public.perceived_slots (program_id, pitcher_id, slot, set_as) values ($1, 'pit_sim40', 'sidearm', 'coach')", [T]);
  // muted lines (measured): Sim Pitcher 14, his slider his own pick, his curve a coach's; his arm slot his own pick
  await put("pit_sim14", "pt_pit_sim14_SL", "SL sweeper", "SL", "sweeper", "glove", "player");
  await put("pit_sim14", "pt_pit_sim14_CB", "CB slow", "CB", "slow", "glove", "coach");
  await db.query("insert into public.perceived_slots (program_id, pitcher_id, slot, set_as) values ($1, 'pit_sim14', 'over the top', 'player')", [T]);
  // the parent: Sim Pitcher 40's account (newbie@) recorded as his guardian's (TEST DATA). The portal links one account
  // to a pitcher; a parent of a child signs in on it, so this is the case "a parent signed in on his account". (A parent's
  // own separate account reads nothing at all: perceived_access_e2e.mjs case 6.) No minors row, so nothing is held.
  const newbieId = (await db.query("select id from auth.users where email = 'newbie@test.local'")).rows[0].id;
  await db.query("insert into public.guardian_consents (program_id, pitcher_id, guardian_user_id, method) values ($1, 'pit_sim40', $2, 'TEST DATA: A4f parent on his account') on conflict do nothing", [T, newbieId]);
  const sheetOf = async (page, base, pitch) => { await page.goto(`${base}/dashboard?pitch=${pitch}`, { waitUntil: "networkidle" }); return page.locator(".pv-sheet .pw-sec").innerText(); };
  // merge pass (Drew's ninth set, ruling 2): the sheet's clear button names who set the pick, as the chip does, and the
  // headings are neutral (never "in his words" / "in your words" over a coach's pick)
  const clearOf = async (page, base, pitch) => { await sheetOf(page, base, pitch); return { btn: await page.locator(".pv-sheet .pw-clear button").allInnerTexts(), h3: await page.locator(".pv-sheet #pw-h").innerText() }; };
  const neutral = async (page) => (await page.locator("#h-words").innerText()) === "Shapes in words" && !/in (his|your) words/i.test(await page.locator("main").innerText());
  const okClear = (got, want) => got.btn.length === 1 && got.btn[0] === want && got.h3 === "How it moves, in words";
  try {
    for (const [label, viewport] of [["laptop", { width: 1366, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
      // a. on a coach's screen: his pick "He said", a coach's "Coach set"
      const co = await login("coach@test.local", viewport);
      const cb = (pit) => `${URL_}/app/t/${T}/roster/${pit}`;
      await co.page.goto(`${cb("pit_sim40")}/dashboard`, { waitUntil: "networkidle" });
      const ca = await co.page.locator(".pw-ars").innerText(), cw = await co.page.locator("section.pw").innerText();
      check(/He said: running/.test(ca) && /Coach set: split/.test(ca) && /so only what he said and a coach set\./.test(ca), `${label}, coach's screen, chips: his pick "He said: running", a coach's "Coach set: split"`);
      check(/Coach set: sidearm\./.test(cw) && !/set by/.test(ca + cw), `${label}, coach's screen: a coach's arm slot "Coach set: sidearm", and no "(set by …)" anywhere`);
      check(/He said: running/.test(await sheetOf(co.page, cb("pit_sim40"), "pt_pit_sim40_FB")) && /Coach set: split/.test(await sheetOf(co.page, cb("pit_sim40"), "pt_pit_sim40_CH")), `${label}, coach's screen, the sheets: "He said: running", "Coach set: split"`);
      { const f = await clearOf(co.page, cb("pit_sim40"), "pt_pit_sim40_FB"), h = await clearOf(co.page, cb("pit_sim40"), "pt_pit_sim40_CH"), n = await neutral(co.page);
        check(okClear(f, "Clear his pick") && okClear(h, "Clear the coach’s pick") && n, `${label}, coach's screen, the clear button follows who set it: his pick "${f.btn}", a coach's "${h.btn}"; headings "Shapes in words" and "${h.h3}" (merge pass)`); }
      await co.page.goto(`${cb("pit_sim14")}/dashboard`, { waitUntil: "networkidle" });
      const cm = await co.page.locator(".pw-muted-line").innerText();
      check(/Curveball: coach set slow/.test(cm) && /Slider: he said sweeper/.test(cm) && /He said: over the top, superseded/.test(await co.page.locator("section.pw").innerText()), `${label}, coach's screen, measured: "Slider: he said sweeper", "Curveball: coach set slow", his arm slot "He said: over the top"`);
      check(/Coach set: slow\./.test(await sheetOf(co.page, cb("pit_sim14"), "pt_pit_sim14_CB")) && /He said: sweeper\./.test(await sheetOf(co.page, cb("pit_sim14"), "pt_pit_sim14_SL")), `${label}, coach's screen, the measured sheets: "Coach set: slow", "He said: sweeper"`);
      { const c = await clearOf(co.page, cb("pit_sim14"), "pt_pit_sim14_CB"), s = await clearOf(co.page, cb("pit_sim14"), "pt_pit_sim14_SL");
        check(okClear(c, "Clear the coach’s pick") && okClear(s, "Clear his pick"), `${label}, coach's screen, the measured sheets' clear buttons: "${c.btn}", "${s.btn}" (merge pass)`); }
      await co.ctx.close();
      // b. on his own screen: his pick "You said", a coach's "Your coach said"
      const me = await login("player@test.local", viewport), mb = `${URL_}/app/me/${T}/pit_sim14`;
      await me.page.goto(`${mb}/dashboard`, { waitUntil: "networkidle" });
      const mm = await me.page.locator(".pw-muted-line").innerText(), mw = await me.page.locator("section.pw").innerText();
      check(/Curveball: your coach said slow/.test(mm) && /Slider: you said sweeper/.test(mm) && /You said: over the top, superseded/.test(mw) && !/set by|\bhis\b|He said|Coach set/.test(mm + mw), `${label}, his screen: "Slider: you said sweeper", "Curveball: your coach said slow", "You said: over the top"`);
      check(/Your coach said: slow\./.test(await sheetOf(me.page, mb, "pt_pit_sim14_CB")) && /You said: sweeper\./.test(await sheetOf(me.page, mb, "pt_pit_sim14_SL")), `${label}, his screen, the sheets: "Your coach said: slow", "You said: sweeper"`);
      { const c = await clearOf(me.page, mb, "pt_pit_sim14_CB"), s = await clearOf(me.page, mb, "pt_pit_sim14_SL"), n = await neutral(me.page);
        check(okClear(c, "Clear your coach’s pick") && okClear(s, "Clear your pick") && n, `${label}, his screen, the clear buttons: a coach's pick "${c.btn}", his own "${s.btn}"; neutral headings (merge pass)`); }
      await me.ctx.close();
      // c. a parent signed in on his account (Sim Pitcher 40's): what he sees, "You said" and "Your coach said"
      const pa = await login("newbie@test.local", viewport), pb = `${URL_}/app/me/${T}/pit_sim40`;
      await pa.page.goto(`${pb}/dashboard`, { waitUntil: "networkidle" });
      const pc = await pa.page.locator(".pw-ars").innerText(), pw = await pa.page.locator("section.pw").innerText();
      check(/You said: running/.test(pc) && /Your coach said: split/.test(pc) && /so only what you and your coach said\./.test(pc) && /Your coach said: sidearm\./.test(pw) && !/He said|Coach set|set by/.test(pc + pw), `${label}, a parent on his account: chips "You said: running", "Your coach said: split", arm slot "Your coach said: sidearm"`);
      check(/You said: running/.test(await sheetOf(pa.page, pb, "pt_pit_sim40_FB")) && /Your coach said: split/.test(await sheetOf(pa.page, pb, "pt_pit_sim40_CH")), `${label}, a parent on his account, the sheets: "You said: running", "Your coach said: split"`);
      { const f = await clearOf(pa.page, pb, "pt_pit_sim40_FB"), h = await clearOf(pa.page, pb, "pt_pit_sim40_CH"), n = await neutral(pa.page);
        check(okClear(f, "Clear your pick") && okClear(h, "Clear your coach’s pick") && n, `${label}, a parent on his account, the clear buttons: "${f.btn}", "${h.btn}"; neutral headings (merge pass)`); }
      check((await small(pa.page, ".pv-sheet .pw-sec")).length === 0 && await pa.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${label}: every control still 44 px or more, nothing wider than the screen`);
      await pa.ctx.close();
    }
  } finally { await db.query("delete from public.guardian_consents where program_id = $1 and pitcher_id = 'pit_sim40' and guardian_user_id = $2 and method = 'TEST DATA: A4f parent on his account'", [T, newbieId]); }
}

await b.close();
await db.query("delete from public.perceived_shapes where program_id = $1", [T]);
await db.query("delete from public.perceived_slots where program_id = $1", [T]);
if (vid) await db.query("delete from public.members where program_id = $1 and user_id = $2", [T, vid]);
await db.end();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
