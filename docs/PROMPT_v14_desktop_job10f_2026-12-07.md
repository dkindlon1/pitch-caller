# Prompt: V1.4 job 10f, tag pooling: setup 6 tag pairs pulled toward their kind pair by a measured amount (bundle change), then job 10e's scripts again

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

**DRAFT. Five choices in this prompt are not settled by Drew's rulings. They are marked [D1] to [D5] where they sit, and
each is written for the planner's recommended option. Do not build until the loop manager says each one is ruled. If
a mark below still says "open", PARK on it.**

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull` first. This job was planned at `5bf116a1`; every
`file:line` below is from that commit. Run `git rev-parse HEAD` and give the HEAD you started from in the report's
first lines. Set `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell. Run every command from `C:/dev/pc-v14`
(Git Bash syntax).

You know nothing about this project yet. Read these first, in this order:
1. `v14/loop/RULINGS.md` (Drew's rulings; Drew owns the project; never contradict or extend them).
2. `v14/loop/HARD_LIMITS.md` (limits for every job, and when to park).
3. `v14/loop/OPEN_MINORS.md` item 2 (script problems you fix in step 2).
4. `docs/SPEC_v14_output_contract.md` (the contract, revision 16): section 3.2 step 5 (lines 164-181), 4.2 step 4
   (lines 251-284), section 5 (lines 387-404).
5. `v14/bundle/setups.py` (all 222 lines: the script you change), `v14/bundle/build.py` lines 113-131, 161-168,
   854-882, `v14/bundle/test_bundle.py`.
6. `v14/job8/run.py` lines 385-442 and 476-512 (what the terms are), `v14/job8/report.py` lines 79-104 (the fields
   of `v14/job8/setups_measured.json`). **Do not open the term values yet** (see "Pass rules").
7. `app/engine_v14.js` lines 796-853 (how the engine reads the terms). **Not** `app/engine.js`: that is V1.3; this job
   never touches or reads it.
8. `v14/job10e/` (all scripts), `docs/PROMPT_v14_desktop_job10e_2026-12-07.md` ("Tests to add" and "Run time"),
   `v14/REPORT_job10e.md` sections 1 and 5, `v14/READTHROUGH_job10e.md` (top), `v14/job9/cases.js`.

## Why

Drew's words for this job:

> Tag pooling, a bundle change: setup 6 tag pairs pooled toward their kind pair, with the amount of pooling measured
> from the spread of the terms themselves, not chosen. Report every read-through call that changes. Then re-run job C's
> scripts on the new bundle and add the numbers to its report.

His ruling (`v14/loop/RULINGS.md:12-13`): "Tag pairs pooled toward their kind pair. May be built unattended; every
changed read-through call is shown to Drew." ("Job C" is job 10e.)

**What the words mean, with the code.**
- **A setup term** is a measured change in the six outcome chances of a pitch, given the pitch before it in the same
  at-bat. The engine multiplies the chances of a call by the `ratio` of every term that applies, then rescales
  (contract 3.2 step 5, lines 164-166; `app/engine_v14.js:827-853`). A term also carries `inplay_runs`, a change in
  the worth of a ball in play (contract 3.4; `app/engine_v14.js:834`).
- **Setup 6** is "this kind of pitch after that kind of pitch". It changes chances only: it never decides a close
  call, makes a label or gets a starting weight (contract line 283 and line 223; `app/engine_v14.js:629`).
- **A kind pair** is a setup 6 **base** term, for example `s6_FB_SL` (a slider after a four-seam fastball). There
  are 21 (`v14/job8/run.py:428-434`: fastball to fastball and fastball to changeup are left out, because setups 5 and
  3 cover them).
- **A tag pair** is a setup 6 **bonus** term, for example `s6_FB.rides_SL.sweeper`: the pitch before has shape tag
  "FB rides" and the call has "SL sweeper" (`v14/job8/run.py:435-443`; a tag is `kind shape`, contract line 176). There
  are 399. 23 have no pitches. The pairs fall into 30 pairs of kinds; 21 of those have a kind pair in setup 6 and 9
  do not (FB, SI, FC to each other, and FB, SI, FC to CH: 103 tag pairs, 5 of them with no pitches).
- **How they combine.** Job 8 fitted all terms together. A pitch that matches a tag pair also matches its kind pair
  (`v14/job8/run.py:506-509`: both columns are 1). So a tag pair's measured numbers are what the tags add **on top
  of** the kind pair. The engine does the same: a bonus term applies in addition to the base term and their ratios
  are multiplied (`app/engine_v14.js:811-815`, `:829-833`). A tag pair with ratio 1 and in-play change 0 means "this
  pair behaves exactly like its kind pair". **So "pooled toward the kind pair" means: each tag pair's own numbers are
  pulled toward zero.**
- **Where the numbers come from.** Job 8 measured the terms on pro pitches (MLB and Single-A 2021-2023, AAA 2023;
  `v14/job8/run.py:43`), each with a game-clustered standard error (`v14/job8/report.py:99`, `:103`). They are in
  `v14/job8/setups_measured.json` (in git, commit `468dd62c`). `v14/bundle/setups.py` turns them into bundle rows.
  **This job reads no pitch data to do the pooling.** It reads that JSON and the two job 8 files `setups.py` already
  reads (`value.json`, `main.json`).

What is wrong today, one line each:
- Many tag pairs are thin (a few dozen to a few thousand pitches) and their measured sizes are noisy. Job 8 flagged
  56 of them because two ways of working out the range disagree (`v14/REPORT_job8.md`, "Ranges").
- The only thing that holds a thin tag pair back today is the general count pull `n / (n + k)`
  (`v14/bundle/setups.py:154`), whose `k` was measured for something else (how fast an HS pitcher's own record takes
  over from the base table). Its size was not measured from the tag pairs.

## What we don't want

- **No engine change.** `app/engine_v14.js` is byte for byte the same before and after. The engine reads the pooled
  rows through the same fields (`ratio`, `inplay_runs`, `value_pulled`). If you find it cannot, PARK. `app/engine.js`
  is never touched.
- **No hand-set amount.** No tuning number, no cap, no minimum pull, no pitch-count cut-off. The amount comes only
  from the formula below. (The formula's "not below zero" for a spread is not a new floor: a spread cannot be
  negative, and the project's two existing spread estimators do the same, `v14/bundle/build.py:130`,
  `talent_spread.py:37`.)
- **Nothing else in the bundle changes.** The base table and every field other than the setup 6 tag-pair rows are the
  same before and after (the two exceptions, `code_commit` and `hash`, are named in step 4). The kind pairs, setups
  1-5, 7, 9, the profiles and the doors are not touched. `BASE_HASH` in `v14/bundle/setups.py:28` (`1c1d1a16…`) does
  **not** change: the base bundle `bundle_v14.json` is not rebuilt. `python -m v14.bundle.build` is **not** run.
- **No refit.** Job 8 is not run again. No new measurement on pitch data.
- **No judging by you.** You report numbers. You do not call a number good or bad, and you do not grade a read-through
  row: only Drew grades; every remark is marked "proposed".
- No HS data after 2023, no snapshot or archive file. Nothing touches `main`, tags, production or Supabase.
- No `git add -A`. The folder `v14/loop/` belongs to the loop manager: do not add, edit or commit it. No force-push.
- No player id, pitcher id or game id in any file that goes into git.
- Do not run `v14/job9c/readthrough.js`, `v14/job9c/predictability.js` or `v14/job9c/tilt.js`: they overwrite job
  9c's files when loaded. `require` only `v14/job9/cases.js`, `v14/job10e/lib.js` and `v14/job10e/cases10e.js`.

## The one change, exactly

**Which terms.** The setup 6 tag pairs: entries of `terms` in `v14/job8/setups_measured.json` with `setup == 6` and
`role == "bonus"`. **[D3, open; written for the recommendation]** All of them, including the 103 whose kinds have no
setup 6 kind pair. For those, "the kind pair" is the base term that already covers their kinds (setup 5 for fastball
to fastball, setup 3 for fastball to changeup), and their own numbers are pulled toward zero the same way.

**Which numbers.** Each tag pair has six measured numbers, each with its own standard error:
- the five landed log-odds shifts `landed_logodds[o]`, o = ball, called, whiff, foul, inplay, with errors
  `se_logodds[o]` (`v14/job8/report.py:89`, `:99`);
- the in-play run change `inplay_runs_per100_landed`, with error
  `(range90_inplay_aimed[1] - range90_inplay_aimed[0]) / (2 x 1.645 x aimed_factor)` (`v14/job8/report.py:103-104`
  builds that range as estimate ± 1.645 standard errors, times the aimed factor; the aimed factor is 1 for every
  setup 6 tag pair, which your script asserts).
Call the number x and its error s. Each of the six is pooled on its own, the way the bundle already keeps one `k`
per outcome.

**The target** is zero for every number. **[D4, open; written for the recommendation]** The kind-pair terms are taken
as they are in the bundle; nothing is centred on the tag pairs' own average.

**The spread, measured.** For each of the six numbers q, over the set U_q of tag pairs that have pitches and a usable
x and s for q:

```
N       = sum over j in U_q of n_j                       (n_j = the term's "pitches")
seen_q  = sum of n_j * x_jq^2 / N                        (the spread seen around the kind pair)
noise_q = sum of n_j * s_jq^2 / N                        (the average error variance)
T_q     = max(0, seen_q - noise_q)                       (the real spread between tag pairs)
```

This is the form the project already uses twice: weighted spread minus weighted noise, weights = how much data each
unit has, not below zero (`v14/bundle/build.py:117-131`; `talent_spread.py:31-37`; `hitter_data/hard_talent_sd.py:48-57`).
The weight is the term's pitch count, the same count `setups.py:154` already uses to weigh every term (the in-play
change included, `:159`, `:167`).

