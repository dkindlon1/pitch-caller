/*
 * navigator.bluetooth for the PitchIQ iPad app. iPad web views have no Web Bluetooth, so the app injects this script at
 * page start and answers it with CoreBluetooth. It covers the calls app/watch.js makes, no more, so watch.js runs
 * unchanged. Test: node ios/bridge/bluetooth_test.js (a fake native side; nothing here has run on an iPad yet).
 *
 * ---- What the native side has to do ----
 * Inject this file as a WKUserScript: at document start, main frame only, page content world, after replacing
 * __PITCHIQ_ORIGIN__ with the app's address (scheme and host, no slash at the end). On any other origin, in a frame, or
 * with the address not filled in, the script does nothing. That check is not the guard: the native handler must itself
 * refuse a message whose frame isn't the main frame on that origin.
 *
 * Page -> native: a WKScriptMessageHandlerWithReply named "pitchiqBluetooth". Every message is { op, ... }:
 *   reset                                      a page started or went away: cancel the picker, every connection and pending call
 *   request      { filters, services }         scan, show the picker; reply { id, name }. filters: [{ name?, namePrefix?,
 *                                              services? }], any one may match. The watch doesn't put its service in its
 *                                              advertisement, so scan without a service filter and match the name
 *   devices                                    reply [{ id, name }]: watches picked before and not forgotten (kept on the iPad)
 *   connect      { id, conn }                  reply when connected. May wait as long as it likes: this script gives up after
 *                                              CONNECT_MS and sends disconnect
 *   disconnect   { id, conn }                  also cancels a connect still waiting
 *   forget       { id }                        drop it from the devices list
 *   service      { id, conn, service }         reply when found
 *   characteristic { id, conn, service, characteristic }
 *   write        { id, conn, service, characteristic, value }   value: base64. Always a write WITH response; reply when the
 *                                              watch confirmed it (this may wait on the iPad's pairing box: no time limit)
 *   notify       { id, conn, service, characteristic, on }      reply when the subscription changed
 * conn names one connection. A message whose conn isn't the device's current connection: refuse it with "Disconnected: ...".
 * To refuse anything, reply with an error text "<Name>: <words>". Names: NotFoundError (nothing picked, no such service),
 * SecurityError, NetworkError, NotSupportedError, InvalidStateError, or Disconnected (the connection is gone: the page is
 * told the watch dropped).
 *
 * Native -> page: evaluateJavaScript in the page world, main frame: __pitchiqBluetooth.event(<JSON>)
 *   { type: "value", id, conn, service, characteristic, value }   a notification, base64, in the order they came
 *   { type: "disconnected", id, conn }                            the link dropped (Bluetooth switched off included)
 * conn is the one the connect message gave, so a late event from an older connection or page is ignored here.
 */
