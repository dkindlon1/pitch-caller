# Prompt: V1.4 desktop job 4, core engine stage 2 (Drew's rulings on stage 1)

Run in Claude Code on the desktop. Use a **fresh** session, or the stage 1 session if its context is still small. Paste
everything below the line.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first; you should be at the commit that adds this line or newer. Set
`PITCHIQ_DATA=C:\dev\pitchiq-data-final` and `PYTHONUTF8=1`.

**Read first:**
1. `v14/core/REPORT_stage1.md` (your stage 1);
2. in `docs/PROPOSAL_v14_full_2026-12-02.md`, the section **"Drew's rulings on stage 1"** and every earlier Drew ruling;
3. `docs/REVIEW_v14_logic_calls_2026-12-02.md`: the three groups;
4. `docs/SPEC_v14_output_contract.md`.

## Standing constraints (same as stage 1)
- **Nothing touches production:** no Supabase prod, no main, no tags.
- **Git:**
  - commit as Claude: `git -c user.name=Claude -c user.email=noreply@anthropic.com`, with this session's attribution
    lines;
  - no force-push; no images in git;
  - data stays out of git.
- **2026 guard on;** never `--drew-go`, never Step 6.
- **Run everything and capture output.** Fixed seeds.
- **Use the whole machine:** about cores − 2 workers with the ~48 GB guard and BLAS = 1 per worker. Timing runs
  single-threaded. GPU only where it truly helps batch work, never in engine code.
- **Build beside V1.3:** only `v14/core/` and the scoreboard switches. Don't edit V1.3 files.
- **Never tune anything to Drew's graded rows.** Report changed rows with reasons.
- Short report, in plain words.

## Stage 2: apply Drew's rulings
1. **Hitter's counts are about landing a strike today** (2-0, 3-0, 3-1). **Do this in the model, not as an override
   on the solve's answer** (no special-case rule that replaces the call afterwards; that's the V1.3 patch pattern).
   1. **Fix the source.** In these counts, value a strike only as **the pitcher landing it**: P(strike) for each pitch =
      his normal strike rate with that pitch, by count group and level (pitcher-controlled, from the fits; the
      per-pitcher learned profile as the prior when one exists), updated by today's landing record, with its
      uncertainty.
      - Replace the model's take-driven called-strike credit in these counts with that landing-based strike chance.
      - Hitters taking a breaking ball because they expected a fastball must not count as the pitcher landing it. That
        is the selection effect behind stage 1's 42% HS fastballs at 3-1.
      - Damage on contact, ball-in-play outcomes and the hitter stay in the solve as usual.
   2. **Then let the normal constrained solve decide.** Target the zone in these counts. The evidence step (≤ 15
      points per pitch) governs how fast a pitch landing well today moves up. Drew's 3-0 rule becomes the general
      hitter's-count behaviour through this, not as a separate rule.
   3. **Check Drew's intent, and report it; don't force it.** In these counts:
      - is the top call the pitch most likely to land for a strike today?
      - with no evidence, is it his most consistent strike pitch (usually the fastball)?

      List every state where the solve disagrees, and why.
   4. **3-2 isn't in this group:** the normal solve (strike plus putaway). Say how it behaves.
   5. **Show:** HS / college / MLB fastball share at 2-0 / 3-0 / 3-1 on typical days (no landing edge) vs real usage,
      and on a "slider landing 8 of 9, fastball 4 of 9" day.
2. **Not landing is hard and fast.**
   - Fully blocked once P(not landing) ≥ 80%, with a smooth ramp from 50% to 80%.
   - The 15-point evidence step does **not** apply to hard rules.
   - Show rows B7, C7, E6 and E2, and a ladder of strikes landed.
3. **No landing-order dip at any count.** Clip the two-strike negative slope at zero, so a pitch landing more for strikes
   is never less likely. P1 must pass everywhere.
4. **Exact spots need a clear margin.**
   - Call an exact spot only when its value beats the best broad area containing it by more than the model's own
     uncertainty (one SE from the fit, scaled by this pitcher's command). Otherwise the broad area.
   - Also fix any double-counted miss: V1.3's grid targets already carry their own miss.
   - **Report:** how often exact spots are the pick in the 98 rows (stage 1: down-and-away in 38) and in the property
     sweep, by level.
5. **Fix stage 1's leftover property failures:**
   - the evidence step's worst move (23 points vs the 15-point limit) must come in at ≤ 15;
   - the "score +1 run late" cliff at HS 3-1 (23 vs 20) should go away once item 1 is in. Report it.
6. **Parity script encoding.** Make the V1.3 Python / JS parity check read files as UTF-8 explicitly, so G6 passes
   without `PYTHONUTF8`. This is a test-harness fix only, not engine code.
7. **Keep watching (don't fix by tuning):** the two-strike fastball gap vs real usage (stage 1: 12–28 points fewer).
   Report it again after the changes.

## Checks (run, capture, report)
- `python3 v14/gates.py --engine v14 --label v14core2`: every gate vs the V1.3 baseline and vs stage 1.
- Properties P1–P7 on V1.4 (tap 15 / 60; evidence step 15; ranked list; landing order).
- **The 98 graded rows:**
  - the pass count;
  - the full changed-row table vs V1.3 (row, V1.3 call, V1.4 call, the reason);
  - **a separate list of rows to put in front of Drew for regrade:** rows testing rules he changed on Dec 2 (A3, A4,
    C6, F5, I4, and any others), and rows that ask for an exact corner. For each: what the row expected, what V1.4
    calls now, and why.
- The real-usage table (all counts, all levels), with flags over 15 points.
- Python speed.

## Finish
Commit, pull and merge, push `feat/v14-partner`. Write `v14/core/REPORT_stage2.md`, and show it to me.
