// The pitcher dashboard's "Now" numbers (analytics job A1; docs/PLAN_analytics_expansion_2026-12-16.md section 4, with
// the A0 report's changes, docs/REPORT_analytics_A0_2026-12-17.md). Everything here is measured from pitches already
// logged: nothing is estimated or projected. Pure and JSON-safe: dash_now.test.ts checks it against hand counts, and
// v14/analytics/a1/recompute.py recomputes every number from the raw event rows without importing this file.
//
// Definitions are not redone here: strike / ball / positive / negative come from report_outcomes.ts (outcome()), pitch
// names from report_data.ts (pitchResolver), the pitches a report counts from report_data.ts (pitchesOf), and every rate
// and its minimum sample from stats.ts (rate(): a share only on 10 or more of its denominator; under that the count and
// "not enough yet", never a number).
//
// Rules from the A0 report:
// - Quality strike: a strike (called, swinging, foul, in play) that isn't a negative outcome. For a ball in play that is
//   report_outcomes' rule: when contact quality was logged it decides (weak = quality even if it fell in, hard = not
//   quality even if caught, solid = the result decides); when it wasn't logged, the fallback: an out = quality, a hit =
//   not. quality() returns how many balls in play went by each rule. A ball in play with no result and no weak or hard
//   contact (every TrackMan file: it carries no play result) can't be told: "unknown", counted apart and left out of
//   every quality strike % (review fix, Dec 17).
// - Zone % and command return their coverage (pitches with a landing tap or a plate location, out of all pitches).
// - Pressure splits read the situation before the pitch (sit.outs, sit.bases), never the event's top-level outs.
// - Every function takes the window (this outing / last 5 / season) as an argument.
//
// The zone (one definition for both sources, A0 "stats whose definition has to change" 3):
// - a landing tap: the inner 3x3 of the game app's 5x5 grid (rows 1-3, columns 1-3, catcher's view); the grid's outer
//   ring and the four "way off" cells are out of the zone.
// - a TrackMan plate location: |side| <= 0.83 ft (half the 17-inch plate plus a ball's width) and height 1.5 to 3.5 ft.
//   (Decided by the loop, flagged: a fixed box, the same for every hitter.)
//
// The command grid map (decided by the loop, flagged): a V1.4 called spot (the event's `aim`) as a cell of the same 5x5
// grid, catcher's view, row 0 at the top. Inside is the hitter's side: a right-handed hitter's inside is the catcher's
// left (column 1), as report_outcomes.calledCell draws V1.3 spots; an unknown side is drawn as a right-handed hitter.
//
//      spot          right-handed hitter   left-handed hitter
//      up            [1,2]                 [1,2]
//      down          [3,2]                 [3,2]
//      in            [2,1]                 [2,3]
//      away          [2,3]                 [2,1]
//      up_in         [1,1]                 [1,3]
//      up_away       [1,3]                 [1,1]
//      down_in       [3,1]                 [3,3]
//      down_away     [3,3]                 [3,1]
//      chase_up      [0,2]                 [0,2]    (the ring above the zone)
//      chase_down    [4,2]                 [4,2]    (the ring below the zone)
//      chase_away    [2,4]                 [2,0]    (the ring off the plate, away)
//      strike, no spot ("any spot")        no called cell: left out of command
// A pitch with no `aim` (V1.3 and older) uses report_outcomes.calledCell on its `quad`. A V1.4 pitch's `quad` is the
// nearest V1.3 word and loses its spot ("in", "away", "up" and "any spot" all read "middle"), so `aim` wins whenever
// it is there. Miss distance is in cells: the larger of the row and column gaps (0 = on the called cell).
import { COUNTS, MIN_SAMPLE, rate, type Rate } from "./stats.ts";
import { HITS, calledCell, countOf, hitterSide, landedCell, outcome, type Contact, type Res } from "./report_outcomes.ts";
import { pitchesOf, pitchResolver, type Ev, type PitchInfo } from "./report_data.ts";

export { MIN_SAMPLE };
export type Src = "pitchiq" | "trackman";
export type Cell = [number, number];
/** One pitch, from either source, with only what the dashboard reads. `count` is the count before the pitch. */
export type DashRow = {
  source: Src; game: string; date: string; n: number;
  key: string; pitch: string; kind: string;
  count: string; balls: number; strikes: number;
  res: Res; out: string | null; contact: Contact | null;
  paEnd: "k" | "walk" | "hbp" | "bip" | null;          // the at-bat ended on this pitch, and how
  side: "L" | "R" | null;                              // the side the hitter hit from
  bases: [boolean, boolean, boolean] | null; outs: number | null;   // before the pitch (PitchIQ only)
  called: Cell | null; calledFrom: "aim" | "quad" | null;
  landed: Cell | null;                                 // landing tap (PitchIQ only)
  zone: boolean | null;                                // in the zone: landing tap or plate location; null = not located
  velo: number | null;
  start: number | null;                                // when his first record in that game was logged (ms; PitchIQ only)
  planned: string | null;                              // the game plan's first-pitch time, "HH:MM" (coach's read only)
};
export type Window = { kind: "outing" | "last5" | "season"; seasonStart?: string | null };
export const WINDOWS: Window["kind"][] = ["outing", "last5", "season"];

