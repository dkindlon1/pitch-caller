// A1a: the dashboard's Now numbers against hand counts (the arithmetic is written beside each check), every empty and
// under-the-minimum path, and the command grid map.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Ev } from "./report_data.ts";
import {
  aimCell, atBatsOf, byCount, combine, command, flow, fromEvents, fromUploads, inWindow, now, outingsOf, plateInZone, pressure, putAway, quality,
  scorecard, summary, trend, zone, type Cell, type Window,
} from "./dash_now.ts";

// ---------------------------------------------------------------- fixture builder
// One at-bat: its results in order ("play:OUT:weak" = in play, out, weak contact), the pitch thrown on each (default
// Fastball), the hitter's side, the call (a V1.4 aim or a V1.3 quad), landing cells, the situation, radar readings.
type AB = { p: string[]; names?: string[]; side?: "L" | "R"; aim?: object | null; quad?: string; cells?: (Cell | null)[]; sit?: { bases: boolean[]; outs: number }; radar?: (number | null)[] };
const KIND: Record<string, string> = { Fastball: "FB", Slider: "SL", Changeup: "CH" };
const PITCHES = [{ id: "p_fb", name: "Fastball", kind: "FB" }, { id: "p_sl", name: "Slider", kind: "SL" }, { id: "p_ch", name: "Changeup", kind: "CH" }];
function game(gameId: string, abs: AB[]): Ev[] {
  const out: Ev[] = [];
  let n = 0;
  for (const ab of abs) {
    let b = 0, s = 0;
    ab.p.forEach((spec, i) => {
      const [res, play, contact] = spec.split(":"), name = ab.names?.[i] || "Fastball";
      let paEnd: string | null = null;
      if (res === "ball" && b === 3) paEnd = "walk";
      else if (res === "hbp") paEnd = "hbp";
      else if ((res === "whiff" || res === "cstrike") && s === 2) paEnd = "k";
      else if (res === "play") paEnd = contact === "hard" || ["2B", "3B", "HR"].includes(play) ? "hard" : ["1B"].includes(play) ? "hit" : "out";
      const e: Ev & { aim?: object } = { id: `${gameId}_${n + 1}`, gameId, n: ++n, type: "pitch", pitcherId: "me", pitchId: PITCHES.find((x) => x.name === name)!.id,
        pitchName: name, kind: KIND[name], bs: ab.side || "R", ph: "R", count: `${b}-${s}`, res, end: !!paEnd, paEnd };
      if (res === "play") { e.out = play; if (contact) e.contact = contact; }
      if (ab.aim) e.aim = ab.aim;
      if (ab.quad) e.quad = ab.quad;
      if (ab.cells?.[i]) e.locCell = ab.cells[i];
      if (ab.sit) e.sit = { balls: b, strikes: s, outs: ab.sit.outs, bases: ab.sit.bases };
      if (ab.radar?.[i]) e.radar = ab.radar[i] as number;
      out.push(e);
      if (res === "ball") b++; else if (res === "cstrike" || res === "whiff" || (res === "foul" && s < 2)) s++;
    });
  }
  return out;
}
const OFF = { bases: [false, false, false], outs: 0 }, FIRST = { bases: [true, false, false], outs: 1 }, SECOND = { bases: [false, true, false], outs: 2 };
// Game A, Apr 1: twelve at-bats, 33 pitches
const A: AB[] = [
  /* 1 */ { p: ["cstrike", "whiff", "whiff"], names: ["Fastball", "Fastball", "Slider"], aim: { intent: "strike", spot: "up_away" }, cells: [[1, 3], [1, 3], [0, 3]], sit: OFF, radar: [78] },
  /* 2 */ { p: ["ball", "ball", "ball", "ball"], sit: OFF },
  /* 3 */ { p: ["cstrike", "play:OUT"], aim: { intent: "strike", spot: "down" }, cells: [[3, 2], [4, 2]], sit: OFF, radar: [80, 30] },
  /* 4 */ { p: ["ball", "cstrike", "play:1B"], sit: OFF },
  /* 5 */ { p: ["foul", "foul", "cstrike"], names: ["Fastball", "Fastball", "Changeup"], side: "L", aim: { intent: "strike", spot: "in" }, cells: [[2, 3], [2, 4], [2, 2]], sit: FIRST },
  /* 6 */ { p: ["hbp"], sit: FIRST },
  /* 7 */ { p: ["ball", "ball", "ball", "cstrike", "ball"], aim: { intent: "chase_away", spot: null }, cells: [[2, 4], [2, 5], [2, 2], [2, 3], [2, -1]], sit: FIRST },
  /* 8 */ { p: ["whiff", "play:2B:hard"], sit: FIRST },
  /* 9 */ { p: ["cstrike", "ball", "whiff", "foul", "whiff"], names: ["Fastball", "Slider", "Fastball", "Slider", "Slider"], side: "L", quad: "down-away",
            cells: [[3, 1], [3, 1], [3, 1], [3, 1], [3, 1]], sit: SECOND },
  /* 10 */ { p: ["play:OUT:weak"], aim: { intent: "strike", spot: null }, quad: "middle", cells: [[2, 2]], sit: SECOND },
  /* 11 */ { p: ["ball", "play:1B:weak"], sit: SECOND },
  /* 12 */ { p: ["cstrike", "play:OUT:hard"], sit: SECOND },
];
// Game B, Apr 8: two at-bats, 8 pitches, no situation logged
const B: AB[] = [{ p: ["ball", "cstrike", "whiff", "play:OUT"] }, { p: ["cstrike", "cstrike", "ball", "whiff"] }];
const GAMES = [{ id: "gA", date: "2026-04-01" }, { id: "gB", date: "2026-04-08" }];
const evA = game("gA", A), evB = game("gB", B);
const rowsA = fromEvents(evA, GAMES, PITCHES, "R"), rows = fromEvents([...evA, ...evB], GAMES, PITCHES, "R");
const SEASON: Window = { kind: "season" }, OUTING: Window = { kind: "outing" }, LAST5: Window = { kind: "last5" };

