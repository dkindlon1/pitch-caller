// V1.4 job 10f, after review 1 and 2 (finding 3): what the pooling does for pitchers WITH shape tags.
//   node v14/job10f/tagged.js --engine app/engine_v14.js --old-bundle <job 10g bundle> --bundle app/engine_v14_bundle.json
//   -> v14/job10f/tagged.txt   (nothing else is written; read-only on the engine and both bundles)
// The test file's generator gives every pitch `shape: null`, so threeball.js could not touch a tag pair. This script has its
// own generator (its own mulberry32 stream, seed 20261208): most arsenal pitches carry a shape tag taken from the tags the
// bundle's setup 6 tag pairs use, and the current at-bat's log is built so it replays exactly to the situation's count
// (balls and strikes in a random order, extra fouls only at two strikes). Earlier at-bats of other hitters by the same
// pitcher are finished at-bats. 6,000 situations: 1,000 at 3-0, 1,000 at 3-1 and 400 at each of the other ten counts. Each is
// called with no coach choices and its own seed, once with the old bundle and once with the new, on the same engine file.
// Measured: changed calls (pitch, intent or spot) overall and per count; old kind -> new kind; the mix of kinds and intents
// on each side; whether the new call was in the old close list; for every changed call, whether a setup 6 tag-pair term
// applies to the old call, the new call, or any pitch and intent of the arsenal; situations where no tag-pair term applies
// to any pitch and intent must give the same whole result; hard rules at 3-0, 3-1 (no chase) and 2-0, 3-0, 3-1 (intent
// strike, no spot) on both sides.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const lib = require('../job10e/lib.js');

const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) {
  if (!argv[i].startsWith('--') || i + 1 >= argv.length) throw new Error('usage: --engine F --old-bundle F --bundle F');
  A[argv[i].slice(2)] = argv[i + 1];
}
['engine', 'old-bundle', 'bundle'].forEach((k) => { if (!A[k]) throw new Error('--' + k + ' is required'); });
const fileSha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const OLD = lib.loadEngine(A.engine, A['old-bundle'], 'on');
const NEW = lib.loadEngine(A.engine, A.bundle, 'on');
const copy = (x) => JSON.parse(JSON.stringify(x));
const strip = (res) => { const o = copy(res); delete o.bundle_hash; return JSON.stringify(o); };

