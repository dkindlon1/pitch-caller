# V1.4 job 10f: setup 6 tag pairs pooled toward their kind pair (bundle change only)

**Written down by the loop manager.** The builder's tool refused to write report files, so the builder returned
this text in its reply and the loop manager saved it here unchanged except for this note. Reviewers check every
figure against its file.

- START: `3bf7794d2ab35d7bcb6eb6e047daa9bfee6b5a78`.
- Old bundle hash `6a1727a74805944c8101aea0fee0b159eab0b73bb1c6d5c298ceee4dd86efd2f` (file af62688d…); new bundle hash `74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266` (file 7c9f5b16…, code commit bf94b9c6).
- The engine file is unchanged (hash 1f8d8e41…).
- This is job 10d's engine plus piece 6 (contract revision 18) on job 10c part 2's refit bundle with `p6_whiff`; only the setup 6 tag-pair rows changed.
- Commits: pass rules fed558c1 (pushed first); job 10e script fixes 07ac29ff; pooling code bf94b9c6; papers, bundle and outputs c644c992.

## 1. The answer

All 399 setup 6 tag pairs were pooled; 376 have pitches and changed, 23 have none and kept their rows. Each tag pair's six own numbers were pulled toward zero (toward its kind pair) by an amount measured from the spread of the tag pairs:

| Number | Tag pairs in the spread | seen | noise | T = spread kept | middle B |
|---|---|---|---|---|---|
| ball shift | 375 | 0.0893571 | 0.0604908 | 0.0288663 | 0.1922 |
| called shift | 370 | 0.0453605 | 0.0390957 | 0.00626483 | 0.0729 |
| whiff shift | 373 | 0.0380981 | 0.0311296 | 0.00696854 | 0.1045 |
| foul shift | 372 | 0.0429922 | 0.0315984 | 0.0113939 | 0.1500 |
| in-play shift | 370 | 0.0473219 | 0.0355818 | 0.0117401 | 0.1440 |
| in-play runs (per 100) | 368 | 10.9331 | 9.40579 | 1.52733 | 0.0791 |

A typical tag pair keeps 7% to 19% of its own size (the middle B per number). No number came out with spread 0, so no number was pulled all the way for every tag pair. Read-through: 3 of the 42 rows changed (rows 36, 41, 42; only rows 34, 36, 41, 42 have shape tags). 3-0 / 3-1 paired run: 0 of 8,000 calls changed (none of the 4,000 generated situations has a shape tag). For pitchers WITH shape tags (`v14/job10f/tagged.js`, own generator, 85% of pitches tagged, 6,000 situations): 794 of 6,000 calls changed (13.2%), 106 of 1,000 at 3-0 (10.6%) and 146 of 1,000 at 3-1 (14.6%); every changed call has a tag-pair term that applies; the mix of kinds moves by at most 1.2 points; the hard rules hold on all 4,800 calls at 2-0, 3-0 and 3-1 (section 9). Drew reads them in `v14/READTHROUGH_job10f.md`. Job 10e's measures on today's engine before and after the pooling are in section 11 of `v14/REPORT_job10e.md`.

## 2. What changed in the calls

Read-through (`v14/READTHROUGH_job10f.md`; job 10e's 42 states; today's engine, old bundle against new):

| # | Count | Old call | New call | What changed |
|---|---|---|---|---|
| 34 | 1-1 | Curveball, strike, spot down (setup) | same | same |
| 36 | 1-1 | Changeup, strike, spot away (setup) | Cutter, strike, spot away (door) | call, spot, label, group, reason line, close list members or marks |
| 41 | 1-2 | Sinker, strike, spot in (door) | Sinker, strike, spot in (door) | reason line, close list members or marks (the two Sinker chase calls left the close list; the draw is now among one call) |
| 42 | 0-1 | Slider, strike, spot away (door) | Slider, strike, spot away (door) | draw chances only |

The other 38 rows give the same whole result (check (c)). The 3-0 and 3-1 rows (4, 5, 6, 7, 19, 20, 31, 32) are the same.