// ---------------------------------------------------------------- rows and the grid
test("events become rows; plays, deleted, legacy, a dropped game and a pitch with no count are left out", () => {
  assert.equal(rowsA.length, 33);   // 3+4+2+3+3+1+5+2+5+1+2+2
  assert.equal(rows.length, 41);    // + 4 + 4
  const extra: Ev[] = [
    { gameId: "gA", n: 99, type: "play", play: "cs" }, { gameId: "gA", n: 98, res: "ball", count: "0-0", deletedAt: 1 }, { gameId: "gA", n: 97, res: "ball", count: "0-0", legacy: true },
    { gameId: "gGone", n: 1, res: "ball", count: "0-0", pitchName: "Fastball" }, { gameId: "gA", n: 96, res: "ball", pitchName: "Fastball" },
  ];
  assert.equal(fromEvents([...evA, ...extra], GAMES, PITCHES, "R").length, 33);
  const r = rowsA[0];
  assert.deepEqual([r.source, r.game, r.date, r.pitch, r.kind, r.count, r.paEnd, r.side], ["pitchiq", "gA", "2026-04-01", "Fastball", "FB", "0-0", null, "R"]);
  assert.deepEqual([r.called, r.calledFrom, r.landed, r.zone, r.velo], [[1, 3], "aim", [1, 3], true, 78]);
  assert.deepEqual(rowsA.find((x) => x.n === 9)!.velo, null, "a radar reading of 30 is not a pitch speed");
  assert.deepEqual(rowsA[2].paEnd, "k");
  assert.deepEqual(rowsA.filter((x) => x.paEnd).map((x) => x.paEnd), ["k", "walk", "bip", "bip", "k", "hbp", "walk", "bip", "k", "bip", "bip", "bip"]);
  assert.deepEqual(rowsA.find((x) => x.n === 26)!.bases, [false, true, false]);
  assert.equal(rowsA.find((x) => x.n === 26)!.outs, 2);
});

