// A2b check, side 1: the History module (web/lib/dash_history.ts) on simulated raw rows. Writes the raw input
// (out/a2_raw.json) and every History number the module produced (out/a2_module.json). The other side,
// recompute_history.py, reads out/a2_raw.json only and never imports the module.
//   node v14/analytics/a2/dump_history.mjs [extra pitchers, default 160]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { fromEvents, fromUploads, pickSource } from '../../../web/lib/dash_now.ts';
import { history } from '../../../web/lib/dash_history.ts';
const here = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const { historySet } = require('./sim_history.js');
const set = historySet(Number(process.argv[2] || 160));
const raw = set.map((p) => ({ id: p.id, hand: p.hand, pitches: p.pitches.map((x) => ({ id: x.id, name: x.name, kind: x.kind, type: x.type })), games: p.games, events: p.events,
  uploads: p.uploads, marks: p.marks }));
const out = raw.map((p) => {
  // as the page reads them (lib/dash_fetch.ts): an upload's pitch name is the arsenal pitch with that type
  const name = (t) => p.pitches.find((x) => x.type === t)?.name;
  const rows = pickSource(fromEvents(p.events, p.games, p.pitches, p.hand), fromUploads(p.uploads.map((u) => ({ ...u, pitch_name: name(u.pitch_type) }))), 'all');
  return { pitcher: p.id, history: history(p.pitches, p.uploads, p.marks, rows) };
});
fs.mkdirSync(path.join(here, 'out'), { recursive: true });
fs.writeFileSync(path.join(here, 'out', 'a2_raw.json'), JSON.stringify({ pitchers: raw }));
fs.writeFileSync(path.join(here, 'out', 'a2_module.json'), JSON.stringify(out));
const n = (f) => raw.reduce((a, p) => a + f(p), 0);
const vs = out.reduce((a, o) => a + o.history.pitches.reduce((b, x) => b + x.versions.length, 0), 0), sg = out.reduce((a, o) => a + o.history.pitches.reduce((b, x) => b + x.suggestions.length, 0), 0);
console.log(`${raw.length} simulated pitchers: ${n((p) => p.events.length)} PitchIQ pitch events, ${n((p) => p.uploads.length)} upload pitches, ${n((p) => p.marks.length)} marks; ${vs} versions, ${sg} suggestions`);
