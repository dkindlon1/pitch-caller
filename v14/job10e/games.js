// V1.4 job 10e (measuring only): the full games. One pitcher, 27 at-bats, nine hitters three times, from an empty log.
//   node v14/job10e/games.js --engine app/engine_v14.js --bundle app/engine_v14_bundle.json --label <label>
//        [--serial] [--tasks 0,10,20] [--out <dir>] [--c2check <engine file>]   (job 10i: c2 paired on the on path)
// Writes one part file per task under $PITCHIQ_DATA/fits/v14/job10e/<label>/parts/ (or --out). No timestamps inside.
// Tasks 0-17: World P (pitcher 1-9; for each, lineup R then L; 100 games each). Tasks 18-107: World R (pitcher 1-9; for
// each, ten blocks of 20 accepted shells). Seed of pitch j of at-bat a of game g: 30000000 + 10000 g + 100 a + j.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const wt = require('worker_threads');
const lib = require('./lib.js');

const N_P_GAMES = 100, N_SHELLS = 200, BLOCK = 20, N_AB = 27;
const N_TASKS = 18 + 90;
const MEM_GUARD_BYTES = 48 * Math.pow(2, 30);                              // hitter_data/v14_common.py:38
const COLUMNS = ['world', 'pitcher', 'unit', 'game', 'variant', 'ab', 'ab_pitch', 'game_pitch', 'time_through', 'count', 'prev',
  'pitch', 'kind', 'intent', 'spot', 'among', 'close_n', 'pool_n', 'close_kinds', 'pool_kinds', 'max_call', 'max_kind', 'sumsq',
  'narrowed', 'decided', 'result', 'off_pitch', 'off_kind', 'off_intent', 'none_pitch', 'none_kind', 'none_intent',
  'sl_pitch', 'sl_kind', 'sl_intent', 'fin3', 'missed_pick',                // job 10e2: startlabel paired call; setup 3; missed group's pick
  'c2_pitch', 'c2_kind', 'c2_intent', 'c2_spot', 'c2_among', 'c2_better',
  'c2_edge', 'c2_boost'];                                                    // job 10i review: see v14/job10i/edges.js               // job 10i: c2 paired call; its group; its group-3 pool keeps a call that starts no open setup
const blank = () => ({ contact: null, power: null, eye: null });
const noTaps = () => ({ late_fastball: false, out_front_offspeed: false, crowds_plate: false });
const seedOf = (g, a, j) => 30000000 + 10000 * g + 100 * a + j;

function taskInfo(t) {
  if (t < 18) return { world: 'P', pitcher: Math.floor(t / 2) + 1, lineup: t % 2 === 0 ? 'R' : 'L' };
  const i = t - 18;
  return { world: 'R', pitcher: Math.floor(i / 10) + 1, block: i % 10 };
}
const partName = (t) => 'part_' + String(t).padStart(3, '0') + '.jsonl';

// ---------------------------------------------------------------- the situation at the start of an at-bat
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

// ---------------------------------------------------------------- World R: the accepted shells
// The first 200 shells, in file order, whose 27 situations the engine accepts (0-0, empty log, pitcher 1, `on`, seed 0).
function acceptedShells(a) {
  const shells = JSON.parse(fs.readFileSync(lib.shellsPath(), 'utf8')).shells;
  const en = lib.loadEngine(a.engine, a.bundle, 'on');
  const p1 = lib.pitchers()[0].pitcher;
  const idx = [];
  let skipped = 0;
  for (let i = 0; i < shells.length && idx.length < N_SHELLS; i++) {
    let ok = true;
    for (const pa of shells[i].pa) {
      try { en.E.call_v14(sitR(p1, pa, []), en.B, 0, lib.noCoach()); } catch (e) { ok = false; break; }
    }
    if (ok) idx.push(i); else skipped++;
  }
  if (idx.length < N_SHELLS) throw new Error('PARK: only ' + idx.length + ' of ' + shells.length + ' shells are accepted by the engine (200 needed)');
  return { idx, skipped };
}

