# V1.4 job 1: which pieces of pitching logic forecast HS pitch outcomes better (measurement only)

**Not fresh data.** The Dec 2 tests used these same seasons (HS 2022, 2023).
**Passing means "it forecasts better," not "calling it gains runs."**

(Results are filled in below section 0 after the run; section 0 was written and committed before any result was computed.)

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
