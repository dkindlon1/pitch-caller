// Job H1 (V1.4 app hookup): tests for app/engine_v14_adapter.js. Fixed seeds; every error path.
//   node app/engine_v14_adapter_test.js
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('./engine_v14.js');
const A = require('./engine_v14_adapter.js');

const B = E.load_bundle(fs.readFileSync(path.join(__dirname, 'engine_v14_bundle.json'), 'utf8'));
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'engine_v14_adapter_app.json'), 'utf8'));
let failures = 0, count = 0;
function test(name, fn) {
  count++;
  // indented, as scripts/run-check.sh counts checks ("  ok   " / "  FAIL ")
  try { const m = fn(); console.log('  ok   ' + name + (m ? ' (' + m + ')' : '')); }
  catch (e) { failures++; console.log('  FAIL ' + name + ': ' + (e && e.message ? e.message : e)); }
}
function assert(c, m) { if (!c) throw new Error(m); }
const clone = (o) => JSON.parse(JSON.stringify(o));
function rngFrom(seed) {   // mulberry32
  let a = seed >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, a) => a[Math.floor(r() * a.length)];
const seq = (start) => { let n = start >>> 0; return () => (n = (n + 2654435761) >>> 0); };
const adapter = (random) => A.create({ engine: E, bundle: B, random: random || seq(7) });
const app = (over) => Object.assign(clone(FIX.app), over || {});
const noCoach = { pitch_around: false, off_today: [], spot: null };

// ------------------------------------------------------------------------------------------------ mappings
test('1 opponent grade 1-3 -> engine 1-5: 1 -> 2, 3 -> 4, 2 / Unknown / blank -> null', () => {
  const cases = [[1, 2], ['1', 2], [3, 4], ['3', 4], [2, null], ['2', null], ['U', null], ['unknown', null], [null, null], [undefined, null], ['', null], [0, null], [4, null]];
  for (const [i, o] of cases) assert(A.oppGrade(i) === o, `oppGrade(${JSON.stringify(i)}) = ${A.oppGrade(i)}, want ${o}`);
  const g = A.oppGrades({ power: 1, contact: 3, eye: 2 });
  assert(g.power === 2 && g.contact === 4 && g.eye === null, JSON.stringify(g));
  const s = A.buildSituation(app({ hitter: { id: 'h-9', hand: 'L', slot: 4, grades: { power: 3, contact: 1, eye: 3 } } }));
  assert(JSON.stringify(s.hitter.opp_grades) === JSON.stringify({ contact: 2, power: 4, eye: 4 }), JSON.stringify(s.hitter.opp_grades));
});

test('2 lineup slot 1-20 from the lineup; none or out of range -> null', () => {
  const cases = [[1, 1], [20, 20], ['7', 7], [0, null], [21, null], [null, null], [undefined, null], ['', null], [3.5, null]];
  for (const [i, o] of cases) assert(A.lineupSlot(i) === o, `lineupSlot(${JSON.stringify(i)}) = ${A.lineupSlot(i)}`);
  const s = A.buildSituation(app({ on_deck: { slot: 12, grades: { power: 1 } } }));
  assert(s.on_deck.lineup_slot === 12 && s.on_deck.opp_grades.power === 2, JSON.stringify(s.on_deck));
  assert(A.buildSituation(app({ on_deck: null })).on_deck === null, 'no on-deck -> null');
});

test('3 arsenal: active pitches only, kinds / shape / velo passed through, grades 1-10', () => {
  const a = app();
  a.pitcher.pitches.push({ name: 'Cutter', kind: 'FC', shape: 'hard', velo: 80, strike_grade: 6, strike_confirmed: true, confidence_grade: 4, active: false });
  const s = A.buildSituation(a);
  assert(s.pitcher.arsenal.length === FIX.app.pitcher.pitches.length, 'inactive pitch left out');
  const fb = s.pitcher.arsenal[0];
  assert(fb.kind === 'FB' && fb.shape === 'rides' && fb.velo === 84 && fb.strike_grade === 6 && fb.confidence_grade === 5, JSON.stringify(fb));
  const ch = s.pitcher.arsenal.find((x) => x.kind === 'CH');
  assert(ch.shape === null && ch.velo === null && ch.confidence_grade === null, 'blank shape / velo / confidence -> null: ' + JSON.stringify(ch));
});

test('4 situation fields: count, outs, bases, inning, home, score, taps, ids', () => {
  const s = A.buildSituation(app({ balls: 2, strikes: 1, outs: 2, bases: [true, false, true], inning: 5, we_are_home: false, us: 3, them: 5,
    taps: { late_fastball: true } }));
  assert(s.count.balls === 2 && s.count.strikes === 1 && s.outs === 2, 'count / outs');
  assert(s.bases.first && !s.bases.second && s.bases.third, 'bases');
  assert(s.inning === 5 && s.we_are_home === false && s.score_diff === -2, 'inning / home / score');
  assert(s.hitter.taps.late_fastball === true && s.hitter.taps.crowds_plate === false, 'taps');
  assert(s.pitcher.id === FIX.app.pitcher.id && s.hitter.id === FIX.app.hitter.id, 'ids');
});

