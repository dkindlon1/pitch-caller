// V1.4 pitch-calling engine (docs/SPEC_v14_output_contract.md, revision 28). One file for the browser and Node.
// It reads nothing except its inputs: no clock, no random source, no files, no environment, no globals.
// Every number it uses comes from the bundle (app/engine_v14_bundle.json) or is named in the contract (outcome order,
// counts, the 1e-12 / 1 - 1e-9 clip of job 1's `shifted`, mulberry32, 2^32, SHA-256).
//
//   const B = load_bundle(text)                     // checks the outcome order and the hash; refuses otherwise
//   call_v14(situation, B, seed, coach) -> result   // contract section 6
//   summarize_history(pitches, B)       -> summary  // contract 2.3
//   explain(situation, B, pitch_name, intent)       // the worked numbers of one call (for tests and the detail view)
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EngineV14 = factory();
}(this, function () {
'use strict';
// ---- engine body start

var VERSION = '1.4.0';
var CODE_VERSION = 'engine_v14 job10r (contract rev 28)';
var OUTCOMES = ['ball', 'hbp', 'called', 'whiff', 'foul', 'inplay'];          // contract section 0
var INTENTS = ['strike', 'chase_up', 'chase_down', 'chase_away'];             // contract 0 and 4.2 step 5 (fixed order)
var CHASE = { chase_up: true, chase_down: true, chase_away: true };
var ZONE_SPOTS = { up: true, down: true, 'in': true, away: true, up_in: true, up_away: true, down_in: true, down_away: true };
var HS_KIND = { FB: 'Fastball', SI: 'Fastball', FC: 'Fastball', SL: 'Slider', CB: 'Curveball', CH: 'Change-Up' };   // 3.1
var RESULTS = { ball: 0, hbp: 1, called: 2, whiff: 3, foul: 4, inplay: 5 };
var STRIKE_RESULTS = { called: true, whiff: true, foul: true, inplay: true };   // 3.2 step 3: strike = called, whiff, foul, inplay
var SWING_RESULTS = { whiff: true, foul: true, inplay: true };                 // 4.2 step 4 (rev 17): a swing
var STRIKE_ONLY = { '2-0': true, '3-0': true, '3-1': true };                  // hard rule 2 (Drew)
var NO_CHASE = { '3-0': true, '3-1': true };                                 // hard rule 1 (Drew)
// rev 25 (Drew, Dec 11, ruling 3): at these counts a chase call enters the draw only when it is the best legal call
var EARLY_COUNTS = { '0-0': true, '1-0': true, '1-1': true, '2-0': true, '2-1': true };
// rev 23 (Drew, Dec 10, round 6, ruling 2): a walk forces in a run (bases loaded, three balls): the best strike pitch
function walk_forces_run(s) { return !!(s.bases.first && s.bases.second && s.bases.third) && s.count.balls === 3; }
var CLIP_LO = 1e-12, CLIP_HI = 1 - 1e-9;                                     // 3.2 step 3 (job 1's `shifted`)
var TWO32 = 4294967296;                                                      // 4.2 step 5 and 2.4
var VERIFIED = new WeakSet();

function fail(msg) { throw new Error('engine_v14: ' + msg); }
function is_int(x) { return typeof x === 'number' && Number.isInteger(x); }
function is_bool(x) { return x === true || x === false; }

// =================================================================================================== the bundle
// SHA-256 (FIPS 180-4) of an ASCII string, so the engine can check the bundle's hash without any outside module.
var SHA_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
var SHA_H0 = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];

function sha256_ascii(str) {
  var n = str.length, i, j, t;
  var total = (((n + 9) + 63) >> 6) << 6;
  var buf = new Uint8Array(total);
  for (i = 0; i < n; i++) {
    var c = str.charCodeAt(i);
    if (c > 127) fail('canonical bundle text is not ASCII');
    buf[i] = c;
  }
  buf[n] = 0x80;
  var bits = n * 8, hi = Math.floor(bits / TWO32), lo = bits >>> 0;
  buf[total - 8] = hi >>> 24; buf[total - 7] = (hi >>> 16) & 255; buf[total - 6] = (hi >>> 8) & 255; buf[total - 5] = hi & 255;
  buf[total - 4] = lo >>> 24; buf[total - 3] = (lo >>> 16) & 255; buf[total - 2] = (lo >>> 8) & 255; buf[total - 1] = lo & 255;
  var H = SHA_H0.slice();
  var W = new Int32Array(64);
  var rotr = function (x, k) { return (x >>> k) | (x << (32 - k)); };
  for (j = 0; j < total; j += 64) {
    for (t = 0; t < 16; t++) W[t] = (buf[j + 4 * t] << 24) | (buf[j + 4 * t + 1] << 16) | (buf[j + 4 * t + 2] << 8) | buf[j + 4 * t + 3];
    for (t = 16; t < 64; t++) {
      var x15 = W[t - 15], x2 = W[t - 2];
      var s0 = rotr(x15, 7) ^ rotr(x15, 18) ^ (x15 >>> 3);
      var s1 = rotr(x2, 17) ^ rotr(x2, 19) ^ (x2 >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
    }
    var a = H[0], b = H[1], c2 = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (t = 0; t < 64; t++) {
      var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      var ch = (e & f) ^ (~e & g);
      var t1 = (h + S1 + ch + SHA_K[t] + W[t]) | 0;
      var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      var mj = (a & b) ^ (a & c2) ^ (b & c2);
      var t2 = (S0 + mj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c2; c2 = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c2) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  var out = '';
  for (i = 0; i < 8; i++) out += ('00000000' + (H[i] >>> 0).toString(16)).slice(-8);
  return out;
}

// The bundle's hash is SHA-256 of Python's canonical JSON (sorted keys, no spaces, ASCII escapes, numbers as written).
// JavaScript loses the difference between 5 and 5.0, so the canonical text is rebuilt from the file's own text:
// numbers keep their exact characters.
function raw_parse(text) {
  var i = 0, n = text.length;
  var num = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  function ws() { while (i < n) { var c = text.charCodeAt(i); if (c === 32 || c === 9 || c === 10 || c === 13) i++; else break; } }
  function str() {
    var start = i; i++;
    while (i < n && text[i] !== '"') { if (text[i] === '\\') i++; i++; }
    if (i >= n) fail('bundle text: unterminated string');
    i++;
    return JSON.parse(text.slice(start, i));
  }
  function val() {
    ws();
    var c = text[i];
    if (c === '{') {
      i++; var keys = [], map = Object.create(null);
      ws();
      if (text[i] === '}') { i++; return { t: 'o', keys: keys, map: map }; }
      for (;;) {
        ws(); if (text[i] !== '"') fail('bundle text: expected a key');
        var k = str(); ws();
        if (text[i] !== ':') fail('bundle text: expected ":"');
        i++;
        var v = val();
        if (!(k in map)) keys.push(k);
        map[k] = v; ws();
        if (text[i] === ',') { i++; continue; }
        if (text[i] === '}') { i++; break; }
        fail('bundle text: expected "," or "}"');
      }
      return { t: 'o', keys: keys, map: map };
    }
    if (c === '[') {
      i++; var arr = [];
      ws();
      if (text[i] === ']') { i++; return { t: 'a', v: arr }; }
      for (;;) {
        arr.push(val()); ws();
        if (text[i] === ',') { i++; continue; }
        if (text[i] === ']') { i++; break; }
        fail('bundle text: expected "," or "]"');
      }
      return { t: 'a', v: arr };
    }
    if (c === '"') return { t: 's', v: str() };
    if (text.startsWith('true', i)) { i += 4; return { t: 'l', v: 'true' }; }
    if (text.startsWith('false', i)) { i += 5; return { t: 'l', v: 'false' }; }
    if (text.startsWith('null', i)) { i += 4; return { t: 'l', v: 'null' }; }
    num.lastIndex = i;
    var m = num.exec(text);
    if (!m) fail('bundle text: unexpected character at ' + i);
    i += m[0].length;
    return { t: 'n', v: m[0] };
  }
  var root = val(); ws();
  if (i !== n) fail('bundle text: extra characters after the data');
  return root;
}

function py_str(s) {
  var out = '"';
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i), ch = s[i];
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (c >= 32 && c <= 126) out += ch;
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (ch === '\b') out += '\\b';
    else if (ch === '\f') out += '\\f';
    else out += '\\u' + ('0000' + c.toString(16)).slice(-4);
  }
  return out + '"';
}

function canonical(node, skipKey) {
  if (node.t === 'n' || node.t === 'l') return node.v;
  if (node.t === 's') return py_str(node.v);
  if (node.t === 'a') return '[' + node.v.map(function (x) { return canonical(x); }).join(',') + ']';
  var keys = node.keys.filter(function (k) { return k !== skipKey; }).sort();
  return '{' + keys.map(function (k) { return py_str(k) + ':' + canonical(node.map[k]); }).join(',') + '}';
}

function deep_freeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    Object.keys(o).forEach(function (k) { deep_freeze(o[k]); });
  }
  return o;
}

function check_outcomes(b) {
  if (!b || !Array.isArray(b.outcomes) || b.outcomes.join(',') !== OUTCOMES.join(',')) {
    fail('bundle refused: its outcomes must be ' + OUTCOMES.join(', ') + ' in that order');
  }
}

function load_bundle(text) {
  if (typeof text !== 'string') fail('load_bundle needs the bundle file as text (the hash is checked on its text)');
  var obj = JSON.parse(text);
  check_outcomes(obj);
  // contract 5, revision 14: the setups, profiles and doors must be there (an empty list is allowed; a missing field is not)
  ['setups', 'profiles', 'doors'].forEach(function (k) {
    if (!Array.isArray(obj[k])) fail('bundle refused: it has no ' + k + ' list (contract section 5, revision 14); rebuild it with python -m v14.bundle.setups');
  });
  // contract 5, revision 18: piece 6's number must be there
  if (!obj.pieces || typeof obj.pieces.p6_whiff !== 'number' || !isFinite(obj.pieces.p6_whiff)) fail('bundle refused: pieces.p6_whiff missing (job 10g); rebuild it with python -m v14.bundle.build, then python -m v14.bundle.setups');
  // contract 5, revision 24: the pooled count table (the best strike pitch at 3-0 / 3-1 and when a walk forces in a run)
  var bp = obj.base_pooled;
  if (!bp || typeof bp !== 'object' || !obj.count_groups || Object.keys(obj.count_groups).some(function (c) {
    return !Array.isArray(bp[c]) || bp[c].length !== 6 || bp[c].some(function (x) { return typeof x !== 'number' || !isFinite(x); });
  })) fail('bundle refused: base_pooled missing or incomplete (job 10n, contract revision 24); add it with python -m v14.job10n.pooled');
  // contract 5, revision 26: today's scale (piece 2's size is settings.today_scale x pieces.p2_ball)
  if (!obj.settings || typeof obj.settings.today_scale !== 'number' || !isFinite(obj.settings.today_scale)) fail('bundle refused: settings.today_scale missing (job 10p, contract revision 26); add it with python -m v14.job10p.today_scale');
  // contract 5, revision 27: the two shared numbers of the strike measure (4.2a)
  if (typeof obj.strike_rate_shared !== 'number' || !isFinite(obj.strike_rate_shared) || !(obj.strike_rate_shared > 0 && obj.strike_rate_shared < 1)) fail('bundle refused: strike_rate_shared missing (job 10q, contract revision 27); add it with python -m v14.job10q.shared');
  if (!obj.grades || typeof obj.grades.g_ball_shared !== 'number' || !isFinite(obj.grades.g_ball_shared)) fail('bundle refused: grades.g_ball_shared missing (job 10q, contract revision 27); add it with python -m v14.job10q.shared');
  var tree = raw_parse(text);
  var got = sha256_ascii(canonical(tree, 'hash'));
  if (got !== obj.hash) fail('bundle refused: its hash does not match its contents (stored ' + obj.hash + ', computed ' + got + ')');
  if (obj.win.innings !== 7 || obj.win.extras_runner !== false) fail('bundle refused: only 7-inning games with plain extra innings are supported');
  deep_freeze(obj);
  VERIFIED.add(obj);
  return obj;
}

