// Job GS1 (Drew, Dec 14, 2026): the new game screen, layout only. In the browser on the shipped page
// (app/dist/pitch-caller.html), a high school game with a stand-in watch:
//   GS2 (Dec 16): the zone is step 1 and the results step 2; the pitcher's last name in the portrait strip.
//   layout A in landscape (1180 x 820), layout C in portrait (820 x 1180), and the switch when the iPad turns, with the
//   pitch in progress kept (the zone tapped, a result's detail open, the Coach tray open, Why open); the zone tapped
//   before or after the result, saved with it, skipped without blocking, outside the 3 x 3 = chase; a normal pitch in
//   three taps (Send, zone, result) or two; the Coach tray's contents; Why opens what it opened before; the panels show
//   the game's own data; every control 44 px or more; one screen tall; no speed, strike or confidence readings.
//   node app/gs1_e2e.js
'use strict';
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

let fails = 0, n = 0;
const check = (ok, msg) => { n++; console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails++; };
const html = fs.readFileSync(path.join(__dirname, 'dist', 'pitch-caller.html'));
const server = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); }).listen(0, '127.0.0.1');
// the stand-in Bluetooth and watch from watch_e2e.js, as v14_live_e2e.js lifts it
const src = fs.readFileSync(path.join(__dirname, 'watch_e2e.js'), 'utf8');
const WATCH_APP = fs.readFileSync(path.join(__dirname, '../watch/bangle/pitchiq.app.js'), 'utf8');
const a0 = src.indexOf('const FAKE_BT = `'), b0 = src.indexOf('})();`;', a0);
const PCW = require('./watch.js');
const FAKE_BT = new Function('WATCH_APP', 'PCW', 'fs', 'path', '__dirname', 'return ' + src.slice(a0 + 'const FAKE_BT = '.length, b0 + '})();`'.length) + ';')(WATCH_APP, PCW, fs, path, __dirname);

