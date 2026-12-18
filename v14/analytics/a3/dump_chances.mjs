// A3b rule 1(b), side 1: random situations of the kind the projection builds, and the module's chances for each, with
// and without each lever. Writes out/a3b_chances_in.json (inputs) and out/a3b_chances_module.json (the module's six
// chances). recompute_chances.py reads the inputs and the bundle only. Seed 20261218.
//   node v14/analytics/a3/dump_chances.mjs [situations=3000]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import * as PT from '../../../web/lib/projected_tables.ts';
import { mulberry, VELO } from '../../../web/lib/projected.ts';
const here = path.dirname(fileURLToPath(import.meta.url));
const B = JSON.parse(fs.readFileSync(path.join(here, '..', '..', '..', 'web', 'lib', 'engine_v14_bundle.json'), 'utf8'));
const N = Number(process.argv[2] || 3000), r = mulberry(20261218);
const pick = (l) => l[Math.floor(r() * l.length)], ri = (a, b) => a + Math.floor(r() * (b - a + 1));
const KINDS = ['FB', 'SI', 'FC', 'SL', 'CB', 'CH'], SH = {};
B.profiles.forEach((p) => { (SH[p.kind] = SH[p.kind] || new Set()).add(p.tag); });
const INT = ['strike', 'chase_up', 'chase_down', 'chase_away'], RES = PT.RES;
const ins = [], outs = [];
for (let n = 0; n < N; n++) {
  const kind = pick(KINDS), shape = r() < 0.75 ? pick([...SH[kind]]) : null;
  const pitch = { kind, shape, strike_grade: r() < 0.15 ? null : ri(1, 10), confidence_grade: r() < 0.15 ? null : ri(1, 10) };
  const b = ri(0, 3), s = ri(0, 2), cnt = `${b}-${s}`, side = pick(['same', 'opp']);
  const intent = (b === 3 && s < 2) ? 'strike' : pick(INT);
  let hist = null;
  if (r() < 0.7) { hist = { by_kind: {} }; for (const t of ['Fastball', 'Slider', 'Curveball', 'Change-Up']) if (r() < 0.7) {
    const h = { n: 0, O: [0, 0, 0, 0, 0, 0], E: [0, 0, 0, 0, 0, 0] }, m = ri(1, 400);
    for (let i = 0; i < m; i++) { const c = `${ri(0, 3)}-${ri(0, 2)}`; h.n++; h.O[ri(0, 5)]++; B.base[c][t].forEach((v, o) => { h.E[o] += v; }); }
    hist.by_kind[t] = h; } }
  let prev = null;
  if ((b + s > 0) && r() < 0.85) { const pk = pick(KINDS); const pb = b > 0 && r() < 0.5 ? b - 1 : b, ps = pb === b ? Math.max(0, s - 1) : s;
    prev = { kind: pk, shape: r() < 0.6 ? pick([...SH[pk]]) : null, result: pick(['ball', 'called', 'whiff', 'foul']), intent: pick(INT), spot: null, count: { balls: pb, strikes: ps } }; }
  const t = PT.HS_KIND[kind];
  const levers = { none: {}, command: { ball_mult: Math.exp(-B.grades.g_ball[t]) }, missing_bats: { whiff_mult: Math.exp(B.grades.g_miss[t]) } };
  if (t === 'Fastball') levers.velocity = { whiff_mult: (VELO.base + VELO.points) / VELO.base };
  const res = {};
  for (const [name, lv] of Object.entries(levers)) {
    const c = PT.chances(B, { ...pitch, ...lv }, { cnt, side, intent, pitcherHist: hist, prev, prev2: null, replay_ok: true });
    res[name] = { P: c.P, terms: c.terms };
  }
  ins.push({ pitch, cnt, side, intent, hist, prev, levers });
  outs.push(res);
}
fs.writeFileSync(path.join(here, 'out', 'a3b_chances_in.json'), JSON.stringify(ins));
fs.writeFileSync(path.join(here, 'out', 'a3b_chances_module.json'), JSON.stringify(outs));
console.log(`${N} situations, ${outs.reduce((a, o) => a + Object.keys(o).length, 0)} chance sets written`);
