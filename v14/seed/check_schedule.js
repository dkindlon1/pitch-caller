/*
 * Demo world S2b: check the schedule before anything is charted. Reads v14/seed/schedule.json and the fixed world
 * (world.js: tiers, totals, stories); its own code, not schedule.js's. Prints PASS / FAIL per check and exits 1 on any
 * FAIL.
 *   node v14/seed/check_schedule.js
 *
 * Mix shares are ASSUMED until the pilot measures them (by arsenal size: 2 pitches FB 62%, 3 pitches 52%, 4 pitches
 * 42%; a slider 38%, 28% or 20% in a 2-, 3- or 4-pitch arsenal; about WORLD.md's own planned 40 of 140 and 45 of 150, 29% and 30%).
 * Zone % standard errors take 85% of pitches as located (assumed, conservative: the trial game had 86.7%).
 * The story pass chances use the outcome model the driver draws results from (app/engine.js outcomeProbs, the V1.3
 * engine, as app/chart_driver.js does), averaged over the seven spots and nine counts with fixed weights: an
 * approximation of a real game, stated as such.
 */
"use strict";
const fs = require("fs"), path = require("path");
const W = require("./world");
const S = JSON.parse(fs.readFileSync(path.join(__dirname, "schedule.json"), "utf8"));
const E = require("../../app/engine.js"); E.init(require("../../app/engine_data.json"));

