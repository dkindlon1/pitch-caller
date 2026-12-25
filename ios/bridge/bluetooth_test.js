/*
 * The iPad app's Bluetooth script (ios/bridge/bluetooth.js) in Node: the real app/watch.js, unchanged, talks through it to
 * a fake native side, and that to the whole real watch app (watch/bangle/pitchiq.app.js) on stand-in firmware. Fake clock.
 * What it can't show: anything about the iPad itself (CoreBluetooth, the pairing box, WKWebView). The fake native side is
 * written from the contract at the top of bluetooth.js, not from a real iPad. Run: node ios/bridge/bluetooth_test.js
 */
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = (p) => fs.readFileSync(path.join(__dirname, "../..", p), "utf8");
const SRC = { bridge: read("ios/bridge/bluetooth.js"), sec: read("app/watch_sec.js"), watch: read("app/watch.js"), app: read("watch/bangle/pitchiq.app.js") };
const ORIGIN = "https://pitchiq.test";
let fails = 0, count = 0;
const check = (ok, msg) => { count++; console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) fails++; };
process.on("unhandledRejection", (e) => { check(false, "a promise nobody handled failed: " + ((e && e.message) || e)); });

// ---------------------------------------------------------------- fake clock
function clock() {
  let now = 1000, id = 0; const ts = new Map();
  const add = (f, ms, every) => { const i = ++id; ts.set(i, { at: now + Math.max(0, ms || 0), f, every }); return i; };
  const T = { now: () => now, setTimeout: (f, ms) => add(f, ms, 0), clearTimeout: (i) => { ts.delete(i); }, setInterval: (f, ms) => add(f, ms, ms), clearInterval: (i) => { ts.delete(i); } };
  const flush = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)); };
  async function advance(ms) {
    const end = now + ms;
    await flush();
    for (;;) {
      const due = [...ts.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      if (!due) break;
      const [i, t] = due;
      now = Math.max(now, t.at);
      if (t.every) t.at += t.every; else ts.delete(i);
      t.f(); await flush();
    }
    now = end;
  }
  return { T, advance };
}

// ---------------------------------------------------------------- a Bangle.js running the real watch app
function bangle(T, name, o = {}) {
  const w = { name, id: "UUID-" + name, inRange: true, hasApp: o.hasApp !== false, bonded: false, encrypted: false, central: null, buzzes: [], writes: [], screen: [] };
  let on, svc, passkey;
  function boot() {   // also a restart: a fresh copy of the app, nothing remembered but the bond
    on = {}; svc = {}; const timers = new Set();
    w.stop = () => timers.forEach((i) => T.clearInterval(i));
    const g = new Proxy({}, { get: (_, k) => (k === "getWidth" || k === "getHeight" ? () => 176 : k === "stringWidth" ? (s) => s.length * 8
      : k === "clearRect" ? () => { w.screen = []; return g; } : k === "drawString" ? (s) => { w.screen.push(String(s)); return g; } : () => g) });
    const ctx = { g, Date: { now: T.now }, setTimeout: T.setTimeout, clearInterval: T.clearInterval, setInterval: (f, ms) => { const i = T.setInterval(f, ms); timers.add(i); return i; },
      require: (m) => { if (m === "Storage") return { readJSON: () => (o.pairing ? { pairing: o.pairing } : undefined) }; throw new Error("no " + m); },
      E: { toString: (d) => String.fromCharCode(...new Uint8Array(d)), getBattery: () => 80 },
      Bangle: { buzz: (ms) => { w.buzzes.push(ms); return Promise.resolve(); }, setLCDPower() {}, setUI() {}, setOptions() {} },
      NRF: { setSecurity: (s) => { passkey = s.passkey; }, setWhitelist() {}, setConnectionInterval() {}, on: (e, f) => { on[e] = f; }, setServices: (s) => { svc = s; },
        getSecurityStatus: () => ({ connected: !!w.central, encrypted: w.encrypted, mitm_protected: w.encrypted && w.bonded, bonded: w.bonded }),
        updateServices: (s) => { for (const a in s) for (const c in s[a]) if (w.central) w.central.notified(a, c, s[a][c].value); } } };
    ctx.global = ctx; vm.createContext(ctx); vm.runInContext(SRC.app, ctx);
  }
  boot();
  w.service = (s) => (w.hasApp && svc[s]) || null;
  w.secured = (s, c) => !!svc[s][c].security && !w.encrypted;
  w.pair = (code) => { if (code !== passkey) return false; w.bonded = w.encrypted = true; return true; };
  w.connect = (central) => { w.central = central; w.encrypted = w.bonded; on.connect(); };
  w.disconnect = () => { if (!w.central) return; w.central = null; w.encrypted = false; on.disconnect(); };
  w.receive = (s, c, bytes) => { w.writes.push(String.fromCharCode(...bytes)); svc[s][c].onWrite({ data: bytes }); };
  w.leave = () => { w.inRange = false; const c = w.central; w.disconnect(); if (c) c.lost(); };
  w.comeBack = () => { w.inRange = true; };
  w.restart = () => { const c = w.central; w.disconnect(); w.stop(); boot(); if (c) c.lost(); };
  w.code = () => (w.screen.find((s) => /^Pair \d{6}$/.test(s)) || "").slice(5);
  w.shows = () => w.screen.join(" / ");
  return w;
}