const r2 = (x: number) => Math.round(x * 100) / 100;

// ---------------------------------------------------------------- quality strike, in words (Drew's ruling 3, Dec 17)
// The words the screen uses, written from outcome() in report_outcomes.ts (the one definition; it does not change here).
// A quality strike is a strike that isn't a negative outcome: a called strike, a swinging strike, a foul, or a ball in
// play that was weak contact (a weak-contact hit counts), or an out or an error without hard contact. Not quality: a
// ball in play that was hard contact (even when caught), or a hit that wasn't weak contact. dash_a2a.test.ts runs
// outcome() on every case named here, so the words can't drift from the code.
export const QUALITY_WORDS = {
  short: "a strike that wasn’t a hit or hard contact; a weak-contact hit still counts",
  quality: "a called or swinging strike, a foul, or a ball in play that was weak contact (a weak-contact hit counts) or an out without hard contact (an error counts as an out)",
  other: "a ball in play that was hard contact (even when caught) or a hit that wasn’t weak contact",
  ball: "includes hit batters",
};
const r1 = (x: number) => Math.round(x * 10) / 10;

// ---------------------------------------------------------------- the grid
export function aimCell(aim: unknown, side: "L" | "R" | null): Cell | null {
  if (!aim || typeof aim !== "object") return null;
  const a = aim as { intent?: unknown; spot?: unknown };
  const inC = side === "L" ? 3 : 1, awC = side === "L" ? 1 : 3, offAway = side === "L" ? 0 : 4;
  const code = a.intent === "strike" ? String(a.spot ?? "") : String(a.intent ?? "");
  switch (code) {
    case "up": return [1, 2];
    case "down": return [3, 2];
    case "in": return [2, inC];
    case "away": return [2, awC];
    case "up_in": return [1, inC];
    case "up_away": return [1, awC];
    case "down_in": return [3, inC];
    case "down_away": return [3, awC];
    case "chase_up": return [0, 2];
    case "chase_down": return [4, 2];
    case "chase_away": return [2, offAway];
    default: return null;
  }
}
export const cellInZone = (c: Cell) => c[0] >= 1 && c[0] <= 3 && c[1] >= 1 && c[1] <= 3;
export const ZONE_BOX = { halfWidthFt: 0.83, lowFt: 1.5, highFt: 3.5 };
export function plateInZone(x: unknown, z: unknown): boolean | null {
  if (x === null || x === undefined || z === null || z === undefined) return null;
  const px = Number(x), pz = Number(z);
  if (!Number.isFinite(px) || !Number.isFinite(pz)) return null;
  return Math.abs(px) <= ZONE_BOX.halfWidthFt && pz >= ZONE_BOX.lowFt && pz <= ZONE_BOX.highFt;
}

// ---------------------------------------------------------------- the rows
const PA_END: Record<string, DashRow["paEnd"]> = { k: "k", walk: "walk", hbp: "hbp", out: "bip", hit: "bip", hard: "bip" };
/** PitchIQ pitches: one pitcher's events (pitches and plays) and the games they belong to (deleted and duplicate games
 * already left out by the read). Rows with no count are left out, as stats.ts leaves them out. */
