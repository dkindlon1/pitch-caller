/*
 * PitchIQ watch (prototype, docs/plans/PLAN_watch_prototype_2026-11-15.md rev 3), for Bangle.js 2.
 *
 * Shows only the call the coach accepted: the catcher's sign, large, and under it the pitch type and the location in
 * words (job H5; "get it over" has no location words). Both watches, pitcher's and catcher's, look the same: inside and
 * outside are the hitter's. One long buzz = a new call; two short buzzes = the call changed before the pitch. "—"
 * between calls. A press of the button shows the last call again (marked LAST for 5 s once it was pitched; never a call taken back).
 *
 * The coach's app (app/watch.js) writes to this app's own Bluetooth service. It takes data, never code, so the watch's
 * "Programmable" setting can stay off except while uploading this file.
 * Security (docs/PLAN_watch_security_2026-11-18.md): the watch pairs with a passkey it shows (bonded after that); the
 * coach's app writes a fresh game key over the bonded link (K frame, kept in memory only); every call, clear,
 * heartbeat and end-of-game is then a 16-byte frame encrypted and authenticated with that inning's key (PQSec below,
 * the same code as app/watch_sec.js). A frame that fails the check, repeats an older message number, comes from an
 * earlier inning or another game is dropped silently: no buzz, nothing shown. "End of game" or 6 hours wipes the key.
 *   K<id><16 bytes>  game key (only over an encrypted, passkey-bonded link)   <16-byte frame>  call / clear / heartbeat / end
 *   H (plain)        liveness only, and only while the watch holds no key (nothing can be shown without one)
 *   P                pairing-only mode (the coach's app's default since Nov 30: the Bangle.js 2's AES is too slow for
 *                    full encryption): then C<n>,<sign>,<loc>,<chg>[,<type>] / X<n>[,1] / E<n> in plain text, taken
 *                    only over the secure link (see the pairing setting below), with the same message-number rules (an
 *                    older number is dropped, the same one is a repeat)
 * Back to the coach, by notification (only while the coach has "Delivery receipt" on): A<n> receipt, B<pct> battery,
 * K<id> key received. Message numbers count up through the game; an older number is dropped; the same number again only
 * gets its receipt again, no second buzz. No message for 6 s, or a disconnect: NO LINK, and the call is taken off the
 * screen. If the link comes back and the coach's app repeats that same message (it's still the call), it goes back up
 * without a buzz; a newer message shows and buzzes as usual.
 * Plan: docs/plans/PLAN_watch_prototype_2026-11-15.md (rev 3).
 */
var PQ_SVC = "7a1d0001-5c3e-4b8f-9a62-2f0c8e4d1b70";
var PQ_RX = "7a1d0002-5c3e-4b8f-9a62-2f0c8e4d1b70";
var PQ_TX = "7a1d0003-5c3e-4b8f-9a62-2f0c8e4d1b70";
var PQ_WORDS = { HI: ["HIGH AND", "INSIDE"], HO: ["HIGH AND", "OUTSIDE"], LI: ["LOW AND", "INSIDE"], LO: ["LOW AND", "OUTSIDE"],
  L: ["LOW"], M: [], CH: ["CHASE", "HIGH"], CL: ["CHASE", "LOW"], U: ["HIGH"], IN: ["INSIDE"], OUT: ["OUTSIDE"], CA: ["CHASE", "OUTSIDE"] };
var PQ_REPLAY_MS = 5000;   // the button shows the last call again for 5 s (job H5)
var PQ_LINK_MS = 6000;
var PQ_KEY_MS = 6 * 3600 * 1000;   // a game key nobody ended expires after 6 hours

