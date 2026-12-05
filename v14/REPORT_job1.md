# V1.4 job 1: which pieces of pitching logic forecast HS pitch outcomes better (measurement only)

**Every result here is "not fresh data."** The Dec 2 tests used these same seasons (HS 2022 and 2023).
**"Passed" means "it forecasts better." It does not mean "calling it gains runs."** This job measured forecasts of
what happens on a pitch. It did not measure what a pitch call is worth.

No engine code was changed. Nothing was shipped. Nothing touched production, main or tags. Section 0 (the choices,
bottom of the answers) was committed in 56a3f46 before any result was computed. It is reproduced unchanged.

## Answers

**1. Does B beat A, and by how much?** Yes, in both splits, by a small amount.

| | split 1 (fit 2022, score 2023) | split 2 (fit 2023, score 2022) |
|---|---|---|
| A, average log loss | 1.47943 | 1.48504 |
| B, average log loss | 1.47807 | 1.48365 |
| **B - A** (90% range) | **-0.00135** (-0.00150 to -0.00120) | **-0.00139** (-0.00154 to -0.00123) |
| rows (pitches / games) | 940,043 / 4,472 | 923,681 / 4,483 |

That is about 0.09% of the log loss. The gain is small because most scored pitches involve someone B has never seen.
Only about a third of each season's pitches come from pitchers who also appear in the other season. When neither the
pitcher nor the hitter was in the fit season, B gives A's rate by design.

| B - A by group (90% range) | split 1 | split 2 |
|---|---|---|
| pitcher and hitter both in fit season | -0.00367 (-0.00428 to -0.00301), n = 155,351 | -0.00408 (-0.00465 to -0.00339), n = 161,838 |
| pitcher new, hitter known | -0.00253 (-0.00290 to -0.00215), n = 208,711 | -0.00206 (-0.00245 to -0.00169), n = 210,022 |
| pitcher known, hitter new | -0.00110 (-0.00154 to -0.00062), n = 156,580 | -0.00117 (-0.00158 to -0.00072), n = 164,324 |
| both new (B = A exactly) | 0.00000, n = 419,401 | 0.00000, n = 387,497 |

B's pull strength k came out the same in both fit seasons: ball 200, HBP 500, called strike 200, swing and miss 100,
foul 200, in play 100.

**2. Each piece.** The shift is the change in its outcome's chance, in percentage points, at that outcome's typical rate,
for a typical change in the piece (yes vs no, or one standard deviation; section 0). "Log loss vs B" is the piece's
average log loss minus B's, scored on the other season. Negative means it forecasts better.

| piece | outcome | split 1 shift | split 2 shift | log loss vs B, split 1 (90% range) | log loss vs B, split 2 (90% range) | beat its dummy? | result |
|---|---|---|---|---|---|---|---|
| 2 Working today (strikes so far today with this type) | ball | **-2.65 pp** (beta -0.387 per unit; 1 SD = 0.47) | **-2.64 pp** (beta -0.388) | -0.00121 (-0.00131 to -0.00111) | -0.00136 (-0.00147 to -0.00126) | **yes**, both splits | **passed** |
| 3 Same pitch twice (same type as the previous pitch in the at-bat) | swing and miss | +0.39 pp (beta +0.047) | +0.35 pp (beta +0.043) | +0.00001 (-0.00001 to +0.00003) | -0.00007 (-0.00009 to -0.00005) | (no dummy) | failed here |
| 4 Back to the pitch this hitter missed | swing and miss | **+2.53 pp** (beta +0.281) | **+2.44 pp** (beta +0.275) | -0.00060 (-0.00067 to -0.00052) | -0.00091 (-0.00099 to -0.00083) | **yes**, both splits | **passed** |
| 5 Times seen this type today (per 3.0 more pitches) | swing and miss | -0.07 pp (beta -0.0026) | -0.08 pp (beta -0.0034) | -0.00001 (-0.00002 to +0.00001) | -0.00004 (-0.00006 to -0.00003) | (no dummy) | failed here |
| | ball in play | +0.17 pp (beta +0.0048) | +0.13 pp (beta +0.0037) | (one fit with the line above) | | | |
| 6 Late on the fastball, then off-speed | swing and miss | -1.03 pp (beta -0.130) | -0.98 pp (beta -0.125) | -0.00005 (-0.00007 to -0.00004) | -0.00002 (-0.00004 to -0.00001) | (no dummy) | failed here (only on the 1-point size rule, by 0.02 pp in split 2) |
| 9 Change-up speed gap (per 3 mph) | swing and miss | -0.53 pp (beta -0.022) | +0.20 pp (beta +0.008) | +0.00002 (+0.00001 to +0.00002) | +0.00001 (+0.000004 to +0.00001) | (no dummy) | failed here |