export function fromEvents(evs: Ev[], games: { id: string; date: string; time?: string | null }[], pitches: PitchInfo[] = [], hand?: string | null): DashRow[] {
  const dateOf = new Map(games.map((g) => [g.id, g.date]));
  const plannedOf = new Map(games.map((g) => [g.id, typeof g.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(g.time) ? g.time : null]));
  const startOf = firstLogged(evs, dateOf);
  const res = pitchResolver(pitches), out: DashRow[] = [];
  for (const e of pitchesOf(evs)) {
    const date = dateOf.get(String(e.gameId ?? "")), c = countOf(e);
    if (!date || !c) continue;
    const k = res(e), side = hitterSide(e, hand);
    const aim = (e as { aim?: unknown }).aim;
    const fromAim = !!aim && typeof aim === "object";
    const called = fromAim ? aimCell(aim, side) : calledCell(e.quad, e.kind, side);
    const landed = landedCell(e.locCell);
    const b = e.sit?.bases, o = e.sit?.outs;
    const radar = Number(e.radar ?? e.v08?.radar);
    out.push({ source: "pitchiq", game: String(e.gameId), date, n: Number(e.n) || 0, key: k.key, pitch: k.name, kind: k.kind,
      count: `${c.balls}-${c.strikes}`, balls: c.balls, strikes: c.strikes, res: e.res as Res, out: e.res === "play" && e.out ? String(e.out) : null,
      contact: e.res === "play" && (e.contact === "weak" || e.contact === "solid" || e.contact === "hard") ? e.contact : null,
      paEnd: e.paEnd ? PA_END[String(e.paEnd)] ?? null : null, side,
      bases: Array.isArray(b) && b.length === 3 ? [!!b[0], !!b[1], !!b[2]] : null, outs: typeof o === "number" && o >= 0 && o <= 2 ? o : null,
      called, calledFrom: called ? (fromAim ? "aim" : "quad") : null, landed, zone: landed ? cellInZone(landed) : null,
      velo: radar > 40 ? radar : null, start: startOf.get(String(e.gameId)) ?? null, planned: plannedOf.get(String(e.gameId)) ?? null });
  }
  return out;
}

/** When a record was made, read from its id: the game app's ids are "<3 letters>_" + the time in milliseconds in base 36
 * (8 characters) + random characters (app/db.js uid). Null when the id isn't one of those. */
export function loggedAt(id: unknown): number | null {
  const m = /^[a-z]{3}_([0-9a-z]{8})[0-9a-z]{4,}$/.exec(String(id ?? ""));
  return m ? parseInt(m[1], 36) : null;
}
/** Each game's first logged pitch time: the earliest loggedAt of its events, kept only when it falls between the day
 * before the game's date and two days after it (a time zone either way, or an id that only looks like a time). */
function firstLogged(evs: Ev[], dateOf: Map<string, string>): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of evs) {
    const g = String(e.gameId ?? ""), d = dateOf.get(g), t = loggedAt(e.id);
    if (!d || t === null) continue;
    const day = Date.parse(d + "T00:00:00Z");
    if (!(t >= day - 86400000 && t < day + 3 * 86400000)) continue;
    if (!out.has(g) || t < (out.get(g) as number)) out.set(g, t);
  }
  return out;
}

export type UpPitch = { upload_id: string; idx: number; session_type: string; session_date: string; pitch_type: string; pitch_name?: string; kind: string;
  balls: number | null; strikes: number | null; res: string | null; contact: string | null; batter_side: string | null; excluded: boolean;
  plate_x_ft?: number | null; plate_z_ft?: number | null; velo_mph?: number | null };
const RESULTS = new Set(["ball", "cstrike", "whiff", "foul", "play", "hbp"]);
/** TrackMan game files (a bullpen has no real results), excluded pitches out. One outing per game date. The file has no
 * at-bat column, so how an at-bat ended is read from the count and the result (a strikeout, ball four, a hit batter,
 * a ball in play); it has no play result (hits stay unknown) and no runners or outs. */
export function fromUploads(rows: UpPitch[]): DashRow[] {
  const use = rows.filter((r) => r.session_type === "game" && !r.excluded && r.balls !== null && r.strikes !== null && RESULTS.has(String(r.res)))
    .sort((a, b) => a.session_date.localeCompare(b.session_date) || a.upload_id.localeCompare(b.upload_id) || a.idx - b.idx);
  const seq = new Map<string, number>(), out: DashRow[] = [];
  for (const r of use) {
    const game = `tm:${r.session_date}`, n = (seq.get(game) || 0) + 1; seq.set(game, n);
    const b = r.balls as number, s = r.strikes as number, res = r.res as Res;
    const paEnd: DashRow["paEnd"] = res === "play" ? "bip" : res === "hbp" ? "hbp" : res === "ball" && b === 3 ? "walk"
      : (res === "whiff" || res === "cstrike") && s === 2 ? "k" : null;
    const zone = plateInZone(r.plate_x_ft, r.plate_z_ft), v = r.velo_mph === null || r.velo_mph === undefined ? null : Number(r.velo_mph);
    out.push({ source: "trackman", game, date: r.session_date, n, key: `tm:${r.pitch_name || r.pitch_type}`, pitch: r.pitch_name || r.pitch_type, kind: r.kind,
      count: `${b}-${s}`, balls: b, strikes: s, res, out: null,
      contact: res === "play" && (r.contact === "weak" || r.contact === "solid" || r.contact === "hard") ? r.contact : null,
      paEnd, side: r.batter_side === "L" || r.batter_side === "R" ? r.batter_side : null, bases: null, outs: null,
      called: null, calledFrom: null, landed: null, zone, velo: v !== null && Number.isFinite(v) && v > 40 ? v : null, start: null, planned: null });
  }
  return out;
}
/** Both sources: a game charted in PitchIQ and also uploaded from TrackMan counts once (PitchIQ's, which has the calls). */
/** A TrackMan pitch whose name is one of his PitchIQ pitches takes that pitch's key, so the scorecard and the put-away
 * report show one row per pitch, not one per source (review fix, Dec 17). */
