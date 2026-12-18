// A3b rule 1(a): does the built module (web/lib/projected_tables.ts, on the web's copy of the bundle) give exactly the
// frozen engine's own explain() chances? A0's check_q2_tables.js, with the module in place of tables.js (same generator,
// same seed 20261217, 3,000 situations by default). Read-only: loads app/engine_v14.js and the bundle, changes nothing.
//   node v14/analytics/a3/check_tables.mjs [situations]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as T from '../../../web/lib/projected_tables.ts';
const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const E = require('../../../app/engine_v14.js');
const root = path.join(__dirname, '..', '..', '..');
const B = E.load_bundle(fs.readFileSync(path.join(root, 'app', 'engine_v14_bundle.json'), 'utf8'));
const BJ = JSON.parse(fs.readFileSync(path.join(root, 'web', 'lib', 'engine_v14_bundle.json'), 'utf8'));

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const N = +(process.argv[2] || 3000);
const r = mulberry(20261217);
const ri = (a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (l) => l[Math.floor(r() * l.length)];
const KINDS = ['FB', 'SI', 'FC', 'SL', 'CB', 'CH'];
const SHAPES = {};
BJ.profiles.forEach((p) => { (SHAPES[p.kind] = SHAPES[p.kind] || new Set()).add(p.tag); });
const RESULTS = ['ball', 'hbp', 'called', 'whiff', 'foul', 'inplay'];
const INTENTS = ['strike', 'chase_up', 'chase_down', 'chase_away'];
const SPOTS = ['up', 'down', 'in', 'away', 'up_in', 'up_away', 'down_in', 'down_away', null];
const HSK = T.HS_KIND;

function slotGroup(slot) {
  const g = BJ.settings.slot_groups;
  if (slot == null) return 'any';
  if (g.top.includes(slot)) return 'top';
  if (g.heart.includes(slot)) return 'heart';
  if (slot >= parseInt(String(g.bottom), 10)) return 'bottom';
  return 'any';
}
function moved(l, gr, hi, lo) { return gr === 4 || gr === 5 ? hi : gr === 1 || gr === 2 ? lo : l; }

let compared = 0, maxDiff = 0, withTerms = 0, withSetup = 0, withProfile = 0, withHist = 0, withToday = 0;
const termIds = new Set();
for (let n = 0; n < N; n++) {
  const hand = pick(['L', 'R']);
  const nA = ri(1, 5);
  const arsenal = [];
  for (let i = 0; i < nA; i++) {
    const kind = pick(KINDS);
    const shapes = [...(SHAPES[kind] || [])];
    arsenal.push({ name: 'P' + i, kind, shape: r() < 0.75 ? pick(shapes) : null, velo: null,
      strike_grade: r() < 0.25 ? null : ri(1, 10), confidence_grade: r() < 0.25 ? null : ri(1, 10) });
  }
  const hid = 'h1';
  // earlier at-bats (other hitters and this one), then the current at-bat replayed so the count matches
  const log = [];
  const nPrev = ri(0, 40);
  for (let i = 0; i < nPrev; i++) {
    const mine = r() < 0.8;
    const a = mine ? pick(arsenal) : { name: 'X', kind: pick(KINDS) };
    log.push({ pitcher_id: mine ? 'p1' : 'p2', hitter_id: 'h' + ri(1, 4), pitch: a.name, kind: a.kind, result: pick(RESULTS),
      source: 'engine', shaken_off: [], aim: r() < 0.7 ? { intent: pick(INTENTS), spot: pick(SPOTS) } : null });
  }
  // ensure the last earlier pitch is not to h1 so the current run starts clean
  log.push({ pitcher_id: 'p2', hitter_id: 'h9', pitch: 'X', kind: 'FB', result: 'inplay', source: 'engine', shaken_off: [] });
  let b = 0, k = 0;
  const cur = ri(0, 5);
  for (let i = 0; i < cur; i++) {
    const a = pick(arsenal);
    let res = pick(['ball', 'called', 'whiff', 'foul']);
    if (res === 'ball' && b === 3) res = 'foul';
    if ((res === 'called' || res === 'whiff') && k === 2) res = 'foul';
    const it = pick(INTENTS);
    log.push({ pitcher_id: r() < 0.9 ? 'p1' : 'p2', hitter_id: hid, pitch: a.name, kind: a.kind, result: res, source: 'engine', shaken_off: [],
      aim: r() < 0.85 ? { intent: it, spot: it === 'strike' ? pick(SPOTS) : (r() < 0.5 ? it : null) } : null });
    if (res === 'ball') b++; else if (res !== 'foul' || k < 2) k++;
  }
  const mismatch = r() < 0.1;
  const count = mismatch ? { balls: ri(0, 3), strikes: ri(0, 2) } : { balls: b, strikes: k };
  const slot = r() < 0.2 ? null : ri(1, 9);
  const g5 = () => (r() < 0.4 ? null : ri(1, 5));
  const og = { contact: g5(), power: g5(), eye: g5() };
  const hHand = pick(['L', 'R', 'S']);
  const s = {
    count, outs: ri(0, 2), bases: { first: r() < 0.4, second: r() < 0.3, third: r() < 0.25 }, inning: ri(1, 6), we_are_home: true, score_diff: ri(-4, 4),
    hitter: { id: hid, hand: hHand, lineup_slot: slot, opp_grades: og, history: null, taps: { late_fastball: false, out_front_offspeed: false, crowds_plate: false } },
    on_deck: null,
    pitcher: { id: 'p1', hand, history: null, arsenal },
    game_log: log, shaken_off_now: [],
  };
  // history summaries built by the engine's own summarize_history (contract 2.3)
  if (r() < 0.5) {
    const hp = [];
    for (let i = 0; i < ri(5, 300); i++) hp.push({ kind: pick(arsenal).kind, count: { balls: ri(0, 3), strikes: ri(0, 2) }, result: pick(RESULTS) });
    s.pitcher.history = E.summarize_history(hp, B);
  }
  if (r() < 0.4) {
    const hh = [];
    for (let i = 0; i < ri(5, 200); i++) hh.push({ kind: pick(KINDS), count: { balls: ri(0, 3), strikes: ri(0, 2) }, result: pick(RESULTS) });
    s.hitter.history = E.summarize_history(hh, B);
  }
  // ---- this script's own reading of the situation into tables.js inputs (independent of the engine's code path)
  const side = (hHand === 'S' || hHand !== hand) ? 'opp' : 'same';
  const lg = slotGroup(slot), G = BJ.groups;
  const groups = { contact: moved(lg, og.contact, G.contact_high, G.contact_low), eye: moved(lg, og.eye, G.eye_high, G.eye_low) };
  const today = {};
  log.forEach((e) => { if (e.pitcher_id === 'p1') { const t = HSK[e.kind]; const d = today[t] || (today[t] = { s: 0, n: 0 }); d.n++; if (e.result !== 'ball' && e.result !== 'hbp') d.s++; } });
  const missed = {};
  log.forEach((e) => { if (e.hitter_id === hid && e.result === 'whiff') missed[HSK[e.kind]] = true; });
  const run = [];
  for (let i = log.length - 1; i >= 0 && log[i].hitter_id === hid; i--) run.unshift(log[i]);
  const last = run[run.length - 1];
  const late = !!last && HSK[last.kind] === 'Fastball' && (last.result === 'whiff' || last.result === 'foul');
  // replayed counts of the current run
  let rb = 0, rk = 0; const rc = [];
  run.forEach((e) => { rc.push({ balls: rb, strikes: rk }); if (e.result === 'ball') rb++; else if (e.result === 'called' || e.result === 'whiff') rk++; else if (e.result === 'foul' && rk < 2) rk++; });
  const replay_ok = rb === count.balls && rk === count.strikes;
  const shapeOf = (e) => { if (e.pitcher_id !== 'p1') return null; const a = arsenal.find((x) => x.name === e.pitch && x.kind === e.kind); return a ? a.shape : null; };
  const mk = (j) => { const e = run[j]; return { kind: e.kind, shape: shapeOf(e), result: e.result, intent: e.aim ? e.aim.intent : null, spot: e.aim ? (e.aim.spot || null) : null, aim: !!e.aim, count: rc[j] }; };
  let prev = null, prev2 = null; const J = run.length;
  if (J >= 1 && run[J - 1].pitcher_id === 'p1') { prev = mk(J - 1); if (J >= 2 && run[J - 2].pitcher_id === 'p1') prev2 = mk(J - 2); }
  const cntS = count.balls + '-' + count.strikes;
  for (const a of arsenal) {
    for (const it of INTENTS) {
      const ex = E.explain(s, B, a.name, it, null);
      const t = HSK[a.kind];
      const mine = T.chances(BJ, a, { cnt: cntS, side, intent: it, groups, pitcherHist: s.pitcher.history, hitterHist: s.hitter.history ? s.hitter.history.all : null,
        today: today[t] || { s: 0, n: 0 }, missed: !!missed[t], late, prev, prev2, replay_ok });
      for (let o = 0; o < 6; o++) maxDiff = Math.max(maxDiff, Math.abs(mine.P[o] - ex.chances[o]));
      const same = JSON.stringify(mine.terms.slice().sort()) === JSON.stringify(ex.setup.terms.slice().sort());
      if (!same) { console.log('TERMS DIFFER', n, a.name, it, mine.terms, ex.setup.terms); process.exit(1); }
      compared++;
      if (ex.setup.terms.length) withTerms++;
      if (ex.setup.terms.some((x) => /^s\d|bonus/.test(x) && !/^platoon|^chase/.test(x))) withSetup++;
      if (ex.setup.terms.some((x) => /^platoon|^chase/.test(x))) withProfile++;
      ex.setup.terms.forEach((x) => termIds.add(x));
      if (s.pitcher.history) withHist++;
      if ((today[t] || { n: 0 }).n > 0) withToday++;
    }
  }
}
console.log(JSON.stringify({ situations: N, calls_compared: compared, max_abs_difference: maxDiff, calls_with_any_term: withTerms,
  calls_with_setup_term: withSetup, calls_with_profile_term: withProfile, distinct_terms_seen: termIds.size,
  calls_with_pitcher_history: withHist, calls_with_today_record: withToday }, null, 1));
console.log(true ? (maxDiff === 0 ? 'PASS: the module gives the engine\'s chances exactly (largest difference 0)' : 'FAIL: largest difference ' + maxDiff) : 'FAIL');
