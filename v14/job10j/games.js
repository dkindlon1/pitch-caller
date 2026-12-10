// V1.4 job 10j, measurements 2, 4 and 5: whole games, START's engine against this job's, with job B's flips 5 and 6.
//   node v14/job10j/games.js [--serial] [--tasks 0,1,108] [--out <dir>]
// One part file per task under $PITCHIQ_DATA/fits/v14/job10j/games/parts (or --out); no timestamps inside.
// The game machinery is job 10e's (v14/job10e/games.js): 27 at-bats from an empty log, lib.throwPitch, seed of pitch j of
// at-bat a of game g = 30000000 + 10000 g + 100 a + j, World P (100 games per lineup R / L, 0-0, nobody on, inning 3,
// tie) and World R (job 10e's first 200 accepted shells, ten blocks of 20). Each game is played by START's engine (the
// engine before this job) with no coach choices; on every state every engine of v14/job10j/engines.js is called with the
// same seed and no coach choices (OLD, START, NEW, OLD+5, OLD+6, START+5, START+6, NEW+6).
// Tasks (sets):
//   0-107   'e10'    job 10e's games exactly: tasks 0-17 World P (pitcher 1-9 x lineup R, L), 18-107 World R (pitcher 1-9 x
//                    blocks 0-9); one pitcher per game (id p1), as job 10e.
//   108-119 'alone'  pitcher 10 alone (the test pitcher of app/engine_v14_test.js tests 67-71: Fastball FB, Cutter FC,
//                    Changeup CH, Slider SL; hand R; no tags; id p10): 108-109 World P lineup R, L; 110-119 World R blocks 0-9.
//   120-143 'change' a pitching change: at-bats 1-13 one pitcher, 14-27 the other. Order '10-8' = pitcher 10 then job 10e's
//                    pitcher 8 (Sinker SI drop, Changeup CH fade; id p8); order '8-10' = the reverse. 120-123 World P
//                    (10-8 R, 10-8 L, 8-10 R, 8-10 L); 124-133 World R order 10-8 blocks 0-9; 134-143 World R order 8-10.
//   144-167 'change' (round 5, Drew, Dec 10, ruling 2: a reliever with a four-seam): order '10-2' = pitcher 10 then job
//                    10e's pitcher 2 (Fastball FB, Slider SL, Changeup CH; id p2); '2-10' = the reverse. 144-147 World P
//                    (10-2 R, 10-2 L, 2-10 R, 2-10 L); 148-157 World R order 10-2 blocks 0-9; 158-167 World R order 2-10.
//   The game log keeps each pitch's pitcher_id (lib.throwPitch writes s.pitcher.id).
// Row: [set, world, unit, order, game, ab, ab_pitch, count, pitcher_id, START ck, NEW ck, OLD ck, START among, NEW among,
//       START kind, NEW kind, flags differ (group 2's members START vs NEW), {engine: ck} for OLD+5, OLD+6, START+5, START+6,
//       NEW+6 when the call differs from its own engine's]   (ck = pitch|intent|spot)
// Header counters (each must be 0 except the counts): hard rules on every call of every engine; NEW vs START+5 (whole result,
// code_version and pool_check out); lib.poolOf (revision 19's pool, unchanged since) against START's, NEW's and the flipped engines' own pools,
// lib.poolOf18 against OLD's; NEW's group 2 against the app-kind brake recomputed; a changed call (NEW vs START) whose group
// 2 members are START's; a result that differs from START's while group 2's members are START's.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const wt = require('worker_threads');
const lib = require('../job10e/lib.js');
const X = require('./engines.js');