export function combine(piq: DashRow[], tm: DashRow[]): DashRow[] {
  const charted = new Set(piq.map((r) => r.date)), keyOf = new Map<string, string>();
  for (const r of piq) if (!keyOf.has(r.pitch)) keyOf.set(r.pitch, r.key);
  return order(piq.concat(tm.filter((r) => !charted.has(r.date)).map((r) => (keyOf.has(r.pitch) ? { ...r, key: keyOf.get(r.pitch) as string } : r))));
}
export function pickSource(piq: DashRow[], tm: DashRow[], src: "all" | Src): DashRow[] {
  return src === "pitchiq" ? order(piq) : src === "trackman" ? order(tm) : combine(piq, tm);
}

// ---------------------------------------------------------------- the window
// Outing order (Drew's ruling 4, Dec 17): by date, then the game's own time, then game number. Two or more games on one
// date are numbered Game 1, Game 2 in that order. The game's own time is when his first pitch in it was logged, by the
// iPad's clock (the same on
// the coach's read and the player's: it comes from the pitch ids). If any game that day has no logged time, the game
// plan's first-pitch time decides, when every game that day has one (the coach's read only); else the game id, and
// `orderedBy` says so, so the screen can say the order is only the order the games were entered (decided by the loop).
export type OutingKey = { key: string; game: string; date: string; source: Src; gameNo: number; ofDay: number; orderedBy: "logged" | "planned" | "entered" | null };
const okey = (r: DashRow) => `${r.date}|${r.game}`;
/** His outings, oldest first. */
export function outingsOf(rows: DashRow[]): OutingKey[] {
  const m = new Map<string, OutingKey & { start: number | null; planned: string | null }>();
  for (const r of rows) {
    const x = m.get(okey(r));
    if (!x) m.set(okey(r), { key: okey(r), game: r.game, date: r.date, source: r.source, gameNo: 1, ofDay: 1, orderedBy: null, start: r.start, planned: r.planned });
    else { if (x.start === null) x.start = r.start; if (x.planned === null) x.planned = r.planned; }
  }
  const byDay = new Map<string, (OutingKey & { start: number | null; planned: string | null })[]>();
  for (const o of m.values()) { const xs = byDay.get(o.date) || []; xs.push(o); byDay.set(o.date, xs); }
  const out: OutingKey[] = [];
  for (const d of [...byDay.keys()].sort()) {
    const xs = byDay.get(d)!;
    const by: OutingKey["orderedBy"] = xs.length < 2 ? null : xs.every((x) => x.start !== null) ? "logged" : xs.every((x) => x.planned !== null) ? "planned" : "entered";
    xs.sort((a, b) => (by === "logged" ? (a.start as number) - (b.start as number) : 0) || (by === "planned" ? (a.planned as string).localeCompare(b.planned as string) : 0) || a.game.localeCompare(b.game));
    xs.forEach((x, i) => { const { start: _s, planned: _p, ...k } = x; out.push({ ...k, gameNo: i + 1, ofDay: xs.length, orderedBy: by }); });
  }
  return out;
}
/** Rows in outing order, then pitch order. */
const order = (rows: DashRow[]) => {
  const idx = new Map(outingsOf(rows).map((o, i) => [o.key, i]));
  return rows.slice().sort((a, b) => (idx.get(okey(a)) as number) - (idx.get(okey(b)) as number) || a.n - b.n);
};
/** This outing = his latest outing; last 5 = his latest five; season = from the season's first day (all when unknown). */
export function inWindow(rows: DashRow[], w: Window): DashRow[] {
  const sorted = order(rows);
  if (w.kind === "season") return sorted.filter((r) => !w.seasonStart || r.date >= w.seasonStart);
  const os = outingsOf(sorted), keep = new Set((w.kind === "outing" ? os.slice(-1) : os.slice(-5)).map((o) => o.key));
  return sorted.filter((r) => keep.has(okey(r)));
}

