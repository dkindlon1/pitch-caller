# Prompt: V1.4 desktop data work, v2 (replaces PROMPT_v14_desktop_data_2026-12-02.md)

Run in Claude Code on the desktop (64 GB). Paste everything below the line. If v1 of this prompt is already running,
let it finish; v2 reuses its outputs and adds the rest.

---

**Branch:** `feat/v14-partner`, pulled fresh. Worktree: `C:/dev/pc-v14` (create it if missing). Set
`PITCHIQ_DATA=C:\dev\pitchiq-data-final`. Write every output under `$PITCHIQ_DATA/fits/v14/`.

**Read first, in this order:**
1. `docs/PROPOSAL_v14_full_2026-12-02.md`, including the "Drew's go" section;
2. `docs/REVIEW_v14_plan_2026-12-02.md`: the 10 amendments, and the data table in the data-management section;
3. `docs/REVIEW_v14_logic_calls_2026-12-02.md`, including Drew's rulings.

## Standing constraints
- **Nothing touches production:** no Supabase prod, no main, no tags.
- **Git:**
  - commit as Claude: `git -c user.name=Claude -c user.email=noreply@anthropic.com`, with this session's attribution
    lines;
  - no force-push; no images in git;
  - archives are read-only; data stays out of git.
- **2026 is spent.** Never read, load or score 2026 data; never unlock `--drew-go`; never run Step 6.
  - **New (amendment 9):** add `hitter_data/guard_2026.py`. Every fit script calls it on the rows it loads, and it raises
    if any row is from 2026.
  - Add a test that proves it raises.
- **Run everything and capture output before calling it done.** Fixed seeds.
  - Parallel workers: about cores − 2, with a ~48 GB memory guard and BLAS threads = 1.
  - Detached jobs with done markers.
- **Don't change shipped tables** (`data_tables/`, `fits/candidates/`). Every output is a new, proposed file under
  `fits/v14/`.
- **Every fit writes a manifest** (amendment 9): source files with sha256, seasons, row counts, seeds, the script's commit.
  The manifest goes in git under `fits_manifests/v14/`; the data stays out.
- Short reports, in plain words.

## B0. Data inventory and the effect × level table (do this first, then continue)
For MLB (Statcast), MiLB (Single-A, Triple-A), college D1 / D2 / D3 (play-by-play) and HS / travel (Perfect Game), list:
- which fields exist, and their coverage %: pitch type, velocity, location, pitch order, count, result, batter hand,
  pitcher id, batter id, catcher id, contact type;
- seasons, games, pitches.

Then fill the **effect × level table** (amendment 3) for every effect in the proposal and the logic review: tunneling,
eye level, speed-change direction, doubling up, crossover, pitching backward, count path, times through the order,
platoon, plus pitch vs opposite side, riding fastball up with two strikes, ground balls by location, wild pitches by
height × catcher, miss spread, crowding, swing path, timing reads, velocity today vs normal, "landed so far today", and
hitter guessing sharpness.

Mark each cell one of:
- **measurable** (the data has the fields);
- **borrowed** (from which level, with what shrinkage);
- **not identifiable** (it becomes a bounded rule).

Save the table to `docs/TABLE_v14_effects_by_level.md` and commit it. **Don't stop here; continue.**

## B1. HS outcome model, ground up (pitcher-controlled)
1. Pitch-level HS data through 2025, from the same sources `hitter_data/fit_count_hs.py` reads.
2. Fit swing / whiff / foul / ball in play / ball per pitch, by count × pitch kind × velocity (relative and absolute),
   with:
   - **pitcher random effects** (intercepts, plus a per-pitcher kind slope if it converges);
   - batter / team intercepts if cheap;
   - **new (amendment 4): "how this pitch has landed so far today" for this pitcher** (shrunk strike rate of this pitch
     earlier in the game). It controls the within-day selection and measures "what's working today";
   - **velocity today vs his norm,** where velocity exists.

   Use `stable_pid`. Shrink sparse cells. Keep the engine's sequential-stack form.
3. **Report, before vs after the pitcher control:**
   - HS 3-0 / 3-1 / 2-0 ball rate by kind;
   - swing rate by kind at 3-0;
   - the 0-2 SL / FB whiff ratio;
   - the size of the "landed so far today" effect, with SE;
   - log loss on 2025 held out (fit ≤ 2024) vs V1.3's shipped HS table, with season- and game-clustered bootstrap SE
     (B = 1000);
   - leave-one-season-out.
