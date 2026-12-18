// The pitcher dashboard's "History" numbers (analytics job A2; docs/PLAN_analytics_expansion_2026-12-16.md section 4
// "History", with the A0 report's changes and Drew's rulings of Dec 17, second set). Everything here is measured: shape
// from his uploads, results from his game pitches. Nothing is projected. Pure and JSON-safe: dash_history.test.ts
// checks it against hand counts, and v14/analytics/a2/recompute_history.py recomputes every number from the raw rows
// without importing this file.
//
// Pitch versions. A version of a pitch starts on the date of a mark (table pitch_versions: a player or coach marked
// "this pitch changed on this date", or confirmed a suggestion). Version 1 runs from his first pitch to the first mark.
// The automatic check (suggest) never makes a version: it only proposes a date for him or his coach to confirm.
// "Not a change" (A3a, Drew's ruling 9, Dec 17, third set): a mark row with status "dismissed" says someone looked at
// the suggestion for that day and said it was not a change. It never starts a version and isn't counted as a mark; it
// only keeps that day from being suggested again. The screen never says "no change detected".
//
// Shape (measured): per pitch and upload day, the mean of each measure over that day's upload pitches of that pitch,
// excluded pitches out, every session type (bullpens too: shape needs no result). Break and release side are stored arm
// side positive (the importer, lib/pc_import.js, flips them for a lefty), so a lefty's numbers are already mirrored: a
// negative side break is glove side for every pitcher. One upload day = one upload (A0's rule).
//
// Results (before and after): only game pitches (PitchIQ-called games and TrackMan game files, the dashboard's "all"
// rows, a day charted in both counted once); a bullpen has no real results. Each rate shows from 10 of its sample (stats.ts),
// with an 80% range (Wilson). Like with like: compared per hitter side, and only when the two versions' count mixes are
// close (decided by the loop, flagged: total variation distance over the six count groups at most 0.25).
//
// Evidence labels (ruling 6): the shape change is "measured". A results difference is "early sign" when both versions
// have the minimum sample, else "not enough yet", or "not comparable" when the count mixes differ too much (then no
// difference is shown). Never "clear". `overlap` says whether the two ranges overlap.
import { MIN_SAMPLE } from "./stats.ts";
import { countGroup, outcome, COUNT_GROUPS } from "./report_outcomes.ts";
import { undecided, type DashRow } from "./dash_now.ts";

export const Z80 = 1.2815515655446004;
export const MIX_LIMIT = 0.25;
export const MEASURES = ["velo", "ivb", "hb", "spin", "relH", "relS"] as const;
export type Measure = (typeof MEASURES)[number];
/** the detector's rule (A0 question 6): a jump at least this big against his earlier upload days, at least 3 times the
 * spread between those days (never under the floor), on 2+ earlier days with 5+ of the pitch, confirmed by the next day */
export const DETECT = {
  measures: ["ivb", "hb", "spin", "velo"] as const,
  jump: { ivb: 5, hb: 5, spin: 400, velo: 3 } as Record<string, number>,
  floor: { ivb: 1.3, hb: 1.3, spin: 73, velo: 0.8 } as Record<string, number>,
  z: 3, minPitches: 5, minBase: 2,
};

export type HistPitch = { id: string; name: string; kind: string; type?: string | null };
export type UpShape = { upload_id: string; idx: number; session_type: string; session_date: string; pitch_type: string; kind: string; excluded: boolean; developing?: boolean;
  velo_mph: number | null; ivb_in: number | null; hb_in: number | null; spin_rpm: number | null; rel_height_ft: number | null; rel_side_ft: number | null };
export type Mark = { id: number; pitch_id: string; starts_on: string; note: string | null; source: "manual" | "suggested"; marked_as: "player" | "coach"; status?: "version" | "dismissed"; created_at?: string };
/** a version mark (A3a): status "version", or no status (a row read before the column existed) */
export const isVersion = (m: Mark) => m.status !== "dismissed";