Why each failed piece failed (rule numbers from section 0):
- 3: rule 1 in split 1 (no better than B there). Rule 3 in both splits (under 1 point).
- 5: rule 1 in split 1. Rule 3 for both of its numbers in both splits.
- 6: passed rules 1 and 2. Rule 3 failed in split 2 only (-0.98 pp against the 1.00 threshold). Its sign is
  negative in both splits: after the hitter was "late" on a fastball, the next pitch being off-speed got slightly
  *fewer* swings and misses, not more. Whether the 1-point bar should apply here is Drew's decision.
- 9: worse than B in both splits (rule 1). The sign flips between splits (rule 2). Under 1 point (rule 3). Piece 9 was
  scored on its own rows (pitches with a recorded velocity: 892,948 in split 1, 848,812 in split 2). On those rows B =
  1.47753 and 1.48230.

The dummies (rule 4):

| | split 1 | split 2 |
|---|---|---|
| dummy 2 (strikes today with his *other* types) -> ball | -0.61 pp, log loss vs B -0.00012 | -0.88 pp, log loss vs B -0.00005 |
| piece 2 minus dummy 2, log loss (90% range) | -0.00109 (-0.00118 to -0.00099) | -0.00131 (-0.00143 to -0.00120) |
| dummy 4 (hitter missed a *different* type today) -> swing and miss | +0.70 pp, log loss vs B -0.00004 | +0.82 pp, log loss vs B -0.00008 |
| piece 4 minus dummy 4, log loss (90% range) | -0.00056 (-0.00063 to -0.00049) | -0.00083 (-0.00091 to -0.00075) |

Each dummy does carry a little signal: a pitcher who is "on" today, a hitter who is missing today. Pieces 2 and 4
are each roughly four to ten times stronger than their dummies, so most of their signal is tied to the specific pitch
type. That still does not show what *causes* it. Piece 4 could be the hitter's weakness against that type today or
the pitcher's good feel for it today. A forecast can't tell those apart.

**C-all: "chosen on the scored seasons, not a clean test."** B + pieces 2 and 4, refit together:

| | split 1 | split 2 |
|---|---|---|
| piece 2 -> ball, joint fit | beta -0.379, -2.59 pp | beta -0.381, -2.59 pp |
| piece 4 -> swing and miss, joint fit | beta +0.272, +2.44 pp | beta +0.266, +2.35 pp |
| C-all minus B, log loss (90% range) | -0.00178 (-0.00190 to -0.00165) | -0.00221 (-0.00234 to -0.00207) |

In the joint fit each shift is within 0.1 point of its alone value, so the two pieces don't overlap. Together they
add more than B itself added over A (-0.00135 / -0.00139).

**Reference: V1.3 HS table, "may have seen these seasons."** Average log loss 1.49718 (split 1 rows) and 1.50369 (split 2
rows). That is worse than A by +0.0178 / +0.0186 and worse than B by +0.0191 / +0.0200. It is not like-for-like.
It was scored through the harness V1.3 itself used, which fixes an assumed pitcher and location mix and does not use
pitch type, pitcher or hitter. A and B know pitch type and were fit on HS outcome frequencies directly. The
calibration tables show where it is off: it says about 20% swing and miss on 262,006 pitches that missed 13.9% of the
time (split 1).

**3. One line.**
- **Pieces that forecast better here:** 2 (working today -> fewer balls), 4 (back to the pitch this hitter missed -> more swings and misses).
- **Pieces that failed here:** 3 (same pitch twice), 5 (times seen today), 6 (late on the fastball: failed only the 1-point size rule, by 0.02 pp in one split), 9 (change-up speed gap).
- **Not testable here** (need coach taps or pitch location, which this data does not have): 7 (out front on off-speed), 8 (crowds the plate), 10 (two-strike chase), 11 (ball in the dirt with runners on).
- Piece 1 (breaking balls land for strikes less often early and behind) is inside A by construction and was not tested separately.

What happens to each piece is Drew's decision. This job does not rank or recommend pitches.

