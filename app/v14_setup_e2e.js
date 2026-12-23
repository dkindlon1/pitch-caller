// Job H3 (V1.4 app hookup), in the browser on the shipped page (app/dist/pitch-caller.html), on an iPad-size screen:
// college and pro not offered in Setup, an old college game still opening and reading right, the strike / confidence boxes prefilled from Command / Stuff and
// confirmed on the Roster, the game-start checklist, 7 innings locked, a college plan refused, and the adapter's input
// (lineup slot, the opponent's ratings) built from the game on screen.
//   node app/v14_setup_e2e.js
'use strict';
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

let fails = 0, n = 0;
const check = (ok, msg) => { n++; console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails++; };
const html = fs.readFileSync(path.join(__dirname, 'dist', 'pitch-caller.html'));
const server = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); }).listen(0, '127.0.0.1');

(async () => {
  const browser = await chromium.launch(); const errs = [];
  const page = await (await browser.newContext({ viewport: { width: 1180, height: 820 } })).newPage();
  page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => typeof DB !== 'undefined' && DB.ready, null, { timeout: 15000 });
  await page.waitForTimeout(300);
  const toastText = async () => (await page.locator('#toast').innerText()).trim();

  console.log('1. A new iPad: high school, and the game waits for the strike grades');
  const s0 = await page.evaluate(() => ({ level: S.setup.level, home: S.setup.home, v13: V13_TEST, call: !!G().call }));
  check(s0.level === 'hs' && s0.home === true && s0.v13 === false, 'starts at high school, home set, the V1.4 app (not the V1.3 test switch)');
  await page.evaluate(() => { S.view = 'live'; save(); render(); });
  check(await page.locator('h1', { hasText: 'Before the first pitch' }).count() === 1, 'the Game screen shows "Before the first pitch"');
  const items = await page.locator('.v14-needs li').allInnerTexts();
  check(items.length === 2 && /Starter: confirm the strike grades for Fastball, Slider and Changeup\./.test(items[0]) && /Reliever:/.test(items[1]), 'one line per pitcher with what\'s missing');
  check(!(await page.evaluate(() => !!G().call)) && (await page.locator('.pitch').count()) === 0, 'no call is made while the grades wait');

  console.log('2. The Roster: boxes prefilled from Command / Stuff, then confirmed');
  await page.getByRole('button', { name: "Open Starter's arsenal" }).click();
  await page.waitForTimeout(200);
  const fb = page.locator('input[aria-label^="Fastball strike, 1 to 10"]');
  check(await fb.count() === 1 && (await fb.getAttribute('placeholder')) === '8' && (await fb.inputValue()) === '', 'Fastball (command 4): strike box suggests 8, still blank');
  check((await page.locator('input[aria-label^="Fastball confidence, 1 to 10"]').getAttribute('placeholder')) === '6', 'Fastball (stuff 3): confidence suggests 6');
  await page.getByRole('button', { name: /^Confirm Slider: strike 6, confidence 8$/ }).click();
  await page.waitForTimeout(150);
  const sl = await page.evaluate(() => { const p = S.setup.staff[0]; return p.pitches.find((d) => d.name === 'Slider'); });
  check(sl.strike_grade === 6 && sl.confidence_grade === 8 && sl.strike_confirmed === true, 'Confirm on one pitch stores 6 / 8, confirmed');
  const slDb = await page.evaluate(async () => (await DB.D.get('pitchers', S.setup.staff[0].id)).pitches.find((d) => d.name === 'Slider'));
  check(slDb.strike_confirmed === true && slDb.strike_grade === 6, 'saved on the iPad (the roster record)');
  await page.locator('input[aria-label^="Changeup strike, 1 to 10"]').fill('11'); await page.locator('input[aria-label^="Changeup strike, 1 to 10"]').press('Tab');
  await page.waitForTimeout(150);
  check(/1 to 10/.test(await toastText()), 'a strike grade of 11: "' + (await toastText()) + '"');
  check(await page.evaluate(() => S.setup.staff[0].pitches.find((d) => d.name === 'Changeup').strike_confirmed) === false, 'and the pitch stays unconfirmed');
  await page.locator('input[aria-label^="Changeup strike, 1 to 10"]').fill('5'); await page.locator('input[aria-label^="Changeup strike, 1 to 10"]').press('Tab');
  await page.waitForTimeout(150);
  check(await page.evaluate(() => { const d = S.setup.staff[0].pitches.find((x) => x.name === 'Changeup'); return d.strike_grade === 5 && d.strike_confirmed === true; }), 'typing 5 confirms it');
  await page.getByRole('button', { name: 'Confirm the suggested grades' }).click();
  await page.waitForTimeout(150);
  check(await page.evaluate(() => S.setup.staff[0].pitches.every((d) => d.strike_confirmed === true)), 'Confirm the suggested grades: the rest of his pitches');
  check(await page.locator('.pstat.ok', { hasText: 'Every strike grade is confirmed' }).count() === 1, 'the card says every strike grade is confirmed');

  console.log('3. The game starts once every pitcher on today\'s staff is done');
  await page.evaluate(() => { S.view = 'live'; save(); render(); });
  const left = await page.locator('.v14-needs li').allInnerTexts();
  check(left.length === 1 && /^Reliever:/.test(left[0]), 'only the Reliever is left');
  await page.evaluate(() => { PCV14Game.confirmAll(S.setup.staff[1]); savePitcher(S.setup.staff[1]); S.view = 'live'; save(); render(); });
  await page.waitForTimeout(300);
  check(await page.locator('.v14-needs').count() === 0 && (await page.locator('.pitch').count()) === 1, 'all confirmed: the call is on screen');

  console.log('4. Setup: only high school and travel ball, 7 innings locked, home or away required');
  await page.evaluate(() => { S.view = 'setup'; save(); render(); });
  const levels = await page.locator('section.srow', { has: page.locator('h2', { hasText: /^Level$/ }) }).locator('button.choice b').allInnerTexts();
  check(JSON.stringify(levels) === '["High school","Travel ball"]', 'the levels offered: ' + levels.join(', '));
  check(await page.locator('button.choice', { hasText: /College|Pro\b/ }).count() === 0, 'no college or pro tile anywhere on Setup');
  const ver = await page.locator('#app-version').innerText();
  check(ver === 'PitchIQ 1.6.0 · engine 1.4.0', 'the version line names the V1.4 engine at high school: ' + JSON.stringify(ver));
  const inn = page.locator('input[placeholder="7"]').first();
  check((await inn.isDisabled()) && (await inn.inputValue()) === '7', 'scheduled innings: 7, locked');
  check(await page.locator('label.check', { hasText: 'Extra innings start with a runner on 2nd' }).locator('input').isDisabled(), 'extras runner: off, locked');
  await page.locator('button.choice:not(.off)', { hasText: 'Travel ball' }).click(); await page.waitForTimeout(100);
  check((await page.evaluate(() => S.setup.level)) === 'travel', 'travel ball can be picked');
  await page.getByRole('group', { name: 'Home or away' }).getByRole('button', { name: 'Not set' }).click(); await page.waitForTimeout(100);
  await page.evaluate(() => { S.view = 'live'; save(); render(); });
  check(/Set home or away in Setup/.test(await page.locator('.v14-needs').innerText()), 'home or away not set: the game waits, with the reason');
  await page.evaluate(() => { S.setup.home = false; save(); render(); });

  console.log('4b. A setup saved by V1.3 at high school with 9 innings and the extras runner');
  await page.evaluate(() => { S.setup.level = 'hs'; S.setup.innings = 9; S.setup.extrasRunner = true; save(); });
  await page.reload(); await page.waitForFunction(() => typeof DB !== 'undefined' && DB.ready, null, { timeout: 15000 }); await page.waitForTimeout(300);
  const after = await page.evaluate(() => { const s = situation(); return { innings: S.setup.innings, er: S.setup.extrasRunner, si: s.sched_innings, ser: s.extras_runner }; });
  check(after.innings === null && after.er === false && after.si === 7 && after.ser === false, 'reopened as 7 innings with no runner, and the call reads 7 / no runner: ' + JSON.stringify(after));

  console.log('4c. An at-bat solved before the upgrade (college, 9 innings, runner) starts over at 7 / no runner');
  const resolved = await page.evaluate(() => {
    G().call = null; makeCall();
    // from H4 the call at high school comes from the V1.4 engine (no V1.3 at-bat table): it reads 7 / no runner itself
    if (G().call && G().call.v14) { const a = v14AppState(); return { level: a.level, inn: a.innings, er: false, call: true, v14: true }; }
    if (!G().pa || !G().pa.solve) { G().call = null; makeCall(); }
    const sit = G().pa && G().pa.solve && G().pa.solve.sit; if (!sit) return { none: true };
    sit.level = 'college_d3'; sit.sched_innings = 9; sit.extras_runner = true; G().call = null; makeCall();
    const t = G().pa.solve.sit; return { level: t.level, inn: t.sched_innings, er: t.extras_runner, call: !!G().call };
  });
  check(resolved.level === 'hs' && resolved.inn === 7 && resolved.er === false && resolved.call, 'the old solve was replaced: ' + JSON.stringify(resolved));

  console.log('5. An old college setup, and a college plan from the website');
  await page.evaluate(() => { S.setup.level = 'college_d3'; S.view = 'live'; save(); render(); });
  check(await page.locator('h1', { hasText: 'This level is turned off' }).count() === 1 && /College and pro games are turned off for now/.test(await page.locator('.v14-needs').innerText()), 'a setup saved at College D3: the Game screen says it\'s off');
  await page.evaluate(() => { S.view = 'setup'; render(); });
  const verOff = await page.locator('#app-version').innerText();
  check(verOff === 'PitchIQ 1.6.0 · engine 1.4.0', 'at a turned-off level the version line still names the V1.4 engine: ' + JSON.stringify(verOff));
  await page.evaluate(() => { S.view = 'live'; render(); });
  const planErr = await page.evaluate(async () => { try { await startPlanned({ id: 'plan1', level: 'college_d1', staffIds: S.setup.staffIds.slice(), setup: {} }); return null; } catch (e) { return e.message; } });
  check(/planned at the College D1 level\. College and pro games are turned off/.test(planErr || ''), 'a college plan is refused: ' + planErr);
  const st9 = await page.evaluate(async () => { S.setup.level = 'hs';
    const rec = await dbPut('games', { status: 'planned', date: new Date().toISOString().slice(0, 10), level: 'hs', staffIds: S.setup.staffIds.slice(), lineup: [], setup: { home: true, innings: 9, extrasRunner: true } });
    await startPlanned(rec); return { innings: S.setup.innings, er: S.setup.extrasRunner }; });
  check(st9.innings === null && st9.er === false, 'an HS plan with 9 innings and the runner starts as a 7-inning game, no runner');

  console.log('5b. A college game charted before the tiles went away still opens and reads right');
  {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 } }), url = `http://127.0.0.1:${server.address().port}/`;
    const open = async (p) => { p.on('pageerror', (e) => errs.push(String(e))); await p.goto(url); await p.waitForFunction(() => typeof DB !== 'undefined' && DB.ready, null, { timeout: 15000 }); await p.waitForTimeout(300); };
    // charted and saved by the older app (its test switch), at College D3
    const old = await ctx.newPage(); await old.addInitScript(() => { window.PC_V13_LEVELS = true; }); await open(old);
    const was = await old.evaluate(async () => {
      S.setup.level = 'college_d3'; S.setup.inputs = 1; S.view = 'live'; S.game = newGame(); save(); render();
      for (const r of ['ball', 'cstrike', 'foul', 'ball', 'whiff', 'cstrike', 'ball']) { if (!G().call) makeCall(); record({ result: r }); G().call = null; makeCall(); }
      const id = G().dbId, log = G().log.map((e) => [e.n, e.pitch, e.res]).reverse(); await endGame(); return { id, log, level: S.history[0].level };
    });
    await old.close();
    const now = await ctx.newPage(); await open(now);
    const rec = await now.evaluate(async (id) => { const g = await DB.D.get('games', id); return { v13: V13_TEST, level: g.level, status: g.status, name: LEVELS[g.level] }; }, was.id);
    check(!rec.v13 && was.level === 'college_d3' && rec.level === 'college_d3' && rec.status === 'final' && rec.name === 'College D3', 'the saved game keeps its level and its name: ' + JSON.stringify(rec));
    await now.evaluate(() => { S.view = 'data'; save(); render(); });
    await now.getByRole('button', { name: /With saved games \(1\)/ }).click();
    check(/Charted from 7 pitches/.test(await now.locator('main').innerText()), 'the Data screen counts its 7 pitches');
    await now.locator('#pastfix-game').selectOption(was.id); await now.waitForFunction(() => pastFix.evs && pastFix.evs.length, null, { timeout: 5000 });
    const read = await now.evaluate(() => pastFix.evs.map((e) => [e.n, e.pitchName, e.res]));
    check(was.log.length === 7 && JSON.stringify(read) === JSON.stringify(was.log), 'opened from the list, its pitches and results are the ones charted');
    const table = await now.locator('main').innerText();
    check(was.log.every(([, p]) => table.includes(p)), 'and they are on the screen');
    await ctx.close();
  }

  console.log('6. The adapter\'s input from the game on screen');
  const r = await page.evaluate(async () => {
    const hx = await dbPut('hitters', { name: 'Big Bat', bats: 'L', ratings: { power: 3, contact: 1, eye: 'unknown' }, crowd: true });
    DB.hitters.set(hx.id, hx);
    S.setup.lineup[0] = { name: 'Big Bat', hand: 'L', hitterId: hx.id }; G().batter = 0;
    const app = v14AppState();
    const out = v14().call(app, { pitch_around: false, off_today: [], spot: null });
    return { slot: app.hitter.slot, grades: app.hitter.grades, crowd: app.taps.crowds_plate, deck: app.on_deck && app.on_deck.slot, innings: app.innings, home: app.we_are_home,
      ok: out.ok, opp: out.ok && out.situation.hitter.opp_grades, ls: out.ok && out.situation.hitter.lineup_slot, msg: out.message };
  });
  check(r.slot === 1 && r.deck === 2 && r.innings === 7 && r.home === true, 'leadoff (slot 1), on deck slot 2, 7 innings, home');
  check(JSON.stringify(r.grades) === '{"power":3,"contact":1,"eye":"unknown"}' && r.crowd === true, 'his database ratings and crowds-the-plate flag');
  check(r.ok && r.ls === 1 && r.opp.power === 4 && r.opp.contact === 2 && r.opp.eye === null, 'the engine gets slot 1, power 4, contact 2, eye average: ' + (r.ok ? 'called' : r.msg));

  console.log('7. The Roster at phone width still fits');
  await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => { S.view = 'roster'; save(); render(); }); await page.waitForTimeout(200);
  check((await page.evaluate(() => document.documentElement.scrollWidth)) <= 390, 'no sideways scroll on the Roster at 390 px');
  check(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); server.close();
  console.log(fails ? `${fails} of ${n} FAILED` : `ALL ${n} V1.4 SETUP CHECKS PASSED`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
