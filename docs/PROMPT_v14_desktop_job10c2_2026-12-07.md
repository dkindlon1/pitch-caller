# Prompt: V1.4 job 10c part 2, the base refit (season-long method)

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first. Run every command from `C:/dev/pc-v14`
(Git Bash syntax). In every shell: `export PITCHIQ_DATA='C:\dev\pitchiq-data-final'`. Shell commands below write the
same folder as `D=C:/dev/pitchiq-data-final`.

**Your starting commit.** Run `git rev-parse HEAD` and write the result down as `START` (it should be `5adc6386` or a
later commit). Put it in the report. "The old bundle" means `git show $START:app/engine_v14_bundle.json` (hash
`bf8e56d9…`). "The engine" means `app/engine_v14.js` at `START`; this job never edits it.

**File and line numbers.** Every `file:line` below was checked at `5adc6386`. Job 10d (the engine fixes, contract
revision 17) may still get small review fixes, so lines in `app/engine_v14.js`, `app/engine_v14_test.js` and
`docs/SPEC_v14_output_contract.md` can move. Each citation also names the function, test or text. If a line has moved,
the name wins: find the code by name and say so in the report.

You know nothing about this project yet. Read these first, in this order:
1. `v14/loop/RULINGS.md`, all of it, including the last section "Drew's rulings (Dec 7, about 17:10)". Drew owns the
   project; never contradict or extend his rulings.
2. `v14/loop/HARD_LIMITS.md`, all of it, including the last section (the changed parking rule).
3. `v14/REPORT_job10a.md` and `v14/job10a/run.py` (the season-long, within-pitcher method; `cluster_cov` line 28,
   `mean_se` line 74).
4. `v14/REPORT_job10c1.md` lines 1-145 and `v14/job10c1/run.py` (`six`, line 100: the six-outcome within-pitcher fit;
   the 3-2 cells this job must reproduce).
5. `v14/job1/run.py`: `SPLITS` (26), `load_seasons` (59), `features` (74), `fit_A` (145), `pred_A` (154), `nll` (268),
   `passes` (435).
6. `v14/bundle/build.py` (`task_b12` 87, `code_commit` 876, `assemble` 885, `main` 959), `v14/bundle/setups.py`,
   `v14/bundle/fixtures_job3.py`, `v14/bundle/test_bundle.py`, `v14/bundle/SOURCES.md`.
7. `app/engine_v14_test.js`: the generator (lines 59-159, from the comment "the test's own random numbers" to
   `const cnt`), test 1 (209), test 8 (493), test 19 (936) and test 20 (1089). The file now holds tests 1 to 45.
8. The newest read-through: `v14/READTHROUGH_job10d.md` (the top note), `v14/job10d/readthrough.js` (**read it, never
   run it**), `v14/job10d/readthrough.json`, `v14/job10e/lib.js`, `v14/job10e/cases10e.js`.

## Why

The engine's base table (`bundle.base`: 12 counts x 5 kinds x 6 outcome chances) is pooled over all pitchers. Pitchers
who throw off-speed in a given count are not the same mix as pitchers who throw fastballs there, so the pooled table
flatters off-speed (job 10a: about 1.3 points of ball rate in most counts, 3.2 points at 3-2). Drew ruled (Dec 7):

> RUN it with job 10a's season-long method: each pitcher against himself over 2022-23, all six outcomes, one method at
> every count, no patch for 3-2 alone. The fastball cell is unchanged; each off-speed cell = the fastball cell plus that
> kind's within-pitcher difference per outcome, as v14/REPORT_job10c1.md shows for 3-2. Rebuild the bundle, run every
> test and coach check, show checks 19.1-19.3 before and after, run the forecast check by the rule in RULINGS.md, and
> list every read-through row whose call changes. Expect few calls to change; say plainly whether rows 9 and 13 change.

Later jobs (10g, late on the fastball; 10f, tag pooling) will rebuild parts of the bundle after this one. They need
your backup of the bundles as they were before the refit: see step 0.

## Settled by Drew (nothing here is open)

`v14/loop/RULINGS.md`, section "Drew's rulings (Dec 7, about 17:10)":

> A1: base table only. A2: exact expected extra log loss, weighted by fit-season counts, standard error of the
> real gap only. A3: leave a zero cell's pitches out of both sides and list them.
> The refit report also shows each off-speed cell's pitch count and standard error, old and new, and lists any
> call at 3-0 or 3-1 that changes.

and the standing rule, same file:

> Forecast check for a refit: before scoring, predict how much worse the corrected table should forecast from
> the size of the shift; it fails only if the real out-of-season gap is worse than that by more than 2
> standard errors. HS 2024 stays closed; 2025 and 2026 stay sealed.

What each means in this job:
- **A1.** Only `base` changes, and in it only the 36 off-speed cells (Curveball, Slider, Change-Up at 12 counts).
  `k`, `pieces`, `grades`, `groups.ratio` and `strike_rate` stay exactly as built on the pooled table (job 1's
  `fit_A`). Nothing else in the bundle changes.
- **A2.** The prediction is the exact expected extra log loss, weighted by fit-season pitch counts. The 2 standard
  errors are those of the real gap only; the prediction carries none. The formula is in step 4.
- **A3.** In the forecast check, a one-season refit cell with a chance at or below zero is left out of both the
  prediction and the scored gap, and listed in the report.
- **The report** carries a table of all 36 off-speed cells with pitch count and standard error, old and new, and a
  list of every call at 3-0 or 3-1 that changes (steps 3 and 6).

## What we don't want

