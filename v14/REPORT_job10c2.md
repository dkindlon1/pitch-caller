# Job 10c part 2: base refit, season-long method (Dec 8, 2026)

**Written by the loop manager.** The builder could not write this file (its tool refused report files), so the
manager wrote it from the builder's pasted output and checked each figure against the committed file named beside
it. Reviewers check them again. Every read-through remark is proposed; Drew grades.

## 1. Answer
- **More calls change pitch at 3-0 than at any other count, mostly toward fastball-group pitches** (fastball,
  sinker, cutter). Paired run, 2,000 calls per count, old bundle against new (`v14/job10c2/allcounts.txt`): the
  pitch changes on 8.8% of calls at 3-0, 2.5% to 5.7% at the other counts (0-2 lowest, 2.5%; 3-2 highest, 5.7%). Counting
  intent and spot as well, 3-2 changes most (10.1%), 3-0 next (8.8%). At 3-0 the fastball group goes from 42.8% to
  47.3% of calls and changeups from 17.3% to 12.7%; at 3-2 the fastball group goes from 34.5% to 38.5% and sliders
  from 23.1% to 19.3%. Table in section 6.
- **Two fixed 3-0 test calls changed: tests 20.1 and 20.2** (the walk-option states), Curveball strike to Changeup
  strike in both. The walk option's lead over the best call fell from 0.181 to 0.171 and from 0.079 to 0.059
  points. Both tests still pass. Every other fixed 3-0 or 3-1 case kept its call (section 6).
- **The refit is in the bundle.** Each curveball, slider and changeup cell at every count = the fastball cell plus
  that kind's within-pitcher difference per outcome (job 10a's season-long method, job 10c1's function `six`).
  Fastball, other and missing cells are bit-identical. The new bundle is `eb1b64ac…`
  (`v14/job10c2/bundle_diff.txt`). The old one was `bf8e56d9…` and is backed up in
  `$PITCHIQ_DATA/fits/v14/bundle_backup_pre_refit_job10c2/`.
- **The forecast check passes in both splits** (A2, A3 as ruled). No cell came out at zero, so no pitch was left out.
- **Rows 9 and 13: the call did not change.** Row 9 stays Curveball strike; row 13 stays Changeup strike.
- **The read-through call changed on 1 of 42 rows: row 40**, Changeup strike to Fastball chase up. 27 rows changed
  in some field, almost all close-list draw chances. No label, group or walk option changed.
- **At 3-0 more calls change than "few": 8.8%, the most of any count; at 3-1, 2.5%, among the lowest.** None of the 8 read-through rows at those counts changed call.
  But in the paired run, **176 of 2,000 calls at 3-0 (8.8%)** and **51 of 2,000 at 3-1 (2.5%)** changed pitch. At
  3-0 they mostly move off changeups (102) and sliders (52); at 3-1 mostly off curveballs (29 of 51; sliders 11,
  changeups 11) (`threeball.json`). Intent and spot never changed, and the hard rules held on all 8,000 calls.
- **Tests:** guard `0 failures`; `test_refit` checks 1-9 ok, `0 failures`; `test_bundle` `0 failures`; engine
  tests 45 ok, `ALL TESTS PASSED` (output pasted in section 13). Tests 19 and 20 pass and were not edited. Test 41 needed a one-number change (section 6).

## 2. Forecast check (pass rule 5, committed before scoring)
The predictions (`v14/job10c2/PREDICTIONS.md`, commit `b1ad055f`) were committed before `score` ran. `score`
recomputed them and found them equal. Results from `$PITCHIQ_DATA/fits/v14/job10c2/forecast.json`; the serial run
gives the same numbers.

| Split | Predicted extra log loss per pitch | Real gap | SE (game-clustered) | (gap − predicted) / SE | Verdict |
|---|---|---|---|---|---|
| 1: fit 2022, score 2023 | 2.9774e-04 | 3.3857e-04 | 3.238e-05 | +1.26 | pass |
| 2: fit 2023, score 2022 | 3.3166e-04 | 2.6952e-04 | 3.186e-05 | −1.95 | pass |

A split fails only if the real gap is worse than predicted by more than 2 standard errors. Zero cells (A3): none
in either split.

## 3. The 36 off-speed cells
Full table, with pitch count and standard error per outcome, old and new: `v14/job10c2/cells.md`. No cell is at or
below zero. The largest moves:

| Cell | Old | New |
|---|---|---|
| 3-2 Slider, ball | 0.3564 | 0.3977 (+4.12 points) |
| 3-2 Change-Up, foul | 0.2002 | 0.1618 (−3.84) |
| 3-2 Change-Up, ball | 0.3309 | 0.3685 (+3.77) |
| 3-2 Slider, foul | 0.1523 | 0.1184 (−3.39) |
| 3-2 Curveball, foul | 0.1503 | 0.1216 (−2.86) |
| 3-2 Curveball, ball | 0.3690 | 0.3958 (+2.68) |
| 3-0 Curveball, called | 0.4412 | 0.4663 (+2.51) |
| 3-0 Change-Up, in play | 0.0371 | 0.0160 (−2.11) |

- **Ball chance:** across the 36 cells it moves from −0.99 to +4.12 points, mean +1.28.
- **3-2 cells:** they equal job 10c1's table to 4 decimals.
- **Smallest new chance:** 3-0 Curveball hit-by-pitch, 0.0040.
- **Thinnest cells** (within-pitcher pitches): 3-0 Slider 1,474 (416 sliders, 383 pitchers), 3-0 Change-Up 1,971,
  3-0 Curveball 3,215. Per Drew's "one method at every count", these get no extra pull.

**Pitch count and standard error per cell, old and new** (Drew's ruling; from `v14/job10c2/cells.md`). Old: the
pitches of that kind at that count; SE = job 10a's `mean_se`. New: pitchers / pitches / of the kind in the
within-pitcher fit; SE = `six`'s `se_within`. "Largest move" is the outcome whose chance moved most in that cell
(points worked from the 4-decimal figures, so 3-2 SL ball reads +4.13 here, +4.12 above). The six chances of every
cell, old and new, and the SEs of all six outcomes are in `cells.md`.

| Count | Kind | Old pitches | New pitchers / pitches / of the kind | Largest move (old -> new, points) | SE ball, old / new | SE of the largest-move outcome, old / new |
|---|---|---|---|---|---|---|
| 0-0 | Curveball | 71,771 | 15,523 / 375,224 / 71,477 | ball 0.4914 -> 0.5035 (+1.21) | 0.0020 / 0.0022 | 0.0020 / 0.0022 |
| 0-0 | Slider | 22,018 | 6,980 / 182,240 / 21,928 | ball 0.4702 -> 0.4853 (+1.51) | 0.0035 / 0.0038 | 0.0035 / 0.0038 |
| 0-0 | Changeup | 17,999 | 7,521 / 187,839 / 17,915 | ball 0.4823 -> 0.4983 (+1.60) | 0.0039 / 0.0041 | 0.0039 / 0.0041 |
| 0-1 | Curveball | 45,714 | 13,623 / 145,486 / 44,619 | inplay 0.1125 -> 0.1030 (-0.95) | 0.0024 / 0.0030 | 0.0016 / 0.0021 |
| 0-1 | Slider | 14,425 | 5,794 / 65,197 / 14,145 | ball 0.4640 -> 0.4769 (+1.29) | 0.0043 / 0.0049 | 0.0043 / 0.0049 |
| 0-1 | Changeup | 11,259 | 5,897 / 62,940 / 11,043 | ball 0.4742 -> 0.4847 (+1.05) | 0.0049 / 0.0055 | 0.0049 / 0.0055 |
| 0-2 | Curveball | 24,081 | 9,605 / 62,882 / 21,754 | foul 0.1370 -> 0.1265 (-1.05) | 0.0032 / 0.0043 | 0.0022 / 0.0033 |
| 0-2 | Slider | 7,825 | 3,870 / 27,185 / 7,232 | ball 0.4411 -> 0.4527 (+1.16) | 0.0058 / 0.0072 | 0.0058 / 0.0072 |
| 0-2 | Changeup | 5,555 | 3,383 / 22,765 / 5,132 | foul 0.1453 -> 0.1378 (-0.75) | 0.0069 / 0.0081 | 0.0048 / 0.0061 |
| 1-0 | Curveball | 17,939 | 8,841 / 112,529 / 17,752 | inplay 0.0899 -> 0.0792 (-1.07) | 0.0038 / 0.0043 | 0.0022 / 0.0027 |
| 1-0 | Slider | 6,279 | 3,613 / 49,330 / 6,208 | ball 0.4526 -> 0.4681 (+1.55) | 0.0063 / 0.0068 | 0.0063 / 0.0068 |
| 1-0 | Changeup | 5,920 | 3,928 / 51,788 / 5,837 | ball 0.4547 -> 0.4644 (+0.97) | 0.0066 / 0.0072 | 0.0066 / 0.0072 |
| 1-1 | Curveball | 31,474 | 12,039 / 117,059 / 30,779 | ball 0.4528 -> 0.4645 (+1.17) | 0.0029 / 0.0034 | 0.0029 / 0.0034 |
| 1-1 | Slider | 10,212 | 4,865 / 50,558 / 10,000 | ball 0.4296 -> 0.4465 (+1.69) | 0.0050 / 0.0057 | 0.0050 / 0.0057 |
| 1-1 | Changeup | 8,241 | 4,839 / 48,075 / 8,093 | ball 0.4454 -> 0.4648 (+1.94) | 0.0055 / 0.0061 | 0.0055 / 0.0061 |
| 1-2 | Curveball | 37,067 | 12,278 / 95,768 / 34,946 | inplay 0.1659 -> 0.1578 (-0.81) | 0.0026 / 0.0035 | 0.0020 / 0.0027 |
| 1-2 | Slider | 11,655 | 5,115 / 41,262 / 11,112 | ball 0.4119 -> 0.4240 (+1.21) | 0.0047 / 0.0057 | 0.0047 / 0.0057 |
| 1-2 | Changeup | 8,569 | 4,710 / 36,292 / 8,134 | foul 0.1517 -> 0.1364 (-1.53) | 0.0056 / 0.0064 | 0.0039 / 0.0050 |
| 2-0 | Curveball | 5,832 | 3,953 / 25,056 / 5,455 | ball 0.4619 -> 0.4748 (+1.29) | 0.0064 / 0.0076 | 0.0064 / 0.0076 |
| 2-0 | Slider | 2,063 | 1,500 / 9,769 / 1,929 | ball 0.4338 -> 0.4502 (+1.64) | 0.0112 / 0.0126 | 0.0112 / 0.0126 |
| 2-0 | Changeup | 2,322 | 1,756 / 11,469 / 2,167 | ball 0.4225 -> 0.4335 (+1.10) | 0.0104 / 0.0119 | 0.0104 / 0.0119 |
| 2-1 | Curveball | 11,834 | 6,822 / 48,595 / 11,269 | ball 0.4409 -> 0.4518 (+1.09) | 0.0047 / 0.0054 | 0.0047 / 0.0054 |
| 2-1 | Slider | 3,864 | 2,593 / 19,842 / 3,715 | foul 0.1232 -> 0.1323 (+0.91) | 0.0081 / 0.0092 | 0.0053 / 0.0063 |
| 2-1 | Changeup | 3,480 | 2,543 / 18,831 / 3,332 | ball 0.4063 -> 0.4263 (+2.00) | 0.0085 / 0.0094 | 0.0085 / 0.0094 |
| 2-2 | Curveball | 27,058 | 10,965 / 80,301 / 25,470 | ball 0.4087 -> 0.4218 (+1.31) | 0.0031 / 0.0039 | 0.0031 / 0.0039 |
| 2-2 | Slider | 8,655 | 4,370 / 33,593 / 8,231 | ball 0.3903 -> 0.4026 (+1.23) | 0.0054 / 0.0064 | 0.0054 / 0.0064 |
| 2-2 | Changeup | 6,464 | 4,004 / 29,694 / 6,157 | ball 0.4051 -> 0.4226 (+1.75) | 0.0062 / 0.0072 | 0.0062 / 0.0072 |
| 3-0 | Curveball | 1,190 | 867 / 3,215 / 947 | called 0.4412 -> 0.4663 (+2.51) | 0.0143 / 0.0184 | 0.0145 / 0.0186 |
| 3-0 | Slider | 541 | 383 / 1,474 / 416 | called 0.4582 -> 0.4460 (-1.22) | 0.0214 / 0.0272 | 0.0212 / 0.0273 |
| 3-0 | Changeup | 784 | 534 / 1,971 / 598 | inplay 0.0371 -> 0.0160 (-2.11) | 0.0179 / 0.0234 | 0.0068 / 0.0102 |
| 3-1 | Curveball | 3,182 | 2,301 / 11,540 / 2,844 | inplay 0.1264 -> 0.1165 (-0.99) | 0.0086 / 0.0104 | 0.0059 / 0.0077 |
| 3-1 | Slider | 1,225 | 896 / 4,503 / 1,082 | foul 0.1242 -> 0.1070 (-1.72) | 0.0138 / 0.0167 | 0.0095 / 0.0119 |
| 3-1 | Changeup | 1,331 | 1,016 / 5,113 / 1,176 | called 0.1713 -> 0.1594 (-1.19) | 0.0133 / 0.0158 | 0.0103 / 0.0125 |
| 3-2 | Curveball | 9,432 | 5,481 / 36,304 / 8,768 | foul 0.1503 -> 0.1216 (-2.87) | 0.0050 / 0.0061 | 0.0037 / 0.0049 |
| 3-2 | Slider | 3,330 | 2,089 / 14,792 / 3,085 | ball 0.3564 -> 0.3977 (+4.13) | 0.0083 / 0.0098 | 0.0083 / 0.0098 |
| 3-2 | Changeup | 2,442 | 1,780 / 12,181 / 2,316 | foul 0.2002 -> 0.1618 (-3.84) | 0.0098 / 0.0112 | 0.0082 / 0.0099 |

The fastball cells (33,839 pitches at 3-0 up to 372,684 at 0-0, SE 0.0002 to 0.0028) are in `cells.md`.

## 4. Checks 19.1-19.3, before and after (`v14/job10c2/test_before.txt`, `test_after.txt`, lines 26-29)
| Check | Before | After |
|---|---|---|
| 19.1 3-2, bases loaded, 2 outs, tie, 7th | Curveball strike 100% | Curveball strike 100% |
| 19.2 3-2, bases loaded, 1 out, down 1, 6th | Curveball strike 100% | Curveball strike 100% |
| 19.3 3-2, 1st and 2nd, 2 outs, up 1, bottom 7th | Curveball strike 100% | Curveball strike 99%, Changeup strike 1% |
| 19.4 (report only) 3-2, bases empty | FB 17%, CB 40%, CB chase down 12%, CH 31% | FB 24%, CB 38%, CB chase down 9%, CH 29% |

The best call is the same in all four.

## 5. Read-through (`v14/READTHROUGH_job10c2.md` rows; changes in `v14/job10c2/changed.md`)
The 42 states are job 10e's, with at-bat logs made by `367c4b72` on the old bundle. The engine at HEAD reproduced
job 10d's rows 42 of 42 on the old bundle before the rebuild.

| Row | Situation | Old call | New call | What else changed |
|---|---|---|---|---|
| 40 | Setup 9, first-pitch curveball taken | Changeup strike, no spot | **Fastball chase up (pro data)** | Same finishes pool; FB chase up 8.6% → 11.4%, CH strike 41.8% → 39.2%, so the same seed now lands on the chase-up. Reason line gained "Down 1, 6th: the score and inning change the best pitch here." |
| 9 | 3-2 late | Curveball strike | same | Close list CB 45.4% / CH 54.6% → CB 42.6% / CH 57.4% |
| 13 | Bases loaded, full count | Changeup strike | same | Close list CH 100% → CB 4.4% / CH 95.6%. Reason line "Changeup: best pitch here (landing today, 2 of 4 for strikes). …" → "Curveball or Changeup: too close to call, mixing so he can't sit on one. …" (the "Tie game, 7th" sentence stays) |

| 1, 3, 8, 20, 33, 36, 39, 41 | | same | same | Close list and reason line |
| 2, 4, 11, 14, 15, 18, 19, 21, 22, 23, 24, 26, 30, 32, 38, 42 | | same | same | Close list only |

Note for Drew (proposed): row 13 now says "too close to call" with the curveball at only 4.4% of the draw. That is
the engine's existing wording for any close list of two or more calls; the refit did not add it.

## 6. Calls at 3-0 and 3-1 (`v14/job10c2/threeball.md`)
- **Read-through rows 4, 5, 6, 7, 19, 20, 31, 32:** no call changed.
- **Fixed test cases at 3-0 or 3-1** (every such line in `v14/job10c2/test_before.txt` against `test_after.txt`):

| Test | State | Call before | Call after |
|---|---|---|---|
| 20.1 (line 45) | 3-0, bottom 7th, tie, runner on 3rd, 0 out | Curveball strike | **Changeup strike** |
| 20.2 (line 46) | 3-0, bottom 7th, up 1, 2nd and 3rd, 0 out | Curveball strike | **Changeup strike** |
| 6 (line 18) | 3-1, runner on 2nd, tie, 7th | Changeup strike | same (close list FB 25→29%, SL 31→28%) |
| 6 (line 19) | 3-1, runner on 2nd, up 8, 2nd | Changeup strike | same (close list FB 31→39%, CH 69→61%) |
| 19.8 (line 32) | 3-1, FB 10 of 12 | Fastball strike | same |
| 19.9 (line 33) | 3-1, SL 8 of 9 | Slider strike | same |
| 19.12 (line 40) | 3-1, runner on 2nd, tie, 7th | Curveball strike | same; reason line gained "Tie game, 7th: the score and inning change the best pitch here." |
| 19.12 (line 41) | 3-1, runner on 2nd, up 8, 2nd | Curveball strike | same; reason line lost "Up 8, 2nd: …" |
| 32 (line 61) | 3-1 finishing | Curve strike, spot null | same |

  19.10 (lines 34-37): the walk still beats the best call in the same 2 states, by less: 0.181 → 0.171 and
  0.079 → 0.059 points (largest walk-minus-best 1.810e-3 → 1.709e-3). Test 20.4 shows the walk option in 106 of
  16,902 random situations (was 105), one of them now at 3-1 ("Already 3-1 1"); calls are identical with the option
  off in both.
- **Paired run:** 2,000 generated situations per count (seed 20261207), old bundle against new, same engine.
  - **3-0:** 176 change pitch. CH→FB 31, SL→CB 21, CH→CB 20, CH→FC 18, CH→SI 16, SL→FB 10, SL→SI 10, CH→CH 9 (two
    pitches of the same kind), SL→FC 9, CH→SL 8, then smaller groups. 258 more keep the call but change the close
    list or group.
  - **3-1:** 51 change pitch. CB→SI 11, CB→FB 7, CB→FC 6, SL→SI 4, then 3 or fewer each. 80 more keep the call.
- **Hard rules:** no chase, strike intent, no engine spot. They held on 8,000 of 8,000 calls, both bundles.
- **All 12 counts** (`v14/job10c2/allcounts.js`, output `allcounts.txt`): the same paired run at every count,
  2,000 each, seed 20261207, old bundle from the backup (`bf8e56d9…`) against the new, same engine. Its 3-0 and 3-1
  situations are the same as `threeball.js`'s (first 2,000 of each in the same stream) and give the same 176 and 51.
  Shares are of all calls at the count, old → new, in %.

| Count | Pitch changed | Intent changed | Spot changed | Any part changed | FB group (FB/SI/FC) | Curveball | Slider | Changeup |
|---|---|---|---|---|---|---|---|---|
| 0-0 | 100 (5.0%) | 19 | 19 | 111 (5.5%) | 50.2 → 54.0 | 13.9 → 14.2 | 20.6 → 18.2 | 15.3 → 13.6 |
| 0-1 | 69 (3.5%) | 39 | 67 | 96 (4.8%) | 50.2 → 51.5 | 12.8 → 13.9 | 21.4 → 19.4 | 15.6 → 15.2 |
| 0-2 | 49 (2.5%) | 62 | 62 | 87 (4.3%) | 35.5 → 36.0 | 19.6 → 20.9 | 27.3 → 25.9 | 17.7 → 17.2 |
| 1-0 | 60 (3.0%) | 7 | 7 | 64 (3.2%) | 60.0 → 62.5 | 10.3 → 10.1 | 15.5 → 14.1 | 14.3 → 13.3 |
| 1-1 | 68 (3.4%) | 24 | 47 | 81 (4.0%) | 52.6 → 55.2 | 14.7 → 14.7 | 18.0 → 16.6 | 14.7 → 13.6 |
| 1-2 | 58 (2.9%) | 49 | 52 | 84 (4.2%) | 33.5 → 33.9 | 21.8 → 23.4 | 26.6 → 25.1 | 18.1 → 17.7 |
| 2-0 | 79 (4.0%) | 0 | 0 | 79 (4.0%) | 60.8 → 63.9 | 10.0 → 9.3 | 14.3 → 13.0 | 14.8 → 13.8 |
| 2-1 | 79 (4.0%) | 4 | 4 | 82 (4.1%) | 54.5 → 57.5 | 11.7 → 11.5 | 15.8 → 14.7 | 18.0 → 16.4 |
| 2-2 | 69 (3.5%) | 69 | 79 | 106 (5.3%) | 39.3 → 41.7 | 19.4 → 19.9 | 24.3 → 22.9 | 17.1 → 15.4 |
| 3-0 | 176 (8.8%) | 0 | 0 | 176 (8.8%) | 42.8 → 47.3 | 19.3 → 21.4 | 20.6 → 18.6 | 17.3 → 12.7 |
| 3-1 | 51 (2.5%) | 0 | 0 | 51 (2.5%) | 46.5 → 48.4 | 19.9 → 18.5 | 13.8 → 13.4 | 19.9 → 19.7 |
| 3-2 | 114 (5.7%) | 106 | 106 | 202 (10.1%) | 34.5 → 38.5 | 20.0 → 19.7 | 23.1 → 19.3 | 22.5 → 22.4 |

  The fastball group gains at most counts (about flat at 0-2, +0.5, and 1-2, +0.4); sliders lose at every count;
  curveballs gain at 3-0 (19.3 → 21.4) and lose a little at 3-1 and 3-2. (51 of 2,000 is 2.55%; the script prints
  2.5.)
  Beside Drew's 3-0 rule ("may mix a curve or changeup ... no fastball default"): after the refit off-speed is still
  52.7% of 3-0 calls (100 − 47.3), and curveballs rise; changeups fall from 17.3% to 12.7% of the 2,000 generated
  3-0 situations, while the two fixed 3-0 test states 20.1 and 20.2 moved to the changeup. The files show both facts;
  they do not show why those two states go against the overall share.

## 7. Existing tests changed
- **Test 41, case (iii)** (`app/engine_v14_test.js:1878-1879`): the search for a back-door slider pick now runs
  seeds 1-6 instead of 1-5.
  - Cause: case (iii) builds its own made-up state, modelled on read-through row 42 (not row 42 itself). In that
    state the slider strike's draw share fell from 70.4% to 61.6%, so seed 1 (draw value 0.627) no longer lands on
    it (figures from the builder's comment at `app/engine_v14_test.js:1878`; no committed output prints them).
    Row 42 itself kept its call; its slider share went from 65.1% to 58.2% (`readthrough.json`).
  - The case checks a label and searches for a pick only so it has a label to check. Every label check passes
    unchanged.
  - The edited test file also passes all 45 tests on the old bundle. This was checked in scratch by the builder
    and by two reviewers; no output file is kept.
- **Test 8's fixtures** (`v14/bundle/fixtures_job3.py`): they now use the refit table for both the chances and the
  summaries, as the refit requires.
- No other test changed. Tests 19 and 20 were not edited.

## 8. Bundle
- **Before:** first stage `1c1d1a16…`; engine bundle `bf8e56d9…`.
- **After:** first stage `606eb104…` (parallel and serial equal); engine bundle `eb1b64ac…`.
- **What differs** (`v14/job10c2/bundle_diff.txt`): 218 leaves = base 216 (Curveball, Slider and Change-Up, 6 of 6
  at every count; Fastball and other 0) + `code_commit` + `hash`. Nothing else differs. Its summary lines:
```
== bundle_v14.json: backup 1c1d1a162bf250cf... against new 606eb104a107c265...
differing leaves: 218
  base           216
  code_commit    1
  hash           1
  (every other key 0)
  code_commit: 5eb59993490f738f50edae0fbcd8f6d4679629f9 -> 8d1cb1749ef29e566e4be6f0314546f80102f202
  hash: 1c1d1a162bf250cfc17c986aeadeeff5988e8845d28d5c20e5923556a2302393 -> 606eb104a107c26537685bd2e2786e0803fe15e84e72eb773450ed8f2916d778
  off-speed base cells that differ: 36 of 36; numbers: 216 of 216
  differences outside the 36 off-speed cells, code_commit and hash: 0

== bundle_v14_job9.json: backup bf8e56d92e1004a5... against new eb1b64ac1701b500...
differing leaves: 218
  base           216
  code_commit    1
  hash           1
  (every other key 0)
  code_commit: 067a9c5517d1de759d863d1934c794f0488bf839 -> 2409e46760a2c28a8a1b1c86c3c26503275b9db2
  hash: bf8e56d92e1004a571f347a5802867fef240bae8a633b37489955d977f5aa715 -> eb1b64ac1701b500cf26f6cd5e7d1f1a85e2a0cdac4370243edd5fceebab90ec
  off-speed base cells that differ: 36 of 36; numbers: 216 of 216
  differences outside the 36 off-speed cells, code_commit and hash: 0

verdict: only the off-speed base cells, code_commit and hash differ
```
(Lines 5-7, 10, 15, 42-47, 49, 52, 58, 87-92 of `bundle_diff.txt`; "(every other key 0)" stands for the 0 lines of
`chase` … `wp` in each block and the per-cell grid, shortened here.)
- **Code:** A1 holds: k, pieces, grades, group ratios and strike_rate stay built on the pooled table.
  `BASE_HASH` in `v14/bundle/setups.py` was updated.

## 9. Decided by the loop
1. Real-gap SE uses `mean_se` (job 10a), not job 1's bootstrap.
2. A zero cell's pitches also leave N and the gap rows.
3. A one-season cell with no fit counts as a zero cell.
4. The predictions go in their own committed file, `PREDICTIONS.md`.
5. Cell-table SEs: `mean_se` old, `se_within` new.
6. Old counts include unknown pitchers; the within fits leave them out (as job 10c1).
7. Paired run: 2,000 per count, seed 20261207, no coach choices.
8. The read-through uses job 10e's 42 states and job 10d's eight fields.
9. Test 8 fixtures use the refit table for chances and summaries.
10. Contract: three factual lines, no revision change.
11. Bundle code was held locally until the end; the app copy was restored at once after each first-stage build.
12. "19.x" lines are read after the test file's leading spaces.
13. "Tests 1 to 45" = the 45 tests at START (`7fac5902`), listed in `PASS_RULES.md` rule 4.
14. The 28 made at-bat logs were built with `367c4b72` on the old bundle. With the new bundle, 4 of 28 logs would
    differ (rows 5, 9, 17, 20); information only.
15. `readthrough.js --check` was used as step 3 says.
16. Test 41's seed range (section 7).
17. `refit_table` gives a reason for each bad cell.
18. The read-through scripts also apply test 1's hard-rule check at 3-0 and 3-1 on both bundles.
19. Paired-run groups are by app kind.

## 10. What did not go as the prompt said
- **Rebase and rebuild:** a job 10d report-only commit landed on the branch first, so the push was refused. The
  builder pulled with rebase (the loop's instruction) and rebuilt both stages from the rebased commits, so the
  bundle's `code_commit` names a commit on the branch. All results were re-run and are identical; only
  `code_commit` and the hash changed. Commit `8d1cb174`'s message names the superseded bundle `57eec526`;
  `bef1cd4f` replaces it.
- **This report:** written by the manager, as above.
- **Not done:**
  - job 7 and job 8 were not re-run (`v14/job7/run.py:98-102` would now refuse the bundle);
  - `sources.py` was not run;
  - `SOURCES.md` line 3 still names `da10cea0…`;
  - `test_refit` check 6 prints numpy "invalid value in sqrt" warnings from `six`'s `se_diff`, a figure the refit
    does not use.

## 11. Commits
`cf6a2780` pass rules · `8c90b8f9` scripts · `b1ad055f` predictions (before scoring) · `c26b299c` bundle code ·
`7f929d73` setups hash · `8d1cb174` outputs and the test 41 edit · `2409e467` setups hash after the rebuild ·
`bef1cd4f` rebuilt bundle and re-run outputs.

## 12. After review 1 and 2 (Dec 8)
Two reviewers found the code, data, bundle and forecast check correct and asked for six report fixes. All six were
checked against the committed files and made here; none was disputed. No change to the engine, bundle, tests or
`v14/loop/`. New: `v14/job10c2/allcounts.js` (read-only; reads the old bundle from the backup folder, writes
nothing, prints to stdout) and its output `v14/job10c2/allcounts.txt`.

1. Calls at 3-0 / 3-1 that changed: tests 20.1 and 20.2 (Curveball strike → Changeup strike) added to sections 1
   and 6, with every other fixed 3-0 / 3-1 test line and 19.10's walk margins.
2. All-counts paired run: one-line answer first in section 1, table in section 6.
3. "Move off changeups and sliders" is now said for 3-0 only; at 3-1, 29 of 51 move off curveballs.
4. Test 41: the figures are case (iii)'s own state, not row 42; 0.421 / 0.623 dropped; row 42's own 65.1% → 58.2%.
5. Rows 13 and 40: the reason-line changes are listed in section 5, with the "too close to call" note for Drew.
6. Pitch count and SE per cell, old and new, now in section 3; `bundle_diff.txt` summary in section 8.

Re-run in this worktree (`PITCHIQ_DATA=C:\dev\pitchiq-data-final`), last lines:
```
$ python tests_guard_2026.py
  ok   check_season 2026 raises
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
$ node app/engine_v14_test.js            (exit 0; 45 "ok" lines, 0 "FAIL")
ok   44 the engine reads none of the cut fields (starting weight, location terms, pro spot table) (4000 situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on 943 chase calls)
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (26 say finishes, 88 say starts))
ALL TESTS PASSED
     20.1 bottom 7th, away, tie, runner on 3rd, 0 out, 3-0: call Changeup strike; better_by 0.171 points; ...
     20.2 bottom 7th, away, up 1, runners on 2nd and 3rd, 0 out, 3-0: call Changeup strike; better_by 0.059 points; ...
$ git diff --stat origin/feat/v14-partner -- app v14/bundle
(no output)
$ node v14/job10c2/allcounts.js > v14/job10c2/allcounts.txt     (25 s)
old bundle bf8e56d92e10 (backup), new bundle eb1b64ac1701; generator seed 20261207; 2000 per count
situations drawn 28648, game over skipped 3851
3-0 | 2000 | 176 (8.8%) | 0 (0.0%) | 0 (0.0%) | 176 (8.8%) | 42.8->47.3 | 19.3->21.4 | 20.6->18.6 | 17.3->12.7 | 0.0->0.0
3-1 | 2000 | 51 (2.5%) | 0 (0.0%) | 0 (0.0%) | 51 (2.5%) | 46.5->48.4 | 19.9->18.5 | 13.8->13.4 | 19.9->19.7 | 0.0->0.0
3-2 | 2000 | 114 (5.7%) | 106 (5.3%) | 106 (5.3%) | 202 (10.1%) | 34.5->38.5 | 20.0->19.7 | 23.1->19.3 | 22.5->22.4 | 0.0->0.0
```
(the other nine counts are in `allcounts.txt` and the table in section 6.)

## 13. After review 3 and 4 (Dec 8)
Eight report fixes, none disputed: section 1's lowest count (0-2, not 3-1) and the 3-0 / 3-1 line; section 8 now
pastes both blocks of `bundle_diff.txt` as written; the row 13 note moved below the table; section 6's fastball
sentence and the 3-0 rule note; section 7's scratch check. No change to code, bundle or tests.
Re-run in this worktree (`PITCHIQ_DATA=C:\dev\pitchiq-data-final`, branch at `c483aab3`), last lines:
```
$ python tests_guard_2026.py
  ok   check_season 2026 raises
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
$ python -m v14.job10c2.test_refit          (exit 0; numpy sqrt warnings from se_diff above these lines)
ok   7 app/engine_v14_bundle.json base equals Ar in every cell (kinds 1-5, 12 counts); hash eb1b64ac
ok   8 bundle_v14_job9.json: against the step 0 backup, every top-level field but base, code_commit, hash is equal (differ: none); Fastball and other base cells equal (differ: none)
ok   8 bundle_v14.json: against the step 0 backup, every top-level field but base, code_commit, hash is equal (differ: none); Fastball and other base cells equal (differ: none)
ok   9 serial equals parallel: bundle_v14.json 606eb104 / bundle_v14_serial.json 606eb104; forecast.json and forecast_serial.json hold the same numbers
0 failures
$ python -m v14.bundle.test_bundle          (exit 0)
  ok   doors: front and back, opposite side, five counts
SEASON ASSERTION (bundle test hs_pa ids): seasons = [2022, 2023]; rows by season = {2022: 253801, 2023: 256653}; guard_2026.check_rows: 510454 rows, none 2026+: OK
  ok   no player id in the bundle (checked 75,913 HS and Single-A ids against every key, string and integer)
0 failures
$ node app/engine_v14_test.js               (exit 0; 45 "ok" lines, 0 "FAIL")
ok   44 the engine reads none of the cut fields (starting weight, location terms, pro spot table) (4000 situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on 943 chase calls)
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (26 say finishes, 88 say starts))
ALL TESTS PASSED
```
(`test_refit` checks 1-6 also print `ok`; check 8 has two lines, one per bundle file.)