// ---------------------------------------------------------------- at-bats
/** His at-bats in pitch order: a new one starts at a 0-0 pitch, in a new game, or after a pitch that ended one. */
export function atBatsOf(rows: DashRow[]): DashRow[][] {
  const out: DashRow[][] = [];
  let cur: DashRow[] | null = null, prev: DashRow | null = null;
  for (const r of rows) {
    if (!cur || !prev || prev.game !== r.game || prev.paEnd || (r.balls === 0 && r.strikes === 0)) { cur = []; out.push(cur); }
    cur.push(r); prev = r;
  }
  return out;
}

const isStrike = (r: DashRow) => (outcome(r) as NonNullable<ReturnType<typeof outcome>>).strike;
/** A ball in play whose quality can't be told: no play result (TrackMan files have none) and no contact that decides it
 * (weak or hard). Counted in neither quality nor other strikes, and left out of every quality strike % (review fix). */
export const undecided = (r: DashRow) => r.res === "play" && r.out === null && r.contact !== "weak" && r.contact !== "hard";
const isQuality = (r: DashRow) => { if (undecided(r)) return false; const o = outcome(r)!; return o.strike && !o.negative; };
/** quality strike % over the pitches whose quality is known */
const qRate = (xs: DashRow[]) => rate(xs.filter(isQuality).length, xs.filter((r) => !undecided(r)).length);
const isSwing = (r: DashRow) => r.res === "whiff" || r.res === "foul" || r.res === "play";

// ---------------------------------------------------------------- K, BB, batters faced, hits, strikes
export type Summary = { pitches: number; outings: number; bf: number; k: number; bb: number; hbp: number; hits: number; bip: number; bipWithResult: number;
  kPct: Rate; bbPct: Rate; kbb: { k: number; bb: number; ratio: number | null; noWalks: boolean };
  strikes: number; balls: number; strikePct: Rate; strikesPerBall: number | null };
/** K% and BB% are of batters faced (10 needed); K/BB shows from 10 batters (no walks: "no walks", not a ratio); strike %
 * of pitches; strikes per ball from 10 pitches. Hits are counted only where the play result was logged. */
export function summary(all: DashRow[], w: Window): Summary {
  const rows = inWindow(all, w);
  let bf = 0, k = 0, bb = 0, hbp = 0, hits = 0, bip = 0, bipRes = 0, strikes = 0;
  for (const r of rows) {
    if (r.paEnd) bf++;
    if (r.paEnd === "k") k++;
    if (r.paEnd === "walk") bb++;
    if (r.paEnd === "hbp") hbp++;
    if (r.res === "play") { bip++; if (r.out) { bipRes++; if (HITS.has(r.out)) hits++; } }
    if (isStrike(r)) strikes++;
  }
  const balls = rows.length - strikes;
  return { pitches: rows.length, outings: outingsOf(rows).length, bf, k, bb, hbp, hits, bip, bipWithResult: bipRes,
    kPct: rate(k, bf), bbPct: rate(bb, bf), kbb: { k, bb, ratio: bf >= MIN_SAMPLE && bb > 0 ? r2(k / bb) : null, noWalks: bf >= MIN_SAMPLE && bb === 0 },
    strikes, balls, strikePct: rate(strikes, rows.length), strikesPerBall: rows.length >= MIN_SAMPLE && balls > 0 ? r2(strikes / balls) : null };
}

// ---------------------------------------------------------------- quality strike %
export type Quality = { n: number; quality: number; otherStrikes: number; balls: number; unknown: number; rate: Rate; rules: { contact: number; fallback: number; unknown: number } };
/** Where his pitches went: quality strikes, other strikes (a hit or hard contact), balls, and balls in play that can't be
 * told (unknown: no result and no weak or hard contact). rate = quality / (pitches - unknown). rules: balls in play
 * judged by logged contact, by the fallback (out = quality, hit = not), and neither (unknown). */
export function quality(all: DashRow[], w: Window): Quality { return qualityOf(inWindow(all, w)); }
function qualityOf(rows: DashRow[]): Quality {
  let q = 0, other = 0, balls = 0, unknown = 0, contact = 0, fallback = 0;
  for (const r of rows) {
    if (undecided(r)) { unknown++; continue; }
    const o = outcome(r)!;
    if (!o.strike) balls++; else if (o.negative) other++; else q++;
    if (r.res === "play") { if (r.contact) contact++; else fallback++; }
  }
  return { n: rows.length, quality: q, otherStrikes: other, balls, unknown, rate: rate(q, rows.length - unknown), rules: { contact, fallback, unknown } };
}

// ---------------------------------------------------------------- zone %
export type Zone = { total: number; located: number; inZone: number; rate: Rate; coveragePct: number | null };
/** In the zone, of the pitches with a location (10 needed); coverage = located of all pitches, shown from 10 pitches
 * (under 10 the counts carry it; review fix, Dec 17). */