- No new rule, cap, floor, clip, pull or threshold. No patch for one count. One method at all 12 counts.
- No edit to `app/engine_v14.js` or to `app/engine.js` (V1.3, never touched). Tests 19 and 20 are never edited.
- No HS data after 2023. HS 2024 stays closed; 2025 and 2026 stay sealed. No snapshot or archive file. **Never run
  `v14/job7/run.py`** (it opens 2024) and do not run `v14/job8`.
- **Never run `v14/job10e/readthrough.js`, `v14/job10d/readthrough.js` or `v14/job9c/readthrough.js`.** Each one
  overwrites a committed read-through. This job's scripts `require` the library files and write only under
  `v14/job10c2/` and to `v14/READTHROUGH_job10c2.md`.
- Do not run `python -m v14.bundle.sources` (it would overwrite the hand-written parts of `v14/bundle/SOURCES.md`).
- No pass rule changed after a number is seen. No test forced to pass.
- No grade from you. Only Drew grades read-through rows; anything you write about a row is marked "proposed".
- No `git add -A`. The folder `v14/loop/` belongs to the loop manager: do not add, edit or commit it. No force-push.
  Nothing touches `main`, tags, production or Supabase. Data files stay out of git.

## When to park, and when to decide

Stop and return **"PARK: <the question in one plain sentence>"** only when:
- a choice would change a call, or a bundle number that changes calls, and neither `RULINGS.md` nor this prompt
  settles it. Named cases:
  - the two-season refit table has a cell with a chance `<= 0`, `>= 1` or not finite, or `six` gives no fit for a
    cell (the bundle would then hold an invalid chance; no ruling covers it). Do not patch it;
  - after the rebuild, any bundle field other than the 36 off-speed base cells, `code_commit` and `hash` differs from
    the old bundle;
  - anything that would need `k`, `pieces`, `grades`, `groups.ratio` or `strike_rate` to change;
- a pass rule fails. A failed forecast check is a PARK that is shown to Drew with the full table;
- test 19 or test 20 fails (find the cause first, then park with it; never force it);
- any one step would take more than one hour of compute.

A result that goes against what Drew expects is **reported plainly, at the top of the report, not parked**, unless a
pass rule fails. Example: he expects few calls to change. If many change, or rows 9 or 13 change, say so first.

For anything else that is open (wording, a check's formula detail, numbering, file layout), take the option closest to
the existing code and contract and list it in the report under **"Decided by the loop"**: what was open, what you chose,
why it is the closest, file and line. The choices already made while this prompt was written are listed near the end;
copy them into that section.

A park message has: the question, the options, what each would change in the calls, the evidence with file and line,
and your recommendation marked as your own. Say which files are modified, which commits are local and not pushed, and
what state the bundle files are in (see "If you stop after the rebuild has started"). Never guess a ruling to keep
moving.

## The refit, exactly

Rows: job 1's `load_seasons()` (`v14/job1/run.py:59`; opens only the HS 2022 and 2023 cache files, asserts the seasons,
runs the 2026 guard), then job 1's `features()` (`v14/job1/run.py:74`), which sorts the rows and adds `game` and `t6`.
Kinds (`t6`): 0 missing, 1 Fastball, 2 Curveball, 3 Slider, 4 Change-Up, 5 other. Outcomes, in order: ball, hbp, called,
whiff, foul, inplay. Count index `ci = balls * 3 + strikes` (`ci_of`, `v14/job10a/run.py:23`); the count as text is
`v14.job10c1.run.COUNTS[ci]` (`v14/job10c1/run.py:19`).

1. `A = J.fit_A(d)` (`v14/job1/run.py:145`) on all rows: the pooled table, shape 12 x 6 x 6. This is today's
   `bundle.base`.
2. Drop unknown pitchers (`pid == 0`), as `v14/job10c1/run.py:32` does. Keep the row order. Call the result `dk`.
3. For each of the 12 counts `c` (as text) and each kind `k` in (2 Curveball, 3 Slider, 4 Change-Up), call
   `v14.job10c1.run.six(dk, c, (k,), KIND[k])` (`v14/job10c1/run.py:100`). **Reuse this function; do not rewrite it.**
   It takes the rows at count `c` whose kind is Fastball or `k`, keeps the pitchers who threw both at that count in
   2022-23 (one intercept per pitcher across both seasons), and for each of the six outcomes fits the outcome on a kind
   indicator with pitcher intercepts. `W[ci, k, o] = r["outcomes"][o]["within"]`.
