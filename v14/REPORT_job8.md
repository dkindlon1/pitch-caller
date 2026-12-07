# V1.4 job 8: the setups and pitch profiles, measured

Branch `feat/v14-partner`. Nothing is built: no engine changes, no bundle changes, and nothing touches production, `main` or tags. The measured terms are in `v14/job8/setups_measured.json`, and the code is in `v14/job8/` (`run.py`, `report.py`, `tables.py`). Guard: `python tests_guard_2026.py` → `0 failures`.

## The answer

**Setups (Part A).** Measured jointly on top of the step-3 base, the approved setups change the pitch they lead to by small amounts. Every aimed main effect is about 3 pp or less.

- **The large-sample base setups are precise and held up in 2024–25:**
  - S5 fastball → fastball: −3.0 pp balls.
  - S3 fastball → changeup: −2.7 pp whiffs.
  - S4 two off-speed → fastball: −1.4 pp fouls.
  - S9 0-0 breaking-ball called strike → 0-1 pitch: +1.4 pp whiffs.
  - The S1 and S2 base terms: ±0.6 pp or less on called strikes.
- **The HS check is much smaller for S3, S4 and S5,** so by the job's rule Drew's table shows the HS size for those three:
  - S3: −0.4 pp whiffs.
  - S4: −0.2 pp fouls.
  - S5: +0.6 pp balls, the opposite sign to pro.
- **S9 is the only setup whose HS effect is as large as its pro effect.** HS is +0.209 log-odds against pro +0.134, both splits are positive, and it held up.
- **The bonus (tag) versions are thin.** Each has 364–15,463 pitches. 5 of the 7 have 90% ranges that include zero, and 5 of the 7 did not hold up in 2024–25.
- **Overall, 9 of the 16 Part A rows held up.** Setup 6 is counted separately.

**Doors (setup 8, read from the base cells).**

- **Against opposite-side hitters, ahead or even:**
  - A sinker that *lands* on the inner third, compared with the middle third: +22.4 pp called strikes, −11.4 pp fouls, −11.4 pp in play.
  - A slider or cutter that lands on the outer third: +20.0 pp called strikes, −9.9 fouls, −13.7 in play.
- **The rule picks "balls" as the main outcome.** The main outcome is the one with the largest log-odds change, and multiplied by P(lands in the third) its aimed size is about +1 pp balls. The called-strike gain is the larger change in pitches; the full six-outcome comparison is in the door table.
- **Same-side hitters gain far less.** A front door to a same-side hitter loses 10.1 pp called strikes (landed).
- **Every door comparison held up.**

**Run value (Dec 7 ruling).** In runs allowed per 100 payoff pitches (aimed), where negative is good for the pitcher:

- **The doors are worth the most:**
  - Back door against opposite-side hitters: −1.07 runs (90% −1.17 to −0.97).
  - Front door against opposite-side hitters: −0.92 (−1.08 to −0.75).
  - The back door is also worth −0.87 against same-side hitters. The front door against same-side hitters is +0.07, a slight loss.
- **On the sizes Drew's table uses, no Part A setup saves more than about a quarter of a run per 100.**
  - Only S9 (0-0 breaking-ball called strike → 0-1 pitch, −0.17, 90% −0.32 to −0.01) is clearly negative.
  - S5 fastball → fastball is −0.23 on the HS size (−0.68 on the pro size), but its HS range includes zero.
- **Three setups cost runs, with ranges that exclude zero:**
  - S4 two off-speed → fastball: +0.44 on the HS size, +0.004 on the pro size.
  - S1 base FB up → off-speed below the zone: +0.34. Its main-effect cell shows only −0.04 pp called strikes, but the full shift moves balls +3.2 pp and whiffs −2.5 pp.
  - S2 base FB in → off-speed off the outer edge: +0.14.
  - The thin S2 bonus strike term is +0.48.
- **The rest all have ranges that include zero.** Most are within ±0.1; the exceptions are S1 bonus chase_down (−0.20) and S4 bonus (+0.36).

**Profiles (Part B).** These sizes are **beyond the pitcher's own kind effect, against the cell average.** A near-zero size does not mean the tag doesn't matter, only that it adds little beyond what the kind and the cell already carry. The SL "" (no tag) group is a tiny reference group, 0.13% of sliders.

- Platoon terms are large and stable: 39 of 44 held up, and 42 of 44 have ranges that exclude zero. The largest are FB runs same side (−13.1 pp balls) and FB cuts opposite side (−13.5 pp balls).
- Location: 58 of 88 held up. Chase: 52 of 66 held up.

**Ranges (Dec 6 ruling).**

- **Method.** Every 90% range is the estimate ± 1.645 game-clustered sandwich SEs from the joint fit, H⁻¹(Σ_g s_g s_gᵀ)H⁻¹, scaled for aimed sizes the same way as the estimates. The sample has 11,143 games.
- **The check.** 50 real game re-draws (seed 14, the same method as before, all 50 converged) agree with the sandwich for **551 of 619 terms** on the main outcome and 609 of 619 on in-play value.
- **Where the 68 flags are:**
  - Most are in small terms. Flagged terms have a median of 122 pitches, against 2,617 for unflagged ones. 56 of the 68 are setup 6 tag pairs.
  - Most of the rest are chase terms, where the outcome being shifted is already above about 50%.
  - In flagged terms the re-draw range is usually narrower than the sandwich range (median width ratio 0.77). For unflagged terms the ratio is 0.95.
  - A 50-draw 5th–95th range is itself noisy: each end is about the 3rd value in from that end of the 50.
- **At-bound parameters.** 23 parameters sit at the ±5 bound. Their sandwich range is not meaningful, so it is shown as "at bound (±5)" and they are not flagged.
  - 20 are setup 6 tag pairs with 1–37 pitches each.
  - 3 are chase "ball" shifts: FB cuts chase_away (5,856 pitches), FC ride chase_up (582) and CB 12-6 chase_up (5,052). On those pitches the observed outcome mix is close to the base. In job 1's `shifted` form, once an outcome is above about 50% its own shift flattens out and its share is carried by the other four shifts. So for these three terms the "+balls" reading should not be taken at face value.

How to read Drew's table:

- **Order.** Rows are sorted by the value column, most runs saved first.
- **Value column.** Runs allowed per 100 payoff pitches (aimed); negative is good for us. It is 100 × f × [Σ over the six outcomes of Δp(o) × v̄(o) + in-play share × Δ(in-play value)], where:
  - f is the aimed factor.
  - Δp is the change in all six chances together under the term's joint shift (job 1's `shifted`), at the term's typical rates.
  - v̄(o) is v(o, c) averaged over the term's own count mix.
  - v(o, c) is expected runs in the rest of the half-inning after outcome o from count c, minus before it. It comes from the bundle's runs.D (lineup group any), averaged over outs × bases weighted by HS 2022–23 pitches at that count.
  - S3, S4 and S5 use the HS size (marked "(HS)") under the HS-size rule.
  - The bracketed range is ± 1.645 game-clustered sandwich SEs. It is built from each game's influence on the outcome shifts and on the in-play model together, so their covariance is included.
- **Main effect.** Aimed pp on the main outcome, which is the outcome among ball, called, whiff, foul and in-play with the largest log-odds shift.
- **90% range.** The sandwich range on that outcome. ⚑ marks a term where the 50-re-draw range disagrees by more than a quarter of the sandwich width.
- **HS rows.** The main effect shows the HS size, with the pro size in brackets. The range and "held up" are still the pro numbers.
- **Alone → joint.** Log-odds on the main outcome, with shrink = (alone − joint)/alone. A negative shrink means the term grew in the joint fit.

## Drew's table

| Setup | Pitches | Main effect (aimed) | Value, runs per 100 payoff pitches (aimed) [90%] | 90% range | Held up? | HS check | Alone → joint | Plain reading |
|---|---|---|---|---|---|---|---|---|
| Back door (SL or FC, outer third vs middle third), opposite-side hitter, ahead or even | 19,791 vs 29,346 | balls +0.9 pp; in play -0.65 runs/100 BIP | **-1.069** [-1.173 to -0.965] | +0.9 to +1.0 pp | yes | — | n/a (not a term) | Against an opposite-side hitter ahead or even, a slider or cutter on the outer third instead of the middle third gets 0.9 more balls per 100. Same-side hitters: +0.4 balls per 100, value -0.865 runs per 100. |
| Front door (SI, inner third vs middle third), opposite-side hitter, ahead or even | 10,874 vs 13,849 | balls +1.0 pp; in play -0.31 runs/100 BIP | **-0.915** [-1.077 to -0.754] | +1.0 to +1.1 pp | yes | — | n/a (not a term) | Against an opposite-side hitter ahead or even, a sinker on the inner third instead of the middle third gets 1.0 more balls per 100. Same-side hitters: -0.04 balls per 100, value +0.067 runs per 100. |
| S5 base: fastball -> fastball | 818,899 | balls **HS +0.6** [pro -3.0] pp; in play -1.75 runs/100 BIP | **-0.229** (HS) [-1.019 to +0.561] | -3.2 to -2.7 pp | yes | +0.040 (2022 +0.018, 2023 +0.063) | -0.216 → -0.198 (8%) | After a fastball, another fastball gets 0.6 more balls per 100 (HS number). |
| S1 bonus: FB rides up -> 12-6 CB / drop or split CH chase_down | 1,141 | balls +1.4 pp; in play -1.96 runs/100 BIP | **-0.202** [-0.535 to +0.131] | -2.4 to +2.9 pp | yes | — | +1.006 → +0.529 (47%) | After a riding fastball up, a 12-6 curve or a drop/split changeup below the zone gets 1.4 more balls per 100 (the range includes zero). |
| S9 base: 0-0 breaking ball called strike -> 0-1 pitch | 78,699 | whiffs +1.4 pp; in play +0.00 runs/100 BIP | **-0.165** [-0.319 to -0.010] | +1.0 to +1.9 pp | yes | +0.209 (2022 +0.265, 2023 +0.153) | +0.040 → +0.134 (-236%) | After a 0-0 breaking ball taken for a called strike, the 0-1 pitch gets 1.4 more whiffs per 100. |
| S3 bonus: run -> fade CH, rides -> drop CH | 6,536 | called strikes +1.2 pp; in play -0.32 runs/100 BIP | **-0.106** [-0.709 to +0.497] | +0.1 to +2.4 pp | yes | — | +0.115 → +0.174 (-52%) | After a running fastball (a riding one), a fading (a dropping) changeup gets 1.2 more called strikes per 100. |
| S7 base: FB high in zone, 2 strikes -> FB chase up | 3,990 | fouls +0.5 pp; in play -0.43 runs/100 BIP | **-0.046** [-0.130 to +0.038] | +0.09 to +0.9 pp | no | — | +0.061 → +0.302 (-393%) | With two strikes, after a fastball high in the zone, a fastball above the zone gets 0.5 more fouls per 100. |
| S7 bonus: riding FB high -> riding FB chase up | 477 | balls +1.0 pp; in play +1.19 runs/100 BIP | **-0.031** [-0.302 to +0.239] | -1.3 to +1.5 pp ⚑ | no | — | +1.145 → +0.994 (13%) | With two strikes, after a riding fastball high in the zone, another riding fastball above the zone gets 1.0 more balls per 100 (the range includes zero). |
| S2 base: FB in -> off-speed strike | 53,944 | called strikes +0.5 pp; in play +0.01 runs/100 BIP | **-0.023** [-0.064 to +0.018] | +0.3 to +0.6 pp | yes | — | +0.179 → +0.235 (-31%) | After a fastball in, an off-speed strike gets 0.5 more called strikes per 100. |
| S1 base: FB up -> off-speed strike | 73,209 | called strikes +0.6 pp; in play +0.08 runs/100 BIP | **-0.001** [-0.045 to +0.042] | +0.4 to +0.7 pp | yes | — | +0.182 → +0.243 (-33%) | After a fastball up, an off-speed strike gets 0.6 more called strikes per 100. |
| S1 bonus: FB rides up -> 12-6 CB / drop or split CH strike | 1,182 | whiffs +1.1 pp; in play +0.48 runs/100 BIP | **+0.055** [-0.295 to +0.405] | +0.3 to +2.0 pp | no | — | +0.472 → +0.546 (-16%) | After a riding fastball up, a 12-6 curve or a drop/split changeup for a strike gets 1.1 more whiffs per 100. |
| S3 base: fastball -> changeup | 182,707 | whiffs **HS -0.4** [pro -2.7] pp; in play -0.20 runs/100 BIP | **+0.062** (HS) [-0.114 to +0.238] | -3.0 to -2.3 pp | yes | -0.035 (2022 +0.001, 2023 -0.072) | -0.330 → -0.240 (27%) | After a fastball, a changeup gets 0.4 fewer whiffs per 100 (HS number). |
| S2 bonus: run/cut in -> sweeper/fade chase_away | 364 | balls +2.2 pp; in play +0.49 runs/100 BIP | **+0.079** [-0.312 to +0.469] | -1.4 to +2.7 pp ⚑ | no | — | +1.152 → +1.629 (-41%) | After a running fastball in (a hard cutter in to an opposite-side hitter), a sweeper (a fading changeup) off the outer edge gets 2.2 more balls per 100 (the range includes zero). |
| S2 base: FB in -> off-speed chase_away | 16,835 | called strikes -0.2 pp; in play +0.07 runs/100 BIP | **+0.139** [+0.086 to +0.192] | -0.2 to -0.1 pp | no | — | -0.466 → -0.301 (35%) | After a fastball in, an off-speed pitch off the outer edge gets 0.2 fewer called strikes per 100. |
| S1 base: FB up -> off-speed chase_down | 60,976 | called strikes -0.04 pp; in play +0.45 runs/100 BIP | **+0.344** [+0.297 to +0.391] | -0.06 to -0.01 pp | yes | — | -0.301 → -0.165 (45%) | After a fastball up, an off-speed pitch below the zone gets 0.04 fewer called strikes per 100. |
| S4 bonus: two off-speed -> riding FB | 15,463 | balls +1.7 pp; in play +0.81 runs/100 BIP | **+0.364** [-0.175 to +0.903] | -0.7 to +4.1 pp | no | — | +0.167 → +0.117 (30%) | After two off-speed pitches in a row, a riding fastball gets 1.7 more balls per 100 (the range includes zero). |
| S4 base: two off-speed -> fastball | 185,211 | fouls **HS -0.2** [pro -1.4] pp; in play -0.16 runs/100 BIP | **+0.435** (HS) [+0.263 to +0.606] | -1.9 to -1.0 pp | yes | -0.015 (2022 -0.058, 2023 +0.028) | -0.174 → -0.106 (39%) | After two off-speed pitches in a row, a fastball gets 0.2 fewer fouls per 100 (HS number). |
| S2 bonus: run/cut in -> sweeper/fade strike | 706 | whiffs -1.2 pp; in play +0.90 runs/100 BIP | **+0.475** [+0.111 to +0.839] | -1.9 to +0.02 pp | no | — | -0.725 → -0.782 (-8%) | After a running fastball in (a hard cutter in to an opposite-side hitter), a sweeper (a fading changeup) for a strike gets 1.2 fewer whiffs per 100 (the range includes zero). |

## Part B: platoon (each tag vs the typical pitch of its kind)

| Term | Pitches | Main effect (aimed) | 90% range | Held up? | In play, runs/100 BIP (aimed) [90%] |
|---|---|---|---|---|---|
| Platoon: FB rides, same side | 70,776 | called strikes +1.4 pp | +0.4 to +2.4 | yes | +0.14 [-1.34 to +1.62] |
| Platoon: FB rides, opposite side | 76,162 | called strikes +1.9 pp | +0.9 to +2.9 | yes | -0.27 [-1.69 to +1.14] |
| Platoon: FB runs, same side | 84,021 | balls -13.1 pp | -15.0 to -11.1 | yes | -0.03 [-1.27 to +1.22] |
| Platoon: FB runs, opposite side | 111,964 | balls in play -4.5 pp | -5.1 to -4.0 | yes | +1.66 [+0.39 to +2.93] |
| Platoon: FB cuts, same side | 26,472 | fouls +4.6 pp | +2.5 to +6.7 | yes | -0.42 [-2.50 to +1.66] |
| Platoon: FB cuts, opposite side | 35,191 | balls -13.5 pp | -17.5 to -9.2 | yes | -3.00 [-4.70 to -1.30] |
| Platoon: FB straight, same side | 44,326 | balls -3.7 pp | -5.9 to -1.6 | yes | -0.63 [-2.34 to +1.08] |
| Platoon: FB straight, opposite side | 57,850 | balls -4.5 pp | -6.9 to -2.2 | yes | +0.31 [-1.21 to +1.83] |
| Platoon: SI run, same side | 17,099 | balls -6.2 pp | -8.9 to -3.4 | yes | +0.68 [-1.41 to +2.78] |
| Platoon: SI run, opposite side | 11,298 | balls -8.0 pp | -11.2 to -4.7 | yes | +0.75 [-2.24 to +3.74] |
| Platoon: SI drop, same side | 55,779 | balls in play -3.3 pp | -4.2 to -2.4 | yes | +0.18 [-1.09 to +1.45] |
| Platoon: SI drop, opposite side | 41,371 | whiffs -1.6 pp | -2.0 to -1.2 | yes | -1.99 [-3.62 to -0.36] |
| Platoon: SI two-seam, same side | 75,268 | balls in play +2.0 pp | +1.0 to +2.9 | yes | +0.48 [-0.74 to +1.69] |
| Platoon: SI two-seam, opposite side | 69,136 | whiffs +1.5 pp | +1.0 to +2.1 | yes | +0.19 [-1.33 to +1.72] |
| Platoon: FC hard, same side | 34,522 | balls -7.0 pp | -9.0 to -4.9 | no | -1.45 [-3.71 to +0.80] |
| Platoon: FC hard, opposite side | 48,427 | balls -4.6 pp | -6.3 to -2.9 | no | -1.65 [-3.55 to +0.25] |
| Platoon: FC big, same side | 16,987 | balls -10.6 pp | -14.0 to -7.1 | yes | +1.61 [-1.79 to +5.02] |
| Platoon: FC big, opposite side | 9,431 | balls -4.1 pp | -7.6 to -0.7 | yes | +0.32 [-3.27 to +3.91] |
| Platoon: FC ride, same side | 3,550 | balls -13.9 pp | -20.1 to -6.6 | no | +4.04 [-2.65 to +10.72] |
| Platoon: FC ride, opposite side | 4,061 | whiffs +2.4 pp | -0.7 to +6.2 | no | +0.08 [-4.82 to +4.99] |
| Platoon: SL gyro, same side | 88,543 | balls -4.1 pp | -6.0 to -2.2 | yes | -6.25 [-24.36 to +11.86] |
| Platoon: SL gyro, opposite side | 55,616 | called strikes -2.9 pp | -3.8 to -2.0 | yes | +1.48 [-18.03 to +20.98] |
| Platoon: SL tight, same side | 220,857 | balls -5.3 pp | -6.5 to -4.1 | yes | -5.91 [-23.98 to +12.17] |
| Platoon: SL tight, opposite side | 125,526 | balls -4.3 pp | -5.3 to -3.2 | yes | +1.04 [-18.42 to +20.50] |
| Platoon: SL sweeper, same side | 127,388 | balls -11.3 pp | -12.7 to -9.8 | yes | -7.24 [-25.35 to +10.87] |
| Platoon: SL sweeper, opposite side | 68,718 | balls -12.4 pp | -13.8 to -11.0 | yes | +0.32 [-19.17 to +19.80] |
| Platoon: SL slurve, same side | 7,145 | whiffs -8.0 pp | -9.8 to -5.8 | yes | -5.34 [-24.03 to +13.36] |
| Platoon: SL slurve, opposite side | 5,619 | fouls -6.5 pp | -8.6 to -4.1 | yes | -0.04 [-20.01 to +19.93] |
| Platoon: CB 12-6, same side | 23,360 | whiffs -3.9 pp | -4.9 to -2.8 | yes | -3.69 [-6.87 to -0.50] |
| Platoon: CB 12-6, opposite side | 33,121 | balls in play +1.7 pp | +0.5 to +3.0 | yes | -0.98 [-3.94 to +1.98] |
| Platoon: CB sweeping, same side | 60,476 | balls -6.7 pp | -8.3 to -5.2 | yes | -0.46 [-3.18 to +2.26] |
| Platoon: CB sweeping, opposite side | 66,890 | balls -7.4 pp | -9.0 to -5.7 | yes | +0.30 [-2.20 to +2.80] |
| Platoon: CB power, same side | 731 | balls -10.8 pp | -21.8 to +1.1 | yes | -8.52 [-25.61 to +8.57] |
| Platoon: CB power, opposite side | 957 | balls +12.9 pp | +5.1 to +17.2 | no | -2.09 [-15.49 to +11.31] |
| Platoon: CB slow, same side | 17,398 | balls in play -4.5 pp | -5.6 to -3.3 | yes | -2.69 [-6.21 to +0.84] |
| Platoon: CB slow, opposite side | 30,965 | balls in play -3.1 pp | -4.1 to -2.0 | yes | -3.44 [-6.58 to -0.30] |
| Platoon: CH fade, same side | 27,682 | balls -6.7 pp | -8.6 to -4.7 | yes | +1.40 [-1.01 to +3.80] |
| Platoon: CH fade, opposite side | 106,736 | balls -6.4 pp | -8.4 to -4.4 | yes | -0.60 [-2.58 to +1.38] |
| Platoon: CH drop, same side | 17,137 | balls -7.8 pp | -10.6 to -4.9 | yes | -2.26 [-5.12 to +0.61] |
| Platoon: CH drop, opposite side | 35,272 | balls -8.7 pp | -12.2 to -5.3 | yes | -2.38 [-5.03 to +0.28] |
| Platoon: CH split, same side | 11,356 | called strikes +2.1 pp | +0.5 to +3.9 | yes | +0.99 [-2.77 to +4.76] |
| Platoon: CH split, opposite side | 21,019 | balls -7.7 pp | -12.5 to -2.9 | yes | -1.44 [-4.67 to +1.78] |
| Platoon: CH firm, same side | 9,954 | balls -10.8 pp | -14.2 to -7.4 | yes | -3.44 [-6.76 to -0.13] |
| Platoon: CH firm, opposite side | 25,129 | balls -6.9 pp | -10.7 to -3.3 | yes | -2.31 [-5.20 to +0.58] |

## Part B: location, intent strike (each tag vs the typical pitch of its kind)

| Term | Pitches | Main effect (aimed) | 90% range | Held up? | In play, runs/100 BIP (aimed) [90%] |
|---|---|---|---|---|---|
| Location: FB rides, strike up | 30,309 | called strikes -0.7 pp | -0.9 to -0.4 | yes | -0.15 [-0.44 to +0.14] |
| Location: FB rides, strike down | 17,319 | called strikes +0.6 pp | +0.3 to +1.0 | yes | -0.10 [-0.45 to +0.26] |
| Location: FB rides, strike in | 20,605 | fouls +1.1 pp | +0.7 to +1.5 | no | +0.34 [+0.01 to +0.68] |
| Location: FB rides, strike away | 25,936 | fouls +0.5 pp | +0.2 to +0.9 | no | -0.16 [-0.51 to +0.20] |
| Location: FB runs, strike up | 39,804 | balls +0.6 pp | +0.4 to +0.7 | yes | -0.24 [-0.50 to +0.02] |
| Location: FB runs, strike down | 23,026 | fouls +0.8 pp | +0.5 to +1.1 | yes | -0.28 [-0.58 to +0.02] |
| Location: FB runs, strike in | 29,418 | called strikes +1.3 pp | +0.9 to +1.7 | yes | +0.02 [-0.27 to +0.31] |
| Location: FB runs, strike away | 34,456 | balls +0.4 pp | +0.3 to +0.6 | yes | -0.04 [-0.35 to +0.28] |
| Location: FB cuts, strike up | 12,037 | balls +0.4 pp | +0.2 to +0.7 | no | +0.04 [-0.34 to +0.41] |
| Location: FB cuts, strike down | 7,577 | balls +0.5 pp | +0.2 to +0.8 | yes | -0.24 [-0.69 to +0.21] |
| Location: FB cuts, strike in | 9,191 | balls in play +1.7 pp | +1.0 to +2.3 ⚑ | yes | +0.40 [-0.01 to +0.82] |
| Location: FB cuts, strike away | 10,191 | whiffs -0.2 pp | -0.5 to +0.09 | no | -0.22 [-0.68 to +0.24] |
| Location: FB straight, strike up | 19,875 | balls +0.2 pp | +0.04 to +0.4 | yes | +0.13 [-0.20 to +0.46] |
| Location: FB straight, strike down | 11,929 | fouls +0.4 pp | +0.00 to +0.8 | yes | -0.09 [-0.47 to +0.29] |
| Location: FB straight, strike in | 14,842 | balls +0.1 pp | -0.02 to +0.3 | yes | -0.04 [-0.40 to +0.32] |
| Location: FB straight, strike away | 17,451 | balls +0.3 pp | +0.09 to +0.5 | yes | +0.36 [-0.05 to +0.77] |
| Location: SI run, strike up | 3,250 | balls +0.4 pp | +0.07 to +0.9 | yes | -0.06 [-0.70 to +0.58] |
| Location: SI run, strike down | 5,712 | balls +0.2 pp | -0.04 to +0.5 | yes | -0.03 [-0.51 to +0.45] |
| Location: SI run, strike in | 5,156 | called strikes -0.8 pp | -1.8 to +0.2 | no | -0.39 [-0.93 to +0.16] |
| Location: SI run, strike away | 4,398 | balls +0.3 pp | -0.06 to +0.7 | yes | +0.05 [-0.60 to +0.71] |
| Location: SI drop, strike up | 9,936 | called strikes +1.6 pp | +1.2 to +2.0 | yes | +0.08 [-0.33 to +0.50] |
| Location: SI drop, strike down | 20,618 | balls -0.4 pp | -0.5 to -0.3 | no | -0.18 [-0.46 to +0.11] |
| Location: SI drop, strike in | 16,575 | called strikes +1.3 pp | +0.9 to +1.7 | yes | +0.22 [-0.11 to +0.54] |
| Location: SI drop, strike away | 16,009 | balls +0.5 pp | +0.3 to +0.7 | yes | +0.17 [-0.21 to +0.56] |
| Location: SI two-seam, strike up | 22,102 | whiffs +0.6 pp | +0.4 to +0.8 | yes | -0.44 [-0.77 to -0.11] |
| Location: SI two-seam, strike down | 23,053 | called strikes +1.2 pp | +0.9 to +1.5 | yes | -0.01 [-0.30 to +0.28] |
| Location: SI two-seam, strike in | 23,548 | balls in play +0.8 pp | +0.4 to +1.1 | yes | +0.00 [-0.30 to +0.31] |
| Location: SI two-seam, strike away | 23,085 | called strikes +1.1 pp | +0.8 to +1.4 | yes | +0.31 [-0.06 to +0.68] |
| Location: FC hard, strike up | 13,495 | fouls +1.4 pp | +0.9 to +1.8 | no | +0.06 [-0.42 to +0.54] |
| Location: FC hard, strike down | 11,521 | called strikes +1.9 pp | +1.4 to +2.3 | yes | +0.04 [-0.39 to +0.47] |
| Location: FC hard, strike in | 12,869 | balls in play +1.4 pp | +0.9 to +1.9 | yes | -0.30 [-0.79 to +0.18] |
| Location: FC hard, strike away | 13,677 | called strikes +1.3 pp | +0.8 to +1.7 | yes | +0.25 [-0.25 to +0.76] |
| Location: FC big, strike up | 2,782 | called strikes +2.3 pp | +1.4 to +3.0 | yes | -0.65 [-1.52 to +0.22] |
| Location: FC big, strike down | 4,658 | whiffs +1.1 pp | +0.5 to +1.7 | yes | -0.36 [-1.01 to +0.30] |
| Location: FC big, strike in | 2,983 | fouls +2.3 pp | +1.4 to +3.1 | yes | +0.77 [-0.10 to +1.64] |
| Location: FC big, strike away | 4,622 | balls in play +1.5 pp | +0.7 to +2.2 | yes | -0.28 [-1.02 to +0.46] |
| Location: FC ride, strike up | 991 | balls in play +2.2 pp | +0.8 to +3.5 ⚑ | no | -0.97 [-2.27 to +0.32] |
| Location: FC ride, strike down | 1,376 | whiffs -0.7 pp | -1.2 to -0.03 | no | -0.62 [-1.72 to +0.47] |
| Location: FC ride, strike in | 999 | fouls +2.2 pp | +0.6 to +3.4 | yes | +0.41 [-0.99 to +1.81] |
| Location: FC ride, strike away | 1,558 | fouls -1.5 pp | -2.5 to -0.2 | no | -0.80 [-2.05 to +0.45] |
| Location: SL gyro, strike up | 12,525 | called strikes +0.6 pp | +0.2 to +1.0 | yes | +0.32 [-3.87 to +4.51] |
| Location: SL gyro, strike down | 26,604 | balls in play -0.7 pp | -1.0 to -0.3 | no | -0.57 [-3.98 to +2.84] |
| Location: SL gyro, strike in | 15,352 | called strikes +0.9 pp | +0.5 to +1.3 | yes | -2.06 [-7.51 to +3.40] |
| Location: SL gyro, strike away | 22,837 | called strikes +0.9 pp | +0.6 to +1.2 | yes | +1.50 [-3.24 to +6.24] |
| Location: SL tight, strike up | 30,002 | whiffs +0.4 pp | +0.3 to +0.6 | yes | +0.01 [-4.18 to +4.19] |
| Location: SL tight, strike down | 64,824 | balls +0.07 pp | +0.01 to +0.1 | yes | -0.36 [-3.77 to +3.04] |
| Location: SL tight, strike in | 37,135 | balls in play +0.6 pp | +0.3 to +0.8 | no | -2.10 [-7.54 to +3.35] |
| Location: SL tight, strike away | 56,501 | called strikes +0.5 pp | +0.3 to +0.7 | yes | +1.26 [-3.47 to +5.99] |
| Location: SL sweeper, strike up | 16,681 | balls in play +1.0 pp | +0.7 to +1.3 | yes | +0.20 [-3.99 to +4.39] |
| Location: SL sweeper, strike down | 35,355 | whiffs -0.4 pp | -0.5 to -0.2 | yes | -0.21 [-3.62 to +3.21] |
| Location: SL sweeper, strike in | 20,524 | balls +0.2 pp | +0.05 to +0.3 | no | -2.10 [-7.56 to +3.35] |
| Location: SL sweeper, strike away | 32,751 | called strikes -0.9 pp | -1.2 to -0.6 | yes | +1.18 [-3.56 to +5.91] |
| Location: SL slurve, strike up | 1,028 | fouls -1.0 pp | -1.8 to -0.04 | no | +1.02 [-3.36 to +5.40] |
| Location: SL slurve, strike down | 2,216 | balls +0.3 pp | -0.04 to +0.7 | no | +0.47 [-3.05 to +3.99] |
| Location: SL slurve, strike in | 1,360 | fouls +1.7 pp | +0.5 to +2.7 | no | -1.78 [-7.35 to +3.79] |
| Location: SL slurve, strike away | 1,799 | fouls +0.6 pp | -0.2 to +1.5 | no | +0.87 [-3.94 to +5.69] |
| Location: CB 12-6, strike up | 4,935 | balls +0.2 pp | -0.05 to +0.5 | yes | -0.01 [-0.77 to +0.75] |
| Location: CB 12-6, strike down | 9,929 | balls +0.2 pp | +0.07 to +0.4 | no | +0.43 [-0.08 to +0.93] |
| Location: CB 12-6, strike in | 6,127 | called strikes +0.7 pp | +0.1 to +1.2 | yes | +0.06 [-0.61 to +0.73] |
| Location: CB 12-6, strike away | 7,558 | called strikes +0.9 pp | +0.4 to +1.2 | no | +0.31 [-0.23 to +0.85] |
| Location: CB sweeping, strike up | 10,331 | called strikes +0.9 pp | +0.6 to +1.1 | yes | -0.41 [-1.09 to +0.26] |
| Location: CB sweeping, strike down | 23,838 | called strikes +0.8 pp | +0.4 to +1.1 | yes | +0.14 [-0.28 to +0.56] |
| Location: CB sweeping, strike in | 13,923 | called strikes +0.5 pp | +0.2 to +0.9 | yes | +0.17 [-0.41 to +0.75] |
| Location: CB sweeping, strike away | 19,388 | balls +0.10 pp | -0.02 to +0.2 | yes | +0.06 [-0.39 to +0.52] |
| Location: CB power, strike up | 105 | whiffs -0.8 pp | -1.0 to -0.08 | no | +4.77 [+0.55 to +8.99] |
| Location: CB power, strike down | 339 | balls -0.4 pp | -0.6 to +0.1 | no | +0.75 [-1.26 to +2.76] |
| Location: CB power, strike in | 187 | whiffs +0.7 pp | -0.7 to +2.7 | yes | -0.10 [-2.70 to +2.50] |
| Location: CB power, strike away | 200 | called strikes -2.0 pp | -5.3 to +1.9 | no | +2.02 [-0.10 to +4.14] |
| Location: CB slow, strike up | 4,221 | called strikes +0.8 pp | +0.4 to +1.1 | no | +0.13 [-0.72 to +0.97] |
| Location: CB slow, strike down | 8,516 | whiffs +0.6 pp | +0.3 to +1.0 | no | +0.85 [+0.31 to +1.40] |
| Location: CB slow, strike in | 5,272 | called strikes +0.9 pp | +0.3 to +1.3 | no | +1.08 [+0.32 to +1.85] |
| Location: CB slow, strike away | 6,836 | balls in play +0.6 pp | +0.1 to +1.0 | yes | -0.17 [-0.74 to +0.39] |
| Location: CH fade, strike up | 8,223 | balls in play +1.3 pp | +0.8 to +1.9 | yes | +0.14 [-0.44 to +0.72] |
| Location: CH fade, strike down | 26,760 | balls +0.5 pp | +0.3 to +0.6 | yes | -0.02 [-0.37 to +0.34] |
| Location: CH fade, strike in | 10,848 | balls -0.3 pp | -0.4 to -0.1 | no | -0.65 [-1.28 to -0.01] |
| Location: CH fade, strike away | 23,191 | called strikes -0.5 pp | -0.9 to -0.1 | yes | -0.33 [-0.71 to +0.05] |
| Location: CH drop, strike up | 2,456 | called strikes +1.8 pp | +0.9 to +2.6 | no | +0.30 [-0.56 to +1.15] |
| Location: CH drop, strike down | 10,826 | called strikes -0.7 pp | -1.1 to -0.2 | no | +0.47 [-0.01 to +0.95] |
| Location: CH drop, strike in | 4,682 | called strikes +1.1 pp | +0.3 to +1.9 | yes | -0.36 [-1.18 to +0.46] |
| Location: CH drop, strike away | 7,772 | balls +0.4 pp | +0.2 to +0.7 | no | +0.40 [-0.12 to +0.92] |
| Location: CH split, strike up | 1,629 | called strikes +1.2 pp | +0.05 to +2.2 | yes | -0.33 [-1.35 to +0.68] |
| Location: CH split, strike down | 6,625 | called strikes -1.0 pp | -1.5 to -0.4 | yes | +0.05 [-0.55 to +0.64] |
| Location: CH split, strike in | 3,094 | fouls +2.1 pp | +1.2 to +2.9 | yes | -0.74 [-1.68 to +0.21] |
| Location: CH split, strike away | 4,580 | called strikes +1.4 pp | +0.5 to +2.2 | yes | -0.07 [-0.68 to +0.54] |
| Location: CH firm, strike up | 1,732 | whiffs +1.4 pp | +0.8 to +2.1 | yes | -0.52 [-1.41 to +0.37] |
| Location: CH firm, strike down | 7,205 | balls +0.4 pp | +0.1 to +0.8 | yes | +0.19 [-0.33 to +0.71] |
| Location: CH firm, strike in | 3,095 | balls -0.2 pp | -0.5 to +0.10 | no | -0.44 [-1.31 to +0.43] |
| Location: CH firm, strike away | 5,374 | called strikes +0.7 pp | -0.04 to +1.5 | yes | +0.38 [-0.19 to +0.95] |

