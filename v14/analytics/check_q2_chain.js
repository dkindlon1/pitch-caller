// A0 question 2, check 2: the exact chain (tables.summary) vs an independent pitch-by-pitch simulation (sim.simulate, which
// calls tables.chances with the real previous TWO pitches), per pitcher and side. Runs per 7: simulated innings where a
// ball in play ends the inning with a draw from the bundle's rest-of-inning table (runs.Dinplay), as the chain values it.
'use strict';
const T = require('./tables.js');
const S = require('./sim.js');
const B = T.loadBundle();
const NP = +(process.argv[2] || 24), NPA = +(process.argv[3] || 40000);
const rows = [];
const mixes = Object.keys(S.MIXES);
let worst = { K: 0, BB: 0, strike: 0, r7z: 0 };
for (let i = 0; i < NP; i++) {
  const P = S.makePitcher(B, 1000 + i, mixes[i % mixes.length]);
  for (const side of ['opp', 'same']) {
    const ex = T.summary(B, S.modelFor(P, side, 'truth', null, null, null, new Map()));
    const Q = Object.assign({}, P, { oppShare: side === 'opp' ? 1 : 0 });
    const r = S.mulberry(777 + i * 2 + (side === 'opp' ? 1 : 0));
    // plate appearances
    const pas = S.simulate(B, Q, NPA * 4, r);
    let K = 0, BB = 0, n = 0, pit = 0, str = 0;
    for (const pa of pas) { n++; if (pa.end === 'K') K++; if (pa.end === 'BB') BB++; for (const x of pa.pitches) { pit++; if (x.res !== 'ball' && x.res !== 'hbp') str++; } }
    // innings from the simulated PA results, in order
    let runs = 0, inn = 0, outs = 0, bs = [false, false, false], j = 0;
    const draw = (d) => { let u = r(), k = 0; for (; k < d.length - 1; k++) { u -= d[k]; if (u < 0) break; } return k; };
    while (j < pas.length) {
      const e = pas[j++].end;
      if (e === 'K') { outs++; } else if (e === 'BB' || e === 'HBP') {
        if (!bs[0]) bs[0] = true; else if (!bs[1]) bs[1] = true; else if (!bs[2]) bs[2] = true; else runs++;
      } else { runs += draw(B.runs.Dinplay[outs + '|' + bs.map((x) => (x ? 1 : 0)).join('') + '|any']); outs = 3; }
      if (outs >= 3) { inn++; outs = 0; bs = [false, false, false]; }
    }
    const kS = K / n, bS = BB / n, sS = str / pit, r7 = 7 * runs / inn;
    const seK = Math.sqrt(kS * (1 - kS) / n), seB = Math.sqrt(bS * (1 - bS) / n);
    const row = { pitcher: i, mix: P.mixName, side, pas: n, innings: inn,
      K_chain: ex.K_pct, K_sim: kS, BB_chain: ex.BB_pct, BB_sim: bS, strike_chain: ex.strike_pct, strike_sim: sS, r7_chain: ex.runs_per_7, r7_sim: r7,
      zK: (kS - ex.K_pct) / seK, zBB: (bS - ex.BB_pct) / seB };
    rows.push(row);
    worst.K = Math.max(worst.K, Math.abs(kS - ex.K_pct)); worst.BB = Math.max(worst.BB, Math.abs(bS - ex.BB_pct));
    worst.strike = Math.max(worst.strike, Math.abs(sS - ex.strike_pct));
  }
}
const f = (x) => (100 * x).toFixed(2);
console.log('pitcher mix side | K% chain sim | BB% chain sim | strike% chain sim | runs/7 chain sim');
for (const w of rows) console.log(`${w.pitcher} ${w.mix} ${w.side} | ${f(w.K_chain)} ${f(w.K_sim)} | ${f(w.BB_chain)} ${f(w.BB_sim)} | ${f(w.strike_chain)} ${f(w.strike_sim)} | ${w.r7_chain.toFixed(3)} ${w.r7_sim.toFixed(3)}`);
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const zK = rows.map((w) => w.zK), zB = rows.map((w) => w.zBB);
const r7d = rows.map((w) => w.r7_sim - w.r7_chain);
console.log(JSON.stringify({ pitcher_sides: rows.length, pas_per_side: rows[0].pas,
  max_abs_diff_pct_points: { K: +(100 * worst.K).toFixed(3), BB: +(100 * worst.BB).toFixed(3), strike: +(100 * worst.strike).toFixed(3) },
  mean_z: { K: +mean(zK).toFixed(3), BB: +mean(zB).toFixed(3) }, rms_z: { K: +Math.sqrt(mean(zK.map((z) => z * z))).toFixed(3), BB: +Math.sqrt(mean(zB.map((z) => z * z))).toFixed(3) },
  runs7_mean_diff: +mean(r7d).toFixed(4), runs7_mean_abs_diff: +mean(r7d.map(Math.abs)).toFixed(4), runs7_chain_range: [Math.min(...rows.map((w) => w.r7_chain)).toFixed(2), Math.max(...rows.map((w) => w.r7_chain)).toFixed(2)] }, null, 1));
