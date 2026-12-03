# V1.4 job 5 (core 2b): report

Branch `feat/v14-partner`, label `v14core2b`, engine version `1.4.0-core2b`. Nothing touched production, main or tags. The 2026 guard stayed on. No `--drew-go` and no Step 6.

## Part A first: what actually works, by pitch and count

Drew's question was which pitches really get results in which counts. We measured outcomes for every pitch kind in every count at HS, MLB, AAA and Single-A. Each kind is compared with the **same pitcher's** fastball, so a good pitcher's curve isn't credited for him being good. Error bars are game-clustered bootstrap SEs.

Runs are runs per 100 pitches against the pitcher. Negative means the kind gives up fewer runs than his fastball.

**Two strikes (0-2, 1-2, 2-2, 3-2): off-speed works, at every level.**
- HS 3-2: curve −2.5 ± 0.5, slider −2.8 ± 0.8, change −2.0 ± 0.9 vs the fastball.
- HS 1-2: curve −1.3 ± 0.2, slider −1.7 ± 0.3.
- MLB 3-2: slider −1.8 ± 0.2. AAA 3-2: slider −2.5 ± 0.3. Single-A 2-2: slider −1.4 ± 0.3.

The slider is the most consistent winner. The catch is that off-speed gets a slightly lower good-result share at two strikes (more balls). It saves runs through fewer hits and less hard contact, not through more strikes.

**Hitter's counts at pro levels (2-0, 2-1, 3-0, 3-1): the fastball is as good or better.**
- Off-speed is never clearly better at MLB, AAA or Single-A.
- It is often clearly worse. Single-A 3-1: curve +2.0 ± 1.0, change +3.3 ± 1.0. MLB 3-1: all three off-speed kinds +1.1 to +1.5.

**HS hitter's counts are different.**

| HS count | what the data shows |
|---|---|
| 2-0 | Fastball best (curve +2.1 ± 0.4) |
| 2-1 | Fastball best |
| 3-0 | **Curve better** than the fastball (−2.1 ± 0.9, +7 points of good results), slider −1.4 ± 1.1 |
| 3-1 | **About even** (curve −0.6 ± 0.7), with more good results for off-speed (+5 points) |

The HS 3-0 and 3-1 advantage comes from called strikes. HS hitters sit fastball there and take the curve. It is real in the data, but it rests on very few pitches: curves are 4% of HS 3-0 pitches.

**First pitch and even counts:** small differences. At HS the fastball wins at 0-0 (off-speed +0.5 to +0.9).

**Plain answer for Drew:**
- Throw off-speed with two strikes, the slider first.
- In hitter's counts the fastball is the right pitch, except at HS 3-0 and 3-1. There a strike-landing curve does as well or better, because hitters take it.
- Use that as a change-of-pace, not a pattern. The advantage depends on hitters not expecting it.

Full table: `v14/core/results/outcomes_by_count_kind_v14.md`, with JSON and SEs in `fits/v14/`.

Notes:
- The HS run values use state run expectancy, so whole counts sit slightly off zero (HS 3-0 is about −5 for every kind). Compare kinds within a count, not across counts.
- College has no pitch-by-pitch outcome data, so Single-A stands in for it.

## Part B: the landing-based strike fix at every count

What changed:
- Every in-zone call's strike chance is now the pitcher landing it, at every count, not only HS hitter's counts. Chase calls keep their own strike chance.
- Only the rare-pitch boost was removed: the extra called strikes a kind gets because hitters aren't looking for it. The rare-pitch boost is sizable at HS:
  - 3-0: curve −0.36, slider −0.28 logit.
  - 3-1: curve −0.14, slider −0.11.
- At MLB and college the rare-pitch boost was about zero.

Conflicts found:
1. **Front/back door.** That Group 1 item changes called strikes, and the fix would have overwritten it. It is now carried through the fix. Stage 2 had also been overwriting it in HS hitter's counts.
2. **The evidence limit (P7)** started failing: 13 steps, worst 83 points. The cause was the limiter measuring its strength at today's record. That strength flipped between steps once the fix made the slope uneven. It is now measured once per ladder, around his expected strikes. That cut P7 to 4 steps, worst 38 points, all at HS 1-2. A finer slope measure made no difference: what's left is the HS 1-2 call switching between nearly tied slider targets. **This needs Drew's call.**