const N_P_GAMES = 100, N_SHELLS = 200, BLOCK = 20, N_AB = 27, SWITCH_AB = 13;
const N_TASKS = 168;
const MEM_GUARD_BYTES = 48 * Math.pow(2, 30);                              // as v14/job10e/games.js (hitter_data/v14_common.py:38)
const blank = () => ({ contact: null, power: null, eye: null });
const noTaps = () => ({ late_fastball: false, out_front_offspeed: false, crowds_plate: false });
const seedOf = (g, a, j) => 30000000 + 10000 * g + 100 * a + j;            // v14/job10e/games.js
const partName = (t) => 'part_' + String(t).padStart(3, '0') + '.jsonl';
// copied from v14/job10e/games.js (sitP, sitR): requiring that file inside a worker would start its worker code
function sitP(pitcher, hand, a, log) {
  const k = (a % 9) + 1;
  return { count: { balls: 0, strikes: 0 }, outs: 0, bases: { first: false, second: false, third: false }, inning: 3, we_are_home: true,
    score_diff: 0,
    hitter: { id: 'slot-' + k, hand: hand, lineup_slot: k, opp_grades: blank(), history: null, taps: noTaps() },
    on_deck: { lineup_slot: (k % 9) + 1, opp_grades: blank() },
    pitcher: pitcher, game_log: log, shaken_off_now: [] };
}
function sitR(pitcher, pa, log) {
  return { count: { balls: 0, strikes: 0 }, outs: pa.outs,
    bases: { first: pa.bases[0] === '1', second: pa.bases[1] === '1', third: pa.bases[2] === '1' },
    inning: pa.inning, we_are_home: pa.home, score_diff: pa.diff,
    hitter: { id: 'b' + pa.hitter, hand: pa.hand, lineup_slot: pa.slot, opp_grades: blank(), history: null, taps: noTaps() },
    on_deck: pa.next_slot === null ? null : { lineup_slot: pa.next_slot, opp_grades: blank() },
    pitcher: pitcher, game_log: log, shaken_off_now: [] };
}
const P9 = (name, kind, shape) => ({ name, kind, shape: shape || null, velo: null, strike_grade: null, confidence_grade: null });
const PITCHER10 = () => ({ id: 'p10', hand: 'R', history: null, arsenal: [P9('Fastball', 'FB'), P9('Cutter', 'FC'), P9('Changeup', 'CH'), P9('Slider', 'SL')] });
function pitcher8() { const p = X.copy(lib.pitchers()[7].pitcher); p.id = 'p8'; return p; }
function pitcher2() { const p = X.copy(lib.pitchers()[1].pitcher); p.id = 'p2'; return p; }

function taskInfo(t) {
  if (t < 18) return { set: 'e10', world: 'P', pitcher: Math.floor(t / 2) + 1, lineup: t % 2 === 0 ? 'R' : 'L', order: '' };
  if (t < 108) { const i = t - 18; return { set: 'e10', world: 'R', pitcher: Math.floor(i / 10) + 1, block: i % 10, order: '' }; }
  if (t < 110) return { set: 'alone', world: 'P', lineup: t === 108 ? 'R' : 'L', order: '10' };
  if (t < 120) return { set: 'alone', world: 'R', block: t - 110, order: '10' };
  if (t < 124) { const i = t - 120; return { set: 'change', world: 'P', order: i < 2 ? '10-8' : '8-10', lineup: i % 2 === 0 ? 'R' : 'L' }; }
  if (t < 144) { const i = t - 124; return { set: 'change', world: 'R', order: i < 10 ? '10-8' : '8-10', block: i % 10 }; }
  if (t < 148) { const i = t - 144; return { set: 'change', world: 'P', order: i < 2 ? '10-2' : '2-10', lineup: i % 2 === 0 ? 'R' : 'L' }; }
  const i = t - 148;
  return { set: 'change', world: 'R', order: i < 10 ? '10-2' : '2-10', block: i % 10 };
}
// the pitcher of at-bat a (0-26)
function pitcherFor(info) {
  if (info.set === 'e10') { const p = lib.pitchers()[info.pitcher - 1].pitcher; return () => p; }
  const p10 = PITCHER10();
  if (info.set === 'alone') return () => p10;
  const other = info.order.includes('8') ? pitcher8() : pitcher2();
  const [first, second] = info.order.startsWith('10-') ? [p10, other] : [other, p10];
  return (a) => (a < SWITCH_AB ? first : second);
}

function acceptedShells() {                                                 // as v14/job10e/games.js acceptedShells, on START
  const shells = JSON.parse(fs.readFileSync(lib.shellsPath(), 'utf8')).shells;
  const en = X.load(['START']).START;
  const p1 = lib.pitchers()[0].pitcher;
  const idx = [];
  let skipped = 0;
  for (let i = 0; i < shells.length && idx.length < N_SHELLS; i++) {
    let ok = true;
    for (const pa of shells[i].pa) { try { en.E.call_v14(sitR(p1, pa, []), en.B, 0, X.noCoach()); } catch (e) { ok = false; break; } }
    if (ok) idx.push(i); else skipped++;
  }
  if (idx.length < N_SHELLS) throw new Error('only ' + idx.length + ' shells accepted');
  return { idx, skipped };
}

