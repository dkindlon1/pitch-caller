# PitchIQ analytics expansion: Now, History, Projected (Dec 16, 2026)

Status: **plan, nothing built, nothing run.** From a brainstorm chat with Drew on Dec 16. Code and specs were read on
`feat/v14-app`; no queries were run on real data. Items marked **(default)** are Claude's suggestion where Drew didn't decide.

## 1. The idea in one paragraph
The portal's stats describe what already happened. Add two more things on top: a **History** of how each pitch changes
over time (TrackMan/Rapsodo uploads or perceived shape), and a **Projected** window that says what a pitcher could gain by
improving something he controls (command, missing bats, velocity, shape, arsenal fit). Everything lives on one dashboard on the pitcher page and
the player page: **Now / History / Projected** widget groups, not separate pages or tabs (Drew, Dec 16).

## 2. Drew's direction (Dec 16)
- More pitcher analytics, plus "if you improved X" projections (e.g. command your slider more at 2-1 → more strikeouts).
- **Predictability score: dropped from the pitcher's view.** The pitcher can't control it; the engine mixes on purpose.
  Same for "throw the slider more": that is the engine's call, not the pitcher's lever.
- **Now** = real numbers: K/BB, strikeout rate, ball/strike, real strike %, positive-outcome %, and "a strike that wasn't
  put in play for a hit."
- **Projected** = what improving specific things would do, built from data and derived relationships.
- **History** = tracking over time from uploaded TrackMan/Rapsodo sheets: how the ball actually moves, and comparing results
  before and after a change (e.g. a sweeper becoming a gyro).
- **Arsenal fit:** which pitches pair well by movement profile (a running fastball with a sweeper, a riding fastball with a
  12-6 curve), and arm slot (over the top suits a curve, low three-quarters suits a slider), shown as current vs projected.
- **Settled Dec 16:** projections must not look like facts; empty widgets for new pitchers are fine; projections run as
  background jobs; phones get their own layout; the arsenal is well designed but not a filter.
- **No TrackMan?** Players must be able to enter a **perceived shape** and mix around with it.
- **One glassy dashboard, not split across pages or tabs:** widgets in different sizes around one big rectangle. The
  player's arsenal is part of it but not a big deal. TrackMan/Rapsodo uploads stay in their own part of the site; the
  dashboard only pulls from them.

## 3. What exists today (read from code, not run)
- `web/lib/stats.ts`: strike %, whiff %, K% on two-strike pitches, contact quality, usage by count, count × pitch, hitter
  side, outing log, velo trend and movement from uploads. 10-pitch minimum sample.
- `web/lib/report_outcomes.ts`: the one definition of strike / ball / positive / negative.
- Outing reports, season recap, four-layer heat maps, outcome tracking (his-normal baselines, drift notes).
- `upload_pitches` already stores velocity, up-down and side break, spin, release height and side, extension, where it crossed
  the plate, count, result, contact and batter side, plus excluded / grip / developing flags.
- The V1.4 engine already turns a strike grade into ball chance (one grade point = half the real spread between HS pitchers)
  and a confidence grade into whiff chance. It already takes a **shape tag per pitch** (coach-entered; measured numbers
  override). It does not use velocity, break or release slot in its math.

## 4. The three widget groups