test("command grid map: every V1.4 spot, both hitter sides, chase spots, any spot, V1.3 quad fallback", () => {
  const R = (spot: string) => aimCell({ intent: "strike", spot }, "R"), L = (spot: string) => aimCell({ intent: "strike", spot }, "L");
  assert.deepEqual(["up", "down", "in", "away", "up_in", "up_away", "down_in", "down_away"].map(R), [[1, 2], [3, 2], [2, 1], [2, 3], [1, 1], [1, 3], [3, 1], [3, 3]]);
  assert.deepEqual(["up", "down", "in", "away", "up_in", "up_away", "down_in", "down_away"].map(L), [[1, 2], [3, 2], [2, 3], [2, 1], [1, 3], [1, 1], [3, 3], [3, 1]]);
  assert.deepEqual(["chase_up", "chase_down", "chase_away"].map((i) => aimCell({ intent: i, spot: null }, "R")), [[0, 2], [4, 2], [2, 4]]);
  assert.deepEqual(aimCell({ intent: "chase_away", spot: null }, "L"), [2, 0]);
  assert.deepEqual(aimCell({ intent: "chase_away" }, null), [2, 4], "unknown side: drawn as a right-handed hitter");
  assert.equal(aimCell({ intent: "strike", spot: null }, "R"), null, "any spot: no called cell");
  assert.equal(aimCell(null, "R"), null);
  assert.equal(aimCell("middle", "R"), null);
  // at-bat 10 has a V1.4 "any spot" aim: its quad would say "middle", but the aim wins and leaves it out of command
  assert.equal(rowsA.find((x) => x.n === 29)!.called, null);
  assert.equal(rowsA.find((x) => x.n === 29)!.calledFrom, null);
  // an aim and a quad that disagree: the aim's cell, marked as from the aim (review fix: this was untested)
  const both = fromEvents([{ gameId: "gQ", n: 1, count: "0-0", res: "cstrike", pitchName: "Fastball", kind: "FB", bs: "R", aim: { intent: "strike", spot: "up_in" }, quad: "middle" } as Ev],
    [{ id: "gQ", date: "2026-04-22" }], PITCHES, "R")[0];
  assert.deepEqual([both.called, both.calledFrom], [[1, 1], "aim"]);
  // at-bat 9 is a V1.3 pitch (quad "down-away", left-handed hitter): report_outcomes.calledCell -> [3,1]
  assert.deepEqual(rowsA.find((x) => x.n === 24)!.called, [3, 1]);
  assert.equal(rowsA.find((x) => x.n === 24)!.calledFrom, "quad");
  assert.equal(plateInZone(0, 2.5), true); assert.equal(plateInZone(0.83, 1.5), true); assert.equal(plateInZone(0.84, 2.5), false);
  assert.equal(plateInZone(0, 3.51), false); assert.equal(plateInZone(null, 2), null); assert.equal(plateInZone("x", 2), null);
});

// ---------------------------------------------------------------- the window
test("windows: this outing, last 5, season (from its first day)", () => {
  assert.deepEqual(outingsOf(rows).map((o) => o.game), ["gA", "gB"]);
  assert.equal(inWindow(rows, OUTING).length, 8, "this outing = game B");
  assert.equal(inWindow(rows, LAST5).length, 41);
  assert.equal(inWindow(rows, SEASON).length, 41, "no season start known: everything");
  assert.equal(inWindow(rows, { kind: "season", seasonStart: "2026-04-05" }).length, 8);
  const six = [1, 2, 3, 4, 5, 6].flatMap((d) => fromEvents(game(`g${d}`, [{ p: ["ball"] }]), [{ id: `g${d}`, date: `2026-05-0${d}` }], PITCHES, "R"));
  assert.deepEqual([...new Set(inWindow(six, LAST5).map((r) => r.game))], ["g2", "g3", "g4", "g5", "g6"], "last 5 drops the oldest of six");
  assert.equal(inWindow([], OUTING).length, 0);
});

test("at-bats split at a 0-0 pitch, a new game, or a pitch that ended one", () => {
  assert.deepEqual(atBatsOf(rows).map((ab) => ab.length), [3, 4, 2, 3, 3, 1, 5, 2, 5, 1, 2, 2, 4, 4]);
});

// ---------------------------------------------------------------- K, BB, batters faced, hits, strikes
test("summary on game A, by hand", () => {
  const s = summary(rowsA, SEASON);
  // batters 12; K: at-bats 1, 5, 9; BB: 2, 7; HBP: 6; hits: 4 (1B), 8 (2B), 11 (1B); in play: 3, 4, 8, 10, 11, 12
  assert.deepEqual([s.pitches, s.outings, s.bf, s.k, s.bb, s.hbp, s.hits, s.bip, s.bipWithResult], [33, 1, 12, 3, 2, 1, 3, 6, 6]);
  assert.deepEqual(s.kPct, { k: 3, n: 12, pct: 25 });          // 3 / 12
  assert.deepEqual(s.bbPct, { k: 2, n: 12, pct: 16.7 });        // 2 / 12 = 16.67
  assert.deepEqual(s.kbb, { k: 3, bb: 2, ratio: 1.5, noWalks: false });
  // strikes by at-bat: 3+0+2+2+3+0+1+2+4+1+1+2 = 21; balls 33-21 = 12 (4 + 1 + 1 HBP + 4 + 1 + 1)
  assert.deepEqual([s.strikes, s.balls], [21, 12]);
  assert.deepEqual(s.strikePct, { k: 21, n: 33, pct: 63.6 });   // 63.64
  assert.equal(s.strikesPerBall, 1.75);                          // 21 / 12
});

