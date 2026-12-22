/*
 * Demo world S2c: the game driver, loaded into the game app's page (lib.js ipad() adds it as a script tag). It plays one
 * game through the app's own code: makeCall (the V1.4 engine on HS and travel, V1.3 with the college test switch, A1),
 * shakeOff, changePitcher, record, startNextInning, finishGameRecord, learnAfterGame. Only each pitch's result and where
 * it lands are drawn here, from the V1.3 engine's outcome model with the pitcher's TRUE grades (as app/chart_driver.js
 * does, whose rules this follows); everything the app stores comes from the app.
 *
 * Differences from app/chart_driver.js (it stays as it was):
 * - Coach picks (A8): on V1.4 the coach enters his own pitch through the "My own pitch" box (useManualV14, a random
 *   pitch of the arsenal and a random aim); on V1.3 through "Call my own" (pickSel), as chart_driver.js does.
 * - Truth per pitcher (true command of each pitch at this game's date), not per pitch name across the staff.
 * - Pitchers come in by plan: the next one at the first new batter once the current one has thrown his planned pitches
 *   (a one-batter pitcher after one batter); the last one finishes the game. A pitcher at the team's limit is changed at
 *   the next batter if anyone is left; if nobody is, the game is called there (8 under the limit, so one more batter
 *   rarely takes him past it).
 * - The game is ended separately (finish), so the caller can move the clock first (a game ended the next morning).
 * - Every pitch's true command, source and pitch thrown go into the returned log (D5b checks the planted grades).
 *
 * The whole game runs with no await, as chart_driver.js does, so no timer runs in between: the same seeds give the same
 * game.
 */