### Now (all from pitches already logged)
| Stat | Source | Catch |
|---|---|---|
| K, BB, K/BB, K%, BB%, batters faced, hits | pitch result, at-bat-end flag, play result | at-bat-end flag per the docs; not yet checked on real rows |
| Strike %, ball/strike ratio | pitch result | counts chase swings as strikes |
| **Quality strike %** (a strike that isn't a hit or hard contact) | existing positive/negative definitions | contact quality only sometimes logged; fallback: out = positive, hit = negative |
| **Zone %** (did it land in the zone?) | tapped landing cell, or plate location from uploads | only on pitches with a location; show coverage ("62% of pitches") |
| Damage counts (where he loses at-bats) | count × pitch results | 10-pitch minimum |
| Put-away report (what ends two-strike at-bats, where, vs which side) | pitch results + aim | |
| Ahead/behind flow (first-pitch strike %, staying ahead, after 3-0 / 3-1) | count sequences | |
| Pressure splits (runners on, RISP, two outs) | situation snapshot per pitch | vs his own normal |
| Pitch scorecard (each pitch vs the level average) | pitch results + level tables | shrunk toward the average on small samples |
| Command (called spot vs landed spot, miss distance and direction) | aim + landed cell | needs the "where it went" tap |

### History
- **Pitch versions:** when an upload's movement numbers for a pitch jump (e.g. a sweeper becomes a gyro), start a new
  version ("Slider v2, from Dec 3"). The player can also mark a change by hand (grip change, new shape tag).
- **Shape over time:** break, spin, velocity and release charted per pitch across uploads.
- **Before and after:** whiff %, strike %, quality strike % per version, side by side.
- **Evidence labels (default):** the shape change is shown as measured. The results difference shows a range and is
  labeled **early sign** until enough swings exist, then **clear** (same wording as outcome tracking). Compare only like
  with like (same hitter side, similar count mix).
- Bullpen uploads have no real results, so results come only from game files and PitchIQ-called pitches.

### Projected
Every projection shows a **range**, its **sample**, and an **evidence label**:
**measured** (from his own pitches), **HS data** (fit on the Perfect Game archive), or **borrowed** (from pro data).

| Lever | How it's computed | Evidence |
|---|---|---|
| Command (strike grade +1 on a pitch) | engine's grade-to-ball-chance math, re-run on his real at-bats | engine math, HS-fit |
| Missing bats (confidence grade +1) | engine's grade-to-whiff math | engine math, HS-fit; it's a grade, not true stuff |
| Velocity (+mph on the fastball) | whiff vs speed from the HS archive; today's speed vs his own norm | HS data, an association not a promise |
| Shape (different movement family) | profile terms in the bundle, by shape and hitter side | **borrowed**, wide range |
| Arsenal fit (which pairs work, arm slot) | setup pair terms and profile tags | **borrowed**; shown as a fit note first, number later |
| **Biggest lever** | try each lever on each pitch, rank by change in one score (default: runs per 7 innings, with K% and BB% beside it) | whatever its parts are |

Command gains don't stay in one count. Show the gain across all counts and highlight where it concentrates (e.g. 2-1).

## 4a. Dashboard layout (Drew's one-dashboard call; sizes and rules here are defaults)
- **One glassy dashboard**, widgets in different sizes, one big rectangle as the focal point. Uploads are managed on their
  own page; the dashboard only reads from them.
- **Big hero (Drew: it holds the most important data):** measured numbers only (default: K/BB, K%, BB%, strike %, quality
  strike %, zone % with coverage, and a trend line), so the biggest widget is never an estimate.
- **Arsenal (Drew: well designed, not a filter):** a designed display, not filter chips. Default concept: a movement map
  (each pitch a colored cluster on a break chart, as in TrackMan and Rapsodo) with a slim card row under it (name, shape,
  usage, strike %, whiff %, grade, velocity when known). A pitch with only a perceived shape shows as its typical band,
  not as dots. Tapping a pitch opens a detail sheet (its versions and history); it does not filter the dashboard. A small
  window control sets this outing / last 5 / season.
- **Solid vs ghost (default):** one visual rule everywhere. Measured numbers are solid. Anything estimated or borrowed is
  ghosted (outline, lighter fill, a range bar instead of one big number) and tagged. The arsenal uses it too (measured dots
  vs a typical band).
- **Second-largest:** Biggest lever. **Medium:** damage counts, put-away, ahead/behind, command, pitch versions and shape
  trend. **Small:** pressure splits, zone % with its coverage.
- **Measured and projected must look different.** Projected widgets carry an "Estimate" mark, a range, the sample and the
  evidence label, and are never smaller than medium so the range always fits.
- **Empty is normal for a new pitcher.** Under 10 pitches a widget shows its count and "not enough yet." With no upload,
  movement widgets show the perceived-shape card and say what an upload would add.
- **Source chips** (PitchIQ-called vs TrackMan) stay, as stats already does.
- **Projections are built by a background job** after End game sync or an upload (like the reports) and cached, never
  computed on page load.
- **Phones:** one column for players and parents; grid on laptop and iPad. A coach sees the same dashboard per pitcher; a
  team overview is later.
- **Look:** site v2 Floodlight glass on chrome, solid surfaces where numbers are read, the portal's Lighthouse budgets.

## 5. Perceived shape (no TrackMan)
- Shape cards per pitch family (e.g. slider: sweeper / gyro / slurve; fastball: riding / running / sinking; curve: 12-6 /
  slurve; changeup: firm / fade), plus an optional "how much" (a little / normal / a lot) **(default)**.
- Arm slot as four picks: over the top / three-quarters / low three-quarters / sidearm, or the measured release height when
  uploads exist **(default)**.
- Movement is stored as **arm-side / glove-side** (not left/right), so a lefty's sweeper is the mirror of a righty's.
- Each card maps to the **same shape tag the engine already takes**, so no new engine math is needed. Measured numbers
  override the card as soon as an upload exists.
- Each shape also has a **typical movement range** (for charts like "where your slider sits vs typical sweeper / gyro").
  Source: pro data by shape family and hand. Pro averages overstate HS (e.g. pro sweeper about 15 in. sideways vs about 6 for
  a regular slider; HS breaking balls are mostly nearer gyro / slurve), so presets show as ranges labeled **typical,
  borrowed**, and are refit on HS uploads once there are enough.

## 6. How a projection is computed (plain)
1. Take his real pitches in the situations he's actually faced.
2. Change one thing (command +1 grade point, +2 mph, a different shape).
3. Re-compute each pitch's outcome chances with the engine's own tables (read-only).
4. Chain the pitches through counts and at-bats using his own mix by count: strikeouts, walks, strike %, quality strike %,
   runs per 7 innings. **If the engine tables can't be used outside the engine, fall back to per-pitch changes only
   (whiff points, strike points) and skip the chained numbers.**
5. Resample his pitches and the model's uncertainty to give an 80% range **(default)**. Hidden under 10 pitches.

## 7. Rules
- Labeled **estimates**, never promises. Wording is "could", not "would".
- Private to the pitcher, his parent and his coaches. **Never on the public recap or PDF.**
- Frames coach-and-pitcher conversations. It does not tell a young player to change his grip or arm slot.
- Read-only on the frozen engine and bundle. No engine change, no new engine version.
- V1.4 is HS/travel only: **Projected is HS/travel only**. **Now and History work at every level** (they're descriptive).
- Local Supabase only for build and tests; nothing touches production, main or tags without Drew's go.
- Dropped: predictability score, "throw it more" what-ifs.

## 8. Build order (one change per job)
- **A0 Verify (read-only):** which Now stats real rows support (at-bat-end flag, contact and location coverage); whether the
  bundle's tables run outside the engine; how many pitches one pitcher needs before a projection settles.
- **A1 Dashboard shell + Now widgets:** pure functions + hand-count tests (the `stats.test.ts` pattern), then screens at site v2 quality.
- **A2 History widgets:** pitch versions, shape trends, before/after with evidence labels.
- **A3 Projected v1:** command, missing bats, velocity, biggest lever, with ranges.
- **A4 Perceived shape + arsenal fit:** shape cards, arm slot, fit notes; numbers only if A0 and A3 hold up.
- **A5 Later:** opt-in, anonymous HS shape-to-results data to refit the presets and shape effects (needs real customer data).

## 9. Proof
1. Every Now number recomputed by an independent script straight from raw events and must match.
2. Projections tested on **simulated pitchers with a planted improvement**: the projection recovers it within its range at a
   realistic rate; with nothing planted it shows no "clear" gain.
3. Velocity and command slopes checked on held-out HS seasons.
4. Ranges checked for coverage on resampled data; hidden under 10 pitches.
5. Permissions: a player sees only himself; Projected never appears in public links or PDFs (tested signed out).
6. Screens looked at on laptop, iPad and iPhone Safari, not assumed.

## 10. Not verified / risks
- Nothing here was run. Field names and coverage come from reading code and docs.
- Shape and break effects are pro-borrowed; HS has no movement data. Treat those numbers as ideas until HS uploads exist.
- Arm-slot rules of thumb are conventional, not checked against PitchIQ data.
- One-outing before/after comparisons are noisy; the evidence labels exist for that reason.

## 11. Open questions for Drew
1. Should players see Projected from day one, or coaches only at first?
2. Show one headline number with its range, or the range only?
3. Shape presets: ship pro-scaled-down ranges now, or hold shape numbers until HS uploads exist?
4. Is runs per 7 innings the right single score for the biggest-lever ranking?
5. ~~Hero widget~~ Settled (Dec 16): the big rectangle holds the most important data, measured only.
6. ~~Arsenal as filter~~ Settled (Dec 16): no filters; a designed arsenal display with a detail sheet.