/*PQSEC-BEGIN*/
var PQSec = (function () {
  var SBOX = [], INV = [], RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36];
  (function () {   // the S-box from the GF(2^8) inverse and the affine map (no table to mistype)
    var p = 1, q = 1, i;
    for (i = 0; i < 256; i++) SBOX[i] = 0;
    do {
      p = p ^ ((p << 1) & 0xff) ^ (p & 0x80 ? 0x1b : 0);
      q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 0xff; if (q & 0x80) q ^= 0x09;
      var x = q ^ ((q << 1) | (q >> 7)) ^ ((q << 2) | (q >> 6)) ^ ((q << 3) | (q >> 5)) ^ ((q << 4) | (q >> 4));
      SBOX[p] = (x ^ 0x63) & 0xff;
    } while (p !== 1);
    SBOX[0] = 0x63;
    for (i = 0; i < 256; i++) INV[SBOX[i]] = i;
  })();
  function xt(a) { return ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff; }
  function expand(key) {   // 176 bytes of round keys
    var w = new Uint8Array(176), i, t0, t1, t2, t3, tt;
    for (i = 0; i < 16; i++) w[i] = key[i];
    for (i = 16; i < 176; i += 4) {
      t0 = w[i - 4]; t1 = w[i - 3]; t2 = w[i - 2]; t3 = w[i - 1];
      if (i % 16 === 0) { tt = t0; t0 = SBOX[t1] ^ RCON[i / 16 - 1]; t1 = SBOX[t2]; t2 = SBOX[t3]; t3 = SBOX[tt]; }
      w[i] = w[i - 16] ^ t0; w[i + 1] = w[i - 15] ^ t1; w[i + 2] = w[i - 14] ^ t2; w[i + 3] = w[i - 13] ^ t3;
    }
    return w;
  }
  function jsBlock(w, input) {   // encrypt one 16-byte block with expanded key w
    var s = new Uint8Array(16), t = new Uint8Array(16), r, c, i;
    for (i = 0; i < 16; i++) s[i] = input[i] ^ w[i];
    for (r = 1; r <= 10; r++) {
      for (i = 0; i < 16; i++) t[i] = SBOX[s[(i + 4 * (i % 4)) % 16]];   // SubBytes + ShiftRows
      if (r < 10) {
        for (c = 0; c < 16; c += 4) {
          var a0 = t[c], a1 = t[c + 1], a2 = t[c + 2], a3 = t[c + 3], all = a0 ^ a1 ^ a2 ^ a3;
          s[c] = a0 ^ all ^ xt(a0 ^ a1); s[c + 1] = a1 ^ all ^ xt(a1 ^ a2); s[c + 2] = a2 ^ all ^ xt(a2 ^ a3); s[c + 3] = a3 ^ all ^ xt(a3 ^ a0);
        }
      } else for (i = 0; i < 16; i++) s[i] = t[i];
      for (i = 0; i < 16; i++) s[i] ^= w[r * 16 + i];
    }
    return s;
  }
  var native = null;   // set by useNative() on the watch: function (key, block) -> 16 bytes
  function cipher(key) {
    if (native) return function (b) { return native(key, b); };
    var w = expand(key);
    return function (b) { return jsBlock(w, b); };
  }
  function shl(b) { var o = new Uint8Array(16), i; for (i = 0; i < 16; i++) o[i] = ((b[i] << 1) | (i < 15 ? b[i + 1] >> 7 : 0)) & 0xff; return o; }
  function cmac(key, msg) {   // RFC 4493
    var E = cipher(key), L = E(new Uint8Array(16)), K1 = shl(L), K2, n, i, j, last = new Uint8Array(16), x = new Uint8Array(16), y;
    if (L[0] & 0x80) K1[15] ^= 0x87;
    K2 = shl(K1); if (K1[0] & 0x80) K2[15] ^= 0x87;
    n = Math.ceil(msg.length / 16); var whole = n > 0 && msg.length % 16 === 0; if (n === 0) n = 1;
    for (i = 0; i < 16; i++) {
      var k = (n - 1) * 16 + i;
      if (whole) last[i] = msg[k] ^ K1[i];
      else last[i] = (k < msg.length ? msg[k] : k === msg.length ? 0x80 : 0) ^ K2[i];
    }
    for (j = 0; j < n - 1; j++) { y = new Uint8Array(16); for (i = 0; i < 16; i++) y[i] = x[i] ^ msg[j * 16 + i]; x = E(y); }
    y = new Uint8Array(16); for (i = 0; i < 16; i++) y[i] = x[i] ^ last[i];
    return E(y);
  }
  // SP 800-108 counter mode, one 128-bit block: CMAC(K, [1] || label || 0x00 || context || [0x00, 0x80])
  function kdf(key, label, ctx) {
    var m = new Uint8Array(1 + label.length + 1 + ctx.length + 2), i, o = 0;
    m[o++] = 1; for (i = 0; i < label.length; i++) m[o++] = label.charCodeAt(i); m[o++] = 0;
    for (i = 0; i < ctx.length; i++) m[o++] = ctx[i];
    m[o++] = 0x00; m[o++] = 0x80;
    return cmac(key, m);
  }
  function inningKeys(gameKey, inning) {
    var c = new Uint8Array([inning & 0xff]);
    return { enc: kdf(gameKey, "PQ-ENC", c), mac: kdf(gameKey, "PQ-MAC", c) };
  }
  function same(a, b) { var d = a.length ^ b.length, i; for (i = 0; i < a.length && i < b.length; i++) d |= a[i] ^ b[i]; return d === 0; }
  function ctr(encKey, head, body) {
    var cb = new Uint8Array(16), i; for (i = 0; i < 5; i++) cb[i] = head[i];
    var ks = cipher(encKey)(cb), out = new Uint8Array(body.length);
    for (i = 0; i < body.length; i++) out[i] = body[i] ^ ks[i];
    return out;
  }
  var KIND = { call: 1, clear: 2, hb: 3, end: 4 }, KINDS = ["", "call", "clear", "hb", "end"];
  // spots: V1.3's eight, then V1.4's own (job H5): U high, IN inside, OUT outside, CA chase away (at most 16: low 4 bits)
  var LOCS = ["HI", "HO", "LI", "LO", "L", "M", "CH", "CL", "U", "IN", "OUT", "CA"];
  // pitch types (job H5), the app's PITCH_TYPES in its order; 0 = none sent. At most 16 (the sign byte's high 4 bits).
  var TYPES = ["", "Four-seam", "Two-seam", "Sinker", "Cutter", "Slider", "Sweeper", "Slurve", "Curveball", "Knuckle curve",
    "12-6 curve", "Changeup", "Splitter", "Forkball"];
  /** m: { kind, sign, loc, chg, pt } (pt: an index into TYPES, 0 or left out for none), or for a clear { kind, thrown }
   *  (thrown: the call was pitched, so the watch's button may show it again; H5 review 2); keys: inningKeys(); returns 16 bytes */
  function seal(keys, keyId, inning, n, m) {
    var f = new Uint8Array(16), body = new Uint8Array(3), li = m.loc ? LOCS.indexOf(m.loc) : 0, pt = m.pt || 0, i;
    if (!(n >= 1 && n <= 65535) || !(inning >= 1 && inning <= 255) || !KIND[m.kind] || li < 0) throw new Error("bad message");
    if (!(pt >= 0 && pt < TYPES.length && pt === Math.floor(pt))) throw new Error("bad message");
    if (m.kind === "call" && !(+m.sign >= 1 && +m.sign <= 9 && +m.sign === Math.floor(+m.sign))) throw new Error("bad message");
    f[0] = 0x51; f[1] = keyId & 0xff; f[2] = inning; f[3] = (n >> 8) & 0xff; f[4] = n & 0xff;
    body[0] = KIND[m.kind]; body[1] = m.kind === "call" ? (+m.sign | (pt << 4)) : m.kind === "clear" && m.thrown ? 1 : 0; body[2] = (m.kind === "call" ? li : 0) | (m.chg ? 16 : 0);
    var ct = ctr(keys.enc, f, body); for (i = 0; i < 3; i++) f[5 + i] = ct[i];
    var tag = cmac(keys.mac, f.subarray ? f.subarray(0, 8) : f.slice(0, 8)); for (i = 0; i < 8; i++) f[8 + i] = tag[i];
    return f;
  }
  /** frame: 16 bytes; keysFor(inning) -> inningKeys; returns { keyId, inning, n, kind, sign, loc, chg, pt } (a clear: thrown) or null (forged / malformed) */
  function open(frame, keyId, keysFor) {
    if (!frame || frame.length !== 16 || frame[0] !== 0x51 || frame[1] !== (keyId & 0xff) || frame[2] < 1) return null;
    var keys = keysFor(frame[2]), head = new Uint8Array(8), i;
    for (i = 0; i < 8; i++) head[i] = frame[i];
    var tag = cmac(keys.mac, head), want = new Uint8Array(8), got = new Uint8Array(8);
    for (i = 0; i < 8; i++) { want[i] = tag[i]; got[i] = frame[8 + i]; }
    if (!same(want, got)) return null;
    var body = ctr(keys.enc, head, new Uint8Array([frame[5], frame[6], frame[7]]));
    var n = (frame[3] << 8) | frame[4], kind = KINDS[body[0]];
    if (!kind || n < 1) return null;
    var out = { keyId: frame[1], inning: frame[2], n: n, kind: kind, chg: !!(body[2] & 16) };
    if (kind === "clear") out.thrown = body[1] === 1;
    if (kind === "call") {
      var sg = body[1] & 15; out.sign = String(sg); out.loc = LOCS[body[2] & 15]; out.pt = body[1] >> 4;
      if (!(sg >= 1 && sg <= 9) || !out.loc || out.pt >= TYPES.length) return null;
    }
    return out;
  }
  function keyFrame(keyId, key) { var f = new Uint8Array(18), i; f[0] = 0x4b; f[1] = keyId & 0xff; for (i = 0; i < 16; i++) f[2 + i] = key[i]; return f; }
  return { aes: function (key, block) { return cipher(key)(block); }, jsAes: function (key, block) { return jsBlock(expand(key), block); }, cmac: cmac, kdf: kdf,
    inningKeys: inningKeys, seal: seal, open: open, keyFrame: keyFrame, LOCS: LOCS, TYPES: TYPES, FRAME: 16, KEY_FRAME: 18,
    useNative: function (f) { native = f; }, isNative: function () { return !!native; } };
})();
/*PQSEC-END*/


