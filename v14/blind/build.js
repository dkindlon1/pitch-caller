// V1.4 blind set (plan step 6), step 2: the two pools and the page.
//
//   node v14/blind/build.js            sample, call both sides in a process pool, pick the pools, write the page
//   node v14/blind/build.js --serial   the same in one process
//   node v14/blind/build.js --prove    the first PROVE_N candidates both ways; the outputs must be byte-identical
//
// Reads $PITCHIQ_DATA/fits/v14/blind/sides.json (extract.py: HS 2022-2023 only). Writes, outside git, calls.json (every
// candidate with both calls) and pools_audit.json (each pool item with its side key, pitch index and the engines' names for
// its calls, for verify.js). Writes v14/blind/index.html (page.html with the pools put in). The page's data names no engine:
// each item carries its two calls in sorted order and k, the index of the V1.4 call (the page needs it to score).
//
// Steps (fixed seeds throughout; nothing depends on the clock or on the order workers finish):
//  1. Each clean side goes to list 1 or list 2 by its key's hash, so the lists share no game.
//  2. Every pitch of a side is a possible situation. Its spread cell = count group x bases x inning group x score group
//     (lib.groups). In each cell the pitches are sorted by a hash of (side key, pitch index); the first N_CAND that are
//     eligible (lib.eligible) and come from different sides become candidates.
//  3. Calls: list 1 = V1.4 and V1.3; list 2 = V1.4 and the real pitch. Both engines draw with the same seed (lib.seedOf).
//  4. Kept: the candidates whose two calls differ as shown on the page (pitch, or Strike / Chase on list 1; pitch on list 2).
//  5. Pool: round robin over the cells in a fixed order, taking each cell's next kept candidate in hash order, one per side
//     (no game twice in a list), until POOL_N.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { fork } = require('child_process');
const L = require('./lib.js');

const N_CAND = 30, POOL_N = 400, PROVE_N = 60, MEM_LIMIT = 48 * 1024 ** 3;
const ARGS = process.argv.slice(2);

function loadSides() {
  const D = JSON.parse(fs.readFileSync(path.join(L.dataDir(), 'sides.json'), 'utf8'));
  if (JSON.stringify(D.cols) !== JSON.stringify(L.COLS)) throw new Error('sides.json columns are not lib.COLS');
  D.sides.forEach(L.prep);
  return D.sides;
}
const H = (s) => L.sha(s);

// ---------------------------------------------------------------- the worker: calls for one task list
function work(tasks, sides, W14, W13) {
  return tasks.map((t) => {
    const side = sides[t.si];
    const c14 = L.call14(W14, side, t.j);
    const out = { id: t.id, c14 };
    if (t.list === 1) { out.c13 = L.call13(W13, side, t.j); out.c13mid = L.call13(W13, side, t.j, 'middle'); }   // (b), and the old 'middle' for the count
    return out;
  });
}
if (ARGS[0] === '--worker') {
  const W14 = L.loadV14(), W13 = L.loadV13();
  process.on('message', (m) => {
    if (m.stop) process.exit(0);
    const sides = {};
    m.sides.forEach(([si, side]) => { sides[si] = side; });
    process.send({ n: m.n, out: work(m.tasks, sides, W14, W13) });
  });
  return;
}

// ---------------------------------------------------------------- the pool of workers
function runPool(tasks, sides, nWorkers) {
  return new Promise((resolve, reject) => {
    const CHUNK = 4, chunks = [];
    for (let i = 0; i < tasks.length; i += CHUNK) chunks.push(tasks.slice(i, i + CHUNK));
    const results = new Array(chunks.length);
    let next = 0, done = 0, live = 0;
    const started = [];
    function feed(w) {
      if (next >= chunks.length) { w.send({ stop: true }); live--; if (!live && done === chunks.length) finish(); return; }
      const n = next++, sis = [...new Set(chunks[n].map((t) => t.si))];
      w.send({ n, tasks: chunks[n], sides: sis.map((si) => [si, sides[si]]) });
    }
    function finish() { resolve(results.flat()); }
    function add() {
      const used = os.totalmem() - os.freemem();
      if (used > MEM_LIMIT) { console.log(`memory guard: ${(used / 1024 ** 3).toFixed(1)} GB in use, not adding workers past ${started.length}`); return false; }
      const w = fork(__filename, ['--worker']);
      started.push(w); live++;
      w.on('message', (m) => {
        results[m.n] = m.out; done++;
        if (done % 100 === 0) console.log(`  ${done} of ${chunks.length} chunks`);
        feed(w);
      });
      w.on('exit', (code) => { if (code) reject(new Error('worker exit ' + code)); });
      feed(w);
      return true;
    }
    for (let i = 0; i < nWorkers; i++) if (!add()) break;
    console.log(`workers: ${started.length}`);
    if (!chunks.length) finish();
  });
}
async function callAll(tasks, sides, mode) {
  if (mode === 'serial') return work(tasks, sides, L.loadV14(), L.loadV13());
  return runPool(tasks, sides, Math.max(1, os.cpus().length - 2));
}