const FLIPPED = ['OLD+5', 'OLD+6', 'START+5', 'START+6', 'NEW+6'];
const BASE_OF = { 'OLD+5': 'OLD', 'OLD+6': 'OLD', 'START+5': 'START', 'START+6': 'START', 'NEW+6': 'NEW' };
function runTask(t, accepted, outDir, run) {
  const info = taskInfo(t);
  const EN = X.load();
  const play = EN.START;
  const pitcherOf = pitcherFor(info);
  const H = { hard_calls: 0, hard_bad: 0, new_vs_start5_differ: 0, pool_bad: 0, brake_bad: 0, changed_same_flags: 0, result_differs_same_flags: 0, states: 0 };
  const ex = { NEW_other_pitcher: null, NEW_other_pitcher_fastball: null, NEW_other_pitcher_fastball_decides: null, START_other_pitcher: null, NEW6_changes: null };
  const rows = [];
  const games = [];
  if (info.world === 'P') {
    for (let g = 0; g < N_P_GAMES; g++) games.push({ g, unit: info.lineup, makeSit: (ab, log) => sitP(pitcherOf(ab), info.lineup, ab, log) });
  } else {
    const shells = JSON.parse(fs.readFileSync(lib.shellsPath(), 'utf8')).shells;
    for (let g = info.block * BLOCK; g < (info.block + 1) * BLOCK; g++) {
      const sh = shells[accepted.idx[g]];
      games.push({ g, unit: g, makeSit: (ab, log) => sitR(pitcherOf(ab), sh.pa[ab], log) });
    }
  }
  // a missed close call whose latest swing at that kind (app kind for NEW, HS kind for START) was against another pitcher
  const HS = { FB: 'F', SI: 'F', FC: 'F', SL: 'SL', CB: 'CB', CH: 'CH' };
  function otherPitcher(s, res, keyOf, fastOnly) {
    const kindOf = Object.fromEntries(s.pitcher.arsenal.map((a) => [a.name, a.kind]));
    const last = {};
    s.game_log.forEach((e) => { if (e.hitter_id === s.hitter.id && (e.result === 'whiff' || e.result === 'foul' || e.result === 'inplay')) last[keyOf(e.kind)] = e; });
    const c = res.draw.close.find((x) => x.missed && (!fastOnly || X.FAST[kindOf[x.pitch]]) && last[keyOf(kindOf[x.pitch])] && last[keyOf(kindOf[x.pitch])].pitcher_id !== s.pitcher.id);
    if (!c) return null;
    return { close_call: c.pitch + '|' + c.intent, by: last[keyOf(kindOf[c.pitch])] };
  }
  const hitterLog = (s) => s.game_log.filter((e) => e.hitter_id === s.hitter.id).map((e) => ({ pitcher_id: e.pitcher_id, pitch: e.pitch, kind: e.kind, result: e.result }));
  games.forEach((gm) => {
    const log = [];
    for (let a = 0; a < N_AB; a++) {
      const s = gm.makeSit(a, log);
      for (let j = 0; ; j++) {
        const seed = seedOf(gm.g, a, j);
        const count = lib.cnt(s);
        const R = {};
        const sNow = X.copy(s);                                                // the state the calls are made on (engines read it only)
        X.NAMES.forEach((n) => { if (n !== 'START') R[n] = EN[n].E.call_v14(sNow, EN[n].B, seed, X.noCoach()); });
        const tp = lib.throwPitch(play, s, seed, X.noCoach());               // plays START's call; s changes after this line
        R.START = tp.res;
        H.states++;
        X.NAMES.forEach((n) => {
          H.hard_calls++;
          if (X.hardBad(count, R[n].call)) H.hard_bad++;
          const pool = n === 'OLD' || n.startsWith('OLD+') ? lib.poolOf18(R[n].draw, EN[n].B) : lib.poolOf(R[n].draw, EN[n].B, R[n].why.game.decided);
          if (JSON.stringify(pool.map((c) => c.pitch + '|' + c.intent)) !== JSON.stringify(R[n].draw.pool_check)) H.pool_bad++;
        });
        if (X.strip(R.NEW) !== X.strip(R['START+5'])) H.new_vs_start5_differ++;
        const br = X.brakeApp(sNow);
        if (R.NEW.draw.close.some((c) => c.missed !== br(c.pitch))) H.brake_bad++;
        const flagsDiffer = X.flagsOf(R.NEW) !== X.flagsOf(R.START);
        if (!flagsDiffer && X.strip(R.NEW) !== X.strip(R.START)) H.result_differs_same_flags++;
        if (X.ck(R.NEW.call) !== X.ck(R.START.call) && !flagsDiffer) H.changed_same_flags++;
        const diff = {};
        FLIPPED.forEach((n) => { if (X.ck(R[n].call) !== X.ck(R[BASE_OF[n]].call)) diff[n] = X.ck(R[n].call); });
        if (!ex.NEW_other_pitcher) { const o = otherPitcher(sNow, R.NEW, (k) => k); if (o) ex.NEW_other_pitcher = { game: gm.g, ab: a + 1, ab_pitch: j + 1, count, pitcher: s.pitcher.id, ...o, hitter_log: hitterLog(sNow), NEW: X.ck(R.NEW.call), NEW6: X.ck(R['NEW+6'].call) }; }
        if (!ex.NEW_other_pitcher_fastball) { const o = otherPitcher(sNow, R.NEW, (k) => k, true); if (o) ex.NEW_other_pitcher_fastball = { game: gm.g, ab: a + 1, ab_pitch: j + 1, count, pitcher: s.pitcher.id, ...o, hitter_log: hitterLog(sNow), NEW_among: R.NEW.draw.among, NEW: X.ck(R.NEW.call), NEW6_among: R['NEW+6'].draw.among, NEW6: X.ck(R['NEW+6'].call) }; }
        if (!ex.NEW_other_pitcher_fastball_decides && R.NEW.draw.among === 'missed') { const o = otherPitcher(sNow, R.NEW, (k) => k, true); if (o) ex.NEW_other_pitcher_fastball_decides = { game: gm.g, ab: a + 1, ab_pitch: j + 1, count, pitcher: s.pitcher.id, ...o, hitter_log: hitterLog(sNow), NEW_among: R.NEW.draw.among, NEW: X.ck(R.NEW.call), NEW6_among: R['NEW+6'].draw.among, NEW6: X.ck(R['NEW+6'].call) }; }
        if (!ex.START_other_pitcher) { const o = otherPitcher(sNow, R.START, (k) => HS[k]); if (o) ex.START_other_pitcher = { game: gm.g, ab: a + 1, ab_pitch: j + 1, count, pitcher: s.pitcher.id, ...o, hitter_log: hitterLog(sNow), START: X.ck(R.START.call), START6: X.ck(R['START+6'].call), NEW: X.ck(R.NEW.call) }; }
        if (!ex.NEW6_changes && diff['NEW+6'] && X.pi(R['NEW+6'].call) !== X.pi(R.NEW.call)) ex.NEW6_changes = { game: gm.g, ab: a + 1, ab_pitch: j + 1, count, pitcher: s.pitcher.id, hitter_log: hitterLog(sNow), NEW: X.ck(R.NEW.call), NEW6: diff['NEW+6'] };
        rows.push([info.set, info.world, gm.unit, info.order, gm.g, a, j + 1, count, s.pitcher.id, X.ck(R.START.call), X.ck(R.NEW.call), X.ck(R.OLD.call),
          R.START.draw.among, R.NEW.draw.among, R.START.call.kind, R.NEW.call.kind, flagsDiffer, diff]);
        if (tp.ended) break;
        lib.tooLong(j);
      }
    }
  });
  const head = Object.assign({ task: t }, info, { run, games: games.length, counters: H, examples: ex });
  fs.writeFileSync(path.join(outDir, partName(t)), JSON.stringify(head) + '\n' + rows.map((x) => JSON.stringify(x)).join('\n') + '\n');
  return rows.length;
}