Tag-pair terms on the changed rows (old -> new). The bundle lists its outcomes in the order ball, hbp, called, whiff,
foul, inplay (`outcomes` in app/engine_v14_bundle.json); the first version of this list skipped hbp and named every ratio
one outcome to the left. Read again from both bundles after review 1 and 2:
- Row 36, `s6_FC.hard_CH.fade` on the old call (the changeup): called 1.0469 -> 1.0049; whiff 1.0610 -> 1.0097; in-play
  0.9542 -> 0.9918; in-play runs -0.04916 -> -0.00966.
- Row 41, `s6_CH.fade_SI.drop`: whiff 1.1338 -> 1.0035; foul 0.9472 -> 0.9970; in-play 1.0917 -> 1.0075; in-play runs
  -0.03268 -> -0.00084.
- Row 42, `s6_FB.runs_SL.sweeper`: called 1.0701 -> 1.0300; whiff 1.0372 -> 1.0199; in-play 0.9160 -> 0.9586; in-play runs
  0.00228 -> 0.00069.

`v14/READTHROUGH_job10f.md` now prints each ratio next to its outcome's name (all six).

3-0 / 3-1 (`v14/job10f/threeball.md`): 2,000 situations at each count; 0 with a shape-tagged arsenal; call changed 0; same call but close list or group changed 0. The test file's `randomSituation` gives every pitch `shape: null` (app/engine_v14_test.js lines 104 and 141), so this run cannot touch a tag pair. (Other generators in the test file do tag pitches: tests 28, 34 and 38 and `gen38`, lines 1364, 1576, 1682 and 1719; that is why their counts moved, section 4.)

Pitchers with shape tags (`v14/job10f/tagged.js` -> `tagged.txt`; read-only; own generator, seed 20261208; 85.2% of
arsenal pitches tagged with the tags the bundle's tag pairs use; each at-bat log replays to its count; today's engine, old
bundle against new, no coach choices):

| Count | Situations | Calls changed | Share |
|---|---|---|---|
| 0-0 | 400 | 0 | 0.0% |
| 0-1 | 400 | 79 | 19.8% |
| 0-2 | 400 | 64 | 16.0% |
| 1-0 | 400 | 57 | 14.3% |
| 1-1 | 400 | 78 | 19.5% |
| 1-2 | 400 | 48 | 12.0% |
| 2-0 | 400 | 46 | 11.5% |
| 2-1 | 400 | 64 | 16.0% |
| 2-2 | 400 | 49 | 12.3% |
| 3-0 | 1,000 | 106 | 10.6% |
| 3-1 | 1,000 | 146 | 14.6% |
| 3-2 | 400 | 57 | 14.3% |
| All | 6,000 | 794 | 13.2% |

- At 0-0 nothing changes: there is no pitch before the call in the at-bat, so no tag pair applies.
- Direction: the pitch kind changed in 714 of the 794; 80 kept the kind and changed intent or spot. The swaps go every
  way; the largest single swap is FB -> FC (47 of 794).
- The new call was in the old close list in 378 of 794; the old call is in the new close list in 511 of 794.
- Mix of called kinds, old -> new: FB 17.4% -> 16.2%, SI 13.1% -> 13.6%, FC 17.5% -> 18.1%, SL 16.8% -> 16.0%, CB 18.3% ->
  18.4%, CH 17.0% -> 17.7%. Intents: strike 83.3% -> 82.8%, chase up 3.0% -> 3.4%, chase down 13.1% -> 13.2%, chase away
  0.5% -> 0.5%.
- Every changed call has a setup 6 tag-pair term on some pitch and intent of the arsenal (794 of 794; on the old or the
  new call itself 781 of 794). The 1,299 situations where no tag-pair term applies to any pitch and intent give the same
  whole result.
- Hard rules (3-0 and 3-1: no chase; 2-0, 3-0 and 3-1: intent strike, no spot): 4,800 calls, 0 broken.

The reviewers measured about 12.5% overall, 9% at 3-0 and 14% at 3-1 with their own generator; these numbers are from this
script's generator.

Job 10e's read-through made again by today's engine (side_by_side.js): row 36 (call Changeup -> Cutter, spot, label, group) and row 41 (only the filter-off call: Sinker chase down -> Changeup strike).