// ------------------------------------------------------------------------------------------------ a call
test('5 a normal call: display model, seed logged, version and bundle hash', () => {
  const r = adapter(() => 123456789).call(app(), noCoach);
  assert(r.ok, JSON.stringify(r.error));
  assert(r.seed === 123456789 && r.result.draw.seed === 123456789, 'seed passed and logged');
  assert(r.version === '1.4.0' && r.bundle_hash === B.hash, 'version / hash');
  const d = r.display;
  assert(typeof d.pitch === 'string' && d.words.length > 0, 'pitch and words');
  assert(typeof d.info.line === 'string' && d.info.line.length > 0, 'reason line in the info view');
  assert(Array.isArray(d.info.notes) && Array.isArray(d.info.close), 'notes, close calls');
  const tot = d.info.close.reduce((t, c) => t + c.share, 0);
  assert(Math.abs(tot - 1) < 1e-9, 'draw shares add to 1: ' + tot);
  return `${d.pitch} / ${d.words}`;
});

test('6 the seed comes from crypto when no random source is given, a whole number 0 .. 2^32-1', () => {
  const ad = A.create({ engine: E, bundle: B });
  const seen = new Set();
  for (let i = 0; i < 20; i++) {
    const r = ad.call(app(), noCoach);
    assert(r.ok && Number.isInteger(r.seed) && r.seed >= 0 && r.seed <= 4294967295, 'seed ' + r.seed);
    seen.add(r.seed);
  }
  assert(seen.size >= 19, 'seeds vary: ' + seen.size);
});

test('6b a reused seed gives the same call; a bad reused seed is refused (round 2)', () => {
  const ad = A.create({ engine: E, bundle: B });
  const r1 = ad.call(app(), noCoach), r2 = ad.call(app(), noCoach, { seed: r1.seed });
  assert(r1.ok && r2.ok && r2.seed === r1.seed && r2.result.draw.seed === r1.seed, 'seed reused: ' + r1.seed + ' / ' + r2.seed);
  assert(JSON.stringify(r2.display) === JSON.stringify(r1.display), 'same call, same info');
  const r3 = ad.call(app(), noCoach, { seed: null });
  assert(r3.ok && Number.isInteger(r3.seed), 'a null seed draws a new one');
  for (const bad of [-1, 1.5, 4294967296, '7']) expectErr(ad.call(app(), noCoach, { seed: bad }), 'engine');
});

test('7 call words: intent and spot in words', () => {
  assert(A.callWords('strike', 'down_away') === 'Strike, down and away', A.callWords('strike', 'down_away'));
  assert(A.callWords('strike', null) === 'Strike', 'strike, no spot');
  assert(A.callWords('chase_down', null) === 'Chase, just below the zone', 'chase down');
  assert(A.callWords('chase_up', null) === 'Chase, above the zone', 'chase up');
  assert(A.callWords('chase_away', null) === 'Chase, off the plate away', 'chase away');
  assert(!/dirt/i.test(Object.values(A.INTENT_WORDS).join(' ')), 'never "in the dirt"');
});

// ------------------------------------------------------------------------------------------------ display rules
function fuzzApp(r) {
  const a = app();
  a.balls = ri(r, 0, 3); a.strikes = ri(r, 0, 2); a.outs = ri(r, 0, 2);
  a.bases = [r() < 0.4, r() < 0.3, r() < 0.25];
  a.inning = ri(r, 1, 7); a.we_are_home = r() < 0.5; a.us = ri(r, 0, 6); a.them = ri(r, 0, 6);
  if (a.inning === 7 && !a.we_are_home && a.them > a.us) a.them = a.us;
  const g3 = () => pick(r, [1, 2, 3, null, 'U']);
  a.hitter = { id: 'h' + ri(r, 1, 4), hand: pick(r, ['L', 'R', 'S']), slot: r() < 0.15 ? null : ri(r, 1, 12), grades: { power: g3(), contact: g3(), eye: g3() } };
  a.on_deck = r() < 0.2 ? null : { slot: ri(r, 1, 12), grades: { power: g3() } };
  const kinds = ['FB', 'SI', 'FC', 'SL', 'CB', 'CH'];
  const n = ri(r, 2, 5);
  a.pitcher = { id: 'p-1', hand: pick(r, ['L', 'R']), pitches: [] };
  for (let i = 0; i < n; i++) a.pitcher.pitches.push({ name: 'P' + i + kinds[i % 6], kind: i === 0 ? 'FB' : pick(r, kinds), shape: null, velo: null,
    strike_grade: ri(r, 1, 10), strike_confirmed: true, confidence_grade: r() < 0.3 ? null : ri(r, 1, 10) });
  const ad = adapter(seq(1));
  a.game_log = [];
  const spots = [null, 'up', 'down', 'in', 'away', 'chase_up', 'chase_down', 'chase_away'];
  const results = ['ball', 'called', 'whiff', 'foul', 'inplay', 'ball', 'called', 'foul'];
  const nl = ri(r, 0, 14);
  for (let i = 0; i < nl; i++) {
    const p = pick(r, a.pitcher.pitches);
    const sp = pick(r, spots);
    const hold = { balls: a.balls, strikes: a.strikes };
    a.balls = ri(r, 0, 3); a.strikes = ri(r, 0, 2);
    a.game_log.push(ad.logEntry(a, { source: pick(r, ['engine', 'manual']), pitch: p.name, kind: p.kind, result: pick(r, results),
      aim: sp ? { intent: sp.startsWith('chase') ? sp : 'strike', spot: sp.startsWith('chase') ? null : sp } : null, seed: 1 }));
    Object.assign(a, hold);
  }
  return a;
}

