// V1.4 job 10d finish, measurement 2: the states of job 10i's games, every flip under OLD and under NEW.
//   node v14/job10d_finish/games.js [--serial] [--tasks 0,1,18] [--out <dir>]
// The games are job 10i's fix run (v14/job10e/games.js, same tasks, seeds, pitchers, lineups and World R shells): the game
// is replayed on its `on` path with OLD's engine (the engine that played it, 677976a7), pitch by pitch with
// lib.throwPitch, and every replayed row is checked against job 10i's part file
// ($PITCHIQ_DATA/fits/v14/job10i/fix/games/parts): count, pitch, intent, spot, result; NEW's call is checked against the
// row's c2 columns. On each state every engine is called with the same seed and no coach choices: OLD, NEW, and each flip
// on each. One part file per task under $PITCHIQ_DATA/fits/v14/job10d_finish/games/parts (or --out); no timestamps.
// Row: [world, pitcher, unit, game, ab, ab_pitch, count, OLD call, NEW call, {engine: call} for the flipped engines whose
// call (pitch|intent|spot) differs from their own engine's]. Hard rules (at 2-0, 3-0, 3-1 intent strike and no spot) are
// checked on every call of every engine and counted in the header.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const wt = require('worker_threads');
const lib = require('../job10e/lib.js');
// copied from v14/job10e/games.js (taskInfo, partName, sitP, sitR, seedOf, N_TASKS): requiring that file inside a worker
// thread would start its own worker code (its last lines run whenever it is not the main thread)
const blank = () => ({ contact: null, power: null, eye: null });
const noTaps = () => ({ late_fastball: false, out_front_offspeed: false, crowds_plate: false });
const G = {
  N_TASKS: 18 + 90,
  seedOf: (g, a, j) => 30000000 + 10000 * g + 100 * a + j,
  partName: (t) => 'part_' + String(t).padStart(3, '0') + '.jsonl',
  taskInfo(t) {
    if (t < 18) return { world: 'P', pitcher: Math.floor(t / 2) + 1, lineup: t % 2 === 0 ? 'R' : 'L' };
    const i = t - 18;
    return { world: 'R', pitcher: Math.floor(i / 10) + 1, block: i % 10 };
  },
  sitP(pitcher, hand, a, log) {
    const k = (a % 9) + 1;
    return { count: { balls: 0, strikes: 0 }, outs: 0, bases: { first: false, second: false, third: false }, inning: 3, we_are_home: true,
      score_diff: 0,
      hitter: { id: 'slot-' + k, hand: hand, lineup_slot: k, opp_grades: blank(), history: null, taps: noTaps() },
      on_deck: { lineup_slot: (k % 9) + 1, opp_grades: blank() },
      pitcher: pitcher, game_log: log, shaken_off_now: [] };
  },
  sitR(pitcher, pa, log) {
    return { count: { balls: 0, strikes: 0 }, outs: pa.outs,
      bases: { first: pa.bases[0] === '1', second: pa.bases[1] === '1', third: pa.bases[2] === '1' },
      inning: pa.inning, we_are_home: pa.home, score_diff: pa.diff,
      hitter: { id: 'b' + pa.hitter, hand: pa.hand, lineup_slot: pa.slot, opp_grades: blank(), history: null, taps: noTaps() },
      on_deck: pa.next_slot === null ? null : { lineup_slot: pa.next_slot, opp_grades: blank() },
      pitcher: pitcher, game_log: log, shaken_off_now: [] };
  },
};
const F = require('./flips.js');

const N_P_GAMES = 100, N_SHELLS = 200, BLOCK = 20, N_AB = 27;
const MEM_GUARD_BYTES = 48 * Math.pow(2, 30);                              // as v14/job10e/games.js (hitter_data/v14_common.py:38)
const JOB10I_PARTS = () => path.join(process.env.PITCHIQ_DATA, 'fits', 'v14', 'job10i', 'fix', 'games', 'parts');
const ck = (c) => c.pitch + '|' + c.intent + '|' + c.spot;
const STRICT = { '2-0': true, '3-0': true, '3-1': true };

function acceptedShells() {                                                 // as v14/job10e/games.js acceptedShells, on OLD
  const shells = JSON.parse(fs.readFileSync(lib.shellsPath(), 'utf8')).shells;
  const en = lib.loadEngine(F.PATHS.OLD(), F.PATHS.bundle(), 'on');
  const p1 = lib.pitchers()[0].pitcher;
  const idx = [];
  let skipped = 0;
  for (let i = 0; i < shells.length && idx.length < N_SHELLS; i++) {
    let ok = true;
    for (const pa of shells[i].pa) { try { en.E.call_v14(G.sitR(p1, pa, []), en.B, 0, lib.noCoach()); } catch (e) { ok = false; break; } }
    if (ok) idx.push(i); else skipped++;
  }
  if (idx.length < N_SHELLS) throw new Error('only ' + idx.length + ' shells accepted');
  return { idx, skipped };
}