test("summary over the season (games A and B) and on this outing (B: under the minimum)", () => {
  const s = summary(rows, SEASON);
  // B adds 8 pitches, 2 batters, 1 K (at-bat 14), 6 strikes (B1: cstrike, whiff, play; B2: cstrike, cstrike, whiff)
  assert.deepEqual([s.pitches, s.outings, s.bf, s.k, s.bb, s.strikes], [41, 2, 14, 4, 2, 27]);
  assert.deepEqual(s.kPct, { k: 4, n: 14, pct: 28.6 });   // 28.57
  assert.equal(s.kbb.ratio, 2);
  assert.equal(s.strikesPerBall, 1.93);                    // 27 / 14 = 1.929
  const o = summary(rows, OUTING);
  assert.deepEqual([o.pitches, o.bf, o.k], [8, 2, 1]);
  assert.deepEqual(o.strikePct, { k: 6, n: 8, pct: null }, "8 pitches: not enough yet");
  assert.deepEqual(o.kPct, { k: 1, n: 2, pct: null });
  assert.equal(o.kbb.ratio, null); assert.equal(o.kbb.noWalks, false, "under 10 batters: neither a ratio nor 'no walks'");
  assert.equal(o.strikesPerBall, null);
});

test("no walks in 10 batters: 'no walks', not a ratio", () => {
  const ten = fromEvents(game("gC", Array.from({ length: 10 }, () => ({ p: ["play:OUT"] }))), [{ id: "gC", date: "2026-04-20" }], PITCHES, "R");
  const s = summary(ten, SEASON);
  assert.deepEqual([s.bf, s.bb, s.kbb.ratio, s.kbb.noWalks], [10, 0, null, true]);
  assert.equal(s.strikesPerBall, null, "no balls: no ratio");
});

test("empty: every function returns counts of zero and no numbers", () => {
  const n = now([], SEASON);
  assert.equal(n.summary.pitches, 0); assert.deepEqual(n.summary.kPct, { k: 0, n: 0, pct: null }); assert.equal(n.summary.kbb.ratio, null);
  assert.deepEqual(n.quality.rate, { k: 0, n: 0, pct: null });
  assert.equal(n.zone.coveragePct, null); assert.deepEqual(n.zone.rate, { k: 0, n: 0, pct: null });
  assert.equal(n.byCount.lowest, null); assert.equal(n.byCount.cells.length, 12); assert.ok(n.byCount.cells.every((c) => c.n === 0 && c.band === null));
  assert.equal(n.putAway.k, 0); assert.deepEqual(n.putAway.byPitch, []); assert.deepEqual(n.putAway.kRate, { k: 0, n: 0, pct: null });
  assert.deepEqual(n.flow.firstStrike, { k: 0, n: 0, pct: null }); assert.equal(n.flow.threeBall.reached, 0);
  assert.equal(n.pressure.known, 0); assert.deepEqual(n.pressure.risp.quality, { k: 0, n: 0, pct: null });
  assert.deepEqual(n.scorecard, []); assert.equal(n.command.avgMiss, null); assert.equal(n.command.coveragePct, null);
  assert.deepEqual(n.trend, []);
});

// ---------------------------------------------------------------- quality strike %
test("quality strike %: contact decides where logged, out/hit fallback where not; the two rules counted", () => {
  const q = quality(rowsA, SEASON);
  // other strikes (a strike that is a negative outcome): at-bat 4's single (no contact: a hit), 8's hard double,
  // 12's hard out. At-bat 11's weak single is quality (contact logged: weak). Quality = 21 strikes - 3 = 18.
  assert.deepEqual([q.n, q.quality, q.otherStrikes, q.balls], [33, 18, 3, 12]);
  assert.deepEqual(q.rate, { k: 18, n: 33, pct: 54.5 });   // 54.55
  // balls in play by rule: contact logged on 8, 10, 11, 12; fallback on 3, 4
  assert.deepEqual(q.rules, { contact: 4, fallback: 2, unknown: 0 });
  assert.equal(q.unknown, 0);
  assert.deepEqual(quality(rows, OUTING).rate, { k: 6, n: 8, pct: null });   // B: 3 + 3 quality strikes, 8 pitches
});

// ---------------------------------------------------------------- zone %
test("zone %: inner 3x3 of located pitches, with coverage", () => {
  const z = zone(rowsA, SEASON);
  // located: 3 + 2 + 3 + 5 + 5 + 1 = 19. In the zone: ab1 2 ([0,3] is above), ab3 1 ([4,2] below), ab5 2 ([2,4] off),
  // ab7 2 ([2,4], [2,5], [2,-1] off), ab9 5, ab10 1 = 13
  assert.deepEqual([z.total, z.located, z.inZone], [33, 19, 13]);
  assert.deepEqual(z.rate, { k: 13, n: 19, pct: 68.4 });   // 68.42
  assert.equal(z.coveragePct, 57.6);                        // 19 / 33 = 57.58
  const b = zone(rows, OUTING);
  assert.deepEqual([b.total, b.located, b.coveragePct], [8, 0, null]);   // under 10 pitches: the counts, no percentage
  assert.deepEqual(b.rate, { k: 0, n: 0, pct: null });
});