(function () {
  "use strict";
  const ORIGIN = "__PITCHIQ_ORIGIN__";
  const CONNECT_MS = 15000;   // CoreBluetooth never gives up on a connect; watch.js retries only after a failure

  if (window.top !== window || location.origin !== ORIGIN || window.__pitchiqBluetooth) return;
  const handler = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.pitchiqBluetooth;
  if (!handler) return;

  const fail = (name, text) => new DOMException(text, name);
  const gone = () => fail("NetworkError", "GATT Server is disconnected.");
  const NAMES = ["NotFoundError", "SecurityError", "NetworkError", "NotSupportedError", "InvalidStateError", "Disconnected"];
  // native's answer, or its "<Name>: <words>" as { name, text }
  function ask(msg) {
    let p;
    try { p = Promise.resolve(handler.postMessage(msg)); } catch (e) { p = Promise.reject(e); }
    return p.catch((e) => {
      const s = String((e && e.message) || e), i = s.indexOf(": "), name = s.slice(0, i);
      throw NAMES.includes(name) ? { name, text: s.slice(i + 2) } : { name: "NetworkError", text: s };
    });
  }
  const tell = (msg) => { ask(msg).catch(() => {}); };
  const asError = (e) => (e && e.name && e.text !== undefined ? fail(e.name === "Disconnected" ? "NetworkError" : e.name, e.text) : e);

  const uuid = (u) => {
    const s = String(u).toLowerCase();
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(s)) throw new TypeError(`"${u}" is not a full 128-bit UUID`);
    return s;
  };
  function toBase64(data) {
    let b;
    if (ArrayBuffer.isView(data)) b = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    else if (Object.prototype.toString.call(data) === "[object ArrayBuffer]") b = new Uint8Array(data);
    else throw new TypeError("The value must be an ArrayBuffer or a view of one");
    if (b.length > 512) throw fail("InvalidModificationError", "Value can't exceed 512 bytes.");
    let s = "";
    for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s);
  }
  function fromBase64(text) {
    const s = atob(text), b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return new DataView(b.buffer);
  }

  const page = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);   // so no two pages share a conn
  let conns = 0;
  const devices = new Map();   // id -> device: one object per watch, as in Chrome

  // One connection: { id, up, waiting, tail, chars, promise }. Everything asked on it fails the moment it's dropped, so
  // nothing is left hanging on an answer that will never come.
  function drop(dev, conn) {
    if (dev._conn !== conn) return;
    dev._conn = null;
    const waiting = [...conn.waiting];
    conn.waiting.clear();
    for (const rej of waiting) rej(gone());
    if (conn.up) { conn.up = false; dev.dispatchEvent(new Event("gattserverdisconnected", { bubbles: true })); }
  }
  // native's answer to a message on this connection, or a failure if the connection goes first
  function on(dev, conn, start) {
    if (!conn || dev._conn !== conn) return Promise.reject(gone());
    return new Promise((res, rej) => {
      conn.waiting.add(rej);
      start().then((v) => { if (conn.waiting.delete(rej)) res(v); }, (e) => {
        if (!conn.waiting.delete(rej)) return;
        rej(asError(e));
        if (e && e.name === "Disconnected") drop(dev, conn);
      });
    });
  }
  // writes and subscriptions go out one at a time, in order
  function inTurn(dev, conn, msg) {
    return on(dev, conn, () => {
      const go = () => (dev._conn === conn ? ask(msg) : Promise.reject(gone()));
      const p = conn.tail.then(go, go);
      conn.tail = p.catch(() => {});
      return p;
    });
  }

  class Characteristic extends EventTarget {
    constructor(service, id) {
      super();
      this.service = service; this.uuid = id; this.value = null;
      Object.defineProperty(this, "_conn", { value: service._conn });
    }
    _msg(op, more) {
      const dev = this.service.device;
      return Object.assign({ op, id: dev.id, conn: this._conn.id, service: this.service.uuid, characteristic: this.uuid }, more);
    }
    async writeValueWithResponse(data) {
      const value = toBase64(data);   // copied now: the caller may reuse its buffer
      await inTurn(this.service.device, this._conn, this._msg("write", { value }));
    }
    writeValue(data) { return this.writeValueWithResponse(data); }
    async startNotifications() { await inTurn(this.service.device, this._conn, this._msg("notify", { on: true })); return this; }
    async stopNotifications() { await inTurn(this.service.device, this._conn, this._msg("notify", { on: false })); return this; }
  }

  class Service {
    constructor(device, conn, id) {
      this.device = device; this.uuid = id;
      Object.defineProperty(this, "_conn", { value: conn });
    }
    async getCharacteristic(u) {
      const id = uuid(u), conn = this._conn, key = this.uuid + "/" + id;
      await on(this.device, conn, () => ask({ op: "characteristic", id: this.device.id, conn: conn.id, service: this.uuid, characteristic: id }));
      if (!conn.chars.has(key)) conn.chars.set(key, new Characteristic(this, id));
      return conn.chars.get(key);
    }
  }

  class Server {
    constructor(device) { this.device = device; }
    get connected() { return !!(this.device._conn && this.device._conn.up); }
    connect() {
      const dev = this.device;
      if (devices.get(dev.id) !== dev) return Promise.reject(fail("SecurityError", "This watch was forgotten. Pick it again."));
      if (dev._conn) return dev._conn.promise;   // connected, or connecting: the same answer
      const conn = { id: `${page}.${++conns}`, up: false, waiting: new Set(), tail: Promise.resolve(), chars: new Map(), promise: null };
      dev._conn = conn;
      const timer = setTimeout(() => {
        if (conn.up || dev._conn !== conn) return;
        tell({ op: "disconnect", id: dev.id, conn: conn.id });
        drop(dev, conn);
      }, CONNECT_MS);
      conn.promise = on(dev, conn, () => ask({ op: "connect", id: dev.id, conn: conn.id }).then(() => { if (dev._conn === conn) conn.up = true; }))
        .then(() => { clearTimeout(timer); return this; }, (e) => { clearTimeout(timer); if (dev._conn === conn) dev._conn = null; throw e; });
      return conn.promise;
    }
    // the event comes during this call, as in Chrome: watch.js relies on it when the watch app isn't open
    disconnect() {
      const dev = this.device, conn = dev._conn;
      if (!conn) return;
      tell({ op: "disconnect", id: dev.id, conn: conn.id });
      drop(dev, conn);
    }
    async getPrimaryService(u) {
      const id = uuid(u), dev = this.device, conn = dev._conn;
      if (!conn || !conn.up) throw gone();
      await on(dev, conn, () => ask({ op: "service", id: dev.id, conn: conn.id, service: id }));
      return new Service(dev, conn, id);
    }
  }

  class Device extends EventTarget {
    constructor(id, name) {
      super();
      this.id = id; this.name = name;
      Object.defineProperty(this, "_conn", { value: null, writable: true });
      this.gatt = new Server(this);
    }
    async forget() {
      this.gatt.disconnect();
      if (devices.get(this.id) === this) devices.delete(this.id);
      try { await ask({ op: "forget", id: this.id }); } catch (e) { throw asError(e); }
    }
  }
  function deviceFor(d) {
    let dev = devices.get(d.id);
    if (!dev) devices.set(d.id, dev = new Device(d.id, d.name || undefined));
    return dev;
  }

  const bluetooth = {
    async requestDevice(options) {
      const o = options || {};
      if (!Array.isArray(o.filters) || !o.filters.length) throw new TypeError("requestDevice needs at least one filter");
      const filters = o.filters.map((f) => {
        const out = {};
        if (f.name !== undefined) out.name = String(f.name);
        if (f.namePrefix !== undefined) out.namePrefix = String(f.namePrefix);
        if (f.services !== undefined) out.services = f.services.map(uuid);
        if (!Object.keys(out).length || out.namePrefix === "") throw new TypeError("A filter needs a name, a namePrefix or services");
        return out;
      });
      const services = (o.optionalServices || []).map(uuid);
      try { return deviceFor(await ask({ op: "request", filters, services })); } catch (e) { throw asError(e); }
    },
    async getDevices() {
      try { return (await ask({ op: "devices" })).map(deviceFor); } catch (e) { throw asError(e); }
    },
  };

  function event(ev) {
    const dev = devices.get(ev.id), conn = dev && dev._conn;
    if (!conn || conn.id !== ev.conn) return;   // an older connection's, or an older page's
    if (ev.type === "disconnected") return drop(dev, conn);
    if (ev.type !== "value") return;
    const chr = conn.chars.get(`${String(ev.service).toLowerCase()}/${String(ev.characteristic).toLowerCase()}`);
    if (!chr) return;
    chr.value = fromBase64(ev.value);
    chr.dispatchEvent(new Event("characteristicvaluechanged", { bubbles: true }));
  }

  Object.defineProperty(window, "__pitchiqBluetooth", { value: Object.freeze({ event }) });
  Object.defineProperty(navigator, "bluetooth", { value: bluetooth, configurable: true });

  // Leaving the page ends its connections, in case the web view keeps the page and brings it back later
  window.addEventListener("pagehide", () => {
    for (const dev of devices.values()) if (dev._conn) drop(dev, dev._conn);
    tell({ op: "reset" });
  });
  tell({ op: "reset" });   // a page that crashed never said it was leaving
})();
