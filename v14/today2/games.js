// Report T2 (today's sizes), prompt section 4: calls each larger size would change in whole games.
//   node v14/today2/games.js [--serial] [--tasks 0,9,17] [--out <dir>]
// One part file per task under $PITCHIQ_DATA/fits/v14/today2/games/parts (or --out); no timestamps inside.
// The games are job 10o's World P and World R (v14/job10o/games.js tasks 0-107, set 'e10'; its taskInfo, sitP, sitR, the
// nine pitchers, the 200 accepted shells, 27 at-bats from an empty log, lib.throwPitch, seed of pitch j of at-bat a of game
// g = 30000000 + 10000 g + 100 a + j). Each game is played by START's engine with START's bundle and no coach choices
// (exactly as job 10o's, whose games START's engine also played). On every state the same engine is asked, with the same
// seed and no coach choices, for its call under each bundle variant (measured, 2x, one-for-one; v14/today2/variants.py).
// Row (one per state): [world, unit, game, ab, ab_pitch, count, bases loaded with three balls (1/0), START ck,
//   measured ck, 2x ck, one ck, measured result equal to START's in every field (1/0), pitcher id]   (ck = pitch|intent|spot)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const wt = require('worker_threads');
const lib = require('../job10e/lib.js');
const C = require('./common.js');

const N_P_GAMES = 100, N_SHELLS = 200, BLOCK = 20, N_AB = 27;
const N_TASKS = 108;                                                        // job 10o's tasks 0-107 (World P 0-17, World R 18-107)
const MEM_GUARD_BYTES = 48 * Math.pow(2, 30);                              // as v14/job10o/games.js
const WORKERS = Math.max(1, os.cpus().length - 2);                          // 24 cores -> 22
const blank = () => ({ contact: null, power: null, eye: null });
const noTaps = () => ({ late_fastball: false, out_front_offspeed: false, crowds_plate: false });
const seedOf = (g, a, j) => 30000000 + 10000 * g + 100 * a + j;            // v14/job10o/games.js
const partName = (t) => 'part_' + String(t).padStart(3, '0') + '.jsonl';
// copied from v14/job10o/games.js taskInfo, tasks 0-107 only (that file is not required: its worker-thread branch would run
// on require inside a worker)
function taskInfo(t) {
  if (t < 18) return { set: 'e10', world: 'P', pitcher: Math.floor(t / 2) + 1, lineup: t % 2 === 0 ? 'R' : 'L', order: '' };
  if (t < 108) { const i = t - 18; return { set: 'e10', world: 'R', pitcher: Math.floor(i / 10) + 1, block: i % 10, order: '' }; }
  throw new Error('task ' + t + ' is not World P / R');
}
// copied from v14/job10o/games.js (sitP, sitR)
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
function acceptedShells(EN) {                                               // as v14/job10o/games.js acceptedShells, on START
  const shells = JSON.parse(fs.readFileSync(lib.shellsPath(), 'utf8')).shells;
  const p1 = lib.pitchers()[0].pitcher;
  const idx = [];
  let skipped = 0;
  for (let i = 0; i < shells.length && idx.length < N_SHELLS; i++) {
    let ok = true;
    for (const pa of shells[i].pa) { try { EN.E.call_v14(sitR(p1, pa, []), EN.B.START, 0, C.noCoach()); } catch (e) { ok = false; break; } }
    if (ok) idx.push(i); else skipped++;
  }
  if (idx.length < N_SHELLS) throw new Error('only ' + idx.length + ' shells accepted');
  return { idx, skipped };
}
const noCv = (r) => JSON.stringify(r);                                      // same engine: every field, code_version included

