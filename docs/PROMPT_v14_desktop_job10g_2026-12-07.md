# Prompt: V1.4 job 10g, late on the fastball: piece 6 goes into the engine at the size job 1 measured (bundle + engine change), then a read-through on job 10e's 42 states

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

**FINAL.** Drew ruled the open choice (E1, Dec 7 about 17:10). Every `file:line`, hash and test number below was checked
against `27163f78` (job 10d on the branch, contract revision 17, parked on B4 only; job 10c part 2's refit bundle
`eb1b64ac…`). A short list of changes from the draft is at the end.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull --rebase origin feat/v14-partner` first. Run
`git rev-parse HEAD` and call that commit `START`; give it in the report's first lines. Code lines below are from
`27163f78`. Commits after it that touch only `docs/`, `v14/loop/` or job 10c part 2's report files do not move them
(`3fe7d0bf`, job 10c part 2's report, also added `v14/job10c2/allcounts.js` and `allcounts.txt`; this job does not read
or run them); if any file whose hash step 0 checks has changed, PARK. Set `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell. Run
every command from `C:/dev/pc-v14` (Git Bash syntax).

You know nothing about this project yet. Read these first, in this order:
1. `v14/loop/RULINGS.md`, all of it (Drew's rulings; Drew owns the project; never contradict or extend them).
2. `v14/loop/HARD_LIMITS.md` (limits for every job, when to park, and the round-2 parking rule at the end).
3. `v14/REPORT_job1.md`: the piece table under "Answers" (row 6, line 46), "Why each failed piece failed", and section 0
   ("Pieces", "Pass rule"). `v14/job1/run.py` lines 40-50 (`PIECES`), 74-123 (`features`), 205-236 (`folds`,
   `fit_k_and_crossfit`), 255-281 (`shifted`, `nll`, `fit_beta`, `typical_pp`), 323-372 (`task_piece`).
4. `v14/REPORT_job10d.md` section 1 and `v14/REPORT_job10c2.md` sections 1, 8 and 10 (the two jobs that landed since
   the draft: the engine you change is job 10d's; the bundle you rebuild is job 10c part 2's).
5. `docs/SPEC_v14_output_contract.md` (the contract, revision 17): status line 3; 2.1; 3.1; 3.2 steps 3 (lines
   140-149) and 5 (the "This at-bat" bullet, line 166); 4.5 (lines 341-343); section 5 (the `pieces` line 366 and the
   refit paragraph 414-418); section 6 (the `why.pieces` line 441); the change log (line 483 on).
6. `v14/bundle/build.py` lines 1-8, 28-29, 52-53, 87-110, 856-861, 878-912, 941-950, 962-1009;
   `v14/bundle/setups.py` lines 1-15, 26-31, 119-131, 195-219; `v14/bundle/test_bundle.py` lines 121-122;
   `v14/bundle/fixtures_job3.py` (all); `v14/bundle/sources.py` line 37; `v14/bundle/SOURCES.md` (all).
7. `app/engine_v14.js` lines 1-31, 192-208, 404-431, 457-485, 587-606, 734-768, 1129-1164, 1226-1273, 1275-1305.
   **Not** `app/engine.js`: that is V1.3; this job never touches or reads it.
8. `app/engine_v14_test.js` lines 1-10, 19-57, 92-160 (the generator), 424-517 (tests 7 and 8), 730-760 (test 13),
   936-945 (test 19's header), 1089-1162 (test 20; 1136-1138 load a copy of the engine from its text, 1139-1146 run test 1's
   situations), 1169-1184 (`fixtureBundle`), 1667-1726 (test 38, `gen38`), 2017-2084 (test 44 to the end).
9. `v14/job10e/lib.js`, `v14/job10e/cases10e.js`, `v14/job10c2/readthrough.js` and `v14/job10c2/threeball.js` (read
   them, **never run them**), `v14/READTHROUGH_job10c2.md` (top), `v14/loop/OPEN_MINORS.md` (job C item 2).

## Hard limits (every one holds for the whole job)

1. Only branch `feat/v14-partner`. Nothing touches `main`, tags, production, Supabase or `app/engine.js` (V1.3). No
   force-push. Commit as Claude: `git -c user.name=Claude -c user.email=noreply@anthropic.com commit ...`, adding
   named paths only (never `git add -A` or `git add .`), with your session's attribution lines at the end of every
   message. Push with `git pull --rebase origin feat/v14-partner`, then `git push origin feat/v14-partner`.
2. Data out of git: backups and large outputs go under `$PITCHIQ_DATA/fits/v14/job10g/`. HS 2022 and 2023 only: no HS
   data after 2023, no snapshot or archive files. Guard first (`python tests_guard_2026.py`), output pasted.
3. The pass rules are written and committed (step 1) before any number they judge is read. Never changed afterwards.
4. No new rules, caps, floors or thresholds. One change: piece 6, as job 1 defined and measured it. Nothing outside
   that changes.
5. Existing tests change only where piece 6 requires it, each listed with its reason. Test 19 (coach checks) and test
   20 (the walk option) must pass and are **not edited**. If one fails, find the cause; never force it.
6. Nothing is called done, fixed or verified unless its command ran in this session and its output is pasted.
7. Plain words in the report and every question. Short, answer first. No number is called good or bad.
8. The folder `v14/loop/` belongs to the loop manager: do not add, edit or commit it. No player id, pitcher id or game
   id in any file that goes into git.

## Why

Drew's words for this job: **"Late on the fastball, at the size job 1 measured."**

His rulings (`v14/loop/RULINGS.md`):
- line 14-15: "Late on the fastball lasts exactly as job 1 measured it: the next pitch after a fastball swing-and-miss
  or foul, same at-bat."
- **E1**, line 37-38: "job 1's fit of the piece alone on 2022 and 2023 together. The sign is as measured (fewer
  off-speed misses on the next pitch)."

**What "late on the fastball" is, in job 1's code.** Job 1 (Dec 4) measured which pieces of pitching logic forecast HS
pitch outcomes better. This one is piece 6 (`v14/job1/run.py:47`: `feats=[("x6", WHIFF)]`).
- **The trigger** (`run.py:97-103`): the pitch before this one, **in the same at-bat** (same game and same plate
  appearance, lines 97-98), was a **fastball** (`prev_t == 1`) that the hitter **swung through or fouled** (`prev_y`
  is `WHIFF` or `FOUL`). Nothing else: no count condition, no condition on who threw it.
- **The window**: that one next pitch. The flag is rebuilt from the pitch before, every pitch, so it never carries to a
  second pitch, another at-bat or another hitter.
- **Which next pitches** (`run.py:104`): only when this pitch is a **curveball, slider or change-up** (`t6` in 2, 3,
  4). A fastball after the late fastball gets nothing. `x6` is 1 in that case, else 0.
- **Which outcome**: one number, on **swing and miss** only. It is added to the log-odds of the whiff chance and the six
  chances are then divided by their sum (`shifted`, `run.py:255-265`).
- **The measured size** (`v14/REPORT_job1.md:46`): fitted on 2022, **-0.130** (the whiff chance moves **-1.03** points
  at the typical whiff rate); fitted on 2023, **-0.125** (**-0.98** points). Full numbers in
  `$PITCHIQ_DATA/fits/v14/job1/results.json` under `pieces` -> split -> `p6` -> `beta` (outside git). **The sign is
  negative in both seasons**, and Drew ruled it stays as measured: after the hitter was late on a fastball, an
  off-speed pitch next got slightly *fewer* swings and misses. The piece leans the engine a little toward staying hard.
- **Why it was kept out**: it failed job 1's rule 3, "at least 1 point", in one season only (-0.98 against 1.00).
  **Drew has ruled it goes in at its measured size, as one number from job 1's fit on both seasons (E1).** This job does
  not judge the piece again and sets no new bar.