function main() {
  const argv = process.argv.slice(2);
  const a = {};
  for (let i = 0; i < argv.length; i++) { const k = argv[i].slice(2); if (k === 'serial') a.serial = true; else a[k] = argv[++i]; }
  const outDir = a.out ? a.out : path.join(X.dataDir(), 'games', 'parts');
  fs.mkdirSync(outDir, { recursive: true });
  const tasks = a.tasks ? a.tasks.split(',').map(Number) : Array.from({ length: N_TASKS }, (_, i) => i);
  if (tasks.some((t) => !Number.isInteger(t) || t < 0 || t >= N_TASKS)) throw new Error('tasks are numbered 0-' + (N_TASKS - 1));
  const t0 = Date.now();
  const run = X.runInfo();
  const accepted = tasks.some((t) => taskInfo(t).world === 'R') ? acceptedShells() : null;
  if (a.serial) {
    tasks.forEach((t) => { console.log('task ' + t + ': ' + runTask(t, accepted, outDir, run) + ' states'); });
    console.log('serial run of ' + tasks.length + ' tasks: ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    return;
  }
  const workers = Math.max(1, os.cpus().length - 2);
  const queue = tasks.slice();
  let running = 0, done = 0, failed = null;
  const next = () => {
    if (failed) return;
    while (queue.length && running < workers) {
      const used = os.totalmem() - os.freemem();
      if (used >= MEM_GUARD_BYTES && running > 0) { setTimeout(next, 2000); return; }   // memory guard: wait
      const t = queue.shift();
      running++;
      const w = new wt.Worker(__filename, { workerData: { t, accepted, outDir, run } });
      w.on('message', (m) => { console.log('task ' + t + ': ' + m.n + ' states'); });
      w.on('error', (e) => { failed = e; console.error('task ' + t + ' failed: ' + e.stack); process.exitCode = 1; });
      w.on('exit', () => {
        running--; done++;
        if (done === tasks.length && !failed) console.log('parallel run of ' + tasks.length + ' tasks on ' + workers + ' workers: ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
        next();
      });
    }
  };
  next();
}
if (!wt.isMainThread) {
  const d = wt.workerData;
  wt.parentPort.postMessage({ n: runTask(d.t, d.accepted, d.outDir, d.run) });
} else if (require.main === module) main();
module.exports = { taskInfo, N_TASKS, partName };
