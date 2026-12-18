// A2b: the History numbers against hand counts (the arithmetic is written beside each check), every empty and
// under-the-minimum path, the evidence labels (never "clear"), and the automatic check.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { DashRow } from "./dash_now.ts";
import { history, mixGap, rateR, suggest, DETECT, type HistPitch, type Mark, type ShapePoint, type UpShape } from "./dash_history.ts";

const PITCHES: HistPitch[] = [{ id: "p_fb", name: "Fastball", kind: "FB", type: "Four-seam" }, { id: "p_sl", name: "Slider", kind: "SL", type: "Slider" }];
let ix = 0;
const up = (date: string, type: string, m: Partial<UpShape> = {}, session = "bullpen"): UpShape => ({ upload_id: `u_${date}`, idx: ix++, session_type: session, session_date: date,
  pitch_type: type, kind: type === "Slider" ? "SL" : "FB", excluded: false, velo_mph: null, ivb_in: null, hb_in: null, spin_rpm: null, rel_height_ft: null, rel_side_ft: null, ...m });
const mark = (id: number, pitch: string, d: string, note: string | null = null): Mark => ({ id, pitch_id: pitch, starts_on: d, note, source: "manual", marked_as: "coach" });
/** a game row: res, side, count before ("b-s"), play result / contact */
const row = (date: string, key: string, res: string, side: "L" | "R" | null = "R", count = "0-0", out: string | null = null, contact: string | null = null): DashRow => {
  const [b, s] = count.split("-").map(Number);
  return { source: "pitchiq", game: `g_${date}`, date, n: ix++, key, pitch: key === "p_sl" ? "Slider" : "Fastball", kind: "FB", count, balls: b, strikes: s, res, out, contact,
    paEnd: null, side, bases: null, outs: null, called: null, calledFrom: null, landed: null, zone: null, velo: null, start: null, planned: null } as DashRow;
};
const many = (n: number, f: (i: number) => DashRow) => Array.from({ length: n }, (_, i) => f(i));

// ---------------------------------------------------------------- ranges
test("rateR: from 10 of the sample, with an 80% Wilson range; under 10 only counts", () => {
  assert.deepEqual(rateR(3, 9), { k: 3, n: 9, pct: null, lo: null, hi: null });
  assert.deepEqual(rateR(0, 0), { k: 0, n: 0, pct: null, lo: null, hi: null });
  // 7 of 10: p = 0.7, z = 1.28155, z^2 = 1.64237; centre = (0.7 + 1.64237/20) / (1 + 1.64237/10) = 0.78212/1.16424 = 0.67178;
  // half = 1.28155 * sqrt(0.21/10 + 1.64237/400) / 1.16424 = 1.28155 * sqrt(0.025106) / 1.16424 = 0.17442 -> 49.7% to 84.6%
  assert.deepEqual(rateR(7, 10), { k: 7, n: 10, pct: 70, lo: 49.7, hi: 84.6 });
  // 0 of 10: centre = 0.08212/1.16424 = 0.07054, half = 1.28155*sqrt(0.0041059)/1.16424 = 0.07054 -> 0% to 14.1%
  assert.deepEqual(rateR(0, 10), { k: 0, n: 10, pct: 0, lo: 0, hi: 14.1 });
  // 10 of 10: the mirror, 85.9% to 100%
  assert.deepEqual(rateR(10, 10), { k: 10, n: 10, pct: 100, lo: 85.9, hi: 100 });
});

