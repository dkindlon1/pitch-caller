// A3b: read the proof rows and apply PASS_RULES_a3b.md.
//   node v14/analytics/a3/summary_a3b.mjs fit      -> out/a3b_widen.json + out/a3b_calib_summary.txt (rule 2: W per lever
//                                                     and measure, the smallest W >= 1 in steps of 0.01 whose pooled
//                                                     coverage over the shown sizes is at least 80%)
//   node v14/analytics/a3/summary_a3b.mjs verify   -> out/a3b_verify_summary.txt (rules 2 to 5 on the fresh pitchers)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const MODE = process.argv[2] || 'verify';
const M = ['runs_per_7', 'K_pct', 'BB_pct', 'strike_pct', 'quality_strike_pct'], PRINTED = ['runs_per_7', 'K_pct', 'BB_pct'];
const L = ['command', 'missing_bats', 'velocity'];
const read = (f) => fs.readFileSync(path.join(here, 'out', f), 'utf8').trim().split('\n').map((x) => JSON.parse(x));
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-');
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };
// the module's range for a widening w (web/lib/projected.ts): never inside the point
const rangeW = (pt, q, w) => [Math.min(pt, pt - w * (pt - q[0])), Math.max(pt, pt + w * (q[1] - pt))];
const covers = (x, l, m, w) => { const r = rangeW(x.levers[l].point[m], x.levers[l].q[m], w); return r[0] <= x.truth[l][m] && x.truth[l][m] <= r[1]; };
const shownRows = (rows, l) => rows.filter((x) => x.levers[l] && x.levers[l].point);

