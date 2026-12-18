/*
 * A3e: screenshots of Projected (the dashboard card, its "How we estimate this" sheet and the team switch) on the local
 * TEST DATA seeds (web/tests/dash_seed.js, then web/tests/projected_seed.mjs), against the production build served by
 * web/tests/start_local.sh. PNGs go to web/tests/screens/ (ignored by git). It also checks, and prints:
 *   the card is absent for a college pitcher and for the player with the switch off, present with it on;
 *   on a phone the card's rows are one column and its links and the switch's choices are at least 44 px tall.
 * The switch is changed through the settings page's real form (as the coach) and put back off at the end.
 *   node web/tests/projected_screens.js --url http://localhost:3120 [--only name,name]
 */
const { chromium, webkit, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const URL_ = arg("--url", "http://localhost:3120"), ONLY = arg("--only", "");
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(URL_)) { console.error("local servers only"); process.exit(2); }
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "screens/dash_seed.json"), "utf8"));
const pj = JSON.parse(fs.readFileSync(path.join(__dirname, "screens/projected_seed.json"), "utf8"));
const OUT = path.join(__dirname, "screens"), T = seed.team, D = pj.demo, C = pj.college;
const LAPTOP = { viewport: { width: 1440, height: 900 } };
const IPAD = { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices["iPad Mini"].userAgent };
const IPHONE = { ...devices["iPhone 13"] };
const coach = (team, pid, q = "") => `/app/t/${team}/roster/${pid}/dashboard${q}`, me = (pid, q = "") => `/app/me/${T}/${pid}/dashboard${q}`;
const settings = (team) => `/app/t/${team}/settings`;
let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) { pass++; console.log(`  ok   ${what}`); } else { fail++; console.log(`  FAIL ${what}`); } };

const signIn = async (page, who) => {
  await page.goto(URL_ + "/login");
  await page.getByLabel("Email").first().fill(`${who}@test.local`); await page.getByLabel("Password").first().fill(seed.pass);
  await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/\/app/, { timeout: 30000 });
};
const setSwitch = async (page, on) => {
  await page.goto(URL_ + settings(T), { waitUntil: "networkidle" });
  await page.getByRole("radio", { name: on ? /each player sees his own/ : /Coaches only/ }).check();
  await page.getByRole("button", { name: "Save who sees Projected" }).click();
  await page.getByText(on ? /now sees his own Projected card/ : /Only the team's coaches see Projected now/).waitFor({ timeout: 30000 });
};
const tall = async (loc) => Math.min(...(await loc.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))));
// [file, browser, context, who, route, { card: true|false, el, full, sheet, before(page), after(page) }]
const shots = [
  ["a3-laptop-coach-full", chromium, LAPTOP, "coach", coach(T, seed.full), { card: true, full: true }],
  ["a3-laptop-coach-card", chromium, LAPTOP, "coach", coach(T, seed.full), { card: true, el: ".pj" }],
  ["a3-laptop-command-card", chromium, LAPTOP, "coach", coach(D, pj.command), { card: true, el: ".pj" }],
  ["a3-laptop-early-card", chromium, LAPTOP, "coach", coach(D, pj.early), { card: true, el: ".pj" }],
  ["a3-laptop-few-card", chromium, LAPTOP, "coach", coach(D, pj.few), { card: true, el: ".pj" }],
  ["a3-laptop-college", chromium, LAPTOP, "coach", coach(C, pj.collegePitcher), { card: false, full: true }],
  ["a3-laptop-how", chromium, LAPTOP, "coach", coach(T, seed.full, "?how=1"), { card: true, sheet: true }],
  ["a3-ipad-coach-card", webkit, IPAD, "coach", coach(T, seed.full), { card: true, el: ".pj" }],
  ["a3-iphone-coach-card", webkit, IPHONE, "coach", coach(T, seed.full), { card: true, el: ".pj", phone: true }],
  ["a3-iphone-few-card", webkit, IPHONE, "coach", coach(D, pj.few), { card: true, el: ".pj", phone: true }],
  ["a3-iphone-how", webkit, IPHONE, "coach", coach(T, seed.full, "?how=1"), { card: true, sheet: true }],
  ["a3-laptop-settings", chromium, LAPTOP, "coach", settings(T), { el: ".proj-switch" }],
  ["a3-iphone-settings", webkit, IPHONE, "coach", settings(T), { el: ".proj-switch", phone: true }],
  ["a3-laptop-settings-college", chromium, LAPTOP, "coach", settings(C), { noSwitch: true, full: true }],
  ["a3-iphone-player-off", webkit, IPHONE, "player", me(seed.full), { card: false, full: true }],
  // the coach turns the switch on through the real form; the player then sees his own card
  ["a3-laptop-settings-on", chromium, LAPTOP, "coach", settings(T), { el: ".proj-switch", before: (p) => setSwitch(p, true) }],
  ["a3-iphone-player-on", webkit, IPHONE, "player", me(seed.full), { card: true, el: ".pj", phone: true }],
  ["a3-iphone-player-on-full", webkit, IPHONE, "player", me(seed.full), { card: true, full: true }],
  ["a3-laptop-settings-off", chromium, LAPTOP, "coach", settings(T), { el: ".proj-switch", before: (p) => setSwitch(p, false) }],
  ["a3-iphone-player-off-again", webkit, IPHONE, "player", me(seed.full), { card: false }],
];