// ---------------------------------------------------------------- by count
test("quality strike % by count, game A", () => {
  const c = byCount(rowsA, SEASON), at = (k: string) => c.cells.find((x) => x.count === k)!;
  // 0-0: twelve first pitches; quality: ab 1, 3, 5, 8, 9, 10, 12 = 7; balls: 2, 4, 7, 11 and 6's HBP (negative)
  assert.deepEqual([at("0-0").n, at("0-0").quality, at("0-0").lost], [12, { k: 7, n: 12, pct: 58.3 }, 1]);
  assert.equal(at("0-0").band, "near", "58.3 vs his 54.5: within 5 points");
  assert.deepEqual(["0-1", "1-0", "2-0", "3-0", "1-1", "0-2", "1-2", "3-1", "2-1", "2-2", "3-2"].map((k) => at(k).n), [6, 4, 2, 2, 2, 2, 2, 1, 0, 0, 0]);
  assert.deepEqual(at("0-1").quality, { k: 3, n: 6, pct: null });   // ab 1, 3, 5 quality; 8 and 12 other strikes; 9 a ball
  assert.equal(at("3-0").lost, 1, "ab 2's ball four"); assert.equal(at("1-1").lost, 1, "ab 4's single"); assert.equal(at("3-1").lost, 1, "ab 7's ball four");
  assert.equal(at("0-1").band, null);
  assert.equal(c.lowest, "0-0", "the only count with 10 pitches");
  assert.deepEqual(c.overall, { k: 18, n: 33, pct: 54.5 });
});

test("bands: above, near and below his own quality strike %", () => {
  const ev: Ev[] = [];
  let n = 0;
  const put = (count: string, res: string) => ev.push({ gameId: "gD", n: ++n, count, res, pitchName: "Fastball", kind: "FB" });
  for (let i = 0; i < 10; i++) put("0-0", "cstrike");                 // 10 of 10
  for (let i = 0; i < 10; i++) put("1-0", "ball");                    // 0 of 10
  for (let i = 0; i < 10; i++) put("0-1", i % 2 ? "ball" : "cstrike"); // 5 of 10
  const c = byCount(fromEvents(ev, [{ id: "gD", date: "2026-04-21" }], PITCHES, "R"), SEASON), at = (k: string) => c.cells.find((x) => x.count === k)!;
  assert.equal(c.overall.pct, 50);   // 15 / 30
  assert.deepEqual([at("0-0").band, at("1-0").band, at("0-1").band], ["above", "below", "near"]);
  assert.equal(c.lowest, "1-0");
});

test("bands at exactly 5 points: 33.3 against 28.3 is above (compared in tenths, not by float subtraction)", () => {
  const ev: Ev[] = [];
  let n = 0;
  const put = (count: string, res: string) => ev.push({ gameId: "gE", n: ++n, count, res, pitchName: "Fastball", kind: "FB" });
  for (let i = 0; i < 12; i++) put("0-0", i < 4 ? "cstrike" : "ball");   // 4 / 12 = 33.3
  for (let i = 0; i < 48; i++) put("1-0", i < 13 ? "cstrike" : "ball");  // 13 / 48
  const c = byCount(fromEvents(ev, [{ id: "gE", date: "2026-04-23" }], PITCHES, "R"), SEASON);
  assert.equal(c.overall.pct, 28.3);   // 17 / 60 = 28.33
  assert.equal(c.cells.find((x) => x.count === "0-0")!.band, "above");   // 33.3 - 28.3 = 5.0 (as floats: 4.9999...)
});

// ---------------------------------------------------------------- put-away
test("put-away: what ended the strikeouts, where, against which side", () => {
  const p = putAway(rowsA, SEASON);
  // K: ab 1 (slider, right-handed hitter, landed [0,3] above the zone), ab 5 (changeup, left, [2,2]), ab 9 (slider, left, [3,1])
  assert.equal(p.k, 3);
  assert.deepEqual(p.byPitch.map((x) => [x.pitch, x.k, x.share.pct]), [["Slider", 2, null], ["Changeup", 1, null]]);
  assert.deepEqual(p.bySide, { L: 2, R: 1, unknown: 0 });
  assert.deepEqual(p.where, { zone: 2, outside: 1, unknown: 0 });
  // at-bats that reached two strikes: 1, 5, 9; all three ended in a K (3 of 3: under 10)
  assert.equal(p.twoStrikeAtBats, 3); assert.deepEqual(p.kRate, { k: 3, n: 3, pct: null });
  const all = putAway(rows, SEASON);   // + ab 13 (reached 1-2, out in play) and ab 14 (K, no location)
  assert.deepEqual([all.k, all.twoStrikeAtBats, all.kRate.k, all.where.unknown, all.bySide.R], [4, 5, 4, 1, 2]);
});