let fails = 0;
const line = (ok, name, detail) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ": " + detail : ""}`); };
const info = (name, detail) => console.log(`info  ${name}: ${detail}`);
const byKey = Object.fromEntries(W.PITCHERS.map((p) => [p.key, p]));
const phase = (d) => (d <= S.window.first3End ? "first3" : d >= S.window.last3Start ? "last3" : "mid");
const apps = {}; for (const p of W.PITCHERS) apps[p.key] = [];
for (const g of S.games) for (const x of g.pitchers) apps[x.key].push({ g, n: x.planned, closer: !!x.closer, oneBatter: !!x.oneBatter });
const sum = (a) => a.reduce((s, x) => s + x, 0);
const planned = (k, f = () => true) => sum(apps[k].filter((a) => f(a.g)).map((a) => a.n));
const fbShare = (p) => ({ 2: 0.62, 3: 0.52, 4: 0.42 })[p.ars.length] || 0.5;
const slShare = (p) => (p.ars.some((x) => x.kind === "SL") ? (p.ars.length === 2 ? 0.38 : p.ars.length === 3 ? 0.28 : 0.2) : 0);

// ---------------------------------------------------------------- 1. games
const want = { LV: 15, R16: 10, R14: 8, NF: 18, SU: 6, PC: 3 };
for (const [t, n] of Object.entries(want)) line(S.games.filter((g) => g.team === t).length === n, `games ${t}`, `${S.games.filter((g) => g.team === t).length} (want ${n})`);
line(S.games.length === 60, "games in all", String(S.games.length));
line(S.games.every((g) => g.date >= S.window.start && g.date <= S.window.end), "every game inside Sep 28 to Dec 20");

// ---------------------------------------------------------------- 2. tiers (HS, travel and the lapsed team)
const tiered = W.PITCHERS.filter((p) => p.tier);
const count = (t, team) => tiered.filter((p) => p.tier === t && (team ? team(p) : p.team !== "PC")).length;
line(count("full") === 4 && count("early") === 8 && count("ney") === 14 && count("new") === 6, "tier counts, the 32 HS and travel pitchers", `full ${count("full")}, early ${count("early")}, not enough yet ${count("ney")}, new ${count("new")} (want 4, 8, 14, 6)`);
line(count("early", (p) => p.team === "PC") === 2 && count("ney", (p) => p.team === "PC") === 4, "tier counts, the lapsed team", `early ${count("early", (p) => p.team === "PC")}, not enough yet ${count("ney", (p) => p.team === "PC")} (want 2, 4)`);
console.log("      pitcher  tier   world  planned  closer-games  exp. busiest (assumed share)  band            result");
for (const p of tiered) {
  const n = planned(p.key), busy = Math.round(n * fbShare(p));
  const band = { full: [115, Infinity], early: [55, 92], ney: [0, 42], new: [0, 9] }[p.tier];
  const v = p.tier === "new" ? n : busy, ok = v >= band[0] && v <= band[1] && (!p.bullpenOnly || apps[p.key].length === 0) && (p.tier !== "new" || apps[p.key].every((a) => a.oneBatter));
  if (!ok) fails++;
  console.log(`      ${p.key.padEnd(7)}  ${p.tier.padEnd(5)}  ${String(p.total).padStart(5)}  ${String(n).padStart(7)}  ${String(apps[p.key].filter((a) => a.closer).length).padStart(12)}  ${String(p.tier === "new" ? `${n} total` : busy).padStart(28)}  ${(p.tier === "full" ? "FB >= 115" : p.tier === "new" ? "total <= 9, 1 batter" : `${band[0]} to ${band[1]}`).padEnd(15)} ${ok ? "PASS" : "FAIL"}`);
}
line(tiered.filter((p) => p.tier === "ney" || p.tier === "new").every((p) => apps[p.key].every((a) => !a.closer)), "no 'not enough yet' or 'new' pitcher finishes a game (the closer takes the game's leftover)");
info("planned totals by team", Object.entries(want).map(([t]) => `${t} ${sum(W.PITCHERS.filter((p) => p.team === t).map((p) => planned(p.key)))} (world ${sum(W.PITCHERS.filter((p) => p.team === t).map((p) => p.total))})`).join(", "));

// ---------------------------------------------------------------- 3. team pitch-count rules
let over = [], rest = [], dh = [];
const dn = (d) => Math.round(Date.parse(d + "T12:00:00Z") / 864e5), need = (n) => (n >= 66 ? 4 : n >= 51 ? 3 : n >= 36 ? 2 : n >= 21 ? 1 : 0);
for (const g of S.games) for (const x of g.pitchers) if (x.planned > S.limits[g.team] - 12) over.push(`${g.id} ${x.key} ${x.planned}`);
for (const [k, a] of Object.entries(apps)) { const s = a.slice().sort((x, y) => (x.g.date + x.g.time < y.g.date + y.g.time ? -1 : 1));
  for (let i = 1; i < s.length; i++) { const d = dn(s[i].g.date) - dn(s[i - 1].g.date); if (d === 0) dh.push(`${k} ${s[i].g.date}`); else if (d <= need(s[i - 1].n)) rest.push(`${k} ${s[i - 1].g.date} (${s[i - 1].n}) then ${s[i].g.date}`); } }
line(!over.length, "every planned outing at least 12 under the team's limit (LV, Pinecrest 105; Rivers 95; college 110)", over.join("; ") || "none over");
const short = S.games.filter((g) => { const pl = sum(g.pitchers.map((x) => x.planned)), c = g.pitchers.find((x) => x.closer); return Math.abs(pl - g.expect) > 10 || !c || c.planned + Math.max(0, g.expect - pl) > S.limits[g.team] - 12; });
line(!short.length, "every game covered: planned pitches within 10 of its expected length, and its closer's planned share plus any shortfall at least 12 under the limit", short.map((g) => `${g.id} planned ${sum(g.pitchers.map((x) => x.planned))} of ${g.expect}`).join("; ") || "all covered");
line(!rest.length, "rest days by planned pitches (a closer may throw more; 66+ pitches: 4 days; 51-65: 3; 36-50: 2; 21-35: 1)", rest.join("; ") || "all rested");
line(!dh.length, "nobody pitches twice on one day (doubleheaders)", dh.join("; ") || "none");

// ---------------------------------------------------------------- 4. A2's recent-activity check
for (const t of ["LV", "R16", "R14", "NF", "SU"]) { const g = S.games.filter((x) => x.team === t && x.date >= S.window.a2Start && x.date <= S.window.end); line(g.length > 0, `A2: ${t} has a game Dec 14 to 20`, g.map((x) => x.date).join(", ") || "none"); }

// ---------------------------------------------------------------- 5. A21
const named = ["R14-02", "R14-03", "L06", "R16-05", "L07", "R14-04"], spares = W.PITCHERS.filter((p) => p.a21spare).map((p) => p.key);
const a21 = [...named, ...spares].map((k) => ({ k, last3: planned(k, (g) => phase(g.date) === "last3"), all: planned(k) }));
const q = a21.filter((x) => x.last3 >= 20).length;
line(spares.length === 2 && W.PITCHERS.filter((p) => p.a21).length === 8, "A21: 8 named no-story pitchers (6 Drew named, 2 spares)", `spares ${spares.join(", ")}`);
line(q >= 8, "A21: all 8 scheduled for 20+ pitches in the last 3 weeks (D5b itself fails under 6 once the games exist)", a21.map((x) => `${x.k} ${x.last3} of ${x.all}`).join(", ") + ` -> ${q} qualify`);
line(a21.every((x) => !byKey[x.k].story && !byKey[x.k].truth && !byKey[x.k].truthAll), "A21: none of them has a story (true grades equal the coach's all window)");

// ---------------------------------------------------------------- 6. stories
const imp = W.PITCHERS.filter((p) => p.truthAll), nl = W.PITCHERS.filter((p) => p.truth && p.truth.Slider);
for (const p of imp) { const f = planned(p.key, (g) => phase(g.date) === "first3"), l = planned(p.key, (g) => phase(g.date) === "last3");
  line(f >= S.floors.improverFirst && l >= S.floors.improverLast, `improver ${p.key}: floor ${S.floors.improverFirst} pitches in the first 3 weeks and ${S.floors.improverLast} in the last 3`, `planned ${f} and ${l}`); }
for (const p of nl) { const n = Math.round(planned(p.key) * slShare(p)); line(n >= S.floors.sliders, `non-landing slider ${p.key}: floor ${S.floors.sliders} sliders (WORLD.md section 5)`, `planned ${planned(p.key)} pitches, about ${n} sliders at the assumed share`); }
for (const p of W.PITCHERS.filter((x) => x.injured)) {
  const a = apps[p.key], inside = a.filter((x) => x.g.date >= p.injured[0] && x.g.date <= p.injured[1]), before = a.filter((x) => x.g.date < p.injured[0]), after = a.filter((x) => x.g.date > p.injured[1]);
  const teamGamesInside = S.games.filter((g) => g.team === p.team && g.date >= p.injured[0] && g.date <= p.injured[1]).length;
  line(!inside.length && before.length && after.length && teamGamesInside > 0, `injured ${p.key}: no appearance ${p.injured[0]} to ${p.injured[1]} (14 days), used before and after`, `${before.length} before, ${after.length} after, ${teamGamesInside} team game(s) missed`);
}
for (const p of W.PITCHERS.filter((x) => x.sliderVersions)) {
  const a = apps[p.key].map((x) => x.g.date).sort(); info(`slider versions ${p.key}`, `game dates ${a.join(", ")}; planned ${planned(p.key)}; about ${Math.round(planned(p.key) * slShare(p))} sliders at the assumed share (the mark date is set in S3 between his game dates, 55 / 55 planned)`);
}

// ---------------------------------------------------------------- 7. habits
const f = (k) => S.games.filter((g) => g.flags[k]);
line(f("partial").length === 2, "2 partly charted games", f("partial").map((g) => `${g.id} (${g.flags.partial} innings)`).join(", "));
const off = f("offline"); line(off.length === 1 && S.games.some((g) => g.team === off[0].team && g.date > off[0].date), "1 offline game (to be synced the next day, S2c), not the team's last game", off.map((g) => g.id).join(", "));
const nm = f("nextMorning"); line(nm.length === 1 && nm[0].date < S.window.end, "1 game ended the next morning, not on Dec 20", nm.map((g) => g.id).join(", "));
const dhDays = new Set(S.games.filter((g) => g.flags.dh).map((g) => g.team + g.date));
line(dhDays.size === 3 && [...dhDays].filter((x) => x.startsWith("R16")).length === 2 && [...dhDays].filter((x) => x.startsWith("R14")).length === 1, "doubleheaders: 16U twice, 14U once", [...dhDays].join(", "));
const gc = S.games.flatMap((g) => g.gradeChanges.map((c) => `${g.id} ${c.pitcher} ${c.pitch} ${c.box}=${c.value}`));
line(gc.length === 6 && S.games.every((g) => g.gradeChanges.every((c) => c.pitcher !== "R14-07")), "6 grade changes (placed on that team's game days by construction), none on R14-07", gc.join("; "));
line(apps.L14.length === 0, "L14 bullpen-only: no game appearance");

// ---------------------------------------------------------------- 8. A15
const r14 = S.games.filter((g) => g.team === "R14"), sIn = r14.filter((g) => g.date >= "2026-09-28" && g.date <= "2026-10-25"), sLate = r14.filter((g) => g.date >= S.window.last3Start);
line(sIn.length > 0 && !sLate.some((g) => g.date >= "2026-09-28" && g.date <= "2026-10-25"), "A15: 14U season Sep 28 to Oct 25 (frozen recap) has games (the 14U games after Nov 30 that A21 needs are listed; they lie after its end by their dates)",
  `in the season: ${sIn.map((g) => g.date).join(", ")}; after Nov 30: ${sLate.map((g) => g.date).join(", ")}; a frozen recap takes only games dated inside its season (web/lib/report_jobs.ts:174-176)`);

// ---------------------------------------------------------------- 9. can the story checks pass? (D5b margins, outcome model)
const QUADS = ["middle", "down-middle", "up-in", "up-away", "down-in", "down-away", "chase"], QW = [0.18, 0.18, 0.12, 0.14, 0.12, 0.14, 0.12];
const COUNTS = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [2, 2], [0, 2], [3, 2]];
const pitch = (d, c) => E.Pitch({ type: W.TYPE[d.kind], name: d.name, kind: d.kind, shape: d.shape, velo: d.velo, grade: d.grade, command: c, feel: 0.7, conf: 0.7 });
function rates(ars, i, c) {   // strike % and zone % of pitch i at true command c
  const a = ars.map((d, j) => pitch(d, j === i ? c : d.command)); let st = 0, zo = 0, t = 0;
  for (const [b, k] of COUNTS) { const s = E.Situation({ level: "hs", balls: b, strikes: k, outs: 1, bases: [false, false, false], inning: 3 });
    QUADS.forEach((qd, j) => { const bz = {}; E.outcomeProbs(a[i], qd, s, a, null, bz); let ball = 0, all = 0, z = 0;
      for (const zn of ["heart", "edge", "off", "noncomp"]) { const m = bz[zn], tt = m.ball + m.wp_ball + m.hbp + m.cstrike + m.whiff + m.foul + m.weak + m.solid + m.hard; ball += m.land * (m.ball + m.wp_ball + m.hbp) / tt; all += m.land; if (zn === "heart" || zn === "edge") z += m.land; }
      st += QW[j] * (1 - ball / all); zo += QW[j] * z / all; t += QW[j]; }); }
  return { strike: st / t, zone: zo / t };
}
const interp = (pts, d) => { const x = Date.parse(d); if (x <= Date.parse(pts[0][0])) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= Date.parse(pts[i][0])) { const a = Date.parse(pts[i - 1][0]), b = Date.parse(pts[i][0]); return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (x - a) / (b - a); } return pts[pts.length - 1][1]; };
const Phi = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
const P = { cur: [], zone8: [], any: [], zoneSl5: [], zoneAny: [] };
console.log("      story pass chances (normal approximation; outcome model as above; 'zone %' = landing cell heart or edge, of located pitches, 85% located):");
for (const p of imp) {
  const ph = (which) => { const a = apps[p.key].filter((x) => phase(x.g.date) === which); const n = sum(a.map((x) => x.n));
    let s = 0, z = 0; for (const x of a) { const c = interp(p.truthAll, x.g.date); const sh = p.ars.map((d, i) => (i === 0 ? fbShare(p) : d.kind === "SL" ? slShare(p) : (1 - fbShare(p) - slShare(p)) / (p.ars.length - 1 - (slShare(p) ? 1 : 0))));
      p.ars.forEach((_, i) => { const r = rates(p.ars, i, c); s += x.n * sh[i] * r.strike; z += x.n * sh[i] * r.zone; }); }
    return { n, strike: s / n, zone: z / n }; };
  const a = ph("first3"), b = ph("last3"), d = b.strike - a.strike, se = Math.sqrt(a.strike * (1 - a.strike) / a.n + b.strike * (1 - b.strike) / b.n);
  const dz = b.zone - a.zone, sez = Math.sqrt(a.zone * (1 - a.zone) / (0.85 * a.n) + b.zone * (1 - b.zone) / (0.85 * b.n));
  P.cur.push(Phi((d - 0.08) / se)); P.zone8.push(Phi((dz - 0.08) / sez)); P.any.push(Phi(d / se)); P.zoneSl5.push(Phi((dz - 0.08) / sez)); P.zoneAny.push(Phi((dz - 0.08) / sez));
  info(`improver ${p.key}`, `n ${a.n} / ${b.n}; true strike % ${(100 * a.strike).toFixed(1)} -> ${(100 * b.strike).toFixed(1)} (+${(100 * d).toFixed(1)}), SE ${(100 * se).toFixed(1)}; P(pass, D5b margin 8 points) ${(100 * Phi((d - 0.08) / se)).toFixed(0)}%; P(last beats first at all) ${(100 * Phi(d / se)).toFixed(0)}% | zone % ${(100 * a.zone).toFixed(1)} -> ${(100 * b.zone).toFixed(1)} (+${(100 * dz).toFixed(1)}), P(+8 points) ${(100 * Phi((dz - 0.08) / sez)).toFixed(0)}%`);
}
for (const p of nl) {
  const i = p.ars.findIndex((x) => x.kind === "SL"), mine = rates(p.ars, i, 1), n = Math.round(planned(p.key) * slShare(p));
  const mates = W.PITCHERS.filter((x) => x.team === p.team && x.key !== p.key && x.ars.some((y) => y.kind === "SL") && planned(x.key) > 0);
  // the team's average read as his teammates' sliders (counting his own pulls it toward his and narrows the gap: the generous reading)
  let w = 0, s = 0, z = 0; for (const m of mates) { const j = m.ars.findIndex((y) => y.kind === "SL"), c = m.truthAll ? 3.25 : m.ars[j].command, r = rates(m.ars, j, c), nn = planned(m.key) * slShare(m); w += nn; s += nn * r.strike; z += nn * r.zone; }
  const team = s / w, tz = z / w, d = team - mine.strike, se = Math.sqrt(mine.strike * (1 - mine.strike) / n + team * (1 - team) / w), dz = tz - mine.zone, sez = Math.sqrt(mine.zone * (1 - mine.zone) / (0.85 * n) + tz * (1 - tz) / (0.85 * w));
  P.cur.push(Phi((d - 0.10) / se)); P.zone8.push(Phi((dz - 0.10) / sez)); P.any.push(Phi(d / se)); P.zoneSl5.push(Phi((dz - 0.05) / sez)); P.zoneAny.push(Phi(dz / sez));
  info(`non-landing slider ${p.key}`, `about ${n} sliders at true command 1: strike % ${(100 * mine.strike).toFixed(1)} vs teammates' sliders ${(100 * team).toFixed(1)} (about ${Math.round(w)}); expected gap ${(100 * d).toFixed(1)} points, SE ${(100 * se).toFixed(1)}; P(pass, D5b 10+ points under) ${(100 * Phi((d - 0.10) / se)).toFixed(0)}% | zone % gap ${(100 * dz).toFixed(1)}, P(10+) ${(100 * Phi((dz - 0.10) / sez)).toFixed(0)}%`);
}
// together: the chance that all five story checks pass in one correct build (independent pitchers), and that at most one
// misses; for D5b as WORLD.md states it and for the alternatives in the report
const all = (a) => a.reduce((x, y) => x * y, 1), atMostOne = (a) => all(a) + a.reduce((t, _, i) => t + (1 - a[i]) * all(a.filter((__, j) => j !== i)), 0);
const pct = (x) => (100 * x).toFixed(0) + "%";
info("alternatives (all five pass / at most one misses)", [["D5b as stated (strike %: improvers +8, sliders 10+ under)", P.cur], ["strike %, direction only (improvers last > first, sliders under the team)", P.any],
  ["zone %, improvers +8, sliders 10+ under", P.zone8], ["zone %, improvers +8, sliders 5+ under", P.zoneSl5], ["zone %, improvers +8, sliders under the team at all", P.zoneAny]].map(([n, a]) => `${n}: ${pct(all(a))} / ${pct(atMostOne(a))}`).join("; "));
