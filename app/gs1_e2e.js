// Job GS1 (Drew, Dec 14, 2026): the new game screen, layout only. In the browser on the shipped page
// (app/dist/pitch-caller.html), a high school game with a stand-in watch:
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

  console.log('7. The iPad turns mid-pitch: layout C, nothing lost');
  await page.locator('#gs-tray .gs-x').click(); await page.waitForTimeout(100);
  await page.locator('.gs-zbox .lc').nth(12).click();
  await page.locator('.gs-results .key', { hasText: 'In play' }).click(); await page.waitForTimeout(100);
  await page.getByRole('button', { name: 'Why this call' }).click(); await page.waitForTimeout(100);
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
  check(await page.getByRole('button', { name: /^Bring in .+ \(pitching change\)$/ }).count() === 1, 'Pitching change is read out as "Bring in <next pitcher>"');
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  await page.evaluate(() => { S.setup.lineup[0].name = 'J. Ramos-Rodriguez'; render(); });
  const SIZES = [[1180, 820], [1180, 740], [1024, 768], [1024, 694], [1366, 1024], [1080, 810], [1133, 744], [820, 1180], [820, 1106], [810, 1080], [768, 1024], [768, 954], [744, 1133], [744, 1062], [1024, 1366], [834, 1194]];
  for (const variant of ['plain', 'worst']) {
    if (variant === 'worst') await page.evaluate(() => { window.__cl2 = countLine; countLine = () => ({ text: '62 left of 105 (20 earlier today) · 14 more: 1 day of rest', warn: true }); PORTAL.msg = 'A message from the website for this team.'; window.__sp = syncPill; syncPill = () => h('span', { class: 'spill off' }, 'Offline'); render(); });
    const bad = [];
    for (const [w, hh] of SIZES) {
      // Safari's own sizes (its bars take height) never have a watch: Safari has no Bluetooth, so no Send to watch there
      const safari = [[1180, 740], [1024, 694], [820, 1106], [768, 954], [744, 1062]].some(([a, b]) => a === w && b === hh);
      await page.evaluate((sf) => { WATCH.__s = WATCH.__s || WATCH.summary; WATCH.summary = sf ? () => Object.assign({}, WATCH.__s(), { devices: [] }) : WATCH.__s; render(); }, safari);
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(120);
      f = await fits(w, hh);
      const ov = await page.evaluate(() => { const vis = (b) => b.offsetParent && b.getClientRects().length;
        const b = [...document.querySelectorAll('.gs-act, .gs-coach, .gs-results .key, .gs-call, .gs-strip')].filter(vis).map((x) => x.getBoundingClientRect()); let n = 0;
        for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) if (b[i].left < b[j].right - 1 && b[j].left < b[i].right - 1 && b[i].top < b[j].bottom - 1 && b[j].top < b[i].bottom - 1) n++; return n; });
      const lay = await page.evaluate(() => document.querySelector('main.gs').className);
      if (f.small.length || f.out.length || f.scroll[1] > hh || ov || !lay.startsWith(w > hh ? 'gs land' : 'gs port')) bad.push(`${w}x${hh} ${JSON.stringify({ small: f.small.slice(0, 2), out: f.out, ov, lay })}`);
    }
    check(bad.length === 0, `${variant}: at all ${SIZES.length} iPad sizes the right layout, one screen, nothing overlapping, every button 44 px: ` + bad.join(' | '));
  }
  await page.evaluate(() => { countLine = window.__cl2; PORTAL.msg = null; syncPill = window.__sp; if (WATCH.__s) WATCH.summary = WATCH.__s; render(); });

  check(errs.length === 0, 'no page errors: ' + errs.join(' | '));
  await browser.close(); server.close();
  console.log(fails ? `${fails} OF ${n} GS1 CHECKS FAILED` : `ALL ${n} GS1 CHECKS PASSED`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
