// V1.4 app data (docs/PLAN_v14_app_hookup_2026-12-11.md, job H2). One file for the browser (window.PCV14Data) and Node.
//   - the two new per-pitch grades: strike grade 1-10 (required to call a game) and confidence 1-10, with the coach's
//     confirmation (Drew, Dec 11, decision 2);
//   - the V1.4 fields every logged pitch carries: source, aim, shaken_off, inning, seed, engine version, bundle hash;
//   - the history summaries (contract 2.3): per pitcher (by kind) and per hitter (all), from earlier games' logged
//     pitches, kept on this device only (the `meta` store, which never syncs) under "v14p:<pitcher id>" / "v14h:<hitter id>",
//     and rebuilt when the engine bundle's hash or any earlier pitch changes. Built at "Get ready for offline", so they
//     travel with the game. A pitcher's summary carries pitcherId, so a purge of his data removes it (app/sync.js).
//     Games marked as charted twice (dupOf) or deleted are left out, as the learner leaves them out.
// The engine and its bundle are not touched: summaries come from EngineV14.summarize_history.
(function (root) {
  'use strict';

  var KINDS = { FB: true, SI: true, FC: true, SL: true, CB: true, CH: true };
  // the game app's result keys (record()) -> the engine's result codes
  var RESULT_OF = { ball: 'ball', cstrike: 'called', whiff: 'whiff', foul: 'foul', play: 'inplay', hbp: 'hbp' };
  var V14_RESULTS = { ball: true, hbp: true, called: true, whiff: true, foul: true, inplay: true };
  var INTENTS = { strike: true, chase_up: true, chase_down: true, chase_away: true };
  var SPOTS = { up: true, down: true, 'in': true, away: true, up_in: true, up_away: true, down_in: true, down_away: true,
    chase_up: true, chase_down: true, chase_away: true };
  var GRADE_KEYS = ['strike_grade', 'confidence_grade'];

  // ---------------------------------------------------------------------------------------------- grades
  // A grade box's value: a whole number 1-10, or "" (blank). Anything else is blank.
  function cleanGrade(v) {
    if (v === '' || v === null || v === undefined) return '';
    var n = Math.round(Number(v));
    return Number.isFinite(Number(v)) && n >= 1 && n <= 10 ? n : '';
  }
  // the fields a new pitch starts with: both boxes blank, not confirmed
  function newPitchGrades() { return { strike_grade: '', confidence_grade: '', strike_confirmed: false }; }
  // a pitch's two boxes, cleaned; strike_confirmed only with a strike grade
  function pitchGrades(d) {
    var s = cleanGrade(d && d.strike_grade), c = cleanGrade(d && d.confidence_grade);
    return { strike_grade: s, confidence_grade: c, strike_confirmed: !!(d && d.strike_confirmed === true && s !== '') };
  }
  // every active pitch has a confirmed strike grade (Drew, Dec 11: a game can't start until then)
  function missingGrades(pitcher) {
    return ((pitcher && pitcher.pitches) || []).filter(function (d) { return d && d.active !== false; })
      .filter(function (d) { var g = pitchGrades(d); return g.strike_grade === '' || !g.strike_confirmed; })
      .map(function (d) { return d.name; });
  }

  // ---------------------------------------------------------------------------------------------- the game log
  // The V1.4 fields of one pitch event, checked. `e` is the adapter's logEntry() output.
  function eventFields(e) {
    if (!e || (e.source !== 'engine' && e.source !== 'manual')) throw new Error('v14 event: source must be engine or manual');
    var aim = null;
    if (e.aim) {
      if (!INTENTS[e.aim.intent]) throw new Error('v14 event: aim intent ' + e.aim.intent);
      var sp = e.aim.spot === undefined ? null : e.aim.spot;
      if (sp !== null && !SPOTS[sp]) throw new Error('v14 event: aim spot ' + sp);
      aim = { intent: e.aim.intent, spot: sp };
    }
    var seed = e.seed === undefined ? null : e.seed;
    if (e.source === 'engine' && !(Number.isInteger(seed) && seed >= 0 && seed <= 4294967295)) throw new Error('v14 event: an engine pitch needs its seed');
    if (e.source === 'manual') seed = null;
    if (typeof e.engine_version !== 'string' || typeof e.bundle_hash !== 'string') throw new Error('v14 event: engine version and bundle hash');
    return { source: e.source, aim: aim, shaken_off: (e.shaken_off || []).map(String), inning: e.inning, seed: seed,
      result14: V14_RESULTS[e.result] ? e.result : null, v14: { engine: e.engine_version, bundle_hash: e.bundle_hash } };
  }

  // ---------------------------------------------------------------------------------------------- history
  // One pitch event -> { kind, count, result } for summarize_history, or null when it can't be read (a play, an old
  // event with no result, an unknown kind). The kind is the pitch actually thrown (a cross-up logs both).
  function historyPitch(ev, kindOfId) {
    if (!ev || (ev.type !== undefined && ev.type !== null && ev.type !== 'pitch')) return null;
    if (ev.legacy) return null;
    // own keys only: a synced event with a name like "constructor" or "__proto__" is skipped, not passed to the engine
    var own = function (o, k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); };
    var result = own(V14_RESULTS, ev.result14) ? ev.result14 : own(RESULT_OF, ev.res) ? RESULT_OF[ev.res] : null;
    if (!result) return null;
    var kind = ev.kind;
    if (ev.thrownId && typeof kindOfId === 'function') { var k2 = kindOfId(ev.thrownId); if (k2) kind = k2; }
    if (!own(KINDS, kind)) return null;
    var m = /^([0-3])-([0-2])$/.exec(String(ev.count || ''));
    if (!m) return null;
    return { kind: kind, count: { balls: +m[1], strikes: +m[2] }, result: result };
  }

  // Which earlier pitches a summary is made of: a fingerprint of every used event's id and last change (updatedAt), so
  // an edit, a delete or an older event pulled from another iPad all rebuild it; kinds (optional, same order) is the kind
  // each was counted as, so a change to a pitch's type in the arsenal (a cross-up reads it) rebuilds it too.
  // FNV-1a over the sorted list.
  function signature(events, kinds) {
    var keys = events.map(function (e, i) { return e.id + '@' + (e.updatedAt || 0) + '@' + (e.ts || 0) + '@' + (kinds ? kinds[i] : ''); }).sort();
    var h = 0x811c9dc5, txt = keys.join('|');
    for (var i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return events.length + '|' + ('00000000' + h.toString(16)).slice(-8);
  }
  var STORE = 'meta';

  function earlier(events, beforeGameId, skip) {
    return events.filter(function (e) { return e.gameId && e.gameId !== beforeGameId && !(skip && skip.has(e.gameId)) && !e.deletedAt; });
  }
  // games charted twice (dupOf) or deleted: left out
  async function skippedGames(D) {
    var out = new Set();
    (await D.all('games', true)).forEach(function (g) { if (g.dupOf || g.deletedAt) out.add(g.id); });
    return out;
  }

  // Build (or reuse) one summary. who: 'pitcher' | 'hitter'. Returns { doc (the cache document), rebuilt }.
  //   D: the PCDB handle; engine: EngineV14; bundle: loaded bundle; opts: { gameId (the current game, left out), kindOfId, cache: Map }
  async function summaryFor(D, engine, bundle, who, id, opts) {
    opts = opts || {};
    var docId = (who === 'pitcher' ? 'v14p:' : 'v14h:') + id;
    var idx = who === 'pitcher' ? 'pitcherId' : 'hitterId';
    // a fixed order (time, then id), so the sums come out the same on every device whatever order the store returns
    var skip = opts.skipGames || await skippedGames(D);
    var evs = earlier(await D.byIndex('events', idx, id), opts.gameId || null, skip).sort(function (a, b) {
      return (a.ts || 0) - (b.ts || 0) || (String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0); });
    var pitches = [], used = [];
    evs.forEach(function (e) { var p = historyPitch(e, opts.kindOfId); if (p) { pitches.push(p); used.push(e); } });
    var sig = signature(used, pitches.map(function (p) { return p.kind; }));
    var have = (opts.cache && opts.cache.get(docId)) || await D.get(STORE, docId);
    if (have && have.kind === 'v14_history' && have.bundle_hash === bundle.hash && have.sig === sig) {
      if (opts.cache) opts.cache.set(docId, have);
      return { doc: have, rebuilt: false };
    }
    var sum = engine.summarize_history(pitches, bundle);
    var doc = { id: docId, kind: 'v14_history', who: who, of: id, bundle_hash: bundle.hash, sig: sig, n: pitches.length,
      pitcherId: who === 'pitcher' ? id : undefined,
      games: Array.from(new Set(used.map(function (e) { return e.gameId; }))).length, summary: sum, builtAt: Date.now() };
    if (doc.pitcherId === undefined) delete doc.pitcherId;
    var put = await D.put(STORE, doc);
    if (opts.cache) opts.cache.set(docId, put);
    return { doc: put, rebuilt: true };
  }

  // every stored summary, for the in-memory cache at start-up
  async function loadAll(D) { return (await D.all(STORE)).filter(function (x) { return x.kind === 'v14_history'; }); }

  // Every summary today's game needs: the staff and the opponent's hitters (and anyone already in the lineup).
  async function refreshAll(D, engine, bundle, ids, opts) {
    var out = { pitchers: 0, hitters: 0, rebuilt: 0, failed: [] };
    var seen = {};
    opts = Object.assign({}, opts, { skipGames: (opts && opts.skipGames) || await skippedGames(D) });
    async function one(who, id) {
      if (!id || seen[who + id]) return;
      seen[who + id] = true;
      // one player's summary failing doesn't stop the others (he plays on without one)
      var d;
      try { d = await summaryFor(D, engine, bundle, who, id, opts); }
      catch (e) { out.failed.push({ who: who, id: id, error: String(e && e.message || e) }); return; }
      if (d.rebuilt) out.rebuilt++;
      out[who === 'pitcher' ? 'pitchers' : 'hitters']++;
    }
    for (var i = 0; i < (ids.pitchers || []).length; i++) await one('pitcher', ids.pitchers[i]);
    for (var j = 0; j < (ids.hitters || []).length; j++) await one('hitter', ids.hitters[j]);
    return out;
  }

  // The summary to send for a call: this bundle's, else null (the adapter also drops a stale one).
  function summaryOf(doc, bundle) {
    return doc && doc.kind === 'v14_history' && doc.bundle_hash === bundle.hash ? doc.summary : null;
  }

  var api = { KINDS: KINDS, RESULT_OF: RESULT_OF, GRADE_KEYS: GRADE_KEYS, cleanGrade: cleanGrade, newPitchGrades: newPitchGrades,
    pitchGrades: pitchGrades, missingGrades: missingGrades, eventFields: eventFields, historyPitch: historyPitch,
    signature: signature, summaryFor: summaryFor, refreshAll: refreshAll, summaryOf: summaryOf, loadAll: loadAll, STORE: STORE };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PCV14Data = api;
}(typeof self !== 'undefined' ? self : this));