// ---------------------------------------------------------------- shape by upload day
test("shape: per pitch and upload day, means of each measure, excluded out, bullpens in, unmatched types counted", () => {
  const ups = [
    up("2026-03-01", "Slider", { hb_in: -10, ivb_in: 1, spin_rpm: 2400, velo_mph: 72 }),
    up("2026-03-01", "Slider", { hb_in: -12, ivb_in: 2, spin_rpm: 2450, velo_mph: 73 }, "game"),
    up("2026-03-01", "Slider", { hb_in: -40, excluded: true }),
    up("2026-03-01", "Four-seam", { hb_in: 8, ivb_in: 15, rel_height_ft: 5.8, rel_side_ft: 1.9 }),
    up("2026-03-08", "Slider", { hb_in: -11, ivb_in: null, spin_rpm: 2500 }),
    up("2026-03-08", "Splitter", { hb_in: 6 }),
    up("2026-03-08", "Splitter", { hb_in: 7 }),
  ];
  const h = history(PITCHES, ups, [], []);
  const sl = h.pitches.find((p) => p.id === "p_sl")!;
  // Mar 1: hb (-10 + -12)/2 = -11, ivb 1.5, spin 2425, velo 72.5, from 2 pitches (the excluded -40 is out); both sessions
  assert.deepEqual(sl.points[0], { date: "2026-03-01", sessions: ["bullpen", "game"], n: 2, velo: { n: 2, avg: 72.5 }, ivb: { n: 2, avg: 1.5 }, hb: { n: 2, avg: -11 },
    spin: { n: 2, avg: 2425 }, relH: null, relS: null });
  // Mar 8: one pitch, ivb not measured
  assert.deepEqual([sl.points[1].n, sl.points[1].hb, sl.points[1].ivb, sl.points[1].spin], [1, { n: 1, avg: -11 }, null, { n: 1, avg: 2500 }]);
  assert.equal(sl.uploads, 2);
  const fb = h.pitches.find((p) => p.id === "p_fb")!;
  assert.deepEqual([fb.points.length, fb.points[0].relH, fb.points[0].relS], [1, { n: 1, avg: 5.8 }, { n: 1, avg: 1.9 }]);
  assert.deepEqual(h.unmatched, [{ type: "Splitter", n: 2 }]);
  assert.equal(h.uploadDays, 2);
  // one version, nothing to compare, no suggestion (two days only)
  assert.deepEqual([sl.versions.length, sl.compare, sl.suggestions], [1, null, []]);
  // the single version's shape: all 3 kept slider pitches: hb (-10 - 12 - 11)/3 = -11, ivb (1+2)/2 = 1.5 from 2
  assert.deepEqual([sl.versions[0].shape.n, sl.versions[0].shape.hb, sl.versions[0].shape.ivb], [3, { n: 3, avg: -11 }, { n: 2, avg: 1.5 }]);
});
test("developing pitches stay out of the shape and the check, and are counted apart", () => {
  // Apr 1: 2 sliders at -14 and 2 developing at -6: the day reads -14 from 2 pitches, 2 developing left out
  const ups = [up("2026-04-01", "Slider", { hb_in: -14 }), up("2026-04-01", "Slider", { hb_in: -14 }), up("2026-04-01", "Slider", { hb_in: -6, developing: true }),
    up("2026-04-01", "Slider", { hb_in: -6, developing: true }), up("2026-04-08", "Slider", { hb_in: -5, developing: true })];
  const h = history(PITCHES, ups, [], []), sl = h.pitches[1];
  assert.deepEqual([sl.points.length, sl.points[0].n, sl.points[0].hb, sl.developing, sl.uploads, h.uploadDays], [1, 2, { n: 2, avg: -14 }, 3, 1, 2]);
  // a "jump" made only of developing pitches is not suggested: base days -10, -10.4, then 6 developing at -4 on two days
  const days = [D[0], D[1]].flatMap((d, i) => Array.from({ length: 6 }, () => up(d, "Slider", { hb_in: [-10, -10.4][i] })))
    .concat([D[2], D[3]].flatMap((d) => Array.from({ length: 6 }, () => up(d, "Slider", { hb_in: -4, developing: true }))));
  assert.deepEqual(history(PITCHES, days, [], []).pitches[1].suggestions, []);
});
test("a lefty's numbers are used as stored: arm side positive, so a glove-side slider stays negative (the importer mirrors)", () => {
  const h = history(PITCHES, [up("2026-03-01", "Slider", { hb_in: -9, rel_side_ft: 2.1 })], [], []);
  assert.deepEqual([h.pitches[1].points[0].hb, h.pitches[1].points[0].relS], [{ n: 1, avg: -9 }, { n: 1, avg: 2.1 }]);
});
test("a pitch is matched by its type, else by its name", () => {
  const h = history([{ id: "p_x", name: "Slider", kind: "SL", type: null }], [up("2026-03-01", "Slider", { hb_in: -5 })], [], []);
  assert.deepEqual([h.pitches[0].points.length, h.unmatched], [1, []]);
});

