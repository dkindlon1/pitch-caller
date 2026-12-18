# A3b pass rules: projection functions (written and committed before any A3b result is read)

Sources: Drew's rulings of Dec 17 (third set) 5, 6 and 7; A0's PASS_RULES_q34.md (rules 1 to 3, which this extends).
Module: web/lib/projected.ts on web/lib/projected_tables.ts (bundle tables, read only). Proof scripts in v14/analytics/a3/.

## 1. Exact match (independent recompute)
- (a) The module's per-pitch chances with no lever equal the frozen engine's own `explain()` chances on 3,000 random
  situations (A0's generator, seed 20261217): largest difference exactly 0.
- (b) An independent Python script (`recompute_chances.py`, written from the bundle and DEFINITIONS_a3b.md, never
  importing the module) recomputes the per-pitch chances with and without each lever on 3,000 random situations (the
  module's inputs dumped by `dump_chances.mjs`, seed 20261218). Pass: largest difference at most 1e-12 (floating point
  order only), every situation compared, and the count of situations with a setup or profile term reported.
Either failing stops A3b.

## 2. Calibration of the ranges (ruling 7)
- Ranges come from 200 resamples of his plate appearances, each with his recorded grades moved by a draw of the
  coach's grade-entry error (normal, 1 grade point, A0's simulated assumption) and, for velocity, a draw of the HS
  association's own range. The 10th to 90th percentile is then widened around the point estimate by one factor per
  lever and measure, W, fitted on calibration pitchers (seeds 61000 + i, 500 pitchers, sizes 50/100/200/400 pitches of
  the lever's pitch at or above that lever's minimum) so pooled coverage is 80%. W is never below 1.
- Verification on fresh pitchers (seeds 71000 + i, 500 pitchers): a range printed as "80%" passes when its coverage of
  the true change (the exact chain on his true grades and true mix, A0's truth) is between 77.0% and 83.0% at every
  size at or above the lever's minimum, for runs per 7, K% and BB% (the numbers the card prints). Strike % and quality
  strike % coverage is reported. If a printed measure fails at a shown size, its label is the measured coverage rounded
  down to a whole 5 (ruling 7: never print 80% on a range that covers less), and the report says so.

## 3. Minimums (ruling 6) on the built code
At the verification pitchers, a lever's minimum holds at a size when (A0 rule 2): its runs-per-7 coverage passes rule 2
above, its median 80% width is at most twice the median size of the true change, and its estimate has the wrong sign for
at most 10% of pitchers. Command must hold at 50, 100, 200 and 400; missing bats at 100, 200 and 400. If either fails at
its minimum or above, A3b stops and reports (no change to the minimums by the loop). Sizes 25 (both) and 50 (missing
bats) are reported only.

## 4. Planted improvement and nothing planted (measured change, A0's second table on the built code)
For each verification pitcher, a "before" sample and an "after" sample of the same size: after = nothing planted, or a
true +1 grade (strike, then confidence) on one pitch. The projection's baseline numbers are computed on each; the change
is after minus before, with its range from resampling both. Reported at 25, 50, 100, 200, 400: how often the range holds
the true change; how often a planted change shows a gain whose range excludes zero; and the false-gain rate (nothing
planted, range excludes zero on the gain side). Pass: false-gain rate at most 12% at every size (an 80% range leaves
10% on each side by design; 2 points for simulation noise). Above that, A3b stops and reports.

## 5. Velocity
+2 mph is A0's HS association (2022 fit, 2023 check): whiffs per swing 23.0% to 25.1% (out/q5_plus2.txt: +1.85 to +2.47
points by how it is fit). Its truth in the simulation is the same association, so its coverage measures sampling only,
not whether the association holds for him; the report says so. Its proposed minimum (loop's choice, flagged): the
smallest size where rule 3 holds for it with "missing bats" sizes; reported, Drew decides.

These rules are not changed after any result is read.