function check_bundle(b) {
  if (!b || typeof b !== 'object' || !VERIFIED.has(b)) fail('bundle not loaded with load_bundle (its hash was not checked)');
  check_outcomes(b);
}

// =================================================================================================== 2. inputs
function check_grades5(g, who) {
  if (g === undefined || g === null) return { contact: null, power: null, eye: null };
  if (typeof g !== 'object') fail(who + ' opp_grades must be an object');
  var out = {};
  ['contact', 'power', 'eye'].forEach(function (k) {
    var v = g[k];
    if (v === undefined || v === null) out[k] = null;
    else if (is_int(v) && v >= 1 && v <= 5) out[k] = v;
    else fail(who + ' grade ' + k + ' must be 1-5 or blank, got ' + v);
  });
  return out;
}

function check_slot(v, who) {
  if (v === undefined || v === null) return null;
  if (!is_int(v) || v < 1 || v > 20) fail(who + ' lineup_slot must be 1-20 or blank, got ' + v);
  return v;
}

function check_summary(h, b, who) {
  if (h === undefined || h === null) return null;
  if (typeof h !== 'object') fail(who + ' history must be a summary or blank');
  if (h.bundle_hash !== b.hash) fail(who + ' history summary was made with another bundle (hash ' + h.bundle_hash + '); recompute it with summarize_history');
  var one = function (x, where) {
    if (!x || typeof x !== 'object' || typeof x.n !== 'number' || !(x.n >= 0) || !Array.isArray(x.O) || !Array.isArray(x.E) || x.O.length !== 6 || x.E.length !== 6) {
      fail(who + ' history ' + where + ' must be { n, O: [6], E: [6] }');
    }
    for (var o = 0; o < 6; o++) {
      if (!(x.O[o] >= 0) || !(x.E[o] >= 0) || !isFinite(x.O[o]) || !isFinite(x.E[o])) fail(who + ' history ' + where + ': O and E must be numbers >= 0');
      if (x.n > 0 && !(x.E[o] > 0)) fail(who + ' history ' + where + ': E must be above 0 when n > 0');
    }
  };
  if (h.all !== undefined && h.all !== null) one(h.all, 'all');
  var bk = h.by_kind || {};
  Object.keys(bk).forEach(function (k) {
    if (b.kinds.indexOf(k) < 0) fail(who + ' history has an unknown kind ' + k);
    one(bk[k], k);
  });
  return h;
}

// Input checks (contract 2.1), including a game that is already over.
function validate_situation(s, b) {
  if (!s || typeof s !== 'object') fail('situation missing');
  var c = s.count;
  if (!c || !is_int(c.balls) || !is_int(c.strikes) || c.balls < 0 || c.balls > 3 || c.strikes < 0 || c.strikes > 2) fail('impossible count');
  if (!is_int(s.outs) || s.outs < 0 || s.outs > 2) fail('impossible outs');
  var bs = s.bases;
  if (!bs || !is_bool(bs.first) || !is_bool(bs.second) || !is_bool(bs.third)) fail('impossible bases (first, second, third must be true or false)');
  if (!is_int(s.inning) || s.inning < 1) fail('impossible inning');
  if (!is_bool(s.we_are_home)) fail('we_are_home must be true or false');
  if (!is_int(s.score_diff)) fail('impossible score (score_diff must be a whole number)');
  // the game is over: the home team leads in the bottom of the 7th or later (we are away), or after the 7th (we are home)
  if ((!s.we_are_home && s.inning >= b.win.innings && s.score_diff < 0) || (s.we_are_home && s.inning > b.win.innings && s.score_diff > 0)) {
    fail('the game is already over (home team leading in the ' + (s.we_are_home ? 'top' : 'bottom') + ' of inning ' + s.inning + ')');
  }
  var hi = s.hitter;
  if (!hi || typeof hi !== 'object') fail('hitter missing');
  if (typeof hi.id !== 'string' || hi.id === '') fail('hitter id missing (ids are never null; use a per-game id such as "slot-3")');
  if (['L', 'R', 'S'].indexOf(hi.hand) < 0) fail('hitter hand must be L, R or S');
  check_slot(hi.lineup_slot, 'hitter');
  check_grades5(hi.opp_grades, 'hitter');
  check_summary(hi.history, b, 'hitter');
  if (hi.taps !== undefined && hi.taps !== null) {
    ['late_fastball', 'out_front_offspeed', 'crowds_plate'].forEach(function (k) {
      if (hi.taps[k] !== undefined && !is_bool(hi.taps[k])) fail('tap ' + k + ' must be true or false');
    });
  }
  if (s.on_deck !== undefined && s.on_deck !== null) {
    if (typeof s.on_deck !== 'object') fail('on_deck must be an object or blank');
    check_slot(s.on_deck.lineup_slot, 'on-deck hitter');
    check_grades5(s.on_deck.opp_grades, 'on-deck hitter');
  }
  var p = s.pitcher;
  if (!p || typeof p !== 'object') fail('pitcher missing');
  if (typeof p.id !== 'string' || p.id === '') fail('pitcher id missing (ids are never null)');
  if (['L', 'R'].indexOf(p.hand) < 0) fail('pitcher hand must be L or R');
  if (!Array.isArray(p.arsenal) || p.arsenal.length === 0) fail('arsenal is empty');
  var names = {};
  p.arsenal.forEach(function (a) {
    if (!a || typeof a.name !== 'string' || a.name === '') fail('every arsenal pitch needs a name');
    if (names[a.name]) fail('two arsenal pitches share the name ' + a.name);
    names[a.name] = true;
    if (!HS_KIND.hasOwnProperty(a.kind)) fail('unknown kind ' + a.kind + ' for ' + a.name + ' (FB, SI, FC, SL, CB or CH)');
    ['strike_grade', 'confidence_grade'].forEach(function (k) {
      var v = a[k];
      if (v !== undefined && v !== null && !(typeof v === 'number' && v >= 1 && v <= 10)) fail(k + ' of ' + a.name + ' must be 1-10 or blank');
    });
  });
  check_summary(p.history, b, 'pitcher');
  if (!Array.isArray(s.game_log)) fail('game_log must be a list (empty at the first pitch)');
  s.game_log.forEach(function (e, i) {
    if (!e || typeof e.pitcher_id !== 'string' || e.pitcher_id === '' || typeof e.hitter_id !== 'string' || e.hitter_id === '') fail('game_log ' + i + ': ids missing');
    if (!HS_KIND.hasOwnProperty(e.kind)) fail('game_log ' + i + ': unknown kind ' + e.kind);
    if (!RESULTS.hasOwnProperty(e.result)) fail('game_log ' + i + ': unknown result ' + e.result);
    if (e.source !== 'engine' && e.source !== 'manual') fail('game_log ' + i + ': source must be engine or manual');
    if (e.shaken_off !== undefined && e.shaken_off !== null && !Array.isArray(e.shaken_off)) fail('game_log ' + i + ': shaken_off must be a list');
    if (e.inning !== undefined && e.inning !== null && !(is_int(e.inning) && e.inning >= 1)) fail('game_log ' + i + ': inning must be a whole number >= 1 or blank');
    if (e.aim !== undefined && e.aim !== null) {                                // contract 2.1 rev 14: where it was aimed
      if (typeof e.aim !== 'object' || INTENTS.indexOf(e.aim.intent) < 0) fail('game_log ' + i + ': aim must be { intent, spot } or blank');
      var asp = e.aim.spot === undefined ? null : e.aim.spot;
      if (asp !== null && !ZONE_SPOTS[asp] && !CHASE[asp]) fail('game_log ' + i + ': unknown aim spot ' + asp);
    }
    if (e.pitcher_id === p.id) (e.shaken_off || []).forEach(function (nm) { if (!names[nm]) fail('game_log ' + i + ': shake-off of ' + nm + ', which is not in the arsenal'); });
  });
  var so = s.shaken_off_now;
  if (so !== undefined && so !== null) {
    if (!Array.isArray(so)) fail('shaken_off_now must be a list');
    so.forEach(function (nm) { if (!names[nm]) fail('shaken_off_now names ' + nm + ', which is not in the arsenal'); });
  }
}

function validate_coach(coach, s) {
  var c = coach || {};
  var names = {};
  s.pitcher.arsenal.forEach(function (a) { names[a.name] = true; });
  var pa = c.pitch_around === undefined ? false : c.pitch_around;
  if (!is_bool(pa)) fail('coach pitch_around must be true or false');
  var off = c.off_today === undefined || c.off_today === null ? [] : c.off_today;
  if (!Array.isArray(off)) fail('coach off_today must be a list');
  off.forEach(function (nm) { if (!names[nm]) fail('off_today names ' + nm + ', which is not in the arsenal'); });
  var spot = c.spot === undefined ? null : c.spot;
  if (spot !== null && !ZONE_SPOTS[spot] && !CHASE[spot]) fail('unknown coach spot ' + spot);
  return { pitch_around: pa, off_today: off, spot: spot };
}

function check_seed(seed) {
  if (!is_int(seed) || seed < 0 || seed > TWO32 - 1) fail('seed missing: the app must pass a whole number from 0 to 4,294,967,295 and log it');
}

// =================================================================================================== 2.1a groups
function slot_group(slot, b) {
  if (slot === null || slot === undefined) return 'any';
  var g = b.settings.slot_groups;
  if (g.top.indexOf(slot) >= 0) return 'top';
  if (g.heart.indexOf(slot) >= 0) return 'heart';
  if (slot >= parseInt(String(g.bottom), 10)) return 'bottom';
  return 'any';
}

