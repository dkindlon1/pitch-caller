// V1.4 job 10i (review 2, blocker 1): how big is the "better" edge that keeps a call that starts nothing in the draw?
//   node v14/job10i/edges.js --engine <job 10i's engine> --bundle <file> --parts <games part folder run with --c2check>
//   -> v14/job10i/edges.md and v14/job10i/edges.txt   (nothing else is written)
// For every group-3 draw whose pool keeps a close call that starts no open setup (option B), the edge between that call and
// the worst starter W, as a share of the close margin. Gap / margin = 1 - weight (contract 4.2 step 3), so the share is the
// weight difference w(call) - w(W). Per draw the smallest such edge is counted (the kept call closest to W).
// Sources: job 10d's B4 grid (b4grid.js's code, read from its text, same states and seeds; the engine loaded with the pool
// line of common.js instrumented); job 10i's games (plain / real: v14/job10e/games.js's c2_edge column); read-through rows 18
// and 27 (compare.js's states). Also the boost: draws holding a fastball chase-up and a better strike of the same fastball,
// where dropping the calls worse than every starter raises the chase-up's chance against mixing every close call.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('../job10e/lib.js');
const C = require('./common.js');
const { N_TASKS, partName } = require('../job10e/games.js');
const A = C.argsOf(['engine', 'bundle', 'parts']);
const EN = C.instrumented(A.engine, A.bundle, 'on');
const copy = C.copy;
const G = fs.readFileSync(path.join(__dirname, 'b4grid.js'), 'utf8');
const g0 = G.indexOf('function rngFrom(seed)'), g1 = G.indexOf('// ------------------------------------------------------------------ measuring one result');
const grid = new Function('copy', G.slice(g0, g1) + '\nreturn { rngFrom, COUNTS, ARSENALS, PER_CELL, situation, coach };')(copy);
const BINS = [0.01, 0.05, 0.10, 0.25, 0.50];
const BIN_NAMES = ['under 1%', '1% to under 5%', '5% to under 10%', '10% to under 25%', '25% to under 50%', '50% or more'];
const binOf = (e) => { for (let k = 0; k < BINS.length; k++) if (e < BINS[k]) return k; return BINS.length; };
const newDist = () => ({ n: 0, bins: BIN_NAMES.map(() => 0) });
const add = (d, e) => { d.n++; d.bins[binOf(e)]++; };
const cum = (d) => BINS.map((b, k) => d.bins.slice(0, k + 1).reduce((x, y) => x + y, 0));
// one result: the smallest edge (null if the pool keeps no call that starts nothing), and the boost
function look(res, fastNames) {
  const d = res.draw, used = new Set(d.used || []);
  const open = (c) => c.starts.some((n) => !used.has(n));
  const own = new Set(d.pool_check);
  const pool = d.close.filter((c) => own.has(C.key(c)));
  let edge = null, nearest = null;
  if (d.among === 'starts' && pool.some((c) => !open(c))) {
    const W = pool.filter(open).reduce((a, c) => (c.weight < a.weight ? c : a));
    pool.filter((c) => !open(c)).forEach((c) => { const e = c.weight - W.weight; if (edge === null || e < edge) { edge = e; nearest = { kept: C.key(c), worst_starter: C.key(W), kept_value: c.value, worst_value: W.value }; } });
  }
  let boost = null;
  pool.forEach((cu) => {
    if (boost || cu.intent !== 'chase_up' || !fastNames.has(cu.pitch)) return;
    const st = pool.find((c) => c.pitch === cu.pitch && c.intent === 'strike');
    if (!st || !(res.why.game.decided ? st.value < cu.value : st.value > cu.value)) return;
    const pt = pool.reduce((a, c) => a + c.weight, 0), ct = d.close.reduce((a, c) => a + c.weight, 0);
    boost = { group3: d.among === 'starts', raised: pool.length < d.close.length, now: cu.weight / pt, all_mixed: cu.weight / ct, ratio_now: st.weight / cu.weight };
  });
  return { edge, nearest, boost };
}
// ---- the grid
const GRID = newDist();
let gridBoost = 0, gridBoostG3 = 0, gridRaised = 0, g3 = 0, small = [];
const examples = {};
const WANT = { 'FB+SL|0-1|678': 1, 'FB+CB|0-1|320': 1 };
grid.ARSENALS.forEach(([an, ars], ai) => grid.COUNTS.forEach((count, ci) => {
  const r = grid.rngFrom(20261208 + ai * 12 + ci);
  const fastNames = new Set(ars.filter((x) => lib.FAST[x.kind]).map((x) => x.name));
  for (let k = 0; k < grid.PER_CELL; k++) {
    const { s, seed } = grid.situation(r, count, ars);
    const res = EN.E.call_v14(copy(s), EN.B, seed, grid.coach());
    if (res.draw.among === 'starts') g3++;
    const L = look(res, fastNames);
    if (L.edge !== null) { add(GRID, L.edge); if (L.edge < 0.01 && small.length < 5) small.push(`${an} ${count} k ${k}: ${L.nearest.kept} ${L.nearest.kept_value} over ${L.nearest.worst_starter} ${L.nearest.worst_value}, edge ${(100 * L.edge).toFixed(3)}% of the margin, called ${res.call.pitch} ${res.call.intent}`); }
    if (L.boost) { gridBoost++; if (L.boost.group3) gridBoostG3++; if (L.boost.raised) gridRaised++; }
    const key = `${an}|${count}|${k}`;
    if (WANT[key]) examples[key] = { call: `${res.call.pitch} ${res.call.intent}`, label: res.why.setup.line, edge: L.edge, nearest: L.nearest, boost: L.boost };
  }
}));
// ---- the games
const GAMES = { P: newDist(), R: newDist() };
const GB = { P: { n: 0, raised: 0 }, R: { n: 0, raised: 0 } };
let gamesHeader = null;
for (let t = 0; t < N_TASKS; t++) {
  const lines = fs.readFileSync(path.join(A.parts, partName(t)), 'utf8').split('\n').filter(Boolean);
  const head = JSON.parse(lines[0]);
  if (!gamesHeader) gamesHeader = head.run;
  const col = Object.fromEntries(head.columns.map((k, i) => [k, i]));
  if (col.c2_edge === undefined) throw new Error('part ' + t + ' has no c2_edge column: run games.js of job 10i review');
  for (let i = 1; i < lines.length; i++) {
    const x = JSON.parse(lines[i]);
    if (x[col.variant] !== 'on') continue;
    const w = x[col.world];
    if (x[col.c2_edge] !== null) add(GAMES[w], x[col.c2_edge]);
    if (x[col.c2_boost]) { GB[w].n++; if (x[col.c2_boost] === 'raised') GB[w].raised++; }
  }
}
// ---- read-through rows 18 and 27
const { build, SEED } = require('../job10e/cases10e.js');
const LOG_ENGINE = '367c4b7299d1ed2a89ae125b0bedc1c0837265e1';
const git = (args) => execFileSync('git', args, { cwd: lib.ROOT, maxBuffer: 1 << 28 }).toString('utf8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'job10i-edges-'));
fs.writeFileSync(path.join(tmp, 'engine_v14.js'), git(['show', `${LOG_ENGINE}:app/engine_v14.js`]));
fs.writeFileSync(path.join(tmp, 'engine_v14_bundle.json'), git(['show', `${LOG_ENGINE}:app/engine_v14_bundle.json`]));
const rows = build(lib.loadEngine(path.join(tmp, 'engine_v14.js'), path.join(tmp, 'engine_v14_bundle.json'), 'on'));
const RT = {};
rows.forEach((row) => {
  const res = EN.E.call_v14(copy(row.s), EN.B, SEED, copy(row.coach));
  const L = look(res, new Set(row.s.pitcher.arsenal.filter((x) => lib.FAST[x.kind]).map((x) => x.name)));
  if (L.edge !== null) RT[row.n] = L;
});
// ---- writing
const pc = (n, d) => (d ? (100 * n / d).toFixed(1) + '%' : '-');
const distRow = (name, d) => `| ${name} | ${d.n.toLocaleString('en-US')} | ${d.bins.map((b) => `${b} (${pc(b, d.n)})`).join(' | ')} |`;
const cumRow = (name, d) => `| ${name} | ${d.n.toLocaleString('en-US')} | ${cum(d).map((b) => `${b} (${pc(b, d.n)})`).join(' | ')} |`;
const ex = (k) => { const e = examples[k]; return e ? `${k.replace(/\|/g, ' ')}: call ${e.call} (label ${JSON.stringify(e.label)}); ${e.nearest ? `kept ${e.nearest.kept} ${e.nearest.kept_value} over worst starter ${e.nearest.worst_starter} ${e.nearest.worst_value}, edge ${(100 * e.edge).toFixed(3)}% of the margin` : 'no kept call that starts nothing'}${e.boost ? `; chase-up chance now ${(100 * e.boost.now).toFixed(1)}%, if every close call were mixed ${(100 * e.boost.all_mixed).toFixed(1)}%, strike / chase-up weight ratio ${e.boost.ratio_now.toFixed(3)} either way` : ''}` : `${k}: not found`; };
const review = { n: 2131, c1: 34, c5: 143, c10: 331 };
const cg = cum(GRID);
const agree = GRID.n === review.n && cg[0] === review.c1 && cg[1] === review.c5 && cg[2] === review.c10;
const md = `# V1.4 job 10i: the edge that keeps a call that starts nothing in the draw (option B)

${lib.headerLine(lib.runHeader({ engine: A.engine, bundle: A.bundle }))}

For every group-3 draw whose pool keeps a close call that starts no open setup: the edge between that call and the worst
starter, as a share of the close margin (0.010 x L, or 0.010 runs in a decided game). Per draw, the smallest edge is
counted (the kept call nearest the worst starter). Every close call is "too close to tell apart" by the engine's only test,
so any edge above 0 keeps the call in.

## Distribution (each bin on its own)

| Source | Draws | ${BIN_NAMES.join(' | ')} |
|---|---|---|---|---|---|---|---|
${distRow("Job 10d's B4 grid (34,560 situations)", GRID)}
${distRow('Games, World P (plain)', GAMES.P)}
${distRow('Games, World R (real)', GAMES.R)}

## Cumulative (edge under 1%, 5%, 10%, 25%, 50% of the margin)

| Source | Draws | under 1% | under 5% | under 10% | under 25% | under 50% |
|---|---|---|---|---|---|---|
${cumRow("Job 10d's B4 grid", GRID)}
${cumRow('Games, World P (plain)', GAMES.P)}
${cumRow('Games, World R (real)', GAMES.R)}

Grid check against review 2 (2,131 draws; 34 under 1%, 143 under 5%, 331 under 10%): ${agree ? 'agree' : `differ: ${GRID.n} draws; ${cg[0]} / ${cg[1]} / ${cg[2]}`}. Group-3 draws on the grid: ${g3.toLocaleString('en-US')}.

Read-through: ${[18, 27].map((n) => (RT[n] ? `row ${n}: kept ${RT[n].nearest.kept} (${RT[n].nearest.kept_value}) over worst starter ${RT[n].nearest.worst_starter} (${RT[n].nearest.worst_value}), edge ${(100 * RT[n].edge).toFixed(2)}% of the margin` : `row ${n}: no kept call`)).join('; ')}. Rows with such a draw: ${Object.keys(RT).join(', ') || 'none'}.

Grid examples: ${ex('FB+SL|0-1|678')}.

First grid draws with an edge under 1% of the margin:
${small.map((x) => `- ${x}`).join('\n')}

## The boost

When the pool holds a fastball's chase-up and a better strike of the same fastball, dropping the close calls that are worse
than every starter raises the chase-up's chance against mixing every close call; the ratio between those two calls stays
the same (both stay in the pool with their own weights).

| Source | Draws holding a chase-up and a better strike of the same fastball | Of them raised (something dropped) |
|---|---|---|
| Job 10d's B4 grid | ${gridBoost} | ${gridRaised} (${pc(gridRaised, gridBoost)}) |
| Games, World P (plain) | ${GB.P.n} | ${GB.P.raised} (${pc(GB.P.raised, GB.P.n)}) |
| Games, World R (real) | ${GB.R.n} | ${GB.R.raised} (${pc(GB.R.raised, GB.R.n)}) |

On the grid, ${gridBoostG3} of the ${gridBoost} such draws are group-3 draws (review 2 counted those: 1,322 with 603 raised); the
other ${gridBoost - gridBoostG3} are drawn among all close calls (no setup call is close, or the game is decided), where nothing is dropped.

Example: ${ex('FB+CB|0-1|320')}.
`;
fs.writeFileSync(path.join(__dirname, 'edges.md'), md);
const txt = [`grid: ${GRID.n} draws keep a call that starts nothing (group 3 ${g3}); cumulative under 1/5/10/25/50%: ${cg.join(' / ')}; review 2 check: ${agree ? 'agree' : 'differ'}`,
  `games P: ${GAMES.P.n} draws; cumulative ${cum(GAMES.P).join(' / ')}`, `games R: ${GAMES.R.n} draws; cumulative ${cum(GAMES.R).join(' / ')}`,
  `read-through: ${Object.entries(RT).map(([n, L]) => `row ${n} edge ${(100 * L.edge).toFixed(2)}%`).join('; ')}`,
  `boost grid ${gridRaised} of ${gridBoost} (group 3: ${gridBoostG3}); games P ${GB.P.raised} of ${GB.P.n}; R ${GB.R.raised} of ${GB.R.n}`, ex('FB+SL|0-1|678'), ex('FB+CB|0-1|320')].join('\n');
fs.writeFileSync(path.join(__dirname, 'edges.txt'), txt + '\n');
console.log(txt);