4. The refit table `Ar` is a copy of `A` with `Ar[ci, k, :] = A[ci, 1, :] + W[ci, k, :]` for `k` in (2, 3, 4). This is
   the same sum as `v14/job10c1/run.py:231-236` (the bundle's fastball cell plus the within-pitcher difference).
5. Fastball (1), other (5) and missing (0) are not touched: `Ar[:, (0, 1, 5), :] == A[:, (0, 1, 5), :]` bit for bit.
   ("Off-speed" is kinds 2, 3, 4 in job 10a and job 10c1: `v14/job10a/run.py:20`, `v14/job10c1/run.py:22-23`.)
6. No pseudo-pitches, shrinkage or clipping are added. The six differences sum to 0 for each cell, so each row still
   sums to 1 (`v14/REPORT_job10c1.md` lines 123-126).
7. A cell is **bad** if `six` returns `pooled: None` for it, or a `within` that is not finite (no pitcher threw both),
   or any of its six chances in `Ar` is `<= 0`, `>= 1` or not finite. In the two-season table a bad cell is a
   **PARK** (name the cell, its fastball cell, its six differences, its pitchers and pitches). From the tables in
   `v14/REPORT_job10c1.md` none is expected: the smallest is about 0.004 (3-0 Curveball, hit by pitch).

`bundle.base` becomes `Ar` for kinds 1-5 at every count. Every other bundle field keeps using `A`.

## Steps

### Step 0. Guard, backup, "before" captures (changes nothing in git)

```
git rev-parse HEAD                      # START
mkdir -p v14/job10c2
python tests_guard_2026.py
node app/engine_v14_test.js > v14/job10c2/test_before.txt
git status --short
```

- Paste the guard output in the report. Its last line must be `0 failures`.
- `test_before.txt` must end with `ALL TESTS PASSED`. Its lines starting `19.1`, `19.2`, `19.3` (and `19.4`, report
  only) are the "before" for those checks.
- **Backup, outside git, kept for good.** Later jobs need it. Make
  `$D/fits/v14/bundle_backup_pre_refit_job10c2/` and copy into it, from `$D/fits/v14/bundle/`: `bundle_v14.json`
  (hash must start `1c1d1a16`), `bundle_v14_serial.json` (same hash), `bundle_v14_job9.json` (hash must start
  `bf8e56d9`, the same as `app/engine_v14_bundle.json`), `setups_job9_build.json` and the folder `parts/`. (A
  bundle's hash is the `"hash"` field of its JSON.) Add a
  `README.txt`: what the folder is, `START`, the three hashes, the date. If the folder already exists, do not
  overwrite it: check its hashes and use it. Never delete it. Paste the hashes in the report.

### Step 1. Pass rules, committed alone, before any number they judge is read

Write `v14/job10c2/PASS_RULES.md` with exactly the text of "Pass rules" below, including the forecast formula of
step 4. Commit only that file and push:

```
git add v14/job10c2/PASS_RULES.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10c part 2: pass rules, written before any number is read"
git push origin feat/v14-partner
```

Add this session's attribution lines to every commit message. Do not run the refit on real data before this commit.
`PASS_RULES.md` is never edited again.

### Step 2. New code (new files only; commit and push)

New folder `v14/job10c2/` with an empty `__init__.py` and:

- `refit.py`
  - `within_table(d)` -> `(W, info)`: "The refit, exactly" steps 2-3. `info` holds, per count and kind, what `six`
    returns: the six differences, `se_within`, `within_pitchers`, `within_pitches`, `within_kind`.
  - `refit_table(A, d, strict=True)` -> `(Ar, info)`: steps 4-7. With `strict=True` a bad cell raises an error that
    names it. With `strict=False` (used only by the forecast check) bad cells are returned in `info["bad_cells"]`.
  - `python -m v14.job10c2.refit` prints the 36 cells before and after, writes
    `$PITCHIQ_DATA/fits/v14/job10c2/refit.json` and writes `v14/job10c2/cells.md` (the table of step 3).
- `forecast.py`: step 4.
- `test_refit.py`: the checks under "Tests to add".
- `bundle_diff.py`: step 5.
- `readthrough.js` and `threeball.js`: step 6.

Commit these files by name and push. They change nothing that exists.

### Step 3. The refit table, its tests, and the table of cells

```
python -m v14.job10c2.refit
python -m v14.job10c2.test_refit --table
```

Both must pass before going on. Paste the output.

Also now, while the bundle is still the old one: `node v14/job10c2/readthrough.js $START --check`. With `--check` the
script only builds the 42 states and checks that the engine on the old bundle reproduces
`v14/job10d/readthrough.json`, 42 of 42 (step 6b, pass rule 8), and writes nothing. If it does not: PARK before
anything is rebuilt.

`cells.md` is the table Drew asked for: one row per off-speed cell (3 kinds x 12 counts = 36 rows), with:
- **Old (pooled) pitch count:** the number of 2022-23 pitches of that kind at that count, all rows, unknown pitchers
  included. These are the pitches `fit_A` counts (`v14/job1/run.py:146-148`), before its 5 pseudo-pitches.
- **Old standard error, per outcome:** `mean_se((y == o).astype(float), game)["se"]` on those same rows
  (`v14/job10a/run.py:74-79`: the standard error of a rate, clustered by game with G/(G-1)). The 5 pseudo-pitches are
  ignored in it; say so under the table.
- **New (refit) pitch count:** `six`'s `within_pitchers`, `within_pitches` and `within_kind`
  (`v14/job10c1/run.py:141-142`): the pitchers who threw both that kind and a fastball at the count, their pitches,
  and how many of those are the kind.
- **New standard error, per outcome:** `six`'s `se_within` (`v14/job10c1/run.py:135`): the game-clustered standard
  error of the within-pitcher difference. The fastball cell it is added to is held fixed. Under the table, give the
  fastball cell's own pitch count and `mean_se` standard error per outcome at each count (12 rows), so the reader sees
  how small it is, and say in one line that the new figure leaves it out.
- Print each standard error to 4 decimals, old / new, for all six outcomes. Name the three cells with the fewest
  within-pitcher pitches.

### Step 4. The forecast check (before any bundle file changes)

Settled by existing code:
- Out of season = job 1's two splits (`SPLITS`, `v14/job1/run.py:26`): fit on 2022 and score 2023; fit on 2023 and
  score 2022. HS 2022-23 only. Each split is judged on its own, as job 1's rule does (`passes`,
  `v14/job1/run.py:435-442`); the check fails if either split fails.
- "The table" = the table alone: job 1's `pred_A` (`v14/job1/run.py:154`). No pitcher or hitter ratios.
- Forecast score = job 1's log loss per pitch, natural log: `J.nll` (`v14/job1/run.py:268`).
- Standard error = job 10a's `mean_se` (`v14/job10a/run.py:74-79`), clustered by game through `cluster_cov`
  (`v14/job10a/run.py:28-34`). `mean_se` returns a dict: the mean is `["rate"]`, the standard error is `["se"]`.

**The formula (Drew's A2 and A3).** For one split, with fit season F and scored season S:

- `d = J.features(J.load_seasons())`; `d_F`, `d_S` = its rows of season F and of season S.
- `p[c, k, o]` = the **pooled** cell: `A_F = J.fit_A(d_F)`.
- `q[c, k, o]` = the **refit** cell: `Ar_F, info = refit_table(A_F, d_F, strict=False)`. Both tables use fit-season
  rows only (the within-pitcher fits use pitchers who threw both kinds at the count in season F).
- `Z` = the zero cells: the off-speed cells `(c, k)`, `k` in (2, 3, 4), that are bad in `Ar_F` (a chance `<= 0`,
  `>= 1` or not finite, or no fit).
- `n[c, k]` = the number of rows of `d_F` at count `c` with kind `k` (all rows, unknown pitchers included).
- `N` = the number of rows of `d_F` that are not in a cell of `Z` (every kind, fastball, other and missing included).

```
predicted = ( sum over off-speed cells (c, k) not in Z of  n[c, k] * sum over the six outcomes o of  p[c, k, o] * ln( p[c, k, o] / q[c, k, o] ) ) / N
```

- **Which way round.** `sum of p * ln(p / q)` is the expected extra log loss, per pitch in the cell, of forecasting
  with the refit cell `q` when the pitches really come out at the pooled rates `p`. A forecaster who says `q` pays
  `-sum p ln q` on average and one who says `p` pays `-sum p ln p`; the difference is `sum p ln(p / q)`, never below 0.
  That is the right way round here: the scored season's off-speed pitches are again a pool of all pitchers, so the
  pooled table describes what they do, and the refit table is expected to forecast them worse by exactly this much.
  (`sum q ln(q / p)` would be the cost of using `p` if `q` were what happens; it is not used.)
- **Real gap.** On the rows `i` of `d_S` that are not in a cell of `Z`:
  `g_i = J.nll(J.pred_A(Ar_F, d_S), y)[i] - J.nll(J.pred_A(A_F, d_S), y)[i]` (0 on every fastball, other and missing
  row). `r = mean_se(g, game)` on those rows; `gap = r["rate"]`, `se = r["se"]`.
- **Verdict.** The split **fails** only if `gap > predicted + 2 * se`. Otherwise it passes.
- **A3.** The pitches of a cell in `Z` are out of both sides: out of `n` and `N` in the prediction, out of the rows of
  the real gap. Every such cell is listed: count, kind, its six refit chances, its within-fit pitchers and pitches, and
  the fit-season and scored-season pitches left out.

`forecast.py` has two commands, so the prediction is on record before any scored-season outcome is scored:

```
python -m v14.job10c2.forecast predict     # writes $PITCHIQ_DATA/fits/v14/job10c2/forecast_predicted.json, prints both predictions and both Z lists
```

`predict` computes each split's numbers from that split's fit-season rows only. Write the two predictions and the two
`Z` lists into a new file `v14/job10c2/PREDICTIONS.md`, commit it alone and push. Then:

```
python -m v14.job10c2.forecast score            # the two splits through pool_map -> forecast.json
python -m v14.job10c2.forecast score --serial   # the same in one process -> forecast_serial.json
```

`score` must refuse to run if `forecast_predicted.json` is missing, and must recompute the prediction and stop if it
differs from the file. The two result files must hold the same numbers. If a split fails: PARK, with the table
(predicted, gap, se, gap minus predicted in standard errors, `Z`) for both splits. Nothing in the bundle has changed at
this point.

### Step 5. Bundle code, then the rebuild in two stages

**5a. Edits to existing files** (list each in the report with its reason):

- `v14/bundle/build.py`
  - `task_b12` (line 87): after `A = J.fit_A(d)` (line 89), also compute `Ar, info = refit_table(A, d)`; return
    `A_refit` and `refit` (the info, as plain lists and numbers) next to the unchanged `A` and `A_sha256`. Everything
    else in the task keeps using `A`. `main` keeps passing the pooled `A` to `task_b4b` (line 979) and keeps the
    `A_sha256` assertion (line 973): that is A1.
  - `assemble` (lines 886-888): build `base` from `r12["A_refit"]` instead of `r12["A"]`. Nothing else.
  - `code_commit` (line 878): add the files `v14/job10a/run.py`, `v14/job10c1/run.py` and `v14/job10c2/refit.py` to
    the paths checked for uncommitted code, because the build now imports from them. (Name the files, not the
    folders: this job writes output files into `v14/job10c2/`.)
- `v14/bundle/fixtures_job3.py` lines 87-92 (in `main`): `A = J.fit_A(d)` is no longer the bundle's base. Use
  `A, _ = refit_table(J.fit_A(d), d)`, fix the comment, and keep the assertion that it equals `bundle.base` in every
  cell. The rest of the file is unchanged: test 8's expected chances then come from job 1's own `pred_B` on the refit
  table, and the history summaries' E is counted against the same table, as the engine does (`summarize_history`,
  `app/engine_v14.js:381`).
- `v14/bundle/sources.py` line 34: the `base` row's "How" text, to say Fastball and other are job 1's `fit_A`, and
  Curveball, Slider and Change-Up are the Fastball cell plus the within-pitcher difference (job 10c part 2). Do not
  run the script.
- `v14/bundle/SOURCES.md`, by hand: the same `base` row (line 12), plus a short section "Job 10c part 2" at the end
  with the new hashes (after 5c). Its header line 3 still names an older hash (`da10cea0…`); leave it and note it in
  the report.
- `docs/SPEC_v14_output_contract.md`, facts only, **no revision change** (it stays revision 17: no input, formula or
  output changes): (1) the comment on the `base:` line of section 5 (line 363, "HS model A, fit on 2022 + 2023")
  becomes "HS 2022 + 2023: Fastball and other from model A (pooled); Curveball, Slider, Change-Up = the Fastball cell
  plus that kind's within-pitcher difference (job 10c part 2)"; (2) one paragraph after the paragraph that starts
  "**In the bundle, not read by the engine since revision 17**" (line 409): what the refit is in two sentences, and
  that `k`, `strike_rate`, `pieces`, `grades` and `groups.ratio` are still as built against the pooled model A table
  (Drew, Dec 7: "A1: base table only"); (3) one line at the top of the change log (line 478): "Dec 7 (no revision
  change, Drew): base refit, job 10c part 2 ...". Nothing else in the contract.