function moved(lineup, grade, high, low) {
  if (grade === 4 || grade === 5) return high;
  if (grade === 1 || grade === 2) return low;
  return lineup;                                                              // 3 or blank = not graded
}

function hitter_groups(s, b) {
  var G = b.groups;
  var hg = check_grades5(s.hitter.opp_grades, 'hitter');
  var lineup = slot_group(check_slot(s.hitter.lineup_slot, 'hitter'), b);
  var out = {
    lineup: lineup,
    contact: moved(lineup, hg.contact, G.contact_high, G.contact_low),
    eye: moved(lineup, hg.eye, G.eye_high, G.eye_low),
    value: moved(lineup, hg.power, G.power_high, G.power_low),
    on_deck: 'any',
  };
  if (s.on_deck) {
    var og = check_grades5(s.on_deck.opp_grades, 'on-deck hitter');
    out.on_deck = moved(slot_group(check_slot(s.on_deck.lineup_slot, 'on-deck hitter'), b), og.power, G.power_high, G.power_low);
  }
  return out;
}

// =================================================================================================== 2.3 history
function summarize_history(pitches, b) {
  check_bundle(b);
  if (!Array.isArray(pitches)) fail('summarize_history needs a list of pitches');
  var z = function () { return { n: 0, O: [0, 0, 0, 0, 0, 0], E: [0, 0, 0, 0, 0, 0] }; };
  var out = { by_kind: {}, all: z(), bundle_hash: b.hash };
  pitches.forEach(function (p, i) {
    if (!p || !HS_KIND.hasOwnProperty(p.kind)) fail('history pitch ' + i + ': unknown kind ' + (p && p.kind));
    var c = p.count;
    if (!c || !is_int(c.balls) || !is_int(c.strikes) || c.balls < 0 || c.balls > 3 || c.strikes < 0 || c.strikes > 2) fail('history pitch ' + i + ': impossible count');
    if (!RESULTS.hasOwnProperty(p.result)) fail('history pitch ' + i + ': unknown result ' + p.result);
    var t = HS_KIND[p.kind];
    var A = b.base[c.balls + '-' + c.strikes][t];
    var k = out.by_kind[t] || (out.by_kind[t] = z());
    [k, out.all].forEach(function (x) {
      x.n += 1;
      x.O[RESULTS[p.result]] += 1;
      for (var o = 0; o < 6; o++) x.E[o] += A[o];
    });
  });
  return out;
}

// =================================================================================================== 3.2 chances
function logit(p) { return Math.log(p / (1 - p)); }

// Piece 2 inputs (this pitcher, this game, by HS kind) with shake-offs, and piece 4 (kinds this hitter missed today).
// miss_last (rev 17, the missed-pitch brake of 4.2 step 4): the kinds whose latest swing by this hitter today was a miss.
// rev 21: keyed by the app kind (FB, FC and SI separate; Drew, Dec 9, ruling 2); piece 4's `missed` stays by HS kind.
// late (rev 18, piece 6): the last pitch of this at-bat (the run of log entries at the end with this hitter_id, as in
// setup_context; any of our pitchers) was a fastball swung through or fouled.
function piece_inputs(s, b) {
  var arsenalKind = {};
  s.pitcher.arsenal.forEach(function (a) { arsenalKind[a.name] = HS_KIND[a.kind]; });
  var today = {}, thrown = {};
  b.kinds.forEach(function (k) { today[k] = { s: 0, n: 0 }; thrown[k] = { s: 0, n: 0 }; });
  var mine = [];
  s.game_log.forEach(function (e, i) { if (e.pitcher_id === s.pitcher.id) mine.push(i); });
  var keep = b.settings.shake_off_pitches;
  mine.forEach(function (idx, j) {
    var e = s.game_log[idx];
    var t = HS_KIND[e.kind];
    today[t].n += 1; thrown[t].n += 1;
    if (STRIKE_RESULTS[e.result]) { today[t].s += 1; thrown[t].s += 1; }
    // a shake-off before this pitch stays in n while fewer than `keep` of his pitches have been thrown since it
    var since = mine.length - j;
    if (since < keep) (e.shaken_off || []).forEach(function (nm) { today[arsenalKind[nm]].n += 1; });
  });
  (s.shaken_off_now || []).forEach(function (nm) { today[arsenalKind[nm]].n += 1; });
  var missed = {};
  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && e.result === 'whiff') missed[HS_KIND[e.kind]] = true; });
  var missLast = {};
  s.game_log.forEach(function (e) { if (e.hitter_id === s.hitter.id && SWING_RESULTS[e.result]) missLast[e.kind] = e.result === 'whiff'; });
  var ab = [];
  for (var i = s.game_log.length - 1; i >= 0 && s.game_log[i].hitter_id === s.hitter.id; i--) ab.unshift(s.game_log[i]);
  var lastAb = ab.length ? ab[ab.length - 1] : null;
  var late = !!lastAb && HS_KIND[lastAb.kind] === 'Fastball' && (lastAb.result === 'whiff' || lastAb.result === 'foul');
  return { today: today, thrown: thrown, missed: missed, miss_last: missLast, late: late };
}

function grade_start(a, t, b) {                                               // 3.3
  var r = [1, 1, 1, 1, 1, 1];
  var c = b.grades.center;
  if (a.strike_grade !== null && a.strike_grade !== undefined) r[0] = Math.exp(-b.grades.g_ball[t] * (a.strike_grade - c));
  if (a.confidence_grade !== null && a.confidence_grade !== undefined) r[3] = Math.exp(b.grades.g_miss[t] * (a.confidence_grade - c));
  return r;
}

function pull(start, h, k) {                                                  // rho = r + w (O/E - r), w = n / (n + k)
  var rho = start.slice();
  if (h && h.n > 0) {
    for (var o = 0; o < 6; o++) {
      var w = h.n / (h.n + k[o]);
      rho[o] = start[o] + w * (h.O[o] / h.E[o] - start[o]);
    }
  }
  return rho;
}

function rescale(v) {
  var t = v[0] + v[1] + v[2] + v[3] + v[4] + v[5];
  return [v[0] / t, v[1] / t, v[2] / t, v[3] / t, v[4] / t, v[5] / t];
}

// Steps 1-3 for one arsenal pitch: base, pull toward this pitcher and hitter, pieces 2, 4 and 6. Intent comes later.
function pitch_chances(a, s, b, groups, pin) {
  var t = HS_KIND[a.kind];
  var cnt = s.count.balls + '-' + s.count.strikes;
  var A = b.base[cnt][t];
  var r = grade_start(a, t, b);
  var ph = s.pitcher.history && s.pitcher.history.by_kind ? s.pitcher.history.by_kind[t] : null;
  var rho_p = pull(r, ph, b.k);
  var qc = b.groups.ratio[groups.contact], qe = b.groups.ratio[groups.eye];
  var q = [qe[0], qe[1], qc[2], qc[3], qc[4], qc[5]];
  var hh = s.hitter.history ? s.hitter.history.all : null;
  var rho_h = pull(q, hh, b.k);
  var raw = [];
  for (var o = 0; o < 6; o++) raw.push(A[o] * rho_p[o] * rho_h[o]);
  var pulled = rescale(raw);
  var td = pin.today[t];
  var m = b.strike_rate[t], L4 = b.settings.today_pseudo;
  var x2 = td.n > 0 ? logit((td.s + L4 * m) / (td.n + L4)) - logit(m) : 0;
  var x4 = pin.missed[t] ? 1 : 0;
  var x6 = pin.late && (t === 'Curveball' || t === 'Slider' || t === 'Change-Up') ? 1 : 0;
  var Q = pulled.slice();
  // rev 26 (Drew, Dec 11, step B, ruling 1): piece 2's size is today_scale x the measured p2_ball
  var shifts = [[0, 0 + (b.settings.today_scale * b.pieces.p2_ball) * x2], [3, 0 + b.pieces.p4_whiff * x4 + b.pieces.p6_whiff * x6]];
  for (var j = 0; j < 2; j++) {
    var oo = shifts[j][0];
    var p = Math.min(Math.max(pulled[oo], CLIP_LO), CLIP_HI);
    Q[oo] = 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + shifts[j][1])));
  }
  return { kind: t, base: A.slice(), rho_p: rho_p, rho_h: rho_h, pulled: pulled, x2: x2, x4: x4, x6: x6,
    today: { strikes: td.s, pitches: td.n }, pre: rescale(Q) };
}

// rev 24 (Drew, Dec 11, ruling 1): the strike measure of one arsenal pitch (contract 4.2a): the pooled count table, the
// strike grade's ball term, piece 2 on the ball chance, each with its rescale. Nothing else enters it. Returns the six
// chances and 1 - P[ball] - P[hbp].
// rev 27 (Drew, Dec 11, step B, ruling 2): strike grades mean the same for every pitch here: the grade's step is the shared
// grades.g_ball_shared (not g_ball of the kind), and today's record is blended toward the shared strike_rate_shared (not
// strike_rate of the kind). So equal grades and equal records today give exactly equal measures. Only this measure uses them.
function strike_measure(a, pc, cnt, b) {
  var v = b.base_pooled[cnt].slice();
  if (a.strike_grade !== null && a.strike_grade !== undefined) v[0] = v[0] * Math.exp(-b.grades.g_ball_shared * (a.strike_grade - b.grades.center));
  v = rescale(v);
  var m = b.strike_rate_shared, L4 = b.settings.today_pseudo;
  var x2 = pc.today.pitches > 0 ? logit((pc.today.strikes + L4 * m) / (pc.today.pitches + L4)) - logit(m) : 0;
  var p = Math.min(Math.max(v[0], CLIP_LO), CLIP_HI);
  v[0] = 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + (0 + (b.settings.today_scale * b.pieces.p2_ball) * x2))));   // rev 26: today_scale
  var P = rescale(v);
  return { P: P, measure: 1 - P[0] - P[1] };
}

function intent_chances(pc, intent, cnt, b) {                                 // step 4
  if (intent === 'strike') return pc.pre;
  var ratio = b.chase[pc.kind][intent][b.count_groups[cnt]];
  var v = [];
  for (var o = 0; o < 6; o++) v.push(pc.pre[o] * ratio[o]);
  return rescale(v);
}

// =================================================================================================== 3.4 value
// The win formula's inputs: which half we pitch, which inning row, our lead. The only place score and inning are read
// (besides the input checks and the reason-line words).
function win_context(s, b) {
  var inn = Math.min(s.inning, 13);
  var half = s.we_are_home ? 'top' : 'bottom';
  var W = [];
  for (var m = -15; m <= 15; m++) W.push(b.win.E[inn + '|' + half + '|' + m]);
  // last / bottom: words for the walk option's reasons (4.4a) only; no value reads them
  return { W: W, lead: s.score_diff, last: s.inning >= b.win.innings, bottom: !s.we_are_home };
}