Fastball share at 3-2 and the two-strike counts (stage 2 → Part B → final, with real in brackets):

| level | 0-2 | 1-2 | 2-2 | 3-2 |
|---|---|---|---|---|
| HS | .36 → .37 → .29 (.61) | .35 → .35 → .31 (.57) | .29 → .28 → .16 (.64) | .18 → .21 → .09 (.81) |
| MLB | .32 → .33 (.45) | .33 → .33 (.46) | .35 → .35 (.50) | .42 → .41 (.62) |
| D1 | .33 → .34 (.45) | .38 → .38 (.43) | .36 → .36 (.48) | .39 → .37 (.67) |
| D2 / D3 | about the same as D1 | | | .38/.37 → .36 (.67) |

Part B alone barely moved the two-strike counts: HS 3-2 went .18 → .21. The big HS changes come from Part C's setting. The data agrees that off-speed wins at two strikes, but V1.4 overshoots real usage by a lot at HS.

## Part C: humility and sharpness, picked on 2024 and confirmed once on 2025

How it was done:
- **Replay:** a doubly robust off-policy estimate on real pitches. For every real pitch, what would V1.4's call mix have given up?
- **Grid:** 5 humility values × 4 sharpness values.
- **Choice:** made on 2024 only, by the lower 95% bound, with floors on overlap (≥ 0.85) and effective sample size (≥ 10%).
- **Confirmation:** 2025 was opened once.
- **GPU:** not used. The replay math takes seconds per grid point on the CPU. The slow part is the engine calls, which stay on the CPU (engine code). No CUDA build of torch is installed.

**Deviation, decided after the first 2024 run and before 2025:** MLB's effective sample size was about 0. Sparse cells gave behaviour-model probabilities near 1e-7, with weights up to 139,000. The behaviour model now blends in 1% uniform (a propensity floor). The first run is kept in the data folder.

The second deviation came after seeing 2025, for G3 only. MLB G3's pre-registered form compared engine aims with where pitches landed, which is not a fair comparison. It is kept, marked invalid, and a by-kind form (MLB_kind) was added.

**2024 pick:**
- **HS:** all 20 settings were eligible (overlap 1.0, ESS 0.28–0.43).
  - Every setting saved a little vs actual pitchers (+0.01 to +0.07 runs/100), but every lower bound was below zero.
  - The grid was flat (best vs most conservative CI [−0.11, +0.00]). By the pre-registered rule, flat means the setting whose mix is spread most like real pitchers.
  - That setting is **humility 0.0025, sharpness ×0.1**. It sits at the edge of the grid, the most decisive humility tried.
  - It is wired into the engine through `v14/core/results/settings_fit.json`.
- **MLB:** no setting cleared the overlap floor (0.59–0.72), so the stated priors stay. College can't be replayed (no pitch-level data), so its priors stay too.

**2025 confirmation (G7, pass rule: lower bound of runs saved > 0 vs actual and vs V1.3):**

| | saved vs actual, runs/100 [95% CI] | vs V1.3 | direct part | IPW correction | ESS | overlap | pass |
|---|---|---|---|---|---|---|---|
| HS, chosen setting | −0.11 [−0.25, +0.05] | −0.03 [−0.13, +0.07] | −0.72 | +0.92 | 29% | 1.00 | no |
| HS, at the priors (for reference) | −0.07 [−0.18, +0.06] | +0.00 [−0.06, +0.08] | −0.27 | +0.42 | 40% | 1.00 | |
| V1.3 at HS | −0.08 [−0.14, −0.02] | | −0.38 | +0.55 | 69% | 1.00 | |
| MLB, priors | +0.07 [−0.01, +0.16] | **+0.14 [+0.11, +0.17]** | +0.64 | −0.75 | 32% | 0.66 (below floor) | no |

In plain words:
- **HS:** no version beats real HS pitchers by a margin we can measure. The 2024 edge did not hold up in 2025: the chosen setting is slightly behind, inside the noise.
- **The direct and correction parts are large and opposite.** The engine's own model of outcomes disagrees with what happened, and the reweighting corrects most of it. So treat the direct estimate as the model grading itself.
- **MLB:** V1.4 clearly beats V1.3 (+0.14, CI above zero). Against actual MLB pitchers it is level (+0.07, CI just touching zero). V1.4 often calls things MLB pitchers rarely throw, so overlap is below the floor and the number can't be trusted to pass.

