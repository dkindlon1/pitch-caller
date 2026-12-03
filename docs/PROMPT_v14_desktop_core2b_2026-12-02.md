# Prompt: V1.4 desktop job 5, outcomes by pitch and count, strike fix everywhere, set the two settings from real at-bats

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first; you should be at the commit that adds this
file or newer. Set `PITCHIQ_DATA=C:\dev\pitchiq-data-final`.

**Read first:**
1. `v14/core/REPORT_stage2.md`;
2. in `docs/PROPOSAL_v14_full_2026-12-02.md`, **"Drew's rulings on stage 2"** and every earlier ruling;
3. `docs/REVIEW_v14_plan_2026-12-02.md` (the statistician section on the replay);
4. `docs/REPORT_v14_desktop_data_2026-12-02.md`;
5. `docs/TABLE_v14_effects_by_level.md`.

## Standing constraints
- **Nothing touches production:** no Supabase prod, no main, no tags.
- **Git:**
  - commit as Claude: `git -c user.name=Claude -c user.email=noreply@anthropic.com`, with this session's attribution
    lines;
  - no force-push; no images in git;
  - data stays out of git; manifests go in `fits_manifests/v14/`.
- **2026 guard on;** never `--drew-go`, never Step 6.
- **Run everything and capture output.** Fixed seeds.
- **Use the whole machine (CPU, RAM and GPU):**
  - **CPU:** about cores − 2 workers, the ~48 GB guard, BLAS = 1 per worker.
  - **GPU:** the replay scores millions of real pitches. If batching that on the GPU clearly helps, install the CUDA
    build of PyTorch into the project's Python environment (check `nvidia-smi` for the CUDA version first) and use it
    for the replay's batch math only. Never in engine code. Report what you used and the speed-up.
- **Build beside V1.3:** only `v14/` and `hitter_data/v14_*`. Don't edit V1.3 engine files.
- **Never tune to Drew's graded rows.**
- Short report, in plain words.

## Part A: Drew's question. What actually works, by pitch and count (do this first; it's quick)
Real pitchers throw ~92% fastballs at HS 3-0, but usage is what they *do*, not what *works*.
1. **The table.** For every count × pitch kind, at **HS, MLB, AAA and Single-A** (college has no pitch types), on
   seasons ≤ 2025, show:
   - usage %;
   - ball %, called strike %, swinging strike (whiff) %, foul %;
   - in play: out %, hit %, extra-base hit %;
   - hit by pitch %, where recorded;
   - **runs per pitch** (the count-transition run value for that level), and a simple "**good result %**": a strike of
     any kind or an out in play, vs a ball, HBP or hit.
2. **Two columns for each:** **raw**, and **same-pitcher** (pitcher-controlled, with landed-so-far today). Bootstrap SEs
   (game-clustered).
3. **Highlight** the hitter's counts (2-0, 3-0, 3-1, 2-1) and the two-strike counts (0-2, 1-2, 2-2, 3-2).
4. **The plain answer to Drew, count by count:** is the fastball the best pitch there by runs and good-result %, or just
   the habit? Where off-speed looks better, say whether that's real or the "hitter was sitting fastball" selection
   (off-speed is rare there). Give its usage and the same-pitcher gap.
5. Save `fits/v14/outcomes_by_count_kind_v14.json` / `.md`.

## Part B: the strike fix at every count (Drew's ruling 1)
- Extend stage 2's landing-based strike chance from 2-0 / 3-0 / 3-1 to **every count:** a strike counts only when the
  pitcher lands it (his normal rate with that pitch, his learned profile, today's record).
- Whiffs, fouls and in-play outcomes stay as the model has them.
- **Remove only the "rare pitch" boost:** the count-specific called-strike credit a pitch gets because hitters expect
  something else in that count, where real usage of that pitch is low.
- **Keep proven called-strike effects intact,** above all Group 1 front / back door (measured with pitcher control).
- Report any place where the fix and a Group 1 effect conflict.
- Show the before / after fastball share at 3-2 and the other two-strike counts, at every level.

## Part C: set the two unmeasured settings from real at-bats (Drew's ruling 2)
The settings: **humility** (how decisive the engine's mix is) and **hitter sharpness** (how strongly the hitter reacts
to what he expects).
1. **G3, calibration.** On held-out 2025, compare V1.4's predicted swing / whiff / ball / called strike / in-play rates
   with the real ones, per level × count × kind (no location at HS; MLB / MiLB full).
   - Calibration curves and the mean absolute error.
   - This part doesn't depend on the two settings. Report it as G3.
2. **G7, the real-data replay** (off-policy evaluation).
   - **The policy model:** what real pitchers chose, given the situation. A behaviour model fit on ≤ 2024 by level.
   - **The estimate:** for each real 2025 pitch, the expected runs if the pitcher had followed V1.4's mix, using a
     **doubly robust** estimator (the V1.4 outcome model as the direct part, plus an importance-weighted correction where
     V1.4's mix overlaps what pitchers actually threw).
   - **Report:**
     - runs per 100 pitches vs what pitchers actually threw, and vs V1.3's mix;
     - CIs from a game-clustered bootstrap;
     - effective sample size and overlap diagnostics (share of V1.4's mass on choices pitchers made at least x% of the
       time).
   - **Levels:**
     - **MLB:** full (pitch × location).
     - **HS:** pitch type × count only.
     - **College:** say plainly what can't be done (no pitch types).
3. **Choosing the two settings.**
   - Grid over humility × sharpness.
   - **Pick on 2024 replay only,** then **confirm on 2025** at the chosen values.
   - **Never use graded rows.**
   - **Pick cautiously** (safe policy improvement):
     - only among settings whose mix keeps enough overlap with what pitchers really threw: effective sample size and
       the share of V1.4's mass on choices pitchers made at least x% of the time, both above floors you state up front;
     - rank them by the **lower 95% bound** of the doubly robust runs saved, not the point estimate.
   - **Report the direct (model-only) and importance-weighted parts separately,** so it's visible if the model is
     grading itself.
   - **2025 is looked at once,** to confirm the chosen values. It becomes the final G7 ship test. No re-tuning after
     seeing 2025.
   - Report the whole grid, the chosen values, and how flat or peaked the choice is. If the replay can't separate the
     values (flat), say so, and use the most conservative value: the one closest to real pitchers' mix spread.
4. **Wire the chosen values into V1.4** as fitted settings, labelled with their source, per level if they differ.

## Part D: re-run the checks on the result
- `python3 v14/gates.py --engine v14 --label v14core2b`: every gate vs the V1.3 baseline and stages 1–2. G3 and G7 now
  report numbers.
- **The real-usage table** for all counts and levels, with flags over 15 points. Next to it, Part A's "what works"
  column, so a gap from usage can be judged against outcomes, not just habit.
- **The 98 rows:** the pass count and the changed-row table.
- **Build the regrade packet for Drew** (`v14/core/REGRADE_v14.md`). For each row:
  - what it tests;
  - what Drew expected;
  - what V1.4 calls now;
  - why, in plain words.

  Groups:
  - rules he changed on Dec 2 (A3, A4, C6, F5, I4);
  - hitter's counts (A1, A2, A6);
  - not-landing (C7, E6, E2);
  - exact-corner rows;
  - anything else that changed.
- Python speed. **Also make the exact-spot margin cheaper:** reuse the fill instead of a second full fill at one grade
  worse command, for example by scaling the miss spread. Report the before / after.

## Finish
Commit, pull and merge, push `feat/v14-partner`. Write `v14/core/REPORT_stage2b.md` (Part A's plain answer first) and
show it to me.
