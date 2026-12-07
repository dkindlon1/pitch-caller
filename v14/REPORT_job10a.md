# V1.4 job 10a: is the base table's 3-0 / 3-1 off-speed a selection effect? (check only)

## Answer

**Selection confirmed**, at **2-0, 2-1 and 3-2**. **Not at 3-0 or 3-1**, the two counts that started this job.

The pass rule (prompt v1, rule 5) says selection is confirmed if, at any of 2-0, 2-1, 3-0, 3-1 or 3-2, the
within-pitcher difference is above the pooled difference by more than 2 standard errors. That happens at 2-0
(z = 3.4), 2-1 (z = 5.1) and 3-2 (z = 11.3). It does not happen at 3-0 (z = 0.1) or 3-1 (z = 0.7). The verdict
follows the rule as written.

What the numbers show (this does not change the verdict):

1. **At 3-0 and 3-1 the pooled table is not fooled.** Compared with their own fastball, the same pitchers'
   off-speed pitches are balls *less* often at 3-0 (−0.024) and 3-1 (−0.008), almost exactly what the pooled table
   says (−0.025, −0.011). The table's 3-0 ordering (off-speed a ball less often than the fastball) holds up even
   when each pitcher is compared only with himself. A refit against each pitcher's own fastball would not flip it.
   The 3-0 estimate is the least precise one, though: about 1,700 pitchers and 6,300 pitches, SE 0.013.
2. **2-0 and 2-1 match the comparison counts.** At 0-0 and 1-1, where the prompt expected little selection, the
   within-pitcher gap is also about 0.014 larger than the pooled gap, and with much smaller standard errors
   (z = 17 and 10). 2-0 (+0.012) and 2-1 (+0.013) are the same size. So the pool mixes pitchers in a way that
   flatters off-speed by about 1.3 points in every count measured here. It is not something special to hitter's
   counts.
3. **3-2 is the one real hitter's-count effect.** There the gap is +0.032, more than twice the 0-0 / 1-1 size.
   Pooled, off-speed is a ball 2.7 points more often than the fastball at 3-2. Within pitcher, it is 5.9 points more
   often.
4. **The descriptive table shows no "better off-speed" group.** Pitchers who threw off-speed at 3-0 or 3-1 have the
   same early-count off-speed ball rate as pitchers who reached those counts and never did (0-0: 0.488 vs 0.489).

## How