**4. Choices I made and what I could not check.** Every choice the prompt left open is in section 0, committed before
any result (56a3f46). The ones most likely to matter:
- **B's formula** pulls toward the pitcher's and hitter's *count-adjusted* rate (observed / what A expects for his
  pitches), multiplicatively, then rescales. A literal "his raw rate" pull would mix up count and skill.
- **Piece 3** is the general "same type as the previous pitch in the at-bat." The prompt's "second fastball in a row"
  is its main case, but one number allowed only one indicator, so fastball-only was not fit separately.
- **Piece 6** is "late proxy AND this pitch is off-speed." The pre-registration tested the interaction, which needs
  two numbers.
- **Piece 9's** "his own average fastball" is his earlier fastballs *today*, to obey the earlier-pitches rule. The
  season average would have used later pitches of the scored season.
- **Rule 3** uses one standard deviation of the feature as the "typical" move for pieces 2, 5 and 9, and each
  outcome's overall fit-season rate as the "typical rate." Piece 5 had to pass rule 3 on both of its numbers.
- **Pieces were fit against B's cross-fitted chances** on the fit season, so B's in-sample pitcher rates didn't soak
  up their signal.
- **A missing pitch type is its own type in pieces too.** For example, "same type twice" counts missing then missing.

What I could not check:
- **That HS ids name the same person across seasons.** They are hashes of the source's text ids. About a third of
  the pitches cross over, which looks plausible but was not verified.
- **That the PA index is in game order.** Every "earlier today" feature depends on it. I assumed it, as the existing
  V1.4 code does. A test confirmed that a pitch's own outcome never enters its own features.
- **What "shipped V1.3" means.** main and production never received V1.3: the app still carries v1.1-era engine data.
  I scored the V1.3 final branch (`feat/hitter-v13-final`, c602f1c) at its default tables. The engine and
  `count_v13core.json` on this branch differ from it, and I did not use them.
- **The "five-step outcome code."** It is the five-node outcome model in `hitter_data/v14_hs_outcome.py`. The six
  outcomes here come from `harness.pitch_events` through the V1.4 cache. That is the same event code the five-node
  model is built on, unchanged. I did not use the five-node model itself.