function win_at(ctx, m) { return ctx.W[Math.max(-15, Math.min(15, m)) + 15]; }

function we_of(dist, ctx, lead) {
  var v = 0;
  for (var r = 0; r < 11; r++) v += dist[r] * win_at(ctx, lead - r);
  return v;
}

function mean_of(dist) {
  var v = 0;
  for (var r = 0; r < 11; r++) v += dist[r] * r;
  return v;
}

function bkey(bs) { return (bs[0] ? '1' : '0') + (bs[1] ? '1' : '0') + (bs[2] ? '1' : '0'); }

function walk(bs) {                                                           // forced runners move up
  if (!bs[0]) return { b: [true, bs[1], bs[2]], r: 0 };
  if (!bs[1]) return { b: [true, true, bs[2]], r: 0 };
  if (!bs[2]) return { b: [true, true, true], r: 0 };
  return { b: [true, true, true], r: 1 };
}

function advance(bs) {                                                        // every runner up one base (piece 11)
  return { b: [false, bs[0], bs[1]], r: bs[2] ? 1 : 0 };
}

// The worth after each outcome, in winning chance (mode 'win') or expected runs allowed (mode 'runs').
function worth(s, b, ctx, mode, groups, onDeck) {
  var R = b.runs;
  var balls = s.count.balls, strikes = s.count.strikes, outs = s.outs;
  var bs = [s.bases.first, s.bases.second, s.bases.third];
  var dv = function (dist, runs) { return mode === 'runs' ? runs + mean_of(dist) : we_of(dist, ctx, ctx.lead - runs); };
  var pa = function (o, bases, runs) {
    if (o >= 3) return mode === 'runs' ? runs : win_at(ctx, ctx.lead - runs);
    return dv(R.Dpa[o + '|' + bkey(bases) + '|' + onDeck], runs);
  };
  // contract 3.4 rev 9: while this at-bat goes on, D is valued with this hitter (his lineup group) at the plate
  var D = function (bb, ss, bases, runs) { return dv(R.D[bb + '-' + ss + '|' + outs + '|' + bkey(bases) + '|' + groups.lineup], runs); };
  var curD = R.D[balls + '-' + strikes + '|' + outs + '|' + bkey(bs) + '|' + groups.lineup];
  var L = we_of(curD, ctx, ctx.lead) - we_of(curD, ctx, ctx.lead - 1);
  var after_ball = function (bases, runs) {
    if (balls < 3) return D(balls + 1, strikes, bases, runs);
    var w = walk(bases);
    return pa(outs, w.b, runs + w.r);
  };
  var hw = walk(bs);
  var strike = strikes < 2 ? D(balls, strikes + 1, bs, 0) : pa(outs + 1, bs, 0);
  var adv = advance(bs);
  return {
    L: L,
    now: we_of(curD, ctx, ctx.lead),
    ball: after_ball(bs, 0),
    ball_adv: after_ball(adv.b, adv.r),
    any_runner: bs[0] || bs[1] || bs[2],
    hbp: pa(outs, hw.b, hw.r),
    called: strike,
    whiff: strike,
    foul: strikes < 2 ? D(balls, strikes + 1, bs, 0) : D(balls, strikes, bs, 0),
    inplay: dv(R.Dinplay[outs + '|' + bkey(bs) + '|' + groups.value], 0),
    mode: mode,
  };
}

function call_value(P, kind, intent, wv, b, ex) {
  var ip = wv.inplay;
  if (CHASE[intent]) ip = wv.mode === 'runs' ? ip + b.inplay_adj[kind][intent] : ip - b.inplay_adj[kind][intent] * wv.L;
  // contract 3.4 rev 14: the applying setup and profile terms' in-play change, like inplay_adj
  if (ex && ex.ip_runs !== 0) ip = wv.mode === 'runs' ? ip + ex.ip_runs : ip - ex.ip_runs * wv.L;
  var ballTerm;
  if (intent === 'chase_down' && wv.any_runner) {
    var p = Math.min(b.wp[kind], P[0]);
    ballTerm = (P[0] - p) * wv.ball + p * wv.ball_adv;
  } else ballTerm = P[0] * wv.ball;
  // contract 3.4 rev 17: the value is the sum over the outcomes and nothing else (the starting weight is cut)
  var value = ballTerm + P[1] * wv.hbp + P[2] * wv.called + P[3] * wv.whiff + P[4] * wv.foul + P[5] * ip;
  return { value: value, ball_term: ballTerm, inplay: ip };
}

// Everything that does not depend on the seed or coach: groups, piece inputs, chances, the worth tables.
function prepare(s, b) {
  validate_situation(s, b);
  var groups = hitter_groups(s, b);
  var pin = piece_inputs(s, b);
  var ctx = win_context(s, b);
  var pcs = s.pitcher.arsenal.map(function (a) { return pitch_chances(a, s, b, groups, pin); });
  var win = worth(s, b, ctx, 'win', groups, groups.on_deck);
  var decided = win.L < b.settings.decided_run_worth;
  var wv = decided ? worth(s, b, ctx, 'runs', groups, groups.on_deck) : win;
  var sctx = setup_context(s, b);
  sctx.working = working_kinds(s, b);
  var fx = s.pitcher.arsenal.map(function (a) {
    var m = {};
    INTENTS.forEach(function (it) { m[it] = setup_effects(a, it, sctx, b); });
    return m;
  });
  return { groups: groups, pin: pin, ctx: ctx, pcs: pcs, win: win, decided: decided, wv: wv, cnt: s.count.balls + '-' + s.count.strikes,
    sctx: sctx, fx: fx };
}

// One call's chances (steps 1-5) and value (3.4).
function eval_call(prep, i, it, wv, b) {
  var ex = prep.fx[i][it];
  var P = setup_chances(intent_chances(prep.pcs[i], it, prep.cnt, b), ex);
  var cv = call_value(P, prep.pcs[i].kind, it, wv, b, ex);
  cv.P = P;
  return cv;
}

function all_values(prep, s, b, wv) {
  var out = [];
  s.pitcher.arsenal.forEach(function (a, i) {
    INTENTS.forEach(function (it) { out.push(eval_call(prep, i, it, wv, b).value); });
  });
  return out;
}

// =================================================================================================== 3.2 step 5: setups
// Contract revision 14 (Drew, Dec 7): the setup ideas lead; job 8's measurements set how much each one counts. The terms,
// ratios, in-play changes and values are all in the bundle (setups, profiles, doors). Revision 17 (Drew, Dec 7): the
// engine no longer reads the starting-weight shares, the location terms or the pro spot table; the bundle keeps them.
var FASTBALLS = { FB: true, SI: true, FC: true };                             // contract 4.2 step 3 (rev 14)
var OFFSPEED = { SL: true, CB: true, CH: true };
var BREAKING = { SL: true, CB: true };
var DECIDING = { 1: true, 2: true, 3: true, 4: true, 7: true, 9: true };      // setups that decide close calls and label
var ZONE_UP = { up: true, up_in: true, up_away: true };                       // setup 7: aimed high in the zone
var AREA_UP = { up: true, up_in: true, up_away: true }, AREA_DOWN = { down: true, down_in: true, down_away: true };
var AREA_IN = { 'in': true, up_in: true, down_in: true }, AREA_AWAY = { away: true, up_away: true, down_away: true };
var MISSED_WORDS = 'Back to the pitch he missed earlier.';                   // rev 16 (Drew, Dec 7)
// rev 17 (Drew, B3): setup 1's strike finish says "low in the zone" only when the call's spot is down; otherwise this
var S1_STRIKE_NO_HEIGHT = 'Finishes the setup: fastball up, now the off-speed pitch for a strike.';
var DOOR_WORDS = {
  front: 'Front door sinker: starts at his hip, comes back over the inside corner.',
  back: 'Back door: starts off the outside edge, comes back over the outside corner.',
};
var FINISH_WORDS = {                                                          // one fixed sentence per base term (6.1, rev 14)
  s1_base_chase_down: 'Finishes the setup: fastball up, now the off-speed pitch just below the zone.',
  s1_base_strike: 'Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone.',
  s2_base_chase_away: 'Finishes the setup: fastball in, now the off-speed pitch off the outside edge.',
  s2_base_strike: 'Finishes the setup: fastball in, now the off-speed pitch for a strike.',
  s3_base: 'Finishes the setup: fastball, now the changeup.',
  s4_base: 'Finishes the setup: two off-speed pitches, now the fastball.',
  s7_base: 'Finishes the setup: fastball high in the zone, now the fastball above it.',
  s9_base: 'Follows the first-pitch breaking ball he took for a strike.',
};
var START_WORDS = {
  1: 'Good setup pitch: fastball up sets up the off-speed pitch low.',
  2: 'Good setup pitch: fastball in sets up the off-speed pitch away.',
  3: 'Good setup pitch: sets up the changeup next.',
  4: 'Good setup pitch: off-speed again sets up the fastball.',
  7: 'Good setup pitch: fastball high in the zone with two strikes sets up the fastball above it.',
  9: 'Good setup pitch: a first-pitch breaking ball for a strike sets up the 0-1 pitch.',
};

// Contract 4.2 rev 15 (Drew, Dec 7): contrast in speed or movement direction.
var SPEED_EXEMPT = { 'CH firm': true, 'CB power': true };                      // barely slower than his fastball
var MOVE = { FB: ['up', 'arm'], SI: ['down', 'arm'], FC: ['up', 'glove'], SL: ['down', 'glove'], CB: ['down', 'glove'], CH: ['down', 'arm'] };
var MOVE_TAG = { 'FB cuts': [null, 'glove'], 'FB straight': [null, ''], 'SI two-seam': ['up', null], 'FC big': ['down', null],
  'SL gyro': [null, ''], 'CB 12-6': [null, ''] };                              // '' = no horizontal direction
var NO_START = { '2-0': true, '2-1': true, '3-0': true, '3-1': true };          // 4.2 rev 15: no setup starts here
var STRIKE_TO_FINISH = { '2-0': true, '2-1': true, '3-0': true, '3-1': true };  // finishing here needs intent strike

function movement(kind, shape) {
  var m = MOVE[kind].slice();
  var t = MOVE_TAG[tag_of(kind, shape)];
  if (t) { if (t[0] !== null) m[0] = t[0]; if (t[1] !== null) m[1] = t[1]; }
  return { v: m[0], h: m[1] || null };
}

function contrast(x, y) {                                                      // x, y: { kind, shape }
  var fx = !!FASTBALLS[x.kind], fy = !!FASTBALLS[y.kind];
  if (fx !== fy) {
    var off = fx ? y : x;
    if (!SPEED_EXEMPT[tag_of(off.kind, off.shape)]) return true;
  }
  var mx = movement(x.kind, x.shape), my = movement(y.kind, y.shape);
  return mx.v !== my.v || (mx.h !== null && my.h !== null && mx.h !== my.h);
}