// ---------------------------------------------------------------- steps 1 and 2: candidates
function cellKey(g) { return [g.count, g.bases, g.inning, g.score].join(' | '); }
const CELLS = [];
L.GROUPS.count.forEach((c) => L.GROUPS.bases.forEach((b) => L.GROUPS.inning.forEach((i) => L.GROUPS.score.forEach((s) => CELLS.push([c, b, i, s].join(' | '))))));
const SKIPPED = {};                                                         // pitches passed over while picking, by reason
function candidates(sides) {
  const byList = { 1: {}, 2: {} };
  sides.forEach((side, si) => {
    const list = parseInt(H('v14-blind-list|' + side.key).slice(0, 2), 16) % 2 === 0 ? 1 : 2;
    for (let j = 0; j < side.pitches.length; j++) {
      const ck = cellKey(L.groups(side, j));
      (byList[list][ck] = byList[list][ck] || []).push({ si, j, h: H(`v14-blind-cand|${side.key}|${j}`) });
    }
  });
  const tasks = [];
  [1, 2].forEach((list) => {
    CELLS.forEach((ck) => {
      const xs = (byList[list][ck] || []).sort((a, b) => (a.h < b.h ? -1 : a.h > b.h ? 1 : 0));
      const used = new Set();
      let n = 0;
      for (const x of xs) {
        if (n >= N_CAND) break;
        if (used.has(x.si)) continue;
        const why = L.eligible(sides[x.si], x.j);
        if (why) { SKIPPED[why] = (SKIPPED[why] || 0) + 1; continue; }
        used.add(x.si); n++;
        tasks.push({ id: `${list}|${sides[x.si].key}|${x.j}`, list, si: x.si, j: x.j, h: x.h, cell: ck });
      }
    });
  });
  return tasks;
}

// ---------------------------------------------------------------- what the page shows of a situation
const RES = { ball: 'b', called: 'c', whiff: 's', foul: 'f', inplay: 'x', hbp: 'h' };
function describe(side, j) {
  const r = L.rowOf(side, j), pit = side.pitchers[r.pitcher];
  const order = [];                                                          // our pitchers in the order they came in
  const pas = [];
  let cur = null;
  for (let i = 0; i < j; i++) {
    const x = L.rowOf(side, i);
    if (order.indexOf(x.pitcher) < 0) order.push(x.pitcher);
    if (!cur || cur.pa !== x.pa) { cur = { pa: x.pa, i: x.inning, s: x.slot, hi: x.hitter, ps: [], r: null, pn: order.indexOf(x.pitcher) + 1 }; pas.push(cur); }
    cur.ps.push(x.kind + RES[x.result]);
    if (x.pa_result) cur.r = x.pa_result;
  }
  if (order.indexOf(r.pitcher) < 0) order.push(r.pitcher);
  const thisAb = pas.length && pas[pas.length - 1].pa === r.pa ? pas.pop() : null;
  const today = {};                                                           // his pitches today: [strikes, thrown] per kind
  let n = 0;
  for (let i = 0; i < j; i++) {
    const x = L.rowOf(side, i);
    if (x.pitcher !== r.pitcher) continue;
    n++;
    const t = (today[x.kind] = today[x.kind] || [0, 0]);
    t[1]++; if (x.result !== 'ball' && x.result !== 'hbp') t[0]++;
  }
  return {
    i: r.inning, top: side.home, o: r.outs, bs: r.bases, ct: L.cntOf(r), d: r.diff,
    p: { h: pit.hand, no: order.indexOf(r.pitcher) + 1, n, a: pit.arsenal.map(([k, v]) => [k, v === null ? null : Math.round(v), L.gradeFor(pit, k)]), t: today },
    b: { s: r.slot, h: r.bats, hi: r.hitter },
    ab: thisAb ? thisAb.ps.join(' ') : '',
    g: pas.map((x) => [x.i, x.s, x.hi, x.pn, x.ps.join(' '), x.r]),
  };
}