// ---------------------------------------------------------------- the native side, from the contract
function nativeSide(T, watches) {
  const N = { log: [], links: new Map(), kept: new Set(), picker: () => null, box: null, emit: () => {}, refuse: null, notPlain: 0, busy: 0, overlaps: 0 };
  const err = (s) => { throw new Error(s); };
  const later = (ms) => new Promise((r) => T.setTimeout(r, ms));
  const find = (id) => watches.find((w) => w.id === id);
  const link = (m) => { const l = N.links.get(m.id); return l && l.conn === m.conn && l.up ? l : err("Disconnected: not the current connection"); };
  function end(l, say) {
    if (N.links.get(l.w.id) !== l) return;
    N.links.delete(l.w.id); l.up = false;
    if (l.box) { N.box = null; l.box(new Error("Disconnected: the watch dropped")); }
    if (say) N.emit({ type: "disconnected", id: l.w.id, conn: l.conn });
  }
  const ops = {
    reset() { for (const l of [...N.links.values()]) { end(l, false); l.w.disconnect(); } },
    async request(m) {
      const seen = watches.filter((w) => w.inRange && m.filters.some((f) => (!f.name || f.name === w.name) && (!f.namePrefix || w.name.startsWith(f.namePrefix)) && !f.services));
      await later(50);
      const w = N.picker(seen); if (!w) err("NotFoundError: User cancelled the picker.");
      N.kept.add(w.id); return { id: w.id, name: w.name };
    },
    devices: () => [...N.kept].map((id) => ({ id, name: find(id).name })),
    async connect(m) {   // like CoreBluetooth: waits for the watch for ever
      const w = find(m.id), l = { w, conn: m.conn, up: false, subs: new Set() };
      if (!N.kept.has(m.id)) err("SecurityError: not picked");
      N.links.set(m.id, l);
      do { await later(30); if (N.links.get(m.id) !== l) err("Disconnected: cancelled"); } while (!w.inRange);
      l.up = true;
      w.connect({ lost: () => end(l, true), notified: (s, c, text) => { if (l.subs.has(c)) T.setTimeout(() => { if (l.up) N.emit({ type: "value", id: w.id, conn: l.conn, service: s.toUpperCase(), characteristic: c.toUpperCase(), value: Buffer.from(text, "latin1").toString("base64") }); }, 15); } });
    },
    disconnect(m) { const l = N.links.get(m.id); if (l && l.conn === m.conn) { end(l, true); l.w.disconnect(); } },
    forget(m) { N.kept.delete(m.id); },
    async service(m) { const l = link(m); await later(10); link(m); if (!l.w.service(m.service)) err("NotFoundError: no such service"); },
    async characteristic(m) { const l = link(m); await later(10); link(m); if (!l.w.service(m.service)[m.characteristic]) err("NotFoundError: no such characteristic"); },
    async write(m) {
      const l = link(m); await later(20); link(m);
      if (N.refuse) err(N.refuse);
      if (l.w.secured(m.service, m.characteristic)) {   // the code box; the write waits for it
        const e = await new Promise((r) => { l.box = r; N.box = { enter: (code) => { N.box = l.box = null; r(l.w.pair(code) ? null : new Error("NetworkError: Authentication is insufficient.")); }, cancel: () => { N.box = l.box = null; r(new Error("NetworkError: Authentication is insufficient.")); } }; });
        if (e) throw e;
      }
      l.w.receive(m.service, m.characteristic, new Uint8Array(Buffer.from(m.value, "base64")));
    },
    async notify(m) { const l = link(m); await later(20); link(m); if (m.on) l.subs.add(m.characteristic); else l.subs.delete(m.characteristic); },
  };
  N.post = async (m) => {
    if (Object.prototype.toString.call(m) !== "[object Object]" || JSON.stringify(m, (k, v) => (v === undefined ? "UNDEFINED" : v)).includes("UNDEFINED")) N.notPlain++;
    m = JSON.parse(JSON.stringify(m)); N.log.push(m);
    const turn = m.op === "write" || m.op === "notify";
    if (turn && N.busy++) N.overlaps++;
    try { const r = await ops[m.op](m); return r === undefined ? null : JSON.parse(JSON.stringify(r)); } finally { if (turn) N.busy--; }
  };
  return N;
}

