# Job 10c part 2: base refit, season-long method (Dec 8, 2026)

**Written by the loop manager.** The builder could not write this file (its tool refused report files), so the
manager wrote it from the builder's pasted output and checked each figure against the committed file named beside
it. Reviewers check them again. Every read-through remark is proposed; Drew grades.

## 1. Answer
- **The refit is in the bundle.** Each curveball, slider and changeup cell at every count = the fastball cell plus
  that kind's within-pitcher difference per outcome (job 10a's season-long method, job 10c1's function `six`).
  Fastball, other and missing cells are bit-identical. The new bundle is `eb1b64ac…`
  (`v14/job10c2/bundle_diff.txt`). The old one was `bf8e56d9…` and is backed up in
  `$PITCHIQ_DATA/fits/v14/bundle_backup_pre_refit_job10c2/`.
- **The forecast check passes in both splits** (A2, A3 as ruled). No cell came out at zero, so no pitch was left out.
- **Rows 9 and 13: the call did not change.** Row 9 stays Curveball strike; row 13 stays Changeup strike.
- **The read-through call changed on 1 of 42 rows: row 40**, Changeup strike to Fastball chase up. 27 rows changed
  in some field, almost all close-list draw chances. No label, group or walk option changed.
- **At 3-0 and 3-1, more calls change than "few".** None of the 8 read-through rows at those counts changed call.
  But in the paired run, **176 of 2,000 calls at 3-0 (8.8%)** and **51 of 2,000 at 3-1 (2.6%)** changed pitch. They
  mostly move off changeups and sliders. Intent and spot never changed, and the hard rules held on all 8,000 calls.
- **Tests:** guard `0 failures`; `test_refit` 9 of 9 ok; `test_bundle` `0 failures`; engine tests 45 ok,
  `ALL TESTS PASSED`. Tests 19 and 20 pass and were not edited. Test 41 needed a one-number change (section 6).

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
| 40 | Setup 9, first-pitch curveball taken | Changeup strike, no spot | **Fastball chase up (pro data)** | Same finishes pool; FB chase up 8.6% → 11.4%, CH strike 41.8% → 39.2%, so the same seed now lands on the chase-up |
| 9 | 3-2 late | Curveball strike | same | Close list CB 45.4% / CH 54.6% → CB 42.6% / CH 57.4% |
| 13 | Bases loaded, full count | Changeup strike | same | Close list CH 100% → CB 4.4% / CH 95.6% |
| 1, 3, 8, 20, 33, 36, 39, 41 | | same | same | Close list and reason line |
| 2, 4, 11, 14, 15, 18, 19, 21, 22, 23, 24, 26, 30, 32, 38, 42 | | same | same | Close list only |

## 6. Calls at 3-0 and 3-1 (`v14/job10c2/threeball.md`)
- **Read-through rows 4, 5, 6, 7, 19, 20, 31, 32:** no call changed.
- **Paired run:** 2,000 generated situations per count (seed 20261207), old bundle against new, same engine.
  - **3-0:** 176 change pitch. CH→FB 31, SL→CB 21, CH→CB 20, CH→FC 18, CH→SI 16, SL→FB 10, SL→SI 10, CH→CH 9 (two
    pitches of the same kind), SL→FC 9, CH→SL 8, then smaller groups. 258 more keep the call but change the close
    list or group.
  - **3-1:** 51 change pitch. CB→SI 11, CB→FB 7, CB→FC 6, SL→SI 4, then 3 or fewer each. 80 more keep the call.
- **Hard rules:** no chase, strike intent, no engine spot. They held on 8,000 of 8,000 calls, both bundles.

## 7. Existing tests changed
- **Test 41, case (iii)** (`app/engine_v14_test.js:1878-1879`): the search for a back-door slider pick now runs
  seeds 1-6 instead of 1-5.
  - Cause: in row 42's state the changeup strike's weight in the finishes pool rose from 0.421 to 0.623, so the
    slider's draw share fell from 70.4% to 61.6%. Seed 1 (draw value 0.627) no longer lands on it.
  - The case checks a label and searches for a pick only so it has a label to check. Every label check passes
    unchanged.
  - The edited test file also passes all 45 tests on the old bundle.
- **Test 8's fixtures** (`v14/bundle/fixtures_job3.py`): they now use the refit table for both the chances and the
  summaries, as the refit requires.
- No other test changed. Tests 19 and 20 were not edited.

## 8. Bundle
- **Before:** first stage `1c1d1a16…`; engine bundle `bf8e56d9…`.
- **After:** first stage `606eb104…` (parallel and serial equal); engine bundle `eb1b64ac…`.
- **What differs** (`v14/job10c2/bundle_diff.txt`): 218 leaves = base 216 (Curveball, Slider and Change-Up, 6 of 6
  at every count; Fastball and other 0) + `code_commit` + `hash`. Nothing else differs.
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
