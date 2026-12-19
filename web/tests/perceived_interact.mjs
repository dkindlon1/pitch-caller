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
  check(await card.isVisible(), "the In his words card shows");
  check(/No arm slot picked yet/.test(await card.innerText()), "no arm slot yet");
  check((await small(page, "section.pw")).length === 0, `every control in the card is 44 px or more (${(await small(page, "section.pw")).join("; ")})`);
  await card.getByLabel("low three-quarters").check();
  await card.getByRole("button", { name: "Save arm slot" }).click();
  await page.waitForURL(/slot_ok=saved/, { timeout: 15000 });
  check(/Arm slot saved/.test(await page.locator("section.pw").innerText()) && /He said low three-quarters \(set by the pitcher\)/.test(await page.locator("section.pw").innerText()), "saved, and the card says so");
  check(JSON.stringify(await slotOf("pit_sim14")) === '{"slot":"low three-quarters","set_as":"player"}', "stored as the player's pick");
  // into the slider's sheet from the card's row
  await page.locator("section.pw li", { hasText: "Slider" }).getByRole("link").click();
  await page.waitForURL(/pitch=pt_pit_sim14_SL/, { timeout: 15000 });
  const sheet = page.locator(".pv-sheet");
  await sheet.waitFor();
  check(/How it moves, in his words/.test(await sheet.innerText()) && /Nothing picked yet/.test(await sheet.innerText()), "the slider's sheet opens at its shape section, nothing picked");
  const words = await sheet.locator(".pw-card .pw-word").allInnerTexts();
  check(words.join() === "gyro,tight,sweeper,slurve", `the slider's cards are the bundle's slider tags (${words.join(", ")})`);
  check((await small(page, ".pw-sec")).length === 0, `every control in the section is 44 px or more (${(await small(page, ".pw-sec")).join("; ")})`);
  await sheet.locator(".pw-card", { hasText: "sweeper" }).first().locator("input").check();
  await sheet.getByLabel("a lot").check();
  await sheet.getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForURL(/ok=shape_saved/, { timeout: 15000 });
  const t2 = await page.locator(".pv-sheet").innerText();
  check(/Saved\. It shows as what he said, in words only\./.test(t2) && /Picked: sweeper, a lot \(set by the pitcher\)/.test(t2), "saved, and the sheet shows it");
  check(JSON.stringify(await rows("pit_sim14")) === '[{"pitch_id":"pt_pit_sim14_SL","card":"SL sweeper","how_much":"a lot","set_as":"player"}]', "stored as his card");
  await page.locator(".pv-sheet").getByRole("button", { name: "Clear his pick" }).click();
  await page.waitForURL(/ok=shape_cleared/, { timeout: 15000 });
  check((await rows("pit_sim14")).length === 0 && /Nothing picked yet/.test(await page.locator(".pv-sheet").innerText()), "cleared");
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
  check(/Picked: slow \(set by a coach\)/.test(await page.locator(".pv-sheet").innerText()), "saved and shown as set by a coach");
  check((await rows("pit_sim14")).some((r) => r.card === "CB slow" && r.set_as === "coach"), "stored as the coach's");
  await ctx.close();
}

console.log("3. A viewer on the staff");
if (vid) {
  const { ctx, page } = await login("viewer_a4@test.local", { width: 1366, height: 900 });
  await page.goto(`${URL_}/app/t/${T}/roster/pit_sim14/dashboard?pitch=pt_pit_sim14_CB`, { waitUntil: "networkidle" });
  const txt = await page.locator(".pv-sheet").innerText();
  check(/Picked: slow \(set by a coach\)/.test(txt), "reads the coach's pick");
  check((await page.locator(".pv-sheet form .pw-card").count()) === 0 && /Only his own account and his coaches who review uploads can set his shapes/.test(txt), "sees no form, and why");
  check((await page.locator("section.pw form").count()) === 0, "no arm slot form either");
  await ctx.close();
} else check(false, "the viewer account exists (run perceived_access_e2e.mjs first)");

await b.close();
await db.query("delete from public.perceived_shapes where program_id = $1", [T]);
await db.query("delete from public.perceived_slots where program_id = $1", [T]);
if (vid) await db.query("delete from public.members where program_id = $1 and user_id = $2", [T, vid]);
await db.end();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
