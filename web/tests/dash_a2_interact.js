/*
 * A2d: the History screens, driven like a person would, on the local TEST DATA seed (web/tests/dash_seed.js) against
 * the production build served by web/tests/start_local.sh. Read only, except part 4 (A3a), which calls one suggestion
 * "not a change" and then undoes it, so the seed ends as it began.
 *   node web/tests/dash_a2_interact.js --url http://localhost:3120
 * Checks: the arsenal cards are links of 44 px or more with an arrow; Enter on a card opens the sheet with focus inside
 * it; Tab stays inside; Escape closes it and focus goes back to the card; the sheet filters nothing (the dashboard's
 * numbers are the same with it open); on a phone the sheet fills the screen and Close is 44 px; the empty state shows
 * its counts.
 */
const { chromium, webkit, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const URL_ = arg("--url", "http://localhost:3120");
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(URL_)) { console.error("local servers only"); process.exit(2); }
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "screens/dash_seed.json"), "utf8"));
const T = seed.team, H = seed.history, dash = (pid, q = "") => `/app/t/${T}/roster/${pid}/dashboard${q}`;
let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) { pass++; console.log(`  ok   ${what}`); } else { fail++; console.log(`  FAIL ${what}`); } };
const signIn = async (page) => {
  await page.goto(URL_ + "/login");
  await page.getByLabel("Email").first().fill("coach@test.local"); await page.getByLabel("Password").first().fill(seed.pass);
  await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/\/app/, { timeout: 30000 });
};
const numbers = (page) => page.locator(".pd-grid .big, .pd-grid .mid, .pd-grid .cv").allInnerTexts();

