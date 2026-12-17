// A2b: how often the automatic pitch-version check (web/lib/dash_history.ts suggest) fires, on simulated upload days.
// Cases: nothing planted, and a side-break change of 3, 6 and 9 inches planted on one upload day (a sweeper turning into
// a gyro slider moves toward the arm side). N simulated pitchers per case, fixed seeds (written in the output).
// The simulation's sizes (decided by the loop, flagged), from the A0 report on the real college TrackMan file:
//   - 6 to 10 upload days per pitcher, a week apart; 3 to 12 of the pitch per day (A0: median 7), so some days have
//     fewer than the 5 the check needs;
//   - between days his averages move by a normal error of: side and up-down break 1.3 in, spin 73 rpm, speed 0.8 mph
//     (A0's upload-to-upload spread; up-down taken the same as side);
//   - within a day each pitch varies by: speed 1.0 mph, up-down 2.6 in, side 2.7 in, spin 85 rpm (A0's within-upload
//     spread, read as a standard deviation);
//   - the change starts on day c, drawn from the third day to the second-to-last (2 days before it, 1 after at least).
// Caught = a suggestion on the first day at or after the change with 5+ of the pitch. False alarm = a suggestion on any
// other day. With nothing planted, a pitcher with any suggestion is a false alarm.
//   node v14/analytics/a2/detector_sim.mjs [pitchers per case, default 1000] [first seed, default 20261217]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { suggest, DETECT } from '../../../web/lib/dash_history.ts';
const here = path.dirname(fileURLToPath(import.meta.url));
const N = Number(process.argv[2] || 1000), SEED0 = Number(process.argv[3] || 20261217);

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const normal = (r) => { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
const day = (i) => new Date(Date.UTC(2026, 1, 1) + i * 7 * 86400000).toISOString().slice(0, 10);
const r1 = (x) => Math.round(x * 10) / 10;
const BETWEEN = { hb: 1.3, ivb: 1.3, spin: 73, velo: 0.8 }, WITHIN = { hb: 2.7, ivb: 2.6, spin: 85, velo: 1.0 };

function pitcher(seed, plant) {
  const r = rng(seed), U = 6 + Math.floor(r() * 5), c = 2 + Math.floor(r() * (U - 3));
  const base = { hb: -8 + 3 * normal(r), ivb: 1 + 3 * normal(r), spin: 2300 + 200 * normal(r), velo: 72 + 3 * normal(r) };
  const points = [];
  for (let i = 0; i < U; i++) {
    const k = 3 + Math.floor(r() * 10), mu = {};
    for (const m of Object.keys(base)) mu[m] = base[m] + BETWEEN[m] * normal(r) + (m === 'hb' && i >= c ? plant : 0);
    const p = { date: day(i), sessions: ['bullpen'], n: k, relH: null, relS: null };
    for (const m of Object.keys(base)) {
      let s = 0; for (let j = 0; j < k; j++) s += mu[m] + WITHIN[m] * normal(r);
      p[m] = { n: k, avg: m === 'spin' ? Math.round(s / k) : r1(s / k) };
    }
    points.push(p);
  }
  return { points, c };
}

const lines = [], rows = [];
lines.push('A2b: the automatic pitch-version check on simulated upload days');
lines.push(`rule: jump >= ${JSON.stringify(DETECT.jump)}, >= ${DETECT.z}x the spread (floor ${JSON.stringify(DETECT.floor)}), ${DETECT.minBase}+ earlier days with ${DETECT.minPitches}+ of the pitch, confirmed by the next such day`);
lines.push(`pitchers per case: ${N}; seeds ${SEED0} .. ${SEED0 + N - 1} (the same pitchers in every case; only the planted size differs)`);
lines.push('');
lines.push('planted side break | caught (first usable day at or after it) | 95% range | missed | false alarm (another day) | 95% range');
const wilson95 = (k, n) => { const z = 1.959963984540054, p = k / n, d = 1 + z * z / n, cc = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return `${(100 * Math.max(0, cc - h)).toFixed(1)}-${(100 * Math.min(1, cc + h)).toFixed(1)}%`; };
for (const plant of [0, 3, 6, 9]) {
  let caught = 0, falseA = 0, noUsable = 0;
  for (let i = 0; i < N; i++) {
    const { points, c } = pitcher(SEED0 + i, plant);
    const sug = suggest(points, []);
    const first = points.findIndex((p, j) => j >= c && p.n >= DETECT.minPitches);
    const target = first < 0 ? null : points[first].date;
    if (plant && target === null) noUsable++;
    const hit = plant ? sug.some((s) => s.date === target) : false;
    const other = sug.some((s) => !(plant && s.date === target));
    if (hit) caught++;
    if (other) falseA++;
    rows.push({ plant, seed: SEED0 + i, days: points.length, change: c, target, suggestions: sug.map((s) => s.date) });
  }
  lines.push(`${plant ? plant + ' in' : 'nothing'} | ${plant ? `${caught} of ${N} = ${(100 * caught / N).toFixed(1)}%` : '-'} | ${plant ? wilson95(caught, N) : '-'} | ${plant ? N - caught : '-'}${noUsable ? ` (${noUsable} with no usable day after the change)` : ''} | ${falseA} of ${N} = ${(100 * falseA / N).toFixed(1)}% | ${wilson95(falseA, N)}`);
}
const text = lines.join('\n') + '\n';
process.stdout.write(text);
fs.mkdirSync(path.join(here, 'out'), { recursive: true });
fs.writeFileSync(path.join(here, 'out', 'detector_sim.txt'), text);
fs.writeFileSync(path.join(here, 'out', 'detector_sim_rows.jsonl'), rows.map((x) => JSON.stringify(x)).join('\n') + '\n');