// ---------------------------------------------------------------- one page load: the script, then the real watch.js
function page(T, N, storage, o = {}) {
  // a page that's been left stops: its timers don't fire and it can't post
  let left = false; const live = (f) => () => { if (!left) f(); };
  const listeners = {}, ctx = { console, TextEncoder, TextDecoder, EventTarget, Event, DOMException, atob, btoa, crypto: globalThis.crypto,
    setTimeout: (f, ms) => T.setTimeout(live(f), ms), clearTimeout: T.clearTimeout, setInterval: (f, ms) => T.setInterval(live(f), ms), clearInterval: T.clearInterval,
    navigator: {}, location: { origin: o.at || ORIGIN }, addEventListener: (e, f) => { listeners[e] = f; },
    localStorage: { getItem: (k) => (k in storage ? storage[k] : null), setItem: (k, v) => { storage[k] = String(v); } } };
  ctx.window = ctx.self = ctx; ctx.top = o.frame ? {} : ctx;
  if (!o.noHandler) ctx.webkit = { messageHandlers: { pitchiqBluetooth: { postMessage: (m) => (left ? new Promise(() => {}) : N.post(m)) } } };
  vm.createContext(ctx);
  vm.runInContext("Date.now = __now", Object.assign(ctx, { __now: T.now }));
  vm.runInContext(o.raw ? SRC.bridge : SRC.bridge.replaceAll("__PITCHIQ_ORIGIN__", ORIGIN), ctx);
  // the way Swift does it: text run in the page
  const emit = (ev) => vm.runInContext(`__pitchiqBluetooth.event(${JSON.stringify(ev)})`, ctx);
  if (ctx.__pitchiqBluetooth) N.emit = emit;
  vm.runInContext(SRC.sec, ctx); vm.runInContext(SRC.watch, ctx);
  const P = { ctx, emit, bt: ctx.navigator.bluetooth, supported: ctx.PCWatch.supported(), leave: () => { listeners.pagehide(); left = true; } };
  P.L = vm.runInContext("PCWatch.create({ bluetooth: navigator.bluetooth })", ctx);
  return P;
}
function world(list, storage = {}) {
  const { T, advance } = clock(), ws = list.map(([n, o]) => bangle(T, n, o)), N = nativeSide(T, ws);
  N.picker = (seen) => seen[0];
  return { T, advance, ws, N, storage, open: (o) => page(T, N, storage, o) };
}
const NONE = { pairing: "none" };
const settle = async (W, p, ms = 400) => { let r = { waiting: true }; p.then((v) => { r = { v }; }, (e) => { r = { e }; }); await W.advance(ms); return r; };
const call = (id, pitchNo, sign, more) => Object.assign({ gid: "g", id, pitchNo, sign, quad: "down-away", kind: "SL", type: "Slider" }, more);

