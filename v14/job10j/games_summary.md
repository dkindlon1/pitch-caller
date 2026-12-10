# V1.4 job 10j: whole games, START's engine against job 10j's, and job B's flips 5 and 6

Engines: OLD `1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3`; START `b3b1305663abb4b7f7eb7c4ba7c4853c355c94e4a97e5011b5fa037080e5655d`; NEW `539cc9cd0611eada1d18758f04e473f78d5149d95d837c63b77c2063bf6fc955`. Bundle own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266, sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3. Script commit 75407744fa2b1732d5a2b8c7376e01253049c5bf. Games played by START's engine; every engine asked for its call on every state, same seed, no coach choices. A call changes when pitch or intent differs (column "with spot" also counts the spot).

Checks: all 168 tasks present: ok; header counters hard_bad, new_vs_start5_differ, pool_bad, brake_bad, changed_same_flags, result_differs_same_flags all 0 over 570,909 states (4,567,272 calls checked for hard rules): ok; job 10e's games 0 calls changed: ok.

| Set | Games | States | Calls changed START -> new (share) | With spot | Group 2 decides, START / new | Fastball kinds of START's calls | Of new's calls |
|---|---|---|---|---|---|---|---|
| e10 P | 1800 | 182,673 | 0 (0.00%) | 0 | 41783 (22.87%) / 41783 (22.87%) | FB 42.48%, FC 6.62%, SI 5.96% | FB 42.48%, FC 6.62%, SI 5.96% |
| e10 R | 1800 | 185,239 | 0 (0.00%) | 0 | 43708 (23.60%) / 43708 (23.60%) | FB 35.96%, FC 5.87%, SI 5.17% | FB 35.96%, FC 5.87%, SI 5.17% |
| alone P | 200 | 20,114 | 1438 (7.15%) | 1438 | 3958 (19.68%) / 4748 (23.61%) | FB 28.58%, FC 38.07%, SI 0.00% | FB 28.33%, FC 38.75%, SI 0.00% |
| alone R | 200 | 20,551 | 1376 (6.70%) | 1376 | 4261 (20.73%) / 4931 (23.99%) | FB 24.55%, FC 33.74%, SI 0.00% | FB 24.74%, FC 34.20%, SI 0.00% |
| change 10-8 P | 200 | 20,303 | 608 (2.99%) | 608 | 3687 (18.16%) / 3484 (17.16%) | FB 13.40%, FC 17.65%, SI 29.22% | FB 13.54%, FC 17.65%, SI 28.71% |
| change 8-10 P | 200 | 20,251 | 633 (3.13%) | 633 | 3788 (18.71%) / 3733 (18.43%) | FB 15.03%, FC 19.45%, SI 26.02% | FB 14.59%, FC 19.77%, SI 26.02% |
| change 10-8 R | 200 | 20,703 | 553 (2.67%) | 553 | 3934 (19.00%) / 3717 (17.95%) | FB 11.44%, FC 16.34%, SI 25.14% | FB 11.60%, FC 16.33%, SI 24.59% |
| change 8-10 R | 200 | 20,497 | 676 (3.30%) | 676 | 4238 (20.68%) / 4113 (20.07%) | FB 12.76%, FC 17.27%, SI 23.05% | FB 12.23%, FC 17.55%, SI 23.05% |
| change 10-2 P | 200 | 19,928 | 560 (2.81%) | 560 | 3652 (18.33%) / 3772 (18.93%) | FB 49.48%, FC 17.98%, SI 0.00% | FB 49.50%, FC 17.98%, SI 0.00% |
| change 2-10 P | 200 | 19,940 | 816 (4.09%) | 816 | 3644 (18.27%) / 3930 (19.71%) | FB 50.62%, FC 20.12%, SI 0.00% | FB 51.72%, FC 19.15%, SI 0.00% |
| change 10-2 R | 200 | 20,389 | 525 (2.57%) | 525 | 3930 (19.28%) / 4031 (19.77%) | FB 41.18%, FC 16.59%, SI 0.00% | FB 41.19%, FC 16.58%, SI 0.00% |
| change 2-10 R | 200 | 20,321 | 821 (4.04%) | 821 | 3996 (19.66%) / 4261 (20.97%) | FB 42.25%, FC 17.54%, SI 0.00% | FB 43.15%, FC 16.79%, SI 0.00% |

Changed calls by the pitcher on the mound: alone P: {"p10":1438}; alone R: {"p10":1376}; change 10-8 P: {"p10":502,"p8":106}; change 8-10 P: {"p10":633}; change 10-8 R: {"p10":426,"p8":127}; change 8-10 R: {"p10":676}; change 10-2 P: {"p10":502,"p2":58}; change 2-10 P: {"p10":816}; change 10-2 R: {"p10":426,"p2":99}; change 2-10 R: {"p10":821}.

