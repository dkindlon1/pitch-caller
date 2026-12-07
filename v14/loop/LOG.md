# Loop log

- 2026-12-07 setup: git pull (already up to date at c2e02688); python tests_guard_2026.py -> 0 failures; node app/engine_v14_test.js -> ALL TESTS PASSED (tests through 38). Loop files created by the manager.
- 2026-12-07 job A: PLAN started (fresh planner subagent).
- 2026-12-07 job A: PLAN done by fresh planner -> draft prompt docs/PROMPT_v14_desktop_job10c2_2026-12-07.md; 3 choices not settled by RULINGS.md (what the rebuild re-measures; forecast prediction formula; zero cell in the check). Manager spot-checked the cited lines (build.py:89-94, :137-138, :489; setups.py:28; job1/run.py:438-442): they match. PARKED, questions A1-A3 written. No data read.
- 2026-12-07 job B: PLAN started (fresh planner).
- 2026-12-07 job B: PLAN done by fresh planner -> draft prompt docs/PROMPT_v14_desktop_job10d_2026-12-07.md; 3 choices not settled (source of a call's own aim; which label wins; setup 1 finish wording off-spot). PARKED, questions B1-B3 written. No engine code changed.
- 2026-12-07 job C: PLAN started (fresh planner). Measures the engine and bundle as they are at HEAD since A and B are parked; scripts must be re-runnable later.
- 2026-12-07 job C: PLAN done by fresh planner -> docs/PROMPT_v14_desktop_job10e_2026-12-07.md. No engine ruling is open. Measuring-method choices the planner made (engine-made at-bat logs for rows 2-32, the in-game learner's back-off, sample sizes and seeds, what counts as a real game shell) are not engine rulings; the manager lets them stand, to be listed in the report for Drew to overrule. Where definitions compete the prompt reports them side by side. CHECK started (fresh checker).
- 2026-12-07 job C: CHECK 1 (fresh checker): 4 blockers (self-check order; require would overwrite job 9c files; at-bat-log choice left conditional; untracked prompt), 13 non-blockers. FIX by fresh fixer: all 17 applied. Prompt committed. CHECK 2 started (new fresh checker).
- 2026-12-07 job C: CHECK 2 (new fresh checker): 2 blockers (table E 'decided' undefined; 7 method choices not listed as the loop's), 10 non-blockers. FIX by fresh fixer: all applied. Prompt committed. CHECK 3 started (new fresh checker).
