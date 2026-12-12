// V1.4 app hookup, job H3: setup and roster rules for the V1.4 calls (plain functions, no screen code, tested in Node).
//   - Levels: high school and travel ball only. College and pro are turned off with a plain message; the V1.3 code for
//     them stays in the app (Drew, Dec 11, decision 1).
//   - Strike grade (required) and confidence (optional), 1 to 10 per pitch. Both are prefilled from the 1-5 boxes the
//     coach already keeps: strike from Command, confidence from Stuff (the formula is the loop's proposal, flagged in
//     SUMMARY.md). A prefill is only a suggestion until the coach confirms it or types his own number; a game can't
//     start until every active pitch of today's staff has a confirmed strike grade (decision 2).
//   - HS and travel games are 7 innings with no extra-innings runner (the frozen bundle is built for that).
//   - appState() builds the adapter's input (app/engine_v14_adapter.js) from the game on screen: lineup slot, the
//     opponent's 1-3 ratings for power, contact and eye, the pitcher's arsenal with its grades.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./v14_data.js'));
  else root.PCV14Game = factory(root.PCV14Data);
}(typeof self !== 'undefined' ? self : this, function (D14) {
  'use strict';

  var LEVELS_ON = ['hs', 'travel'];
  var INNINGS = 7;
  var MSG = {
    level: 'College and pro games are turned off for now: the new calls are built for high school and travel ball. Pick High school or Travel ball in Setup.',
    levelChoice: 'Turned off for now: the new calls are built for high school and travel ball.',
    home: 'Set home or away in Setup: the calls weigh the score late in the game.',
    innings: 'High school and travel games are 7 innings, with no runner on 2nd in extra innings.',
  };

  function isOn(level) { return LEVELS_ON.indexOf(level) >= 0; }
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  // a 1-5 box with a number in it (the same test as the learner's: blank means "not graded")
  function graded5(v) { return v !== '' && v !== null && v !== undefined && isFinite(+v) && +v >= 1 && +v <= 5; }

  // The proposed prefill (flagged): twice the 1-5 grade, so 3 (average) becomes 6, 1 becomes 2 and 5 becomes 10; half
  // steps land on whole numbers (2.5 -> 5). A blank 1-5 box suggests 6, the middle of the scale.
  function prefill(d) {
    d = d || {};
    return { strike: graded5(d.command) ? clamp(Math.round(2 * +d.command), 1, 10) : 6,
      confidence: graded5(d.grade) ? clamp(Math.round(2 * +d.grade), 1, 10) : 6 };
  }
  function confirmed(d) { return !!d && d.strike_confirmed === true && D14.cleanGrade(d.strike_grade) !== ''; }
  // What the two boxes show: his own numbers, or the prefill (marked as such) when a box is blank.
  function shown(d) {
    var pf = prefill(d), s = D14.cleanGrade(d && d.strike_grade), c = D14.cleanGrade(d && d.confidence_grade);
    return { strike: s === '' ? pf.strike : s, strikePrefill: s === '', confidence: c === '' ? pf.confidence : c, confidencePrefill: c === '',
      confirmed: confirmed(d) };
  }
  // The coach accepts what the boxes show: blank boxes take the prefill, and the strike grade counts as confirmed.
  function confirm(d) {
    var v = shown(d);
    d.strike_grade = v.strike; d.confidence_grade = v.confidence; d.strike_confirmed = true;
    return d;
  }
  // The coach types into a box. A strike grade he types himself is confirmed by typing it; one outside 1-10 (or a
  // cleared box) leaves the pitch unconfirmed. Returns false when the number was outside 1-10.
  function setGrade(d, key, raw) {
    if (key !== 'strike_grade' && key !== 'confidence_grade') throw new Error('setGrade: unknown box ' + key);
    var v = D14.cleanGrade(raw), blank = raw === '' || raw === null || raw === undefined;
    d[key] = v;
    if (key === 'strike_grade') d.strike_confirmed = v !== '';
    return blank || v !== '';
  }
  // Confirm every active pitch of one pitcher that isn't confirmed yet. Returns the names confirmed.
  function confirmAll(p) {
    var out = [];
    (p.pitches || []).forEach(function (d) { if (d.active !== false && !confirmed(d)) { confirm(d); out.push(d.name); } });
    return out;
  }

  function listWords(a) { return a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  // Why a V1.4 game can't start (or go on): [] when it can. st: the setup (level, home); staff: today's pitchers.
  function blockers(st, staff) {
    st = st || {};
    if (!isOn(st.level)) return [{ code: 'level', text: MSG.level }];
    var out = [];
    if (st.home !== true && st.home !== false) out.push({ code: 'home', text: MSG.home });
    (staff || []).forEach(function (p) {
      var miss = D14.missingGrades(p);
      if (miss.length) out.push({ code: 'grades', who: p.name || 'A pitcher', id: p.id || null, pitches: miss,
        text: (p.name || 'A pitcher') + ': confirm the strike grade' + (miss.length > 1 ? 's' : '') + ' for ' + listWords(miss) + '.' });
    });
    return out;
  }

  // HS / travel: 7 innings and no extras runner. Changes the setup in place; true when something changed.
  function normalizeSetup(st) {
    if (!st || !isOn(st.level)) return false;
    var ch = false;
    if (st.innings !== null && st.innings !== undefined && st.innings !== '' && +st.innings !== INNINGS) { st.innings = null; ch = true; }
    if (st.extrasRunner) { st.extrasRunner = false; ch = true; }
    return ch;
  }

  // The opponent database's ratings (1 / 2 / 3 or "unknown") for the three the calls read.
  function ratingsOf(rec) {
    var r = (rec && rec.ratings) || {};
    return { power: r.power === undefined ? null : r.power, contact: r.contact === undefined ? null : r.contact, eye: r.eye === undefined ? null : r.eye };
  }
  // The adapter's input from the game on screen.
  //   o: { setup, game, pitcher (staff entry: id, hand, name, pitches), lineup, batter (index), hitterRecord (fn: lineup
  //        entry -> opponent record or null), history: { pitcher, hitter }, taps: { late_fastball, out_front_offspeed,
  //        crowds_plate }, gameLog: [adapter logEntry], shakenNow: [name] }
  function appState(o) {
    var st = o.setup || {}, g = o.game || {}, pd = o.pitcher || {}, lineup = o.lineup || [], n = lineup.length;
    var rec = typeof o.hitterRecord === 'function' ? o.hitterRecord : function () { return null; };
    function hitterAt(i, full) {
      var b = lineup[i]; if (!b) return null;
      var r = rec(b), out = { slot: i + 1, grades: ratingsOf(r) };
      if (full) { out.id = b.hitterId || null; out.hand = b.hand; out.crowds = !!((r && r.crowd) || b.crowd); }
      return out;
    }
    var bi = +g.batter || 0, hit = n ? hitterAt(bi % n, true) : null, taps = o.taps || {};
    return {
      level: st.level, innings: INNINGS, we_are_home: st.home === true ? true : st.home === false ? false : null,
      inning: g.inning, outs: g.outs, balls: g.balls, strikes: g.strikes, bases: (g.bases || [false, false, false]).slice(0, 3).map(Boolean),
      us: +g.us || 0, them: +g.them || 0,
      pitcher: { id: pd.id || null, hand: pd.hand, name: pd.name,
        pitches: (pd.pitches || []).map(function (d) {
          return { name: d.name, kind: d.kind, shape: d.shape, velo: d.velo, strike_grade: d.strike_grade, strike_confirmed: d.strike_confirmed === true,
            confidence_grade: d.confidence_grade, active: d.active !== false };
        }) },
      hitter: hit ? { id: hit.id, hand: hit.hand, slot: hit.slot, grades: hit.grades } : null,
      on_deck: n > 1 ? hitterAt((bi + 1) % n, false) : null,
      history: o.history || { pitcher: null, hitter: null },
      // crowds the plate: the coach's tap today, or the flag already on the hitter's record
      taps: { late_fastball: !!taps.late_fastball, out_front_offspeed: !!taps.out_front_offspeed, crowds_plate: !!taps.crowds_plate || !!(hit && hit.crowds) },
      game_log: (o.gameLog || []).filter(Boolean),
      shaken_off_now: (o.shakenNow || []).slice(),
    };
  }

  return { LEVELS_ON: LEVELS_ON, INNINGS: INNINGS, MSG: MSG, isOn: isOn, prefill: prefill, confirmed: confirmed, shown: shown, confirm: confirm,
    setGrade: setGrade, confirmAll: confirmAll, blockers: blockers, normalizeSetup: normalizeSetup, ratingsOf: ratingsOf, appState: appState };
}));
