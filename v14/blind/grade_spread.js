// V1.4 blind set: the strike grades of every pitcher-kind record in the clean game halves, two ways, for the report.
//   pulled: as built (lib.gradeOf: the contract's pull, then its grade rule solved for the grade)
//   raw:    his raw ball ratio O/E straight through the same grade rule (no pull), to show why the pull matters
//   node v14/blind/grade_spread.js
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib.js');
const D = JSON.parse(fs.readFileSync(path.join(L.dataDir(), 'sides.json'), 'utf8'));
const B = JSON.parse(fs.readFileSync(L.P.bundle, 'utf8'));
const KB = { FB: 'Fastball', SL: 'Slider', CB: 'Curveball', CH: 'Change-Up' };
const h = { pulled: {}, raw: {} }, ns = [];
D.sides.forEach((s) => s.pitchers.forEach((p) => Object.entries(p.prior).forEach(([k, rec]) => {
  ns.push(rec[0]);
  const g = L.gradeOf(rec, k);
  h.pulled[g] = (h.pulled[g] || 0) + 1;
  const oe = rec[1] / rec[2];
  const r = oe <= 0 ? 10 : Math.max(1, Math.min(10, Math.round(5.5 - Math.log(oe) / B.grades.g_ball[KB[k]])));
  h.raw[r] = (h.raw[r] || 0) + 1;
})));
ns.sort((a, b) => a - b);
const n = ns.length, ends = (h.raw[1] || 0) + (h.raw[10] || 0);
console.log(`pitcher-kind records: ${n}; earlier pitches per record: median ${ns[n >> 1]}, 10th percentile ${ns[Math.floor(n / 10)]}, 90th ${ns[Math.floor(n * 0.9)]}`);
console.log('pulled (as built): ' + JSON.stringify(h.pulled));
console.log('raw (no pull):     ' + JSON.stringify(h.raw) + `; grade 1 or 10: ${ends} (${(100 * ends / n).toFixed(0)}%)`);
