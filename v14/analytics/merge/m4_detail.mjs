// Merge-readiness pass, M4 detail: what each analytics card says, and what a save does, on whatever schema the LOCAL
// database has (run after taking migrations away with the undo scripts). TEST DATA; local servers only. The saves it
// tries (an arm slot, the team switch, a version mark) are put back where they succeed.
//   node v14/analytics/merge/m4_detail.mjs <label> [--url http://localhost:3120]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "../../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const LABEL = process.argv[2] || "detail", URL_ = arg("--url", "http://localhost:3120");
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(URL_)) throw new Error("local servers only");
const seed = JSON.parse(fs.readFileSync(path.join(root, "web/tests/screens/dash_seed.json"), "utf8"));
const T = seed.team;
const flat = (t) => t.replace(/\s+/g, " ").trim().slice(0, 420);
const b = await chromium.launch();
const login = async (who) => {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }), page = await ctx.newPage();
  await page.goto(URL_ + "/login");
  await page.getByLabel("Email").first().fill(`${who}@test.local`); await page.getByLabel("Password").first().fill(seed.pass);
  await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/\/app/, { timeout: 30000 });
  return { ctx, page };
};
const card = async (page, id) => { const l = page.locator(`section[aria-labelledby="${id}"]`).first(); return (await l.count()) ? flat(await l.innerText()) : "(no card)"; };
console.log(`== ${LABEL}`);
for (const who of ["coach", "player"]) {
  const { ctx, page } = await login(who);
  const base = who === "coach" ? `/app/t/${T}/roster/pit_sim14` : `/app/me/${T}/pit_sim14`;
  await page.goto(`${URL_}${base}/dashboard`, { waitUntil: "networkidle" });
  for (const [name, id] of [["Pitch versions", "h-ver"], ["Projected", "h-proj"], ["Shapes in words", "h-words"], ["Fit notes", "h-fit"]]) console.log(`${who} ${name}: ${await card(page, id)}`);
  if (who === "coach") {
    // an arm slot save from the Shapes in words card
    const w = page.locator('section[aria-labelledby="h-words"]');
    if (await w.getByRole("button", { name: "Save arm slot" }).count()) {
      await w.getByLabel("sidearm").check(); await w.getByRole("button", { name: "Save arm slot" }).click(); await page.waitForLoadState("networkidle");
      console.log(`coach arm slot save -> URL ${page.url().replace(URL_, "").replace(T, "<team>")} | card says: ${flat(await w.innerText()).slice(0, 200)}`);
      if (await w.getByRole("button", { name: "Clear the arm slot" }).count()) { await w.getByRole("button", { name: "Clear the arm slot" }).click(); await page.waitForLoadState("networkidle"); }
    } else console.log("coach arm slot save -> no save button shown");
    // the pitch sheet's version mark
    await page.goto(`${URL_}${base}/dashboard?pitch=pt_pit_sim14_SL`, { waitUntil: "networkidle" });
    console.log(`coach pitch sheet, versions part: ${await card(page, "pv-h-ver")}`);
    console.log(`coach pitch sheet, mark part: ${await card(page, "pv-h-mark")}`);
    // the team switch
    await page.goto(`${URL_}/app/t/${T}/settings`, { waitUntil: "networkidle" });
    const sw = page.locator("form", { hasText: "Projected" }).first();
    console.log(`coach settings, the switch: ${(await sw.count()) ? flat(await sw.innerText()).slice(0, 300) : "(no form)"}`);
    const btn = sw.getByRole("button").first();
    if (await btn.count()) {
      const label = await btn.innerText(); await btn.click(); await page.waitForURL(/[?&](ok|error)=/, { timeout: 20000 }).catch(() => {}); await page.waitForLoadState("networkidle");
      console.log(`coach settings, pressed "${flat(label)}" -> URL ${page.url().replace(URL_, "").replace(T, "<team>")} | ${flat(await page.locator("main").innerText()).match(/(Saved\.[^.]*\.|That couldn[^.]*\.[^.]*\.)/g)?.join(" ") || "(no message)"}`);
    }
  }
  await ctx.close();
}
await b.close();