- **Whether a missing pitch type is a recording artefact.** 73% of missing-type pitches also lack velocity. Making
  it its own type (the prompt's rule) applies equally to every model, but it could leak a little information about
  how the pitch was logged.
- **Paths of the 2026 guard:** `hitter_data/guard_2026.py` and `tests_guard_2026.py`, as named.

Runtime 24 s on 22 worker processes (24 cores - 2), with the memory guard and one math thread per worker. A
one-at-a-time rerun of every fit and range matched the parallel run to within 2e-18.
Outputs (not in git): `$PITCHIQ_DATA/fits/v14/job1/` (`results.json`, per-pitch losses, features, the V1.3 table).
Code: `v14/job1/run.py`, `v14/job1/v13ref.py`, `v14/job1/tables.py`.

## Commands and output

Guard (run first):
```
$ export PITCHIQ_DATA='C:\dev\pitchiq-data-final'; python tests_guard_2026.py
  ok   clean int seasons pass
  ok   one 2026 int season raises
  ok   2027 raises
  ok   string seasons: '2026' raises
  ok   float seasons with NaN: 2026.0 raises
  ok   dates: a 2026 date raises
  ok   dates: 2025 dates pass
  ok   unreadable season raises
  ok   empty passes
  ok   check_season 2026 raises
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
exit=0
```

Season assertion, outcome counts and pitch types (`python -m v14.job1.run prep`):
```
SEASON ASSERTION: seasons loaded = [2022, 2023]; rows by season = {2022: 923681, 2023: 940043}; assert set(season) == {2022, 2023}: OK
guard_2026.check_rows: 1863724 rows checked, none from 2026 or later
OUTCOME COUNTS (six-way y, from hitter_data.harness.pitch_events via the cache):
y         ball  called    foul   hbp  inplay  whiff
season
2022    378669  159777  130061  8555  151555  95064
2023    390836  162186  131133  8809  152367  94712
PITCH TYPES:
t6      Change-Up  Curveball  Fastball  Slider  missing  other
season
2022        34180     145644    678973   41376    23080    428
2023        40186     140930    687013   50716    20838    360
```
How each outcome is built from the raw fields (`harness.pitch_events`, unchanged): the pitch letters, one per pitch, are
B = ball; H = hit-by-pitch; K = called strike; S = swing and miss; F = foul. An F on the last pitch of a strikeout with
two strikes counts as swing and miss (a foul tip). Ball in play = one extra pitch added when the plate appearance ended
in play. The letters must replay to the recorded count and result, or the PA is dropped. Bunts, IBB, catcher's
interference and batter's interference are not in the cache.

Final run (`python -m v14.job1.run all`):
```
[22:57:16] workers 22
[22:57:24] base done: k = {'ball': 200.0, 'hbp': 500.0, 'called': 200.0, 'whiff': 100.0, 'foul': 200.0, 'inplay': 100.0} / {same}
[22:57:33] pieces done
[22:57:35] passed: ['p2', 'p4']
[22:57:40] results -> C:\dev\pitchiq-data-final\fits\v14\job1/results.json (24 s)
```
Final scores (average log loss per pitch, scored season):
```
                     split 1 (2022->2023)   split 2 (2023->2022)
A                    1.47943                1.48504
B                    1.47807                1.48365
B + piece 2          1.47686                1.48229
B + dummy 2          1.47795                1.48360
B + piece 3          1.47808                1.48358
B + piece 4          1.47748                1.48274
B + dummy 4          1.47804                1.48357
B + piece 5          1.47807                1.48361
B + piece 6          1.47802                1.48363
B + piece 9 (own rows; B there = 1.47753 / 1.48230)   1.47754   1.48231
C-all (2 + 4; chosen on the scored seasons, not a clean test)   1.47630   1.48145
V1.3 HS (may have seen these seasons)   1.49718   1.50369
```

## 0. Choices this job left open, fixed before any result was looked at

Data
- Source: the V1.4 slim HS cache `$PITCHIQ_DATA/fits/v14/cache/hs_2022.parquet` and `hs_2023.parquet` (built by
  `hitter_data/v14_cache.py`, the same games, filters and six-way pitch events as `hitter_data/fit_count_hs.py`).
  The season filter is applied by opening only those two files; then `set(season) == {2022, 2023}` is asserted and
  `guard_2026.check_rows` is run on what was loaded.
- The six outcomes are the cache's `y` field, built by `hitter_data/harness.py:pitch_events` (unchanged) from the
  pitch letters: B = ball, H = hit-by-pitch, K = called strike, S = swing and miss, F = foul, except a foul on the last
  pitch of a strikeout with two strikes = swing and miss (foul tip); the ball in play is the extra pitch appended when the
  plate appearance ended in play. Bunts, intentional walks, catcher's interference and PAs whose letters don't replay to
  the recorded count are not in the cache (its existing filters, not changed).
- Pitch type = the cache's `kind` (Fastball, Curveball, Slider, Change-Up, other) plus "missing" as its own sixth type,
  everywhere (models and pieces).
- A pitcher id of 0 (0.2% of pitches) or hitter id of 0 (0.03%) counts as "absent from the fit season" in B, and
  pieces that key on that person get feature 0.
- Game order: rows sorted by season, game, PA index, pitch number. "At-bat" = (game, PA). "Today" = same game.
- Every model and piece is scored on all loaded pitches of the scored season (identical rows). Piece 9 is scored on
  its own identical rows: the scored season's pitches whose own velocity is recorded.

Model A
- Rate(count, type, outcome) = (n_cell,o + 5 * q_count,o) / (n_cell + 5), where q_count,o = (n_count,o + 1) /
  (n_count + 6) pools all types in that count. The 5 pseudo-pitches keep empty cells off zero; fixed in advance.

Model B (exact formula)
- For outcome o, pitch in count c with type t, pitcher p, hitter h:
  - E_p,t,o = sum of A(c', t, o) over p's fit-season pitches of type t (c' = their counts); O_p,t,o = how many of
    them had outcome o; n_p,t = how many there were.
  - rho_p,o = 1 + w_p (O_p,t,o / E_p,t,o - 1), with w_p = n_p,t / (n_p,t + k_o).
  - Same for the hitter over all his fit-season pitches (all types): rho_h,o = 1 + w_h (O_h,o / E_h,o - 1),
    w_h = n_h / (n_h + k_o).
  - raw_o = A(c, t, o) * rho_p,o * rho_h,o; B_o = raw_o / sum over the six outcomes of raw.
  - "His own rate" is used relative to what A expects for his mix of counts (O/E), so a pitcher who throws many 3-0
    pitches isn't read as wild. Absent pitcher or no pitches of type t: rho_p = 1 (A's rate); absent hitter: rho_h = 1.
- k_o: one number per outcome, shared by pitchers and hitters, picked on the fit season only by two-fold cross-fitting
  by game (games split in half at random, seed 20261204): A, O, E and n are built on one half and the other half is
  scored, and vice versa. k_o minimises the summed yes/no log loss of raw_o (clipped to [1e-6, 0.999]) for outcome o
  over the grid {10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 100000}.
- "Absent" groups (reported separately): pitcher not in the fit season (any type) and/or hitter not in the fit season.

Pieces (each added to B alone; one number per targeted outcome; fit on the fit season)
- A piece's number beta is added to logit(B_o) for its outcome o, times its feature x; the six chances are then divided
  by their sum. beta is fit by maximum likelihood (six-way) on the fit season, using B's **cross-fitted** chances there
  (the same two folds as k), so beta isn't fit against B's in-sample pitcher/hitter rates. The scored season uses B fit
  on the whole fit season plus that beta.
- 2 Working today (-> ball): x = logit((s + 4 m_t) / (n + 4)) - logit(m_t), where s of n = this pitcher's strikes /
  pitches with this type earlier in this game, strike = called, swing and miss, foul or in play, m_t = fit-season strike
  rate of type t. (The repository's existing "landed so far today" covariate, 4 pseudo-pitches.) x = 0 with no earlier
  pitch of the type.
  - Dummy 2: the same, over his earlier pitches today of the *other* types, m = fit-season strike rate of pitches not of
    type t.
- 3 Same pitch twice; second fastball in a row (-> swing and miss): x = 1 if the previous pitch in this at-bat was the
  same type as this one (any type, so fastball after fastball is the main case), else 0. The prompt allows one number,
  so the general "same type twice" indicator is used and a separate fastball-only indicator is not fit.
- 4 Back to the pitch this hitter missed (-> swing and miss): x = 1 if this hitter swung and missed at a pitch of this
  type earlier in this game (this at-bat or earlier ones, from any pitcher), else 0.
  - Dummy 4: x = 1 if this hitter swung and missed at a pitch of a *different* type earlier in this game.
- 5 Times seen today (-> swing and miss, ball in play; two numbers fit jointly): x = number of earlier pitches of this
  type this hitter has seen in this game (any pitcher), linear, uncapped.
- 6 Late on the fastball (-> swing and miss): the Dec 2 pre-registration's proxy (commit 9189887, test S5): the previous
  pitch in this at-bat was a fastball the batter swung through or fouled. The pre-registered quantity was "late x
  current pitch is off-speed"; with one number allowed, x = 1 if the late proxy holds AND this pitch is a curveball,
  slider or change-up, else 0.
- 9 Change-up speed gap (-> swing and miss): for change-ups, gap = (mean velocity of this pitcher's earlier fastballs in
  this game) - (this pitch's velocity); x = gap - (mean gap of such change-ups in the fit season); x = 0 for every other
  pitch and for change-ups with no earlier fastball velocity today. ("His own average fastball" uses earlier pitches
  today only, per the earlier-pitches rule.)
- C-all: B plus every piece that passed, all their numbers refit together on the fit season (cross-fitted B), scored
  on the main rows; if piece 9 is among them, its x = 0 on pitches with no velocity.

Pass rule (written before results)
1. Mean log loss of B + piece is below B's in both splits, and the 90% range of (piece - B) is entirely below zero in
   each split.
2. Its number has the same sign in both splits and the smaller |beta| is at least half the larger.
3. At typical rates its shift moves its outcome by at least 1 percentage point, in both splits. Typical rate = that
   outcome's overall rate in the fit season; shift = beta times a typical change in x: 1 for yes/no features; for counts
   and rates (pieces 2, dummy 2, 5, 9), one standard deviation of x over the fit-season pitches where the piece applies
   (2 / dummy 2 / 5: at least one earlier pitch of the kind it counts; 9: change-ups with an earlier fastball today).
   The moved chance is q = s / (s + 1 - p), s = sigmoid(logit(p) + shift), i.e. after the six-way rescale.
   The 1-point threshold is an assumption Drew can change.
4. Pieces 2 and 4: mean log loss of the piece is below its dummy's in both splits (point estimates).
- Piece 5 has two numbers: each must meet 2 and 3.

Scoring
- Log loss per pitch = -ln(chance given to what happened) (chances floored at 1e-12). Means are per pitch.
- Ranges: each pitch's loss is computed once per model; the difference is totalled by game; the games are re-drawn
  with replacement 1,000 times (seed 1001 for split 1, 1002 for split 2, the same draws for every comparison in a
  split); each draw's mean difference = sum of game totals / sum of game pitch counts; the 90% range = 5th to 95th
  percentile. No model is refit inside a draw.
- Calibration: per outcome, pitches binned by the model's chance into 0-5%, 5-15% ("about 10%"), 15-25%, ...,
  95-100%; each bin shows pitches, mean chance and how often it happened. Shown for A, B, C-all and the V1.3 reference.
- Reference: the V1.3 final tree (`feat/hitter-v13-final`, c602f1c, exported read-only with `git archive`, never merged
  to main) at its default tables, through the same path V1.3's own final test used for HS
  (`score_core.SitAdapter('college_d1', AliasAssumption(PRIMARY_ASSUMPTION)).tables('HS')`). It gives six chances by
  count x outs x bases x platoon side x late-game; it does not know pitch type, pitcher or hitter. Labelled "may have
  seen these seasons."
- Machine: 22 worker processes (24 cores - 2) via `v14_common.pool_map` (memory guard 48 GB), one math thread per
  worker; every random draw has a fixed seed set from the split, not the worker, so a one-at-a-time run gives the same
  numbers.

## Appendix: calibration by outcome (when the model says about X%, how often it happened)

Bins: 0-5% ("0%"), 5-15% ("10%"), 15-25% ("20%"), and so on. Scored season only. Not fresh data.

#### Split 1 (fit 2022, scored 2023). Each cell: pitches / mean chance said / how often it happened

**ball**

| said about | A | B | V1.3 (may have seen these seasons) | C-all (chosen on the scored seasons, not a clean test) |
|---|---|---|---|---|
| 20% | 17 / 22.9% / 52.9% | 22 / 23.0% / 63.6% |  | 398 / 23.7% / 28.9% |
| 30% | 38,893 / 33.0% / 33.6% | 58,542 / 33.0% / 33.9% | 40,916 / 34.3% / 34.4% | 107,251 / 32.7% / 34.2% |
| 40% | 760,476 / 40.2% / 41.0% | 726,951 / 40.3% / 41.0% | 892,106 / 41.4% / 41.9% | 660,874 / 40.3% / 41.1% |
| 50% | 140,605 / 47.2% / 47.2% | 154,376 / 47.4% / 47.2% | 7,021 / 45.1% / 45.5% | 170,776 / 47.6% / 48.1% |
| 60% | 52 / 56.7% / 57.7% | 152 / 56.4% / 48.0% |  | 744 / 56.1% / 56.0% |

**hbp**

| said about | A | B | V1.3 (may have seen these seasons) | C-all (chosen on the scored seasons, not a clean test) |
|---|---|---|---|---|
| 0% | 939,955 / 0.9% / 0.9% | 939,956 / 0.9% / 0.9% | 940,043 / 1.0% / 0.9% | 939,956 / 0.9% / 0.9% |
| 10% | 88 / 5.8% / 2.3% | 87 / 5.8% / 2.3% |  | 87 / 5.9% / 2.3% |

**called**

| said about | A | B | V1.3 (may have seen these seasons) | C-all (chosen on the scored seasons, not a clean test) |
|---|---|---|---|---|
| 0% | 6,443 / 4.7% / 5.1% | 6,463 / 4.6% / 5.2% |  | 6,576 / 4.6% / 5.1% |
| 10% | 412,803 / 10.9% / 10.9% | 391,191 / 10.7% / 10.6% | 229,465 / 9.5% / 8.2% | 386,633 / 10.5% / 10.6% |
| 20% | 439,104 / 20.6% / 20.5% | 453,314 / 20.3% / 20.2% | 650,977 / 20.9% / 19.3% | 455,924 / 20.1% / 20.1% |
| 30% | 62,888 / 29.9% / 29.7% | 69,765 / 29.4% / 29.2% | 40,303 / 25.3% / 23.6% | 70,773 / 29.4% / 28.9% |
| 40% | 18,360 / 44.4% / 44.0% | 15,265 / 43.5% / 43.3% |  | 16,927 / 41.6% / 42.6% |
| 50% | 445 / 46.0% / 47.0% | 4,037 / 46.8% / 45.3% | 19,298 / 45.9% / 43.9% | 3,202 / 46.8% / 47.9% |
| 60% |  | 8 / 56.5% / 87.5% |  | 8 / 56.0% / 75.0% |

**whiff**

| said about | A | B | V1.3 (may have seen these seasons) | C-all (chosen on the scored seasons, not a clean test) |
|---|---|---|---|---|
| 0% | 20,470 / 2.8% / 2.7% | 32,350 / 3.4% / 3.4% | 19,298 / 2.6% / 2.5% | 31,630 / 3.3% / 3.3% |
| 10% | 836,545 / 9.9% / 9.6% | 809,538 / 9.6% / 9.6% | 658,739 / 11.4% / 8.8% | 755,295 / 9.7% / 9.1% |
| 20% | 83,028 / 16.9% / 16.4% | 97,457 / 17.2% / 16.5% | 262,006 / 18.5% / 13.9% | 150,840 / 17.6% / 16.2% |
| 30% |  | 698 / 26.8% / 22.2% |  | 2,261 / 27.1% / 23.7% |
| 40% |  |  |  | 17 / 36.2% / 35.3% |

**foul**

| said about | A | B | V1.3 (may have seen these seasons) | C-all (chosen on the scored seasons, not a clean test) |
|---|---|---|---|---|
| 0% | 17,770 / 3.9% / 4.0% | 20,437 / 4.0% / 4.1% | 19,298 / 3.6% / 4.0% | 21,315 / 3.9% / 4.1% |
| 10% | 549,878 / 12.0% / 11.9% | 538,720 / 11.9% / 11.9% | 647,828 / 12.1% / 12.9% | 542,146 / 11.9% / 11.9% |
| 20% | 372,378 / 17.6% / 17.5% | 380,091 / 17.6% / 17.4% | 272,917 / 16.3% / 17.1% | 375,782 / 17.6% / 17.5% |
| 30% | 17 / 25.1% / 5.9% | 795 / 26.1% / 22.4% |  | 800 / 26.1% / 21.5% |

**inplay**

| said about | A | B | V1.3 (may have seen these seasons) | C-all (chosen on the scored seasons, not a clean test) |
|---|---|---|---|---|
| 0% | 1,363 / 4.0% / 4.8% | 6,010 / 4.4% / 4.9% | 19,298 / 3.5% / 4.8% | 10,243 / 4.5% / 4.8% |
| 10% | 360,472 / 12.0% / 12.0% | 334,880 / 11.7% / 11.8% | 741,772 / 12.0% / 15.4% | 324,761 / 11.7% / 11.6% |
| 20% | 578,166 / 19.1% / 18.8% | 575,764 / 19.0% / 18.5% | 178,973 / 16.6% / 20.8% | 581,399 / 18.8% / 18.6% |
| 30% | 25 / 25.6% / 4.0% | 23,258 / 27.1% / 25.2% |  | 23,479 / 27.0% / 25.6% |
| 40% | 17 / 38.5% / 17.6% | 130 / 37.3% / 28.5% |  | 159 / 37.2% / 32.1% |
| 50% |  | 1 / 49.8% / 100.0% |  | 2 / 47.5% / 100.0% |


#### Split 2 (fit 2023, scored 2022). Each cell: pitches / mean chance said / how often it happened

**ball**

| said about | A | B | V1.3 (may have seen these seasons) | C-all (chosen on the scored seasons, not a clean test) |
|---|---|---|---|---|
| 10% |  | 1 / 14.7% / 0.0% |  | 2 / 14.5% / 0.0% |
| 20% | 13 / 17.6% / 46.2% | 18 / 20.0% / 33.3% |  | 321 / 23.7% / 29.6% |
| 30% | 37,442 / 33.6% / 33.0% | 51,351 / 33.3% / 33.0% | 39,288 / 34.3% / 33.4% | 94,587 / 32.7% / 33.4% |
| 40% | 748,557 / 40.9% / 40.3% | 707,325 / 40.8% / 40.2% | 877,630 / 41.4% / 41.3% | 644,044 / 40.4% / 40.2% |
| 50% | 137,449 / 47.2% / 47.1% | 164,697 / 47.2% / 46.8% | 6,763 / 45.1% / 44.3% | 184,093 / 47.5% / 47.6% |
| 60% | 211 / 59.1% / 52.6% | 279 / 58.4% / 54.8% |  | 624 / 56.8% / 54.6% |
| 70% | 9 / 72.1% / 44.4% | 10 / 71.3% / 50.0% |  | 10 / 71.5% / 50.0% |

**hbp**

| said about | A | B | V1.3 (may have seen these seasons) | C-all (chosen on the scored seasons, not a clean test) |
|---|---|---|---|---|
| 0% | 923,681 / 0.9% / 0.9% | 923,681 / 0.9% / 0.9% | 923,681 / 1.0% / 0.9% | 923,681 / 0.9% / 0.9% |

**called**

| said about | A | B | V1.3 (may have seen these seasons) | C-all (chosen on the scored seasons, not a clean test) |
|---|---|---|---|---|
| 0% | 2,646 / 4.4% / 4.5% | 3,015 / 4.4% / 4.5% |  | 3,075 / 4.4% / 4.6% |
| 10% | 412,231 / 10.9% / 10.9% | 388,931 / 10.6% / 10.7% | 226,374 / 9.5% / 8.3% | 381,044 / 10.5% / 10.6% |
| 20% | 427,509 / 20.5% / 20.6% | 444,771 / 20.2% / 20.2% | 640,276 / 20.9% / 19.3% | 451,982 / 20.0% / 20.2% |
| 30% | 63,160 / 29.5% / 29.7% | 68,417 / 29.2% / 29.3% | 38,900 / 25.3% / 23.8% | 68,525 / 29.3% / 29.2% |
| 40% | 17,571 / 43.7% / 44.1% | 15,032 / 42.9% / 43.4% |  | 16,158 / 41.3% / 42.9% |
| 50% | 564 / 47.7% / 44.1% | 3,508 / 47.0% / 45.7% | 18,131 / 45.9% / 44.1% | 2,889 / 46.9% / 48.0% |
| 60% |  | 7 / 56.1% / 14.3% |  | 8 / 56.0% / 37.5% |

**whiff**

| said about | A | B | V1.3 (may have seen these seasons) | C-all (chosen on the scored seasons, not a clean test) |
|---|---|---|---|---|
| 0% | 18,272 / 2.5% / 2.7% | 30,122 / 3.2% / 3.4% | 18,131 / 2.6% / 2.7% | 29,506 / 3.2% / 3.2% |
| 10% | 830,235 / 9.6% / 9.9% | 805,456 / 9.5% / 9.8% | 647,064 / 11.4% / 8.9% | 757,965 / 9.6% / 9.3% |
| 20% | 75,174 / 16.5% / 16.8% | 87,538 / 17.0% / 17.0% | 258,486 / 18.5% / 14.3% | 134,493 / 17.4% / 17.0% |
| 30% |  | 563 / 26.8% / 21.3% |  | 1,697 / 27.1% / 23.2% |
| 40% |  | 2 / 36.1% / 50.0% |  | 20 / 37.3% / 30.0% |

**foul**

| said about | A | B | V1.3 (may have seen these seasons) | C-all (chosen on the scored seasons, not a clean test) |
|---|---|---|---|---|
| 0% | 18,036 / 3.9% / 4.1% | 19,265 / 4.0% / 4.1% | 18,131 / 3.6% / 4.1% | 19,758 / 3.9% / 4.1% |
| 10% | 549,987 / 12.0% / 12.1% | 537,738 / 11.9% / 12.1% | 638,568 / 12.1% / 13.1% | 536,774 / 11.9% / 12.1% |
| 20% | 355,658 / 17.6% / 17.7% | 365,900 / 17.7% / 17.5% | 266,982 / 16.3% / 17.2% | 366,312 / 17.6% / 17.5% |
| 30% |  | 778 / 26.1% / 19.3% |  | 837 / 26.1% / 20.7% |

**inplay**

| said about | A | B | V1.3 (may have seen these seasons) | C-all (chosen on the scored seasons, not a clean test) |
|---|---|---|---|---|
| 0% | 16,958 / 4.7% / 5.2% | 14,269 / 4.5% / 5.0% | 18,131 / 3.5% / 5.2% | 14,855 / 4.3% / 4.9% |
| 10% | 333,512 / 12.4% / 12.4% | 332,085 / 12.0% / 12.2% | 730,365 / 12.0% / 15.6% | 333,570 / 12.0% / 12.1% |
| 20% | 573,211 / 18.8% / 19.1% | 558,862 / 18.8% / 18.9% | 175,185 / 16.6% / 21.0% | 555,935 / 18.7% / 18.9% |
| 30% |  | 18,411 / 26.9% / 26.3% |  | 19,245 / 26.9% / 26.7% |
| 40% |  | 54 / 36.6% / 31.5% |  | 76 / 36.8% / 34.2% |

