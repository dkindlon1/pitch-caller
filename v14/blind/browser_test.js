// V1.4 blind set: the page in real browsers, on phone and tablet screens (Playwright: WebKit, the engine of Safari on
// iPhone and iPad, and Chromium).
//
//   node v14/blind/browser_test.js [screenshot dir]
//
// Playwright is not a dependency of this worktree: it is loaded from PLAYWRIGHT_DIR (default: the main checkout's
// C:/dev/pitch-caller/node_modules/playwright). The phrase is made up at random in this process and never printed or saved.
// Per browser: type the phrase and start; answer 10 situations; reload and type the phrase again (must come back at
// situation 11, and storage must hold no phrase); Back shows the earlier answer; answer the rest of both lists; the
// results screen must show the score the page's own code gives for those answers; the downloaded file must score the same
// in score.js (exit 0).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const PW = require(process.env.PLAYWRIGHT_DIR || 'C:/dev/pitch-caller/node_modules/playwright');
const URL_ = 'file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/');
const SHOTS = process.argv[2] || null;

const HTML = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const a = HTML.indexOf('<script id="core">'), b = HTML.indexOf('// ---- core end', a);
const CORE = new Function(HTML.slice(a + 18, b) + '\nreturn { plan, deriveKey, scoreList };')();
const POOLS = require('./score.js').poolsOf(HTML).data;

let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? '  ok   ' : '  FAIL ') + name + (extra ? ' (' + extra + ')' : '')); if (!ok) fails++; };

async function run(browserName, deviceName) {
  console.log(`${browserName}, ${deviceName}:`);
  const browser = await PW[browserName].launch();
  const ctx = await browser.newContext(Object.assign({}, PW.devices[deviceName], { acceptDownloads: true }));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const phrase = Array.from({ length: 3 }, () => crypto.randomBytes(4).toString('hex')).join(' ');
  // a fixed answer pattern: A, B, B, A, ... from a hash of the situation number (the same in node below)
  const ans = (l, t) => (crypto.createHash('sha256').update(`${l}|${t}`).digest()[0] % 2 ? 'A' : 'B');
  const enter = async () => {
    await page.fill('#ph', phrase);
    await page.click('button.go');
  };
  const pick = async (side) => { await page.click(`.choice:has(.tag:text-is("${side}"))`); };
  const where = async () => (await page.textContent('.top span')).trim();

  await page.goto(URL_);
  await enter();
  await page.waitForSelector('text=Begin list 1', { timeout: 30000 });
  await page.click('text=Begin list 1');
  check('first situation shows', (await where()) === 'Situation 1 of 40');
  const w = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  check('no sideways scrolling on this screen', w[0] <= w[1], `${w[0]} vs ${w[1]} px`);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${browserName}-${deviceName.replace(/\W+/g, '_')}-situation.png`), fullPage: true });
  for (let t = 0; t < 10; t++) await pick(ans(1, t));
  check('after 10 answers it is at situation 11', (await where()) === 'Situation 11 of 40');
  await page.reload();
  await enter();
  await page.waitForSelector('.top', { timeout: 30000 });
  check('after a reload and the same phrase it comes back at situation 11', (await where()) === 'Situation 11 of 40');
  const store = await page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
  const storeText = JSON.stringify(store).toLowerCase();
  check('browser storage holds no phrase (and no word of it)', !storeText.includes(phrase) && phrase.split(' ').every((x) => !storeText.includes(x)));
  await page.click('text=\u2190 Back');
  check('Back goes to situation 10 and shows its answer', (await where()) === 'Situation 10 of 40' && (await page.$$('.choice.on')).length === 1);
  await pick(ans(1, 9));
  for (let t = 10; t < 40; t++) await pick(ans(1, t));
  await page.waitForSelector('text=Begin list 2');
  await page.click('text=Begin list 2');
  check('list 2 starts at situation 1', (await where()) === 'Situation 1 of 40' && (await page.textContent('.top strong')).includes('List 2'));
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${browserName}-${deviceName.replace(/\W+/g, '_')}-list2.png`), fullPage: true });
  for (let t = 0; t < 40; t++) await pick(ans(2, t));
  await page.waitForSelector('text=Done');
  const txt = await page.textContent('#app');
  const pl = CORE.plan(CORE.deriveKey(phrase), POOLS);
  const s1 = CORE.scoreList(pl[1], Array.from({ length: 40 }, (_, t) => ans(1, t)));
  const s2 = CORE.scoreList(pl[2], Array.from({ length: 40 }, (_, t) => ans(2, t)));
  check('results show the page code\u2019s score for these answers', txt.includes(`you picked V1.4 in ${s1.picked} of 40`) && txt.includes(`you picked V1.4 in ${s2.picked} of 40`), `${s1.picked}, ${s2.picked}`);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${browserName}-${deviceName.replace(/\W+/g, '_')}-done.png`), fullPage: true });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Download answers (JSON)')]);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v14blind-'));
  const f = path.join(tmp, 'answers.json');
  await dl.saveAs(f);
  const fileText = fs.readFileSync(f, 'utf8');
  check('the downloaded file holds no phrase', !fileText.toLowerCase().includes(phrase) && phrase.split(' ').every((x) => !fileText.toLowerCase().includes(x)));
  const r = spawnSync(process.execPath, [path.join(__dirname, 'score.js'), f], { encoding: 'utf8' });
  check('score.js scores the downloaded file the same (exit 0)', r.status === 0 && r.stdout.includes(`V1.4 picked in ${s1.picked} of 40`) && r.stdout.includes(`V1.4 picked in ${s2.picked} of 40`));
  fs.rmSync(tmp, { recursive: true, force: true });
  await page.reload();
  await enter();
  await page.waitForSelector('text=Done', { timeout: 30000 });
  check('after finishing, the same phrase opens the results (answers locked)', true);
  check('no script errors', errors.length === 0, errors.join(' | '));
  await browser.close();
}

(async () => {
  for (const [bn, dn] of [['webkit', 'iPhone 13'], ['webkit', 'iPad (gen 7)'], ['chromium', 'Pixel 5']]) await run(bn, dn);
  console.log(fails ? `${fails} FAILED` : 'ALL BROWSER CHECKS PASSED');
  process.exitCode = fails ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