export type Mean = { n: number; avg: number } | null;
export type Shape = { n: number } & Record<Measure, Mean>;
export type ShapePoint = Shape & { date: string; sessions: string[] };
export type RateR = { k: number; n: number; pct: number | null; lo: number | null; hi: number | null };
export type Results = { pitches: number; swings: number; strike: RateR; whiff: RateR; quality: RateR };
export type Version = { no: number; from: string | null; to: string | null; mark: Mark | null; shape: Shape; results: { all: Results; R: Results; L: Results } };
export type Suggestion = { date: string; confirmedBy: string; measures: { measure: Measure; before: number; after: number; change: number; z: number }[] };
export type Label = "early sign" | "not enough yet" | "not comparable";
export type Cmp = { before: RateR; after: RateR; diff: number | null; label: Label; overlap: boolean | null };
export type SideCmp = { before: number; after: number; mix: number | null; comparable: boolean; strike: Cmp; whiff: Cmp; quality: Cmp };
export type ShapeCmp = Record<Measure, { before: number; after: number; change: number } | null>;
export type Compare = { before: number; after: number; shape: ShapeCmp; shapeMeasured: boolean; sides: { R: SideCmp; L: SideCmp }; mainSide: "R" | "L" | null };
export type PitchHistory = { id: string; name: string; kind: string; points: ShapePoint[]; versions: Version[]; marks: Mark[]; suggestions: Suggestion[]; dismissed: Mark[]; compare: Compare | null; uploads: number; developing: number };
export type History = { pitches: PitchHistory[]; uploadDays: number; marks: number; unmatched: { type: string; n: number }[] };

const r1 = (x: number) => Math.round(x * 10) / 10;
const r2 = (x: number) => Math.round(x * 100) / 100;
const round = (m: Measure, x: number) => (m === "spin" ? Math.round(x) : m === "relH" || m === "relS" ? r2(x) : r1(x));
const FIELD: Record<Measure, keyof UpShape> = { velo: "velo_mph", ivb: "ivb_in", hb: "hb_in", spin: "spin_rpm", relH: "rel_height_ft", relS: "rel_side_ft" };
const num = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : null);

// ---------------------------------------------------------------- rates with a range
/** k of n as a percent (one decimal) from 10 of n, with its 80% Wilson range (one decimal); under 10, counts only. */
export function rateR(k: number, n: number): RateR {
  if (n < MIN_SAMPLE) return { k, n, pct: null, lo: null, hi: null };
  const p = k / n, z2 = Z80 * Z80, d = 1 + z2 / n, c = (p + z2 / (2 * n)) / d, h = (Z80 * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / d;
  return { k, n, pct: Math.round((k / n) * 1000) / 10, lo: r1(Math.max(0, c - h) * 100), hi: r1(Math.min(1, c + h) * 100) };
}

// ---------------------------------------------------------------- shape
function shapeOf(xs: UpShape[]): Shape {
  const s = { n: xs.length } as Shape;
  for (const m of MEASURES) {
    const vs = xs.map((x) => num(x[FIELD[m]])).filter((v): v is number => v !== null);
    // exact: values in hundredths, summed as whole numbers, then rounded half up (no float drift on an exact half)
    const S = vs.reduce((a, v) => a + Math.round(v * 100), 0), u = m === "spin" ? 1 : m === "relH" || m === "relS" ? 100 : 10, n = vs.length;
    s[m] = n ? { n, avg: Math.floor((2 * S * u + 100 * n) / (200 * n)) / u } : null;
  }
  return s;
}
/** which arsenal pitch an upload row is: the pitch whose type is the row's type, else whose name is */
export function pitchOfUpload(pitches: HistPitch[], u: { pitch_type: string }): HistPitch | null {
  return pitches.find((p) => p.type && p.type === u.pitch_type) || pitches.find((p) => p.name === u.pitch_type) || null;
}
/** which arsenal pitch a game row is: its key is the pitch's id, else its name is the pitch's name */
const rowIs = (p: HistPitch) => (r: DashRow) => r.key === p.id || r.pitch === p.name;

// ---------------------------------------------------------------- the automatic check
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1)); };
/** Suggested versions for one pitch from its upload days (oldest first) and its marks' dates. Days are cut into stretches
 * at each mark; inside a stretch, a day with 5+ of the pitch is a jump when, against the mean of the 2+ usable days
 * before it in the stretch, a measure moved at least its size (5 in of either break, 400 rpm, 3 mph) and at least 3 times
 * the spread between those days (sample standard deviation, never under the floor: 1.3 in, 73 rpm, 0.8 mph), and the next
 * usable day in the stretch moved the same way by as much. A jump starts a new stretch (the earlier days stop counting). */