test('8 the rebuilt draw pool is the engine\'s: the same u picks the same call, and the "too close" sentence is found (3,000 states)', () => {
  const r = rngFrom(20261211);
  let n = 0, mixed = 0, groups = {};
  for (let i = 0; i < 3000; i++) {
    const a = fuzzApp(r);
    const ctl = r() < 0.15 ? { pitch_around: true, off_today: [], spot: null } : r() < 0.15 ? { pitch_around: false, off_today: [], spot: pick(r, ['up', 'down', 'away', 'chase_down']) } : noCoach;
    const res = adapter(seq(i + 1)).call(a, ctl);
    if (!res.ok) { assert(['chase_spot', 'game_over'].includes(res.error.code), 'unexpected error ' + res.error.code + ' ' + res.error.detail); continue; }
    n++;
    const R = res.result;
    groups[R.draw.among] = (groups[R.draw.among] || 0) + 1;
    const pool = A.drawPool(R, B);
    let tot = 0; pool.forEach((c) => (tot += c.weight));
    let pk = pool[pool.length - 1], run = 0;
    for (const c of pool) { run += c.weight; if (run > R.draw.u * tot) { pk = c; break; } }
    assert(pk.pitch === R.call.pitch && pk.intent === R.call.intent, `state ${i}: rebuilt pool picks ${pk.pitch}/${pk.intent}, engine ${R.call.pitch}/${R.call.intent} (${R.draw.among})`);
    assert((pool.length > 1) === R.why.mixed, `state ${i}: pool size ${pool.length} vs mixed ${R.why.mixed}`);
    if (R.why.mixed) {
      mixed++;
      const labels = [];
      const multi = {}; pool.forEach((c) => (multi[c.pitch] = (multi[c.pitch] || 0) + 1));
      pool.forEach((c) => { const l = c.pitch + (multi[c.pitch] > 1 || c.intent !== 'strike' ? { strike: '', chase_up: ' (chase up)', chase_down: ' (chase down)', chase_away: ' (chase away)' }[c.intent] : ''); if (!labels.includes(l)) labels.push(l); });
      const j = labels.length <= 1 ? labels.join('') : labels.slice(0, -1).join(', ') + ' or ' + labels[labels.length - 1];
      assert(R.why.line.includes(j + ": too close to call, mixing so he can't sit on one."), `state ${i}: sentence not found in "${R.why.line}"`);
    }
  }
  assert(n > 2000 && mixed > 300, `enough states: ${n} calls, ${mixed} mixed`);
  for (const g of ['all', 'best_strike', 'starts', 'finishes', 'missed']) assert(groups[g] > 0, 'draw group covered: ' + g + ' ' + JSON.stringify(groups));
  return `${n} calls, ${mixed} mixed, groups ${JSON.stringify(groups)}`;
});

test('9 "Mostly <pitch>" when one call holds 90% or more of the draw; the mixing sentence otherwise', () => {
  const r = rngFrom(99);
  let mostly = 0, mix = 0;
  for (let i = 0; i < 3000 && (mostly < 5 || mix < 5); i++) {
    const res = adapter(seq(i + 11)).call(fuzzApp(r), noCoach);
    if (!res.ok || !res.result.why.mixed) continue;
    const d = res.display, top = Math.max(...d.info.close.map((c) => c.share));
    if (top >= 0.9) {
      mostly++;
      assert(d.info.mostly && d.info.line.includes('Mostly ' + d.info.mostly + '.'), 'Mostly line: ' + d.info.line);
      assert(!d.info.line.includes('too close to call'), 'mixing sentence removed: ' + d.info.line);
      const t = d.info.close.find((c) => c.share === top);
      assert(d.info.mostly.startsWith(t.pitch), `mostly names the top call ${t.pitch}: ${d.info.mostly}`);
    } else {
      mix++;
      assert(d.info.mostly === null && d.info.line.includes('too close to call'), 'mixing sentence kept: ' + d.info.line);
    }
  }
  assert(mostly >= 5 && mix >= 5, `both seen: mostly ${mostly}, mixing ${mix}`);
  return `mostly ${mostly}, mixing ${mix}`;
});

