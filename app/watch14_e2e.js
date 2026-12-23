/*
 * Job H5 (V1.4 app hookup, round 2b), in the browser on the shipped page (app/dist/pitch-caller.html): the watch at high
 * school, where the call comes from V1.4. A stand-in navigator.bluetooth whose watch runs the real watch app's core
 * (watch/bangle/pitchiq.app.js PQCore), as in watch_e2e.js (which covers the link itself, in V1.3 test mode).
 *   - nothing reaches the watch until the coach accepts;
 *   - Accept sends the pitch type and the V1.4 call's own spot in words (not V1.3's nearest quad): the engine's call, and
 *     the coach's own calls with a chase away, a spot inside and "strike, anywhere";
 *   - every message on the air is sealed;
 *   - the watch's button shows the last call again once it was pitched (marked LAST once it's off the screen), never a
 *     call the coach took back, nor a pitch he undid;
 *   - a shake-off of the engine's call is a change (two short buzzes) once the new call is accepted.
 * Run after a build: node app/watch14_e2e.js
 */
"use strict";
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const DIST = process.env.DIST || path.join(__dirname, "dist/pitch-caller.html");
const WATCH_APP = fs.readFileSync(path.join(__dirname, "../watch/bangle/pitchiq.app.js"), "utf8");
const PCW = require("./watch.js");
let fails = 0, n = 0;
const check = (ok, msg) => { n++; console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };
const server = http.createServer((req, res) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(fs.readFileSync(DIST)); });

// one stand-in watch running PQCore; writes take 15 ms and overlapping writes are refused, as in Chrome
const FAKE_BT = `
(function () {
  ${WATCH_APP}
  const SVC = ${JSON.stringify(PCW.SVC)}, RX = ${JSON.stringify(PCW.RX)}, TX = ${JSON.stringify(PCW.TX)};
  const enc = new TextEncoder();
  window.__watches = [];
  function makeWatch(name) {
    const w = { name, raw: [], buzzes: [], overlaps: 0, connected: false, notifying: false, view: null };
    let busy = false, listener = null; const disc = [];
    w.core = PQCore({ draw: (v) => { w.view = v; }, buzz: (k) => w.buzzes.push(k), light: () => {}, now: () => Date.now(), secure: () => w.connected,
      notify: (t) => { if (w.connected && w.notifying && listener) setTimeout(() => listener({ target: { value: new DataView(enc.encode(t).buffer) } }), 10); } });
    const op = (fn) => { if (busy) { w.overlaps++; return Promise.reject(new Error("GATT operation already in progress.")); } busy = true;
      return new Promise((res, rej) => setTimeout(() => { busy = false; if (!w.connected) return rej(new Error("disconnected")); fn(); res(); }, 15)); };
    const rx = { writeValueWithResponse: (b) => op(() => { const bytes = new Uint8Array(b.buffer ? b.buffer.slice(b.byteOffset || 0, (b.byteOffset || 0) + b.byteLength) : b);
      const t = String.fromCharCode.apply(null, bytes); w.raw.push(t); w.core.onWrite(t); if (!w.told) { w.told = true; if (w.notifying && listener) setTimeout(() => listener({ target: { value: new DataView(enc.encode("B80,1").buffer) } }), 10); } }) };
    const tx = { addEventListener: (e, f) => { listener = f; }, startNotifications: () => op(() => { w.notifying = true; }), stopNotifications: () => op(() => { w.notifying = false; }) };
    const svc = { getCharacteristic: async (u) => (u === RX ? rx : tx) };
    w.device = { id: "id-" + name, name, addEventListener: (e, f) => { if (e === "gattserverdisconnected") disc.push(f); },
      gatt: { connect: () => new Promise((r) => setTimeout(() => { w.connected = true; w.core.onConnect(); r({ getPrimaryService: async (u) => { if (u !== SVC) throw new Error("no"); return svc; } }); }, 20)),
        disconnect: () => { w.connected = false; w.core.onDisconnect(); disc.forEach((f) => f()); } } };
    setInterval(() => w.core.tick(), 1000);   // as the watch app does
    return w;
  }
  Object.defineProperty(navigator, "bluetooth", { configurable: true, value: { requestDevice: async (o) => {
    if (!o.optionalServices.includes(SVC)) throw new Error("service not requested");
    const w = makeWatch("Bangle.js h5"); window.__watches.push(w); return w.device; } } });
})();`;

