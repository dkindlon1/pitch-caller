# Prompt: V1.4 desktop job 3, core engine stage 1 (Python core beside V1.3)

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first; you should be at the commit that adds this
file or newer. Set `PITCHIQ_DATA=C:\dev\pitchiq-data-final`.

**Read first:**
1. `docs/PROPOSAL_v14_full_2026-12-02.md`: all of it, especially "Drew's go", section 2 and every Drew ruling;
2. `docs/REVIEW_v14_logic_calls_2026-12-02.md`: the data verdicts and **the three groups** (Group 1 proven; Group 2
   logical-unproven, ≤ 1.5× each and ≤ 2× combined on a call's odds; Group 3 out);
3. `docs/SPEC_v14_output_contract.md`: the output shape and the deletion list;
4. `v14/spike/REPORT.md` and `v14/spike/proto.py` / `proto.js`: the fast design this builds on;
5. `docs/TABLE_v14_effects_by_level.md` and `docs/REPORT_v14_desktop_data_2026-12-02.md`.

## Standing constraints
- **Nothing touches production:** no Supabase prod, no main, no tags.
- **Git:**
  - commit as Claude: `git -c user.name=Claude -c user.email=noreply@anthropic.com`, with this session's attribution
    lines;
  - no force-push; no images in git;
  - data stays out of git; archives are read-only.
- **2026 is spent:** the guard stays on. Never unlock `--drew-go` or run Step 6.
- **Run everything and capture output before calling it done.** Fixed seeds.
- **Use the whole machine:** about cores − 2 workers for sweeps and row runs, the ~48 GB memory guard, BLAS = 1 per
  worker. Timing runs single-threaded. GPU only where it truly helps batch work, never in engine code.
- **Build beside V1.3:**
  - new files only: `v14/core/` (Python package) and `v14/core_js/` (later stage);
  - **don't edit V1.3** (`engine.py`, `app/`, `web/lib`, `data_tables/`);
  - V1.3's outcome functions may be imported where V1.4 has nothing better yet. Say which.
- **Never tune anything to Drew's graded rows.** They are a test only. Report changed rows with the reason; Drew decides.
- Short report, in plain words.

## Stage 1: what to build (Python reference only; the JS twin is stage 3)
`v14/core/` with `call_v14(arsenal, situation, opts)` returning exactly the contract in `SPEC_v14_output_contract.md`.

1. **Start from the spike design:**
   - outcomes filled once per at-bat into flat arrays;
   - belief option (b);
   - backward induction over the counts;
   - hard rules as limits;
   - smooth limits.
2. **A stronger solver.** Replace the damped fixed point with a method that converges for sharp hitters (for example
   extragradient / optimistic mirror descent, or an exact solve of each small count game). Every count game converges
   to ≤ 1e-6 in every state tried, sharpness low / mid / high. Report iterations and time.
3. **The world model, new data in.** Wire in what the desktop fits produced (proposed files under `fits/v14/`):
   - the HS outcome model (`hs_outcome_v14.json`) with landed-so-far (`landed_so_far_engine`);
   - the college count models (`college_outcome_v14.json`);
   - wild pitch / passed ball by height × catcher where measured (`wp_by_height_v14.json`; HS borrows the MLB shape,
     shrunk, as the effects table says);
   - the cross-level borrowing (`cross_level_v14.json`).

   Keep V1.3's zone / shape / tunnel terms where V1.4 has no refit. List which pieces are new and which are borrowed
   from V1.3.
4. **Group 1 effects** at their measured sizes, at the levels where measured: doubling up (this replaces V1.3's
   repetition penalty), second fastball in a row, late on the fastball → stay hard, went back after a whiff, away from
   the side he hit hard, front / back door, tunnel to his fastball, count path (MLB / HS only), 2-2 attack, 0-2 HBP,
   runner on 3rd K / popup (through run values), landed so far today.

   At levels whose data can't measure an effect, apply the Group 2 limits there.
5. **Group 2 nudges,** each ≤ 1.5× on a call's odds, all of them together ≤ 2× on any one call, each labelled "logic,
   unproven". The full list is in the review doc. Start with: crossover, crowding → fastball in, out front on off-speed
   → stay soft, swing path, the plus pitch vs the opposite side, the setups (up then down, hard in / soft away, climb the
   ladder, work the edge then expand, no sinker after a changeup), and mashed.

   Hitter chase zones and the "first base open" toggle wait for a later release.
6. **Group 3 is not in:**
   - the repetition penalty;
   - fouled straight back;
   - the runner-on-3rd ground-ball credit;
   - pitching backward as a rule;
   - steal strike one;
   - count path at college;
   - velocity today.
7. **Drew's limits, built in:**
   - one tap ≤ 15 points, never making a call 60%+ alone;
   - one more pitch of evidence ≤ 15 points;
   - the 3-0 off-speed lean scaled by "how sure it's landing better than the fastball today" (today's strike counts,
     3-0 pooled with the other hitter's counts), ramping smoothly within the 15-point step limit.
8. **Broad targets fixed:**
   - don't count the miss twice (V1.3's grid targets already include their miss);
   - offer both chase spots for every pitch;
   - exact spots are called only when they clearly beat the broad area (report how often).
9. **Hitter sharpness:** a stated prior, one number per level. Pick it by matching real usage by count
   (`usage_by_count_v14.json`); don't tune it to graded rows. Report the value and the range tried.
10. **The why line (v1):** built from the terms that made the pick beat the alt, and says "mixing" when it's a mix.
    Every term labelled data / logic / rule with its group.

## Checks (run, capture, report)
- `python3 v14/gates.py --label v14core1`, with the scoreboard pointed at `call_v14`:
  - add a `--engine v14` switch to `v14/props.py` and `v14/gates.py` so the same checks run on either engine;
  - V1.3 stays the default.

  Report every gate vs `v14/baseline.json`. G2 / G3 / G4 stay pending.
- **Properties P1–P7 on V1.4:** hard rules, single tap (15 / 60), cliffs, landing order, well-formed, the ranked list
  (P6), the evidence step (P7).
- **The 98 graded rows:** pass count and a changed-row list (row, V1.3 call, V1.4 call, the main reason). The reasons
  matter more than the count.
- **Real-usage check:** V1.4's 3-0 / 2-0 / 3-1 fastball share per level vs `usage_by_count_v14.json`, on typical days
  (no landing edge). Flag anything more than 15 points off.
- **Speed (Python):** report it. The node gate is stage 3.

## Finish
- Commit, pull and merge, push `feat/v14-partner`.
- `v14/core/REPORT_stage1.md`: what's built, new vs borrowed pieces, the scoreboard table vs V1.3, the property results,
  the changed-row list, the usage check, the sharpness value, and anything that needs Drew.
- Show me the report.
