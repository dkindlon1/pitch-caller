// A1a check, side 1: the dashboard module (web/lib/dash_now.ts) on simulated raw rows. Writes the raw input it was given
// (out/a1_raw.json) and every number it produced (out/a1_module.json), for every pitcher x source x window.
// The other side, recompute.py, reads out/a1_raw.json only and never imports the module.
//   node v14/analytics/a1/dump_now.mjs [extra pitchers, default 12]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { fromEvents, fromUploads, pickSource, now } from '../../../web/lib/dash_now.ts';
const here = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const { standardSet } = require('./sim_games.js');
const extra = Number(process.argv[2] || 12);
// a level table for the check only (not a real level average): exercises the pull toward an average
export const CHECK_LEVEL = { FB: { strike: 0.62, whiff: 0.18 }, SL: { strike: 0.58, whiff: 0.31 }, CB: { strike: 0.55 }, CH: { whiff: 0.27 } };
const WINDOWS = [{ kind: 'outing' }, { kind: 'last5' }, { kind: 'season', seasonStart: null }, { kind: 'season', seasonStart: '2026-04-01' }];
const set = standardSet(extra);
const raw = set.map((p) => ({ id: p.id, hand: p.hand, pitches: p.pitches.map((x) => ({ id: x.id, name: x.name, kind: x.kind })), games: p.games, events: p.events,
  uploads: p.uploads.flatMap((u) => u.pitches) }));
const out = [];
for (const p of raw) {
  const piq = fromEvents(p.events, p.games, p.pitches, p.hand), tm = fromUploads(p.uploads);
  for (const src of ['all', 'pitchiq', 'trackman']) for (const w of WINDOWS) {
    for (const level of [null, CHECK_LEVEL]) out.push({ pitcher: p.id, source: src, window: w, level: level ? 'check' : null, now: now(pickSource(piq, tm, src), w, level) });
  }
}
fs.mkdirSync(path.join(here, 'out'), { recursive: true });
fs.writeFileSync(path.join(here, 'out', 'a1_raw.json'), JSON.stringify({ checkLevel: CHECK_LEVEL, windows: WINDOWS, pitchers: raw }));
fs.writeFileSync(path.join(here, 'out', 'a1_module.json'), JSON.stringify(out));
const pitches = raw.reduce((a, p) => a + p.events.length, 0), ups = raw.reduce((a, p) => a + p.uploads.length, 0);
console.log(`${raw.length} simulated pitchers, ${pitches} PitchIQ pitch events, ${ups} upload pitches; ${out.length} dashboards (pitcher x 3 sources x 4 windows x 2 level tables)`);