**How pieces get into the engine today.** Two pieces are in: piece 2 (what's working today, on the ball chance) and
piece 4 (back to the pitch he missed, on the whiff chance).
- The bundle's first stage, `python -m v14.bundle.build`, runs job 1's own code on HS 2022 and 2023 together
  (`task_b12`, `v14/bundle/build.py:88-110`) and stores `pieces: { p2_ball, p4_whiff }` (`:899`). Since job 10c part 2
  it also builds the refit base table there (`:91`, `refit_table`), but pieces are fitted on job 1's pooled model B
  (`:92`, `fit_k_and_crossfit`), as Drew's A1 keeps them ("base table only"; contract section 5, lines 414-418).
- A second stage, `python -m v14.bundle.setups`, adds the setups on top (it checks the first stage's hash,
  `v14/bundle/setups.py:29`, `:125`) and writes `app/engine_v14_bundle.json`.
- The engine reads the game log in `piece_inputs` (`app/engine_v14.js:408-431`) and applies both shifts in
  `pitch_chances` (`:477-482`), before the chase step and the setups.

What is missing today, one line: the engine has no piece 6; the only "late" thing it knows is a coach tap that adds a
note and moves no number (`app/engine_v14.js:1230`, contract 4.5).

## What we don't want

- **No judging of the piece and no new bar.** No rescaling, no cap, no floor, no new threshold, no wider or narrower
  window, no extra condition (count, pitcher, inning). The piece is job 1's definition and job 1's code on both seasons.
- **Nothing else in the bundle changes.** `p2_ball` and `p4_whiff` keep the same numbers, digit for digit; the refit
  base and every other field stay the same. The only differences are the new `pieces.p6_whiff`, `code_commit` and
  `hash` (steps 3 and 4 prove it).
- **Nothing else in the engine changes.** No new group in the draw, no new label sentence, no new reason-line words,
  no change to the missed-pitch group or its brake (`miss_last`), the setups, the spots or the walk option. The coach
  tap `late_fastball` stays a note only and still moves no number (contract 4.5): the measured piece reads the game
  log, not the tap.
- **No judging by you.** You report numbers. You do not grade a read-through row: only Drew grades; every remark is
  marked "proposed".
- **Do not run** `v14/job10e/readthrough.js` (it always writes `v14/READTHROUGH_job10e.md`, line 148), `games.js`,
  `tables.js`, `atbats.js` or `selfcheck.js`; `v14/job10c2/readthrough.js` or `threeball.js` (they write job 10c part
  2's pages); any script in `v14/job10d/`; or `v14/job9c/readthrough.js`, `predictability.js`, `tilt.js` (they
  overwrite job 9c's files when loaded). `require` only `v14/job10e/lib.js` and `v14/job10e/cases10e.js`.
- Do not run `python -m v14.bundle.sources` (it rewrites `SOURCES.md` and would drop the hand-written job 9 and job
  10c part 2 sections).
- Do not edit `v14/job1/`, `v14/job10c2/`, the spec (`docs/SPEC_v14_frozen_standard_2026-12-02.md`) or the plan; list
  their lines now out of date in the report (section 6) for the loop manager.

## The one change, exactly

### A. The number in the bundle (E1, as ruled)

Job 1's own fit of piece 6 alone, on HS 2022 and 2023 together, the way the first stage already makes every HS number.

In `task_b12` (`v14/bundle/build.py:88-110`), after the existing `beta` line (96), with the same `d`, `Bcf` and `y`:

```
beta6 = J.fit_beta(Bcf, d[["x6"]].to_numpy(float), [J.WHIFF], y)
pp6 = float(J.typical_pp(beta6[0], 1.0, float((y == J.WHIFF).mean())))
```

- `d = J.features(J.load_seasons())` already holds `x6` (`v14/job1/run.py:103-104`). `Bcf` is job 1's cross-fitted
  model B on the pooled table (`fit_k_and_crossfit`, `run.py:213-236`; not the refit table). `fit_beta` is job 1's fit
  (`run.py:272-276`). This is the call job 1's `task_piece` makes for piece 6 (`run.py:342`), on two seasons instead of
  one. `dx = 1.0` is job 1's for piece 6 (`sd_mask=None`, `run.py:47`, `:359-360`).
- **The existing line 96 is not touched.** `p2_ball` and `p4_whiff` still come from their own joint fit of x2 and x4.
  Piece 6 is not put into that fit.
- `task_b12`'s returned dict gains `beta6=float(beta6[0])`, `p6_whiff=pp6` inside `typical_pp`, and `x6_rows`: how
  many rows have `x6 == 1`, in all and by season.
- `assemble` (`build.py:899`): `pieces=dict(p2_ball=..., p4_whiff=..., p6_whiff=float(r12["beta6"]))`.
- `JOB1` (`build.py:52-53`) gains `beta6={1: -0.130, 2: -0.125}` with the comment "REPORT_job1.md, piece 6 alone".
  The build's existing stop rule (`stop_rule_b2`, `build.py:941-950`: same sign as job 1 in each season, and not
  different from it by more than half) is applied to `p6_whiff` against those two numbers, with the same two tests and
  no other (`main`, `:977` passes it the new number too). It catches a broken fit; it is not a bar on the piece. If it
  stops the build, PARK.
- `main` prints the new number next to the other two (`build.py:1004`).
- **No other change to `build.py`.** The parallel build still copies the first-stage bundle to
  `app/engine_v14_bundle.json` (`:997-1000`). That bundle has no setups and the engine refuses it
  (`app/engine_v14.js:197-199`), so right after each parallel build you put the app's bundle back from the backup
  (step 3), as job 10c part 2 did (`v14/REPORT_job10c2.md` section 9 item 11). `--serial` never copies.

The first stage is rebuilt, so its hash changes. In `v14/bundle/setups.py`: line 29 `BASE_HASH` (today
`606eb104…d778`) becomes the new first-stage hash; the docstring (lines 14-15) and the assert message (line 125) say
"job 10g first-stage bundle" instead of "job 10c part 2 first-stage bundle", and the docstring's hash on line 14
("hash 606eb104...") becomes the new first-stage hash's first 8 characters too. Nothing else in `setups.py` changes.
`python -m v14.bundle.setups` then writes the final bundle.

Also changed, each because the new field requires it:
- `v14/bundle/test_bundle.py:121`: the `pieces` keys are exactly `p2_ball`, `p4_whiff`, `p6_whiff`.
- `v14/bundle/fixtures_job3.py`: see "C" below.
- `v14/bundle/sources.py:37`: the `pieces` row says "x2 → ball and x4 → whiff fitted together (as C-all); x6 → whiff
  fitted alone (job 10g)". Edit `v14/bundle/SOURCES.md` by hand to match in step 8.

### B. The engine (`app/engine_v14.js`)

1. **Reading the log** (`piece_inputs`, lines 408-431). Add one yes/no, `late`, to the returned object:
   - **This at-bat** = the run of `game_log` entries at the end of the log with the current `hitter_id`. This is the
     contract's own definition (3.2 step 5, line 166) and what `setup_context` does at lines 762-767. Use the same rule;
     do not write a different one.
   - `late` is true when this at-bat has at least one entry, and its **last** entry has `HS_KIND[e.kind] === 'Fastball'`
     (so FB, SI and FC, contract 3.1 and `app/engine_v14.js:23`) and `e.result` is `'whiff'` or `'foul'`.
   - **No pitcher condition**: the last entry counts whoever of our pitchers threw it, as in job 1 (`run.py:97-103` has
     none) and as piece 4 already does (contract 3.2 step 3). This differs from the setups' "pitch before", which must
     be by the current pitcher (`run_ctx`, lines 740-745); do not reuse `sctx.prev`.
   - No count condition: it holds whether or not the logged pitches add up to the count (only setups 7 and 9 use the
     replayed count).
   - The log already has everything needed: `hitter_id`, `kind` and `result` are required in every entry
     (`app/engine_v14.js:308-310`). No new input field.
   - Leave `missed` and `miss_last` (lines 426-429) exactly as they are.
2. **Applying it** (`pitch_chances`, lines 458-485). `x6 = 1` when `pin.late` is true **and** the pitch's HS kind `t`
   is `Curveball`, `Slider` or `Change-Up`; else 0. The whiff entry of `shifts` (line 477) becomes
   `0 + b.pieces.p4_whiff * x4 + b.pieces.p6_whiff * x6`: the two are **added on the log-odds of whiff before the one
   rescale**, which is job 1's `shifted` exactly (`run.py:258-265`: shifts on the same outcome add). Keep the clip, the
   loop (478-482) and the single rescale as they are. Return `x6` next to `x2` and `x4` (line 483).
   - When `x6` is 0, or the number is 0, this is the old arithmetic bit for bit (adding `p6_whiff * 0` to the old sum
     does that). Tests 51 and 52 check it.
   - This is how the piece meets the missed-pitch piece on the same pitch: both shifts add. The missed-pitch **group**
     (lines 1149-1165; the brake flag at 1155) is not touched; piece 6 makes no group and no label.
3. **Loading** (`load_bundle`, lines 192-208): a bundle whose `pieces.p6_whiff` is not a finite number is refused with
   a clear error, in the style of lines 197-199: "bundle refused: pieces.p6_whiff missing (job 10g); rebuild it with
   python -m v14.bundle.build, then python -m v14.bundle.setups".
4. **What comes out.**
   - `explain(...)` gains `x6` beside `x2` and `x4` (line 1292).
   - `why.pieces` (line 1261) gains `late_fastball: true | false` = `prep.pin.late` (the trigger held for this call's
     situation, whatever pitch was called).
   - **The reason line, the label, the notes and every sentence stay word for word as they are.** No new sentence.
5. **Version strings** (decided by the loop, see the list below): contract **revision 18**. Line 1 of the engine says
   "revision 18"; `CODE_VERSION` (line 18) becomes `'engine_v14 job10g (contract rev 18)'`; the comment above
   `pitch_chances` (line 457) says "pieces 2, 4 and 6".

### C. The fixtures (test 8: "chances match job 1's own code")

`v14/bundle/fixtures_job3.py` works out the expected chances with job 1's own imported functions (on the refit base
since job 10c part 2). Add piece 6 there:
- line 96: `beta = [b["pieces"]["p2_ball"], b["pieces"]["p4_whiff"], b["pieces"]["p6_whiff"]]`;
- lines 137-138: `X = S[["x2", "x4", "x6"]].to_numpy(float)` and
  `P = J.shifted(PW, X, [J.BALL, J.WHIFF, J.WHIFF], beta)` (job 1's `shifted`, unchanged);
- each case gains `late_offspeed=bool(S["x6"].iloc[i] > 0)` (next to `missed_before`, line 150);
- the docstring (line 8) says "the bundle's three betas"; the last print line (175) also gives "piece 6 in N"; assert
  N > 0.

Nothing else changes (same seed, same picked rows). The engine test then builds the log entry for such a case (see
"Existing tests that change").

### D. The contract (`docs/SPEC_v14_output_contract.md`)

- **Status line (line 3):** "revision 18 (Dec 8, 2026)".
- **3.2 step 3 (lines 140-149):** heading "Pieces 2, 4 and 6 together"; add `beta_6 × x_6` to the log-odds of `whiff`
  (it adds to piece 4's shift when both apply), still one rescale. New bullet after piece 4's: "**Piece 6, late on the
  fastball (revision 18; Drew, Dec 7, E1):** x_6 = 1 if the last logged pitch of this at-bat (this at-bat as in step 5)
  was a fastball (FB, SI or FC) with result `whiff` or `foul`, from any of our pitchers, and this pitch's kind *t* is
  Curveball, Slider or Change-Up; else 0. It lasts that one pitch. Definition: job 1 (`v14/job1/run.py:97-104`); size:
  job 1's fit of this piece alone on HS 2022 and 2023 together."
- **4.5:** add "The measured piece 6 (3.2 step 3) reads the game log. The `late_fastball` tap still moves no number."
- **Section 5 (line 366):** `pieces: { p2_ball: beta, p4_whiff: beta, p6_whiff: beta },` with the comment "p6_whiff:
  job 1's fit of x6 → whiff alone on HS 2022 + 2023 (revision 18); a bundle without it is refused".
- **Section 6 (line 441):** `pieces: { working_today: {...}, missed_before: [kind], late_fastball: bool },`.
- **Change log:** one entry at the top, "**Dec 8 (revision 18, Drew, Dec 7: E1):** late on the fastball (piece 6) is in
  the math at the size job 1 measured: the next pitch after a fastball swing-and-miss or foul, same at-bat, off-speed
  pitches only, on the whiff chance; one number, job 1's fit of the piece alone on HS 2022 and 2023 together. New
  bundle field `pieces.p6_whiff`, new output field `why.pieces.late_fastball`. No other input, formula or output
  changes."

## Pass rules

**This job judges no number against a bar.** What must hold is a list of yes/no facts: tests pass, identities hold (the
bundle differs only where it should; the engine's shift is the bundle's number through job 1's own `shifted`; with the
number at zero the engine is the old engine; the hard rules hold). The size of the number, how many situations it
touches and how many calls or rows change are **reported, not judged**.

Step 1 commits `v14/job10g/PASS_RULES.md` on its own, **before** you run any fit of piece 6, open `results.json`, build a
bundle or run the new engine. Until that commit, write no code that computes a piece 6 number. Never changed afterwards.

`PASS_RULES.md` holds exactly:
1. `python tests_guard_2026.py` prints `0 failures`, before and after.
2. The first-stage bundle built in parallel and the one built with `--serial` have the same hash.
3. `v14/job10g/bundle_diff.py` prints `ok` for both pairs (old against new first stage; old against new final bundle):
   the only differences are `pieces.p6_whiff` (new), `code_commit` and `hash`; `p2_ball` and `p4_whiff` are the same
   numbers; every other field is the same canonical JSON text.
4. `v14/job10g/check_size.py` prints `ok`: a fresh run of job 1's fit in its own process gives exactly the bundle's
   `p6_whiff`.
5. The build's existing stop rule did not stop the build (same sign as job 1's -0.130 and -0.125; not different from
   either by more than half), and `p6_whiff` is below zero (Drew, E1: "The sign is as measured").
6. `python -m v14.bundle.test_bundle` prints `0 failures`.
7. `node app/engine_v14_test.js` ends `ALL TESTS PASSED`: tests 1-45 (tests 19 and 20 included and not edited) and new
   tests 46-52.
8. `v14/job10g/compare.js` prints `ok` on its four checks (step 7).
9. `v14/job10g/threeball.js` prints `ok` on its two checks (step 7).
10. `app/engine.js` has the same sha256 before and after.
11. Nothing else is a pass rule. The value of `p6_whiff`, its points at the typical whiff rate, the number of
    situations where the piece applies and every changed call are shown to Drew, not judged.

## Park conditions

Stop and return **"PARK: <the question in one plain sentence>"** when:
- a choice that changes a call, or a bundle number that changes calls, is not settled by `v14/loop/RULINGS.md` or this
  prompt, or two rulings conflict (anything else, such as wording, numbering, file layout or check formulas: take the
  option closest to the existing code and contract and list it under "Decided by the loop");
- a starting hash in step 0 is not the one given there (another job landed; this prompt was checked against
  `27163f78`);
- a pass rule fails. The only fix you may make without parking is to your own checking script (`bundle_diff.py`,
  `check_size.py`, `compare.js`, `threeball.js`); never change a pass rule, the bundle or the engine to make one pass;
  list the fix in the report;
- the rebuilt first stage differs from the old one in any field other than the three named (the data or a library
  changed since Dec 8: not yours to settle);
- the stop rule stops the build, or `p6_whiff` comes out zero or positive (that would go against Drew's E1 ruling);
- test 19 (coach checks) or test 20 (the walk option) fails: find the cause, report it, never force it, never edit those
  tests;
- any other existing test fails and you are not sure piece 6 is the cause;
- a hard rule at 3-0 or 3-1 breaks (compare.js check (d), threeball.js check (a), or tests 1, 28, 34, 38);
- a result goes against one of Drew's ideas (show him; do not settle it);
- at the push, incoming commits touch a file this job changes or the build reads (see step 8);
- any one step would take more than one hour of compute.

A park message has: the question, the options, what each option would change in the calls, the evidence with file and
line, and your recommendation marked as your own. Say which files are modified and uncommitted and which commits are
local and not pushed. **Before you park after step 3 has started, put the old state back** ("Putting the old state
back", step 5). Never guess a ruling to keep moving.

## Decided by the loop (the planner's choices; none changes a call; copy this list into the report)

1. **Contract revision 18.** The draft took no revision number because 17 was promised to job 10d. Job 10d is now on the
   branch as revision 17. Every earlier job that changed the engine's math or output took a new revision (14-17); job
   10c part 2 changed only bundle numbers and took none. This job adds a step to the math, a bundle field and an output
   field, so it takes the next number. Wording only; no call depends on it.
2. **No `--no-app` switch.** The draft added one to `build.py`. Job 10c part 2 instead put the app's bundle back from
   the backup right after each parallel build (its section 9 item 11). That needs no new code in `build.py`, so it is
   the closer option.
3. **The read-through baseline is job 10c part 2's page.** The draft compared the old side with job 10e's rows. Since
   then the engine (job 10d) and the bundle (refit) changed, so the old side now has to give back
   `v14/job10c2/readthrough.json`, which was made with today's engine on today's bundle. The 42 states are made as job
   10c part 2 made them (job 10e's engine `367c4b72` on its bundle `bf8e56d9…`).
4. **The 3-0 / 3-1 paired run** uses job 10c part 2's settings (`v14/job10c2/threeball.js`: the test file's generator,
   seed 20261207, 2,000 situations at each count, no coach choices), with old engine and bundle against new.
5. **If the end-of-job rebase rewrites the bundle commits, rebuild** both stages from the rebased commits, as job 10c
   part 2 did (its section 10), so the bundle's `code_commit` names a commit that is on the branch.
6. **`check_size.py` sets the four thread variables to 1 before importing numpy**, as `build.py:11-12` does, so its fit
   runs the same way the build's does.
7. **New tests are numbered 46-52** (job 10d took 39-45). Test 51 compares with the hand formula within 1e-15, as test 7
   does; test 52 is the exact check against the engine before this job.
8. **The build's existing stop rule is applied to `p6_whiff` too** (`stop_rule_b2`, `build.py:941-950`: same sign as
   job 1 in each season, not different from it by more than half), against job 1's two one-season numbers -0.130 and
   -0.125, with no other test. It is the check the build already makes on `p2_ball` and `p4_whiff`; it catches a broken
   fit and is not a bar on the piece.

Your own choices of this kind go in the report under the same heading: what was open, what you chose, why it is the
closest to the existing code and contract, file and line.

## Where things go

- Code: `v14/job10g/` (new folder, with an empty `__init__.py`); the changes named above in `v14/bundle/`,
  `app/engine_v14.js`, `app/engine_v14_test.js`, `docs/SPEC_v14_output_contract.md`.
- Small outputs, in git: `v14/job10g/` (pass rules, hashes, test output, diff and check output, `readthrough.json`,
  `threeball.json`, `threeball.md`).
- Backups and large outputs, **outside git**: `$PITCHIQ_DATA/fits/v14/job10g/` (called `$J` below).
- The bundle: `$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json` (first stage), `bundle_v14_job9.json` (the final bundle;
  `setups.py` keeps that file name) and `app/engine_v14_bundle.json`.
- For Drew: `v14/READTHROUGH_job10g.md`. The report: `v14/REPORT_job10g.md`.

## Steps, in order

### 0. Guard, tests, hashes, backup (changes nothing)

```
export PITCHIQ_DATA='C:\dev\pitchiq-data-final'
J="$PITCHIQ_DATA/fits/v14/job10g"; mkdir -p v14/job10g "$J/before/bundle"
git rev-parse HEAD                                      # START
python tests_guard_2026.py                              # paste the whole output; must end "0 failures"
node app/engine_v14_test.js > v14/job10g/test_before.txt; tail -n 3 v14/job10g/test_before.txt   # ALL TESTS PASSED
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
  app/fixtures/engine_v14_chances.json docs/SPEC_v14_output_contract.md app/engine.js v14/bundle/build.py \
  v14/bundle/setups.py v14/job1/run.py v14/job10c2/refit.py v14/job10c2/readthrough.json | tee v14/job10g/hashes_before.txt
cp app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
   app/fixtures/engine_v14_chances.json "$J/before/"
cp -r "$PITCHIQ_DATA/fits/v14/bundle/." "$J/before/bundle/"
sha256sum "$J"/before/*.js* "$J"/before/*.html "$J"/before/bundle/*.json
python -c "import json,sys; [print(p, json.load(open(p, encoding='utf-8'))['hash']) for p in sys.argv[1:]]" \
  "$J/before/engine_v14_bundle.json" "$J/before/bundle/bundle_v14.json"
```

Expected (checked at `27163f78`), file sha256 unless said:
- `app/engine_v14.js` `c9d050e1bcd4bdd2673db292aa6338e2c3e5af95b9b1bd8cc51028a3565560a2` (job 10d, rev 17);
- `app/engine_v14_bundle.json` `58632a42fddd2358d6e1510cb45d30a5378533bdefe4e456b4e69e27e0e8d44f`, its own hash
  `eb1b64ac1701b500cf26f6cd5e7d1f1a85e2a0cdac4370243edd5fceebab90ec`, the same file as
  `fits/v14/bundle/bundle_v14_job9.json`;
- first stage `fits/v14/bundle/bundle_v14.json`: file `e2b68bcf97c8aa4573551887dbbcfc4012027a64577cf69885c724d1bff71b9e`,
  own hash `606eb104a107c26537685bd2e2786e0803fe15e84e72eb773450ed8f2916d778` (= `BASE_HASH`, `setups.py:29`);
- `app/engine_v14_test.js` `3eed71854c19a94be4eeb998fa96c88b5a989367f43a4af01fb906942682ee74`;
- `docs/SPEC_v14_output_contract.md` `34809442102f7842b7bf0d4c1c10fbfc40250bef9dad582dae0184bf543bb13b` (revision 17);
- `app/engine.js` `6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165`;
- `v14/bundle/build.py` `88c47ce9bfe6989a772715d23676f45c3255c0c74cd9595fcb74966fca59bb5f`;
- `v14/bundle/setups.py` `1fc711e51d6b63770e4b49bf97ed36ceee35acc285497df3b4ef40904eab0836`;
- `v14/job1/run.py` `10c21ce99e9802005ac1f926dab7a03ed0ecaa1fc18ca2ef9c25fe3fa9c3bdd3`;
- `v14/job10c2/refit.py` `df4b2411be91497fc2581c073967afb8d52fc643b1c5e16d23fee481f7f8f269`;
- `app/engine_v14_bench.html` `0d1e8ea671e4cc080b7441d890e06cae91ec6269bea62f76e58e61d0bac1adea`;
- `app/fixtures/engine_v14_chances.json` `d2e5c06b9596c9f54424afaa8a8c4d727b337a9a226adfb4aaf65136bad57138`.
If any of these differs, PARK. (`v14/job10c2/readthrough.json` was `7e435f74…387d`; if it differs, go on: compare.js
check (a) decides.)

`OLD_ENGINE` below means `$J/before/engine_v14.js`, `OLD_BUNDLE` means `$J/before/engine_v14_bundle.json`, `OLD_BASE`
means `$J/before/bundle/bundle_v14.json`. They are never written again.

### 1. Pass rules, committed on their own

Write `v14/job10g/PASS_RULES.md` exactly as in "Pass rules". Commit only that file and push. Every commit in this job
carries the attribution lines as a second `-m`, as below; if your session gives you different attribution lines, use
yours.

```
git add v14/job10g/PASS_RULES.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10g: pass rules, written before any piece 6 number is fitted or read" \
  -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01T2gZh9yUkAsmCixxGwMJne"
git pull --rebase origin feat/v14-partner && git push origin feat/v14-partner
```

### 2. The bundle code (committed before any build; not pushed yet)

Make the changes of "A" (except `setups.py`) and "C": `v14/bundle/build.py`, `v14/bundle/test_bundle.py`,
`v14/bundle/fixtures_job3.py`, `v14/bundle/sources.py`. Write:
- `v14/job10g/bundle_diff.py <old> <new>`: loads two bundle files and prints one line per top-level field, `same` or
  `differs`, comparing canonical JSON text (`canonical`, `v14/bundle/build.py:856-857`); inside `pieces`, one line per
  key with both values printed in full (`repr`); for `setups`, `profiles`, `doors` (when present) also the row counts.
  Last line `ok` when the only differences are `pieces.p6_whiff` (in new only), `code_commit` and `hash`; else `FAIL`
  and the list.
- `v14/job10g/check_size.py`: sets `OMP_NUM_THREADS`, `MKL_NUM_THREADS`, `OPENBLAS_NUM_THREADS`, `NUMEXPR_NUM_THREADS`
  to `"1"` before importing numpy (as `build.py:11-12`); then in its own process `d = J.features(J.load_seasons())`,
  `k, Bcf, _, _ = J.fit_k_and_crossfit(d)`, `beta6 = J.fit_beta(Bcf, d[["x6"]].to_numpy(float), [J.WHIFF],
  d["y"].to_numpy())`. Prints: the season assertion lines; rows with `x6 == 1`, in all and by season; `beta6` in full;
  the bundle's `p6_whiff` in full (from `app/engine_v14_bundle.json`); `ok` when the two are equal (`==`), else `FAIL`;
  the points at the typical whiff rate (`J.typical_pp(beta6[0], 1.0, whiff rate)`, as in "A"); and, beside them, job 1's two
  one-season numbers read from `$PITCHIQ_DATA/fits/v14/job1/results.json` (`pieces` -> split -> `p6` -> `beta[0]` and
  `typical[0]["pp"]`). No verdict words.

**Before you edit any file in this step**, run `git pull --rebase origin feat/v14-partner` (git refuses to pull with
rebase over edited tracked files; untracked files in `v14/job10g/` are fine). If it brings in a commit that changes a
file step 0 hashes, PARK. Then make the changes and commit (named paths: the four `v14/bundle` files,
`v14/job10g/__init__.py`, `bundle_diff.py`, `check_size.py`):

```
git add v14/bundle/build.py v14/bundle/test_bundle.py v14/bundle/fixtures_job3.py v14/bundle/sources.py \
  v14/job10g/__init__.py v14/job10g/bundle_diff.py v14/job10g/check_size.py
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10g: bundle code for piece 6 (fit alone with job 1's code on 2022 + 2023; fixtures; bundle test)" \
  -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01T2gZh9yUkAsmCixxGwMJne"
```

**Do not push this commit
yet**: at this commit alone the bundle test expects a field the committed bundle does not have. It is pushed with the
rest in step 8. The build refuses to run from uncommitted code in `v14/bundle`, `v14/job1`, `hitter_data`,
`run_tables.py`, `v14/job10a/run.py`, `v14/job10c1/run.py` or `v14/job10c2/refit.py` (`v14/bundle/build.py:878-885`)
and records the commit it was built from.

### 3. Build the first stage twice and diff

```
python -m v14.bundle.build 2>&1 | tee "$J/build_parallel.log"      # pool_map; it also copies the first stage to the app
cp "$J/before/engine_v14_bundle.json" app/engine_v14_bundle.json   # at once: put the app's bundle back
git status --short app/                                            # must print nothing
python -m v14.bundle.build --serial 2>&1 | tee "$J/build_serial.log"   # one process, no copy
python - <<'EOF'
import json, os
p = os.path.join(os.environ["PITCHIQ_DATA"], "fits", "v14", "bundle")
a = json.load(open(os.path.join(p, "bundle_v14.json"), encoding="utf-8"))
b = json.load(open(os.path.join(p, "bundle_v14_serial.json"), encoding="utf-8"))
print("parallel", a["hash"]); print("serial  ", b["hash"]); print("ok" if a["hash"] == b["hash"] else "FAIL")
EOF
python -m v14.job10g.bundle_diff "$J/before/bundle/bundle_v14.json" "$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json" | tee v14/job10g/bundle_diff_stage1.txt
```

- Paste the season assertion lines the build prints (HS 2022 and 2023 only; Single-A 2021-2025; the MLB wild-pitch
  file is read, not rebuilt) and the "B2 beta" line with the new number.
- The diff must end `ok`. If any other field differs, PARK; do not go on.
- If the build stops with "B2 STOP RULE", PARK.

### 4. The second stage: the final bundle

Edit `v14/bundle/setups.py`: line 29 `BASE_HASH = "<the new first-stage hash>"`; docstring lines 14-15 (including the
hash on line 14) and the assert message on line 125 name the job 10g first-stage bundle. Commit only that file (the
script refuses uncommitted code). Not pushed yet. Then:

```
git add v14/bundle/setups.py
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10g: setups.py builds on the job 10g first-stage bundle (<hash, first 8>)" \
  -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01T2gZh9yUkAsmCixxGwMJne"
python -m v14.bundle.setups 2>&1 | tee "$J/setups.log"       # writes fits/v14/bundle/bundle_v14_job9.json and app/engine_v14_bundle.json
python -m v14.job10g.bundle_diff "$J/before/engine_v14_bundle.json" app/engine_v14_bundle.json | tee v14/job10g/bundle_diff.txt
cmp app/engine_v14_bundle.json "$PITCHIQ_DATA/fits/v14/bundle/bundle_v14_job9.json" && echo same file
```

The diff must end `ok`: the base, setups, profiles, doors and every other field the same; only `pieces.p6_whiff`,
`code_commit` and `hash` differ. Paste both diff files in the report.

**From here until the end of step 6 the repo is in a half-way state.** The app's bundle is new and loads, but test 8
fails until the fixtures are rebuilt (`app/engine_v14_test.js:495` compares their bundle hash) and test 13 fails until
the bench page is rebuilt (`:756`). Do not commit the app files, push or park in between without putting the old
state back.

### 5. The engine, the fixtures, the bench page

Make the engine changes of "B". Then:

```
python -m v14.bundle.fixtures_job3            # reads HS 2022 and 2023 only, through job 1's loader; paste its lines
node app/engine_v14_bench_build.js
python -m v14.job10g.check_size | tee v14/job10g/check_size.txt     # ok
python -m v14.bundle.test_bundle | tee v14/job10g/test_bundle.txt   # 0 failures
git diff --stat -- app/fixtures/engine_v14_chances.json
```

The fixtures: every case gains `late_offspeed`; `bundle_hash` changes; `expect` changes only in the cases where
`late_offspeed` is true. Check that with a few lines of Python against `$J/before/engine_v14_chances.json` and paste
the counts (cases in all, cases with `late_offspeed`, cases whose `expect` changed, cases whose `expect` changed
without `late_offspeed`: must be 0).

**Putting the old state back** (before any park from step 3 on):
```
git diff > "$J/parked_working_tree.patch"
git checkout -- app/engine_v14.js app/engine_v14_test.js app/engine_v14_bundle.json app/fixtures/engine_v14_chances.json app/engine_v14_bench.html docs/SPEC_v14_output_contract.md
cp -r "$J/before/bundle/." "$PITCHIQ_DATA/fits/v14/bundle/"
node app/engine_v14_test.js | tail -n 1       # must print ALL TESTS PASSED
```
Say in the park message that you did it, where the patch is, and that the local commits of steps 2 and 4 are not
pushed (the loop manager decides what to do with them; do not reset or force anything).

### 6. Tests

Add tests 46-52 ("Tests to add") at the end of `app/engine_v14_test.js`, before its last two lines (2083-2084), and
make the changes under "Existing tests that change". Add one header line after line 10: "// Job 10g: contract
revision 18: piece 6 (late on the fastball); test 8 logs the late fastball; tests 46-52." Do not edit the text from the
line "// ---- … the test's own random numbers" (line 59) to the line `const cnt = (s) =>` (line 159): job 10e's scripts
take their situation generator from that text (`v14/job10e/lib.js:63-67`); step 7 checks it is unchanged.

```
node app/engine_v14_test.js > v14/job10g/test_after.txt; tail -n 12 v14/job10g/test_after.txt
python tests_guard_2026.py
sha256sum app/engine.js           # the same hash as step 0
```

- `test_after.txt` must end `ALL TESTS PASSED`. Show the lines of tests 19 and 20 (with their 19.x and 20.x REPORT
  lines) from `test_before.txt` and `test_after.txt` side by side.
- If an old test fails: find the cause first. If the test pins something that is only true without piece 6, change only
  that and list the change with its reason. If test 19 or 20 fails, or you are not sure piece 6 is the cause: put the
  old state back and PARK. Never loosen a check to make it pass.
- Printed counts in old tests (for example test 38's "draw among finishers …", test 20.4's walk-option count) may move
  because chances moved. Show each such line before and after in the report; they are reported, not judged.

### 7. The read-through and the 3-0 / 3-1 run

```
node v14/job10g/compare.js --start <START> --old-engine "$J/before/engine_v14.js" --old-bundle "$J/before/engine_v14_bundle.json" \
  --engine app/engine_v14.js --bundle app/engine_v14_bundle.json
node v14/job10g/threeball.js --old-engine "$J/before/engine_v14.js" --old-bundle "$J/before/engine_v14_bundle.json" \
  --engine app/engine_v14.js --bundle app/engine_v14_bundle.json
```

Both load an engine from its file text the way `v14/job10e/lib.js:47-60` does (`lib.loadEngine(path, bundlePath,
'on')`). Each `require`s `v14/job10e/lib.js` (and compare.js also `v14/job10e/cases10e.js`) and nothing else from the
repo. Both run in one process.

**compare.js** writes `v14/job10g/readthrough.json` and `v14/READTHROUGH_job10g.md`, and nothing else.

**The 42 states are job 10e's, made exactly as `v14/job10c2/readthrough.js:23-50` makes them:** `cases10e.build(en)`
with `en` = job 10e's engine `367c4b7299d1ed2a89ae125b0bedc1c0837265e1` (`git show 367c4b72:app/engine_v14.js`, written
to a temp folder outside the repo) on its own bundle (`git show 367c4b72:app/engine_v14_bundle.json`, hash
`bf8e56d9…`; assert it). Each row's state is then called twice with seed 20261205 (`cases10e`'s `SEED`) and the row's own
coach choices: once with OLD_ENGINE and OLD_BUNDLE, once with the new engine and bundle.