// "Not working" for setups only (Drew, 11:24 and 11:30): shaken off 3 or more times in this inning and the one before
// (shaken_off_now counts, Drew's answer to job 9b) AND thrown-only x_2 over the whole game below 0.
function working_kinds(s, b) {
  var kindOf = {};
  s.pitcher.arsenal.forEach(function (a) { kindOf[a.name] = HS_KIND[a.kind]; });
  var shakes = {}, thrown = {}, out = {};
  b.kinds.forEach(function (k) { shakes[k] = 0; thrown[k] = { s: 0, n: 0 }; });
  s.game_log.forEach(function (e) {
    if (e.pitcher_id !== s.pitcher.id) return;
    var t = HS_KIND[e.kind];
    thrown[t].n += 1;
    if (STRIKE_RESULTS[e.result]) thrown[t].s += 1;
    var inn = (e.inning === undefined || e.inning === null) ? s.inning : e.inning;
    if (inn === s.inning || inn === s.inning - 1) (e.shaken_off || []).forEach(function (nm) { shakes[kindOf[nm]] += 1; });
  });
  (s.shaken_off_now || []).forEach(function (nm) { shakes[kindOf[nm]] += 1; });
  b.kinds.forEach(function (k) {
    var td = thrown[k], m = b.strike_rate[k], L4 = b.settings.today_pseudo;
    var x2 = td.n > 0 ? logit((td.s + L4 * m) / (td.n + L4)) - logit(m) : 0;
    out[k] = !(shakes[k] >= 3 && x2 < 0);
  });
  return out;
}

function side_of(s) { return (s.hitter.hand === 'S' || s.hitter.hand !== s.pitcher.hand) ? 'opp' : 'same'; }

function tag_of(kind, shape) { return (shape === null || shape === undefined || shape === '') ? null : kind + ' ' + shape; }

function areas_of(aim) {                                                       // job 8's mapping from the aim (rev 14)
  var a = { up: false, down: false, 'in': false, away: false };
  if (!aim) return a;
  var sp = aim.spot === undefined ? null : aim.spot;
  a.up = !!(sp && AREA_UP[sp]) || aim.intent === 'chase_up';
  a.down = !!(sp && AREA_DOWN[sp]) || aim.intent === 'chase_down';
  a['in'] = !!(sp && AREA_IN[sp]);
  a.away = !!(sp && AREA_AWAY[sp]) || aim.intent === 'chase_away';
  return a;
}

// This at-bat, the pitch before (and the one before that), the replayed counts (contract 3.2 step 5, rev 14), and the
// setups already finished against this hitter earlier in this game (4.2 rev 15).
function shape_for(s, e) {                                                     // only the current pitcher's tags are known
  if (e.pitcher_id !== s.pitcher.id) return null;
  var a = null;
  s.pitcher.arsenal.forEach(function (x) { if (x.name === e.pitch && x.kind === e.kind) a = x; });
  return a ? a.shape : null;
}

function run_ctx(s, run, j, counts, replayOk) {                               // the context of pitch j of one at-bat
  var mk = function (k) {
    var e = run[k], sh = shape_for(s, e);
    return { kind: e.kind, shape: sh, result: e.result, aim: e.aim || null, areas: areas_of(e.aim || null), count: counts[k],
      tag: tag_of(e.kind, sh) };
  };
  var who = j < run.length ? run[j].pitcher_id : s.pitcher.id;
  var prev = null, prev2 = null;
  if (j >= 1 && run[j - 1].pitcher_id === who) {
    prev = mk(j - 1);
    if (j >= 2 && run[j - 2].pitcher_id === who) prev2 = mk(j - 2);
  }
  return { prev: prev, prev2: prev2, replay_ok: replayOk, side: side_of(s),
    cnt: j < run.length ? counts[j].balls + '-' + counts[j].strikes : s.count.balls + '-' + s.count.strikes };
}

function replay(run) {
  var b = 0, k = 0, counts = [];
  run.forEach(function (e) {
    counts.push({ balls: b, strikes: k });
    if (e.result === 'ball') b++;
    else if (e.result === 'called' || e.result === 'whiff') k++;
    else if (e.result === 'foul' && k < 2) k++;
  });
  return { counts: counts, end: { balls: b, strikes: k } };
}

function setup_context(s, b) {
  var log = s.game_log, runs = [];
  log.forEach(function (e) {
    var last = runs[runs.length - 1];
    if (last && last[0].hitter_id === e.hitter_id) last.push(e); else runs.push([e]);
  });
  var cur = runs.length && runs[runs.length - 1][0].hitter_id === s.hitter.id ? runs[runs.length - 1] : [];
  var rc = replay(cur);
  var replayOk = rc.end.balls === s.count.balls && rc.end.strikes === s.count.strikes;
  var ctx = run_ctx(s, cur, cur.length, rc.counts, replayOk);
  ctx.ab_length = cur.length;
  // E: replay every at-bat of this hitter this game; a pitch that finished a setup (by B) marks the setup used
  var used = {};
  runs.forEach(function (run) {
    if (run[0].hitter_id !== s.hitter.id) return;
    var r = replay(run);
    var ok = run === cur ? replayOk : true;
    run.forEach(function (e, j) {
      var c = run_ctx(s, run, j, r.counts, ok);
      var call = { kind: e.kind, shape: shape_for(s, e) };
      var it = e.aim ? e.aim.intent : null;
      b.setups.forEach(function (T) {
        if (T.kind === 'base' && DECIDING[T.number] && setup_applies(T, call, it, c) && finishes_by_b(T, call, it, c)) used[T.number] = true;
      });
    });
  });
  ctx.used = used;
  return ctx;
}

// 4.2 rev 15, B: a base term that applies finishes its setup only with contrast (setup 7 always), and at 2-0, 2-1, 3-0
// and 3-1 only with intent strike.
function finishes_by_b(T, call, intent, ctx) {
  if (STRIKE_TO_FINISH[ctx.cnt] && intent !== 'strike') return false;
  return T.number === 7 || contrast(call, ctx.prev);
}

function in_list(list, x) { return !list || list.indexOf(x) >= 0; }

function setup_applies(T, a, intent, ctx) {                                    // contract 3.2 step 5 (2a)
  var sp = T.setup, pa = T.payoff, p = ctx.prev;
  if (!p || !in_list(sp.kinds, p.kind)) return false;
  if (sp.pitches === 2 && !(ctx.prev2 && in_list(sp.kinds, ctx.prev2.kind))) return false;
  if (sp.area === 'up' && !p.areas.up) return false;
  if (sp.area === 'in' && !p.areas['in']) return false;
  if (sp.area === 'zone_up' && !(p.aim && p.aim.spot && ZONE_UP[p.aim.spot])) return false;
  if ((sp.strikes !== null || sp.count !== null) && !ctx.replay_ok) return false;
  if (sp.strikes !== null && p.count.strikes !== sp.strikes) return false;
  if (sp.count !== null && (p.count.balls + '-' + p.count.strikes) !== sp.count) return false;
  if (sp.result !== null && p.result !== sp.result) return false;
  if (!in_list(pa.kinds, a.kind)) return false;
  if (pa.intent !== null && pa.intent !== intent) return false;
  if (pa.count !== null && pa.count !== ctx.cnt) return false;
  if (T.side !== 'any' && T.side !== ctx.side) return false;
  if (T.kind === 'bonus') {
    var ct = tag_of(a.kind, a.shape);
    if (!ct) return false;
    return T.pairs.some(function (q) { return (q.setup === null || q.setup === p.tag) && q.payoff === ct && (q.side === 'any' || q.side === ctx.side); });
  }
  return true;
}

function profile_applies(P, a, intent, ctx) {
  if (P.kind !== a.kind || P.tag !== a.shape || !a.shape) return false;
  if (P.applies === 'platoon') return P.side === ctx.side;
  if (P.applies === 'chase') return P.intent === intent;
  return false;                                                               // location terms: not used (rev 17)
}

// Every term that applies to one call, and what it does to the chances and the value.
function setup_effects(a, intent, ctx, b) {
  var terms = [], ratio = [1, 1, 1, 1, 1, 1], ip = 0, finishes = [];
  b.setups.forEach(function (T) {
    if (!setup_applies(T, a, intent, ctx)) return;
    terms.push(T.id);
    for (var o = 0; o < 6; o++) ratio[o] *= T.ratio[o];
    ip += T.inplay_runs;
    if (T.kind === 'base' && DECIDING[T.number] && finishes_by_b(T, a, intent, ctx)) finishes.push(T);
  });
  b.profiles.forEach(function (P) {
    if (!profile_applies(P, a, intent, ctx)) return;
    terms.push(P.id);
    for (var o = 0; o < 6; o++) ratio[o] *= P.ratio[o];
    ip += P.inplay_runs;
  });
  return { terms: terms, ratio: ratio, ip_runs: ip, finishes: finishes };
}

function setup_chances(P, ex) {                                                // step 5: product of ratios, one rescale
  if (!ex.terms.length) return P;
  var v = [];
  for (var o = 0; o < 6; o++) v.push(P[o] * ex.ratio[o]);
  return rescale(v);
}

function base_term(b, number, intent) {
  var out = null;
  b.setups.forEach(function (T) {
    if (T.number === number && T.kind === 'base' && (intent === undefined || T.payoff.intent === intent)) out = out || T;
  });
  return out;
}

// Which setups this call could start (contract 4.2 step 4, conditions (a) to (d)). The next count is not checked.
function payoff_ok(x, a, n, s, coach, sctx) {                                  // a valid payoff pitch x for the call a
  if (coach.off_today.indexOf(x.name) >= 0 || (s.shaken_off_now || []).indexOf(x.name) >= 0) return false;
  if (!sctx.working[HS_KIND[x.kind]]) return false;
  return n === 7 || contrast(a, x);
}

function valid_payoffs(a, n, s, coach, sctx, b) {
  var T = base_term(b, n);
  if (!T) return [];
  return s.pitcher.arsenal.filter(function (x) { return T.payoff.kinds.indexOf(x.kind) >= 0 && payoff_ok(x, a, n, s, coach, sctx); });
}

function could_start(a, intent, ctx, s, coach, b, paOn, decided) {
  if (NO_START[ctx.cnt] || paOn || decided) return [];
  if (!(a.strike_grade === null || a.strike_grade === undefined || a.strike_grade >= b.grades.center)) return [];
  var out = [];
  var fb = FASTBALLS[a.kind], off = OFFSPEED[a.kind];
  var pay = function (n) { return valid_payoffs(a, n, s, coach, ctx, b).length > 0; };
  if (fb && (intent === 'strike' || intent === 'chase_up') && pay(1)) out.push(1);
  if (fb && intent === 'strike' && pay(2)) out.push(2);
  if (fb && pay(3)) out.push(3);
  if (off && ctx.prev && OFFSPEED[ctx.prev.kind] && pay(4)) out.push(4);
  if (s.count.strikes === 2 && fb && intent === 'strike' && pay(7)) out.push(7);
  if (ctx.cnt === '0-0' && BREAKING[a.kind] && intent === 'strike' && pay(9)) out.push(9);
  return out;
}

