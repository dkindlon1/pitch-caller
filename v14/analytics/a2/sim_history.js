// A2: simulated pitchers for the History checks and the local seed. TEST DATA: every game, event, upload and mark made
// here is simulated (names start "Sim", files "SIM_TEST_"), never a real pitcher. Deterministic: the same seed gives the
// same data byte for byte. Games and events come from A1's simulator (v14/analytics/a1/sim_games.js); this adds upload
// days (bullpens, live BP and game files without results) with a planted shape change, and version marks.
'use strict';
const { simPitcher, rng } = require('../a1/sim_games.js');

const TYPE = { FB: 'Four-seam', SL: 'Slider', CB: 'Curveball', CH: 'Changeup', SI: 'Sinker' };
const BASE = { FB: [80, 15, 8, 2250], SI: [78, 7, 14, 2150], SL: [71, 1, -8, 2350], CB: [66, -8, -6, 2450], CH: [72, 7, 12, 1750] };   // velo, ivb, hb (arm side +), spin
const dayAfter = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const r1 = (x) => Math.round(x * 10) / 10;
const normal = (r) => { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };

/**
 * opts: A1 simPitcher options, plus
 *   days: [{ date, session, per }]   upload days (per = pitches of each type that day)
 *   plant: { kind, from, hb, ivb, spin, velo } | [several] | null   shape changes from those dates on (they add up)
 *   marks: [{ kind, date, source, as, note }]
 *   extraType: a pitch type not in his arsenal, thrown on some days (counted apart)
 *   nulls: share of measures left empty; excluded: share of pitches marked excluded; developing: share marked developing
 *   own: { kind: [velo, ivb, hb, spin] } his average shape for a pitch (else drawn around a typical one)
 */
function historyPitcher(opts) {
  const p = simPitcher(opts), r = rng(opts.seed * 7 + 3);
  const pitches = p.pitches.map((x) => ({ ...x, type: TYPE[x.kind] }));
  const hand = p.hand, own = {};
  for (const x of pitches) { const b = BASE[x.kind]; own[x.kind] = [b[0] + 2 * normal(r), b[1] + 2 * normal(r), b[2] + 2 * normal(r), b[3] + 100 * normal(r)]; }
  Object.assign(own, opts.own || {});   // a pitch's own average shape, when the caller sets it
  // A1's simulated TrackMan rows store a lefty's side numbers as the catcher sees them; the real importer stores arm side
  // positive (lib/pc_import.js), so mirror them here (review 1 of A2b)
  const flip = (v) => (v === null || v === undefined ? v : Math.round(-v * 100) / 100);
  const uploads = p.uploads.flatMap((u) => u.pitches.map((x) => ({ ...x, ...(hand === 'L' ? { hb_in: flip(x.hb_in), rel_side_ft: flip(x.rel_side_ft) } : {}),
    session_type: u.upload.session_type, session_date: u.upload.session_date })));
  const files = p.uploads.map((u) => u.upload);
  let fileN = 10;
  for (const d of opts.days || []) {
    const uid = `00000000-0000-4000-8000-${String(opts.idNum).padStart(6, '0')}${String(fileN++).padStart(6, '0')}`;
    const day = {}, rows = [];
    for (const x of pitches) day[x.kind] = own[x.kind].map((v, i) => v + [0.8, 1.3, 1.3, 73][i] * normal(r));
    const types = pitches.map((x) => [x.kind, x.type]).concat(opts.extraType && r() < 0.5 ? [['XX', opts.extraType]] : []);
    let idx = 0;
    for (const [k, type] of types) {
      const per = Math.max(1, d.per + Math.round((r() - 0.5) * 4));
      for (let i = 0; i < per; i++) {
        const mu = k === 'XX' ? [74, 3, 9, 1600] : day[k], pl = [].concat(opts.plant || []).filter((x) => x.kind === k && d.date >= x.from);
        const add = (f) => pl.reduce((t, x) => t + (x[f] || 0), 0);
        const v = [mu[0] + add('velo') + 1.0 * normal(r), mu[1] + add('ivb') + 2.6 * normal(r), mu[2] + add('hb') + 2.7 * normal(r), mu[3] + add('spin') + 85 * normal(r)];
        const empty = () => r() < (opts.nulls || 0);
        const ex = r() < (opts.excluded || 0), dev = !ex && r() < (opts.developing || 0);
        rows.push({ upload_id: uid, idx: idx++, pitcher_id: p.id, pitch_type: type, kind: k === 'XX' ? 'CH' : k === 'SI' ? 'FB' : k,
          velo_mph: empty() ? null : r1(v[0]), ivb_in: empty() ? null : r1(v[1]), hb_in: empty() ? null : r1(v[2]), spin_rpm: empty() ? null : Math.round(v[3]),
          rel_height_ft: empty() ? null : Math.round((5.6 + 0.1 * normal(r)) * 100) / 100, rel_side_ft: empty() ? null : Math.round((1.8 + 0.1 * normal(r)) * 100) / 100,
          extension_ft: 5.9, plate_x_ft: null, plate_z_ft: null, balls: null, strikes: null, res: null, contact: null, batter_side: null,
          excluded: ex, reason: ex ? 'other' : null, developing: dev, session_type: d.session, session_date: d.date });
      }
    }
    files.push({ id: uid, pitcher_id: p.id, source: 'trackman', session_type: d.session, session_date: d.date, file_name: `SIM_TEST_trackman_${d.session}_${d.date}.csv`, n_pitches: rows.length });
    uploads.push(...rows);
  }
  let mid = opts.idNum * 100;
  const marks = (opts.marks || []).filter((m) => pitches.some((x) => x.kind === m.kind)).map((m) => ({ id: mid++, pitch_id: pitches.find((x) => x.kind === m.kind).id, starts_on: m.date,
    note: m.note ?? null, source: m.source || 'manual', marked_as: m.as || 'coach', ...(m.status ? { status: m.status } : {}), created_at: '2026-05-01T12:00:00Z' }));
  return { id: p.id, name: p.name, hand, pitches, games: p.games, events: p.events, uploads, files, marks };
}