## Part B: chase (each tag vs the typical pitch of its kind)

| Term | Pitches | Main effect (aimed) | 90% range | Held up? | In play, runs/100 BIP (aimed) [90%] |
|---|---|---|---|---|---|
| Chase: FB rides, chase_up | 35,148 | balls in play +0.7 pp | +0.4 to +1.0 | yes | -1.73 [-3.25 to -0.21] |
| Chase: FB rides, chase_down | 10,876 | balls +0.7 pp | -0.7 to +1.1 ⚑ | no | -0.37 [-3.20 to +2.45] |
| Chase: FB rides, chase_away | 13,629 | balls in play +0.3 pp | +0.03 to +0.7 | yes | -0.58 [-2.01 to +0.85] |
| Chase: FB runs, chase_up | 40,235 | called strikes +0.5 pp | +0.3 to +0.7 | yes | -0.60 [-2.08 to +0.87] |
| Chase: FB runs, chase_down | 13,103 | balls +1.1 pp | +0.4 to +1.2 ⚑ | yes | +2.41 [-0.09 to +4.92] |
| Chase: FB runs, chase_away | 21,898 | balls +1.6 pp | +1.0 to +1.9 | yes | +0.22 [-1.15 to +1.59] |
| Chase: FB cuts, chase_up | 13,529 | balls in play -1.4 pp | -1.7 to -0.9 | yes | +0.83 [-1.53 to +3.20] |
| Chase: FB cuts, chase_down | 5,177 | balls in play -1.0 pp | -1.4 to -0.5 | yes | +0.78 [-2.92 to +4.48] |
| Chase: FB cuts, chase_away | 5,856 | balls +2.4 pp | at bound (±5) | yes | +0.07 [-1.98 to +2.11] |
| Chase: FB straight, chase_up | 21,344 | balls in play -1.1 pp | -1.3 to -0.7 | yes | -0.81 [-2.92 to +1.30] |
| Chase: FB straight, chase_down | 7,345 | whiffs +0.8 pp | +0.4 to +1.4 | yes | +0.18 [-2.98 to +3.33] |
| Chase: FB straight, chase_away | 11,678 | balls +0.5 pp | -0.2 to +1.1 | yes | +0.59 [-1.35 to +2.53] |
| Chase: SI run, chase_up | 1,994 | whiffs -1.7 pp | -2.4 to -0.7 | no | -0.80 [-6.04 to +4.44] |
| Chase: SI run, chase_down | 3,771 | balls +0.5 pp | -2.1 to +1.7 | yes | -1.18 [-5.09 to +2.72] |
| Chase: SI run, chase_away | 3,180 | balls +1.3 pp | +0.2 to +1.9 | yes | -1.90 [-4.29 to +0.49] |
| Chase: SI drop, chase_up | 5,475 | whiffs -2.0 pp | -2.3 to -1.5 | yes | -2.48 [-6.58 to +1.63] |
| Chase: SI drop, chase_down | 14,556 | fouls +2.2 pp | +1.5 to +3.0 | yes | +1.12 [-0.95 to +3.18] |
| Chase: SI drop, chase_away | 11,847 | balls +0.5 pp | -0.2 to +1.0 | yes | +0.73 [-0.85 to +2.31] |
| Chase: SI two-seam, chase_up | 20,846 | balls +1.6 pp | +1.0 to +2.2 | yes | +0.11 [-2.39 to +2.61] |
| Chase: SI two-seam, chase_down | 17,320 | whiffs -1.8 pp | -2.2 to -1.5 | yes | +1.49 [-0.69 to +3.67] |
| Chase: SI two-seam, chase_away | 14,480 | balls +1.0 pp | +0.4 to +1.4 | yes | +1.10 [-0.47 to +2.68] |
| Chase: FC hard, chase_up | 10,780 | balls +2.9 pp | +2.2 to +3.3 | yes | -0.20 [-3.86 to +3.47] |
| Chase: FC hard, chase_down | 10,314 | balls +1.6 pp | +0.6 to +2.4 | yes | +2.02 [-0.96 to +4.99] |
| Chase: FC hard, chase_away | 9,899 | balls +2.1 pp | +1.4 to +2.6 | yes | +0.48 [-1.30 to +2.27] |
| Chase: FC big, chase_up | 2,034 | whiffs -2.1 pp | -3.3 to -0.4 | yes | -1.77 [-8.93 to +5.38] |
| Chase: FC big, chase_down | 7,436 | whiffs +6.8 pp | +4.5 to +9.1 | yes | +2.11 [-1.66 to +5.88] |
| Chase: FC big, chase_away | 3,113 | balls +2.7 pp | +1.1 to +3.6 | yes | -1.57 [-4.06 to +0.92] |
| Chase: FC ride, chase_up | 582 | balls +3.8 pp | at bound (±5) | no | +6.39 [-6.10 to +18.89] |
| Chase: FC ride, chase_down | 1,278 | whiffs -5.3 pp | -7.2 to -2.3 | yes | +5.71 [-1.87 to +13.28] |
| Chase: FC ride, chase_away | 1,084 | whiffs -4.7 pp | -5.4 to -2.5 | no | -1.67 [-5.72 to +2.39] |
| Chase: SL gyro, chase_up | 8,783 | balls +1.8 pp | +0.7 to +2.1 ⚑ | no | +16.87 [+4.40 to +29.33] |
| Chase: SL gyro, chase_down | 49,700 | balls in play -0.5 pp | -0.7 to -0.3 | yes | -3.96 [-29.37 to +21.45] |
| Chase: SL gyro, chase_away | 15,504 | called strikes +0.9 pp | +0.5 to +1.3 | yes | +0.37 [-10.43 to +11.16] |
| Chase: SL tight, chase_up | 19,385 | balls +1.4 pp | +1.0 to +1.7 | yes | +21.07 [+8.97 to +33.17] |
| Chase: SL tight, chase_down | 113,065 | balls in play -0.3 pp | -0.5 to -0.08 | yes | -2.60 [-27.98 to +22.78] |
| Chase: SL tight, chase_away | 41,682 | called strikes +0.5 pp | +0.2 to +0.7 | yes | +0.74 [-10.04 to +11.52] |
| Chase: SL sweeper, chase_up | 10,442 | balls in play +1.8 pp | +1.2 to +2.4 | yes | +20.40 [+8.08 to +32.72] |
| Chase: SL sweeper, chase_down | 56,571 | balls in play +1.3 pp | +1.0 to +1.7 | no | -0.94 [-26.36 to +24.49] |
| Chase: SL sweeper, chase_away | 31,609 | balls in play +1.1 pp | +0.6 to +1.6 | no | +0.99 [-9.79 to +11.78] |
| Chase: SL slurve, chase_up | 836 | whiffs -1.7 pp | -2.7 to -0.00 ⚑ | yes | +23.68 [+6.50 to +40.85] |
| Chase: SL slurve, chase_down | 4,623 | whiffs +7.9 pp | +4.4 to +11.1 | yes | -1.18 [-26.93 to +24.56] |
| Chase: SL slurve, chase_away | 1,348 | called strikes -1.1 pp | -1.8 to +0.3 | yes | +0.34 [-10.92 to +11.60] |
| Chase: CB 12-6, chase_up | 5,052 | balls +0.9 pp | at bound (±5) | yes | -1.74 [-12.41 to +8.93] |
| Chase: CB 12-6, chase_down | 21,877 | balls +2.6 pp | +1.7 to +3.3 | no | +0.56 [-2.25 to +3.37] |
| Chase: CB 12-6, chase_away | 3,761 | balls +2.5 pp | +1.7 to +2.7 | yes | +2.89 [+0.36 to +5.42] |
| Chase: CB sweeping, chase_up | 8,674 | balls +0.6 pp | +0.03 to +0.9 | yes | -6.34 [-15.33 to +2.66] |
| Chase: CB sweeping, chase_down | 42,647 | called strikes +0.3 pp | +0.1 to +0.4 | yes | +0.02 [-2.33 to +2.36] |
| Chase: CB sweeping, chase_away | 14,116 | balls +0.8 pp | +0.2 to +1.2 | yes | -0.42 [-2.40 to +1.55] |
| Chase: CB power, chase_up | 109 | balls in play -1.0 pp | -1.2 to +0.04 ⚑ | no | -30.45 [-54.08 to -6.81] |
| Chase: CB power, chase_down | 652 | called strikes -0.4 pp | -0.6 to +0.4 | no | +10.97 [-1.45 to +23.39] |
| Chase: CB power, chase_away | 148 | called strikes -3.5 pp | -3.6 to -2.7 | no | +0.84 [-9.03 to +10.72] |
| Chase: CB slow, chase_up | 4,517 | balls +0.7 pp | -2.2 to +0.9 ⚑ | yes | -1.70 [-11.57 to +8.18] |
| Chase: CB slow, chase_down | 16,855 | balls in play +1.0 pp | +0.4 to +1.6 | yes | +0.98 [-2.01 to +3.97] |
| Chase: CB slow, chase_away | 4,298 | balls +1.2 pp | +0.3 to +1.8 | yes | +1.13 [-1.43 to +3.68] |
| Chase: CH fade, chase_up | 7,791 | balls +0.9 pp | +0.5 to +1.1 | yes | -0.78 [-5.86 to +4.31] |
| Chase: CH fade, chase_down | 45,175 | balls +1.6 pp | +0.6 to +2.5 | yes | -0.63 [-2.34 to +1.07] |
| Chase: CH fade, chase_away | 22,413 | balls -0.4 pp | -1.5 to +0.5 | no | +0.06 [-1.10 to +1.23] |
| Chase: CH drop, chase_up | 2,122 | balls +0.9 pp | -0.02 to +1.4 ⚑ | yes | +0.64 [-7.99 to +9.27] |
| Chase: CH drop, chase_down | 20,324 | whiffs +5.7 pp | +3.8 to +7.6 | yes | +0.13 [-2.07 to +2.33] |
| Chase: CH drop, chase_away | 7,475 | fouls -0.3 pp | -1.4 to +0.8 | no | +1.46 [-0.16 to +3.08] |
| Chase: CH split, chase_up | 1,447 | balls in play -1.1 pp | -1.6 to -0.3 | yes | +11.31 [-2.02 to +24.64] |
| Chase: CH split, chase_down | 12,953 | called strikes -0.4 pp | -0.5 to -0.2 | yes | -2.47 [-5.20 to +0.25] |
| Chase: CH split, chase_away | 3,992 | fouls -1.9 pp | -3.0 to -0.5 | yes | +1.34 [-0.89 to +3.57] |
| Chase: CH firm, chase_up | 1,639 | balls +1.0 pp | +0.03 to +1.4 ⚑ | yes | -6.78 [-14.86 to +1.30] |
| Chase: CH firm, chase_down | 12,886 | balls in play -1.3 pp | -2.1 to -0.2 | yes | -0.01 [-2.51 to +2.49] |
| Chase: CH firm, chase_away | 5,235 | balls +3.0 pp | +1.7 to +3.8 | no | -0.14 [-1.92 to +1.63] |

## Part B: front door / back door (setup 8), read from the base cells

| Door | Side | Pitches (third vs middle) | ball | hbp | called | whiff | foul | in play | Main (aimed) [90%] | In play, runs/100 BIP (aimed) [90%] | Held up? |
|---|---|---|---|---|---|---|---|---|---|---|---|
| front door | opposite | 10,874 vs 13,849 | +5.1 | +0.01 | +22.4 | -4.8 | -11.4 | -11.4 | balls +1.0 [+1.0 to +1.1] | -0.31 [-0.69 to +0.07] | yes |
| front door | same | 21,127 vs 20,117 | -0.2 | -0.00 | -10.1 | +0.06 | +5.1 | +5.1 | called strikes -2.1 [-2.2 to -1.9] | -0.77 [-0.99 to -0.55] | yes |
| back door | opposite | 19,791 vs 29,346 | +5.0 | +0.00 | +20.0 | -1.3 | -9.9 | -13.7 | balls +0.9 [+0.9 to +1.0] | -0.65 [-0.90 to -0.41] | yes |
| back door | same | 52,076 vs 41,711 | +2.4 | -0.00 | +2.0 | +4.9 | -5.3 | -4.0 | balls +0.4 [+0.4 to +0.5] | -1.55 [-1.71 to -1.40] | yes |
| back door SL | opposite | 14,714 vs 21,202 | +5.0 | +0.00 | +19.4 | -1.4 | -9.9 | -13.1 | balls +0.9 [+0.8 to +0.9] | -0.87 [-1.14 to -0.60] | yes |
| back door SL | same | 42,806 vs 35,053 | +2.4 | -0.00 | +1.5 | +5.4 | -5.6 | -3.7 | balls +0.4 [+0.4 to +0.5] | -1.52 [-1.69 to -1.35] | yes |
| back door FC | opposite | 5,077 vs 8,144 | +5.1 | +0.01 | +21.5 | -0.9 | -9.9 | -15.8 | called strikes +4.4 [+4.2 to +4.6] | +0.15 [-0.41 to +0.70] | yes |
| back door FC | same | 9,270 vs 6,658 | +2.4 | -0.00 | +4.7 | +2.5 | -4.1 | -5.5 | balls +0.5 [+0.4 to +0.6] | -1.69 [-2.11 to -1.27] | yes |

## Setup 6: kind pairs

| Term | Pitches | Main effect (aimed) | 90% range | Held up? | In play, runs/100 BIP (aimed) [90%] |
|---|---|---|---|---|---|
| S6 kinds: FB -> SL | 172,224 | balls +1.9 pp | +1.0 to +2.8 | yes | +0.18 [-0.62 to +0.99] |
| S6 kinds: FB -> CB | 75,681 | balls -2.9 pp | -4.1 to -1.8 | yes | +0.07 [-1.22 to +1.36] |
| S6 kinds: SI -> SL | 80,985 | whiffs -1.6 pp | -2.3 to -0.8 | yes | -0.85 [-1.93 to +0.24] |
| S6 kinds: SI -> CB | 26,048 | balls -3.4 pp | -5.6 to -1.3 | yes | +2.67 [+0.78 to +4.56] |
| S6 kinds: FC -> SL | 17,023 | fouls +1.5 pp | -0.06 to +3.1 | no | +0.27 [-2.10 to +2.64] |
| S6 kinds: FC -> CB | 14,711 | balls -4.6 pp | -7.3 to -2.0 | yes | -0.17 [-2.40 to +2.06] |
| S6 kinds: SL -> FB | 165,446 | balls -2.9 pp | -3.8 to -2.0 | yes | +0.17 [-4.11 to +4.46] |
| S6 kinds: SL -> SI | 76,759 | balls -4.1 pp | -5.2 to -3.1 | yes | -1.01 [-5.36 to +3.33] |
| S6 kinds: SL -> FC | 13,833 | balls -4.6 pp | -7.2 to -2.0 | yes | -1.22 [-6.08 to +3.64] |
| S6 kinds: SL -> CB | 18,103 | balls -6.6 pp | -10.0 to -3.3 | yes | -2.00 [-5.17 to +1.18] |
| S6 kinds: SL -> CH | 43,464 | fouls -2.5 pp | -3.3 to -1.5 | yes | -1.92 [-3.41 to -0.42] |
| S6 kinds: CB -> FB | 76,754 | called strikes -1.7 pp | -2.1 to -1.3 | yes | +0.28 [-4.06 to +4.62] |
| S6 kinds: CB -> SI | 26,553 | balls -2.7 pp | -4.3 to -1.0 | yes | -1.38 [-5.79 to +3.03] |
| S6 kinds: CB -> FC | 14,766 | balls -5.1 pp | -7.5 to -2.7 | no | -0.00 [-4.75 to +4.75] |
| S6 kinds: CB -> SL | 22,491 | whiffs +1.2 pp | -0.7 to +3.2 | yes | -0.77 [-3.86 to +2.32] |
| S6 kinds: CB -> CH | 28,574 | balls -3.7 pp | -6.0 to -1.4 | yes | -1.14 [-2.81 to +0.53] |
| S6 kinds: CH -> FB | 106,649 | called strikes -1.9 pp | -2.2 to -1.6 | yes | +0.46 [-3.84 to +4.76] |
| S6 kinds: CH -> SI | 38,690 | balls -4.0 pp | -5.2 to -2.7 | yes | -0.25 [-4.59 to +4.10] |
| S6 kinds: CH -> FC | 17,330 | balls -6.2 pp | -8.1 to -4.2 | yes | -0.74 [-5.29 to +3.82] |
| S6 kinds: CH -> SL | 36,272 | whiffs -1.3 pp | -2.3 to -0.3 | yes | +0.00 [-1.76 to +1.76] |
| S6 kinds: CH -> CB | 16,555 | balls -5.0 pp | -7.3 to -2.8 | yes | -1.09 [-3.37 to +1.19] |

## Setup 6: tag pairs

