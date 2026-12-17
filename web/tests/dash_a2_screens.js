/*
 * A2: screenshots of the dashboard's History half and the A2a fixes on the local TEST DATA seed (web/tests/dash_seed.js),
 * against the production build served by web/tests/start_local.sh. PNGs go to web/tests/screens/ (ignored by git).
 *   node web/tests/dash_a2_screens.js --url http://localhost:3120 [--only name,name]
 */
const { chromium, webkit, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const URL_ = arg("--url", "http://localhost:3120"), ONLY = arg("--only", "");
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(URL_)) { console.error("local servers only"); process.exit(2); }
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "screens/dash_seed.json"), "utf8"));
const OUT = path.join(__dirname, "screens"), T = seed.team, P = seed.history || {};
const LAPTOP = { viewport: { width: 1440, height: 900 } };
const IPAD = { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices["iPad Mini"].userAgent };
const IPHONE = { ...devices["iPhone 13"] };
const coach = (pid, q = "") => `/app/t/${T}/roster/${pid}/dashboard${q}`, me = (pid, q = "") => `/app/me/${T}/${pid}/dashboard${q}`;

const signIn = async (page, who) => {
  await page.goto(URL_ + "/login");
  await page.getByLabel("Email").first().fill(`${who}@test.local`); await page.getByLabel("Password").first().fill(seed.pass);
  await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/\/app/, { timeout: 30000 });
};
// [file, browser, context, who, route, { full, before(page) }]
const shots = [
  ["a2-iphone-dock-after", webkit, IPHONE, "player", me(seed.full), { full: false }],
  ["a2-iphone-dock-more-open", webkit, IPHONE, "player", me(seed.full), { full: false, before: async (p) => { await p.getByRole("button", { name: /More/ }).click(); await p.locator(".dock-more-menu:not([hidden])").waitFor(); } }],
  ["a2-laptop-doubleheader", chromium, LAPTOP, "coach", coach(seed.full, "?w=outing&src=pitchiq"), { full: true }],
  ["a2-iphone-doubleheader", webkit, IPHONE, "player", me(seed.full, "?w=outing&src=pitchiq"), { full: true }],
  ["a2-iphone-doubleheader-last5", webkit, IPHONE, "player", me(seed.full, "?w=last5&src=pitchiq"), { full: true }],
  ...(P.planted ? [
    ["a2-laptop-full", chromium, LAPTOP, "coach", coach(P.planted), { full: true }],
    ["a2-ipad-full", webkit, IPAD, "coach", coach(P.planted), { full: true }],
    ["a2-iphone-full", webkit, IPHONE, "coach", coach(P.planted), { full: true }],
    ["a2-laptop-sheet-planted", chromium, LAPTOP, "coach", coach(P.planted, `?pitch=${encodeURIComponent(P.plantedPitch)}`), { sheet: true }],
    ["a2-laptop-sheet-planted-after", chromium, LAPTOP, "coach", coach(P.planted, `?pitch=${encodeURIComponent(P.plantedPitch)}`), { sheet: "#pv-h-ba" }],
    ["a2-ipad-sheet-planted", webkit, IPAD, "coach", coach(P.planted, `?pitch=${encodeURIComponent(P.plantedPitch)}`), { sheet: true }],
    ["a2-iphone-sheet-planted", webkit, IPHONE, "coach", coach(P.planted, `?pitch=${encodeURIComponent(P.plantedPitch)}`), { sheet: true }],
    ["a2-iphone-sheet-planted-shape", webkit, IPHONE, "coach", coach(P.planted, `?pitch=${encodeURIComponent(P.plantedPitch)}`), { sheet: "#pv-h-shape" }],
    ["a2-iphone-sheet-planted-after", webkit, IPHONE, "coach", coach(P.planted, `?pitch=${encodeURIComponent(P.plantedPitch)}`), { sheet: "#pv-h-ba" }],
    ["a2-laptop-sheet-manual", chromium, LAPTOP, "coach", coach(P.manual, `?pitch=${encodeURIComponent(P.manualPitch)}`), { sheet: true }],
    ["a2-laptop-sheet-manual-after", chromium, LAPTOP, "coach", coach(P.manual, `?pitch=${encodeURIComponent(P.manualPitch)}`), { sheet: "#pv-h-ba" }],
    ["a2-laptop-manual", chromium, LAPTOP, "coach", coach(P.manual), { full: true }],
    ["a2-iphone-manual", webkit, IPHONE, "coach", coach(P.manual), { full: true }],
    ["a2-laptop-single", chromium, LAPTOP, "coach", coach(P.single), { full: true }],
    ["a2-laptop-empty", chromium, LAPTOP, "coach", coach(P.none), { full: true }],
    ["a2-ipad-empty", webkit, IPAD, "coach", coach(P.none), { full: true }],
    ["a2-iphone-empty", webkit, IPHONE, "coach", coach(P.none), { full: true }],
    // last: the coach confirms the suggestion through the sheet's button (the real form), the dashboard and the sheet
    // show the new version, then the mark is removed again through the Remove… confirm step, so the seed is as it was
    ["a2-laptop-sheet-planted-marked", chromium, LAPTOP, "coach", coach(P.planted, `?pitch=${encodeURIComponent(P.plantedPitch)}`), { sheet: true, before: async (p) => {
      await p.getByRole("button", { name: /Mark a new version from/ }).click(); await p.getByText("Marked. The new version starts that day.").waitFor(); } }],
    ["a2-laptop-sheet-planted-marked-after", chromium, LAPTOP, "coach", coach(P.planted, `?pitch=${encodeURIComponent(P.plantedPitch)}`), { sheet: "#pv-h-ba" }],
    ["a2-iphone-sheet-planted-marked-after", webkit, IPHONE, "coach", coach(P.planted, `?pitch=${encodeURIComponent(P.plantedPitch)}`), { sheet: "#pv-h-ba" }],
    ["a2-laptop-full-marked", chromium, LAPTOP, "coach", coach(P.planted), { full: true }],
    ["a2-iphone-full-marked", webkit, IPHONE, "coach", coach(P.planted), { full: true }],
    ["a2-laptop-sheet-planted-unmark", chromium, LAPTOP, "coach", coach(P.planted, `?pitch=${encodeURIComponent(P.plantedPitch)}`), { sheet: true, before: async (p) => {
      await p.getByRole("link", { name: "Remove…" }).click(); await p.getByRole("button", { name: "Remove the mark" }).waitFor();
      await p.screenshot({ path: path.join(OUT, "a2-laptop-sheet-planted-unmark-confirm.png") });
      await p.getByRole("button", { name: "Remove the mark" }).click(); await p.getByText("Mark removed.").waitFor(); } }],
  ] : []),
];

(async () => {
  for (const [file, engine, opts, who, route, o] of shots) {
    if (ONLY && !ONLY.split(",").includes(file)) continue;
    const browser = await engine.launch();
    const ctx = await browser.newContext({ ...opts, colorScheme: "dark" });
    const page = await ctx.newPage();
    await signIn(page, who);
    await page.goto(URL_ + route, { waitUntil: "networkidle" });
    if (!page.url().includes(route.split("?")[0])) throw new Error(`${file}: landed on ${page.url()}`);
    await page.locator(".pd-grid").waitFor({ timeout: 30000 });
    if (o.sheet) await page.locator(".pv-sheet").waitFor({ timeout: 30000 });
    if (typeof o.sheet === "string") await page.locator(o.sheet).evaluate((el) => el.scrollIntoView({ block: "start" }));
    if (o.before) await o.before(page);
    await page.screenshot({ path: path.join(OUT, `${file}.png`), fullPage: !!o.full });
    const vp = page.viewportSize();
    console.log(`${file}: ${vp.width}x${vp.height} ${engine.name()}, ${who}, ${route.replace(T, "<team>")}`);
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
