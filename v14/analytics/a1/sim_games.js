// A1: simulated games for the dashboard's checks and the local seed. TEST DATA: every game, event and upload made here
// is simulated (marked sim: true, names start "Sim"), never a real pitcher. Deterministic: the same seed gives the same
// games byte for byte. Events carry the fields the game app logs for a V1.4 pitch (app/index.src.html record()): count
// before the pitch, result, play result, contact, at-bat end, hitter side, situation before the pitch (outs, runners),
// the V1.4 aim and its nearest V1.3 quad, an optional landing tap and radar reading.
// Logging habits vary by game (landing taps, contact, radar on or off), so coverage varies as it would for real coaches.
'use strict';

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const wpick = (r, items, w) => { let x = r() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < items.length; i++) { x -= w[i]; if (x <= 0) return items[i]; } return items[items.length - 1]; };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const V14_QUAD = { up_in: 'up-in', up_away: 'up-away', down_in: 'down-in', down_away: 'down-away', down: 'down-middle', up: 'middle', in: 'middle', away: 'middle' };
const quadOf = (aim) => (aim.intent !== 'strike' ? 'chase' : V14_QUAD[aim.spot] || 'middle');
const SPOTS = ['up', 'down', 'in', 'away', 'up_in', 'up_away', 'down_in', 'down_away'];
// the cell a coach meant (catcher's view, right-handed hitter's inside = column 1), for drawing where the pitch went
function target(aim, bs) {
  const inC = bs === 'L' ? 3 : 1, awC = bs === 'L' ? 1 : 3, off = bs === 'L' ? 0 : 4;
  const m = { up: [1, 2], down: [3, 2], in: [2, inC], away: [2, awC], up_in: [1, inC], up_away: [1, awC], down_in: [3, inC], down_away: [3, awC],
    chase_up: [0, 2], chase_down: [4, 2], chase_away: [2, off] };
  return m[aim.intent === 'strike' ? aim.spot : aim.intent] || [2, 2];
}
const KINDS = { FB: ['Fastball', 'FB'], SL: ['Slider', 'SL'], CB: ['Curveball', 'CB'], CH: ['Changeup', 'CH'], SI: ['Sinker', 'SI'] };
const TYPICAL = { FB: [80, 15, 8], SI: [78, 7, 14], SL: [70, 1, -5], CB: [66, -8, -6], CH: [71, 7, 12] };

/**
 * One simulated pitcher: { id, name, hand, pitches, games: [{ id, date }], events: [...], uploads: [{ upload, pitches }] }.
 * opts: { id, name, hand, mix: { FB: [usage, cmd 0-1], ... }, outings: [{ date, batters, loc, contact, radar }], seed,
 *         tmGame: date | null, bullpen: date | null }
 */