function start_term(b, n) { return (n === 1 || n === 2) ? base_term(b, n, 'strike') : base_term(b, n); }

// 4.2 step 4 (e), rev 17 (Drew, Dec 7): a call starts a setup only if its own aim { intent, spot } passes that setup's
// area test, the one setup_applies makes on the pitch before. The area is read from the setup's base term.
function aim_fits(area, aim) {
  var ar = areas_of(aim);
  if (area === 'up' && !ar.up) return false;
  if (area === 'in' && !ar['in']) return false;
  if (area === 'zone_up' && !(aim.spot && ZONE_UP[aim.spot])) return false;
  return true;
}

function setup_starts(could, aim, b) {
  return could.filter(function (n) {
    var T = start_term(b, n) || base_term(b, n);
    return aim_fits(T ? T.setup.area : null, aim);
  });
}

function lowest(terms) {                                                      // lowest value_pulled; a tie takes the lower setup
  var best = null;
  terms.forEach(function (T) {
    if (!T) return;
    if (!best || T.value_pulled < best.value_pulled || (T.value_pulled === best.value_pulled && T.number < best.number)) best = T;
  });
  return best;
}

// 4.3 rev 16, step 3: the starting spot, only when his shapes point one way. `starts` = the setups the call could start
// (conditions (a) to (d), before the aim test).
function start_spot(a, starts, s, coach, sctx, b) {
  var has = function (n) { return starts.indexOf(n) >= 0; };
  var ct = tag_of(a.kind, a.shape);
  var vp = function (n) { return valid_payoffs(a, n, s, coach, sctx, b).map(function (x) { return tag_of(x.kind, x.shape); }); };
  var upFit = function (with7) {
    var ok = has(1) && ct === 'FB rides' && vp(1).some(function (t) { return t === 'CB 12-6' || t === 'CH drop' || t === 'CH split'; });
    if (with7 && ct === 'FB rides' && vp(7).indexOf('FB rides') >= 0) ok = true;
    return ok;
  };
  var inFit = function () {
    if (!has(2) || !(ct === 'FB runs' || ct === 'SI run' || ct === 'FC hard')) return false;
    return vp(2).some(function (t) { return (t === 'SL sweeper' && sctx.side === 'same') || (t === 'CH fade' && sctx.side === 'opp'); });
  };
  if (s.count.strikes === 2 && has(7) && (has(1) || has(2))) {
    var u7 = upFit(true), i7 = inFit();
    return u7 !== i7 ? (u7 ? 'up' : 'in') : null;                              // rev 16: shapes don't point one way -> no spot
  }
  if (has(1) && has(2)) {
    var u = upFit(false), i = inFit();
    return u !== i ? (u ? 'up' : 'in') : null;                                 // rev 16: no value_pulled comparison
  }
  if (has(1) || has(7)) return 'up';
  if (has(2)) return 'in';
  return null;
}

// 4.3 and 4.4, rev 17: the spot one call would be given, and the setups it starts with that spot (4.2 step 4 (e)). Used
// for every close call before the draw and kept for the picked call, so the two can never disagree. `fin` = the base
// terms the call finishes. The order: coach spot, chase intent, no spot at 2-0 / 3-0 / 3-1, door, finishing spot,
// starting spot (by what it could start, before the aim test), else no spot.
function call_aim(a, intent, fin, cnt, s, coach, sctx, b, paOn, decided) {
  var could = could_start(a, intent, sctx, s, coach, b, paOn, decided);
  var spot = null, source = null, door = null;
  if (coach.spot) { spot = coach.spot; source = 'coach'; }
  else if (CHASE[intent]) { spot = intent; source = 'pro data'; }
  else if (!STRIKE_ONLY[cnt]) {
    b.doors.forEach(function (d) {
      if (!door && d.kinds.indexOf(a.kind) >= 0 && d.side === sctx.side && d.counts.indexOf(cnt) >= 0) door = d;
    });
    var finS = lowest(fin);
    if (door) { spot = door.spot; source = 'door'; }
    else if (finS && finS.number === 1) { spot = 'down'; source = 'setup'; }
    else if (finS && finS.number === 2) { spot = 'away'; source = 'setup'; }
    else {
      var ss = start_spot(a, could, s, coach, sctx, b);
      if (ss) { spot = ss; source = 'setup'; }
    }
  }
  return { spot: spot, source: source, door: door, starts: setup_starts(could, { intent: intent, spot: spot }, b) };
}

// =================================================================================================== 4.1 legal calls
function legal_calls(s, coach, cnt) {
  var paOn = coach.pitch_around && !s.bases.first;
  if (coach.spot && CHASE[coach.spot] && STRIKE_ONLY[cnt] && !paOn) fail('chase spots at 2-0, 3-0 and 3-1 need pitch-around');
  var wfr = walk_forces_run(s);                                               // rev 23 (pitch-around is never on here: first is occupied)
  // rev 23 (Drew's answer, Dec 10, option (b)): a coach chase spot is ignored when a walk forces in a run (3-2 here: at
  // 3-0 and 3-1 the line above already refuses it); the call is the best strike pitch, aimed at the zone with no spot
  var spotIgnored = !!(coach.spot && CHASE[coach.spot] && wfr);
  if (spotIgnored) coach = { pitch_around: coach.pitch_around, off_today: coach.off_today, spot: null };
  var names = s.pitcher.arsenal.map(function (a) { return a.name; });
  var info = { pitch_around_used: paOn, pitch_around_ignored: coach.pitch_around && s.bases.first,
    off_today_used: [], off_today_ignored: false, shake_off_removed: [], shake_off_ignored: false, spot_used: !!coach.spot };
  var removed = {};                                                           // pitch name -> rule
  var left = names.slice();
  var off = left.filter(function (n) { return coach.off_today.indexOf(n) >= 0; });
  if (off.length && off.length === left.length) info.off_today_ignored = true;
  else if (off.length) { off.forEach(function (n) { removed[n] = 'off_today'; }); info.off_today_used = off; left = left.filter(function (n) { return !removed[n]; }); }
  var sh = left.filter(function (n) { return (s.shaken_off_now || []).indexOf(n) >= 0; });
  if (sh.length && sh.length === left.length) info.shake_off_ignored = true;
  else if (sh.length) { sh.forEach(function (n) { removed[n] = 'shake_off'; }); info.shake_off_removed = sh; }
  var calls = [];
  names.forEach(function (n, i) {
    INTENTS.forEach(function (it) {
      var why = removed[n] || null;
      if (!why && paOn && !coach.spot && it === 'strike') why = 'pitch_around';
      if (!why && !paOn && NO_CHASE[cnt] && CHASE[it]) why = 'no_chase_3_0_3_1';
      if (!why && !paOn && STRIKE_ONLY[cnt] && it !== 'strike') why = 'strike_only_2_0_3_0_3_1';
      if (!why && coach.spot) {
        var want = CHASE[coach.spot] ? coach.spot : 'strike';
        if (it !== want) why = 'coach_spot';
      }
      if (!why && wfr && CHASE[it]) why = 'walk_forces_run';                     // rev 23
      calls.push({ i: i, pitch: n, intent: it, removed_by: why });
    });
  });
  return { calls: calls, info: info, paOn: paOn, wfr: wfr, coach: coach, spot_ignored: spotIgnored };
}

// =================================================================================================== 4.2 draw
function mulberry32_first(seed) {
  var a = (seed >>> 0);
  a = (a + 0x6D2B79F5) >>> 0;
  var t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0);
}

function best_index(vals, legalIdx, decided) {
  var bi = -1;
  legalIdx.forEach(function (j) {
    if (bi < 0 || (decided ? vals[j] < vals[bi] : vals[j] > vals[bi])) bi = j;
  });
  return bi;
}

// =================================================================================================== 4.4a walk option
// Information only: worked out after the call, the draw and the runner-up are fixed, and it changes none of them.
// "Weaker hitter" uses the order contract 4.4a writes out (heart > top > bottom), and only when both groups are known:
// an unknown group ('any') is never weaker or stronger. The bundle's expected runs by group (Dpa, D and Dinplay means)
// give another order, because they mostly measure who bats after the group: see v14/REPORT_job6.md.
var GROUP_STRENGTH = { heart: 3, top: 2, bottom: 1 };
var WALK_REASONS = {
  loads: 'Loads the bases: a force at every base',
  double_play: 'Sets up a double play',
  weaker: 'Brings up a weaker hitter',
  third: "Winning (or tying) run is already on third: the walk's runner doesn't matter",
  two_outs: 'Two outs, first base open: puts a force at more bases',
};

function pct(x) { return (100 * x).toFixed(1) + '%'; }

function walk_option(prep, s, b, lc, vals, bi) {
  var decided = prep.decided;
  var walkV = prep.wv.hbp;                                                    // the walk outcome of 3.4 (hbp = walk)
  var bestV = vals[bi];
  var margin = decided ? b.settings.close_runs : b.settings.close_runs * prep.win.L;
  var behind = decided ? walkV - bestV : bestV - walkV;                        // how much worse the walk is (> 0 = worse)
  if (!(behind <= margin)) return null;                                       // at least the best value minus the close margin
  var bs = [s.bases.first, s.bases.second, s.bases.third];
  var w = walk(bs);
  var ctx = prep.ctx;
  var reasons = [];
  if (w.b[0] && w.b[1] && w.b[2] && !(bs[0] && bs[1] && bs[2])) reasons.push(WALK_REASONS.loads);
  if (s.outs < 2 && !bs[0]) reasons.push(WALK_REASONS.double_play);
  var odS = GROUP_STRENGTH[prep.groups.on_deck], hS = GROUP_STRENGTH[prep.groups.value];
  if (odS !== undefined && hS !== undefined && odS < hS) reasons.push(WALK_REASONS.weaker);
  // the runner on third scores first: he is the winning run when the score is tied and the tying run when we lead by 1
  if (ctx.last && ctx.bottom && bs[2] && (ctx.lead === 0 || ctx.lead === 1)) reasons.push(WALK_REASONS.third);
  if (s.outs === 2 && !bs[0]) reasons.push(WALK_REASONS.two_outs);
  if (s.count.balls === 3) reasons.push('Already 3-' + s.count.strikes + ': he walks a lot of the time from here anyway');
  // the two winning chances for the line (in a decided game the ranking is by runs, so the best call's chance is worked out)
  var best = lc.calls[bi];
  var bestWin = bestV;
  if (decided) {
    bestWin = eval_call(prep, best.i, best.intent, prep.win, b).value;
  }
  var walkWin = prep.win.hbp;
  return {
    better_by: decided ? -behind : 100 * (walkV - bestV),                     // winning-chance points (runs in a decided game)
    reasons: reasons,
    line: 'Option: walk him. ' + reasons.map(function (r) { return r + '.'; }).join(' ') +
      (reasons.length ? ' ' : '') + 'Win chance ' + pct(walkWin) + ' if walked vs ' + pct(bestWin) + ' pitching to him.',
  };
}

