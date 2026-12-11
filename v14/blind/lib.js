// V1.4 blind set (plan step 6): the shared library. It changes no file in the repo.
//
//   loadV14()            the frozen V1.4 engine (app/engine_v14.js) and bundle, after checking both against SUMMARY.md
//   loadV13()            the old engine (app/engine.js, V1.3) with its tables, after checking its sha256
//   sit14(side, j)       the V1.4 situation before pitch j of a side (a team in the field for one game)
//   call14(V, side, j)   V1.4's call there: the pitch it actually draws with its own seeded draw (no coach choices)
//   call13(W, side, j)   V1.3's call there, from the old engine fed the way the app feeds it (see the V1.3 notes below)
//   seedOf(side, j)      the seed both engines draw with (a whole number from the situation's key)
//   show14 / show13      a call in the blind page's one format: { pitch, intent } with intent 'Strike' or 'Chase'
//
// The real pitch carries no aim in HS data. V1.4 gets aim null for every earlier pitch (contract 2.1: no area). V1.3 (whose
// app logs a spot with every pitch) gets the spot 'middle', but under Drew's answer 1 of Dec 10 (option (b)) logged pitches
// stay out of its three spot-based reads: the landing record ("is it landing"), the umpire read and spot usage
// (usage_by_call), as the app keeps chase pitches out of the landing record.
// Grades (Drew's answer 2 of Dec 10): each pitch of a pitcher gets a strike grade from his own earlier HS 2022-2023 games
// (extract.py prior: games dated before this one), see gradeOf. Both engines get the same grade: V1.4 strike_grade, V1.3
// command on its 1-5 scale (linear, 5.5 -> 3). Confidence grade blank (V1.4) and V1.3 grade (stuff) 3, as before.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..', '..');
// SUMMARY.md, "Frozen engine" (round 6): the engine the blind set must use, exactly
const FROZEN = {
  engine_sha256: 'cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee',
  bundle_hash: '74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266',
  bundle_file_sha256: '7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3',
  v13_sha256: '6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165',
  code_version: 'engine_v14 job10m (contract rev 23)',
};
const P = {
  v14: path.join(ROOT, 'app', 'engine_v14.js'),
  bundle: path.join(ROOT, 'app', 'engine_v14_bundle.json'),
  v13: path.join(ROOT, 'app', 'engine.js'),
  v13data: path.join(ROOT, 'app', 'engine_data.json'),
  learn: path.join(ROOT, 'app', 'learn.js'),
};
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function dataDir() {
  if (!process.env.PITCHIQ_DATA) throw new Error('PITCHIQ_DATA is not set');
  return path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'blind');
}

// ---------------------------------------------------------------- the engines
function frozenCheck() {
  const et = fs.readFileSync(P.v14), bt = fs.readFileSync(P.bundle), v13 = fs.readFileSync(P.v13);
  const got = { engine_sha256: sha(et), bundle_hash: JSON.parse(bt.toString('utf8')).hash, bundle_file_sha256: sha(bt), v13_sha256: sha(v13) };
  const bad = Object.keys(got).filter((k) => got[k] !== FROZEN[k]);
  if (bad.length) throw new Error('STOP: not the frozen engine: ' + bad.map((k) => `${k} ${got[k]} (want ${FROZEN[k]})`).join('; '));
  return got;
}
function loadV14() {
  frozenCheck();
  const src = fs.readFileSync(P.v14, 'utf8');
  const mod = { exports: {} };
  new Function('module', 'exports', src)(mod, mod.exports);                  // as app/engine_v14_test.js
  const E = mod.exports;
  if (E.CODE_VERSION !== FROZEN.code_version) throw new Error('STOP: code version ' + E.CODE_VERSION);
  const B = E.load_bundle(fs.readFileSync(P.bundle, 'utf8'));
  if (B.hash !== FROZEN.bundle_hash) throw new Error('STOP: bundle hash ' + B.hash);
  return { E, B };
}
function loadV13() {
  frozenCheck();
  const E = require(P.v13);
  E.init(JSON.parse(fs.readFileSync(P.v13data, 'utf8')));
  const L = require(P.learn);
  return { E, V: E.v08, L };
}

