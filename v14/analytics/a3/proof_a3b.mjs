// A3b proof: the built module (web/lib/projected.ts) on simulated HS pitchers.
//   A3b (PASS_RULES_a3b.md; done, stopped):
//     node v14/analytics/a3/proof_a3b.mjs calib  [500]    seeds 61000 + i, sizes 50/100/200/400, widening 1
//     node v14/analytics/a3/proof_a3b.mjs verify [500]    seeds 71000 + i, sizes 25..400, the module's widening
//   A3b recalibration (PASS_RULES_a3b_recal.md):
//     node v14/analytics/a3/proof_a3b.mjs fit     [700]   seeds 400000 + i, sizes 50/100/200/400, widening 1
//     node v14/analytics/a3/proof_a3b.mjs reverify [1100] seeds 500000 + i, sizes 25/50/75/100/150/200/300/400, the
//                                                         module's widening
// Every mode but calib also records the measured before/after change (nothing planted, +1 command, +1 missing bats).
// Simulated pitchers, their pitch-by-pitch data and the truth come from A0's code (v14/analytics/sim.js and tables.js,
// a separate implementation of the bundle's tables); the projection comes from the module. A size is the number of
// logged pitches of the lever's pitch (ruling 6). Pitcher i: X = his fastball when i is even, else one of his other
// pitches (decided by the loop: so velocity, a fastball lever, has half the pitchers). Truth for a lever on X: the exact
// chain on his TRUE grades and TRUE mix with that change, minus without (A0's truth). Parallel: cores minus 2, each
// pitcher fixed by its own seeds; rows are written in pitcher order, so the output doesn't depend on the split.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const MODE = process.argv[2] || 'verify', NP = Number(process.argv[3] || 500);
const CFG = { calib: { seed: 61000, sizes: [50, 100, 200, 400], raw: true, measured: false }, verify: { seed: 71000, sizes: [25, 50, 100, 200, 400], raw: false, measured: true },
  fit: { seed: 400000, sizes: [50, 100, 200, 400], raw: true, measured: true }, reverify: { seed: 500000, sizes: [25, 50, 75, 100, 150, 200, 300, 400], raw: false, measured: true } }[MODE];
if (!CFG) throw new Error('mode: calib, verify, fit or reverify');
const SIZES = CFG.sizes, SEED = CFG.seed;
const OUT = path.join(here, 'out', `a3b_${MODE}_rows.jsonl`);