// ---------------------------------------------------------------- versions and before / after
test("versions: from each mark's date; game results split by date and hitter side; bullpen shape on both sides", () => {
  const ups = [up("2026-03-01", "Slider", { hb_in: -12 }), up("2026-03-02", "Slider", { hb_in: -10 }), up("2026-03-20", "Slider", { hb_in: -5 }), up("2026-03-21", "Slider", { hb_in: -4 })];
  // version 1 (before Mar 15): against right-handed hitters 20 pitches at 0-0: 12 swings, 6 whiffs (6 whiffs, 4 fouls, 2 in play: 1 out, 1 single),
  // 6 called strikes, 2 balls. Strikes 6+4+2+6 = 18 of 20; quality = 18 - 1 (the single) = 17 of 20.
  const v1 = [...many(6, () => row("2026-03-05", "p_sl", "whiff")), ...many(4, () => row("2026-03-05", "p_sl", "foul")), row("2026-03-05", "p_sl", "play", "R", "0-0", "OUT"),
    row("2026-03-05", "p_sl", "play", "R", "0-0", "1B"), ...many(6, () => row("2026-03-05", "p_sl", "cstrike")), ...many(2, () => row("2026-03-05", "p_sl", "ball"))];
  // version 2 (from Mar 15): right-handed, 10 pitches at 0-0: 10 swings: 2 whiffs, 8 fouls; strikes 10 of 10; quality 10 of 10
  const v2 = [...many(2, () => row("2026-03-25", "p_sl", "whiff")), ...many(8, () => row("2026-03-25", "p_sl", "foul"))];
  const lefty = many(4, () => row("2026-03-25", "p_sl", "ball", "L"));
  const fbRows = many(30, () => row("2026-03-25", "p_fb", "whiff"));
  const h = history(PITCHES, ups, [mark(1, "p_sl", "2026-03-15", "new grip")], [...v1, ...v2, ...lefty, ...fbRows]);
  const sl = h.pitches[1];
  assert.deepEqual(sl.versions.map((v) => [v.no, v.from, v.to, v.mark?.note ?? null]), [[1, null, "2026-03-15", null], [2, "2026-03-15", null, "new grip"]]);
  // shape: v1 hb (-12-10)/2 = -11, v2 (-5-4)/2 = -4.5; change +6.5 (toward the arm side), measured
  assert.deepEqual([sl.versions[0].shape.hb, sl.versions[1].shape.hb], [{ n: 2, avg: -11 }, { n: 2, avg: -4.5 }]);
  assert.deepEqual(sl.compare!.shape.hb, { before: -11, after: -4.5, change: 6.5 });
  assert.equal(sl.compare!.shape.spin, null);
  assert.equal(sl.compare!.shapeMeasured, true);
  const R1 = sl.versions[0].results.R, R2 = sl.versions[1].results.R;
  assert.deepEqual([R1.pitches, R1.swings, R1.strike.k, R1.whiff.k, R1.quality.k, R1.quality.n], [20, 12, 18, 6, 17, 20]);
  assert.deepEqual([R1.strike.pct, R1.whiff.pct, R1.quality.pct], [90, 50, 85]);
  assert.deepEqual([R2.pitches, R2.swings, R2.strike.pct, R2.whiff.pct, R2.quality.pct], [10, 10, 100, 20, 100]);
  // left-handed: 4 balls in version 2 only, so all "not enough yet"
  assert.deepEqual([sl.versions[1].results.L.pitches, sl.versions[1].results.L.strike.pct], [4, null]);
  // all hitters in version 2: 14 pitches, 10 strikes = 71.4%
  assert.deepEqual([sl.versions[1].results.all.pitches, sl.versions[1].results.all.strike.pct], [14, 71.4]);
  // comparison, right-handed: every pitch at 0-0 on both sides, so the mix gap is 0: comparable
  const R = sl.compare!.sides.R;
  assert.deepEqual([R.before, R.after, R.mix, R.comparable], [20, 10, 0, true]);
  // whiff 50% of 12 vs 20% of 10: both have 10 swings: early sign, -30 points.
  // ranges: 6/12: centre 0.5, half = 1.28155*sqrt(0.25/12 + 1.64237/576)/1.13686 = 1.28155*0.15390/1.13686 = 0.17349 -> 32.7 to 67.3;
  // 2/10: centre (0.2 + 0.08212)/1.16424 = 0.24232, half = 1.28155*sqrt(0.016 + 0.0041059)/1.16424 = 0.15608 -> 8.6 to 39.8; they overlap
  assert.deepEqual(R.whiff, { before: { k: 6, n: 12, pct: 50, lo: 32.7, hi: 67.3 }, after: { k: 2, n: 10, pct: 20, lo: 8.6, hi: 39.8 }, diff: -30, label: "early sign", overlap: true });
  assert.deepEqual([R.strike.label, R.strike.diff, R.quality.label, R.quality.diff], ["early sign", 10, "early sign", 15]);
  // left-handed: nothing before, 4 after: mix gap null, not comparable, labels "not enough yet"
  const L = sl.compare!.sides.L;
  assert.deepEqual([L.before, L.after, L.mix, L.comparable, L.strike.label, L.whiff.label, L.quality.label], [0, 4, null, false, "not enough yet", "not enough yet", "not enough yet"]);
  assert.equal(sl.compare!.mainSide, "R");
  // the fastball (no marks) has one version and no comparison
  assert.deepEqual([h.pitches[0].versions.length, h.pitches[0].compare], [1, null]);
  // never "clear", anywhere
  assert.ok(!JSON.stringify(h).includes("clear"));
});
test("before / after: count mixes too far apart are 'not comparable', with no difference shown", () => {
  // before: 12 right-handed pitches all at 0-0; after: 12 all at 0-2 (two strikes): the gap is 1.0 > 0.25
  const rows = [...many(12, () => row("2026-03-05", "p_sl", "whiff")), ...many(12, () => row("2026-03-25", "p_sl", "ball", "R", "0-2"))];
  const c = history(PITCHES, [], [mark(1, "p_sl", "2026-03-15")], rows).pitches[1].compare!;
  assert.deepEqual([c.sides.R.mix, c.sides.R.comparable], [1, false]);
  assert.deepEqual([c.sides.R.strike.label, c.sides.R.strike.diff, c.sides.R.strike.overlap], ["not comparable", null, null]);
  // the whiff rate after the change has no swings: not enough yet comes first
  assert.equal(c.sides.R.whiff.label, "not enough yet");
  // no uploads: no shape on either side, shapeMeasured false
  assert.equal(c.shapeMeasured, false);
});
test("before / after: early sign with ranges that do not overlap, and the 0.25 mix limit is inclusive", () => {
  // before: 10 at 0-0 and 10 at 1-0 (behind), all whiffs; after: 15 at 0-0 and 5 at 1-0, all balls (no swings).
  // gap = (|0.5-0.75| + |0.5-0.25|)/2 = 0.25 -> comparable.
  const rows = [...many(10, () => row("2026-03-05", "p_sl", "whiff", "R", "0-0")), ...many(10, () => row("2026-03-05", "p_sl", "whiff", "R", "1-0")),
    ...many(15, () => row("2026-03-25", "p_sl", "ball", "R", "0-0")), ...many(5, () => row("2026-03-25", "p_sl", "ball", "R", "1-0"))];
  const c = history(PITCHES, [], [mark(1, "p_sl", "2026-03-15")], rows).pitches[1].compare!;
  assert.deepEqual([c.sides.R.mix, c.sides.R.comparable], [0.25, true]);
  // strike: 20 of 20 (100%, 92.4 to 100) vs 0 of 20 (0%, 0 to 7.6): early sign, -100 points, no overlap
  assert.deepEqual(c.sides.R.strike, { before: { k: 20, n: 20, pct: 100, lo: 92.4, hi: 100 }, after: { k: 0, n: 20, pct: 0, lo: 0, hi: 7.6 }, diff: -100, label: "early sign", overlap: false });
});
test("several marks: the comparison is the latest version against the one before it; two marks one day count once", () => {
  const rows = [row("2026-03-05", "p_sl", "whiff"), row("2026-03-25", "p_sl", "whiff"), row("2026-04-10", "p_sl", "whiff")];
  const h = history(PITCHES, [], [mark(2, "p_sl", "2026-04-01"), mark(1, "p_sl", "2026-03-15"), mark(3, "p_sl", "2026-04-01", "dup")], rows).pitches[1];
  assert.deepEqual(h.versions.map((v) => [v.no, v.from, v.to, v.results.all.pitches]), [[1, null, "2026-03-15", 1], [2, "2026-03-15", "2026-04-01", 1], [3, "2026-04-01", null, 1]]);
  assert.deepEqual([h.compare!.before, h.compare!.after], [2, 3]);
  assert.equal(h.versions[2].mark!.id, 2);
  assert.equal(h.marks.length, 3);
});
test("empty: no pitches, no uploads, no marks, no games", () => {
  assert.deepEqual(history([], [], [], []), { pitches: [], uploadDays: 0, marks: 0, unmatched: [] });
  const h = history(PITCHES, [], [], []);
  assert.deepEqual(h.pitches.map((p) => [p.points.length, p.versions.length, p.compare, p.suggestions.length, p.uploads, p.versions[0].results.all.pitches, p.versions[0].shape.n, p.developing]),
    [[0, 1, null, 0, 0, 0, 0, 0], [0, 1, null, 0, 0, 0, 0, 0]]);
  assert.deepEqual(h.pitches[0].versions[0].results.all.strike, { k: 0, n: 0, pct: null, lo: null, hi: null });
  // a mark on a pitch that isn't his is not counted
  assert.equal(history(PITCHES, [], [mark(1, "p_gone", "2026-03-01")], []).marks, 0);
});
test("a mean exactly on a half rounds up, with no float drift (whole-number sums in hundredths)", () => {
  // hb -19.8 and -19.1 -> -19.45 exactly -> -19.4 (half up); in floats (-19.8 + -19.1) / 2 = -19.450000000000003, which
  // the old code showed as -19.5. relS 1.82 and 1.83 -> 1.825 -> 1.83; ivb 0 and -0.1 -> -0.05 -> 0 (half up; not -0)
  const h = history(PITCHES, [up("2026-03-01", "Four-seam", { hb_in: -19.8, rel_side_ft: 1.82, ivb_in: 0 }), up("2026-03-01", "Four-seam", { hb_in: -19.1, rel_side_ft: 1.83, ivb_in: -0.1 })], [], []);
  const pt0 = h.pitches[0].points[0];
  assert.deepEqual([pt0.hb!.avg, pt0.relS!.avg, Object.is(pt0.ivb!.avg, -0)], [-19.4, 1.83, false]);
  // a rate on a half: 23 of 80 = 28.75% -> 28.8, as the dashboard's other rates (lib/stats.ts rate) show it
  assert.equal(rateR(23, 80).pct, 28.8);
});
test("mixGap: hand counts", () => {
  // a: 0-0, 0-1 (ahead); b: 0-0, 0-0 -> shares a {0-0: .5, ahead: .5}, b {0-0: 1}: (0.5 + 0.5)/2 = 0.5
  assert.equal(mixGap([row("d", "k", "ball", "R", "0-0"), row("d", "k", "ball", "R", "0-1")], [row("d", "k", "ball", "R", "0-0"), row("d", "k", "ball", "R", "0-0")]), 0.5);
  assert.equal(mixGap([], [row("d", "k", "ball")]), null);
  // exactly on a half: a 16 at 0-0; b 13 at 0-0 and 3 at 0-1: (3/16 + 3/16)/2 = 0.1875 -> 0.188 (half up, whole-number arithmetic)
  assert.equal(mixGap(many(16, () => row("d", "k", "ball", "R", "0-0")), [...many(13, () => row("d", "k", "ball", "R", "0-0")), ...many(3, () => row("d", "k", "ball", "R", "0-1"))]), 0.188);
  // 7 vs 9 rows: a 7 at 0-0; b 6 at 0-0, 3 at 1-0: S = |7*9 - 6*7| + |0 - 3*7| = 21 + 21 = 42, D = 126 -> 0.3333 -> 0.333
  assert.equal(mixGap(many(7, () => row("d", "k", "ball", "R", "0-0")), [...many(6, () => row("d", "k", "ball", "R", "0-0")), ...many(3, () => row("d", "k", "ball", "R", "1-0"))]), 0.333);
});

