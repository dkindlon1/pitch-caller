# Prompt: V1.4 desktop job 2, the solver prototype and speed test (plus one data check)

Run in Claude Code on the desktop. Start a **fresh** session (the last one has a very long context). Paste everything
below the line.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first; you should be at a6a9b84 or newer. Set
`PITCHIQ_DATA=C:\dev\pitchiq-data-final`.

**Read first:**
1. `docs/PROPOSAL_v14_full_2026-12-02.md`, especially section 2C (the call) and "Drew's go";
2. `docs/REVIEW_v14_plan_2026-12-02.md`, software engineer item 2 (prove speed first);
3. `v14/spike/NOTES.md`: where V1.3's time goes. The PA table is 435–717 ms because outcome probabilities are recomputed
   over and over; band blending is 539 ms;
4. `docs/REVIEW_v14_logic_calls_2026-12-02.md`, the three groups at the end.

## Standing constraints
- **Nothing touches production:** no Supabase prod, no main, no tags.
- **Git:**
  - commit as Claude: `git -c user.name=Claude -c user.email=noreply@anthropic.com`, with this session's attribution
    lines;
  - no force-push; no images in git;
  - data stays out of git; archives are read-only.
- **2026 is spent:** never read it; `hitter_data/guard_2026.py` stays on. Never unlock `--drew-go` or run Step 6.
- **Run everything and capture output before calling it done.** Fixed seeds.
- **Use the whole machine** (Drew, Dec 2):
  - **CPU:** about cores − 2 worker processes for sweeps, timing grids and the 98-row comparison, with a ~48 GB memory
    guard and BLAS threads = 1 per worker.
  - **GPU:** check what's there first (`nvidia-smi`, `python -c "import torch; print(torch.cuda.is_available())"`, cupy).
    Use it only where it really speeds up batched numeric work (big sweeps, sims). **Never** make engine code depend on
    it: the iPad has no GPU. Report what you used.
- **Files:**
  - **This job only writes under `v14/spike/`**, plus its report and the one data check below.
  - The cloud session is editing `v14/props.py`, `v14/gates.py` and other `docs/` files at the same time. Don't touch
    them.
  - Pull and merge before every push.
- **Don't change V1.3** (`engine.py`, `app/engine.js`, `web/lib`, `data_tables/`). The prototype *imports* V1.3's outcome
  functions; it doesn't edit them.
- Short report, in plain words.

## Job A: the solver prototype (the main job)
**Goal:** prove V1.4's core call can be computed in ≤ 200 ms, worst case, in node (solve + first call), with the
shape below. Speed is the question; the numbers it calls are not yet the final engine.

**What to build:** `v14/spike/proto.py` (reference) and `v14/spike/proto.js` (the iPad twin), matching each other to
1e-9.

1. **Calls:** each arsenal pitch (≤ 8) × a target set.
   - **Broad targets:** middle (zone), up half, down half, glove-side half, arm-side half.
   - **Exact spots:** the four corners.
   - **Chase:** chase down / chase up.

   Map each broad target to V1.3's existing grid targets as a weighted mix, with the miss spread from
   `fits/v14/miss_spread_inferred_v14.json` (labelled inferred). Note how you did it.
2. **Outcomes, computed once per at-bat:** build flat typed arrays
   `P[count][call][sit][outcome]` (12 counts; the hitter's sit options as in V1.3's `sit_shift`; outcomes as V1.3's
   `outcome_probs` returns them).
   - Fill them by calling V1.3's existing functions once per cell:
     - Python: `engine.outcome_probs`, `engine.sit_shift`;
     - JS: `opPrep` / `opEval` / `outcomeProbs` / `sitShift`.
   - **Never recompute a cell.** Time this fill separately; it's expected to be the biggest cost.
3. **The hitter:** chooses what to sit on by a smooth (quantal) response to his belief about the pitcher's mix.
   - His belief = a prior mix (level usage by count, from `fits/v14/usage_by_count_v14.json`) updated by what he has
     seen this at-bat, summarized by counts per pitch class.
   - **His sharpness is a stated prior,** not a measured number: B6 couldn't identify it. Make it one parameter, and
     time and report the results at 3 values (low, mid, high).
4. **The pitcher:** chooses a mix over the *allowed* calls to minimize expected run value against the hitter's
   response, plus a small "humility" term (entropy, one parameter; use V1.3's temperature as the placeholder).
   - **Hard rules are limits, not after-the-fact edits:**
     - banned calls (shake-off, coach ban) get exactly 0;
     - no chase at 3-0 / 3-1;
     - the confidence cutoff;
     - "not landing" from today's strike counts.
   - **The not-landing limit and Drew's 3-0 rule must be smooth.** The off-speed lean at 3-0 scales with how sure we are
     that its strike rate today beats the fastball's: none at 50%, full at 80%+, using today's strike counts with 3-0
     pooled with the other hitter's counts. **No 2^k re-solve over band combinations.**
5. **The whole at-bat:** backward induction over the 12 counts (values flow from 3-2 / x-2 back to 0-0), solving each
   count's pitcher-vs-hitter game by a damped fixed point. Report:
   - iterations to converge;
   - the convergence tolerance;
   - any count that fails to converge.
6. **Two belief options, both timed:**
   - **(a)** the table solved once with the prior belief, with only the first call using the real belief;
   - **(b)** the table solved with belief carried by counts per class (a small state).

   Say which is fast enough and how much the calls differ.
7. **The first call:** the root mix for the actual count, with the actual belief and today's landing.

**Timing (node is the gate; Python too):**
- **Arsenals:** 4, 6 and 8 pitches. Use `v14/pace.js`'s worst-case style: half the pitches in the confidence band, every
  pitch near the not-landing line, a read on.
- **Levels:** HS, D3, D1.
- **Report:** median and worst ms for each of (outcome fill, table solve, first call, total). Cold and warm: a second
  at-bat with the same arsenal reuses whatever can be reused.
- **Also report the fallback:** how long it takes if the table is built during the walk-up and only the first call
  counts.

**Checks to run and report (not grading, just evidence):**
- Banned calls are exactly 0 in every state tried.
- No chase at 3-0 / 3-1 anywhere.
- **Smoothness:** run v14/props.py-style nudges on the prototype (one more strike landed, confidence ±0.02, one tap).
  Report the worst move vs Drew's limits: one tap ≤ 15 points, never making a call 60%+ alone.
- **The 98 graded rows:** run the prototype on them (`readthrough/scenarios.py`'s inputs) in parallel. Report how its
  top calls compare to V1.3's. **Don't tune anything to the rows;** just report.

**Done means:**
- `v14/spike/REPORT.md` with the timing table, the checks, which belief option, and a plain "this design is fast enough
  / isn't, and here's the fallback";
- the code committed and pushed.

## Job B: one data check (small; run it in parallel with Job A)
**"Steal strike one with a breaking ball" at 0-0 alone.** The pre-registered S4 test pooled 0-0, 2-0, 2-1 and 3-1, and
leaned against breaking balls for strikes.
- Run the same method at **0-0 only**: pitcher-controlled strike rate, breaking ball vs fastball, at MLB, AAA, A and HS;
  fit ≤ 2024, check 2025.
- **Label it "post-hoc, not pre-registered".**
- **Decision rule (Drew):**
  - clearly negative (the 2025 CI excludes 0 on the negative side) → the idea moves to Group 3;
  - otherwise it stays in Group 2.

Add the result to `docs/REPORT_v14_desktop_data_2026-12-02.md` as a short "Post-hoc check" section.

## Finish
Commit, pull and merge, push `feat/v14-partner`, and show me both reports.