| Term | Pitches | Main effect (aimed) | 90% range | Held up? | In play, runs/100 BIP (aimed) [90%] |
|---|---|---|---|---|---|
| S6 tags: FB rides -> SI run | 93 | balls +18.3 pp | +10.4 to +22.9 | yes | -7.09 [-17.80 to +3.62] |
| S6 tags: FB rides -> SI drop | 1 | balls in play -39.9 pp | at bound (±5) | n/a | n/a [n/a] |
| S6 tags: FB rides -> SI two-seam | 1,171 | called strikes -1.6 pp | -4.5 to +1.8 | no | -2.17 [-7.43 to +3.10] |
| S6 tags: FB rides -> FC hard | 868 | balls +4.7 pp | -1.1 to +9.8 | yes | +4.03 [-2.91 to +10.98] |
| S6 tags: FB rides -> FC big | 1,392 | balls +8.1 pp | +2.5 to +12.7 | no | +0.06 [-5.86 to +5.98] |
| S6 tags: FB rides -> FC ride | 397 | balls +6.8 pp | -1.6 to +14.1 | no | -6.31 [-14.21 to +1.60] |
| S6 tags: FB rides -> SL gyro | 4,020 | balls +1.6 pp | -2.5 to +5.3 | yes | -2.18 [-5.15 to +0.80] |
| S6 tags: FB rides -> SL tight | 12,109 | balls +1.9 pp | -0.2 to +3.8 | yes | -1.97 [-3.78 to -0.17] |
| S6 tags: FB rides -> SL sweeper | 3,536 | called strikes -1.2 pp | -2.8 to +0.7 | no | -4.42 [-7.73 to -1.11] |
| S6 tags: FB rides -> SL slurve | 352 | called strikes +2.9 pp | -1.1 to +8.4 | no | -0.76 [-16.01 to +14.49] |
| S6 tags: FB rides -> CB 12-6 | 3,984 | balls +3.7 pp | +0.3 to +6.7 | yes | +2.27 [-1.78 to +6.31] |
| S6 tags: FB rides -> CB sweeping | 3,017 | balls +5.4 pp | +1.4 to +8.8 | no | -1.42 [-4.89 to +2.06] |
| S6 tags: FB rides -> CB power | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: FB rides -> CB slow | 3,191 | called strikes +1.2 pp | -0.7 to +3.3 | no | +2.20 [-1.83 to +6.22] |
| S6 tags: FB rides -> CH fade | 6,886 | fouls -1.3 pp | -2.9 to +0.5 | no | -1.84 [-4.04 to +0.37] |
| S6 tags: FB rides -> CH split | 692 | balls in play -1.9 pp | -6.8 to +3.9 | no | +1.89 [-5.96 to +9.75] |
| S6 tags: FB rides -> CH firm | 431 | balls +11.9 pp | +4.6 to +16.9 | no | +9.54 [+1.34 to +17.75] |
| S6 tags: FB runs -> SI run | 1,389 | balls in play +1.9 pp | -3.4 to +7.3 | no | -1.91 [-5.61 to +1.78] |
| S6 tags: FB runs -> SI drop | 1,694 | balls -2.4 pp | -7.6 to +2.9 | no | +4.02 [+0.31 to +7.73] |
| S6 tags: FB runs -> SI two-seam | 1,134 | balls in play +3.2 pp | -1.0 to +7.6 | no | -4.95 [-9.45 to -0.44] |
| S6 tags: FB runs -> FC hard | 1,234 | fouls -3.7 pp | -6.8 to -0.4 | yes | +0.52 [-4.61 to +5.65] |
| S6 tags: FB runs -> FC big | 1,349 | balls +4.2 pp | -1.1 to +8.9 | yes | +1.38 [-3.93 to +6.69] |
| S6 tags: FB runs -> FC ride | 230 | fouls -6.0 pp | -14.9 to +5.0 | no | +3.83 [-6.14 to +13.80] |
| S6 tags: FB runs -> SL gyro | 8,278 | whiffs -1.4 pp | -2.8 to -0.02 | yes | -0.70 [-3.01 to +1.60] |
| S6 tags: FB runs -> SL tight | 13,989 | fouls +1.0 pp | -0.2 to +2.2 | no | +1.67 [-0.19 to +3.53] |
| S6 tags: FB runs -> SL sweeper | 5,883 | balls in play -1.8 pp | -3.7 to +0.3 | yes | +0.23 [-2.86 to +3.32] |
| S6 tags: FB runs -> SL slurve | 791 | balls -11.1 pp | -21.5 to +0.04 | no | +0.33 [-7.24 to +7.90] |
| S6 tags: FB runs -> CB 12-6 | 1,158 | balls -4.1 pp | -11.3 to +2.7 | no | +3.66 [-2.94 to +10.25] |
| S6 tags: FB runs -> CB sweeping | 6,335 | balls -1.4 pp | -4.6 to +1.8 | yes | -0.07 [-2.83 to +2.69] |
| S6 tags: FB runs -> CB power | 8 | called strikes -22.7 pp | at bound (±5) | n/a | -12.87 [-30.32 to +4.59] |
| S6 tags: FB runs -> CB slow | 1,241 | fouls -2.4 pp | -5.5 to +1.3 | yes | -2.15 [-7.64 to +3.35] |
| S6 tags: FB runs -> CH drop | 3,817 | balls +5.5 pp | +1.3 to +9.1 | no | -1.19 [-4.12 to +1.74] |
| S6 tags: FB runs -> CH split | 4,302 | whiffs -1.4 pp | -3.8 to +1.2 | no | +0.66 [-2.37 to +3.69] |
| S6 tags: FB runs -> CH firm | 683 | whiffs -2.1 pp | -5.7 to +2.3 | no | -1.03 [-7.58 to +5.52] |
| S6 tags: FB cuts -> SI run | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: FB cuts -> SI drop | 20 | balls in play -17.0 pp | -23.6 to +11.5 ⚑ | no | +52.50 [+45.75 to +59.26] |
| S6 tags: FB cuts -> SI two-seam | 775 | balls +8.8 pp | +2.6 to +14.0 | no | +0.41 [-5.81 to +6.64] |
| S6 tags: FB cuts -> FC hard | 416 | called strikes +9.4 pp | +2.4 to +17.6 | no | +7.77 [-1.48 to +17.03] |
| S6 tags: FB cuts -> FC big | 298 | balls in play +8.1 pp | +1.0 to +15.3 | no | -12.33 [-19.07 to -5.59] |
| S6 tags: FB cuts -> FC ride | 14 | balls -10.9 pp | -27.2 to +14.1 | yes | -18.86 [-44.29 to +6.56] |
| S6 tags: FB cuts -> SL gyro | 965 | balls in play +4.5 pp | +0.7 to +8.5 | yes | +0.42 [-6.07 to +6.91] |
| S6 tags: FB cuts -> SL tight | 5,847 | called strikes -1.0 pp | -2.1 to +0.3 | no | -1.05 [-3.64 to +1.53] |
| S6 tags: FB cuts -> SL sweeper | 3,090 | fouls +3.0 pp | +0.2 to +5.8 | yes | -0.82 [-4.10 to +2.47] |
| S6 tags: FB cuts -> SL slurve | 321 | called strikes -3.5 pp | -6.6 to +2.8 ⚑ | no | -10.14 [-18.72 to -1.55] |
| S6 tags: FB cuts -> CB 12-6 | 1,256 | called strikes +1.6 pp | -1.2 to +4.8 | no | -0.81 [-6.60 to +4.97] |
| S6 tags: FB cuts -> CB sweeping | 1,854 | whiffs +2.7 pp | -0.1 to +5.8 | no | -1.38 [-5.88 to +3.13] |
| S6 tags: FB cuts -> CB power | 116 | balls -20.6 pp | -34.8 to +6.2 | n/a | -20.14 [-34.22 to -6.07] |
| S6 tags: FB cuts -> CB slow | 952 | fouls -3.1 pp | -5.8 to +0.2 | no | -3.97 [-10.16 to +2.21] |
| S6 tags: FB cuts -> CH fade | 2,071 | balls +6.6 pp | +2.5 to +10.1 | yes | -3.37 [-7.16 to +0.42] |
| S6 tags: FB cuts -> CH drop | 32 | balls in play -16.1 pp | -16.5 to -13.5 ⚑ | no | -31.75 [-37.08 to -26.43] |
| S6 tags: FB cuts -> CH split | 11 | called strikes -14.7 pp | at bound (±5) | no | -1.67 [-27.37 to +24.03] |
| S6 tags: FB cuts -> CH firm | 1,413 | balls +7.1 pp | +0.7 to +11.8 | no | -0.89 [-6.16 to +4.37] |
| S6 tags: FB straight -> SI run | 126 | whiffs +8.4 pp | +0.5 to +19.1 | no | +2.62 [-16.04 to +21.28] |
| S6 tags: FB straight -> SI drop | 1,663 | balls in play -4.3 pp | -8.0 to -0.3 | no | -2.08 [-5.93 to +1.76] |
| S6 tags: FB straight -> SI two-seam | 518 | fouls +7.4 pp | +2.3 to +12.6 | no | +1.88 [-9.61 to +13.36] |
| S6 tags: FB straight -> FC hard | 902 | fouls +1.5 pp | -3.0 to +6.3 | no | +6.90 [+1.26 to +12.53] |
| S6 tags: FB straight -> FC big | 296 | balls +6.0 pp | -3.3 to +13.2 | no | +0.94 [-10.71 to +12.60] |
| S6 tags: FB straight -> FC ride | 1 | fouls -21.7 pp | at bound (±5) | no | n/a [n/a] |
| S6 tags: FB straight -> SL gyro | 3,164 | balls -3.0 pp | -7.4 to +1.3 | yes | +0.95 [-2.57 to +4.48] |
| S6 tags: FB straight -> SL tight | 8,639 | balls -3.3 pp | -6.0 to -0.6 | yes | +0.35 [-2.01 to +2.72] |
| S6 tags: FB straight -> SL sweeper | 6,026 | balls -6.6 pp | -10.0 to -3.1 | no | -1.42 [-4.28 to +1.45] |
| S6 tags: FB straight -> SL slurve | 349 | balls in play +3.9 pp | -4.4 to +13.9 | no | +4.30 [-9.07 to +17.67] |
| S6 tags: FB straight -> CB 12-6 | 811 | balls +7.1 pp | +1.0 to +12.1 | no | +1.50 [-5.95 to +8.95] |
| S6 tags: FB straight -> CB sweeping | 3,480 | balls -2.7 pp | -7.0 to +1.4 | no | +4.49 [+0.63 to +8.34] |
| S6 tags: FB straight -> CB power | 27 | called strikes -15.0 pp | -15.6 to -12.3 ⚑ | no | -40.66 [-51.63 to -29.68] |
| S6 tags: FB straight -> CB slow | 461 | fouls -3.1 pp | -6.8 to +1.8 | no | -3.58 [-12.59 to +5.43] |
| S6 tags: FB straight -> CH fade | 2,808 | balls +5.2 pp | +1.5 to +8.4 | yes | +0.73 [-2.96 to +4.42] |
| S6 tags: FB straight -> CH drop | 1,050 | called strikes -1.4 pp | -3.2 to +1.2 ⚑ | no | +2.55 [-2.94 to +8.05] |
| S6 tags: FB straight -> CH split | 504 | balls +8.0 pp | -3.1 to +14.8 ⚑ | yes | +2.66 [-6.10 to +11.42] |
| S6 tags: FB straight -> CH firm | 825 | balls in play -1.9 pp | -7.6 to +4.8 | no | +5.50 [-0.77 to +11.78] |
| S6 tags: SI run -> FB rides | 80 | called strikes -5.5 pp | -10.2 to +5.9 | no | +0.23 [-22.14 to +22.59] |
| S6 tags: SI run -> FB runs | 1,516 | balls +4.7 pp | -0.4 to +9.4 | no | +5.87 [-0.79 to +12.53] |
| S6 tags: SI run -> FB cuts | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: SI run -> FB straight | 127 | fouls -20.9 pp | -23.9 to -9.9 | no | -16.43 [-26.20 to -6.65] |
| S6 tags: SI run -> FC hard | 130 | called strikes +5.8 pp | -1.8 to +15.3 | no | +1.39 [-17.29 to +20.08] |
| S6 tags: SI run -> FC big | 525 | balls +4.2 pp | -5.3 to +12.5 | no | +0.32 [-7.39 to +8.02] |
| S6 tags: SI run -> FC ride | 48 | fouls -14.7 pp | -17.5 to -8.0 | no | -17.43 [-38.46 to +3.61] |
| S6 tags: SI run -> SL gyro | 1,505 | balls +3.1 pp | -2.7 to +8.2 | yes | -0.09 [-5.75 to +5.56] |
| S6 tags: SI run -> SL tight | 1,574 | balls +6.6 pp | +0.5 to +11.6 | no | -2.04 [-6.63 to +2.56] |
| S6 tags: SI run -> SL sweeper | 1,464 | called strikes +3.5 pp | +0.3 to +7.2 | no | +1.29 [-4.38 to +6.96] |
| S6 tags: SI run -> SL slurve | 147 | balls in play -3.8 pp | -9.9 to +7.0 | yes | -1.79 [-15.35 to +11.77] |
| S6 tags: SI run -> CB 12-6 | 38 | called strikes +17.4 pp | -8.6 to +43.1 | n/a | +39.20 [-37.52 to +115.92] |
| S6 tags: SI run -> CB sweeping | 700 | balls -3.7 pp | -12.1 to +4.4 | no | -2.20 [-10.02 to +5.61] |
| S6 tags: SI run -> CB power | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: SI run -> CB slow | 19 | fouls +17.6 pp | -11.5 to +35.4 | n/a | -43.45 [-50.63 to -36.27] |
| S6 tags: SI run -> CH drop | 134 | called strikes -4.4 pp | -5.2 to -2.5 ⚑ | no | -0.91 [-13.67 to +11.86] |
| S6 tags: SI run -> CH split | 24 | balls +20.0 pp | -0.5 to +26.4 ⚑ | no | +46.16 [+34.37 to +57.95] |
| S6 tags: SI run -> CH firm | 246 | balls +13.3 pp | +4.0 to +18.4 ⚑ | no | +3.20 [-9.44 to +15.85] |
| S6 tags: SI drop -> FB rides | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: SI drop -> FB runs | 2,039 | balls +3.9 pp | -1.6 to +8.9 | no | +2.36 [-2.51 to +7.24] |
| S6 tags: SI drop -> FB cuts | 29 | whiffs +28.2 pp | -3.3 to +39.6 | no | -1.73 [-38.72 to +35.26] |
| S6 tags: SI drop -> FB straight | 1,973 | balls +2.6 pp | -2.8 to +7.6 | no | -2.84 [-7.88 to +2.20] |
| S6 tags: SI drop -> FC hard | 1,981 | balls in play -1.1 pp | -4.0 to +2.0 | yes | +1.92 [-2.65 to +6.50] |
| S6 tags: SI drop -> FC big | 480 | balls +4.4 pp | -7.8 to +13.9 ⚑ | no | +11.41 [+1.31 to +21.51] |
| S6 tags: SI drop -> FC ride | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: SI drop -> SL gyro | 2,049 | whiffs -1.8 pp | -4.4 to +1.1 | yes | +2.63 [-1.77 to +7.03] |
| S6 tags: SI drop -> SL tight | 5,143 | fouls -0.9 pp | -2.8 to +1.2 | yes | -2.74 [-5.56 to +0.08] |
| S6 tags: SI drop -> SL sweeper | 11,365 | fouls -2.3 pp | -4.0 to -0.5 | yes | +1.32 [-0.82 to +3.46] |
| S6 tags: SI drop -> SL slurve | 308 | called strikes +5.3 pp | -2.4 to +16.3 | yes | +0.60 [-11.85 to +13.05] |
| S6 tags: SI drop -> CB 12-6 | 232 | fouls -7.3 pp | -11.0 to +0.8 ⚑ | no | -9.00 [-25.92 to +7.91] |
| S6 tags: SI drop -> CB sweeping | 2,024 | called strikes -1.7 pp | -4.0 to +1.1 | no | +2.78 [-1.94 to +7.50] |
| S6 tags: SI drop -> CB power | 66 | balls +21.1 pp | +9.0 to +26.9 ⚑ | no | -17.01 [-31.83 to -2.20] |
| S6 tags: SI drop -> CB slow | 49 | called strikes -6.6 pp | -8.8 to +17.2 ⚑ | yes | +16.09 [-7.59 to +39.77] |
| S6 tags: SI drop -> CH fade | 142 | balls in play -8.8 pp | -13.7 to +0.2 | yes | -9.62 [-24.98 to +5.73] |
| S6 tags: SI drop -> CH drop | 330 | balls +8.3 pp | +0.7 to +14.2 ⚑ | yes | -12.87 [-19.68 to -6.06] |
| S6 tags: SI drop -> CH split | 37 | called strikes -6.3 pp | at bound (±5) | no | +28.34 [-1.47 to +58.15] |
| S6 tags: SI drop -> CH firm | 980 | balls in play +6.8 pp | +0.6 to +13.1 | no | -1.25 [-6.43 to +3.93] |
| S6 tags: SI two-seam -> FB rides | 1,101 | called strikes +3.5 pp | -0.2 to +7.8 | no | -2.24 [-8.05 to +3.56] |
| S6 tags: SI two-seam -> FB runs | 1,175 | fouls -1.3 pp | -4.7 to +2.3 | no | +1.14 [-4.78 to +7.07] |
| S6 tags: SI two-seam -> FB cuts | 857 | called strikes +2.7 pp | -1.2 to +7.1 | no | -0.31 [-7.91 to +7.29] |
| S6 tags: SI two-seam -> FB straight | 552 | fouls -3.6 pp | -7.9 to +1.3 | yes | +2.70 [-5.99 to +11.39] |
| S6 tags: SI two-seam -> FC hard | 1,083 | balls in play -3.9 pp | -7.8 to +0.8 | no | -1.31 [-6.99 to +4.37] |
| S6 tags: SI two-seam -> FC big | 689 | balls in play +4.0 pp | -1.9 to +10.6 | no | -2.37 [-8.99 to +4.25] |
| S6 tags: SI two-seam -> FC ride | 383 | called strikes +9.9 pp | +2.7 to +17.9 ⚑ | no | -11.52 [-18.85 to -4.18] |
| S6 tags: SI two-seam -> SL gyro | 4,758 | balls +5.3 pp | +2.2 to +8.2 | no | +2.85 [-0.40 to +6.10] |
| S6 tags: SI two-seam -> SL tight | 10,375 | fouls -1.8 pp | -3.2 to -0.4 | no | +1.74 [-0.45 to +3.92] |
| S6 tags: SI two-seam -> SL sweeper | 2,731 | balls -11.2 pp | -16.6 to -5.5 | no | +2.67 [-1.52 to +6.87] |
| S6 tags: SI two-seam -> SL slurve | 450 | balls +11.4 pp | +4.2 to +16.0 | no | -10.79 [-17.61 to -3.97] |
| S6 tags: SI two-seam -> CB 12-6 | 1,040 | balls +9.1 pp | +2.6 to +13.9 | yes | +0.56 [-5.99 to +7.11] |
| S6 tags: SI two-seam -> CB sweeping | 5,200 | balls +4.1 pp | +0.6 to +7.3 | no | -0.92 [-4.21 to +2.37] |
| S6 tags: SI two-seam -> CB power | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: SI two-seam -> CB slow | 1,267 | balls +9.8 pp | +6.0 to +12.8 | no | -3.11 [-9.80 to +3.58] |
| S6 tags: SI two-seam -> CH fade | 3,097 | balls +1.7 pp | -2.8 to +5.8 | no | -0.75 [-4.14 to +2.64] |
| S6 tags: SI two-seam -> CH drop | 720 | balls +7.8 pp | -0.7 to +13.8 | yes | -7.06 [-13.14 to -0.98] |
| S6 tags: SI two-seam -> CH split | 643 | balls +9.4 pp | +3.3 to +14.0 | yes | +11.73 [+0.13 to +23.33] |
| S6 tags: SI two-seam -> CH firm | 775 | balls +11.9 pp | +6.9 to +15.4 | no | -0.13 [-5.46 to +5.19] |
| S6 tags: FC hard -> FB rides | 899 | balls in play +5.5 pp | +1.5 to +9.7 | no | -2.67 [-8.73 to +3.39] |
| S6 tags: FC hard -> FB runs | 1,012 | balls -2.0 pp | -8.4 to +4.1 | yes | +3.70 [-4.11 to +11.51] |
| S6 tags: FC hard -> FB cuts | 431 | balls -11.1 pp | -18.7 to -2.6 | no | -3.26 [-12.57 to +6.05] |
| S6 tags: FC hard -> FB straight | 998 | balls +6.8 pp | +1.0 to +11.8 | no | +5.41 [-1.88 to +12.69] |
| S6 tags: FC hard -> SI run | 112 | balls +9.5 pp | -7.4 to +20.4 ⚑ | no | +13.52 [-16.16 to +43.21] |
| S6 tags: FC hard -> SI drop | 1,788 | fouls -4.2 pp | -7.0 to -1.1 | no | -1.19 [-4.86 to +2.48] |
| S6 tags: FC hard -> SI two-seam | 962 | fouls -2.0 pp | -5.6 to +1.9 | yes | +5.40 [-0.60 to +11.39] |
| S6 tags: FC hard -> SL gyro | 614 | balls in play +5.8 pp | -0.7 to +13.0 | no | -0.59 [-7.50 to +6.31] |
| S6 tags: FC hard -> SL tight | 2,671 | balls in play +1.5 pp | -1.8 to +5.1 | yes | -0.78 [-5.13 to +3.57] |
| S6 tags: FC hard -> SL sweeper | 4,300 | fouls -1.1 pp | -3.6 to +1.7 | no | +2.63 [-1.53 to +6.79] |
| S6 tags: FC hard -> SL slurve | 158 | balls +9.4 pp | -7.6 to +16.3 | no | -9.41 [-27.13 to +8.30] |
| S6 tags: FC hard -> CB 12-6 | 1,010 | fouls +3.1 pp | -0.7 to +7.2 | no | +2.01 [-4.43 to +8.44] |
| S6 tags: FC hard -> CB sweeping | 2,963 | balls +4.6 pp | -0.4 to +9.0 | yes | +1.68 [-2.52 to +5.88] |
| S6 tags: FC hard -> CB power | 155 | balls +11.6 pp | -15.7 to +20.9 | no | -24.67 [-36.91 to -12.43] |
| S6 tags: FC hard -> CB slow | 643 | called strikes -1.4 pp | -5.5 to +4.3 | no | -3.28 [-13.35 to +6.79] |
| S6 tags: FC hard -> CH fade | 1,820 | whiffs +1.0 pp | -2.4 to +4.9 | yes | -5.19 [-9.30 to -1.08] |
| S6 tags: FC hard -> CH drop | 440 | called strikes +4.2 pp | +0.3 to +9.5 | no | +3.57 [-6.20 to +13.35] |
| S6 tags: FC hard -> CH split | 109 | balls -25.1 pp | -33.5 to -13.1 ⚑ | no | -3.47 [-24.06 to +17.13] |
| S6 tags: FC hard -> CH firm | 816 | fouls -7.4 pp | -11.9 to -0.4 | no | +9.20 [+2.15 to +16.26] |
| S6 tags: FC big -> FB rides | 1,383 | called strikes -2.9 pp | -5.2 to -0.01 | yes | -1.66 [-7.67 to +4.36] |
| S6 tags: FC big -> FB runs | 1,461 | balls -4.0 pp | -9.6 to +1.6 | no | -1.87 [-6.26 to +2.53] |
| S6 tags: FC big -> FB cuts | 277 | balls +8.4 pp | -9.1 to +20.1 | yes | +5.50 [-6.61 to +17.60] |
| S6 tags: FC big -> FB straight | 280 | balls in play +3.3 pp | -5.5 to +13.3 ⚑ | yes | +6.38 [-3.85 to +16.62] |
| S6 tags: FC big -> SI run | 520 | balls +5.0 pp | -3.3 to +12.5 | yes | +2.04 [-5.24 to +9.31] |
| S6 tags: FC big -> SI drop | 472 | balls +5.2 pp | -4.9 to +14.1 | yes | +4.07 [-3.32 to +11.46] |
| S6 tags: FC big -> SI two-seam | 695 | balls +11.7 pp | +5.9 to +16.4 | no | -5.86 [-12.93 to +1.22] |
| S6 tags: FC big -> SL gyro | 61 | fouls -9.6 pp | -14.8 to +2.9 ⚑ | no | -4.78 [-18.56 to +9.01] |
| S6 tags: FC big -> SL tight | 349 | balls in play -4.5 pp | -9.8 to +2.8 | yes | -0.56 [-13.94 to +12.82] |
| S6 tags: FC big -> SL sweeper | 817 | balls in play -2.6 pp | -7.2 to +3.2 | yes | +2.85 [-5.33 to +11.03] |
| S6 tags: FC big -> SL slurve | 94 | balls +17.1 pp | +8.0 to +19.9 | no | -28.36 [-41.69 to -15.03] |
| S6 tags: FC big -> CB 12-6 | 230 | whiffs +5.3 pp | -0.9 to +12.6 | no | +12.84 [-1.88 to +27.55] |
| S6 tags: FC big -> CB sweeping | 222 | whiffs -13.4 pp | -15.5 to -9.4 ⚑ | no | -2.65 [-13.13 to +7.82] |
| S6 tags: FC big -> CB power | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: FC big -> CB slow | 233 | called strikes +8.5 pp | +0.7 to +18.6 | yes | +6.17 [-6.04 to +18.39] |
| S6 tags: FC big -> CH fade | 776 | balls in play -12.1 pp | -15.7 to -6.2 | no | +5.67 [-2.64 to +13.98] |
| S6 tags: FC big -> CH drop | 251 | fouls -10.1 pp | -14.3 to -2.6 | no | +8.40 [-6.16 to +22.95] |
| S6 tags: FC big -> CH split | 248 | balls +10.6 pp | -0.5 to +17.0 | no | +3.75 [-6.77 to +14.28] |
| S6 tags: FC big -> CH firm | 127 | balls -27.7 pp | -35.6 to -15.2 | no | -14.26 [-25.50 to -3.03] |
| S6 tags: FC ride -> FB rides | 345 | whiffs -2.1 pp | -5.6 to +2.8 ⚑ | no | +0.41 [-13.48 to +14.30] |
| S6 tags: FC ride -> FB runs | 179 | balls +15.1 pp | +4.8 to +22.1 | yes | -8.16 [-17.36 to +1.04] |
| S6 tags: FC ride -> FB cuts | 14 | balls +19.5 pp | +7.8 to +20.7 ⚑ | no | -33.53 [-38.48 to -28.58] |
| S6 tags: FC ride -> FB straight | 1 | balls in play -6.5 pp | -6.6 to -5.8 ⚑ | no | n/a [n/a] |
| S6 tags: FC ride -> SI run | 48 | called strikes -5.7 pp | -12.1 to +10.1 | yes | -3.52 [-26.07 to +19.03] |
| S6 tags: FC ride -> SI drop | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: FC ride -> SI two-seam | 422 | balls +8.1 pp | +0.2 to +14.4 | no | +3.93 [-4.31 to +12.17] |
| S6 tags: FC ride -> SL gyro | 4 | called strikes -10.3 pp | at bound (±5) | yes | n/a [n/a] |
| S6 tags: FC ride -> SL tight | 335 | called strikes +3.6 pp | -1.5 to +11.2 | no | -6.22 [-14.15 to +1.70] |
| S6 tags: FC ride -> SL sweeper | 152 | balls -27.3 pp | -37.1 to -1.6 | no | -8.83 [-19.71 to +2.04] |
| S6 tags: FC ride -> SL slurve | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: FC ride -> CB 12-6 | 42 | fouls -13.6 pp | -17.2 to +0.3 ⚑ | no | +21.94 [-30.91 to +74.79] |
| S6 tags: FC ride -> CB sweeping | 612 | balls +5.6 pp | -4.8 to +13.2 | no | -5.17 [-14.23 to +3.89] |
| S6 tags: FC ride -> CB power | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: FC ride -> CB slow | 69 | balls +12.8 pp | -8.9 to +22.7 | no | +2.14 [-14.52 to +18.80] |
| S6 tags: FC ride -> CH fade | 514 | balls +17.1 pp | +10.5 to +21.1 | no | +6.72 [-1.54 to +14.97] |
| S6 tags: FC ride -> CH drop | 59 | called strikes -3.9 pp | -5.5 to +0.7 ⚑ | no | -6.06 [-17.02 to +4.90] |
| S6 tags: FC ride -> CH split | 109 | balls +11.3 pp | -8.2 to +20.4 ⚑ | yes | -16.63 [-29.75 to -3.51] |
| S6 tags: FC ride -> CH firm | 62 | called strikes +13.3 pp | +1.4 to +27.8 | no | -5.03 [-21.34 to +11.28] |
| S6 tags: SL gyro -> FB rides | 3,787 | balls in play +0.9 pp | -1.1 to +3.1 | yes | +3.41 [-0.19 to +7.00] |
| S6 tags: SL gyro -> FB runs | 8,246 | balls in play -1.5 pp | -2.8 to -0.02 | no | -0.85 [-3.29 to +1.58] |
| S6 tags: SL gyro -> FB cuts | 970 | whiffs +4.8 pp | +1.6 to +8.4 | no | -2.48 [-8.83 to +3.88] |
| S6 tags: SL gyro -> FB straight | 2,942 | called strikes -1.4 pp | -3.3 to +0.7 | no | +2.99 [-0.90 to +6.87] |
| S6 tags: SL gyro -> SI run | 1,377 | fouls -4.1 pp | -7.6 to -0.02 | no | -4.23 [-7.94 to -0.53] |
| S6 tags: SL gyro -> SI drop | 2,007 | balls +2.9 pp | -1.6 to +7.2 | no | +0.28 [-3.80 to +4.36] |
| S6 tags: SL gyro -> SI two-seam | 4,640 | balls in play +3.1 pp | +0.9 to +5.5 | yes | +3.05 [+0.21 to +5.88] |
| S6 tags: SL gyro -> FC hard | 560 | balls +8.6 pp | +1.4 to +14.5 | no | -10.67 [-17.07 to -4.28] |
| S6 tags: SL gyro -> FC big | 61 | balls in play -9.7 pp | -17.6 to +15.4 | yes | -3.13 [-26.80 to +20.53] |
| S6 tags: SL gyro -> FC ride | 3 | fouls -23.0 pp | at bound (±5) | no | n/a [n/a] |
| S6 tags: SL gyro -> CB 12-6 | 1,347 | fouls -3.2 pp | -6.3 to +0.5 | no | +2.60 [-3.24 to +8.43] |
| S6 tags: SL gyro -> CB sweeping | 1,421 | balls +3.8 pp | -2.4 to +9.1 | yes | +1.21 [-4.80 to +7.21] |
| S6 tags: SL gyro -> CB power | 53 | balls in play -12.3 pp | -17.0 to -0.6 | yes | -5.23 [-35.78 to +25.33] |
| S6 tags: SL gyro -> CB slow | 423 | balls in play -5.6 pp | -10.7 to +1.8 | no | +12.24 [-1.30 to +25.78] |
| S6 tags: SL gyro -> CH fade | 2,376 | balls in play -2.7 pp | -5.8 to +0.8 | no | +0.55 [-3.79 to +4.88] |
| S6 tags: SL gyro -> CH drop | 1,605 | balls in play -3.8 pp | -7.3 to +0.3 | no | -3.41 [-8.45 to +1.64] |
| S6 tags: SL gyro -> CH split | 821 | balls +8.5 pp | +0.6 to +14.2 | yes | +5.34 [-1.43 to +12.10] |
| S6 tags: SL gyro -> CH firm | 977 | called strikes -1.3 pp | -3.3 to +1.7 ⚑ | yes | +0.54 [-5.04 to +6.12] |
| S6 tags: SL tight -> FB rides | 11,511 | balls in play +2.0 pp | +0.5 to +3.4 | yes | -3.03 [-5.30 to -0.76] |
| S6 tags: SL tight -> FB runs | 13,682 | called strikes +1.8 pp | +0.7 to +3.0 | no | -0.97 [-2.94 to +0.99] |
| S6 tags: SL tight -> FB cuts | 5,426 | balls in play +3.4 pp | +1.5 to +5.3 | no | -0.34 [-3.00 to +2.31] |
| S6 tags: SL tight -> FB straight | 8,242 | balls -2.8 pp | -5.9 to +0.2 | no | -3.70 [-6.02 to -1.37] |
| S6 tags: SL tight -> SI run | 1,563 | balls in play +4.0 pp | -0.05 to +8.1 | yes | +0.11 [-3.94 to +4.16] |
| S6 tags: SL tight -> SI drop | 4,692 | balls in play +0.9 pp | -1.5 to +3.4 | yes | +0.50 [-2.01 to +3.01] |
| S6 tags: SL tight -> SI two-seam | 10,089 | balls in play +2.6 pp | +0.9 to +4.2 | yes | +0.25 [-1.70 to +2.20] |
| S6 tags: SL tight -> FC hard | 2,275 | balls +2.0 pp | -2.9 to +6.7 | yes | +0.56 [-4.02 to +5.13] |
| S6 tags: SL tight -> FC big | 337 | called strikes +3.0 pp | -1.4 to +9.0 | yes | -4.51 [-14.83 to +5.81] |
| S6 tags: SL tight -> FC ride | 285 | fouls -3.4 pp | -13.1 to +9.9 | no | -4.39 [-13.86 to +5.08] |
| S6 tags: SL tight -> CB 12-6 | 1,725 | balls +7.9 pp | +2.8 to +11.8 | yes | -1.42 [-7.03 to +4.19] |
| S6 tags: SL tight -> CB sweeping | 3,742 | balls +6.4 pp | +2.1 to +10.1 | yes | +0.76 [-3.55 to +5.07] |
| S6 tags: SL tight -> CB power | 42 | balls +15.6 pp | +2.2 to +20.7 ⚑ | no | -3.53 [-31.52 to +24.46] |
| S6 tags: SL tight -> CB slow | 2,538 | balls +6.1 pp | +1.2 to +10.1 | yes | +6.58 [+1.15 to +12.00] |
| S6 tags: SL tight -> CH fade | 7,826 | called strikes +1.1 pp | -0.02 to +2.4 | yes | +2.51 [-0.16 to +5.17] |
| S6 tags: SL tight -> CH drop | 2,734 | balls in play -2.1 pp | -5.2 to +1.4 | no | -0.88 [-4.79 to +3.02] |
| S6 tags: SL tight -> CH split | 1,738 | balls +6.8 pp | +2.1 to +10.7 | yes | -1.23 [-6.89 to +4.42] |
| S6 tags: SL tight -> CH firm | 1,361 | balls +4.8 pp | -0.6 to +9.3 | yes | +2.45 [-3.07 to +7.97] |
| S6 tags: SL sweeper -> FB rides | 3,676 | balls -1.1 pp | -5.4 to +3.1 | yes | -0.72 [-4.62 to +3.18] |
| S6 tags: SL sweeper -> FB runs | 6,004 | balls in play -1.2 pp | -2.9 to +0.6 | yes | -3.93 [-6.63 to -1.24] |
| S6 tags: SL sweeper -> FB cuts | 2,776 | balls -1.3 pp | -5.3 to +2.6 | no | +0.91 [-2.95 to +4.77] |
| S6 tags: SL sweeper -> FB straight | 6,084 | balls -2.7 pp | -6.6 to +1.1 | no | -3.69 [-6.68 to -0.70] |
| S6 tags: SL sweeper -> SI run | 1,370 | fouls -2.6 pp | -6.9 to +2.4 | no | -0.52 [-4.83 to +3.79] |
| S6 tags: SL sweeper -> SI drop | 10,441 | whiffs +2.1 pp | +1.2 to +3.1 | no | -1.11 [-3.02 to +0.79] |
| S6 tags: SL sweeper -> SI two-seam | 2,749 | whiffs +2.4 pp | +0.8 to +4.3 | no | +0.72 [-2.71 to +4.15] |
| S6 tags: SL sweeper -> FC hard | 3,500 | fouls -2.0 pp | -4.8 to +1.0 | no | +2.13 [-1.69 to +5.94] |
| S6 tags: SL sweeper -> FC big | 623 | balls +10.5 pp | +2.4 to +16.2 ⚑ | yes | -0.09 [-9.29 to +9.10] |
| S6 tags: SL sweeper -> FC ride | 92 | balls +13.6 pp | +3.2 to +20.5 | yes | +18.77 [-4.56 to +42.11] |
| S6 tags: SL sweeper -> CB 12-6 | 465 | balls -9.9 pp | -22.6 to +2.7 | no | +4.92 [-5.25 to +15.09] |
| S6 tags: SL sweeper -> CB sweeping | 1,787 | balls +3.4 pp | -2.4 to +8.5 ⚑ | no | +0.55 [-4.73 to +5.83] |
| S6 tags: SL sweeper -> CB power | 49 | whiffs +33.6 pp | +12.6 to +38.8 | no | +1.87 [-22.62 to +26.36] |
| S6 tags: SL sweeper -> CB slow | 699 | whiffs +1.4 pp | -3.5 to +7.3 | yes | +8.36 [+0.81 to +15.91] |
| S6 tags: SL sweeper -> CH fade | 2,548 | balls +4.8 pp | +0.5 to +8.5 | yes | +1.01 [-2.99 to +5.01] |
| S6 tags: SL sweeper -> CH drop | 1,435 | called strikes +4.3 pp | +1.8 to +7.4 | yes | -4.59 [-9.23 to +0.04] |
| S6 tags: SL sweeper -> CH split | 614 | called strikes -1.0 pp | -3.2 to +2.6 | yes | -3.85 [-10.36 to +2.66] |
| S6 tags: SL sweeper -> CH firm | 1,393 | balls +8.1 pp | +1.1 to +13.3 | no | +3.21 [-1.82 to +8.24] |
| S6 tags: SL slurve -> FB rides | 373 | balls in play +9.3 pp | +3.4 to +15.2 | no | -0.37 [-10.00 to +9.26] |
| S6 tags: SL slurve -> FB runs | 810 | called strikes +4.6 pp | +0.5 to +9.5 | no | -1.51 [-8.80 to +5.78] |
| S6 tags: SL slurve -> FB cuts | 316 | balls in play +9.0 pp | +1.1 to +17.0 | yes | +0.41 [-8.89 to +9.71] |
| S6 tags: SL slurve -> FB straight | 369 | balls +7.6 pp | -0.1 to +13.7 | no | -9.99 [-19.83 to -0.14] |
| S6 tags: SL slurve -> SI run | 124 | called strikes +5.5 pp | -2.7 to +16.7 | no | +13.45 [-5.36 to +32.25] |
| S6 tags: SL slurve -> SI drop | 286 | called strikes -4.0 pp | -9.5 to +4.2 | no | -5.32 [-13.23 to +2.60] |
| S6 tags: SL slurve -> SI two-seam | 424 | called strikes +2.8 pp | -3.0 to +10.0 | no | +8.50 [-0.51 to +17.51] |
| S6 tags: SL slurve -> FC hard | 133 | balls +13.2 pp | -1.6 to +21.7 ⚑ | yes | +1.11 [-15.94 to +18.15] |
| S6 tags: SL slurve -> FC big | 86 | whiffs +18.1 pp | +0.9 to +29.9 | no | -7.85 [-26.62 to +10.93] |
| S6 tags: SL slurve -> FC ride | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: SL slurve -> CB 12-6 | 29 | balls +9.7 pp | -13.2 to +21.3 | yes | +57.00 [+16.23 to +97.77] |
| S6 tags: SL slurve -> CB sweeping | 23 | balls +18.2 pp | -8.1 to +21.8 ⚑ | no | -29.72 [-38.42 to -21.02] |
| S6 tags: SL slurve -> CB power | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: SL slurve -> CB slow | 56 | balls in play -8.9 pp | -16.7 to +16.4 ⚑ | yes | -19.48 [-31.93 to -7.04] |
| S6 tags: SL slurve -> CH fade | 217 | fouls +7.9 pp | -1.6 to +18.3 | yes | +9.51 [-8.77 to +27.79] |
| S6 tags: SL slurve -> CH drop | 32 | balls in play -14.8 pp | -17.6 to -6.3 ⚑ | yes | +42.15 [+38.59 to +45.70] |
| S6 tags: SL slurve -> CH split | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: SL slurve -> CH firm | 95 | balls in play -7.0 pp | -14.4 to +9.0 | yes | +4.77 [-14.90 to +24.44] |
| S6 tags: CB 12-6 -> FB rides | 3,788 | fouls +3.5 pp | +0.9 to +6.1 | yes | -3.29 [-6.71 to +0.14] |
| S6 tags: CB 12-6 -> FB runs | 1,173 | fouls +2.6 pp | -1.8 to +7.1 | yes | +2.07 [-4.63 to +8.76] |
| S6 tags: CB 12-6 -> FB cuts | 1,075 | balls +4.6 pp | -5.5 to +12.5 | yes | -6.40 [-11.23 to -1.57] |
| S6 tags: CB 12-6 -> FB straight | 751 | balls in play +8.1 pp | +3.1 to +13.0 | yes | -1.66 [-8.24 to +4.91] |
| S6 tags: CB 12-6 -> SI run | 49 | whiffs -4.8 pp | -7.0 to +2.6 ⚑ | n/a | -2.90 [-19.73 to +13.94] |
| S6 tags: CB 12-6 -> SI drop | 175 | fouls +3.5 pp | -4.1 to +12.0 ⚑ | no | -6.84 [-18.09 to +4.40] |
| S6 tags: CB 12-6 -> SI two-seam | 1,152 | balls +2.8 pp | -4.7 to +9.5 | yes | -1.72 [-6.20 to +2.76] |
| S6 tags: CB 12-6 -> FC hard | 1,032 | balls +6.4 pp | +1.4 to +10.8 | no | +3.18 [-3.22 to +9.57] |
| S6 tags: CB 12-6 -> FC big | 271 | called strikes -4.3 pp | -7.8 to +2.6 | yes | +6.59 [-7.03 to +20.21] |
| S6 tags: CB 12-6 -> FC ride | 49 | balls in play -6.3 pp | -11.1 to +2.3 ⚑ | no | +16.01 [-17.29 to +49.31] |
| S6 tags: CB 12-6 -> SL gyro | 1,764 | whiffs +4.1 pp | +0.4 to +8.0 | no | -2.00 [-7.21 to +3.22] |
| S6 tags: CB 12-6 -> SL tight | 2,273 | balls in play +3.1 pp | -0.3 to +6.8 | yes | +0.61 [-4.40 to +5.62] |
| S6 tags: CB 12-6 -> SL sweeper | 697 | balls -5.9 pp | -15.5 to +3.5 | no | +0.37 [-6.57 to +7.31] |
| S6 tags: CB 12-6 -> SL slurve | 60 | balls in play -9.9 pp | -13.4 to +0.8 ⚑ | no | +0.90 [-41.35 to +43.16] |
| S6 tags: CB 12-6 -> CH fade | 3,080 | balls +2.4 pp | -2.8 to +7.0 | yes | -0.52 [-4.12 to +3.09] |
| S6 tags: CB 12-6 -> CH drop | 671 | balls +6.6 pp | -1.8 to +13.0 | no | -6.94 [-13.26 to -0.62] |
| S6 tags: CB 12-6 -> CH split | 229 | balls in play -9.5 pp | -15.2 to +2.3 | no | -1.49 [-18.05 to +15.07] |
| S6 tags: CB 12-6 -> CH firm | 315 | balls +13.8 pp | +7.4 to +17.7 | no | -9.40 [-17.87 to -0.94] |
| S6 tags: CB sweeping -> FB rides | 3,178 | called strikes +1.3 pp | -0.7 to +3.4 | no | -3.02 [-6.67 to +0.63] |
| S6 tags: CB sweeping -> FB runs | 6,430 | called strikes +1.3 pp | -0.08 to +2.8 | no | +1.40 [-1.40 to +4.20] |
| S6 tags: CB sweeping -> FB cuts | 1,954 | whiffs +2.7 pp | +0.6 to +5.1 | no | -3.61 [-7.30 to +0.09] |
| S6 tags: CB sweeping -> FB straight | 3,660 | whiffs +1.2 pp | -0.4 to +2.9 | yes | -1.91 [-5.37 to +1.55] |
| S6 tags: CB sweeping -> SI run | 676 | balls in play -5.7 pp | -10.6 to -0.09 | no | +7.40 [+1.04 to +13.76] |
| S6 tags: CB sweeping -> SI drop | 1,892 | called strikes -1.2 pp | -3.7 to +1.8 | no | -1.17 [-5.27 to +2.92] |
| S6 tags: CB sweeping -> SI two-seam | 5,084 | fouls +2.2 pp | +0.2 to +4.3 | no | +1.81 [-1.17 to +4.79] |
| S6 tags: CB sweeping -> FC hard | 2,769 | balls +4.9 pp | +0.6 to +8.8 | yes | -1.39 [-5.28 to +2.50] |
| S6 tags: CB sweeping -> FC big | 157 | called strikes +5.2 pp | -2.0 to +17.1 | no | +18.96 [+0.43 to +37.50] |
| S6 tags: CB sweeping -> FC ride | 634 | fouls +3.0 pp | -3.3 to +9.7 | no | -4.14 [-12.13 to +3.84] |
| S6 tags: CB sweeping -> SL gyro | 1,545 | balls +4.8 pp | -1.7 to +10.5 | no | +0.03 [-5.45 to +5.51] |
| S6 tags: CB sweeping -> SL tight | 4,382 | balls in play +2.2 pp | -0.7 to +5.4 | no | -1.93 [-6.09 to +2.23] |
| S6 tags: CB sweeping -> SL sweeper | 2,037 | whiffs -5.2 pp | -8.2 to -1.5 | no | +3.96 [-1.44 to +9.36] |
| S6 tags: CB sweeping -> SL slurve | 32 | balls -5.7 pp | -22.7 to +12.8 | no | -33.32 [-40.35 to -26.29] |
| S6 tags: CB sweeping -> CH fade | 2,896 | balls +3.5 pp | -1.5 to +7.8 | yes | +2.03 [-1.95 to +6.01] |
| S6 tags: CB sweeping -> CH drop | 1,136 | balls +7.0 pp | +1.1 to +11.8 | yes | -0.30 [-5.75 to +5.16] |
| S6 tags: CB sweeping -> CH split | 598 | balls in play +9.0 pp | +1.9 to +16.0 | no | -4.34 [-10.13 to +1.45] |
| S6 tags: CB sweeping -> CH firm | 1,361 | balls in play +1.4 pp | -3.1 to +6.3 | no | +0.11 [-4.66 to +4.88] |
| S6 tags: CB power -> FB rides | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: CB power -> FB runs | 9 | whiffs -12.9 pp | at bound (±5) | n/a | -37.00 [-43.76 to -30.24] |
| S6 tags: CB power -> FB cuts | 112 | balls +14.8 pp | +2.0 to +21.1 | n/a | -8.82 [-22.82 to +5.19] |
| S6 tags: CB power -> FB straight | 37 | balls -35.4 pp | -42.5 to -0.6 ⚑ | no | +30.55 [-7.19 to +68.28] |
| S6 tags: CB power -> SI run | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: CB power -> SI drop | 55 | whiffs -6.1 pp | -7.8 to +0.7 ⚑ | no | +22.78 [-0.94 to +46.50] |
| S6 tags: CB power -> SI two-seam | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: CB power -> FC hard | 118 | called strikes +8.0 pp | -1.4 to +20.8 | no | +5.42 [-11.77 to +22.61] |
| S6 tags: CB power -> FC big | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: CB power -> FC ride | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: CB power -> SL gyro | 58 | balls -13.1 pp | -24.6 to +16.0 | no | -16.55 [-30.17 to -2.93] |
| S6 tags: CB power -> SL tight | 25 | called strikes -8.6 pp | at bound (±5) | no | +8.86 [-12.87 to +30.59] |
| S6 tags: CB power -> SL sweeper | 54 | balls -21.5 pp | -31.0 to -9.8 | yes | -17.10 [-39.81 to +5.62] |
| S6 tags: CB power -> SL slurve | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: CB power -> CH fade | 67 | whiffs +13.1 pp | -5.0 to +29.5 | yes | +49.61 [+20.34 to +78.88] |
| S6 tags: CB power -> CH drop | 1 | balls in play -37.8 pp | at bound (±5) | n/a | n/a [n/a] |
| S6 tags: CB power -> CH split | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: CB power -> CH firm | 64 | whiffs +12.2 pp | -2.5 to +27.2 | yes | +4.26 [-29.15 to +37.68] |
| S6 tags: CB slow -> FB rides | 3,268 | called strikes +0.9 pp | -1.0 to +3.0 | yes | +0.12 [-3.48 to +3.71] |
| S6 tags: CB slow -> FB runs | 1,201 | whiffs +1.7 pp | -0.8 to +4.7 | yes | +0.67 [-5.16 to +6.49] |
| S6 tags: CB slow -> FB cuts | 1,035 | balls in play +2.9 pp | -1.5 to +7.6 | yes | -8.41 [-13.19 to -3.62] |
| S6 tags: CB slow -> FB straight | 461 | balls -14.9 pp | -26.2 to +1.5 | yes | +3.80 [-4.50 to +12.10] |
| S6 tags: CB slow -> SI run | 18 | balls -28.5 pp | -38.0 to -13.3 | n/a | -14.86 [-40.96 to +11.25] |
| S6 tags: CB slow -> SI drop | 48 | balls -19.6 pp | -27.0 to +0.5 | no | -5.98 [-36.62 to +24.67] |
| S6 tags: CB slow -> SI two-seam | 1,468 | called strikes -2.8 pp | -4.9 to -0.2 | no | -0.07 [-4.48 to +4.34] |
| S6 tags: CB slow -> FC hard | 694 | balls +6.1 pp | -4.8 to +14.6 | no | -4.78 [-11.93 to +2.37] |
| S6 tags: CB slow -> FC big | 278 | balls +6.7 pp | -8.4 to +16.9 | no | +0.11 [-13.03 to +13.24] |
| S6 tags: CB slow -> FC ride | 139 | called strikes +6.5 pp | -1.5 to +16.4 | yes | +5.62 [-12.81 to +24.05] |
| S6 tags: CB slow -> SL gyro | 629 | balls +2.3 pp | -6.5 to +9.8 | yes | -7.94 [-16.05 to +0.16] |
| S6 tags: CB slow -> SL tight | 3,542 | balls +3.9 pp | -0.7 to +8.1 | no | -0.77 [-5.27 to +3.72] |
| S6 tags: CB slow -> SL sweeper | 828 | balls +7.5 pp | -1.2 to +14.2 | no | +5.53 [-2.00 to +13.07] |
| S6 tags: CB slow -> SL slurve | 97 | balls in play -10.9 pp | -15.5 to -0.7 | no | -7.45 [-29.92 to +15.03] |
| S6 tags: CB slow -> CH fade | 2,563 | balls +4.8 pp | -0.6 to +9.3 | no | -0.17 [-4.15 to +3.80] |
| S6 tags: CB slow -> CH drop | 666 | fouls +1.4 pp | -3.8 to +7.8 | no | -1.93 [-8.92 to +5.07] |
| S6 tags: CB slow -> CH split | 382 | called strikes -3.2 pp | -5.4 to +1.5 ⚑ | no | +3.31 [-7.78 to +14.40] |
| S6 tags: CB slow -> CH firm | 329 | balls +9.8 pp | -5.9 to +18.1 | no | -4.64 [-12.02 to +2.75] |
| S6 tags: CH fade -> FB rides | 6,292 | balls in play +2.0 pp | +0.2 to +3.8 ⚑ | no | +1.73 [-1.25 to +4.72] |
| S6 tags: CH fade -> FB runs | 3,737 | whiffs -1.3 pp | -2.7 to +0.3 | no | -1.79 [-5.03 to +1.46] |
| S6 tags: CH fade -> FB cuts | 2,036 | called strikes +5.2 pp | +2.4 to +8.2 | yes | -1.97 [-5.85 to +1.90] |
| S6 tags: CH fade -> FB straight | 2,945 | balls -1.8 pp | -6.7 to +2.9 | yes | -2.32 [-6.15 to +1.52] |
| S6 tags: CH fade -> SI run | 301 | balls +15.9 pp | +9.6 to +20.3 | no | +4.60 [-4.46 to +13.65] |
| S6 tags: CH fade -> SI drop | 102 | balls +15.4 pp | +0.1 to +20.9 ⚑ | yes | -6.47 [-18.96 to +6.01] |
| S6 tags: CH fade -> SI two-seam | 2,688 | balls +4.6 pp | +0.5 to +8.5 | no | -0.60 [-4.01 to +2.80] |
| S6 tags: CH fade -> FC hard | 1,597 | balls in play +4.5 pp | +0.7 to +8.4 | yes | +2.90 [-2.11 to +7.91] |
| S6 tags: CH fade -> FC big | 641 | balls +8.4 pp | +0.3 to +14.5 | yes | +9.17 [-0.14 to +18.48] |
| S6 tags: CH fade -> FC ride | 400 | balls +11.9 pp | +3.4 to +18.1 | yes | -2.96 [-11.98 to +6.07] |
| S6 tags: CH fade -> SL gyro | 2,043 | balls -1.6 pp | -6.4 to +3.0 | no | -0.49 [-5.54 to +4.56] |
| S6 tags: CH fade -> SL tight | 6,615 | balls +2.3 pp | -1.0 to +5.4 | yes | -2.35 [-5.17 to +0.46] |
| S6 tags: CH fade -> SL sweeper | 2,115 | whiffs -1.3 pp | -4.0 to +1.7 | no | -3.66 [-8.06 to +0.74] |
| S6 tags: CH fade -> SL slurve | 188 | balls -9.5 pp | -24.1 to +7.8 | yes | +3.13 [-11.27 to +17.52] |
| S6 tags: CH fade -> CB 12-6 | 1,520 | fouls +1.5 pp | -1.8 to +5.0 | yes | -2.37 [-7.94 to +3.20] |
| S6 tags: CH fade -> CB sweeping | 1,866 | balls +3.3 pp | -2.0 to +7.9 | yes | +5.39 [-0.29 to +11.06] |
| S6 tags: CH fade -> CB power | 35 | called strikes -9.8 pp | -10.3 to +27.5 ⚑ | no | +17.88 [+2.88 to +32.88] |
| S6 tags: CH fade -> CB slow | 1,083 | whiffs -1.5 pp | -4.4 to +2.0 | no | -1.15 [-8.03 to +5.73] |
| S6 tags: CH drop -> FB rides | 1,686 | whiffs -3.3 pp | -5.2 to -1.1 | no | -3.94 [-8.34 to +0.46] |
| S6 tags: CH drop -> FB runs | 3,353 | called strikes +1.2 pp | -0.7 to +3.2 | no | -0.13 [-3.92 to +3.66] |
| S6 tags: CH drop -> FB cuts | 30 | whiffs -9.4 pp | -10.2 to +12.9 ⚑ | no | -17.43 [-35.49 to +0.63] |
| S6 tags: CH drop -> FB straight | 883 | called strikes -3.6 pp | -6.6 to +0.8 | no | +6.04 [-1.94 to +14.03] |
| S6 tags: CH drop -> SI run | 102 | balls in play +10.4 pp | -13.3 to +27.8 | yes | +9.59 [-9.69 to +28.88] |
| S6 tags: CH drop -> SI drop | 242 | balls +6.1 pp | -6.7 to +16.4 | no | +4.24 [-5.26 to +13.75] |
| S6 tags: CH drop -> SI two-seam | 603 | balls +8.8 pp | +0.9 to +15.1 | no | +1.21 [-5.97 to +8.38] |
| S6 tags: CH drop -> FC hard | 359 | whiffs -1.1 pp | -4.7 to +4.0 | no | +4.34 [-6.38 to +15.06] |
| S6 tags: CH drop -> FC big | 189 | balls +9.9 pp | -1.4 to +17.8 | yes | +9.50 [-3.74 to +22.75] |
| S6 tags: CH drop -> FC ride | 49 | balls +18.3 pp | +8.8 to +22.5 ⚑ | no | +8.21 [-19.19 to +35.60] |
| S6 tags: CH drop -> SL gyro | 1,034 | balls +3.9 pp | -2.5 to +9.5 | yes | +0.94 [-6.03 to +7.90] |
| S6 tags: CH drop -> SL tight | 2,188 | balls in play -1.8 pp | -4.9 to +1.6 | no | +1.92 [-2.73 to +6.57] |
| S6 tags: CH drop -> SL sweeper | 982 | balls +5.3 pp | -2.1 to +11.6 | yes | -4.11 [-9.34 to +1.12] |
| S6 tags: CH drop -> SL slurve | 29 | called strikes -5.8 pp | -8.9 to +3.9 | no | -14.11 [-41.83 to +13.61] |
| S6 tags: CH drop -> CB 12-6 | 303 | balls in play +2.3 pp | -4.3 to +10.3 | yes | +1.87 [-10.26 to +13.99] |
| S6 tags: CH drop -> CB sweeping | 777 | balls -6.5 pp | -14.2 to +1.5 | no | -5.91 [-12.04 to +0.21] |
| S6 tags: CH drop -> CB power | 1 | balls -58.1 pp | at bound (±5) | n/a | n/a [n/a] |
| S6 tags: CH drop -> CB slow | 224 | called strikes +6.6 pp | -0.2 to +15.0 | no | +3.62 [-7.85 to +15.09] |
| S6 tags: CH split -> FB rides | 592 | fouls +8.6 pp | +2.6 to +14.2 | no | +6.02 [-3.86 to +15.90] |
| S6 tags: CH split -> FB runs | 3,654 | balls -1.6 pp | -5.1 to +1.9 | no | -2.37 [-5.61 to +0.87] |
| S6 tags: CH split -> FB cuts | 10 | called strikes -5.9 pp | at bound (±5) | no | n/a [n/a] |
| S6 tags: CH split -> FB straight | 390 | balls -4.0 pp | -15.4 to +7.5 | yes | +6.71 [-4.93 to +18.35] |
| S6 tags: CH split -> SI run | 19 | balls +19.0 pp | -6.9 to +26.0 ⚑ | no | -5.82 [-47.22 to +35.57] |
| S6 tags: CH split -> SI drop | 42 | fouls -13.4 pp | -17.9 to +0.3 ⚑ | no | +9.56 [-8.13 to +27.25] |
| S6 tags: CH split -> SI two-seam | 478 | balls in play -2.8 pp | -8.4 to +4.0 | yes | -1.40 [-11.03 to +8.23] |
| S6 tags: CH split -> FC hard | 78 | fouls +11.6 pp | -12.3 to +28.0 | yes | -11.22 [-25.55 to +3.11] |
| S6 tags: CH split -> FC big | 134 | balls +13.4 pp | +5.3 to +18.9 ⚑ | no | -5.87 [-26.16 to +14.42] |
| S6 tags: CH split -> FC ride | 92 | balls in play +20.9 pp | +8.1 to +26.3 | no | +2.27 [-13.31 to +17.85] |
| S6 tags: CH split -> SL gyro | 572 | fouls +2.9 pp | -3.0 to +9.4 | no | +1.26 [-7.14 to +9.66] |
| S6 tags: CH split -> SL tight | 1,261 | called strikes -2.7 pp | -4.7 to +0.04 ⚑ | no | -5.26 [-10.41 to -0.12] |
| S6 tags: CH split -> SL sweeper | 496 | whiffs -5.1 pp | -9.4 to +1.0 | yes | -4.06 [-13.02 to +4.91] |
| S6 tags: CH split -> SL slurve | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: CH split -> CB 12-6 | 135 | balls +9.9 pp | -5.4 to +18.9 ⚑ | no | +7.47 [-18.36 to +33.30] |
| S6 tags: CH split -> CB sweeping | 350 | balls +9.6 pp | -3.2 to +18.2 | no | +0.48 [-10.13 to +11.10] |
| S6 tags: CH split -> CB power | 0 | no pitches | n/a | n/a | n/a |
| S6 tags: CH split -> CB slow | 211 | balls -5.7 pp | -18.4 to +6.1 | no | -8.05 [-19.32 to +3.21] |
| S6 tags: CH firm -> FB rides | 402 | fouls -5.6 pp | -11.0 to +1.1 | yes | +8.21 [-4.08 to +20.51] |
| S6 tags: CH firm -> FB runs | 622 | balls +4.9 pp | -0.8 to +10.0 | no | +9.03 [+0.33 to +17.73] |
| S6 tags: CH firm -> FB cuts | 1,315 | called strikes +1.6 pp | -1.3 to +5.0 | yes | -1.62 [-6.73 to +3.48] |
| S6 tags: CH firm -> FB straight | 795 | balls -5.5 pp | -17.4 to +6.5 | no | -3.07 [-10.06 to +3.92] |
| S6 tags: CH firm -> SI run | 174 | whiffs -4.3 pp | -6.9 to +1.3 | yes | -2.19 [-11.84 to +7.46] |
| S6 tags: CH firm -> SI drop | 674 | balls +13.4 pp | +7.8 to +17.6 | yes | -0.11 [-6.54 to +6.32] |
| S6 tags: CH firm -> SI two-seam | 664 | whiffs -1.7 pp | -4.0 to +1.3 ⚑ | yes | +1.27 [-5.37 to +7.91] |
| S6 tags: CH firm -> FC hard | 711 | balls in play +4.9 pp | -0.3 to +10.4 | no | +8.18 [-0.32 to +16.68] |
| S6 tags: CH firm -> FC big | 102 | called strikes -4.9 pp | -7.0 to +4.1 ⚑ | yes | +7.45 [-10.46 to +25.35] |
| S6 tags: CH firm -> FC ride | 27 | balls in play -19.0 pp | -22.8 to -1.4 ⚑ | no | -29.44 [-40.50 to -18.39] |
| S6 tags: CH firm -> SL gyro | 991 | balls -5.1 pp | -11.9 to +1.6 | yes | +11.12 [+4.18 to +18.05] |
| S6 tags: CH firm -> SL tight | 1,363 | balls +3.6 pp | -1.9 to +8.4 | no | +2.48 [-3.14 to +8.09] |
| S6 tags: CH firm -> SL sweeper | 1,263 | called strikes +2.1 pp | -1.0 to +5.7 | no | -1.87 [-7.80 to +4.06] |
| S6 tags: CH firm -> SL slurve | 89 | called strikes -10.5 pp | -11.8 to -6.1 ⚑ | no | +5.96 [-17.43 to +29.34] |
| S6 tags: CH firm -> CB 12-6 | 197 | balls -13.4 pp | -28.6 to +5.4 | no | +17.95 [+0.26 to +35.65] |
| S6 tags: CH firm -> CB sweeping | 1,141 | whiffs -1.8 pp | -5.0 to +2.2 | no | +2.45 [-4.05 to +8.96] |
| S6 tags: CH firm -> CB power | 54 | balls -31.2 pp | -35.9 to -10.8 ⚑ | yes | +3.22 [-22.40 to +28.84] |
| S6 tags: CH firm -> CB slow | 196 | called strikes +11.0 pp | +1.3 to +22.0 | no | +12.44 [-7.42 to +32.31] |