test('10 the runner-up is hidden at the best-strike pick (3-0, 3-1, bases loaded with three balls) and shown elsewhere', () => {
  for (const [b, s, bases] of [[3, 0, [false, false, false]], [3, 1, [true, false, false]], [3, 2, [true, true, true]], [3, 0, [true, true, true]]]) {
    const res = adapter().call(app({ balls: b, strikes: s, bases }), noCoach);
    assert(res.ok && res.display.best_strike, `${b}-${s} best strike`);
    assert(res.result.runner_up !== null, `${b}-${s}: the engine has a runner-up`);
    assert(res.display.info.runner_up === null, `${b}-${s}: runner-up hidden`);
  }
  const res = adapter().call(app({ balls: 1, strikes: 1 }), noCoach);
  assert(res.ok && !res.display.best_strike && res.display.info.runner_up && res.display.info.runner_up.pitch !== res.display.pitch, '1-1: runner-up shown');
});

test('11 a coach chase spot at 2-0 / 3-0 / 3-1 without pitch-around is not sent; the exact message shows', () => {
  let calls = 0;
  const spy = Object.assign({}, E, { call_v14: function () { calls++; return E.call_v14.apply(null, arguments); } });
  const ad = A.create({ engine: spy, bundle: B, random: seq(3) });
  for (const [b, s] of [[2, 0], [3, 0], [3, 1]]) {
    for (const spot of ['chase_up', 'chase_down', 'chase_away']) {
      const res = ad.call(app({ balls: b, strikes: s }), { pitch_around: false, off_today: [], spot });
      assert(!res.ok && res.manual && res.error.code === 'chase_spot', `${b}-${s} ${spot} blocked`);
      assert(res.error.message === "Chase spots aren't allowed here: pick a zone spot or enter the pitch manually.", res.error.message);
      // pitch-around picked but first base occupied: not in force, still blocked
      const r2 = ad.call(app({ balls: b, strikes: s, bases: [true, false, false] }), { pitch_around: true, off_today: [], spot });
      assert(!r2.ok && r2.error.code === 'chase_spot', `${b}-${s} ${spot} with pitch-around ignored: blocked`);
    }
  }
  assert(calls === 0, 'engine never called: ' + calls);
  const ok1 = ad.call(app({ balls: 2, strikes: 0 }), { pitch_around: true, off_today: [], spot: 'chase_away' });
  assert(ok1.ok && calls === 1, 'with pitch-around in force it is sent');
  const ok2 = ad.call(app({ balls: 2, strikes: 1 }), { pitch_around: false, off_today: [], spot: 'chase_down' });
  assert(ok2.ok && ok2.result.call.intent === 'chase_down', '2-1 chase spot sent');
  const ok3 = ad.call(app({ balls: 3, strikes: 0 }), { pitch_around: false, off_today: [], spot: 'down' });
  assert(ok3.ok, 'a zone spot at 3-0 is sent');
});

test('12 coach controls reach the engine: pitch-around, off today, spot, shake-off', () => {
  const ad = adapter();
  const pa = ad.call(app({ balls: 1, strikes: 0 }), { pitch_around: true, off_today: [], spot: null });
  assert(pa.ok && pa.result.why.coach.pitch_around_used && pa.result.call.intent !== 'strike', 'pitch-around: chase only');
  const name = FIX.app.pitcher.pitches[0].name;
  const off = ad.call(app(), { pitch_around: false, off_today: [name], spot: null });
  assert(off.ok && off.result.call.pitch !== name, 'off today');
  const sp = ad.call(app(), { pitch_around: false, off_today: [], spot: 'down_away' });
  assert(sp.ok && sp.result.call.spot === 'down_away' && sp.result.call.spot_source === 'coach', 'coach spot');
  const sh = ad.call(app({ shaken_off_now: [name] }), noCoach);
  assert(sh.ok && sh.result.call.pitch !== name && sh.result.why.coach.shake_off_removed.includes(name), 'shake-off');
});

// ------------------------------------------------------------------------------------------------ error paths
function expectErr(res, code, msgRe) {
  assert(res && res.ok === false && res.manual === true, 'manual entry offered: ' + JSON.stringify(res && res.error));
  assert(res.error.code === code, `code ${res.error.code}, want ${code} (${res.error.detail})`);
  assert(typeof res.error.title === 'string' && res.error.title && typeof res.error.message === 'string' && res.error.message, 'plain title and message');
  if (msgRe) assert(msgRe.test(res.error.message), res.error.message);
}