## Readings 5 and 6: calls each flip changes (pitch or intent), per set

| Set | OLD+5 | START+5 | OLD+6 | START+6 | NEW+6 |
|---|---|---|---|---|---|
| e10 P | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) |
| e10 R | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) |
| alone P | 1478 (7.35%) | 1438 (7.15%) | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) |
| alone R | 1403 (6.83%) | 1376 (6.70%) | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) |
| change 10-8 P | 610 (3.00%) | 608 (2.99%) | 227 (1.12%) | 218 (1.07%) | 142 (0.70%) |
| change 8-10 P | 705 (3.48%) | 633 (3.13%) | 564 (2.79%) | 480 (2.37%) | 421 (2.08%) |
| change 10-8 R | 556 (2.69%) | 553 (2.67%) | 275 (1.33%) | 260 (1.26%) | 161 (0.78%) |
| change 8-10 R | 734 (3.58%) | 676 (3.30%) | 678 (3.31%) | 598 (2.92%) | 510 (2.49%) |
| change 10-2 P | 564 (2.83%) | 560 (2.81%) | 380 (1.91%) | 366 (1.84%) | 370 (1.86%) |
| change 2-10 P | 816 (4.09%) | 816 (4.09%) | 396 (1.99%) | 398 (2.00%) | 628 (3.15%) |
| change 10-2 R | 522 (2.56%) | 525 (2.57%) | 547 (2.68%) | 506 (2.48%) | 511 (2.51%) |
| change 2-10 R | 841 (4.14%) | 821 (4.04%) | 568 (2.80%) | 555 (2.73%) | 720 (3.54%) |

Job B's rule (b) on the two-fastball games (alone and change sets), states that change with their pair of calls, OLD against START:

| Flip | World | Under OLD | Under START | Same state, same pair | Same state, other pair | Only OLD | Only START | Changed? |
|---|---|---|---|---|---|---|---|---|
| 5 | P | 4173 | 4055 | 3820 | 181 | 172 | 54 | yes |
| 5 | R | 4056 | 3951 | 3610 | 267 | 179 | 74 | yes |
| 6 | P | 1567 | 1462 | 1150 | 219 | 198 | 93 | yes |
| 6 | R | 2068 | 1919 | 1339 | 448 | 281 | 132 | yes |

Read-through rows (rule (a)): OLD+5 none; START+5 none; OLD+6 none; START+6 none; NEW+6 none.

## Examples (first per task)