**[D2, open; written for the recommendation]** One T_q per number, measured across all tag pairs at once (six values
in all), not one per kind pair.

**The pull.** For tag pair j and number q:

```
B_jq       = T_q / (T_q + s_jq^2)          (0 when T_q = 0)
pooled_jq  = B_jq * x_jq
```

A term with a large error is pulled almost all the way to its kind pair; a term with a small error keeps most of its
size. If T_q comes out 0, every tag pair's number q becomes exactly 0 (that number is fully pooled). Report it; it is
a result, not a failure.

**Numbers with no usable error. [D5, open; written for the recommendation]** A shift listed in the term's `at_bound`
(the fit stopped at its ±5 wall; `v14/job8/report.py:96` says its error is not meaningful) is left out of U_q and its
pooled value is 0. At planning time 12 tag pairs have 1 to 3 such shifts. A term with no in-play estimate
(`inplay_runs_per100_landed` is null) already has in-play change 0 (`setups.py:152-153`): nothing to pool. A term
with no pitches keeps its row as it is (ratio 1, `setups.py:136-139`).

**Into the bundle. [D1, open; written for the recommendation]** The pooled numbers go through the existing code path
unchanged: in `setups.py:148-159` the five pooled shifts take the place of `b`, the pooled in-play change takes the
place of `Lr`, and everything after is as it is now, **including the count pull `w = n / (n + k)`** (`:154`). So the
row's `ratio`, `inplay_runs`, `value_pulled`, `value_pulled_lo` and `value_pulled_hi` come from the same lines, fed
pooled numbers. Three things stay on the raw numbers: `value_stored`, `value_stored_lo`, `value_stored_hi` (job 8's
own value); the check that the unpulled value gives back job 8's stored value (`:158`, `:162`, `:191`); and the scale
`sc = pulled / stored` (`:165`) keeps `stored` raw.