## 3. How it was done

- **The formula as built** (`v14/bundle/tagpool.py`). For each of the six numbers q, over the tag pairs with pitches and a usable x and s:
  - N = Σ n
  - seen = Σ n x² / N
  - noise = Σ n s² / N
  - T = max(0, seen − noise)
  - B = T / (T + s²); pooled = B x
- **Inputs.** All come from `v14/job8/setups_measured.json` (pro pitches: MLB and Single-A 2021-2023, AAA 2023; job 8):
  - x and s are job 8's landed log-odds shifts and their standard errors (`landed_logodds`, `se_logodds`);
  - the in-play change is `inplay_runs_per100_landed`, with s = (range90 hi − lo) / (2 × 1.645 × aimed factor);
  - n is the term's pitch count.

  This job read no pitch data for the pooling. For every tag pair with pitches the code asserts aimed factor 1 and value source "pro".
- **Left out of the spread.** 20 shifts at the ±5 wall in 12 tag pairs (pooled to 0), and 8 tag pairs with no in-play estimate (their in-play change stays 0). No other x or s was missing or not finite.
- **Into the bundle** (`v14/bundle/setups.py`).
  - The pooled shifts take the place of `b` in `dp`, and the pooled in-play change takes the place of `Lr` in `dL`.
  - The count pull w = n / (n + k) and every later line are as before.
  - `value_stored*`, the unpulled-value check and the scale's `stored` stay on the raw numbers.
  - `--no-pool` gives the old rows (test 59).
- **Drew's ruling** (RULINGS.md line 36): "D1 to D5: option a on all five."
  - D1 a: pool first, then the same count pull. D1's option a (v14/loop/DECISIONS_NEEDED.md:171) says no tag pair can end larger than today. That holds for
    the shifts themselves (test 54: 2,228 pooled numbers, none larger than its raw number, none with the sign flipped). It
    does not hold for every outcome ratio: test 54 counts 77 tag-pair rows where one outcome's ratio moved further from 1
    than in the old bundle, because the five shifts go through one rescale that also moves the other outcomes.
  - D2 a: one spread per number, across all tag pairs.
  - D3 a: the 103 tag pairs with no setup 6 kind pair are pooled the same way.
  - D4 a: the target is zero, the kind pair as it is in the bundle; the 21 kind-pair rows are unchanged.
  - D5 a: a shift at the ±5 wall is left out of the spread and pooled to 0.
- **HS reads.** Only two:
  - fixtures_job3: "SEASON ASSERTION: seasons loaded = [2022, 2023]; rows by season = {2022: 923681, 2023: 940043}"
  - the bundle test: "SEASON ASSERTION (bundle test hs_pa ids): seasons = [2022, 2023]; rows by season = {2022: 253801, 2023: 256653}"

  Nothing after 2023.

## 4. Proof

Guard, before and after: last line `0 failures` both times (13 lines of output).

test_pool.txt as the job first ran it (tests 53-60; after review 1 and 2 test 61 was added and the file now holds the 53-61 run, section 9):
```
ok   53 the formula, by hand (three made-up terms) (54 numbers ...; largest difference 1.1e-16; terms in the output [0, 1, 2])
ok   54 between the raw term and the kind pair (made-up: 18 numbers, 0 outside; real tag pairs: 2228 numbers, 0 outside; reported, not judged: 77 tag-pair rows have an outcome whose |ratio - 1| is larger than in the old bundle)
ok   55 a larger error moves further (made-up: B goes up as s goes up 0 times; real: B goes up as s goes up 0 times; same x, larger s ends nearer 0 in every step: True)
ok   56 zero spread pools fully, and nothing is random (seen below noise in all six: True; T = [0.0 x6]; every pooled value exactly 0: True; two calls identical: True)
ok   57 left-out numbers [D5] and the tag pairs with no setup 6 kind pair [D3] (real file) (shifts at the wall 20, not 0 or in U 0; null in-play 8, not None or in U 0; no-pitch tag pairs 23, in the output 0; tag pairs with no setup 6 kind pair and pitches 98, pooled 98; U sizes match True; pool.json = a fresh run True)
ok   58 the bundle differs only where it should (top-level fields that differ: code_commit, hash, setups; setups ids and order same True; rows that differ 376 (all setup 6 bonus with pitches: True), fields outside the five 0; kind-pair rows identical 21 of 21)
ok   59 no pooling = the old bundle (24 top-level fields; differ: code_commit, hash)
ok   60 the rows are what the formula says [D1] (count pull included) (376 tag-pair rows; largest difference in ratio or inplay_runs 0.0e+00)
0 failures
```

