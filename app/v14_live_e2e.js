// Job H4 (V1.4 app hookup), in the browser on the shipped page (app/dist/pitch-caller.html), on an iPad-size screen:
// the live call at high school. One big call (pitch and aim words, no speed / strike / confidence readings), the reason
// behind "Why this call", the coach's controls (pitch around, off today, a spot, shake-off, his own pitch), the three
// taps, a chase spot the rules don't allow at 2-0, an engine error falling to manual entry, the where-it-went tap, and
// the V1.4 fields on every logged pitch (source, aim, shake-offs, inning, seed, engine version, bundle hash).
//   node app/v14_live_e2e.js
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
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/test: engine down/.test(m.text())) errs.push(m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => typeof DB !== 'undefined' && DB.ready, null, { timeout: 15000 });
  await page.waitForTimeout(300);
  const lastEvent = () => page.evaluate(async () => {
    await new Promise((r) => setTimeout(r, 150));
    const all = await DB.D.all('events'); const pitches = all.filter((e) => e.type === 'pitch').sort((a, b) => b.seq - a.seq);
    return pitches[0] || null;
  });
  // GS1 (Dec 14): the coach's choices are in the Coach tray, the pitch log and the screens in the menu; the spot is a
  // tray button (data-spot) where it was a select
  const coach = async (open = true) => { if ((await page.locator('#gs-tray').count() > 0) !== open) { await page.locator(open ? '.gs-coach' : '#gs-tray .gs-x').click(); await page.waitForTimeout(150); } };
  const spot = async (v) => { await coach(); await page.locator(`#gs-tray [data-spot="${v}"]`).click(); };
  const state = () => page.evaluate(() => { const c = G().call; return c ? { pitch: c.pitch, quad: c.quad, coach: !!c.coach, v14: c.v14 && { source: c.v14.source, seed: c.v14.seed, intent: c.v14.intent, spot: c.v14.spot, words: c.v14.words, best: c.v14.best, controls: c.v14.controls, info: c.v14.info } } : null; });

  console.log('1. A high school game with every grade confirmed: one big call');
  await page.evaluate(async () => {
    for (const p of S.setup.staff) { PCV14Game.confirmAll(p); savePitcher(p, false); }
    const hx = await dbPut('hitters', { name: 'Marcus Ortiz', bats: 'R', ratings: { power: 3, contact: 2, eye: 'unknown' } }); DB.hitters.set(hx.id, hx);
    S.setup.lineup[0] = { name: 'Marcus Ortiz', hand: 'R', hitterId: hx.id };
    S.game = newGame(); G().inning = 3; G().outs = 1; G().balls = 1; G().strikes = 1; G().bases = [true, false, false];
    S.view = 'live'; save(); render();
  });
  await page.waitForTimeout(300);
  let c = await state();
  check(c && c.v14 && c.v14.source === 'engine' && Number.isInteger(c.v14.seed), 'the call comes from the V1.4 engine, with its seed');
  check(await page.locator('.call-panel.v14 .pitch').count() === 1 && (await page.locator('.call-panel.v14 .spot').innerText()).toLowerCase() === c.v14.words.toLowerCase(), 'the big call shows the pitch and the aim in words: ' + c.pitch + ', ' + c.v14.words);
  const quads = ['up-in', 'up-away', 'down-in', 'down-away', 'middle', 'chase', 'down-middle'];
  check(quads.includes(c.quad), 'the call keeps a V1.3 spot code for the log, the reports and the watch: ' + c.quad);
  const panelText = await page.locator('.call-panel.v14').innerText();
  check(!/mph|confidence|strike grade|\d+%/i.test(panelText), 'no speed, confidence, strike grade or share is shown on the live call');
  check(await page.locator('.v14-info').count() === 0, 'the reason is hidden until asked for');

  console.log('2. "Why this call" opens the reason, the close calls, the setup and the notes');
  const why = page.getByRole('button', { name: 'Why this call' });
  check((await why.getAttribute('aria-expanded')) === 'false', 'the button says it is closed');
  await why.click(); await page.waitForTimeout(150);
  check((await page.getByRole('button', { name: 'Hide why' }).getAttribute('aria-expanded')) === 'true', 'and open after a tap');
  const info = await page.locator('.v14-info').innerText();
  check(info.includes(c.v14.info.line), 'the reason line is there: ' + c.v14.info.line);
  check(c.v14.best ? !/Runner-up/.test(info) : (c.v14.info.runner_up ? /Runner-up/.test(info) : true), 'the runner-up shows unless the call is the best-strike pick');
  check(c.v14.info.close.length < 2 || (await page.locator('.v14-close [role="listitem"]').count()) === c.v14.info.close.length, 'each close call has a row with its share');
  await page.getByRole('button', { name: 'Hide why' }).click();

  console.log('3. The three taps go into the call');
  await coach();
  await page.getByRole('button', { name: 'Crowds the plate' }).click(); await page.waitForTimeout(200);
  check((await page.getByRole('button', { name: 'Crowds the plate' }).getAttribute('aria-pressed')) === 'true', 'Crowds the plate is on');
  check(await page.evaluate(() => v14AppState().hitter && G().v14taps.crowds_plate === true && !!G().call), 'the adapter gets it and a new call is made');
  await page.getByRole('button', { name: 'Late on the fastball' }).click(); await page.waitForTimeout(150);
  check(await page.evaluate(() => G().v14taps.late_fastball === true), 'Late on the fastball is on');

  console.log('4. Off today');
  await page.getByRole('button', { name: 'Slider off today' }).click(); await page.waitForTimeout(200);
  const offs = await page.evaluate(() => { const out = []; for (let i = 0; i < 12; i++) { G().call = null; makeCall(); out.push(G().call && G().call.pitch); } return { out, ctl: G().call.v14.controls.off_today }; });
  check(offs.ctl.includes('Slider') && !offs.out.includes('Slider') && offs.out.every(Boolean), 'the slider is never called while it is off today: ' + [...new Set(offs.out)].join(', '));
  await page.getByRole('button', { name: 'Slider off today' }).click(); await page.waitForTimeout(150);
  await page.getByRole('button', { name: 'Fastball off today' }).click();
  await page.getByRole('button', { name: 'Changeup off today' }).click(); await page.waitForTimeout(150);
  check(await page.evaluate(() => G().v14.off[pKey()].length) === 2, 'turning every pitch off is refused (one stays)');
  await page.getByRole('button', { name: 'Fastball off today' }).click(); await page.waitForTimeout(150);

  console.log('5. A spot from the coach (the engine picks the pitch); it lasts one pitch');
  await spot('down_away'); await page.waitForTimeout(200);
  c = await state();
  check(c.v14.controls.spot === 'down_away' && c.v14.intent === 'strike' && c.v14.spot === 'down_away' && c.quad === 'down-away', 'the call is aimed down and away');
  check(/Your spot: down and away/.test(await page.locator('.call-panel.v14').innerText()), 'the call says it is his spot');

  console.log('6. Logging an engine pitch: the V1.4 fields go with it');
  const seed1 = c.v14.seed;
  await coach(false);
  await page.locator('.locpick .lc').nth(18).click();
  await page.keyboard.press('b'); await page.waitForTimeout(250);
  let ev = await lastEvent();
  check(ev && ev.source === 'engine' && ev.seed === seed1 && ev.aim && ev.aim.intent === 'strike' && ev.aim.spot === 'down_away', 'source engine, its seed and its aim: ' + JSON.stringify(ev && { s: ev.source, seed: ev.seed, aim: ev.aim }));
  check(ev && ev.inning === 3 && ev.result14 === 'ball' && ev.v14 && /^v?1\.4|1\.4/.test(String(ev.v14.engine)) && /^[0-9a-f]{8,}$/.test(ev.v14.bundle_hash), 'inning, result, engine version and bundle hash: ' + JSON.stringify(ev && ev.v14));
  check(ev && ev.loc, 'the where-it-went tap is saved with it');
  check(await page.evaluate(() => G().v14.spot === null && G().log[0].v14log && G().log[0].v14log.source === 'engine'), 'the spot is cleared after the pitch, and the game log keeps the V1.4 entry');

  console.log('7. Shake-off');
  c = await state(); const shook = c.pitch;
  await page.getByRole('button', { name: 'He shook it off' }).click(); await page.waitForTimeout(200);
  await page.keyboard.press('c'); await page.waitForTimeout(250);
  ev = await lastEvent();
  check(ev && Array.isArray(ev.shaken_off) && ev.shaken_off.includes(shook), 'the pitch he shook off is logged: ' + JSON.stringify(ev && ev.shaken_off));

  console.log('7b. A shake-off undone, or followed by a pitching change, is gone');
  {
    const r = await page.evaluate(() => {
      G().call = null; makeCall(); const before = G().call.pitch;
      shakeOff(); const after = v14AppState().shaken_off_now.slice();
      undoLast(); const undone = v14AppState().shaken_off_now.slice();
      return { before, after, undone, back: G().call && G().call.pitch };
    });
    check(r.after.includes(r.before) && r.undone.length === 0 && r.back === r.before, 'after undo the call is back and no shake-off is passed on: ' + JSON.stringify(r));
    await page.keyboard.press('b'); await page.waitForTimeout(250);
    ev = await lastEvent();
    check(ev && (ev.shaken_off || []).length === 0, 'and the pitch is logged with no shake-off');
    // a shake-off, the pitch logged, then that pitch undone (a mis-tapped result) and logged again: the shake-off stays
    const re = await page.evaluate(() => { G().call = null; makeCall(); const shook = G().call.pitch; shakeOff(); return shook; });
    await page.keyboard.press('b'); await page.waitForTimeout(250);
    const first = await lastEvent();
    await page.evaluate(() => undoLast()); await page.waitForTimeout(150);
    const mid = await page.evaluate(() => v14AppState().shaken_off_now.slice());
    await page.keyboard.press('c'); await page.waitForTimeout(250);
    const again = await lastEvent();
    check((first.shaken_off || []).includes(re) && mid.includes(re) && (again.shaken_off || []).includes(re) && again.choice === 'recall',
      'undoing a logged pitch keeps the shake-off before it: ' + JSON.stringify({ re, first: first.shaken_off, mid, again: again.shaken_off, choice: again.choice }));
    const pc = await page.evaluate(() => {
      G().call = null; makeCall(); const shook = G().call.pitch; shakeOff();
      changePitcher();
      return { shook, now: v14AppState().shaken_off_now.slice(), pitcher: G().pitcher };
    });
    check(pc.now.length === 0, 'a new pitcher starts with no shake-offs from the last one: ' + JSON.stringify(pc));
    const back = await page.evaluate(() => { changePitcher(); G().call = null; recall(); return v14AppState().shaken_off_now.slice(); });
    check(back.length === 0, 'and bringing the first pitcher back doesn\'t bring his old shake-off back: ' + JSON.stringify(back));
    const skip = await page.evaluate(() => { G().call = null; makeCall(); shakeOff(); nextBatter(); G().call = null; recall(); return { now: v14AppState().shaken_off_now.slice(), batter: G().batter }; });
    check(skip.now.length === 0, 'a skip to the next hitter starts him with no shake-offs: ' + JSON.stringify(skip));
    const ph = await page.evaluate(() => {
      G().call = null; makeCall(); shakeOff(); const st = v14State(); st.pa.pitchAround = true; G().v14taps.crowds_plate = true;
      const i = G().batter % S.setup.lineup.length; S.setup.lineup[i] = { name: 'Pinch Hitter', hand: 'L' }; G().call = null; recall();
      const a = v14AppState(); return { shaken: a.shaken_off_now.slice(), pa: v14State().pa.pitchAround, crowd: !!G().v14taps.crowds_plate };
    });
    check(ph.shaken.length === 0 && ph.pa === false && ph.crowd === false, 'a pinch hitter in the same turn starts with no shake-offs, taps or pitch-around: ' + JSON.stringify(ph));
    await page.waitForTimeout(150);
  }

  console.log('7c. No confidence, strikes or trust line anywhere on the Game screen; a cross-up fixed later reaches the game log');
  {
    const body = await page.locator('main, body').first().innerText();
    check(!/confidence|for strikes|trust line|trusts all/i.test(body), 'the Game screen shows no confidence, strike counts or trust line');
    const fx = await page.evaluate(() => {
      const l = G().log.find((e) => e.v14log && !e.thrown); if (!l) return null;
      const other = arsenal().find((x) => x.name !== l.pitch);
      fixingPitch = l.n; menuOpen = true; render();
      return { n: l.n, called: l.pitch, other: other.name };
    });
    await page.locator('tr.fix .fixrow', { hasText: 'Crossed up? He threw' }).locator('button', { hasText: fx.other }).click(); await page.waitForTimeout(250);
    const after = await page.evaluate((n) => { const l = G().log.find((e) => e.n === n); const gl = v14AppState().game_log; return { thrown: l.thrown, p: l.v14log.pitch, k: l.v14log.kind, inLog: gl.some((e) => e.pitch === l.thrown) }; }, fx.n);
    check(after.thrown === fx.other && after.p === fx.other && after.inLog, 'the fixed pitch is what the engine reads: ' + JSON.stringify({ called: fx.called, after }));
    await page.evaluate(() => { fixingPitch = null; menuOpen = false; render(); });
  }

  console.log('7d. Undo brings back everything as it was before that pitch: the call, the spot, the taps, off today (round 2)');
  {
    await page.evaluate(() => { G().v14.off[pKey()] = []; G().call = null; recall(); });   // every pitch on (step 4 left Changeup off)
    await page.waitForTimeout(200);
    await spot('down'); await page.waitForTimeout(200);
    await page.getByRole('button', { name: 'Late on the fastball' }).click(); await page.waitForTimeout(200);
    await page.getByRole('button', { name: 'Changeup off today' }).click(); await page.waitForTimeout(200);
    const snap = () => page.evaluate(() => { const c = G().call, st = v14State();
      return { n: G().pitchNo, count: `${G().balls}-${G().strikes}`, spot: st.spot, late: !!G().v14taps.late_fastball, crowds: !!G().v14taps.crowds_plate,
        pa: !!st.pa.pitchAround, off: (st.off[pKey()] || []).slice(), call: c && { pitch: c.pitch, seed: c.v14.seed, words: c.v14.words, spot: c.v14.controls.spot, taps: c.v14.taps },
        select: (document.querySelector('#gs-tray [data-spot][aria-pressed="true"]') || { dataset: { spot: '' } }).dataset.spot }; });
    const before = await snap();
    await page.keyboard.press('b'); await page.waitForTimeout(250);
    // after the pitch: the spot has lapsed; the coach changes the taps and off today, then undoes the pitch
    await page.getByRole('button', { name: 'Late on the fastball' }).click(); await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Crowds the plate' }).click(); await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Changeup off today' }).click(); await page.waitForTimeout(150);
    const mid = await snap();
    await page.evaluate(() => undoLast()); await page.waitForTimeout(250);
    const after = await snap();
    check(before.spot === 'down' && mid.spot === null && mid.n === before.n + 1, 'the spot was set for the pitch and lapsed after it: ' + JSON.stringify({ before: before.spot, mid: mid.spot }));
    check(after.spot === 'down' && after.select === 'down', 'undo restores the spot (and the Spot box shows it): ' + JSON.stringify({ spot: after.spot, select: after.select }));
    check(after.late === true && after.crowds === false, 'undo restores the taps as they were: ' + JSON.stringify({ late: after.late, crowds: after.crowds }));
    check(JSON.stringify(after.off) === JSON.stringify(before.off) && after.off.includes('Changeup'), 'undo restores off today as it was: ' + JSON.stringify(after.off));
    check(after.n === before.n && after.count === before.count && JSON.stringify(after.call) === JSON.stringify(before.call), 'the call on screen is the one from before the pitch, same seed: ' + JSON.stringify({ before: before.call, after: after.call }));
    await page.evaluate(() => { const st = v14State(); st.spot = null; st.off[pKey()] = []; G().v14taps.late_fastball = false; G().v14taps.crowds_plate = false; G().call = null; recall(); });
    await page.waitForTimeout(200);
    // undo of a pitch that ended the at-bat, and of a pitching change: the hitter coming back keeps his taps and pitch around
    // review 12: a shake-off at 2-0, a refused chase spot, an off-today change, then undo: a call comes back, never stuck
    const stuck = await page.evaluate(() => {
      G().balls = 2; G().strikes = 0; G().call = null; makeCall(); shakeOff();
      const st = v14State(); st.spot = 'chase_up'; G().call = null; engineDown = null; makeCall();
      st.off[pKey()] = [arsenal()[1].name]; G().call = null; engineDown = null; makeCall();
      const errBefore = !!G().v14err; undoLast(); render();
      return { errBefore, call: G().call && G().call.pitch, err: G().v14err && G().v14err.code, working: /Working out the call/.test(document.querySelector('.call-panel.v14').innerText) };
    });
    check(stuck.errBefore && (stuck.call || stuck.err) && !stuck.working, 'undo out of a refused chase spot gives a call (or the error with manual entry), never a stuck screen: ' + JSON.stringify(stuck));
    await page.evaluate(() => { const st = v14State(); st.spot = null; st.off[pKey()] = []; G().balls = 0; G().strikes = 0; G().v14err = null; G().call = null; engineDown = null; recall(); });
    for (const how of ['hbp', 'change']) {
      const r = await page.evaluate((how) => {
        const st = v14State(); st.pa.pitchAround = true; G().v14taps.late_fastball = true; G().call = null; makeCall();
        if (how === 'hbp') record({ result: 'hbp' }); else changePitcher();
        undoLast();
        const s2 = v14State();
        return { pa: s2.pa.pitchAround, late: G().v14taps.late_fastball, callPa: G().call ? !!G().call.v14.controls.pitch_around : null };
      }, how);
      await page.waitForTimeout(200);
      const shown = await page.evaluate(() => ({ callPa: G().call ? !!G().call.v14.controls.pitch_around : null }));
      check(r.pa === true && r.late === true && shown.callPa === true, `undo of ${how === 'hbp' ? 'a hit-by-pitch that ended the at-bat' : 'a pitching change'}: his taps and pitch around are back, and the call agrees: ` + JSON.stringify({ r, shown }));
      await page.evaluate(() => { const st = v14State(); st.pa.pitchAround = false; G().v14taps.late_fastball = false; G().call = null; recall(); });
    }
  }

  console.log('8. Pitch around');
  await page.getByRole('button', { name: 'Pitch around him' }).click(); await page.waitForTimeout(200);
  c = await state();
  check(c.v14.controls.pitch_around === true && (await page.getByRole('button', { name: 'Pitch around him' }).getAttribute('aria-pressed')) === 'true', 'pitch around is on and the call knows it');
  check(/Pitching around him/.test(await page.locator('.call-panel.v14').innerText()), 'the call says so');
  await page.getByRole('button', { name: 'Pitch around him' }).click(); await page.waitForTimeout(150);

  console.log('9. A chase spot at 2-0 without pitch around is not sent');
  await page.evaluate(() => { G().balls = 2; G().strikes = 0; G().call = null; save(); recall(); });
  await page.waitForTimeout(150);
  await spot('chase_away'); await page.waitForTimeout(200);
  const err1 = await page.locator('.v14-err').innerText().catch(() => '');
  check(/Chase spots aren't allowed here: pick a zone spot or enter the pitch manually\./.test(err1), 'the plain message: ' + err1.replace(/\n+/g, ' / '));
  check(await page.evaluate(() => G().call === null) && await page.locator('.v14-manual').count() === 1, 'no call, and manual entry is open');
  await spot('down'); await page.waitForTimeout(200);
  check(await page.evaluate(() => !!G().call && G().call.v14.spot === 'down') && await page.locator('.v14-err').count() === 0, 'a zone spot gives a call again');

  console.log('10. An engine error: a clear message and manual entry, never a crash');
  await coach(false);
  await page.evaluate(() => { const A = v14(); A.__call = A.call; A.call = () => { throw new Error('test: engine down'); }; G().call = null; G().v14.spot = null; engineDown = null; recall(); });
  await page.waitForTimeout(200);
  check(/No call for this pitch/.test(await page.locator('.v14-err').innerText().catch(() => '')), 'it says there is no call for this pitch');
  check(await page.locator('.v14-manual .seg button').count() === 3, 'manual entry lists his pitches');
  await page.locator('.v14-manual .seg button', { hasText: 'Changeup' }).click();
  await page.locator('.v14-manual select').selectOption('down_away');
  await page.getByRole('button', { name: 'Use this pitch' }).click(); await page.waitForTimeout(200);
  c = await state();
  check(c && c.coach && c.pitch === 'Changeup' && c.v14.source === 'manual' && c.quad === 'down-away', 'his pitch is the call: Changeup, down and away');
  await page.keyboard.press('c'); await page.waitForTimeout(250);
  ev = await lastEvent();
  check(ev && ev.source === 'manual' && ev.seed === null && ev.aim && ev.aim.spot === 'down_away' && JSON.stringify(ev).includes('Changeup'), 'logged as a manual pitch with his aim and no seed: ' + JSON.stringify(ev && { s: ev.source, seed: ev.seed, aim: ev.aim, keys: Object.keys(ev).join(',') }));
  await page.evaluate(() => { const A = v14(); A.call = A.__call; G().call = null; engineDown = null; recall(); });
  await page.waitForTimeout(200);
  check(await page.evaluate(() => !!G().call && G().call.v14.source === 'engine' && !pickMode) && await page.locator('.v14-manual').count() === 0, 'the engine is back on the next pitch, and manual entry closes');

  console.log('11. The coach enters his own pitch when the engine is fine');
  await page.getByRole('button', { name: 'My own pitch' }).click();
  await page.locator('.v14-manual .seg button', { hasText: 'Fastball' }).click();
  await page.locator('.v14-manual select').selectOption('chase_up');
  await page.getByRole('button', { name: 'Use this pitch' }).click(); await page.waitForTimeout(150);
  c = await state();
  check(c.coach && c.v14.source === 'manual' && c.v14.intent === 'chase_up' && c.quad === 'chase', 'his pitch: Fastball, chase above the zone');
  await page.getByRole('button', { name: "Go back to the engine's call" }).click(); await page.waitForTimeout(150);
  check((await state()).v14.source === 'engine', 'and back to the engine');

  console.log('11b. "Go back to the engine\'s call" shows the same call (same seed) until a pitch is logged (round 2)');
  {
    const eng = () => page.evaluate(() => { const c = G().call; return c && c.v14 && { source: c.v14.source, pitch: c.pitch, words: c.v14.words, seed: c.v14.seed }; });
    const first = await eng();
    const backs = [];
    for (let k = 0; k < 2; k++) {
      await page.getByRole('button', { name: 'My own pitch' }).click();
      await page.locator('.v14-manual .seg button').first().click();
      await page.getByRole('button', { name: 'Use this pitch' }).click(); await page.waitForTimeout(150);
      await page.getByRole('button', { name: "Go back to the engine's call" }).click(); await page.waitForTimeout(200);
      backs.push(await eng());
    }
    check(first.source === 'engine' && backs.every((b) => JSON.stringify(b) === JSON.stringify(first)), 'back to the engine twice in a row: the same call both times: ' + JSON.stringify({ first, backs }));
    await page.keyboard.press('b'); await page.waitForTimeout(250);
    const next = await eng();
    check(next && next.source === 'engine' && next.seed !== first.seed, 'after a pitch is logged the next call is a new draw (it can differ): ' + JSON.stringify({ first, next }));
    // the same pitch but a control changed: also a new draw
    const s1 = (await eng()).seed;
    await coach();
    await page.getByRole('button', { name: 'Crowds the plate' }).click(); await page.waitForTimeout(200);
    const s2 = (await eng()).seed;
    await page.getByRole('button', { name: 'Crowds the plate' }).click(); await page.waitForTimeout(200);
    check(s2 !== s1, 'a control changed: a new draw: ' + JSON.stringify({ s1, s2 }));
    await coach(false);
  }

  console.log('12. Accept sends the V1.4 call to the watch (the stand-in Bluetooth from watch_e2e.js)');
  {
    // FAKE_BT is lifted from watch_e2e.js so both tests drive the same stand-in watch
    const src = fs.readFileSync(path.join(__dirname, 'watch_e2e.js'), 'utf8');
    const WATCH_APP = fs.readFileSync(path.join(__dirname, '../watch/bangle/pitchiq.app.js'), 'utf8');
    const a = src.indexOf('const FAKE_BT = `'), b = src.indexOf('})();`;', a);
    const PCW = require('./watch.js');
    const FAKE_BT = new Function('WATCH_APP', 'PCW', 'fs', 'path', '__dirname', 'return ' + src.slice(a + 'const FAKE_BT = '.length, b + '})();`'.length) + ';')(WATCH_APP, PCW, fs, path, __dirname);
    const ctx = page.context();
    const wp = await ctx.newPage(); await wp.addInitScript(FAKE_BT);
    wp.on('pageerror', (e) => errs.push('watch page: ' + String(e)));
    await wp.goto(`http://127.0.0.1:${server.address().port}/?watch=1`);
    await wp.waitForFunction(() => typeof DB !== 'undefined' && DB.ready, null, { timeout: 15000 }); await wp.waitForTimeout(300);
    await wp.getByRole('button', { name: /^Menu/ }).click(); await wp.waitForTimeout(200);
    await wp.getByRole('button', { name: 'Setup' }).first().click(); await wp.waitForTimeout(200);
    await wp.getByRole('button', { name: 'Connect a watch' }).click(); await wp.waitForTimeout(500);
    await wp.evaluate(() => { S.game = newGame(); S.view = 'live'; save(); render(); }); await wp.waitForTimeout(300);
    const scr = await wp.evaluate(() => { const c = G().call, k = c && kindOf(c.pitch); return c ? { v14: !!c.v14, sign: signFor(k, c.pitch), quad: c.quad, kind: k, pitch: c.pitch } : null; });
    const view0 = await wp.evaluate(() => window.__watches[0] && window.__watches[0].view);
    check(scr && scr.v14 && view0 && !view0.sign, 'a V1.4 call is on screen and nothing is on the watch before Accept');
    await wp.getByRole('button', { name: 'Send to watch' }).click(); await wp.waitForTimeout(300);
    const view1 = await wp.evaluate(() => window.__watches[0].view);
    check(view1.sign === scr.sign && (view1.words || []).join(' ') === PCW.WORDS[PCW.locCode(scr.quad, scr.kind)].join(' '),
      `after Accept the watch shows the call: ${view1.sign} / ${(view1.words || []).join(' ') || '(sign alone)'} for ${scr.pitch}, ${scr.quad}`);
    await wp.close();
  }

  console.log('13. The Game screen at phone width still fits');
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(250);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= 390), 'no sideways scroll at 390 px');
  const small = await page.evaluate(() => [...document.querySelectorAll('.call-panel.v14 button, .call-panel.v14 select')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.textContent.trim()));
  check(small.length === 0, 'every control on the call is at least 44 px tall: ' + small.join(', '));

  check(errs.length === 0, 'no page errors: ' + errs.join(' | '));
  await browser.close(); server.close();
  console.log(fails ? `${fails} OF ${n} V1.4 LIVE CHECKS FAILED` : `ALL ${n} V1.4 LIVE CHECKS PASSED`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