test('13 level guard: HS and travel only; college and pro levels go to manual entry', () => {
  for (const lv of ['college_d1', 'college_d2', 'college_d3', 'mlb', undefined, '']) expectErr(adapter().call(app({ level: lv }), noCoach), 'level', /College calls stay off/);
  assert(adapter().call(app({ level: 'travel' }), noCoach).ok, 'travel ok');
  assert(adapter().call(app({ level: 'hs' }), noCoach).ok, 'hs ok');
});

test('14 unsupported game length: a 9-inning game goes to manual entry; 7 or unset is fine', () => {
  expectErr(adapter().call(app({ innings: 9 }), noCoach), 'innings', /7-inning/);
  expectErr(adapter().call(app({ innings: 5 }), noCoach), 'innings');
  assert(adapter().call(app({ innings: 7 }), noCoach).ok && adapter().call(app({ innings: null }), noCoach).ok && adapter().call(app({ innings: '' }), noCoach).ok, '7 / unset / blank');
});

test('15 the game is over: home team ahead after the top of the 7th (we are home) or in the bottom (we are away)', () => {
  expectErr(adapter().call(app({ inning: 8, we_are_home: true, us: 5, them: 2 }), noCoach), 'game_over');
  expectErr(adapter().call(app({ inning: 7, we_are_home: false, us: 1, them: 2 }), noCoach), 'game_over');
});

test('16 impossible states: count, outs, inning, bases, home unset, hand', () => {
  expectErr(adapter().call(app({ balls: 4 }), noCoach), 'impossible');
  expectErr(adapter().call(app({ strikes: 3 }), noCoach), 'impossible');
  expectErr(adapter().call(app({ outs: 3 }), noCoach), 'impossible');
  expectErr(adapter().call(app({ inning: 0 }), noCoach), 'impossible');
  expectErr(adapter().call(app({ we_are_home: null }), noCoach), 'impossible');
  expectErr(adapter().call(app({ us: 1.5 }), noCoach), 'impossible');
  const a = app(); a.hitter.hand = 'X'; expectErr(adapter().call(a, noCoach), 'players', /batting side/);
  const b = app(); b.pitcher.hand = 'S'; expectErr(adapter().call(b, noCoach), 'players');
});

test('17 strike grades: an active pitch without a confirmed strike grade goes to manual entry', () => {
  const a = app(); a.pitcher.pitches[1].strike_confirmed = false; expectErr(adapter().call(a, noCoach), 'grades');
  const b = app(); b.pitcher.pitches[0].strike_grade = null; expectErr(adapter().call(b, noCoach), 'grades');
  const c = app(); c.pitcher.pitches[0].strike_grade = 11; expectErr(adapter().call(c, noCoach), 'grades');
  const d = app(); d.pitcher.pitches[1].strike_confirmed = false; d.pitcher.pitches[1].active = false;
  assert(adapter().call(d, noCoach).ok, 'an inactive pitch needs no grade');
});

test('18 no active pitches: manual entry', () => {
  const a = app(); a.pitcher.pitches.forEach((p) => (p.active = false)); expectErr(adapter().call(a, noCoach), 'no_pitches');
  const b = app(); b.pitcher.pitches = []; expectErr(adapter().call(b, noCoach), 'no_pitches');
});

test('19 history summaries: this bundle\'s are sent; another bundle\'s are dropped, never sent', () => {
  const ad = adapter();
  const hp = ad.summarize([{ kind: 'FB', count: { balls: 0, strikes: 0 }, result: 'called' }, { kind: 'SL', count: { balls: 1, strikes: 1 }, result: 'whiff' }]);
  const hh = ad.summarize([{ kind: 'CH', count: { balls: 0, strikes: 1 }, result: 'foul' }]);
  const good = ad.call(app({ history: { pitcher: hp, hitter: hh } }), noCoach);
  assert(good.ok && good.situation.pitcher.history === hp && good.situation.hitter.history === hh && good.history_dropped.length === 0, 'sent');
  const old = Object.assign({}, hp, { bundle_hash: 'old' });
  const r = ad.call(app({ history: { pitcher: old, hitter: Object.assign({}, hh, { bundle_hash: 'old' }) } }), noCoach);
  assert(r.ok && r.situation.pitcher.history === null && r.situation.hitter.history === null, 'dropped');
  assert(r.history_dropped.join() === 'pitcher,hitter', r.history_dropped.join());
});