Four checks, printed `ok` / `FAIL` (a `FAIL` means stop; pass rule 8):
- **(a) the old side is today's page:** the at-bat logs equal `v14/job10c2/readthrough.json`'s `at_bat` (42 of 42),
  and with OLD_ENGINE and OLD_BUNDLE all 42 rows give back that file's `call`, `spot`, `spot_source`, `among`, `label`,
  `reason_line` and `close_list` (the close-list line built as `v14/job10c2/readthrough.js:62-71` builds it).
- **(b) the generator is unchanged:** the sha256 of the test file's generator text (the slice `lib.js:64-66` takes) is
  the same in today's `app/engine_v14_test.js` and in `git show <START>:app/engine_v14_test.js`.
- **(c) no trigger, no change:** in every row where the new result's `why.pieces.late_fastball` is false, the whole new
  result equals the old one as JSON once `bundle_hash`, `code_version` and `why.pieces.late_fastball` are taken out.
- **(d) the hard rules at 3-0 and 3-1:** on the rows at 3-0 or 3-1 (rows 4, 5, 6, 7, 19, 20, 31, 32), test 1's rule,
  coach choices included (as `v14/job10c2/readthrough.js:72-88` writes it), holds on both sides.

For every row compare, old against new: **pitch, intent, spot (and its source), label (`why.setup.line`), group
(`draw.among`), reason line, and the close list** (each close call's pitch and intent, its marks finishes / missed /
starts, and its draw chance inside the group, computed from `weight` and `lib.poolOf`). A row is **changed** if any of
these differs at all, draw chances included (compare the numbers, not rounded text). No cut-off.