(function () {
  "use strict";
  function setupGame(o) {
    S.setup.staffIds = o.staffIds.slice(); attachStaff();
    S.setup.level = o.level; S.setup.logLoc = true; S.setup.inputs = 2;
    if (typeof v14On === "function" && v14On()) S.setup.home = o.home;
    else { S.setup.home = o.home; S.setup.innings = o.schedInnings; }
    S.setup.catcherId = o.catcherId || null;
    S.setup.lineup.forEach((b) => { b.hitterId = null; b.name = ""; });
    useOpponent(o.opponentId);
    S.game = newGame(); S.view = "live"; G().pitcher = 0; save(); render();
    return { blockers: typeof v14Blockers === "function" ? v14Blockers() : [], v14: typeof v14On === "function" ? v14On() : false, level: S.setup.level,
      staff: S.setup.staff.map((x) => x.id), lineup: S.setup.lineup.filter((b) => b.hitterId).length };
  }

  function play(opts) {
    const o = Object.assign({ pShake: 0.05, pCoach: 0.03, pCross: 0.03, pNoLoc: 0.15, pNoContact: 0.25, maxPitches: 260, limitMargin: 8 }, opts);
    let s = o.seed >>> 0 || 1;
    const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
    const pickW = (items, w) => { let t = 0; for (const x of w) t += x; let u = rnd() * t; for (let i = 0; i < items.length; i++) { u -= w[i]; if (u <= 0) return items[i]; } return items[items.length - 1]; };
    const target = (quad, kind, bRight) => {
      const inC = bRight ? 1 : 3, awC = bRight ? 3 : 1;
      return { middle: [2, 2], "down-middle": [3, 2], "up-in": [1, inC], "up-away": [1, awC], "down-in": [3, inC], "down-away": [3, awC],
        chase: E.isFastball ? (E.isFastball(kind) ? [0, 2] : [4, 2]) : [4, 2] }[quad] || [2, 2];
    };
    const RING = { heart: [[2, 2]], edge: [], off: [], noncomp: [[2, -1], [-1, 2], [5, 2], [2, 5]] };
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const z = r === 0 || r === 4 || c === 0 || c === 4 ? "off" : r === 2 && c === 2 ? "heart" : "edge"; if (z !== "heart") RING[z].push([r, c]); }
    const landCell = (z, t) => { const cs = RING[z]; return pickW(cs, cs.map(([r, c]) => 1 / (1 + (r - t[0]) ** 2 + (c - t[1]) ** 2))).slice(); };
    const isV14 = typeof v14On === "function" && v14On();

    const staff = o.staff, out = staff.map((x) => ({ pid: x.pid, n: 0, bf: 0 }));
    const log = [], notes = { noCall: 0, coach: 0, shake: 0, cross: 0, overLimit: [], noCallWhy: {} };
    // our runs: the driver doesn't play our offense pitch by pitch; each of our half-innings scores a drawn number of
    // runs, entered through the app's own score correction (the "Us +" button's statements: a "correct" play is logged)
    const RUNS = [0.62, 0.17, 0.1, 0.06, 0.03, 0.02];
    const ourHalf = () => { const n = pickW([0, 1, 2, 3, 4, 5], RUNS); for (let i = 0; i < n; i++) { const g = G(); snapshot(); g.us++; corrected("us", g.us - 1, g.us); pending = null; } notes.ourRuns += n; return n; };
    const home = S.setup.home !== false, fin = o.schedInnings;
    let cur = 0, pitches = 0, ended = null;
    notes.ourRuns = 0;
    if (!home) ourHalf();   // away: we bat first
    while (pitches < o.maxPitches) {
      const g = G();
      if (g.inningOver) {
        if (g.inning >= o.innings && o.innings < fin) { ended = o.stopReason || "stopped"; break; }   // time limit or partly charted
        if (home) {   // we pitched the top; the bottom is ours
          if (g.inning >= fin && g.us > g.them) { ended = "home team ahead"; break; }
          ourHalf();
          if (g.inning >= fin && g.us !== g.them) { ended = g.us > g.them ? "walk-off" : "final"; break; }
          startNextInning();
        } else {      // we pitched the bottom
          if (g.inning >= fin && g.us !== g.them) { ended = "final"; break; }
          startNextInning(); ourHalf();
          if (G().inning >= fin && G().them > G().us) { ended = "home team ahead"; break; }
        }
        continue;
      }
      if (!home && g.inning >= fin && g.them > g.us) { ended = "walk-off (them)"; break; }
      // a new batter: the next pitcher comes in by plan; the last planned one finishes unless he reaches the team's limit
      // (then a spare, if the plan named one)
      // the last pitcher left at the limit: the game is called after the batter he just finished (a travel tournament's
      // time limit; on a doubleheader day the whole staff is used, so no spare is free)
      if (g.balls === 0 && g.strikes === 0 && cur === staff.length - 1 && out[cur].n >= o.limit - o.limitMargin) { ended = "called: no pitcher left under the limit"; break; }
      if (g.balls === 0 && g.strikes === 0 && cur < staff.length - 1) {
        const x = staff[cur], d = out[cur], nx = staff[cur + 1];
        // a spare's "planned" is his cap; he gives way to the next spare there
        const due = nx.spare ? (x.spare ? d.n >= x.planned : d.n >= o.limit - o.limitMargin) : (x.oneBatter && d.bf >= 1) || (!x.oneBatter && d.n >= x.planned) || d.n >= o.limit - o.limitMargin;
        if (d.n > 0 && due) { changePitcher(); cur++; }
      }
      makeCall();
      if (G().call && rnd() < o.pShake) { notes.shake++; shakeOff(); makeCall(); }
      const ars = arsenal();
      if (!G().call || rnd() < o.pCoach) {   // the coach's own pitch (A8), or the only way on when the engine gave no call
        if (!G().call) { notes.noCall++; const e = G().v14err || {}; const k = `${e.code || "?"}: ${e.title || ""} | ${String(e.message || "").slice(0, 120)}`; notes.noCallWhy[k] = (notes.noCallWhy[k] || 0) + 1; } else notes.coach++;
        const p = ars[Math.floor(rnd() * ars.length)];
        if (isV14) {
          const spot = V14_SPOTS[Math.floor(rnd() * V14_SPOTS.length)][0];
          pickMode = true; v14Pick = { pitch: p.name, aim: spot }; useManualV14();
        } else {
          const q = E.QUADS[Math.floor(rnd() * E.QUADS.length)];
          pickMode = true; pickSel = { pitch: p.name, quad: q }; render();
          const btn = [...document.querySelectorAll(".pick button.btn.primary")].find((b) => !b.disabled);
          if (btn) btn.click(); else { pickMode = false; render(); }
        }
      }
      const call = G().call;
      if (!call) throw new Error(`no call at pitch ${pitches + 1}, inning ${G().inning}`);
      let thrownName = call.pitch;
      if (ars.length > 1 && rnd() < o.pCross) { notes.cross++; const others = ars.filter((x) => x.name !== call.pitch); thrownName = others[Math.floor(rnd() * others.length)].name; }
      const pid = pitcherDef().id, tru = (o.truth || {})[pid] || {};
      const trueArs = ars.map((p) => E.Pitch(Object.assign({}, p, tru[p.name] !== undefined ? { command: tru[p.name] } : {})));
      const tp = trueArs.find((p) => p.name === thrownName);
      const bz = {}; E.outcomeProbs(tp, call.quad, situation(), trueArs, null, bz);
      let r = rnd(), z = "noncomp";
      for (const k of ["heart", "edge", "off", "noncomp"]) { r -= bz[k].land; if (r <= 0) { z = k; break; } }
      const m = bz[z], tot = m.ball + m.wp_ball + m.hbp + m.cstrike + m.whiff + m.foul + m.weak + m.solid + m.hard;
      let u = rnd() * tot, cat = "hard";
      for (const k of ["ball", "wp_ball", "hbp", "cstrike", "whiff", "foul", "weak", "solid", "hard"]) { u -= m[k]; if (u <= 0) { cat = k; break; } }
      const res = {};
      if (cat === "ball" || cat === "wp_ball") res.result = "ball";
      else if (cat === "hbp") res.result = "hbp";
      else if (["cstrike", "whiff", "foul"].includes(cat)) res.result = cat;
      else {
        res.result = "play";
        if (S.setup.inputs >= 2 && rnd() >= o.pNoContact) res.contact = cat;
        const q = rnd(), hitP = { weak: 0.12, solid: 0.35, hard: 0.6 }[cat];
        res.out = q > hitP ? "OUT" : cat === "hard" && q < 0.1 ? "HR" : cat === "hard" && q < 0.25 ? "2B" : "1B";
      }
      if (cat === "wp_ball") res.wp = "wp";
      if (thrownName !== call.pitch) res.thrown = thrownName;
      let cell = null;
      if (S.setup.logLoc && rnd() >= o.pNoLoc) {
        const bh = batterDef().hand, bRight = bh === "S" ? (pitcherDef().hand || "R") !== "R" : bh !== "L";
        res.loc = z; res.locCell = cell = landCell(z, target(call.quad, tp.kind, bRight));
      }
      const source = call.v14 ? call.v14.source : call.coach ? "coach" : "engine";
      record(res); pitches++;
      const d = out[cur]; d.n++;
      const after = G(), paOver = after.inningOver || (after.balls === 0 && after.strikes === 0);
      if (paOver) d.bf++;
      log.push([pid, thrownName, tru[thrownName] !== undefined ? tru[thrownName] : null, tp.command, source, res.result, cell ? cell.join(",") : null]);   // [pitcher, thrown, true command given (null: the coach's), command the outcome model used, source, result, cell]
      if (d.n === o.limit + 1) notes.overLimit.push(pid);
    }
    if (!ended) ended = pitches >= o.maxPitches ? "pitch ceiling" : "?";
    return { pitches, inning: G().inning, outs: G().outs, us: G().us, them: G().them, ended, outings: out, log, notes, lastPitcher: cur };
  }

  async function finish() {
    const c = await finishGameRecord(); archiveGame(); S.game = newGame(); S.view = "live"; makeCall(); save();
    if (c && c.learn) await learnAfterGame(c.learn);
    return c ? { located: c.located, contact: c.contact, pitches: c.pitches } : null;
  }

  // a grade change on the roster, as the coach types it (PCV14Game.setGrade, the box's own rule), saved by the app
  async function grade(pid, pitchName, box, value) {
    const p = DB.pitchers.get(pid); if (!p) throw new Error("no pitcher " + pid);
    const d = p.pitches.find((x) => x.name === pitchName); if (!d) throw new Error("no pitch " + pitchName);
    const before = d[box];
    if (!PCV14Game.setGrade(d, box, value)) throw new Error("grade out of range");
    const np = await dbPut("pitchers", p); DB.pitchers.set(np.id, np);
    return { before, after: d[box] };
  }

  window.SeedDriver = { setupGame, play, finish, grade };
})();
