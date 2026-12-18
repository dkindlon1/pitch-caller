/*
 * A3e: screenshots of Projected (the dashboard card, its "How we estimate this" sheet and the team switch) on the local
 * TEST DATA seeds (web/tests/dash_seed.js, then web/tests/projected_seed.mjs), against the production build served by
 * web/tests/start_local.sh. PNGs go to web/tests/screens/ (ignored by git). It also checks, and prints:
 *   the card is absent for a college pitcher and for the player with the switch off, present with it on;
 *   on a phone the card's rows are one column and its links and the switch's choices are at least 44 px tall;
 *   (sixth set) the card's one axis: every row's scale has the same ticks, it starts at 0 or below and ends at a round
 *   number, and every range bar is at least 8 px wide; a made-up card input with command leading (written into the few
 *   pitcher's cache row for those shots only, then put back) renders command first and an axis that reaches below 0;
 *   on a billing-locked team there is no card: the dashboard itself isn't served (the app's 404 page, for the coach and
 *   for the pitcher with the switch on), so the page never says Projected (billing put back to active afterwards).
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
const { Client } = require("pg");
const DB = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const sql = async (q, a = []) => { const c = new Client(DB); await c.connect(); try { return (await c.query(q, a)).rows; } finally { await c.end(); } };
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
// A made-up card input (never from the job): the command pitcher's own levers, reordered and re-ranged so command on
// his fastball leads, and missing bats on it has a strikeout range that crosses 0. Written over the few pitcher's
// cache row for the shots that use it; his saved row is put back after each.
let savedFew = null;
const madeUp = async () => {
  const [{ data }] = await sql("select data from projections where program_id = $1 and pitcher_id = $2", [D, pj.command]);
  const r = (lo, hi) => ({ lo, mid: (lo + hi) / 2, hi });
  const set = (l, ranges) => ({ ...l, ranges: { ...l.ranges, ...ranges } });
  const cmd = data.levers.find((l) => l.lever === "command" && l.kind === "FB"), mb = data.levers.find((l) => l.lever === "missing_bats" && l.kind === "FB");
  const rest = data.levers.filter((l) => l !== cmd && l !== mb);
  const levers = [set(cmd, { runs_per_7: r(-0.30, -0.12), K_pct: r(0.004, 0.016), BB_pct: r(-0.022, -0.008) }),
    set(mb, { runs_per_7: r(-0.10, 0.02), K_pct: r(-0.003, 0.012), BB_pct: r(-0.004, 0.001) }), ...rest];
  return { ...data, levers, biggest: { lever: "command", pitch_id: cmd.pitch_id } };
};
const putMadeUp = async () => {
  [savedFew] = await sql("select data, built_at, failed_at, fail_reason from projections where program_id = $1 and pitcher_id = $2", [D, pj.few]);
  await sql("update projections set data = $3, failed_at = null, fail_reason = null where program_id = $1 and pitcher_id = $2", [D, pj.few, JSON.stringify(await madeUp())]);
};
const putBackFew = async () => { if (savedFew) await sql("update projections set data = $3, built_at = $4, failed_at = $5, fail_reason = $6 where program_id = $1 and pitcher_id = $2", [D, pj.few, JSON.stringify(savedFew.data), savedFew.built_at, savedFew.failed_at, savedFew.fail_reason]); savedFew = null; };
// each puts back exactly what was there before (review 1)
let lockedOrg = null, wasBilling = null, wasSwitch = null;
const lock = async (team = D) => { [{ org_id: lockedOrg, billing_status: wasBilling }] = await sql("select p.org_id, o.billing_status from programs p join organizations o on o.id = p.org_id where p.id = $1", [team]); await sql("update organizations set billing_status = 'locked' where id = $1", [lockedOrg]); };
const unlock = async () => { if (lockedOrg) await sql("update organizations set billing_status = $2 where id = $1", [lockedOrg, wasBilling]); lockedOrg = null; };
const switchOn = async () => { [{ projected_players: wasSwitch }] = await sql("select projected_players from programs where id = $1", [T]); await sql("update programs set projected_players = true where id = $1", [T]); };
const switchBack = async () => { if (wasSwitch !== null) await sql("update programs set projected_players = $2 where id = $1", [T, wasSwitch]); wasSwitch = null; };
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
  // sixth set: a made-up card input with command leading (ruling 2) and an axis below 0 (ruling 3); a locked team (ruling 4)
  ["a3-laptop-madeup-command-card", chromium, LAPTOP, "coach", coach(D, pj.few), { card: true, el: ".pj", lead: /command/i, below0: true, setup: putMadeUp, teardown: putBackFew }],
  ["a3-iphone-madeup-command-card", webkit, IPHONE, "coach", coach(D, pj.few), { card: true, el: ".pj", phone: true, lead: /command/i, below0: true, setup: putMadeUp, teardown: putBackFew }],
  ["a3-laptop-locked", chromium, LAPTOP, "coach", coach(D, pj.command), { card: false, full: true, locked: true, setup: () => lock(D), teardown: unlock }],
  ["a3-iphone-player-locked", webkit, IPHONE, "player", me(seed.full), { card: false, full: true, locked: true, setup: async () => { await lock(T); await switchOn(); }, teardown: async () => { try { await switchBack(); } finally { await unlock(); } } }],
];

(async () => {
  for (const [file, engine, opts, who, route, o] of shots) {
    if (ONLY && !ONLY.split(",").includes(file)) continue;
    try {
    if (o.setup) await o.setup();
    const browser = await engine.launch();
    const ctx = await browser.newContext({ ...opts, colorScheme: "dark" });
    const page = await ctx.newPage();
    await signIn(page, who);
    if (o.before) await o.before(page);
    await page.goto(URL_ + route, { waitUntil: "networkidle" });
    if (!page.url().includes(route.split("?")[0])) throw new Error(`${file}: landed on ${page.url()}`);
    if (o.locked) check(/no page at this address/i.test(await page.locator("body").innerText()), `${file}: a billing-locked team's dashboard isn't served (the app's 404 page)`);
    else if (/dashboard/.test(route)) await page.locator(".pd-grid").waitFor({ timeout: 30000 });
    if (o.card !== undefined) check((await page.locator(".pj").count()) === (o.card ? 1 : 0), `${file}: Projected card ${o.card ? "shown" : "absent (no empty box)"}`);
    if (o.card === false) check(!/Projected|Estimate/.test(await page.locator("body").innerText()), `${file}: the page never says Projected or Estimate`);
    if (o.noSwitch) check((await page.locator(".proj-switch").count()) === 0, `${file}: no Projected switch on a college team`);
    if (o.sheet) { await page.locator(".pv-sheet").waitFor({ timeout: 30000 }); check(/tested up to 400 pitches/i.test(await page.locator(".pv-sheet").innerText()), `${file}: the sheet says tested up to 400 pitches`); }
    if (o.phone && o.el === ".pj") {
      const cols = await page.locator(".pj-rows").first().evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(" ").length).catch(() => 1);
      check(cols === 1, `${file}: rows in one column (${cols})`);
      check((await tall(page.locator(".pj a"))) >= 44, `${file}: every link on the card is at least 44 px tall (${await tall(page.locator(".pj a"))})`);
    }
    if (o.el === ".pj" && o.card && (await page.locator(".pj .pj-track").count()) > 0) {
      // the card's one axis: every row's scale has the same ticks; it starts at 0 or below and ends at a round number
      const scales = await page.locator(".pj .pj-ticks").evaluateAll((els) => els.map((e) => [...e.querySelectorAll("i")].map((i) => i.textContent).join(" ")));
      check(scales.length > 0 && scales.every((x) => x === scales[0]), `${file}: every row on one axis (${scales.length} rows: ${scales[0]})`);
      const ticks = (scales[0] || "").split(" ").map((t) => Number(t.replace("\u2212", "-")));
      const top = ticks[ticks.length - 1], step = ticks[1] - ticks[0];
      const r125 = (v) => { const mm = v / 10 ** Math.floor(Math.log10(v) + 1e-9); return [1, 2, 5, 10].some((k) => Math.abs(mm - k) < 1e-6); };
      // nothing below 0: the top is a 1-2-5 round number; below 0: the top is a whole tick on 1-2-5 ticks; never over 5 spaces
      const round = ticks[0] === 0 ? r125(top) : r125(step) && Math.abs(top / step - Math.round(top / step)) < 1e-6;
      check(ticks[0] <= 0 && ticks.includes(0) && round && ticks.length <= 6, `${file}: the axis runs from ${ticks[0]} through 0 to a round number (${top}), ${ticks.length - 1} spaces`);
      const w = await page.locator(".pj .pj-track i").evaluateAll((els) => Math.min(...els.map((e) => e.getBoundingClientRect().width)));
      check(w >= 8 - 0.01, `${file}: every range bar is at least 8 px wide (narrowest ${w.toFixed(1)})`);
      check(/points better/.test(await page.locator(".pj .pj-scale").first().innerText()), `${file}: the axis is labelled (points better)`);
      if (o.lead) check(o.lead.test(await page.locator(".pj .pj-big h4").innerText()), `${file}: the biggest lever is ${await page.locator(".pj .pj-big h4").innerText()}`);
      if (o.below0) check(ticks[0] < 0 && (await page.locator(".pj .pj-track u").count()) > 0, `${file}: a range below 0 extends the axis left (${ticks[0]}) and 0 is marked`);
    }
    if (o.el === ".proj-switch") check(/Coaches here means everyone on this team.s staff: head coach, pitching coach, pitch callers and viewers/.test(await page.locator(".proj-switch").innerText()), `${file}: the switch says who counts as a coach`);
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
    } finally { if (o.teardown) await o.teardown(); }
  }
  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