line(all(P.cur) >= 0.9, "the planted-story checks (D5b as WORLD.md states them) all pass in a correct build at least 9 times in 10", `${pct(all(P.cur))} (improvers ${P.cur.slice(0, imp.length).map(pct).join(", ")}; sliders ${P.cur.slice(imp.length).map(pct).join(", ")}); no schedule within the tier totals reaches it: the outcome model moves strike % only about 17 points across the whole 1-5 command scale`);
const imax = rates([W.PITCHERS[0].ars[0]], 0, 5).strike - rates([W.PITCHERS[0].ars[0]], 0, 1).strike;
const fb0 = W.PITCHERS[0].ars[0], g1 = rates([Object.assign({}, fb0, { grade: 1 })], 0, 3), g5 = rates([Object.assign({}, fb0, { grade: 5 })], 0, 3);
info("outcome model range", `a fastball's strike % moves ${(100 * imax).toFixed(1)} points from true command 1 to 5 (zone % ${(100 * (rates([fb0], 0, 5).zone - rates([fb0], 0, 1).zone)).toFixed(1)}); its 1-5 grade from 1 to 5 at command 3 moves strike % ${(100 * (g5.strike - g1.strike)).toFixed(1)} and zone % ${(100 * (g5.zone - g1.zone)).toFixed(1)}`);

console.log(fails ? `\n${fails} check(s) FAILED` : "\nall checks passed");
process.exit(fails ? 1 : 0);