async function work(i) {
  const T = require('../tables.js'), S = require('../sim.js');
  const P_ = await import('../../../web/lib/projected.ts');
  const B = JSON.parse(fs.readFileSync(path.join(here, '..', '..', '..', 'web', 'lib', 'engine_v14_bundle.json'), 'utf8'));
  const mixes = Object.keys(S.MIXES);
  const P = S.makePitcher(B, SEED + i, mixes[i % mixes.length]);
  const rX = S.mulberry(SEED * 10 + i);
  const fb = P.pitches.findIndex((p) => T.HS_KIND[p.kind] === 'Fastball');
  const others = P.pitches.map((_, j) => j).filter((j) => j !== fb);
  const X = i % 2 === 0 ? fb : others[Math.floor(rX() * others.length)];
  const arsenal = P.pitches.map((p, j) => ({ id: 'p' + j, name: p.name, kind: p.kind, shape: p.shape, strike_grade: p.rec.strike_grade, confidence_grade: p.rec.confidence_grade }));
  const caches = { opp: new Map(), same: new Map() };
  const M = P_.METRICS;
  // A0's truth: tables.js chain on true grades and mix (no history), with the change written as the engine's grade step
  const truthBoth = (plant) => {
    const out = {};
    for (const [side, w] of [['opp', P.oppShare], ['same', 1 - P.oppShare]]) {
      const m = S.modelFor(P, side, 'truth', null, null, null, caches[side]);
      if (plant) m.calls.forEach((c, ci) => { if (P.calls[ci].p === X) {
        if (plant === 'command') c.pitch.strike_grade += 1;
        else if (plant === 'missing_bats') c.pitch.confidence_grade += 1;
        else c.pitch.whiff_mult = (P_.VELO.base + P_.VELO.points) / P_.VELO.base;
      } });
      const s = T.summary(B, m);
      for (const k of M) out[k] = (out[k] || 0) + w * s[k];
    }
    return out;
  };
  const tb = truthBoth(null);
  const levers = ['command', 'missing_bats'].concat(T.HS_KIND[P.pitches[X].kind] === 'Fastball' ? ['velocity'] : []);
  const truth = Object.fromEntries(levers.map((l) => { const t = truthBoth(l); return [l, Object.fromEntries(M.map((k) => [k, t[k] - tb[k]]))]; }));
  // data: plate appearances until X has been thrown N times (each size its own sample, as A0)
  const toRows = (pas, tag) => pas.flatMap((pa, a) => pa.pitches.map((x) => ({ pa: `${tag}${a}`, pitch_id: 'p' + P.calls[x.call].p, cnt: x.cnt, side: pa.side, intent: P.calls[x.call].intent, res: x.res })));
  const simUntil = (N, r, plant, cache) => {
    const pas = []; let nx = 0;
    while (nx < N) { const pa = S.simulate(B, P, 1, r, plant, { cache })[0]; pas.push(pa); nx += pa.pitches.filter((x) => P.calls[x.call].p === X).length; }
    return pas;
  };
  const simCache = { base: new Map(), strike_grade: new Map(), confidence_grade: new Map() };
  const lines = [];
  for (const N of SIZES) {
    const r = S.mulberry(SEED * 1000 + i * 1000 + N);
    const before = simUntil(N, r, null, simCache.base);
    const rows = toRows(before, 'b');
    const widen = CFG.raw ? () => 1 : undefined;
    const pr = P_.project(B, arsenal, rows, { resamples: 200, seed: SEED * 7 + i * 1000 + N, raw: true, widen });
    const out = {};
    for (const l of levers) {
      const res = pr.levers.find((x) => x.lever === l && x.pitch_id === 'p' + X);
      const raw = pr.raw.find((x) => x.lever === l && x.pitch === X);
      out[l] = { status: res.status, n: res.n };
      if (raw) {
        out[l].point = raw.point;
        out[l].q = Object.fromEntries(M.map((k) => { const v = raw.boot.map((b) => b[k]).sort((a, b) => a - b); const q = (p) => { const kk = (v.length - 1) * p, lo = Math.floor(kk); return v[lo] + (v[Math.min(lo + 1, v.length - 1)] - v[lo]) * (kk - lo); }; return [k, [q(0.1), q(0.9)]]; }));
        out[l].range = Object.fromEntries(M.map((k) => [k, [res.ranges[k].lo, res.ranges[k].hi]]));
      }
    }
    const line = { i, mix: P.mixName, X, X_kind: P.pitches[X].kind, N, pas: before.length, pitches: rows.length, truth, levers: out };
    if (CFG.measured) {
      // rule 4: measured change of the projection's own baseline numbers, after minus before (same size)
      const base = (rs) => { const ps = arsenal; const usable = P_.usable(ps, rs), pas = P_.pasOf(usable), calls = P_.callsOf(ps, usable);
        return { pas, calls, val: P_.both(B, ps, calls, P_.recordOf(B, ps, calls, pas), ps.map((p) => ({ strike_grade: p.strike_grade, confidence_grade: p.confidence_grade })), null, P_.VELO.points, caches) }; };
      const meas = {};
      const rb = S.mulberry(SEED * 13 + i * 1000 + N);
      for (const [name, plant] of [['none', null], ['command', { p: X, field: 'strike_grade', by: 1 }], ['missing_bats', { p: X, field: 'confidence_grade', by: 1 }]]) {
        const after = simUntil(N, r, plant, plant ? simCache[plant.field] : simCache.base);
        const ra = toRows(after, 'a');
        // the true change of these baseline numbers = the truth for the planted lever (0 with nothing planted)
        const b0 = base(rows), a0 = base(ra);
        // both samples together decide the calls, so before and after are read on the same calls
        const calls = P_.callsOf(arsenal, P_.usable(arsenal, rows.concat(ra)));
        const g = arsenal.map((p) => ({ strike_grade: p.strike_grade, confidence_grade: p.confidence_grade }));
        const val = (pas) => P_.both(B, arsenal, calls, P_.recordOf(B, arsenal, calls, pas), g, null, P_.VELO.points, caches);
        const pt = val(a0.pas).runs_per_7 - val(b0.pas).runs_per_7;
        const boots = [];
        for (let k = 0; k < 200; k++) {
          const sb = b0.pas.map(() => b0.pas[Math.floor(rb() * b0.pas.length)]), sa = a0.pas.map(() => a0.pas[Math.floor(rb() * a0.pas.length)]);
          boots.push(val(sa).runs_per_7 - val(sb).runs_per_7);
        }
        boots.sort((a, b) => a - b);
        const q = (p) => { const kk = (boots.length - 1) * p, lo = Math.floor(kk); return boots[lo] + (boots[Math.min(lo + 1, boots.length - 1)] - boots[lo]) * (kk - lo); };
        meas[name] = { point: pt, q10: q(0.1), q90: q(0.9), truth: name === 'none' ? 0 : truth[name].runs_per_7 };
      }
      line.measured = meas;
    }
    lines.push(line);
  }
  return lines;
}

if (!isMainThread) {
  parentPort.postMessage(await work(workerData.i));
} else {
  const W = Math.max(1, os.cpus().length - 2), GUARD = 48 * 1024 ** 3;
  console.log(`A3b proof, ${MODE}: ${NP} pitchers, seeds ${SEED} + i, sizes ${SIZES.join(',')}, ${W} workers`);
  const results = new Array(NP);
  let next = 0, done = 0;
  const t0 = Date.now();
  await new Promise((resolve, reject) => {
    let running = 0;
    const start = () => {
      while (running < W && next < NP) {
        if (os.totalmem() - os.freemem() > GUARD) { setTimeout(start, 5000); return; }
        const i = next++; running++;
        const wk = new Worker(fileURLToPath(import.meta.url), { workerData: { i }, argv: process.argv.slice(2) });
        wk.on('message', (l) => { results[i] = l; });
        wk.on('error', reject);
        wk.on('exit', () => { running--; done++; if (done % 50 === 0) console.log(`${done}/${NP}, ${((Date.now() - t0) / 60000).toFixed(1)} min`); if (done === NP) resolve(); else start(); });
      }
    };
    start();
  });
  fs.writeFileSync(OUT, results.flat().map((l) => JSON.stringify(l)).join('\n') + '\n');
  console.log(`wrote ${OUT}; ${((Date.now() - t0) / 60000).toFixed(1)} min`);
}
