/*
 * A1c: screenshots of the pitcher dashboard on the local TEST DATA seed (web/tests/dash_seed.js), against the production
 * build served by web/tests/start_local.sh. Writes PNGs to web/tests/screens/ (ignored by git: never committed).
 *   laptop 1440x900, iPad 820x1180 (portrait) and 1180x820 (landscape), iPhone 390x844 (WebKit, Safari's engine)
 *   full pitcher (coach view, season), the new pitcher (empty state), "this outing", the player's own view
 *   node web/tests/dash_screens.js --url http://localhost:3120
 */
const { chromium, webkit, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const URL_ = arg("--url", "http://localhost:3120");
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(URL_)) { console.error("local servers only"); process.exit(2); }
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "screens/dash_seed.json"), "utf8"));
const OUT = path.join(__dirname, "screens");
const T = seed.team, FULL = seed.full, NEW = seed.newbie;

const signIn = async (page, who) => {
  await page.goto(URL_ + "/login");
  await page.getByLabel("Email").first().fill(`${who}@test.local`); await page.getByLabel("Password").first().fill(seed.pass);
  await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/\/app/, { timeout: 30000 });
};
const shots = [
  // [file, browser, viewport or device, who, route]
  ["dash-laptop-full", chromium, { viewport: { width: 1440, height: 900 } }, "coach", `/app/t/${T}/roster/${FULL}/dashboard`],
  ["dash-laptop-outing", chromium, { viewport: { width: 1440, height: 900 } }, "coach", `/app/t/${T}/roster/${FULL}/dashboard?w=outing`],
  ["dash-laptop-new", chromium, { viewport: { width: 1440, height: 900 } }, "coach", `/app/t/${T}/roster/${NEW}/dashboard`],
  ["dash-ipad-portrait-full", webkit, { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices["iPad Mini"].userAgent }, "coach", `/app/t/${T}/roster/${FULL}/dashboard`],
  ["dash-ipad-landscape-full", webkit, { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices["iPad Mini"].userAgent }, "coach", `/app/t/${T}/roster/${FULL}/dashboard`],
  ["dash-iphone-full", webkit, { ...devices["iPhone 13"] }, "player", `/app/me/${T}/${FULL}/dashboard`],
  ["dash-iphone-outing", webkit, { ...devices["iPhone 13"] }, "player", `/app/me/${T}/${FULL}/dashboard?w=outing`],
  ["dash-iphone-new", webkit, { ...devices["iPhone 13"] }, "newbie", `/app/me/${T}/${NEW}/dashboard`],
];

(async () => {
  for (const [file, engine, opts, who, route] of shots) {
    const browser = await engine.launch();
    const ctx = await browser.newContext({ ...opts, colorScheme: "dark" });
    const page = await ctx.newPage();
    await signIn(page, who);
    await page.goto(URL_ + route, { waitUntil: "networkidle" });
    if (!page.url().includes(route.split("?")[0])) throw new Error(`${file}: landed on ${page.url()}`);
    await page.locator(".pd-grid").waitFor({ timeout: 30000 });
    await page.screenshot({ path: path.join(OUT, `${file}.png`), fullPage: true });
    const vp = page.viewportSize();
    console.log(`${file}: ${vp.width}x${vp.height} ${engine.name()}, ${who}, ${route.replace(T, "<team>")}`);
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
