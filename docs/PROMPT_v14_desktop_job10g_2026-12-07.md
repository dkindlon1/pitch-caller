# Prompt: V1.4 job 10g, late on the fastball: piece 6 goes into the engine at the size job 1 measured (bundle + engine change), then a read-through on job 10e's rows

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

**DRAFT. One choice in this prompt is not settled by Drew's rulings. It is marked [E1] where it sits and the prompt is
written for the planner's recommended option. Do not build until the loop manager says it is ruled. If the mark below
still says "open", PARK on it. A second mark, [E2], is a naming matter only (no number, no call); the loop manager may
change it before the build.**

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first. This job was planned at `ef3c317a`; every
`file:line` below is from that commit. Run `git rev-parse HEAD` and give the HEAD you started from in the report's
first lines. Set `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell. Run every command from `C:/dev/pc-v14`
(Git Bash syntax).

You know nothing about this project yet. Read these first, in this order:
1. `v14/loop/RULINGS.md` (Drew's rulings; Drew owns the project; never contradict or extend them).
2. `v14/loop/HARD_LIMITS.md` (limits for every job, and when to park).
3. `v14/REPORT_job1.md`: the piece table under "Answers" 2, "Why each failed piece failed", and section 0 ("Pieces",
   "Pass rule"). `v14/job1/run.py` lines 74-123 (`features`), 205-236 (`folds`, `fit_k_and_crossfit`), 255-281
   (`shifted`, `fit_beta`, `typical_pp`), 323-369 (`task_piece`).
4. `docs/SPEC_v14_output_contract.md` (the contract, revision 16): sections 2.1, 3.1, 3.2 (steps 3 and 5), 4.5,
   section 5 (the `pieces` line, 367), section 6 (the `why.pieces` line, 427).
5. `v14/bundle/build.py` lines 51-52, 87-108, 876-906, 938-1006; `v14/bundle/setups.py` lines 22-31, 118-126, 201-218;
   `v14/bundle/test_bundle.py` line 121; `v14/bundle/fixtures_job3.py` (all); `v14/bundle/SOURCES.md`.
6. `app/engine_v14.js` lines 1-31, 192-208, 404-482, 757-763, 1215-1218, 1238-1258, 1262-1289. **Not** `app/engine.js`:
   that is V1.3; this job never touches or reads it.
7. `app/engine_v14_test.js` lines 19-55, 92-160, 421-514 (tests 7 and 8), 933-945 (test 19's header), 1136-1143,
   1174-1189, 1689-1730.
8. `v14/job10e/lib.js`, `v14/job10e/cases10e.js`, `v14/job10e/readthrough.js` (read it, **never run it**),
   `v14/READTHROUGH_job10e.md` (top), `v14/loop/OPEN_MINORS.md` item 2.

## Why

Drew's words for this job: **"Late on the fastball, at the size job 1 measured."**

His ruling (`v14/loop/RULINGS.md:14-15`): "Late on the fastball lasts exactly as job 1 measured it: the next pitch
after a fastball swing-and-miss or foul, same at-bat."

**What "late on the fastball" is, in job 1's code.** Job 1 (Dec 4) measured which pieces of pitching logic forecast
HS pitch outcomes better. This one is piece 6.
- **The trigger** (`v14/job1/run.py:97-103`): the pitch before this one, **in the same at-bat** (same game and same
  plate appearance, line 97-98), was a **fastball** (`prev_t == 1`) that the hitter **swung through or fouled**
  (`prev_y` is `WHIFF` or `FOUL`). Nothing else: no count condition, no condition on who threw it.
- **The window**: that one next pitch. The flag is rebuilt from the pitch before, every pitch, so it never carries to
  a second pitch, another at-bat or another hitter.
- **Which next pitches** (`run.py:104`): only when this pitch is a **curveball, slider or change-up**
  (`t6` in 2, 3, 4). A fastball after the late fastball gets nothing. `x6` is 1 in that case, else 0.
- **Which outcome** (`run.py:47`): one number, on **swing and miss** only. It is added to the log-odds of the whiff
  chance and the six chances are then divided by their sum (`shifted`, `run.py:255-265`).
- **The measured size** (`v14/REPORT_job1.md`, piece table, row 6): fitted on 2022, the number is **-0.130** (the whiff
  chance moves **-1.03** points at the typical whiff rate); fitted on 2023, **-0.125** (**-0.98** points). The full
  numbers are in `$PITCHIQ_DATA/fits/v14/job1/results.json` under `pieces` -> split -> `p6` -> `beta` (outside git).
  **The sign is negative in both seasons:** after the hitter was late on a fastball, an off-speed pitch next got
  slightly *fewer* swings and misses. So the piece leans the engine a little toward staying hard, which is Drew's idea
  for this piece ("late on the fastball: stay hard", spec section 3, row 6).
- **Why it was kept out**: job 1 judged each piece by a rule written beforehand. Piece 6 passed rule 1 (it forecast
  better in both seasons) and rule 2 (same sign, similar size). It failed rule 3, "at least 1 point", in one season
  only: -0.98 against 1.00. Job 1 left the bar to Drew. **Drew has now ruled: it goes in at its measured size.** This
  job does not judge the piece again and sets no new bar.

**How pieces get into the engine today.** Two pieces are in: piece 2 (what's working today, on the ball chance) and
piece 4 (back to the pitch he missed, on the whiff chance).
- The bundle's first stage, `python -m v14.bundle.build`, runs job 1's own code on HS 2022 and 2023 together
  (`task_b12`, `v14/bundle/build.py:87-108`) and stores `pieces: { p2_ball, p4_whiff }` (`:896`).
- A second stage, `python -m v14.bundle.setups`, adds the setups on top (it checks the first stage's hash,
  `v14/bundle/setups.py:28`, `:124`) and writes `app/engine_v14_bundle.json`.
- The engine reads the game log in `piece_inputs` (`app/engine_v14.js:407-428`) and applies both shifts in
  `pitch_chances` (`:470-479`), before the chase step and the setups.

What is missing today, one line: the engine has no piece 6; the only "late" thing it knows is a coach tap that adds a
note and moves no number (`app/engine_v14.js:1216`, contract 4.5).

## What we don't want

- **No judging of the piece and no new bar.** No rescaling, no cap, no floor, no new threshold, no wider or narrower
  window, no extra condition (count, pitcher, inning). The piece is job 1's definition and job 1's measurement.
- **Nothing else in the bundle changes.** `p2_ball` and `p4_whiff` keep the same numbers, digit for digit. Every other
  field is the same. The only differences are the new `pieces.p6_whiff`, `code_commit` and `hash` (step 4 proves it).
- **Nothing else in the engine changes.** No new group in the draw, no new label sentence, no new reason-line words,
  no change to the missed-pitch group, the setups, the spots or the walk option. The coach tap `late_fastball` stays a
  note only and still moves no number (contract 4.5): the measured piece reads the game log, not the tap.
- **No judging by you.** You report numbers. You do not call a number good or bad, and you do not grade a read-through
  row: only Drew grades; every remark is marked "proposed".
- No HS data after 2023, no snapshot or archive file. Nothing touches `main`, tags, production, Supabase or
  `app/engine.js`.
- No `git add -A`. The folder `v14/loop/` belongs to the loop manager: do not add, edit or commit it. No force-push.
- No player id, pitcher id or game id in any file that goes into git.
- **Do not run `v14/job10e/readthrough.js`**: it always writes `v14/READTHROUGH_job10e.md` (line 148) and would
  overwrite job 10e's page. Do not run `games.js`, `tables.js`, `atbats.js` or `selfcheck.js` either: this job does
  not re-measure job 10e's numbers. `require` only `v14/job10e/lib.js` and `v14/job10e/cases10e.js`. Do not run or
  `require` `v14/job9c/readthrough.js`, `predictability.js` or `tilt.js`: they overwrite job 9c's files when loaded.
- Do not edit `v14/job1/`. Do not edit the spec (`docs/SPEC_v14_frozen_standard_2026-12-02.md`) or the plan; list their
  lines that are now out of date in the report (section 6) for the loop manager.

## The one change, exactly

### A. The number in the bundle

**[E1, open; written for the planner's recommended option]** Job 1 measured piece 6 twice (once per fit season) and
never as one number. The bundle needs one number. This prompt uses: **job 1's own fit of piece 6 alone, on HS 2022 and
2023 together**, the way the first stage already makes every HS number. Exactly:

In `task_b12` (`v14/bundle/build.py:87-108`), after the existing `beta` line (94), with the same `d`, `Bcf` and `y`:

```
beta6 = J.fit_beta(Bcf, d[["x6"]].to_numpy(float), [J.WHIFF], y)
pp6 = float(J.typical_pp(beta6[0], 1.0, float((y == J.WHIFF).mean())))
```

- `d = J.features(J.load_seasons())` already holds `x6` (`v14/job1/run.py:103-104`). `Bcf` is job 1's cross-fitted
  model B (`fit_k_and_crossfit`, `run.py:213-236`). `fit_beta` is job 1's fit (`run.py:272-276`). This is the same call
  job 1's `task_piece` makes for piece 6 (`run.py:342`, with `feats=[("x6", WHIFF)]`, `run.py:47`), on two seasons
  instead of one.
- **The existing line 94 is not touched.** `p2_ball` and `p4_whiff` still come from their own joint fit of x2 and x4.
  Piece 6 is not put into that fit.
- `task_b12` returns two more things: `beta6=float(beta6[0])` and, inside `typical_pp`, `p6_whiff=pp6`. Also
  `x6_rows`: how many rows have `x6 == 1`, in all and by season.
- `assemble` (`build.py:896`): `pieces=dict(p2_ball=..., p4_whiff=..., p6_whiff=float(r12["beta6"]))`.
- `JOB1` (`build.py:51-52`) gains `beta6={1: -0.130, 2: -0.125}` with the comment "REPORT_job1.md, piece 6 alone".
  The build's existing stop rule (`stop_rule_b2`, `build.py:938-947`: same sign as job 1 in each season, and not
  different from it by more than half) is applied to `p6_whiff` against those two numbers, with the same two tests and
  no other. This is the rule the build already uses to catch a broken fit of pieces 2 and 4; it is not a bar on the
  piece. If it stops the build, PARK.
- `main` prints the new number next to the other two (`build.py:1001`).
- One switch: `python -m v14.bundle.build --no-app` builds as usual but does **not** copy the first-stage bundle to
  `app/engine_v14_bundle.json` (`build.py:994-997`). The first-stage bundle has no setups, and the engine refuses a
  bundle with no setups (`app/engine_v14.js:196-198`). **This job always builds with `--no-app`**, so the app's bundle
  is never left unloadable. (`--serial` never copies.)

The first stage is rebuilt, so its hash changes. `BASE_HASH` in `v14/bundle/setups.py:28` (today `1c1d1a16…2393`)
changes to the new first-stage hash, and the docstring line 14 says the base bundle is the job 10g bundle. Nothing
else in `setups.py` changes. `python -m v14.bundle.setups` then writes the final bundle.

Also changed, each because the new field requires it:
- `v14/bundle/test_bundle.py:121`: the `pieces` keys are exactly `p2_ball`, `p4_whiff`, `p6_whiff`.
- `v14/bundle/fixtures_job3.py`: see "C" below.
- `v14/bundle/sources.py:37`: the `pieces` row says "x2 → ball and x4 → whiff fitted together (as C-all); x6 → whiff
  fitted alone (job 10g)". Do **not** run `python -m v14.bundle.sources` (it rewrites `SOURCES.md` and would drop the
  hand-written job 9 section); edit `v14/bundle/SOURCES.md` by hand in step 8.

### B. The engine (`app/engine_v14.js`)

1. **Reading the log** (`piece_inputs`, lines 407-428). Add one yes/no, `late`:
   - **This at-bat** = the run of `game_log` entries at the end of the log with the current `hitter_id`. This is the
     contract's own definition (3.2 step 5, first bullet) and what `setup_context` does at lines 758-763. Use the same
     rule; do not write a different one.
   - `late` is true when this at-bat has at least one entry, and its **last** entry has `HS_KIND[e.kind] === 'Fastball'`
     (so FB, SI and FC, contract 3.1 and `app/engine_v14.js:23`) and `e.result` is `'whiff'` or `'foul'`.
   - **No pitcher condition**: the last entry counts whoever of our pitchers threw it, as in job 1
     (`v14/job1/run.py:97-103` has none) and as piece 4 already does (contract 3.2 step 3). This is different from the
     setups' "pitch before", which must be by the current pitcher; do not reuse `sctx.prev` for this.
   - No count condition: it holds whether or not the logged pitches add up to the count (job 1 has no such condition;
     only setups 7 and 9 use the replayed count).
   - The log already has everything needed: `hitter_id`, `kind` and `result` are required in every entry
     (`app/engine_v14.js:308-310`). No new input field.
2. **Applying it** (`pitch_chances`, lines 470-479). `x6 = 1` when `pin.late` is true **and** the pitch's HS kind `t`
   is `Curveball`, `Slider` or `Change-Up`; else 0. The whiff shift becomes
   `b.pieces.p4_whiff * x4 + b.pieces.p6_whiff * x6`: the two are **added on the log-odds of whiff before the one
   rescale**, which is job 1's `shifted` exactly (`v14/job1/run.py:258-265`: shifts on the same outcome add). Keep the
   clip and the single rescale as they are. Return `x6` next to `x2` and `x4` (line 480).
   - Write it so that when `x6` is 0, or the number is 0, the arithmetic is the old arithmetic bit for bit (adding
     `p6_whiff * 0` to the old sum does that). Tests 44 and 45 check it.
   - This is how the piece meets the missed-pitch piece on the same pitch: both shifts add. The missed-pitch **group**
     (which close calls the draw is made among, lines 1129-1139) is not touched; piece 6 makes no group and no label.
3. **Loading** (`load_bundle`, lines 192-208): a bundle whose `pieces.p6_whiff` is not a number is refused with a clear
   error, in the style of lines 196-200 ("bundle refused: pieces.p6_whiff missing (job 10g); rebuild it with python -m
   v14.bundle.build --no-app, then python -m v14.bundle.setups").
4. **What comes out.**
   - `explain(...)` gains `x6` beside `x2` and `x4` (line 1279).
   - `why.pieces` (line 1248) gains `late_fastball: true | false` = `pin.late` (the trigger held for this call's
     situation, whatever pitch was called).
   - **The reason line, the label, the notes and every sentence stay word for word as they are.** No new sentence.
5. **Version strings. [E2, naming only]** Job 10d (parked) has been promised "contract revision 17" by Drew. This job
   takes no revision number: line 1 of the engine says "revision 16, plus job 10g", and `CODE_VERSION` (line 18)
   becomes `'engine_v14 job10g (contract rev 16 + job 10g)'`.

### C. The fixtures (test 8: "chances match job 1's own code")

`v14/bundle/fixtures_job3.py` works out the expected chances with job 1's own imported functions. Add piece 6 there:
- line 94: `beta = [b["pieces"]["p2_ball"], b["pieces"]["p4_whiff"], b["pieces"]["p6_whiff"]]`;
- lines 135-136: `X = S[["x2", "x4", "x6"]].to_numpy(float)` and
  `P = J.shifted(PW, X, [J.BALL, J.WHIFF, J.WHIFF], beta)` (job 1's `shifted`, unchanged);
- each case gains `late_offspeed=bool(S["x6"].iloc[i] > 0)`;
- the last print line also gives "piece 6 in N"; assert N > 0.
Nothing else changes (same seed, same picked rows). The engine test then builds the log entry for such a case (see
"Existing tests that change").

### D. The contract (`docs/SPEC_v14_output_contract.md`)

- **Status line (line 3):** "revision 16, plus job 10g (late on the fastball; no new revision number, 17 is job
  10d's)". [E2]
- **3.2 step 3:** heading "Pieces 2, 4 and 6 together"; add `beta_6 × x_6` to the log-odds of `whiff` (it adds to
  piece 4's shift when both apply), still one rescale. New bullet: "**Piece 6, late on the fastball (job 10g; Drew,
  Dec 7):** x_6 = 1 if the last logged pitch of this at-bat (this at-bat as in step 5) was a fastball (FB, SI or FC)
  with result `whiff` or `foul`, from any of our pitchers, and this pitch's kind *t* is Curveball, Slider or
  Change-Up; else 0. It lasts that one pitch. Size and definition are job 1's (`v14/job1/run.py:97-104`)."
- **4.5:** add "The measured piece 6 (3.2 step 3) reads the game log. The `late_fastball` tap still moves no number."
- **Section 5 (line 367):** `pieces: { p2_ball: beta, p4_whiff: beta, p6_whiff: beta },` and one line saying how
  `p6_whiff` is made ("job 1's fit of x6 → whiff alone on HS 2022 + 2023; a bundle without it is refused").
- **Section 6 (line 427):** `pieces: { working_today: {...}, missed_before: [kind], late_fastball: bool }`.
- **Change log:** one entry at the top, "Dec 7 (job 10g, Drew): late on the fastball (piece 6) is in the math at the
  size job 1 measured: the next pitch after a fastball swing-and-miss or foul, same at-bat, off-speed pitches only,
  on the whiff chance."

## Pass rules

**This job judges no number against a bar.** Job 1 judged this piece once by its own pre-written rule; Drew then ruled
it goes in at its measured size. What must hold here is a list of yes/no facts: tests print `ok` / pass, and
identities hold (the bundle differs only where it should; the engine's shift is the bundle's number through job 1's
own `shifted`; with the number at zero the engine is the old engine). The size of the number, how many situations it
touches and how many calls or read-through rows change are **reported, not judged**.

Still, write the list first: step 1 commits `v14/job10g/PASS_RULES.md` on its own, **before** you run any fit of
piece 6, open `results.json`, build a bundle or run the new engine. Until that commit, write no code that computes a
piece 6 number. The list is never changed afterwards.

`PASS_RULES.md` holds exactly:
1. `python tests_guard_2026.py` prints `0 failures`, before and after.
2. The first-stage bundle built in parallel and the one built with `--serial` have the same hash.
3. `v14/job10g/bundle_diff.py` prints `ok` for both pairs (old against new first stage; old against new final
   bundle): the only differences are `pieces.p6_whiff` (new), `code_commit` and `hash`; `p2_ball` and `p4_whiff` are
   the same numbers; every other field is the same canonical JSON text.
4. `v14/job10g/check_size.py` prints `ok`: a fresh run of job 1's fit in its own process gives exactly the bundle's
   `p6_whiff`.
5. The build's existing stop rule did not stop the build (same sign as job 1's -0.130 and -0.125; not different from
   either by more than half).
6. `python -m v14.bundle.test_bundle` prints `0 failures`.
7. `node app/engine_v14_test.js` ends `ALL TESTS PASSED`: every old test, tests 19 and 20 included, and new tests
   39-45.
8. `v14/job10g/compare.js` prints `ok` on its three checks (step 7).
9. `app/engine.js` has the same sha256 before and after.
10. Nothing else is a pass rule. The value of `p6_whiff`, its points at the typical whiff rate, the number of
    situations where the piece applies and every changed call are shown to Drew, not judged.

## Park conditions

Stop and return **"PARK: <the question in one plain sentence>"** when:
- [E1] is still open when you start, or the job needs another choice the rulings and this prompt do not settle, or
  two rulings conflict;
- a pass rule fails and the cause is not a plain bug in your own new code;
- the rebuilt first stage differs from the old one in any field other than the three named (the data or a library
  changed since Dec 5: not yours to settle);
- the stop rule stops the build, or `p6_whiff` comes out positive (that would go against Drew's idea for this piece:
  show him);
- test 19 (coach checks) or test 20 (the walk option) fails: find the cause, report it, never force it, never edit
  those tests;
- any other existing test fails and you are not sure piece 6 is the cause;
- the starting hashes in step 0 are not the ones given there (jobs 10c part 2, 10d or 10f may have landed; this prompt
  was written for the state before them);
- a result goes against one of Drew's ideas (show him; do not settle it);
- any one step would take more than one hour of compute.

A park message has: the question, the options, what each option would change in the calls, the evidence with file and
line, and your recommendation marked as your own. Say which files are modified and uncommitted and which commits are
local and not pushed. **Before you park after step 3 has started, put the old state back** ("Putting the old state
back", step 5). Never guess a ruling to keep moving.

## Where things go

- Code: `v14/job10g/` (new folder, with an empty `__init__.py`); the changes named above in `v14/bundle/`,
  `app/engine_v14.js`, `app/engine_v14_test.js`.
- Small outputs, in git: `v14/job10g/` (pass rules, hashes, test output, diff and check output, `readthrough.json`).
- Backups and large outputs, **outside git**: `$PITCHIQ_DATA/fits/v14/job10g/`.
- The bundle: `$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json` (first stage), `bundle_v14_job9.json` (the final
  bundle; `setups.py` keeps that file name) and `app/engine_v14_bundle.json`.
- For Drew: `v14/READTHROUGH_job10g.md`. The report: `v14/REPORT_job10g.md`.

## Steps, in order

### 0. Guard, tests, hashes, backup (changes nothing)

```
export PITCHIQ_DATA='C:\dev\pitchiq-data-final'
J="$PITCHIQ_DATA/fits/v14/job10g"; mkdir -p v14/job10g "$J/before/bundle"
python tests_guard_2026.py                              # paste the whole output; must end "0 failures"
node app/engine_v14_test.js > v14/job10g/test_before.txt; tail -n 3 v14/job10g/test_before.txt   # ALL TESTS PASSED
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
  app/fixtures/engine_v14_chances.json docs/SPEC_v14_output_contract.md app/engine.js v14/bundle/build.py \
  v14/bundle/setups.py v14/job1/run.py | tee v14/job10g/hashes_before.txt
