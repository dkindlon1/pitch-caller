# Prompt: V1.4 desktop job 6, uncertainty-aware decisions (the core fix from the real-data replay)

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first; you should be at the commit that adds this
file or newer. Set `PITCHIQ_DATA=C:\dev\pitchiq-data-final`.

**Read first:**
1. `v14/core/REPORT_stage2b.md`, above all Part C: the direct and correction parts were large and opposite, and G3
   failed. The model is overconfident;
2. in `docs/PROPOSAL_v14_full_2026-12-02.md`, **"Drew's rulings on job 5"** (and the honesty note) plus every earlier
   ruling;
3. `docs/REVIEW_v14_logic_calls_2026-12-02.md`: the three groups;
4. `v14/core/REGRADE_v14.md`.

## Standing constraints
- **Nothing touches production:** no Supabase prod, no main, no tags.
- **Git:**
  - commit as Claude: `git -c user.name=Claude -c user.email=noreply@anthropic.com`, with this session's attribution
    lines;
  - no force-push; no images in git;
  - data stays out of git; manifests go in `fits_manifests/v14/`.
- **2026 guard on;** never `--drew-go`, never Step 6.
- **Use the whole machine:**
  - **CPU:** about cores − 2 workers, the ~48 GB guard, BLAS = 1 per worker.
  - **GPU:** only where batch math clearly benefits (report it). Never in engine code.
- **Build beside V1.3:** only `v14/` and `hitter_data/v14_*`. Don't edit V1.3 engine files.
- **Never tune to Drew's graded rows.**
- **2025 rules (honesty note):**
  - nothing is fit or tuned on 2025;
  - **write down and commit the full method (including k = 1) before opening 2025 again;**
  - open 2025 once, at the end, for the final G3 / G7, and label it "seen once before".
- Short report, in plain words.

## 0. Foundation, not patches (Drew, Dec 2: this overrides anything below that conflicts)
- **Every change goes into one of two places:**
  - **(a) the model:** how outcomes and their uncertainty are predicted;
  - **(b) the single solve's objective or its limits.**
- **Nothing adjusts the call after the solve.** No clamps, floors, nudges or overrides on the output.
- **Delete rules the new objective makes redundant;** don't stack them.
- **At the end, write an inventory in the report:**
  - every place in `v14/core` that changes a call outside (a) or (b) (the target is zero);
  - every remaining limit or clamp, each with Drew's ruling or the reason it's needed.
- **Stay true to the original reviewers' goals:**
  - fix the foundation, don't patch outputs;
  - hard rules hard, soft rules priced;
  - honest borrowing across levels;
  - calls a coach can trust and understand;
  - proven on data the engine never trained on.

## 1. Recalibrate the outcome model (so "how sure" matches reality)
1. **Split by season:** fit on ≤ 2023 and calibrate on **2024**, per level (HS, D1, D2, D3, MLB; MiLB as available).
2. **Fix the model first, so it's calibrated by construction:**
   - proper variance components (pitcher, batter, game);
   - overdispersion where the data shows it;
   - any missing terms the 2024 residuals point to.

   **Only if a level is still miscalibrated after that:** at most **one** smooth, monotone map per level × outcome node
   (e.g. temperature scaling on the logit). Never per-cell corrections. Report whether any map was needed and why.
3. **Model uncertainty, two pieces per cell:**
   - the fit's own SE (wide where the pitch is rare in that count);
   - a model-error term: the extra spread in the 2024 calibration residuals beyond the SE.
4. **Check on 2024:** do the recalibrated rates with their error bars cover reality at the G3 standard (≥ 90% within
   bars)? Report it per level.
5. **Then refit on ≤ 2024 with the maps,** for the engine.

## 2. Uncertainty-aware decisions (Drew's core fix)
1. **For every call, carry its value's uncertainty through the outcome fill:** the variance of expected runs from item
   1's per-cell uncertainty, propagated through the count table (a delta method or a small number of posterior draws;
   say which).
2. **Inside the solve, the pitcher's value for a call** = expected runs allowed + **k × its SE**, with **k = 1** (a
   stated rule, not tuned).
   - The hitter side uses the mean.
   - This is not an override: it's the objective the solve optimizes.
3. **Sensitivity only (report it, don't pick from it):** k = 0.5 and k = 2 on the 2024 replay and the usage table.
4. **Everything else stays:**
   - hard rules as limits;
   - landing-based strikes at every count with proven called-strike effects kept;
   - the Group 2 caps (they define those terms' size);
   - Drew's tap and evidence-step limits (≤ 15 points);
   - not landing hard and fast.
5. **Turn the evidence limiter into a check, if the foundation allows it.**
   - Run P7 with the limiter **off**, using the proper Bayesian landing estimate plus the cautious objective.
   - If every step is ≤ 15 points, **delete the limiter** and keep P7 as a must-pass check.
   - If not, keep it, and report exactly which steps need it and why.
6. **The two-strike "no dip" rule goes into the fit:** fit the landed-so-far slopes with a monotone (≥ 0) constraint,
   instead of clipping them afterwards.

## 3. Drew's other rulings
- **HS humility back to the original value (0.010).** Record it in `settings_fit.json` with the reason.
- **Near-ties in location and the exact-spot margin, folded into the cautious objective (item 2):**
  - an exact spot carries more miss uncertainty, so with value = mean + 1 SE it wins only when clearly better;
  - **delete** stage 2's separate exact-spot margin rule, and don't add a separate tie rule;
  - show before / after: how often exact spots are picked, and the 98-row and property results;
  - P7 judges pitch shares; a target flip among near-ties isn't a jump.
- **Regrade packet:** add F6, F7, H3, H4, I2 (one-tap cap) and A3, A4, C6 (2-2 now soft) under a heading "your rulings
  win: regrade", each with what the row expected, what V1.4 calls, and why.

## 4. Checks (run, capture, report)
**On 2024 only (development):**
- The G3 calibration coverage, per level, before vs after recalibration.
- The G7 replay with the cautious solve (k = 1) vs actual pitchers and vs V1.3. Report:
  - the direct and correction parts (they should now be closer: that's the sign the model stopped grading itself);
  - ESS and overlap (MLB's overlap should rise; report it vs the 0.85 floor);
  - **the floors are not lowered.**
- The usage table (all counts and levels) next to the "what works" column from Part A.
  - Expect HS 3-2 and the two-strike counts to move back toward real while still favouring off-speed, and HS 3-1 / 3-0
    to lean on the fastball unless today's evidence earns the curve.
  - Report what actually happens.

**Then commit the method, and only then open 2025, once:**
- the final G3 and G7 on 2025 (labelled "seen once before"), pass rules unchanged.

**Plus:**
- `python3 v14/gates.py --engine v14 --label v14core3`: every gate vs V1.3 and job 5.
- Properties P1–P7.
- The 98 rows with the changed-row table.
- The updated regrade packet.
- Python speed (the variance propagation must not blow the budget; report the cost).

## Finish
Commit, pull and merge, push `feat/v14-partner`. Write `v14/core/REPORT_stage3.md` (plain answer first: did the cautious
solve fix the overshoot, did the model stop grading itself, and how V1.4 now compares with V1.3 and real pitchers) and
show it to me.