- change 10-2 P (task 144) NEW_other_pitcher_fastball: game 0, at-bat 14, pitch 1, count 0-0, on the mound p2; close call Fastball|strike in group 2 because of p10's Fastball (FB) whiff; this hitter's log p10 Cutter FC foul / p10 Fastball FB whiff / p10 Changeup CH ball / p10 Cutter FC ball / p10 Cutter FC foul / p10 Cutter FC foul / p10 Cutter FC inplay; new: group missed, call Fastball|strike|null; new + flip 6: group all, call Slider|strike|null
- change 10-2 P (task 144) NEW_other_pitcher_fastball_decides: game 0, at-bat 14, pitch 1, count 0-0, on the mound p2; close call Fastball|strike in group 2 because of p10's Fastball (FB) whiff; this hitter's log p10 Cutter FC foul / p10 Fastball FB whiff / p10 Changeup CH ball / p10 Cutter FC ball / p10 Cutter FC foul / p10 Cutter FC foul / p10 Cutter FC inplay; new: group missed, call Fastball|strike|null; new + flip 6: group all, call Slider|strike|null
- change 10-2 P (task 145) NEW_other_pitcher_fastball: game 0, at-bat 14, pitch 1, count 0-0, on the mound p2; close call Fastball|strike in group 2 because of p10's Fastball (FB) whiff; this hitter's log p10 Cutter FC foul / p10 Fastball FB whiff / p10 Changeup CH ball / p10 Cutter FC ball / p10 Cutter FC foul / p10 Cutter FC foul / p10 Cutter FC inplay; new: group missed, call Fastball|strike|null; new + flip 6: group all, call Slider|strike|null
- change 10-2 P (task 145) NEW_other_pitcher_fastball_decides: game 0, at-bat 14, pitch 1, count 0-0, on the mound p2; close call Fastball|strike in group 2 because of p10's Fastball (FB) whiff; this hitter's log p10 Cutter FC foul / p10 Fastball FB whiff / p10 Changeup CH ball / p10 Cutter FC ball / p10 Cutter FC foul / p10 Cutter FC foul / p10 Cutter FC inplay; new: group missed, call Fastball|strike|null; new + flip 6: group all, call Slider|strike|null
- change 2-10 P (task 146) NEW_other_pitcher_fastball: game 0, at-bat 15, pitch 1, count 0-0, on the mound p10; close call Fastball|strike in group 2 because of p2's Fastball (FB) whiff; this hitter's log p2 Fastball FB foul / p2 Fastball FB whiff / p2 Fastball FB foul / p2 Fastball FB foul / p2 Slider SL ball / p2 Slider SL ball / p2 Fastball FB whiff; new: group missed, call Fastball|strike|null; new + flip 6: group starts, call Fastball|strike|null
- change 2-10 P (task 146) NEW_other_pitcher_fastball_decides: game 0, at-bat 15, pitch 1, count 0-0, on the mound p10; close call Fastball|strike in group 2 because of p2's Fastball (FB) whiff; this hitter's log p2 Fastball FB foul / p2 Fastball FB whiff / p2 Fastball FB foul / p2 Fastball FB foul / p2 Slider SL ball / p2 Slider SL ball / p2 Fastball FB whiff; new: group missed, call Fastball|strike|null; new + flip 6: group starts, call Fastball|strike|null
- change 2-10 P (task 147) NEW_other_pitcher_fastball: game 0, at-bat 15, pitch 1, count 0-0, on the mound p10; close call Fastball|strike in group 2 because of p2's Fastball (FB) whiff; this hitter's log p2 Fastball FB foul / p2 Fastball FB whiff / p2 Fastball FB foul / p2 Fastball FB foul / p2 Slider SL ball / p2 Slider SL ball / p2 Fastball FB whiff; new: group missed, call Fastball|strike|null; new + flip 6: group starts, call Fastball|strike|null
- change 2-10 P (task 147) NEW_other_pitcher_fastball_decides: game 0, at-bat 15, pitch 1, count 0-0, on the mound p10; close call Fastball|strike in group 2 because of p2's Fastball (FB) whiff; this hitter's log p2 Fastball FB foul / p2 Fastball FB whiff / p2 Fastball FB foul / p2 Fastball FB foul / p2 Slider SL ball / p2 Slider SL ball / p2 Fastball FB whiff; new: group missed, call Fastball|strike|null; new + flip 6: group starts, call Fastball|strike|null
- change 10-2 R (task 148) NEW_other_pitcher_fastball: game 0, at-bat 14, pitch 1, count 0-0, on the mound p2; close call Fastball|strike in group 2 because of p10's Fastball (FB) whiff; this hitter's log p10 Slider SL called / p10 Fastball FB whiff / p10 Changeup CH ball / p10 Cutter FC ball / p10 Cutter FC foul / p10 Slider SL foul / p10 Slider SL inplay; new: group missed, call Fastball|chase_away|chase_away; new + flip 6: group starts, call Changeup|strike|null
- change 10-2 R (task 148) NEW_other_pitcher_fastball_decides: game 0, at-bat 14, pitch 1, count 0-0, on the mound p2; close call Fastball|strike in group 2 because of p10's Fastball (FB) whiff; this hitter's log p10 Slider SL called / p10 Fastball FB whiff / p10 Changeup CH ball / p10 Cutter FC ball / p10 Cutter FC foul / p10 Slider SL foul / p10 Slider SL inplay; new: group missed, call Fastball|chase_away|chase_away; new + flip 6: group starts, call Changeup|strike|null
- change 10-2 R (task 149) NEW_other_pitcher_fastball: game 21, at-bat 14, pitch 1, count 0-0, on the mound p2; close call Fastball|strike in group 2 because of p10's Fastball (FB) whiff; this hitter's log p10 Fastball FB whiff / p10 Changeup CH called / p10 Cutter FC ball / p10 Slider SL ball / p10 Cutter FC whiff; new: group missed, call Fastball|strike|null; new + flip 6: group all, call Fastball|strike|null
- change 10-2 R (task 149) NEW_other_pitcher_fastball_decides: game 21, at-bat 14, pitch 1, count 0-0, on the mound p2; close call Fastball|strike in group 2 because of p10's Fastball (FB) whiff; this hitter's log p10 Fastball FB whiff / p10 Changeup CH called / p10 Cutter FC ball / p10 Slider SL ball / p10 Cutter FC whiff; new: group missed, call Fastball|strike|null; new + flip 6: group all, call Fastball|strike|null
