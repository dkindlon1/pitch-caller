// A0 questions 3 and 4: summary of v14/analytics/out/q34_raw.jsonl (see q34_planted.js for what each field is).
// Labels for one before/after comparison, as outcome tracking words them (web/lib/peak.js, Benjamini-Hochberg with one
// test): "clear" = the 95% range leaves out zero; "early sign" = the 80% range leaves out zero (p <= 0.2).
'use strict';
const fs = require('fs');
const path = require('path');
const L = fs.readFileSync(path.join(__dirname, 'out', process.argv[2] || 'q34_raw.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const NS = [...new Set(L.map((x) => x.N))].sort((a, b) => a - b);
const M = ['runs_per_7', 'K_pct', 'BB_pct'];
const pctS = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-');
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : NaN; };
const scale = (m, v) => (m === 'runs_per_7' ? v.toFixed(3) : (100 * v).toFixed(2));
const unit = (m) => (m === 'runs_per_7' ? 'runs' : 'points');
// a gain: fewer runs, more strikeouts, fewer walks
const gainSign = { runs_per_7: -1, K_pct: 1, BB_pct: -1, strike_pct: 1 };
console.log(`rows ${L.length}; pitchers ${new Set(L.map((x) => x.i)).size}; sizes ${NS.join(', ')}; pitch mixes ${JSON.stringify(L.filter((x) => x.N === NS[0]).reduce((a, x) => { a[x.mix] = (a[x.mix] || 0) + 1; return a; }, {}))}`);

function table(caseKey, truthKey, title) {
  console.log(`\n${title}`);
  for (const m of M) {
    console.log(`  ${m} (${unit(m)})`);
    console.log('    pitches | true change (median) | estimate (median) | 80% range width (median) | range holds the truth | 95% holds | sign wrong');
    for (const N of NS) {
      const R = L.filter((x) => x.N === N);
      const tr = R.map((x) => (truthKey ? x.truth[truthKey][m] : 0));
      const pt = R.map((x) => x.point[caseKey][m]);
      const r = R.map((x) => x.ranges[caseKey][m]);
      const hold80 = R.filter((x, j) => r[j][1] <= tr[j] && tr[j] <= r[j][2]).length;
      const hold95 = R.filter((x, j) => r[j][0] <= tr[j] && tr[j] <= r[j][3]).length;
      const wrong = truthKey ? R.filter((x, j) => Math.sign(pt[j]) !== Math.sign(tr[j]) && pt[j] !== 0).length : null;
      console.log(`    ${String(N).padStart(7)} | ${scale(m, med(tr)).padStart(20)} | ${scale(m, med(pt)).padStart(17)} | ${scale(m, med(r.map((z) => z[2] - z[1]))).padStart(24)} | ${pctS(hold80, R.length).padStart(21)} | ${pctS(hold95, R.length).padStart(9)} | ${wrong === null ? '-' : pctS(wrong, R.length)}`);
    }
  }
}
table('f_strike', 'strike', 'FORECAST from his pitches: strike grade +1 on one pitch (true change = what +1 really does for him)');
table('f_conf', 'conf', 'FORECAST from his pitches: confidence grade +1 on one pitch');
const HAS_CHANGE = 'c_none' in L[0].point;
if (HAS_CHANGE) table('c_strike', 'strike', 'MEASURED CHANGE, before vs after, strike grade +1 really planted');
if (HAS_CHANGE) table('c_conf', 'conf', 'MEASURED CHANGE, before vs after, confidence grade +1 really planted');
if (HAS_CHANGE) table('c_none', null, 'MEASURED CHANGE, nothing planted (true change 0)');

if (HAS_CHANGE) console.log('\nLABELS on a measured change (runs per 7; a gain = fewer runs): share of pitchers labeled');
if (HAS_CHANGE) console.log('    pitches | case             | "clear" gain | "early sign" gain or better | "clear" loss');
if (HAS_CHANGE) for (const N of NS) for (const [c, nm] of [['c_none', 'nothing planted'], ['c_strike', 'strike +1'], ['c_conf', 'confidence +1']]) {
  const R = L.filter((x) => x.N === N);
  const clearGain = R.filter((x) => x.ranges[c].runs_per_7[3] < 0).length;
  const earlyGain = R.filter((x) => x.ranges[c].runs_per_7[2] < 0).length;
  const clearLoss = R.filter((x) => x.ranges[c].runs_per_7[0] > 0).length;
  console.log(`    ${String(N).padStart(7)} | ${nm.padEnd(16)} | ${pctS(clearGain, R.length).padStart(12)} | ${pctS(earlyGain, R.length).padStart(27)} | ${pctS(clearLoss, R.length).padStart(12)}`);
}
// share of the forecast's range that is the projection's own size: how big is the change vs the range
console.log('\nFORECAST size vs its range (runs per 7): median |estimate| / 80% range width');
for (const N of NS) {
  const R = L.filter((x) => x.N === N);
  for (const c of ['f_strike', 'f_conf']) {
    const v = R.map((x) => Math.abs(x.point[c].runs_per_7) / Math.max(1e-12, x.ranges[c].runs_per_7[2] - x.ranges[c].runs_per_7[1]));
    process.stdout.write(`  ${N} ${c}: ${med(v).toFixed(2)}   `);
  }
  console.log();
}
// how far the forecast is from the truth, relative to the truth (median absolute error / median |truth|)
console.log('\nFORECAST error (runs per 7): median |estimate - truth|, and as a share of the median |truth|');
for (const N of NS) {
  const R = L.filter((x) => x.N === N);
  const s = ['strike', 'conf'].map((k) => {
    const e = R.map((x) => Math.abs(x.point['f_' + k].runs_per_7 - x.truth[k].runs_per_7));
    return `${k}: ${med(e).toFixed(3)} (${(100 * med(e) / med(R.map((x) => Math.abs(x.truth[k].runs_per_7)))).toFixed(0)}%)`;
  });
  console.log(`  ${N}: ${s.join('; ')}`);
}