export function suggest(points: ShapePoint[], markDates: string[]): Suggestion[] {
  const D = DETECT, out: Suggestion[] = [];
  const marks = [...new Set(markDates)].sort();
  const stretchOf = (d: string) => marks.filter((m) => m <= d).length;
  const usable = (p: ShapePoint, m: string) => { const v = p[m as Measure]; return v !== null && v.n >= D.minPitches; };
  let start = 0;   // index into points where the current stretch begins
  for (let j = 0; j < points.length; j++) {
    if (j > 0 && stretchOf(points[j].date) !== stretchOf(points[j - 1].date)) start = j;
    const fired: Suggestion["measures"] = [];
    let next: ShapePoint | null = null;
    for (let k = j + 1; k < points.length; k++) { if (stretchOf(points[k].date) !== stretchOf(points[j].date)) break; if (points[k].n >= D.minPitches) { next = points[k]; break; } }
    if (points[j].n < D.minPitches || !next) continue;
    for (const m of D.measures) {
      if (!usable(points[j], m) || !usable(next, m)) continue;
      const base = points.slice(start, j).filter((p) => usable(p, m)).map((p) => (p[m as Measure] as { avg: number }).avg);
      if (base.length < D.minBase) continue;
      const b = mean(base), s = Math.max(sd(base), D.floor[m]);
      const d1 = (points[j][m as Measure] as { avg: number }).avg - b, d2 = (next[m as Measure] as { avg: number }).avg - b;
      if (Math.abs(d1) >= D.jump[m] && Math.abs(d1) / s >= D.z && Math.sign(d2) === Math.sign(d1) && Math.abs(d2) >= D.jump[m] && Math.abs(d2) / s >= D.z)
        fired.push({ measure: m as Measure, before: round(m as Measure, b), after: (points[j][m as Measure] as { avg: number }).avg,
          change: round(m as Measure, (points[j][m as Measure] as { avg: number }).avg - round(m as Measure, b)), z: r1(Math.abs(d1) / s) });
    }
    if (fired.length) { out.push({ date: points[j].date, confirmedBy: next.date, measures: fired }); start = j; }
  }
  return out;
}

// ---------------------------------------------------------------- results
const isStrike = (r: DashRow) => !!outcome(r)?.strike;
const isSwing = (r: DashRow) => r.res === "whiff" || r.res === "foul" || r.res === "play";
const isQuality = (r: DashRow) => { const o = outcome(r); return !!o && o.strike && !o.negative; };
function results(xs: DashRow[]): Results {
  const sw = xs.filter(isSwing), known = xs.filter((r) => !undecided(r));
  return { pitches: xs.length, swings: sw.length, strike: rateR(xs.filter(isStrike).length, xs.length), whiff: rateR(sw.filter((r) => r.res === "whiff").length, sw.length),
    quality: rateR(known.filter(isQuality).length, known.length) };
}
/** total variation distance between two sets of pitches' count-group mixes (three decimals); null when either is empty */
export function mixGap(a: DashRow[], b: DashRow[]): number | null {
  if (!a.length || !b.length) return null;
  // in whole numbers, so a value exactly on a half (e.g. 0.1875) always rounds up: gap = S / (2 na nb), S = sum |ca nb - cb na|
  const c = (xs: DashRow[], g: string) => xs.filter((r) => countGroup(r) === g).length, D = 2 * a.length * b.length;
  const S = COUNT_GROUPS.reduce((t, g) => t + Math.abs(c(a, g) * b.length - c(b, g) * a.length), 0);
  return Math.floor((2000 * S + D) / (2 * D)) / 1000;
}
function cmp(before: RateR, after: RateR, comparable: boolean): Cmp {
  if (before.pct === null || after.pct === null) return { before, after, diff: null, label: "not enough yet", overlap: null };
  if (!comparable) return { before, after, diff: null, label: "not comparable", overlap: null };
  return { before, after, diff: r1(after.pct - before.pct), label: "early sign", overlap: (before.lo as number) <= (after.hi as number) && (after.lo as number) <= (before.hi as number) };
}

// ---------------------------------------------------------------- one pitcher
/** His History: per arsenal pitch, the shape by upload day, the versions (from the marks), the suggested ones, and the
 * latest version against the one before it. `rows` are his game rows (dash_now pickSource(piq, tm, "all")). */