// ---------------------------------------------------------------- sides and situations
const NAME = { FB: 'Fastball', SL: 'Slider', CB: 'Curveball', CH: 'Changeup' };
const COLS = ['pitcher', 'hitter', 'pa', 'inning', 'outs', 'bases', 'diff', 'balls', 'strikes', 'kind', 'result', 'pa_result',
  'slot', 'bats', 'next_slot', 'play'];
function rowOf(side, j) {
  const r = side.pitches[j], o = {};
  COLS.forEach((c, i) => { o[c] = r[i]; });
  return o;
}
const basesOf = (b) => ({ first: b[0] === '1', second: b[1] === '1', third: b[2] === '1' });
const cntOf = (r) => r.balls + '-' + r.strikes;
// the replayed count of this at-bat's earlier pitches (contract 3.2 step 5), from 0-0
function replayCount(side, j) {
  const r = rowOf(side, j);
  let b = 0, k = 0, i0 = j;
  while (i0 > 0 && side.pitches[i0 - 1][2] === r.pa) i0--;
  for (let i = i0; i < j; i++) {
    const x = rowOf(side, i);
    if (x.result === 'ball') b++;
    else if (x.result === 'called' || x.result === 'whiff') k++;
    else if (x.result === 'foul' && k < 2) k++;
  }
  return { b, k, i0 };
}
// a pitcher's arsenal for this game: the kinds that are at least 3% of his pitches that season (v14/replay.py's
// pre-registered rule) plus any kind he throws in this game; in the order fastball, slider, curveball, changeup.
// prep(side) sets pitchers[i].arsenal = [[kind, season average speed or null], ...] once, when a side is loaded.
const SHARE = 0.03, ORDER = { FB: 0, SL: 1, CB: 2, CH: 3 };
function prep(side) {
  const thrown = side.pitchers.map(() => ({}));
  side.pitches.forEach((x) => { thrown[x[0]][x[9]] = true; });
  side.pitchers.forEach((pit, i) => {
    const sk = {};
    pit.season_kinds.forEach(([k, v, sh]) => { sk[k] = { v, sh }; });
    const kinds = Object.keys(ORDER).filter((k) => (sk[k] && sk[k].sh >= SHARE) || thrown[i][k]);
    pit.arsenal = kinds.map((k) => [k, sk[k] ? sk[k].v : null]);
  });
  return side;
}
// whether pitch j can be a blind-set situation (the reason when not)
function eligible(side, j) {
  const r = rowOf(side, j), pit = side.pitchers[r.pitcher];
  const kinds = pit.arsenal.map((a) => a[0]);
  if (kinds.indexOf('FB') < 0) return 'no fastball in his arsenal';
  if (kinds.some((k) => gradeFor(pit, k) === null)) return 'a pitch in his arsenal has no earlier game (no grade)';
  if (kinds.indexOf(r.kind) < 0) return 'the real pitch is not in his arsenal';
  for (let i = 0; i < j; i++) {                                              // every earlier pitch, by any of our pitchers
    const x = rowOf(side, i);
    if (side.pitchers[x.pitcher].arsenal.every((a) => a[0] !== x.kind)) return "an earlier pitch is not in its pitcher's arsenal";
  }
  // the engine refuses a game that is already over (contract 2.1; app/engine_v14.js validate_situation, 7 innings)
  if ((!side.home && r.inning >= 7 && r.diff < 0) || (side.home && r.inning > 7 && r.diff > 0)) return 'the game would already be over in a 7-inning game';
  const rc = replayCount(side, j);
  if (rc.b !== r.balls || rc.k !== r.strikes) return "this at-bat's pitches don't add up to the count";
  for (let i = rc.i0; i < j; i++) if (side.pitches[i][1] !== r.hitter) return 'the hitter changed in the at-bat';
  return null;
}
// ---- grades (Drew, Dec 10, answer 2; flagged under "Decided by the loop")
// His record with kind t from earlier games, [n pitches, O balls, E expected balls from the bundle's base A(count, t)],
// becomes his ball ratio by the contract's own pull (3.2 step 2): rho = 1 + w (O/E - 1), w = n / (n + k_ball), k_ball =
// bundle.k[0]. The contract's grade rule (3.3) r_ball = exp(-g_ball,t (grade - 5.5)) is then solved for the grade:
// grade = 5.5 - ln(rho) / g_ball,t, rounded to a whole number (as a coach enters it) and held to 1-10. No record of that kind
// in an earlier game: no grade (null); such a pitcher's situations are not used (eligible).
const KIND_B = { FB: 'Fastball', SL: 'Slider', CB: 'Curveball', CH: 'Change-Up' };
let BUNDLE = null;
function bundleJson() { if (!BUNDLE) BUNDLE = JSON.parse(fs.readFileSync(P.bundle, 'utf8')); return BUNDLE; }
function gradeOf(rec, kind) {
  if (!rec || !(rec[0] >= 1) || !(rec[2] > 0)) return null;
  const b = bundleJson(), n = rec[0], oe = rec[1] / rec[2];
  const rho = 1 + (n / (n + b.k[0])) * (oe - 1);
  const g = 5.5 - Math.log(rho) / b.grades.g_ball[KIND_B[kind]];
  return Math.max(1, Math.min(10, Math.round(g)));
}
const gradeFor = (pit, kind) => gradeOf((pit.prior || {})[kind], kind);
const command13 = (grade) => (grade === null ? 3 : 1 + ((grade - 1) * 4) / 9);   // 1-10 -> 1-5, 5.5 -> 3
function arsenal14(pit) {
  return pit.arsenal.map(([k, v]) => ({ name: NAME[k], kind: k, shape: null, velo: v === null ? null : v, strike_grade: gradeFor(pit, k), confidence_grade: null }));
}
function sit14(side, j) {
  const r = rowOf(side, j), pit = side.pitchers[r.pitcher];
  const log = [];
  for (let i = 0; i < j; i++) {
    const x = rowOf(side, i);
    log.push({ pitcher_id: 'p' + x.pitcher, hitter_id: 'h' + x.hitter, pitch: NAME[x.kind], kind: x.kind, result: x.result,
      source: 'manual', shaken_off: [], aim: null, inning: x.inning });
  }
  return {
    count: { balls: r.balls, strikes: r.strikes }, outs: r.outs, bases: basesOf(r.bases), inning: r.inning,
    we_are_home: side.home, score_diff: r.diff,
    hitter: { id: 'h' + r.hitter, hand: r.bats, lineup_slot: r.slot !== null && r.slot >= 1 && r.slot <= 20 ? r.slot : null,
      opp_grades: null, history: null },
    on_deck: r.next_slot !== null && r.next_slot >= 1 && r.next_slot <= 20 ? { lineup_slot: r.next_slot, opp_grades: null } : null,
    pitcher: { id: 'p' + r.pitcher, hand: pit.hand, arsenal: arsenal14(pit), history: null },
    game_log: log, shaken_off_now: [],
  };
}
function seedOf(side, j) {
  return parseInt(sha(`v14-blind-seed|${side.key}|${j}`).slice(0, 8), 16) >>> 0;
}
const NO_COACH = () => ({ pitch_around: false, off_today: [], spot: null });
function call14(W, side, j) {
  const s = sit14(side, j), seed = seedOf(side, j);
  const res = W.E.call_v14(JSON.parse(JSON.stringify(s)), W.B, seed, NO_COACH());
  return { pitch: res.call.pitch, kind: res.call.kind, intent: res.call.intent, spot: res.call.spot, seed, code_version: res.code_version };
}
const CHASE14 = { chase_up: true, chase_down: true, chase_away: true };
const show14 = (c) => ({ pitch: c.pitch, intent: CHASE14[c.intent] ? 'Chase' : 'Strike' });
const show13 = (c) => ({ pitch: c.pitch, intent: c.quad === 'chase' ? 'Chase' : 'Strike' });
const showReal = (side, j) => ({ pitch: NAME[rowOf(side, j).kind], intent: null });