test('20 any other engine error: a plain message and manual entry, never a throw', () => {
  const boom = Object.assign({}, E, { call_v14: () => { throw new Error('engine_v14: something new'); } });
  const r = A.create({ engine: boom, bundle: B, random: seq(5) }).call(app(), noCoach);
  expectErr(r, 'engine', /Enter the pitch manually/);
  assert(r.seed !== null && r.error.detail.includes('something new'), 'seed and detail kept for the log');
  const boom2 = Object.assign({}, E, { call_v14: () => { throw 'not an Error'; } });
  expectErr(A.create({ engine: boom2, bundle: B, random: seq(5) }).call(app(), noCoach), 'engine');
  expectErr(adapter().call(null, noCoach), 'level');
  const badLog = app(); badLog.game_log = [{ pitcher_id: 'p', hitter_id: 'h', pitch: 'x', kind: 'KN', result: 'ball', source: 'engine' }];
  expectErr(adapter().call(badLog, noCoach), 'engine');
  const badRandom = A.create({ engine: E, bundle: B, random: () => 0.37 }).call(app(), noCoach);
  expectErr(badRandom, 'engine');
  assert(/random source/.test(badRandom.error.detail), 'a random source giving a fraction is refused: ' + badRandom.error.detail);
  const badSpot = adapter().call(app(), { pitch_around: false, off_today: [], spot: 'middle' });
  expectErr(badSpot, 'engine');
});

test('21 every engine error message maps to a code', () => {
  const m = [['engine_v14: the game is already over (home team leading in the top of inning 8)', 'game_over'], ['engine_v14: impossible count', 'impossible'],
    ['engine_v14: impossible outs', 'impossible'], ['engine_v14: we_are_home must be true or false', 'impossible'],
    ['engine_v14: bundle refused: only 7-inning games with plain extra innings are supported', 'innings'],
    ['engine_v14: chase spots at 2-0, 3-0 and 3-1 need pitch-around', 'chase_spot'],
    ['engine_v14: pitcher history summary was made with another bundle (hash x); recompute it with summarize_history', 'history'],
    ['engine_v14: arsenal is empty', 'no_pitches'], ['engine_v14: unknown kind KN for x (FB, SI, FC, SL, CB or CH)', 'roster'],
    ['engine_v14: two arsenal pitches share the name Heater', 'roster'], ['engine_v14: every arsenal pitch needs a name', 'roster'],
    ['engine_v14: hitter hand must be L, R or S', 'players'], ['engine_v14: game_log 3: unknown kind KN', 'engine'], ['engine_v14: something new', 'engine']];
  for (const [t, c] of m) assert(A.classify(new Error(t)) === c, `${t} -> ${A.classify(new Error(t))}`);
  for (const code of Object.keys(A.MSG)) assert(A.MSG[code].title && A.MSG[code].message, 'message for ' + code);
});

// ------------------------------------------------------------------------------------------------ the game log
test('22 every logged pitch carries source, aim, shaken_off, inning, seed, engine version and bundle hash', () => {
  const ad = adapter(() => 42);
  const a = app({ inning: 3, balls: 1, strikes: 2 });
  const r = ad.call(a, noCoach);
  const e = ad.logEntry(a, { source: 'engine', pitch: r.result.call.pitch, kind: r.result.call.kind, result: 'whiff',
    aim: { intent: r.result.call.intent, spot: r.result.call.spot }, shaken_off: ['X'], seed: r.seed });
  for (const k of ['pitcher_id', 'hitter_id', 'pitch', 'kind', 'result', 'source', 'aim', 'shaken_off', 'inning', 'seed', 'engine_version', 'bundle_hash', 'count'])
    assert(k in e, 'field ' + k);
  assert(e.source === 'engine' && e.seed === 42 && e.inning === 3 && e.engine_version === '1.4.0' && e.bundle_hash === B.hash, JSON.stringify(e));
  assert(e.count.balls === 1 && e.count.strikes === 2, 'count before the pitch');
  const m = ad.logEntry(a, { source: 'manual', pitch: 'Fastball', kind: 'FB', result: 'ball', aim: { spot: 'chase_up' }, seed: 99 });
  assert(m.source === 'manual' && m.seed === null && m.aim.intent === 'chase_up' && m.aim.spot === null, 'manual chase aim: ' + JSON.stringify(m.aim));
  const m2 = ad.logEntry(a, { source: 'manual', pitch: 'Fastball', kind: 'FB', result: 'called', aim: { spot: 'up_in' } });
  assert(m2.aim.intent === 'strike' && m2.aim.spot === 'up_in', 'manual zone aim');
  const m3 = ad.logEntry(a, { source: 'manual', pitch: 'Fastball', kind: 'FB', result: 'hbp' });
  assert(m3.aim === null, 'no aim -> null');
  assert(e.shaken_off[0] === 'X', 'shake-offs logged as given');
  for (const bad of [{ source: 'coach', kind: 'FB', result: 'ball' }, { source: 'manual', kind: 'KN', result: 'ball' }, { source: 'manual', kind: 'FB', result: 'cstrike' }]) {
    let threw = false; try { ad.logEntry(a, bad); } catch (x) { threw = true; } assert(threw, 'refused: ' + JSON.stringify(bad));
  }
});