const outs = (start, k, batters, habit) => Array.from({ length: k }, (_, i) => ({ date: dayAfter(start, i * 6), batters: batters[i % batters.length], ...habit }));
const H = { loc: 0.7, contact: 0.6, radar: 0.5 };
const every = (start, k, step, session, per) => Array.from({ length: k }, (_, i) => ({ date: dayAfter(start, i * step), session: typeof session === 'function' ? session(i) : session, per }));

/** The History set: the four the seed shows (a planted 6-inch sweeper-to-gyro change, a manual mark only, a single upload,
 * nothing at all), then `extra` varied pitchers for the independent recompute. Dates are fixed (spring 2026). */
function historySet(extra = 0) {
  const out = [];
  // h50: right-hander, slider is a sweeper (about 14 in glove side) until Apr 1, then a gyro (about 8 in less): +6 in toward the arm side
  // Seed 54 was picked by hand so the seed shows a suggestion: with it the automatic check fires on the change day
  // (Apr 2; the jump reads 5.5 in). Over seeds 50 to 89 it fires on that day for 21 of 40 (this pitcher throws about 12
  // sliders a day, more than the detector simulation's 3 to 12, so it's caught more often than the 35.5% measured there).
  out.push(historyPitcher({ id: 'pit_sim50', idNum: 50, name: 'Sim Pitcher 50 (slider change)', hand: 'R', seed: 54, mix: { FB: [0.55, 0.6], SL: [0.3, 0.5], CH: [0.15, 0.45] },
    outings: outs('2026-03-02', 10, [24, 21, 26], H), days: every('2026-02-26', 9, 7, (i) => (i % 3 === 2 ? 'live_bp' : 'bullpen'), 12),
    own: { SL: [76, 0, -14, 2500] }, plant: { kind: 'SL', from: '2026-04-01', hb: 6, spin: -150 }, marks: [] }));
  // h51: left-hander, no uploads; his coach marked a changeup grip change on Mar 25
  out.push(historyPitcher({ id: 'pit_sim51', idNum: 51, name: 'Sim Pitcher 51 (marked by hand)', hand: 'L', seed: 51, mix: { FB: [0.6, 0.55], CB: [0.2, 0.4], CH: [0.2, 0.45] },
    outings: outs('2026-03-03', 9, [22, 19], H), days: [], marks: [{ kind: 'CH', date: '2026-03-25', note: 'New grip: split-change', as: 'coach' }] }));
  // h52: one bullpen upload
  out.push(historyPitcher({ id: 'pit_sim52', idNum: 52, name: 'Sim Pitcher 52 (one upload)', hand: 'R', seed: 52, mix: { FB: [0.65, 0.5], SL: [0.35, 0.45] },
    outings: outs('2026-03-05', 4, [15, 12], H), days: [{ date: '2026-03-20', session: 'bullpen', per: 10 }], marks: [] }));
  // h53: nothing: no uploads, no marks, no games yet
  out.push(historyPitcher({ id: 'pit_sim53', idNum: 53, name: 'Sim Pitcher 53 (nothing yet)', hand: 'R', seed: 53, mix: { FB: [0.7, 0.5], CH: [0.3, 0.4] }, outings: [], days: [], marks: [] }));
  for (let i = 0; i < extra; i++) {
    const r = rng(9000 + i), hand = r() < 0.3 ? 'L' : 'R';
    const kinds = ['FB', ...['SL', 'CB', 'CH'].filter(() => r() < 0.65)];
    if (kinds.length === 1) kinds.push('SL');
    const mix = Object.fromEntries(kinds.map((k) => [k, [k === 'FB' ? 0.5 : 0.5 / (kinds.length - 1), 0.3 + r() * 0.5]]));
    const nDays = Math.floor(r() * 11), start = dayAfter('2026-02-20', Math.floor(r() * 10));
    const days = every(start, nDays, 4 + Math.floor(r() * 5), (j) => ['bullpen', 'live_bp', 'game'][Math.floor(r() * 3)], 3 + Math.floor(r() * 9));
    if (r() < 0.3 && days.length > 2) days.push({ ...days[1], per: 4 });     // two files on one day
    const pk = kinds[1 + Math.floor(r() * (kinds.length - 1))], from = dayAfter('2026-03-10', Math.floor(r() * 40));
    const plant = r() < 0.6 ? { kind: pk, from, hb: [3, 6, 9, -6][Math.floor(r() * 4)], ivb: r() < 0.3 ? 5 : 0, spin: r() < 0.3 ? 450 : 0, velo: r() < 0.2 ? 3.5 : 0 } : null;
    const marks = [];
    const nm = Math.floor(r() * 4);
    for (let j = 0; j < nm; j++) marks.push({ kind: kinds[Math.floor(r() * kinds.length)], date: dayAfter('2026-03-05', Math.floor(r() * 50)), source: r() < 0.3 ? 'suggested' : 'manual', as: r() < 0.5 ? 'player' : 'coach', note: r() < 0.5 ? `Sim note ${j}` : null });
    if (plant && r() < 0.5) marks.push({ kind: plant.kind, date: plant.from, source: 'manual', as: 'player', note: 'Changed it' });
    out.push(historyPitcher({ id: `pit_simh${i}`, idNum: 200 + i, name: `Sim History ${i}`, hand, seed: 7000 + i, mix,
      outings: outs(dayAfter('2026-03-01', i % 6), 3 + Math.floor(r() * 9), [6 + Math.floor(r() * 22), 6 + Math.floor(r() * 22)], { loc: r(), contact: r(), radar: r() < 0.5 ? 0 : r() }),
      tmGame: r() < 0.4 ? dayAfter('2026-04-15', Math.floor(r() * 20)) : null, tmBatters: 8 + Math.floor(r() * 12),
      days, plant, marks, extraType: r() < 0.3 ? 'Splitter' : null, nulls: r() < 0.3 ? 0.05 : 0, excluded: r() < 0.4 ? 0.05 : 0, developing: i % 3 === 0 ? 0.15 : 0 }));
  }
  // then `extra` more with long runs of upload days and one or two large changes, so the automatic check fires often
  // (up to the same count again; the independent recompute needs suggestions to compare, including a second jump)
  for (let i = 0; i < extra; i++) {
    const r = rng(11000 + i), kinds = ['FB', 'SL', 'CH'];
    const days = every(dayAfter('2026-02-01', i % 7), 10 + Math.floor(r() * 5), 5, () => (r() < 0.7 ? 'bullpen' : 'live_bp'), 8 + Math.floor(r() * 6));
    const k = kinds[Math.floor(r() * 3)], f1 = days[3 + Math.floor(r() * 3)].date, f2 = days[7 + Math.floor(r() * 3)].date, m = ['hb', 'ivb', 'spin', 'velo'][Math.floor(r() * 4)];
    const big = { hb: 9, ivb: 9, spin: 600, velo: 4.5 }[m] * (r() < 0.5 ? -1 : 1);
    const plant = [{ kind: k, from: f1, [m]: big }].concat(r() < 0.5 ? [{ kind: k, from: f2, [m]: -big }] : []);
    const marks = r() < 0.3 ? [{ kind: k, date: dayAfter(f1, 10), source: 'manual', as: 'coach' }] : [];
    // A3a ("not a change", ruling 9): a third of these say the plant day was not a change, from their own stream so the
    // rest of the set is drawn exactly as before; some on a day the check didn't suggest (then it changes nothing)
    const rd = rng(13000 + i);
    if (rd() < 0.34) marks.push({ kind: k, date: rd() < 0.75 ? f1 : dayAfter(f1, 1), source: 'suggested', status: 'dismissed', as: rd() < 0.5 ? 'player' : 'coach' });
    out.push(historyPitcher({ id: `pit_simd${i}`, idNum: 600 + i, name: `Sim Detector ${i}`, hand: r() < 0.3 ? 'L' : 'R', seed: 12000 + i,
      mix: { FB: [0.5, 0.5], SL: [0.3, 0.5], CH: [0.2, 0.4] }, outings: outs(dayAfter('2026-03-01', i % 5), 4, [12, 18], H), days, plant, marks }));
  }
  return out;
}

module.exports = { historyPitcher, historySet, TYPE };
