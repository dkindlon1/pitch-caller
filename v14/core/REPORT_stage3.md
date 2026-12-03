# V1.4 job 6 (core 3): uncertainty-aware decisions, the recalibrated model

Label `v14core3`. Branch `feat/v14-partner`. The method for 2025 was committed and pushed (b84503e) before 2025 was opened. 2025 was then opened once; it is "seen once before", because job 5 opened it too.

## The plain answer

**Did the cautious solve fix the overshoot?** No, the cautious solve didn't; Drew's humility ruling did, and only partly.

- **Two-strike counts at HS:** V1.4 now throws more fastballs than in job 5, but still far fewer than real pitchers.
  - 3-2: 0.09 → 0.26 (real 0.81).
  - 2-2: 0.16 → 0.30 (real 0.64).
- **Where the change comes from:** HS humility going back to 0.010. The cautious term itself (k) hardly moves anything.
  - From k = 0.5 to k = 2, a fastball share changes by 0 to 7 points.
  - At 2-2 the change is 1 point.
  - The 2024 replay moves by under 0.02 runs/100 across k = 0 to 2.
- **Why k does so little:** a call's SE is about 0.005 to 0.02 runs, mostly from command. That is about the size of the humility scale, and near-ties stay near-ties.
- **The cost at HS:** the flatter mix also lowered fastball share in the hitter's counts.
  - 1-0: 0.73 → 0.52.
  - 3-0: 0.74 → 0.55.
  - The mean gap from real at HS went from 26 to 31 points.
- **MLB and college:** within 8–10 points of real on average.
  - MLB 3-1: 0.77 vs real 0.78.
  - The two-strike counts are still 12–20 points too low.

**Did the model stop grading itself?** Mostly yes. The check now compares the model with real pitches thrown at real locations, in a season it was not fit on:

- **Before:** the job 5 form graded the engine at its own target split. On 2025, that form still shows HS balls at only 0.67.
- **Now:** in the real-location form, the le2024 model is within the bars on 2025 at every level except MLB.
- **G3 on 2025, job 5's pass rule unchanged:**
  - D1 and D2 pass.
  - HS and D3 miss by a hair, on balls only (0.897 and 0.895 against 0.90).
  - MLB fails: swing 0.55, whiff 0.63, ball 0.47.
- **Job 5 on the same rule:** HS 0.83–0.94, D3 ball 0.60, MLB 0.49–0.61.
- **With the model's own uncertainty bars** (fit SE + model error), every level is ≥ 0.90.
  - MLB's cells are so large that 2 SE of the real rate is under a point. A model error of about 3 points there fails the strict rule.

**V1.4 vs V1.3 vs real pitchers (G7 on 2025, k = 1).** Runs saved per 100 pitches vs what the real pitchers did. The pass rule needs the lower bound above 0, vs actual and vs V1.3.

| level | V1.4 vs actual | V1.4 vs V1.3 | V1.3 vs actual | overlap (floor 0.85) | ESS (floor 0.10) |
|---|---|---|---|---|---|
| HS | −0.05 [−0.18, +0.08] | −0.01 [−0.08, +0.08] | −0.05 [−0.11, +0.02] | 1.00 | 0.37 |
| MLB | −0.02 [−0.08, +0.06] | **+0.06 [+0.03, +0.08]** | −0.07 [−0.13, −0.01] | 0.68 (below) | 0.33 |

**G7 fails at both levels.**
- **Against real pitchers:** V1.4 is about even with them at both levels; neither interval excludes zero.
- **Against V1.3:** V1.4 is reliably better at MLB and even at HS.
- **Change from job 5:** HS −0.11 → −0.05; MLB +0.07 → −0.02 vs actual, though +0.14 → +0.06 vs V1.3.
- **MLB overlap** is still below its floor, as in job 5. Floors were not lowered.

## What was done

### 1. The model, recalibrated (fit ≤ 2023, check on 2024, refit ≤ 2024 for the engine)

**The model was fixed first** (`hitter_data/v14_*`):
- a game random intercept beside pitcher and batter (HS model C3, college B3);
- rates marginalized over the random effects (Gauss–Hermite), not read at the average pitcher;
- the two-strike landed slopes fit monotone (bounds in the fit). The clip in effects.py is deleted.
- The fits read nothing after their last season (`V14_MAX_SEASON`). The ≤ 2023 fit took 671 s; the ≤ 2024 fit took 1002 s, on 20 workers.

**Then a check on 2024, with the ≤ 2023 model** (`v14/calib.py`):
- Each level is compared at the real location mix (Statcast ≤ 2023, deconvolved onto V1.4's targets; HS borrows Single-A's).
- **The miscalibration it found:** the model still over-predicted balls by 4–5 points and under-predicted swings and called strikes, at HS and college.
- **Maps:** each level got one smooth monotone map (a + b·logit) per node, applied only where the rule fixed in calib.py said so.
  - The maps that qualified are swing and called strike, at every level.
  - Example, HS: swing (0.07, 0.93), called (0.15, 0.93).
  - Every slope is between 0.88 and 1.08; there are no per-cell maps.
  - Reason: the ball / called-strike boundary is the one thing the borrowed location mix gets wrong everywhere.