Commit these by name, **locally; do not push yet** (they are pushed with the final commit, so a park leaves the remote
branch building the old bundle). The build refuses to run from uncommitted code. `v14/job7/run.py:98-102` also asserts
that the base equals `fit_A`; job 7 is never re-run and its file is not edited. Note it under "Not done".

**5b. Stage one.**

```
python -m v14.bundle.build
python -m v14.bundle.build --serial
git checkout -- app/engine_v14_bundle.json
```

- The two hashes printed must be equal. Call it H1.
- The parallel build has no switch to skip its copy into `app/` (`build.py:994-997`), and that copy is a first-stage
  bundle with no `setups`, which the engine refuses to load. The `git checkout` line puts the old, loadable bundle
  back at once. `app/engine_v14_bundle.json` must never be left as the first-stage file.

**5c. Stage two.** Edit `v14/bundle/setups.py`: line 28 `BASE_HASH = "<H1>"`, and the docstring line 14 and the
assertion text on line 124 to say the base bundle is the job 10c part 2 first-stage bundle. Commit that edit by name,
locally (the script refuses uncommitted code). Then:

```
python -m v14.bundle.setups
python -m v14.job10c2.bundle_diff
python -m v14.bundle.fixtures_job3
node app/engine_v14_bench_build.js
python -m v14.job10c2.test_refit
python -m v14.bundle.test_bundle
python tests_guard_2026.py
node app/engine_v14_test.js > v14/job10c2/test_after.txt
```