bundle_diff.txt, in short:
- Every top-level field is `same` except `code_commit`, `hash` and `setups`.
- `setups`: 436 rows, with the same ids in the same order.
- Every row of setups 1-5, 7 and 9, and all 21 setup 6 base rows, are the same.
- Setup 6 bonus rows: 23 same, 376 differ.
- Fields that differ: ratio 376, value_pulled 376, value_pulled_lo 376, value_pulled_hi 376, inplay_runs 368. Nothing else differs.

test_bundle.txt last line: `0 failures`. The first-stage `bundle_v14.json` sha256 after is 6e165c13…, the same as step 0.

Engine tests: test_before.txt and test_after.txt both end `ALL TESTS PASSED`. The test 19 and test 20 lines, including every 19.x and 20.x line, are identical before and after:
- `ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))`
- `ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 106 with the option, 108 lines checked)`

Test 52 after: `ok   52 with p6_whiff = 0, the engine is the engine before job 10g exactly (16902 test-1 situations and 16905 gen38 situations: same result as the engine at 8d0f40f9 on its bundle ...)`.

Printed counts that moved (before -> after; reported, not judged):
- Test 13: slowest call 4.122 -> 12.024 ms (timing).
- Test 28: finishers 1975 -> 2013; starters 839 -> 840; door spots 935 -> 936; setup spots 586 -> 591.
- Test 34: finishers 306 -> 307; starters 963 -> 957.
- Test 38: finishes 315 -> 317; missed 5796 -> 5800; starts 991 -> 989; all 9803 -> 9799. Spot sources: door 910 -> 904; pro data 4107 -> 4117; setup 308 -> 307; null 8538 -> 8535.
- Test 40, close calls that start each setup: S1 653 -> 661; S2 330 -> 333; S3 1573 -> 1597; S4 348 -> 349; S7 242 -> 241;
  S9 279 -> 278. Other close calls checked: 9242 -> 9314. Picked starts: S1 271 -> 275; S2 186 -> 188; S3 741 -> 743; S4
  181 both times; S7 201 -> 199; S9 152 -> 153.
- Test 41: labels 7847 -> 7856 (door 994 -> 992; missed 5566 -> 5573; starts 958 -> 962); setup 4 start sentence 108 -> 104; third off-speed in a row 13 -> 15.
- Test 44: "pro data" 941 -> 944.
- Test 45: finishes 26 -> 29; starts 86 -> 88.
- Test 51: calls that differ when the trigger held 21 -> 18.
- Test 20.4's walk-option count: 106 both times.

hashes_before.txt against hashes_after.txt:
- The same: engine_v14.js, engine.js, build.py, test_bundle.py, setups_measured.json, job 10g's readthrough.json, cases10e.js, cases.js.
- Changed, all on purpose (section 5): the app bundle, test file, bench page, fixtures, contract, setups.py and the six job 10e scripts.

Fixtures: the chance fixtures file (app/fixtures/engine_v14_chances.json) was made again; the only field that changed is
`bundle_hash` (6a1727a7… -> 74ae6669…). The 5,400 cases and their expected chances are the same (checked after review 1 and
2: the file at START and now, with `bundle_hash` taken out, are equal as JSON).

old_label_rerun.diff (61 lines) shows only header lines:
- the new "Run inputs" line, and the engine and bundle path (now `$PITCHIQ_DATA/fits/v14/job10f/rerun_old/…`), in atbats.md, tables.md and the read-through page;
- in summary.json, the engine and bundle paths and the new `run` object.

readthrough.json is unchanged. The part files gave no DIFFERENT line, and there are 108 of them. After the checkout, `git status --short v14/job10e/pre10d_prerefit` printed nothing.

