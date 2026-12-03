// V1.4 gate G5 (pace): engine CPU time per call in node, on worst-case game states: 4 / 6 / 8 pitches, every pitch with
// a landing record near the not-landing line, half the pitches near the confidence cutoff, and a hitter read active.
// Reports, per arsenal size: the PA table solve, the first root call, and the repeat call (ms of process CPU time).
// Gate: the worst first call (solve + call) <= 700 ms CPU (Drew, Dec 2: quality over speed; 0.67 s was fine). usage: node v14/pace.js [--json]
const E = require("../app/engine.js");
E.init(JSON.parse(require("fs").readFileSync(__dirname + "/../app/engine_data.json", "utf8")));
const V = E.v08, P = E.Pitch;
const KINDS = [["Fastball", "FB", "rides", 86], ["Slider", "SL", "tight", 78], ["Changeup", "CH", "fade", 78],
  ["Curveball", "CB", "12-6", 72], ["Sinker", "SI", "run", 85], ["Cutter", "FC", "hard", 83], ["Splitter", "CH", "split", 80],
  ["Sweeper", "SL", "sweeper", 76]];
const cpu = (f) => { const t = process.cpuUsage(); const r = f(); const d = process.cpuUsage(t); return [r, (d.user + d.system) / 1000]; };
const rows = [];
for (const n of [4, 6, 8]) {
  for (const level of ["hs", "college_d3"]) {
    const ars = KINDS.slice(0, n).map(([name, kind, shape, velo], i) =>
      P({ name, kind, grade: 3, command: 3, conf: i % 2 ? 0.52 : 0.8, shape, velo }));   // odd pitches sit near the cutoff
    const landing = {};
    for (const p of ars) landing[p.name] = [3, 9];   // 3 of 9 strikes: near the not-landing line for most kinds
    const s0 = E.Situation({ balls: 0, strikes: 0, outs: 1, bases: [false, false, false], level, inning: 6, margin: 0,
      landing_today: landing, timing: { FB: 0.6 } });
    const [tab, tSolve] = cpu(() => V.solveTable(ars, s0));
    let worstFirst = 0, worstRepeat = 0;
    for (const [b, k] of [[0, 0], [2, 0], [3, 1], [1, 1], [3, 2]]) {
      const s = Object.assign({}, s0, { balls: b, strikes: k });
      const t2 = Object.assign(Object.create(Object.getPrototypeOf(tab)), tab);   // fresh per-PA caches for the "first" call
      delete t2._notap;
      const [, tFirst] = cpu(() => V.callV08(ars, s, { tab: t2, rng: () => 0.5 }));
      const [, tRep] = cpu(() => V.callV08(ars, s, { tab: t2, rng: () => 0.5 }));
      worstFirst = Math.max(worstFirst, tFirst);
      worstRepeat = Math.max(worstRepeat, tRep);
    }
    rows.push({ pitches: n, level, solve_ms: +tSolve.toFixed(1), first_call_ms: +worstFirst.toFixed(1),
      repeat_call_ms: +worstRepeat.toFixed(1), first_total_ms: +(tSolve + worstFirst).toFixed(1) });
  }
}
const worst = Math.max(...rows.map((r) => r.first_total_ms));
const out = { gate: "G5 pace", limit_ms: 700, worst_first_total_ms: +worst.toFixed(1), pass: worst <= 700, rows };
if (process.argv.includes("--json")) console.log(JSON.stringify(out));
else { console.table(rows); console.log(`worst first call (solve + call): ${worst.toFixed(1)} ms CPU, limit 700: ${out.pass ? "PASS" : "FAIL"}`); }
process.exitCode = out.pass ? 0 : 1;
