// A0 questions 3 and 4: planted-improvement test and how many pitches before a projection settles.
//
// For each simulated HS pitcher (four pitch mixes in turn, both hitter sides by his own share of opposite-side hitters) and
// each sample size N (25, 50, 100, 200, 400 pitches):
//   truth   : the exact chain (tables.summary) on his TRUE grades and TRUE mix, with and without +1 on one pitch X
//             (strike grade, then confidence grade). truth delta = after - before.
//   data    : N pitches simulated pitch by pitch from the true pitcher (sim.simulate) "before"; and N "after" for each of:
//             strike +1 on X planted, confidence +1 on X planted, nothing planted (a second sample of the same pitcher).
//   forecast: from the "before" data only, the projection of "+1 on X": the chain on his RECORDED grades, pulled toward his
//             logged pitches the engine's way (bundle k), his logged mix by count; lever on, minus lever off.
//   change  : the projection's numbers from the "after" data minus those from the "before" data (recorded grades unchanged:
//             the coach doesn't know yet).
//   ranges  : 200 bootstrap resamples of plate appearances (before and after resampled separately); 80% = 10th-90th
//             percentile, 95% = 2.5th-97.5th.
// Output: one JSON line per pitcher x N in v14/analytics/out/q34_raw.jsonl. Parallel: cores - 2 workers, memory guard.
'use strict';
const os = require('os');
const fs = require('fs');
const path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

const NS = [25, 50, 100, 200, 400];
const METRICS = ['K_pct', 'BB_pct', 'strike_pct', 'runs_per_7'];
const OUT = path.join(__dirname, 'out', process.argv[4] === 'ratio' ? 'q34_ratio_raw.jsonl' : 'q34_raw.jsonl');

if (isMainThread) {
  const NP = +(process.argv[2] || 500), NB = +(process.argv[3] || 200);
  const W = Math.max(1, os.cpus().length - 2);
  const GUARD = 48 * 1024 ** 3;   // stop starting work if this process tree's system memory use passes 48 GB in use
  console.log(`pitchers ${NP}, resamples ${NB}, workers ${W}, sizes ${NS.join(',')}`);
  fs.writeFileSync(OUT, '');
  let next = 0, done = 0, running = 0;
  const t0 = Date.now();
  const start = () => {
    while (running < W && next < NP) {
      if (os.totalmem() - os.freemem() > GUARD) { console.log('memory guard: waiting'); setTimeout(start, 5000); return; }
      const i = next++;
      running++;
      const w = new Worker(__filename, { workerData: { i, NB, ratio: process.argv[4] === 'ratio' } });
      w.on('message', (lines) => fs.appendFileSync(OUT, lines.map((l) => JSON.stringify(l)).join('\n') + '\n'));
      w.on('error', (e) => { console.error('worker', i, e); process.exitCode = 1; });
      w.on('exit', () => {
        running--; done++;
        if (done % 25 === 0 || done === NP) console.log(`${done}/${NP} pitchers, ${((Date.now() - t0) / 60000).toFixed(1)} min`);
        if (done === NP) console.log('done'); else start();
      });
    }
  };
  start();
} else {
  const T = require('./tables.js');
  const S = require('./sim.js');
  const B = T.loadBundle();
  const { i, NB, ratio } = workerData;
  // ratio method (A0, after the first run): the lever is the engine's one-grade step as a ratio on his pulled chance
  const lever = (field) => (ratio ? { p: null, field, by: 1, ratio: true, B } : { p: null, field, by: 1 });
  const mixes = Object.keys(S.MIXES);
  const P = S.makePitcher(B, 50000 + i, mixes[i % mixes.length]);
  const rX = S.mulberry(90000 + i);
  const X = Math.floor(rX() * P.pitches.length);
  const caches = { opp: new Map(), same: new Map() };
  const pick = (s) => { const o = {}; METRICS.forEach((m) => { o[m] = s[m]; }); return o; };
  const diff = (a, b) => { const o = {}; METRICS.forEach((m) => { o[m] = a[m] - b[m]; }); return o; };
  const truthBase = S.summaryBoth(B, P, 'truth', null, null, caches);
  const truth = {
    strike: diff(S.summaryBoth(B, P, 'truth', { p: X, field: 'strike_grade', by: 1 }, null, caches), truthBase),
    conf: diff(S.summaryBoth(B, P, 'truth', { p: X, field: 'confidence_grade', by: 1 }, null, caches), truthBase),
  };
  const simCache = { base: new Map(), strike: new Map(), conf: new Map() };
  const lines = [];
  for (const N of NS) {
    const r = S.mulberry(1e6 + i * 1000 + N);
    const before = S.simulate(B, P, N, r, null, { cache: simCache.base });
    const after = ratio ? { strike: [], conf: [], none: [] } : {
      strike: S.simulate(B, P, N, r, { p: X, field: 'strike_grade', by: 1 }, { cache: simCache.strike }),
      conf: S.simulate(B, P, N, r, { p: X, field: 'confidence_grade', by: 1 }, { cache: simCache.conf }),
      none: S.simulate(B, P, N, r, null, { cache: simCache.base }),
    };
    const evalSet = (pb, pa) => {
      const eb = S.estimateOf(B, P, pb);
      const base = pick(S.summaryBoth(B, P, 'rec', null, eb, caches));
      const out = {
        f_strike: diff(S.summaryBoth(B, P, 'rec', Object.assign(lever('strike_grade'), { p: X }), eb, caches), base),
        f_conf: diff(S.summaryBoth(B, P, 'rec', Object.assign(lever('confidence_grade'), { p: X }), eb, caches), base),
      };
      if (!ratio) for (const k of ['strike', 'conf', 'none']) out['c_' + k] = diff(pick(S.summaryBoth(B, P, 'rec', null, S.estimateOf(B, P, pa[k]), caches)), base);
      return out;
    };
    const point = evalSet(before, after);
    const boot = [];
    const rb = S.mulberry(2e6 + i * 1000 + N);
    const rs = (l) => l.map(() => l[Math.floor(rb() * l.length)]);
    for (let b = 0; b < NB; b++) boot.push(evalSet(rs(before), { strike: rs(after.strike), conf: rs(after.conf), none: rs(after.none) }));
    const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); const k = (s.length - 1) * p, lo = Math.floor(k); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (k - lo); };
    const ranges = {};
    for (const c of Object.keys(point)) {
      ranges[c] = {};
      for (const m of METRICS) {
        const v = boot.map((x) => x[c][m]);
        ranges[c][m] = [q(v, 0.025), q(v, 0.10), q(v, 0.90), q(v, 0.975)];
      }
    }
    lines.push({ i, mix: P.mixName, X, X_kind: P.pitches[X].kind, oppShare: P.oppShare, N, pitches_before: before.reduce((a, p) => a + p.pitches.length, 0),
      pas_before: before.length, truth, truthBase: pick(truthBase), point, ranges });
  }
  parentPort.postMessage(lines);
}