// ---------------------------------------------------------------- the automatic check
const pt = (date: string, n: number, hb: number | null, extra: Partial<Record<"ivb" | "spin" | "velo", number>> = {}): ShapePoint => ({ date, sessions: ["bullpen"], n,
  hb: hb === null ? null : { n, avg: hb }, ivb: extra.ivb === undefined ? null : { n, avg: extra.ivb }, spin: extra.spin === undefined ? null : { n, avg: extra.spin },
  velo: extra.velo === undefined ? null : { n, avg: extra.velo }, relH: null, relS: null });
const D = ["2026-03-01", "2026-03-08", "2026-03-15", "2026-03-22", "2026-03-29", "2026-04-05"];
test("suggest: a 6-inch side jump on day 3, confirmed on day 4", () => {
  // base: -10 and -10.4 -> mean -10.2, spread 0.28 -> the floor 1.3. Day 3: -4 -> +6.2 (>= 5, 6.2/1.3 = 4.8 >= 3); day 4: -4.5 -> +5.7
  const s = suggest([pt(D[0], 7, -10), pt(D[1], 7, -10.4), pt(D[2], 7, -4), pt(D[3], 7, -4.5)], []);
  assert.deepEqual(s, [{ date: D[2], confirmedBy: D[3], measures: [{ measure: "hb", before: -10.2, after: -4, change: 6.2, z: 4.8 }] }]);
});
test("suggest: never fires without confirmation, two earlier days, 5 pitches, the size, or 3 times the spread", () => {
  assert.deepEqual(suggest([pt(D[0], 7, -10), pt(D[1], 7, -10.4), pt(D[2], 7, -4), pt(D[3], 7, -10)], []), [], "back to normal the next day");
  assert.deepEqual(suggest([pt(D[0], 7, -10), pt(D[1], 7, -10.4), pt(D[2], 7, -4)], []), [], "no next day yet");
  assert.deepEqual(suggest([pt(D[0], 7, -10), pt(D[1], 7, -4), pt(D[2], 7, -4.5)], []), [], "one earlier day only");
  assert.deepEqual(suggest([pt(D[0], 7, -10), pt(D[1], 4, -10.4), pt(D[2], 7, -4), pt(D[3], 7, -4.5)], []), [], "a 4-pitch day doesn't count as an earlier day");
  assert.deepEqual(suggest([pt(D[0], 7, -10), pt(D[1], 7, -10.4), pt(D[2], 7, -5.3), pt(D[3], 7, -4.5)], []), [], "4.9 in is under 5");
  // spread: earlier days -10 and -14 -> sd 2.83; day 3 at -6: +6 from -12 but 6/2.83 = 2.1 < 3
  assert.deepEqual(suggest([pt(D[0], 7, -10), pt(D[1], 7, -14), pt(D[2], 7, -6), pt(D[3], 7, -6)], []), [], "inside his own day-to-day spread");
  // the opposite way the next day doesn't confirm
  assert.deepEqual(suggest([pt(D[0], 7, -10), pt(D[1], 7, -10.4), pt(D[2], 7, -4), pt(D[3], 7, -16)], []), []);
});
test("suggest: a short day in between is skipped; the confirming day is the next one with 5", () => {
  const s = suggest([pt(D[0], 7, -10), pt(D[1], 7, -10.4), pt(D[2], 7, -4), pt(D[3], 3, -10), pt(D[4], 6, -4.2)], []);
  assert.deepEqual(s.map((x) => [x.date, x.confirmedBy]), [[D[2], D[4]]]);
});
test("suggest: a mark cuts the days; days after it start fresh; after a jump the earlier days stop counting", () => {
  // marked on D[2]: day 3 is the first day of a new stretch, nothing before it in that stretch
  assert.deepEqual(suggest([pt(D[0], 7, -10), pt(D[1], 7, -10.4), pt(D[2], 7, -4), pt(D[3], 7, -4.5)], [D[2]]), []);
  // a mark between day 3 and day 4 (Mar 20): day 3's confirming day would be across it
  assert.deepEqual(suggest([pt(D[0], 7, -10), pt(D[1], 7, -10.4), pt(D[2], 7, -4), pt(D[3], 7, -4.5)], ["2026-03-20"]), []);
  // two jumps: -10, -10.4, -4 (jump), -4.5, +2 (jump against -4 and -4.5: mean -4.25, shown -4.2 (a half rounds up);
  // the change shown is after minus before as shown: 2 - (-4.2) = 6.2), +2.5
  const s = suggest([pt(D[0], 7, -10), pt(D[1], 7, -10.4), pt(D[2], 7, -4), pt(D[3], 7, -4.5), pt(D[4], 7, 2), pt(D[5], 7, 2.5)], []);
  assert.deepEqual(s.map((x) => [x.date, x.measures[0].before, x.measures[0].change]), [[D[2], -10.2, 6.2], [D[4], -4.2, 6.2]]);
});
test("suggest: spin and speed have their own sizes; several measures at once", () => {
  // spin 2300, 2320 -> mean 2310, sd 14.1 -> floor 73; day 3 2750: +440 (>= 400, 6.0x); day 4 2760. velo 72, 72.4 -> 72.2; day 3 75.5: +3.3 (>= 3, 4.1x); day 4 75.4
  const s = suggest([pt(D[0], 8, null, { spin: 2300, velo: 72 }), pt(D[1], 8, null, { spin: 2320, velo: 72.4 }), pt(D[2], 8, null, { spin: 2750, velo: 75.5 }), pt(D[3], 8, null, { spin: 2760, velo: 75.4 })], []);
  assert.deepEqual(s[0].measures.map((m) => [m.measure, m.before, m.change, m.z]), [["spin", 2310, 440, 6], ["velo", 72.2, 3.3, 4.1]]);
  assert.equal(DETECT.minPitches, 5);
});
test("history wires suggest to the upload days and the marks", () => {
  const ups = [D[0], D[1], D[2], D[3]].flatMap((d, i) => Array.from({ length: 6 }, () => up(d, "Slider", { hb_in: [-10, -10.4, -4, -4.5][i] })));
  assert.deepEqual(history(PITCHES, ups, [], []).pitches[1].suggestions.map((s) => s.date), [D[2]]);
  // once confirmed (a mark on that day) it is no longer suggested
  assert.deepEqual(history(PITCHES, ups, [{ ...mark(1, "p_sl", D[2]), source: "suggested" }], []).pitches[1].suggestions, []);
});
// ---------------------------------------------------------------- A3a: "not a change" (Drew's ruling 9, Dec 17, third set)
test("not a change: a dismissed day is no longer suggested, never starts a version and isn't counted as a mark", () => {
  const ups = [D[0], D[1], D[2], D[3]].flatMap((d, i) => Array.from({ length: 6 }, () => up(d, "Slider", { hb_in: [-10, -10.4, -4, -4.5][i] })));
  const rows = [row(D[0], "p_sl", "whiff"), row(D[3], "p_sl", "ball")];
  const no: Mark = { ...mark(7, "p_sl", D[2]), source: "suggested", status: "dismissed" };
  const h = history(PITCHES, ups, [no], rows);
  const sl = h.pitches[1];
  assert.deepEqual(sl.suggestions, [], "the dismissed day is not suggested again");
  assert.deepEqual([sl.versions.length, sl.versions[0].from, sl.versions[0].to, sl.versions[0].results.all.pitches, sl.compare], [1, null, null, 2, null], "it starts no version");
  assert.deepEqual([sl.marks, sl.dismissed.map((m) => m.id), h.marks], [[], [7], 0], "kept apart from the marks");
  // the other pitch is untouched
  assert.deepEqual(h.pitches[0].dismissed, []);
});
test("not a change: only that day is hidden; a later jump is still suggested, and a version mark beside it still counts", () => {
  const vals = [-10, -10.4, -4, -4.5, 2, 2.5];
  const ups = D.slice(0, 6).flatMap((d, i) => Array.from({ length: 6 }, () => up(d, "Slider", { hb_in: vals[i] })));
  const both = history(PITCHES, ups, [], []).pitches[1].suggestions.map((s) => s.date);
  assert.deepEqual(both, [D[2], D[4]]);
  const no: Mark = { ...mark(8, "p_sl", D[2]), source: "suggested", status: "dismissed" };
  assert.deepEqual(history(PITCHES, ups, [no], []).pitches[1].suggestions.map((s) => s.date), [D[4]], "the check runs as before; only the dismissed day drops out");
  const h = history(PITCHES, ups, [no, { ...mark(9, "p_sl", D[4]), status: "version" }], []);
  assert.deepEqual([h.marks, h.pitches[1].versions.length, h.pitches[1].suggestions], [1, 2, []]);
});
test("not a change: a mark with no status (read before the column existed) is a version", () => {
  const h = history(PITCHES, [], [mark(1, "p_sl", "2026-03-15")], []);
  assert.deepEqual([h.marks, h.pitches[1].versions.length, h.pitches[1].dismissed], [1, 2, []]);
});