- **Uncertainty per cell** = fit SE² + tau² (model error, per level × node, from the 2024 residuals).

**2024 coverage** (share of pitches in cells within the bars, worst outcome):

| level | before | after (old bars) | after (model bars) |
|---|---|---|---|
| HS | 0.16 | 0.89 | **0.94** |
| MLB | 0.57 | 0.39 | **0.90** |
| D1 | 0.16 | 0.93 | **0.93** |
| D2 | 0.16 | 0.93 | **0.98** |
| D3 | 0.16 | 0.96 | **0.97** |

**Two things were changed after the first 2024 look, both before 2025:**
- **The materiality rule for a map** now measures the move on the outcome scale. On the conditional node it had let through fragile HBP maps (slope 2.2, moving HBP by 0.2 points).
- **A kind term was tried and dropped.** It was one logit shift per kind, fit on the fit seasons.
  - It improved 2024 coverage.
  - But it is not a same-pitcher quantity: a pitcher throws his good pitch more, so it absorbs selection.
  - With it, MLB's call said off-speed beats the fastball at every count, against Part A's same-pitcher "what works". MLB's 3-1 fastball share fell from 0.77 to 0.53 (real 0.78).
  - It stays only as a diagnostic (`V14_KTERM=1`).

### 2. Uncertainty-aware decisions

- **Variance propagation:** the delta method, not draws.
  - Each call's expected runs are differentiated with respect to the 240 outcome cells (12 counts × 4 kinds × 5 nodes), at the solved policy.
  - Next-state values carry their own gradients, and the 2-strike foul loop is in closed form.
  - SE² = Σ g² · (fit SE² + tau²) + (cost change at command − 1)².
- **The command part dominates:** 0.005–0.02 runs, against 0.002–0.009 for the model part.
- **Pitcher:** value = mean + 1 × SE. The hitter's response and the state's value use the mean.
  - Each state solves twice: the mean game, whose response gives the SE, then the cautious game.

**Sensitivity** (2024 replay on the ≤ 2023 engine, and the usage table):

| | k = 0 | k = 0.5 | **k = 1** | k = 2 |
|---|---|---|---|---|
| HS runs saved vs actual (2024) | +0.09 | +0.09 | **+0.09** [−0.03, +0.19] | +0.08 |
| MLB runs saved vs actual (2024) | +0.09 | +0.09 | **+0.10** [+0.02, +0.17] | +0.10 |
| HS 3-2 FB share | 0.22 | 0.24 | **0.26** | 0.28 |
| exact-spot picks, 98 rows | 69 | 66 | **59** | 44 |

**The evidence limiter, run as a check:**
- With it off, P7 has 66 of 180 steps over 15 points. The worst is 68 points.
- They come from every landing count swept: 3-0, 2-0, 3-1, 1-2, 0-0. Both HS and college.
- **So the limiter stays.** With it on, P7 passes: the worst step is 14.5 points, judged on pitch shares as asked.

**Two-strike landed slopes:** monotone (≥ 0) in the fit, and the bounds bind at several cells. The post-fit clip in effects.py is deleted.

### 3. HS humility, near-ties, the exact-spot rule

- **HS / travel humility** is 0.010, recorded in `settings_fit.json` with Drew's ruling as the reason.
- **Near-ties and the exact-spot margin** are folded into the cautious objective. The separate exact-spot pass (`dlo_fn` and its second solve) is deleted, and no tie rule was added.
  - The old rule's test was "the spot must still beat the broad area at one grade worse command". That is the same comparison as cost + command SE inside the objective.
  - The difference: the old rule removed the spot outright, while the objective prices the margin smoothly.
- **Before → after:**
  - Exact-spot picks: 34 → 59 of 98 rows.
  - Exact share of the mix: 0.24 → 0.45.
  - In the property sweep, 19–27% of picks are exact spots.
  - Typical college 1-1 now mixes slider down-away 16%, FB zone 14%, CH down-away 12%. That is a true near-tie, which the old rule broke toward the zone.
- **98 rows: 77 pass** (job 5: 73; V1.3: 96).
  - New passes: H3, J1, S1f, S9f, P5.
  - New fail: P1 (sinker in-on-the-hands 20% vs floor 25%).
  - A3 no longer carries a not-acceptable share.
  - The changed-row table is in `rows.json` / `rows_core2b.json`.
- **Regrade packet** (`REGRADE_v14.md`): new section "your rulings win: regrade" with F6, F7, H3, H4, I2 (one-tap cap) and A3, A4, C6 (2-2 soft). Each entry gives what the row expected, what V1.4 calls, and why.

### 4. Checks

**Properties** (`props_v14core3.json`):