The bundle's layout does not change: no new field, no new row, same ids in the same order. `v14/bundle/test_bundle.py`
needs no edit.

## Pass rules

**This job judges no number against a bar.** There is no threshold anywhere in it. What must hold is a list of yes/no
facts: the tests below print `ok`, the bundle differs only where it should, and the existing tests pass. How big the
spread is, how far terms move and how many calls change are **reported, not judged**.

Still, write the list first: step 1 commits `v14/job10f/PASS_RULES.md` on its own, **before** you read any term value
or error of a setup 6 tag pair, or any output of the pooling. Until that commit, do not print or open the `terms` of
`setups_measured.json` beyond field names and counts, and build your code against made-up numbers only. The list is
never changed afterwards.

`PASS_RULES.md` holds exactly:
1. Tests 1-9 of "Tests to add" all print `ok`.
2. `python tests_guard_2026.py` prints `0 failures`; `python -m v14.bundle.test_bundle` prints `0 failures`;
   `node app/engine_v14_test.js` ends `ALL TESTS PASSED`, tests 19 and 20 included.
3. `app/engine_v14.js` and `app/engine.js` have the same sha256 before and after.
4. Job 10e's self-checks 1, 2, 3, 4, 5 and 7 print `ok` on the new label. Check 6 is reported, not required.
5. The old label's job 10e outputs come out the same when re-run (step 2).
6. Nothing else is a pass rule. The spreads T_q, the pulls B, the number of changed calls and every job 10e number
   are shown to Drew, not judged.

## Park conditions

Stop and return **"PARK: <the question in one plain sentence>"** when:
- any of [D1] to [D5] is still open when you start, or the job needs another choice the rulings and this prompt do
  not settle, or two rulings conflict;
- a pass rule fails and the cause is not a plain bug in your own new code;
- test 19 (coach checks) or test 20 (the walk option) fails: find the cause, report it, never force it, never edit
  those tests;
- any other existing test fails and you are not sure the pooled terms are the cause;
- the engine file would have to change;
- the starting hashes in step 0 are not the ones given there;
- a result goes against one of Drew's ideas (show him; do not settle it);
- a read-through row gets no at-bat log in 5,000 tries (`v14/job10e/cases10e.js:49`);
- any one step would take more than one hour of compute.

A park message has: the question, the options, what each option would change in the calls, the evidence with file and
line, and your recommendation marked as your own. Say which files are modified and uncommitted. **Before you park
after step 5 has started, put the old bundle back** (see step 5), so the repo is never left with a new bundle and
old fixtures. Never guess a ruling to keep moving.

## Where things go

- Code: `v14/job10f/` (new folder, with an empty `__init__.py`), and the smallest change in `v14/bundle/setups.py`.
- Small outputs, in git: `v14/job10f/` (pass rules, pooling summary, test output, hashes, comparison files).
- Large outputs and backups, **outside git**: `$PITCHIQ_DATA/fits/v14/job10f/`.
- The new bundle: `$PITCHIQ_DATA/fits/v14/bundle/bundle_v14_job10f.json` and `app/engine_v14_bundle.json`.
- Job 10e's outputs for the new label: `v14/job10e/pooled_pre10d_prerefit/` and
  `$PITCHIQ_DATA/fits/v14/job10e/pooled_pre10d_prerefit/`.
- The read-through for Drew: `v14/READTHROUGH_job10f.md`. The report: `v14/REPORT_job10f.md`. Job 10e's report
  `v14/REPORT_job10e.md` gets one new section at its end.

## Steps, in order

### 0. Guard, tests, hashes, backup (changes nothing)