function simPitcher(opts) {
  const r = rng(opts.seed), hand = opts.hand || 'R';
  const pitches = Object.entries(opts.mix).map(([k, [use, cmd]]) => ({ id: `pt_${opts.id}_${k}`, name: KINDS[k][0], kind: KINDS[k][1], use, cmd,
    strike_grade: Math.round(3 + cmd * 6), confidence_grade: Math.round(3 + r() * 5), strike_confirmed: true, active: true }));
  const games = [], events = [];
  let evN = 0;
  for (const [gi, o] of opts.outings.entries()) {
    // A2a: an outing may carry its own game id (o.gid), a game-plan time (o.time) and a logged start (o.startMs: the
    // pitch ids then take the game app's form, "eve_" + the time in base 36, so the doubleheader order can be read)
    const gid = o.gid || `gam_${opts.id}_${String(gi + 1).padStart(2, '0')}`;
    games.push(o.time ? { id: gid, date: o.date, time: o.time } : { id: gid, date: o.date });
    let n = 0, inning = 1, outs = 0, bases = [false, false, false];
    for (let b = 0; b < o.batters; b++) {
      const bs = r() < 0.4 ? (hand === 'R' ? 'L' : 'R') : hand;
      let balls = 0, strikes = 0, done = false;
      while (!done) {
        const two = strikes === 2;
        const p = wpick(r, pitches, pitches.map((x) => (two && x.kind !== 'FB' ? x.use * 1.6 : x.use)));
        const chase = r() < (two ? 0.3 : balls === 3 ? 0.02 : 0.12);
        const aim = chase ? { intent: wpick(r, ['chase_up', 'chase_down', 'chase_away'], p.kind === 'FB' ? [0.6, 0.1, 0.3] : [0.05, 0.65, 0.3]), spot: null }
          : { intent: 'strike', spot: r() < 0.35 ? null : SPOTS[Math.floor(r() * SPOTS.length)] };
        // where it went: near the target, more often for a pitch he commands
        const t = target(aim, bs), miss = r() > p.cmd;
        const cell = [clamp(t[0] + (miss ? Math.round((r() - 0.5) * 3.2) : 0), -1, 5), clamp(t[1] + (miss ? Math.round((r() - 0.5) * 3.2) : 0), -1, 5)];
        const ring = cell[0] < 0 || cell[0] > 4 || cell[1] < 0 || cell[1] > 4;
        const landed = ring ? (cell[0] < 0 ? [-1, 2] : cell[0] > 4 ? [5, 2] : cell[1] < 0 ? [2, -1] : [2, 5]) : cell;
        const inZone = landed[0] >= 1 && landed[0] <= 3 && landed[1] >= 1 && landed[1] <= 3;
        const w = inZone ? [0.12, 0.24, 0.1 + (p.kind !== 'FB' ? 0.05 : 0), 0.22, 0.3, 0.005] : [0.62, 0.05, 0.12 + (p.kind !== 'FB' ? 0.06 : 0), 0.08, 0.1, 0.02];
        const res = wpick(r, ['ball', 'cstrike', 'whiff', 'foul', 'play', 'hbp'], w);
        const count = `${balls}-${strikes}`, sitBases = bases.slice(), sitOuts = outs;
        n++; evN++;
        const ev = { id: o.startMs ? `eve_${(o.startMs + n * 20000).toString(36)}${String(evN).padStart(12, '0')}` : `ev_${opts.id}_${String(evN).padStart(5, '0')}`, type: 'pitch', sim: true, gameId: gid, n, ts: Date.UTC(2026, 2, 1) + evN * 20000,
          pitcherId: opts.id, pitchId: p.id, pitchName: p.name, kind: p.kind, ph: hand, bs, quad: quadOf(aim), aim, source: 'engine',
          inning, count, res, sit: { balls, strikes, outs: sitOuts, bases: sitBases, same_side: bs === hand } };
        if (r() < o.loc) { ev.locCell = landed; ev.loc = inZone ? 'zone' : 'noncomp'; }
        if (r() < o.radar) ev.v08 = { radar: Math.round((TYPICAL[p.kind] || TYPICAL.FB)[0] + (opts.veloBump || 0) + (r() - 0.5) * 4) };   // where the app's record() keeps it
        let paEnd = null, runs = 0;
        const walk = () => { if (bases[0] && bases[1] && bases[2]) runs++; bases = [true, bases[0] || bases[1], bases[2] || (bases[0] && bases[1])]; };
        if (res === 'ball') { balls++; if (balls === 4) { walk(); paEnd = 'walk'; } }
        else if (res === 'hbp') { walk(); paEnd = 'hbp'; }
        else if (res === 'cstrike' || res === 'whiff') { strikes++; if (strikes === 3) { outs++; paEnd = 'k'; } }
        else if (res === 'foul') { if (strikes < 2) strikes++; }
        else {
          const contact = wpick(r, ['weak', 'solid', 'hard'], [0.35, 0.4, 0.25]);
          if (r() < o.contact) ev.contact = contact;
          const hit = r() < (contact === 'hard' ? 0.55 : contact === 'solid' ? 0.3 : 0.1);
          const out = hit ? wpick(r, ['1B', '2B', '3B', 'HR'], [0.72, 0.2, 0.03, 0.05]) : wpick(r, ['OUT', 'E'], [0.93, 0.07]);
          ev.out = out;
          const [r1, r2, r3] = bases;
          if (out === 'OUT') outs++;
          else if (out === '1B' || out === 'E') { runs += r3 ? 1 : 0; bases = [true, r1, r2]; }
          else if (out === '2B') { runs += (r2 ? 1 : 0) + (r3 ? 1 : 0); bases = [false, true, r1]; }
          else if (out === '3B') { runs += +r1 + +r2 + +r3; bases = [false, false, true]; }
          else { runs += +r1 + +r2 + +r3 + 1; bases = [false, false, false]; }
          paEnd = (ev.contact === 'hard' || ['2B', '3B', 'HR'].includes(out)) ? 'hard' : ['1B', '2B', '3B', 'HR'].includes(out) ? 'hit' : 'out';
        }
        ev.outs = outs; ev.end = !!paEnd; ev.paEnd = paEnd; ev.runs = runs;
        events.push(ev);
        if (paEnd) { done = true; if (outs >= 3) { outs = 0; inning++; bases = [false, false, false]; } }
      }
    }
  }
  // TrackMan: a game file (count, result, plate location) and a bullpen (movement only)
  const uploads = [];
  const upPitch = (uid, idx, date, type, k, extra) => {
    const [v, ivb, hb] = TYPICAL[k], side = hand === 'L' ? -1 : 1;
    return Object.assign({ upload_id: uid, idx, pitcher_id: opts.id, pitch_type: type, kind: k === 'SI' ? 'FB' : k,
      velo_mph: Math.round((v + (opts.veloBump || 0) + (r() - 0.5) * 3) * 10) / 10, ivb_in: Math.round((ivb + (r() - 0.5) * 4) * 10) / 10,
      hb_in: Math.round((hb * side + (r() - 0.5) * 4) * 10) / 10, spin_rpm: Math.round(2200 + r() * 300), rel_height_ft: 5.6, rel_side_ft: 1.8 * side, extension_ft: 5.9,
      plate_x_ft: null, plate_z_ft: null, balls: null, strikes: null, res: null, contact: null, batter_side: null, excluded: false, reason: null, developing: false,
      session_type: 'bullpen', session_date: date }, extra);
  };
  const tmTypes = pitches.filter((p) => ['FB', 'SL', 'CB', 'CH'].includes(p.kind)).map((p) => ({ type: { FB: 'Four-seam', SL: 'Slider', CB: 'Curveball', CH: 'Changeup' }[p.kind], k: p.kind, use: p.use }));
  if (opts.tmGame) {
    const uid = `00000000-0000-4000-8000-${opts.idNum.toString().padStart(6, '0')}000001`, rows = [];
    let balls = 0, strikes = 0, idx = 0;
    for (let b = 0; b < opts.tmBatters; b++) {
      const bs = r() < 0.4 ? (hand === 'R' ? 'L' : 'R') : hand;
      balls = 0; strikes = 0;
      for (;;) {
        const t = wpick(r, tmTypes, tmTypes.map((x) => x.use));
        const px = Math.round((r() - 0.5) * 2.6 * 100) / 100, pz = Math.round((1.0 + r() * 3.2) * 100) / 100;
        const inZ = Math.abs(px) <= 0.83 && pz >= 1.5 && pz <= 3.5;
        const res = wpick(r, ['ball', 'cstrike', 'whiff', 'foul', 'play', 'hbp'], inZ ? [0.1, 0.26, 0.11, 0.22, 0.3, 0.01] : [0.64, 0.05, 0.14, 0.08, 0.08, 0.01]);
        const ex = r() < 0.04;
        rows.push(upPitch(uid, idx++, opts.tmGame, t.type, t.k, { session_type: 'game', plate_x_ft: r() < 0.97 ? px : null, plate_z_ft: pz, balls, strikes, res,
          contact: res === 'play' ? wpick(r, ['weak', 'solid', 'hard'], [0.35, 0.4, 0.25]) : null, batter_side: bs, excluded: ex, reason: ex ? 'other' : null }));
        if (ex) continue;
        if (res === 'ball') { balls++; if (balls === 4) break; }
        else if (res === 'hbp' || res === 'play') break;
        else if (res === 'foul') { if (strikes < 2) strikes++; }
        else { strikes++; if (strikes === 3) break; }
      }
    }
    uploads.push({ upload: { id: uid, pitcher_id: opts.id, source: 'trackman', session_type: 'game', session_date: opts.tmGame, file_name: `SIM_TEST_trackman_game_${opts.tmGame}.csv`, n_pitches: rows.length }, pitches: rows });
  }
  if (opts.bullpen) {
    const uid = `00000000-0000-4000-8000-${opts.idNum.toString().padStart(6, '0')}000002`, rows = [];
    for (let i = 0; i < 36; i++) { const t = tmTypes[i % tmTypes.length]; rows.push(upPitch(uid, i, opts.bullpen, t.type, t.k, {})); }
    uploads.push({ upload: { id: uid, pitcher_id: opts.id, source: 'trackman', session_type: 'bullpen', session_date: opts.bullpen, file_name: `SIM_TEST_trackman_bullpen_${opts.bullpen}.csv`, n_pitches: rows.length }, pitches: rows });
  }
  return { id: opts.id, name: opts.name, hand, pitches: pitches.map(({ use, cmd, ...p }) => p), games, events, uploads };
}