- Rows: job 1's `load_seasons` (HS 2022 + 2023 cache files only, season assertion and `guard_2026.check_rows`
  passed, 1,863,724 rows), the rows `bundle.base` was fit on. `t6` and `game` are built as in job 1's `features`.
  Fastball is t6 = 1. Off-speed is t6 = 2, 3, 4 (Curveball, Slider, Change-Up). `ball` = six-way outcome 0.
  The raw rates match the table (3-0 fastball 0.4379 vs the table's 0.438).
- Pooled difference: off-speed ball rate minus fastball ball rate over every fastball and off-speed row at the count,
  unknown pitchers (pid 0) included. These are raw rates. The table's 5 pseudo-pitches change nothing at these
  sample sizes.
- Within-pitcher difference: a linear probability model of `ball` on an off-speed indicator, one intercept per
  pitcher, at the count. Only pitchers (pid ≠ 0) who threw both a fastball and an off-speed pitch at that count in
  2022–23 count. One intercept per pitcher across both seasons.
- Standard errors: clustered by game (season × game id), with a G/(G−1) correction. They come from per-row
  influence functions of both estimates on the same rows, so the SE of (within − pooled) includes their covariance.
- Code: `v14/job10a/run.py`. Output: `$PITCHIQ_DATA/fits/v14/job10a/results.json` (not in git).

## Per count

Differences are off-speed ball rate minus fastball ball rate. Positive means off-speed is a ball more often.

| Count | FB ball | OS ball | Pooled (SE) | Within (SE) | Within − pooled (SE) | z | Over 2 SE? | Pitches (FB / OS) | Pitchers (known) | Within: pitchers / pitches |
|---|---|---|---|---|---|---|---|---|---|---|
| 2-0 | 0.4040 | 0.4473 | +0.0433 (0.0053) | +0.0556 (0.0059) | **+0.0123 (0.0036)** | 3.42 | yes | 89,035 | 19,817 | 6,124 / 39,504 |
| 2-1 | 0.3771 | 0.4302 | +0.0531 (0.0040) | +0.0657 (0.0044) | **+0.0126 (0.0025)** | 5.06 | yes | 109,543 | 20,360 | 9,365 / 68,794 |
| 3-0 | 0.4379 | 0.4127 | −0.0252 (0.0103) | −0.0238 (0.0130) | +0.0014 (0.0100) | 0.14 | no | 36,354 | 15,624 | 1,678 / 6,344 |
| 3-1 | 0.3863 | 0.3750 | −0.0113 (0.0068) | −0.0077 (0.0079) | +0.0036 (0.0055) | 0.66 | no | 60,765 | 18,422 | 3,729 / 18,910 |
| 3-2 | 0.3329 | 0.3602 | +0.0272 (0.0043) | +0.0593 (0.0049) | **+0.0321 (0.0028)** | 11.28 | yes | 89,097 | 18,876 | 7,532 / 51,480 |
| 0-0 (comparison) | 0.4317 | 0.4857 | +0.0540 (0.0018) | +0.0677 (0.0018) | +0.0136 (0.0008) | 17.45 | (not judged) | 484,472 | 21,858 | 17,888 / 447,964 |
| 1-1 (comparison) | 0.3862 | 0.4469 | +0.0607 (0.0027) | +0.0747 (0.0028) | +0.0140 (0.0014) | 10.03 | (not judged) | 175,742 | 21,101 | 14,680 / 150,476 |

The fastball / off-speed split and unknown-pitcher row counts are in `results.json`.

## Descriptive (does not change the verdict)

Groups are pitchers (pid ≠ 0, 2022–23 together) who threw a pitch at 3-0 or 3-1. "Threw" means at least one of those
pitches was off-speed (5,297 pitchers). "Never" means none was (14,359 pitchers). The table gives each group's
off-speed ball rate at earlier counts, with SEs clustered by game.

| Count | Threw: ball rate (SE) | Threw: pitches / pitchers | Never: ball rate (SE) | Never: pitches / pitchers |
|---|---|---|---|---|
| 0-0 | 0.4884 (0.0025) | 45,812 / 5,075 | 0.4887 (0.0021) | 61,770 / 11,586 |
| 0-1 | 0.4676 (0.0032) | 26,902 / 4,787 | 0.4737 (0.0025) | 41,569 / 10,741 |
| 1-0 | 0.4751 (0.0043) | 14,307 / 4,290 | 0.4647 (0.0042) | 14,920 / 7,249 |
| 1-1 | 0.4512 (0.0036) | 19,984 / 4,573 | 0.4501 (0.0030) | 28,108 / 9,719 |

None of the four gaps is beyond 2 SE. The pitchers who go to off-speed in 3-ball counts don't have off-speed that
is a ball less often earlier in the count.

## Refit time (since confirmed)

The calculation is cheap. This whole check loads the 1.86M rows and runs seven pitcher-intercept regressions in
about 2 seconds of wall time on this machine. Fitting a within-pitcher fastball comparison for all 12 counts × 4
non-fastball kinds × 6 outcomes is the same kind of work, so a few seconds to a minute.

The time goes into the rest of the job:

- deciding exactly how the within-pitcher gaps turn back into a table (anchor on the pooled fastball row; what to do
  where few pitchers threw both);
- rebuilding the bundle with `python -m v14.bundle.build`, which also re-runs job 1's k cross-fit and the other
  fields. I haven't timed it in this job; no earlier report records it;
- re-running the bundle tests, the engine checks and the read-through.

My estimate: under an hour of compute. The real cost is the rebuild-and-check cycle, not the fit.

One thing the next job should weigh: the check says a refit would mostly shift off-speed about 1.3 points toward
"ball" in every count, and 5.9 instead of 2.7 at 3-2. It would **not** change 3-0 or 3-1. If the goal is the
fastball first at 3-0 for an average HS pitcher, this refit won't deliver it. The table's 3-0 numbers hold up when each pitcher is compared with himself, so the reason the engine prefers the
curve at 3-0 is not the pitcher mix in the base table.

## Not done

No refit, no bundle change, no engine change. HS 2022 and 2023 only. Nothing touches production, `main` or tags.
The pass rule was not changed after the numbers came in.
