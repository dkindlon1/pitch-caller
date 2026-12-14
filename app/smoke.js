const { chromium } = require("playwright");
const path = require("path");
(async () => {
  const b = await chromium.launch(); const errs = [];
  const page = await b.newPage({ viewport: { width: 1180, height: 820 } });
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); }); page.on("pageerror", (e) => errs.push(String(e)));
  const html = require("fs").readFileSync(path.join(__dirname, "dist/pitch-caller.html"), "utf8");
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>${html}</body></html>`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const call = async () => (await page.locator(".pitch").innerText()) + " / " + (await page.locator(".spot").innerText());
  console.log("first call:", await call());
  await page.keyboard.press("b"); await page.waitForTimeout(200);
  await page.locator(".key", { hasText: "Swinging strike" }).click(); await page.locator(".detail .seg button", { hasText: "Late" }).click(); await page.getByRole("button", { name: "Log pitch" }).click(); await page.waitForTimeout(200);
  await page.keyboard.press("f"); await page.keyboard.press("Enter"); await page.waitForTimeout(200);
  await page.locator(".key", { hasText: "In play" }).click(); await page.locator(".detail .seg button", { hasText: "Double" }).click(); await page.locator(".detail .seg button", { hasText: "Hard" }).click();
  await page.getByRole("button", { name: "Log pitch" }).click(); await page.waitForTimeout(200);
  await page.keyboard.press("b"); await page.waitForTimeout(200);
  await page.keyboard.press("c"); await page.waitForTimeout(200);
  // GS1: the pitch log is in the menu (opened to count its rows, then closed); the count is in the game strip
  const abRows = await page.locator(".ab li").count(), countNow = await page.locator(".gs-count").innerText();
  await page.getByRole("button", { name: /^Menu/ }).click(); await page.waitForTimeout(150);
  const logRows = await page.locator("tbody tr").count();
  await page.keyboard.press("Escape"); await page.waitForTimeout(150);
  console.log("at-bat rows:", abRows, "| log rows:", logRows, "| count:", countNow);
  await page.screenshot({ path: path.join(__dirname, "v3_1180.png") });
  await page.screenshot({ path: path.join(__dirname, "v3_1180_full.png"), fullPage: true });
  // V1.4 app hookup H4: the shipped app calls high school games with V1.4: the reason sits behind "Why this call", and
  // the coach's own pitch is entered with "Enter my own pitch" (pitch and aim)
  await page.getByRole("button", { name: "Why this call" }).click(); await page.waitForTimeout(100);
  console.log("why this call:", await page.locator(".v14-line").innerText());
  await page.getByRole("button", { name: "My own pitch" }).click();
  await page.locator(".v14-manual .seg button").nth(1).click();
  await page.locator(".v14-manual select").selectOption("chase_up");
  await page.getByRole("button", { name: "Use this pitch" }).click(); await page.waitForTimeout(150);
  console.log("coach call:", await call());
  await page.getByRole("button", { name: /^Menu/ }).click(); await page.waitForTimeout(100);   // GS1: Correct is in the menu
  await page.getByRole("button", { name: "Correct" }).click(); await page.waitForTimeout(100);
  await page.locator(".toggles button", { hasText: "3rd" }).click(); await page.waitForTimeout(250);
  console.log("runners text:", await page.locator(".gs-bases").getAttribute("aria-label"));
  await page.getByRole("button", { name: "Done" }).click();
  await page.locator(".tabs button", { hasText: "Setup" }).click(); await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(__dirname, "v3_setup.png"), fullPage: true });
  await page.locator(".tabs button", { hasText: "Game" }).click(); await page.waitForTimeout(250);
  let n = 0; while (!(await page.locator(".done").count()) && n < 14) { await page.keyboard.press("c"); await page.waitForTimeout(90); n++; }
  console.log("inning over after", n);
  await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(150);
  await page.getByRole("button", { name: /Take the field/ }).click(); await page.waitForTimeout(300);
  await page.emulateMedia({ colorScheme: "dark" }); await page.waitForTimeout(100);
  await page.screenshot({ path: path.join(__dirname, "v3_820_dark.png") });
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(200);
  console.log("phone scrollWidth:", await page.evaluate(() => document.documentElement.scrollWidth));
  await page.screenshot({ path: path.join(__dirname, "v3_390.png"), fullPage: true });
  const fontOk = await page.evaluate(() => Promise.all([document.fonts.load('900 40px "Archivo"'), document.fonts.load('500 16px "Hanken Grotesk"')]).then((f) => f.every((x) => x.length > 0)));
  console.log("Archivo and Hanken Grotesk loaded:", fontOk, "| errors:", errs.length ? errs : "none");
  await b.close();
})();