export function zone(all: DashRow[], w: Window): Zone {
  const rows = inWindow(all, w), loc = rows.filter((r) => r.zone !== null), inZ = loc.filter((r) => r.zone).length;
  return { total: rows.length, located: loc.length, inZone: inZ, rate: rate(inZ, loc.length), coveragePct: rows.length >= MIN_SAMPLE ? r1((loc.length / rows.length) * 100) : null };
}

// ---------------------------------------------------------------- where he loses at-bats: quality strike % by count
export const BAND_POINTS = 5;   // within 5 points of his own quality strike % is "near it" (decided by the loop, flagged)
export type CountCell = { count: string; n: number; quality: Rate; strike: Rate; lost: number; band: "above" | "near" | "below" | null };
export type ByCount = { overall: Rate; cells: CountCell[]; lowest: string | null };
export function byCount(all: DashRow[], w: Window): ByCount {
  const rows = inWindow(all, w), overall = qualityOf(rows).rate;
  const cells = COUNTS.map((c): CountCell => {
    const here = rows.filter((r) => r.count === c), qr = qRate(here);
    // compared in tenths of a point, so 33.3 against 28.3 is exactly 5 (a float subtraction gives 4.999...; review fix)
    const d = qr.pct === null || overall.pct === null ? null : Math.round(qr.pct * 10) - Math.round(overall.pct * 10);
    const band = d === null ? null : d >= BAND_POINTS * 10 ? "above" : -d >= BAND_POINTS * 10 ? "below" : "near";
    return { count: c, n: here.length, quality: qr, strike: rate(here.filter(isStrike).length, here.length), lost: here.filter((r) => !undecided(r) && outcome(r)!.negative).length, band };
  });
  const shown = cells.filter((c) => c.quality.pct !== null);
  const low = shown.length ? shown.reduce((a, b) => ((b.quality.pct as number) < (a.quality.pct as number) ? b : a)) : null;
  return { overall, cells, lowest: low ? low.count : null };
}

// ---------------------------------------------------------------- put-away
export type PutAway = { k: number; byPitch: { key: string; pitch: string; kind: string; k: number; share: Rate }[];
  bySide: { L: number; R: number; unknown: number }; where: { zone: number; outside: number; unknown: number };
  twoStrikeAtBats: number; kRate: Rate };
/** What ended his strikeouts (pitch, hitter side, in or out of the zone), and how often an at-bat that reached two
 * strikes ended in one. */
export function putAway(all: DashRow[], w: Window): PutAway {
  const rows = inWindow(all, w), ks = rows.filter((r) => r.paEnd === "k");
  const m = new Map<string, { key: string; pitch: string; kind: string; k: number }>();
  for (const r of ks) { const x = m.get(r.key) || { key: r.key, pitch: r.pitch, kind: r.kind, k: 0 }; x.k++; m.set(r.key, x); }
  const two = atBatsOf(rows).filter((ab) => ab.some((r) => r.strikes === 2));
  return { k: ks.length,
    byPitch: [...m.values()].sort((a, b) => b.k - a.k || a.pitch.localeCompare(b.pitch)).map((x) => ({ ...x, share: rate(x.k, ks.length) })),
    bySide: { L: ks.filter((r) => r.side === "L").length, R: ks.filter((r) => r.side === "R").length, unknown: ks.filter((r) => r.side === null).length },
    where: { zone: ks.filter((r) => r.zone === true).length, outside: ks.filter((r) => r.zone === false).length, unknown: ks.filter((r) => r.zone === null).length },
    twoStrikeAtBats: two.length, kRate: rate(two.filter((ab) => ab[ab.length - 1].paEnd === "k").length, two.length) };
}

// ---------------------------------------------------------------- ahead and behind
export type Flow = { firstStrike: Rate; aheadAfterTwo: Rate; threeBall: { reached: number; walked: number; rate: Rate } };
/** First-pitch strike (of at-bats with a 0-0 pitch); ahead after two pitches (of at-bats that got a third pitch, the
 * third thrown at 0-2); after 3-0 or 3-1 (of at-bats that reached either, how many ended in a walk). */
