// A3b recalibration, verify (PASS_RULES_a3b_recal.md verify rules 2 to 6) on out/a3b_reverify_rows.jsonl (seeds 500000 + i).
// Ranges are judged as the module prints them: its own widening function (web/lib/projected.ts widenAt) and, for the
// before/after change, the fitted change curve (out/a3b_fit.json). Writes out/a3b_reverify_summary.txt and
// out/a3b_reverify_counts.json (the counts the independent Python read must reproduce).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { widenAt, curveAt, MIN } from '../../../web/lib/projected.ts';
const here = path.dirname(fileURLToPath(import.meta.url));
const rows = fs.readFileSync(path.join(here, 'out', 'a3b_reverify_rows.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const FIT = JSON.parse(fs.readFileSync(path.join(here, 'out', 'a3b_fit.json'), 'utf8'));
const M = ['runs_per_7', 'K_pct', 'BB_pct', 'strike_pct', 'quality_strike_pct'], PRINTED = ['runs_per_7', 'K_pct', 'BB_pct'];
const L = ['command', 'missing_bats', 'velocity'];
const sizes = [...new Set(rows.map((r) => r.N))].sort((a, b) => a - b);
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-');
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const rangeOf = (pt, q0, q1, w) => [Math.min(pt, pt - w * (pt - q0)), Math.max(pt, pt + w * (q1 - pt))];
const lev = (x, l, k) => rangeOf(x.levers[l].point[k], x.levers[l].q[k][0], x.levers[l].q[k][1], widenAt(l, k, x.levers[l].n));
const chg = (m, N) => rangeOf(m.point, m.q10, m.q90, curveAt(FIT.change, N, 50));
const fail = [], counts = { coverage: {}, change: {} };
const out = [`A3b recalibration verify (seeds 500000 + i, ${new Set(rows.map((r) => r.i)).size} pitchers), the module as built`, ''];

// rule 6: the module's printed ranges are the judged ranges
let seen = 0, off = 0;
for (const x of rows) for (const l of L) if (x.levers[l] && x.levers[l].point) for (const k of M) { seen++; const r = lev(x, l, k), p = x.levers[l].range[k];
  if (Math.abs(r[0] - p[0]) > 1e-12 || Math.abs(r[1] - p[1]) > 1e-12) off++; }
out.push(`Rule 6: the module's printed ranges equal the judged ranges: ${seen - off} of ${seen}`, '');
if (off) fail.push(`rule 6: ${off} printed ranges differ`);

out.push('Rules 2, 3 and 5: how often the printed range held the true change, by lever and size of his pitches of that pitch');
out.push('lever          size  pitchers  runs/7   K%       BB%      strike%  quality%  width/change  wrong sign  verdict');
const veloOk = {};
for (const l of L) for (const N of sizes) {
  const all = rows.filter((x) => x.N === N && x.levers[l]);
  const xs = all.filter((x) => x.levers[l].point);
  if (!xs.length) { out.push(`${l.padEnd(14)} ${String(N).padStart(4)}  ${String(all.length).padStart(8)}  not enough yet (under the minimum: no number)`); continue; }
  const c = Object.fromEntries(M.map((k) => [k, xs.filter((x) => { const r = lev(x, l, k), t = x.truth[l][k]; return r[0] <= t && t <= r[1]; }).length]));
  counts.coverage[`${l}|${N}`] = { n: xs.length, ...c };
  const ratio = med(xs.map((x) => { const r = lev(x, l, 'runs_per_7'); return r[1] - r[0]; })) / med(xs.map((x) => Math.abs(x.truth[l].runs_per_7)));
  const wrong = xs.filter((x) => Math.sign(x.levers[l].point.runs_per_7) !== Math.sign(x.truth[l].runs_per_7)).length;
  const cv = (k) => 100 * c[k] / xs.length;
  let verdict;
  if (l === 'velocity') {
    const ok = PRINTED.every((k) => cv(k) >= 77);
    veloOk[N] = ok; verdict = ok ? 'at least 77%: ok' : 'UNDER 77%';
  } else {
    const covOk = PRINTED.every((k) => cv(k) >= 77 && cv(k) <= 85 /* ceiling amended 83 -> 85, Drew, Dec 18 fifth set (after the verify results were read) */), minOk = ratio <= 2 && wrong / xs.length <= 0.10;
    verdict = `${covOk ? 'coverage ok' : 'COVERAGE OUT'}; ${minOk ? 'width and sign ok' : 'WIDTH OR SIGN FAILS'}`;
    if (N >= MIN[l] && !covOk) fail.push(`rule 2: ${l} at ${N} (${PRINTED.map((k) => cv(k).toFixed(1)).join('/')})`);
    if (N >= MIN[l] && !minOk) fail.push(`rule 3: ${l} at ${N}`);
  }
  out.push(`${l.padEnd(14)} ${String(N).padStart(4)}  ${String(xs.length).padStart(8)}  ${M.map((k) => pct(c[k], xs.length).padStart(7)).join('  ')}  ${ratio.toFixed(2).padStart(12)}  ${pct(wrong, xs.length).padStart(10)}  ${verdict}`);
}
// rule 5: velocity's minimum
const vs = sizes.filter((n) => n >= 100);
const vmin = vs.find((n) => vs.filter((m) => m >= n).every((m) => veloOk[m]));
if (vmin === undefined) fail.push('rule 5: velocity under 77% at every starting size');
out.push('', `Velocity minimum: ${vmin === 100 ? '100 fastballs (coverage at least 77% at every size from 100 up)' : vmin ? vmin + ' fastballs (coverage at 100 failed; the smallest size from which every larger size passes; for Drew)' : 'none'}`);

out.push('', 'Rule 4: the calibrated before/after range (runs per 7, after minus before, same size)');
out.push('size  nothing planted: holds 0 / FALSE GAIN   command +1: holds truth / shows a gain   missing bats +1: holds truth / shows a gain');
for (const N of sizes) {
  const xs = rows.filter((x) => x.N === N);
  const hold = (k) => xs.filter((x) => { const r = chg(x.measured[k], N); return r[0] <= x.measured[k].truth && x.measured[k].truth <= r[1]; }).length;
  const gain = (k) => xs.filter((x) => chg(x.measured[k], N)[1] < 0).length;
  const fg = gain('none');
  counts.change[N] = { n: xs.length, hold_none: hold('none'), gain_none: fg, hold_command: hold('command'), gain_command: gain('command'), hold_missing_bats: hold('missing_bats'), gain_missing_bats: gain('missing_bats') };
  if (N >= 50 && fg / xs.length > 0.12) fail.push(`rule 4: false gain ${pct(fg, xs.length)} at ${N}`);
  out.push(`${String(N).padStart(4)}  ${pct(hold('none'), xs.length).padStart(14)} / ${pct(fg, xs.length).padStart(6)}${N < 50 ? ' (reported)' : '           '}   ${pct(hold('command'), xs.length).padStart(14)} / ${pct(gain('command'), xs.length).padStart(6)}            ${pct(hold('missing_bats'), xs.length).padStart(14)} / ${pct(gain('missing_bats'), xs.length).padStart(6)}`);
}
out.push('', 'Velocity\'s truth is the same HS association, so its coverage measures sampling only, not whether the association holds for him (ruling 4).');
out.push('', fail.length ? 'RESULT: STOP. ' + fail.join('; ') : 'RESULT: every verify rule (2 to 6) holds');
fs.writeFileSync(path.join(here, 'out', 'a3b_reverify_counts.json'), JSON.stringify(counts) + '\n');
fs.writeFileSync(path.join(here, 'out', 'a3b_reverify_summary.txt'), out.join('\n') + '\n');
console.log(out.join('\n'));