function runTask(t, accepted, outDir, run) {
  const info = taskInfo(t);
  if (info.set !== 'e10') throw new Error('task ' + t + ' is not World P / R');
  const EN = C.load();
  const startEn = { E: EN.E, B: EN.B.START };
  const pitcher = lib.pitchers()[info.pitcher - 1].pitcher;
  const H = { states: 0, meas_call: 0, meas_any: 0, c2x: 0, cone: 0 };
  const rows = [];
  const games = [];
  if (info.world === 'P') {
    for (let g = 0; g < N_P_GAMES; g++) games.push({ g, unit: info.lineup, makeSit: (ab, log) => sitP(pitcher, info.lineup, ab, log) });
  } else {
    const shells = JSON.parse(fs.readFileSync(lib.shellsPath(), 'utf8')).shells;
    for (let g = info.block * BLOCK; g < (info.block + 1) * BLOCK; g++) {
      const sh = shells[accepted.idx[g]];
      games.push({ g, unit: g, makeSit: (ab, log) => sitR(pitcher, sh.pa[ab], log) });
    }
  }
  games.forEach((gm) => {
    const log = [];
    for (let a = 0; a < N_AB; a++) {
      const s = gm.makeSit(a, log);
      for (let j = 0; ; j++) {
        const seed = seedOf(gm.g, a, j);
        const count = lib.cnt(s);
        const sNow = C.copy(s);
        const rv = {};
        C.SIZES.forEach((z) => { rv[z] = EN.E.call_v14(C.copy(sNow), EN.B[z], seed, C.noCoach()); });
        const tp = lib.throwPitch(startEn, s, seed, C.noCoach());           // plays START's call; s changes after this line
        const ro = tp.res;
        H.states++;
        const same = noCv(ro) === noCv(rv.measured) ? 1 : 0;
        const k = [C.ck(ro.call), C.ck(rv.measured.call), C.ck(rv['2x'].call), C.ck(rv.one.call)];
        if (k[1] !== k[0]) H.meas_call++;
        if (!same) H.meas_any++;
        if (k[2] !== k[0]) H.c2x++;
        if (k[3] !== k[0]) H.cone++;
        const wfr = sNow.bases.first && sNow.bases.second && sNow.bases.third && sNow.count.balls === 3 ? 1 : 0;
        rows.push([info.world, gm.unit, gm.g, a, j + 1, count, wfr, k[0], k[1], k[2], k[3], same, sNow.pitcher.id]);
        if (tp.ended) break;
        lib.tooLong(j);
      }
    }
  });
  const head = Object.assign({ task: t }, info, { run, games: games.length, counters: H });
  fs.writeFileSync(path.join(outDir, partName(t)), JSON.stringify(head) + '\n' + rows.map((x) => JSON.stringify(x)).join('\n') + '\n');
  return rows.length;
}

function main() {
  const argv = process.argv.slice(2);
  const a = {};
  for (let i = 0; i < argv.length; i++) { const k = argv[i].slice(2); if (k === 'serial') a.serial = true; else a[k] = argv[++i]; }
  const outDir = a.out ? a.out : path.join(C.dataDir(), 'games', 'parts');
  fs.mkdirSync(outDir, { recursive: true });
  const tasks = a.tasks ? a.tasks.split(',').map(Number) : Array.from({ length: N_TASKS }, (_, i) => i);
  if (tasks.some((t) => !Number.isInteger(t) || t < 0 || t >= N_TASKS)) throw new Error('tasks are numbered 0-' + (N_TASKS - 1));
  const t0 = Date.now();
  const run = C.runInfo();
  const accepted = tasks.some((t) => taskInfo(t).world === 'R') ? acceptedShells(C.load()) : null;
  if (a.serial) {
    tasks.forEach((t) => { console.log('task ' + t + ': ' + runTask(t, accepted, outDir, run) + ' states'); });
    console.log('serial run of ' + tasks.length + ' tasks: ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    return;
  }
  const queue = tasks.slice();
  let running = 0, done = 0, failed = null;
  const next = () => {
    if (failed) return;
    while (queue.length && running < WORKERS) {
      const used = os.totalmem() - os.freemem();
      if (used >= MEM_GUARD_BYTES && running > 0) { setTimeout(next, 2000); return; }   // memory guard: wait
      const t = queue.shift();
      running++;
      const w = new wt.Worker(__filename, { workerData: { t, accepted, outDir, run } });
      w.on('message', (m) => { console.log('task ' + t + ': ' + m.n + ' states'); });
      w.on('error', (e) => { failed = e; console.error('task ' + t + ' failed: ' + e.stack); process.exitCode = 1; });
      w.on('exit', () => {
        running--; done++;
        if (done === tasks.length && !failed) console.log('parallel run of ' + tasks.length + ' tasks on ' + WORKERS + ' workers: ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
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
module.exports = { N_TASKS, partName };
