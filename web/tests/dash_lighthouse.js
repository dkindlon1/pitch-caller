/*
 * A1c: Lighthouse (mobile) on the pitcher dashboard (TEST DATA seed, web/tests/dash_seed.js), against a production build served locally (web/tests/start_local.sh).
 * Signs in as the seeded coach with Playwright, hands the session cookie to Lighthouse, runs each page N times and
 * prints the median. Budgets: performance 85+, accessibility 100, layout shift under 0.05.
 *   node web/tests/app_lighthouse.js --url http://localhost:3120 [--runs 3]
 */
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const fs = require("fs"), path = require("path"), os = require("os");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const URL_ = arg("--url", "http://localhost:3120"), RUNS = +arg("--runs", 3);
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(URL_)) { console.error("local servers only"); process.exit(2); }
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "screens/dash_seed.json"), "utf8"));
const team = seed.team, full = seed.full, newbie = seed.newbie;
const H = seed.history || {};
const PAGES = [["dashboard-full", `/app/t/${team}/roster/${full}/dashboard`], ["dashboard-outing", `/app/t/${team}/roster/${full}/dashboard?w=outing`], ["dashboard-new", `/app/t/${team}/roster/${newbie}/dashboard`],
  // A2: the History widget filled, a pitch's sheet open, and the empty state
  ...(H.planted ? [["history-widget", `/app/t/${team}/roster/${H.planted}/dashboard`], ["history-sheet", `/app/t/${team}/roster/${H.planted}/dashboard?pitch=${encodeURIComponent(H.plantedPitch)}`],
    ["history-manual", `/app/t/${team}/roster/${H.manual}/dashboard?pitch=${encodeURIComponent(H.manualPitch)}`], ["history-empty", `/app/t/${team}/roster/${H.none}/dashboard`]] : [])];
// A3e: Projected (web/tests/projected_seed.mjs): its sheet, an early and an under-the-minimum card, the team switch
const PJ = fs.existsSync(path.join(__dirname, "screens/projected_seed.json")) ? JSON.parse(fs.readFileSync(path.join(__dirname, "screens/projected_seed.json"), "utf8")) : null;
if (PJ) PAGES.push(["projected-how", `/app/t/${team}/roster/${full}/dashboard?how=1`], ["projected-early", `/app/t/${PJ.demo}/roster/${PJ.early}/dashboard`],
  ["projected-few", `/app/t/${PJ.demo}/roster/${PJ.few}/dashboard`], ["projected-settings", `/app/t/${team}/settings`]);
// A4: no new page; with v14/analytics/a4/seed_a4.mjs's TEST DATA laid (and removed after with --undo), the dashboard
// above carries the Shapes in words and fit-notes cards, and these two add a shape sheet and a shape-only pitcher
if (fs.existsSync(path.join(__dirname, "screens/a4_seed.json"))) PAGES.push(["a4-shape-sheet", `/app/t/${team}/roster/${full}/dashboard?pitch=${encodeURIComponent(`pt_${full}_SL`)}`],
  ["a4-shape-only", `/app/t/${team}/roster/pit_sim22/dashboard`]);
// A4f: --pages a,b,c runs only those pages (by name); every page by default
const ONLY = arg("--pages", "") ? arg("--pages", "").split(",") : null;
if (ONLY) { const miss = ONLY.filter((n) => !PAGES.some(([x]) => x === n)); if (miss.length) { console.error(`no such page (is its seed laid?): ${miss.join(", ")}`); process.exit(2); }
  PAGES.splice(0, PAGES.length, ...PAGES.filter(([x]) => ONLY.includes(x))); }
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  await page.goto(URL_ + "/login"); await page.getByLabel("Email").first().fill("coach@test.local"); await page.getByLabel("Password").first().fill(seed.pass || "test-pass-1234");
  await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/\/app/, { timeout: 30000 });
  const cookie = (await ctx.cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
  const chromePath = chromium.executablePath();
  await browser.close();
  const hdr = path.join(os.tmpdir(), "lh-headers.json"); fs.writeFileSync(hdr, JSON.stringify({ Cookie: cookie }));
  const lh = path.join(__dirname, "../node_modules/lighthouse/cli/index.js");
  let bad = 0;
  for (const [name, route] of PAGES) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      const out = path.join(os.tmpdir(), `lh-${name}-${i}.json`);
      execFileSync(process.execPath, [lh, URL_ + route, "--quiet", "--chrome-flags=--headless=new", `--extra-headers=${hdr}`, "--only-categories=performance,accessibility", "--output=json", `--output-path=${out}`],
        { env: { ...process.env, CHROME_PATH: chromePath }, stdio: ["ignore", "ignore", "ignore"] });
      const r = JSON.parse(fs.readFileSync(out, "utf8"));
      if (!r.finalDisplayedUrl.includes(route)) throw new Error(`${name}: Lighthouse was sent to ${r.finalDisplayedUrl} (not signed in?)`);
      runs.push({ perf: Math.round(r.categories.performance.score * 100), a11y: Math.round(r.categories.accessibility.score * 100), cls: r.audits["cumulative-layout-shift"].numericValue,
        lcp: r.audits["largest-contentful-paint"].numericValue, tbt: r.audits["total-blocking-time"].numericValue,
        a11yFails: Object.values(r.audits).filter((a) => r.categories.accessibility.auditRefs.some((x) => x.id === a.id && x.weight > 0) && a.score !== null && a.score < 1).map((a) => a.id) });
    }
    const p = med(runs.map((x) => x.perf)), a = Math.min(...runs.map((x) => x.a11y)), c = Math.max(...runs.map((x) => x.cls));
    const ok = p >= 85 && a === 100 && c < 0.05; if (!ok) bad++;
    console.log(`${ok ? "  ok  " : "  FAIL"} ${name}: performance ${runs.map((x) => x.perf).join(", ")} (median ${p}); accessibility ${a}; layout shift ${c.toFixed(3)}; LCP ${runs.map((x) => (x.lcp / 1000).toFixed(1)).join(", ")} s; blocking ${runs.map((x) => Math.round(x.tbt)).join(", ")} ms${a < 100 ? "; failing audits: " + [...new Set(runs.flatMap((x) => x.a11yFails))].join(", ") : ""}`);
  }
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
