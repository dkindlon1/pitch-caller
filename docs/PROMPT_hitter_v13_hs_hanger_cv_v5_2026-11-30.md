# Prompt: run plan v5, HS pitch-kind × velocity and the hanger (2026-11-30)

Run in Claude Code on the desktop (64 GB). Paste everything below the line.

---

**Branch:** `origin/audit/v13-final-audit` at 20d2c12 or later (engine 1.3.2 / app 1.5.2).

**The plan:** `docs/PLAN_hs_hanger_cv_v5_2026-11-28.md`. Read all of it before doing anything, and follow it exactly. Nine
reviewers passed it after seven rounds. Every number, gate and stop rule in it is pre-registered, so don't change one
mid-run. If a step can't be done as written, stop and report.

## Standing constraints
- **Nothing touches production:** no Supabase prod, no merge to main, no tags.
- **Git:**
  - commit as Claude: `git -c user.name=Claude -c user.email=noreply@anthropic.com`;
  - end commit messages with the attribution lines this session uses;
  - never main; no force-push; no images in git;
  - archives are read-only; data stays out of git.
- **2026 is spent.** Do NOT read, load, score or look at any 2026 data. Do NOT unlock `--drew-go`. Do NOT run Step 6.
- **Run everything and capture its output before calling anything done.** Fixed seeds.
  - Independent fits and bootstraps run in parallel across about cores − 2 workers, BLAS threads = 1, with a ~48 GB memory
    guard. Seeds come from job names, so results match a serial run.
- **Drew grades rows.** Anything you grade is marked proposed.
- Short reports.

## Order
1. **Setup (plan A0.1).**
   - Create `feat/v13-hs-hanger-cv-v3` from the audit-branch tip, in a new worktree.
   - Bring in the v1 CV code from `origin/feat/v13-hs-hanger-cv` (4ae5a4e). Rebase or cherry-pick; never force-push.
   - The one conflict is in `hitter_data/fit_count_hs.py`. Keep `stable_pid` (40-bit) and cv-run's `keep_extra` "br".
   - Run tests_fit_count, tests_hs_data and tests_audit_v13 (13/13).
2. **Section P (code only, ships alone first as engine 1.3.3 / app 1.5.3).**
   - Build `data_tables/policy_v13.json` per P2, with units, every level including travel and mlb, null meaning off. Export
     it into `engine_data.json`; both engines read it from there.
   - Add `outcome_version` (P3), and key `staleModel` in `app/roster.js` on it.
   - The golden's sha256 must stay identical (no call changes).
   - Add the test that changing one level's value moves only that level's calls.
   - Bump the versions, rebuild dist, copy to web/lib, then run every gate in the plan's C3/C7 list. Commit.
3. **Environment and guards.**
   - Write `$OUT/env.txt` with every env var the plan names. `HS_HANGER_CV_OUT=$PITCHIQ_DATA/fits/hs_hanger_cv_v3`.
   - `MP_AS_SCORED` is set per job only, never session-wide.
   - Record the shipped-file sha256 guard (the full list in "Execution environment"). Check it after every job; stop on any
     change.
4. **A0.2 to A0.4** (inputs, caches, the thru-2025 rebuild through `pitch_table()` into `repro/`, sample rules). No
   outcome is read before A0 passes.
5. **A1 to A5:** the selection test, the variants, the choice rule, the gates, the report.
   - **Stop for Drew** wherever the plan says to: A3.2 not met, any A4 gate failing, a hard-rule row going Not-acceptable,
     a Drew-graded row moving ≥ 5 pts.
6. **B:** the hanger from MiLB Statcast.
   - **Stop for Drew** at B7 in every case where it doesn't ship cleanly. Propose, don't ship: the null result, the
     coaching-rule hanger size, the level-trend-unverified case.
7. **C:** C0 (`solve hs --merge` with the exact env, plus the c0tree test), export, golden, versions, the full checks.
   - Push the feature branch and wait for CI. Fast-forward the audit branch only after CI is green.
   - Write `docs/REPORT_hs_hanger_cv_v5_2026-11-30.md` (short): A1's verdict, the chosen variant and its 2025 score vs
     shipped (with SE), the A4 tables, B's outcome, the ship decision per level (section P), and what's waiting on Drew.

## Already decided by Drew (don't reopen)
- **72% rule:** at HS/travel 2-0 and 3-1 the fastball gets 72% when it's allowed (with the ramp).
- **Caps:** the hot cap and the read cap win over every floor.
- **Read cap:** 0.25, per pitch type and per single call, against no read logged. F6 / H4 / I2 are regraded as passing (row
  bar 45%).
- **Relearn** once on an outcome-data change.
- **Tie fade:** 1.5 × `HC_FB_E` wide.
- **Coaching-rule hanger:** propose one if the data can't identify a hanger.
- **Per level:** "one model doesn't have to fit all levels". Decide and ship per level (P).

## Open for Drew (report, don't decide)
- The not-landing block (HS 3-1: 72% fastball → 0% at 5/10 → 4/10).
- D6.
- The why line.
- The fastball class (FB + SI) counting as "the fastball".
- went_back ignoring the count.
- The read cap taking a college hitter's-count top pitch under 50%.
