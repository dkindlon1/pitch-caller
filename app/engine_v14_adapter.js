// V1.4 app adapter (docs/PLAN_v14_app_hookup_2026-12-11.md, job H1). One file for the browser and Node.
// It turns the game app's state into the engine's inputs (situation, coach, seed), calls call_v14, and turns the result
// into what the live call screen shows. The engine and its bundle are frozen: everything here is app-side.
//
//   const A = PCV14.create({ engine: EngineV14, bundle: EngineV14.load_bundle(text), random })
//   A.call(app, controls[, { seed }]) -> { ok: true, display, seed, situation, coach, result }
//                          | { ok: false, error: { code, title, message }, manual: true, seed }
//   A.logEntry(app, pitch)  -> the game-log entry for one thrown pitch (engine or manual)
//
// app = { level, innings, we_are_home, inning, outs, balls, strikes, bases: [1st, 2nd, 3rd], us, them,
//         pitcher: { id, hand, pitches: [{ name, kind, shape, velo, strike_grade, strike_confirmed, confidence_grade, active }] },
//         hitter: { id, hand, slot, grades: { power, contact, eye } },          // the opponent database's 1-3 (or blank)
//         (ids are never sent blank: a hitter with no database id is "slot-<slot>", a pitcher "pitcher-<name>")
//         on_deck: { slot, grades } | null,
//         history: { pitcher: summary | null, hitter: summary | null },        // summarize_history output, this bundle
//         taps: { late_fastball, out_front_offspeed, crowds_plate },
//         game_log: [entry],                                                    // logEntry() output, this game, in order
//         shaken_off_now: [name] }
// controls = { pitch_around: bool, off_today: [name], spot: location | null }
// opts.random (tests only): a function returning a whole number 0 .. 2^32 - 1; the app leaves it out (crypto).
// call's third argument { seed } (round 2, Drew Dec 12): reuse that seed instead of drawing one ("Go back to the engine's
// call" with the game unchanged shows the same call). A seed that isn't a whole number 0 .. 2^32 - 1 is refused.
//
// Display rules (Drew, Dec 11): "Mostly <pitch>" when one call holds 90% or more of the draw; no runner-up at the
// best-strike pick; a coach chase spot at 2-0 / 3-0 / 3-1 without pitch-around is not sent; any engine error is a clear
// message plus manual entry, never a crash.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PCV14 = factory();
}(this, function () {
'use strict';

var LEVELS = { hs: true, travel: true };
var KINDS = { FB: true, SI: true, FC: true, SL: true, CB: true, CH: true };
var RESULTS = { ball: true, hbp: true, called: true, whiff: true, foul: true, inplay: true };
var ZONE_SPOTS = { up: true, down: true, 'in': true, away: true, up_in: true, up_away: true, down_in: true, down_away: true };
var CHASE = { chase_up: true, chase_down: true, chase_away: true };
var CHASE_BLOCK_COUNTS = { '2-0': true, '3-0': true, '3-1': true };
var MOSTLY_SHARE = 0.9;

// words for the call (contract 4.6: in and away are relative to the hitter; setup 1's payoff is low, never "in the dirt")
var SPOT_WORDS = { up: 'Up', down: 'Down', 'in': 'In', away: 'Away', up_in: 'Up and in', up_away: 'Up and away',
  down_in: 'Down and in', down_away: 'Down and away' };
var INTENT_WORDS = { strike: 'Strike', chase_up: 'Chase, above the zone', chase_down: 'Chase, just below the zone',
  chase_away: 'Chase, off the plate away' };
// the engine's own label words for a close call (engine_v14.js reason_line), to find its "too close to call" sentence
var ENGINE_INTENT_WORDS = { strike: '', chase_up: ' (chase up)', chase_down: ' (chase down)', chase_away: ' (chase away)' };
var MIX_TAIL = ": too close to call, mixing so he can't sit on one.";
var MIX_GROUP = ['Mixing only among the close calls that finish a setup.', 'Mixing only among the close calls that start a setup.',
  'Mixing only among the close calls that go back to the pitch he missed.',
  'Mixing among the close calls that start a setup and the ones better than at least one of them.'];

var MSG = {
  level: { title: 'V1.4 calls are for high school and travel ball', message: 'This game is set to another level. College calls stay off until a college V1.4 exists. Enter each pitch manually.' },
  innings: { title: 'Only 7-inning games for now', message: 'V1.4 calls 7-inning games with plain extra innings. Enter each pitch manually.' },
  chase_spot: { title: 'Chase spot not allowed', message: "Chase spots aren't allowed here: pick a zone spot or enter the pitch manually." },
  game_over: { title: 'The game is over', message: 'The score says this game has ended. Fix the score, or enter the pitch manually.' },
  impossible: { title: "This game state isn't possible", message: 'Check the count, outs, bases, inning and score. Until it is fixed, enter the pitch manually.' },
  players: { title: 'A batting side or throwing hand is missing', message: "Check the hitter's batting side (L, R or S) and the pitcher's throwing hand. Until then, enter the pitch manually." },
  roster: { title: "This pitcher's pitches need fixing", message: 'On the roster, every active pitch needs a name and a pitch type, and no two can share a name. Until then, enter the pitch manually.' },
  grades: { title: 'Strike grades missing', message: 'Every active pitch needs a confirmed strike grade before V1.4 can call it. Enter the pitch manually.' },
  no_pitches: { title: 'No active pitches', message: 'This pitcher has no active pitch. Add one on the roster, or enter the pitch manually.' },
  history: { title: 'Pitch history is out of date', message: 'The history summary was made for another engine bundle. Get ready for offline again to rebuild it; for now, enter the pitch manually.' },
  engine: { title: "The engine couldn't make this call", message: 'Enter the pitch manually. The next pitch tries the engine again.' },
};

function AdapterError(code, detail) { this.code = code; this.detail = detail || null; }

function err(code, detail, seed) {
  var m = MSG[code] || MSG.engine;
  return { ok: false, manual: true, seed: seed === undefined ? null : seed,
    error: { code: code, title: m.title, message: m.message, detail: detail || null } };
}

// The engine's error text -> a plain message. The engine's messages all start "engine_v14: ".
function classify(e) {
  var t = String((e && e.message) || e || '');
  if (/already over/.test(t)) return 'game_over';
  if (/hitter hand|pitcher hand/.test(t)) return 'players';
  if (/unknown kind .* for |share the name|needs a name/.test(t)) return 'roster';
  if (/impossible|we_are_home/.test(t)) return 'impossible';
  if (/only 7-inning/.test(t)) return 'innings';
  if (/chase spots at 2-0/.test(t)) return 'chase_spot';
  if (/history summary was made with another bundle/.test(t)) return 'history';
  if (/arsenal is empty/.test(t)) return 'no_pitches';
  return 'engine';
}

// ------------------------------------------------------------------------------------------------ mappings
// Opponent database 1-3 -> engine 1-5 (Drew, Dec 11): 1 -> 2, 3 -> 4, 2 or Unknown -> null.
function oppGrade(v) {
  if (v === 1 || v === '1') return 2;
  if (v === 3 || v === '3') return 4;
  return null;
}
function oppGrades(g) {
  g = g || {};
  return { contact: oppGrade(g.contact), power: oppGrade(g.power), eye: oppGrade(g.eye) };
}
function lineupSlot(v) {
  var n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 20 ? n : null;
}
function grade10(v) {
  if (v === '' || v === null || v === undefined) return null;
  var n = Number(v);
  return isFinite(n) && n >= 1 && n <= 10 ? n : null;
}
function veloOf(v) {
  if (v === '' || v === null || v === undefined) return null;
  var n = Number(v);
  return isFinite(n) && n > 0 ? n : null;
}
var countKey = function (app) { return app.balls + '-' + app.strikes; };

function activePitches(p) { return ((p && p.pitches) || []).filter(function (d) { return d && d.active !== false; }); }

// ------------------------------------------------------------------------------------------------ inputs
function buildSituation(app) {
  if (!app || !LEVELS[app.level]) throw new AdapterError('level', app && app.level);
  if (app.innings !== undefined && app.innings !== null && app.innings !== '' && Number(app.innings) !== 7) throw new AdapterError('innings', app.innings);
  var pd = app.pitcher || {};
  var act = activePitches(pd);
  if (!act.length) throw new AdapterError('no_pitches');
  var arsenal = act.map(function (d) {
    var sg = grade10(d.strike_grade);
    if (sg === null || d.strike_confirmed !== true) throw new AdapterError('grades', d.name);
    return { name: d.name, kind: d.kind, shape: d.shape ? String(d.shape) : null, velo: veloOf(d.velo),
      strike_grade: sg, confidence_grade: grade10(d.confidence_grade) };
  });
  var hi = app.hitter || {};
  var taps = app.taps || {};
  var pid = idOf(pd.id, 'pitcher-' + (pd.name || 'unknown'));
  var hid = idOf(hi.id, 'slot-' + (lineupSlot(hi.slot) || 'unknown'));
  var names = {}; arsenal.forEach(function (x) { names[x.name] = true; });
  var known = function (list) { return (list || []).map(String).filter(function (nm) { return names[nm]; }); };
  var b = app.bases || [];
  var hist = app.history || {};
  var s = {
    count: { balls: app.balls, strikes: app.strikes },
    outs: app.outs,
    bases: { first: !!b[0], second: !!b[1], third: !!b[2] },
    inning: app.inning,
    we_are_home: app.we_are_home,
    score_diff: (app.us || 0) - (app.them || 0),
    hitter: { id: hid, hand: hi.hand, lineup_slot: lineupSlot(hi.slot), opp_grades: oppGrades(hi.grades),
      history: hist.hitter || null,
      taps: { late_fastball: !!taps.late_fastball, out_front_offspeed: !!taps.out_front_offspeed, crowds_plate: !!taps.crowds_plate } },
    on_deck: app.on_deck ? { lineup_slot: lineupSlot(app.on_deck.slot), opp_grades: oppGrades(app.on_deck.grades) } : null,
    pitcher: { id: pid, hand: pd.hand, arsenal: arsenal, history: hist.pitcher || null },
    game_log: (app.game_log || []).filter(function (e) { return e && typeof e === 'object'; }).map(function (e) {
      return { pitcher_id: e.pitcher_id, hitter_id: e.hitter_id, pitch: e.pitch, kind: e.kind, result: e.result,
        // a pitch shaken off earlier and since taken out of the arsenal would make the engine refuse every call
        source: e.source, shaken_off: String(e.pitcher_id) === pid ? known(e.shaken_off) : (e.shaken_off || []).slice(), aim: e.aim ? { intent: e.aim.intent, spot: e.aim.spot === undefined ? null : e.aim.spot } : null,
        inning: e.inning === undefined ? null : e.inning };
    }),
    shaken_off_now: known(app.shaken_off_now),
  };
  return s;
}
function idOf(v, fallback) {
  if (typeof v === 'number' && isFinite(v)) return String(v);
  return typeof v === 'string' && v !== '' ? v : fallback;
}

// The coach's choices. A chase spot at 2-0 / 3-0 / 3-1 without pitch-around (first base open) is never sent.
function chaseSpotBlocked(app, controls) {
  var c = controls || {};
  if (!c.spot || !CHASE[c.spot]) return false;
  if (!CHASE_BLOCK_COUNTS[countKey(app)]) return false;
  var paOn = c.pitch_around === true && !(app.bases && app.bases[0]);
  return !paOn;
}
function buildCoach(controls, situation) {
  var c = controls || {};
  var off = Array.isArray(c.off_today) ? c.off_today.slice() : [];
  if (situation) {                                                             // a pitch taken out of the arsenal since
    var names = {}; situation.pitcher.arsenal.forEach(function (x) { names[x.name] = true; });
    off = off.filter(function (nm) { return names[nm]; });
  }
  return { pitch_around: c.pitch_around === true, off_today: off, spot: c.spot || null };
}

// A whole number 0 .. 2^32 - 1 from a crypto source (logged with the pitch).
function cryptoSeed(random) {
  if (typeof random === 'function') {
    var x = random();
    if (!(Number.isInteger(x) && x >= 0 && x <= 4294967295)) throw new AdapterError('engine', 'random source gave ' + x);
    return x;
  }
  var g = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
  if (g && typeof g.getRandomValues === 'function') { var a = new Uint32Array(1); g.getRandomValues(a); return a[0] >>> 0; }
  if (typeof require === 'function') return require('crypto').randomBytes(4).readUInt32BE(0) >>> 0;
  throw new AdapterError('engine', 'no random source');
}

// ------------------------------------------------------------------------------------------------ display
// The draw's own pool, rebuilt from the result exactly as the engine drew it (engine_v14.js call_v14: among = finishes /
// missed / starts / all / best_strike), so each call's share of the draw is weight / total.
function drawPool(result, bundle) {
  var close = result.draw.close, among = result.draw.among;
  var used = {}; (result.draw.used || []).forEach(function (n) { used[n] = true; });
  if (among === 'finishes') {
    var num = {}; bundle.setups.forEach(function (T) { num[T.id] = T.number; });
    return close.filter(function (c) { return c.finishes.some(function (id) { return !used[num[id]]; }); });
  }
  if (among === 'missed') return close.filter(function (c) { return c.missed; });
  if (among === 'starts') {
    // the engine's own gaps: value of the best legal call (its best_index rule) minus each value (runs: the reverse)
    var decided = !!result.why.game.decided, vb = null;
    result.values.forEach(function (v) { if (v.legal && (vb === null || (decided ? v.value < vb : v.value > vb))) vb = v.value; });
    var gap = function (c) { return decided ? c.value - vb : vb - c.value; };
    var sta = close.filter(function (c) { return c.starts.some(function (n) { return !used[n]; }); });
    var low = sta[0];
    sta.forEach(function (c) { if (gap(c) > gap(low)) low = c; });
    return close.filter(function (c) { return sta.indexOf(c) >= 0 || gap(c) < gap(low); });
  }
  return close.slice();
}

function engineLabels(pool) {
  var multi = {}, labels = [];
  pool.forEach(function (c) { multi[c.pitch] = (multi[c.pitch] || 0) + 1; });
  pool.forEach(function (c) {
    var lab = c.pitch + (multi[c.pitch] > 1 || c.intent !== 'strike' ? ENGINE_INTENT_WORDS[c.intent] : '');
    if (labels.indexOf(lab) < 0) labels.push(lab);
  });
  return labels;
}
function joinOr(list) {
  if (list.length <= 1) return list.join('');
  return list.slice(0, -1).join(', ') + ' or ' + list[list.length - 1];
}
function callLabel(pitch, intent, multi) {
  return pitch + (multi || intent !== 'strike' ? ENGINE_INTENT_WORDS[intent] : '');
}

function callWords(intent, spot) {
  var w = INTENT_WORDS[intent] || '';
  if (spot && SPOT_WORDS[spot] && intent === 'strike') w += ', ' + SPOT_WORDS[spot].toLowerCase();
  return w;
}

function display(result, bundle) {
  var call = result.call, why = result.why;
  var bestStrike = result.draw.among === 'best_strike';
  var pool = drawPool(result, bundle);
  var tot = 0; pool.forEach(function (c) { tot += c.weight; });
  var shares = pool.map(function (c) { return { pitch: c.pitch, intent: c.intent, share: tot > 0 ? c.weight / tot : 0 }; });
  var top = null; shares.forEach(function (x) { if (!top || x.share > top.share) top = x; });
  var line = why.line, mostly = null;
  if (why.mixed && top && top.share >= MOSTLY_SHARE) {
    var sentence = joinOr(engineLabels(pool)) + MIX_TAIL;
    if (line.indexOf(sentence) >= 0) {                                         // never blocks a call: else the engine's line
      var multi = pool.filter(function (c) { return c.pitch === top.pitch; }).length > 1;
      mostly = callLabel(top.pitch, top.intent, multi);
      var mline = 'Mostly ' + mostly + '.';
      line = line.split(sentence).join(mline);                                 // never String.replace: a "$" in a name
      // the group sentence after it would say "mixing" again: dropped with it (decided by the loop, flagged)
      MIX_GROUP.forEach(function (g) { line = line.split(' ' + g).join(''); });
    }
  }
  var ru = result.runner_up;
  return {
    pitch: call.pitch, kind: call.kind, intent: call.intent, spot: call.spot,
    words: callWords(call.intent, call.spot),
    spot_words: call.spot && SPOT_WORDS[call.spot] ? SPOT_WORDS[call.spot] : null,
    best_strike: bestStrike,
    info: {
      line: line,
      mostly: mostly,
      runner_up: bestStrike || !ru ? null : { pitch: ru.pitch, intent: ru.intent, words: callWords(ru.intent, null) },
      walk: result.walk_option ? result.walk_option.line : null,
      close: shares.map(function (x) { return { pitch: x.pitch, intent: x.intent, words: callWords(x.intent, null), share: x.share }; }),
      setup: why.setup && why.setup.line ? why.setup.line : null,
      notes: (why.notes || []).slice(),
    },
  };
}

// ------------------------------------------------------------------------------------------------ the adapter
function create(opts) {
  var E = opts && opts.engine, B = opts && opts.bundle;
  if (!E || typeof E.call_v14 !== 'function') throw new Error('PCV14.create needs the engine');
  if (!B || typeof B.hash !== 'string') throw new Error('PCV14.create needs a bundle loaded with load_bundle');
  var random = opts.random || null;
  var meta = { version: E.VERSION, code_version: E.CODE_VERSION, bundle_hash: B.hash };

  function call(app, controls, callOpts) {
    var seed = null, s, coach, r, reuse = callOpts && callOpts.seed !== undefined && callOpts.seed !== null ? callOpts.seed : null;
    try {
      if (!app || !LEVELS[app.level]) return err('level', app && app.level, null);
      if (chaseSpotBlocked(app, controls)) return err('chase_spot', controls.spot, null);
      s = buildSituation(app);
      // a summary made with another bundle is dropped (the cache rebuilds it), never sent: the engine would refuse it
      var stale = [];
      if (s.pitcher.history && s.pitcher.history.bundle_hash !== B.hash) { s.pitcher.history = null; stale.push('pitcher'); }
      if (s.hitter.history && s.hitter.history.bundle_hash !== B.hash) { s.hitter.history = null; stale.push('hitter'); }
      coach = buildCoach(controls, s);
      if (reuse !== null && !(Number.isInteger(reuse) && reuse >= 0 && reuse <= 4294967295)) throw new AdapterError('engine', 'reused seed ' + reuse);
      seed = reuse !== null ? reuse : cryptoSeed(random);
      r = E.call_v14(s, B, seed, coach);
      return { ok: true, seed: seed, situation: s, coach: coach, result: r, display: display(r, B), history_dropped: stale,
        version: meta.version, bundle_hash: meta.bundle_hash };
    } catch (e) {
      if (e instanceof AdapterError) return err(e.code, e.detail, seed);
      return err(classify(e), String((e && e.message) || e), seed);
    }
  }

  // One thrown pitch for the game log (the engine's game_log entry plus what the app logs with it).
  //   pitch = { source: 'engine' | 'manual', pitch, kind, result, aim: { intent, spot } | null, shaken_off: [name], seed }
  function logEntry(app, p) {
    if (!p || (p.source !== 'engine' && p.source !== 'manual')) throw new Error('logEntry: source must be engine or manual');
    if (!KINDS[p.kind]) throw new Error('logEntry: unknown kind ' + p.kind);
    if (!RESULTS[p.result]) throw new Error('logEntry: unknown result ' + p.result);
    if (typeof p.pitch !== 'string' || p.pitch === '') throw new Error('logEntry: pitch name missing');
    if (!app || !app.pitcher || !app.hitter) throw new Error('logEntry: pitcher and hitter needed');
    if (p.shaken_off !== undefined && p.shaken_off !== null && !Array.isArray(p.shaken_off)) throw new Error('logEntry: shaken_off must be a list');
    if (!(Number.isInteger(app.inning) && app.inning >= 1)) throw new Error('logEntry: inning must be a whole number >= 1');
    if (p.source === 'engine' && !(Number.isInteger(p.seed) && p.seed >= 0 && p.seed <= 4294967295)) throw new Error('logEntry: an engine pitch needs its seed');
    var aim = null;
    if (p.aim && p.aim.intent) {
      if (!INTENT_WORDS[p.aim.intent]) throw new Error('logEntry: unknown aim intent ' + p.aim.intent);
      var asp = p.aim.spot === undefined ? null : p.aim.spot;
      if (asp !== null && !ZONE_SPOTS[asp] && !CHASE[asp]) throw new Error('logEntry: unknown aim spot ' + asp);
      aim = { intent: p.aim.intent, spot: asp };
    } else if (p.aim && p.aim.spot) {
      if (!ZONE_SPOTS[p.aim.spot] && !CHASE[p.aim.spot]) throw new Error('logEntry: unknown aim spot ' + p.aim.spot);
      aim = { intent: CHASE[p.aim.spot] ? p.aim.spot : 'strike', spot: CHASE[p.aim.spot] ? null : p.aim.spot };
    }
    var pd = app.pitcher, hi = app.hitter;
    return {
      pitcher_id: idOf(pd.id, 'pitcher-' + (pd.name || 'unknown')), hitter_id: idOf(hi.id, 'slot-' + (lineupSlot(hi.slot) || 'unknown')),
      pitch: p.pitch, kind: p.kind, result: p.result,
      source: p.source, shaken_off: (p.shaken_off || []).slice(), aim: aim, inning: app.inning,
      count: { balls: app.balls, strikes: app.strikes },
      seed: p.source === 'engine' ? p.seed : null,
      engine_version: meta.version, bundle_hash: meta.bundle_hash,
    };
  }

  return { call: call, logEntry: logEntry, meta: meta,
    summarize: function (pitches) { return E.summarize_history(pitches, B); } };
}

return {
  create: create,
  LEVELS: LEVELS, SPOT_WORDS: SPOT_WORDS, INTENT_WORDS: INTENT_WORDS, MSG: MSG, MOSTLY_SHARE: MOSTLY_SHARE,
  // exposed for tests and the screen
  oppGrade: oppGrade, oppGrades: oppGrades, lineupSlot: lineupSlot, grade10: grade10,
  buildSituation: buildSituation, buildCoach: buildCoach, chaseSpotBlocked: chaseSpotBlocked,
  drawPool: drawPool, display: display, classify: classify, callWords: callWords, AdapterError: AdapterError,
};
}));