- `setups` writes `fits/v14/bundle/bundle_v14_job9.json` and `app/engine_v14_bundle.json`. Call its hash H2.
- `bundle_diff.py` walks two bundle files and prints every leaf that differs, as a count per top-level field and, for
  `base`, a grid of count x kind. It compares the backup of step 0 with the new files, twice: `bundle_v14.json` old
  against new, and `bundle_v14_job9.json` old against new. It writes `v14/job10c2/bundle_diff.txt`. **Paste it in the
  report.** It must show differences only in `base` under Curveball, Slider and Change-Up (36 cells, 216 numbers),
  `code_commit` and `hash`. Anything else: find the cause, then PARK.
- `test_bundle` must print `0 failures`. `test_after.txt` must end with `ALL TESTS PASSED`, tests 1 to 45.
- `app/engine_v14_test.js` should need no edit. If a test fails, find the cause. If the cause is a number in the test
  that was worked out from the old table, change only that number and list it with the reason. If the failing test
  checks a call or a coach idea, or it is test 19 or test 20, or you are not sure the cause is the table: PARK. Never
  loosen a check.

**If you stop after the rebuild has started** (a park, or an error you cannot fix), leave things loadable and say so:
copy the new files from `$D/fits/v14/bundle/` to `$D/fits/v14/job10c2/after/` for inspection; copy the backup of
step 0 back over `$D/fits/v14/bundle/`; run
`git checkout $START -- app/engine_v14_bundle.json app/fixtures/engine_v14_chances.json app/engine_v14_bench.html`;
run `node app/engine_v14_test.js` and paste its last line (`ALL TESTS PASSED` on the old bundle). List the local
commits that are not pushed (5a, 5c). Do not push them.

### Step 6. Checks 19.1-19.3, the read-through, and calls at 3-0 and 3-1

**6a.** From `test_before.txt` and `test_after.txt`, show the lines starting `19.1`, `19.2`, `19.3` (and `19.4`, which
is report-only) side by side, before and after.

**6b. `v14/job10c2/readthrough.js`** (`node v14/job10c2/readthrough.js $START`). It requires `../job10e/lib.js` and
`../job10e/cases10e.js` and writes only `v14/READTHROUGH_job10c2.md`, `v14/job10c2/readthrough.json` and
`v14/job10c2/changed.md`.

- Three things are loaded: the engine `app/engine_v14.js` (first check `git diff --quiet $START -- app/engine_v14.js`:
  it must be unchanged); the old bundle from `git show $START:app/engine_v14_bundle.json` (hash must start
  `bf8e56d9`); the new bundle from the working tree (hash H2).