`v14/READTHROUGH_job10g.md`, for Drew:
- First line: "Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong." Then:
  the two engine file hashes and code versions, the two bundle hashes, the seed, `p6_whiff`, and one sentence: "The
  at-bat logs are job 10e's (made by job 10e's engine on the bundle before the refit, as in jobs 10d and 10c part 2); in
  a real game the new engine's at-bats could unfold differently."
- One table of all 42 rows: the count; whether the piece applied (this at-bat's last pitch, its kind and result);
  `same`, or what changed (call / spot / label / group / reason line / close list members or marks / draw chances only).
- Then **every changed row in full, old and new side by side**: the row's title and words; this at-bat's log; the call
  with spot; the label; the group; the whole close list with marks and chances; the reason line; and, for each off-speed
  pitch in the arsenal, its whiff chance for intent strike old and new (`explain(...).chances_pre_intent[3]`).
- The rows at 3-0 and 3-1 with their call old and new, and check (d)'s result.
- If no row changed, say "None", and still list the rows where the piece applied.
- Any remark you add is one plain sentence marked "proposed".

**threeball.js** writes `v14/job10g/threeball.json` and `v14/job10g/threeball.md`, and nothing else. As
`v14/job10c2/threeball.js:36-65`: the test file's generator (`lib.GEN`), `r = rngFrom(20261207)`, one stream; situations
that are over are skipped; a situation is kept only if its own count is 3-0 or 3-1, until 2,000 at each. Each is called
with its own generated seed and no coach choices, once with OLD_ENGINE and OLD_BUNDLE and once with the new engine and
bundle. Two checks, printed `ok` / `FAIL` (pass rule 9):
- **(a)** the hard rules on all 8,000 calls: intent strike, spot null;
- **(b)** in every kept situation where the new result's `why.pieces.late_fastball` is false, the new result equals the
  old one as JSON once `bundle_hash`, `code_version` and `why.pieces.late_fastball` are taken out.
Reported, not judged: per count, in how many situations the trigger held, how many calls changed pitch, intent or spot
(by old call -> new call, app kind and intent), and how many kept the call but changed the close list or group.

### 8. Papers, report, commit, push

- The contract: the edits of "D". `v14/bundle/SOURCES.md`: change the `pieces` row (line 15) by hand to match
  `sources.py`, and add a section "Job 10g (contract revision 18): `pieces.p6_whiff`" like the job 10c part 2 one
  (lines 38-48): what was rebuilt, the new first-stage and final hashes and their code commits, "`p6_whiff` added; every
  other field unchanged (v14/job10g/bundle_diff_stage1.txt, bundle_diff.txt)", and that the final bundle file is still
  named `bundle_v14_job9.json`.
- Write `v14/REPORT_job10g.md` (below). **If your tool refuses to write the report file, return the full report text in
  your reply** (the loop manager writes it from your text), and say so.

```
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
  app/fixtures/engine_v14_chances.json docs/SPEC_v14_output_contract.md app/engine.js v14/bundle/build.py \
  v14/bundle/setups.py v14/job1/run.py v14/job10c2/refit.py v14/job10c2/readthrough.json | tee v14/job10g/hashes_after.txt
diff v14/job10g/hashes_before.txt v14/job10g/hashes_after.txt     # engine.js, run.py, refit.py, job 10c2's readthrough.json: same
git add v14/job10g v14/REPORT_job10g.md v14/READTHROUGH_job10g.md v14/bundle/SOURCES.md docs/SPEC_v14_output_contract.md \
  app/engine_v14.js app/engine_v14_test.js app/engine_v14_bundle.json app/fixtures/engine_v14_chances.json app/engine_v14_bench.html
git status --short      # nothing else staged and no edited tracked file left; leave v14/loop/ and other docs/PROMPT_* files alone
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10g: late on the fastball (piece 6) in the engine at job 1's measured size - next pitch after a fastball swing-and-miss or foul, same at-bat; contract rev 18; bundle <new hash, first 8>; tests 46-52; read-through on job 10e's states" \
  -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01T2gZh9yUkAsmCixxGwMJne"
git fetch origin && git log --oneline --stat HEAD..origin/feat/v14-partner
```

- **Check the incoming commits first, before any pull.** If `git log HEAD..origin/feat/v14-partner` shows incoming
  commits that touch any file this job changes or the build reads (`app/`, `docs/SPEC_v14_output_contract.md`,
  `v14/bundle/`, `v14/job1/`, `hitter_data/`, `run_tables.py`, `v14/job10a/run.py`, `v14/job10c1/run.py`,
  `v14/job10c2/refit.py`, `v14/job10c2/readthrough.json`, `v14/job10e/`, `v14/job9/cases.js` (read by `cases10e.js`)
  and `v14/job8/setups_measured.json` (read by `setups.py:26`)): do not pull; PARK.
- Otherwise pull and push (the commit above leaves no edited tracked file, so the rebase can run):

```
git pull --rebase origin feat/v14-partner
git push origin feat/v14-partner
```

- If incoming commits touch only other files (for example `v14/loop/`, `docs/PROMPT_*`, job 10c part 2's report), the
  rebase rewrites the ids of your step 2 and step 4 commits, and the bundle's `code_commit` would name commits that are
  not on the branch. Then, before pushing, **rebuild from the rebased commits** as job 10c part 2 did: step 3 (both
  builds; then put the app's bundle back with `git checkout -- app/engine_v14_bundle.json`, since the committed copy is
  now the new bundle; `git status --short app/` must print nothing; diff against OLD_BASE), step 4 (a new `BASE_HASH` commit on `setups.py`, the
  setups build, diff against OLD_BUNDLE), step 5's fixtures, bench, `check_size` and `test_bundle`, step 6's test run,
  and step 7's two scripts. Results must be the same except `code_commit` and the two bundle hashes (and the fixtures'
  and bench page's bundle hash). Commit them by name ("V1.4 job 10g: bundle rebuilt after the rebase (code_commit on the
  branch); fixtures, bench, tests, read-through and 3-0/3-1 run re-run"; second `-m` with the attribution lines; leave no
  edited tracked file), then fetch, check the incoming commits as above, pull with rebase and push again, the same way. Say in the report that it happened and which commit message names a superseded bundle hash.
