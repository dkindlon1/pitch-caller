# A2 History: definitions for the independent recompute

What every History number means, written so a second program can compute it from the raw rows in `out/a2_raw.json`
without reading `web/lib/dash_history.ts`. The game rows reuse A1's definitions (`v14/analytics/a1/DEFINITIONS.md`,
source "all"), which `v14/analytics/a1/recompute.py` already implements independently.

## Input (`out/a2_raw.json`)

`{ pitchers: [ { id, hand, pitches, games, events, uploads, marks } ] }`
- `pitches`: his arsenal, in order: `{ id, name, kind, type }`.
- `games`, `events`: as in A1.
- `uploads`: every upload pitch row: `upload_id, idx, session_type ("game" | "live_bp" | "bullpen"), session_date
  (YYYY-MM-DD), pitch_type, kind, excluded, velo_mph, ivb_in, hb_in, spin_rpm, rel_height_ft, rel_side_ft`, plus
  the A1 result fields (`balls, strikes, res, contact, batter_side, plate_x_ft, plate_z_ft`).
- `marks`: `{ id (integer), pitch_id, starts_on (YYYY-MM-DD), note, source, marked_as, created_at }`.

## Rounding

"one decimal" = JavaScript `Math.round(x * 10) / 10` (a half goes up, toward +infinity, e.g. -4.25 -> -4.2);
"two decimals" likewise with 100; "whole" = `Math.round(x)`; "three decimals" with 1000.
Measures: velo, ivb, hb: one decimal; spin: whole; relH, relS: two decimals.

## Game rows

His game rows = A1 rows for source "all" (A1 DEFINITIONS "Rows" and "Sources"; a TrackMan game pitch marked
developing still counts in results, as it does everywhere else on the dashboard: only the shape leaves it out; decided
by the loop and flagged for Drew), where a TrackMan upload row's name
(`pitch_name`) is the `name` of the arsenal pitch whose `type` equals the row's `pitch_type` (none: no name, so the A1
rule falls back to `pitch_type`).

## Matching a pitch

- An upload row belongs to arsenal pitch P when P is the first pitch (in arsenal order) with `type` equal to the row's
  `pitch_type` (a non-empty type); if none, the first with `name` equal to the row's `pitch_type`; else to none
  ("unmatched").
- A game row belongs to P when its key equals P's id, or its name equals P's name.

## Output, per pitcher

`{ pitches: [...one per arsenal pitch, in arsenal order...], uploadDays, marks, unmatched }`
- `uploadDays`: the number of distinct `session_date` among non-excluded upload rows (all pitches, matched or not).
- `marks`: the number of marks (not dismissed rows; see "Not a change") whose `pitch_id` is one of his arsenal ids.
- `unmatched`: for non-excluded upload rows with no pitch: `[{ type, n }]` per `pitch_type`, sorted by n descending,
  then type (plain string order: by character code, not by locale).

Per pitch P: `{ id, name, kind, points, versions, marks, suggestions, dismissed, compare, uploads, developing }`.

### Shape

A **shape** of a set of upload rows S: `{ n: |S|, velo, ivb, hb, spin, relH, relS }`, where each measure is
`{ n, avg }` over the rows whose field is a number (velo_mph, ivb_in, hb_in, spin_rpm, rel_height_ft, rel_side_ft);
`null` when no row has it. avg is computed exactly, so a mean exactly on a half always rounds up: each value is taken
in hundredths (`Math.round(v * 100)`), summed as whole numbers (T over n values), and with u = 10 (velo, ivb, hb),
1 (spin) or 100 (relH, relS): avg = floor((2 T u + 100 n) / (200 n)) / u.

- P's rows = non-excluded upload rows that belong to P and are not marked `developing` (a grip being tried: the
  upload summary leaves them out too). `developing` (in the output) = the number of non-excluded rows that belong to
  P and are marked developing. Upload days (`uploadDays`) and `unmatched` still count developing rows.
