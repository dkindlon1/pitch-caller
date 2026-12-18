// A3b recalibration, the fit (PASS_RULES_a3b_recal.md "The smooth calibration"): reads only out/a3b_fit_rows.jsonl
// (seeds 400000 + i) and writes out/a3b_fit.json (one (a, b) per lever and measure, and one for the before/after change)
// and out/a3b_fit_summary.txt.
//   W(n) = exp(a + b ln(n / 100)), n held between the minimum and 400. (a, b) minimizes the sum over the fit sizes at or
//   above the minimum of (coverage - 0.80)^2; grid -0.7..0.7 step 0.002; ties: smallest |b|, then smallest |a|.
// Coverage at a W is exact from each row's "needed widening": the smallest W whose range holds the truth.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const rows = fs.readFileSync(path.join(here, 'out', 'a3b_fit_rows.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const M = ['runs_per_7', 'K_pct', 'BB_pct', 'strike_pct', 'quality_strike_pct'];
const MINS = { command: 50, missing_bats: 100, change: 50 }, NMAX = 400;
// the smallest W >= 0 with lo <= truth <= hi, for the range [pt - W (pt - q0), pt + W (q1 - pt)] that never excludes pt
function needed(pt, q0, q1, t) {
  if (t === pt) return 0;
  if (t < pt) { const d = pt - q0; return d > 0 ? (pt - t) / d : Infinity; }
  const d = q1 - pt; return d > 0 ? (t - pt) / d : Infinity;
}
const grid = []; for (let k = -350; k <= 350; k++) grid.push(Math.round(k * 0.002 * 1000) / 1000);
function fit(bySize, min) {
  // bySize: Map n -> sorted needed widenings
  const sizes = [...bySize.keys()].filter((n) => n >= min).sort((a, b) => a - b);
  const cov = (arr, w) => { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] <= w) lo = m + 1; else hi = m; } return lo / arr.length; };
  let best = null;
  for (const a of grid) for (const b of grid) {
    let loss = 0;
    for (const n of sizes) { const w = Math.exp(a + b * Math.log(Math.min(NMAX, Math.max(min, n)) / 100)); const c = cov(bySize.get(n), w) - 0.8; loss += c * c; }
    if (!best || loss < best.loss - 1e-15 || (Math.abs(loss - best.loss) <= 1e-15 && (Math.abs(b) < Math.abs(best.b) || (Math.abs(b) === Math.abs(best.b) && Math.abs(a) < Math.abs(best.a))))) best = { a, b, loss };
  }
  const per = sizes.map((n) => { const w = Math.exp(best.a + best.b * Math.log(Math.min(NMAX, Math.max(min, n)) / 100)); return { n, w, cov: cov(bySize.get(n), w), raw: cov(bySize.get(n), 1), count: bySize.get(n).length }; });
  return { a: best.a, b: best.b, loss: best.loss, per };
}
const out = { command: {}, missing_bats: {}, change: null }, lines = ['A3b recalibration fit (seeds 400000 + i; ' + new Set(rows.map((r) => r.i)).size + ' pitchers)', '',
  'W(n) = exp(a + b ln(n/100)), n held between the minimum and 400. Coverage at the fit sizes: unwidened -> with W(n).', ''];
for (const l of ['command', 'missing_bats']) for (const k of M) {
  const by = new Map();
  for (const r of rows) { const x = r.levers[l]; if (!x || !x.point) continue; (by.get(r.N) || by.set(r.N, []).get(r.N)).push(needed(x.point[k], x.q[k][0], x.q[k][1], r.truth[l][k])); }
  for (const v of by.values()) v.sort((a, b) => a - b);
  const f = fit(by, MINS[l]);
  out[l][k] = { a: f.a, b: f.b };
  lines.push(`${l.padEnd(13)} ${k.padEnd(19)} a ${f.a.toFixed(3).padStart(6)}  b ${f.b.toFixed(3).padStart(6)}   ` + f.per.map((p) => `${p.n}: ${(100 * p.raw).toFixed(1)}% -> W ${p.w.toFixed(3)} ${(100 * p.cov).toFixed(1)}% (${p.count})`).join('; '));
}
{
  const by = new Map();
  for (const r of rows) for (const c of ['none', 'command', 'missing_bats']) { const m = r.measured[c]; (by.get(r.N) || by.set(r.N, []).get(r.N)).push(needed(m.point, m.q10, m.q90, m.truth)); }
  for (const v of by.values()) v.sort((a, b) => a - b);
  const f = fit(by, MINS.change);
  out.change = { a: f.a, b: f.b };
  lines.push('', `before/after change (runs per 7, pooled over nothing planted, +1 command, +1 missing bats)  a ${f.a.toFixed(3)}  b ${f.b.toFixed(3)}   ` + f.per.map((p) => `${p.n}: ${(100 * p.raw).toFixed(1)}% -> W ${p.w.toFixed(3)} ${(100 * p.cov).toFixed(1)}% (${p.count})`).join('; '));
}
lines.push('', 'Velocity: W = 1 at every size (ruling 4: never narrowed).');
fs.writeFileSync(path.join(here, 'out', 'a3b_fit.json'), JSON.stringify(out, null, 1) + '\n');
fs.writeFileSync(path.join(here, 'out', 'a3b_fit_summary.txt'), lines.join('\n') + '\n');
console.log(lines.join('\n'));