// ---------------------------------------------------------------- V1.3, fed the way the app feeds it
// The app's state is rebuilt pitch by pitch from the real pitches, as app/index.src.html record() / nextBatter() /
// startNextInning() / paTable() / makeCall() keep it (lines cited at each step), at logging level 1 (pitch and result:
// no location, contact, read or radar) and with no database (no learned grades, no cross-game hitter seed, no check-in).
// Every real pitch is logged at the spot 'middle'. The pitch's arsenal entry: grade 3, command 3 (blank = 3), feel 0.75 for
// the fastball and 0.65 for the others (the app's new-pitcher template, index.src.html:1679), speed his season average.
const RES13 = { ball: 'ball', called: 'cstrike', whiff: 'whiff', foul: 'foul', inplay: 'play', hbp: 'hbp' };
const Q0 = 'middle';
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function emulate13(W, side, j, wantCall, spotMode) {
  const B13 = spotMode !== 'middle';                                         // option (b) unless asked for the old 'middle' state
  const { E, V, L } = W;
  const g = { pc: {}, bf: {}, conf: {}, land: {}, usage: {}, usageCall: {}, takes: [], know: {}, fam: {}, mm: {}, pa: null, last: null, log: [] };
  const pkOf = (r) => 'p' + r.pitcher;
  const feel = (k) => (k === 'FB' ? 0.75 : 0.65);
  function arsenal(r) {                                                       // index.src.html:205-221 (no learner, no check-in)
    const pk = pkOf(r), pit = side.pitchers[r.pitcher];
    return pit.arsenal.map(([k, v]) => {
      const c = (g.conf[pk] || {})[NAME[k]];
      return E.Pitch({ name: NAME[k], kind: k, grade: 3, command: command13(gradeFor(pit, k)), traits: null, strike_rate: null, strike_ref: null,
        conf: c === undefined ? feel(k) : c, base_conf: feel(k), shape: '', velo: v === null ? 0 : v, height_ft: 6.1,
        ivb: null, hb: null, release_offset_in: [0, 0] });
    });
  }
  const storeConf = (pk, ars) => { const m = (g.conf[pk] = {}); for (const p of ars) m[p.name] = p.conf; };
  const slotKey = (r) => (r.slot !== null ? 's' + r.slot : 'h' + r.hitter);
  const know = (r) => (g.know[slotKey(r)] = g.know[slotKey(r)] || { seen: {} });
  const hk = (r) => 'h' + r.hitter;
  function landToday(pk) { const out = {}, rec = g.land[pk] || {}; for (const [nm, l] of Object.entries(rec)) out[nm] = l; return out; }
  function sinceThrown(r) {                                                   // index.src.html:262-272
    const pk = pkOf(r), out = {}; let i = 0;
    for (let k = g.log.length - 1; k >= 0; k--) {                             // g.log is newest first in the app
      const e = g.log[k];
      if (e.pk !== pk) continue;
      if (!(e.name in out)) out[e.name] = i;
      i++;
    }
    for (const [kd] of side.pitchers[r.pitcher].arsenal) if (!(NAME[kd] in out)) out[NAME[kd]] = i;
    return out;
  }
  function situation(r) {                                                     // index.src.html:273-282 and v08Inputs 315-323
    const pk = pkOf(r), kn = know(r), cnt = cntOf(r), pit = side.pitchers[r.pitcher];
    const m = ((g.mm[pk] || {})[hk(r)]), f = ((g.fam[pk] || {})[hk(r)]);
    return E.Situation({ balls: r.balls, strikes: r.strikes, outs: r.outs, bases: [r.bases[0] === '1', r.bases[1] === '1', r.bases[2] === '1'],
      inning: r.inning, margin: r.diff, pitch_count: g.pc[pk] || 0, batters_faced: g.bf[pk] || 0, level: 'hs',
      same_side: r.bats === 'S' ? false : r.bats === pit.hand, last: g.last, hitter_seen: Object.assign({}, kn.seen),
      usage_this_count: Object.assign({}, g.usage[cnt] || {}), timing: {}, hitter_damage: {},
      landing_today: landToday(pk), since_thrown: sinceThrown(r), pa_log: (g.pa && g.pa.log) ? g.pa.log.map((x) => x.slice()) : [],
      catcher_block: 3, familiar: f ? { FB: f.FB || 0, OS: f.OS || 0 } : {}, matchup: m ? Object.assign({}, m) : {}, crowding: false,
      grades: null, ump_u: V.umpEstimate(g.takes, 'hs', 0), radar: {}, infield_in: false,
      usage_by_call: Object.assign({}, ((g.usageCall[pk] || {})[cnt]) || {}), steal: null, pitch_cap: 105, home: side.home,
      sched_innings: 7, extras_runner: false, look: g.pa ? g.pa.look : null, win: g.pa ? g.pa.win : null });
  }
  // paTable (index.src.html:338-358), run before every pitch as makeCall does; the table is solved only when needed
  function paTable(r, ars, s, solveNow) {
    const pk = pkOf(r);
    if (!g.pa || g.pa.batter !== r.hitter || g.pa.pk !== pk) {
      const s0 = E.Situation(Object.assign({}, s, { balls: 0, strikes: 0, last: null, look: null, win: null }));
      g.pa = { batter: r.hitter, pk, fooled: [], look: null, win: V.winConstants(s0), cls: { FB: 0, OS: 0 }, solve: null, tab: null, tabN: 0 };
    }
    const pa = g.pa, live = Object.assign({}, s, { win: pa.win });
    if (!pa.solve || V.needsResolve(pa.solve.frozen, ars, live)) {
      pa.solve = { sit: L.snapSituation(Object.assign({}, live, { balls: 0, strikes: 0, last: null, look: null })), ars: L.snapArsenal(ars),
        frozen: V.frozenInputs(ars, live), n: (pa.solve ? pa.solve.n : 0) + 1 };
    }
    if ((!pa.look || solveNow) && pa.tabN !== pa.solve.n) {
      const sars = pa.solve.ars.map((x) => E.Pitch(Object.assign({}, x)));
      pa.tab = V.solveTable(sars, E.Situation(Object.assign({}, pa.solve.sit, { win: pa.win })));
      pa.tabN = pa.solve.n;
    }
    if (!pa.look) pa.look = pa.tab.h0.slice();
    return pa.tab;
  }
  let prev = null;
  for (let i = 0; i <= j; i++) {
    const r = rowOf(side, i), pk = pkOf(r);
    if (prev) {
      if (r.pitcher !== prev.pitcher) { g.last = null; g.pa = null; }        // index.src.html:650 (pitching change)
      if (r.inning !== prev.inning) {                                         // startNextInning (index.src.html:604-611)
        const ppk = pkOf(prev);
        g.bf[ppk] = (g.bf[ppk] || 0) + 1;
        const pars = arsenal(prev); for (const p of pars) E.regressConfidence(p); storeConf(ppk, pars);
        g.last = null; g.pa = null;
      } else if (r.pa !== prev.pa && g.pa) {                                  // a new at-bat with no ending pitch logged
        g.pa = null; g.last = null;
      }
    }
    const ars = arsenal(r);
    // makeCall (index.src.html:360-378): situation, paTable, then the call
    let s = situation(r);
    const tab = paTable(r, ars, s, i === j);
    if (i === j) {
      if (!wantCall) return { ars, s: Object.assign({}, situation(r), { look: g.pa.look }) };
      s = Object.assign({}, situation(r), { look: g.pa.look });
      s.b_h = V.leanBh(ars, s, g.pa.fooled);
      const rng = mulberry32(seedOf(side, j));
      const out = E.callV08(ars, s, { exclude: [], tab, rng });
      return { pitch: out.pick.pitch.name, kind: out.pick.pitch.kind, quad: out.pick.quad, prob: out.pick.prob, seed: seedOf(side, j) };
    }
    // record (index.src.html:430-600) for the real pitch: thrown as logged, at the spot 'middle'
    const res = RES13[r.result], p = ars.find((x) => x.name === NAME[r.kind]);
    const cls = E.isOffspeed(p.kind) ? 'OS' : 'FB';
    const sitNow = situation(r);
    const ump = !B13 && (res === 'ball' || res === 'cstrike' || res === 'hbp')
      ? V.takeStats(p, Q0, Object.assign({}, sitNow, { look: g.pa ? g.pa.look : null, ump_u: 0 }), ars) : null;
    g.pc[pk] = (g.pc[pk] || 0) + 1;
    const kn = know(r); kn.seen[p.name] = (kn.seen[p.name] || 0) + 1;
    if (!B13) {                                                               // option (b): no landing record from logged pitches
      g.land[pk] = g.land[pk] || {};
      g.land[pk][p.name] = E.landingRecord(g.land[pk][p.name], !(res === 'ball' || res === 'hbp'), E.expectedStrike(p, Q0, sitNow, ars));
    }
    const uk = cntOf(r); g.usage[uk] = g.usage[uk] || {}; g.usage[uk][p.name] = (g.usage[uk][p.name] || 0) + 1;
    if (!B13) { const uc = (g.usageCall[pk] = g.usageCall[pk] || {}); uc[uk] = uc[uk] || {}; uc[uk][p.name + '|' + Q0] = (uc[uk][p.name + '|' + Q0] || 0) + 1; }
    g.pa.look = V.lookUpdate(g.pa.look || [V.speedToday(p, sitNow), 2.5], p, Q0, sitNow, undefined); g.pa.cls[cls]++;
    if (ump) g.takes.push([res === 'cstrike' ? 1 : 0, ump[0], ump[1]]);
    const hardHit = res === 'play' && ['2B', '3B', 'HR'].includes(r.play);
    const mk = (res === 'whiff' || res === 'cstrike') ? 'succ|' + E.keyKind(p.kind) : hardHit ? 'hard|' + E.keyKind(p.kind) + '|' + Q0 : null;
    if (mk) {
      const m = (g.pa.mm = g.pa.mm || {}); m[mk] = (m[mk] || 0) + 1;
      if (mk.startsWith('succ|')) { const k2 = mk + '|' + Q0; m[k2] = (m[k2] || 0) + 1; }
    }
    (g.pa.log = g.pa.log || []).push([p.name, Q0, res, null, null, null]);
    if (res === 'ball') { const ce = E.ballConfEvent(Q0, undefined); if (ce) E.updateConfidence(p, ce); }
    else if (res === 'whiff' || res === 'cstrike') E.updateConfidence(p, res);
    else if (res === 'play' && hardHit) E.updateConfidence(p, 'hard');
    storeConf(pk, ars);
    g.log.push({ pk, name: p.name });
    g.last = [p.name, Q0, res];
    const nx = i + 1 < side.pitches.length ? rowOf(side, i + 1) : null;
    const paEnd = !nx || nx.pa !== r.pa;
    if (paEnd) {
      const f = ((g.fam[pk] = g.fam[pk] || {})[hk(r)] = (g.fam[pk] || {})[hk(r)] || { FB: 0, OS: 0 });
      f.FB += g.pa.cls.FB; f.OS += g.pa.cls.OS;
      if (g.pa.mm) {
        const mp = (g.mm[pk] = g.mm[pk] || {}), mr = (mp[hk(r)] = mp[hk(r)] || {});
        for (const [k, n] of Object.entries(g.pa.mm)) mr[k] = (mr[k] || 0) + n;
      }
      g.pa = null; g.last = null;
      if (nx && nx.inning === r.inning) {                                     // nextBatter (index.src.html:592-600)
        g.bf[pk] = (g.bf[pk] || 0) + 1;
        const ars2 = arsenal(r); for (const p2 of ars2) E.regressConfidence(p2); storeConf(pk, ars2);
      }
    }
    prev = r;
  }
  throw new Error('emulate13: did not reach pitch ' + j);
}
const call13 = (W, side, j, spotMode) => emulate13(W, side, j, true, spotMode);