(async () => {
  console.log("1. Laptop, keyboard (chromium)");
  let b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" }), page = await ctx.newPage();
  await signIn(page);
  await page.goto(URL_ + dash(H.planted), { waitUntil: "networkidle" });
  const cards = page.locator(".cards .card-link");
  check(await cards.count() === 3, `3 arsenal cards are links (${await cards.count()})`);
  const sizes = await cards.evaluateAll((xs) => xs.map((x) => { const r = x.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), !!x.querySelector(".card-arrow")]; }));
  check(sizes.every(([w, h, a]) => w >= 44 && h >= 44 && a), `each card is 44 px or more with an arrow (${JSON.stringify(sizes)})`);
  const before = await numbers(page);
  const sl = page.locator(`#card-${H.plantedPitch}`);
  await sl.focus();
  const ring = await sl.evaluate((x) => getComputedStyle(x).outlineStyle + " " + getComputedStyle(x).outlineWidth);
  check(/solid 2px/.test(ring), `the focused card shows a focus ring (${ring})`);
  await page.keyboard.press("Enter");
  await page.locator(".pv-sheet").waitFor();
  await page.waitForFunction(() => document.querySelector(".pv-sheet")?.contains(document.activeElement));
  check(await page.evaluate(() => document.activeElement?.id) === "pv-title", "focus moves to the sheet's title");
  check(new URL(page.url()).searchParams.get("pitch") === H.plantedPitch, "the URL carries the open pitch (Back closes it)");
  check(JSON.stringify(await numbers(page)) === JSON.stringify(before), `the dashboard behind is unchanged (${before.length} numbers)`);
  let inside = true;
  for (let i = 0; i < 40; i++) { await page.keyboard.press("Tab"); inside = inside && await page.evaluate(() => !!document.querySelector(".pv-sheet")?.contains(document.activeElement)); }
  check(inside, "40 presses of Tab stay inside the sheet");
  await page.keyboard.press("Shift+Tab");
  check(await page.evaluate(() => !!document.querySelector(".pv-sheet")?.contains(document.activeElement)), "Shift+Tab stays inside too");
  check(await page.locator(".pd-main[inert]").count() === 1, "the dashboard behind is inert while the sheet is open");
  // (A3a added a button, so where 41 Tab presses land moved; if it is a text field, the first Escape leaves the field, as designed)
  if (await page.evaluate(() => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || ""))) {
    await page.keyboard.press("Escape");
    check(await page.locator(".pv-sheet").count() === 1 && await page.evaluate(() => document.activeElement?.id) === "pv-title", "in a field, the first Escape leaves the field and keeps the sheet open");
  }
  await page.keyboard.press("Escape");
  await page.locator(".pv-sheet").waitFor({ state: "detached" });
  await page.waitForFunction((id) => document.activeElement?.id === id, `card-${H.plantedPitch}`, { timeout: 10000 }).catch(() => {});
  check(await page.evaluate(() => document.activeElement?.id) === `card-${H.plantedPitch}`, "Escape closes it and focus goes back to the Slider card");
  check(!new URL(page.url()).searchParams.has("pitch"), "the URL no longer carries the pitch");
  check(await page.locator(".pd-main[inert]").count() === 0, "the dashboard is usable again");
  await page.goBack(); await page.waitForTimeout(800);
  check(await page.locator(".pv-sheet").count() === 0, "Back after closing doesn't reopen the sheet");
  await page.goto(URL_ + dash(H.planted), { waitUntil: "networkidle" });
  // opened from the widget's link, focus goes back to that link
  const ver = page.locator(`#ver-${H.plantedPitch}`);
  await ver.focus(); await page.keyboard.press("Enter"); await page.locator(".pv-sheet").waitFor();
  await page.waitForFunction(() => document.querySelector(".pv-sheet")?.contains(document.activeElement));
  await page.keyboard.press("Escape"); await page.locator(".pv-sheet").waitFor({ state: "detached" });
  await page.waitForFunction((id) => document.activeElement?.id === id, `ver-${H.plantedPitch}`, { timeout: 10000 }).catch(() => {});
  check(await page.evaluate(() => document.activeElement?.id) === `ver-${H.plantedPitch}`, "opened from the widget, focus goes back to the widget's link");
  // Escape in the note field leaves the field first; the sheet stays open
  await page.goto(URL_ + dash(H.manual, `?pitch=${H.manualPitch}`), { waitUntil: "networkidle" });
  await page.locator(".pv-sheet").waitFor();
  await page.locator('.pv-form input[name="note"]').fill("typed"); await page.keyboard.press("Escape");
  check(await page.locator(".pv-sheet").count() === 1 && await page.locator('.pv-form input[name="note"]').inputValue() === "typed", "Escape in the note field keeps the sheet and the typed note");
  // Remove… moves focus to the question
  await page.locator(".pv-sheet a", { hasText: "Remove…" }).first().click();
  await page.waitForFunction(() => document.activeElement?.id === "pv-confirm", null, { timeout: 10000 }).catch(() => {});
  check(await page.evaluate(() => document.activeElement?.id) === "pv-confirm", "Remove… moves focus to the question");
  // the window and source stay as they were
  await page.goto(URL_ + dash(H.planted, "?w=last5&src=pitchiq"), { waitUntil: "networkidle" });
  const href = await page.locator(`#card-${H.plantedPitch}`).getAttribute("href");
  check(/w=last5/.test(href) && /src=pitchiq/.test(href) && /pitch=/.test(href), `a card keeps the window and source (${href.replace(T, "<team>")})`);
  await page.goto(URL_ + dash(H.planted, `?w=last5&src=pitchiq&pitch=${H.plantedPitch}`), { waitUntil: "networkidle" });
  const close = await page.locator(".pv-close").getAttribute("href");
  check(/w=last5/.test(close) && /src=pitchiq/.test(close) && !/pitch=/.test(close), "Close keeps the window and source");
  // a sheet with a version: labels never say "clear"; ranges and counts shown
  await page.goto(URL_ + dash(H.manual, `?pitch=${H.manualPitch}`), { waitUntil: "networkidle" });
  const txt = await page.locator(".pv-sheet").innerText();
  check(!/\bclear\b/i.test(txt), "no 'clear' anywhere in the sheet");
  check(/Early sign · ranges (overlap|don’t overlap)|Not enough yet|Not comparable/.test(txt), "results carry an evidence label");
  check(/\d+ swings/.test(txt) && /\d+ pitches/.test(txt) && /\d+–\d+/.test(txt), "each rate shows its range and the swings or pitches behind it");
  await b.close();

  console.log("2. Phone (webkit, iPhone 13)");
  b = await webkit.launch(); ctx = await b.newContext({ ...devices["iPhone 13"], colorScheme: "dark" }); page = await ctx.newPage();
  await signIn(page);
  await page.goto(URL_ + dash(H.planted, `?pitch=${H.plantedPitch}`), { waitUntil: "networkidle" });
  await page.locator(".pv-sheet").waitFor();
  const box = await page.locator(".pv-sheet").boundingBox(), vp = page.viewportSize();
  check(box.x === 0 && Math.round(box.width) === vp.width && Math.round(box.height) >= vp.height - 1, `the sheet fills the screen (${Math.round(box.width)}x${Math.round(box.height)} on ${vp.width}x${vp.height})`);
  const cb = await page.locator(".pv-close").boundingBox();
  check(cb.height >= 44 && cb.width >= 44 && cb.y < 80, `Close is at the top and 44 px or more (${Math.round(cb.width)}x${Math.round(cb.height)} at y ${Math.round(cb.y)})`);
  const small = await page.locator(".pv-sheet :is(a, button, summary)").evaluateAll((xs) => xs.filter((x) => x.getBoundingClientRect().height > 0 && x.getBoundingClientRect().height < 44).map((x) => x.textContent.trim().slice(0, 30)));
  check(small.length === 0, `every control in the sheet is 44 px tall or more${small.length ? ": " + small.join(", ") : ""}`);
  const wide = await page.evaluate(() => document.querySelector(".pv-sheet").scrollWidth <= document.querySelector(".pv-sheet").clientWidth + 1);
  check(wide, "nothing in the sheet scrolls sideways");
  await page.locator(".pv-close").click();
  await page.locator(".pv-sheet").waitFor({ state: "detached" });
  check(true, "Close closes it");
  await b.close();

  // (no check without script: the dashboard page streams inside a Suspense boundary, so it needs script to show, as in A1)
  b = await chromium.launch(); ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p2 = await ctx.newPage();
  await signIn(p2);
  console.log("3. Empty state");
  await p2.goto(URL_ + dash(H.none), { waitUntil: "networkidle" });
  const e = await p2.locator(".pv-card").innerText();
  check(/0 upload days · 0 marks/.test(e) && /An upload/.test(e) && /A mark/.test(e), "the empty widget shows the counts and what an upload or a mark would add");
  check(!/If he improved|typical/i.test(await p2.locator(".pd").innerText()), "no 'If he improved' card and no typical-shape bands");
  await b.close();

  // A3a (ruling 9): "Not a change". This part writes one row and takes it back, so the seed ends as it began.
  console.log("4. Not a change (A3a), and Undo");
  b = await chromium.launch(); ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p3 = await ctx.newPage();
  await signIn(p3);
  const sheetUrl = URL_ + dash(H.planted, `?pitch=${H.plantedPitch}`);
  await p3.goto(sheetUrl, { waitUntil: "networkidle" });
  const sug = p3.locator(".pv-suggest");
  const nSug = await sug.count();
  check(nSug >= 1, `the planted slider has a suggestion (${nSug})`);
  const btn = sug.first().getByRole("button", { name: "Not a change" });
  const bb = await btn.boundingBox();
  check(!!bb && bb.height >= 44, `"Not a change" sits beside "Mark a new version" and is 44 px tall (${bb && Math.round(bb.height)})`);
  await btn.click();
  await p3.waitForURL(/ok=dismissed/, { timeout: 30000 });
  await p3.locator(".pv-sheet").waitFor();
  check(/Saved as not a change/.test(await p3.locator("#pv-msg").innerText()), "the sheet says it was saved as not a change");
  check(await p3.locator(".pv-suggest").count() === nSug - 1, "that suggestion is gone");
  const dl = p3.locator(".pv-dismissed li");
  check(await dl.count() === 1 && /called not a change by a coach/.test(await dl.first().innerText()), "it is listed as called not a change, by a coach");
  const all = await p3.locator(".pd, .pv-sheet").allInnerTexts();
  check(!all.some((t) => /no change detected/i.test(t)), "nowhere does the screen say \"no change detected\"");
  await p3.goto(URL_ + dash(H.planted), { waitUntil: "networkidle" });
  check(!/no change detected/i.test(await p3.locator(".pd").innerText()), "the dashboard behind doesn't say it either");
  await p3.goto(sheetUrl, { waitUntil: "networkidle" });
  const undo = p3.locator(".pv-dismissed").getByRole("button", { name: "Undo" });
  const ub = await undo.boundingBox();
  check(!!ub && ub.height >= 44 && ub.width >= 44, `Undo is at least 44 by 44 px (${ub && Math.round(ub.width)}x${ub && Math.round(ub.height)})`);
  await undo.click();
  await p3.waitForURL(/ok=undone/, { timeout: 30000 });
  await p3.locator(".pv-sheet").waitFor();
  check(/Undone/.test(await p3.locator("#pv-msg").innerText()) && await p3.locator(".pv-suggest").count() === nSug && await p3.locator(".pv-dismissed").count() === 0, "Undo brings the suggestion back");
  await b.close();

  console.log("5. The coach's phone bar (A3a): nothing cut off; the rest under More");
  b = await webkit.launch(); ctx = await b.newContext({ ...devices["iPhone 13"] }); const p4 = await ctx.newPage();
  await signIn(p4);
  await p4.goto(URL_ + dash(H.planted), { waitUntil: "networkidle" });
  const bar = await p4.evaluate(() => { const d = document.querySelector(".pq-dock"); return { sw: d.scrollWidth, cw: d.clientWidth,
    shown: [...d.children].filter((x) => getComputedStyle(x).display !== "none").map((x) => x.textContent.trim()) }; });
  check(bar.sw <= bar.cw + 1, `the bar doesn't overflow (${bar.sw} in ${bar.cw})`);
  check(JSON.stringify(bar.shown) === JSON.stringify(["Home", "Game Day", "Roster", "Opponents", "More"]), `the bar shows ${bar.shown.join(", ")}`);
  await p4.locator(".dock-more-btn").click();
  const menu = await p4.locator(".dock-more-menu").innerText();
  check(/Staff/.test(menu) && /Settings/.test(menu) && /Billing/.test(menu) && /Game app/.test(menu), "More holds Staff, Settings, Billing and Game app");
  await p4.locator(".dock-more-menu").getByRole("link", { name: "Settings" }).click();
  await p4.waitForURL(/\/settings/, { timeout: 30000 });
  check(true, "Settings opens from More");
  await b.close();
  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