```
export PITCHIQ_DATA='C:\dev\pitchiq-data-final'
mkdir -p v14/job10f "$PITCHIQ_DATA/fits/v14/job10f/before"
python tests_guard_2026.py                              # paste the whole output; must end "0 failures"
node app/engine_v14_test.js > v14/job10f/test_before.txt; tail -n 3 v14/job10f/test_before.txt   # ALL TESTS PASSED
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
  app/fixtures/engine_v14_chances.json docs/SPEC_v14_output_contract.md app/engine.js v14/bundle/setups.py \
  v14/job8/setups_measured.json | tee v14/job10f/hashes_before.txt
cp app/engine_v14_bundle.json "$PITCHIQ_DATA/fits/v14/job10f/before/engine_v14_bundle.json"
cp "$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json" "$PITCHIQ_DATA/fits/v14/bundle/bundle_v14_job9.json" \
   "$PITCHIQ_DATA/fits/v14/bundle/setups_job9_build.json" "$PITCHIQ_DATA/fits/v14/job10f/before/"
sha256sum "$PITCHIQ_DATA"/fits/v14/job10f/before/*
```

Expected at planning time: engine file `f36b650d…0712e`; `app/engine_v14_bundle.json` file `92fb9263…f417d`, the same
file as `bundle_v14_job9.json`, the bundle's own hash `bf8e56d9…`; base bundle `bundle_v14.json` own hash `1c1d1a16…`;
test file `3f404d4d…6acec`. If the engine or a bundle differs, PARK (jobs 10c part 2 or 10d may have landed and this
prompt was written for the state before them).

`OLD` below means `$PITCHIQ_DATA/fits/v14/job10f/before/engine_v14_bundle.json`. It is never written again.

### 1. Pass rules, committed on their own

Write `v14/job10f/PASS_RULES.md` exactly as in "Pass rules". Commit only that file and push:

```
git add v14/job10f/PASS_RULES.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10f: pass rules, written before any pooled number is read"
git push origin feat/v14-partner
```

Add this session's attribution lines to every commit message.

### 2. Job 10e's scripts: fix the re-run problems, prove the old label is unchanged

**Do this while `app/engine_v14_bundle.json` is still the old bundle.** The old label's files print the engine and
bundle paths in their headers, so the old label only reproduces from the same paths.

The three problems (`v14/loop/OPEN_MINORS.md` item 2), each fixed in the smallest way:

a. **The read-through path.** `v14/job10e/readthrough.js:148` always writes `v14/READTHROUGH_job10e.md`. Change it to
   write to the path given by `--readthrough <path>`, and when none is given to `v14/job10e/<label>/READTHROUGH.md`.
   Fix the usage comment (line 4) and the console line (151) to name the path written. `v14/READTHROUGH_job10e.md`
   stays as it is in git: it is the old label's page and no script writes it any more.
b. **Hashes in headers.** Add to `v14/job10e/lib.js` a small helper that returns, for a run: the sha256 of the engine
   file, the sha256 of the bundle file, the bundle's own `hash`, and the sha256 of the generator text (item c). Write
   those four into: the first line of every part file (`games.js:104-119`, the `head` object); the header of
   `tables.md` (`tables.js:213`), read from the part files' first lines, with an error if the part files of one run
   do not all carry the same four values (that is the "mixed files" case); the header of `atbats.md`; the header of
   the read-through page; and `summary.json`.
c. **The situation generator.** `lib.js:63-67` takes the generator from the text of the current
   `app/engine_v14_test.js`, between two marker lines. Keep that. Pin it by its hash: the helper in (b) returns the
   sha256 of exactly that slice of text (`T.slice(ga, gb)`). The report then says, with the command pasted, that the
   slice's hash today equals the slice's hash in the test file job 10e ran on
   (`git show da14e1e1:app/engine_v14_test.js`, same two markers). If they differ, PARK.

Change nothing else in those scripts: no seed, no count, no table, no wording of a measure.

**Proof that the old label is unchanged.** Re-run the old label, with the part files in a new folder so the old ones
stay:

```
R="$PITCHIQ_DATA/fits/v14/job10f/rerun_old"; mkdir -p "$R"
A="--engine app/engine_v14.js --bundle app/engine_v14_bundle.json --label pre10d_prerefit"
node v14/job10e/games.js $A --out "$R/parts"
node v14/job10e/tables.js $A --parts "$R/parts"
node v14/job10e/atbats.js $A
node v14/job10e/readthrough.js $A --readthrough "$R/READTHROUGH.md"
for f in "$R"/parts/*.jsonl; do b=$(basename $f); \
  cmp <(tail -n +2 "$f") <(tail -n +2 "$PITCHIQ_DATA/fits/v14/job10e/pre10d_prerefit/parts/$b") || echo "DIFFERENT $b"; done; echo parts compared
git diff -- v14/job10e/pre10d_prerefit | tee v14/job10f/old_label_rerun.diff
diff v14/READTHROUGH_job10e.md "$R/READTHROUGH.md" | tee -a v14/job10f/old_label_rerun.diff
git checkout -- v14/job10e/pre10d_prerefit
```

What must be true: no `DIFFERENT` line (every pitch row of all 108 part files is the same; only the first line, which
now carries the hashes, differs); the `git diff` and the `diff` show only the new header lines with the four hashes
(in `summary.json`, the four new values) and nothing else: `readthrough.json` and every table row unchanged. Paste both in the report. The last command puts
the committed old-label files back, so the old numbers stay byte for byte as they were. If a number or a row
differs, your fix changed something: undo and fix it, or PARK.