Generator slice sha256 (lib.js markers): today `ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa`; the same at da14e1e1, 8d0f40f9 and f5f9bfcc (node script run in this session). After the test-file edit it is still `ba5f1aa0…5cfa`; the markers are now at lines 61 and 161.

Self-checks on both new labels: checks 1, 2, 3 (off and none), 4, 5 and 7 print `ok`. Check 6 prints `FAIL` on both; it is reported, not required. It fails because its target is job 9c's numbers, made by an older engine and bundle (7416 pitches (3.71); 20.7% of 2758; 2.9%; 70.4%; 66.4%); both new labels give 7419 (3.71); 21.1% of 2789; 2.9%; 69.1%; 64.5% (job10f step3.log).

compare.js:
```
(a) at-bat logs equal to v14/job10g/readthrough.json 42 of 42; old side gives back its rows 42 of 42: ok
(b) generator sha256 now ba5f1aa01c83c407..., at START ba5f1aa01c83c407...: ok
(c) rows with no shape tag (38) whose result changed: none: ok
(d) test 1's rule at 3-0 / 3-1 (rows 4, 5, 6, 7, 19, 20, 31, 32), both sides: ok
```

threeball.js: `(a) hard rules on 8000 calls: ok`; `(b) no shape tag, no change: ok`.

side_by_side.js: `ok   part files of the five pitchers with no shape tags (tasks 0-9 and 18-67): 60 of 60 have every pitch row the same (612764 rows in the old label)`.

## 5. Existing files changed

- `v14/bundle/setups.py`: imports `pool_terms` and feeds the pooled numbers into `dp` / `dL` for setup 6 tag pairs; the unpulled check stays raw; `--no-pool`; the build report gains `pooled`; one docstring paragraph.
- `v14/job10e/` lib.js, games.js, tables.js, atbats.js, readthrough.js, selfcheck.js: the three re-run fixes of OPEN_MINORS job C item 2:
  - the read-through page path comes from the label or `--readthrough`;
  - every header carries the `runHeader` values;
  - part files of one run carrying different headers stop tables.js.

  No seed, count, table or wording of a measure changed.

  What this protects, in plain words: only `v14/READTHROUGH_job10e.md` is now safe from being overwritten (each label writes
  its own page in its own folder). Running job 10e's scripts again on a label that already exists overwrites that label's
  folder. The header's commit is `git rev-parse HEAD`; it records whether the test file differs from that commit, but not
  whether job 10e's own scripts have uncommitted changes.
- `app/engine_v14_test.js`: test 52 builds Z from START's bundle (sha256 af62688d… asserted), plus one comment line; one header line. No other test changed.
- `docs/SPEC_v14_output_contract.md`: the paragraph "Setup 6 tag pairs (job 10f; Drew, Dec 7: D1-D5 option a)" after "Setup and profile numbers", and one change-log line. No revision change.
- `v14/bundle/SOURCES.md`: section "Job 10f: setup 6 tag pairs pooled".
- `v14/REPORT_job10e.md`: section 11 added (added lines only).
- `app/engine_v14_bundle.json` (the pooled bundle), `app/fixtures/engine_v14_chances.json` (bundle_hash only), `app/engine_v14_bench.html` (rebuilt).

## 6. Anything not done exactly as written, and lines now out of date elsewhere

- **Step 4's `git pull --rebase` before editing:** the builder had already started editing setups.py and tagpool.py while step 3 ran, so it ran `git fetch` and `git log HEAD..origin/feat/v14-partner` instead. It showed no incoming commits. Step 2's pull was run before any edit ("Already up to date").
- **Step 4's test run** used `--only 53-56`, because tests 57-60 need step 5's files. Step 5's full run is the one that counts.
- **old_label_rerun.diff** was written with `>` / `>>` instead of `| tee`; the content is the same.
- **The 3-0 / 3-1 run cannot exercise tag pairs**, because the generator never sets a shape.
- **This report file** could not be written by the builder's tools and was returned as text.
- **Out of date, not edited:**
  - v14/job10g/compare.js, threeball.js and READTHROUGH_job10g.md name job 10g's bundle as the app's.
  - Test 52's first comment line still says a later job "retires this test".
  - v14/REPORT_job10e.md sections 1-10 still describe v14/READTHROUGH_job10e.md as the read-through page.
  - Selfcheck check 6 still targets job 9c's column.
  - SOURCES.md header line 3 names an older hash.