// ------------------------------------------------------------------ core: no Bangle calls (watch/bangle/test.js runs it)
// io: { draw(view), buzz("new" | "changed" | "again"), light(), notify(text), now(), secure() }   secure(): the link is encrypted
// and bonded as the pairing setting asks (passkey: MITM-protected; justworks: bonded; none: always true; on the watch)
function PQCore(io) {
  // held: the call taken off the screen by a quiet spell (NO LINK), with its message number, kept only so the same
  // message repeated can put it back; any other message, or a disconnect, forgets it.
  // mode: null (no game), "full" (a game key: every message sealed), "pairing" (pairing-only, the default since Nov 30:
  // plain messages, accepted only while secure() holds; message numbers still guard replays)
  // last: the last call this game showed (job H5: the button shows it again); replayUntil: while that replay is up
  var st = { lastN: 0, show: null, held: null, link: false, lastRx: 0, key: null, keyId: -1, keyAt: 0, inning: 0, keys: null, keysInning: 0, rejected: 0, mode: null,
    last: null, replayUntil: 0 };
  function view() {
    var c = st.show, again = false;
    if (!c && st.replayUntil && st.last && st.link) { c = st.last; again = true; }
    return { link: st.link, nokey: !st.mode, sign: c ? c.sign : null, words: c ? PQ_WORDS[c.loc] : null, type: c && c.pt ? PQSec.TYPES[c.pt].toUpperCase() : null, again: again };
  }
  function clearShown() { st.show = null; st.held = null; st.replayUntil = 0; }
  function wipe() { st.key = null; st.keyId = -1; st.keys = null; st.keysInning = 0; st.lastN = 0; st.inning = 0; st.mode = null; st.last = null; clearShown(); }
  function onConnect() { clearShown(); st.link = true; st.lastRx = io.now(); io.draw(view()); }
  // a dropped link forgets the last call too: calls may have come and gone meanwhile (H5 review 1)
  function onDisconnect() { st.link = false; clearShown(); st.last = null; io.draw(view()); }
  function keysFor(inning) { if (st.keysInning !== inning) { st.keys = PQSec.inningKeys(st.key, inning); st.keysInning = inning; } return st.keys; }
  function bytesOf(text) { var b = new Uint8Array(text.length); for (var i = 0; i < text.length; i++) b[i] = text.charCodeAt(i) & 0xff; return b; }
  // a plain message (pairing-only mode): C<n>,<sign>,<loc>,<chg>[,<pitch type number>]  X<n>[,1]  E<n>  (X<n>,1: the
  // call was pitched; a bare X<n>: taken back, forget it)
  function plain(text) {
    var c = text.charAt(0), parts = text.slice(1).split(","), n = parseInt(parts[0], 10);
    if (!(n > 0) || String(n) !== parts[0]) return null;
    if (c === "C") { if ((parts.length !== 4 && parts.length !== 5) || !/^[1-9]$/.test(parts[1]) || !PQ_WORDS.hasOwnProperty(parts[2]) || !/^[01]$/.test(parts[3])) return null;
      var pt = parts.length === 5 ? parseInt(parts[4], 10) : 0;
      if (parts.length === 5 && (String(pt) !== parts[4] || !(pt >= 0 && pt < PQSec.TYPES.length))) return null;
      return { n: n, kind: "call", sign: parts[1], loc: parts[2], chg: parts[3] === "1", pt: pt }; }
    if (c === "X" && parts.length === 2 && parts[1] === "1") return { n: n, kind: "clear", thrown: true };
    if (parts.length !== 1) return null;
    if (c === "X") return { n: n, kind: "clear", thrown: false };
    if (c === "E") return { n: n, kind: "end" };
    return null;
  }
  function onWrite(text) {
    st.lastRx = io.now();
    var redraw = false;
    if (!st.link) { st.link = true; redraw = true; }
    var b = bytesOf(text), m = null;
    function drop() { st.rejected++; if (redraw) io.draw(view()); }
    if (b.length === PQSec.KEY_FRAME && b[0] === 0x4b) {          // a game key (full mode): only over the bonded, encrypted link
      if (!io.secure()) return drop();
      // the same game key again (the coach's app sends it on every reconnect): keep the message count and the inning, so
      // nothing captured before it can replay; only a different key (a new game) starts over (review fixes, Nov 19)
      var same = !!st.key && st.mode === "full" && st.keyId === b[1];
      for (var j = 0; same && j < 16; j++) if (st.key[j] !== b[2 + j]) same = false;
      if (same) st.keyAt = io.now();
      else { wipe(); st.key = new Uint8Array(16); for (var i = 0; i < 16; i++) st.key[i] = b[2 + i]; st.keyId = b[1]; st.keyAt = io.now(); st.mode = "full"; }
      io.draw(view()); io.notify("K" + st.keyId);
      return;
    }
    if (text === "P") {                                               // a pairing-only game: only over the bonded, encrypted link
      if (!io.secure()) return drop();
      wipe(); st.mode = "pairing"; st.keyAt = io.now();
      io.draw(view()); io.notify("P");
      return;
    }
    if (b.length === PQSec.FRAME && b[0] === 0x51) {
      if (st.mode !== "full" || b[2] < st.inning) return drop();      // no key, or an earlier inning
      m = PQSec.open(b, st.keyId, keysFor);
      if (!m) return drop();                                          // forged, tampered, another game's
      if (m.n >= st.lastN) st.inning = m.inning;
    } else if (st.mode === "pairing" && /^[CXE][0-9]/.test(text)) {
      if (!io.secure()) return drop();                                // pairing-only trusts the bonded link, so only over it
      m = plain(text);
      if (!m) return drop();
    } else if (text === "H" && st.mode !== "full") { if (redraw) io.draw(view()); return; }   // plain liveness, unless a key is held
    else return drop();                                               // anything else: ignored (plain text in full mode included)
    var n = m.n;
    if (n < st.lastN) return drop();                                  // older than what's shown (a replay): dropped
    if (n === st.lastN) {                                             // a repeat: receipt only, no buzz
      if (!st.show && st.held && st.held.n === n) { st.show = st.held.show; st.last = st.show; st.held = null; redraw = true; }
      if (redraw) io.draw(view());
      io.notify("A" + n);
      return;
    }
    st.held = null; st.lastN = n;
    if (m.kind !== "hb") st.replayUntil = 0;                          // a call, a clear or the end takes a replay down
    if (m.kind === "call") {
      st.show = { sign: m.sign, loc: m.loc, pt: m.pt || 0 }; st.last = st.show;
      io.draw(view()); io.light(); io.buzz(m.chg ? "changed" : "new");
    } else if (m.kind === "end") { wipe(); io.draw(view()); return; }
    else {
      // a clear after the pitch keeps it for the button; a call taken back (a shake-off, the coach's own call, undo) is
      // forgotten, so the button never brings back a call the coach withdrew (H5 review 2)
      if (m.kind === "clear") { st.show = null; if (!m.thrown) st.last = null; }
      io.draw(view());
    }
    io.notify("A" + n);
  }
  // the button (job H5): the last call again, with one short buzz (not a new call's). On screen already: it buzzes again.
  // Off the screen after it was pitched: it shows for 5 s marked "LAST", then back. Nothing for a call the coach took back,
  // while there's no link (the screen says the coach gives the sign) or before the game's first call.
  function replay() {
    if (!st.mode || !st.link || !st.last) return false;
    if (!st.show) st.replayUntil = io.now() + PQ_REPLAY_MS;
    io.draw(view()); io.light(); io.buzz("again");
    return true;
  }
  function tick() {
    if (st.replayUntil && io.now() >= st.replayUntil) { st.replayUntil = 0; io.draw(view()); }
    if (st.mode && io.now() - st.keyAt > PQ_KEY_MS) { wipe(); io.draw(view()); }
    if (st.link && io.now() - st.lastRx > PQ_LINK_MS) { st.link = false; st.held = st.show ? { n: st.lastN, show: st.show } : null; st.show = null; st.last = null; st.replayUntil = 0; io.draw(view()); }
  }
  return { onConnect: onConnect, onDisconnect: onDisconnect, onWrite: onWrite, tick: tick, replay: replay, view: view, st: st };
}

