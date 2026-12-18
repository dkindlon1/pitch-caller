// A3a (2): the real coverage of A2's before/after ranges (web/lib/dash_history.ts rateR, labeled 80%), measured on
// simulated pitchers as PASS_RULES_a3a.md says (written and committed before this ran). TEST DATA only.
//   node v14/analytics/a3/coverage_a2.mjs [pitchers=600] [seedBase=3170000] [z=default] [out=coverage_a2]
// Each pitcher: A1's game simulator (v14/analytics/a1/sim_games.js), 2 to 30 outings, one mark in the middle, so two
// versions; History computed by the module itself. The truth for a version, pitch and hitter side: the same simulated
// pitcher's long-run rate with that version's own outings cycled to 1,500 (another seed). Runs in parallel (cores minus 2); every pitcher is fixed by
// its own seed, so the output does not depend on how the work is split.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const N = Number(process.argv[2] || 600), BASE = Number(process.argv[3] || 3170000), ZARG = process.argv[4] && process.argv[4] !== 'default' ? Number(process.argv[4]) : null;
const OUT = process.argv[5] || 'coverage_a2';
const METRICS = ['strike', 'whiff', 'quality'];
const BINS = [[10, 24], [25, 49], [50, 99], [100, 199], [200, 399], [400, Infinity]];