- **Commit ids:** no rebase rewrote any id. The rev18_job10g headers record 07ac29ff; the rev18_job10f headers and the bundle record bf94b9c6. Both are on the branch.

## 7. Decided by the loop

The planner's list:
1. No contract revision bump: one paragraph and one change-log line, as job 10c part 2 did.
2. The pooling function lives in v14/bundle/tagpool.py, which `code_commit` covers; v14/job10f/pool.py only runs it.
3. setups.py gets one switch, `--no-pool`; the app's bundle is put back from the backup after each build.
4. The read-through baseline is job 10g's page, with job 10e's 42 states made by job 10e's engine 367c4b72 on bundle bf8e56d9….
5. The 3-0 / 3-1 run uses job 10g's settings: the test file's generator, seed 20261207, 2,000 at each count, no coach choices.
6. Job 10e's scripts run on two new labels on today's engine: rev18_job10g (old bundle) and rev18_job10f (new bundle).
7. The old label is reproduced from job 10e's own engine and bundle, in a folder outside the repo.
8. Output headers carry: engine path and sha256; bundle path, sha256 and own hash; code version; test file sha256; generator slice sha256; the commit, and whether the test file differs from it. readthrough.json stays a plain array.
9. New tests are numbered 53-60, in v14/job10f/test_pool.py.
10. Test 52 builds its zero-piece-6 bundle from START's bundle (af62688d…).
11. If the end-of-job rebase rewrites the bundle commit, rebuild.
12. Section 11 of job 10e's report shows three pairs of columns.