- Never force. Paste `git log --oneline -8` and the push output in your reply.

## Existing tests that change (only these; list each in the report with its reason)

1. **Test 8** (`app/engine_v14_test.js:493-517`), one added line after line 508: when a fixture case has
   `late_offspeed`, push `logEntry('p-other', 'h1', 'Q', 'FB', 'foul')` as the last log entry. Reason: the fixtures now
   carry job 1's piece 6, and the engine can only see it through the log. That entry is by another pitcher and is a
   foul, so it changes neither piece 2 (another pitcher's pitch) nor piece 4 (not a miss); it comes after the
   `missed_before` entry, so it is the at-bat's last pitch. The 1e-12 bound stays.
2. **`v14/bundle/test_bundle.py:121`**: the `pieces` keys. Reason: the new field.
3. Any other old test: only if it fails because of piece 6, changed only where it pins the old arithmetic, each listed
   with the failing line and the reason. Tests 19 and 20 are never edited.

## Tests to add (`app/engine_v14_test.js`, numbered after the current last test, 45)

Use the file's own helpers (`sit` line 109, `logEntry` 110, `E.explain`, `maxDiff` 435, `fixtureBundle` 1175,
`rngFrom` 60, `randomSituation` 118, `gen38` 1711). A three-piece hand formula: copy `shiftByHand` (line 425) as
`shiftByHand3(P, x2, x4, x6)` with the whiff shift `b4 * x4 + b6 * x6`. In tests 46-48 the pitcher (`p1`) has a
fastball, a sinker, a cutter, a slider, a curveball and a changeup; the hitter is `h1`.