// ---------------------------------------------------------------- one game, one variant path
function playGame(ens, path0, pitcher, makeSit, g, rowHead, rows) {
  const en = ens[path0];
  const log = [];
  let gp = 0;
  for (let a = 0; a < N_AB; a++) {
    const s = makeSit(a, log);
    let prev = 'start';
    for (let j = 0; ; j++) {
      const seed = seedOf(g, a, j);
      const count = lib.cnt(s);
      let paired = [null, null, null, null, null, null, null, null, null];
      let pairedC2 = [null, null, null, null, null, null, null, null];
      if (path0 === 'on') {
        const o = ens.off.E.call_v14(s, ens.off.B, seed, lib.noCoach()).call;
        const n = ens.none.E.call_v14(s, ens.none.B, seed, lib.noCoach()).call;
        const l = ens.startlabel.E.call_v14(s, ens.startlabel.B, seed, lib.noCoach()).call;
        paired = [o.pitch, o.kind, o.intent, n.pitch, n.kind, n.intent, l.pitch, l.kind, l.intent];
        // job 10i: c2 (revision 19's group 3) on the same state and seed
        const r2 = ens.c2.E.call_v14(s, ens.c2.B, seed, lib.noCoach());
        const used2 = new Set(r2.draw.used || []);
        const better2 = r2.draw.among === 'starts' && lib.poolOf(r2.draw, ens.c2.B, r2.why.game.decided).some((c) => !c.starts.some((k) => !used2.has(k)));
        // job 10i review: c2_edge = the smallest edge, as a share of the close margin (weight difference), between a kept
        // call that starts nothing and the worst starter; c2_boost = for a pool holding a fastball's chase-up and a better
        // strike of the same pitch: 'raised' when the pool is smaller than the close list (the chase-up's chance is higher
        // than if every close call were mixed), else 'same'
        const pool2 = lib.poolOf(r2.draw, ens.c2.B, r2.why.game.decided);
        const open2 = (c) => c.starts.some((k) => !used2.has(k));
        let edge2 = null, boost2 = null;
        if (better2) {
          const wW = Math.min(...pool2.filter(open2).map((c) => c.weight));
          edge2 = Math.min(...pool2.filter((c) => !open2(c)).map((c) => c.weight - wW));
        }
        const fastNames = new Set(pitcher.arsenal.filter((x) => lib.FAST[x.kind]).map((x) => x.name));
        pool2.forEach((cu) => {
          if (boost2 || cu.intent !== 'chase_up' || !fastNames.has(cu.pitch)) return;
          const st = pool2.find((c) => c.pitch === cu.pitch && c.intent === 'strike');
          if (st && (r2.why.game.decided ? st.value < cu.value : st.value > cu.value)) boost2 = pool2.length < r2.draw.close.length ? 'raised' : 'same';
        });
        pairedC2 = [r2.call.pitch, r2.call.kind, r2.call.intent, r2.call.spot, r2.draw.among, better2, edge2, boost2];
        // job 10i, --c2check <engine file>: that engine on the same state and seed equals c2 (code_version taken out)
        if (ens.c2check) {
          const rf = ens.c2check.E.call_v14(s, ens.c2check.B, seed, lib.noCoach());
          const st = (x) => { const o = JSON.parse(JSON.stringify(x)); delete o.code_version; return JSON.stringify(o); };
          ens.c2check.n++;
          if (st(rf) !== st(r2)) ens.c2check.differ++;
        }
      }
      const t = lib.throwPitch(en, s, seed, lib.noCoach());
      const r = t.res, ps = lib.poolStats(r, pitcher.arsenal, en.B, lib.poolOf18);   // job 10i: the on, off, none and startlabel paths run on an engine of revision 18
      gp++;
      rows.push(rowHead.concat([g, path0, a, j + 1, gp, Math.floor(a / 9) + 1, count, prev, r.call.pitch, r.call.kind, r.call.intent,
        r.call.spot, r.draw.among, ps.close_n, ps.pool_n, ps.close_kinds, ps.pool_kinds, ps.max_call, ps.max_kind, ps.sumsq,
        ps.narrowed, r.why.game.decided, t.result], paired, [lib.fin3(r, en.B), lib.missedPick(r)], pairedC2));
      prev = r.call.kind;
      if (t.ended) break;
      lib.tooLong(j);
    }
  }
}