4. Save `fits/v14/hs_outcome_v14.json` plus the report.
5. **Stop and report** if, with pitcher control and the landed-so-far term, off-speed is still less ball-prone than the
   fastball at 3-0. Say what the data shows; don't force it.

## B2. College check, same method
College play-by-play has **no pitch type, location or velocity.** Fit what it can support: count-level swing / whiff /
foul / in-play / ball with pitcher and batter effects, per level. Report:
- where V1.3's shipped college count tables differ from this by more than 2 SE;
- the 2025 held-out log loss vs shipped.

Save `fits/v14/college_outcome_v14.json`.

## B3. Wild pitches and passed balls by height × catcher
Per level, where location or a usable proxy exists. Report where height can't be identified (likely HS and college);
don't invent it. Save `fits/v14/wp_by_height_v14.json`, with sample sizes and SEs.

## B4. Real pitch usage by count and level
- Pitch-kind share and zone / chase share by count, level and handedness, through 2025.
- At HS, by kind; at college, balls / strikes only (no kinds).
- Also, at HS: **how often the hitter's-count pitch is a non-fastball when that pitch has landed better than the
  fastball so far today.** This is Drew's "ranked list" check.

Save `fits/v14/usage_by_count_v14.json`.

## B5. Pre-registered tests (amendment 5)
1. **Before fitting anything,** write `docs/PREREG_v14_tests.md` and commit it. For each idea, give:
   - the exact test;
   - the level(s), only where the B0 table says measurable;
   - the effect measure;
   - the decision rule.
2. **The ideas:**
   - the nine sequencing ideas (proposal, "New sequencing ideas to test");
   - the new logic calls and open reads (logic review): late on the fastball (fastball vs soft), hit hard to one side,
     went back, hitter chase zones, steal threat by delivery time vs pitch type, the 0-2 HBP risk, the runner-on-3rd
     strikeout / popup value, first base open with a weaker hitter on deck (sim only), 2-2 attack vs chase by level.
3. **Method:**
   - fit on ≤ 2024, confirm on 2025;
   - control false discoveries with Benjamini–Hochberg at q = 0.10 across all tests;
   - an idea is "confirmed" only if it passes BH on the fit seasons **and** keeps its sign with a 2025 interval excluding
     0.
4. Report a table: idea × level, effect, CI, confirmed yes / no. Save `fits/v14/prereg_results_v14.json`.

## B6. The hitter's guessing sharpness
Estimate how strongly hitters respond to a pitcher's tendencies: do swing and take decisions on the next pitch shift
with that pitcher's count-specific mix, and with what he's thrown this at-bat? Do this in MLB, and at HS by pitch type.

Report one number per level, **with a sensitivity range,** and how it was identified. Save
`fits/v14/hitter_sharpness_v14.json`.

## B7. Cross-level model and miss spread
1. **Cross-level model:** try one hierarchical fit across MLB → MiLB → D1 / D2 / D3 → HS for the shared count terms, with
   level-specific deviations.
   - Fallback: separate per-level fits with explicit shrinkage, reported the same way.
   - Report how much each level borrows.
2. **Miss spread:** infer the aim-vs-landing spread by pitch kind and command from MLB / MiLB location (a mixture over
   likely aim points). **Label it "inferred".** There is no aim data; PitchIQ logs are not used (Drew, Dec 2).

Save `fits/v14/cross_level_v14.json` and `fits/v14/miss_spread_inferred_v14.json`.

## Baseline: V1.3 ruling-17 sims on f799d0a
Rerun the paired engine-vs-reference sims that produced `docs/EDGE_v13_SIMS_final.md`, same settings and seeds, on
f799d0a: MLB / D1 / D2 / D3 at 480 games each, HS at 900. Write `docs/EDGE_v13_SIMS_f799d0a.md` in the same table form.

## Order and finish
- **Order:**
  1. B0 first.
  2. Then B1, B2, B4 and the baseline sims in parallel.
  3. Then B5 (after the pre-registration is committed), B6, B3, B7.
- **Finish:**
  - Commit the code and manifests on `feat/v14-partner` and push.
  - Write `docs/REPORT_v14_desktop_data_2026-12-02.md` (short, plain words): the B0 table summary, the B1–B7 headline
    numbers, the baseline sim table, any stop.
  - Stop there. The engine work runs in the cloud session and will use these files.