// ---------------------------------------------------------------- the pools
function pick(tasks, calls, sides, list) {
  const byCell = {};
  tasks.filter((t) => t.list === list).forEach((t) => {
    const c = calls[t.id], side = sides[t.si];
    const a = L.show14(c.c14), b = list === 1 ? L.show13(c.c13) : L.showReal(side, t.j);
    if (list === 2) a.intent = null;                                         // list 2: the pitch only, on both sides
    const differ = a.pitch !== b.pitch || a.intent !== b.intent;
    if (!differ) return;
    (byCell[t.cell] = byCell[t.cell] || []).push({ t, a, b });
  });
  Object.values(byCell).forEach((xs) => xs.sort((x, y) => (x.t.h < y.t.h ? -1 : 1)));
  const pool = [], used = new Set(), pos = {};
  let progress = true;
  while (pool.length < POOL_N && progress) {
    progress = false;
    for (const ck of CELLS) {
      if (pool.length >= POOL_N) break;
      const xs = byCell[ck] || [];
      let p = pos[ck] || 0;
      while (p < xs.length && used.has(xs[p].t.si)) p++;
      if (p < xs.length) { pool.push(xs[p]); used.add(xs[p].t.si); p++; progress = true; }
      pos[ck] = p;
    }
  }
  return { pool, kept: Object.values(byCell).reduce((s, xs) => s + xs.length, 0) };
}
const callText = (c) => c.pitch + (c.intent ? ' | ' + c.intent : '');
function items(pool, sides, list) {
  const page = [], audit = [];
  pool.forEach((x, n) => {
    const id = `L${list}-${String(n + 1).padStart(3, '0')}`;
    const two = [x.a, x.b].map((c) => ({ p: c.pitch, i: c.intent }));
    const ta = callText(x.a), tb = callText(x.b);
    const k = ta < tb ? 0 : 1;                                               // calls in sorted order; k = where V1.4's is
    const c = k === 0 ? two : [two[1], two[0]];
    page.push(Object.assign({ id }, describe(sides[x.t.si], x.t.j), { c, k }));
    audit.push({ id, side: sides[x.t.si].key, j: x.t.j, cell: x.t.cell, v14: x.a, other: x.b, other_is: list === 1 ? 'V1.3' : 'real pitch', k });
  });
  return { page, audit };
}
// the strike grades of the pool's pitchers: per kind, how many pitches (one per pitcher and kind) got each grade
function gradeSpread(pool, sides) {
  const out = {}, seen = new Set();
  pool.forEach((x) => {
    const side = sides[x.t.si], r = L.rowOf(side, x.t.j), pit = side.pitchers[r.pitcher];
    pit.arsenal.forEach(([k]) => {
      const key = side.key + '|' + r.pitcher + '|' + k;
      if (seen.has(key)) return;
      seen.add(key);
      const g = L.gradeFor(pit, k);
      out[k] = out[k] || {};
      out[k][g] = (out[k][g] || 0) + 1;
    });
  });
  return out;
}
function spread(pool) {
  const out = {};
  Object.keys(L.GROUPS).forEach((dim) => {
    out[dim] = {};
    L.GROUPS[dim].forEach((g) => { out[dim][g] = 0; });
  });
  pool.forEach((x) => {
    const parts = x.t.cell.split(' | ');
    Object.keys(L.GROUPS).forEach((dim, i) => { out[dim][parts[i]]++; });
  });
  return out;
}