46. **It applies on the next pitch after a fastball swing-and-miss or foul, same at-bat.** Log = one entry, a fastball
    to `h1` with result `whiff`; then the same with `foul`. For the slider, the curveball and the changeup: `x6 === 1`
    and `chances_pre_intent` equals `shiftByHand3(chances_pulled, x2, x4, 1)` within 1e-15. For the fastball, the
    sinker and the cutter as the call: `x6 === 0`. The same with a sinker and with a cutter as the pitch before (a sinker
    and a cutter are fastballs in the math). The same when the pitch before was thrown by another of our pitchers
    (`p2`). The same when earlier pitches of this at-bat came first (ball, called strike, then the fastball foul).
    `why.pieces.late_fastball === true` in `call_v14`'s result.
47. **And at no other time.** `x6 === 0` for every arsenal pitch, `chances_pre_intent` equals the two-piece
    `shiftByHand` within 1e-15, and `why.pieces.late_fastball === false`, when: the log is empty; the pitch before was a
    fastball `called`; a fastball `ball`; a fastball `inplay`; a slider `whiff`; a curveball `foul`; a changeup
    `whiff`; **two pitches later** (fastball `whiff`, then a curveball `ball`, then the call); **the next at-bat**
    (fastball `foul` to `h1`, then three pitches to `h2`, then `h1` again with no pitch yet in his new at-bat);
    **another hitter** (the log's last entry is a fastball `whiff` to `h2`, and `h1` is up).
48. **With the missed-pitch piece on the same pitch.** Log: a slider `whiff` to `h1`, then a fastball `foul` to `h1`.
    For the slider: `x4 === 1`, `x6 === 1`, and `chances_pre_intent` equals `shiftByHand3(chances_pulled, x2, 1, 1)`
    within 1e-15 (the two whiff shifts add before the one rescale). For the curveball: `x4 === 0`, `x6 === 1`. For the
    fastball: `x6 === 0`. Report (not judged): the draw's group and label for this situation with the real bundle and
    with `p6_whiff` set to 0 (`fixtureBundle`).
49. **Its size is the bundle's number, and only the bundle's.** In test 46's first case, for the slider (there
    `x2 = 0` and `x4 = 0`): undo the rescale (`T = chances_pulled[0] / chances_pre_intent[0]`) and check
    `logit(chances_pre_intent[3] * T) - logit(chances_pulled[3])` equals `B.pieces.p6_whiff` within 1e-12, and every
    other outcome times `T` equals its pulled chance within 1e-15. With a bundle whose `p6_whiff` is doubled
    (`fixtureBundle`), the same quantity is twice the number. A bundle with `p6_whiff` removed, or set to a string, is
    refused with an error that names `p6_whiff`. (Test 8, changed above, is the other half: on real HS rows the engine's
    chances equal job 1's own `shifted` with the three bundle numbers.)
50. **No new words, and the tap still moves nothing.** In test 46's cases (the piece applies, the tap is not set):
    `why.line`, `why.setup.line` and every entry of `why.notes` do not match `/late on the fastball/i`. With
    `hitter.taps.late_fastball` true against false, on 200 situations from `gen38` (`rngFrom(20261214)`) and on test
    46's first case: `values`, `draw` and `call` are identical, `why.pieces.late_fastball` is identical, and the only
    difference in the result is the tap's note in `why.notes`.
51. **With the number at zero, piece 6 is gone (no outside file).** `Z` = the bundle with `p6_whiff = 0`
    (`fixtureBundle`). Over 20,000 draws of `gen38` with `rngFrom(20261209)` (test 38's situations, tags and aims;
    skip the nulls): for every arsenal pitch, `explain(s, Z, …).chances_pre_intent` equals the two-piece `shiftByHand`
    of its `chances_pulled` within 1e-15; and in every situation where `late_fastball` is false, `call_v14` with the
    real bundle equals `call_v14` with `Z` as JSON once `bundle_hash` is taken out. Report (not judged): in how many
    situations the trigger held, and in how many of those the call (pitch or intent) differs between the real bundle
    and `Z`.
52. **With the number at zero, the engine is the old engine exactly.** Old engine text = `git show
    <START>:app/engine_v14.js`, old bundle text = `git show <START>:app/engine_v14_bundle.json` (through
    `spawnSync('git', …)`, imported at line 23; write START's full commit id in the test); assert their sha256 are the
    two full hashes in `hashes_before.txt` (`c9d050e1…60a2` and `58632a42…d44f` if step 0 matched); load the old engine
    from its text as lines 1136-1138 do. Over test 1's 20,000 random situations (`rngFrom(20261205)`, skipped as lines
    1144-1146 skip them) and the 20,000 `gen38` draws of test 51: `JSON.stringify` of the new engine's result with `Z`
    equals the old engine's result with the old bundle, once `bundle_hash`, `code_version` and
    `why.pieces.late_fastball` are taken out of both and `diag` is left as it is. For the called pitch, `explain`'s
    output is equal too once `x6` is taken out. Put this comment on the test: "Pins job 10g to the engine before it. A
    later job that changes calls on purpose retires this test, with that reason."

Serial against parallel: the only parallel work is the first-stage build; pass rule 2 compares it with the serial build.
The engine tests, the fixtures, `check_size.py`, `compare.js` and `threeball.js` each run in one process.

## Run time

Guard: seconds. First-stage build: about 30 seconds parallel and about 60 seconds serial before this job (the slowest
task, B1B2, took 26 s and 21 s: `$PITCHIQ_DATA/fits/v14/bundle/parts/B.json` and `B_serial.json`, `seconds`); one more
`fit_beta` adds well under a minute. `setups.py`: seconds. `fixtures_job3`, `check_size.py` and `test_bundle` (each
loads HS 2022-2023): a few minutes each. Engine tests: a few minutes a run; tests 51 and 52 alone add about 250,000-300,000 engine
calls (`call_v14` and `explain`), so allow several minutes more (two full runs, plus runs while you work). `compare.js` and `threeball.js`: a minute or
two each. Whole job: about an hour of wall time, more if the end-of-job rebuild is needed; no single step near an hour.
**If any one step runs past one hour of compute, stop and PARK.**

## The report: `v14/REPORT_job10g.md`

Plain words. Short. Answer first. Nothing is called done, checked or verified unless its command ran in this session and
its output is pasted. No number is called good or bad. A reader who knows baseball but not statistics should be able to
follow section 1.

First lines: START; old and new bundle hash (first stage and final); old and new engine file hash; "this is job 10d's
engine (contract revision 17) on job 10c part 2's refit bundle, plus piece 6 (contract revision 18)".

1. **The answer**, at most ten lines: what went in, in one sentence (after a fastball the hitter swung through or
   fouled, the next pitch of that at-bat, if it is a curveball, slider or changeup, gets a slightly lower chance of a
   swing and miss); the number in the bundle and what it is in points at the typical whiff rate, beside job 1's two
   one-season numbers (-0.130 / -1.03 points, -0.125 / -0.98 points); how many of the 42 read-through rows had the
   piece apply and how many changed, by row number; the 3-0 / 3-1 run's counts; where Drew reads them; test 51's two
   counts.
2. **What changed in the calls:** the table from `v14/READTHROUGH_job10g.md`, and the 3-0 / 3-1 rows and paired-run
   table from `threeball.md`.
3. **How it was done**, short, with file and line: where the number comes from (`task_b12`, job 1's `fit_beta`, alone,
   both seasons, on job 1's pooled model B; E1 quoted); how the engine knows from the log; how it adds to piece 4; the
   rows with `x6 == 1` by season. The HS reads (first-stage build, fixtures, `check_size.py`, bundle test: 2022 and 2023
   only; paste their season lines); nothing after 2023.
4. **Proof:** the guard output; the parallel-against-serial hashes; `bundle_diff_stage1.txt` and `bundle_diff.txt`;
   `check_size.txt`; `test_bundle.txt`'s last line; the fixtures counts; the last lines of `test_before.txt` and
   `test_after.txt` with tests 19 and 20 side by side and the lines of tests 46-52; `hashes_before.txt` against
   `hashes_after.txt`; the four `ok` lines of `compare.js` and the two of `threeball.js`.
5. **Existing files changed**, each with its reason: `build.py`, `setups.py` (`BASE_HASH`, docstring, assert message),
   `test_bundle.py`, `fixtures_job3.py`, `sources.py`, `SOURCES.md`; the engine (each place, with line); test 8 and any
   other old test (with the reason, or "none"); the contract sections; the bundle, fixtures and bench page.
6. **Anything not done exactly as written, and lines now out of date elsewhere** (not edited by this job): the spec's
   section 2 bullet at line 63 ("Open for Drew: piece 6 …"), section 3 rows 6 and 7 (lines 98-99), section 7a (line
   159); the plan's line 48 (`docs/PLAN_v14_partner_engine_2026-12-02.md`, the piece 6 question); the draft prompts of
   jobs 10f and 10h, whose starting hashes, engine line numbers and test numbers are from before this job; job 10c part
   2's and job 10d's scripts, which check the engine against their own START and would now refuse.
7. **Decided by the loop:** the planner's list above, then your own choices of that kind (what was open, what you chose,
   why it is the closest to the existing code and contract, file and line).
8. **For Drew to look at:** plain facts he may not expect, no verdicts. At least:
   - the sign: the piece lowers the off-speed pitch's swing-and-miss chance after a late fastball (it leans toward
     staying hard), as he ruled (E1);
   - after a fastball **swing-and-miss**, piece 4 (back to the pitch he missed) raises the fastball's whiff chance on the
     same next pitch where piece 6 lowers the off-speed pitches': both lean the same way; job 1 measured each alone. After
     a fastball **foul**, only piece 6 acts, and the missed-pitch group is not involved;
   - the setups for an off-speed pitch after a fastball (setups 1, 2, 3 and the setup 6 kind pairs) still apply on the
     same pitch; job 8 measured them with pieces 2 and 4 in its fit and without piece 6 (`v14/job8/run.py:540-560`,
     `:794`), so the two were not sized together;
   - the piece can apply at 3-1 (after a fastball swing at 3-0, or a fastball foul at 3-1) but, when the log adds up to
     the count, never at 3-0 (the pitch before a 3-0 call is a ball); the paired run shows what it does there;
   - the coach's "late on the fastball" tap is still a note only;
   - a pitch from another of our pitchers counts as the pitch before (as in job 1's data);
   - "this at-bat" is the run of log entries with the same `hitter_id` (the contract's rule, 3.2 step 5). It differs
     from job 1's plate appearance only when a third out is made on the bases during his at-bat and he leads off the
     next inning; there the trigger can carry over to his first pitch of the new inning;
   - anything in the changed rows that bears on one of his ideas, next to the idea.

## Output

Return to the loop manager: the commit hashes; the new first-stage and final bundle hashes; `p6_whiff` in full and its
points; the last line of the engine test run and the lines of tests 46-52; the `ok` lines of `bundle_diff.py`,
`check_size.py`, `compare.js` and `threeball.js`; the list of read-through rows where the piece applied and the rows
that changed, with old and new call; the 3-0 / 3-1 counts; test 51's two counts; the "Decided by the loop" list; and
anything for Drew. If the report file could not be written, the full report text. If you parked, return only the PARK
message (question, options, what each changes in the calls, evidence with file and line, your recommendation marked as
your own), and say which files are modified and uncommitted, which commits are local and not pushed, and that the old
state is back in place.

## Changes from the draft (planner, Dec 8, checked at 27163f78)

1. E1 is ruled ("fit alone on 2022 and 2023 together; the sign is as measured"): the DRAFT banner and the [E1] marks are
   gone; the sign is now a pass rule (5) as well as a park condition.
2. E2 decided by the loop: contract revision 18 (job 10d holds 17 on the branch), not "revision 16 plus job 10g".
3. Every line number re-checked and moved where jobs 10d and 10c part 2 moved it (engine: `piece_inputs` 408-431,
   `pitch_chances` 458-485 with the shift at 477, `setup_context` 761-768, tap note 1230, `why.pieces` 1261, `explain`'s
   x2/x4 1292; `build.py`: `JOB1` 52-53, `task_b12` 88-110, beta line 96, `canonical` 856-857, `code_commit` 878-885,
   `assemble` 899, stop rule 941-950, main's print 1004; `setups.py`: `BASE_HASH` 29, assert 125; fixtures 96, 137-138;
   test file: test 8's line 508, hash checks 495 and 756, `shiftByHand` 425, `fixtureBundle` 1175, old-engine load
   1136-1138; contract: step 3 at 140, 4.5 at 341, section 5 at 366, section 6 at 441).
4. Step 0's expected hashes are today's (engine `c9d050e1…`, bundle `eb1b64ac…` / file `58632a42…`, first stage
   `606eb104…`, test file `3eed7185…`, `build.py` `88c47ce9…`, `setups.py` `1fc711e5…`); `v14/job10c2/refit.py` (now
   read by the build) and job 10c part 2's `readthrough.json` were added to the hash list.
5. New tests renumbered 39-45 -> 46-52 (job 10d added 39-45); tests 51-52 use `gen38`; test 52 pins START instead of
   `ef3c317a`; test 51's hand-formula check is within 1e-15 like test 7 (test 52 stays exact).
6. `--no-app` dropped: put the app's bundle back from the backup after the parallel build (job 10c part 2's way).
7. `setups.py` also needs its assert message (line 125) changed, and the docstring is lines 14-15.
8. The read-through's old side is now checked against `v14/job10c2/readthrough.json` (today's engine and bundle), and the
   42 states are made by job 10e's engine `367c4b72` on bundle `bf8e56d9…`, as jobs 10d and 10c part 2 made them (the
   draft made them with the old engine at HEAD and checked against job 10e's pre-10d page, which no longer matches).