function runTask(t, a, accepted, outDir, run) {
  const info = taskInfo(t);
  const ens = {};
  lib.VARIANT_NAMES.forEach((v) => { ens[v] = lib.loadEngine(a.engine, a.bundle, v); });
  ens.c2 = lib.loadEngine(a.engine, a.bundle, 'c2');                         // job 10i: paired on the on path, not played
  if (a.c2check) { ens.c2check = lib.loadEngine(a.c2check, a.bundle, 'on'); ens.c2check.n = 0; ens.c2check.differ = 0; }
  const pitcher = lib.pitchers()[info.pitcher - 1].pitcher;
  const rows = [];
  const head = { task: t, world: info.world, pitcher: info.pitcher, run: run };
  let games = [];
  if (info.world === 'P') {
    head.lineup = info.lineup;
    for (let g = 0; g < N_P_GAMES; g++) games.push({ g, unit: info.lineup, makeSit: (ab, log) => sitP(pitcher, info.lineup, ab, log) });
  } else {
    const shells = JSON.parse(fs.readFileSync(lib.shellsPath(), 'utf8')).shells;
    head.shells_skipped = accepted.skipped;
    head.block = info.block;
    for (let g = info.block * BLOCK; g < (info.block + 1) * BLOCK; g++) {
      const sh = shells[accepted.idx[g]];
      games.push({ g, unit: g, makeSit: (ab, log) => sitR(pitcher, sh.pa[ab], log) });
    }
  }
  head.games = games.length;
  head.columns = COLUMNS;
  games.forEach((gm) => {
    lib.VARIANT_NAMES.forEach((v) => playGame(ens, v, pitcher, gm.makeSit, gm.g, [info.world, info.pitcher, gm.unit], rows));
  });
  if (ens.c2check) head.c2check = { engine: a.c2check, calls: ens.c2check.n, differ: ens.c2check.differ };
  const text = JSON.stringify(head) + '\n' + rows.map((r) => JSON.stringify(r)).join('\n') + '\n';
  fs.writeFileSync(path.join(outDir, partName(t)), text);
  return rows.length;
}

// ---------------------------------------------------------------- main
function main() {
  const a = lib.args();
  const outDir = a.out ? a.out : path.join(lib.dataDir(a.label), 'parts');
  fs.mkdirSync(outDir, { recursive: true });
  const tasks = a.tasks ? a.tasks.split(',').map(Number) : Array.from({ length: N_TASKS }, (_, i) => i);
  if (tasks.some((t) => !Number.isInteger(t) || t < 0 || t >= N_TASKS)) throw new Error('tasks are numbered 0-' + (N_TASKS - 1));
  const t0 = Date.now();
  const run = lib.runHeader(a);                                             // computed once here; workers get it through workerData
  // the shells file is read only when a World R task is asked for; the accepted list is worked out before any World R game
  const accepted = tasks.some((t) => t >= 18) ? acceptedShells(a) : null;
  if (accepted) console.log('World R: 200 shells accepted, ' + accepted.skipped + ' skipped before the 200th');
  if (a.serial) {
    tasks.forEach((t) => { const n = runTask(t, a, accepted, outDir, run); console.log('task ' + t + ': ' + n + ' pitches'); });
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
      const w = new wt.Worker(__filename, { workerData: { t, a, accepted, outDir, run } });
      w.on('message', (m) => { console.log('task ' + t + ': ' + m.n + ' pitches'); });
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
  wt.parentPort.postMessage({ n: runTask(d.t, d.a, d.accepted, d.outDir, d.run) });
} else if (require.main === module) main();

module.exports = { taskInfo, partName, COLUMNS, N_TASKS, sitP, sitR, seedOf };