**G3, calibration on 2025 (pass rule: at least 90% of each outcome's errors within the error bars):**
- HS: errors are 1–2 points, but whiffs and balls are only 83–85% within the bars. Fail.
- D1: pass. D2 and D3 fail on swing and ball rates (60–89% within).
- MLB_kind: errors 1.2–2.9 points, but swings, whiffs and balls are only 49–61% within. Fail.

## Part D: scoreboard, usage, rows, regrade, speed

**Scoreboard** (`python v14/gates.py --engine v14 --label v14core2b`):

| gate | result |
|---|---|
| G1 | FAIL (rows) |
| P | FAIL |
| G2 | PENDING |
| G3 | FAIL |
| G4 | PENDING |
| G5 | PENDING |
| G6 | PASS |
| G7 | FAIL |

G7 is new on the scoreboard. It reads `v14/results/g7_<label>.json`, the same way G3 does.

Properties:
- Pass: P1, P2, P4, P5, P6.
- P3 fails, as in stage 2. Worst cliff 0.35: HS 0-0, a run of score flips curve to fastball.
- P7 fails, with the 4 HS 1-2 steps described above.

**Usage** (full table, all counts and levels, with Part A's "what works" column: `v14/core/results/usage_table_stage2b.md`):
- **MLB and college:** within 15 points of real everywhere except 3-2. That count is flagged at every level, with V1.4 low by 22–32 points. Part A agrees the slider wins at 3-2, but not by that much.
- **HS:** 8 of 12 counts are flagged. The fitted humility moved hitter's counts toward real (1-0 .56 → .73, 2-1 .61 → .85, 3-0 .56 → .74). It also made two-strike counts much more off-speed-heavy than real HS pitchers (3-2 .09 vs .81). HS 3-1 is unchanged at .50 vs .90 real.

**98 rows: 73 pass** (stage 2: 70, V1.3: 96).

| row | change |
|---|---|
| B8 | fail → pass (HS 0-0; acc .68 → .83) |
| C5 | fail → pass (1-2; curve down-away now top) |
| C7 | fail → pass (3-2; CH 7.5% → 1.5%) |
| E6 | fail → pass (3-2; CB 5.7% → 0.3%) |
| S9f | pass → fail (slider floor 10.0% < 12%) |
| A6 | still fails, worse (HS 3-1; acc .42 → .21, curve 79%) |
| D3 | still fails, worse (acc .61 → .44) |
| C4, C8, A4, E8, J3, S3f/n | still pass; mix moved |

Regrade packet: `v14/core/REGRADE_v14.md`, grouped as asked.

**Speed (Python, one thread, worst first call):**

| pitches | stage 2 | job 5 |
|---|---|---|
| 4 | 288 ms | 322 ms |
| 6 | 495 ms | 564 ms |
| 8 | 707 ms | 805 ms |

- The cheaper exact-spot margin rebuilds the command − 1 outcomes from the fill's own landing bands, with no second fill. On the same code, the worst 8-pitch call went from 812 to 714 ms. Results are identical (largest difference 3e-16).
- Part B's work at every count (strike fix, rare-pitch boost, the steadier limiter) costs a bit more than that saves, so the net is about 10–15% slower than stage 2.
- The solve is not the slow part (90–140 ms). The fill is.

## Needs Drew

1. **HS setting.** The 2024 pick (humility 0.0025, the grid's edge) didn't hold in 2025, and it makes HS two-strike calls far more off-speed-heavy than real. Keep it, or go back to the prior (0.010)? At the prior, 2025 is level with V1.3 and actual. This is a judgement call. I haven't retuned after seeing 2025.
2. **HS 3-1 (row A6).** The data says the curve is about even there. Is a 79% curve call acceptable, or do you want a cap?
3. **P7 at HS 1-2.** The call switches between nearly tied slider targets even with the limiter steady. Should the property judge pitch shares instead of pitch × target, or limit the move some other way?
4. **One-tap rows vs P2.** F6, F7, H3, H4 and I2 can't pass while one tap is capped at 15 points.
5. **A3, A4, C6.** Does your 2-2 "chase reported, not judged" ruling apply to these rows?
6. **MLB.** No setting clears the overlap floor. Lower the floor for MLB, or accept the priors?