test('23 logged pitches feed the next call (the game log reaches the engine, manual ones included)', () => {
  const ad = adapter();
  const a = app();
  const fb = a.pitcher.pitches[0];
  for (let i = 0; i < 6; i++) a.game_log.push(ad.logEntry(a, { source: i % 2 ? 'manual' : 'engine', pitch: fb.name, kind: fb.kind, result: 'ball', aim: { intent: 'strike', spot: null }, seed: i }));
  const r = ad.call(a, noCoach);
  assert(r.ok && r.situation.game_log.length === 6, 'six entries sent');
  assert(r.result.why.pieces.working_today.kind !== undefined, 'working today read');
  const w = ad.call(a, noCoach).result;   // the fastball kind is 0 for 6 today
  const ex = E.explain(r.situation, B, fb.name, 'strike');
  assert(ex.today && ex.today.pitches === 6, 'today counts the six: ' + JSON.stringify(ex.today));
  return 'working today ' + JSON.stringify(w.why.pieces.working_today);
});

test('24 the adapter never changes the engine\'s call: same situation and seed, same result as calling the engine directly', () => {
  const r = rngFrom(5);
  for (let i = 0; i < 300; i++) {
    const a = fuzzApp(r);
    const res = adapter(() => 1000 + i).call(a, noCoach);
    if (!res.ok) continue;
    const direct = E.call_v14(A.buildSituation(a), B, 1000 + i, noCoach);
    assert(JSON.stringify(direct) === JSON.stringify(res.result), 'state ' + i + ' differs');
  }
});

test('26 a pitch shaken off (or marked off today) and since taken out of the arsenal never blocks the next call', () => {
  const ad = adapter();
  const a = app();
  const cb = a.pitcher.pitches[1];
  a.game_log.push(ad.logEntry(a, { source: 'engine', pitch: a.pitcher.pitches[0].name, kind: 'FB', result: 'ball', aim: { intent: 'strike', spot: null }, shaken_off: [cb.name], seed: 3 }));
  a.shaken_off_now = [cb.name];
  cb.active = false;
  const raw = A.buildSituation(app()); raw.pitcher.arsenal = raw.pitcher.arsenal.filter((x) => x.name !== cb.name);
  raw.game_log = JSON.parse(JSON.stringify(a.game_log)); raw.shaken_off_now = [cb.name];
  let threw = false; try { E.call_v14(raw, B, 1, noCoach); } catch (e) { threw = true; }
  assert(threw, 'control: the engine alone refuses a stale shake-off');
  const r = ad.call(a, { pitch_around: false, off_today: [cb.name], spot: null });
  assert(r.ok, 'call made: ' + JSON.stringify(r.error));
  assert(r.situation.game_log[0].shaken_off.length === 0 && r.situation.shaken_off_now.length === 0 && r.coach.off_today.length === 0, 'stale names dropped');
  // another pitcher's shake-offs are left as logged (the engine checks only this pitcher's)
  const b = app(); b.game_log.push(Object.assign(ad.logEntry(b, { source: 'manual', pitch: 'Slurve', kind: 'SL', result: 'ball', shaken_off: ['Splitter'] }), { pitcher_id: 'p-other' }));
  const r2 = ad.call(b, noCoach);
  assert(r2.ok && r2.situation.game_log[0].shaken_off[0] === 'Splitter', 'other pitcher kept');
  return 'the engine alone refuses that state; the adapter calls';
});

test('27 ids are never blank: a hitter with no database id is "slot-<slot>", a pitcher "pitcher-<name>"; numbers become text', () => {
  const a = app(); a.hitter.id = null; a.pitcher.id = undefined; a.pitcher.name = 'Starter';
  const r = adapter().call(a, noCoach);
  assert(r.ok && r.situation.hitter.id === 'slot-3' && r.situation.pitcher.id === 'pitcher-Starter', JSON.stringify([r.situation && r.situation.hitter.id, r.situation && r.situation.pitcher.id]));
  const e = adapter().logEntry(a, { source: 'manual', pitch: 'Fastball', kind: 'FB', result: 'ball' });
  assert(e.hitter_id === 'slot-3' && e.pitcher_id === 'pitcher-Starter', 'log uses the same ids');
  const b = app(); b.pitcher.id = 42; b.hitter.id = 7;
  const r2 = adapter().call(b, noCoach);
  assert(r2.ok && r2.situation.pitcher.id === '42' && r2.situation.hitter.id === '7', 'numeric ids as text');
  const c = app(); c.hitter.id = ''; c.hitter.slot = null;
  assert(adapter().call(c, noCoach).situation.hitter.id === 'slot-unknown', 'no slot either');
});

