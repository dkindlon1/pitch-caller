# V1.4 job 6 (core 3): the 2025 method, committed before 2025 is opened (Dec 2)

2025 was opened once before, in job 5 (G3, G7 for label v14core2b), so its results here are labelled **"seen once
before"**. Nothing in job 6 was fit or tuned on 2025. This file and the code it names are committed **before** the runs
below. Those runs happen once, and their results are reported as they come out.

## The engine that is checked (label `v14core3`)

- **Fit set `le2024`:** every V1.4 table refit on seasons ≤ 2024. The fit reads no later season (`V14_MAX_SEASON=2024`,
  `hitter_data/v14_core3_fit.py`). The model changes:
  - a game random intercept beside the pitcher and batter ones (HS model C3, college B3);
  - rates marginalized over the random effects (Gauss–Hermite);
  - the two-strike landed slopes fit monotone (bounds in the fit);
  - per-cell SEs (game-clustered).
- **Calibration layer** (`v14/core/results/calibration_v14.json`):
  - estimated on 2024 with the `le2023` fit set (`v14/calib.py fit --label cal23`);
  - maps per level × node: swing and called strike, at every level;
  - tau² (model error) per level × node.
  - The rule for using a map is in `v14/calib.py`. It was tightened once, after the first 2024 look, to measure the move
    on the outcome scale. The kind term tried after that look was dropped (not same-pitcher; see REPORT_stage3).
- **Decisions:**
  - Pitcher value = expected runs + k × SE, **k = 1**. The hitter and the state value use the mean.
  - SE: the delta method at the solved policy, from the cell variances (fit SE² + tau²) plus the command part
    (|cost change at command − 1|).
  - HS / travel humility 0.010 (Drew's ruling); sharpness 10 at every level.
  - The evidence limiter is kept: P7 with it off fails 66 of 180 steps.

## G3 on 2025 (`python v14/calib.py confirm --label e24 --out v14core3`, fit set le2024 with calibration)

- **Form:** count × kind cells (count only at college). The engine's outcome sits at the real location mix
  (Statcast ≤ 2024; HS borrows Single-A's). The hitter is held at real usage, as in the 2024 check. Job 5's form (V1.4's
  own target split) is reported alongside for HS and MLB.
- **Pass rule, unchanged from job 5:** a level passes when, for every outcome (swing, whiff, ball, called strike, in
  play), ≥ 90% of its pitches are in cells whose prediction is within max(3 points, 2 × the real rate's game-bootstrap
  SE).
- **Reported alongside, not used to pass:** coverage with the model's own bars (fit SE + tau² added).

## G7 on 2025 (`python v14/replay.py cache --label e24 --k1` then `confirm --label e24 --out v14core3`)

- **Engine:** fit set le2024 with calibration, at **k = 1 only**.
- **Unchanged from job 5:**
  - data, actions (HS: kind; MLB: kind × landing region);
  - the behaviour model (fit ≤ 2024, 1% floor) and the run values;
  - the doubly robust estimator and the game bootstrap;
  - the floors: overlap 0.85, ESS 0.10, not lowered.
- **One stated deviation** (decided on the 2024 development replay, before 2025): HS's direct model Q is the engine's
  outcome at the kind's real location mix, not at V1.4's own split. Reason: HS actions are kinds and the rewards come
  from real locations. The DR estimate is unbiased for either Q; the job 5 form is reported alongside (`q_v14split`).
- **Pass rule (unchanged):** lower 95% bound of runs saved > 0 vs actual AND vs V1.3, per level (HS, MLB). Overlap and
  ESS are reported against their floors.

## The 2024 development numbers these are compared with

`v14/results/g3cal_2024_cal23.json` (G3 before / after) and `v14/results/g7dev_2024_dev23.json` (G7 at k = 0 / 0.5 /
1 / 2), both on the le2023 engine.