(async () => {
  const browser = await chromium.launch(); const errs = [];
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 } });
  const page = await ctx.newPage(); await page.addInitScript(FAKE_BT);
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Error: test/.test(m.text())) errs.push(m.text()); });   // step 10 breaks the engine on purpose
  await page.goto(`http://127.0.0.1:${server.address().port}/?watch=1`);
  await page.waitForFunction(() => typeof DB !== 'undefined' && DB.ready, null, { timeout: 15000 });
  await page.waitForTimeout(300);
  await page.evaluate(() => { S.view = 'setup'; render(); });
  await page.getByRole('button', { name: 'Connect a watch' }).click(); await page.waitForTimeout(500);
  await page.evaluate(async () => {
    for (const p of S.setup.staff) { PCV14Game.confirmAll(p); savePitcher(p, false); }
    ['K. Lee', 'M. Diaz', 'J. Ramos', 'T. Wells', 'D. Ortiz', 'A. Cruz', 'B. Hall', 'C. Park', 'E. Fox'].forEach((nm, i) => { S.setup.lineup[i].name = nm; });
    S.setup.home = true; S.game = newGame(); S.view = 'live'; save(); render();
  });
  await page.waitForTimeout(300);
  const lastEvent = () => page.evaluate(async () => {
    await new Promise((r) => setTimeout(r, 150));
    const all = await DB.D.all('events'); return all.filter((e) => e.type === 'pitch').sort((a, b) => b.seq - a.seq)[0] || null;
  });
  const settle = () => page.waitForFunction(() => !document.body.classList.contains('thinking') && (G().inningOver || !!G().call), null, { timeout: 8000 });
  const fits = (vw, vh) => page.evaluate(([vw, vh]) => {
    const small = [...document.querySelectorAll('main.gs button, main.gs select')].filter((b) => b.offsetParent && b.getClientRects().length)
      .map((b) => [b, b.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5).map(([b, r]) => `${(b.textContent || b.getAttribute('aria-label') || '').trim()} ${Math.round(r.width)}x${Math.round(r.height)}`);
    const out = [...document.querySelectorAll('main.gs *')].filter((el) => { const r = el.getBoundingClientRect(); return el.offsetParent && (r.right > vw + 0.5 || r.bottom > vh + 0.5); }).map((el) => el.className || el.tagName).slice(0, 5);
    return { small, out, scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight] };
  }, [vw, vh]);

  console.log('1. Landscape: layout A');
  await settle();
  check(await page.locator('main.gs.land').count() === 1 && await page.locator('.gs-rail').count() === 1, 'the landscape layout with its rail');
  const order = await page.evaluate(() => [...document.querySelectorAll('.gs-rail > *')].map((e) => e.getAttribute('aria-label') || e.textContent.trim()));
  check(/signs/i.test(order[0]) && order[1] === 'Undo' && order[2] === 'He shook it off' && order[3] === 'My own pitch' && order[4] === 'Hit by pitch' && /Due up/.test(order[5]) && /^Coach/.test(order[6]),
    'the rail, top to bottom: Signs, Undo, He shook it off, My own pitch, Hit by pitch, Due up, Coach: ' + order.join(' | '));
  const keys = await page.locator('.gs-results .key').allInnerTexts();
  check(JSON.stringify(keys) === JSON.stringify(['Ball', 'Called strike', 'Swinging strike', 'Foul', 'In play']), 'the five results along the bottom: ' + keys.join(', '));
  check(await page.getByRole('button', { name: 'Send to watch' }).count() === 1 && await page.getByRole('button', { name: 'Why this call' }).count() === 1, 'the call card has Send to watch and Why this call');
  let f = await fits(1180, 820);
  check(f.small.length === 0, 'every control is at least 44 px: ' + f.small.join(', '));
  check(f.out.length === 0 && f.scroll[0] <= 1180 && f.scroll[1] <= 820, 'one screen, nothing off it: ' + JSON.stringify(f));
  const txt = await page.locator('main.gs').innerText();
  check(!/mph|confidence|strike rate|for strikes|\d+%/i.test(txt), 'no speed, strike-rate or confidence readings');

  console.log('2. A normal pitch: Send, zone, result (three taps); the zone saved with it');
  let before = await page.evaluate(() => G().pitchNo);
  await page.getByRole('button', { name: 'Send to watch' }).click(); await page.waitForTimeout(250);
  check(await page.getByRole('button', { name: 'Sent to watch' }).count() === 1, 'Send to watch sends it (accept before the watch, as before)');
  await page.locator('.gs-zbox .lc').nth(17).click();   // row 4, column 3: down, middle of the zone's bottom row
  await page.locator('.gs-results .key', { hasText: 'Ball' }).click(); await settle();
  let ev = await lastEvent();
  check(await page.evaluate(() => G().pitchNo) === before + 1 && ev && ev.res === 'ball' && JSON.stringify(ev.locCell) === '[3,2]' && ev.loc === 'edge', 'three taps logged the ball with where it went: ' + JSON.stringify(ev && { res: ev.res, loc: ev.loc, cell: ev.locCell }));

  console.log('3. Skipping the zone never blocks: Send, result (two taps)');
  await page.getByRole('button', { name: 'Send to watch' }).click(); await page.waitForTimeout(200);
  await page.locator('.gs-results .key', { hasText: 'Called strike' }).click(); await settle();
  ev = await lastEvent();
  check(ev && ev.res === 'cstrike' && !ev.loc && !ev.locCell, 'two taps logged the strike with no location');

  console.log('4. Outside the 3 x 3 is a chase; the zone tapped after the result (while its detail is open)');
  await page.locator('.gs-results .key', { hasText: 'Foul' }).click(); await page.waitForTimeout(150);   // logging level 3: a foul waits for its optional detail
  check(await page.evaluate(() => pending && pending.result === 'foul') && await page.locator('.gs-over .detail').count() === 1, 'the foul waits for its detail, over the history panel');
  check(await page.locator('.gs-zbox .lc').first().isVisible(), 'the zone stays in view and can be tapped now');
  await page.locator('.gs-zbox .lc').nth(0).click();   // the band's corner, up and in
  check(/chase/.test(await page.locator('.gs-zstate').innerText()), 'the band reads as a chase: ' + await page.locator('.gs-zstate').innerText());
  await page.getByRole('button', { name: 'Log pitch' }).click(); await settle();
  ev = await lastEvent();
  check(ev && ev.res === 'foul' && ev.loc === 'off' && JSON.stringify(ev.locCell) === '[0,0]', 'tapped after the result, saved with it, as just off the zone (chase): ' + JSON.stringify(ev && { loc: ev.loc, cell: ev.locCell }));
  await page.locator('.gs-ways [aria-label="Way off, in the dirt"]').click();
  await page.locator('.gs-results .key', { hasText: 'Ball' }).click(); await settle();
  ev = await lastEvent();
  check(ev && ev.loc === 'noncomp' && JSON.stringify(ev.locCell) === '[5,2]', 'way off, in the dirt, as before: ' + JSON.stringify(ev && ev.locCell));

  console.log('5. The panels show the game: this at-bat, due up, signs');
  const ab = await page.evaluate(() => { const g = G(), i = slotIdx(), cur = []; for (const l of g.log) { if (l.slot !== i || l.inning !== g.inning || l.end) break; cur.unshift(l); } return cur.map((l) => l.text); });
  const rows = await page.locator('.gs-hist .ab li .r').allInnerTexts();
  check(rows.length === ab.length && rows.every((r, k) => ab[k].startsWith(r)), 'This at-bat lists each pitch and its result: ' + rows.join(', '));
  const due = await page.locator('.gs-due p').allInnerTexts();
  check(due.length === 2 && /^#2 M\. Diaz bats R$/.test(due[0]) && /^#3 J\. Ramos bats L$/.test(due[1]), 'Due up: the next two hitters and their sides: ' + due.join(' | '));
  const signs = await page.locator('.gs-sign-row').allInnerTexts();
  const want = await page.evaluate(() => arsenal().map((p) => `${p.name}\n${signOf(p.kind, p.sign)}`));
  check(JSON.stringify(signs.map((s) => s.replace(/\s+/g, ' '))) === JSON.stringify(want.map((s) => s.replace(/\s+/g, ' '))), 'Signs: each pitch with its sign: ' + signs.map((s) => s.replace(/\s+/g, ' ')).join(', '));

  console.log('6. The Coach tray holds the spot, pitch around, off today, the three reads, pitching change, pinch hitter');
  await page.locator('.gs-coach').click(); await page.waitForTimeout(200);
  const tray = await page.locator('#gs-tray').innerText();
  for (const w of ['Up', 'Down', 'In', 'Away', 'Up-in', 'Up-away', 'Down-in', 'Down-away', 'Chase up', 'Chase down', 'Chase away', 'Pitch around him', 'Off today', 'Late on the fastball', 'Out front on off-speed', 'Crowds the plate', 'Pitching change', 'Pinch hitter'])
    if (!tray.toLowerCase().includes(w.toLowerCase())) check(false, 'the tray is missing ' + w);   // its headings are set in capitals by CSS
  check(await page.locator('#gs-tray [data-spot]').count() === 11, 'eleven spots (eight in the zone, three chase), the engine picks when none is chosen');
  f = await fits(1180, 820);
  check(f.small.length === 0, 'every tray control is 44 px or more: ' + f.small.join(', '));
  await page.locator('#gs-tray [data-spot="down"]').click(); await settle();
  check(await page.evaluate(() => G().call.v14.controls.spot === 'down'), 'a spot from the tray goes into the call');

  // one pitcher on the staff: Pitching change is still there, for the rest of the roster (iPad fixes, round 1)
  { const n = await page.evaluate(() => { const st = S.setup.staff; window.__st = st.slice(); S.setup.staff = st.slice(0, 1); coachOpen = true; BRING.open = true; render(); const t = document.getElementById('gs-tray').innerText; S.setup.staff = window.__st; BRING.open = false; render(); return t; });
    check(/everyone else/i.test(n) && /Reliever/.test(n) && !/today's staff/i.test(n), 'with one pitcher on the staff the list offers the rest of the roster: ' + n.replace(/\s+/g, ' ')); }
  console.log('7. The iPad turns mid-pitch: layout C, nothing lost');
  await page.locator('#gs-tray .gs-x').click(); await page.waitForTimeout(100);
  await page.getByRole('button', { name: 'Why this call' }).click(); await page.waitForTimeout(100);
  await page.locator('.gs-zbox .lc').nth(12).click();
  await page.locator('.gs-results .key', { hasText: 'In play' }).click(); await page.waitForTimeout(100);
  // while a result's detail holds the panel, Why waits (it comes back after) and says so
  check(await page.locator('.gs-call .info-btn').evaluate((b) => b.disabled && b.getAttribute('aria-expanded') === 'false'), 'Why waits while In play is open');
  await page.locator('.gs-coach').click(); await page.waitForTimeout(100);
  const keep = () => page.evaluate(() => ({ loc: pendingLoc && pendingLoc.cell.join(','), pending: pending && pending.result, why: v14InfoOpen, coach: coachOpen, spot: G().v14.spot, call: G().call && G().call.v14.seed, n: G().pitchNo }));
  const k0 = await keep();
  await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(300);
  check(await page.locator('main.gs.port').count() === 1 && await page.locator('.gs-rail').count() === 0 && await page.locator('.gs-acts .gs-act').count() === 4, 'portrait: layout C (the four buttons as a 2 x 2 under the zone)');
  const k1 = await keep();
  check(JSON.stringify(k0) === JSON.stringify(k1) && k1.loc === '2,2' && k1.pending === 'play' && k1.why && k1.coach, 'the zone tap, the open result, Why, the tray, the spot and the call are all still there: ' + JSON.stringify(k1));
  check(await page.locator('#gs-tray').isVisible() && await page.locator('.gs-over .detail').count() === 1, 'and still on screen');
  await page.locator('#gs-tray .gs-x').click(); await page.waitForTimeout(100);
  f = await fits(820, 1180);
  check(f.small.length === 0, 'portrait: every control is at least 44 px: ' + f.small.join(', '));
  check(f.out.length === 0 && f.scroll[0] <= 820 && f.scroll[1] <= 1180, 'portrait: one screen, nothing off it: ' + JSON.stringify(f));
  await page.getByRole('group', { name: 'Result' }).getByRole('button', { name: 'Single' }).click();
  await page.getByRole('button', { name: 'Log pitch' }).click(); await settle();
  ev = await lastEvent();
  check(ev && ev.res === 'play' && ev.out === '1B' && JSON.stringify(ev.locCell) === '[2,2]' && ev.loc === 'heart', 'the pitch started in landscape logs in portrait with its zone: ' + JSON.stringify(ev && { out: ev.out, cell: ev.locCell }));
  await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(300);
  check(await page.locator('main.gs.land').count() === 1, 'and back to layout A');

  console.log('8. Why this call opens what it did before');
  await settle();
  const c = await page.evaluate(() => G().call.v14.info);
  if (!(await page.locator('.v14-info').count())) await page.getByRole('button', { name: 'Why this call' }).click();
  await page.waitForTimeout(150);
  const info = await page.locator('.v14-info').innerText();
  check(info.includes(c.line) && (c.close.length < 2 || (await page.locator('.v14-close [role="listitem"]').count()) === c.close.length), 'the reason line and the close calls: ' + c.line);
  await page.getByRole('button', { name: 'Hide why' }).click();

  console.log('9. Shorter landscape (Safari 1180 x 740) and the day screen');
  await page.setViewportSize({ width: 1180, height: 740 }); await page.waitForTimeout(250);
  f = await fits(1180, 740);
  check(f.small.length === 0 && f.out.length === 0 && f.scroll[1] <= 740, 'at 1180 x 740 it still fits, every control 44 px: ' + JSON.stringify(f));
  await page.evaluate(() => { S.theme = 'day'; render(); }); await page.waitForTimeout(150);
  check(await page.evaluate(() => document.documentElement.getAttribute('data-theme') === 'day') && await page.locator('main.gs').count() === 1, 'the day screen keeps the layout');
  await page.evaluate(() => { S.theme = 'night'; render(); });

  console.log('10. Review 1: the pitch rule line, the dialogs and focus, an engine error, glove mode, an iPad mini');
  await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(250);
  await page.evaluate(() => { window.__cl = countLine; countLine = () => ({ text: '62 left of 105 (20 earlier today) · 14 more: 1 day of rest', warn: true }); render(); });
  const strip = await page.evaluate(() => { const w = document.querySelector('.gs-who').getBoundingClientRect(), r = document.querySelector('#count-line'); return { who: w.width, whoText: document.querySelector('.gs-who').scrollWidth <= Math.ceil(w.width) + 1, ruleCut: r.scrollWidth > r.clientWidth + 1, ruleText: r.textContent }; });
  check(strip.who > 80 && strip.whoText && !strip.ruleCut && /1 day of rest$/.test(strip.ruleText), 'a pitch rule line leaves the hitter whole and is shown whole: ' + JSON.stringify(strip));
  f = await fits(820, 1180);
  check(f.out.length === 0 && f.scroll[1] <= 1180, 'and the screen still fits');
  await page.evaluate(() => { countLine = window.__cl; render(); });
  await page.locator('.gs-coach').click(); await page.waitForTimeout(200);
  check(await page.evaluate(() => !!document.activeElement.closest('#gs-tray')), 'opening the tray puts focus in it');
  for (let i = 0; i < 40; i++) await page.keyboard.press('Tab');
  check(await page.evaluate(() => !!document.activeElement.closest('#gs-tray')), 'Tab stays in the tray');
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  check(await page.locator('#gs-tray').count() === 0 && await page.evaluate(() => document.activeElement.classList.contains('gs-coach')), 'ESC closes it and focus goes back to Coach');
  await page.evaluate(() => { const A = v14(); A.__c = A.call; A.call = () => { throw new Error('test'); }; G().call = null; engineDown = null; recall(); });
  await page.waitForTimeout(300);
  check(await page.locator('.v14-manual').count() === 1, 'an engine error opens the manual box');
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  check(await page.locator('.v14-manual').count() === 1, 'and it stays after ESC, as the old error card kept it');
  await page.getByRole('button', { name: 'My own pitch' }).click(); await page.waitForTimeout(150);
  check(await page.locator('.v14-manual').count() === 1, 'and after a tap on My own pitch');
  await page.evaluate(() => { const A = v14(); A.call = A.__c; G().v14err = null; G().call = null; engineDown = null; pickMode = false; recall(); });
  await settle();
  await page.evaluate(() => { S.setup.logGlove = true; gsZoneMode = 'glove'; render(); });
  for (const [w, hh] of [[1180, 820], [820, 1180], [1180, 740]]) {
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(200);
    f = await fits(w, hh);
    check(f.small.length === 0 && f.out.length === 0, `glove logging on, ${w} x ${hh}: every zone cell 44 px or more, nothing off screen: ` + JSON.stringify(f));
  }
  await page.locator('.gs-results .key', { hasText: 'Ball' }).click(); await settle();
  check(await page.evaluate(() => gsZoneMode) === 'loc', 'after a pitch the zone is back on where it went');
  await page.evaluate(() => { S.setup.logGlove = false; render(); });
  await page.setViewportSize({ width: 744, height: 1133 }); await page.waitForTimeout(250);
  f = await fits(744, 1133);
  check(await page.locator('main.gs.port').count() === 1 && f.small.length === 0 && f.out.length === 0 && f.scroll[1] <= 1133, 'an iPad mini in portrait (744 x 1133) gets layout C, one screen: ' + JSON.stringify(f));

  console.log('11. Review 2: six pitches in the rail, the database notice, Enter in the tray, focus back on the menu button');
  await page.evaluate(() => { const p = S.setup.staff[G().pitcher]; window.__ars = arsenal; const extra = [['Curveball', 'CB', 2], ['Cutter', 'CT', 5], ['Splitter', 'SP', 6]].map(([name, kind, sign]) => ({ name, kind, sign }));
    arsenal = () => window.__ars().concat(extra).slice(0, 6); render(); });
  for (const [w, hh] of [[1180, 820], [1180, 740], [1024, 768]]) {
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(200);
    const r = await page.evaluate(() => ({ coach: document.querySelector('.gs-coach').getBoundingClientRect().bottom, results: document.querySelector('.gs-results').getBoundingClientRect().top, signs: document.querySelectorAll('.gs-sign-row').length }));
    f = await fits(w, hh);
    check(r.signs === 6 && r.coach <= r.results && f.small.length === 0 && f.out.length === 0, `six pitches at ${w} x ${hh}: the rail fits above the results, every button 44 px: ` + JSON.stringify({ r, f }));
  }
  await page.evaluate(() => { arsenal = window.__ars; render(); });
  await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(200);
  await page.evaluate(() => { DB.__f = DB.failed; DB.failed = { code: 'x', message: 'test' }; render(); });
  f = await fits(1180, 820);
  check(await page.locator('main.gs .pstat').count() === 1 && f.out.length === 0 && f.scroll[1] <= 820, 'the database notice sits in the screen and the results stay on it: ' + JSON.stringify(f));
  await page.evaluate(() => { DB.failed = DB.__f; render(); });
  await page.evaluate(() => { if (watchIsAccepted()) { G().call = null; recall(); } }); await settle();
  const acc0 = await page.evaluate(() => watchIsAccepted());
  await page.locator('.gs-coach').click(); await page.waitForTimeout(200);
  await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  check(await page.locator('#gs-tray').count() === 0 && await page.evaluate(() => watchIsAccepted()) === acc0, 'Enter on the tray\'s close button closes it and sends nothing');
  await page.getByRole('button', { name: /^Menu/ }).click(); await page.waitForTimeout(200);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  check(await page.evaluate(() => document.activeElement.classList.contains('gs-menu-btn')), 'closing the menu puts focus back on the menu button');
  await page.getByRole('button', { name: /^Menu/ }).click(); await page.waitForTimeout(200);
  await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(300);
  check(await page.evaluate(() => !!document.activeElement.closest('#gs-menu')), 'turning the iPad keeps focus in the open menu');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);

  console.log('12. Review 3: every iPad size, plain and at its worst (a pitch rule line, a notice, Offline, a long name); focus in the tray');
  await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(200);
  await page.locator('.gs-coach').click(); await page.waitForTimeout(200);
  await page.locator('#gs-tray [data-spot="down"]').focus(); await page.keyboard.press('Enter'); await settle(); await page.waitForTimeout(200);
  check(await page.evaluate(() => document.activeElement.getAttribute('data-spot') === 'down' && G().v14.spot === 'down'), 'a tray choice made with Enter keeps focus on it');
  const acc1 = await page.evaluate(() => watchIsAccepted());
  await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  check(await page.evaluate(() => watchIsAccepted()) === acc1 && await page.locator('#gs-tray').count() === 1, 'Enter with the tray open never sends the call');
  check(await page.getByRole('button', { name: 'Pitching change', exact: true }).count() === 1, 'Pitching change has its own button');
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  await page.evaluate(() => { S.setup.lineup[0].name = 'J. Ramos-Rodriguez'; render(); });
  // the iPads: home screen app sizes, and Safari's (its bars take height: 1180 x 740, 1024 x 694, 1133 x 664, 1080 x 730,
  // 1194 x 760 in landscape; 820 x 1106, 768 x 954, 744 x 1062 in portrait)
  const SAFARI = [[1180, 740], [1024, 694], [1133, 664], [1080, 730], [1194, 760], [820, 1106], [768, 954], [744, 1062]];
  const SIZES = [[1180, 820], [1024, 768], [1366, 1024], [1080, 810], [1133, 744], [1194, 834], [820, 1180], [810, 1080], [768, 1024], [744, 1133], [1024, 1366], [834, 1194]].concat(SAFARI);
  const LONG = ['Jonathan Ramos-Rodriguez', 'Christopher Wallace', 'Maximilian Abernathy-Stone', 'T. Wells', 'D. Ortiz', 'A. Cruz', 'B. Hall', 'C. Park', 'E. Fox'];
  for (const variant of ['plain', 'worst']) {
    // worst: a pitch rule line, a notice, Offline, a six-pitch staff, long names, two-digit scores and pitch counts
    if (variant === 'worst') await page.evaluate((LONG) => { window.__cl2 = countLine; countLine = () => ({ text: '62 left of 105 (20 earlier today) · 14 more: 1 day of rest', warn: true }); PORTAL.msg = 'A message from the website for this team.'; window.__sp = syncPill; syncPill = () => h('span', { class: 'spill off' }, 'Offline');
      window.__ars2 = arsenal; const extra = [['Curveball', 'CB', 2], ['Cutter', 'CT', 5], ['Splitter', 'SP', 6]].map(([name, kind, sign]) => ({ name, kind, sign })); arsenal = () => window.__ars2().concat(extra).slice(0, 6);
      LONG.forEach((n, i) => { S.setup.lineup[i].name = n; }); window.__pn = S.setup.staff.map((p) => p.name); S.setup.staff[G().pitcher].name = 'Maximilian Abernathy-Stonewall'; G().us = 12; G().them = 24; G().pc[pKey()] = 102; render(); }, LONG);
    const bad = [];
    for (const [w, hh] of SIZES) {
      // no browser on an iPad has Bluetooth: Safari's sizes and the worst case run with no watch (no Send to watch);
      // plain at the home screen sizes keeps the stand-in watch (the mockups' layout)
      const safari = SAFARI.some(([a, b]) => a === w && b === hh), nowatch = safari || variant === 'worst';
      await page.evaluate((nw) => { WATCH.__s = WATCH.__s || WATCH.summary; WATCH.summary = nw ? () => Object.assign({}, WATCH.__s(), { devices: [] }) : WATCH.__s; render(); }, nowatch);
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(120);
      // what shows: each control clipped by any panel that scrolls; a column too short scrolls inside itself, nothing overlaps
      const r = await page.evaluate(([vw, vh, SF]) => {
        const vis = (b) => b.offsetParent && b.getClientRects().length;
        const clip = (el) => { let r = el.getBoundingClientRect(), t = r.top, b = r.bottom, l = r.left, rt = r.right;
          for (let p = el.parentElement; p; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(cs.overflowY + cs.overflowX)) { const q = p.getBoundingClientRect(); t = Math.max(t, q.top); b = Math.min(b, q.bottom); l = Math.max(l, q.left); rt = Math.min(rt, q.right); } }
          // scrolls: a panel between it and the page that can scroll (then a clipped control is reachable)
          let scrolls = false; for (let p = el.parentElement; p; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) scrolls = true; }
          return { t, b, l, r: rt, shown: b - t > 1 && rt - l > 1, cut: (b - t) < r.height - 1 || (rt - l) < r.width - 1, scrolls }; };
        const ctl = [...document.querySelectorAll('main.gs button, .gs-strip > *, .gs-call .pitch')].filter(vis).map((el) => [el, clip(el)]).filter(([, c]) => c.shown);
        // the 44 px floor on what shows; a control cut off by its panel fails unless that panel scrolls on a Safari size
        const small = ctl.filter(([el]) => el.tagName === 'BUTTON').filter(([, c]) => c.b - c.t < 43.5 || c.r - c.l < 43.5).filter(([, c]) => !(c.cut && c.scrolls && SF)).map(([el, c]) => `${(el.getAttribute('aria-label') || el.textContent).trim().slice(0, 20)} ${Math.round(c.r - c.l)}x${Math.round(c.b - c.t)}`);
        const cut = ctl.filter(([, c]) => c.cut && !(c.scrolls && SF)).map(([el]) => (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 20));
        const off = ctl.filter(([, c]) => c.b > vh + 0.5 || c.r > vw + 0.5 || c.t < -0.5 || c.l < -0.5).map(([el]) => (el.className || el.tagName) + ':' + el.textContent.trim().slice(0, 12));
        const ov = []; for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) { const [ea, a] = ctl[i], [eb, b] = ctl[j];
          if (ea.contains(eb) || eb.contains(ea)) continue;
          if (a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1) ov.push((ea.getAttribute('aria-label') || ea.textContent).trim().slice(0, 14) + ' / ' + (eb.getAttribute('aria-label') || eb.textContent).trim().slice(0, 14)); }
        const res = document.querySelector('.gs-results').getBoundingClientRect(), menu = document.querySelector('.gs-menu-btn').getBoundingClientRect();
        return { small: small.slice(0, 4), cut: cut.slice(0, 4), off, ov: ov.slice(0, 4), fixed: res.bottom <= vh + 0.5 && menu.right <= vw + 0.5, sh: document.documentElement.scrollHeight, lay: document.querySelector('main.gs').className };
      }, [w, hh, safari]);
      if (r.small.length || r.cut.length || r.off.length || r.ov.length || !r.fixed || r.sh > hh || !r.lay.startsWith(w > hh ? 'gs land' : 'gs port')) bad.push(`${w}x${hh} ${JSON.stringify(r).slice(0, 300)}`);
    }
    check(bad.length === 0, `${variant}: at all ${SIZES.length} iPad sizes the right layout, one screen, nothing overlapping, every button 44 px: ` + bad.join(' | '));
  }
  console.log('12b. A phone, or a window too small for A or C: one column that scrolls, the results kept at the bottom');
  for (const [w, hh] of [[390, 844], [844, 390], [430, 932]]) {
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(200);
    const r = await page.evaluate(([vw, vh]) => {
      const vis = (b) => b.offsetParent && b.getClientRects().length;
      const btn = [...document.querySelectorAll('main.gs button')].filter(vis).map((b) => [b, b.getBoundingClientRect()]);
      const small = btn.filter(([, q]) => q.width < 43.5 || q.height < 43.5).map(([b, q]) => `${(b.getAttribute('aria-label') || b.textContent).trim().slice(0, 16)} ${Math.round(q.width)}x${Math.round(q.height)}`);
      // in page order nothing overlaps (the results bar floats over the page by design, so it is checked on its own)
      const flow = btn.filter(([b]) => !b.closest('.gs-results')).map(([b]) => { const q = b.getBoundingClientRect(); return [b, { t: q.top + scrollY, b: q.bottom + scrollY, l: q.left, r: q.right }]; });
      const ov = []; for (let i = 0; i < flow.length; i++) for (let j = i + 1; j < flow.length; j++) { const [ea, a] = flow[i], [eb, b] = flow[j]; if (ea.contains(eb) || eb.contains(ea)) continue; if (a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1) ov.push(ea.textContent.trim().slice(0, 12) + ' / ' + eb.textContent.trim().slice(0, 12)); }
      const res = document.querySelector('.gs-results').getBoundingClientRect(), zone = document.querySelector('.gs-zbox').getBoundingClientRect();
      return { lay: document.querySelector('main.gs').className, small, ov: ov.slice(0, 3), sideways: document.documentElement.scrollWidth > vw, res: res.bottom <= vh + 0.5 && res.top >= 0, zone: Math.round(zone.width) };
    }, [w, hh]);
    check(r.lay.startsWith('gs phone') && !r.small.length && !r.ov.length && !r.sideways && r.res && r.zone >= 220, `${w} x ${hh}: the phone layout, nothing overlapping, every button 44 px, the results on screen: ` + JSON.stringify(r));
    await page.locator('.gs-coach').click(); await page.waitForTimeout(200);
    f = await fits(w, hh);
    check(f.small.length === 0, `${w} x ${hh}: the Coach tray's buttons are 44 px: ` + f.small.join(', '));
    await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  }
  await page.evaluate(() => { countLine = window.__cl2; PORTAL.msg = null; syncPill = window.__sp; arsenal = window.__ars2; window.__pn.forEach((n, i) => { S.setup.staff[i].name = n; }); G().us = 0; G().them = 0; if (WATCH.__s) WATCH.summary = WATCH.__s; render(); });

  console.log('13. Review 4: ESC closes Why; between innings the tray offers only pitching change and pinch hitter');
  await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(200); await settle();
  await page.getByRole('button', { name: 'Why this call' }).click(); await page.waitForTimeout(150);
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  check(await page.locator('.gs-why-view').count() === 0 && await page.evaluate(() => document.activeElement.classList.contains('info-btn')), 'ESC closes Why and focus goes back to its button');
  await page.evaluate(() => { G().outs = 2; render(); });
  for (let i = 0; i < 3 && !(await page.evaluate(() => G().inningOver)); i++) { await page.keyboard.press('c'); await page.waitForTimeout(150); await settle(); }
  check(await page.evaluate(() => G().inningOver), 'three outs: the inning is over');
  await page.locator('.gs-coach').click(); await page.waitForTimeout(200);
  const inert = await page.evaluate(() => [...document.querySelectorAll('#gs-tray [data-spot]')].every((b) => b.closest('[inert]')) && document.querySelector('#gs-tray .gs-around').disabled);
  check(inert && await page.getByRole('button', { name: 'Pitching change', exact: true }).isEnabled(), 'the spot, pitch around, off today and reads wait for the next pitch; Pitching change works');
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  check(await page.evaluate(() => document.querySelector('.gs-zone').hasAttribute('inert')), 'between innings the zone waits too (the old screen hid it)');
  await page.getByRole('button', { name: /Take the field/ }).click(); await settle();

  console.log('14. Review 5: the zone says which pitch a tap goes with; spare room goes to the zone; Why in portrait');
  await page.locator('.gs-zbox .lc').nth(12).click();
  check(/goes with the next result/.test(await page.locator('.gs-zstate').innerText()), 'a tap with no result open says it goes with the next result');
  await page.locator('.gs-results .key', { hasText: 'In play' }).click(); await page.waitForTimeout(100);
  check(/logs with this result/.test(await page.locator('.gs-zstate').innerText()), 'with a result open it says it logs with this one');
  await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  await page.evaluate(() => { pendingLoc = null; WATCH.__s = WATCH.__s || WATCH.summary; WATCH.summary = () => Object.assign({}, WATCH.__s(), { devices: [] }); render(); });
  for (const [w, hh, min] of [[1180, 820, 300], [820, 1180, 340], [1024, 1366, 420], [1366, 1024, 420]]) {
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(200);
    const z = await page.evaluate(() => Math.round(document.querySelector('.gs-zbox').getBoundingClientRect().width));
    check(z >= min, `no watch (an iPad), ${w} x ${hh}: the zone takes the room Send leaves (${z} px, at least ${min})`);
  }
  await page.evaluate(() => { WATCH.summary = WATCH.__s; render(); });
  await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(200); await settle();
  await page.getByRole('button', { name: 'Why this call' }).click(); await page.waitForTimeout(150);
  const optRows = await page.evaluate(() => [...document.querySelectorAll('.gs-why-view .opt')].map((o) => { const l = o.children[1].getBoundingClientRect(), t = o.querySelector('.track').getBoundingClientRect(); return t.top >= l.bottom - 1; }));
  check(optRows.every(Boolean), 'portrait Why: each close call\'s bar sits under its words: ' + JSON.stringify(optRows));
  check(await page.evaluate(() => { const w = document.querySelector('.gs-why-view').getBoundingClientRect(), s = document.querySelector('.gs-signs').getBoundingClientRect(); return w.bottom <= s.top; }), 'portrait: Why covers the history, not Signs and Due up');
  await page.keyboard.press('Escape'); await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(150);

  console.log('15. GS2 (Drew, Dec 16): zone first, then the result, numbered; the pitcher\'s last name in the portrait strip');
  await settle();
  const steps = await page.evaluate(() => ({ zone: document.querySelector('.gs-zone .gs-lab h2').textContent, res: (document.querySelector('.gs-results .gs-res-lab') || {}).textContent,
    hint: document.querySelector('.gs-zone .gs-hint').textContent, state: document.querySelector('.gs-zstate').textContent,
    above: document.querySelector('.gs-results .gs-res-lab').getBoundingClientRect().bottom <= document.querySelector('.gs-results .key').getBoundingClientRect().top }));
  check(steps.zone === '1Where it went' && steps.res === '2Result' && steps.above, 'the zone is step 1 ("1 Where it went"), the results step 2 ("2 Result", above them): ' + JSON.stringify(steps));
  check(steps.hint === 'Tap where it went, then the result.' && /chase/.test(steps.state), 'the zone\'s hint says "Tap where it went, then the result."; outside the box is still a chase: ' + JSON.stringify(steps));
  await page.evaluate(() => { S.setup.logGlove = true; render(); });
  check(await page.locator('.gs-zone .gs-hint').textContent() === 'Tap where it went, then the result. Outside the box = chase.', 'with glove logging (the switch in the state\'s place) the hint keeps the chase rule: ' + await page.locator('.gs-zone .gs-hint').textContent());
  await page.evaluate(() => { S.setup.logGlove = false; render(); });
  check(await page.getByRole('heading', { name: 'Where it went', exact: true }).count() === 1 && await page.getByRole('group', { name: 'What happened' }).count() === 1, 'read out, the zone\'s heading is still "Where it went" and the results still "What happened"');
  await page.evaluate(() => { window.__pn = S.setup.staff.map((p) => p.name); S.setup.staff[0].name = 'Luis Ramirez'; S.setup.staff[1].name = 'Ben Ortiz Jr.'; G().pitcher = 0; G().pc[pKey()] = 47; render(); });
  check(await page.locator('.gs-strip .gs-pc').textContent() === 'Luis Ramirez · 47 pitches', 'landscape keeps his whole name: ' + await page.locator('.gs-strip .gs-pc').textContent());
  await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(200);
  check(await page.locator('.gs-strip .gs-pc').textContent() === 'Ramirez · 47 p', 'portrait: his last name beside his count: ' + await page.locator('.gs-strip .gs-pc').textContent());
  await page.locator('.gs-coach').click(); await page.waitForTimeout(200);
  await page.getByRole('button', { name: 'Pitching change', exact: true }).click(); await page.waitForTimeout(150); await page.locator('#gs-tray .who').first().click(); await settle(); await page.waitForTimeout(200);
  check(await page.locator('.gs-strip .gs-pc').textContent() === 'Ortiz · 0 p', 'after a pitching change it shows who\'s in (a Jr. left off), back at 0 p: ' + await page.locator('.gs-strip .gs-pc').textContent());
  for (const [w, hh] of [[744, 1133], [768, 954]]) {
    await page.evaluate(() => { S.setup.staff[G().pitcher].name = 'Maximilian Abernathy-Stonewall'; render(); });
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(200);
    const r = await page.evaluate(() => { const s = document.querySelector('.gs-strip'), n = document.querySelector('.gs-pn'), c = document.querySelector('.gs-pnum'), m = document.querySelector('.gs-menu-btn');
      return { cut: n.scrollWidth > n.clientWidth, count: c.textContent, fits: s.scrollWidth <= s.clientWidth + 1 && m.getBoundingClientRect().right <= innerWidth, who: document.querySelector('.gs-who').getBoundingClientRect().width }; });
    check(r.cut && r.count === ' · 0 p' && r.fits && r.who >= 72, `${w} x ${hh}: a very long pitcher name ends in …, his count and the menu stay: ` + JSON.stringify(r));
  }
  await page.evaluate(() => { window.__pn.forEach((n, i) => { S.setup.staff[i].name = n; }); render(); });
  await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(150);

  check(errs.length === 0, 'no page errors: ' + errs.join(' | '));
  await browser.close(); server.close();
  console.log(fails ? `${fails} OF ${n} GS1 CHECKS FAILED` : `ALL ${n} GS1 CHECKS PASSED`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