// ---------------------------------------------------------------- the spread groups
function groups(side, j) {
  const r = rowOf(side, j), c = cntOf(r);
  const count = c === '0-0' ? 'first pitch' : ['1-0', '2-0', '3-0', '2-1', '3-1'].includes(c) ? "hitter's count"
    : ['0-2', '1-2', '2-2'].includes(c) ? 'two strikes' : c === '3-2' ? '3-2' : 'other (0-1, 1-1)';
  const bases = r.bases === '000' ? 'bases empty' : r.bases === '111' ? 'bases loaded' : 'runners on';
  const inning = r.inning <= 3 ? 'early (1-3)' : r.inning === 4 ? 'middle (4)' : 'late (5+)';
  const a = Math.abs(r.diff);
  const score = a <= 2 ? 'close (0-2 runs)' : a >= 5 ? 'blowout (5+ runs)' : 'in between (3-4 runs)';
  return { count, bases, inning, score };
}
const GROUPS = {
  count: ['first pitch', "hitter's count", 'two strikes', '3-2', 'other (0-1, 1-1)'],
  bases: ['bases empty', 'runners on', 'bases loaded'],
  inning: ['early (1-3)', 'middle (4)', 'late (5+)'],
  score: ['close (0-2 runs)', 'in between (3-4 runs)', 'blowout (5+ runs)'],
};

module.exports = { gradeOf, gradeFor, command13, prep, ROOT, FROZEN, P, sha, dataDir, frozenCheck, loadV14, loadV13, NAME, COLS, rowOf, basesOf, cntOf, replayCount,
  eligible, sit14, seedOf, call14, call13, emulate13, show14, show13, showReal, groups, GROUPS, mulberry32 };
