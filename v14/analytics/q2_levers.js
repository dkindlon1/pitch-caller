// A0 question 2 (chained numbers per lever) and the plan's "biggest lever": for simulated HS pitchers (true grades, true
// mix, both sides), the exact chain's change in runs per 7, K%, BB%, strike % and quality strike % for each lever on each
// pitch, which lever is biggest, and where a command gain concentrates by count.
// Levers: strike grade +1 (engine), confidence grade +1 (engine), fastball +2 mph (HS 2022 fit, held-out 2023 check:
// whiffs per swing 23.0% -> 25.1% at +2 mph; entered as a whiff ratio of 25.1/23.0 on that pitch's whiff chance, decided
// by the loop and flagged: the engine has no velocity term).
'use strict';
const T = require('./tables.js');
const S = require('./sim.js');
const B = T.loadBundle();
const NP = +(process.argv[2] || 500);
const VELO_RATIO = 25.1 / 23.0;
const mixes = Object.keys(S.MIXES);
const M = ['runs_per_7', 'K_pct', 'BB_pct', 'strike_pct', 'quality_strike_pct'];
function both(P, mod, caches) {
  const out = {}, byCount = {};
  for (const [side, w] of [['opp', P.oppShare], ['same', 1 - P.oppShare]]) {
    const m = S.modelFor(P, side, 'truth', null, null, null, caches[side]);
    if (mod) mod(m);
    const s = T.summary(B, m);
    for (const k of M) out[k] = (out[k] || 0) + w * s[k];
    const per = s.raw.byCount, tot = s.raw.K + s.raw.BB + s.raw.HBP + s.raw.IP;
    for (const c in per) { byCount[c] = (byCount[c] || 0) + w * per[c].balls / tot; }
  }
  out.byCount = byCount;
  return out;
}
const wins = {}, deltas = {}, conc = {};
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
for (let i = 0; i < NP; i++) {
  const P = S.makePitcher(B, 50000 + i, mixes[i % mixes.length]);
  const caches = { opp: new Map(), same: new Map() };
  const base = both(P, null, caches);
  const levers = [];
  P.pitches.forEach((pp, j) => {
    const fam = T.HS_KIND[pp.kind] === 'Fastball' ? 'fastball' : 'off-speed';
    const onPitch = (f) => (m) => m.calls.forEach((c, ci) => { if (P.calls[ci].p === j) f(c.pitch); });
    levers.push({ name: 'command +1 (' + fam + ')', mod: onPitch((p) => { p.strike_grade += 1; }) });
    levers.push({ name: 'missing bats +1 (' + fam + ')', mod: onPitch((p) => { p.confidence_grade += 1; }) });
    if (fam === 'fastball') levers.push({ name: 'velocity +2 mph (fastball)', mod: onPitch((p) => { p.whiff_mult = VELO_RATIO; }) });
  });
  let best = null;
  for (const L of levers) {
    const r = both(P, L.mod, caches);
    const d = {}; M.forEach((k) => { d[k] = r[k] - base[k]; });
    (deltas[L.name] = deltas[L.name] || []).push(d);
    if (!best || d.runs_per_7 < best.d.runs_per_7) best = { name: L.name, d };
    if (L.name.startsWith('command')) {
      const fewer = {}; let tot = 0;
      for (const c in base.byCount) { fewer[c] = base.byCount[c] - (r.byCount[c] || 0); tot += fewer[c]; }
      for (const c in fewer) (conc[c] = conc[c] || []).push(fewer[c] / tot);
    }
  }
  wins[best.name] = (wins[best.name] || 0) + 1;
}
console.log(`simulated pitchers: ${NP} (true grades and mix, both hitter sides)`);
console.log('\nChange per lever (median over pitchers who have that pitch; runs per 7 innings, other columns in percentage points):');
console.log('  lever                          | pitches | runs/7  | K%     | BB%    | strike% | quality strike%');
for (const [nm, a] of Object.entries(deltas)) {
  const f = (k, s) => (k === 'runs_per_7' ? med(a.map((d) => d[k])).toFixed(3) : (100 * med(a.map((d) => d[k]))).toFixed(2)).padStart(s);
  console.log(`  ${nm.padEnd(30)} | ${String(a.length).padStart(7)} | ${f('runs_per_7', 7)} | ${f('K_pct', 6)} | ${f('BB_pct', 6)} | ${f('strike_pct', 7)} | ${f('quality_strike_pct', 8)}`);
}
console.log('\nBiggest lever (largest drop in runs per 7), share of pitchers:');
Object.entries(wins).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log(`  ${k.padEnd(30)} ${(100 * v / NP).toFixed(1)}%`));
console.log('\nWhere a command +1 gain lands: share of the drop in balls, by count (median over pitchers and pitches):');
console.log('  ' + T.COUNTS.map((c) => `${c} ${(100 * med(conc[c] || [0])).toFixed(1)}%`).join('  '));