test('28 logEntry refuses what would break later calls: bad aim, missing seed on an engine pitch, no pitch name, no pitcher', () => {
  const ad = adapter(), a = app();
  const bad = [{ source: 'manual', pitch: 'Fastball', kind: 'FB', result: 'ball', aim: { intent: 'ball' } },
    { source: 'manual', pitch: 'Fastball', kind: 'FB', result: 'ball', aim: { intent: 'strike', spot: 'middle' } },
    { source: 'manual', pitch: 'Fastball', kind: 'FB', result: 'ball', aim: { spot: 'over there' } },
    { source: 'engine', pitch: 'Fastball', kind: 'FB', result: 'ball' },
    { source: 'engine', pitch: 'Fastball', kind: 'FB', result: 'ball', seed: -1 },
    { source: 'manual', pitch: '', kind: 'FB', result: 'ball' }];
  for (const x of bad) { let t = false; try { ad.logEntry(a, x); } catch (e) { t = true; } assert(t, 'refused: ' + JSON.stringify(x)); }
  let t3 = false; try { ad.logEntry(a, { source: 'manual', pitch: 'Fastball', kind: 'FB', result: 'ball', shaken_off: 'Fastball' }); } catch (e) { t3 = true; }
  let t4 = false; try { ad.logEntry(Object.assign({}, a, { inning: '2' }), { source: 'manual', pitch: 'Fastball', kind: 'FB', result: 'ball' }); } catch (e) { t4 = true; }
  assert(t3 && t4, 'shaken_off a list, inning a whole number');
  let t2 = false; try { ad.logEntry({}, { source: 'manual', pitch: 'Fastball', kind: 'FB', result: 'ball' }); } catch (e) { t2 = /pitcher and hitter/.test(e.message); }
  assert(t2, 'no pitcher: a clear error');
});

test('29 display: the "Mostly" line falls back to the engine\'s own line if its sentence is not there; it never throws', () => {
  const r = adapter().call(app({ balls: 0, strikes: 2 }), noCoach).result;
  const fake = JSON.parse(JSON.stringify(r));
  fake.why.mixed = true; fake.draw.among = 'all';
  fake.draw.close = [{ pitch: 'Fastball', intent: 'strike', value: 0, weight: 1, finishes: [], starts: [], missed: false },
    { pitch: 'Curveball', intent: 'strike', value: 0, weight: 0.05, finishes: [], starts: [], missed: false }];
  fake.why.line = 'Something else entirely.';
  const d = A.display(fake, B);
  assert(d.info.line === 'Something else entirely.' && d.info.mostly === null, 'fallback: ' + d.info.line);
  fake.why.line = "Fastball or Curveball: too close to call, mixing so he can't sit on one.";
  const d2 = A.display(fake, B);
  assert(d2.info.line === 'Mostly Fastball.' && d2.info.mostly === 'Fastball', d2.info.line);
  fake.draw.close[1].weight = 0.2;   // 1 / 1.2 = 83%: not mostly
  assert(A.display(fake, B).info.mostly === null, 'under 90%: mixing kept');
});

test('30 a "$" in a pitch name never garbles the Mostly line; a group sentence after it is dropped with the mixing sentence', () => {
  const r = adapter().call(app({ balls: 0, strikes: 2 }), noCoach).result;
  const fake = JSON.parse(JSON.stringify(r));
  fake.why.mixed = true; fake.draw.among = 'all';
  fake.draw.close = [{ pitch: "Fast$&", intent: 'strike', value: 0, weight: 1, finishes: [], starts: [], missed: false },
    { pitch: "Curve$'", intent: 'chase_down', value: 0, weight: 0.05, finishes: [], starts: [], missed: false }];
  fake.why.line = "Fast$& or Curve$' (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that start a setup.";
  const d = A.display(fake, B);
  assert(d.info.line === 'Mostly Fast$&.', d.info.line);
  const roster = app(); roster.pitcher.pitches[1].name = roster.pitcher.pitches[0].name;
  expectErr(adapter().call(roster, noCoach), 'roster', /no two can share a name/);
  const k = app(); k.pitcher.pitches[2].kind = 'KN'; expectErr(adapter().call(k, noCoach), 'roster');
  assert(adapter().call(app(), { pitch_around: 'yes', off_today: 'Fastball', spot: null }).coach.pitch_around === false, 'pitch_around only when true; off_today a list');
  const nl = app(); nl.game_log = [null]; assert(adapter().call(nl, noCoach).ok, 'a blank log entry is skipped');
});

test('25 create() refuses a missing engine or a bundle not loaded', () => {
  let t1 = false, t2 = false;
  try { A.create({ bundle: B }); } catch (e) { t1 = true; }
  try { A.create({ engine: E, bundle: null }); } catch (e) { t2 = true; }
  assert(t1 && t2, 'refused');
});

console.log(failures ? `${failures} of ${count} FAILED` : `ALL ${count} ADAPTER TESTS PASSED`);
process.exit(failures ? 1 : 0);