if (MODE === 'fit') {
  const rows = read('a3b_calib_rows.jsonl');
  const W = {}, lines = ['A3b calibration (seeds 61000 + i): widening W per lever and measure, fitted so pooled coverage over the shown sizes is at least 80%', ''];
  lines.push('lever          measure              ranges  coverage at W=1  W      coverage at W');
  for (const l of L) {
    W[l] = {};
    const xs = shownRows(rows, l);
    for (const m of M) {
      let w = 1;
      const cov = (w) => xs.filter((x) => covers(x, l, m, w)).length / xs.length;
      while (cov(w) < 0.8 && w < 5) w = Math.round((w + 0.01) * 100) / 100;
      W[l][m] = w;
      lines.push(`${l.padEnd(14)} ${m.padEnd(20)} ${String(xs.length).padStart(6)}  ${(100 * cov(1)).toFixed(1).padStart(14)}%  ${w.toFixed(2)}  ${(100 * cov(w)).toFixed(1)}%`);
    }
  }
  fs.writeFileSync(path.join(here, 'out', 'a3b_widen.json'), JSON.stringify(W, null, 1) + '\n');
  fs.writeFileSync(path.join(here, 'out', 'a3b_calib_summary.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
} else {
  const rows = read('a3b_verify_rows.jsonl');
  const W = JSON.parse(fs.readFileSync(path.join(here, 'out', 'a3b_widen.json'), 'utf8'));
  const sizes = [...new Set(rows.map((x) => x.N))].sort((a, b) => a - b);
  const MINS = { command: 50, missing_bats: 100, velocity: 100 };
  const out = ['A3b verification (seeds 71000 + i), the module as built (its WIDEN, out/a3b_widen.json)', ''];
  let fail = [], relabel = [], veloOk = [];
  out.push('Rule 2 (coverage of the true change by the range printed as 80%) and rule 3 (minimums): by lever and size of his pitches of that pitch');
  out.push('lever          size  pitchers  runs/7   K%       BB%      strike%  quality%  width/change  wrong sign  rule 2+3');
  for (const l of L) for (const N of sizes) {
    const all = rows.filter((x) => x.N === N && x.levers[l]);
    const xs = all.filter((x) => x.levers[l].point);
    if (!xs.length) { out.push(`${l.padEnd(14)} ${String(N).padStart(4)}  ${String(all.length).padStart(8)}  not enough yet (under the minimum: no number)`); continue; }
    const c = (m) => xs.filter((x) => covers(x, l, m, W[l][m])).length;
    const widths = xs.map((x) => { const r = rangeW(x.levers[l].point.runs_per_7, x.levers[l].q.runs_per_7, W[l].runs_per_7); return r[1] - r[0]; });
    const ratio = med(widths) / med(xs.map((x) => Math.abs(x.truth[l].runs_per_7)));
    const wrong = xs.filter((x) => Math.sign(x.levers[l].point.runs_per_7) !== Math.sign(x.truth[l].runs_per_7)).length;
    const covOk = PRINTED.every((m) => { const v = 100 * c(m) / xs.length; return v >= 77 && v <= 83; });
    const r3 = (100 * c('runs_per_7') / xs.length >= 77 && 100 * c('runs_per_7') / xs.length <= 83) && ratio <= 2 && wrong / xs.length <= 0.10;
    const verdict = `${covOk ? 'coverage ok' : 'COVERAGE OUT'}; ${r3 ? 'minimum holds' : 'MINIMUM FAILS'}`;
    if (N >= MINS[l] && l !== 'velocity' && !r3) fail.push(`${l} at ${N}: minimum fails`);
    // rule 2: a printed measure (K%, BB%) outside 77-83 at a shown size is relabeled with its measured coverage rounded
    // down to a whole 5; runs per 7 outside it fails rule 3 (stop) for command and missing bats
    if (N >= MINS[l]) for (const m of PRINTED) { const v = 100 * c(m) / xs.length; if (v < 77 || v > 83) relabel.push(`${l} ${m} at ${N}: ${v.toFixed(1)}% -> label ${Math.floor(v / 5) * 5}%`); }
    if (l === 'velocity' && r3) veloOk.push(N);
    out.push(`${l.padEnd(14)} ${String(N).padStart(4)}  ${String(xs.length).padStart(8)}  ${M.map((m) => pct(c(m), xs.length).padStart(7)).join('  ')}  ${ratio.toFixed(2).padStart(12)}  ${pct(wrong, xs.length).padStart(10)}  ${verdict}`);
  }
  out.push('', 'Rule 4 (measured change of the projection\'s own numbers, after minus before, runs per 7; 80% range from resampling both)');
  out.push('size  nothing planted: range holds 0 / false gain   command +1: range holds truth / gain shown   missing bats +1: range holds truth / gain shown');
  for (const N of sizes) {
    const xs = rows.filter((x) => x.N === N && x.measured);
    const hold = (k) => xs.filter((x) => x.measured[k].q10 <= x.measured[k].truth && x.measured[k].truth <= x.measured[k].q90).length;
    const gain = (k) => xs.filter((x) => x.measured[k].q90 < 0).length;
    const fg = gain('none') / xs.length;
    if (fg > 0.12) fail.push(`false gain at ${N}: ${(100 * fg).toFixed(1)}%`);
    out.push(`${String(N).padStart(4)}  ${pct(hold('none'), xs.length).padStart(20)} / ${pct(gain('none'), xs.length).padStart(6)}       ${pct(hold('command'), xs.length).padStart(16)} / ${pct(gain('command'), xs.length).padStart(6)}       ${pct(hold('missing_bats'), xs.length).padStart(18)} / ${pct(gain('missing_bats'), xs.length).padStart(6)}`);
  }
  // the range judged here is the module's own printed range (recomputed from the resample percentiles and W, and checked)
  let off = 0, seen = 0;
  for (const x of rows) for (const l of L) if (x.levers[l] && x.levers[l].point) for (const m of M) { seen++; const r = rangeW(x.levers[l].point[m], x.levers[l].q[m], W[l][m]);
    if (Math.abs(r[0] - x.levers[l].range[m][0]) > 1e-15 || Math.abs(r[1] - x.levers[l].range[m][1]) > 1e-15) off++; }
  out.push('', `The module's printed ranges equal the ranges judged here: ${seen - off} of ${seen}`);
  if (off) fail.push(`${off} printed ranges differ from the judged ones (WIDEN in projected.ts is not out/a3b_widen.json)`);
  out.push('', 'Rule 5: velocity\'s truth is the same HS association, so its coverage is sampling only, not whether the association holds for him.');
  out.push('', relabel.length ? 'Relabeled (rule 2): ' + relabel.join('; ') : 'Relabeled (rule 2): none, every printed measure covers 77-83% at every shown size');
  const vmin = [100, 200, 400].find((n) => veloOk.includes(n) && veloOk.filter((x) => x >= n).length === [100, 200, 400].filter((x) => x >= n).length);
  out.push(`Velocity minimum proposed (rule 5, the loop's choice, flagged; Drew decides): ${vmin ? vmin + ' fastballs' : 'none of 100/200/400 holds rule 3'}`);
  out.push('', fail.length ? 'RESULT: STOP. ' + fail.join('; ') : 'RESULT: every rule holds');
  fs.writeFileSync(path.join(here, 'out', 'a3b_verify_summary.txt'), out.join('\n') + '\n');
  console.log(out.join('\n'));
}