// ---------------------------------------------------------------- ahead and behind
test("first-pitch strike, ahead after two pitches, after 3-0 / 3-1", () => {
  const f = flow(rowsA, SEASON);
  // first pitches: strikes in ab 1, 3, 5 (foul), 8 (whiff), 9, 10 (in play), 12 = 7 of 12
  assert.deepEqual(f.firstStrike, { k: 7, n: 12, pct: 58.3 });
  // a third pitch: ab 1 (0-2), 2 (2-0), 4 (1-1), 5 (0-2), 7 (2-0), 9 (1-1): ahead 2 of 6
  assert.deepEqual(f.aheadAfterTwo, { k: 2, n: 6, pct: null });
  // reached 3-0 or 3-1: ab 2 and 7, both walked
  assert.deepEqual(f.threeBall, { reached: 2, walked: 2, rate: { k: 2, n: 2, pct: null } });
  const all = flow(rows, SEASON);   // + ab 13 (ball first: third pitch at 1-1) and 14 (strike first: third at 0-2)
  assert.deepEqual(all.firstStrike, { k: 8, n: 14, pct: 57.1 });
  assert.deepEqual(all.aheadAfterTwo, { k: 3, n: 8, pct: null });
});

// ---------------------------------------------------------------- pressure
test("pressure splits against his normal, from the situation before the pitch", () => {
  const p = pressure(rows, SEASON);
  assert.deepEqual([p.known, p.total], [33, 41], "game B logged no situation");
  assert.deepEqual(p.normal, { n: 33, quality: { k: 18, n: 33, pct: 54.5 }, strike: { k: 21, n: 33, pct: 63.6 } });
  // runners on: ab 5-12 = 3+1+5+2+5+1+2+2 = 21 pitches; strikes 3+0+1+2+4+1+1+2 = 14; quality 14 - 2 (ab 8, 12) = 12
  assert.deepEqual(p.runnersOn, { n: 21, quality: { k: 12, n: 21, pct: 57.1 }, strike: { k: 14, n: 21, pct: 66.7 } });
  // scoring position = two outs = ab 9-12: 5+1+2+2 = 10 pitches; strikes 4+1+1+2 = 8; quality 8 - 1 (ab 12) = 7
  assert.deepEqual(p.risp, { n: 10, quality: { k: 7, n: 10, pct: 70 }, strike: { k: 8, n: 10, pct: 80 } });
  assert.deepEqual(p.twoOuts, p.risp);
  assert.deepEqual(pressure(rows, OUTING).normal, { n: 0, quality: { k: 0, n: 0, pct: null }, strike: { k: 0, n: 0, pct: null } });
});

// ---------------------------------------------------------------- scorecard
test("pitch scorecard, with and without a level table", () => {
  const s = scorecard(rowsA, SEASON, { FB: { strike: 0.6, whiff: 0.2 } });
  assert.deepEqual(s.map((x) => [x.pitch, x.n]), [["Fastball", 28], ["Slider", 4], ["Changeup", 1]]);
  const fb = s[0];
  // fastball strikes: 21 - slider (whiff, foul, whiff) - changeup (called) = 17 of 28; swings 11, whiffs 3 (ab 1, 8, 9)
  assert.deepEqual(fb.strike, { k: 17, n: 28, pct: 60.7 });
  assert.deepEqual([fb.swings, fb.whiff], [11, { k: 3, n: 11, pct: 27.3 }]);
  assert.deepEqual(fb.quality, { k: 14, n: 28, pct: 50 });   // 17 - 3 other strikes, all fastballs
  assert.deepEqual(fb.usage, { k: 28, n: 33, pct: 84.8 });
  assert.equal(fb.k, 0);
  assert.deepEqual(fb.velo, { n: 2, avg: 79 });               // 78 and 80 (30 is not a speed)
  // pulled toward the level: strike (17 + 20 x 0.6) / (28 + 20) = 29 / 48 = 60.42%; whiff (3 + 4) / (11 + 20) = 22.58%
  assert.deepEqual(fb.level, { strike: 0.6, whiff: 0.2 });
  assert.deepEqual(fb.shrunk, { strike: 60.4, whiff: 22.6 });
  const sl = s[1];
  assert.deepEqual([sl.strike, sl.k, sl.velo, sl.level, sl.shrunk], [{ k: 3, n: 4, pct: null }, 2, null, { strike: null, whiff: null }, { strike: null, whiff: null }]);
  assert.deepEqual(scorecard(rowsA, SEASON, { SL: { strike: 0.5 } })[1].shrunk.strike, null, "4 sliders: under the minimum, no pulled rate either");
  assert.deepEqual(scorecard(rowsA, SEASON)[0].shrunk, { strike: null, whiff: null }, "no level table");
});

