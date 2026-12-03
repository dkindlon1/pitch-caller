# Prompt: V1.4 desktop job 7, same-pitcher pitch effects, and the real miss size for every target

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first; you should be at the commit that adds this
file or newer. Set `PITCHIQ_DATA=C:\dev\pitchiq-data-final`.

**Read first:**
1. `v14/core/REPORT_stage3.md`;
2. `v14/core/results/outcomes_by_count_kind_v14.md` (Part A's same-pitcher "what works");
3. in `docs/PROPOSAL_v14_full_2026-12-02.md`, **"Drew's rulings on job 6"** plus every earlier ruling;
4. `docs/REVIEW_v14_logic_calls_2026-12-02.md`: the three groups.

## Standing constraints
- **Foundation, not patches (job 6, section 0, still in force):**
  - every change goes into the model or into the single solve's objective / limits;
  - nothing changes a call after the solve;
  - delete what becomes redundant;
  - end with the post-solve inventory (target zero) and the list of limits, each with its reason.
- **Stay true to the original reviewers' goals:**
  - fix the foundation;
  - hard rules hard, soft rules priced;
  - honest borrowing;
  - calls a coach can trust;
  - proven on unseen data.
- **Nothing touches production:** no Supabase prod, no main, no tags.
- **Git:**
  - commit as Claude: `git -c user.name=Claude -c user.email=noreply@anthropic.com`, with this session's attribution
    lines;
  - no force-push; no images in git;
  - data stays out of git; manifests go in `fits_manifests/v14/`.
- **2026 guard on;** never `--drew-go`, never Step 6.
- **2025:**
  - **don't open it in this job;**
  - development decisions use 2024 (fit ≤ 2023, check on 2024, refit ≤ 2024 for the engine).
- **Quality over speed (Drew):** keep the cautious decision (k = 1) at full cost. G5 is now ≤ 700 ms in node. Python
  speed is reported only.
- **Use the whole machine:**
  - **CPU:** about cores − 2 workers, the ~48 GB guard, BLAS = 1 per worker.
  - **GPU:** only where batch math clearly benefits. Never in engine code.
- **Build beside V1.3** (`v14/`, `hitter_data/v14_*`). **Never tune to Drew's graded rows.**
- Short report, in plain words.

## 1. Same-pitcher pitch-type effects (Drew's ruling 1)
**The problem:** the outcome model's pitch-kind effects are pooled across pitchers. A pitcher throws his good pitch
more, so off-speed looks better than it is. Part A's same-pitcher comparison says the HS fastball is best from 0-0
through 2-1, but V1.4's HS fastball share is too low at every count.

1. **Re-specify the kind effects as within-pitcher contrasts:** each kind vs **the same pitcher's fastball**, by count
   group and level.
   - Use either a pitcher × kind random slope (a pitcher's own pitch quality) with the fixed kind effect identified
     within pitcher, or a within-pitcher (fixed-effects) estimator for the kind contrasts.
   - Say which, and why.
   - **Do this at HS, MLB and MiLB** (college has no pitch types; it borrows, labelled).
2. **The engine uses** the within-pitcher kind contrast plus **this pitcher's own pitch quality**: his entered grades /
   command, and his learned profile when one exists.
   - So his pitches are ranked against each other: Drew's ranked list.
   - Today's landing record still updates it.
3. **Check on 2024:**
   - Do the model's same-pitcher kind contrasts match Part A's same-pitcher "what works" by count and level (sign and
     size within error)?
   - Calibration coverage as in job 6.
4. **Don't reintroduce the pooled kind term.** Job 6 showed it absorbs selection.

## 2. The real miss size for every target (Drew's ruling 2)
**The problem:** exact spots went from 34 to 59 of 98 rows in job 6, against Drew's "aim at an area, exact spots only
when clearly worth it".

1. **Every target, broad area or exact spot, gets the same honest miss model:**
   - aim point plus the inferred miss spread from `fits/v14/miss_spread_inferred_v14.json` (by level and command;
     labelled inferred);
   - HS / college use Single-A's spread widened by the level's measured ball-rate gap. Say how.
   - The outcome of a target is the average over where the pitch actually lands.
   - **No double counting:** V1.3's grid outcomes already include V1.3's own miss, so build target outcomes from landing
     locations, not from V1.3's per-target numbers.
2. **The cautious objective (k = 1) then decides whether a corner is worth it.** No extra rule.
3. **Report:**
   - how often exact spots are the pick (98 rows; property sweep by level) vs job 6's 59 / 98 and stage 2's 34 / 98;
   - the share of the mix on exact spots.

## 3. Checks (2024 only; 2025 not opened)
- The G7 replay on 2024 (the ≤ 2023 engine) vs actual and vs V1.3: direct and correction parts, ESS, overlap. Floors
  unchanged.
- G3 calibration on 2024.
- **The standard is success, not usage (Drew, Dec 2, 23:15).**
  - **The main table:** by count and level, V1.4's mix next to Part A's same-pitcher "what works" (runs per pitch and
    good-result %).
  - **The key question:** does V1.4 favour the pitch that gets the best outcome? For example, at HS: the fastball from
    0-0 through 2-1 where same-pitcher evidence says it's best, and off-speed at two strikes where it saves runs.
  - **Real usage goes in a context column only:** never a target, never a flag counted as an error. Where V1.4 differs a
    lot from typical pitchers, explain why in one line (for example "off-speed saves 2.8 runs/100 at HS 3-2 for the
    same pitcher").
  - Also report where V1.4 leans on a pitch whose edge comes from being unexpected, and how the adaptive hitter limits
    that.
- `python3 v14/gates.py --engine v14 --label v14core4` (G3 / G7 from the 2024 files; label them "2024 development").
- Properties P1–P7.
- The 98 rows with the changed-row table.
- The regrade packet updated.
- Python speed. G5 waits for the JS twin.

## Finish
Commit, pull and merge, push `feat/v14-partner`. Write `v14/core/REPORT_stage4.md`. Plain answer first:
- does V1.4 now pick the pitch with the best outcome by count, at HS and at every level (judged against same-pitcher
  "what works", not usage)?
- are exact spots rare?
- how does V1.4 compare with V1.3 and real pitchers on 2024?

Include the post-solve inventory, and show me the report.
