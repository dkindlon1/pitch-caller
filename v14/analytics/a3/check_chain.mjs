// A3b: the module's chain (web/lib/projected_tables.ts chainPA, numbered states) against A0's tables.js chainPA (string
// keys) on simulated pitchers: same plate-appearance chances, runs per 7 and summary numbers, both sides, with and
// without history and levers.
//   node v14/analytics/a3/check_chain.mjs [pitchers=200]
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import * as PT from '../../../web/lib/projected_tables.ts';
const here = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const T = require('../tables.js'), S = require('../sim.js');
const B = JSON.parse(fs.readFileSync(path.join(here, '..', '..', '..', 'web', 'lib', 'engine_v14_bundle.json'), 'utf8'));
const N = Number(process.argv[2] || 200), mixes = Object.keys(S.MIXES);
let maxd = 0, maxr = 0, maxs = 0, n = 0, tA = 0, tB = 0;
for (let i = 0; i < N; i++) {
  const P = S.makePitcher(B, 81000 + i, mixes[i % 4]);
  const pas = i % 2 ? S.simulate(B, P, 150, S.mulberry(i), null, {}) : null;
  const est = pas ? S.estimateOf(B, P, pas) : null;
  for (const side of ['opp', 'same']) for (const plant of [null, { p: i % P.pitches.length, field: 'strike_grade', by: 1, ratio: true, B }, { p: 0, field: 'confidence_grade', by: 1, ratio: true, B }]) {
    const m1 = S.modelFor(P, side, 'rec', plant, est ? est.hist : null, est ? est.mix : null, new Map());
    const m2 = S.modelFor(P, side, 'rec', plant, est ? est.hist : null, est ? est.mix : null, new Map());
    let t = Date.now(); const a = T.chainPA(B, m1); tA += Date.now() - t;
    t = Date.now(); const b = PT.chainPA(B, m2); tB += Date.now() - t;
    for (const k of ['K', 'BB', 'HBP', 'IP', 'pitches', 'strikes']) maxd = Math.max(maxd, Math.abs(a[k] - b[k]));
    for (const c of Object.keys(a.byCount)) for (const k of ['pitches', 'strikes', 'balls']) maxd = Math.max(maxd, Math.abs(a.byCount[c][k] - b.byCount[c][k]));
    // runs per 7 and the summary numbers, each side's own code on each side's own chain
    const r1 = T.runsPer7(B, a), r2 = PT.runsPer7(B, b);
    maxr = Math.max(maxr, Math.abs(r1 - r2));
    const s1 = T.summary(B, S.modelFor(P, side, 'rec', plant, est ? est.hist : null, est ? est.mix : null, new Map())), s2 = PT.summary(B, m2);
    for (const k of ['K_pct', 'BB_pct', 'strike_pct', 'quality_strike_pct', 'runs_per_7']) maxs = Math.max(maxs, Math.abs(s1[k] - s2[k]));
    n++;
  }
}
console.log(`${n} chains compared (${N} pitchers x 2 sides x 3 lever settings); largest difference: chain ${maxd.toExponential(2)}, runs per 7 ${maxr.toExponential(2)}, summary ${maxs.toExponential(2)}; chain time tables.js ${tA} ms, module ${tB} ms`);
console.log(Math.max(maxd, maxr, maxs) <= 1e-12 ? 'PASS: the same chain (differences are floating-point summation order only)' : 'FAIL');