export function flow(all: DashRow[], w: Window): Flow {
  const abs = atBatsOf(inWindow(all, w));
  const firsts = abs.map((ab) => ab[0]).filter((r) => r.balls === 0 && r.strikes === 0);
  const third = abs.filter((ab) => ab.length >= 3 && ab[0].balls === 0 && ab[0].strikes === 0);
  const reached = abs.filter((ab) => ab.some((r) => r.count === "3-0" || r.count === "3-1"));
  const walked = reached.filter((ab) => ab[ab.length - 1].paEnd === "walk").length;
  return { firstStrike: rate(firsts.filter(isStrike).length, firsts.length), aheadAfterTwo: rate(third.filter((ab) => ab[2].count === "0-2").length, third.length),
    threeBall: { reached: reached.length, walked, rate: rate(walked, reached.length) } };
}

// ---------------------------------------------------------------- under pressure
export type Split = { n: number; quality: Rate; strike: Rate };
export type Pressure = { known: number; total: number; normal: Split; runnersOn: Split; risp: Split; twoOuts: Split };
/** Quality strike % and strike % with runners on, in scoring position, and with two outs, beside his own normal (every
 * pitch with a known situation). Situation = before the pitch; TrackMan files have none. */
export function pressure(all: DashRow[], w: Window): Pressure {
  const rows = inWindow(all, w), known = rows.filter((r) => r.bases !== null && r.outs !== null);
  const split = (xs: DashRow[]): Split => ({ n: xs.length, quality: qRate(xs), strike: rate(xs.filter(isStrike).length, xs.length) });
  return { known: known.length, total: rows.length, normal: split(known),
    runnersOn: split(known.filter((r) => r.bases!.some(Boolean))), risp: split(known.filter((r) => r.bases![1] || r.bases![2])),
    twoOuts: split(known.filter((r) => r.outs === 2)) };
}

// ---------------------------------------------------------------- pitch scorecard
export const SHRINK_PITCHES = 20;   // the level average counts as 20 pitches (or swings) of his (decided by the loop, flagged)
export type LevelRates = Record<string, { strike?: number; whiff?: number }>;   // by pitch kind, as shares (0-1)
export type ScoreRow = { key: string; pitch: string; kind: string; n: number; usage: Rate; strike: Rate; whiff: Rate; swings: number; quality: Rate; k: number;
  velo: { n: number; avg: number } | null; level: { strike: number | null; whiff: number | null }; shrunk: { strike: number | null; whiff: number | null } };
/** Each pitch: usage, strike %, whiff % per swing, quality strike %, strikeouts, velocity when logged; beside the level's
 * average for its kind when there is one, and his rate pulled toward that average: (his count + 20 x average) / (his
 * sample + 20), shown only from 10 of the sample like every rate. No level table: level and pulled rate stay null. */
export function scorecard(all: DashRow[], w: Window, level: LevelRates | null = null): ScoreRow[] {
  const rows = inWindow(all, w), m = new Map<string, DashRow[]>();
  for (const r of rows) { const xs = m.get(r.key) || []; xs.push(r); m.set(r.key, xs); }
  const pull = (k: number, n: number, avg: number | null | undefined) =>
    avg === null || avg === undefined || n < MIN_SAMPLE ? null : r1(((k + SHRINK_PITCHES * avg) / (n + SHRINK_PITCHES)) * 100);
  return [...m.values()].map((xs) => {
    const f = xs[0], strikes = xs.filter(isStrike).length, swings = xs.filter(isSwing), whiffs = swings.filter((r) => r.res === "whiff").length;
    const vs = xs.map((r) => r.velo).filter((v): v is number => v !== null), lv = level?.[f.kind];
    return { key: f.key, pitch: f.pitch, kind: f.kind, n: xs.length, usage: rate(xs.length, rows.length), strike: rate(strikes, xs.length),
      whiff: rate(whiffs, swings.length), swings: swings.length, quality: qRate(xs), k: xs.filter((r) => r.paEnd === "k").length,
      velo: vs.length ? { n: vs.length, avg: r1(vs.reduce((a, b) => a + b, 0) / vs.length) } : null,
      level: { strike: lv?.strike ?? null, whiff: lv?.whiff ?? null },
      shrunk: { strike: pull(strikes, xs.length, lv?.strike), whiff: pull(whiffs, swings.length, lv?.whiff) } };
  }).sort((a, b) => b.n - a.n || a.pitch.localeCompare(b.pitch));
}

// ---------------------------------------------------------------- command
export type Command = { total: number; called: number; both: number; coveragePct: number | null; onSpot: Rate; within1: Rate; avgMiss: number | null;
  missDir: { up: number; down: number; in: number; away: number }; byPitch: { key: string; pitch: string; kind: string; n: number; onSpot: Rate; within1: Rate }[] };
/** Called spot vs where it landed, on pitches with both (10 needed). Coverage = pitches with both, of all pitches.
 * Miss direction counts each missed pitch once per way it missed (high and in counts as up and as in). */