Commit the script fixes on their own (named paths: the files you changed under `v14/job10e/` and
`v14/job10f/old_label_rerun.diff`), message "V1.4 job 10e scripts: re-run fixes (label-dependent read-through path,
hashes in headers, generator pinned by hash); old label reproduces".

### 3. The pooling code (committed before any bundle is built)

`v14/job10f/pool.py`:
- `pool_terms(terms)` -> `(pooled, info)`. `terms` is the list from `setups_measured.json`. `pooled` maps a term's
  index in that list to `dict(logodds={outcome: value for the five}, inplay_per100=value or None)` for every setup 6
  tag pair with pitches. `info` holds, per number q: how many terms are in U_q, N, `seen`, `noise`, `seen - noise`
  before the max, T_q, whether the max was needed; and per term: n, the six x, s, B and pooled values, and which
  numbers were left out of U_q and why. It is a pure function: no file is read or written inside it, nothing random.
- `python -m v14.job10f.pool` runs it on the real file, writes the whole of `info` to
  `$PITCHIQ_DATA/fits/v14/job10f/pool.json` and a short `v14/job10f/pool_summary.json` (the six rows of the spread
  table, and for each q the smallest, middle and largest B and how many terms were pulled all the way to 0). **Do not
  run it on the real file before step 1's commit is pushed.**

`v14/bundle/setups.py`, the smallest change:
- `main()` calls `pool_terms(d["terms"])` once and, for a setup 6 tag pair with pitches, uses the pooled shifts and
  pooled in-play change in place of `b` and `Lr` as "Into the bundle" says. Keep the raw `b` for the stored-value
  check.