// ---------------------------------------------------------------- main
// --page: put the pools already in index.html into page.html again (after a change to the page only; the pools and the
// build id stay as they are)
function writePage(dataText, build) {
  const tpl = fs.readFileSync(path.join(__dirname, 'page.html'), 'utf8');
  const MARK = '<script id="pools" type="application/json">{}</script>';
  if (tpl.split(MARK).length !== 2) throw new Error('page.html: the pools marker is not found exactly once');
  const html = tpl.split(MARK).join(`<script id="pools" type="application/json">${dataText.replace(/</g, '\\u003c')}</script>`)
    .split('__BUILD__').join(build);
  fs.writeFileSync(path.join(__dirname, 'index.html'), html);
  return html;
}
async function main() {
  if (ARGS[0] === '--page') {
    const { poolsOf } = require('./score.js');
    const old = poolsOf(fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'));
    const dataText = JSON.stringify(old.data), build = H(dataText).slice(0, 16);
    if (build !== old.build) throw new Error('the pools in index.html do not match its build id');
    const html = writePage(dataText, build);
    console.log(`page re-written with pools build ${build}; index.html ${html.length} bytes`);
    return;
  }
  const fz = L.frozenCheck();
  console.log('frozen check (SUMMARY.md, round 6):');
  console.log(`  app/engine_v14.js sha256 ${fz.engine_sha256}`);
  console.log(`  bundle own hash        ${fz.bundle_hash} (file sha256 ${fz.bundle_file_sha256})`);
  console.log(`  app/engine.js (V1.3)   ${fz.v13_sha256}`);
  const sides = loadSides();
  const tasks = candidates(sides);
  console.log('passed over while picking (not eligible): ' + JSON.stringify(SKIPPED));
  console.log(`clean sides: ${sides.length}; candidates: list 1 ${tasks.filter((t) => t.list === 1).length}, list 2 ${tasks.filter((t) => t.list === 2).length}`);
  if (ARGS[0] === '--prove') {
    const few = tasks.filter((t) => t.list === 1).slice(0, PROVE_N / 2).concat(tasks.filter((t) => t.list === 2).slice(0, PROVE_N / 2));
    const a = JSON.stringify(await callAll(few, sides, 'serial'));
    const b = JSON.stringify(await callAll(few, sides, 'pool'));
    console.log(`prove: ${few.length} candidates; serial sha256 ${H(a)}; pool sha256 ${H(b)}; ${a === b ? 'IDENTICAL' : 'DIFFERENT'}`);
    process.exitCode = a === b ? 0 : 1;
    return;
  }
  const t0 = Date.now();
  const res = await callAll(tasks, sides, ARGS[0] === '--serial' ? 'serial' : 'pool');
  console.log(`calls done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const calls = {};
  res.forEach((r) => { calls[r.id] = r; });
  if (Object.keys(calls).length !== tasks.length) throw new Error('missing calls');
  const callsText = JSON.stringify(tasks.map((t) => calls[t.id]));
  fs.writeFileSync(path.join(L.dataDir(), 'calls.json'), callsText);
  console.log(`calls.json sha256 ${H(callsText)}`);

  const pools = {}, audit = {}, report = {};
  for (const list of [1, 2]) {
    const n = tasks.filter((t) => t.list === list).length;
    const { pool, kept } = pick(tasks, calls, sides, list);
    const it = items(pool, sides, list);
    pools[list] = it.page; audit[list] = it.audit;
    report[list] = { candidates: n, differ: kept, pool: pool.length, spread: spread(pool), grades: gradeSpread(pool, sides) };
    if (list === 1) {                                                        // how often each side names a spot (why spots are not shown)
      const t1 = tasks.filter((t) => t.list === 1);
      report[1].spots = { v14_with_spot: t1.filter((t) => calls[t.id].c14.spot !== null && !/^chase/.test(calls[t.id].c14.intent)).length,
        v14_zone_calls: t1.filter((t) => !/^chase/.test(calls[t.id].c14.intent)).length,
        v13_zone_with_spot: t1.filter((t) => calls[t.id].c13.quad !== 'chase' && calls[t.id].c13.quad !== 'middle').length,
        v13_zone_calls: t1.filter((t) => calls[t.id].c13.quad !== 'chase').length };
      // Drew's answer 1, option (b): how many V1.3 calls differ from the old 'middle' state (same grades, same seed)
      const ck13 = (c) => c.pitch + '|' + c.quad, sh = (c) => { const x = L.show13(c); return x.pitch + '|' + x.intent; };
      report[1].option_b = { candidates: t1.length, call_changed: t1.filter((t) => ck13(calls[t.id].c13) !== ck13(calls[t.id].c13mid)).length,
        shown_changed: t1.filter((t) => sh(calls[t.id].c13) !== sh(calls[t.id].c13mid)).length,
        pool_shown_changed: pool.filter((x) => sh(calls[x.t.id].c13) !== sh(calls[x.t.id].c13mid)).length };
    }
  }
  if (pools[1].length < POOL_N || pools[2].length < POOL_N) console.log('NOTE: a pool is smaller than ' + POOL_N);
  const data = { format: 'v14-blind-pools-1', lists: { 1: pools[1], 2: pools[2] } };
  const dataText = JSON.stringify(data);
  const build = H(dataText).slice(0, 16);
  fs.writeFileSync(path.join(L.dataDir(), 'pools_audit.json'), JSON.stringify({ build, frozen: fz, audit }, null, 1));
  const html = writePage(dataText, build);
  fs.writeFileSync(path.join(__dirname, 'spread.json'), JSON.stringify({ build, frozen: fz, n_cand_per_cell: N_CAND, pool_n: POOL_N, passed_over: SKIPPED, report }, null, 1) + '\n');
  console.log(`pools build ${build}; index.html ${html.length} bytes`);
  console.log(JSON.stringify(report, null, 1));
}
main().catch((e) => { console.error(e); process.exit(1); });