const dayAfter = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** The standard set: a full pitcher (Sim Pitcher 14), a left-hander, a reliever, a new pitcher with one short outing, and
 * `extra` more varied pitchers for the independent check. Dates are fixed (spring 2026), not relative to today. */
function standardSet(extra = 0) {
  const out = [];
  const outs = (start, k, batters, habits) => Array.from({ length: k }, (_, i) => ({ date: dayAfter(start, i * 6), batters: batters[i % batters.length], ...habits[i % habits.length] }));
  const H = [{ loc: 0.8, contact: 0.6, radar: 0.5 }, { loc: 0.55, contact: 0.3, radar: 0 }, { loc: 0.9, contact: 0.8, radar: 0.9 }, { loc: 0, contact: 0, radar: 0 }];
  // A2a: his last date is a doubleheader. Both games carry logged pitch times (the game app's ids); the game played
  // second (19:30 UTC) has the game id that sorts first, so "this outing" must still be it.
  const o14 = outs('2026-03-02', 8, [22, 25, 19, 27], H), d14 = o14[o14.length - 1].date;
  o14[o14.length - 1] = { ...o14[o14.length - 1], startMs: Date.parse(d14 + 'T16:00:00Z') };
  o14.push({ date: d14, batters: 9, ...H[0], gid: 'gam_pit_sim14_00', startMs: Date.parse(d14 + 'T19:30:00Z') });
  out.push(simPitcher({ id: 'pit_sim14', idNum: 14, name: 'Sim Pitcher 14', hand: 'R', seed: 14, veloBump: 0, mix: { FB: [0.52, 0.62], SL: [0.24, 0.5], CH: [0.16, 0.45], CB: [0.08, 0.35] },
    outings: o14, tmGame: '2026-04-24', tmBatters: 18, bullpen: '2026-04-27' }));
  out.push(simPitcher({ id: 'pit_sim22', idNum: 22, name: 'Sim Pitcher 22', hand: 'L', seed: 22, veloBump: -3, mix: { FB: [0.55, 0.5], CB: [0.25, 0.4], CH: [0.2, 0.5] },
    outings: outs('2026-03-04', 6, [18, 21, 15], [H[1], H[0], H[2]]) }));
  out.push(simPitcher({ id: 'pit_sim31', idNum: 31, name: 'Sim Pitcher 31', hand: 'R', seed: 31, mix: { FB: [0.6, 0.55], SL: [0.4, 0.45] },
    outings: outs('2026-03-05', 7, [5, 7, 4], [H[2], H[3]]) }));
  out.push(simPitcher({ id: 'pit_sim40', idNum: 40, name: 'Sim Pitcher 40 (new)', hand: 'R', seed: 40, mix: { FB: [0.7, 0.5], CH: [0.3, 0.4] },
    outings: [{ date: '2026-04-28', batters: 2, loc: 0.5, contact: 0.5, radar: 0 }] }));
  for (let i = 0; i < extra; i++) {
    const r = rng(1000 + i), hand = r() < 0.3 ? 'L' : 'R';
    const kinds = ['FB', ...['SL', 'CB', 'CH', 'SI'].filter(() => r() < 0.6)];
    const mix = Object.fromEntries(kinds.map((k) => [k, [k === 'FB' ? 0.5 : 0.5 / (kinds.length - 1 || 1), 0.3 + r() * 0.5]]));
    const habits = [{ loc: r(), contact: r(), radar: r() < 0.5 ? 0 : r() }, { loc: r() < 0.3 ? 0 : r(), contact: r(), radar: 0 }];
    const os = outs(dayAfter('2026-03-01', i % 5), 3 + Math.floor(r() * 8), [3 + Math.floor(r() * 25), 3 + Math.floor(r() * 25)], habits);
    // A2a: doubleheaders. Every extra pitcher whose number leaves 1, 2 or 3 over 4 pitches a second game on his last
    // outing's date, and the game played second gets the game id that sorts first. 1: both games carry logged pitch
    // times (Game 2 = played second); 3: game-plan times only (13:00 and 17:30); 2: neither (the order entered).
    if (i % 4 && os.length >= 2) {
      const last = os[os.length - 1], d = last.date, t0 = Date.parse(d + 'T16:00:00Z'), kind = i % 4;
      os[os.length - 1] = { ...last, gid: `gam_pit_simx${i}_dh2`, ...(kind === 1 ? { startMs: t0 } : kind === 3 ? { time: '13:00' } : {}) };
      os.push({ ...os[os.length - 2], date: d, gid: `gam_pit_simx${i}_dh1`, ...(kind === 1 ? { startMs: t0 + 4 * 3600000 } : kind === 3 ? { time: '17:30' } : {}) });
    }
    out.push(simPitcher({ id: `pit_simx${i}`, idNum: 100 + i, name: `Sim Extra ${i}`, hand, seed: 5000 + i, mix,
      outings: os,
      tmGame: r() < 0.3 ? '2026-05-20' : null, tmBatters: 6 + Math.floor(r() * 12), bullpen: null }));
  }
  return out;
}

module.exports = { simPitcher, standardSet, rng };
if (require.main === module) {
  const set = standardSet(Number(process.argv[2] || 0));
  for (const p of set) console.log(p.name, p.games.length, 'games', p.events.length, 'pitches', p.uploads.map((u) => `${u.upload.session_type}:${u.pitches.length}`).join(' '));
}