- **The 42 states are job 10e's**, the ones `v14/READTHROUGH_job10d.md` uses: the 42 situations of
  `v14/job9/cases.js` with their at-bat logs, seed 20261205. Build them as `v14/job10d/readthrough.js:21-34` does:
  `build({ E, B })` from `cases10e.js`, with `E` = the engine job 10e used,
  `git show 367c4b7299d1ed2a89ae125b0bedc1c0837265e1:app/engine_v14.js` (the commit named on line 3 of
  `v14/job10d/changed.md`), written to a temp folder as `v14/job10d/engines.js:8-13` does, and `B` = the **old**
  bundle. Check: each row's at-bat log equals the `at_bat` of the same row in `v14/job10d/readthrough.json`, 42 of 42.
- **Before** = the engine at `START` on the old bundle, each state, seed 20261205, the row's coach choices. It must
  reproduce `v14/job10d/readthrough.json` in 42 of 42 rows: `call`, `spot`, `spot_source`, `among`, `label`,
  `reason_line`, `close_list` (build the close-list line as `closeLine`, `v14/job10d/readthrough.js:48-57`). If it
  does not, stop and PARK: the committed read-through is not the starting point.
- **After** = the same engine on the new bundle, the same states, seed and coach choices.
- Compare the eight fields job 10d compared (`FIELDS`, `v14/job10d/readthrough.js:76`): pitch, intent, spot, spot
  source, label, reason line, the group the draw was made among, and the close-list line with its draw chances. Also
  note any row where the walk option appears or goes away.
- `v14/READTHROUGH_job10c2.md`: job 10d's row layout, every row marked "proposed", each row ending with a line
  "Before the refit: <call>; label; drawn among". At the top, the table of changed rows.
- `v14/job10c2/changed.md`: for every row where any of the eight fields changed, old and new side by side: call (pitch,
  intent, spot), label, group, close list, reason line. Then, always, rows 9 and 13 with both close lists and one plain
  sentence each: "Row 9: the call changed." or "Row 9: the call did not change." (the same for row 13). Then the rows
  at 3-0 or 3-1, each with "changed" or "did not change".
- One line of information, as job 10d gives it: in how many of the 28 made rows the new bundle would have made a
  different at-bat log (`build` with the new bundle; if it throws for a row, say which). The states compared stay job
  10e's.

For orientation, from the committed `v14/job10d/readthrough.json` (the old bundle): row 9 ("3-2 late") is Curveball,
strike, no spot; row 13 ("Bases loaded, full count, late") is Changeup, strike, no spot; the rows at 3-0 or 3-1 are
4, 5, 6, 7, 19, 20, 31 and 32. Take the counts from the rows themselves, not from this list.

**6c. `v14/job10c2/threeball.js`** (`node v14/job10c2/threeball.js $START`): every call at 3-0 or 3-1 that changes.

- (a) The read-through rows at 3-0 or 3-1, from 6b.
- (b) A paired run on generated situations. The generator is the test file's own, taken the way `v14/job10e/lib.js`
  takes it (`lib.GEN`, lines 62-67): `r = GEN.rngFrom(20261207)`, then `GEN.randomSituation(r)` again and again in one
  stream. Skip a situation that is over (`GEN.gameOver`). Keep it only if its own count is 3-0 or 3-1, until there are
  **2,000 at 3-0 and 2,000 at 3-1** (4,000 situations; a kept situation beyond 2,000 for its count is dropped). Call
  each with its own generated seed and no coach choices (`lib.noCoach()`), once on the old bundle and once on the new,
  same engine.
- **Hard rules, on every one of the 8,000 calls:** intent is `strike` and spot is `null` (Drew: no chase at 3-0 or
  3-1; strike intent, no spot). For the read-through rows use test 1's own rule, coach choices included
  (`app/engine_v14_test.js:229-236`). One violation on either bundle is a failed pass rule: PARK with the situation.