// ------------------------------------------------------------------ on the watch
function pqFit(text, size, maxW) {
  g.setFont("Vector", size);
  while (size > 12 && g.stringWidth(text) > maxW) { size -= 2; g.setFont("Vector", size); }
  return size;
}
function pqDraw(v) {
  var W = g.getWidth(), H = g.getHeight(), cx = W / 2;
  g.reset();
  g.setBgColor("#fff").clearRect(0, 0, W - 1, H - 1);   // black on white: the most readable in sun on this screen
  g.setColor(v.link ? "#0f0" : "#f00").fillCircle(W - 10, 10, 5);
  g.setFontAlign(0, 0);
  if (!v.link) {
    g.setColor("#f00"); pqFit("NO LINK", 40, W - 16); g.drawString("NO LINK", cx, H / 2 - 16);
    g.setColor("#000"); pqFit("Coach gives the sign", 18, W - 16); g.drawString("Coach gives the sign", cx, H / 2 + 26);
    if (v.pair) { g.setFont("Vector", 22); g.drawString("Pair " + v.pair, cx, H - 20); }
    return;
  }
  g.setColor("#000");
  if (!v.sign) {   // "—": no call; a small "no key" under it until this game's key arrives (and the pair code while unpaired)
    g.fillRect(cx - 30, H / 2 - 4, cx + 30, H / 2 + 4);
    if (v.nokey) { g.setFont("Vector", 18); g.drawString("no key", cx, H / 2 + 30); if (v.pair) { g.setFont("Vector", 22); g.drawString("Pair " + v.pair, cx, H - 20); } }
    return;
  }
  if (v.again) { g.setFont("Vector", 16); g.setFontAlign(-1, -1); g.drawString("LAST", 4, 2); g.setFontAlign(0, 0); }   // the button's replay
  // under the sign: the pitch type (job H5), then the spot in words
  var lines = (v.type ? [v.type] : []).concat(v.words || []);
  if (!lines.length) { g.setFont("Vector", 150); g.drawString(v.sign, cx, H / 2 + 6); return; }   // get it over, no type: the sign alone
  // the words at the bottom, the sign filling what's left above them (a Vector font's height is about its size)
  var size = 30;
  for (var i = 0; i < lines.length; i++) size = Math.min(size, pqFit(lines[i], 30, W - 10));
  var last = H - 6 - size / 2, first = last - (lines.length - 1) * (size + 4);
  var room = first - size / 2 - 6;
  g.setFont("Vector", Math.min(110, room)); g.drawString(v.sign, cx, room / 2 + 2);
  g.setFont("Vector", size);
  for (var j = 0; j < lines.length; j++) g.drawString(lines[j], cx, first + j * (size + 4));
}
function pqBuzz(kind) {
  if (kind === "changed") Bangle.buzz(120, 1).then(function () { return new Promise(function (r) { setTimeout(r, 120); }); }).then(function () { return Bangle.buzz(120, 1); });
  else if (kind === "again") Bangle.buzz(150, 1);   // the button's replay: one short buzz
  else Bangle.buzz(450, 1);
}
function pqNotify(text) {
  try { var s = {}; s[PQ_SVC] = {}; s[PQ_SVC][PQ_TX] = { value: text, notify: true }; NRF.updateServices(s); } catch (e) {}
}

