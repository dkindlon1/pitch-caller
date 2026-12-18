# A3b recalibration pass rules (written and committed before any new seed is generated)

Sources: Drew's rulings of Dec 17, fourth set (1 to 5), restating PASS_RULES_a3b.md (third set rulings 5, 6, 7) with
those changes. One fit-and-verify cycle only: if the verify set fails any rule below, the loop stops and reports, and
does not refit on the verify seeds. Nothing here is changed after any fit or verify number is read.

Module: web/lib/projected.ts (estimates unchanged; only the range widening changes). Proof: v14/analytics/a3/proof_a3b.mjs
(A0's simulated pitchers and truth, as in A3b). A size n is the number of logged pitches of the lever's pitch.

## Seeds (new; never generated before this file)
- Fit set: 700 simulated pitchers, pitcher seeds 400000 to 400699, sizes 50, 100, 200, 400.
- Verify set: 1,100 simulated pitchers, pitcher seeds 500000 to 501099, sizes 25, 50, 75, 100, 150, 200, 300, 400
  (75, 150 and 300 are never used in the fit).
- Each pitcher carries all three cases (nothing planted, a true +1 strike grade on one pitch, a true +1 confidence grade
  on it), so each case has 700 pitchers in the fit and 1,100 in the verify set. Velocity applies to the half of the
  pitchers whose lever pitch is the fastball (A3b's split).
- Why more than 500: an 80% coverage measured on 500 pitchers has a standard error of 1.8 points, so a 77-83 band on
  every lever, measure and size would fail by chance alone in most runs; 1,100 brings it to 1.2 points. The run stays
  under an hour of compute (HARD_LIMITS).

## The smooth calibration (ruling 1)
- The widening is W(n) = exp(a + b * ln(n / 100)), with n held between the lever's minimum and 400 (a range for more than
  400 pitches uses W(400): the curve is not extended past what was fitted). One (a, b) per lever and measure (runs per 7,
  K%, BB%, strike %, quality strike %). W may be below 1 (narrows) for command and missing bats.
- Fit: on the fit set, at the sizes at or above the lever's minimum (command 50, 100, 200, 400; missing bats 100, 200,
  400), (a, b) minimizes the sum over those sizes of (coverage at that size - 80%)^2, by grid search over a and b from
  -0.7 to 0.7 in steps of 0.002; ties go to the smallest |b|, then the smallest |a|.
- Velocity: W = 1 at every size (ruling 4: never narrowed; A3b measured it already covering more than 80%).
- The before/after change ranges of rule 4 (the proof's measured change of the projection's runs per 7, after minus
  before) are calibrated the same way: one (a, b), fitted on the fit set pooled over the three cases at 50, 100, 200, 400,
  n held between 50 and 400.
- A range is the point estimate minus W times (point - 10th percentile) to the point plus W times (90th percentile -
  point), never excluding the point (A3b's form).

## Verify rules (fresh seeds, the module as built after the fit)
1. Exact match, re-run: module = engine explain() on 3,000 situations (seed 20261217), largest difference exactly 0; the
   independent Python recompute (seed 20261218) at most 1e-12 with identical terms; the module's chain = A0's chain at
   most 1e-12. (The calibration must not touch the estimates.)
2. Coverage (command and missing bats): the true change lies inside the printed range between 77.0% and 83.0% of the
   time at every size at or above the lever's minimum (command 50, 75, 100, 150, 200, 300, 400; missing bats 100, 150,
   200, 300, 400), for runs per 7, K% and BB% (A3b's printed measures). Strike % and quality strike % are reported.
3. Minimums (ruling 6, A3b rule 3) at those sizes: median range width at most twice the median size of the true change,
   and the wrong sign for at most 10% of pitchers (runs per 7). Sizes under the minimum (25 for both, 50 and 75 for
   missing bats) are reported only.
4. False gain (ruling 3): with nothing planted, the calibrated before/after range lies entirely on the gain side (runs
   per 7 range below zero) for at most 12% of pitchers, at every size 50, 75, 100, 150, 200, 300, 400. Recovery of a
   planted +1 (the calibrated range holds the true change) and how often a planted change shows a gain are reported at
   every size.
5. Velocity (ruling 4): coverage at least 77% for runs per 7, K% and BB% at every size from 100 fastballs up (100, 150,
   200, 300, 400), no upper limit. The minimum is 100 fastballs unless coverage at 100 fails; then the minimum is the
   smallest verified size from which every larger size passes, reported for Drew; if no size passes, stop.
6. The ranges the module prints equal the ranges judged here (every row, every measure, within 1e-12).
7. An independent Python read of the verify rows (not importing the summary script) gives the same coverage and
   false-gain counts at every size.
Any failure: stop and report.

## Labels (ruling 5)
The card shows no percentage. The "How we estimate this" sheet states each lever's measured coverage on the verify set
in plain words, rounded down to a whole 5 ("about 80% of the time in our tests").
