# Prompt: V1.4 job 10c part 2, the base refit (season-long method)

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first; you should be at the commit that adds this
file or newer (the job starts from `c2e02688`). Set `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell. Run every
command from `C:/dev/pc-v14`.

You know nothing about this project yet. Read these first, in this order:
1. `v14/loop/RULINGS.md` (Drew's rulings; Drew owns the project; never contradict or extend them).
2. `v14/loop/HARD_LIMITS.md` (limits for every job, and when to park).
3. `v14/REPORT_job10a.md` and `v14/job10a/run.py` (the season-long, within-pitcher method).
4. `v14/REPORT_job10c1.md` lines 1-145 and `v14/job10c1/run.py` (the six-outcome table; the 3-2 cells this job must
   reproduce).
5. `v14/bundle/build.py` (`task_b12` line 87, `code_commit` line 876, `assemble` line 885, `main` line 959),
   `v14/bundle/setups.py`, `v14/bundle/fixtures_job3.py`, `v14/bundle/test_bundle.py`.
6. `app/engine_v14_test.js` tests 19 and 20 (lines 941-1170), `v14/job9c/readthrough.js`, `v14/READTHROUGH_job9c.md`.

## Why

The engine's base table (`bundle.base`: 12 counts x 5 kinds x 6 outcome chances) is pooled over all pitchers. Pitchers
who throw off-speed in a given count are not the same mix as pitchers who throw fastballs there, so the pooled table
flatters off-speed (job 10a: about 1.3 points of ball rate in most counts, 3.2 points at 3-2). Drew ruled (Dec 7):

> RUN it with job 10a's season-long method: each pitcher against himself over 2022-23, all six outcomes, one method at
> every count, no patch for 3-2 alone. The fastball cell is unchanged; each off-speed cell = the fastball cell plus that
> kind's within-pitcher difference per outcome, as v14/REPORT_job10c1.md shows for 3-2. Rebuild the bundle, run every
> test and coach check, show checks 19.1-19.3 before and after, run the forecast check by the rule in RULINGS.md, and
> list every read-through row whose call changes. Expect few calls to change; say plainly whether rows 9 and 13 change.
> If the rebuild needs any choice not written here, park.

## What we don't want

- No new rule, cap, floor, clip, pull or threshold. No patch for one count. One method at all 12 counts.
- One change only: the 36 off-speed cells of `bundle.base` (Curveball, Slider, Change-Up at 12 counts). Nothing else in
  the bundle changes. `app/engine_v14.js` is not edited. `app/engine.js` (V1.3) is never touched.
- No HS data after 2023. HS 2024 stays closed; 2025 and 2026 stay sealed. No snapshot or archive file. Do **not** run
  `v14/job7/run.py` (it is the one 2024 check) and do not run `v14/job8`.
- No pass rule changed after a number is seen. No test forced to pass.
- No grade from you. Only Drew grades read-through rows; anything you write about a row is marked "proposed".
- No `git add -A` (the folder `v14/loop/` belongs to the loop manager: do not add, edit or commit it). No force-push.
  Nothing touches `main`, tags, production or Supabase. Data files stay out of git.

## Park conditions

Stop and return **"PARK: <the question in one plain sentence>"** when:
- the job needs a choice `RULINGS.md` and this prompt do not settle, or two rulings conflict;
- a pass rule fails, or a result goes against one of Drew's ideas (show him; never settle it quietly);
- test 19 or test 20 fails (find the cause first, then park with it; never force it);
- any one step would take more than one hour of compute.

A park message has: the question, the options, what each option would change in the calls, the evidence with file and
line, and your recommendation marked as your own. Say which files are modified and uncommitted. Never guess a ruling to
keep moving.

## Open choices: check these before step 1

The planner found choices that no ruling settled when this prompt was written. For each, look in `v14/loop/RULINGS.md`
for a line from Drew that settles it. **If the line is not there, return PARK for that choice now, before step 1.**

- **Choice 1 (scope of "rebuild the bundle").** This prompt is written for: only `base` changes; `k`, `pieces`,
  `strike_rate`, `grades` and `groups.ratio` stay exactly as built against the pooled table (job 1's `fit_A`). This
  follows the loop manager's brief and hard limit 4. If `RULINGS.md` says to re-derive those fields against the refit
  table, this prompt does not cover it: PARK.
- **Choice 2 (the forecast check recipe).** `RULINGS.md` gives the rule but not the formula. Step 4 holds the
  planner's proposed recipe. Use it only if `RULINGS.md` has Drew's line accepting it; if he wrote a different recipe,
  follow his.
- **Choice 3 (a cell at or below zero in a one-season table).** Only matters inside the forecast check. See step 4.
  Without a ruling, park if it happens.

## The refit, exactly

Rows: job 1's `load_seasons()` (`v14/job1/run.py:59`; opens only the HS 2022 and 2023 cache files, asserts the seasons,
runs the 2026 guard), then job 1's `features()` (`v14/job1/run.py:74`), which sorts the rows and adds `game` and `t6`.
Kinds (`t6`): 0 missing, 1 Fastball, 2 Curveball, 3 Slider, 4 Change-Up, 5 other. Outcomes, in order: ball, hbp, called,
whiff, foul, inplay. Count index `ci = balls * 3 + strikes` (`v14/job10a/run.py:23`).

1. `A = J.fit_A(d)` (`v14/job1/run.py:145`) on all rows: the pooled table, shape 12 x 6 x 6. This is today's
   `bundle.base`.
2. Drop unknown pitchers (`pid == 0`), as `v14/job10c1/run.py:32` does. Call the result `dk`.
3. For each of the 12 counts `c` and each kind `k` in (2 Curveball, 3 Slider, 4 Change-Up), call
   `v14.job10c1.run.six(dk, c, (k,), KIND[k])` (`v14/job10c1/run.py:100`). **Reuse this function; do not rewrite it.**
   It takes the rows at count `c` whose kind is Fastball or `k`, keeps the pitchers who threw both at that count in
   2022-23 (one intercept per pitcher across both seasons), and for each of the six outcomes fits outcome on a kind
   indicator with pitcher intercepts. `W[c, k, o] = r["outcomes"][o]["within"]`.
4. The refit table `Ar` is a copy of `A` with `Ar[c, k, :] = A[c, 1, :] + W[c, k, :]` for `k` in (2, 3, 4). This is
   the same sum as `v14/job10c1/run.py:231-236` (the bundle's fastball cell plus the within-pitcher difference).
5. Fastball (1), other (5) and missing (0) are not touched: `Ar[:, (0, 1, 5), :] == A[:, (0, 1, 5), :]` bit for bit.
   ("Off-speed" is kinds 2, 3, 4 in job 10a and job 10c1: `v14/job10a/run.py:20`, `v14/job10c1/run.py:22`.)
6. No pseudo-pitches, shrinkage or clipping are added. The six differences sum to 0 for each cell, so each row still
   sums to 1 (`v14/REPORT_job10c1.md` lines 123-126).
7. If `six` returns `pooled: None` for any cell, or a `within` that is not finite (no pitcher threw both), or any cell
   of `Ar` is `<= 0` or `>= 1`: stop and PARK. Do not patch it.

`bundle.base` becomes `Ar` for kinds 1-5 at every count. Every other bundle field keeps using `A`.

## Steps

### Step 0. Guard and "before" captures (changes nothing)

```
mkdir -p v14/job10c2
python tests_guard_2026.py
node app/engine_v14_test.js > v14/job10c2/test_before.txt
node v14/job9c/readthrough.js
git status --short
```

- Paste the guard output in the report. It must show 0 failures.
- `test_before.txt` must end with `ALL TESTS PASSED`. Its lines starting `19.1`, `19.2`, `19.3` are the "before" for
  those checks.
- After `node v14/job9c/readthrough.js`, `git status --short` must show no change to `v14/READTHROUGH_job9c.md` or
  `v14/job9c/readthrough.json` (the old read-through reproduces). If it shows one, PARK. Do not run that script again
  after the bundle changes.
- Copy the two current bundles to `$PITCHIQ_DATA/fits/v14/job10c2/before/`: `fits/v14/bundle/bundle_v14.json` (hash
  must start `1c1d1a16`) and `fits/v14/bundle/bundle_v14_job9.json` (hash must start `bf8e56d9`, same as
  `app/engine_v14_bundle.json`).

### Step 1. Pass rules, committed on their own, before any number they judge is read

Write `v14/job10c2/PASS_RULES.md` with exactly the rules in "Pass rules" below (and the forecast recipe as ruled).
Commit only that file and push:

```
git add v14/job10c2/PASS_RULES.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10c part 2: pass rules, written before any number is read"
git push origin feat/v14-partner
```

Add this session's attribution lines to every commit message. Do not run the refit on real data before this commit.

### Step 2. Code (committed before the bundle is built)

New folder `v14/job10c2/` with an empty `__init__.py` and:

- `refit.py`
  - `within_table(d)` -> `(W, info)`: steps 2-3 above. `info` holds, per count and kind, the pitchers and pitches in
    the within fit and the six differences with their standard errors (all returned by `six`).
  - `refit_table(A, d)` -> `(Ar, info)`: steps 4-7 above.
  - `python -m v14.job10c2.refit` prints the 36 cells before and after and writes
    `$PITCHIQ_DATA/fits/v14/job10c2/refit.json`.
- `forecast.py`: step 4 below.
- `test_refit.py`: the tests listed under "Tests to add".
- `readthrough.js` and `changed.js`: step 6 below.

Edits to existing files (list each in the report with its reason):

- `v14/bundle/build.py`
  - `task_b12` (line 87): after `A = J.fit_A(d)`, also compute `Ar, info = refit_table(A, d)`; return `A_refit` and
    `refit` (the info) next to the unchanged `A`. Everything else in the task keeps using `A`.
  - `assemble` (lines 886-888): build `base` from `r12["A_refit"]` instead of `r12["A"]`. Nothing else.
  - `code_commit` (line 878): add the two files `v14/job10c1/run.py` and `v14/job10c2/refit.py` to the paths checked
    for uncommitted code, because the build now imports from them. (Name the files, not the folders: this job writes
    output files into `v14/job10c2/`, and a folder check would then refuse the build.)
- `v14/bundle/fixtures_job3.py` lines 87-92: `A = J.fit_A(d)` is no longer the bundle's base. Use
  `A, _ = refit_table(J.fit_A(d), d)` and keep the assertion that it equals `bundle.base` in every cell. The rest of
  the file is unchanged (test 8's expected chances then come from job 1's own `pred_B` on the refit table).
- `v14/bundle/sources.py` line 34: the `base` row's "How" text, to say fastball and other are job 1's `fit_A`, and
  Curveball, Slider and Change-Up are the fastball cell plus the within-pitcher difference (job 10c part 2). **Do not
  run `python -m v14.bundle.sources`**: it would overwrite the hand-written job 9 section of `v14/bundle/SOURCES.md`.
  Edit `SOURCES.md` by hand: the same `base` row, plus a short "Job 10c part 2" section with the new hashes.

Do not edit `docs/SPEC_v14_output_contract.md`. Its line 364 calls `base` "HS model A"; put a proposed new wording for
that line in the report.

Commit this code (named paths only) before step 5; the build refuses to run from uncommitted code.

### Step 3. The refit table and its tests

```
python -m v14.job10c2.refit
python -m v14.job10c2.test_refit --table
```

Both must pass before going on. Paste the output.

### Step 4. The forecast check (before the bundle is rebuilt)

Rule (`RULINGS.md`): before scoring, predict how much worse the corrected table should forecast from the size of the
shift; it fails only if the real out-of-season gap is worse than that prediction by more than 2 standard errors.

Settled by existing code:
- Out of season = job 1's two splits (`v14/job1/run.py:26`): fit on 2022 and score 2023; fit on 2023 and score 2022.
  HS 2022-23 only.
- "The table" = the table alone: job 1's `pred_A` (`v14/job1/run.py:154`). No pitcher or hitter ratios.
- Forecast score = job 1's log loss per pitch, `J.nll` (`v14/job1/run.py:268`).
- Standard error of a mean, clustered by game = job 10a's `mean_se` (`v14/job10a/run.py:74`).
- Each split is judged on its own; the check fails if either split fails (job 1's rule works this way,
  `v14/job1/run.py:438-442`).

> **OPEN CHOICE 2. Not ruled when this prompt was written. The recipe below is the planner's proposal.** Use it only
> if `RULINGS.md` has Drew's line accepting it.
>
> For each split, with fit season F and scored season S:
> 1. `A_F = J.fit_A(dF)`; `Ar_F, _ = refit_table(A_F, dF)`. Both use fit-season rows only.
> 2. **Prediction (uses no row of season S).** For each count `c` and kind `k` in (2, 3, 4), with `p = A_F[c, k]`,
>    `q = Ar_F[c, k]` and `n = ` the number of fit-season pitches in that cell:
>    `predicted = sum over cells of n * sum over outcomes of p * ln(p / q), divided by all fit-season pitches`.
>    This is the extra log loss per pitch a forecaster pays for saying `q` when the pooled table `p` is what happens.
> 3. **Real gap.** On every row of season S: `d = J.nll(pred_A(Ar_F, dS), y) - J.nll(pred_A(A_F, dS), y)`.
>    `gap, se = mean_se(d, game)` (the mean of `d` and its game-clustered standard error).
> 4. The split **fails** if `gap > predicted + 2 * se`. Otherwise it passes.
>
> **OPEN CHOICE 3.** If any cell of a one-season `Ar_F` is `<= 0` or not finite, the recipe above cannot score it.
> Without Drew's ruling for this case: PARK, naming the cell, its fastball cell, its difference and its pitcher count.

`forecast.py` has two commands, so the prediction is on record before any scored-season outcome is read:

```
python -m v14.job10c2.forecast predict     # writes $PITCHIQ_DATA/fits/v14/job10c2/forecast_predicted.json, prints both predictions
```

Paste the two predicted numbers into `v14/job10c2/PASS_RULES.md` under a new heading "Predictions (written before
scoring)". Change nothing else in that file. Commit and push it. Then:

```
python -m v14.job10c2.forecast score            # two splits through pool_map -> forecast.json
python -m v14.job10c2.forecast score --serial   # same, one process -> forecast_serial.json
```

`score` must refuse to run if `forecast_predicted.json` is missing, and must recompute the prediction and stop if it
differs from the file. The two result files must hold the same numbers. If a split fails: PARK, with the table.

### Step 5. Rebuild the bundle

```
python -m v14.bundle.build
python -m v14.bundle.build --serial
```

- The two hashes printed must be equal. Call it H1.
- Edit `v14/bundle/setups.py`: line 28 `BASE_HASH = "<H1>"`, and the docstring line 14 to say the base bundle is the
  job 10c part 2 bundle. Commit that edit (the script refuses uncommitted code). Then:

```
python -m v14.bundle.setups
python -m v14.bundle.fixtures_job3
node app/engine_v14_bench_build.js
python -m v14.job10c2.test_refit
python -m v14.bundle.test_bundle
python tests_guard_2026.py
node app/engine_v14_test.js > v14/job10c2/test_after.txt
```

- `setups` writes `fits/v14/bundle/bundle_v14_job9.json` and `app/engine_v14_bundle.json`. Call its hash H2.
- `test_bundle` must print `0 failures`. `test_after.txt` must end with `ALL TESTS PASSED`.
- `app/engine_v14_test.js` should need no edit. If any test fails, find the cause. If the cause is that the test
  hard-codes something only true of the old table, change only that, and list it with the reason. If test 19 or
  test 20 fails, or you are not sure the cause is the table, PARK. Never loosen a check to make it pass.

### Step 6. Checks 19.1-19.3 and the read-through

- From `test_before.txt` and `test_after.txt`, show the lines starting `19.1`, `19.2`, `19.3` (and `19.4`, which is
  report-only) side by side, before and after.
- `v14/job10c2/readthrough.js`: a copy of `v14/job9c/readthrough.js` with only the title and the two output paths
  changed (`v14/READTHROUGH_job10c2.md`, `v14/job10c2/readthrough.json`). Same 42 situations
  (`v14/job9/cases.js`), same seed. Every row stays marked "proposed".
- `v14/job10c2/changed.js`: loads the "before" engine and bundle from git (`git show c2e02688:app/engine_v14.js` and
  `c2e02688:app/engine_v14_bundle.json`, as `v14/job9c/engines.js` does) and the "after" from the working tree. It
  first asserts the two engine files are byte-identical. For each of the 42 situations, with the same seed, it
  compares the call: pitch, intent, spot, spot source. It writes `v14/job10c2/changed.md` with:
  - every row whose call changes: before and after call, and both close lists with their draw chances;
  - rows 9 and 13 always, changed or not, with both close lists and one plain sentence each: "Row 9: the call
    changed / did not change";
  - a count of rows whose call is the same but whose close list changed (listed by number).

```
node v14/job10c2/readthrough.js
node v14/job10c2/changed.js
```

Drew expects few calls to change. That is not a pass rule. Report the count as it is. If rows 9 or 13 change, or many
rows change, say so first in the report.

### Step 7. Report, commit, push

Write `v14/REPORT_job10c2.md` (see "Report"). Then commit named paths only and push:

```
git add v14/job10c2 v14/REPORT_job10c2.md v14/READTHROUGH_job10c2.md v14/bundle/build.py v14/bundle/setups.py v14/bundle/fixtures_job3.py v14/bundle/sources.py v14/bundle/SOURCES.md app/engine_v14_bundle.json app/fixtures/engine_v14_chances.json app/engine_v14_bench.html
git status --short            # nothing else staged; v14/loop/ stays untracked; app/engine.js and app/engine_v14.js unchanged
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10c part 2: base refit, season-long method - off-speed cells = fastball cell + within-pitcher difference; bundle <H2 first 8>; tests, forecast check, read-through, report"
git push origin feat/v14-partner
```

Paste `git log --oneline -6` and the push output in your reply.

## Tests to add (`v14/job10c2/test_refit.py`)

`--table` runs 1-6 (no bundle needed). With no flag it runs all. It prints `ok` / `FAIL` per check and `N failures`.

1. Fastball, other and missing cells of `Ar` equal `A` bit for bit, at all 12 counts.
2. Each off-speed cell equals the fastball cell plus `six`'s within-pitcher difference, outcome by outcome (recomputed
   in the test straight from `six`, difference 0).
3. For every cell and kind the six differences sum to 0 within 1e-12, and each `Ar` row sums to 1 within 1e-9.
4. Every `Ar` cell for kinds 1-5 is above 0 and below 1.
5. The 3-2 cells match `v14/REPORT_job10c1.md` lines 128-137 to 4 decimals (ball, hbp, called, whiff, foul, inplay):
   Curveball 0.3958 0.0161 0.1419 0.1517 0.1216 0.1729; Slider 0.3977 0.0129 0.1204 0.1734 0.1184 0.1772;
   Change-Up 0.3685 0.0105 0.0812 0.2010 0.1618 0.1769; Fastball 0.3329 0.0088 0.0790 0.1272 0.2110 0.2411.
6. On a small made-up data set (fixed seed, built in the test): two calls of `refit_table` give the same bytes, and a
   cell where no pitcher threw both raises instead of returning a number.
7. `app/engine_v14_bundle.json`: `base` equals `Ar` in every cell (kinds 1-5, 12 counts).
8. Nothing else changed: against `$PITCHIQ_DATA/fits/v14/job10c2/before/bundle_v14_job9.json`, every top-level field
   except `base`, `code_commit` and `hash` is equal; inside `base`, every Fastball and other cell is equal. The same
   against `before/bundle_v14.json` for `fits/v14/bundle/bundle_v14.json`.
9. Serial equals parallel: `bundle_v14.json` and `bundle_v14_serial.json` have the same hash; `forecast.json` and
   `forecast_serial.json` hold the same numbers.

## Pass rules (copy into `v14/job10c2/PASS_RULES.md` in step 1; never change them after)

1. Guard: `python tests_guard_2026.py` shows 0 failures, at the start and after the rebuild.
2. `python -m v14.job10c2.test_refit` shows 0 failures (the nine checks above).
3. `python -m v14.bundle.test_bundle` shows 0 failures.
4. `node app/engine_v14_test.js` ends with `ALL TESTS PASSED`; tests 19 and 20 pass with no check loosened.
5. Forecast check: the rule and recipe of step 4, exactly as ruled, both splits.
6. The number of read-through rows whose call changes, and whether rows 9 and 13 change, are reported as they are. They
   are not pass or fail.

If any of 1-5 fails: PARK.

## Heavy work, seeds, run time

- The machine has 24 cores. Parallel work goes through `hitter_data.v14_common.pool_map` (line 76): workers = cores
  minus 2 (`WORKERS`, line 37), memory guard 48 GB (`MEM_GUARD_GB`, line 38), one BLAS thread per worker. The build
  already does this; `forecast score` uses it for the two splits.
- The refit has no random numbers. The build's only seed is job 1's fold seed (`FOLD_SEED`, unchanged). Serial and
  parallel runs must give the same hashes and numbers (test 9).
- Expected compute: refit under 1 minute (job 10c1's 48 fits took 9 seconds); forecast check about 1 minute; bundle
  build about 25 seconds parallel and 40 seconds serial (`$PITCHIQ_DATA/fits/v14/bundle_build_run2.log`); setups,
  fixtures and bundle test a few minutes; engine tests a few minutes, twice. About 15 minutes in all.
- If any one step runs past one hour: stop it and PARK.

## Output

- Code: `v14/job10c2/`. Report: `v14/REPORT_job10c2.md`. Read-through: `v14/READTHROUGH_job10c2.md`.
- Data, not in git: `$PITCHIQ_DATA/fits/v14/job10c2/` (`refit.json`, `forecast_predicted.json`, `forecast.json`,
  `forecast_serial.json`, `before/`), and the rebuilt `fits/v14/bundle/` files.
- In git: `app/engine_v14_bundle.json`, `app/fixtures/engine_v14_chances.json`, `app/engine_v14_bench.html`.

## Report (`v14/REPORT_job10c2.md`)

Plain words. Short. Answer first. Nothing is called done, fixed, passed or verified unless the command ran in this
session and its output is pasted.

1. **Answer** (a few lines): the refit ran / parked; new bundle hash; all tests pass or not; forecast check pass or
   fail with the three numbers per split (predicted, real gap, standard error); how many of the 42 read-through calls
   changed; "Row 9 changed / did not change", "Row 13 changed / did not change".
2. **Checks 19.1-19.3 before and after** (the report lines, side by side; 19.4 as information).
3. **Read-through rows whose call changed**: before, after, both close lists. Every remark is "proposed".
4. **The table**: the 36 off-speed cells before and after (all six outcomes), with pitchers and pitches in each within
   fit. Name the cells that rest on the fewest pitchers.
5. **Forecast check**: the recipe as ruled, the predictions as committed (with the commit id), the scored numbers, the
   verdict by the rule as written.
6. **Tests**: pasted output of the guard, `test_refit`, `test_bundle`, and the `ok` / `FAIL` lines of the engine tests.
7. **Files changed**, each with its reason. Existing tests changed (expected: none in `app/engine_v14_test.js`;
   `fixtures_job3.py` as in step 2).
8. **Not done / not run**: job 7 and job 8 not re-run; contract not edited (proposed wording for line 364); anything
   that could not be done exactly as written.
9. Commit ids and the push output.

Reply to the loop manager with the answer section, or with "PARK: ..." as described above.