9. Added the 3-0 / 3-1 checks: compare.js check (d) on the eight read-through rows at those counts, and
   `v14/job10g/threeball.js` (job 10c part 2's paired run, old engine and bundle against new) with pass rule 9.
10. Added an explicit "Hard limits" section, the "Decided by the loop" list and report section, the round-2 park rule,
    and "return the full report text if the report file cannot be written".
11. Push: `git pull --rebase` then `git push`; if the rebase rewrites the bundle commits, rebuild from the rebased
    commits (job 10c part 2's way) instead of the draft's "say so, do not rebuild"; incoming commits touching this job's
    files -> PARK.
12. `check_size.py` sets the thread variables to 1, as the build does, so its fit can equal the bundle's exactly.
13. The fit uses job 1's pooled model B, not the refit table (Drew's A1 keeps `pieces` on the pooled table); said where
    the number comes from.
14. "Do not run" list extended to job 10c part 2's and job 10d's scripts and to `v14.bundle.sources`; "Putting the old
    state back" also restores the contract.
15. Test 47 adds a fastball `inplay` as a no-trigger case; test 48's group/label comparison is reported, not asserted;
    the report's "For Drew" list adds the 3-1 / 3-0 fact and the foul-only case.
16. After the independent check (Dec 8): step 2's pull moved to before any edit (git refuses to pull with rebase over
    edited tracked files; this repo has no autostash), with a PARK if it brings in a change to a step 0 file; the step 8
    rebuild puts the app's bundle back with `git checkout -- app/engine_v14_bundle.json` (the committed copy is then the
    new bundle, not the backup); step 8 checks the incoming commits before the pull, and its list adds
    `v14/job9/cases.js` and `v14/job8/setups_measured.json`; every example commit shows the attribution lines as a
    second `-m`; the contract's expected sha256 added to step 0; `main`'s stop-rule call is line 977 and the contract's
    refit paragraph runs 414-418; `setups.py`'s docstring hash (line 14) changes too; the "pass rule fails" park
    condition now allows only fixes to your own checking scripts; the stop rule on `p6_whiff` listed as loop decision 8;
    "For Drew" adds where "this at-bat" differs from job 1's plate appearance; `check_size.py` uses
    `typical_pp(beta6[0], ...)`; run time for tests 51-52 is about 250,000-300,000 engine calls; note that `3fe7d0bf`
    also added `v14/job10c2/allcounts.js` and `.txt`.