cp app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
   app/fixtures/engine_v14_chances.json "$J/before/"
cp -r "$PITCHIQ_DATA/fits/v14/bundle/." "$J/before/bundle/"
sha256sum "$J"/before/*.js* "$J"/before/bundle/*.json
```

Expected at planning time: engine file `f36b650d…0712e`; `app/engine_v14_bundle.json` file `92fb9263…f417d`, its own
hash `bf8e56d9…a715`, the same file as `fits/v14/bundle/bundle_v14_job9.json`; first-stage bundle `bundle_v14.json`
own hash `1c1d1a16…2393`; test file `3f404d4d…6acec`; `app/engine.js` `6ed771bb…0165`; `build.py` `97f49dec…f2d1`;
`v14/job1/run.py` `10c21ce9…bdd3`. If the engine, a bundle, `build.py` or `run.py` differs, PARK.

`OLD_ENGINE` below means `$J/before/engine_v14.js`, `OLD_BUNDLE` means `$J/before/engine_v14_bundle.json`,
`OLD_BASE` means `$J/before/bundle/bundle_v14.json`. They are never written again.

### 1. Pass rules, committed on their own

Write `v14/job10g/PASS_RULES.md` exactly as in "Pass rules". Commit only that file and push:

```
git add v14/job10g/PASS_RULES.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10g: pass rules, written before any piece 6 number is fitted or read"
git push origin feat/v14-partner
```

Add this session's attribution lines to every commit message.

### 2. The bundle code (committed before any build; not pushed yet)

Make the changes of "A" and "C": `v14/bundle/build.py`, `v14/bundle/test_bundle.py`, `v14/bundle/fixtures_job3.py`,
`v14/bundle/sources.py`. Write:
- `v14/job10g/bundle_diff.py <old> <new>`: loads two bundle files and prints one line per top-level field, `same` or
  `differs`, comparing canonical JSON text (`v14/bundle/build.py:854-859`); inside `pieces`, one line per key with
  both values printed in full (`repr`); for `setups`, `profiles`, `doors` (when present) also the row counts. Last
  line `ok` when the only differences are `pieces.p6_whiff` (in new only), `code_commit` and `hash`; else `FAIL` and
  the list.
- `v14/job10g/check_size.py`: in its own process, `d = J.features(J.load_seasons())`, `k, Bcf, _, _ =
  J.fit_k_and_crossfit(d)`, `beta6 = J.fit_beta(Bcf, d[["x6"]].to_numpy(float), [J.WHIFF], d["y"].to_numpy())`.
  Prints: the season assertion lines; rows with `x6 == 1`, in all and by season; `beta6` in full; the bundle's
  `p6_whiff` in full (from `app/engine_v14_bundle.json`); `ok` when the two are equal (`==`), else `FAIL`; the points
  at the typical whiff rate (`J.typical_pp(beta6, 1.0, whiff rate)`); and, beside them, job 1's two one-season
  numbers read from `$PITCHIQ_DATA/fits/v14/job1/results.json` (`pieces` -> split -> `p6` -> `beta[0]` and
  `typical[0]["pp"]`). No verdict words.

Commit (named paths: the four `v14/bundle` files, `v14/job10g/__init__.py`, `bundle_diff.py`, `check_size.py`),
message "V1.4 job 10g: bundle code for piece 6 (fit alone with job 1's code; --no-app; fixtures; bundle test)".
**Do not push this commit yet**: at this commit alone the bundle test expects a field the committed bundle does not
have. It is pushed with the rest in step 8. The build refuses to run from uncommitted code in `v14/bundle`,
`v14/job1`, `hitter_data` or `run_tables.py` (`v14/bundle/build.py:876-882`) and records the commit it was built from.
**Do not run `check_size.py` or any build before step 1's commit is pushed.**

### 3. Build the first stage twice, outside the app folder, and diff

```
python -m v14.bundle.build --no-app 2>&1 | tee "$J/build_parallel.log"     # 22 workers, memory guard (pool_map)
python -m v14.bundle.build --serial 2>&1 | tee "$J/build_serial.log"       # one process
python - <<'EOF'
import json, os
p = os.path.join(os.environ["PITCHIQ_DATA"], "fits", "v14", "bundle")
a = json.load(open(os.path.join(p, "bundle_v14.json"), encoding="utf-8"))
b = json.load(open(os.path.join(p, "bundle_v14_serial.json"), encoding="utf-8"))
print("parallel", a["hash"]); print("serial  ", b["hash"]); print("ok" if a["hash"] == b["hash"] else "FAIL")
EOF
python -m v14.job10g.bundle_diff "$J/before/bundle/bundle_v14.json" "$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json" | tee v14/job10g/bundle_diff_stage1.txt
git status --short app/        # must print nothing: the app's bundle was not touched
```

- Paste the season assertion lines the build prints (HS 2022 and 2023 only; Single-A 2021-2025; the MLB wild-pitch
  file is read, not rebuilt).
- The diff must end `ok`. If any other field differs, PARK (see "Park conditions"); do not go on.
- If the build stops with "B2 STOP RULE", PARK.

### 4. The second stage: the final bundle

Edit `v14/bundle/setups.py`: line 28 `BASE_HASH = "<the new first-stage hash>"`; docstring line 14. Commit only that
file (the script refuses uncommitted code), message "V1.4 job 10g: setups.py builds on the job 10g first-stage bundle".
Not pushed yet. Then:

```
python -m v14.bundle.setups 2>&1 | tee "$J/setups.log"       # writes fits/v14/bundle/bundle_v14_job9.json and app/engine_v14_bundle.json
python -m v14.job10g.bundle_diff "$J/before/engine_v14_bundle.json" app/engine_v14_bundle.json | tee v14/job10g/bundle_diff.txt
cmp app/engine_v14_bundle.json "$PITCHIQ_DATA/fits/v14/bundle/bundle_v14_job9.json" && echo same file
```

The diff must end `ok`: the setups, profiles, doors and every other field the same; only `pieces.p6_whiff`,
`code_commit` and `hash` differ. Paste both diff files in the report.

**From here until the end of step 6 the repo is in a half-way state.** The app's bundle is new and loads, but test 8
fails until the fixtures are rebuilt (`app/engine_v14_test.js:493` compares their bundle hash) and test 13 fails
until the bench page is rebuilt (`:761`). Do not commit the app files, push or park in between without putting the
old state back.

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
git checkout -- app/engine_v14.js app/engine_v14_test.js app/engine_v14_bundle.json app/fixtures/engine_v14_chances.json app/engine_v14_bench.html
cp -r "$J/before/bundle/." "$PITCHIQ_DATA/fits/v14/bundle/"
node app/engine_v14_test.js | tail -n 1       # must print ALL TESTS PASSED
```
Say in the park message that you did it, where the patch is, and that the local commits of steps 2 and 4 are not
pushed (the loop manager decides what to do with them; do not reset or force anything).

### 6. Tests

Add tests 39-45 ("Tests to add") at the end of `app/engine_v14_test.js`, before the last two lines, and make the
changes under "Existing tests that change". Do not edit the top of the test file between the line
"// ---- … the test's own random numbers" and the line `const cnt = (s) =>` (job 10e's scripts take their situation
generator from that text; step 7 checks it is unchanged).

```
node app/engine_v14_test.js > v14/job10g/test_after.txt; tail -n 12 v14/job10g/test_after.txt
python tests_guard_2026.py
sha256sum app/engine.js           # the same hash as step 0
```

- `test_after.txt` must end `ALL TESTS PASSED`. Show the lines of tests 19 and 20 from `test_before.txt` and
  `test_after.txt` side by side.
- If an old test fails: find the cause first. If the test pins something that is only true without piece 6, change
  only that and list the change with its reason. If test 19 or 20 fails, or you are not sure piece 6 is the cause: put
  the old state back and PARK. Never loosen a check to make it pass.
- Printed counts in old tests (for example test 38's "draw among finishers …") may move because chances moved. Show
  each such line before and after in the report; they are reported, not judged.

### 7. The read-through: `v14/job10g/compare.js`

```
node v14/job10g/compare.js --old-engine "$J/before/engine_v14.js" --old-bundle "$J/before/engine_v14_bundle.json" \
  --engine app/engine_v14.js --bundle app/engine_v14_bundle.json
```

It writes `v14/job10g/readthrough.json` and `v14/READTHROUGH_job10g.md`, and nothing else. It `require`s
`v14/job10e/lib.js` and `v14/job10e/cases10e.js` only, and loads each engine with `lib.loadEngine(engine, bundle,
'on')` (`v14/job10e/lib.js:47-60`).

**Same rows and same logs as `v14/READTHROUGH_job10e.md`:** the 42 rows come from `cases10e.build(oldEngine)`, that is,
the at-bat logs are made by the **old** engine and the **old** bundle, exactly as job 10e made them. Each row's state
is then called twice with seed 20261205 and the row's own coach choices: once with the old engine and bundle, once
with the new engine and bundle.

Three checks, printed `ok` / `FAIL` (a `FAIL` means stop; pass rule 8):
- **(a) the old side is job 10e's page:** with the old engine and bundle, all 42 rows give back
  `v14/job10e/pre10d_prerefit/readthrough.json` in `at_bat`, `call`, `spot`, `spot_source`, `among` and `label`.
- **(b) the generator is unchanged:** the sha256 of the test file's generator text (the slice `lib.js:64-67` takes)
  is the same in today's `app/engine_v14_test.js` and in `git show ef3c317a:app/engine_v14_test.js`.
- **(c) no trigger, no change:** in every row where the new result's `why.pieces.late_fastball` is false, the whole
  new result equals the old one as JSON once `bundle_hash`, `code_version` and `why.pieces.late_fastball` are taken
  out.

For every row compare, old against new: **pitch, intent, spot (and its source), label (`why.setup.line`), group
(`draw.among`), and the close list** (each close call's pitch and intent, its marks finishes / missed / starts, and
its draw chance inside the group, worked out as `v14/job10e/readthrough.js:34-40` does). A row is **changed** if any
of these differs at all, the draw chances included (compare the numbers, not rounded text). No cut-off.

`v14/READTHROUGH_job10g.md`, for Drew:
- First line: "Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong."
  Then: the two engine file hashes and code versions, the two bundle hashes, the seed, `p6_whiff`, and one sentence:
  "The at-bat logs are job 10e's (made by the engine before this change); in a real game the new engine's at-bats
  could unfold differently."
- One table of all 42 rows: the count; whether the piece applied (the at-bat's last pitch, its kind and result);
  `same`, or what changed (call / spot / label or group / close list members or marks / draw chances only).
- Then **every changed row in full, old and new side by side**: the row's title and words; this at-bat's log; the
  call with spot; the label; the group; the whole close list with marks and chances; the reason line; and, for each
  off-speed pitch in the arsenal, its whiff chance for intent strike old and new (`explain(...).chances[3]`).
- If no row changed, say "None", and still list the rows where the piece applied.
- Any remark you add is one plain sentence marked "proposed".

### 8. Papers, report, commit, push

- The contract: the edits of "D". `v14/bundle/SOURCES.md`: change the `pieces` row by hand to match `sources.py`,
  and add a section "Job 10g" like the job 9 one (lines 30-36): what was rebuilt, the new first-stage and final
  hashes, the commit, "`p6_whiff` added; every other field unchanged (v14/job10g/bundle_diff.txt)", and that the final
  bundle file is still named `bundle_v14_job9.json`.
- Write `v14/REPORT_job10g.md` (below).

```
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
  app/fixtures/engine_v14_chances.json docs/SPEC_v14_output_contract.md app/engine.js v14/bundle/build.py \
  v14/bundle/setups.py v14/job1/run.py | tee v14/job10g/hashes_after.txt
diff v14/job10g/hashes_before.txt v14/job10g/hashes_after.txt     # engine.js and v14/job1/run.py: same
git add v14/job10g v14/REPORT_job10g.md v14/READTHROUGH_job10g.md v14/bundle/SOURCES.md docs/SPEC_v14_output_contract.md \
  app/engine_v14.js app/engine_v14_test.js app/engine_v14_bundle.json app/fixtures/engine_v14_chances.json app/engine_v14_bench.html
git status --short      # nothing else under app/, docs/ or v14/ except v14/loop/ and other planners' docs/PROMPT_* files (leave them alone)
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10g: late on the fastball (piece 6) in the engine at job 1's measured size - next pitch after a fastball swing-and-miss or foul, same at-bat; bundle <new hash, first 8>; tests 39-45; read-through on job 10e's rows"
git push origin feat/v14-partner
```

Never `git add -A`. No force-push. If the push is rejected because the loop manager pushed meanwhile: `git fetch`, and
if the incoming commits touch only `v14/loop/` or `docs/PROMPT_*`, run `git pull --rebase origin feat/v14-partner`
once and push again (the bundle's `code_commit` then names a commit id that was rewritten: say so in the report; do
not rebuild). Anything else: PARK. Paste `git log --oneline -6` and the push output in your reply.

## Existing tests that change (only these; list each in the report with its reason)

1. **Test 8** (`app/engine_v14_test.js:491-514`), one added line after line 506: when a fixture case has
   `late_offspeed`, push `logEntry('p-other', 'h1', 'Q', 'FB', 'foul')` as the last log entry. Reason: the fixtures
   now carry job 1's piece 6, and the engine can only see it through the log. That entry is by another pitcher and is
   a foul, so it changes neither piece 2 (another pitcher's pitch) nor piece 4 (not a miss); it comes after the
   `missed_before` entry so it is the at-bat's last pitch. The 1e-12 bound stays.
2. **`v14/bundle/test_bundle.py:121`**: the `pieces` keys. Reason: the new field.
3. Any other old test: only if it fails because of piece 6, changed only where it pins the old arithmetic, each
   listed with the failing line and the reason. Tests 19 and 20 are never edited.

## Tests to add (`app/engine_v14_test.js`, numbered after the current last test, 38)

Use the file's own helpers (`sit`, `logEntry`, `E.explain`, `maxDiff`, `fixtureBundle` at line 1180, `rngFrom`,
`randomSituation`). A three-piece hand formula: copy `shiftByHand` (line 423) as `shiftByHand3(P, x2, x4, x6)` with
the whiff shift `b4 * x4 + b6 * x6`. In tests 39-41 the pitcher has a fastball, a sinker, a cutter, a slider, a
curveball and a changeup; the hitter is `h1`.

39. **It applies on the next pitch after a fastball swing-and-miss or foul, same at-bat.** Log = one entry, a
    fastball to `h1` with result `whiff`; then the same with `foul`. For the slider, the curveball and the changeup:
    `x6 === 1` and `chances_pre_intent` equals `shiftByHand3(chances_pulled, x2, x4, 1)` within 1e-15. For the
    fastball, the sinker and the cutter as the call: `x6 === 0`. The same with a sinker and with a cutter as the pitch
    before (a sinker and a cutter are fastballs in the math). The same when the pitch before was thrown by another of
    our pitchers (`p2`). The same when earlier pitches of this at-bat came first (ball, called strike, then the
    fastball foul). `why.pieces.late_fastball === true` in `call_v14`'s result.
40. **And at no other time.** `x6 === 0` for every arsenal pitch, `chances_pre_intent` equals the two-piece
    `shiftByHand` bit for bit, and `why.pieces.late_fastball === false`, when: the log is empty; the pitch before was a
    fastball `called`; a fastball `ball`; a slider `whiff`; a curveball `foul`; a changeup `whiff`; **two pitches
    later** (fastball `whiff`, then a curveball `ball`, then the call); **the next at-bat** (fastball `foul` to `h1`,
    then three pitches to `h2`, then `h1` again with no pitch yet in his new at-bat); **another hitter** (the log's
    last entry is a fastball `whiff` to `h2`, and `h1` is up).
41. **With the missed-pitch piece on the same pitch.** Log: a slider `whiff` to `h1`, then a fastball `foul` to `h1`.
    For the slider: `x4 === 1`, `x6 === 1`, and `chances_pre_intent` equals `shiftByHand3(chances_pulled, x2, 1, 1)`
    within 1e-15 (the two whiff shifts add before the one rescale). For the curveball: `x4 === 0`, `x6 === 1`. For the
    fastball: `x6 === 0`. The draw's group and label for this situation are the same with the real bundle and with
    `p6_whiff` set to 0 unless the close list itself changed (report which).
42. **Its size is the bundle's number, and only the bundle's.** In test 39's first case with `x2 = 0` and `x4 = 0`:
    undo the rescale (`T = chances_pulled[0] / chances_pre_intent[0]`) and check
    `logit(chances_pre_intent[3] * T) - logit(chances_pulled[3])` equals `B.pieces.p6_whiff` within 1e-12, and every
    other outcome times `T` equals its pulled chance within 1e-15. With a bundle whose `p6_whiff` is doubled
    (`fixtureBundle`), the same quantity is twice the number. A bundle with `p6_whiff` removed, or set to a string, is
    refused with an error that names `p6_whiff`. (Test 8, changed above, is the other half: on real HS rows the
    engine's chances equal job 1's own `shifted` with the three bundle numbers.)
43. **No new words, and the tap still moves nothing.** In test 39's cases (the piece applies, the tap is not set):
    `why.line`, `why.setup.line` and every entry of `why.notes` do not match `/late on the fastball/i`. With
    `hitter.taps.late_fastball` true against false, on 200 random situations and on test 39's first case: `values`,
    `draw` and `call` are identical, `why.pieces.late_fastball` is identical, and the only difference in the result is
    the tap's note in `why.notes`.
44. **With the number at zero, piece 6 is gone (no outside file).** `Z` = the bundle with `p6_whiff = 0`
    (`fixtureBundle`). Over test 38's 20,000 random situations (same generator, seed 20261209, tags and aims as
    there): for every arsenal pitch, `explain(s, Z, …).chances_pre_intent` equals the two-piece `shiftByHand` of its
    `chances_pulled` bit for bit; and in every situation where `late_fastball` is false, `call_v14` with the real
    bundle equals `call_v14` with `Z` once `bundle_hash` is taken out. Report (not judged): in how many situations
    the trigger held, and in how many of those the call (pitch or intent) differs between the real bundle and `Z`.
45. **With the number at zero, the engine is the old engine exactly.** Old engine text = `git show
    ef3c317a:app/engine_v14.js`, old bundle text = `git show ef3c317a:app/engine_v14_bundle.json` (through
    `spawnSync('git', …)`, already imported at line 21); assert their sha256 are `f36b650d…0712e` and `92fb9263…f417d`
    (write the full hashes from `hashes_before.txt`); load the old engine as lines 1141-1143 do. Over test 1's 20,000
    random situations (seed 20261205, as line 1144) and test 38's 20,000: `JSON.stringify` of the new engine's result
    with `Z` equals the old engine's result with the old bundle, once `bundle_hash`, `code_version` and
    `why.pieces.late_fastball` are taken out of both and `diag` is left as it is. For the called pitch, `explain`'s
    output is equal too once `x6` is taken out. Put this comment on the test: "Pins job 10g to the engine before it. A
    later job that changes calls on purpose retires this test, with that reason."

Serial against parallel: the only parallel work is the first-stage build; pass rule 2 compares it with the serial
build. The engine tests, the fixtures, `check_size.py` and `compare.js` each run in one process.

## Run time

Guard: seconds. Engine tests: about 2 minutes a run before; the new tests add roughly 80,000 engine calls, so allow 4
to 5 minutes after (two full runs, plus runs while you work). First-stage build: about 25 seconds parallel on 22
workers and 40 seconds serial (`$PITCHIQ_DATA/fits/v14/bundle_build_run2.log`). `setups.py`: seconds.
`fixtures_job3`, `check_size.py` and `test_bundle` (each loads HS 2022-2023): a few minutes each. `compare.js`: under
a minute. Whole job: under an hour of wall time, no single step near an hour. **If any one step runs past one hour of
compute, stop and PARK.**

## The report: `v14/REPORT_job10g.md`

Plain words. Short. Answer first. Nothing is called done, checked or verified unless its command ran in this session
and its output is pasted. No number is called good or bad. A reader who knows baseball but not statistics should be
able to follow section 1.

First lines: the HEAD you started from; old and new bundle hash (first stage and final); old and new engine file hash;
"this is the engine before job 10d and the base table before the refit, plus piece 6".

1. **The answer**, at most ten lines: what went in, in one sentence (after a fastball the hitter swung through or
   fouled, the next pitch of that at-bat, if it is a curveball, slider or changeup, gets a slightly lower chance of a
   swing and miss); the number in the bundle and what it is in points at the typical whiff rate, beside job 1's two
   one-season numbers (-0.130 / -1.03 points, -0.125 / -0.98 points); how many of the 42 read-through rows had the
   piece apply and how many changed, by row number; where Drew reads them; test 44's two counts.
2. **What changed in the calls:** the table from `v14/READTHROUGH_job10g.md`.
3. **How it was done**, short, with file and line: where the number comes from (`task_b12`, job 1's `fit_beta`, alone,
   both seasons; how [E1] was ruled, quoted); how the engine knows from the log; how it adds to piece 4; the rows with
   `x6 == 1` by season. The HS reads (first-stage build, fixtures, `check_size.py`, bundle test: 2022 and 2023 only;
   paste their season lines); nothing after 2023.
4. **Proof:** the guard output; the parallel-against-serial hashes; `bundle_diff_stage1.txt` and `bundle_diff.txt`;
   `check_size.txt`; `test_bundle.txt`'s last line; the fixtures counts; the last lines of `test_before.txt` and
   `test_after.txt` with tests 19 and 20 side by side and the lines of tests 39-45; `hashes_before.txt` against
   `hashes_after.txt`; the three `ok` lines of `compare.js`.
5. **Existing files changed**, each with its reason: `build.py`, `setups.py` (`BASE_HASH`), `test_bundle.py`,
   `fixtures_job3.py`, `sources.py`, `SOURCES.md`; the engine (each place, with line); test 8 and any other old test
   (with the reason, or "none"); the contract sections; the bundle, fixtures and bench page.
6. **Anything not done exactly as written, and lines now out of date elsewhere** (not edited by this job): the spec's
   section 2.4 last bullet, section 3 rows 6 and 7, section 7a; the plan's "What Drew still owes" line about piece 6;
   the parked draft prompts of jobs 10c part 2, 10d and 10f, whose starting hashes and engine line numbers are from
   before this job.
7. **For Drew to look at:** plain facts he may not expect, no verdicts. At least:
   - the sign: the piece lowers the off-speed pitch's swing-and-miss chance after a late fastball (it leans toward
     staying hard);
   - after a fastball **swing-and-miss**, piece 4 (back to the pitch he missed) raises the fastball's whiff chance on
     the same next pitch that piece 6 lowers the off-speed pitches': both lean the same way; job 1 measured each alone;
   - the setups for an off-speed pitch after a fastball (setups 1, 2, 3 and the setup 6 kind pairs) still apply on
     the same pitch; job 8 measured them with pieces 2 and 4 in its fit and without piece 6
     (`v14/job8/run.py:540-560`, `:794`), so the two were not sized together;
   - the coach's "late on the fastball" tap is still a note only;
   - a pitch from another of our pitchers counts as the pitch before (as in job 1's data);
   - anything in the changed rows that bears on one of his ideas, next to the idea.

## Output

Return to the loop manager: the commit hashes; the new first-stage and final bundle hashes; `p6_whiff` in full and
its points; the last line of the engine test run and the lines of tests 39-45; the `ok` lines of `bundle_diff.py`,
`check_size.py` and `compare.js`; the list of read-through rows where the piece applied and the rows that changed,
with old and new call; test 44's two counts; and anything for Drew. If you parked, return only the PARK message
(question, options, what each changes in the calls, evidence with file and line, your recommendation marked as your
own), and say which files are modified and uncommitted, which commits are local and not pushed, and that the old
state is back in place.