async function work(ids) {
  const { simPitcher, rng } = require('../a1/sim_games.js');
  const { fromEvents, pickSource } = await import('../../../web/lib/dash_now.ts');
  const H = await import('../../../web/lib/dash_history.ts');
  const Z = ZARG ?? H.Z80;
  // the module's own Wilson range, with z settable for a widened version (the default is the module's Z80)
  const wilson = (k, n) => { const p = k / n, z2 = Z * Z, d = 1 + z2 / n, c = (p + z2 / (2 * n)) / d, h = (Z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / d;
    return [Math.round(Math.max(0, c - h) * 1000) / 10, Math.round(Math.min(1, c + h) * 1000) / 10]; };
  const dayAfter = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const rows = [];
  for (const i of ids) {
    const r = rng(BASE + i), hand = r() < 0.3 ? 'L' : 'R';
    const kinds = ['FB', ...['SL', 'CB', 'CH'].filter(() => r() < 0.6)];
    if (kinds.length === 1) kinds.push('CH');
    const mix = Object.fromEntries(kinds.map((k) => [k, [k === 'FB' ? 0.55 : 0.45 / (kinds.length - 1), 0.3 + r() * 0.55]]));
    const k = 2 + Math.floor(r() * 29), start = '2026-03-01';
    const outings = Array.from({ length: k }, (_, j) => ({ date: dayAfter(start, j * 5), batters: 12 + Math.floor(r() * 16), loc: 0, contact: r(), radar: 0 }));
    const cut = outings[Math.max(1, Math.floor(k * (0.3 + r() * 0.4)))].date;
    const one = (seed, outs) => {
      const p = simPitcher({ id: `cov${i}`, idNum: 900000 + i, name: `Sim Coverage ${i}`, hand, seed, mix, outings: outs });
      const pitches = p.pitches.map((x) => ({ id: x.id, name: x.name, kind: x.kind }));
      return { pitches, rows: pickSource(fromEvents(p.events, p.games, p.pitches, hand), [], 'all') };
    };
    const s = one(BASE * 10 + i, outings);
    const h = H.history(s.pitches, [], [{ id: 1, pitch_id: s.pitches[0].id, starts_on: cut, note: null, source: 'manual', marked_as: 'coach' }], s.rows);
    // the truth for a version: the same pitcher with that version's own outings (their batters and contact-logging
    // rates) cycled to 1,500 outings, another seed (A3a review 1: logged contact changes quality strike, so the truth
    // must log contact as those outings did). A pitch with one version uses all his outings.
    const truthMemo = new Map();
    const truthFor = (v) => {
      const key = `${v.from}|${v.to}`;
      if (truthMemo.has(key)) return truthMemo.get(key);
      const mine = outings.filter((o) => (v.from === null || o.date >= v.from) && (v.to === null || o.date < v.to));
      const bigOuts = Array.from({ length: 1500 }, (_, j) => ({ ...mine[j % mine.length], date: dayAfter('2025-01-01', j), loc: 0, radar: 0 }));
      const t = one(BASE * 10 + 5000000 + i * 3 + truthMemo.size, bigOuts);
      const th = H.history(t.pitches, [], [], t.rows);
      truthMemo.set(key, th);
      return th;
    };
    for (const [pi, ph] of h.pitches.entries()) {
      // every pitch has its own versions only when marked; the mark is on pitch 0, so other pitches have one version
      for (const v of ph.versions) for (const side of ['R', 'L']) for (const m of METRICS) {
        const tp = truthFor(v).pitches[pi].versions[0].results;
        const got = v.results[side][m];
        if (got.pct === null) continue;
        const tr = tp[side][m], truth = tr.n ? (100 * tr.k) / tr.n : null;
        if (truth === null) continue;
        const [lo, hi] = ZARG === null ? [got.lo, got.hi] : wilson(got.k, got.n);
        rows.push({ i, pitch: ph.kind, v: v.no, side, m, k: got.k, n: got.n, lo, hi, truth, tn: tr.n, cover: lo <= truth && truth <= hi });
      }
    }
  }
  return rows;
}

if (!isMainThread) {
  parentPort.postMessage(await work(workerData.ids));
} else {
  const W = Math.max(1, os.cpus().length - 2);
  const free = os.freemem() / 2 ** 30;
  if (free < 8) { console.error(`memory guard: only ${free.toFixed(1)} GB free`); process.exit(2); }
  const ids = Array.from({ length: N }, (_, i) => i), chunks = Array.from({ length: W }, (_, w) => ids.filter((i) => i % W === w));
  const t0 = Date.now();
  const parts = await Promise.all(chunks.filter((c) => c.length).map((c) => new Promise((res, rej) => {
    const wk = new Worker(fileURLToPath(import.meta.url), { workerData: { ids: c }, argv: process.argv.slice(2), resourceLimits: { maxOldGenerationSizeMb: 2048 } });
    wk.on('message', res); wk.on('error', rej);
  })));
  const rows = parts.flat().sort((a, b) => a.i - b.i || a.pitch.localeCompare(b.pitch) || a.v - b.v || a.side.localeCompare(b.side) || a.m.localeCompare(b.m));
  fs.writeFileSync(path.join(here, 'out', `${OUT}_rows.jsonl`), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const lines = [`A3a: real coverage of A2's ranges (labeled 80%, Wilson z = ${ZARG ?? 'module Z80 1.2816'}); ${N} simulated pitchers, seeds ${BASE} + i; ${rows.length} ranges`,
    `(truth: the same simulated pitcher's long-run rate, that version's own outings cycled to 1,500; covers when lo <= truth <= hi)`, ''];
  lines.push(['metric', ...BINS.map(([a, b]) => (b === Infinity ? `${a}+` : `${a}-${b}`)), 'all'].map((x) => x.padEnd(16)).join(''));
  for (const m of METRICS) {
    const cell = (xs) => (xs.length ? `${((100 * xs.filter((r) => r.cover).length) / xs.length).toFixed(1)}% (${xs.length})` : '-');
    const mine = rows.filter((r) => r.m === m);
    lines.push([m, ...BINS.map(([a, b]) => cell(mine.filter((r) => r.n >= a && r.n <= b))), cell(mine)].map((x) => x.padEnd(16)).join(''));
  }
  lines.push('', `run time ${((Date.now() - t0) / 1000).toFixed(0)} s on ${W} workers`);
  fs.writeFileSync(path.join(here, 'out', `${OUT}.txt`), lines.slice(0, -1).join('\n') + '\n');
  console.log(lines.join('\n'));
}