| check | result |
|---|---|
| P1 landing order | pass |
| P2 single tap | pass (worst 9.5 points) |
| P3 cliffs | **fail**: worst 24 points vs Claude's 20 (job 5: 35). Confidence +0.02 at 1-2, and score +1 at HS 3-1 |
| P4 hard rules | pass |
| P5 well-formed | pass |
| P6 ranked list | pass |
| P7 evidence step | pass |

**Other checks:**
- **Hard checks:** all six pass. Job 5 failed hard_foul.
- **Solver:** 30,000 count games, 0 non-converged, worst residual 6e-11.

**Scoreboard** (`python v14/gates.py --engine v14 --label v14core3`):

| gate | result |
|---|---|
| G1 rules | FAIL (77/98 against the 96 floor) |
| P properties | FAIL (P3) |
| G3 calibration | FAIL (MLB; HS and D3 by a hair) |
| G6 engineering | PASS |
| G7 replay | FAIL |
| G2, G4, G5 | pending, as before |

**Usage table vs Part A** (`usage_table_stage3.md`, all 12 counts × 5 levels):
- **MLB and college:** within 8–10 points on average. Flags only at 3-2 (college) and 3-0 / 3-2 (MLB).
- **HS:** flagged at every count, and too low on fastballs everywhere. This conflicts with Part A's HS "what works" (fastball best at 0-0 through 2-1).
  - The outcome model at HS still values off-speed above what same-pitcher evidence shows.
  - This is the biggest open item.

**Speed** (Python, one thread, worst first call):

| | 4 pitches | 6 pitches | 8 pitches |
|---|---|---|---|
| k = 1 (job 6) | 420 ms | 640 ms | 960 ms |
| k = 0 (no variance) | 270 ms | 445 ms | 685 ms |
| job 5 | 315 ms | 565 ms | 805 ms |

- The variance propagation costs 150–280 ms: the second solve per state plus the gradients.
- No GPU was used: the batch math is small per call, and engine code stays CPU.
- Pools ran at 22 workers with BLAS = 1, under the 48 GB guard.

## Post-solve inventory

**Places in v14/core that change a call after the solve: zero.**
- `call_v14` returns the solver's mix `r["pi"]` unchanged.
- After the solve, the code only reports: the pick and alternative, the "why" terms, the list of zeroed calls, and Group 2's odds on the pick. The Group 2 figure comes from a reference re-solve that is reported only.
- `adapter.py`, `grid_dist` and `full_mix` translate the mix onto V1.3's grid. They do not change it.
- **Deleted this job:**
  - the exact-spot second pass;
  - the clip on two-strike slopes in effects.py;
  - the job 5 settings pick from the replay.

**Every remaining limit or clamp, all inside the solve (weights or objective terms) or inside the model:**

| limit | where | why |
|---|---|---|
| No chase at 3-0, 3-1 | weight 0 | Drew's hard rule |
| Zone targets in the hitter's counts | weight 0 on exact / chase | Drew's hard rule |
| Shake-off | weight 0 | Drew / V1.3 |
| Confidence band (trust under the cutoff) | weight ramp | Drew / V1.3 |
| Not landing today: 50% → 80% sure | weight ramp, not slowed by the evidence step | Drew (hard and fast) |
| Evidence step ≤ 15 points | scales today's soft evidence; P7 checks it | Drew, Dec 2. Kept because P7 fails without it (66/180) |
| Group 2 caps 1.5× each / 2× together | scales the effect items | Drew (borrowed effects) |
| One tap ≤ 15 points, no call to 60% | scales the read's item | Drew, Dec 2 |
| 2-2 chase cost (L9) | objective term | Drew, Dec 2 (2-2 soft, not banned) |
| Pitch-cap item (near his limit) | objective term, ramps over 20 pitches | V1.3 rule, kept |
| Landed strikes at every count where called-strike effects are proven | model input | Drew (job 5) |
| Caution k = 1 | objective (mean + k·SE) | Drew, Dec 2 |
| HS humility 0.010 | solve setting | Drew's job 5 ruling |
| Two-strike landed slopes ≥ 0 | fit bounds (model) | Drew, job 6 |
| Calibration maps (swing, called strike) | model's last layer | job 6 rule, 2024 check |
| Probability clips 1e-9 / 1e-12 | numerical only | log / logit safety |

## Open items for Drew

1. **HS fastball share is too low at every count.** The model still prefers off-speed against Part A's same-pitcher evidence. A same-pitcher kind effect in the outcome model would address it directly; the pooled kind term tried here did not.
2. **MLB G3 under the strict rule.** Large cells make the bars under a point wide. Should the bar include the model's own error, as job 6 now estimates it? That would be a rule change, so it is not made here.
3. **P3 cliffs:** 24 points vs the 20-point line (Claude's proposal). The cases are confidence +0.02 near the cutoff at 1-2, and the score at HS 3-1.
4. **The regrade rows** in section 0 of the packet.
5. **A missing output.** The 2025 G7 file doesn't carry HS's job-5-form split, because the confirm code didn't save it. 2025 was not re-run to add it. The 2024 development replay has it.
