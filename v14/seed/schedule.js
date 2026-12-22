/*
 * Demo world S2b: build the schedule from the fixed world (world.js). Deterministic: no random numbers; every choice is
 * by a fixed order. Writes v14/seed/schedule.json: every game (team, date, time, opponent, home, flags), its pitchers
 * in order with planned pitch counts, the grade changes made before it, and the per-game seeds the generator uses.
 *   node v14/seed/schedule.js            (writes schedule.json and prints its sha256)
 *
 * How pitchers are given to games (decided by the loop, flagged in the report):
 * - Each pitcher's planned total (world.js) is split into the three phases (first 3 weeks, the 6 middle weeks, the last
 *   3 weeks) in proportion to his team's games in each phase, then raised to a floor where a story or A21 needs one.
 * - Each game, in date order, takes pitchers by need (planned pitches left in the phase over games left in it) until its
 *   expected length is covered; the pitcher with the most room in his tier band goes last and finishes the game (the
 *   "closer" takes whatever the game needs; he is never a "not enough yet" or "new" pitcher).
 * - Rest (Pitch Smart style, by planned pitches): 66+ four days, 51-65 three, 36-50 two, 21-35 one; nobody pitches in
 *   both games of a doubleheader. A single game's plan stays 12 under the team's limit (a pitcher finishes the batter he
 *   is facing).
 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const W = require("./world");

const LIMIT = { LV: 105, R16: 95, R14: 95, NF: 110, SU: 110, PC: 105 };          // per-pitcher limit in one game (team rule)
const EXPECT = { LV: 117, R16: 117, R14: 100, NF: 140, SU: 140, PC: 115 };       // expected pitches in a full game (S1 measured; pilot re-measures)
const FLOOR = { improverFirst: 60, improverLast: 60, a21Last: 30, sliders: 30 };   // see the report: floors in planned pitches
const ORDER_SLACK = { full: 4, null: 3, early: 2, ney: 0, new: -1 };              // who may finish a game (most room first)
const dayN = (d) => Math.round(Date.parse(d + "T12:00:00Z") / 864e5);
const phaseOf = (d) => (d <= W.WINDOW.first3End ? 0 : d >= W.WINDOW.last3Start ? 2 : 1);
const EARLY_MAX = (p) => Math.floor(85 / ({ 2: 0.62, 3: 0.52, 4: 0.42 }[p.ars.length] || 0.5));   // the assumed fastball share, as check_schedule.js
const sum3 = (a) => a[0] + a[1] + a[2];
const restDays = (n) => (n >= 66 ? 4 : n >= 51 ? 3 : n >= 36 ? 2 : n >= 21 ? 1 : 0);

function build() {
  const games = [];
  for (const [team, list] of Object.entries(W.GAMES)) {
    const prog = W.PROGRAMS.find((p) => p.teams.some((t) => t.key === team)), level = prog.teams.find((t) => t.key === team).level;
    const pitchers = W.PITCHERS.filter((p) => p.team === team);
    const gs = list.map(([date, time, opp, home, f = {}], i) => {
      const charted = f.partial ? f.partial / (f.innings || (prog.engine === "v13" ? 9 : 7)) : 1;   // a partly charted game: only its first innings
      return { team, program: prog.key, level, engine: prog.engine, date, time, opp, home, flags: f, n: i + 1, expect: Math.round(EXPECT[team] * charted) };
    });
    // phase budgets
    const gPhase = [0, 0, 0]; gs.forEach((g) => (gPhase[phaseOf(g.date)] += g.expect));
    const totalExpect = gPhase[0] + gPhase[1] + gPhase[2];
    const bud = {};
    for (const p of pitchers) {
      const b = [0, 1, 2].map((k) => (p.total * gPhase[k]) / totalExpect);
      const avail = (k) => gs.some((g) => phaseOf(g.date) === k && !(p.injured && g.date >= p.injured[0] && g.date <= p.injured[1]));
      if (p.truthAll) { b[0] = Math.max(b[0], FLOOR.improverFirst); b[2] = Math.max(b[2], FLOOR.improverLast); b[1] = Math.max(0, p.total - b[0] - b[2]); }
      if (p.a21) { const need = Math.max(b[2], FLOOR.a21Last); const take = need - b[2]; b[2] = need; const from = b[1] >= take ? 1 : 0; b[from] = Math.max(0, b[from] - take); }
      for (const k of [0, 1, 2]) if (!avail(k)) { const v = b[k]; b[k] = 0; b[k === 1 ? 0 : 1] += v; }
      bud[p.key] = b.map((x) => Math.round(x));
    }
    // new pitchers: one batter, once, in a middle game; the bullpen-only pitcher never pitches in a game
    const newGame = {}; let ni = 0;
    for (const p of pitchers.filter((x) => x.tier === "new" && !x.bullpenOnly)) { const mids = gs.filter((g) => phaseOf(g.date) === 1 && !g.flags.partial); newGame[p.key] = mids[(2 + 3 * ni++) % mids.length].n; }
    const last = {}, left = {}, floorLeft = {};
    for (const p of pitchers) { left[p.key] = bud[p.key].slice(); floorLeft[p.key] = [p.truthAll ? FLOOR.improverFirst : 0, 0, p.truthAll ? FLOOR.improverLast : p.a21 ? FLOOR.a21Last : 0]; }
    const slack = (p) => p.tier === "full" || p.tier === "early" || p.tier === null;
    for (const g of gs) {
      const k = phaseOf(g.date), dn = dayN(g.date), cap = LIMIT[g.team] - 12;
      const ok = (p) => !p.bullpenOnly && !(p.injured && g.date >= p.injured[0] && g.date <= p.injured[1]) && (!last[p.key] || dn - last[p.key].day > last[p.key].rest) && !(last[p.key] && last[p.key].day === dn);
      const gamesLeft = (p) => gs.filter((x) => x.n >= g.n && phaseOf(x.date) === k).length;
      const plan = [];
      for (const p of pitchers.filter((x) => x.tier === "new" && newGame[x.key] === g.n)) plan.push({ key: p.key, planned: 4, oneBatter: true });
      let sum = plan.reduce((a, x) => a + x.planned, 0);
      // a floor (an improver's first or last 3 weeks, A21's last 3) goes first; then the rest by need; the full-tier
      // pitchers last (their only band is 100+ of a pitch, so they take what the game has left and finish it)
      const used = (p) => gs.filter((x) => x.n < g.n).reduce((a, x) => a + (x.pitchers || []).filter((y) => y.key === p.key).reduce((b, y) => b + y.planned, 0), 0);
      const pick = (avail0) => { const avail = (p) => (p.tier && p.tier !== "full" ? Math.max(Math.min(avail0(p), p.total - used(p)), Math.min(avail0(p), floorLeft[p.key][k])) : avail0(p)); return pitchers.filter((p) => p.tier !== "new" && ok(p) && !plan.some((x) => x.key === p.key) && avail(p) >= 8)
        .map((p) => ({ p, avail: avail(p), floor: floorLeft[p.key][k] > 0 ? floorLeft[p.key][k] / gamesLeft(p) : 0, need: avail(p) / gamesLeft(p) }))
        .sort((a, b) => b.floor - a.floor || (a.p.tier === "full") - (b.p.tier === "full") || b.need - a.need || (a.p.key < b.p.key ? -1 : 1)); };
      const take = (cands, borrow) => { for (const c of cands) {
        if (sum >= g.expect) break;
        let n = Math.min(c.avail, cap, Math.max(10, Math.round(Math.max(c.need, c.floor, c.avail / Math.max(1, Math.ceil(c.avail / cap))))));
        if (!c.floor || c.p.tier === "full") n = Math.min(n, Math.max(8, g.expect - sum));
        if (n < 8) continue;
        plan.push({ key: c.p.key, planned: n, borrow }); sum += n;
      } };
      take(pick((p) => left[p.key][k]), false);
      // short of the game's length: borrow from the same pitchers' later phases (never a later floor)
      if (sum < g.expect) take(pick((p) => { let v = 0; for (let j = k + 1; j < 3; j++) v += Math.max(0, left[p.key][j] - floorLeft[p.key][j]); return v; }), true);
      // still short (the end of a phase or of the window): a full-tier or college pitcher has no ceiling; an early one may
      // go past his planned total up to a band-safe ceiling (busiest pitch about 85 at the assumed share); "not enough
      // yet" and "new" pitchers never go past theirs
      if (sum < g.expect) { const fl = (p) => (p.tier === "full" || p.tier === null ? cap : p.tier === "early" ? Math.max(0, EARLY_MAX(p) - used(p) - (k < 2 ? floorLeft[p.key][2] : 0)) : 0);
        const cands = pitchers.filter((p) => ok(p) && !plan.some((x) => x.key === p.key) && fl(p) >= 8).map((p) => ({ p, avail: fl(p), floor: 0, need: fl(p) }))
          .sort((a, b) => (b.p.tier === "full" || b.p.tier === null) - (a.p.tier === "full" || a.p.tier === null) || b.avail - a.avail || (a.p.key < b.p.key ? -1 : 1));
        take(cands, "flex");
        // and a full-tier or college pitcher already in the game takes more, up to the limit
        for (const x of plan.filter((y) => { const p = W.PITCHERS.find((q) => q.key === y.key); return p.tier === "full" || p.tier === null; }).sort((a, b) => a.planned - b.planned)) {
          if (sum >= g.expect) break; const add = Math.min(cap - x.planned, g.expect - sum); if (add > 0) { x.planned += add; x.topped = (x.topped || 0) + add; sum += add; } } }
      // every game needs a pitcher with room in his band to finish it; if none was picked, the rested one with the most left
      if (!plan.some((x) => !x.oneBatter && slack(W.PITCHERS.find((p) => p.key === x.key)))) {
        const s = pitchers.filter((p) => slack(p) && ok(p) && !plan.some((x) => x.key === p.key)).sort((a, b) => sum3(left[b.key]) - sum3(left[a.key]) || (a.key < b.key ? -1 : 1))[0];
        if (s) { plan.push({ key: s.key, planned: 15 }); sum += 15;
          // his 15 come out of the biggest planned outing that has no floor to keep, so the game isn't over-planned
          const big = plan.filter((x) => x.key !== s.key && !x.oneBatter && !floorLeft[x.key][k]).sort((a, b) => b.planned - a.planned)[0];
          if (big && sum > g.expect) { const cut = Math.min(sum - g.expect, big.planned - 8); big.planned -= cut; sum -= cut; } }
      }
      // the closer: the pitcher with the most room in his band finishes the game
      const room = (x) => ORDER_SLACK[String(W.PITCHERS.find((p) => p.key === x.key).tier)] * 1000 + x.planned;
      const closer = plan.filter((x) => !x.oneBatter).sort((a, b) => room(b) - room(a))[0];
      const rest = plan.filter((x) => x !== closer).sort((a, b) => b.planned - a.planned);
      g.pitchers = closer ? [...rest.filter((x) => !x.oneBatter).slice(0, 1), ...rest.filter((x) => x.oneBatter), ...rest.filter((x) => !x.oneBatter).slice(1), closer] : rest;
      if (closer && g.pitchers.length > 1 && g.pitchers[0] === closer) g.pitchers = [...rest, closer];
      if (closer) closer.closer = true;
      for (const x of g.pitchers) {
        if (x.borrow === true) { let r = x.planned; for (let j = k + 1; j < 3 && r > 0; j++) { const v = Math.min(r, Math.max(0, left[x.key][j] - floorLeft[x.key][j])); left[x.key][j] -= v; r -= v; } }
        else if (!x.borrow) left[x.key][k] -= x.planned - (x.topped || 0);
        delete x.topped;
        delete x.borrow; floorLeft[x.key][k] = Math.max(0, floorLeft[x.key][k] - x.planned); last[x.key] = { day: dn, rest: restDays(x.planned) }; }
      // leftover of a phase moves into the next one at its last game
      const lastOfPhase = !gs.some((x) => x.n > g.n && phaseOf(x.date) === k);
      if (lastOfPhase && k < 2) for (const p of pitchers) { if (left[p.key][k] > 0) { left[p.key][k + 1] += left[p.key][k]; left[p.key][k] = 0; } }
    }
    games.push(...gs);
  }
  games.sort((a, b) => (a.date + a.time + a.team < b.date + b.time + b.team ? -1 : 1));
  // grade changes and seeds
  games.forEach((g, i) => {
    g.id = `${g.team}-${String(g.n).padStart(2, "0")}`;
    g.gradeChanges = W.GRADE_CHANGES.filter(([t, d]) => t === g.team && d === g.date).map(([, , pitcher, pitch, box, value]) => ({ pitcher, pitch, box, value }));
    g.seed = 9001 + i * 7919;
  });
  return { version: 1, window: W.WINDOW, limits: LIMIT, expect: EXPECT, floors: FLOOR, games };
}

if (require.main === module) {
  const s = build(), txt = JSON.stringify(s, null, 1) + "\n";
  fs.writeFileSync(path.join(__dirname, "schedule.json"), txt);
  console.log(`schedule.json: ${s.games.length} games, sha256 ${crypto.createHash("sha256").update(txt).digest("hex")}`);
}
module.exports = { build, LIMIT, EXPECT, FLOOR };