if (typeof Bangle !== "undefined") {
  // the firmware's AES, if it has one and it gives the same answer as PQSec's own; otherwise PQSec's (to verify on the watch)
  try {
    var pqC = require("crypto");
    if (pqC && pqC.AES) {
      var pqNat = function (key, block) { return new Uint8Array(pqC.AES.encrypt(block, key, { mode: "ECB" })); };
      var pqK = new Uint8Array(16), pqB = new Uint8Array(16), pqI;
      for (pqI = 0; pqI < 16; pqI++) { pqK[pqI] = pqI; pqB[pqI] = pqI * 0x11; }   // FIPS-197 C.1
      var pqR = pqNat(pqK, pqB), pqW = PQSec.jsAes(pqK, pqB), pqOk = pqR.length >= 16;
      for (pqI = 0; pqI < 16 && pqOk; pqI++) pqOk = pqR[pqI] === pqW[pqI];
      if (pqOk) PQSec.useNative(pqNat);
    }
  } catch (e) {}
  // pairing: a 6-digit passkey the watch shows while it isn't bonded; writes need an encrypted, passkey-protected (MITM)
  // link (to verify on the watch)
  var PQ_PAIR = String(100000 + Math.floor(Math.random() * 900000));
  // pairing kind, from pitchiq.json on the watch (Nov 30 desk test: Windows Chrome never offered the passkey box):
  //   "passkey" (default): a 6-digit code shown on the watch, typed on the laptop; MITM-protected
  //   "justworks": no code; LE Secure Connections still encrypts the link and defeats a passive listener, but nothing
  //                stops an active attacker who is in range at the moment of pairing. Bond + whitelist as with a passkey.
  //   "none": no pairing at all, anyone in range can connect and send a call. Desk and bullpen only, never a game: on
  //           Drew's Windows laptop neither of the others completes (Nov 30), and this is the only way calls get through.
  var PQ_CFG = {};
  try { PQ_CFG = require("Storage").readJSON("pitchiq.json", 1) || {}; } catch (e) {}
  var PQ_NONE = PQ_CFG.pairing === "none", PQ_JW = PQ_CFG.pairing === "justworks";
  // LE Secure Connections (lesc): the pairing can't be cracked from a recording of it (legacy passkey pairing can, offline)
  try { NRF.setSecurity(PQ_NONE ? {} : PQ_JW ? { mitm: 0, display: 0, keyboard: 0, lesc: 1 } : { passkey: PQ_PAIR, mitm: 1, display: 1, lesc: 1 }); } catch (e) {}
  var pqSecure = function () { if (PQ_NONE) return true; try { var s = NRF.getSecurityStatus(); return !!(s && s.connected && s.encrypted && (PQ_JW ? s.bonded : s.mitm_protected)); } catch (e) { return false; } };
  var pqBonded = function () { try { var s = NRF.getSecurityStatus(); return !!(s && s.bonded); } catch (e) { return false; } };
  var pqDrawV = function (v) { if (!PQ_JW && !PQ_NONE && !pqBonded()) v.pair = PQ_PAIR; pqDraw(v); };
  var PQ = PQCore({ draw: pqDrawV, buzz: pqBuzz, light: function () { Bangle.setLCDPower(1); }, notify: pqNotify, now: function () { return Date.now(); }, secure: pqSecure });
  global.PQ_CORE = PQ;
  // battery, and whether this link is really paired and encrypted: B<pct>,<1 paired | 0 open>. The coach's app warns on anything but a 1
  var pqStatus = function () { pqNotify("B" + E.getBattery() + "," + (!PQ_NONE && pqSecure() ? 1 : 0)); };
  var svc = {};
  svc[PQ_SVC] = {};
  var pqNeedBattery = false;
  svc[PQ_SVC][PQ_RX] = { value: "", maxLen: 20, writable: true, onWrite: function (evt) {
    PQ.onWrite(E.toString(evt.data));
    if (pqNeedBattery) { pqNeedBattery = false; pqStatus(); }   // the coach's app is subscribed by its first write
  } };
  if (!PQ_NONE) svc[PQ_SVC][PQ_RX].security = { write: PQ_JW ? { encrypted: true } : { encrypted: true, mitm: true } };
  svc[PQ_SVC][PQ_TX] = { value: "", maxLen: 20, readable: true, notify: true };
  NRF.setServices(svc, {});
  try { NRF.setWhitelist(!PQ_NONE); } catch (e) {}   // once bonded, only bonded devices connect (to verify on the watch)
  var pqBattery = null;
  NRF.on("connect", function () {
    PQ.onConnect();
    pqNeedBattery = true;
    try { NRF.setConnectionInterval(20); } catch (e) {}   // a steady 20 ms link instead of the slow idle rate: calls arrive fast
    if (pqBattery) clearInterval(pqBattery);
    pqBattery = setInterval(pqStatus, 60000);
  });
  NRF.on("disconnect", function () { if (pqBattery) clearInterval(pqBattery); pqBattery = null; PQ.onDisconnect(); });
  // a press shows the last call again (job H5; a stray press only repeats what was called); hold 3 s to leave the app
  Bangle.setUI({ mode: "custom", btn: function () { PQ.replay(); } });
  Bangle.setOptions({ btnLoadTimeout: 3000 });
  setInterval(function () { PQ.tick(); }, 1000);
  pqDrawV(PQ.view());
}