// ---------------------------------------------------------------- command
test("command: called cell vs landed cell, with coverage", () => {
  const c = command(rowsA, SEASON);
  // called and landed: ab 1 (3), 3 (2), 5 (3), 7 (5), 9 (5) = 18; ab 10's "any spot" has no called cell.
  // by pitch: fastball 2+2+2+5+2 = 13 (on spot: ab1 2, ab3 1, ab5 1, ab7 1, ab9 2 = 7); slider ab1 1 + ab9 3 = 4 (on spot 3); changeup 1 (missed by 1)
  assert.deepEqual([c.total, c.called, c.both, c.coveragePct], [33, 18, 18, 54.5]);
  // distances: ab1 0,0,1; ab3 0,1; ab5 0,1,1; ab7 0,1,2,1,5; ab9 0,0,0,0,0. On spot 2+1+1+1+5 = 10; within 1: 3+2+3+3+5 = 16
  assert.deepEqual(c.onSpot, { k: 10, n: 18, pct: 55.6 });
  assert.deepEqual(c.within1, { k: 16, n: 18, pct: 88.9 });
  assert.equal(c.avgMiss, 0.72);   // (1 + 1 + 2 + 9 + 0) / 18 = 0.722
  // up: ab1 [0,3]. down: ab3 [4,2]. ab5 (left-handed: inside is the catcher's right): [2,4] in, [2,2] away.
  // ab7 (right-handed, called [2,4]): [2,5] away, [2,2] in, [2,3] in, [2,-1] in
  assert.deepEqual(c.missDir, { up: 1, down: 1, in: 4, away: 2 });
  assert.deepEqual(c.byPitch.map((x) => [x.pitch, x.n, x.onSpot.k]), [["Fastball", 13, 7], ["Slider", 4, 3], ["Changeup", 1, 0]]);
  const b = command(rows, OUTING);
  assert.deepEqual([b.both, b.onSpot.pct, b.avgMiss], [0, null, null]);
});

// ---------------------------------------------------------------- by outing
test("trend by outing, each under its own minimum", () => {
  assert.deepEqual(trend(rows, SEASON).map((t) => [t.date, t.n, t.quality.pct, t.strike.pct]), [["2026-04-01", 33, 54.5, 63.6], ["2026-04-08", 8, null, null]]);
  assert.equal(trend(rows, OUTING).length, 1);
});

// ---------------------------------------------------------------- TrackMan game files
test("TrackMan game files: at-bat ends read from count and result; bullpens and excluded out; a charted day counts once", () => {
  const up = [
    { upload_id: "u2", idx: 0, session_type: "game", session_date: "2026-04-15", pitch_type: "Four-seam", pitch_name: "Fastball", kind: "FB", balls: 0, strikes: 0, res: "cstrike", contact: null, batter_side: "R", excluded: false, plate_x_ft: 0, plate_z_ft: 2.5, velo_mph: 81 },
    { upload_id: "u2", idx: 1, session_type: "game", session_date: "2026-04-15", pitch_type: "Four-seam", pitch_name: "Fastball", kind: "FB", balls: 0, strikes: 1, res: "whiff", contact: null, batter_side: "R", excluded: false, plate_x_ft: 1.0, plate_z_ft: 2.5, velo_mph: 82 },
    { upload_id: "u2", idx: 2, session_type: "game", session_date: "2026-04-15", pitch_type: "Slider", kind: "SL", balls: 0, strikes: 2, res: "whiff", contact: null, batter_side: "L", excluded: false, plate_x_ft: null, plate_z_ft: null, velo_mph: null },
    { upload_id: "u2", idx: 3, session_type: "game", session_date: "2026-04-15", pitch_type: "Slider", kind: "SL", balls: 0, strikes: 0, res: "ball", contact: null, batter_side: "L", excluded: true },
    { upload_id: "u1", idx: 0, session_type: "game", session_date: "2026-04-08", pitch_type: "Four-seam", kind: "FB", balls: 3, strikes: 2, res: "ball", contact: null, batter_side: "R", excluded: false },
    { upload_id: "u3", idx: 0, session_type: "bullpen", session_date: "2026-04-16", pitch_type: "Four-seam", kind: "FB", balls: null, strikes: null, res: null, contact: null, batter_side: null, excluded: false },
  ];
  const tm = fromUploads(up);
  assert.deepEqual(tm.map((r) => [r.date, r.n, r.count, r.paEnd, r.zone, r.velo, r.side]),
    [["2026-04-08", 1, "3-2", "walk", null, null, "R"], ["2026-04-15", 1, "0-0", null, true, 81, "R"], ["2026-04-15", 2, "0-1", null, false, 82, "R"], ["2026-04-15", 3, "0-2", "k", null, null, "L"]]);
  assert.ok(tm.every((r) => r.source === "trackman" && r.bases === null && r.called === null && r.out === null));
  const all = combine(rows, tm);
  assert.equal(all.length, 44, "41 PitchIQ + 3 TrackMan from Apr 15; Apr 8 was charted in PitchIQ");
  const s = summary(all, SEASON);
  assert.deepEqual([s.k, s.bb, s.bf, s.outings], [5, 2, 15, 3]);
  assert.deepEqual(summary(all, OUTING).kPct, { k: 1, n: 1, pct: null });
  assert.equal(pressure(all, SEASON).known, 33, "TrackMan files carry no runners or outs");
});