function runTask(t, accepted, outDir, run) {
  const info = G.taskInfo(t);
  const EN = F.allEngines();
  const FL = Object.keys(EN).filter((n) => n !== 'OLD' && n !== 'NEW');
  const play = lib.loadEngine(F.PATHS.OLD(), F.PATHS.bundle(), 'on');       // the `on` path's engine, as job 10i played it
  const pitcher = lib.pitchers()[info.pitcher - 1].pitcher;
  // job 10i's on-path rows of this task, in order
  const ptext = fs.readFileSync(path.join(JOB10I_PARTS(), G.partName(t)), 'utf8').split('\n').filter((x) => x);
  const phead = JSON.parse(ptext[0]);
  const col = Object.fromEntries(phead.columns.map((c, i) => [c, i]));
  const ref = ptext.slice(1).map((x) => JSON.parse(x)).filter((r) => r[col.variant] === 'on');
  let ri = 0, replayBad = 0, c2Bad = 0, hardBad = 0, hardChecked = 0;
  const rows = [];
  const games = [];
  if (info.world === 'P') {
    for (let g = 0; g < N_P_GAMES; g++) games.push({ g, unit: info.lineup, makeSit: (ab, log) => G.sitP(pitcher, info.lineup, ab, log) });
  } else {
    const shells = JSON.parse(fs.readFileSync(lib.shellsPath(), 'utf8')).shells;
    for (let g = info.block * BLOCK; g < (info.block + 1) * BLOCK; g++) {
      const sh = shells[accepted.idx[g]];
      games.push({ g, unit: g, makeSit: (ab, log) => G.sitR(pitcher, sh.pa[ab], log) });
    }
  }
  games.forEach((gm) => {
    const log = [];
    for (let a = 0; a < N_AB; a++) {
      const s = gm.makeSit(a, log);
      for (let j = 0; ; j++) {
        const seed = G.seedOf(gm.g, a, j);
        const count = lib.cnt(s);
        const calls = {};
        ['NEW'].concat(FL).forEach((n) => { calls[n] = EN[n].E.call_v14(s, EN[n].B, seed, lib.noCoach()).call; });
        const tp = lib.throwPitch(play, s, seed, lib.noCoach());
        calls.OLD = tp.res.call;
        Object.keys(calls).forEach((n) => {
          if (!STRICT[count]) return;
          hardChecked++;
          if (calls[n].intent !== 'strike' || calls[n].spot !== null) hardBad++;
        });
        const r = ref[ri++];
        if (!r || r[col.world] !== info.world || r[col.game] !== gm.g || r[col.ab] !== a || r[col.ab_pitch] !== j + 1 || r[col.count] !== count ||
          r[col.pitch] !== calls.OLD.pitch || r[col.intent] !== calls.OLD.intent || r[col.spot] !== calls.OLD.spot || r[col.result] !== tp.result) replayBad++;
        if (!r || r[col.c2_pitch] !== calls.NEW.pitch || r[col.c2_intent] !== calls.NEW.intent || r[col.c2_spot] !== calls.NEW.spot) c2Bad++;
        const diff = {};
        FL.forEach((n) => { const base = n.startsWith('OLD') ? calls.OLD : calls.NEW; if (ck(calls[n]) !== ck(base)) diff[n] = ck(calls[n]); });
        rows.push([info.world, info.pitcher, gm.unit, gm.g, a, j + 1, count, ck(calls.OLD), ck(calls.NEW), diff]);
        if (tp.ended) break;
        lib.tooLong(j);
      }
    }
  });
  if (ri !== ref.length) replayBad += Math.abs(ref.length - ri);
  const head = { task: t, world: info.world, pitcher: info.pitcher, run, engines: Object.keys(EN), job10i_rows: ref.length, states: rows.length,
    replay_differ: replayBad, c2_differ: c2Bad, hard_rule_calls: hardChecked, hard_rule_bad: hardBad };
  fs.writeFileSync(path.join(outDir, G.partName(t)), JSON.stringify(head) + '\n' + rows.map((x) => JSON.stringify(x)).join('\n') + '\n');
  return rows.length;
}

function runInfo() {
  const crypto = require('crypto');
  const { execFileSync } = require('child_process');
  const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  return { old_engine_sha256: sha(F.PATHS.OLD()), new_engine_sha256: sha(F.PATHS.NEW()), bundle_sha256: sha(F.PATHS.bundle()),
    flips_sha256: sha(path.join(__dirname, 'flips.js')), commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: lib.ROOT }).toString().trim() };
}

function main() {
  const argv = process.argv.slice(2);
  const a = {};
  for (let i = 0; i < argv.length; i++) { const k = argv[i].slice(2); if (k === 'serial') a.serial = true; else a[k] = argv[++i]; }
  const outDir = a.out ? a.out : path.join(F.dataDir(), 'games', 'parts');
  fs.mkdirSync(outDir, { recursive: true });
  const tasks = a.tasks ? a.tasks.split(',').map(Number) : Array.from({ length: G.N_TASKS }, (_, i) => i);
  const t0 = Date.now();
  const run = runInfo();
  const accepted = tasks.some((t) => t >= 18) ? acceptedShells() : null;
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