export function command(all: DashRow[], w: Window): Command {
  const rows = inWindow(all, w), both = rows.filter((r) => r.called && r.landed);
  const dist = (r: DashRow) => Math.max(Math.abs(r.landed![0] - r.called![0]), Math.abs(r.landed![1] - r.called![1]));
  const dir = { up: 0, down: 0, in: 0, away: 0 };
  for (const r of both) {
    const dr = r.landed![0] - r.called![0], dc = r.landed![1] - r.called![1];
    if (dr < 0) dir.up++; if (dr > 0) dir.down++;
    const inward = r.side === "L" ? dc > 0 : dc < 0;   // inside is the catcher's left for a right-handed (or unknown) hitter
    if (dc !== 0) { if (inward) dir.in++; else dir.away++; }
  }
  const m = new Map<string, DashRow[]>();
  for (const r of both) { const xs = m.get(r.key) || []; xs.push(r); m.set(r.key, xs); }
  return { total: rows.length, called: rows.filter((r) => r.called).length, both: both.length,
    coveragePct: rows.length >= MIN_SAMPLE ? r1((both.length / rows.length) * 100) : null,
    onSpot: rate(both.filter((r) => dist(r) === 0).length, both.length), within1: rate(both.filter((r) => dist(r) <= 1).length, both.length),
    avgMiss: both.length >= MIN_SAMPLE ? r2(both.reduce((a, r) => a + dist(r), 0) / both.length) : null, missDir: dir,
    byPitch: [...m.values()].map((xs) => ({ key: xs[0].key, pitch: xs[0].pitch, kind: xs[0].kind, n: xs.length,
      onSpot: rate(xs.filter((r) => dist(r) === 0).length, xs.length), within1: rate(xs.filter((r) => dist(r) <= 1).length, xs.length) }))
      .sort((a, b) => b.n - a.n || a.pitch.localeCompare(b.pitch)) };
}

// ---------------------------------------------------------------- by outing
export type TrendRow = { key: string; date: string; source: Src; n: number; quality: Rate; strike: Rate; gameNo: number; ofDay: number; orderedBy: OutingKey["orderedBy"] };
/** By outing, in the window. Game numbers come from all his outings, so "this outing" on a doubleheader day still says
 * Game 2 of 2. */
export function trend(all: DashRow[], w: Window): TrendRow[] {
  const rows = inWindow(all, w), keep = new Set(rows.map(okey));
  return outingsOf(all).filter((o) => keep.has(o.key)).map((o) => {
    const xs = rows.filter((r) => okey(r) === o.key);
    return { key: o.key, date: o.date, source: o.source, n: xs.length, quality: qRate(xs), strike: rate(xs.filter(isStrike).length, xs.length), gameNo: o.gameNo, ofDay: o.ofDay, orderedBy: o.orderedBy };
  });
}

// ---------------------------------------------------------------- everything, for one window
export type Now = { window: Window; summary: Summary; quality: Quality; zone: Zone; byCount: ByCount; putAway: PutAway; flow: Flow; pressure: Pressure;
  scorecard: ScoreRow[]; command: Command; trend: TrendRow[] };
export function now(rows: DashRow[], w: Window, level: LevelRates | null = null): Now {
  return { window: w, summary: summary(rows, w), quality: quality(rows, w), zone: zone(rows, w), byCount: byCount(rows, w), putAway: putAway(rows, w),
    flow: flow(rows, w), pressure: pressure(rows, w), scorecard: scorecard(rows, w, level), command: command(rows, w), trend: trend(rows, w) };
}

// ---------------------------------------------------------------- the movement map's window (A2a, decided by the loop)
// The map's dots are upload pitches (bullpens too, as in A1), so its time axis is his upload days, not his game outings:
// this outing = his latest upload day; last 5 = his latest five upload days; season = upload days from the season's first
// day (all when unknown). The screen says which days it is showing.
export type MoveDot = { type: string; kind: string; ivb: number; hb: number; developing: boolean; date: string; session: string };
export type MoveWindow = { dots: MoveDot[]; days: string[]; sessions: Record<string, number>; allDays: number };
export function moveWindow(dots: MoveDot[], w: Window): MoveWindow {
  const all = [...new Set(dots.map((d) => d.date))].sort();
  const days = w.kind === "season" ? all.filter((d) => !w.seasonStart || d >= w.seasonStart) : all.slice(w.kind === "outing" ? -1 : -5);
  const keep = new Set(days), shown = dots.filter((d) => keep.has(d.date)), sessions: Record<string, number> = {};
  for (const d of shown) sessions[d.session] = (sessions[d.session] || 0) + 1;
  return { dots: shown, days, sessions, allDays: all.length };
}