export function history(pitches: HistPitch[], ups: UpShape[], marks: Mark[], rows: DashRow[]): History {
  const live = ups.filter((u) => !u.excluded);
  const unmatched = new Map<string, number>();
  for (const u of live) if (!pitchOfUpload(pitches, u)) unmatched.set(u.pitch_type, (unmatched.get(u.pitch_type) || 0) + 1);
  const out: PitchHistory[] = pitches.map((p) => {
    // pitches marked developing (a grip being tried) stay out of the shape, as they stay out of the upload summary
    // (lib/uploads.ts) and apart on the speed chart; they're counted so the sheet can say how many were left out
    const all = live.filter((u) => pitchOfUpload(pitches, u)?.id === p.id), mine = all.filter((u) => !u.developing);
    const days = [...new Set(mine.map((u) => u.session_date))].sort();
    const points: ShapePoint[] = days.map((d) => { const xs = mine.filter((u) => u.session_date === d); return { date: d, sessions: [...new Set(xs.map((u) => u.session_type))].sort(), ...shapeOf(xs) }; });
    const mineAll = marks.filter((m) => m.pitch_id === p.id).sort((a, b) => a.starts_on.localeCompare(b.starts_on) || a.id - b.id);
    const pm = mineAll.filter(isVersion), dismissed = mineAll.filter((m) => !isVersion(m));
    const starts = [...new Set(pm.map((m) => m.starts_on))];
    const game = rows.filter(rowIs(p));
    const versions: Version[] = [null, ...starts].map((from, i) => {
      const to = starts[i] ?? null, inV = (d: string) => (from === null || d >= from) && (to === null || d < to);
      const g = game.filter((r) => inV(r.date));
      return { no: i + 1, from, to, mark: from === null ? null : pm.find((m) => m.starts_on === from) || null, shape: shapeOf(mine.filter((u) => inV(u.session_date))),
        results: { all: results(g), R: results(g.filter((r) => r.side === "R")), L: results(g.filter((r) => r.side === "L")) } };
    });
    let compare: Compare | null = null;
    if (versions.length >= 2) {
      const A = versions[versions.length - 2], B = versions[versions.length - 1];
      const shape = {} as ShapeCmp;
      for (const m of MEASURES) { const a = A.shape[m], b = B.shape[m]; shape[m] = a && b ? { before: a.avg, after: b.avg, change: round(m, b.avg - a.avg) } : null; }
      const inA = (d: string) => (A.from === null || d >= A.from) && d < (A.to as string), inB = (d: string) => d >= (B.from as string);
      const side = (s: "R" | "L"): SideCmp => {
        const a = game.filter((r) => r.side === s && inA(r.date)), b = game.filter((r) => r.side === s && inB(r.date));
        const mix = mixGap(a, b), comparable = mix !== null && mix <= MIX_LIMIT, ra = A.results[s], rb = B.results[s];
        return { before: a.length, after: b.length, mix, comparable, strike: cmp(ra.strike, rb.strike, comparable), whiff: cmp(ra.whiff, rb.whiff, comparable), quality: cmp(ra.quality, rb.quality, comparable) };
      };
      const sides = { R: side("R"), L: side("L") };
      const signs = (s: SideCmp) => [s.strike, s.whiff, s.quality].filter((c) => c.label === "early sign").length;
      const head = (["R", "L"] as const).filter((s) => sides[s].before + sides[s].after > 0)
        .sort((x, y) => signs(sides[y]) - signs(sides[x]) || sides[y].before + sides[y].after - (sides[x].before + sides[x].after) || (x === "R" ? -1 : 1));
      compare = { before: A.no, after: B.no, shape, shapeMeasured: MEASURES.some((m) => shape[m] !== null), sides, mainSide: head[0] ?? null };
    }
    // a dismissed day ("not a change") is no longer suggested; the check itself runs as before (a dismissal doesn't cut it)
    const off = new Set(dismissed.map((m) => m.starts_on));
    return { id: p.id, name: p.name, kind: p.kind, points, versions, marks: pm, suggestions: suggest(points, starts).filter((x) => !off.has(x.date)), dismissed, compare, uploads: days.length, developing: all.length - mine.length };
  });
  return { pitches: out, uploadDays: new Set(live.map((u) => u.session_date)).size, marks: marks.filter((m) => isVersion(m) && pitches.some((p) => p.id === m.pitch_id)).length,
    unmatched: [...unmatched.entries()].map(([type, n]) => ({ type, n })).sort((a, b) => b.n - a.n || (a.type < b.type ? -1 : a.type > b.type ? 1 : 0)) };
}