// ---------------------------------------------------------------- own random numbers (mulberry32, written out here)
function rngFrom(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SEED = 20261208;
const r = rngFrom(SEED);
const ri = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (a) => a[Math.floor(r() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// the shape tags the bundle's setup 6 tag pairs use, per kind
const SHAPES = {};
NEW.B.setups.filter((t) => t.number === 6 && t.kind === 'bonus').forEach((t) => t.pairs.forEach((q) => [q.setup, q.payoff].forEach((tg) => {
  if (!tg) return;
  const [k, sh] = [tg.slice(0, tg.indexOf(' ')), tg.slice(tg.indexOf(' ') + 1)];
  (SHAPES[k] = SHAPES[k] || new Set()).add(sh);
})));
Object.keys(SHAPES).forEach((k) => { SHAPES[k] = [...SHAPES[k]].sort(); });
const KINDS = ['FB', 'SI', 'FC', 'SL', 'CB', 'CH'];
const NAME = { FB: 'Four-seam', SI: 'Sinker', FC: 'Cutter', SL: 'Slider', CB: 'Curveball', CH: 'Changeup' };
const INTENTS = ['strike', 'chase_up', 'chase_down', 'chase_away'];
const ZONE_SPOTS = ['up', 'down', 'in', 'away', 'up_in', 'up_away', 'down_in', 'down_away'];
const SHAPE_SHARE = 0.85;

function arsenal() {
  const n = ri(3, 5);
  const ks = shuffle(KINDS.slice()).slice(0, n);
  if (!ks.some((k) => k === 'FB' || k === 'SI' || k === 'FC')) ks[0] = pick(['FB', 'SI', 'FC']);
  return ks.map((k) => ({ name: NAME[k], kind: k, shape: r() < SHAPE_SHARE ? pick(SHAPES[k]) : null,
    velo: r() < 0.5 ? null : 60 + ri(0, 30), strike_grade: r() < 0.3 ? null : ri(1, 10), confidence_grade: r() < 0.3 ? null : ri(1, 10) }));
}
function aim() {
  const it = r() < 0.7 ? 'strike' : pick(INTENTS.slice(1));
  return { intent: it, spot: it === 'strike' ? (r() < 0.25 ? null : pick(ZONE_SPOTS)) : null };
}
// a result sequence that ends exactly at balls-strikes (not finished): balls and strikes in a random order, fouls at 2 strikes
function sequenceTo(b, s) {
  const seq = shuffle([...Array(b).fill('B'), ...Array(s).fill('S')]);
  const out = [];
  let k = 0;
  seq.forEach((x) => {
    if (x === 'B') out.push('ball');
    else { out.push(k < 2 && r() < 0.35 ? 'foul' : pick(['called', 'whiff'])); k++; }
    if (k === 2 && r() < 0.3) for (let f = ri(1, 2); f > 0; f--) out.push('foul');
  });
  return out;
}
// a finished at-bat for an earlier hitter
function finishedAtBat() {
  let b = 0, s = 0;
  const out = [];
  for (;;) {
    const x = r();
    if (x < 0.36) { out.push('ball'); if (++b === 4) return out; }
    else if (x < 0.37) { out.push('hbp'); return out; }
    else if (x < 0.50) { out.push('called'); if (++s === 3) return out; }
    else if (x < 0.60) { out.push('whiff'); if (++s === 3) return out; }
    else if (x < 0.80) { out.push('foul'); if (s < 2) s++; }
    else { out.push('inplay'); return out; }
  }
}
function replayCount(log, hid) {                                   // check: the log of this at-bat gives back the count
  let b = 0, s = 0;
  log.filter((e) => e.hitter_id === hid).forEach((e) => {
    if (e.result === 'ball') b++; else if (e.result === 'called' || e.result === 'whiff') s++; else if (e.result === 'foul' && s < 2) s++;
  });
  return `${b}-${s}`;
}
function situation(b, s) {
  const ars = arsenal();
  const hid = 'h' + ri(1, 9);
  const log = [];
  const inning = ri(1, 6);                                       // inning 7 can be over (app/engine_v14.js validate_situation)
  const prior = ri(0, 6);
  let last = null;
  for (let i = 0; i < prior; i++) {
    let h;
    do { h = 'h' + ri(1, 9); } while (h === hid || h === last);
    last = h;
    finishedAtBat().forEach((res) => { const a = pick(ars); log.push({ pitcher_id: 'p1', hitter_id: h, pitch: a.name, kind: a.kind, result: res,
      source: 'engine', shaken_off: [], aim: aim(), inning: Math.max(1, inning - (prior - i > 3 ? 1 : 0)) }); });
  }
  sequenceTo(b, s).forEach((res) => { const a = pick(ars); log.push({ pitcher_id: 'p1', hitter_id: hid, pitch: a.name, kind: a.kind, result: res,
    source: 'engine', shaken_off: [], aim: aim(), inning }); });
  const g5 = () => (r() < 0.4 ? null : ri(1, 5));
  const st = {
    count: { balls: b, strikes: s }, outs: ri(0, 2), bases: { first: r() < 0.35, second: r() < 0.25, third: r() < 0.2 },
    inning, we_are_home: r() < 0.5, score_diff: ri(-4, 4),
    hitter: { id: hid, hand: pick(['L', 'R', 'S']), lineup_slot: r() < 0.15 ? null : ri(1, 9), opp_grades: { contact: g5(), power: g5(), eye: g5() },
      history: null, taps: { late_fastball: false, out_front_offspeed: false, crowds_plate: false } },
    on_deck: r() < 0.2 ? null : { lineup_slot: ri(1, 9), opp_grades: { contact: g5(), power: g5(), eye: g5() } },
    pitcher: { id: 'p1', hand: pick(['L', 'R']), history: null, arsenal: ars },
    game_log: log, shaken_off_now: [],
  };
  if (replayCount(log, hid) !== `${b}-${s}`) throw new Error('the at-bat log does not give back the count');
  return st;
}

// ---------------------------------------------------------------- the run
const PLAN = [];
for (let b = 0; b <= 3; b++) for (let s = 0; s <= 2; s++) PLAN.push([b, s, (b === 3 && s <= 1) ? 1000 : 400]);
const items = [];
PLAN.forEach(([b, s, n]) => { for (let i = 0; i < n; i++) items.push({ count: `${b}-${s}`, s: situation(b, s), seed: Math.floor(r() * 4294967296) }); });

const isTagTerm = (id) => /^s6_/.test(id) && id.indexOf('.') >= 0;
const tagTermsOf = (en, s, pitch, intent) => en.E.explain(copy(s), en.B, pitch, intent).setup.terms.filter(isTagTerm);
const COUNTS = PLAN.map((p) => `${p[0]}-${p[1]}`);
const per = Object.fromEntries(COUNTS.map((c) => [c, { n: 0, changed: 0, tagged_arsenal: 0, any_term: 0 }]));
const swaps = {}, mixOld = {}, mixNew = {}, intOld = {}, intNew = {};
let changed = 0, kindChanged = 0, sameKindOther = 0, newInOldClose = 0, oldInNewClose = 0, termOnCall = 0, termAnywhere = 0;
let noTermSits = 0, noTermChanged = 0, shapedPitches = 0, allPitches = 0;
const hard = [];
const inc = (o, k) => { o[k] = (o[k] || 0) + 1; };
const kindOf = (s, nm) => s.pitcher.arsenal.find((a) => a.name === nm).kind;
const CHASE = ['chase_up', 'chase_down', 'chase_away'];
items.forEach((it) => {
  const ro = OLD.E.call_v14(copy(it.s), OLD.B, it.seed, lib.noCoach());
  const rn = NEW.E.call_v14(copy(it.s), NEW.B, it.seed, lib.noCoach());
  const c = it.count, P = per[c];
  P.n++;
  it.s.pitcher.arsenal.forEach((a) => { allPitches++; if (a.shape) shapedPitches++; });
  if (it.s.pitcher.arsenal.some((a) => a.shape)) P.tagged_arsenal++;
  [['old', ro], ['new', rn]].forEach(([side, x]) => {
    if ((c === '3-0' || c === '3-1') && CHASE.includes(x.call.intent)) hard.push(`${side} ${c}: chase ${x.call.intent}`);
    if ((c === '2-0' || c === '3-0' || c === '3-1') && (x.call.intent !== 'strike' || x.call.spot !== null)) hard.push(`${side} ${c}: ${x.call.intent} ${x.call.spot}`);
  });
  inc(mixOld, kindOf(it.s, ro.call.pitch)); inc(mixNew, kindOf(it.s, rn.call.pitch));
  inc(intOld, ro.call.intent); inc(intNew, rn.call.intent);
  // does a tag-pair term apply to any pitch and intent of the arsenal (old bundle's terms; the ids are the same in both)
  let any = false;
  for (const a of it.s.pitcher.arsenal) { for (const iv of INTENTS) { if (tagTermsOf(OLD, it.s, a.name, iv).length) { any = true; break; } } if (any) break; }
  if (any) P.any_term++;
  else { noTermSits++; if (strip(ro) !== strip(rn)) noTermChanged++; }
  const ch = ro.call.pitch !== rn.call.pitch || ro.call.intent !== rn.call.intent || ro.call.spot !== rn.call.spot;
  if (!ch) return;
  changed++; P.changed++;
  const ko = kindOf(it.s, ro.call.pitch), kn = kindOf(it.s, rn.call.pitch);
  if (ko !== kn) { kindChanged++; inc(swaps, `${ko} -> ${kn}`); } else { sameKindOther++; inc(swaps, `${ko} -> ${kn} (same kind: intent or spot)`); }
  if (ro.draw.close.some((x) => x.pitch === rn.call.pitch && x.intent === rn.call.intent)) newInOldClose++;
  if (rn.draw.close.some((x) => x.pitch === ro.call.pitch && x.intent === ro.call.intent)) oldInNewClose++;
  if (tagTermsOf(OLD, it.s, ro.call.pitch, ro.call.intent).length || tagTermsOf(NEW, it.s, rn.call.pitch, rn.call.intent).length) termOnCall++;
  if (any) termAnywhere++;
});

// ---------------------------------------------------------------- output
const N = items.length;
const pc = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : 'n/a');
const L = [];
L.push(`V1.4 job 10f, tagged.js: pitchers WITH shape tags, today's engine, old bundle against new (read-only).`);
L.push(`engine ${NEW.E.CODE_VERSION} sha256 ${fileSha(A.engine)}; old bundle ${OLD.B.hash}; new bundle ${NEW.B.hash}`);
L.push(`generator: own mulberry32 stream, seed ${SEED}; ${N} situations (1000 at 3-0, 1000 at 3-1, 400 at each other count); no coach choices`);
L.push(`shape tags: ${shapedPitches} of ${allPitches} arsenal pitches (${pc(shapedPitches, allPitches)}); each at-bat log replays to its count: checked for all ${N}`);
L.push('');
L.push(`changed calls (pitch, intent or spot): ${changed} of ${N} (${pc(changed, N)})`);
L.push('count | situations | changed | share | a tag-pair term applies to some pitch and intent');
COUNTS.forEach((c) => { const P = per[c]; L.push(`${c} | ${P.n} | ${P.changed} | ${pc(P.changed, P.n)} | ${P.any_term}`); });
L.push('');
L.push(`direction: pitch kind changed in ${kindChanged} of ${changed}; same kind (intent or spot only) ${sameKindOther}`);
Object.entries(swaps).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).forEach(([k, v]) => L.push(`  ${k}: ${v}`));
L.push(`new call was in the old close list: ${newInOldClose} of ${changed}; old call is in the new close list: ${oldInNewClose} of ${changed}`);
L.push('mix of called kinds, old -> new (share of all calls):');
KINDS.forEach((k) => L.push(`  ${k}: ${mixOld[k] || 0} (${pc(mixOld[k] || 0, N)}) -> ${mixNew[k] || 0} (${pc(mixNew[k] || 0, N)})`));
L.push('mix of intents, old -> new:');
INTENTS.forEach((k) => L.push(`  ${k}: ${intOld[k] || 0} (${pc(intOld[k] || 0, N)}) -> ${intNew[k] || 0} (${pc(intNew[k] || 0, N)})`));
L.push('');
const okTerm = termAnywhere === changed;
const okNo = noTermChanged === 0;
const okHard = hard.length === 0;
L.push(`${okTerm ? 'ok  ' : 'FAIL'} every changed call has a setup 6 tag-pair term on some pitch and intent of the arsenal: ${termAnywhere} of ${changed} (on the old or the new call itself: ${termOnCall} of ${changed})`);
L.push(`${okNo ? 'ok  ' : 'FAIL'} situations with no tag-pair term on any pitch and intent give the same whole result: ${noTermSits - noTermChanged} of ${noTermSits}`);
L.push(`${okHard ? 'ok  ' : 'FAIL'} hard rules on both sides (3-0 and 3-1: no chase; 2-0, 3-0, 3-1: intent strike, no spot): ${2 * (per['2-0'].n + per['3-0'].n + per['3-1'].n)} calls, ${hard.length} broken${hard.length ? ': ' + hard.slice(0, 5).join('; ') : ''}`);
fs.writeFileSync(path.join(__dirname, 'tagged.txt'), L.join('\n') + '\n');
console.log(L.join('\n'));
if (!(okTerm && okNo && okHard)) process.exitCode = 1;