(async () => {
  for (const [file, engine, opts, who, route, o] of shots) {
    if (ONLY && !ONLY.split(",").includes(file)) continue;
    const browser = await engine.launch();
    const ctx = await browser.newContext({ ...opts, colorScheme: "dark" });
    const page = await ctx.newPage();
    await signIn(page, who);
    if (o.before) await o.before(page);
    await page.goto(URL_ + route, { waitUntil: "networkidle" });
    if (!page.url().includes(route.split("?")[0])) throw new Error(`${file}: landed on ${page.url()}`);
    if (/dashboard/.test(route)) await page.locator(".pd-grid").waitFor({ timeout: 30000 });
    if (o.card !== undefined) check((await page.locator(".pj").count()) === (o.card ? 1 : 0), `${file}: Projected card ${o.card ? "shown" : "absent (no empty box)"}`);
    if (o.card === false) check(!/Projected|Estimate/.test(await page.locator("main").innerText()), `${file}: the page never says Projected or Estimate`);
    if (o.noSwitch) check((await page.locator(".proj-switch").count()) === 0, `${file}: no Projected switch on a college team`);
    if (o.sheet) { await page.locator(".pv-sheet").waitFor({ timeout: 30000 }); check(/tested up to 400 pitches/i.test(await page.locator(".pv-sheet").innerText()), `${file}: the sheet says tested up to 400 pitches`); }
    if (o.phone && o.el === ".pj") {
      const cols = await page.locator(".pj-rows").first().evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(" ").length).catch(() => 1);
      check(cols === 1, `${file}: rows in one column (${cols})`);
      check((await tall(page.locator(".pj a"))) >= 44, `${file}: every link on the card is at least 44 px tall (${await tall(page.locator(".pj a"))})`);
    }
    if (o.phone && o.el === ".proj-switch") {
      const h = await tall(page.locator(".proj-switch label.check, .proj-switch button"));
      check(h >= 44, `${file}: the switch's choices and button are at least 44 px tall (${h})`);
    }
    const target = o.el && !o.full ? page.locator(o.el).first() : page;
    if (o.el) await page.locator(o.el).first().scrollIntoViewIfNeeded();
    await target.screenshot({ path: path.join(OUT, `${file}.png`), ...(target === page ? { fullPage: !!o.full } : {}) });
    const vp = page.viewportSize();
    console.log(`${file}: ${vp.width}x${vp.height} ${engine.name()}, ${who}, ${route.replace(T, "<team>").replace(D, "<demo>").replace(C, "<college>")}`);
    await browser.close();
  }
  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