## Sandwich ranges vs 50 real re-draws

68 of 619 rows flagged on the main outcome, 10 on in-play value (⚑ = an end of the 50-re-draw range is more than a quarter of the sandwich range's width from the same end of the sandwich range).

| Term | Main outcome | Sandwich 90% range (aimed pp) | 50 re-draws 5th–95th (aimed pp) | Flag | In play: sandwich | In play: 50 re-draws | Flag |
|---|---|---|---|---|---|---|---|
| S1 base: FB up -> off-speed chase_down | called | -0.06 to -0.01 | -0.06 to -0.02 |  | +0.03 to +0.86 | +0.04 to +0.87 |  |
| S1 base: FB up -> off-speed strike | called | +0.42 to +0.72 | +0.40 to +0.74 |  | -0.04 to +0.19 | -0.03 to +0.18 |  |
| S1 bonus: FB rides up -> 12-6 CB / drop or split CH chase_down | ball | -2.40 to +2.88 | -2.64 to +3.58 |  | -4.69 to +0.76 | -4.62 to +0.41 |  |
| S1 bonus: FB rides up -> 12-6 CB / drop or split CH strike | whiff | +0.32 to +2.00 | +0.33 to +2.11 |  | -0.41 to +1.37 | -0.49 to +1.48 |  |
| S2 base: FB in -> off-speed chase_away | called | -0.23 to -0.11 | -0.24 to -0.12 |  | -0.21 to +0.36 | -0.25 to +0.33 |  |
| S2 base: FB in -> off-speed strike | called | +0.34 to +0.64 | +0.39 to +0.65 |  | -0.10 to +0.13 | -0.09 to +0.13 |  |
| S2 bonus: run/cut in -> sweeper/fade chase_away | ball | -1.38 to +2.73 | +0.29 to +2.79 | ⚑ | -1.23 to +2.21 | -0.78 to +2.46 |  |
| S2 bonus: run/cut in -> sweeper/fade strike | whiff | -1.89 to +0.02 | -1.95 to -0.37 |  | -0.05 to +1.85 | -0.14 to +1.95 |  |
| S3 base: fastball -> changeup | whiff | -3.02 to -2.27 | -2.98 to -2.34 |  | -0.98 to +0.58 | -1.20 to +0.45 |  |
| S3 bonus: run -> fade CH, rides -> drop CH | called | +0.11 to +2.40 | +0.13 to +2.63 |  | -2.60 to +1.95 | -2.59 to +1.97 |  |
| S4 base: two off-speed -> fastball | foul | -1.88 to -1.01 | -1.84 to -0.81 |  | -0.74 to +0.42 | -0.66 to +0.52 |  |
| S4 bonus: two off-speed -> riding FB | ball | -0.70 to +4.06 | -0.29 to +3.60 |  | -1.24 to +2.86 | -1.32 to +2.65 |  |
| S5 base: fastball -> fastball | ball | -3.25 to -2.66 | -3.28 to -2.68 |  | -5.98 to +2.48 | -6.88 to +1.94 |  |
| S6 kinds: FB -> SL | ball | +0.99 to +2.76 | +0.95 to +2.65 |  | -0.62 to +0.99 | -0.47 to +0.86 |  |
| S6 kinds: FB -> CB | ball | -4.07 to -1.79 | -3.60 to -1.88 |  | -1.22 to +1.36 | -0.71 to +1.21 |  |
| S6 kinds: SI -> SL | whiff | -2.26 to -0.83 | -2.29 to -0.73 |  | -1.93 to +0.24 | -1.93 to +0.17 |  |
| S6 kinds: SI -> CB | ball | -5.61 to -1.28 | -5.85 to -1.73 |  | +0.78 to +4.56 | +1.15 to +5.04 |  |
| S6 kinds: FC -> SL | foul | -0.06 to +3.05 | -0.13 to +2.48 |  | -2.10 to +2.64 | -2.75 to +2.36 |  |
| S6 kinds: FC -> CB | ball | -7.34 to -1.98 | -7.08 to -2.35 |  | -2.40 to +2.06 | -2.15 to +2.45 |  |
| S6 kinds: SL -> FB | ball | -3.76 to -2.04 | -3.62 to -2.13 |  | -4.11 to +4.46 | -4.92 to +3.84 |  |
| S6 kinds: SL -> SI | ball | -5.24 to -3.05 | -5.14 to -3.02 |  | -5.36 to +3.33 | -6.44 to +2.49 |  |
| S6 kinds: SL -> FC | ball | -7.22 to -1.99 | -6.79 to -2.47 |  | -6.08 to +3.64 | -6.41 to +2.77 |  |
| S6 kinds: SL -> CB | ball | -10.01 to -3.28 | -10.00 to -2.18 |  | -5.17 to +1.18 | -3.44 to +1.69 | ⚑ |
| S6 kinds: SL -> CH | foul | -3.34 to -1.53 | -3.25 to -1.50 |  | -3.41 to -0.42 | -3.55 to -0.22 |  |
| S6 kinds: CB -> FB | called | -2.13 to -1.28 | -2.23 to -1.34 |  | -4.06 to +4.62 | -4.68 to +3.96 |  |
| S6 kinds: CB -> SI | ball | -4.34 to -1.00 | -4.98 to -1.26 |  | -5.79 to +3.03 | -7.05 to +3.11 |  |
| S6 kinds: CB -> FC | ball | -7.53 to -2.67 | -7.98 to -2.60 |  | -4.75 to +4.75 | -5.45 to +4.43 |  |
| S6 kinds: CB -> SL | whiff | -0.68 to +3.19 | -0.48 to +3.30 |  | -3.86 to +2.32 | -3.93 to +1.85 |  |
| S6 kinds: CB -> CH | ball | -5.96 to -1.44 | -6.47 to -1.99 |  | -2.81 to +0.53 | -2.33 to +0.41 |  |
| S6 kinds: CH -> FB | called | -2.25 to -1.57 | -2.28 to -1.65 |  | -3.84 to +4.76 | -5.20 to +4.45 |  |
| S6 kinds: CH -> SI | ball | -5.25 to -2.73 | -5.35 to -2.65 |  | -4.59 to +4.10 | -5.90 to +3.36 |  |
| S6 kinds: CH -> FC | ball | -8.11 to -4.20 | -8.49 to -4.62 |  | -5.29 to +3.82 | -5.87 to +3.39 |  |
| S6 kinds: CH -> SL | whiff | -2.27 to -0.26 | -2.14 to -0.47 |  | -1.76 to +1.76 | -1.37 to +2.30 |  |
| S6 kinds: CH -> CB | ball | -7.28 to -2.79 | -7.84 to -2.80 |  | -3.37 to +1.19 | -2.64 to +1.18 |  |
| S6 tags: FB rides -> SI run | ball | +10.39 to +22.89 | +11.38 to +22.17 |  | -17.80 to +3.62 | -18.79 to +7.02 |  |
| S6 tags: FB rides -> SI drop | inplay | at bound (±5) | -39.94 to -39.94 | n/a | n/a | n/a | n/a |
| S6 tags: FB rides -> SI two-seam | called | -4.46 to +1.79 | -3.77 to +1.00 |  | -7.43 to +3.10 | -6.03 to +3.26 |  |
| S6 tags: FB rides -> FC hard | ball | -1.14 to +9.83 | -0.14 to +9.32 |  | -2.91 to +10.98 | -2.19 to +11.21 |  |
| S6 tags: FB rides -> FC big | ball | +2.47 to +12.73 | +3.91 to +11.71 |  | -5.86 to +5.98 | -5.03 to +4.22 |  |
| S6 tags: FB rides -> FC ride | ball | -1.60 to +14.14 | -2.12 to +13.51 |  | -14.21 to +1.60 | -14.67 to -1.62 |  |
| S6 tags: FB rides -> SL gyro | ball | -2.45 to +5.27 | -1.77 to +5.50 |  | -5.15 to +0.80 | -5.35 to +0.94 |  |
| S6 tags: FB rides -> SL tight | ball | -0.19 to +3.84 | -0.25 to +3.84 |  | -3.78 to -0.17 | -3.41 to -0.33 |  |
| S6 tags: FB rides -> SL sweeper | called | -2.84 to +0.68 | -2.98 to +0.66 |  | -7.73 to -1.11 | -6.75 to -0.19 |  |
| S6 tags: FB rides -> SL slurve | called | -1.12 to +8.39 | -1.41 to +7.70 |  | -16.01 to +14.49 | -13.93 to +10.77 |  |
| S6 tags: FB rides -> CB 12-6 | ball | +0.33 to +6.66 | -0.10 to +6.33 |  | -1.78 to +6.31 | -1.12 to +5.64 |  |
| S6 tags: FB rides -> CB sweeping | ball | +1.42 to +8.83 | +1.55 to +7.73 |  | -4.89 to +2.06 | -4.14 to +1.71 |  |
| S6 tags: FB rides -> CB slow | called | -0.66 to +3.32 | -0.85 to +2.60 |  | -1.83 to +6.22 | -0.39 to +5.73 |  |
| S6 tags: FB rides -> CH fade | foul | -2.90 to +0.47 | -2.85 to +0.37 |  | -4.04 to +0.37 | -3.64 to -0.31 |  |
| S6 tags: FB rides -> CH split | inplay | -6.78 to +3.92 | -6.19 to +3.51 |  | -5.96 to +9.75 | -5.02 to +10.16 |  |
| S6 tags: FB rides -> CH firm | ball | +4.60 to +16.90 | +3.87 to +16.21 |  | +1.34 to +17.75 | +3.09 to +21.11 |  |
| S6 tags: FB runs -> SI run | inplay | -3.40 to +7.26 | -2.42 to +6.77 |  | -5.61 to +1.78 | -5.09 to +1.91 |  |
| S6 tags: FB runs -> SI drop | ball | -7.58 to +2.94 | -6.81 to +2.88 |  | +0.31 to +7.73 | +0.35 to +8.49 |  |
| S6 tags: FB runs -> SI two-seam | inplay | -1.04 to +7.61 | -1.51 to +6.51 |  | -9.45 to -0.44 | -8.51 to -0.18 |  |
| S6 tags: FB runs -> FC hard | foul | -6.83 to -0.36 | -6.22 to +0.38 |  | -4.61 to +5.65 | -2.59 to +6.30 |  |
| S6 tags: FB runs -> FC big | ball | -1.11 to +8.88 | -2.36 to +8.64 |  | -3.93 to +6.69 | -4.06 to +5.67 |  |
| S6 tags: FB runs -> FC ride | foul | -14.93 to +4.99 | -14.15 to +2.98 |  | -6.14 to +13.80 | -5.20 to +13.07 |  |
| S6 tags: FB runs -> SL gyro | whiff | -2.75 to -0.02 | -2.96 to -0.38 |  | -3.01 to +1.60 | -2.86 to +1.28 |  |
| S6 tags: FB runs -> SL tight | foul | -0.17 to +2.23 | -0.36 to +1.86 |  | -0.19 to +3.53 | +0.44 to +3.45 |  |
| S6 tags: FB runs -> SL sweeper | inplay | -3.70 to +0.33 | -3.58 to +0.19 |  | -2.86 to +3.32 | -2.14 to +3.89 |  |
| S6 tags: FB runs -> SL slurve | ball | -21.53 to +0.04 | -21.90 to +1.64 |  | -7.24 to +7.90 | -6.36 to +9.44 |  |
| S6 tags: FB runs -> CB 12-6 | ball | -11.27 to +2.69 | -9.73 to +2.43 |  | -2.94 to +10.25 | -3.22 to +9.31 |  |
| S6 tags: FB runs -> CB sweeping | ball | -4.60 to +1.76 | -4.28 to +0.97 |  | -2.83 to +2.69 | -1.73 to +2.14 |  |
| S6 tags: FB runs -> CB power | called | at bound (±5) | -22.67 to -22.67 | n/a | -30.32 to +4.59 | -35.35 to +6.81 |  |
| S6 tags: FB runs -> CB slow | foul | -5.50 to +1.33 | -4.94 to +0.64 |  | -7.64 to +3.35 | -6.03 to +2.52 |  |
| S6 tags: FB runs -> CH drop | ball | +1.29 to +9.15 | +2.09 to +8.42 |  | -4.12 to +1.74 | -4.14 to +2.34 |  |
| S6 tags: FB runs -> CH split | whiff | -3.80 to +1.15 | -4.46 to +1.10 |  | -2.37 to +3.69 | -1.38 to +3.71 |  |
| S6 tags: FB runs -> CH firm | whiff | -5.72 to +2.31 | -5.52 to +1.28 |  | -7.58 to +5.52 | -6.70 to +4.48 |  |
| S6 tags: FB cuts -> SI drop | inplay | -23.65 to +11.48 | -24.10 to -1.16 | ⚑ | +45.75 to +59.26 | +44.06 to +56.55 |  |
| S6 tags: FB cuts -> SI two-seam | ball | +2.58 to +13.97 | +0.78 to +13.32 |  | -5.81 to +6.64 | -5.56 to +6.61 |  |
| S6 tags: FB cuts -> FC hard | called | +2.37 to +17.62 | +2.32 to +15.43 |  | -1.48 to +17.03 | -1.79 to +15.32 |  |
| S6 tags: FB cuts -> FC big | inplay | +1.01 to +15.29 | -0.37 to +13.70 |  | -19.07 to -5.59 | -21.04 to -5.84 |  |
| S6 tags: FB cuts -> FC ride | ball | -27.23 to +14.07 | -31.06 to +9.89 |  | -44.29 to +6.56 | -41.70 to +10.92 |  |
| S6 tags: FB cuts -> SL gyro | inplay | +0.67 to +8.54 | +0.41 to +6.74 |  | -6.07 to +6.91 | -5.84 to +7.12 |  |
| S6 tags: FB cuts -> SL tight | called | -2.11 to +0.28 | -2.03 to +0.27 |  | -3.64 to +1.53 | -3.85 to +1.63 |  |
| S6 tags: FB cuts -> SL sweeper | foul | +0.25 to +5.82 | +0.20 to +5.00 |  | -4.10 to +2.47 | -4.57 to +3.44 |  |
| S6 tags: FB cuts -> SL slurve | called | -6.56 to +2.80 | -7.23 to -0.85 | ⚑ | -18.72 to -1.55 | -16.62 to -3.72 |  |
| S6 tags: FB cuts -> CB 12-6 | called | -1.16 to +4.83 | -0.87 to +3.84 |  | -6.60 to +4.97 | -6.39 to +7.03 |  |
| S6 tags: FB cuts -> CB sweeping | whiff | -0.11 to +5.81 | +0.30 to +4.72 |  | -5.88 to +3.13 | -5.51 to +3.72 |  |
| S6 tags: FB cuts -> CB power | ball | -34.78 to +6.16 | -33.79 to +2.84 |  | -34.22 to -6.07 | -31.45 to -5.11 |  |
| S6 tags: FB cuts -> CB slow | foul | -5.78 to +0.21 | -6.02 to -0.79 |  | -10.16 to +2.21 | -8.77 to +2.62 |  |
| S6 tags: FB cuts -> CH fade | ball | +2.47 to +10.05 | +1.76 to +10.27 |  | -7.16 to +0.42 | -6.11 to -0.68 |  |
| S6 tags: FB cuts -> CH drop | inplay | -16.53 to -13.52 | -16.45 to -14.48 | ⚑ | -37.08 to -26.43 | -36.88 to -26.67 |  |
| S6 tags: FB cuts -> CH split | called | at bound (±5) | -14.71 to -14.71 | n/a | -27.37 to +24.03 | -34.41 to +26.62 |  |
| S6 tags: FB cuts -> CH firm | ball | +0.75 to +11.82 | +1.31 to +11.30 |  | -6.16 to +4.37 | -6.31 to +4.38 |  |
| S6 tags: FB straight -> SI run | whiff | +0.54 to +19.11 | +1.12 to +18.71 |  | -16.04 to +21.28 | -14.68 to +30.19 |  |
| S6 tags: FB straight -> SI drop | inplay | -7.99 to -0.28 | -7.63 to -1.61 |  | -5.93 to +1.76 | -6.27 to +1.94 |  |
| S6 tags: FB straight -> SI two-seam | foul | +2.27 to +12.60 | +2.59 to +12.73 |  | -9.61 to +13.36 | -8.43 to +13.41 |  |
| S6 tags: FB straight -> FC hard | foul | -3.01 to +6.26 | -2.84 to +6.03 |  | +1.26 to +12.53 | +1.49 to +12.12 |  |
| S6 tags: FB straight -> FC big | ball | -3.29 to +13.22 | -6.03 to +12.22 |  | -10.71 to +12.60 | -9.63 to +14.35 |  |
| S6 tags: FB straight -> FC ride | foul | at bound (±5) | -21.72 to -21.72 | n/a | n/a | n/a | n/a |
| S6 tags: FB straight -> SL gyro | ball | -7.44 to +1.27 | -6.25 to +0.57 |  | -2.57 to +4.48 | -2.68 to +4.61 |  |
| S6 tags: FB straight -> SL tight | ball | -6.00 to -0.63 | -5.37 to -0.73 |  | -2.01 to +2.72 | -1.68 to +3.12 |  |
| S6 tags: FB straight -> SL sweeper | ball | -9.96 to -3.14 | -9.14 to -3.83 |  | -4.28 to +1.45 | -4.20 to +1.31 |  |
| S6 tags: FB straight -> SL slurve | inplay | -4.37 to +13.89 | -5.71 to +11.34 |  | -9.07 to +17.67 | -6.68 to +17.92 |  |
| S6 tags: FB straight -> CB 12-6 | ball | +0.99 to +12.06 | +1.88 to +10.72 |  | -5.95 to +8.95 | -5.60 to +10.36 |  |
| S6 tags: FB straight -> CB sweeping | ball | -7.01 to +1.44 | -6.64 to +0.47 |  | +0.63 to +8.34 | +1.34 to +8.44 |  |
| S6 tags: FB straight -> CB power | called | -15.56 to -12.31 | -15.55 to -9.10 | ⚑ | -51.63 to -29.68 | -52.62 to -28.09 |  |
| S6 tags: FB straight -> CB slow | foul | -6.84 to +1.77 | -7.53 to -0.17 |  | -12.59 to +5.43 | -11.78 to +7.77 |  |
| S6 tags: FB straight -> CH fade | ball | +1.48 to +8.41 | +0.89 to +8.40 |  | -2.96 to +4.42 | -2.99 to +4.08 |  |
| S6 tags: FB straight -> CH drop | called | -3.22 to +1.25 | -3.35 to +0.06 | ⚑ | -2.94 to +8.05 | -2.89 to +6.38 |  |
| S6 tags: FB straight -> CH split | ball | -3.10 to +14.78 | -20.42 to +12.66 | ⚑ | -6.10 to +11.42 | -3.01 to +11.11 |  |
| S6 tags: FB straight -> CH firm | inplay | -7.59 to +4.77 | -7.70 to +2.00 |  | -0.77 to +11.78 | -0.61 to +10.73 |  |
| S6 tags: SI run -> FB rides | called | -10.20 to +5.90 | -10.60 to +1.95 |  | -22.14 to +22.59 | -20.67 to +25.71 |  |
| S6 tags: SI run -> FB runs | ball | -0.41 to +9.41 | +0.45 to +9.05 |  | -0.79 to +12.53 | -0.22 to +12.18 |  |
| S6 tags: SI run -> FB straight | foul | -23.89 to -9.85 | -23.40 to -7.80 |  | -26.20 to -6.65 | -24.23 to -5.83 |  |
| S6 tags: SI run -> FC hard | called | -1.78 to +15.34 | -3.39 to +13.81 |  | -17.29 to +20.08 | -15.22 to +19.90 |  |
| S6 tags: SI run -> FC big | ball | -5.34 to +12.48 | -5.82 to +11.83 |  | -7.39 to +8.02 | -6.68 to +6.72 |  |
| S6 tags: SI run -> FC ride | foul | -17.48 to -7.96 | -18.03 to -8.48 |  | -38.46 to +3.61 | -34.55 to +2.11 |  |
| S6 tags: SI run -> SL gyro | ball | -2.69 to +8.19 | -2.22 to +7.13 |  | -5.75 to +5.56 | -5.78 to +3.88 |  |
| S6 tags: SI run -> SL tight | ball | +0.54 to +11.62 | -0.65 to +10.06 |  | -6.63 to +2.56 | -5.74 to +2.20 |  |
| S6 tags: SI run -> SL sweeper | called | +0.35 to +7.18 | +0.91 to +7.61 |  | -4.38 to +6.96 | -3.41 to +6.31 |  |
| S6 tags: SI run -> SL slurve | inplay | -9.92 to +6.99 | -10.54 to +4.69 |  | -15.35 to +11.77 | -20.53 to +11.11 |  |
| S6 tags: SI run -> CB 12-6 | called | -8.57 to +43.14 | -7.93 to +40.37 |  | -37.52 to +115.92 | -29.58 to +107.75 |  |
| S6 tags: SI run -> CB sweeping | ball | -12.05 to +4.35 | -8.52 to +5.14 |  | -10.02 to +5.61 | -8.21 to +4.67 |  |
| S6 tags: SI run -> CB slow | foul | -11.48 to +35.36 | -10.10 to +34.41 |  | -50.63 to -36.27 | -49.92 to -35.90 |  |
| S6 tags: SI run -> CH drop | called | -5.19 to -2.47 | -5.55 to -3.69 | ⚑ | -13.67 to +11.86 | -12.43 to +10.82 |  |
| S6 tags: SI run -> CH split | ball | -0.48 to +26.41 | -28.00 to +24.17 | ⚑ | +34.37 to +57.95 | +35.21 to +61.77 |  |
| S6 tags: SI run -> CH firm | ball | +3.99 to +18.38 | -2.15 to +17.86 | ⚑ | -9.44 to +15.85 | -7.56 to +17.00 |  |
| S6 tags: SI drop -> FB runs | ball | -1.61 to +8.94 | +0.85 to +9.71 |  | -2.51 to +7.24 | -2.20 to +8.85 |  |
| S6 tags: SI drop -> FB cuts | whiff | -3.28 to +39.55 | -0.14 to +36.02 |  | -38.72 to +35.26 | -36.09 to +25.26 |  |
| S6 tags: SI drop -> FB straight | ball | -2.83 to +7.64 | -3.81 to +7.98 |  | -7.88 to +2.20 | -7.55 to +0.56 |  |
| S6 tags: SI drop -> FC hard | inplay | -4.00 to +1.98 | -3.99 to +1.67 |  | -2.65 to +6.50 | -1.34 to +7.05 |  |
| S6 tags: SI drop -> FC big | ball | -7.82 to +13.92 | -14.33 to +12.26 | ⚑ | +1.31 to +21.51 | +4.36 to +19.92 |  |
| S6 tags: SI drop -> SL gyro | whiff | -4.37 to +1.05 | -4.85 to +0.26 |  | -1.77 to +7.03 | -2.48 to +8.15 |  |
| S6 tags: SI drop -> SL tight | foul | -2.79 to +1.16 | -3.16 to +0.66 |  | -5.56 to +0.08 | -4.71 to -0.49 |  |
| S6 tags: SI drop -> SL sweeper | foul | -4.02 to -0.50 | -4.52 to -0.59 |  | -0.82 to +3.46 | -0.55 to +3.60 |  |
| S6 tags: SI drop -> SL slurve | called | -2.39 to +16.26 | -3.30 to +12.13 |  | -11.85 to +13.05 | -12.58 to +15.01 |  |
| S6 tags: SI drop -> CB 12-6 | foul | -11.02 to +0.80 | -11.73 to -3.71 | ⚑ | -25.92 to +7.91 | -28.32 to +7.83 |  |
| S6 tags: SI drop -> CB sweeping | called | -3.98 to +1.12 | -4.23 to +1.90 |  | -1.94 to +7.50 | -2.75 to +7.05 |  |
| S6 tags: SI drop -> CB power | ball | +8.99 to +26.90 | -26.94 to +27.65 | ⚑ | -31.83 to -2.20 | -27.77 to +1.37 |  |
| S6 tags: SI drop -> CB slow | called | -8.78 to +17.21 | -8.83 to +9.61 | ⚑ | -7.59 to +39.77 | -10.20 to +39.43 |  |
| S6 tags: SI drop -> CH fade | inplay | -13.66 to +0.21 | -13.84 to -1.46 |  | -24.98 to +5.73 | -26.64 to +6.09 |  |
| S6 tags: SI drop -> CH drop | ball | +0.67 to +14.21 | -3.54 to +13.78 | ⚑ | -19.68 to -6.06 | -18.59 to -4.47 |  |
| S6 tags: SI drop -> CH split | called | at bound (±5) | -6.32 to -6.32 | n/a | -1.47 to +58.15 | -5.56 to +65.22 |  |
| S6 tags: SI drop -> CH firm | inplay | +0.65 to +13.09 | +0.38 to +11.46 |  | -6.43 to +3.93 | -7.08 to +6.95 | ⚑ |
| S6 tags: SI two-seam -> FB rides | called | -0.16 to +7.76 | +0.20 to +7.02 |  | -8.05 to +3.56 | -6.87 to +5.55 |  |
| S6 tags: SI two-seam -> FB runs | foul | -4.72 to +2.29 | -5.15 to +1.41 |  | -4.78 to +7.07 | -3.90 to +6.66 |  |
| S6 tags: SI two-seam -> FB cuts | called | -1.22 to +7.14 | -1.54 to +6.28 |  | -7.91 to +7.29 | -7.26 to +8.04 |  |
| S6 tags: SI two-seam -> FB straight | foul | -7.91 to +1.33 | -8.74 to +0.01 |  | -5.99 to +11.39 | -5.99 to +9.68 |  |
| S6 tags: SI two-seam -> FC hard | inplay | -7.83 to +0.76 | -7.67 to -0.17 |  | -6.99 to +4.37 | -5.40 to +4.94 |  |
| S6 tags: SI two-seam -> FC big | inplay | -1.87 to +10.55 | -2.21 to +10.14 |  | -8.99 to +4.25 | -9.18 to +3.27 |  |
| S6 tags: SI two-seam -> FC ride | called | +2.72 to +17.92 | -2.28 to +16.84 | ⚑ | -18.85 to -4.18 | -17.67 to -3.25 |  |
| S6 tags: SI two-seam -> SL gyro | ball | +2.17 to +8.19 | +2.61 to +7.51 |  | -0.40 to +6.10 | +0.35 to +5.69 |  |
| S6 tags: SI two-seam -> SL tight | foul | -3.23 to -0.36 | -3.05 to -0.58 |  | -0.45 to +3.92 | -1.39 to +3.89 |  |
| S6 tags: SI two-seam -> SL sweeper | ball | -16.61 to -5.50 | -17.12 to -4.74 |  | -1.52 to +6.87 | -0.41 to +6.28 |  |
| S6 tags: SI two-seam -> SL slurve | ball | +4.17 to +15.99 | +3.47 to +14.56 |  | -17.61 to -3.97 | -18.72 to -2.71 |  |
| S6 tags: SI two-seam -> CB 12-6 | ball | +2.58 to +13.88 | +1.71 to +13.14 |  | -5.99 to +7.11 | -6.16 to +6.68 |  |
| S6 tags: SI two-seam -> CB sweeping | ball | +0.57 to +7.26 | +1.90 to +8.05 |  | -4.21 to +2.37 | -4.34 to +2.23 |  |
| S6 tags: SI two-seam -> CB slow | ball | +6.00 to +12.82 | +5.93 to +12.31 |  | -9.80 to +3.58 | -8.93 to +2.72 |  |
| S6 tags: SI two-seam -> CH fade | ball | -2.78 to +5.83 | -2.35 to +5.50 |  | -4.14 to +2.64 | -3.99 to +2.57 |  |
| S6 tags: SI two-seam -> CH drop | ball | -0.65 to +13.76 | -0.43 to +12.09 |  | -13.14 to -0.98 | -11.74 to -1.72 |  |
| S6 tags: SI two-seam -> CH split | ball | +3.31 to +13.99 | +3.62 to +12.86 |  | +0.13 to +23.33 | +2.14 to +21.04 |  |
| S6 tags: SI two-seam -> CH firm | ball | +6.86 to +15.38 | +6.25 to +15.07 |  | -5.46 to +5.19 | -4.59 to +6.00 |  |
| S6 tags: FC hard -> FB rides | inplay | +1.46 to +9.71 | +1.21 to +9.68 |  | -8.73 to +3.39 | -9.28 to +2.82 |  |
| S6 tags: FC hard -> FB runs | ball | -8.36 to +4.05 | -7.74 to +3.19 |  | -4.11 to +11.51 | -1.87 to +11.66 |  |
| S6 tags: FC hard -> FB cuts | ball | -18.70 to -2.56 | -18.75 to -4.06 |  | -12.57 to +6.05 | -10.23 to +8.90 |  |
| S6 tags: FC hard -> FB straight | ball | +1.04 to +11.79 | +1.05 to +11.31 |  | -1.88 to +12.69 | -1.15 to +12.59 |  |
| S6 tags: FC hard -> SI run | ball | -7.42 to +20.36 | -24.20 to +17.35 | ⚑ | -16.16 to +43.21 | -9.81 to +52.05 |  |
| S6 tags: FC hard -> SI drop | foul | -6.97 to -1.09 | -7.98 to -1.73 |  | -4.86 to +2.48 | -4.00 to +3.17 |  |
| S6 tags: FC hard -> SI two-seam | foul | -5.59 to +1.94 | -5.53 to +0.72 |  | -0.60 to +11.39 | -0.74 to +10.05 |  |
| S6 tags: FC hard -> SL gyro | inplay | -0.72 to +13.03 | -3.55 to +11.43 |  | -7.50 to +6.31 | -7.58 to +7.90 |  |
| S6 tags: FC hard -> SL tight | inplay | -1.81 to +5.06 | -2.04 to +4.27 |  | -5.13 to +3.57 | -5.45 to +5.02 |  |
| S6 tags: FC hard -> SL sweeper | foul | -3.61 to +1.67 | -3.60 to +1.13 |  | -1.53 to +6.79 | -1.36 to +7.02 |  |
| S6 tags: FC hard -> SL slurve | ball | -7.56 to +16.29 | -6.41 to +16.66 |  | -27.13 to +8.30 | -24.64 to +6.76 |  |
| S6 tags: FC hard -> CB 12-6 | foul | -0.69 to +7.22 | -1.45 to +6.12 |  | -4.43 to +8.44 | -3.49 to +9.52 |  |
| S6 tags: FC hard -> CB sweeping | ball | -0.39 to +8.97 | -0.38 to +8.60 |  | -2.52 to +5.88 | -3.19 to +5.59 |  |
| S6 tags: FC hard -> CB power | ball | -15.70 to +20.91 | -11.67 to +20.50 |  | -36.91 to -12.43 | -34.56 to -9.10 |  |
| S6 tags: FC hard -> CB slow | called | -5.49 to +4.34 | -6.11 to +4.06 |  | -13.35 to +6.79 | -12.21 to +5.26 |  |
| S6 tags: FC hard -> CH fade | whiff | -2.43 to +4.86 | -3.29 to +3.95 |  | -9.30 to -1.08 | -8.59 to -1.98 |  |
| S6 tags: FC hard -> CH drop | called | +0.26 to +9.47 | -0.78 to +7.77 |  | -6.20 to +13.35 | -6.10 to +14.12 |  |
| S6 tags: FC hard -> CH split | ball | -33.50 to -13.07 | -35.16 to -7.64 | ⚑ | -24.06 to +17.13 | -19.27 to +16.87 |  |
| S6 tags: FC hard -> CH firm | foul | -11.89 to -0.36 | -11.47 to -0.11 |  | +2.15 to +16.26 | +1.80 to +17.71 |  |
| S6 tags: FC big -> FB rides | called | -5.25 to -0.01 | -5.14 to -1.04 |  | -7.67 to +4.36 | -7.06 to +3.39 |  |
| S6 tags: FC big -> FB runs | ball | -9.58 to +1.58 | -7.37 to +2.44 |  | -6.26 to +2.53 | -6.78 to +2.76 |  |
| S6 tags: FC big -> FB cuts | ball | -9.11 to +20.15 | -8.60 to +22.13 |  | -6.61 to +17.60 | -3.91 to +16.05 |  |
| S6 tags: FC big -> FB straight | inplay | -5.51 to +13.26 | -10.70 to +10.69 | ⚑ | -3.85 to +16.62 | -1.85 to +12.27 |  |
| S6 tags: FC big -> SI run | ball | -3.31 to +12.49 | -3.00 to +11.40 |  | -5.24 to +9.31 | -6.34 to +8.96 |  |
| S6 tags: FC big -> SI drop | ball | -4.94 to +14.05 | -4.25 to +12.96 |  | -3.32 to +11.46 | -1.57 to +12.20 |  |
| S6 tags: FC big -> SI two-seam | ball | +5.88 to +16.36 | +5.31 to +16.69 |  | -12.93 to +1.22 | -13.67 to +2.68 |  |
| S6 tags: FC big -> SL gyro | foul | -14.85 to +2.91 | -15.87 to -1.97 | ⚑ | -18.56 to +9.01 | -18.57 to +12.65 |  |
| S6 tags: FC big -> SL tight | inplay | -9.79 to +2.77 | -9.65 to +2.40 |  | -13.94 to +12.82 | -11.01 to +15.20 |  |
| S6 tags: FC big -> SL sweeper | inplay | -7.25 to +3.24 | -6.33 to +2.69 |  | -5.33 to +11.03 | -4.66 to +9.19 |  |
| S6 tags: FC big -> SL slurve | ball | +8.04 to +19.94 | +6.37 to +20.49 |  | -41.69 to -15.03 | -39.10 to -18.04 |  |
| S6 tags: FC big -> CB 12-6 | whiff | -0.87 to +12.61 | -0.56 to +10.19 |  | -1.88 to +27.55 | -5.13 to +30.88 |  |
| S6 tags: FC big -> CB sweeping | whiff | -15.55 to -9.37 | -15.52 to -11.45 | ⚑ | -13.13 to +7.82 | -12.56 to +11.74 |  |
| S6 tags: FC big -> CB slow | called | +0.74 to +18.58 | -0.57 to +16.52 |  | -6.04 to +18.39 | -7.90 to +16.17 |  |
| S6 tags: FC big -> CH fade | inplay | -15.72 to -6.21 | -16.26 to -7.72 |  | -2.64 to +13.98 | -0.64 to +11.25 |  |
| S6 tags: FC big -> CH drop | foul | -14.34 to -2.60 | -13.40 to -1.94 |  | -6.16 to +22.95 | -9.25 to +20.56 |  |
| S6 tags: FC big -> CH split | ball | -0.47 to +16.96 | -1.86 to +16.79 |  | -6.77 to +14.28 | -4.78 to +11.71 |  |
| S6 tags: FC big -> CH firm | ball | -35.59 to -15.23 | -34.52 to -15.09 |  | -25.50 to -3.03 | -24.33 to -4.71 |  |
| S6 tags: FC ride -> FB rides | whiff | -5.63 to +2.77 | -6.27 to +0.22 | ⚑ | -13.48 to +14.30 | -12.80 to +12.71 |  |
| S6 tags: FC ride -> FB runs | ball | +4.83 to +22.10 | +3.63 to +21.71 |  | -17.36 to +1.04 | -16.36 to +1.22 |  |
| S6 tags: FC ride -> FB cuts | ball | +7.81 to +20.67 | -27.26 to +20.54 | ⚑ | -38.48 to -28.58 | -37.96 to -28.38 |  |
| S6 tags: FC ride -> FB straight | inplay | -6.61 to -5.84 | -6.57 to -6.49 | ⚑ | n/a | n/a | n/a |
| S6 tags: FC ride -> SI run | called | -12.14 to +10.11 | -12.35 to +5.21 |  | -26.07 to +19.03 | -26.21 to +24.47 |  |
| S6 tags: FC ride -> SI two-seam | ball | +0.23 to +14.40 | +2.13 to +13.67 |  | -4.31 to +12.17 | -3.98 to +14.21 |  |
| S6 tags: FC ride -> SL gyro | called | at bound (±5) | -10.31 to -10.31 | n/a | n/a | n/a | n/a |
| S6 tags: FC ride -> SL tight | called | -1.49 to +11.24 | -2.18 to +13.10 |  | -14.15 to +1.70 | -13.59 to +2.52 |  |
| S6 tags: FC ride -> SL sweeper | ball | -37.09 to -1.62 | -33.70 to +3.86 |  | -19.71 to +2.04 | -25.06 to +3.31 |  |
| S6 tags: FC ride -> CB 12-6 | foul | -17.18 to +0.32 | -17.26 to -6.33 | ⚑ | -30.91 to +74.79 | -24.01 to +90.80 |  |
| S6 tags: FC ride -> CB sweeping | ball | -4.81 to +13.19 | -5.21 to +12.41 |  | -14.23 to +3.89 | -14.67 to +0.60 |  |
| S6 tags: FC ride -> CB slow | ball | -8.91 to +22.75 | -2.41 to +21.60 |  | -14.52 to +18.80 | -10.89 to +29.46 | ⚑ |
| S6 tags: FC ride -> CH fade | ball | +10.46 to +21.11 | +10.90 to +20.59 |  | -1.54 to +14.97 | -0.26 to +14.36 |  |
| S6 tags: FC ride -> CH drop | called | -5.52 to +0.74 | -6.18 to -1.39 | ⚑ | -17.02 to +4.90 | -18.98 to +5.23 |  |
| S6 tags: FC ride -> CH split | ball | -8.24 to +20.40 | -22.80 to +19.23 | ⚑ | -29.75 to -3.51 | -29.05 to +3.14 | ⚑ |
| S6 tags: FC ride -> CH firm | called | +1.36 to +27.79 | -3.17 to +25.21 |  | -21.34 to +11.28 | -17.69 to +16.68 |  |
| S6 tags: SL gyro -> FB rides | inplay | -1.15 to +3.14 | -1.04 to +3.62 |  | -0.19 to +7.00 | +0.86 to +6.91 |  |
| S6 tags: SL gyro -> FB runs | inplay | -2.84 to -0.02 | -2.70 to -0.07 |  | -3.29 to +1.58 | -2.85 to +2.40 |  |
| S6 tags: SL gyro -> FB cuts | whiff | +1.63 to +8.35 | +1.92 to +7.78 |  | -8.83 to +3.88 | -8.17 to +2.95 |  |
| S6 tags: SL gyro -> FB straight | called | -3.33 to +0.74 | -3.47 to +0.29 |  | -0.90 to +6.87 | +0.03 to +7.33 |  |
| S6 tags: SL gyro -> SI run | foul | -7.63 to -0.02 | -6.12 to +0.38 |  | -7.94 to -0.53 | -7.91 to +0.06 |  |
| S6 tags: SL gyro -> SI drop | ball | -1.63 to +7.19 | -3.15 to +6.56 |  | -3.80 to +4.36 | -3.60 to +3.33 |  |
| S6 tags: SL gyro -> SI two-seam | inplay | +0.86 to +5.49 | +1.04 to +5.07 |  | +0.21 to +5.88 | +0.91 to +5.43 |  |
| S6 tags: SL gyro -> FC hard | ball | +1.44 to +14.51 | +2.50 to +11.98 |  | -17.07 to -4.28 | -14.75 to -3.61 |  |
| S6 tags: SL gyro -> FC big | inplay | -17.61 to +15.42 | -17.68 to +12.92 |  | -26.80 to +20.53 | -25.91 to +23.78 |  |
| S6 tags: SL gyro -> FC ride | foul | at bound (±5) | -23.02 to -23.02 | n/a | n/a | n/a | n/a |
| S6 tags: SL gyro -> CB 12-6 | foul | -6.34 to +0.50 | -5.89 to -1.08 |  | -3.24 to +8.43 | -3.41 to +7.41 |  |
| S6 tags: SL gyro -> CB sweeping | ball | -2.36 to +9.06 | -0.83 to +9.03 |  | -4.80 to +7.21 | -4.15 to +5.31 |  |
| S6 tags: SL gyro -> CB power | inplay | -17.02 to -0.62 | -18.30 to -4.32 |  | -35.78 to +25.33 | -42.81 to +24.43 |  |
| S6 tags: SL gyro -> CB slow | inplay | -10.72 to +1.76 | -11.06 to +1.61 |  | -1.30 to +25.78 | -2.22 to +22.55 |  |
| S6 tags: SL gyro -> CH fade | inplay | -5.84 to +0.79 | -6.33 to +1.11 |  | -3.79 to +4.88 | -4.12 to +4.70 |  |
| S6 tags: SL gyro -> CH drop | inplay | -7.25 to +0.32 | -7.19 to -0.23 |  | -8.45 to +1.64 | -10.01 to +0.93 |  |
| S6 tags: SL gyro -> CH split | ball | +0.61 to +14.22 | +0.59 to +12.93 |  | -1.43 to +12.10 | -2.30 to +11.85 |  |
| S6 tags: SL gyro -> CH firm | called | -3.31 to +1.67 | -3.92 to -0.35 | ⚑ | -5.04 to +6.12 | -5.68 to +7.40 |  |
| S6 tags: SL tight -> FB rides | inplay | +0.54 to +3.42 | +0.60 to +3.05 |  | -5.30 to -0.76 | -5.56 to -1.08 |  |
| S6 tags: SL tight -> FB runs | called | +0.69 to +2.98 | +0.49 to +3.27 |  | -2.94 to +0.99 | -2.65 to +0.79 |  |
| S6 tags: SL tight -> FB cuts | inplay | +1.54 to +5.34 | +1.53 to +5.23 |  | -3.00 to +2.31 | -3.00 to +1.83 |  |
| S6 tags: SL tight -> FB straight | ball | -5.91 to +0.22 | -5.66 to +0.11 |  | -6.02 to -1.37 | -6.34 to -1.93 |  |
| S6 tags: SL tight -> SI run | inplay | -0.05 to +8.10 | -0.78 to +8.88 |  | -3.94 to +4.16 | -4.41 to +2.85 |  |
| S6 tags: SL tight -> SI drop | inplay | -1.52 to +3.45 | -1.74 to +3.70 |  | -2.01 to +3.01 | -2.29 to +2.25 |  |
| S6 tags: SL tight -> SI two-seam | inplay | +0.94 to +4.25 | +0.74 to +4.64 |  | -1.70 to +2.20 | -1.75 to +1.46 |  |
| S6 tags: SL tight -> FC hard | ball | -2.93 to +6.66 | -3.60 to +5.43 |  | -4.02 to +5.13 | -2.95 to +5.10 |  |
| S6 tags: SL tight -> FC big | called | -1.37 to +8.97 | -1.21 to +8.62 |  | -14.83 to +5.81 | -15.28 to +2.99 |  |
| S6 tags: SL tight -> FC ride | foul | -13.08 to +9.93 | -12.73 to +7.59 |  | -13.86 to +5.08 | -14.19 to +3.33 |  |
| S6 tags: SL tight -> CB 12-6 | ball | +2.85 to +11.84 | +2.40 to +12.27 |  | -7.03 to +4.19 | -8.28 to +3.43 |  |
| S6 tags: SL tight -> CB sweeping | ball | +2.10 to +10.07 | +1.85 to +10.14 |  | -3.55 to +5.07 | -5.39 to +3.55 |  |
| S6 tags: SL tight -> CB power | ball | +2.24 to +20.73 | -4.43 to +21.18 | ⚑ | -31.52 to +24.46 | -32.95 to +33.18 |  |
| S6 tags: SL tight -> CB slow | ball | +1.23 to +10.10 | +0.78 to +10.75 |  | +1.15 to +12.00 | +1.28 to +10.46 |  |
| S6 tags: SL tight -> CH fade | called | -0.02 to +2.38 | +0.05 to +2.31 |  | -0.16 to +5.17 | -0.15 to +5.07 |  |
| S6 tags: SL tight -> CH drop | inplay | -5.23 to +1.44 | -5.19 to +2.05 |  | -4.79 to +3.02 | -5.14 to +1.88 |  |
| S6 tags: SL tight -> CH split | ball | +2.05 to +10.71 | +0.19 to +9.85 |  | -6.89 to +4.42 | -6.99 to +4.11 |  |
| S6 tags: SL tight -> CH firm | ball | -0.62 to +9.30 | -1.26 to +8.11 |  | -3.07 to +7.97 | -4.43 to +8.17 |  |
| S6 tags: SL sweeper -> FB rides | ball | -5.44 to +3.08 | -4.75 to +3.45 |  | -4.62 to +3.18 | -4.82 to +2.11 |  |
| S6 tags: SL sweeper -> FB runs | inplay | -2.87 to +0.60 | -2.78 to +0.65 |  | -6.63 to -1.24 | -6.05 to -1.89 |  |
| S6 tags: SL sweeper -> FB cuts | ball | -5.31 to +2.64 | -6.06 to +2.48 |  | -2.95 to +4.77 | -2.58 to +5.18 |  |
| S6 tags: SL sweeper -> FB straight | ball | -6.62 to +1.10 | -7.21 to +0.30 |  | -6.68 to -0.70 | -6.94 to -0.72 |  |
| S6 tags: SL sweeper -> SI run | foul | -6.94 to +2.35 | -6.18 to +1.31 |  | -4.83 to +3.79 | -4.54 to +3.09 |  |
| S6 tags: SL sweeper -> SI drop | whiff | +1.21 to +3.09 | +1.20 to +3.08 |  | -3.02 to +0.79 | -3.16 to +0.09 |  |
| S6 tags: SL sweeper -> SI two-seam | whiff | +0.81 to +4.25 | +0.56 to +4.35 |  | -2.71 to +4.15 | -2.99 to +4.01 |  |
| S6 tags: SL sweeper -> FC hard | foul | -4.79 to +0.97 | -4.64 to +0.59 |  | -1.69 to +5.94 | -2.26 to +5.96 |  |
| S6 tags: SL sweeper -> FC big | ball | +2.40 to +16.18 | -1.72 to +15.58 | ⚑ | -9.29 to +9.10 | -8.96 to +10.85 |  |
| S6 tags: SL sweeper -> FC ride | ball | +3.20 to +20.50 | -0.80 to +19.24 |  | -4.56 to +42.11 | -1.80 to +37.01 |  |
| S6 tags: SL sweeper -> CB 12-6 | ball | -22.58 to +2.73 | -22.42 to +1.23 |  | -5.25 to +15.09 | -9.05 to +13.80 |  |
| S6 tags: SL sweeper -> CB sweeping | ball | -2.44 to +8.52 | -5.28 to +8.64 | ⚑ | -4.73 to +5.83 | -6.42 to +3.92 |  |
| S6 tags: SL sweeper -> CB power | whiff | +12.60 to +38.76 | +13.14 to +38.60 |  | -22.62 to +26.36 | -20.49 to +26.06 |  |
| S6 tags: SL sweeper -> CB slow | whiff | -3.54 to +7.32 | -3.59 to +6.18 |  | +0.81 to +15.91 | +0.47 to +15.20 |  |
| S6 tags: SL sweeper -> CH fade | ball | +0.48 to +8.53 | +0.03 to +7.55 |  | -2.99 to +5.01 | -4.15 to +5.34 |  |
| S6 tags: SL sweeper -> CH drop | called | +1.78 to +7.39 | +1.14 to +7.63 |  | -9.23 to +0.04 | -9.30 to -0.01 |  |
| S6 tags: SL sweeper -> CH split | called | -3.24 to +2.60 | -3.51 to +2.75 |  | -10.36 to +2.66 | -10.66 to +2.88 |  |
| S6 tags: SL sweeper -> CH firm | ball | +1.10 to +13.32 | +2.85 to +12.53 |  | -1.82 to +8.24 | -2.67 to +7.60 |  |
| S6 tags: SL slurve -> FB rides | inplay | +3.36 to +15.25 | +3.53 to +14.39 |  | -10.00 to +9.26 | -13.16 to +11.54 |  |
| S6 tags: SL slurve -> FB runs | called | +0.47 to +9.53 | +0.01 to +8.35 |  | -8.80 to +5.78 | -8.51 to +5.93 |  |
| S6 tags: SL slurve -> FB cuts | inplay | +1.09 to +17.01 | +1.22 to +17.06 |  | -8.89 to +9.71 | -8.84 to +8.11 |  |
| S6 tags: SL slurve -> FB straight | ball | -0.12 to +13.65 | -1.85 to +12.16 |  | -19.83 to -0.14 | -18.67 to +2.57 |  |
| S6 tags: SL slurve -> SI run | called | -2.70 to +16.72 | -3.37 to +13.70 |  | -5.36 to +32.25 | -6.43 to +28.77 |  |
| S6 tags: SL slurve -> SI drop | called | -9.45 to +4.16 | -10.09 to +4.00 |  | -13.23 to +2.60 | -13.41 to +5.25 |  |
| S6 tags: SL slurve -> SI two-seam | called | -3.00 to +9.96 | -2.90 to +8.95 |  | -0.51 to +17.51 | +1.00 to +19.08 |  |
| S6 tags: SL slurve -> FC hard | ball | -1.55 to +21.70 | -30.60 to +20.92 | ⚑ | -15.94 to +18.15 | -12.41 to +22.87 |  |
| S6 tags: SL slurve -> FC big | whiff | +0.88 to +29.89 | +0.61 to +30.68 |  | -26.62 to +10.93 | -22.63 to +3.94 |  |
| S6 tags: SL slurve -> CB 12-6 | ball | -13.19 to +21.31 | -18.02 to +19.36 |  | +16.23 to +97.77 | +5.36 to +104.06 |  |
| S6 tags: SL slurve -> CB sweeping | ball | -8.12 to +21.75 | -37.83 to +21.27 | ⚑ | -38.42 to -21.02 | -40.04 to -21.66 |  |
| S6 tags: SL slurve -> CB slow | inplay | -16.69 to +16.44 | -16.77 to +3.78 | ⚑ | -31.93 to -7.04 | -33.74 to -3.70 |  |
| S6 tags: SL slurve -> CH fade | foul | -1.57 to +18.32 | -0.57 to +15.83 |  | -8.77 to +27.79 | -10.37 to +22.09 |  |
| S6 tags: SL slurve -> CH drop | inplay | -17.62 to -6.30 | -18.53 to -12.60 | ⚑ | +38.59 to +45.70 | +39.66 to +44.93 |  |
| S6 tags: SL slurve -> CH firm | inplay | -14.41 to +8.99 | -13.55 to +4.35 |  | -14.90 to +24.44 | -15.08 to +29.33 |  |
| S6 tags: CB 12-6 -> FB rides | foul | +0.92 to +6.09 | +0.41 to +6.04 |  | -6.71 to +0.14 | -6.80 to +1.25 |  |
| S6 tags: CB 12-6 -> FB runs | foul | -1.77 to +7.06 | -2.71 to +7.47 |  | -4.63 to +8.76 | -3.01 to +7.59 |  |
| S6 tags: CB 12-6 -> FB cuts | ball | -5.50 to +12.55 | -3.89 to +11.35 |  | -11.23 to -1.57 | -12.55 to -1.65 |  |
| S6 tags: CB 12-6 -> FB straight | inplay | +3.10 to +13.04 | +1.90 to +12.53 |  | -8.24 to +4.91 | -7.21 to +3.89 |  |
| S6 tags: CB 12-6 -> SI run | whiff | -7.04 to +2.61 | -7.74 to -0.54 | ⚑ | -19.73 to +13.94 | -18.81 to +13.58 |  |
| S6 tags: CB 12-6 -> SI drop | foul | -4.09 to +12.02 | -6.98 to +7.85 | ⚑ | -18.09 to +4.40 | -19.92 to +4.24 |  |
| S6 tags: CB 12-6 -> SI two-seam | ball | -4.68 to +9.55 | -3.19 to +9.14 |  | -6.20 to +2.76 | -6.16 to +2.05 |  |
| S6 tags: CB 12-6 -> FC hard | ball | +1.36 to +10.82 | +2.21 to +11.08 |  | -3.22 to +9.57 | -2.65 to +8.95 |  |
| S6 tags: CB 12-6 -> FC big | called | -7.78 to +2.60 | -7.27 to +0.10 |  | -7.03 to +20.21 | -6.42 to +19.26 |  |
| S6 tags: CB 12-6 -> FC ride | inplay | -11.07 to +2.29 | -12.76 to -2.52 | ⚑ | -17.29 to +49.31 | -11.17 to +46.89 |  |
| S6 tags: CB 12-6 -> SL gyro | whiff | +0.42 to +8.03 | -0.29 to +8.02 |  | -7.21 to +3.22 | -6.97 to +3.45 |  |
| S6 tags: CB 12-6 -> SL tight | inplay | -0.30 to +6.82 | -0.26 to +5.58 |  | -4.40 to +5.62 | -3.49 to +5.63 |  |
| S6 tags: CB 12-6 -> SL sweeper | ball | -15.45 to +3.50 | -13.05 to +3.43 |  | -6.57 to +7.31 | -6.60 to +8.98 |  |
| S6 tags: CB 12-6 -> SL slurve | inplay | -13.38 to +0.82 | -13.51 to -3.63 | ⚑ | -41.35 to +43.16 | -33.67 to +64.24 |  |
| S6 tags: CB 12-6 -> CH fade | ball | -2.78 to +7.00 | -0.99 to +6.82 |  | -4.12 to +3.09 | -3.90 to +3.27 |  |
| S6 tags: CB 12-6 -> CH drop | ball | -1.77 to +12.97 | -2.77 to +13.04 |  | -13.26 to -0.62 | -12.43 to -2.38 |  |
| S6 tags: CB 12-6 -> CH split | inplay | -15.19 to +2.35 | -15.00 to -1.26 |  | -18.05 to +15.07 | -17.06 to +17.38 |  |
| S6 tags: CB 12-6 -> CH firm | ball | +7.37 to +17.69 | +7.85 to +16.56 |  | -17.87 to -0.94 | -18.54 to -2.84 |  |
| S6 tags: CB sweeping -> FB rides | called | -0.69 to +3.44 | -0.91 to +3.36 |  | -6.67 to +0.63 | -6.79 to +0.09 |  |
| S6 tags: CB sweeping -> FB runs | called | -0.08 to +2.77 | -0.03 to +2.80 |  | -1.40 to +4.20 | -1.13 to +4.04 |  |
| S6 tags: CB sweeping -> FB cuts | whiff | +0.57 to +5.06 | +0.91 to +4.38 |  | -7.30 to +0.09 | -6.81 to -0.41 |  |
| S6 tags: CB sweeping -> FB straight | whiff | -0.40 to +2.85 | -0.26 to +2.83 |  | -5.37 to +1.55 | -4.88 to +2.11 |  |
| S6 tags: CB sweeping -> SI run | inplay | -10.60 to -0.09 | -11.21 to -0.33 |  | +1.04 to +13.76 | +1.36 to +13.57 |  |
| S6 tags: CB sweeping -> SI drop | called | -3.74 to +1.77 | -3.57 to +1.81 |  | -5.27 to +2.92 | -5.39 to +2.86 |  |
| S6 tags: CB sweeping -> SI two-seam | foul | +0.21 to +4.28 | +0.26 to +3.94 |  | -1.17 to +4.79 | -0.92 to +4.35 |  |
| S6 tags: CB sweeping -> FC hard | ball | +0.64 to +8.76 | +1.22 to +8.82 |  | -5.28 to +2.50 | -5.33 to +2.48 |  |
| S6 tags: CB sweeping -> FC big | called | -2.02 to +17.12 | -2.28 to +17.16 |  | +0.43 to +37.50 | +2.20 to +43.24 |  |
| S6 tags: CB sweeping -> FC ride | foul | -3.26 to +9.67 | -3.44 to +10.77 |  | -12.13 to +3.84 | -12.71 to +2.55 |  |
| S6 tags: CB sweeping -> SL gyro | ball | -1.70 to +10.52 | -1.67 to +9.88 |  | -5.45 to +5.51 | -6.31 to +5.21 |  |
| S6 tags: CB sweeping -> SL tight | inplay | -0.73 to +5.42 | -0.42 to +5.22 |  | -6.09 to +2.23 | -5.22 to +2.88 |  |
| S6 tags: CB sweeping -> SL sweeper | whiff | -8.20 to -1.51 | -7.98 to -3.10 |  | -1.44 to +9.36 | -0.42 to +8.53 |  |
| S6 tags: CB sweeping -> SL slurve | ball | -22.71 to +12.79 | -26.39 to +4.70 |  | -40.35 to -26.29 | -40.02 to -27.70 |  |
| S6 tags: CB sweeping -> CH fade | ball | -1.54 to +7.78 | -0.23 to +7.68 |  | -1.95 to +6.01 | -1.92 to +5.27 |  |
| S6 tags: CB sweeping -> CH drop | ball | +1.06 to +11.76 | +1.01 to +12.09 |  | -5.75 to +5.16 | -5.39 to +3.04 |  |
| S6 tags: CB sweeping -> CH split | inplay | +1.89 to +15.96 | +0.82 to +14.92 |  | -10.13 to +1.45 | -10.49 to +2.35 |  |
| S6 tags: CB sweeping -> CH firm | inplay | -3.10 to +6.25 | -2.21 to +4.78 |  | -4.66 to +4.88 | -4.73 to +4.31 |  |
| S6 tags: CB power -> FB runs | whiff | at bound (±5) | -12.91 to -12.91 | n/a | -43.76 to -30.24 | -44.55 to -29.22 |  |
| S6 tags: CB power -> FB cuts | ball | +1.98 to +21.08 | -0.39 to +19.82 |  | -22.82 to +5.19 | -25.24 to +1.50 |  |
| S6 tags: CB power -> FB straight | ball | -42.47 to -0.61 | -41.56 to +18.07 | ⚑ | -7.19 to +68.28 | -8.94 to +81.06 |  |
| S6 tags: CB power -> SI drop | whiff | -7.76 to +0.70 | -8.14 to -3.29 | ⚑ | -0.94 to +46.50 | +0.55 to +47.02 |  |
| S6 tags: CB power -> FC hard | called | -1.36 to +20.76 | -3.35 to +18.02 |  | -11.77 to +22.61 | -10.82 to +18.80 |  |
| S6 tags: CB power -> SL gyro | ball | -24.60 to +16.00 | -22.95 to +22.54 |  | -30.17 to -2.93 | -30.06 to +0.77 |  |
| S6 tags: CB power -> SL tight | called | at bound (±5) | -8.58 to -8.58 | n/a | -12.87 to +30.59 | -8.99 to +38.66 |  |
| S6 tags: CB power -> SL sweeper | ball | -31.00 to -9.76 | -30.87 to -9.47 |  | -39.81 to +5.62 | -35.52 to -0.68 |  |
| S6 tags: CB power -> CH fade | whiff | -5.00 to +29.50 | -8.28 to +23.61 |  | +20.34 to +78.88 | +25.53 to +86.02 |  |
| S6 tags: CB power -> CH drop | inplay | at bound (±5) | -37.80 to -37.80 | n/a | n/a | n/a | n/a |
| S6 tags: CB power -> CH firm | whiff | -2.47 to +27.19 | -9.62 to +26.88 |  | -29.15 to +37.68 | -19.12 to +33.26 |  |
| S6 tags: CB slow -> FB rides | called | -1.04 to +3.04 | -0.48 to +2.41 |  | -3.48 to +3.71 | -3.75 to +3.34 |  |
| S6 tags: CB slow -> FB runs | whiff | -0.83 to +4.74 | -1.41 to +4.33 |  | -5.16 to +6.49 | -5.17 to +5.12 |  |
| S6 tags: CB slow -> FB cuts | inplay | -1.48 to +7.56 | -1.77 to +7.89 |  | -13.19 to -3.62 | -12.24 to -3.75 |  |
| S6 tags: CB slow -> FB straight | ball | -26.20 to +1.49 | -24.04 to +1.48 |  | -4.50 to +12.10 | -2.95 to +13.40 |  |
| S6 tags: CB slow -> SI run | ball | -38.04 to -13.33 | -40.32 to -11.07 |  | -40.96 to +11.25 | -41.30 to +37.27 | ⚑ |
| S6 tags: CB slow -> SI drop | ball | -26.98 to +0.52 | -26.68 to +4.39 |  | -36.62 to +24.67 | -34.52 to +24.60 |  |
| S6 tags: CB slow -> SI two-seam | called | -4.91 to -0.25 | -5.17 to -0.62 |  | -4.48 to +4.34 | -3.71 to +4.24 |  |
| S6 tags: CB slow -> FC hard | ball | -4.84 to +14.60 | -4.69 to +15.63 |  | -11.93 to +2.37 | -9.50 to +1.93 |  |
| S6 tags: CB slow -> FC big | ball | -8.40 to +16.87 | -5.95 to +16.27 |  | -13.03 to +13.24 | -9.20 to +13.46 |  |
| S6 tags: CB slow -> FC ride | called | -1.54 to +16.36 | -2.69 to +13.33 |  | -12.81 to +24.05 | -7.94 to +26.26 |  |
| S6 tags: CB slow -> SL gyro | ball | -6.49 to +9.84 | -6.00 to +8.02 |  | -16.05 to +0.16 | -15.97 to +1.94 |  |
| S6 tags: CB slow -> SL tight | ball | -0.65 to +8.11 | +0.22 to +7.51 |  | -5.27 to +3.72 | -3.89 to +3.08 |  |
| S6 tags: CB slow -> SL sweeper | ball | -1.22 to +14.19 | -0.98 to +14.91 |  | -2.00 to +13.07 | +0.45 to +13.12 |  |
| S6 tags: CB slow -> SL slurve | inplay | -15.48 to -0.73 | -16.32 to -3.87 |  | -29.92 to +15.03 | -28.13 to +12.82 |  |
| S6 tags: CB slow -> CH fade | ball | -0.61 to +9.28 | -0.73 to +8.34 |  | -4.15 to +3.80 | -4.75 to +4.25 |  |
| S6 tags: CB slow -> CH drop | foul | -3.81 to +7.79 | -4.38 to +6.18 |  | -8.92 to +5.07 | -8.12 to +6.06 |  |
| S6 tags: CB slow -> CH split | called | -5.42 to +1.55 | -5.10 to -0.64 | ⚑ | -7.78 to +14.40 | -10.27 to +15.93 |  |
| S6 tags: CB slow -> CH firm | ball | -5.92 to +18.08 | -7.47 to +17.45 |  | -12.02 to +2.75 | -12.77 to +0.62 |  |
| S6 tags: CH fade -> FB rides | inplay | +0.23 to +3.82 | -0.90 to +3.76 | ⚑ | -1.25 to +4.72 | -1.42 to +5.20 |  |
| S6 tags: CH fade -> FB runs | whiff | -2.75 to +0.30 | -2.51 to +0.59 |  | -5.03 to +1.46 | -5.00 to +1.43 |  |
| S6 tags: CH fade -> FB cuts | called | +2.40 to +8.21 | +2.97 to +7.32 |  | -5.85 to +1.90 | -6.52 to +1.62 |  |
| S6 tags: CH fade -> FB straight | ball | -6.71 to +2.90 | -7.58 to +2.16 |  | -6.15 to +1.52 | -6.32 to +0.38 |  |
| S6 tags: CH fade -> SI run | ball | +9.63 to +20.35 | +7.30 to +19.27 |  | -4.46 to +13.65 | -5.32 to +10.79 |  |
| S6 tags: CH fade -> SI drop | ball | +0.11 to +20.85 | -10.33 to +20.67 | ⚑ | -18.96 to +6.01 | -17.41 to +5.38 |  |
| S6 tags: CH fade -> SI two-seam | ball | +0.53 to +8.48 | +0.02 to +7.57 |  | -4.01 to +2.80 | -4.66 to +2.20 |  |
| S6 tags: CH fade -> FC hard | inplay | +0.74 to +8.38 | +0.21 to +7.87 |  | -2.11 to +7.91 | -1.46 to +7.42 |  |
| S6 tags: CH fade -> FC big | ball | +0.26 to +14.51 | +0.68 to +14.46 |  | -0.14 to +18.48 | +1.56 to +19.17 |  |
| S6 tags: CH fade -> FC ride | ball | +3.40 to +18.09 | +2.76 to +17.43 |  | -11.98 to +6.07 | -9.43 to +2.27 |  |
| S6 tags: CH fade -> SL gyro | ball | -6.45 to +2.98 | -6.86 to +2.31 |  | -5.54 to +4.56 | -5.35 to +3.51 |  |
| S6 tags: CH fade -> SL tight | ball | -0.99 to +5.42 | -0.44 to +5.29 |  | -5.17 to +0.46 | -5.12 to -0.46 |  |
| S6 tags: CH fade -> SL sweeper | whiff | -3.97 to +1.65 | -3.44 to +1.21 |  | -8.06 to +0.74 | -7.64 to +0.79 |  |
| S6 tags: CH fade -> SL slurve | ball | -24.14 to +7.79 | -24.91 to +7.29 |  | -11.27 to +17.52 | -10.14 to +18.93 |  |
| S6 tags: CH fade -> CB 12-6 | foul | -1.77 to +4.99 | -1.81 to +3.93 |  | -7.94 to +3.20 | -8.49 to +3.80 |  |
| S6 tags: CH fade -> CB sweeping | ball | -2.00 to +7.94 | -2.71 to +7.54 |  | -0.29 to +11.06 | +1.06 to +9.50 |  |
| S6 tags: CH fade -> CB power | called | -10.29 to +27.48 | -10.21 to +8.75 | ⚑ | +2.88 to +32.88 | +1.41 to +37.48 |  |
| S6 tags: CH fade -> CB slow | whiff | -4.37 to +1.99 | -4.55 to +1.20 |  | -8.03 to +5.73 | -6.13 to +6.28 |  |
| S6 tags: CH drop -> FB rides | whiff | -5.21 to -1.10 | -5.00 to -1.03 |  | -8.34 to +0.46 | -7.05 to -0.11 |  |
| S6 tags: CH drop -> FB runs | called | -0.67 to +3.21 | -0.25 to +2.82 |  | -3.92 to +3.66 | -4.25 to +4.55 |  |
| S6 tags: CH drop -> FB cuts | whiff | -10.16 to +12.90 | -10.09 to +6.44 | ⚑ | -35.49 to +0.63 | -30.53 to +5.68 |  |
| S6 tags: CH drop -> FB straight | called | -6.63 to +0.82 | -7.41 to +0.01 |  | -1.94 to +14.03 | -0.71 to +12.03 |  |
| S6 tags: CH drop -> SI run | inplay | -13.35 to +27.82 | -15.91 to +24.15 |  | -9.69 to +28.88 | -7.43 to +33.03 |  |
| S6 tags: CH drop -> SI drop | ball | -6.68 to +16.38 | -9.88 to +13.99 |  | -5.26 to +13.75 | -3.41 to +14.49 |  |
| S6 tags: CH drop -> SI two-seam | ball | +0.86 to +15.07 | -1.75 to +14.78 |  | -5.97 to +8.38 | -4.73 to +9.21 |  |
| S6 tags: CH drop -> FC hard | whiff | -4.71 to +3.96 | -5.35 to +3.79 |  | -6.38 to +15.06 | -6.26 to +16.47 |  |
| S6 tags: CH drop -> FC big | ball | -1.38 to +17.84 | -5.65 to +16.92 |  | -3.74 to +22.75 | -3.88 to +23.82 |  |
| S6 tags: CH drop -> FC ride | ball | +8.83 to +22.52 | -18.08 to +22.30 | ⚑ | -19.19 to +35.60 | -26.21 to +32.96 |  |
| S6 tags: CH drop -> SL gyro | ball | -2.52 to +9.50 | -3.11 to +8.64 |  | -6.03 to +7.90 | -4.69 to +6.38 |  |
| S6 tags: CH drop -> SL tight | inplay | -4.89 to +1.63 | -4.25 to +1.43 |  | -2.73 to +6.57 | -3.07 to +4.67 |  |
| S6 tags: CH drop -> SL sweeper | ball | -2.11 to +11.56 | -5.34 to +11.02 |  | -9.34 to +1.12 | -8.08 to -0.26 |  |
| S6 tags: CH drop -> SL slurve | called | -8.92 to +3.91 | -9.94 to +4.38 |  | -41.83 to +13.61 | -41.78 to +10.08 |  |
| S6 tags: CH drop -> CB 12-6 | inplay | -4.35 to +10.28 | -6.57 to +8.56 |  | -10.26 to +13.99 | -11.81 to +11.52 |  |
| S6 tags: CH drop -> CB sweeping | ball | -14.22 to +1.53 | -15.01 to +1.54 |  | -12.04 to +0.21 | -12.66 to +3.56 | ⚑ |
| S6 tags: CH drop -> CB power | ball | at bound (±5) | -58.10 to -58.10 | n/a | n/a | n/a | n/a |
| S6 tags: CH drop -> CB slow | called | -0.16 to +14.98 | -0.34 to +13.71 |  | -7.85 to +15.09 | -7.04 to +13.50 |  |
| S6 tags: CH split -> FB rides | foul | +2.65 to +14.16 | +2.45 to +14.11 |  | -3.86 to +15.90 | -2.15 to +13.84 |  |
| S6 tags: CH split -> FB runs | ball | -5.09 to +1.93 | -4.84 to +2.01 |  | -5.61 to +0.87 | -5.13 to +1.05 |  |
| S6 tags: CH split -> FB cuts | called | at bound (±5) | -5.93 to -5.93 | n/a | n/a | n/a | n/a |
| S6 tags: CH split -> FB straight | ball | -15.36 to +7.51 | -13.84 to +6.88 |  | -4.93 to +18.35 | -5.89 to +18.25 |  |
| S6 tags: CH split -> SI run | ball | -6.86 to +25.96 | -26.71 to +23.92 | ⚑ | -47.22 to +35.57 | -42.04 to +42.25 |  |
| S6 tags: CH split -> SI drop | foul | -17.92 to +0.33 | -19.13 to -6.42 | ⚑ | -8.13 to +27.25 | -6.27 to +23.65 |  |
| S6 tags: CH split -> SI two-seam | inplay | -8.36 to +4.03 | -8.86 to +2.75 |  | -11.03 to +8.23 | -7.98 to +8.90 |  |
| S6 tags: CH split -> FC hard | foul | -12.33 to +28.03 | -16.79 to +25.52 |  | -25.55 to +3.11 | -31.04 to +1.79 |  |
| S6 tags: CH split -> FC big | ball | +5.33 to +18.85 | +1.00 to +18.50 | ⚑ | -26.16 to +14.42 | -23.70 to +14.91 |  |
| S6 tags: CH split -> FC ride | inplay | +8.13 to +26.26 | +3.66 to +26.28 |  | -13.31 to +17.85 | -7.56 to +18.55 |  |
| S6 tags: CH split -> SL gyro | foul | -3.04 to +9.45 | -5.37 to +8.64 |  | -7.14 to +9.66 | -6.83 to +11.55 |  |
| S6 tags: CH split -> SL tight | called | -4.69 to +0.04 | -5.01 to -1.15 | ⚑ | -10.41 to -0.12 | -9.36 to -0.67 |  |
| S6 tags: CH split -> SL sweeper | whiff | -9.44 to +1.04 | -9.56 to -0.24 |  | -13.02 to +4.91 | -13.01 to +4.22 |  |
| S6 tags: CH split -> CB 12-6 | ball | -5.37 to +18.89 | -13.99 to +19.43 | ⚑ | -18.36 to +33.30 | -20.45 to +50.72 | ⚑ |
| S6 tags: CH split -> CB sweeping | ball | -3.21 to +18.24 | -8.38 to +18.75 |  | -10.13 to +11.10 | -8.27 to +11.07 |  |
| S6 tags: CH split -> CB slow | ball | -18.39 to +6.05 | -17.94 to +7.19 |  | -19.32 to +3.21 | -17.17 to +4.98 |  |
| S6 tags: CH firm -> FB rides | foul | -11.02 to +1.07 | -11.43 to -0.95 |  | -4.08 to +20.51 | -3.84 to +20.41 |  |
| S6 tags: CH firm -> FB runs | ball | -0.84 to +9.97 | -1.36 to +8.26 |  | +0.33 to +17.73 | +2.89 to +15.50 |  |
| S6 tags: CH firm -> FB cuts | called | -1.29 to +5.00 | -1.66 to +3.97 |  | -6.73 to +3.48 | -6.07 to +4.15 |  |
| S6 tags: CH firm -> FB straight | ball | -17.37 to +6.49 | -20.87 to +1.66 |  | -10.06 to +3.92 | -10.21 to +3.83 |  |
| S6 tags: CH firm -> SI run | whiff | -6.89 to +1.34 | -7.41 to +0.53 |  | -11.84 to +7.46 | -12.29 to +7.99 |  |
| S6 tags: CH firm -> SI drop | ball | +7.75 to +17.59 | +8.67 to +16.62 |  | -6.54 to +6.32 | -6.61 to +5.81 |  |
| S6 tags: CH firm -> SI two-seam | whiff | -3.99 to +1.29 | -4.09 to -0.14 | ⚑ | -5.37 to +7.91 | -6.17 to +8.44 |  |
| S6 tags: CH firm -> FC hard | inplay | -0.32 to +10.44 | -0.68 to +9.59 |  | -0.32 to +16.68 | -0.61 to +12.70 |  |
| S6 tags: CH firm -> FC big | called | -7.00 to +4.13 | -7.03 to -1.68 | ⚑ | -10.46 to +25.35 | -7.24 to +24.71 |  |
| S6 tags: CH firm -> FC ride | inplay | -22.76 to -1.35 | -23.12 to -7.12 | ⚑ | -40.50 to -18.39 | -43.78 to -17.34 |  |
| S6 tags: CH firm -> SL gyro | ball | -11.91 to +1.61 | -11.40 to +1.10 |  | +4.18 to +18.05 | +6.32 to +17.08 |  |
| S6 tags: CH firm -> SL tight | ball | -1.87 to +8.44 | -0.54 to +9.09 |  | -3.14 to +8.09 | -3.61 to +7.29 |  |
| S6 tags: CH firm -> SL sweeper | called | -0.99 to +5.70 | -0.67 to +5.01 |  | -7.80 to +4.06 | -8.70 to +4.06 |  |
| S6 tags: CH firm -> SL slurve | called | -11.81 to -6.13 | -11.83 to -7.84 | ⚑ | -17.43 to +29.34 | -16.68 to +31.21 |  |
| S6 tags: CH firm -> CB 12-6 | ball | -28.60 to +5.39 | -27.38 to +7.30 |  | +0.26 to +35.65 | +4.23 to +30.51 |  |
| S6 tags: CH firm -> CB sweeping | whiff | -5.01 to +2.16 | -4.95 to +1.96 |  | -4.05 to +8.96 | -2.84 to +10.45 |  |
| S6 tags: CH firm -> CB power | ball | -35.94 to -10.76 | -36.15 to +3.00 | ⚑ | -22.40 to +28.84 | -21.77 to +28.20 |  |
| S6 tags: CH firm -> CB slow | called | +1.31 to +22.01 | +2.11 to +21.68 |  | -7.42 to +32.31 | -7.78 to +30.69 |  |
| S7 base: FB high in zone, 2 strikes -> FB chase up | foul | +0.09 to +0.85 | +0.07 to +0.77 |  | -1.00 to +0.13 | -0.97 to +0.08 |  |
| S7 bonus: riding FB high -> riding FB chase up | ball | -1.29 to +1.53 | -0.24 to +1.64 | ⚑ | -0.86 to +3.23 | -0.71 to +3.09 |  |
| S9 base: 0-0 breaking ball called strike -> 0-1 pitch | whiff | +1.01 to +1.85 | +1.09 to +1.94 |  | -0.81 to +0.81 | -0.65 to +0.77 |  |
| Platoon: FB rides, same side | called | +0.38 to +2.37 | +0.03 to +2.37 |  | -1.34 to +1.62 | -1.54 to +1.29 |  |
| Platoon: FB rides, opposite side | called | +0.94 to +2.87 | +0.57 to +2.58 |  | -1.69 to +1.14 | -1.90 to +0.95 |  |
| Platoon: FB runs, same side | ball | -15.00 to -11.08 | -14.85 to -11.77 |  | -1.27 to +1.22 | -1.49 to +0.85 |  |
| Platoon: FB runs, opposite side | inplay | -5.10 to -3.95 | -5.19 to -4.24 |  | +0.39 to +2.93 | +0.18 to +2.63 |  |
| Platoon: FB cuts, same side | foul | +2.48 to +6.67 | +2.64 to +6.64 |  | -2.50 to +1.66 | -2.97 to +1.82 |  |
| Platoon: FB cuts, opposite side | ball | -17.46 to -9.22 | -16.78 to -8.30 |  | -4.70 to -1.30 | -4.56 to -1.47 |  |
| Platoon: FB straight, same side | ball | -5.93 to -1.58 | -6.12 to -1.89 |  | -2.34 to +1.08 | -2.62 to +1.23 |  |
| Platoon: FB straight, opposite side | ball | -6.91 to -2.19 | -7.68 to -1.70 |  | -1.21 to +1.83 | -1.21 to +2.17 |  |
| Platoon: SI run, same side | ball | -8.87 to -3.38 | -8.75 to -3.58 |  | -1.41 to +2.78 | -1.61 to +2.84 |  |
| Platoon: SI run, opposite side | ball | -11.18 to -4.73 | -11.00 to -4.41 |  | -2.24 to +3.74 | -1.47 to +2.68 |  |
| Platoon: SI drop, same side | inplay | -4.24 to -2.35 | -4.26 to -2.70 |  | -1.09 to +1.45 | -1.04 to +1.23 |  |
| Platoon: SI drop, opposite side | whiff | -2.05 to -1.21 | -2.11 to -1.36 |  | -3.62 to -0.36 | -3.57 to -1.08 |  |
| Platoon: SI two-seam, same side | inplay | +1.04 to +2.92 | +0.93 to +2.96 |  | -0.74 to +1.69 | -0.68 to +1.64 |  |
| Platoon: SI two-seam, opposite side | whiff | +0.96 to +2.10 | +1.00 to +2.13 |  | -1.33 to +1.72 | -1.27 to +1.61 |  |
| Platoon: FC hard, same side | ball | -9.00 to -4.88 | -9.60 to -4.70 |  | -3.71 to +0.80 | -3.76 to +0.94 |  |
| Platoon: FC hard, opposite side | ball | -6.30 to -2.91 | -6.61 to -2.98 |  | -3.55 to +0.25 | -3.82 to -0.03 |  |
| Platoon: FC big, same side | ball | -14.05 to -7.08 | -13.61 to -7.01 |  | -1.79 to +5.02 | -1.86 to +5.42 |  |
| Platoon: FC big, opposite side | ball | -7.56 to -0.74 | -7.35 to -0.52 |  | -3.27 to +3.91 | -2.77 to +3.50 |  |
| Platoon: FC ride, same side | ball | -20.08 to -6.59 | -20.54 to -8.15 |  | -2.65 to +10.72 | -1.52 to +10.29 |  |
| Platoon: FC ride, opposite side | whiff | -0.73 to +6.22 | -1.07 to +4.98 |  | -4.82 to +4.99 | -5.08 to +3.54 |  |
| Platoon: SL gyro, same side | ball | -5.98 to -2.18 | -5.71 to -1.51 |  | -24.36 to +11.86 | -23.87 to +7.93 |  |
| Platoon: SL gyro, opposite side | called | -3.76 to -1.96 | -3.66 to -1.98 |  | -18.03 to +20.98 | -18.65 to +16.50 |  |
| Platoon: SL tight, same side | ball | -6.47 to -4.06 | -6.41 to -4.19 |  | -23.98 to +12.17 | -23.45 to +7.25 |  |
| Platoon: SL tight, opposite side | ball | -5.32 to -3.18 | -5.43 to -3.11 |  | -18.42 to +20.50 | -18.64 to +15.73 |  |
| Platoon: SL sweeper, same side | ball | -12.69 to -9.83 | -12.68 to -9.88 |  | -25.35 to +10.87 | -24.51 to +5.56 |  |
| Platoon: SL sweeper, opposite side | ball | -13.80 to -11.01 | -13.62 to -10.93 |  | -19.17 to +19.80 | -20.24 to +14.77 |  |
| Platoon: SL slurve, same side | whiff | -9.84 to -5.82 | -10.14 to -6.50 |  | -24.03 to +13.36 | -22.26 to +6.73 |  |
| Platoon: SL slurve, opposite side | foul | -8.58 to -4.05 | -9.29 to -4.78 |  | -20.01 to +19.93 | -19.81 to +15.47 |  |
| Platoon: CB 12-6, same side | whiff | -4.95 to -2.84 | -5.17 to -2.99 |  | -6.87 to -0.50 | -6.97 to -0.81 |  |
| Platoon: CB 12-6, opposite side | inplay | +0.48 to +3.04 | +0.58 to +2.68 |  | -3.94 to +1.98 | -4.13 to +1.93 |  |
| Platoon: CB sweeping, same side | ball | -8.27 to -5.15 | -7.85 to -5.03 |  | -3.18 to +2.26 | -3.71 to +2.71 |  |
| Platoon: CB sweeping, opposite side | ball | -9.02 to -5.69 | -8.30 to -5.33 |  | -2.20 to +2.80 | -2.54 to +2.60 |  |
| Platoon: CB power, same side | ball | -21.82 to +1.13 | -26.18 to +4.81 |  | -25.61 to +8.57 | -19.33 to +4.10 |  |
| Platoon: CB power, opposite side | ball | +5.06 to +17.23 | +2.60 to +16.97 |  | -15.49 to +11.31 | -9.17 to +9.60 |  |
| Platoon: CB slow, same side | inplay | -5.59 to -3.26 | -5.77 to -3.29 |  | -6.21 to +0.84 | -6.00 to +0.11 |  |
| Platoon: CB slow, opposite side | inplay | -4.07 to -1.99 | -4.20 to -1.96 |  | -6.58 to -0.30 | -6.93 to -1.13 |  |
| Platoon: CH fade, same side | ball | -8.65 to -4.70 | -8.64 to -5.03 |  | -1.01 to +3.80 | -0.66 to +3.18 |  |
| Platoon: CH fade, opposite side | ball | -8.38 to -4.43 | -8.11 to -4.82 |  | -2.58 to +1.38 | -2.09 to +0.59 |  |
| Platoon: CH drop, same side | ball | -10.63 to -4.90 | -10.05 to -5.42 |  | -5.12 to +0.61 | -4.52 to +0.48 |  |
| Platoon: CH drop, opposite side | ball | -12.16 to -5.27 | -11.96 to -5.86 |  | -5.03 to +0.28 | -4.60 to +0.22 |  |
| Platoon: CH split, same side | called | +0.52 to +3.95 | +0.58 to +4.49 |  | -2.77 to +4.76 | -3.40 to +4.43 |  |
| Platoon: CH split, opposite side | ball | -12.52 to -2.92 | -11.82 to -1.97 |  | -4.67 to +1.78 | -4.86 to +1.28 |  |
| Platoon: CH firm, same side | ball | -14.18 to -7.43 | -13.93 to -8.35 |  | -6.76 to -0.13 | -7.02 to -0.87 |  |
| Platoon: CH firm, opposite side | ball | -10.68 to -3.31 | -9.66 to -4.02 |  | -5.20 to +0.58 | -5.09 to -0.01 |  |
| Location: FB rides, strike up | called | -0.93 to -0.38 | -0.85 to -0.30 |  | -0.44 to +0.14 | -0.44 to +0.08 |  |
| Location: FB rides, strike down | called | +0.28 to +0.98 | +0.28 to +1.02 |  | -0.45 to +0.26 | -0.51 to +0.22 |  |
| Location: FB rides, strike in | foul | +0.74 to +1.49 | +0.75 to +1.46 |  | +0.01 to +0.68 | +0.10 to +0.66 |  |
| Location: FB rides, strike away | foul | +0.21 to +0.86 | +0.21 to +0.88 |  | -0.51 to +0.20 | -0.44 to +0.26 |  |
| Location: FB runs, strike up | ball | +0.43 to +0.72 | +0.44 to +0.70 |  | -0.50 to +0.02 | -0.42 to +0.01 |  |
| Location: FB runs, strike down | foul | +0.52 to +1.12 | +0.57 to +1.12 |  | -0.58 to +0.02 | -0.58 to -0.03 |  |
| Location: FB runs, strike in | called | +0.92 to +1.65 | +1.01 to +1.55 |  | -0.27 to +0.31 | -0.26 to +0.29 |  |
| Location: FB runs, strike away | ball | +0.25 to +0.57 | +0.26 to +0.61 |  | -0.35 to +0.28 | -0.46 to +0.26 |  |
| Location: FB cuts, strike up | ball | +0.18 to +0.72 | +0.17 to +0.68 |  | -0.34 to +0.41 | -0.30 to +0.40 |  |
| Location: FB cuts, strike down | ball | +0.23 to +0.84 | +0.19 to +0.81 |  | -0.69 to +0.21 | -0.82 to +0.17 |  |
| Location: FB cuts, strike in | inplay | +1.01 to +2.26 | +0.97 to +1.94 | ⚑ | -0.01 to +0.82 | -0.04 to +0.71 |  |
| Location: FB cuts, strike away | whiff | -0.54 to +0.09 | -0.54 to +0.17 |  | -0.68 to +0.24 | -0.70 to +0.44 |  |
| Location: FB straight, strike up | ball | +0.04 to +0.35 | +0.04 to +0.38 |  | -0.20 to +0.46 | -0.23 to +0.39 |  |
| Location: FB straight, strike down | foul | +0.00 to +0.76 | -0.02 to +0.66 |  | -0.47 to +0.29 | -0.44 to +0.23 |  |
| Location: FB straight, strike in | ball | -0.02 to +0.29 | +0.01 to +0.34 |  | -0.40 to +0.32 | -0.45 to +0.23 |  |
| Location: FB straight, strike away | ball | +0.09 to +0.48 | +0.12 to +0.53 |  | -0.05 to +0.77 | -0.23 to +0.80 |  |
| Location: SI run, strike up | ball | +0.07 to +0.91 | -0.04 to +0.99 |  | -0.70 to +0.58 | -0.64 to +0.48 |  |
| Location: SI run, strike down | ball | -0.04 to +0.53 | -0.03 to +0.43 |  | -0.51 to +0.45 | -0.40 to +0.30 |  |
| Location: SI run, strike in | called | -1.80 to +0.16 | -1.86 to +0.32 |  | -0.93 to +0.16 | -0.94 to +0.16 |  |
| Location: SI run, strike away | ball | -0.06 to +0.70 | -0.02 to +0.68 |  | -0.60 to +0.71 | -0.56 to +0.45 |  |
| Location: SI drop, strike up | called | +1.20 to +2.02 | +1.30 to +1.98 |  | -0.33 to +0.50 | -0.26 to +0.47 |  |
| Location: SI drop, strike down | ball | -0.48 to -0.32 | -0.49 to -0.33 |  | -0.46 to +0.11 | -0.39 to +0.05 |  |
| Location: SI drop, strike in | called | +0.87 to +1.69 | +0.98 to +1.65 |  | -0.11 to +0.54 | -0.06 to +0.55 |  |
| Location: SI drop, strike away | ball | +0.30 to +0.69 | +0.35 to +0.63 |  | -0.21 to +0.56 | -0.08 to +0.61 |  |
| Location: SI two-seam, strike up | whiff | +0.37 to +0.81 | +0.40 to +0.83 |  | -0.77 to -0.11 | -0.64 to -0.08 |  |
| Location: SI two-seam, strike down | called | +0.90 to +1.47 | +0.89 to +1.50 |  | -0.30 to +0.28 | -0.33 to +0.25 |  |
| Location: SI two-seam, strike in | inplay | +0.43 to +1.12 | +0.40 to +1.06 |  | -0.30 to +0.31 | -0.36 to +0.28 |  |
| Location: SI two-seam, strike away | called | +0.80 to +1.43 | +0.77 to +1.42 |  | -0.06 to +0.68 | -0.03 to +0.68 |  |
| Location: FC hard, strike up | foul | +0.94 to +1.78 | +1.02 to +1.78 |  | -0.42 to +0.54 | -0.30 to +0.50 |  |
| Location: FC hard, strike down | called | +1.44 to +2.26 | +1.47 to +2.20 |  | -0.39 to +0.47 | -0.31 to +0.46 |  |
| Location: FC hard, strike in | inplay | +0.90 to +1.90 | +0.80 to +2.02 |  | -0.79 to +0.18 | -0.73 to +0.20 |  |
| Location: FC hard, strike away | called | +0.81 to +1.69 | +0.75 to +1.69 |  | -0.25 to +0.76 | -0.27 to +0.59 |  |
| Location: FC big, strike up | called | +1.43 to +3.01 | +1.38 to +3.26 |  | -1.52 to +0.22 | -1.36 to +0.09 |  |
| Location: FC big, strike down | whiff | +0.47 to +1.72 | +0.39 to +1.68 |  | -1.01 to +0.30 | -0.95 to +0.26 |  |
| Location: FC big, strike in | foul | +1.37 to +3.11 | +1.10 to +3.14 |  | -0.10 to +1.64 | -0.02 to +1.83 |  |
| Location: FC big, strike away | inplay | +0.65 to +2.22 | +0.75 to +2.33 |  | -1.02 to +0.46 | -0.94 to +0.37 |  |
| Location: FC ride, strike up | inplay | +0.84 to +3.50 | +0.09 to +3.40 | ⚑ | -2.27 to +0.32 | -2.36 to +1.27 | ⚑ |
| Location: FC ride, strike down | whiff | -1.17 to -0.03 | -1.30 to -0.15 |  | -1.72 to +0.47 | -1.83 to +0.55 |  |
| Location: FC ride, strike in | foul | +0.61 to +3.45 | -0.04 to +3.65 |  | -0.99 to +1.81 | -0.81 to +1.44 |  |
| Location: FC ride, strike away | foul | -2.45 to -0.20 | -2.14 to -0.16 |  | -2.05 to +0.45 | -2.03 to +0.15 |  |
| Location: SL gyro, strike up | called | +0.25 to +0.97 | +0.20 to +0.89 |  | -3.87 to +4.51 | -3.08 to +5.57 |  |
| Location: SL gyro, strike down | inplay | -0.95 to -0.34 | -0.93 to -0.37 |  | -3.98 to +2.84 | -3.69 to +3.42 |  |
| Location: SL gyro, strike in | called | +0.54 to +1.30 | +0.64 to +1.20 |  | -7.51 to +3.40 | -6.83 to +3.04 |  |
| Location: SL gyro, strike away | called | +0.61 to +1.24 | +0.69 to +1.25 |  | -3.24 to +6.24 | -2.04 to +5.35 |  |
| Location: SL tight, strike up | whiff | +0.28 to +0.55 | +0.28 to +0.57 |  | -4.18 to +4.19 | -3.30 to +5.22 |  |
| Location: SL tight, strike down | ball | +0.01 to +0.12 | +0.01 to +0.12 |  | -3.77 to +3.04 | -3.54 to +3.61 |  |
| Location: SL tight, strike in | inplay | +0.35 to +0.78 | +0.38 to +0.75 |  | -7.54 to +3.35 | -6.81 to +2.95 |  |
| Location: SL tight, strike away | called | +0.32 to +0.75 | +0.31 to +0.81 |  | -3.47 to +5.99 | -2.12 to +5.08 |  |
| Location: SL sweeper, strike up | inplay | +0.72 to +1.28 | +0.65 to +1.27 |  | -3.99 to +4.39 | -2.84 to +5.28 |  |
| Location: SL sweeper, strike down | whiff | -0.54 to -0.15 | -0.54 to -0.17 |  | -3.62 to +3.21 | -3.39 to +3.86 |  |
| Location: SL sweeper, strike in | ball | +0.05 to +0.28 | +0.04 to +0.27 |  | -7.56 to +3.35 | -6.87 to +3.09 |  |
| Location: SL sweeper, strike away | called | -1.22 to -0.58 | -1.14 to -0.69 |  | -3.56 to +5.91 | -2.24 to +5.08 |  |
| Location: SL slurve, strike up | foul | -1.79 to -0.04 | -1.86 to -0.18 |  | -3.36 to +5.40 | -2.66 to +5.73 |  |
| Location: SL slurve, strike down | ball | -0.04 to +0.69 | -0.06 to +0.59 |  | -3.05 to +3.99 | -3.04 to +4.06 |  |
| Location: SL slurve, strike in | foul | +0.46 to +2.73 | +0.73 to +2.96 |  | -7.35 to +3.79 | -7.00 to +4.37 |  |
| Location: SL slurve, strike away | foul | -0.24 to +1.54 | -0.17 to +1.61 |  | -3.94 to +5.69 | -2.24 to +5.05 |  |
| Location: CB 12-6, strike up | ball | -0.05 to +0.47 | -0.07 to +0.48 |  | -0.77 to +0.75 | -0.86 to +0.80 |  |
| Location: CB 12-6, strike down | ball | +0.07 to +0.40 | +0.09 to +0.39 |  | -0.08 to +0.93 | -0.03 to +0.89 |  |
| Location: CB 12-6, strike in | called | +0.12 to +1.23 | +0.21 to +1.20 |  | -0.61 to +0.73 | -0.64 to +0.57 |  |
| Location: CB 12-6, strike away | called | +0.42 to +1.25 | +0.53 to +1.33 |  | -0.23 to +0.85 | -0.01 to +0.81 |  |
| Location: CB sweeping, strike up | called | +0.65 to +1.10 | +0.68 to +1.03 |  | -1.09 to +0.26 | -1.17 to +0.34 |  |
| Location: CB sweeping, strike down | called | +0.45 to +1.06 | +0.44 to +1.02 |  | -0.28 to +0.56 | -0.31 to +0.59 |  |
| Location: CB sweeping, strike in | called | +0.20 to +0.87 | +0.24 to +0.82 |  | -0.41 to +0.75 | -0.34 to +0.71 |  |
| Location: CB sweeping, strike away | ball | -0.02 to +0.22 | -0.02 to +0.22 |  | -0.39 to +0.52 | -0.24 to +0.52 |  |
| Location: CB power, strike up | whiff | -0.99 to -0.08 | -1.04 to +0.07 |  | +0.55 to +8.99 | -0.18 to +8.79 |  |
| Location: CB power, strike down | ball | -0.63 to +0.15 | -0.68 to +0.14 |  | -1.26 to +2.76 | -1.94 to +1.96 |  |
| Location: CB power, strike in | whiff | -0.68 to +2.67 | -0.40 to +3.27 |  | -2.70 to +2.50 | -2.28 to +2.46 |  |
| Location: CB power, strike away | called | -5.34 to +1.86 | -5.66 to +1.72 |  | -0.10 to +4.14 | -0.10 to +3.33 |  |
| Location: CB slow, strike up | called | +0.37 to +1.09 | +0.47 to +1.16 |  | -0.72 to +0.97 | -0.76 to +1.04 |  |
| Location: CB slow, strike down | whiff | +0.28 to +0.99 | +0.22 to +0.92 |  | +0.31 to +1.40 | +0.29 to +1.40 |  |
| Location: CB slow, strike in | called | +0.33 to +1.34 | +0.22 to +1.27 |  | +0.32 to +1.85 | +0.58 to +1.79 |  |
| Location: CB slow, strike away | inplay | +0.13 to +1.00 | +0.15 to +0.99 |  | -0.74 to +0.39 | -0.65 to +0.28 |  |
| Location: CH fade, strike up | inplay | +0.80 to +1.86 | +0.95 to +1.84 |  | -0.44 to +0.72 | -0.40 to +0.78 |  |
| Location: CH fade, strike down | ball | +0.31 to +0.62 | +0.37 to +0.59 |  | -0.37 to +0.34 | -0.23 to +0.25 |  |
| Location: CH fade, strike in | ball | -0.40 to -0.11 | -0.41 to -0.16 |  | -1.28 to -0.01 | -1.33 to -0.03 |  |
| Location: CH fade, strike away | called | -0.88 to -0.14 | -0.84 to -0.18 |  | -0.71 to +0.05 | -0.66 to +0.07 |  |
| Location: CH drop, strike up | called | +0.95 to +2.60 | +1.01 to +2.70 |  | -0.56 to +1.15 | -0.35 to +1.12 |  |
| Location: CH drop, strike down | called | -1.12 to -0.17 | -1.12 to -0.09 |  | -0.01 to +0.95 | -0.01 to +0.87 |  |
| Location: CH drop, strike in | called | +0.28 to +1.90 | +0.03 to +2.06 |  | -1.18 to +0.46 | -1.20 to +0.38 |  |
| Location: CH drop, strike away | ball | +0.19 to +0.72 | +0.20 to +0.75 |  | -0.12 to +0.92 | -0.10 to +0.86 |  |
| Location: CH split, strike up | called | +0.05 to +2.23 | +0.05 to +2.25 |  | -1.35 to +0.68 | -1.45 to +0.83 |  |
| Location: CH split, strike down | called | -1.49 to -0.36 | -1.47 to -0.56 |  | -0.55 to +0.64 | -0.56 to +0.69 |  |
| Location: CH split, strike in | foul | +1.18 to +2.89 | +1.34 to +2.88 |  | -1.68 to +0.21 | -1.63 to +0.18 |  |
| Location: CH split, strike away | called | +0.50 to +2.23 | +0.65 to +2.11 |  | -0.68 to +0.54 | -0.56 to +0.48 |  |
| Location: CH firm, strike up | whiff | +0.76 to +2.15 | +0.87 to +2.13 |  | -1.41 to +0.37 | -1.33 to +0.54 |  |
| Location: CH firm, strike down | ball | +0.14 to +0.76 | +0.10 to +0.72 |  | -0.33 to +0.71 | -0.32 to +0.71 |  |
| Location: CH firm, strike in | ball | -0.46 to +0.10 | -0.49 to +0.08 |  | -1.31 to +0.43 | -1.22 to +0.48 |  |
| Location: CH firm, strike away | called | -0.04 to +1.55 | -0.04 to +1.68 |  | -0.19 to +0.95 | -0.12 to +0.78 |  |
| Chase: FB rides, chase_up | inplay | +0.36 to +1.02 | +0.41 to +1.04 |  | -3.25 to -0.21 | -2.98 to -0.14 |  |
| Chase: FB rides, chase_down | ball | -0.73 to +1.12 | +0.08 to +1.26 | ⚑ | -3.20 to +2.45 | -2.81 to +2.40 |  |
| Chase: FB rides, chase_away | inplay | +0.03 to +0.69 | +0.14 to +0.70 |  | -2.01 to +0.85 | -2.03 to +1.01 |  |
| Chase: FB runs, chase_up | called | +0.35 to +0.67 | +0.40 to +0.67 |  | -2.08 to +0.87 | -2.03 to +1.07 |  |
| Chase: FB runs, chase_down | ball | +0.35 to +1.24 | +0.79 to +1.28 | ⚑ | -0.09 to +4.92 | +0.25 to +4.21 |  |
| Chase: FB runs, chase_away | ball | +1.04 to +1.93 | +1.05 to +1.87 |  | -1.15 to +1.59 | -1.32 to +1.96 |  |
| Chase: FB cuts, chase_up | inplay | -1.70 to -0.94 | -1.71 to -1.05 |  | -1.53 to +3.20 | -1.39 to +3.00 |  |
| Chase: FB cuts, chase_down | inplay | -1.40 to -0.51 | -1.42 to -0.63 |  | -2.92 to +4.48 | -3.30 to +3.78 |  |
| Chase: FB cuts, chase_away | ball | at bound (±5) | +2.41 to +2.42 | n/a | -1.98 to +2.11 | -1.58 to +2.19 |  |
| Chase: FB straight, chase_up | inplay | -1.35 to -0.72 | -1.47 to -0.62 |  | -2.92 to +1.30 | -3.19 to +1.17 |  |
| Chase: FB straight, chase_down | whiff | +0.37 to +1.36 | +0.39 to +1.16 |  | -2.98 to +3.33 | -2.64 to +2.48 |  |
| Chase: FB straight, chase_away | ball | -0.20 to +1.05 | -0.03 to +1.12 |  | -1.35 to +2.53 | -1.28 to +2.55 |  |
| Chase: SI run, chase_up | whiff | -2.45 to -0.73 | -2.41 to -0.66 |  | -6.04 to +4.44 | -4.18 to +4.41 |  |
| Chase: SI run, chase_down | ball | -2.06 to +1.70 | -1.52 to +2.01 |  | -5.09 to +2.72 | -4.58 to +1.52 |  |
| Chase: SI run, chase_away | ball | +0.23 to +1.95 | +0.09 to +1.94 |  | -4.29 to +0.49 | -3.82 to +0.82 |  |
| Chase: SI drop, chase_up | whiff | -2.33 to -1.52 | -2.43 to -1.63 |  | -6.58 to +1.63 | -5.92 to +2.84 |  |
| Chase: SI drop, chase_down | foul | +1.54 to +3.04 | +1.73 to +3.06 |  | -0.95 to +3.18 | -0.46 to +3.86 |  |
| Chase: SI drop, chase_away | ball | -0.21 to +1.00 | -0.13 to +0.91 |  | -0.85 to +2.31 | -0.50 to +2.24 |  |
| Chase: SI two-seam, chase_up | ball | +0.97 to +2.17 | +1.17 to +2.32 |  | -2.39 to +2.61 | -2.38 to +2.31 |  |
| Chase: SI two-seam, chase_down | whiff | -2.16 to -1.50 | -2.09 to -1.57 |  | -0.69 to +3.67 | -0.32 to +3.31 |  |
| Chase: SI two-seam, chase_away | ball | +0.44 to +1.43 | +0.42 to +1.41 |  | -0.47 to +2.68 | -0.67 to +2.98 |  |
| Chase: FC hard, chase_up | ball | +2.22 to +3.26 | +2.22 to +3.37 |  | -3.86 to +3.47 | -3.58 to +4.11 |  |
| Chase: FC hard, chase_down | ball | +0.59 to +2.36 | +0.93 to +2.53 |  | -0.96 to +4.99 | -0.34 to +5.67 |  |
| Chase: FC hard, chase_away | ball | +1.37 to +2.65 | +1.40 to +2.67 |  | -1.30 to +2.27 | -1.27 to +2.48 |  |
| Chase: FC big, chase_up | whiff | -3.35 to -0.42 | -3.16 to -0.25 |  | -8.93 to +5.38 | -9.97 to +5.91 |  |
| Chase: FC big, chase_down | whiff | +4.52 to +9.06 | +4.03 to +8.74 |  | -1.66 to +5.88 | -1.10 to +5.44 |  |
| Chase: FC big, chase_away | ball | +1.10 to +3.64 | +1.62 to +3.50 |  | -4.06 to +0.92 | -3.81 to +1.02 |  |
| Chase: FC ride, chase_up | ball | at bound (±5) | +1.82 to +3.81 | n/a | -6.10 to +18.89 | -6.16 to +16.96 |  |
| Chase: FC ride, chase_down | whiff | -7.24 to -2.31 | -6.85 to -2.41 |  | -1.87 to +13.28 | -0.10 to +13.56 |  |
| Chase: FC ride, chase_away | whiff | -5.38 to -2.54 | -5.36 to -3.13 |  | -5.72 to +2.39 | -5.37 to +2.19 |  |
| Chase: SL gyro, chase_up | ball | +0.72 to +2.09 | +1.25 to +2.19 | ⚑ | +4.40 to +29.33 | +7.22 to +29.26 |  |
| Chase: SL gyro, chase_down | inplay | -0.75 to -0.25 | -0.75 to -0.29 |  | -29.37 to +21.45 | -30.32 to +30.37 |  |
| Chase: SL gyro, chase_away | called | +0.53 to +1.30 | +0.50 to +1.15 |  | -10.43 to +11.16 | -6.96 to +11.31 |  |
| Chase: SL tight, chase_up | ball | +0.96 to +1.69 | +1.04 to +1.69 |  | +8.97 to +33.17 | +11.92 to +34.44 |  |
| Chase: SL tight, chase_down | inplay | -0.45 to -0.08 | -0.41 to -0.09 |  | -27.98 to +22.78 | -29.32 to +31.76 |  |
| Chase: SL tight, chase_away | called | +0.24 to +0.68 | +0.27 to +0.67 |  | -10.04 to +11.52 | -6.85 to +11.41 |  |
| Chase: SL sweeper, chase_up | inplay | +1.24 to +2.36 | +1.32 to +2.18 |  | +8.08 to +32.72 | +11.21 to +33.72 |  |
| Chase: SL sweeper, chase_down | inplay | +0.97 to +1.72 | +0.99 to +1.69 |  | -26.36 to +24.49 | -26.10 to +33.77 |  |
| Chase: SL sweeper, chase_away | inplay | +0.60 to +1.57 | +0.60 to +1.51 |  | -9.79 to +11.78 | -5.87 to +10.78 |  |
| Chase: SL slurve, chase_up | whiff | -2.67 to -0.00 | -2.54 to +0.98 | ⚑ | +6.50 to +40.85 | +4.73 to +38.66 |  |
| Chase: SL slurve, chase_down | whiff | +4.35 to +11.15 | +5.51 to +12.41 |  | -26.93 to +24.56 | -28.06 to +32.89 |  |
| Chase: SL slurve, chase_away | called | -1.84 to +0.27 | -1.90 to -0.07 |  | -10.92 to +11.60 | -6.85 to +10.39 |  |
| Chase: CB 12-6, chase_up | ball | at bound (±5) | +0.62 to +0.89 | n/a | -12.41 to +8.93 | -15.66 to +10.22 |  |
| Chase: CB 12-6, chase_down | ball | +1.73 to +3.32 | +1.82 to +3.37 |  | -2.25 to +3.37 | -1.40 to +3.87 |  |
| Chase: CB 12-6, chase_away | ball | +1.75 to +2.74 | +1.83 to +2.73 |  | +0.36 to +5.42 | +0.38 to +5.78 |  |
| Chase: CB sweeping, chase_up | ball | +0.03 to +0.87 | +0.15 to +0.95 |  | -15.33 to +2.66 | -12.58 to +2.73 |  |
| Chase: CB sweeping, chase_down | called | +0.14 to +0.40 | +0.14 to +0.34 |  | -2.33 to +2.36 | -1.94 to +2.51 |  |
| Chase: CB sweeping, chase_away | ball | +0.22 to +1.25 | +0.15 to +1.20 |  | -2.40 to +1.55 | -2.10 to +1.82 |  |
| Chase: CB power, chase_up | inplay | -1.19 to +0.04 | -1.21 to -0.61 | ⚑ | -54.08 to -6.81 | -65.32 to -9.16 |  |
| Chase: CB power, chase_down | called | -0.61 to +0.39 | -0.65 to +0.21 |  | -1.45 to +23.39 | -2.62 to +17.92 |  |
| Chase: CB power, chase_away | called | -3.61 to -2.67 | -3.60 to -2.82 |  | -9.03 to +10.72 | -6.46 to +16.36 | ⚑ |
| Chase: CB slow, chase_up | ball | -2.22 to +0.86 | +0.18 to +0.87 | ⚑ | -11.57 to +8.18 | -8.47 to +11.17 |  |
| Chase: CB slow, chase_down | inplay | +0.36 to +1.62 | +0.39 to +1.63 |  | -2.01 to +3.97 | -1.81 to +3.41 |  |
| Chase: CB slow, chase_away | ball | +0.31 to +1.79 | +0.42 to +1.86 |  | -1.43 to +3.68 | -1.24 to +3.08 |  |
| Chase: CH fade, chase_up | ball | +0.54 to +1.11 | +0.44 to +1.15 |  | -5.86 to +4.31 | -4.28 to +4.98 |  |
| Chase: CH fade, chase_down | ball | +0.57 to +2.52 | +0.93 to +2.43 |  | -2.34 to +1.07 | -1.44 to +1.11 | ⚑ |
| Chase: CH fade, chase_away | ball | -1.55 to +0.53 | -1.29 to +0.30 |  | -1.10 to +1.23 | -0.88 to +1.13 |  |
| Chase: CH drop, chase_up | ball | -0.02 to +1.36 | +0.37 to +1.42 | ⚑ | -7.99 to +9.27 | -8.28 to +9.79 |  |
| Chase: CH drop, chase_down | whiff | +3.80 to +7.57 | +4.06 to +7.83 |  | -2.07 to +2.33 | -1.72 to +2.66 |  |
| Chase: CH drop, chase_away | foul | -1.36 to +0.84 | -1.44 to +0.87 |  | -0.16 to +3.08 | -0.13 to +2.64 |  |
| Chase: CH split, chase_up | inplay | -1.59 to -0.33 | -1.56 to -0.57 |  | -2.02 to +24.64 | -1.54 to +23.81 |  |
| Chase: CH split, chase_down | called | -0.46 to -0.24 | -0.47 to -0.28 |  | -5.20 to +0.25 | -5.19 to +0.47 |  |
| Chase: CH split, chase_away | foul | -3.00 to -0.52 | -2.92 to -0.78 |  | -0.89 to +3.57 | -0.86 to +3.64 |  |
| Chase: CH firm, chase_up | ball | +0.03 to +1.44 | +0.39 to +1.60 | ⚑ | -14.86 to +1.30 | -11.79 to +0.28 |  |
| Chase: CH firm, chase_down | inplay | -2.10 to -0.23 | -1.88 to -0.30 |  | -2.51 to +2.49 | -2.70 to +2.50 |  |
| Chase: CH firm, chase_away | ball | +1.72 to +3.79 | +1.84 to +3.72 |  | -1.92 to +1.63 | -1.61 to +1.51 |  |
| front door, opposite side | ball | +0.95 to +1.12 | +0.96 to +1.12 |  | -0.69 to +0.07 | -0.74 to +0.04 |  |
| front door, same side | called | -2.17 to -1.95 | -2.19 to -1.95 |  | -0.99 to -0.55 | -1.01 to -0.61 |  |
| back door, opposite side | ball | +0.87 to +0.98 | +0.87 to +0.98 |  | -0.90 to -0.41 | -0.84 to -0.44 |  |
| back door, same side | ball | +0.42 to +0.47 | +0.42 to +0.47 |  | -1.71 to -1.40 | -1.68 to -1.36 |  |
| back door SL, opposite side | ball | +0.83 to +0.95 | +0.83 to +0.94 |  | -1.14 to -0.60 | -1.06 to -0.63 |  |
| back door SL, same side | ball | +0.40 to +0.46 | +0.40 to +0.46 |  | -1.69 to -1.35 | -1.64 to -1.31 |  |
| back door FC, opposite side | called | +4.16 to +4.63 | +4.13 to +4.66 |  | -0.41 to +0.70 | -0.54 to +0.62 |  |
| back door FC, same side | ball | +0.41 to +0.56 | +0.40 to +0.55 |  | -2.11 to -1.27 | -2.06 to -1.31 |  |

## Correlations between Part A terms

Between the setups other than setup 6 (Pearson, on the fit pitches):

| | S1 base chase_down | S1 base strike | S1 bonus chase_down | S1 bonus strike | S2 base chase_away | S2 base strike | S2 bonus chase_away | S2 bonus strike | S3 base | S3 bonus | S4 base | S4 bonus | S5 base | S7 base | S7 bonus | S9 base |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S1 base chase_down | — | -0.02 | 0.14 | -0.00 | -0.01 | -0.02 | -0.00 | -0.00 | 0.16 | 0.04 | -0.03 | -0.01 | -0.08 | -0.00 | -0.00 | -0.02 |
| S1 base strike | -0.02 | — | -0.00 | 0.13 | -0.01 | 0.16 | -0.00 | 0.02 | 0.16 | 0.04 | -0.04 | -0.01 | -0.09 | -0.01 | -0.00 | -0.02 |
| S1 bonus chase_down | 0.14 | -0.00 | — | -0.00 | -0.00 | -0.00 | -0.00 | -0.00 | 0.03 | 0.12 | -0.00 | -0.00 | -0.01 | -0.00 | -0.00 | -0.00 |
| S1 bonus strike | -0.00 | 0.13 | -0.00 | — | -0.00 | 0.02 | -0.00 | -0.00 | 0.03 | 0.12 | -0.00 | -0.00 | -0.01 | -0.00 | -0.00 | -0.00 |
| S2 base chase_away | -0.01 | -0.01 | -0.00 | -0.00 | — | -0.01 | 0.15 | -0.00 | 0.11 | 0.01 | -0.02 | -0.00 | -0.04 | -0.00 | -0.00 | -0.01 |
| S2 base strike | -0.02 | 0.16 | -0.00 | 0.02 | -0.01 | — | -0.00 | 0.11 | 0.14 | 0.03 | -0.03 | -0.01 | -0.07 | -0.00 | -0.00 | -0.02 |
| S2 bonus chase_away | -0.00 | -0.00 | -0.00 | -0.00 | 0.15 | -0.00 | — | -0.00 | 0.02 | -0.00 | -0.00 | -0.00 | -0.01 | -0.00 | -0.00 | -0.00 |
| S2 bonus strike | -0.00 | 0.02 | -0.00 | -0.00 | -0.00 | 0.11 | -0.00 | — | 0.02 | -0.00 | -0.00 | -0.00 | -0.01 | -0.00 | -0.00 | -0.00 |
| S3 base | 0.16 | 0.16 | 0.03 | 0.03 | 0.11 | 0.14 | 0.02 | 0.02 | — | 0.18 | -0.06 | -0.02 | -0.14 | -0.01 | -0.00 | -0.04 |
| S3 bonus | 0.04 | 0.04 | 0.12 | 0.12 | 0.01 | 0.03 | -0.00 | -0.00 | 0.18 | — | -0.01 | -0.00 | -0.03 | -0.00 | -0.00 | -0.01 |
| S4 base | -0.03 | -0.04 | -0.00 | -0.00 | -0.02 | -0.03 | -0.00 | -0.00 | -0.06 | -0.01 | — | 0.28 | -0.14 | -0.01 | -0.00 | -0.04 |
| S4 bonus | -0.01 | -0.01 | -0.00 | -0.00 | -0.00 | -0.01 | -0.00 | -0.00 | -0.02 | -0.00 | 0.28 | — | -0.04 | -0.00 | -0.00 | -0.01 |
| S5 base | -0.08 | -0.09 | -0.01 | -0.01 | -0.04 | -0.07 | -0.01 | -0.01 | -0.14 | -0.03 | -0.14 | -0.04 | — | 0.06 | 0.02 | -0.09 |
| S7 base | -0.00 | -0.01 | -0.00 | -0.00 | -0.00 | -0.00 | -0.00 | -0.00 | -0.01 | -0.00 | -0.01 | -0.00 | 0.06 | — | 0.35 | -0.01 |
| S7 bonus | -0.00 | -0.00 | -0.00 | -0.00 | -0.00 | -0.00 | -0.00 | -0.00 | -0.00 | -0.00 | -0.00 | -0.00 | 0.02 | 0.35 | — | -0.00 |
| S9 base | -0.02 | -0.02 | -0.00 | -0.00 | -0.01 | -0.02 | -0.00 | -0.00 | -0.04 | -0.01 | -0.04 | -0.01 | -0.09 | -0.01 | -0.00 | — |

The 30 largest correlations among all Part A terms (setup 6 included):

| Term | Term | r |
|---|---|---|
| S6 kinds: SL -> FC | S6 tags: SL sweeper -> FC hard | 0.50 |
| S6 kinds: FC -> SL | S6 tags: FC hard -> SL sweeper | 0.50 |
| S6 kinds: SL -> CB | S6 tags: SL tight -> CB sweeping | 0.45 |
| S6 kinds: FC -> CB | S6 tags: FC hard -> CB sweeping | 0.45 |
| S6 kinds: SI -> CB | S6 tags: SI two-seam -> CB sweeping | 0.45 |
| S6 kinds: CB -> SL | S6 tags: CB sweeping -> SL tight | 0.44 |
| S6 kinds: CB -> SI | S6 tags: CB sweeping -> SI two-seam | 0.44 |
| S6 kinds: CB -> FC | S6 tags: CB sweeping -> FC hard | 0.43 |
| S6 kinds: CH -> SL | S6 tags: CH fade -> SL tight | 0.43 |
| S6 kinds: SL -> CH | S6 tags: SL tight -> CH fade | 0.42 |
| S6 kinds: SL -> FC | S6 tags: SL tight -> FC hard | 0.40 |
| S6 kinds: CB -> SL | S6 tags: CB slow -> SL tight | 0.40 |
| S6 kinds: FC -> SL | S6 tags: FC hard -> SL tight | 0.40 |
| S6 kinds: SL -> CB | S6 tags: SL tight -> CB slow | 0.37 |
| S6 kinds: SI -> SL | S6 tags: SI drop -> SL sweeper | 0.37 |
| S6 kinds: SL -> SI | S6 tags: SL sweeper -> SI drop | 0.37 |
| S6 kinds: SL -> SI | S6 tags: SL tight -> SI two-seam | 0.36 |
| S6 kinds: SI -> SL | S6 tags: SI two-seam -> SL tight | 0.35 |
| S7 base: FB high in zone, 2 strikes -> FB chase up | S7 bonus: riding FB high -> riding FB chase up | 0.35 |
| S6 kinds: CH -> CB | S6 tags: CH fade -> CB sweeping | 0.33 |
| S1 bonus: FB rides up -> 12-6 CB / drop or split CH chase_down | S6 tags: FB rides -> CB 12-6 | 0.33 |
| S1 bonus: FB rides up -> 12-6 CB / drop or split CH strike | S6 tags: FB rides -> CB 12-6 | 0.33 |
| S6 kinds: CB -> CH | S6 tags: CB 12-6 -> CH fade | 0.33 |
| S6 kinds: CB -> CH | S6 tags: CB sweeping -> CH fade | 0.32 |
| S4 bonus: two off-speed -> riding FB | S6 tags: SL tight -> FB rides | 0.32 |
| S6 kinds: CB -> SL | S6 tags: CB 12-6 -> SL tight | 0.32 |
| S6 kinds: SL -> CB | S6 tags: SL sweeper -> CB sweeping | 0.31 |
| S4 base: two off-speed -> fastball | S6 kinds: SL -> FB | 0.31 |
| S6 kinds: SL -> CB | S6 tags: SL tight -> CB 12-6 | 0.31 |
| S6 kinds: CH -> FC | S6 tags: CH fade -> FC hard | 0.30 |

The full 436 × 436 matrix is in `$PITCHIQ_DATA/fits/v14/job8/corr_partA.npy` (order: the Part A terms of setups_measured.json).

## Rows dropped

| | Fit (MLB 2021–23, AAA 2023, A 2021–23) | Held-up check (all levels 2024–25) |
|---|---|---|
| Rows loaded | 3,378,906 | 3,124,174 |
| automatic_ball | 9,521 | 8,284 |
| automatic_strike | 949 | 909 |
| pitchout | 187 | 166 |
| bunt_foul_tip | 112 | 121 |
| foul_pitchout | 7 | 3 |
| intent_ball | 3 | 4 |
| missing plate_x or plate_z | 69,645 | 42,211 |
| missing sz_top or sz_bot | 0 | 0 |
| stand or p_throws not L/R | 0 | 0 |
| count outside 0–3 balls, 0–2 strikes | 0 | 0 |
| duplicate (game_pk, at_bat_number, pitch_number) | 0 | 0 |
| **Rows fitted** | **3,291,730** | **3,062,658** |

Dropped pitches keep their place in the pitch order, like other pitches (Dec 6 ruling). They match no setup and are never a payoff row. In-play rows with no delta_run_exp: 0. HS check: 0.23% of 2022 rows and 0.18% of 2023 rows have pitcher id 0, which is counted as one pitcher.

## Anything rebuilt

Nothing. No cache column had to be rebuilt from raw Statcast. Besides the prompt's column list, the run also used sz_top/sz_bot (for the called zone), game_date and season (for the 2026 guard), and events.

## Rulings, readings and deviations

**Rulings from Drew (Dec 6):**

- Called zone: each level's own method. Miss spread: Single-A low command. AAA: 2023 only.
- Aimed-size zone: the Single-A zone, pitch-weighted over seasons and batter sides (the bundle's `zone_geometry`).
- Location region: that third, in the zone, aimed at its middle (one factor).
- Doors are not fitted as terms. They are read from the step-3 base cells: SI for the front door, SL and FC for the back door, ahead or even, intent strike, the named third against the middle third, for both opposite-side and same-side hitters. Aimed = landed × P(lands in that third).
- Part B was run as written and flagged as described in the answer. There was no second attempt.
- **Ranges (Dec 6, after the main fit).** The 1,000 re-draws were replaced by game-clustered sandwich SEs from the joint fit, plus 50 real re-draws (seed 14, draws 0–49 of the same multinomial game weights) as a check. The convergence tolerance was kept as it was. Implementation details:
  - **Terms.** H is the exact Hessian of the summed NLL at the joint answer, and s_g is each game's summed gradient. Checks: H matches finite differences of the exact gradient (relative error 5e-11), and the game scores sum to the gradient. The 115 parameters with no rows (23 zero-pitch terms × 5) are left out.
  - **In-play value and doors.** Neither is a likelihood term, so each uses the same game-clustered sandwich in its natural form:
    - In-play value is a linear model on balls in play: (X̃ᵀX̃)⁻¹(Σ_g u_g u_gᵀ)(X̃ᵀX̃)⁻¹ on the within-cell design.
    - Doors are differences of cell-rate averages, so SE² = Σ_g IF_g², where IF_g is the derivative of the door number in game g's weight. That derivative runs through each group's cell mix, the fit_A cell rates and their count-margin pull, and the in-play means. One game's IF matches a finite difference to 6–7 digits.
  - **Flag rule.** A term is flagged (⚑) when either end of its 50-re-draw 5th–95th range lies more than a quarter of the sandwich range's width from the same end of the sandwich range. The rule is applied to the main outcome in aimed pp, and separately to in-play value.

- **Run value (Dec 7).** One column was added to Drew's table and the JSON (`value_runs_per100_aimed`, `range90_value`, `value_source`; doors included): value change per 100 payoff pitches (aimed), in runs allowed, negative = good for us. Drew's table is re-sorted by it. Readings taken:
  - **Where v(o, c) comes from.** The bundle file `bundle_v14.json` (hash 1c1d1a162bf2, code commit 5eb5999) supplies `runs.D[count|outs|bases|any]`, whose expected value is the mean over bins 0–10 (bin 10 = 10+). The outs × bases weights are HS 2022–23 pitches at that count, from the bundle build's B4 `sizes.D`.
  - **The state after each outcome.**
    - A ball or a called/swinging strike moves to the next count.
    - Ball four and HBP force runners along only, with +1 run when the bases are loaded, and the next PA starts at 0-0.
    - Strike three adds one out and the next PA starts at 0-0. With the third out, the expected runs left are 0.
    - A two-strike foul leaves the count unchanged (v = 0).
    - In play: runs.D has no in-play end state, so v uses the same runs table's `Dinplay[outs|bases|any]`. That is runs from the ball in play to the end of the half-inning, including runs on the play.
  - **Change in chance.** Δp is the change in all six outcomes together under the term's joint shift (job 1's `shifted`, including the HBP rescale), at the term's typical rates (mean base P over its rows). The in-play share is the typical in-play rate. Both are multiplied by f, as the aimed sizes are.
  - **Count mix.** It is the counts of the term's own payoff rows. For the doors it is the counts of the target-third rows; the door's in-play share is the middle third's in-play rate, and Δp is target minus middle on all six outcomes.
  - **HS-size rule (S3, S4, S5).** Under the same rule as the main-effect column, these use the HS shifts (the mean of the 2022 and 2023 splits) with the HS typical rates and the HS rows' count mix. There is no HS in-play model, because HS has no delta_run_exp, so the in-play value change is the pro one. The pro values are also stored as `value_pro_runs_per100_aimed`.
  - **Range.** The estimate ± 1.645 SE, where SE² = Σ over games of each game's influence on the value. A game's influence combines its influence on the term's five shifts (H⁻¹ s_g, the same sandwich as above) and on the in-play coefficient (A⁻¹ u_g). For HS rows it uses each split's own game-clustered sandwich on HS games, weighted ½ each, plus the pro in-play part. For doors it uses the door influence functions, including the middle third's in-play share. Checks: the HS refits match `main.json` exactly, and the HS Hessians match finite differences to about 4e-11.

v(o, c), runs (the after-minus-before change in expected runs in the rest of the half-inning):

| Count | ball | hbp | called | whiff | foul | in play |
|---|---|---|---|---|---|---|
| 0-0 | +0.071 | +0.475 | −0.098 | −0.098 | −0.098 | −0.018 |
| 0-1 | +0.056 | +0.565 | −0.116 | −0.116 | −0.116 | +0.080 |
| 0-2 | +0.041 | +0.673 | −0.236 | −0.236 | 0 | +0.196 |
| 1-0 | +0.115 | +0.391 | −0.112 | −0.112 | −0.112 | −0.086 |
| 1-1 | +0.100 | +0.496 | −0.132 | −0.132 | −0.132 | +0.026 |
| 1-2 | +0.072 | +0.620 | −0.282 | −0.282 | 0 | +0.158 |
| 2-0 | +0.169 | +0.266 | −0.126 | −0.126 | −0.126 | −0.197 |
| 2-1 | +0.166 | +0.386 | −0.160 | −0.160 | −0.160 | −0.070 |
| 2-2 | +0.158 | +0.540 | −0.358 | −0.358 | 0 | +0.089 |
| 3-0 | +0.091 | +0.091 | −0.127 | −0.127 | −0.127 | −0.363 |
| 3-1 | +0.214 | +0.214 | −0.168 | −0.168 | −0.168 | −0.234 |
| 3-2 | +0.375 | +0.375 | −0.519 | −0.519 | 0 | −0.066 |

**Documented readings:**

- Area strips. UP and DOWN are inside the zone horizontally, at or above 2/3 (or at or below 1/3) of zone height, and include the space directly above or below the zone. IN and AWAY are defined the same way across the plate. Diagonal outside corners count as neither area.
- The SL "" reference group is tiny (0.13% of sliders).
- A door's main outcome is the one, among the five shifted outcomes, with the largest log-odds difference. For the opposite-side doors this picks balls, even though the called-strike difference is larger in pitches.
- The typical rate for a term's pp size is the mean base P over the term's rows. The aimed factor is pitch-weighted over the term's rows.
- Pitcher-kind cells with no main fastball (215 of them) get every tag set to "".
- **Joint fit.** L-BFGS-B, ftol 1e-13, gtol 1e-9. The joint fit converged in 10,201 iterations and the 2024–25 refit in 10,757 (warm-started from the joint answer). The HS splits converged in 106 and 91 iterations. All 50 re-draws converged, taking 5,212–11,862 iterations.
- **Pieces in the joint fit:** x_2 on ball −0.124, x_4 on whiff +0.142.

**Deviations:** none beyond the Dec 6 range ruling and the Dec 7 run-value column above. The 1,000 re-draws were not run, and `setups_measured.json` carries both the sandwich ranges (`range90_*`) and the 50-re-draw ranges (`redraw50_*`).