(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch(); const errs = [];
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 900 } });
  await ctx.addInitScript(FAKE_BT);
  // full encryption, asked for as a coach would in Setup: pairing-only is the default since main's Nov 30 commit (merged
  // Dec 12), and this test checks what goes over the air sealed; pairing-only's plain form is in app/watch_test.js 11
  await ctx.addInitScript(() => { try { if (!localStorage.getItem("pitchiq.watch")) localStorage.setItem("pitchiq.watch", JSON.stringify({ mode: "full" })); } catch (e) {} });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errs.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/?watch=1`);
  await page.waitForFunction(() => typeof DB !== "undefined" && DB.ready, null, { timeout: 15000 });
  await page.waitForTimeout(300);
  const watch = () => page.evaluate(() => { const w = window.__watches[0]; return w ? { view: w.view, buzzes: w.buzzes.slice(), overlaps: w.overlaps, raw: w.raw.slice() } : null; });
  // the call on screen, and what the watch should show for it
  const screen = () => page.evaluate(() => {
    const c = G().call; if (!c) return null;
    const k = kindOf(c.pitch), def = pitcherDef().pitches.find((p) => p.name === c.pitch);
    return { pitch: c.pitch, sign: signFor(k, c.pitch), type: (def && def.type) || null, v14: c.v14 && { source: c.v14.source, intent: c.v14.intent, spot: c.v14.spot }, quad: c.quad };
  });
  const up = (t) => (t ? t.toUpperCase() : null);   // what the watch shows for a type (none: no type line)
  const words = (s) => PCW.WORDS[PCW.locCode14(s.v14.intent, s.v14.spot)].join(" ");
  // GS1: Accept is labelled Send to watch on the game screen
  const accept = async () => { await page.getByRole("button", { name: "Send to watch" }).click(); await page.waitForTimeout(300); };

  console.log("1. A high school game, a watch connected");
  await page.evaluate(async () => {
    for (const p of S.setup.staff) { PCV14Game.confirmAll(p); savePitcher(p, false); }
    const hx = await dbPut("hitters", { name: "Marcus Ortiz", bats: "R", ratings: { power: 3, contact: 2, eye: "unknown" } }); DB.hitters.set(hx.id, hx);
    S.setup.lineup[0] = { name: "Marcus Ortiz", hand: "R", hitterId: hx.id };
    S.game = newGame(); G().inning = 3; G().outs = 1; G().balls = 1; G().strikes = 1;
    save(); render();
  });
  await page.getByRole("button", { name: /^Menu/ }).click(); await page.waitForTimeout(200);   // GS1: the screens are in the game screen's menu
  await page.getByRole("button", { name: "Setup" }).first().click(); await page.waitForTimeout(200);
  await page.getByRole("button", { name: "Connect a watch" }).click(); await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Game" }).first().click(); await page.waitForTimeout(300);
  let s = await screen(), w = await watch();
  check(s && s.v14 && s.v14.source === "engine", `the call comes from V1.4: ${s && s.pitch}, ${s && s.v14 && s.v14.intent}/${s && s.v14 && (s.v14.spot || "anywhere")}`);
  check(w && w.view && w.view.link && !w.view.sign, "nothing on the watch before the coach accepts");

  console.log("2. Accept sends the pitch type and the spot in words");
  await accept(); w = await watch();
  check(w.view.sign === String(s.sign) && w.view.type === up(s.type) && (w.view.words || []).join(" ") === words(s) && w.buzzes.join() === "new",
    `the engine's call: ${w.view.sign} / ${w.view.type} / ${(w.view.words || []).join(" ") || "(no spot words)"} for ${s.pitch}, ${s.v14.intent}/${s.v14.spot || "anywhere"}`);
  check(w.raw.length >= 2 && w.raw.slice(1).every((t) => t.length === 16) && !w.raw.some((t) => /[A-Z]{4}/.test(t) && /SLIDER|FASTBALL|OUTSIDE|INSIDE|FOUR|CURVE|CHANGE/i.test(t)), "every message after the game key is a 16-byte sealed frame: no pitch or spot readable on the air");

  // the coach's own calls (manual entry): his pitch and aim, each accepted
  const own = async (aim) => {
    await page.evaluate((aim) => { const p = arsenal()[0]; v14Pick = { pitch: p.name, aim }; useManualV14(); }, aim);
    await page.waitForTimeout(200);
    const before = (await watch()).buzzes.length;
    const s2 = await screen(); const w0 = await watch();
    await accept(); const w2 = await watch();
    return { s2, w0, w2, before };
  };
  let o = await own("chase_away");
  check(!o.w0.view.sign, "the coach makes his own call: the watch is cleared until he accepts it");
  check(o.s2.v14.source === "manual" && o.w2.view.sign === String(o.s2.sign) && o.w2.view.type === up(o.s2.type) && o.w2.view.words.join(" ") === "CHASE OUTSIDE",
    `his own call, chase away (V1.3 had no such spot): ${o.w2.view.sign} / ${o.w2.view.type} / ${o.w2.view.words.join(" ")}`);
  check(o.w2.buzzes.length === o.before + 1 && o.w2.buzzes[o.w2.buzzes.length - 1] === "changed", "a new call at the same pitch is a change: two short buzzes");
  o = await own("in");
  check(o.w2.view.words.join(" ") === "INSIDE" && o.w2.view.type === up(o.s2.type), `a spot inside: ${o.w2.view.sign} / ${o.w2.view.type} / INSIDE (V1.3's quad would have said middle)`);
  o = await own("");
  check(o.w2.view.words.length === 0 && o.w2.view.type === up(o.s2.type), `strike, anywhere: ${o.w2.view.sign} / ${o.w2.view.type}, no spot words`);
  await page.evaluate(() => { const p = pitcherDef().pitches.find((d) => d.name === arsenal()[0].name); window.__savedType = p.type; delete p.type; });
  o = await own("up");
  check(o.s2.type === null && o.w2.view.type === null && o.w2.view.words.join(" ") === "HIGH", "a pitch with no type: no type line (no guess), up: HIGH");
  await page.evaluate(() => { pitcherDef().pitches.find((d) => d.name === arsenal()[0].name).type = window.__savedType; });
  o = await own("down_away");
  check(o.w2.view.words.join(" ") === "LOW AND OUTSIDE", "down and away: LOW AND OUTSIDE");
  const last = o.w2.view;

  console.log("3. The watch's button shows the last call again");
  await page.evaluate(() => { window.__watches[0].core.replay(); }); w = await watch();
  check(w.view.sign === last.sign && !w.view.again && w.buzzes[w.buzzes.length - 1] === "again", "with the call on the watch: a press buzzes it again (one short buzz)");
  await page.getByRole("button", { name: "Go back to the engine's call" }).first().click(); await page.waitForTimeout(400); w = await watch();
  check(!w.view.sign, "back to the engine's call: the watch is cleared (—) until the next Accept");
  let nb = w.buzzes.length;
  await page.evaluate(() => { window.__watches[0].core.replay(); }); w = await watch();
  check(!w.view.sign && w.buzzes.length === nb, "the call he took back: a press on the watch shows nothing (only Accept puts a call on the watch)");
  s = await screen(); await accept();
  const thrownCall = (await watch()).view;
  await page.keyboard.press("b"); await page.waitForTimeout(400); w = await watch();   // the pitch: a ball
  check(!w.view.sign && (await page.evaluate(() => G().pitchNo)) >= 1, "the pitch is recorded (a ball): the watch shows —");
  nb = w.buzzes.length;
  await page.evaluate(() => { window.__watches[0].core.replay(); }); w = await watch();
  check(w.view.sign === thrownCall.sign && w.view.again && w.view.type === thrownCall.type && w.view.words.join(" ") === thrownCall.words.join(" ") && w.buzzes.length === nb + 1 && w.buzzes[nb] === "again",
    `after the pitch, a press shows that call again, marked LAST, one short buzz: ${w.view.sign} / ${w.view.type} / ${w.view.words.join(" ") || "(no spot words)"}`);
  await page.waitForTimeout(6500); w = await watch();
  check(!w.view.sign && !w.view.again, "about 5 s later it goes back to —");
  await page.getByRole("button", { name: /^Undo/ }).first().click().catch(async () => { await page.evaluate(() => undoLast()); });
  await page.waitForTimeout(400); w = await watch(); nb = w.buzzes.length;
  await page.evaluate(() => { window.__watches[0].core.replay(); }); w = await watch();
  check(!w.view.sign && w.buzzes.length === nb, "the coach undoes the pitch: a press shows nothing (the pitch didn't happen)");
  s = await screen();
  await accept(); w = await watch();
  check(w.view.sign === String(s.sign) && w.view.type === up(s.type) && !w.view.again, "the next call needs Accept again and shows as usual");
  const nb2 = w.buzzes.length;
  await page.getByRole("button", { name: "He shook it off" }).click(); await page.waitForTimeout(400); w = await watch();
  check(!w.view.sign, "he shakes off the engine's call: the watch is cleared");
  s = await screen(); await accept(); w = await watch();
  check(w.view.sign === String(s.sign) && w.view.type === up(s.type) && (w.view.words || []).join(" ") === words(s) && w.buzzes.length === nb2 + 1 && w.buzzes[nb2] === "changed",
    `the next engine call, accepted: ${w.view.sign} / ${w.view.type} / ${(w.view.words || []).join(" ") || "(no spot words)"}, two short buzzes`);
  check(w.overlaps === 0, "no overlapping writes");
  check(errs.length === 0, "no page errors" + (errs.length ? ": " + errs.join(" | ") : ""));

  await browser.close(); server.close();
  console.log(fails ? `${fails} of ${n} FAILED` : `ALL ${n} V1.4 WATCH CHECKS PASSED`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