(async () => {
  console.log("1. Where the script switches itself on");
  {
    const W = world([]);
    check(W.open().supported && W.N.log[0].op === "reset", "on our address watch.js finds Bluetooth, and the native side is told a new page started");
    check(!W.open({ at: "https://evil.example" }).supported, "another address gets nothing");
    check(!W.open({ frame: true }).supported, "a frame gets nothing");
    check(!W.open({ raw: true }).supported, "the address not filled in: nothing");
    check(!W.open({ noHandler: true }).supported, "no native side (a normal browser): nothing");
  }

  console.log("2. Connect, calls, shake-off, pitch logged (watch on open pairing)");
  {
    const W = world([["JBL speaker", NONE], ["Bangle.js a1", NONE]]), { L } = W.open(), w = W.ws[1];
    let seen; W.N.picker = (s) => { seen = s.map((x) => x.name); return s[0]; };
    const r = await settle(W, L.connect());
    check(r.v && L.summary().devices[0].state === "ok", "connected through the picker");
    check(seen.join() === "Bangle.js a1", "the picker lists only names starting with Bangle");
    L.accept(call(1, 0, 3)); await W.advance(300);
    check(/^3 \/ .*LOW AND \/ OUTSIDE$/.test(w.shows()) && w.buzzes.join() === "450", `the real watch app draws the call, one long buzz: ${w.shows()}`);
    check(w.writes[0] === "P" && /^C1,3,LO,0/.test(w.writes[1]), `the bytes watch.js wrote arrive as written: ${w.writes.slice(0, 2).join(" ")}`);
    const d = L.summary().devices[0];
    check(d.delivered && d.battery === 80 && d.paired === false && d.keyed, "receipt, battery and pairing state come back from the watch");
    L.sync(call(2, 0, 1), { gid: "g", pitchNo: 0 }); await W.advance(200);
    check(w.shows() === "", "shake-off: the call is off the watch");
    L.accept(call(2, 0, 1)); await W.advance(500);
    check(/^1 \//.test(w.shows()) && w.buzzes.join() === "450,120,120", "the new call: two short buzzes");
    L.sync(null, { gid: "g", pitchNo: 1 }); await W.advance(200);
    check(w.shows() === "" && w.writes.some((t) => /^X\d+,1$/.test(t)), "pitch logged: cleared, marked as thrown");
    for (let i = 3; i < 23; i++) { L.accept(call(i, i, 1 + (i % 6))); await W.advance(40); }
    await W.advance(500);
    check(/^5 \//.test(w.shows()) && L.summary().devices[0].delivered && W.N.overlaps === 0, `20 quick calls: the watch ends on the last one; overlapping writes ${W.N.overlaps}`);
    L.setReceipt(false); await W.advance(700); L.setReceipt(true); await W.advance(300);
    check(W.N.log.filter((m) => m.op === "notify").map((m) => m.on).join() === "true,false,true" && L.summary().devices[0].delivered, "receipts off and on again: unsubscribed, subscribed, still confirmed");
    L.endGame(); await W.advance(300);
    check(/no key/.test(w.shows()), "end of game reaches the watch");
    check(W.N.notPlain === 0, "every message to the native side is plain data");
  }

  console.log("3. Full encryption (binary messages)");
  {
    const W = world([["Bangle.js a1", NONE]], { "pitchiq.watch": JSON.stringify({ mode: "full" }) }), { L } = W.open(), w = W.ws[0];
    await settle(W, L.connect());
    L.accept(call(1, 0, 4)); await W.advance(300);
    check(/^4 \//.test(w.shows()) && w.writes[0].length === 18 && w.writes[1].length === 16 && L.summary().devices[0].delivered, "the 18-byte key and 16-byte sealed call arrive whole: the watch opens and shows it");
  }

  console.log("4. Passkey pairing, as we expect the iPad to do it (unproven)");
  {
    const W = world([["Bangle.js a1", {}]]), { L } = W.open(), w = W.ws[0];
    await settle(W, L.connect());
    L.accept(call(1, 0, 2)); await W.advance(20000);
    check(!!W.N.box && /^\d{6}$/.test(w.code()) && w.writes.length === 0, `the first write waits while the code box is up (20 s); the watch shows ${w.code()}`);
    check(!L.summary().devices[0].delivered && L.line().text === "Sending…", `the coach isn't told it arrived: "${L.line().text}"`);
    W.N.box.enter(w.code()); await W.advance(1500);
    const d = L.summary().devices[0];
    check(/^2 \//.test(w.shows()) && d.delivered && d.paired === true, `right code: the call goes through, the watch says it's paired ("${L.line().text}")`);
    w.leave(); w.comeBack(); await W.advance(3000);
    check(!W.N.box && /^2 \//.test(w.shows()) && L.summary().devices[0].paired === true, "a reconnect doesn't ask for the code again");

    const V = world([["Bangle.js a1", {}]]), Q = V.open();
    await settle(V, Q.L.connect());
    Q.L.accept(call(1, 0, 2)); await V.advance(300);
    for (let i = 0; i < 5 && V.N.box; i++) { V.N.box.enter("000000"); await V.advance(400); }
    check(V.ws[0].writes.length === 0 && !Q.L.summary().devices[0].delivered, "wrong code: nothing reaches the watch and the coach isn't told it did");
  }

  console.log("5. Out of range, back, watch restarted");
  {
    const W = world([["Bangle.js a1", NONE]]), { L } = W.open(), w = W.ws[0];
    await settle(W, L.connect());
    L.accept(call(1, 0, 6)); await W.advance(300);
    w.leave(); await W.advance(100);
    check(/^NO LINK/.test(w.shows()) && /No link/.test(L.line().text), `both sides say so: "${L.line().text}"`);
    await W.advance(60000);
    const tries = W.N.log.filter((m) => m.op === "connect"), stops = W.N.log.filter((m) => m.op === "disconnect");
    check(tries.length >= 3 && stops.length >= 2 && new Set(tries.map((m) => m.conn)).size === tries.length, `gone a minute: ${tries.length - 1} tries, each given up after 15 s and cancelled (iPad connects never give up by themselves)`);
    w.comeBack(); await W.advance(12000);
    check(/^6 \//.test(w.shows()) && L.summary().devices[0].delivered, "back in range: reconnected with no tap, the call is up again");
    w.restart(); await W.advance(3000);
    check(/^6 \//.test(w.shows()) && L.summary().devices[0].delivered, "watch restarted: reconnected, the call is up again");
  }

  console.log("6. The page reloads");
  {
    const W = world([["Bangle.js a1", NONE], ["Bangle.js b2", NONE]]), P = W.open(), [a, b] = W.ws;
    await settle(W, P.L.connect()); W.N.picker = (s) => s[1]; await settle(W, P.L.connect());
    P.L.accept(call(1, 0, 3)); await W.advance(300);
    check(/^3/.test(a.shows()) && /^3/.test(b.shows()), "two watches show the call");
    const old = a.central && W.N.links.get(a.id).conn;
    P.leave(); await W.advance(50);
    check(!a.central && !b.central, "leaving the page drops both links");
    a.leave(); W.N.picker = () => { throw new Error("the picker opened"); };
    const Q = W.open(), r = await settle(W, Q.L.restore(), 17000);
    check(r.v === 1 && Q.L.summary().devices[0].state !== "ok" && Q.L.summary().devices[1].state === "ok", "the new page finds both without the picker; one that's away doesn't block the other");
    a.comeBack(); await W.advance(17000);
    check(Q.L.summary().devices.every((d) => d.state === "ok"), "the other joins when it's back");
    Q.L.accept(call(2, 1, 5)); await W.advance(300);
    Q.emit({ type: "disconnected", id: a.id, conn: old });
    check(Q.L.summary().devices.every((d) => d.state === "ok" && d.delivered), "a late event from the old page's connection is ignored");
  }

  console.log("7. Forgetting a watch, watch app not open, picker cancelled");
  {
    const W = world([["Bangle.js a1", NONE]]), P = W.open();
    await settle(W, P.L.connect());
    const dev = P.L._devs[0].device;
    P.L.forget("Bangle.js a1"); await W.advance(5000);
    check(!W.ws[0].central && (await P.bt.getDevices()).length === 0 && P.L.summary().devices.length === 0, "forgotten: disconnected, off the iPad's list, no reconnect");
    const r = await settle(W, dev.gatt.connect());
    check(r.e && r.e.name === "SecurityError", "the old device object can't connect again");
    const again = await settle(W, P.L.connect());
    check(again.v && P.L.summary().devices[0].state === "ok", "picking it again works");

    const V = world([["Bangle.js a1", Object.assign({ hasApp: false }, NONE)]]), Q = V.open();
    const n = await settle(V, Q.L.connect(), 5000);
    check(n.e && /Open the PitchIQ app on the watch/.test(n.e.message) && Q.L.summary().devices[0].state === "noapp" && !V.ws[0].central, `watch app closed: "${n.e && n.e.message}", and it doesn't keep retrying`);
    V.N.picker = () => null;
    const c = await settle(V, Q.bt.requestDevice({ filters: [{ namePrefix: "Bangle" }] }));
    check(c.e instanceof DOMException && c.e.name === "NotFoundError", "picker cancelled: NotFoundError, as in Chrome");
  }

  console.log("8. The rules watch.js counts on");
  {
    const W = world([["Bangle.js a1", NONE]]), P = W.open(), w = W.ws[0], { SVC, RX, TX } = P.ctx.PCWatch;
    const dev = (await settle(W, P.bt.requestDevice({ filters: [{ namePrefix: "Bangle" }], optionalServices: [SVC] }))).v;
    let drops = 0; dev.addEventListener("gattserverdisconnected", (e) => { if (e.target === dev) drops++; });
    const c1 = dev.gatt.connect(), c2 = dev.gatt.connect();
    const srv = (await settle(W, c1)).v;
    check(srv === dev.gatt && (await c2) === srv && W.N.log.filter((m) => m.op === "connect").length === 1, "connecting twice at once is one connection");
    const get = async () => { const s = (await settle(W, dev.gatt.getPrimaryService(SVC))).v; return [(await settle(W, s.getCharacteristic(RX))).v, (await settle(W, s.getCharacteristic(TX))).v]; };
    const [rx] = await get();
    const buf = new Uint8Array([9, 72, 9]), view = buf.subarray(1, 2), wr = rx.writeValue(view); buf[1] = 0;
    await settle(W, wr);
    check(w.writes.join() === "H", "a write takes its bytes at the call, and only the view's part of the buffer");
    await settle(W, Promise.all([1, 2, 3].map((i) => rx.writeValue(new Uint8Array([72, 48 + i])))));
    check(w.writes.slice(1).join() === "H1,H2,H3" && W.N.overlaps === 0, "three writes at once go out one at a time, in order");
    const pend = rx.writeValueWithResponse(new Uint8Array([72])); pend.catch(() => {});
    let atOnce = 0; dev.gatt.disconnect(); atOnce = drops;
    const r = await settle(W, pend);
    check(atOnce === 1 && drops === 1, "disconnect() gives its event during the call, once");
    check(r.e && r.e.name === "NetworkError", "a write under way fails when the link goes; it never hangs");
    await settle(W, dev.gatt.connect());
    const stale = await settle(W, rx.writeValue(new Uint8Array([72])));
    check(stale.e && stale.e.name === "NetworkError", "a characteristic from the old connection can't write on the new one");
    const [rx2] = await get();
    W.N.refuse = "NetworkError: write failed"; const f1 = await settle(W, rx2.writeValue(new Uint8Array([72])));
    check(f1.e && f1.e.message === "write failed" && drops === 1 && dev.gatt.connected, "a refused write is only that: the link stays");
    W.N.refuse = "Disconnected: gone"; const f2 = await settle(W, rx2.writeValue(new Uint8Array([72])));
    check(f2.e && f2.e.name === "NetworkError" && drops === 2 && !dev.gatt.connected, "\"Disconnected\" from the native side counts as a dropped link, so watch.js reconnects");
  }

  console.log(fails ? `\n${fails} of ${count} FAILED` : `\nall ${count} iPad Bluetooth script checks passed (Node only: no iPad, no real watch)`);
  process.exit(fails ? 1 : 0);
})();