The builder's own choices:
- **Header layout.** The run values go in a `run` object (the part file's first line, summary.json) and in one "Run inputs:" line at the top of tables.md, atbats.md, the read-through page, selfcheck.txt and serial_vs_parallel.txt (v14/job10e/lib.js `runHeader`, `headerLine`). This is closest to the existing `head` object and Markdown headers.
- **Part files with no `run` value** (older runs) count as one header ("not recorded"), so tables.js can still read job 10e's own parts. Part files with different headers stop it (v14/job10e/tables.js, `RUNS`).
- **test_pool.py `--only`.** Tests 54 and 55 add their real-file part only in a full 53-60 run, once step 5's files exist.
- **pool_summary.json.** "Middle B" is the median over the tag pairs in the spread. "Pulled to 0" is shown as two counts: B = 0 (which needs T = 0), and numbers left out at the wall or missing.
- **"Arsenal has shape tags"** means any arsenal pitch with a non-null `shape` (compare.js check (c), threeball.js check (b)). This is what `tag_of` needs before a tag pair can apply (app/engine_v14.js:825-826).
- **side_by_side.js** lists every leaf of summary.json by its dotted path. Its part-file check compares all lines after the first as text.
- **The read-through page** shows, for each changed row, the tag-pair terms on the old call and on the new call, each with both bundles' `ratio` and `inplay_runs`.

## 8. For Drew to look at (facts, no verdicts)

- **Largest raw sizes, pulled the furthest** (raw -> pooled):
  - ball: FB cuts -> CH split (11 pitches) 3.653 -> 0.158
  - called: FB rides -> SI drop (1 pitch) -4.553 -> -0.027
  - whiff: CH drop -> CB power (1 pitch) -4.994 -> -0.027
  - in-play runs: SL slurve -> CB 12-6 (29 pitches) 57.0 -> 0.141 per 100
- **One tag pair kept much of a large shift:** FB rides -> SI drop (1 pitch), foul 4.019 -> 2.584 (B 0.643), because job 8 reported a foul error of about 0.08 (0.0796) for it. An error that small is not believable for a term resting on one pitch; its other shifts have errors of about 1.0. The count pull still holds the row near 1: its foul ratio goes 1.0050 -> 1.0018.
- **No number's spread came out 0.**
- **Tag pairs with shifts at the ±5 wall** (pooled to 0):
  - FB rides -> SI drop (in play)
  - FB runs -> CB power (called, foul)
  - FB cuts -> CH split (called, in play)
  - FB straight -> FC ride (foul)
  - SI drop -> CH split (called)
  - FC ride -> SL gyro (called, whiff, in play)
  - SL gyro -> FC ride (foul, in play)
  - CB power -> FB runs (whiff)
  - CB power -> SL tight (called)
  - CB power -> CH drop (in play)
  - CH drop -> CB power (ball, foul)
  - CH split -> FB cuts (called, whiff, in play)
- **Test 54:** 77 tag-pair rows have an outcome whose ratio is further from 1 than before. The one rescale can move an outcome even when every shift shrank. So D1's "no tag pair can end larger than today" holds for the shifts, not for every outcome ratio (section 3).
- **Who can be touched:** only pitchers with shape tags on both the pitch before and the call. The test file's `randomSituation` (used by the 3-0 / 3-1 run) has no shape tags; tests 28, 34 and 38 and `gen38` do tag pitches. With tags on most pitches, about one call in eight changes (section 2).
- **Row 36 (facts):** the row was written to show the setup 2 finish: hard cutter in, then the fading changeup away. After
  pooling, the changeup is no longer among the close calls, and the call is a back-door cutter, a second cutter in a row
  (close list: Cutter strike, starts setup 3). The row's own setup no longer finishes. The tag term `s6_FC.hard_CH.fade`
  rests on 1,820 pitches. Its whiff shift was 0.0875 with error 0.193 (setups_measured.json); pooled it is 0.0138 (B 0.157,
  about a sixth of its size); the called shift 0.0664 (error 0.224) kept about a tenth (B 0.111). On the row its whiff
  ratio goes 1.0610 -> 1.0097 and its called ratio 1.0469 -> 1.0049.

## 9. After review 1 and 2

Changed: this report, `v14/READTHROUGH_job10f.md` and `v14/job10f/compare.js` (printing only), `v14/job10f/test_pool.py`
(test 61 added; tests 53-60 not changed), the column headers of section 11 of `v14/REPORT_job10e.md`. Added (read-only
scripts and kept outputs): `v14/job10f/tagged.js`, `tagged.txt`, `test61_breakages.txt`; `test_pool.txt` now holds the
53-61 run. No change to the engine, the bundle, tagpool.py, setups.py, the engine tests, the contract or v14/loop/.

1. **Ratios named one outcome to the left (blocker): confirmed.** The bundle order is ball, hbp, called, whiff, foul,
   inplay; the list in section 2 skipped hbp. Section 2 now reads each ratio from both bundles by name. compare.js prints
   every ratio next to its outcome's name; it was run again (`--start 3bf7794d… --engine app/engine_v14.js --old-bundle
   $PITCHIQ_DATA/fits/v14/job10f/before/engine_v14_bundle.json --bundle app/engine_v14_bundle.json`), then side_by_side.js
   to put back the page's last section. `git diff` of the page: only the 5 tag-term lines (rows 36, 41, 42) changed;
   readthrough.json and job10e_side_by_side.md are unchanged. compare.js still prints its four ok lines:
   ```
   (a) at-bat logs equal to v14/job10g/readthrough.json 42 of 42; old side gives back its rows 42 of 42: ok
   (b) generator sha256 now ba5f1aa01c83c407..., at START ba5f1aa01c83c407...: ok
   (c) rows with no shape tag (38) whose result changed: none: ok
   (d) test 1's rule at 3-0 / 3-1 (rows 4, 5, 6, 7, 19, 20, 31, 32), both sides: ok
   ```
2. **Tests 53-60 do not tie the pooled numbers to the right fields (blocker): confirmed.** Test 61 recomputes, from the raw
   field names of `v14/job8/setups_measured.json` and without calling tagpool.py or setups.py, each number's seen, noise
   and T and every tag pair's B and pooled value per named outcome, and compares them with pool.json and with the pooled
   inputs read back out of every bundle row (the row's ratio for each named outcome undone through the count pull, the
   aimed factor and the one rescale; hbp, which gets no shift, fixes the rescale). It also checks that the app bundle is
   the pooled bundle. Each of the three breakages was built in a scratch copy of the repo with its own scratch data folder
   (pool.py, setups.py with and without pooling, then tests 53-61; `v14/job10f/test61_breakages.txt`). Tests 53-60 pass on
   all three; test 61 fails on each:
   ```
   (a) whiff and foul x swapped:
   FAIL 61 ... pool.json: 4512 B and pooled values, largest relative difference 2.1e+00; app bundle = pooled bundle True; bundle rows read back: 2256 pooled inputs, largest difference 4.9e+00; differences 2239 by number {'whiff': 1121, 'foul': 1118})
   (b) each shift using the next outcome's error:
   FAIL 61 ... pool.json: 4512 B and pooled values, largest relative difference 2.6e+00; app bundle = pooled bundle True; bundle rows read back: 2256 pooled inputs, largest difference 2.6e+00; differences 5590 by number {'ball': 1127, 'called': 1112, 'whiff': 1121, 'foul': 1118, 'inplay': 1112})
   (c) shifts at the wall counted in seen and noise while still listed as left out:
   FAIL 61 ... pool.json: 4512 B and pooled values, largest relative difference 1.6e-01; app bundle = pooled bundle True; bundle rows read back: 2256 pooled inputs, largest difference 1.6e-01; differences 5595 by number {'ball': 1128, 'called': 1113, 'whiff': 1122, 'foul': 1119, 'inplay': 1113})
   ```
   On the real code: `ok   61 ... 376 tag pairs; ... pool.json: 4512 B and pooled values, largest relative difference
   0.0e+00; app bundle = pooled bundle True; bundle rows read back: 2256 pooled inputs, largest difference 3.0e-13;
   differences 0`.
3. **Pitchers with shape tags: confirmed, measured.** Section 2's table (tagged.js): 794 of 6,000 calls changed (13.2%);
   3-0 10.6%, 3-1 14.6%; kind changed in 714; mix of kinds moves by at most 1.2 points; every changed call has a
   tag-pair term that applies; no term, no change (1,299 of 1,299); hard rules 0 broken in 4,800 calls. The new call was
   in the old close list in 378 of 794, so about half of the changes are not swaps inside the old close list.
4. **Row 36 remark: confirmed; rewritten as facts** (section 8). One number differs from the review's wording: the whiff
   shift kept about a sixth (B 0.157), not a tenth; the called shift kept about a tenth (B 0.111).
5. **D1's wording: confirmed.** Said plainly in section 3 and section 8.
6. **FB rides -> SI drop: confirmed.** Foul error 0.0796 for 1 pitch; foul ratio 1.0050 -> 1.0018 (read from both bundles).
7. **Check 6, generator wording, test 40, fixtures, job 10e scripts: confirmed;** all added in sections 2, 4, 5 and 8.
8. **Section 11 headers of REPORT_job10e.md: done** ("before pooling (`rev18_job10g`)", "after pooling (`rev18_job10f`)",
   "job 10e's run (`pre10d_prerefit`)"; headers only, 5 lines).

Runs after the changes (PITCHIQ_DATA=C:\dev\pitchiq-data-final), last lines:
```
$ python tests_guard_2026.py
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
$ node app/engine_v14_test.js            (exit 0; same lines as test_after.txt apart from test 13's timing)
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 106 with the option, 108 lines checked)
ok   52 with p6_whiff = 0, the engine is the engine before job 10g exactly (...)
ALL TESTS PASSED
$ python -m v14.bundle.test_bundle
  ok   no player id in the bundle (checked 75,913 HS and Single-A ids against every key, string and integer)
0 failures
$ python -m v14.job10f.test_pool         (53-61; test 58 rewrote bundle_diff.txt with the same text: git status shows it unchanged)
ok   60 the rows are what the formula says [D1] (count pull included) (376 tag-pair rows; largest difference in ratio or inplay_runs 0.0e+00)
ok   61 an independent recompute from setups_measured.json's own field names matches pool.json and the bundle rows, outcome by outcome (...)
0 failures
$ git diff --stat origin/feat/v14-partner -- app v14/bundle
(nothing printed)
```