// =================================================================================================== 6.1 reason line
var INTENT_WORDS = { strike: '', chase_up: ' (chase up)', chase_down: ' (chase down)', chase_away: ' (chase away)' };
var GROUP_WORDS = { top: 'Top of the order', heart: 'Heart of the order', bottom: 'Bottom of the order', any: 'An unknown hitter' };

function ordinal(n) {
  var t = n % 100, u = n % 10;
  if (t >= 11 && t <= 13) return n + 'th';
  return n + (u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th');
}

// Words only: never read by any number.
function game_words(s) {
  var d = s.score_diff;
  var w = d === 0 ? 'Tie game' : (d > 0 ? 'Up ' + d : 'Down ' + (-d));
  w += ', ' + ordinal(s.inning);
  if (s.bases.third && s.outs < 2) w += ', runner on third';
  return w;
}

function join_or(list) {
  if (list.length <= 1) return list.join('');
  return list.slice(0, -1).join(', ') + ' or ' + list[list.length - 1];
}

function reason_line(s, r) {
  var parts = [];
  if (r.paOn) parts.push('Pitching around: chase pitches only.');
  if (r.rules.length) parts.push(r.cnt + ': throw a strike.');
  if (r.best_strike) {                                                          // rev 23 / 24: value does not choose the pitch here
    var tb = r.thrown;
    if (r.wfr) parts.push('Bases loaded, ' + r.cnt + ': a walk forces in a run.');
    else if (!r.rules.length) parts.push(r.cnt + ': throw a strike.');           // rev 24: 3-0 / 3-1 (said once)
    parts.push(r.call.pitch + ': the pitch most likely to land for a strike' + (tb.n > 0 ? ' (landing today, ' + tb.s + ' of ' + tb.n + ' for strikes)' : '') + '.');
    return parts.join(' ');
  }
  if (r.decided) parts.push(game_words(s) + ': game decided, ranking pitches by runs allowed.');
  if (r.mixed) {
    var multi = {};
    r.close.forEach(function (c) { multi[c.pitch] = (multi[c.pitch] || 0) + 1; });
    var labels = [];
    r.close.forEach(function (c) {
      var lab = c.pitch + (multi[c.pitch] > 1 || c.intent !== 'strike' ? INTENT_WORDS[c.intent] : '');
      if (labels.indexOf(lab) < 0) labels.push(lab);
    });
    parts.push(join_or(labels) + ': too close to call, mixing so he can\'t sit on one.');
  } else {
    var t = r.thrown;
    var today = t.n > 0 ? ' (landing today, ' + t.s + ' of ' + t.n + ' for strikes)' : '';
    parts.push(r.call.pitch + INTENT_WORDS[r.call.intent] + ': best pitch here' + today + '.');
  }
  if (r.among !== 'all' && r.n_close > r.close.length) {
    if (r.among === 'missed') parts.push(r.close.length > 1 ? 'Mixing only among the close calls that go back to the pitch he missed.' : 'Of the close calls, this one goes back to the pitch he missed.');
    else {
      var what = r.among === 'finishes' ? 'finish' : 'start';
      // rev 19: the pool can hold a close call that starts no open setup but is better than one that does
      if (r.better) parts.push('Mixing among the close calls that start a setup and the ones better than at least one of them.');
      else parts.push(r.close.length > 1 ? 'Mixing only among the close calls that ' + what + ' a setup.' : 'Of the close calls, this one ' + (r.among === 'finishes' ? 'finishes' : 'starts') + ' a setup.');
    }
  }
  if (r.game_changed) parts.push(game_words(s) + ': the score and inning change the best pitch here.');
  if (r.on_deck_changed) parts.push(GROUP_WORDS[r.on_deck] + ' on deck: that changes the best pitch here.');
  return parts.join(' ');
}

// =================================================================================================== 1. call_v14
function call_v14(situation, b, seed, coachIn) {
  check_bundle(b);
  check_seed(seed);
  var s = situation;
  var prep = prepare(s, b);
  var coach = validate_coach(coachIn, s);
  var cnt = prep.cnt;
  var lc = legal_calls(s, coach, cnt);
  coach = lc.coach;                                                             // rev 23: a chase spot ignored when a walk forces in a run
  var decided = prep.decided, wv = prep.wv;
  var vals = all_values(prep, s, b, wv);
  var legalIdx = [];
  lc.calls.forEach(function (c, j) { if (!c.removed_by) legalIdx.push(j); });
  var bi = best_index(vals, legalIdx, decided);
  var margin = decided ? b.settings.close_runs : b.settings.close_runs * prep.win.L;
  var gap = function (j) { return decided ? vals[j] - vals[bi] : vals[bi] - vals[j]; };
  var close = [];
  // rev 23 (Drew, Dec 10, round 6, ruling 2): when a walk forces in a run (bases loaded, three balls) the call is the
  // pitcher's best strike pitch, the draw's only call, with no spot unless the coach chose a zone spot.
  // rev 24 (Drew, Dec 11, ruling 1): the same at 3-0 and 3-1 (any bases, outs, score, decided or not) when pitch-around
  // is not in force; and the best strike pitch is the legal intent-strike call with the highest strike measure
  // (strike_measure: the pooled count table, the strike grade and today's results; contract 4.2a). Only an exact tie goes
  // to the higher HS count-table strike chance, then the better value, then the first in the arsenal.
  var bsRule = lc.wfr || (NO_CHASE[cnt] && !lc.paOn);
  var bsj = -1;
  if (bsRule) {
    var bsc = -1, bht = -1;
    legalIdx.forEach(function (j) {
      var cl = lc.calls[j];
      if (cl.intent !== 'strike') return;
      var sc = strike_measure(s.pitcher.arsenal[cl.i], prep.pcs[cl.i], cnt, b).measure;
      var A0 = b.base[cnt][prep.pcs[cl.i].kind], ht = 1 - A0[0] - A0[1];
      if (bsj < 0 || sc > bsc || (sc === bsc && (ht > bht || (ht === bht && (decided ? vals[j] < vals[bsj] : vals[j] > vals[bsj]))))) { bsj = j; bsc = sc; bht = ht; }
    });
    close.push({ j: bsj, pitch: lc.calls[bsj].pitch, intent: 'strike', value: vals[bsj], weight: 1 });
  } else {
    // rev 25 (Drew, Dec 11, ruling 3): at 0-0, 1-0, 1-1, 2-0 and 2-1 a chase call is a close call only when it is the best
    // legal call (bi); strike calls stay as they are, with the same weights. This comes before the draw groups below.
    // rev 28 (Drew, Dec 11, step B, ruling 3): coach choices are exempt. With pitch-around in force (first base open) or a
    // coach chase spot, the close list is built as before rev 25 (chase calls mix by their weights).
    var coachExempt = lc.paOn || !!(coach.spot && CHASE[coach.spot]);
    legalIdx.forEach(function (j) {
      if (EARLY_COUNTS[cnt] && !coachExempt && CHASE[lc.calls[j].intent] && j !== bi) return;
      if (gap(j) < margin) close.push({ j: j, pitch: lc.calls[j].pitch, intent: lc.calls[j].intent, value: vals[j], weight: 1 - gap(j) / margin });
    });
  }
  // 4.2 rev 14: a close call that finishes a setup is drawn first; if none does, one that starts a setup
  close.forEach(function (c) {
    var cl = lc.calls[c.j], a0 = s.pitcher.arsenal[cl.i];
    c.fin = prep.fx[cl.i][cl.intent].finishes;
    c.aim = call_aim(a0, cl.intent, c.fin, cnt, s, coach, prep.sctx, b, lc.paOn, decided);   // rev 17: its spot, and what it starts with it
    if (bsRule && !coach.spot) {                                               // rev 23 / 24: no spot (no door, no setup spot)
      c.aim = { spot: null, source: null, door: null,
        starts: setup_starts(could_start(a0, cl.intent, prep.sctx, s, coach, b, lc.paOn, decided), { intent: cl.intent, spot: null }, b) };
    }
    c.sta = c.aim.starts;
    // rev 16: back to a pitch he missed; rev 17 (the brake): only while his latest swing at that kind was a miss;
    // rev 21: app kind (FB, FC and SI separate; Drew, Dec 9, ruling 2)
    c.missed = !!prep.pin.miss_last[a0.kind];
  });
  // 4.2 rev 15: only setups not already used against this hitter narrow the draw
  var used = prep.sctx.used;
  var among = 'all', pool = close;
  var fin = close.filter(function (c) { return c.fin.some(function (T) { return !used[T.number]; }); });
  var sta = close.filter(function (c) { return c.sta.some(function (n) { return !used[n]; }); });
  var mis = close.filter(function (c) { return c.missed; });                  // rev 16: before the setup starts
  if (bsRule) among = 'best_strike';                                           // rev 23 / 24: the one best strike call
  else if (fin.length) { among = 'finishes'; pool = fin; }
  else if (mis.length) { among = 'missed'; pool = mis; }
  else if (sta.length) {
    // rev 19 (Drew, Dec 8, ruling 1): starting a setup never overrides a better pitch. A close call that starts no open
    // setup leaves the draw only when every close call that starts one is at least as good, i.e. when it is no better
    // than the worst-valued of them (a tie goes to the setup).
    var lowSta = sta[0];
    sta.forEach(function (c) { if (gap(c.j) > gap(lowSta.j)) lowSta = c; });
    among = 'starts';
    pool = close.filter(function (c) { return sta.indexOf(c) >= 0 || gap(c.j) < gap(lowSta.j); });
  }
  var u = mulberry32_first(seed) / TWO32;
  var tot = 0;
  pool.forEach(function (c) { tot += c.weight; });
  var pick = pool[pool.length - 1], run = 0;
  for (var k = 0; k < pool.length; k++) { run += pool[k].weight; if (run > u * tot) { pick = pool[k]; break; } }
  var chosen = lc.calls[pick.j];
  var a = s.pitcher.arsenal[chosen.i];
  var pc = prep.pcs[chosen.i];
  // the spot (4.3, 4.4): the one worked out for this call before the draw; it never changes the picked pitch or intent
  var spot = pick.aim.spot, spotSource = pick.aim.source, door = pick.aim.door;
  var starts = pick.sta, finTerms = pick.fin;
  // 6.1a, rev 17 (Drew, Dec 7): the setup label is one sentence, the first that is true of: a door set the spot; the
  // call finishes a setup; the missed-pitch group decided the draw; the call starts a setup. "(he's seen this one)"
  // when that setup was already used against him.
  var finT = lowest(finTerms);
  var staT = lowest(starts.map(function (n) { return start_term(b, n); }));
  var seen = function (n) { return used[n] ? " (he's seen this one)" : ''; };
  var sline = null;
  if (door) sline = DOOR_WORDS[door.id];
  else if (finT) {
    var finWords = (finT.id === 's1_base_strike' && !(spot && AREA_DOWN[spot])) ? S1_STRIKE_NO_HEIGHT : FINISH_WORDS[finT.id];
    sline = finWords.replace(/\.$/, seen(finT.number) + '.');
  }
  else if (among === 'missed' || (among === 'best_strike' && pick.missed)) sline = MISSED_WORDS;   // rev 23: the call's missed mark
  else if (staT) sline = START_WORDS[staT.number].replace(/\.$/, seen(staT.number) + '.');
  var whySetup = { finishes: finT ? finT.id : null, starts: staT ? staT.id : null, door: door ? door.id : null, group: among,
    line: sline, terms: prep.fx[chosen.i][chosen.intent].terms.slice(),
    used: Object.keys(used).map(Number).sort(function (x, y) { return x - y; }) };
  // runner-up: the best legal call with a different pitch
  var ru = -1;
  legalIdx.forEach(function (j) {
    if (lc.calls[j].pitch === chosen.pitch) return;
    if (ru < 0 || (decided ? vals[j] < vals[ru] : vals[j] > vals[ru])) ru = j;
  });
  var runnerUp = ru < 0 ? null : { pitch: lc.calls[ru].pitch, intent: lc.calls[ru].intent,
    runs_behind: decided ? vals[ru] - vals[bi] : (vals[bi] - vals[ru]) / prep.win.L };
  // the walk option (4.4a): after the call, draw and runner-up are fixed; it changes none of them
  var walkOpt = walk_option(prep, s, b, lc, vals, bi);
  // rules: only when a rule removed the best call
  var rules = [];
  var pre = [];
  lc.calls.forEach(function (c, j) { if (!c.removed_by || c.removed_by === 'no_chase_3_0_3_1' || c.removed_by === 'strike_only_2_0_3_0_3_1') pre.push(j); });
  var bpre = best_index(vals, pre, decided);
  if (lc.calls[bpre].removed_by) {
    ['no_chase_3_0_3_1', 'strike_only_2_0_3_0_3_1'].forEach(function (rule) {
      var rem = pre.filter(function (j) { return lc.calls[j].removed_by === rule && (decided ? vals[j] < vals[bi] : vals[j] > vals[bi]); })
        .map(function (j) { return { pitch: lc.calls[j].pitch, intent: lc.calls[j].intent }; });
      if (rem.length) rules.push({ rule: rule, removed: rem });
    });
  }
  var nRules = rules.length;                                                    // the 3-0 / 3-1 rule's entries (reason line)
  if (lc.wfr) {                                                                 // rev 23: the legal strike calls valued above the call
    var remB = legalIdx.filter(function (j) { return lc.calls[j].intent === 'strike' && (decided ? vals[j] < vals[pick.j] : vals[j] > vals[pick.j]); })
      .map(function (j) { return { pitch: lc.calls[j].pitch, intent: lc.calls[j].intent }; });
    if (remB.length) rules.push({ rule: 'best_strike_walk_forces_run', removed: remB });
  } else if (bsRule) {                                                          // rev 24: the same at 3-0 / 3-1
    var rem3 = legalIdx.filter(function (j) { return lc.calls[j].intent === 'strike' && (decided ? vals[j] < vals[pick.j] : vals[j] > vals[pick.j]); })
      .map(function (j) { return { pitch: lc.calls[j].pitch, intent: lc.calls[j].intent }; });
    if (rem3.length) rules.push({ rule: 'best_strike_3_0_3_1', removed: rem3 });
  }
  // text-only checks, after the call is fixed: did the game situation or the on-deck hitter change the best call?
  var bestCall = lc.calls[bi];
  var gameChanged = false, onDeckChanged = false;
  if (!decided) {
    var rv = all_values(prep, s, b, worth(s, b, prep.ctx, 'runs', prep.groups, prep.groups.on_deck));
    gameChanged = lc.calls[best_index(rv, legalIdx, true)].pitch !== bestCall.pitch;
  }
  if (prep.groups.on_deck !== 'any') {
    var ov = all_values(prep, s, b, worth(s, b, prep.ctx, decided ? 'runs' : 'win', prep.groups, 'any'));
    var oc = lc.calls[best_index(ov, legalIdx, decided)];
    onDeckChanged = oc.pitch !== bestCall.pitch || oc.intent !== bestCall.intent;
  }
  var notes = [];
  var taps = s.hitter.taps || {};
  if (taps.late_fastball) notes.push('Late on the fastball: staying hard is reasonable.');
  if (taps.out_front_offspeed) notes.push('Out front on off-speed: staying soft is reasonable.');
  if (taps.crowds_plate) notes.push('Crowds the plate: a fastball in is reasonable.');
  if (lc.info.pitch_around_ignored) notes.push('Pitch-around ignored: first base is occupied.');
  if (lc.info.off_today_ignored) notes.push('Off today ignored: it would leave no pitch.');
  if (lc.info.shake_off_ignored) notes.push('Shake-off ignored: it would leave no pitch.');
  if (lc.spot_ignored) notes.push('Chase spot ignored: a walk forces in a run.');                // rev 23 (Drew, option (b))
  if (decided) notes.push('Decided game: one run moves the winning chance by less than ' + b.settings.decided_run_worth + ', so pitches are ranked by expected runs allowed.');
  notes.push('Winning chance assumes a 7-inning game with plain extra innings (no runner placed on second).');
  var borrowed = [];
  if (CHASE[chosen.intent]) borrowed.push('chase');
  if (chosen.intent === 'chase_down' && prep.win.any_runner) borrowed.push('wild pitch');
  var missed = b.kinds.filter(function (k) { return prep.pin.missed[k]; });
  var closeOut = close.map(function (c) { return { pitch: c.pitch, intent: c.intent, value: c.value, weight: c.weight,
    finishes: c.fin.map(function (T) { return T.id; }), starts: c.sta.slice(), missed: c.missed }; });
  var poolOut = pool.map(function (c) { return { pitch: c.pitch, intent: c.intent, value: c.value, weight: c.weight }; });
  if (!prep.sctx.replay_ok) notes.push("This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.");
  var line = reason_line(s, { paOn: lc.paOn, rules: rules.slice(0, nRules), best_strike: bsRule, wfr: lc.wfr, cnt: cnt, decided: decided, mixed: pool.length > 1, close: poolOut,
    among: among, n_close: close.length, better: among === 'starts' && pool.length > sta.length,
    call: { pitch: chosen.pitch, intent: chosen.intent }, thrown: prep.pin.thrown[pc.kind], game_changed: gameChanged,
    on_deck_changed: onDeckChanged, on_deck: prep.groups.on_deck });
  return {
    version: VERSION, bundle_hash: b.hash, code_version: CODE_VERSION,
    call: { pitch: chosen.pitch, kind: a.kind, intent: chosen.intent, spot: spot, spot_source: spotSource },
    draw: { seed: seed, u: u, close: closeOut, among: among, used: whySetup.used },
    runner_up: runnerUp,
    walk_option: walkOpt,
    why: {
      line: line,
      mixed: pool.length > 1,
      rules: rules,
      coach: lc.info,
      pieces: { working_today: { kind: pc.kind, strikes: pc.today.strikes, pitches: pc.today.pitches }, missed_before: missed,
        late_fastball: prep.pin.late },
      game: { win_chance_now: prep.win.now, run_worth: prep.win.L, decided: decided,
        hitter_group: { lineup: prep.groups.lineup, value: prep.groups.value, contact: prep.groups.contact, eye: prep.groups.eye },
        on_deck_group: prep.groups.on_deck },
      borrowed: borrowed,
      notes: notes,
      setup: whySetup,
    },
    values: lc.calls.map(function (c, j) { return { pitch: c.pitch, intent: c.intent, value: vals[j], legal: !c.removed_by, removed_by: c.removed_by }; }),
    diag: { ms: null },                                                        // the engine reads no clock; the app times the call
  };
}

// =================================================================================================== explain
function explain(situation, b, pitchName, intent, coachIn) {
  check_bundle(b);
  var s = situation;
  var prep = prepare(s, b);
  var coach = validate_coach(coachIn, s);
  var i = -1;
  s.pitcher.arsenal.forEach(function (a, j) { if (a.name === pitchName) i = j; });
  if (i < 0) fail('explain: no pitch named ' + pitchName);
  if (INTENTS.indexOf(intent) < 0) fail('explain: unknown intent ' + intent);
  var pc = prep.pcs[i];
  var wv = prep.wv;
  var cv = eval_call(prep, i, intent, wv, b);
  var P = cv.P;
  var ex = prep.fx[i][intent];
  var sm = strike_measure(s.pitcher.arsenal[i], pc, prep.cnt, b);
  return {
    pitch: pitchName, intent: intent, kind: pc.kind,
    chances_base: pc.base, rho_p: pc.rho_p, rho_h: pc.rho_h, chances_pulled: pc.pulled,
    x2: pc.x2, x4: pc.x4, x6: pc.x6, today: pc.today, chances_pre_intent: pc.pre,
    chances_intent: intent_chances(pc, intent, prep.cnt, b), chances: P,
    setup: { terms: ex.terms, ratio: ex.ratio, inplay_runs: ex.ip_runs,
      finishes: ex.finishes.map(function (T) { return T.id; }), replay_ok: prep.sctx.replay_ok,
      starts: call_aim(s.pitcher.arsenal[i], intent, ex.finishes, prep.cnt, s, coach, prep.sctx, b, coach.pitch_around && !s.bases.first, prep.decided).starts,
      used: Object.keys(prep.sctx.used).map(Number), working: prep.sctx.working },
    after: { ball: wv.ball, hbp: wv.hbp, called: wv.called, whiff: wv.whiff, foul: wv.foul, inplay: cv.inplay },
    strike_measure: sm.measure, strike_measure_chances: sm.P,                   // rev 24 (4.2a), information only
    ball_term: cv.ball_term, value: cv.value, run_worth: prep.win.L, win_chance_now: prep.win.now, decided: prep.decided,
    groups: prep.groups,
  };
}

return { load_bundle: load_bundle, call_v14: call_v14, summarize_history: summarize_history, explain: explain,
  VERSION: VERSION, CODE_VERSION: CODE_VERSION };
// ---- engine body end
}));
