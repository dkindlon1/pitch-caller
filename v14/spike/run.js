// V1.4 spike driver (node is the speed gate).
//   node v14/spike/run.js bench [--reps 7] [--json out.json]   timing grid: 4 / 6 / 8 pitches x HS / D3 / D1 x
//                                                               sharpness low / mid / high x belief option a / b
//   node v14/spike/run.js twin spec.json outdir                 the twin check's JS side (proto.py compares)
// Times are wall ms (process.hrtime) on one thread; no GPU.
"use strict";
const fs = require("fs");
const P = require("./proto.js");

// first-call states: the count and what the hitter has seen this at-bat (FB, breaking, CH counts)
const FIRST = [[0, 0, [0, 0, 0]], [2, 0, [2, 0, 0]], [3, 1, [2, 1, 1]], [1, 1, [1, 1, 0]], [3, 2, [3, 1, 1]], [3, 0, [3, 0, 0]]];
const pct = (xs, q) => { const a = xs.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(q * (a.length - 1) + 0.5))]; };
const tv = (p, q) => { let d = 0; for (let a = 0; a < p.length; a++) d += Math.abs(p[a] - q[a]); return d / 2; };

function oneAtBat(n, level, sharp, option, data, prev) {
  // prev: the previous at-bat's {prep, ctx, tab} with the same arsenal (warm) or null (cold)
  const t0 = P.now();
  let ars, s, prep;
  if (prev) { prep = prev.prep; ars = prep.ars; s = P.rep(prev.s, { outs: prev.s.outs + 1 }); }
  else { [ars, s] = P.worstState(n, level); prep = P.Prep(ars, s, data); }
  const tPrep = P.now() - t0;
  const ctx = P.Ctx(prep, s, data, [], prev ? prev.ctx.buf : null);
  const t1 = P.now();
  const tab = P.solveTable(ctx, sharp, option, prev ? prev.tab : null);
  const tSolve = P.now() - t1;
  let tFirst = 0; const roots = [];
  for (const [b, k, seen] of FIRST) {
    const t2 = P.now();
    const r = P.firstCall(ctx, tab, P.rep(s, { balls: b, strikes: k }), seen);
    tFirst = Math.max(tFirst, P.now() - t2);
    roots.push(r);
  }
  const it = tab.stats.map((x) => x[2]);
  return { prep, ctx, tab, s, roots, t: { prep: tPrep, fill: ctx.t_fill, solve: tSolve, first: tFirst, total: tPrep + ctx.t_fill + tSolve + tFirst },
    it_max: Math.max(...it), it_med: pct(it, 0.5), nonconv: tab.stats.filter((x) => !x[3]).length, states: tab.stats.length };
}

function bench(reps, out) {
  const data = P.loadData();
  // the very first at-bat after the app loads (JIT cold), reported on its own
  const launch = oneAtBat(8, "college_d3", "mid", "b", data, null).t;
  const rows = [];
  for (const n of [4, 6, 8]) for (const level of ["hs", "college_d3", "college_d1"]) for (const sharp of ["low", "mid", "high"]) for (const option of ["a", "b"]) {
    const cold = [], warm = []; let meta = null, tvAB = null;
    for (let r = 0; r < reps; r++) {
      const c = oneAtBat(n, level, sharp, option, data, null);
      const w = oneAtBat(n, level, sharp, option, data, c);
      cold.push(c.t); warm.push(w.t);
      if (!meta) meta = { it_max: Math.max(c.it_max, w.it_max), it_med: c.it_med, nonconv: c.nonconv + w.nonconv, states: c.states, roots: c.roots };
    }
    const sum = (arr) => { const o = {}; for (const k of ["prep", "fill", "solve", "first", "total"]) { const xs = arr.map((x) => x[k]); o[k] = { med: +pct(xs, 0.5).toFixed(2), worst: +Math.max(...xs).toFixed(2) }; } return o; };
    rows.push({ n, level, sharp, option, cold: sum(cold), warm: sum(warm), it_max: meta.it_max, it_med: meta.it_med, nonconv: meta.nonconv, states: meta.states,
      roots: meta.roots.map((r) => Array.from(r.pi)) });
    process.stderr.write(`${n} ${level} ${sharp} ${option}: cold total med ${rows[rows.length - 1].cold.total.med} worst ${rows[rows.length - 1].cold.total.worst}\n`);
  }
  // option a vs b: how much the first calls differ (same arsenal / level / sharpness)
  for (const r of rows) if (r.option === "b") {
    const a = rows.find((x) => x.n === r.n && x.level === r.level && x.sharp === r.sharp && x.option === "a");
    r.tv_vs_a = FIRST.map((f, i) => +tv(r.roots[i], a.roots[i]).toFixed(4));
  }
  for (const r of rows) delete r.roots;
  const worst = (key, phase) => Math.max(...rows.map((r) => r[key][phase].worst));
  const res = { launch_first_ab_ms: launch, reps, worst_cold_total: worst("cold", "total"), worst_warm_total: worst("warm", "total"),
    worst_first_only: Math.max(worst("cold", "first"), worst("warm", "first")), rows };
  if (out) fs.writeFileSync(out, JSON.stringify(res, null, 1));
  console.log(JSON.stringify({ launch_first_ab_ms: launch, worst_cold_total: res.worst_cold_total, worst_warm_total: res.worst_warm_total, worst_first_only: res.worst_first_only }));
}

function twin(specPath, outdir) {
  // spec: [{id, n, level, sharp, option, first: [[b, k, seen], ...], exclude: [...]}]
  const data = P.loadData();
  const spec = JSON.parse(fs.readFileSync(specPath, "utf8"));
  const res = {};
  for (const c of spec) {
    const [ars, s] = P.worstState(c.n, c.level);
    const prep = P.Prep(ars, s, data), ctx = P.Ctx(prep, s, data, c.exclude || []);
    const tab = P.solveTable(ctx, c.sharp, c.option);
    fs.writeFileSync(`${outdir}/${c.id}_Pc.bin`, Buffer.from(ctx.Pc.buffer));
    fs.writeFileSync(`${outdir}/${c.id}_IPc.bin`, Buffer.from(ctx.IPc.buffer));
    res[c.id] = { V: tab.V, W: prep.W ? Array.from(prep.W) : null, roots: c.first.map(([b, k, seen]) => Array.from(P.firstCall(ctx, tab, P.rep(s, { balls: b, strikes: k }), seen).pi)),
      it: tab.stats.map((x) => x[2]) };
  }
  fs.writeFileSync(`${outdir}/twin_js.json`, JSON.stringify(res));
}

const argv = process.argv.slice(2);
if (argv[0] === "bench") bench(argv.includes("--reps") ? +argv[argv.indexOf("--reps") + 1] : 7, argv.includes("--json") ? argv[argv.indexOf("--json") + 1] : null);
else if (argv[0] === "twin") twin(argv[1], argv[2]);
else { console.error("usage: node v14/spike/run.js bench|twin ..."); process.exitCode = 2; }
