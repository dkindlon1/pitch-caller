// V1.4 job 10k, measurement 2: whole games, plain (World P) and real (World R), START's engine against this job's.
//   node v14/job10k/games.js [--serial] [--tasks 0,10,20] [--out <dir>]
// One part file per task under $PITCHIQ_DATA/fits/v14/job10k/games/parts (or --out); no timestamps inside.
// The games are job 10e's (v14/job10e/games.js), as v14/job10j/games.js tasks 0-107 play them: 27 at-bats from an empty
// log, lib.throwPitch, seed of pitch j of at-bat a of game g = 30000000 + 10000 g + 100 a + j; tasks 0-17 World P
// (pitcher 1-9 x lineup R, L; 100 games each, 0-0, nobody on, inning 3, tie), tasks 18-107 World R (pitcher 1-9 x blocks
// 0-9 of job 10e's first 200 accepted shells, 20 games a block); one pitcher per game (id p1). Each game is played by
// START's engine with no coach choices; on every state NEW is called with the same seed and no coach choices.
// Row (one per state): [world, unit, game, ab, ab_pitch, count, START ck, NEW ck, call differs, draw differs,
//   other field differs, label differs, label is the setup 4 rewording or the same, third-or-later off-speed in a row,
//   START label, NEW label]   (ck = pitch|intent|spot; the two labels only when they differ, else null)
// Header counters: states, hard-rule breaks on both engines' calls, and the sums of the row's flags.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const wt = require('worker_threads');
const lib = require('../job10e/lib.js');
const X = require('./engines.js');

const N_P_GAMES = 100, N_SHELLS = 200, BLOCK = 20, N_AB = 27;
const N_TASKS = 108;
const MEM_GUARD_BYTES = 48 * Math.pow(2, 30);                              // as v14/job10e/games.js (hitter_data/v14_common.py:38)
const WORKERS = Math.max(1, os.cpus().length - 2);                          // 24 cores -> 22
const blank = () => ({ contact: null, power: null, eye: null });
const noTaps = () => ({ late_fastball: false, out_front_offspeed: false, crowds_plate: false });
const seedOf = (g, a, j) => 30000000 + 10000 * g + 100 * a + j;            // v14/job10e/games.js
const partName = (t) => 'part_' + String(t).padStart(3, '0') + '.jsonl';
// copied from v14/job10j/games.js (sitP, sitR, from v14/job10e/games.js)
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
function taskInfo(t) {
  if (t < 18) return { world: 'P', pitcher: Math.floor(t / 2) + 1, lineup: t % 2 === 0 ? 'R' : 'L' };
  const i = t - 18;
  return { world: 'R', pitcher: Math.floor(i / 10) + 1, block: i % 10 };
}
function acceptedShells() {                                                 // as v14/job10j/games.js acceptedShells, on START
  const shells = JSON.parse(fs.readFileSync(lib.shellsPath(), 'utf8')).shells;
  const en = X.load().START;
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

function runTask(t, accepted, outDir, run) {
  const info = taskInfo(t);
  const EN = X.load();
  const pitcher = lib.pitchers()[info.pitcher - 1].pitcher;
  const H = { states: 0, hard_calls: 0, hard_bad: 0, call: 0, draw: 0, other: 0, label: 0, label_bad: 0, label_third_off: 0 };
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
        const sNow = X.copy(s);                                                // the state the calls are made on
        const rn = EN.NEW.E.call_v14(X.copy(sNow), EN.NEW.B, seed, X.noCoach());
        const tp = lib.throwPitch(EN.START, s, seed, X.noCoach());           // plays START's call; s changes after this line
        const ro = tp.res;
        H.states++;
        [ro, rn].forEach((r) => { H.hard_calls++; if (X.hardBad(count, r.call)) H.hard_bad++; });
        const c = X.compare(ro, rn);
        const third = c.label && X.thirdOff(sNow, rn.call.kind);
        if (c.call) H.call++;
        if (c.draw) H.draw++;
        if (c.other) H.other++;
        if (c.label) H.label++;
        if (!c.labelOk) H.label_bad++;
        if (third) H.label_third_off++;
        rows.push([info.world, gm.unit, gm.g, a, j + 1, count, X.ck(ro.call), X.ck(rn.call), c.call ? 1 : 0, c.draw ? 1 : 0, c.other ? 1 : 0,
          c.label ? 1 : 0, c.labelOk ? 1 : 0, third ? 1 : 0, c.label ? ro.why.setup.line : null, c.label ? rn.why.setup.line : null]);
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
module.exports = { taskInfo, N_TASKS, partName };