- Report: how many of the 2,000 calls at each count change pitch (intent and spot cannot change if the hard rules
  hold); the changes grouped by old call -> new call, by app kind of the pitch and intent (for example "CB strike ->
  FB strike: 37"), per count; and how many keep the call but change the close list or the group. Write every changed
  situation to `v14/job10c2/threeball.md` (index, count, the arsenal's kinds, old call, new call, both close lists) and
  the numbers to `v14/job10c2/threeball.json`. The grouped table goes in the report.
- This run is a few seconds in one process; it needs no pool.

Drew expects few calls to change. That is not a pass rule. Report the counts as they are.

**Context only (it changes nothing in this job's method).** A reviewer of job 10d found that since job 10d the engine
calls a fastball chase-up more than twice as often in simulated games (3.0% to 6.8% of pitches): an untagged fastball
strike no longer starts setup 1, while the chase-up still does. So do not be surprised by fastball chase-up calls in
the read-through at counts other than 3-0 and 3-1 (2-0 is strike-only too). They come from the engine, which is the
same before and after here, so they are on both sides of every comparison and are not an effect of the refit. Do not
fix, explain away or park on them. At 3-0 and 3-1 a chase call is still a broken hard rule (pass rule 7).

### Step 7. Report, commit, push

Write `v14/REPORT_job10c2.md` (see "Report"). Then commit named paths only and push:

```
git add v14/job10c2 v14/REPORT_job10c2.md v14/READTHROUGH_job10c2.md v14/bundle/SOURCES.md app/engine_v14_bundle.json app/fixtures/engine_v14_chances.json app/engine_v14_bench.html
git status --short            # nothing else staged; v14/loop/ not staged; app/engine.js, app/engine_v14.js and the committed read-throughs of jobs 9c, 10d, 10e unchanged
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10c part 2: base refit, season-long method - off-speed cells = fastball cell + within-pitcher difference; bundle <H2 first 8>; tests, forecast check, read-through, report"
git push origin feat/v14-partner
```

(Files edited in 5a and 5c are already in local commits; add any of them you touched again, by name.) If the push is
refused because the branch moved, `git pull --no-rebase` and push again; never force. If that pull changed
`app/engine_v14.js`, `app/engine_v14_test.js` or `v14/bundle/`, re-run step 5c's tests and step 6 before pushing and
say so in the report.

Paste `git log --oneline -8` and the push output in your reply.

## Tests to add (`v14/job10c2/test_refit.py`)

`--table` runs 1-6 (no bundle needed). With no flag it runs all. It prints `ok` / `FAIL` per check and `N failures`.

1. Fastball, other and missing cells of `Ar` equal `A` bit for bit, at all 12 counts.
2. Each off-speed cell equals the fastball cell plus `six`'s within-pitcher difference, outcome by outcome (recomputed
   in the test straight from `six`, difference 0).
3. For every count and kind the six differences sum to 0 within 1e-12, and each `Ar` row sums to 1 within 1e-9 (the
   tolerance of `v14/bundle/test_bundle.py:61`).
4. Every `Ar` cell for kinds 1-5 is above 0 and below 1.
5. The 3-2 cells match `v14/REPORT_job10c1.md` lines 128-137 to 4 decimals (ball, hbp, called, whiff, foul, inplay):
   Curveball 0.3958 0.0161 0.1419 0.1517 0.1216 0.1729; Slider 0.3977 0.0129 0.1204 0.1734 0.1184 0.1772;
   Change-Up 0.3685 0.0105 0.0812 0.2010 0.1618 0.1769; Fastball 0.3329 0.0088 0.0790 0.1272 0.2110 0.2411.
6. On a small made-up data set (fixed seed, built in the test): two calls of `refit_table` give the same bytes; a cell
   where no pitcher threw both raises with `strict=True` and is listed in `bad_cells` with `strict=False`.
7. `app/engine_v14_bundle.json`: `base` equals `Ar` in every cell (kinds 1-5, 12 counts).
8. Nothing else changed: against the step 0 backup of `bundle_v14_job9.json`, every top-level field except `base`,
   `code_commit` and `hash` is equal; inside `base`, every Fastball and other cell is equal. The same for
   `fits/v14/bundle/bundle_v14.json` against its backup.
9. Serial equals parallel: `bundle_v14.json` and `bundle_v14_serial.json` have the same hash; `forecast.json` and
   `forecast_serial.json` hold the same numbers.

## Pass rules (copy into `v14/job10c2/PASS_RULES.md` in step 1; never change them after)

1. Guard: `python tests_guard_2026.py` ends with `0 failures`, at the start and after the rebuild.
2. `python -m v14.job10c2.test_refit` shows 0 failures. Its yes/no facts: fastball, other and missing cells bit for
   bit the same; every row sums to 1; every cell above 0 and below 1; the 3-2 cells as job 10c1 printed them; nothing
   else in the bundle changed; serial equals parallel.
3. `python -m v14.bundle.test_bundle` shows 0 failures.
4. `node app/engine_v14_test.js` ends with `ALL TESTS PASSED` (tests 1 to 45); tests 19 and 20 pass and are not edited.
5. Forecast check, each of job 1's two splits on its own: copy here, word for word, the block of step 4 from "The
   formula" to the end of "A3". A split fails only if `gap > predicted + 2 * se`.
6. The bundle differs from the old one only in the 36 off-speed base cells, `code_commit` and `hash`
   (`bundle_diff.txt`).
7. Hard rules: every call at 3-0 or 3-1 in the paired run (8,000 calls) has intent strike and no spot; every
   read-through row at 3-0 or 3-1 passes test 1's rule; on both bundles.
8. The engine at `START` on the old bundle reproduces `v14/job10d/readthrough.json`, 42 of 42.
9. Not pass or fail, reported as they are: the number of read-through rows that change, whether rows 9 and 13 change,
   the number of calls at 3-0 and 3-1 that change, the before and after of checks 19.1-19.3.

If any of 1-8 fails: PARK.

## Heavy work, seeds, run time

- The machine has 24 cores. Parallel work goes through `hitter_data.v14_common.pool_map` (line 76): workers = cores
  minus 2 (`WORKERS`, line 37), memory guard 48 GB (`MEM_GUARD_GB`, line 38), one BLAS thread per worker. The build
  already does this; `forecast score` uses it for the two splits.
- The refit and the forecast check have no random numbers. The build's only seed is job 1's fold seed (`FOLD_SEED`,
  unchanged). The read-through uses seed 20261205; the paired run uses generator seed 20261207 and each situation's own
  seed. Serial and parallel runs must give the same hashes and numbers (test 9); show both in the report.
- Expected compute: refit under 1 minute (job 10c1's 48 fits took 9 seconds); forecast check 1-2 minutes; each bundle
  build under 2 minutes (job 3's took 23 s parallel and 38 s serial, `$D/fits/v14/bundle_build_job3.log` and
  `bundle_build_serial_job3.log`; job 5 added work); setups, fixtures and bundle test a few minutes; engine tests a few
  minutes, twice; read-through and paired run under 2 minutes. About 20 minutes in all.
- If any one step runs past one hour: stop it and PARK.

## Already decided by the loop (copy into the report's "Decided by the loop"; none changes a call)

1. **Standard error of the real gap:** job 10a's `mean_se` (`v14/job10a/run.py:74`), not job 1's game bootstrap
   (`boot_diff`, `v14/job1/run.py:290`). Both are clustered by game; the refit's method is job 10a's, and `mean_se`
   needs no seed.
2. **A3, the denominators:** a zero cell's pitches also leave the per-pitch denominators (`N`, and the rows of the real
   gap), so both sides are means over the same kind of pitches.
3. **A3, a one-season cell with no fit** (no pitcher threw both kinds at that count in the fit season) is treated as a
   zero cell: left out of both sides and listed.
4. **Predictions file:** the predictions go in their own committed file, `PREDICTIONS.md`, so `PASS_RULES.md` is never
   edited after it is committed (hard limit 3).
5. **The cell table's standard errors:** old = `mean_se` of the kind's own rate in the cell; new = `six`'s `se_within`
   with the fastball cell held fixed and shown beside it. Both are existing code; no new estimator is written.
6. **Pitch counts and unknown pitchers:** the old count includes unknown pitchers (as `fit_A` does); the within fits
   leave them out (as job 10c1 does).
7. **The paired run at 3-0 and 3-1:** 2,000 situations per count, generator seed 20261207, the generator's own count
   kept (situations are filtered, not altered), no coach choices so every call is the engine's own.
8. **Read-through states:** job 10e's 42 states (logs made by the engine before job 10d on the old bundle), so before
   and after are compared on the same state; the eight fields job 10d compared.
9. **Test 8's fixtures:** the refit table is used both for the chances and for the summaries' E (one table, as the
   engine uses).
10. **Contract:** three factual edits, no revision change, because the contract is the document that says what the
    data file holds and "HS model A" would be wrong for 36 cells; no input, formula or output changed.
11. **Push order:** the bundle code edits stay in local commits until the final push; the first-stage copy in `app/`
    is put back with `git checkout` at once.

## Output

- Code and small outputs, in git: `v14/job10c2/` (`PASS_RULES.md`, `PREDICTIONS.md`, `refit.py`, `forecast.py`,
  `test_refit.py`, `bundle_diff.py`, `readthrough.js`, `threeball.js`, `cells.md`, `bundle_diff.txt`,
  `test_before.txt`, `test_after.txt`, `readthrough.json`, `changed.md`, `threeball.md`, `threeball.json`).
  Report: `v14/REPORT_job10c2.md`. Read-through: `v14/READTHROUGH_job10c2.md`.
- Also in git: `app/engine_v14_bundle.json`, `app/fixtures/engine_v14_chances.json`, `app/engine_v14_bench.html`, the
  edited `v14/bundle/` files, the contract's three factual edits.
- Data, not in git: `$D/fits/v14/job10c2/` (`refit.json`, `forecast_predicted.json`, `forecast.json`,
  `forecast_serial.json`), the rebuilt files in `$D/fits/v14/bundle/`, and the backup
  `$D/fits/v14/bundle_backup_pre_refit_job10c2/` (kept).

## Report (`v14/REPORT_job10c2.md`)

Plain words. Short. Answer first. Nothing is called done, fixed, passed or verified unless the command ran in this
session and its output is pasted.

1. **Answer** (a few lines): the refit ran or parked; `START`; the new bundle hashes H1 and H2; all tests pass or not;
   the forecast check, pass or fail, with predicted, real gap and standard error per split; how many of the 42
   read-through rows changed call (pitch, intent or spot), and how many changed in any field; "Row 9: the call changed
   / did not change."; "Row 13: the call changed / did not change."; how many calls changed at 3-0 and at 3-1. If many
   calls changed, or row 9 or 13 changed, that sentence comes first.
2. **Checks 19.1-19.3 before and after** (the lines side by side; 19.4 as information).
3. **Calls at 3-0 and 3-1 that change:** the read-through rows at those counts, then the paired run's grouped table
   (old call -> new call, per count), the number that changed out of 2,000 each, and the hard-rule result (8,000 of
   8,000, both bundles). The full list is `v14/job10c2/threeball.md`.
4. **The 36 off-speed cells:** the six chances before and after; then the table of step 3 (pitch count and standard
   error, old and new), with the fastball rows and the three thinnest cells.
5. **Forecast check:** the formula as ruled, which way round and why (two lines), the predictions as committed (with
   the commit id), the scored numbers for both splits, serial and parallel, any zero cells left out (A3) with their
   pitches, the verdict by the rule as written.
6. **The bundle:** the backup folder and its hashes; H1 parallel and serial; H2; `bundle_diff.txt` pasted.
7. **Tests:** pasted output of the guard (twice), `test_refit`, `test_bundle`, and the `ok` / `FAIL` lines of the
   engine tests after the rebuild.
8. **Files changed**, each with its reason. Existing tests changed (expected: none in `app/engine_v14_test.js`;
   `fixtures_job3.py` as in step 5a), each with its reason.
9. **Decided by the loop:** the eleven items above, plus anything you decided, each with what was open, what was
   chosen, why it is closest to the existing code and contract, file and line.
10. **Not done / not run:** job 7 and job 8 not re-run (`v14/job7/run.py:98-102` would now refuse the bundle);
    `sources.py` not run; the older hash in `SOURCES.md` line 3; any citation in this prompt whose line had moved;
    anything that could not be done exactly as written. The ids of the earlier commits (pass rules, predictions).
11. **Read-through rows that changed** (the report ends with this table): every row where any of the eight fields
    changed, old and new side by side: number, situation, what changed, call before, call after, label before, label
    after. Under it, the two sentences for rows 9 and 13. Every remark is "proposed".

Reply to the loop manager with the answer section, your "Decided by the loop" list, the final commit id and the push
output; or with "PARK: ..." as described above.