test("both sources: a TrackMan pitch with one of his PitchIQ pitch names is the same pitch (one scorecard row)", () => {
  const tm = fromUploads([0, 1, 2].map((i) => ({ upload_id: "u7", idx: i, session_type: "game", session_date: "2026-05-09", pitch_type: "Four-seam", pitch_name: i === 2 ? "Knuckler" : "Fastball",
    kind: "FB", balls: 0, strikes: i, res: i === 1 ? "whiff" : "cstrike", contact: null, batter_side: "R", excluded: false })));
  const all = combine(rowsA, tm);
  // game A: 28 Fastballs (key p_fb); TrackMan May 9: 2 Fastballs (now p_fb) and 1 Knuckler (no PitchIQ pitch: tm:Knuckler)
  assert.deepEqual(scorecard(all, SEASON).map((r) => [r.key, r.pitch, r.n]), [["p_fb", "Fastball", 30], ["p_sl", "Slider", 4], ["p_ch", "Changeup", 1], ["tm:Knuckler", "Knuckler", 1]]);
  // strikeouts: game A 2 sliders and 1 changeup; May 9 idx 2 is a called strike at 0-2 on the Knuckler
  assert.deepEqual(putAway(all, SEASON).byPitch.map((x) => [x.key, x.k]).sort(), [["p_ch", 1], ["p_sl", 2], ["tm:Knuckler", 1]]);
  assert.deepEqual(scorecard(fromUploads([]).concat(tm), SEASON).map((r) => r.key), ["tm:Fastball", "tm:Knuckler"], "TrackMan alone keeps its own keys");
});

test("TrackMan balls in play: weak and hard decide; solid or no contact has no result, so quality is unknown", () => {
  const bip = (idx: number, contact: string | null, count = [0, 0]) => ({ upload_id: "u9", idx, session_type: "game", session_date: "2026-05-02", pitch_type: "Four-seam", kind: "FB",
    balls: count[0], strikes: count[1], res: "play", contact, batter_side: "R", excluded: false });
  const tm = fromUploads([bip(0, "weak"), bip(1, "hard"), bip(2, "solid"), bip(3, null),
    ...Array.from({ length: 8 }, (_, i) => ({ ...bip(4 + i, null), res: "cstrike", balls: 0, strikes: i % 2 }))]);
  const q = quality(tm, SEASON);
  // 12 pitches: 8 called strikes + the weak one = 9 quality; the hard one is another strike; solid and none: unknown
  assert.deepEqual([q.n, q.quality, q.otherStrikes, q.balls, q.unknown], [12, 9, 1, 0, 2]);
  assert.deepEqual(q.rules, { contact: 2, fallback: 0, unknown: 2 });
  assert.deepEqual(q.rate, { k: 9, n: 10, pct: 90 });   // 9 / (12 - 2)
  // the same rule in every quality strike %: the scorecard, by count, the trend
  assert.deepEqual(scorecard(tm, SEASON, null)[0].quality, { k: 9, n: 10, pct: 90 });
  assert.equal(byCount(tm, SEASON).cells.find((c) => c.count === "0-0")!.quality.n, 6);   // 8 at 0-0 (4 in play + 4 called strikes), two unknown
  assert.deepEqual(trend(tm, SEASON)[0].quality, { k: 9, n: 10, pct: 90 });
});