- `points`: one per distinct `session_date` of P's rows, sorted by date: `{ date, sessions, ...shape of that day's
  rows }`, where `sessions` = the distinct session types that day, sorted (string order).
- `uploads` = the number of points.

### Versions

- **Not a change (A3a, Drew's ruling 9):** a mark row with `status` = `"dismissed"` is not a mark. P's marks below
  are P's rows whose status is not `"dismissed"` (a row with no status is a mark). P's `dismissed` (in the output) =
  P's dismissed rows sorted by `starts_on`, then `id`. A suggestion (below, computed from P's marks only) whose `date`
  is the `starts_on` of one of P's dismissed rows is left out of `suggestions`. The pitcher-level `marks` count leaves
  dismissed rows out.
- `starts` = the distinct `starts_on` of P's marks, sorted.
- `marks` (in the output) = P's marks sorted by `starts_on`, then `id`.
- Versions: version 1 `from` null, `to` = starts[0] (or null); version k+1 `from` = starts[k], `to` = starts[k+1]
  (or null). A date d is in a version when (from is null or d >= from) and (to is null or d < to).
- Each version: `{ no, from, to, mark, shape, results }`. `mark` = null for version 1, else the first of P's marks (in
  the order above) whose `starts_on` = from. `shape` = shape of P's rows whose `session_date` is in the version.
- `results` = `{ all, R, L }`: over P's game rows whose date is in the version (all of them; side "R"; side "L"):

### Results of a set of game rows G

`{ pitches: |G|, swings, strike, whiff, quality }`:
- swing = result whiff, foul or play. `swings` = number of swings.
- strike: k = rows that are strikes (A1), n = |G|.
- whiff: k = swings with result whiff, n = swings.
- quality: n = rows that are not "unknown" (A1: in play, no play result, contact not weak or hard); k = those that are
  quality strikes (A1).
- Each is a **range rate** `{ k, n, pct, lo, hi }`: when n < 10, pct, lo, hi are null. Otherwise with z =
  1.2815515655446004, p = k/n: pct = `Math.round(k / n * 1000) / 10` (the same as the dashboard's other rates, lib/stats.ts); d = 1 + z^2/n; c = (p + z^2/(2n)) / d;
  h = z * sqrt(p(1-p)/n + z^2/(4n^2)) / d; lo = one decimal of 100 * max(0, c - h); hi = one decimal of
  100 * min(1, c + h).

### Comparison (`compare`)

null when there is only one version. Otherwise A = the second-to-last version, B = the last:
`{ before: A.no, after: B.no, shape, shapeMeasured, sides: { R, L }, mainSide }`.
- `shape`: per measure m (velo, ivb, hb, spin, relH, relS): when both A.shape[m] and B.shape[m] exist,
  `{ before: A avg, after: B avg, change: (B avg - A avg) rounded as m }`; else null. `shapeMeasured` = any not null.
- For side s in R, L: a = P's game rows with side s dated in A; b = the same in B.
  - `before` = |a|, `after` = |b|.
  - `mix`: null if a or b is empty; else the total variation distance between the count-group shares of a and of b:
    half the sum over the six groups (0-0; "three": 3 balls; "two": 2 strikes; "ahead": more strikes than balls;
    "behind": more balls than strikes; "even"; checked in that order, first match wins) of |share in a - share in b|,
    rounded half up to three decimals, computed exactly in whole numbers (a value can sit exactly on a half, e.g.
    0.1875, where adding fractions in a different order would round differently): with na = |a|, nb = |b|, ca/cb the
    group counts, S = sum |ca * nb - cb * na|, D = 2 na nb: mix = floor((2000 S + D) / (2 D)) / 1000.
  - `comparable` = mix is not null and mix <= 0.25. The mix is over all pitches on that side, also for whiff % (which
    is over swings): one check per side, decided by the loop and flagged for Drew.
  - For each of strike, whiff, quality: before = A.results[s] rate, after = B.results[s] rate:
    - if either pct is null: `{ before, after, diff: null, label: "not enough yet", overlap: null }`;
    - else if not comparable: `{ ..., diff: null, label: "not comparable", overlap: null }`;
    - else `{ ..., diff: one decimal of (after.pct - before.pct), label: "early sign", overlap: before.lo <= after.hi
      and after.lo <= before.hi }`.
- `mainSide` (the hitter side the widget shows first; the shape change is the headline): among R and L with before + after > 0, the one with more "early sign" labels; then more before + after;
  then R. null when neither has any.

### Suggestions (the automatic check)

Over `points` (sorted by date) and `starts`:
- stretch(d) = how many starts are <= d. A day j begins a new stretch when stretch(day j) differs from day j-1's.
- Keep a pointer `start` (index), 0 at first; at each day j (in order), if j > 0 and its stretch differs from day j-1,
  start = j.
- Day j is a candidate when its n >= 5 and there is a "next" day: the first k > j with the same stretch as j and n >= 5
  (stop looking at the first k with a different stretch).
- For each measure m in ivb, hb, spin, velo (in that order): usable(day) = the day's m exists and its m.n >= 5. Skip m
  unless day j and next are usable. base = the m avg of each usable day with index in [start, j); skip unless at least
  2. b = mean(base); s = max(sample standard deviation of base (divide by count - 1), floor[m]); d1 = j's avg - b;
  d2 = next's avg - b. Fire when |d1| >= jump[m], |d1|/s >= 3, sign(d2) = sign(d1), |d2| >= jump[m], |d2|/s >= 3.
  jump: ivb 5, hb 5, spin 400, velo 3. floor: ivb 1.3, hb 1.3, spin 73, velo 0.8.
  A fired m adds `{ measure: m, before: b rounded as m, after: j's avg, change: (j's avg - before) rounded as m (so it
  reads as after minus before as shown), z: one decimal of |d1|/s }`.
- If any m fired: add `{ date: day j's date, confirmedBy: next's date, measures }` and set start = j.

## Comparing

Every leaf of the module's output for every pitcher must equal the recomputed one: numbers equal as numbers, strings,
booleans and nulls exactly, lists in the same order with the same length, objects with the same keys.