- Three switches on the command line: `--no-pool` (use the raw numbers: today's behaviour, for the proof in step 4);
  `--out <file>` (where the bundle is written; the small build report goes next to it; default
  `$PITCHIQ_DATA/fits/v14/bundle/bundle_v14_job10f.json`, so `bundle_v14_job9.json` is never overwritten); `--no-app`
  (do not write `app/engine_v14_bundle.json`).
- Update the docstring. `BASE_HASH`, `START_SETUPS`, `SETUP_START_RUNS` and every other line stay.

`v14/job10f/test_pool.py`: the tests under "Tests to add". Tests 1-4 need no bundle and no real term value; write
and run them now, on made-up numbers.

Commit (`v14/job10f/__init__.py`, `pool.py`, `test_pool.py`, `v14/bundle/setups.py`) and push. `setups.py` refuses to
build from uncommitted code in `v14/bundle` (`v14/bundle/build.py:876-882`), and the bundle records the commit it was
built from.

### 4. Build twice outside the app folder, and diff

```
J="$PITCHIQ_DATA/fits/v14/job10f"
python -m v14.bundle.setups --no-pool --no-app --out "$J/bundle_nopool.json"
python -m v14.bundle.setups --no-app                      # -> fits/v14/bundle/bundle_v14_job10f.json
python -m v14.job10f.pool
python -m v14.bundle.test_bundle "$PITCHIQ_DATA/fits/v14/bundle/bundle_v14_job10f.json"   # 0 failures
python -m v14.job10f.test_pool | tee v14/job10f/test_pool.txt                              # tests 1-8 ok (9 comes in step 6)
```

`test_pool.py` also writes the field-by-field diff of OLD against the new bundle to `v14/job10f/bundle_diff.txt`;
paste it in the report. It lists: each top-level field, `same` or `differs`; inside `setups`, how many rows are the
same and how many differ, by setup number and kind; and for the rows that differ, which fields differ (counts).

What changes and what does not:
- `code_commit` changes (it names the commit of step 3; `setups.py:203`) and so `hash` changes. These two are the
  only top-level fields besides `setups` that differ.
- In `setups`, only setup 6 `bonus` rows with pitches differ, and only in `ratio`, `inplay_runs`, `value_pulled`,
  `value_pulled_lo`, `value_pulled_hi`.
- `base`, `k`, `strike_rate`, `pieces`, `grades`, `chase`, `chase_model`, `inplay_adj`, `wp`, `runs`, `win`,
  `groups`, `spots`, `settings`, `profiles`, `doors`, `kinds`, `outcomes`, `count_groups`, `fit_seasons`, `version`:
  the same, compared as canonical JSON text (`v14/bundle/build.py:854-859`).
- The hard-coded `BASE_HASH` (`setups.py:28`) is unchanged, and `bundle_v14.json` is not rewritten (its sha256 after
  equals step 0's).
- `bundle_nopool.json` equals OLD in every field except `code_commit` and `hash`. This proves the code change does
  nothing but the pooling.

If anything else differs, stop: fix your code, or PARK if the cause is not a plain bug.

### 5. Put the new bundle in the app, then fixtures, bench page, tests, in one go

Between the first command and the last, the repo is in a half-way state: the new bundle loads (its hash is right),
but test 8 fails until the fixtures are rebuilt (`app/engine_v14_test.js:493` compares their bundle hash) and test 13
fails until the bench page is rebuilt (`:761`). Do not stop, park or commit in between. Copy the checked file; do not
let a build write into `app/` directly, so a crash can never leave a half-written bundle there.

```
cp "$PITCHIQ_DATA/fits/v14/bundle/bundle_v14_job10f.json" app/engine_v14_bundle.json
python -m v14.bundle.fixtures_job3            # reads HS 2022 and 2023 only, through job 1's loader; paste its season lines
node app/engine_v14_bench_build.js
python -m v14.bundle.test_bundle              # 0 failures
python tests_guard_2026.py                    # 0 failures
node app/engine_v14_test.js > v14/job10f/test_after.txt; tail -n 3 v14/job10f/test_after.txt
git diff --stat -- app/fixtures/engine_v14_chances.json
sha256sum app/engine_v14.js app/engine.js     # the same two hashes as step 0
```

- The fixtures do not depend on the setups: `git diff` of the fixtures file must show only its `bundle_hash` value
  changed. If a chance changed, PARK.
- `test_after.txt` must end `ALL TESTS PASSED`. Show the lines of tests 19 and 20 from `test_before.txt` and
  `test_after.txt` side by side.
- `app/engine_v14_test.js` should need no edit. If a test fails: find the cause first. If the test hard-codes
  something that is only true of the unpooled tag-pair rows, change only that and list the change with its reason.
  If test 19 or 20 fails, or you are not sure the pooled rows are the cause: put the old bundle back and PARK. Never
  loosen a check to make it pass.
- **Putting the old bundle back** (before any park from here on):
  `git checkout -- app/engine_v14_bundle.json app/fixtures/engine_v14_chances.json app/engine_v14_bench.html`, then
  `node app/engine_v14_test.js | tail -n 1` must print `ALL TESTS PASSED`. Say in the park message that you did it.

### 6. Every read-through call that changes: `v14/job10f/compare.js`

`node v14/job10f/compare.js --engine app/engine_v14.js --old "<OLD>" --new app/engine_v14_bundle.json`
writes `v14/job10f/readthrough_changes.json` and `v14/READTHROUGH_job10f.md`. It loads the same engine file twice
with `lib.loadEngine(engine, bundle, 'on')` from `v14/job10e/lib.js:47-60`, once per bundle, and first asserts the
engine file's sha256 is step 0's.

Three sets of 42 rows, seed 20261205 and each row's own coach choices throughout:
- **Set A, job 9c's rows:** the rows of `v14/job9/cases.js` as that file has them (no made at-bat log).
- **Set B, job 10e's rows in the same state:** the rows `v14/job10e/cases10e.js` `build()` makes with the **old**
  bundle (so the at-bat logs are exactly job 10e's), then each state is called with the old and with the new bundle.
- **Set C, job 10e's rows with the logs made again:** `build()` with the **new** bundle, as job 10e's read-through
  does on a new label. Here a row can change because its made at-bat came out differently; say for each row whether
  its log is the same as in set B.

Checks the script prints as `ok` / `FAIL` (test 9 of "Tests to add"; a `FAIL` means stop):
- with the old bundle, set A gives back `v14/job9c/readthrough.json` (`call`, `spot`, `spot_source`, `among`) in all
  42 rows, and set B gives back `v14/job10e/pre10d_prerefit/readthrough.json` (`at_bat`, `call`, `spot`,
  `spot_source`, `among`, `label`) in all 42;
- in every row whose pitcher has no shape tag on any pitch (38 of the 42; only rows 34, 36, 41 and 42 have tags),
  the whole result of `call_v14`, as JSON with `bundle_hash` taken out, is identical under the two bundles in sets A
  and B, and the made log in set C is identical. A tag pair cannot apply without tags (contract line 176), so
  anything else is a bug.

For every row of every set compare, old against new: **pitch, intent, spot (and its source), label
(`why.setup.line`), group (`draw.among`), and the close list** (each close call's pitch and intent, its marks
finishes / missed / starts, and its draw chance inside the group; the pool and its chances as
`v14/job10e/readthrough.js:34-40` works them out). A row is **changed** if any of these differs at all, the draw
chances included (compare the numbers, not rounded text). No cut-off.

`v14/READTHROUGH_job10f.md`, for Drew:
- First line: "Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong."
  Then the engine's code version and file hash, the two bundle hashes, the seed.
- One table of all 42 rows by set: `same`, or what changed (call / label or group / close list members or marks /
  draw chances only).
- Then every changed row in full, old and new side by side: the situation's title and words, this at-bat's log, the
  call with spot, the label, the group, the whole close list with marks and chances, the reason line (`why.line`),
  and which setup 6 tag-pair terms applied to the old and new call (`explain(...).setup.terms`, ids starting `s6_`
  with a dot in them) with their old and new `ratio`.
- If no row changed in a set, say "None" for that set.
- Any remark you add is one plain sentence marked "proposed".

### 7. Job 10e's scripts on the new bundle, and its report

New label: `pooled_pre10d_prerefit` (the engine before job 10d, the bundle before the refit, tag pairs pooled).
The real game shells are not made again: `$PITCHIQ_DATA/fits/v14/job10e/shells.json` is used as it is (print its
sha256; at planning time it starts `fcd0925f`). `shells.py` is not run, so this step reads no HS data.

```
A="--engine app/engine_v14.js --bundle app/engine_v14_bundle.json --label pooled_pre10d_prerefit"
node v14/job10e/selfcheck.js $A --checks 1,2,3,4
node v14/job10e/games.js $A                         # parallel: cores minus 2 (22 of 24), memory guard, fixed seeds
node v14/job10e/selfcheck.js $A --checks 5          # serial equals parallel
node v14/job10e/tables.js $A
node v14/job10e/atbats.js $A
node v14/job10e/selfcheck.js $A --checks 6          # reported, not required
node v14/job10e/readthrough.js $A                   # -> v14/job10e/pooled_pre10d_prerefit/READTHROUGH.md
node v14/job10e/selfcheck.js $A --checks 7
```

- Checks 1, 2, 3, 4, 5 and 7 must print `ok`. If check 1 or 3 fails, do not patch the check: PARK
  (`docs/PROMPT_v14_desktop_job10e_2026-12-07.md`, last paragraph of "Tests to add").
- Check 6 compares the at-bat check with job 9c's numbers, which belong to the old bundle. On this label it is
  **reported, not required**: paste its line, `ok` or `FAIL`, and go on.
- The heavy part (`games.js`) already runs one worker per task on cores minus 2 with a memory guard and fixed seeds
  (`v14/job10e/games.js:16`, `:144-160`); check 5 proves the parallel run equals a serial one.

`v14/job10f/side_by_side.js` then reads `v14/job10e/pre10d_prerefit/summary.json` and
`v14/job10e/pooled_pre10d_prerefit/summary.json` and writes `v14/job10f/job10e_side_by_side.md`: every number in
the two files, old next to new, in the files' own order (no number left out, no difference column, nothing judged).
It also checks, `ok` / `FAIL`: for the five pitchers with no shape tags (pitchers 1-5: World P tasks 0-9, World R
tasks 18-67), every pitch row of the new label's part files equals the old label's (all lines after the first). A
`FAIL` there is a bug: stop.

**Add to `v14/REPORT_job10e.md`** one new section at the very end, "## 11. The same measures on the tag-pooled bundle
(job 10f, label `pooled_pre10d_prerefit`)". Sections 1-10 are not edited: `git diff v14/REPORT_job10e.md` must show
added lines only. The new section holds:
- two lines saying what was run (engine file hash, old and new bundle hash, the four header hashes, the label), and
  that the engine is still the one before job 10d and the base table still the one before the refit;
- the rows of the section 1 answer table and the rows of table F, each with four cells: old on, old off, new on, new
  off (each "World P / World R"), the old cells copied from the report as they stand;
- the at-bat check's table, old and new;
- the self-check lines of the new label, check 6 marked "reported, not required";
- where the full side-by-side is (`v14/job10f/job10e_side_by_side.md`) and where the new label's tables are;
- no size words ("hardly", "much", "small"); numbers only.

### 8. Papers, report, commit, push

- `docs/SPEC_v14_output_contract.md`: after the paragraph "Setup and profile numbers (revision 14)" (lines 398-404)
  add one short paragraph, "Setup 6 tag pairs (job 10f)", that states the rule as built (the six numbers, the target,
  the spread formula, the pull, and what [D1]-[D5] were ruled to be), and one line at the top of the change log. Do
  **not** raise the revision number: the engine reads the bundle exactly as before, and its code version string names
  revision 16.
- `v14/bundle/SOURCES.md`: a section "Job 10f" like the job 9 one (lines 30-36): what was built, from what, the new
  hash, "nothing else changed".
- Write `v14/REPORT_job10f.md` (below).

```
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
  app/fixtures/engine_v14_chances.json docs/SPEC_v14_output_contract.md app/engine.js v14/bundle/setups.py \
  v14/job8/setups_measured.json | tee v14/job10f/hashes_after.txt
diff v14/job10f/hashes_before.txt v14/job10f/hashes_after.txt     # engine_v14.js, engine.js, setups_measured.json: same
git add v14/job10f v14/REPORT_job10f.md v14/READTHROUGH_job10f.md v14/REPORT_job10e.md v14/job10e/pooled_pre10d_prerefit \
  v14/bundle/SOURCES.md docs/SPEC_v14_output_contract.md app/engine_v14_bundle.json app/fixtures/engine_v14_chances.json \
  app/engine_v14_bench.html
git status --short      # nothing else under app/, docs/ or v14/ except v14/loop/ (leave it alone)
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10f: setup 6 tag pairs pooled toward their kind pair by the measured spread; bundle <new hash, first 8>; every changed read-through call listed; job 10e measures on the new bundle"
git push origin feat/v14-partner
```

Add `app/engine_v14_test.js` to the commit only if a test had to change (step 5). Never `git add -A`. No force-push.
If the push is rejected because the loop manager pushed meanwhile: `git fetch`, and if the incoming commits touch only
`v14/loop/` or `docs/PROMPT_*`, run `git pull --rebase origin feat/v14-partner` once and push again. Anything else:
PARK. Paste `git log --oneline -6` and the push output in your reply.

## Tests to add (`v14/job10f/test_pool.py`; each prints `ok` or `FAIL` with counts, then `N failures`)

1. **The formula, by hand.** Three made-up terms with made-up n, x and s: `seen`, `noise`, T and the three B and
   pooled values equal the hand-worked numbers written in the test (difference under 1e-12).
2. **Between the raw term and the kind pair.** For every pooled number: B is between 0 and 1, and the pooled value
   has the raw value's sign (or is 0) and is no larger in size. Run on the made-up terms and, from step 4 on, on
   every real tag pair.
3. **A larger error moves further.** For each number q, with terms sorted by s, B never goes up as s goes up; and
   for two terms with the same x and different s the one with the larger s ends nearer 0.
4. **Zero spread pools fully, and nothing is random.** Made-up terms whose `seen` is below their `noise`: T = 0 and
   every pooled value is exactly 0. Calling `pool_terms` twice gives identical output.
5. **Left-out numbers. [D5]** On the real file: every shift listed in a term's `at_bound` has pooled value 0 and is
   not in U_q; every term with no pitches is absent from `pooled`.
6. **The bundle differs only where it should** (step 4's list): top-level fields; `setups` ids and order; every row
   that is not a setup 6 bonus row with pitches is identical; the rows that differ do so only in the five named
   fields. Writes `v14/job10f/bundle_diff.txt`.
7. **No pooling = the old bundle.** `bundle_nopool.json` equals OLD in every field except `code_commit` and `hash`.
8. **The rows are what the formula says.** For every setup 6 tag pair with pitches, the bundle row's `ratio` and
   `inplay_runs` equal the values worked out in the test from `pool.json`'s pooled numbers and the lines of
   `setups.py:148-159` (difference under 1e-12).
9. **The read-through checks of step 6** (`compare.js`: old bundle reproduces job 9c's and job 10e's files; rows with
   no tags are identical) and **the part-file check of step 7** (`side_by_side.js`). Their `ok` lines are pasted.

Serial against parallel: the pooling and the build run in one process in a few seconds, so there is nothing to
compare there. The only parallel work is job 10e's `games.js`, covered by its self-checks 4 and 5.

## Run time

Guard: seconds. Engine tests: about 2 minutes a run (three runs). The two bundle builds, the pooling and
`test_pool.py`: seconds each. `fixtures_job3` and `test_bundle` (they load HS 2022-2023 and id lists): a few minutes
each. `compare.js`: under a minute. Job 10e's scripts: under 20 minutes for one label (games 2-4 minutes on 22
cores, the serial part of check 5 about 3 minutes); they run twice (old label in step 2 without the self-checks, new
label in step 7). Whole job: about an hour of wall time, no single step near an hour. **If any one step runs past one
hour of compute, stop and PARK.**

## The report: `v14/REPORT_job10f.md`

Plain words. Short. Answer first. Nothing is called done, checked or verified unless its command ran in this session
and its output is pasted. No number is called good or bad. A reader who knows baseball but not statistics should be
able to follow section 1.

First lines: the HEAD you started from; old and new bundle hash; "the engine file is unchanged (hash …)"; "this is
the engine before job 10d and the base table before the refit".

1. **The answer**, at most ten lines: what was pooled (how many tag pairs, how many had pitches); the six measured
   spreads in one small table (`seen`, `noise`, T, each as a plain number); in one sentence, how far a typical tag
   pair moved (the middle B per number) and how many numbers were pulled all the way; how many read-through rows
   changed in each set, by row number; where Drew reads them.
2. **What changed in the calls:** the table from `v14/READTHROUGH_job10f.md`, and one line on job 10e's measures with
   a pointer to section 11 of `v14/REPORT_job10e.md`.
3. **How it was done**, short, with file and line: the formula as built, where each input comes from, which terms
   were left out of the spread and why, and how [D1]-[D5] were ruled (quote the ruling). Say plainly which data the
   terms come from (pro 2021-2023, job 8) and that this job read no pitch data for the pooling; that the only HS
   reads were the fixtures and the bundle test (2022 and 2023 only; paste their season lines); nothing after 2023.
4. **Proof:** the guard output; `test_pool.txt`; `bundle_diff.txt`; the last lines of `test_before.txt` and
   `test_after.txt` with tests 19 and 20 side by side; `hashes_before.txt` against `hashes_after.txt`; the fixtures
   diff; `old_label_rerun.diff`; the generator slice hashes; the new label's `selfcheck.txt`; the `ok` lines of
   `compare.js` and `side_by_side.js`.
5. **Existing files changed**, each with its reason: `v14/bundle/setups.py`; the three `v14/job10e` scripts; the
   contract paragraph; `SOURCES.md`; the bundle, fixtures and bench page; any test (with the reason, or "none").
6. **Anything not done exactly as written, and readings taken.**
7. **For Drew to look at:** plain facts he may not expect, no verdicts. At least: the terms with the largest raw
   size that were pulled the furthest; any number whose spread came out 0; the tag pairs with shifts at the ±5 wall;
   anything in the changed rows that bears on one of his ideas, next to the idea.

## Output

Return to the loop manager: the commit hashes; the new bundle hash; the last line of the engine test run; the lines
of `test_pool.txt`; the six spreads; the list of changed read-through rows by set with old and new call; the answer
table rows of job 10e old against new; and anything for Drew. If you parked, return only the PARK message (question,
options, what each changes in the calls, evidence with file and line, your recommendation marked as your own), and
say which files are modified and uncommitted and that the old bundle is back in place.
