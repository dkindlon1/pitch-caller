# Prompt: V1.4 job 10f, tag pooling: setup 6 tag pairs pulled toward their kind pair by a measured amount (bundle change only), then job 10e's scripts on today's engine before and after

Run in Claude Code on the desktop, in a **fresh** session. Paste everything below the line.

**FINAL.** Drew ruled the five open choices (D1 to D5, Dec 7 about 17:10: "option a on all five"). Every `file:line`,
hash and test number below was checked against `f5f9bfcc` (job 10g on the branch: engine contract revision 18, bundle
`6a1727a7…`, engine tests 1-52; job 10g is still under review). A short list of changes from the draft is at the end.

---

**Branch:** `feat/v14-partner`. Worktree: `C:/dev/pc-v14`. `git pull --rebase origin feat/v14-partner` first. Run
`git rev-parse HEAD` and call that commit `START`; give it in the report's first lines. Code lines below are from
`f5f9bfcc`. Commits after it that touch only `docs/PROMPT_*` or `v14/loop/` do not move them; if any file whose hash
step 0 checks has changed (for example because job 10g's review forced an engine or bundle change), PARK. Set
`PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell. Run every command from `C:/dev/pc-v14` (Git Bash syntax).

You know nothing about this project yet. Read these first, in this order:
1. `v14/loop/RULINGS.md`, all of it (Drew's rulings; Drew owns the project; never contradict or extend them).
2. `v14/loop/HARD_LIMITS.md` (limits for every job, when to park, and the round-2 parking rule at the end).
3. `v14/loop/DECISIONS_NEEDED.md` lines 160-217 (questions D1-D5 and their option a: what Drew ruled) and
   `v14/loop/OPEN_MINORS.md`, job C item 2 (the script problems you fix in step 2).
4. `v14/REPORT_job10g.md` sections 1, 3 and 7, `v14/REPORT_job10c2.md` section 1, `v14/REPORT_job10d.md` section 1
   (the three jobs that landed since the draft: the engine is job 10d's plus piece 6; the bundle is job 10c part 2's
   refit plus `pieces.p6_whiff`).
5. `docs/SPEC_v14_output_contract.md` (the contract, revision 18): status line 3; 3.2 step 5 (lines 168-188); 3.4 (line
   218, the terms' `inplay_runs`); 4.2 step 4, the sentence "Setups 5 and 6 change chances … never decide close calls or
   make labels" (line 289); section 5, `setups` (lines 393-399), "Setup and profile numbers (revision 14)" (lines
   407-413), the base refit paragraph (lines 420-424); the change log (line 489 on).
6. `v14/bundle/setups.py` (all 223 lines: the script you change); `v14/bundle/build.py` lines 125-140 (`_spread`, the
   spread estimator), 862-892 (`canonical`, `bundle_hash`, `clean`, `code_commit`); `v14/bundle/test_bundle.py` lines
   168-177 and 184-189; `v14/bundle/SOURCES.md` lines 30-57.
7. `v14/job8/run.py` lines 425-443 (what the terms are) and 500-509 (which pitches each term covers), and
   `v14/job8/report.py` lines 64 and 79-104 (the fields of `v14/job8/setups_measured.json`). **Do not open the term
   values yet** (see "Pass rules").
8. `app/engine_v14.js` lines 584 (the terms' in-play change in the value), 640 (`DECIDING`), 721 (`tag_of`), 809-830
   (`setup_applies`; the bonus branch 824-828), 840-862 (`setup_effects`, `setup_chances`), 920-927 (`lowest`: it reads
   `value_pulled`, but only of base terms of setups 1, 2, 3, 4, 7, 9), 1304 (`explain`'s `setup.terms`). **Not**
   `app/engine.js`: that is V1.3; this job never touches or reads it.
9. `app/engine_v14_test.js` lines 1-12, 58-160 (the generator), 493-517 (test 8), 750-760 (test 13), 1171-1183
   (`sortedJSON`, `fixtureBundle`), 2255-2300 (test 52 to the end).
10. `v14/job10e/` (all scripts: `lib.js`, `games.js`, `tables.js`, `atbats.js`, `readthrough.js`, `selfcheck.js`,
    `cases10e.js`), `docs/PROMPT_v14_desktop_job10e_2026-12-07.md` ("Tests to add" and "Run time"), `v14/REPORT_job10e.md`
    sections 1 and 2F, `v14/job10g/compare.js` and `v14/job10g/threeball.js` (read them, **never run them**: they write job
    10g's files), `v14/READTHROUGH_job10g.md` (top).

## Hard limits (every one holds for the whole job)

1. Only branch `feat/v14-partner`. Nothing touches `main`, tags, production, Supabase or `app/engine.js` (V1.3). No
   force-push. Commit as Claude: `git -c user.name=Claude -c user.email=noreply@anthropic.com commit ...`, adding
   named paths only (never `git add -A` or `git add .`), with your session's attribution lines at the end of every
   message. Push with `git pull --rebase origin feat/v14-partner`, then `git push origin feat/v14-partner`.
2. Data out of git: backups and large outputs go under `$PITCHIQ_DATA/fits/v14/job10f/` (and job 10e's parts under
   `$PITCHIQ_DATA/fits/v14/job10e/<label>/`). HS 2022 and 2023 only: no HS data after 2023, no snapshot or archive
   files. Guard first (`python tests_guard_2026.py`), output pasted.
3. The pass rules are written and committed (step 1) before any number they judge is read. Never changed afterwards.
4. No new rules, caps, floors or thresholds. One change: setup 6 tag pairs pooled toward their kind pair, as ruled.
   Nothing outside that changes.
5. Existing tests change only where the pooled rows require it, each listed with its reason. Test 19 (coach checks) and
   test 20 (the walk option) must pass and are **not edited**. If one fails, find the cause; never force it.
6. Nothing is called done, fixed or verified unless its command ran in this session and its output is pasted.
7. Plain words in the report and every question. Short, answer first. No number is called good or bad.
8. The folder `v14/loop/` belongs to the loop manager: do not add, edit or commit it. No player id, pitcher id or game
   id in any file that goes into git.

## Why

Drew's words for this job:

> Tag pooling, a bundle change: setup 6 tag pairs pooled toward their kind pair, with the amount of pooling measured
> from the spread of the terms themselves, not chosen. Report every read-through call that changes. Then re-run job C's
> scripts on the new bundle and add the numbers to its report.

His rulings (`v14/loop/RULINGS.md`):
- lines 12-13: "Tag pairs pooled toward their kind pair. May be built unattended; every changed read-through call is
  shown to Drew." ("Job C" is job 10e.)
- line 36: "D1 to D5: option a on all five." What each means is written where it applies below, marked [D1] to [D5].

**What the words mean, with the code.**
- **A setup term** is a measured change in the six outcome chances of a pitch, given the pitch before it in the same
  at-bat. The engine multiplies the chances of a call by the `ratio` of every term that applies, then rescales once
  (contract 3.2 step 5, lines 168-170; `app/engine_v14.js:840-862`). A term also carries `inplay_runs`, a change in the
  worth of a ball in play (contract 3.4, line 218; `app/engine_v14.js:584`, `:846`).
- **Setup 6** is "this kind of pitch after that kind of pitch". It changes chances only: it never decides a close call
  or makes a label (contract line 289; `DECIDING`, `app/engine_v14.js:640`, has no 6). The engine reads only `ratio` and
  `inplay_runs` from a setup 6 row; `value_pulled` is read only for base terms of setups 1, 2, 3, 4, 7, 9 (`lowest`,
  `:920-927`, called at `:970` and `:1189-1190`).
- **A kind pair** is a setup 6 **base** term, for example `s6_FB_SL` (a slider after a four-seam fastball). There are
  21 (`v14/job8/run.py:428-434`: same kind to same kind, fastball-kind to fastball-kind and fastball-kind to changeup are
  left out, `:430`; setups 5 and 3 cover the last two).
- **A tag pair** is a setup 6 **bonus** term, for example `s6_FB.rides_SL.sweeper`: the pitch before has shape tag
  "FB rides" and the call has "SL sweeper" (`v14/job8/run.py:435-443`; a tag is `kind shape`, contract line 179). There
  are 399; 23 have no pitches. They fall into 30 pairs of kinds; 21 of those have a kind pair in setup 6 and 9 do not
  (FB, SI, FC to each other, and FB, SI, FC to CH: 103 tag pairs, 5 of them with no pitches).
- **How they combine.** Job 8 fitted all terms together. A pitch that matches a tag pair also matches its kind pair
  (`v14/job8/run.py:506-509`: both columns are 1). So a tag pair's measured numbers are what the tags add **on top of**
  the kind pair. The engine does the same: a bonus term applies in addition to the base term (`setup_applies`, bonus
  branch `app/engine_v14.js:824-828`) and their ratios are multiplied (`:845`). A tag pair with ratio 1 and in-play
  change 0 means "this pair behaves exactly like its kind pair". **So "pooled toward the kind pair" means: each tag
  pair's own numbers are pulled toward zero.**
- **Where the numbers come from.** Job 8 measured the terms on pro pitches (MLB and Single-A 2021-2023, AAA 2023;
  `v14/job8/run.py:43`), each with a game-clustered standard error (`v14/job8/report.py:99`, `:103-104`). They are in
  `v14/job8/setups_measured.json` (in git, commit `468dd62c`). `v14/bundle/setups.py` turns them into bundle rows.
  **This job reads no pitch data to do the pooling.** It reads that JSON and the two job 8 files `setups.py` already
  reads (`$PITCHIQ_DATA/fits/v14/job8/value.json`, `main.json`; `setups.py:122-123`).

What is wrong today, one line each:
- Many tag pairs are thin (a few dozen to a few thousand pitches) and their measured sizes are noisy. Job 8 flagged
  56 of them because two ways of working out the range disagree (`v14/REPORT_job8.md:53-58`, "Ranges").
- The only thing that holds a thin tag pair back today is the general count pull `w = n / (n + k)`
  (`v14/bundle/setups.py:155`), whose `k` was measured for something else (how fast an HS pitcher's own record takes
  over from the base table). Its size was not measured from the tag pairs.

## What we don't want

- **No engine change.** `app/engine_v14.js` is byte for byte the same before and after. The engine reads the pooled
  rows through the same fields (`ratio`, `inplay_runs`). If you find it cannot, PARK. `app/engine.js` is never touched.
- **No hand-set amount.** No tuning number, no cap, no minimum pull, no pitch-count cut-off. The amount comes only from
  the formula below. (The formula's "not below zero" for a spread is not a new floor: a spread cannot be negative, and
  the project's existing spread estimators do the same: `v14/bundle/build.py:138`, `talent_spread.py:37`,
  `hitter_data/hard_talent_sd.py:48-57`, which clips at the end.)
- **Nothing else in the bundle changes.** Every field other than the setup 6 tag-pair rows is the same before and after
  (the two exceptions, `code_commit` and `hash`, are named in step 5). The kind pairs, setups 1-5, 7, 9, the profiles,
  the doors, the base table and `pieces` are not touched.
- **The first stage is not rebuilt.** `python -m v14.bundle.build` is **not** run. `BASE_HASH` in
  `v14/bundle/setups.py:29` (`60252d8f…52e3`) does **not** change, and `$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json`
  is not rewritten. Only the second stage, `python -m v14.bundle.setups`, runs.
- **No refit.** Job 8 is not run again. No new measurement on pitch data.
- **No judging by you.** You report numbers. You do not call a number good or bad, and you do not grade a read-through
  row: only Drew grades; every remark is marked "proposed".
- **Do not run** `v14/job10g/compare.js` or `threeball.js` (they write job 10g's files); any script in `v14/job10c2/` or
  `v14/job10d/`; `v14/job9c/readthrough.js`, `predictability.js` or `tilt.js` (they overwrite job 9c's files when
  loaded); `python -m v14.bundle.sources` (it rewrites `SOURCES.md` and would drop the hand-written sections);
  `python -m v14.bundle.build`. Job 10e's scripts run only as steps 2, 3 and 8 say, and only after step 2's fixes.
- Do not edit `v14/job8/`, `v14/job10g/`, `v14/job10e/pre10d_prerefit/`, `v14/READTHROUGH_job10e.md`, sections 1-10 of
  `v14/REPORT_job10e.md`, the spec (`docs/SPEC_v14_frozen_standard_2026-12-02.md`) or the plan.

## The one change, exactly

**Which terms. [D3, ruled: option a]** The setup 6 tag pairs: entries of `terms` in `v14/job8/setups_measured.json`
with `setup == 6` and `role == "bonus"`. All of them, including the 103 whose kinds have no setup 6 kind pair. For
those, "the kind pair" is the base term that already covers their kinds (setup 5 for fastball to fastball, setup 3 for
fastball to changeup), and their own numbers are pulled toward zero the same way, inside the same spread.

**Which numbers.** Each tag pair has six measured numbers, each with its own standard error:
- the five landed log-odds shifts `landed_logodds[o]`, o = ball, called, whiff, foul, inplay, with errors
  `se_logodds[o]` (`v14/job8/report.py:90`, `:99`);
- the in-play run change `inplay_runs_per100_landed` (`report.py:92`), with error
  `(range90_inplay_aimed[1] - range90_inplay_aimed[0]) / (2 x 1.645 x aimed_factor)`: `report.py:103-104` builds that
  range as estimate ± z standard errors, times 100 and the aimed factor, with z = 1.645 (`report.py:64` reads it as
  `SW["z"]`; `v14/job8/run.py:906` `Z90 = 1.645`). The aimed factor is 1 for every setup 6 tag pair with pitches and
  their `value_source` is `"pro"`; your code asserts both.
Call the number x and its error s. Each of the six is pooled on its own, the way the bundle already keeps one `k` per
outcome.

**The target [D4, ruled: option a]** is zero for every number. The kind-pair terms are taken as they are in the bundle;
nothing is centred on the tag pairs' own average; the 21 kind-pair rows do not change.

**The spread, measured. [D2, ruled: option a]** One spread per number, measured across all tag pairs at once (six
values in all), not one per kind pair. For each of the six numbers q, over the set U_q of tag pairs that have pitches
and a usable x and s for q:

```
N       = sum over j in U_q of n_j                       (n_j = the term's "pitches")
seen_q  = sum of n_j * x_jq^2 / N                        (the spread seen around the kind pair)
noise_q = sum of n_j * s_jq^2 / N                        (the average error variance)
T_q     = max(0, seen_q - noise_q)                       (the real spread between tag pairs)
```

This is the form the project already uses: weighted spread minus weighted noise, weights = how much data each unit
has, not below zero (`v14/bundle/build.py:125-140`, `_spread`; `talent_spread.py:31-37`;
`hitter_data/hard_talent_sd.py:48-57`). Here the spread is taken around zero, not around the weighted mean, because the
target is zero (D4). The weight is the term's pitch count, the same count `setups.py:155` already uses to weigh every
term (the in-play change included, `:160`, `:168`).

**The pull.** For tag pair j and number q:

```
B_jq       = T_q / (T_q + s_jq^2)          (0 when T_q = 0)
pooled_jq  = B_jq * x_jq
```

A term with a large error is pulled almost all the way to its kind pair; a term with a small error keeps most of its
size. If T_q comes out 0, every tag pair's number q becomes exactly 0 (that number is fully pooled). Report it; it is a
result, not a failure.

**Numbers with no usable error. [D5, ruled: option a]** A shift listed in the term's `at_bound` (the fit stopped at its
±5 wall; `v14/job8/report.py:96` says its error is not meaningful) is left out of U_q and its pooled value is 0. At
planning time 12 tag pairs have 1 to 3 such shifts (6 with one, 4 with two, 2 with three). A term with no in-play
estimate (`inplay_runs_per100_landed` is null: 8 tag pairs with pitches at planning time) already has in-play change 0
(`setups.py:153-154`): nothing to pool, and it is left out of U_inplay. A term with no pitches keeps its row as it is
(ratio 1, `setups.py:137-140`). If any other x or s is missing or not finite, PARK.

**Into the bundle. [D1, ruled: option a]** The pooled numbers go through the existing code path unchanged: in
`setups.py:149-169` the five pooled shifts take the place of `b` in the line `dp = f * (shifted(p, b) - p)` (`:152`),
the pooled in-play change takes the place of `Lr` (`:153`), and everything after is as it is now, **including the
count pull `w = n / (n + k)`** (`:155`). So the row's `ratio`, `inplay_runs`, `value_pulled`, `value_pulled_lo` and
`value_pulled_hi` come from the same lines (`:156`, `:160`, `:166-169`), fed pooled numbers. Three things stay on the
raw numbers: `value_stored`, `value_stored_lo`, `value_stored_hi` (job 8's own value, `:161-162`); the check that the
unpulled value gives back job 8's stored value (`:159`, `:163`, `:192`: `unpulled` is computed from the raw `dp` and raw
`dL`); and the scale `sc = pulled / stored` (`:166`) keeps `stored` raw.

The bundle's layout does not change: no new field, no new row, same ids in the same order. `v14/bundle/test_bundle.py`
needs no edit (its setup checks, lines 168-174, hold for pooled rows: ratios above 0, `value_pulled_lo <= value_pulled_hi`
because `:167` sorts them).

## Pass rules

**This job judges no number against a bar.** There is no threshold anywhere in it. What must hold is a list of yes/no
facts. How big the spreads are, how far terms move and how many calls change are **reported, not judged**.

Write the list first: step 1 commits `v14/job10f/PASS_RULES.md` on its own, **before** you read any term value or error
of a setup 6 tag pair, or any output of the pooling. Until that commit, do not print or open the `terms` of
`setups_measured.json` beyond field names and counts, and build your code against made-up numbers only. The list is
never changed afterwards.

`PASS_RULES.md` holds exactly:
1. `python tests_guard_2026.py` prints `0 failures`, before and after.
2. `v14/job10f/test_pool.py` prints `ok` for tests 53-60 and `0 failures`.
3. `python -m v14.bundle.test_bundle` prints `0 failures` on the new bundle.
4. `node app/engine_v14_test.js` ends `ALL TESTS PASSED`: tests 1-52 (tests 19 and 20 included and not edited; test 52
   changed only as step 6 says).
5. `app/engine_v14.js` and `app/engine.js` have the same sha256 before and after; `$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json`
   has the same sha256 before and after.
6. Job 10e's old label reproduces with the fixed scripts (step 2): no `DIFFERENT` line, and the diffs show only header
   lines.
7. Job 10e's self-checks 1, 2, 3, 4, 5 and 7 print `ok` on both new labels (`rev18_job10g`, `rev18_job10f`). Check 6 is
   reported, not required.
8. `v14/job10f/compare.js` prints `ok` on its four checks (step 7).
9. `v14/job10f/threeball.js` prints `ok` on its two checks (step 7).
10. `v14/job10f/side_by_side.js` prints `ok` on its part-file check (step 8).
11. Nothing else is a pass rule. The spreads T_q, the pulls B, the number of changed calls and every job 10e number are
    shown to Drew, not judged.

## Park conditions

Stop and return **"PARK: <the question in one plain sentence>"** when:
- a choice that changes a call, or a bundle number that changes calls, is not settled by `v14/loop/RULINGS.md` or this
  prompt, or two rulings conflict (anything else, such as wording, numbering, file layout or check formulas: take the
  option closest to the existing code and contract and list it under "Decided by the loop");
- a starting hash in step 0 is not the one given there (another job landed, or job 10g's review changed the engine or
  the bundle; this prompt was checked against `f5f9bfcc`);
- the generator slice hash in step 2 is not `ba5f1aa0…5cfa`;
- a pass rule fails. The only fix you may make without parking is to your own new code (`v14/bundle/tagpool.py`,
  `v14/job10f/*`) or your own fix of job 10e's scripts in step 2, when the cause is a plain bug there; never change a
  pass rule, the engine or a ruled formula to make one pass; list every such fix in the report;
- the new bundle differs from the old one anywhere step 5 does not allow;
- test 19 (coach checks) or test 20 (the walk option) fails: find the cause, report it, never force it, never edit those
  tests;
- any other existing test fails and you are not sure the pooled rows are the cause;
- the engine file would have to change;
- a hard rule at 3-0 or 3-1 breaks (compare.js check (d), threeball.js check (a), or engine tests 1, 28, 34, 38);
- a result goes against one of Drew's ideas (show him; do not settle it);
- a read-through row gets no at-bat log in 5,000 tries (`v14/job10e/cases10e.js:49`);
- at the push, incoming commits touch a file this job changes or reads (see step 9);
- any one step would take more than one hour of compute.

A park message has: the question, the options, what each option would change in the calls, the evidence with file and
line, and your recommendation marked as your own. Say which files are modified and uncommitted and which commits are
local and not pushed. **Before you park after step 5 has started, put the old state back** ("Putting the old state
back", step 6). Never guess a ruling to keep moving.

## Decided by the loop (the planner's choices; none changes a call; copy this list into the report)

1. **No contract revision bump.** The contract gets one paragraph and one change-log line, as job 10c part 2 did for its
   bundle-only change ("Dec 7 (no revision change, Drew)", contract line 494). The engine is not touched, its
   `CODE_VERSION` (`app/engine_v14.js:18`) names revision 18, and the engine reads the bundle exactly as before; a
   revision 19 would name a contract the engine's own version string does not.
2. **The pooling function lives in `v14/bundle/tagpool.py`**, not `v14/job10f/`. `setups.py` imports it, and
   `build.py`'s refusal to build from uncommitted code (`code_commit`, `v14/bundle/build.py:884-892`) covers
   `v14/bundle` but not `v14/job10f`; inside `v14/bundle` the bundle's `code_commit` pins the pooling code too.
   `v14/job10f/pool.py` only runs it on the real file and writes the summaries.
3. **`setups.py` gets one switch, `--no-pool`**, not the draft's `--out` and `--no-app`. Each build writes its usual two
   files (`bundle_v14_job9.json`, `app/engine_v14_bundle.json`); you copy the result aside and put the app's bundle back
   from the backup at once, as job 10g did after its parallel build (`v14/REPORT_job10g.md` section 7 item 2). Fewer
   code changes, and the final bundle keeps the file name job 10g's prompt names.
4. **The read-through baseline is job 10g's page** (`v14/job10g/readthrough.json`, made with today's engine on today's
   bundle), with job 10e's 42 states made by job 10e's engine `367c4b72` on its bundle `bf8e56d9…`, as jobs 10d, 10c
   part 2 and 10g made them. The draft's set A (job 9c's rows; its file comes from an older engine and no longer
   reproduces) and set C (logs made again) are dropped; logs made again by today's engine are covered by job 10e's own
   read-through on the two new labels (step 8, side_by_side.js lists every changed row).
5. **The 3-0 / 3-1 paired run** uses job 10g's settings (`v14/job10g/threeball.js`: the test file's generator, seed
   20261207, 2,000 situations at each count, no coach choices), today's engine with the old bundle against the new.
6. **Job 10e's scripts run on two new labels, both with today's engine:** `rev18_job10g` (old bundle) and `rev18_job10f`
   (new bundle). The draft's `pooled_pre10d_prerefit` assumed the engine before job 10d, which is no longer the app's;
   a comparison against job 10e's own label would mix jobs 10d, 10c part 2, 10g and this one. Two labels on the same
   engine differ only by the pooling. The round-2 order's later re-run of job 10e's scripts (job C2, three versions) is
   the loop manager's; these labels are not it.
7. **The old label is reproduced from job 10e's own engine and bundle** (`git show 367c4b72:…` into a folder outside
   the repo), because `app/` now holds later files. Its output headers then carry that folder's path, so the allowed
   differences include the path lines.
8. **Output headers** carry, for every run: the engine path and file sha256, the bundle path, file sha256 and own hash,
   the engine's `CODE_VERSION`, the test file's sha256, the generator slice's sha256, and the commit the run was made at
   (`git rev-parse HEAD`) with whether the test file differs from it. `readthrough.json` stays a plain array (no header):
   `v14/job10d/readthrough.js` reads one.
9. **New tests are numbered 53-60** (in `v14/job10f/test_pool.py`), after the engine test file's last test, 52, so no
   two V1.4 tests share a number.
10. **Test 52 builds its zero-piece-6 bundle from START's bundle** (job 10g's, sha256 `af62688d…42c5`) instead of the
    app's. It pins the engine code to the engine before job 10g; job 10f changes the app bundle's tag-pair rows on
    purpose, so with the app's bundle it would fail on tagged situations for a reason that is not the engine's. This
    keeps the test and what it checks; retiring it (its own comment allows that) would drop the engine pin.
11. **If the end-of-job rebase rewrites the bundle commit, rebuild** the second stage from the rebased commit and re-run
    what records the bundle hash, as job 10g's prompt says for its bundle.
12. **Section 11 of `v14/REPORT_job10e.md`** shows three pairs of columns: job 10e's own (copied), `rev18_job10g`,
    `rev18_job10f`.

Your own choices of this kind go in the report under the same heading: what was open, what you chose, why it is the
closest to the existing code and contract, file and line.

## Where things go

- Code: `v14/bundle/tagpool.py` (new) and the smallest change in `v14/bundle/setups.py`; `v14/job10f/` (new folder,
  with an empty `__init__.py`): `pool.py`, `test_pool.py`, `compare.js`, `threeball.js`, `side_by_side.js`; the fixes
  of step 2 in `v14/job10e/`; test 52 and one header line in `app/engine_v14_test.js`.
- Small outputs, in git: `v14/job10f/` (pass rules, hashes, test output, `pool_summary.json`, `bundle_diff.txt`,
  `old_label_rerun.diff`, `readthrough.json`, `threeball.json`, `threeball.md`, `job10e_side_by_side.md`).
- Backups and large outputs, **outside git**: `$PITCHIQ_DATA/fits/v14/job10f/` (called `$J` below).
- The bundle: `$PITCHIQ_DATA/fits/v14/bundle/bundle_v14_job9.json` (the final bundle; `setups.py` keeps that file name)
  and `app/engine_v14_bundle.json`.
- Job 10e's outputs for the new labels: `v14/job10e/rev18_job10g/`, `v14/job10e/rev18_job10f/` (each with its own
  `READTHROUGH.md`) and `$PITCHIQ_DATA/fits/v14/job10e/<label>/`.
- For Drew: `v14/READTHROUGH_job10f.md`. The report: `v14/REPORT_job10f.md`. Job 10e's report `v14/REPORT_job10e.md`
  gets one new section at its end.

## Steps, in order

### 0. Guard, tests, hashes, backups (changes nothing)

```
export PITCHIQ_DATA='C:\dev\pitchiq-data-final'
J="$PITCHIQ_DATA/fits/v14/job10f"; mkdir -p v14/job10f "$J/before/bundle"
git rev-parse HEAD                                      # START
python tests_guard_2026.py                              # paste the whole output; must end "0 failures"
node app/engine_v14_test.js > v14/job10f/test_before.txt; tail -n 3 v14/job10f/test_before.txt   # ALL TESTS PASSED
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
  app/fixtures/engine_v14_chances.json docs/SPEC_v14_output_contract.md app/engine.js v14/bundle/build.py \
  v14/bundle/setups.py v14/bundle/test_bundle.py v14/job8/setups_measured.json v14/job10g/readthrough.json \
  v14/job10e/lib.js v14/job10e/games.js v14/job10e/tables.js v14/job10e/atbats.js v14/job10e/readthrough.js \
  v14/job10e/selfcheck.js v14/job10e/cases10e.js v14/job9/cases.js | tee v14/job10f/hashes_before.txt
cp app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
   app/fixtures/engine_v14_chances.json "$J/before/"
cp -r "$PITCHIQ_DATA/fits/v14/bundle/." "$J/before/bundle/"
sha256sum "$J"/before/*.js* "$J"/before/*.html "$J"/before/bundle/*.json "$PITCHIQ_DATA/fits/v14/job10e/shells.json" \
  "$PITCHIQ_DATA/fits/v14/job8/value.json" "$PITCHIQ_DATA/fits/v14/job8/main.json"
python -c "import json,sys; [print(p, json.load(open(p, encoding='utf-8'))['hash']) for p in sys.argv[1:]]" \
  "$J/before/engine_v14_bundle.json" "$J/before/bundle/bundle_v14.json"
```

Expected (checked at `f5f9bfcc`), file sha256 unless said:
- `app/engine_v14.js` `1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3` (job 10g, rev 18);
- `app/engine_v14_bundle.json` `af62688dbb68c1f0a8ed7e9b6161ae838066b37512ac48bb2f9acc5bdb9f42c5`, its own hash
  `6a1727a74805944c8101aea0fee0b159eab0b73bb1c6d5c298ceee4dd86efd2f` (code commit `fa3cc226`), the same file as
  `fits/v14/bundle/bundle_v14_job9.json`;
- first stage `fits/v14/bundle/bundle_v14.json`: file `6e165c1350290d4d497ca0d1e338fb3ab178ea567e4e22e70f0453c821dea6a9`,
  own hash `60252d8ffe3f52c1ca4488dddff65012d91f031b613b12d942fe12c0f3a952e3` (= `BASE_HASH`, `setups.py:29`);
- `app/engine_v14_test.js` `b85676abdba51e2624066f183ad4ff809bc6daf2d2054a3dc9cffcd4fdd865b5`;
- `app/engine_v14_bench.html` `37c32e156d76757a6a4828879ad763b2e9c5ef630a7f3c8431b62ea736d49c4c`;
- `app/fixtures/engine_v14_chances.json` `57e667ed1e35da4d9df1165bbb7e78372a84304afe6874fc09a50d4e2b7c797c`;
- `docs/SPEC_v14_output_contract.md` `bf48fcea85a295c70eae49a3291928227d2f0ee22cb6b9a24398cb3169ef54f0` (revision 18);
- `app/engine.js` `6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165`;
- `v14/bundle/build.py` `79d02c493e4cf68507c3e85791400fe1bb30f311b12c90d16e66d014eed8ac0f`;
- `v14/bundle/setups.py` `e185dc81dd58e64d14ed114138621fb5010265271e84926e5a0939621b14fbf9`;
- `v14/bundle/test_bundle.py` `64cde81267ad8be50b82f5f7164f99face2244044b4290c7260397775a40d1a4`;
- `v14/job8/setups_measured.json` `93bd5f7548cf61c19b0dfd12b76e94d0d0f757776cbc1682e04ecfc7fd400900`;
- `v14/job10g/readthrough.json` `fa389622ac8ebaaf07b325a194afeaceff6d519ca498a4b5d4b6639071f7e314`;
- `v14/job10e/`: `lib.js` `81020884a809f99ef395fd5eb6c6d89499c0565282e7d6833ec2e6d7e545da45`, `games.js`
  `eb04d803fcfa86fd58c8178ab5d91285f54f7c6960cd818e178fbee751f55348`, `tables.js`
  `95007c0f05b9c1a7511c260b966cbbd1faa635dc7696469e3509e6817c2bc69a`, `atbats.js`
  `1b79bfda6c5f9faddc0699a4e5b33d1b516fb3b2ffae62245a59ec00ece1ead0`, `readthrough.js`
  `e68d94ab05c3a8968f09ad45ae06c63022d2a71b5bcea253aaf8528011153c87`, `selfcheck.js`
  `e6e3b6746a4ab991df4330873d2819c821f9a8b93204ce3f7f0117cd16c05484`, `cases10e.js`
  `705aa19b0b2624abfb7f8472a3da0f02ddc4f2186d0bd528f19a30acbe9c714f`;
- `v14/job9/cases.js` `6dcf1bcaf9948ad1b27a7286133226869ff1d9e7bc912e114ec9d0b923bf1f22`;
- outside git: `fits/v14/job10e/shells.json` `fcd0925f50f85796bc53f40242349f4e46bec9bd9a577f21bf72e0c18989d90f`;
  `fits/v14/job8/value.json` `9f90b20efe7e41842c687d7041e0e4706204f96d6552ec3ca19f79bdacfc9993`; `fits/v14/job8/main.json`
  `1933079f976c09248c86c7bff99730ae4f4884cd7a4b167d52039a26aebe2c2e`.
If any of these differs, PARK.

`OLD` below means `$J/before/engine_v14_bundle.json`. It is never written again.

### 1. Pass rules, committed on their own

Write `v14/job10f/PASS_RULES.md` exactly as in "Pass rules". Commit only that file and push. Every commit in this job
carries the attribution lines as a second `-m`, as below; if your session gives you different attribution lines, use
yours.

```
git add v14/job10f/PASS_RULES.md
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10f: pass rules, written before any pooled number is read" \
  -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01T2gZh9yUkAsmCixxGwMJne"
git pull --rebase origin feat/v14-partner && git push origin feat/v14-partner
```

### 2. Job 10e's scripts: fix the re-run problems, prove the old label is unchanged (before any other step)

**Before you edit any file in this step**, run `git pull --rebase origin feat/v14-partner` (git refuses to pull with
rebase over edited tracked files; untracked files in `v14/job10f/` are fine). If it brings in a commit that changes a
file step 0 hashes, PARK.

The three problems (`v14/loop/OPEN_MINORS.md`, job C item 2), each fixed in the smallest way:

a. **The read-through path.** `v14/job10e/readthrough.js:148` always writes `v14/READTHROUGH_job10e.md`, so any new label
   would overwrite job 10e's committed page. Change it to write to the path given by `--readthrough <path>`, and when
   none is given to `v14/job10e/<label>/READTHROUGH.md`. Fix the usage comment (line 4) and the console line (151) to
   name the path written. `v14/READTHROUGH_job10e.md` stays as it is in git: it is the old label's page and no script
   writes it any more. (`lib.args`, `v14/job10e/lib.js:13-24`, already takes any `--key value`.)
b. **Hashes in headers.** Add to `v14/job10e/lib.js` one helper, `runHeader(a)`, that returns for a run (computed once,
   with no time, no output path and nothing random in it, so two runs on the same inputs write the same header): the
   engine path and file sha256; the bundle path, file sha256 and own `hash`; the engine's `CODE_VERSION`; the sha256 of
   the test file `lib.js` reads (`lib.js:63`); the sha256 of the generator slice (item c); and the commit
   (`git rev-parse HEAD`) with `test_file_modified: true | false` (`git status --porcelain -- app/engine_v14_test.js`).
   Put those values into:
   - the first line of every part file (the `head` object, `v14/job10e/games.js:104`; workers get the values through
     `workerData`, computed once in `main`);
   - the header of `tables.md` (`tables.js:211-213`) and `summary.json` (`tables.js:345`), read from the part files' first
     lines, with an error that stops `tables.js` if the part files of one run do not all carry the same values (the
     "mixed files" case);
   - the header of `atbats.md` (`atbats.js:93-94`);
   - the header of the read-through page (`readthrough.js:102-103`);
   - the first line of `selfcheck.txt` when check 1 starts it new (`selfcheck.js:16`), and the first line of
     `serial_vs_parallel.txt` (`selfcheck.js:122-123`).
   `readthrough.json` stays a plain array with no header (`v14/job10d/readthrough.js` reads one).
c. **The situation generator.** `lib.js:63-67` takes the generator from the text of the current
   `app/engine_v14_test.js`, between two marker lines (today lines 60 and 160 of that file). Keep that, and pin it by its
   hash and commit (item b). The report then says, with the command pasted, that the slice's sha256 today equals the
   slice's sha256 in the test file job 10e ran on (`git show da14e1e1:app/engine_v14_test.js`, same two markers):
   expected `ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa` for both (also at `8d0f40f9` and
   `f5f9bfcc`). If they differ, PARK.

Change nothing else in those scripts: no seed, no count, no table, no wording of a measure.

**Proof that the old label is unchanged.** The old label `pre10d_prerefit` was made with job 10e's engine and bundle
(`367c4b72`: engine file `f36b650d…0712e`, bundle file `92fb9263…f417d`, own hash `bf8e56d9…`), which are no longer in
`app/`. Re-run it from those files, with the part files and the read-through page in a new folder so the old ones stay:

```
R="$J/rerun_old"; mkdir -p "$R"
git show 367c4b72:app/engine_v14.js > "$R/engine_v14.js"
git show 367c4b72:app/engine_v14_bundle.json > "$R/engine_v14_bundle.json"
sha256sum "$R/engine_v14.js" "$R/engine_v14_bundle.json"      # f36b650d…0712e and 92fb9263…f417d, else PARK
A="--engine $R/engine_v14.js --bundle $R/engine_v14_bundle.json --label pre10d_prerefit"
node v14/job10e/games.js $A --out "$R/parts"
node v14/job10e/tables.js $A --parts "$R/parts"
node v14/job10e/atbats.js $A
node v14/job10e/readthrough.js $A --readthrough "$R/READTHROUGH.md"
for f in "$R"/parts/*.jsonl; do b=$(basename $f); \
  cmp <(tail -n +2 "$f") <(tail -n +2 "$PITCHIQ_DATA/fits/v14/job10e/pre10d_prerefit/parts/$b") || echo "DIFFERENT $b"; done; echo parts compared
ls "$R"/parts/*.jsonl | wc -l                                  # 108
git diff -- v14/job10e/pre10d_prerefit | tee v14/job10f/old_label_rerun.diff
diff v14/READTHROUGH_job10e.md "$R/READTHROUGH.md" | tee -a v14/job10f/old_label_rerun.diff
git checkout -- v14/job10e/pre10d_prerefit
git status --short v14/job10e/pre10d_prerefit                 # must print nothing
```

What must be true: no `DIFFERENT` line (every pitch row of all 108 part files is the same; only the first line, which
now carries the header, differs); the `git diff` and the `diff` show only header lines: the lines that name the engine
and bundle path (now the folder above instead of `app/…`) and the new header values (in `summary.json`: the `engine` and
`bundle` paths and the new header fields), and nothing else: `readthrough.json` and every table row unchanged. Paste
both in the report. The `git checkout` puts the committed old-label files back, so the old numbers stay byte for byte as
they were. If a number or a row differs, your fix changed something: undo and fix it, or PARK.

Commit the script fixes on their own (named paths: the files you changed under `v14/job10e/` and
`v14/job10f/old_label_rerun.diff`), not pushed yet:

```
git add v14/job10e/lib.js v14/job10e/games.js v14/job10e/tables.js v14/job10e/atbats.js v14/job10e/readthrough.js \
  v14/job10e/selfcheck.js v14/job10f/old_label_rerun.diff      # only the ones you changed
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10e scripts: re-run fixes (read-through path by label, hashes in every header, generator pinned by hash and commit); old label reproduces" \
  -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01T2gZh9yUkAsmCixxGwMJne"
```

### 3. Job 10e's scripts on today's engine and today's bundle: label `rev18_job10g` (the "before" side)

Still with the old bundle in `app/` (it is `OLD`). The real game shells are not made again:
`$PITCHIQ_DATA/fits/v14/job10e/shells.json` is used as it is (step 0 printed its sha256). `shells.py` is not run, so this
step reads no HS data.

```
A="--engine app/engine_v14.js --bundle app/engine_v14_bundle.json --label rev18_job10g"
node v14/job10e/selfcheck.js $A --checks 1,2,3,4
node v14/job10e/games.js $A                         # parallel: cores minus 2 (22 of 24), memory guard, fixed seeds
node v14/job10e/selfcheck.js $A --checks 5          # serial equals parallel
node v14/job10e/tables.js $A
node v14/job10e/atbats.js $A
node v14/job10e/selfcheck.js $A --checks 6          # reported, not required
node v14/job10e/readthrough.js $A                   # -> v14/job10e/rev18_job10g/READTHROUGH.md
node v14/job10e/selfcheck.js $A --checks 7
```

- Checks 1, 2, 3, 4, 5 and 7 must print `ok` (pass rule 7). If check 1 or 3 fails, do not patch the check: PARK
  (`docs/PROMPT_v14_desktop_job10e_2026-12-07.md`, last paragraph of "Tests to add").
- Check 6 compares the at-bat check with job 9c's numbers, which belong to an older engine and bundle. Here it is
  **reported, not required**: paste its line, `ok` or `FAIL`, and go on.
- The heavy part (`games.js`) already runs one worker per task on cores minus 2 with a memory guard and fixed seeds
  (`v14/job10e/games.js:16`, `:144-164`); check 5 proves the parallel run equals a serial one.
- These outputs are committed at the end (step 9), not now.

### 4. The pooling code (committed before any bundle is built; not pushed yet)

`v14/bundle/tagpool.py`:
- `pool_terms(terms)` -> `(pooled, info)`. `terms` is the list from `setups_measured.json`. `pooled` maps a term's index
  in that list to `dict(logodds={outcome: value for the five}, inplay_per100=value or None)` for every setup 6 tag pair
  with pitches. `info` holds, per number q: how many terms are in U_q, N, `seen`, `noise`, `seen - noise` before the max,
  T_q, whether the max was needed; and per term: n, the six x, s, B and pooled values, and which numbers were left out of
  U_q and why. It asserts `aimed_factor == 1` and `value_source == "pro"` for every tag pair with pitches. It is a pure
  function: no file is read or written inside it, nothing random.

`v14/job10f/pool.py`: `python -m v14.job10f.pool` runs `pool_terms` on the real file, writes the whole of `info` to
`$J/pool.json` and a short `v14/job10f/pool_summary.json` (the six rows of the spread table, and for each q the
smallest, middle and largest B and how many terms were pulled all the way to 0). **Do not run it on the real file
before step 1's commit is pushed.**

`v14/bundle/setups.py`, the smallest change:
- `main()` calls `pool_terms(d["terms"])` once and, for a setup 6 tag pair with pitches, uses the pooled shifts and pooled
  in-play change in place of `b` and `Lr` as "Into the bundle" says. Keep the raw `b` and raw `Lr` for `unpulled` and
  the stored-value check (`:159`, `:163`, `:192`).
- One switch on the command line, `--no-pool`: use the raw numbers (today's behaviour, for the proof in step 5). Nothing
  else changes in what the script writes or where (`OUT_BUNDLE`, `APP_COPY`, `REPORT_JSON`, lines 30-32); the build
  report `setups_job9_build.json` gains `pooled: true | false`.
- Update the docstring (lines 1-16): one paragraph on the pooling (job 10f; Drew, D1-D5 option a) and the switch.
  `BASE_HASH`, `START_SETUPS`, `SETUP_START_RUNS` and every other line stay.

`v14/job10f/test_pool.py`: the tests under "Tests to add". Tests 53-56 need no bundle and no real term value; write and
run them now, on made-up numbers.

**Before you edit any file in this step**, run `git pull --rebase origin feat/v14-partner` again (the step 2 commit is
local; the rebase keeps it on top). If it brings in a commit that changes a file step 0 hashes, PARK. Then commit
(named paths), not pushed yet:

```
git add v14/bundle/tagpool.py v14/bundle/setups.py v14/job10f/__init__.py v14/job10f/pool.py v14/job10f/test_pool.py
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10f: pooling code for the setup 6 tag pairs (measured spread, pull toward the kind pair; D1-D5 option a); setups.py --no-pool" \
  -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01T2gZh9yUkAsmCixxGwMJne"
```

`setups.py` refuses to build from uncommitted code in `v14/bundle` (`code_commit`, `v14/bundle/build.py:884-892`), and
the bundle records the commit it was built from.

### 5. Build twice, put the app's bundle back each time, and diff

```
python -m v14.bundle.setups --no-pool 2>&1 | tee "$J/setups_nopool.log"
cp "$PITCHIQ_DATA/fits/v14/bundle/bundle_v14_job9.json" "$J/bundle_nopool.json"
cp "$J/before/engine_v14_bundle.json" app/engine_v14_bundle.json       # at once: put the app's bundle back
python -m v14.bundle.setups 2>&1 | tee "$J/setups_pooled.log"
cp "$PITCHIQ_DATA/fits/v14/bundle/bundle_v14_job9.json" "$J/bundle_pooled.json"
cp "$J/before/engine_v14_bundle.json" app/engine_v14_bundle.json       # at once: put the app's bundle back
git status --short app/                                                # must print nothing
python -m v14.job10f.pool
python -m v14.bundle.test_bundle "$J/bundle_pooled.json" | tee v14/job10f/test_bundle.txt     # 0 failures
python -m v14.job10f.test_pool | tee v14/job10f/test_pool.txt                                 # tests 53-60 ok
sha256sum "$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json"                                     # = step 0's 6e165c13…
```

`test_pool.py` test 58 writes the field-by-field diff of OLD against `$J/bundle_pooled.json` to
`v14/job10f/bundle_diff.txt`; paste it in the report. It lists: each top-level field, `same` or `differs`; inside
`setups`, how many rows are the same and how many differ, by setup number and kind; and for the rows that differ, which
fields differ (counts).

What changes and what does not:
- `code_commit` changes (it names the step 4 commit; `setups.py:204`) and so `hash` changes. These two are the only
  top-level fields besides `setups` that differ.
- In `setups`, only setup 6 `bonus` rows with pitches can differ, and only in `ratio`, `inplay_runs`, `value_pulled`,
  `value_pulled_lo`, `value_pulled_hi`.
- `base`, `k`, `strike_rate`, `pieces`, `grades`, `chase`, `chase_model`, `inplay_adj`, `wp`, `runs`, `win`, `groups`,
  `spots`, `settings`, `profiles`, `doors`, `kinds`, `outcomes`, `count_groups`, `fit_seasons`, `version`: the same,
  compared as canonical JSON text (`canonical`, `v14/bundle/build.py:862-863`).
- `bundle_v14.json` is not rewritten (its sha256 after equals step 0's); `BASE_HASH` (`setups.py:29`) is unchanged.
- `bundle_nopool.json` equals OLD in every field except `code_commit` and `hash` (test 59). This proves the code change
  does nothing but the pooling.

If anything else differs, stop: fix your code (a plain bug in your new code), or PARK.

### 6. Put the new bundle in the app, then fixtures, bench page, test 52, tests, in one go

**From the first command here until the commit of step 9 the repo is in a half-way state.** The new bundle loads (its
hash is right), but test 8 fails until the fixtures are rebuilt (`app/engine_v14_test.js:496` compares their bundle
hash), test 13 fails until the bench page is rebuilt (`:758`), and test 52 fails until it is changed. Do not commit the
app files, push or park in between without putting the old state back. Copy the checked file; do not let a build write
into `app/` directly here.

```
cp "$J/bundle_pooled.json" app/engine_v14_bundle.json
cmp app/engine_v14_bundle.json "$PITCHIQ_DATA/fits/v14/bundle/bundle_v14_job9.json" && echo same file
python -m v14.bundle.fixtures_job3            # reads HS 2022 and 2023 only, through job 1's loader; paste its lines
node app/engine_v14_bench_build.js
git diff --stat -- app/fixtures/engine_v14_chances.json
```

- The fixtures do not depend on the setups (`v14/bundle/fixtures_job3.py` reads `base`, `k`, `strike_rate`, `pieces`,
  `grades`, `groups`): `git diff` of the fixtures file must show only its `bundle_hash` value changed. If a chance
  changed, PARK.

Then change test 52 (see "Existing tests that change") and add one header line after line 11 of
`app/engine_v14_test.js`: "// Job 10f: setup 6 tag pairs pooled (bundle only); test 52 builds its zero-piece-6 bundle
from the job 10g bundle." Do not edit the text from the line "// ---- … the test's own random numbers" (line 60) to the
line `const cnt = (s) =>` (line 160): job 10e's scripts take their situation generator from that text. Then:

```
node app/engine_v14_test.js > v14/job10f/test_after.txt; tail -n 12 v14/job10f/test_after.txt
python tests_guard_2026.py
sha256sum app/engine_v14.js app/engine.js     # the same two hashes as step 0
```

- `test_after.txt` must end `ALL TESTS PASSED`. Show the lines of tests 19 and 20 (with their 19.x and 20.x REPORT lines)
  from `test_before.txt` and `test_after.txt` side by side.
- If any other old test fails: find the cause first. If the test pins something that is only true of the unpooled
  tag-pair rows (for example a fixed seed range that picks a case through those rows; job 10c part 2 met this in test
  41), change only that and list the change with its reason. If test 19 or 20 fails, or you are not sure the pooled
  rows are the cause: put the old state back and PARK. Never loosen a check to make it pass.
- Printed counts in old tests (for example test 28's, 34's, 38's and 41's counts, test 20.4's walk-option count) may move
  because chances moved. Show each such line before and after in the report; they are reported, not judged.

**Putting the old state back** (before any park from step 5 on):
```
git diff > "$J/parked_working_tree.patch"
git checkout -- app/engine_v14_bundle.json app/fixtures/engine_v14_chances.json app/engine_v14_bench.html app/engine_v14_test.js
cp -r "$J/before/bundle/." "$PITCHIQ_DATA/fits/v14/bundle/"
node app/engine_v14_test.js | tail -n 1       # must print ALL TESTS PASSED
```
Say in the park message that you did it, where the patch is, and that the local commits of steps 2 and 4 are not pushed
(the loop manager decides what to do with them; do not reset or force anything).

### 7. Every read-through call that changes, and the 3-0 / 3-1 run

```
node v14/job10f/compare.js --start <START> --engine app/engine_v14.js --old-bundle "$J/before/engine_v14_bundle.json" \
  --bundle app/engine_v14_bundle.json | tee v14/job10f/compare.txt
node v14/job10f/threeball.js --engine app/engine_v14.js --old-bundle "$J/before/engine_v14_bundle.json" \
  --bundle app/engine_v14_bundle.json | tee v14/job10f/threeball.txt
```

Both load the engine from its file text twice, once per bundle, the way `v14/job10e/lib.js:47-60` does
(`lib.loadEngine(path, bundlePath, 'on')`), and first assert the engine file's sha256 is step 0's. Each `require`s
`v14/job10e/lib.js` (and compare.js also `v14/job10e/cases10e.js`) and nothing else from the repo. Both run in one
process. Model them on `v14/job10g/compare.js` and `v14/job10g/threeball.js` (same states, same helpers), with the old
and new engine being the same file.

**compare.js** writes `v14/job10f/readthrough.json` and `v14/READTHROUGH_job10f.md`, and nothing else.

**The 42 states are job 10e's, made exactly as `v14/job10g/compare.js:37-46` makes them:** `cases10e.build(en)` with
`en` = job 10e's engine `367c4b7299d1ed2a89ae125b0bedc1c0837265e1` (`git show 367c4b72:app/engine_v14.js`, written to a
temp folder outside the repo) on its own bundle (`git show 367c4b72:app/engine_v14_bundle.json`, hash `bf8e56d9…`;
assert it). Each row's state is then called twice with seed 20261205 (`cases10e`'s `SEED`) and the row's own coach
choices: once with OLD, once with the new bundle.

Four checks, printed `ok` / `FAIL` (a `FAIL` means stop; pass rule 8):
- **(a) the old side is today's page:** the at-bat logs equal `v14/job10g/readthrough.json`'s `rows[i].at_bat` (42 of 42),
  and with OLD all 42 rows give back that file's `rows[i].new`: `pitch`, `intent`, `spot`, `spot_source`, `label`,
  `among`, `reason_line` and `close_list` (the close-list line built as `v14/job10g/compare.js:58-67` builds it).
- **(b) the generator is unchanged:** the sha256 of the test file's generator slice is the same in today's
  `app/engine_v14_test.js` and in `git show <START>:app/engine_v14_test.js` (as `v14/job10g/compare.js:116-124`).
- **(c) no tags, no change:** in every row whose pitcher has no shape tag on any arsenal pitch (38 of the 42; only rows
  34, 36, 41 and 42 have tags), the whole new result equals the old one as JSON once `bundle_hash` is taken out. A tag
  pair cannot apply without tags (contract line 179; `app/engine_v14.js:825-826`), so anything else is a bug.
- **(d) the hard rules at 3-0 and 3-1:** on the rows at 3-0 or 3-1 (rows 4, 5, 6, 7, 19, 20, 31, 32), test 1's rule,
  coach choices included (as `v14/job10g/compare.js:80-93` writes it), holds on both sides.

For every row compare, old against new: **pitch, intent, spot (and its source), label (`why.setup.line`), group
(`draw.among`), reason line, and the close list** (each close call's pitch and intent, its marks finishes / missed /
starts, and its draw chance inside the group, computed from `weight` and `lib.poolOf`). A row is **changed** if any of
these differs at all, draw chances included (compare the numbers, not rounded text). No cut-off.

`v14/READTHROUGH_job10f.md`, for Drew:
- First line: "Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong." Then:
  the engine file hash and code version, the two bundle hashes, the seed, and one sentence: "The at-bat logs are job
  10e's (made by job 10e's engine on the bundle before the refit, as in jobs 10d, 10c part 2 and 10g); in a real game the
  new bundle's at-bats could unfold differently. The logs made again by today's engine are in the last section."
- One table of all 42 rows: the count; whether the arsenal has tags; `same`, or what changed (call / spot / label /
  group / reason line / close list members or marks / draw chances only).
- Then **every changed row in full, old and new side by side**: the row's title and words; this at-bat's log; the call
  with spot; the label; the group; the whole close list with marks and chances; the reason line; and which setup 6
  tag-pair terms applied to the old and the new call (`explain(...).setup.terms`, ids starting `s6_` with a dot in
  them) with their old and new `ratio` and `inplay_runs`.
- The rows at 3-0 and 3-1 with their call old and new, and check (d)'s result.
- If no row changed, say "None", and still list the rows whose arsenal has tags.
- Any remark you add is one plain sentence marked "proposed".

**threeball.js** writes `v14/job10f/threeball.json` and `v14/job10f/threeball.md`, and nothing else. As
`v14/job10g/threeball.js:32-44`: the test file's generator (`lib.GEN`), `r = rngFrom(20261207)`, one stream; situations
that are over are skipped; a situation is kept only if its own count is 3-0 or 3-1, until 2,000 at each. Each is called
with its own generated seed and no coach choices, once with OLD and once with the new bundle. Two checks, printed `ok` /
`FAIL` (pass rule 9):
- **(a)** the hard rules on all 8,000 calls: intent strike, spot null;
- **(b)** in every kept situation whose arsenal has no shape tag, the new result equals the old one as JSON once
  `bundle_hash` is taken out.
Reported, not judged: per count, how many situations have a tagged arsenal, how many calls changed pitch, intent or spot
(by old call -> new call, app kind and intent), and how many kept the call but changed the close list or group.

### 8. Job 10e's scripts on the new bundle: label `rev18_job10f`; the side-by-side; job 10e's report

```
A="--engine app/engine_v14.js --bundle app/engine_v14_bundle.json --label rev18_job10f"
node v14/job10e/selfcheck.js $A --checks 1,2,3,4
node v14/job10e/games.js $A
node v14/job10e/selfcheck.js $A --checks 5
node v14/job10e/tables.js $A
node v14/job10e/atbats.js $A
node v14/job10e/selfcheck.js $A --checks 6          # reported, not required
node v14/job10e/readthrough.js $A                   # -> v14/job10e/rev18_job10f/READTHROUGH.md
node v14/job10e/selfcheck.js $A --checks 7
node v14/job10f/side_by_side.js | tee v14/job10f/side_by_side.txt
```

The same rules as step 3 (checks 1, 2, 3, 4, 5, 7 `ok`; check 6 reported; PARK if check 1 or 3 fails).

`v14/job10f/side_by_side.js` reads `v14/job10e/rev18_job10g/summary.json` and `v14/job10e/rev18_job10f/summary.json` and
writes `v14/job10f/job10e_side_by_side.md`: every number in the two files, old next to new, in the files' own order (no
number left out, no difference column, nothing judged), after both files' header values. It also:
- checks, `ok` / `FAIL` (pass rule 10): for the five pitchers with no shape tags (pitchers 1-5: World P tasks 0-9, World R
  tasks 18-67; `v14/job10e/games.js:24-28`, `v14/job10e/lib.js:128-140`), every pitch row of the new label's part files
  equals the old label's (all lines after the first). A `FAIL` there is a bug: stop;
- appends to `v14/READTHROUGH_job10f.md` a last section "Job 10e's read-through made again by today's engine (labels
  `rev18_job10g` -> `rev18_job10f`)" (replacing that section if it is already there): every row of the two
  `readthrough.json` files whose at-bat log, call, spot, label, group, filter-off call or walk option differs, old and
  new side by side, with a pointer to the two `READTHROUGH.md` pages; "None" if no row differs. Run it after
  compare.js, and again whenever compare.js is run again.

**Add to `v14/REPORT_job10e.md`** one new section at the very end, "## 11. The same measures on today's engine, before
and after tag pooling (job 10f; labels `rev18_job10g`, `rev18_job10f`)". Sections 1-10 are not edited:
`git diff v14/REPORT_job10e.md` must show added lines only. The new section holds:
- what was run, in a few lines: for each label the engine file hash and code version, the bundle hash, the generator
  slice hash, the commit; that the engine is job 10d's plus piece 6 (contract revision 18) and the bundle job 10c part
  2's refit plus `p6_whiff`, before (`rev18_job10g`) and after (`rev18_job10f`) the pooling;
- the rows of the section 1 answer table and the rows of table F, each with six cells: job 10e's on and off (copied from
  the report as they stand), `rev18_job10g` on and off, `rev18_job10f` on and off (each "World P / World R");
- the at-bat check's table for the three labels;
- the self-check lines of the two new labels, check 6 marked "reported, not required";
- where the full side-by-side is (`v14/job10f/job10e_side_by_side.md`), where the new labels' tables and read-through
  pages are, and that job 10e's numbers in sections 1-10 are for the engine before job 10d and the bundle before the
  refit;
- no size words ("hardly", "much", "small"); numbers only.

### 9. Papers, report, commit, push

- `docs/SPEC_v14_output_contract.md`: after the paragraph "Setup and profile numbers (revision 14)" (lines 407-413) add
  one short paragraph, "**Setup 6 tag pairs (job 10f; Drew, Dec 7: D1-D5 option a).**", that states the rule as built:
  the six numbers per tag pair and their errors; the target zero (the kind pair as it is); one spread per number over all
  tag pairs, `T = max(0, seen − noise)` with pitch-count weights; the pull `B = T / (T + s²)`; shifts at the ±5 wall and
  missing in-play estimates left out and set to 0; the 103 tag pairs with no setup 6 kind pair pooled the same way; the
  pooled numbers then go through the count pull above. Add one change-log line at the top (above line 490): "**Dec 8 (no
  revision change, Drew, Dec 7: D1-D5):** setup 6 tag pairs pooled toward their kind pair by the measured spread (job
  10f); only those rows' `ratio`, `inplay_runs` and `value_pulled*` change. No input, formula the engine runs, or output
  changes." Do **not** raise the revision number (loop decision 1); the status line (line 3) stays.
- `v14/bundle/SOURCES.md`: a section "Job 10f: setup 6 tag pairs pooled" after the job 10g one (lines 50-57): what was
  built (`python -m v14.bundle.setups` on the job 10g first-stage bundle 60252d8f…, which was not rebuilt), from what
  (`setups_measured.json` through `v14/bundle/tagpool.py`), the new hash and its code commit, "every other field
  unchanged (v14/job10f/bundle_diff.txt)", and that the final bundle file is still named `bundle_v14_job9.json`.
- Write `v14/REPORT_job10f.md` (below). **If your tool refuses to write the report file, return the full report text in
  your reply** (the loop manager writes it from your text), and say so.

```
sha256sum app/engine_v14.js app/engine_v14_bundle.json app/engine_v14_test.js app/engine_v14_bench.html \
  app/fixtures/engine_v14_chances.json docs/SPEC_v14_output_contract.md app/engine.js v14/bundle/build.py \
  v14/bundle/setups.py v14/bundle/test_bundle.py v14/job8/setups_measured.json v14/job10g/readthrough.json \
  v14/job10e/lib.js v14/job10e/games.js v14/job10e/tables.js v14/job10e/atbats.js v14/job10e/readthrough.js \
  v14/job10e/selfcheck.js v14/job10e/cases10e.js v14/job9/cases.js | tee v14/job10f/hashes_after.txt
sha256sum "$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json"      # = step 0's
diff v14/job10f/hashes_before.txt v14/job10f/hashes_after.txt   # engine_v14.js, engine.js, build.py, test_bundle.py, setups_measured.json, job 10g's readthrough.json, cases10e.js, cases.js: same
git add v14/job10f v14/REPORT_job10f.md v14/READTHROUGH_job10f.md v14/REPORT_job10e.md v14/job10e/rev18_job10g \
  v14/job10e/rev18_job10f v14/bundle/SOURCES.md docs/SPEC_v14_output_contract.md app/engine_v14_bundle.json \
  app/fixtures/engine_v14_chances.json app/engine_v14_bench.html app/engine_v14_test.js
git status --short      # nothing else staged and no edited tracked file left; leave v14/loop/ and docs/PROMPT_* files alone
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "V1.4 job 10f: setup 6 tag pairs pooled toward their kind pair by the measured spread (D1-D5 option a); bundle <new hash, first 8>; every changed read-through call listed; job 10e measures on today's engine before and after" \
  -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01T2gZh9yUkAsmCixxGwMJne"
git fetch origin && git log --oneline --stat HEAD..origin/feat/v14-partner
```

- **Check the incoming commits first, before any pull.** If `git log HEAD..origin/feat/v14-partner` shows incoming
  commits that touch any file this job changes or reads (`app/`, `docs/SPEC_v14_output_contract.md`, `v14/bundle/`,
  `v14/job8/`, `v14/job9/cases.js`, `v14/job10e/`, `v14/job10g/`, `hitter_data/`, `v14/job1/`): do not pull; PARK.
- Otherwise pull and push (the commit above leaves no edited tracked file, so the rebase can run):

```
git pull --rebase origin feat/v14-partner
git push origin feat/v14-partner
```

- If incoming commits touch only other files (for example `v14/loop/` or `docs/PROMPT_*`), the rebase rewrites the id of
  your step 4 commit, and the bundle's `code_commit` would name a commit that is not on the branch. Then, before pushing,
  **rebuild from the rebased commit**: step 5 (both builds; put the app's bundle back after each with
  `git checkout -- app/engine_v14_bundle.json`, since the committed copy is now the new bundle; `git status --short app/`
  must print nothing; `pool.py`, `test_bundle`, `test_pool` against OLD), then step 6's copy, fixtures and bench page and
  the engine test run, step 7's two scripts, and step 8 in full for `rev18_job10f` (its headers record the bundle hash)
  with `side_by_side.js`. Results must be the same except `code_commit`, the bundle hash and the hashes that carry it
  (fixtures, bench page, headers). Update the hashes in `SOURCES.md`, the report and section 11 of job 10e's report.
  Commit them by name ("V1.4 job 10f: bundle rebuilt after the rebase (code_commit on the branch); fixtures, bench,
  tests, read-through, 3-0/3-1 run and job 10e label re-run"; second `-m` with the attribution lines; leave no edited
  tracked file), then fetch, check the incoming commits as above, pull with rebase and push again, the same way. Say in
  the report that it happened and which commit message names a superseded bundle hash.
- Never force. Paste `git log --oneline -8` and the push output in your reply.

## Existing tests that change (only these; list each in the report with its reason)

1. **Test 52** (`app/engine_v14_test.js:2255-2297`). Its zero-piece-6 bundle `Z` (line 2271) is built from START's
   bundle instead of the app's: `const zText = show10f('app/engine_v14_bundle.json')` where `show10f` is the same
   `spawnSync('git', ['show', …])` call as `show` (lines 2259-2263) with this job's START (write START's full commit id in
   the test); assert `sha(zText)` is `af62688dbb68c1f0a8ed7e9b6161ae838066b37512ac48bb2f9acc5bdb9f42c5`; then
   `const o = JSON.parse(zText); delete o.hash; o.pieces.p6_whiff = 0; o.hash = crypto.createHash('sha256').update(sortedJSON(o)).digest('hex');`
   and `Z = E.load_bundle(JSON.stringify(o))` (the same steps as `fixtureBundle`, lines 1177-1183, on that text). Nothing
   else in the test changes: same old engine and old bundle at `8d0f40f9`, same situations, same comparison. Add one
   comment line under the existing comment (line 2256): "Job 10f: Z is built from the job 10g bundle (START of job 10f):
   job 10f changes the app bundle's setup 6 tag-pair rows on purpose; the engine code is pinned as before." Reason: the
   test pins the engine code; with the pooled app bundle it would fail on tagged situations for a reason that is not the
   engine's.
2. Any other old test: only if it fails because of the pooled rows, changed only where it pins the unpooled numbers,
   each listed with the failing line and the reason. Tests 19 and 20 are never edited.

`v14/bundle/test_bundle.py` needs no edit.

## Tests to add (`v14/job10f/test_pool.py`, numbered 53-60; each prints `ok` or `FAIL` with counts, then `N failures`)

53. **The formula, by hand.** Three made-up terms with made-up n, x and s: `seen`, `noise`, T and the three B and pooled
    values equal the hand-worked numbers written in the test (difference under 1e-12).
54. **Between the raw term and the kind pair.** For every pooled number: B is between 0 and 1, and the pooled value has
    the raw value's sign (or is 0) and is no larger in size. Run on the made-up terms and, from step 5 on, on every real
    tag pair. Reported, not judged: how many real tag-pair rows have any outcome whose `|ratio - 1|` is larger than in
    OLD (the rescale in `shifted` can move one outcome even when every shift shrank).
55. **A larger error moves further.** For each number q, with terms sorted by s, B never goes up as s goes up; and for
    two terms with the same x and different s the one with the larger s ends nearer 0.
56. **Zero spread pools fully, and nothing is random.** Made-up terms whose `seen` is below their `noise`: T = 0 and
    every pooled value is exactly 0. Calling `pool_terms` twice gives identical output.
57. **Left-out numbers [D5].** On the real file: every shift listed in a term's `at_bound` has pooled value 0 and is not
    in U_q; every term with a null in-play estimate has pooled in-play `None` and is not in U_inplay; every term with no
    pitches is absent from `pooled`; the 103 tag pairs with no setup 6 kind pair are in `pooled` when they have pitches
    [D3].
58. **The bundle differs only where it should** (step 5's list), OLD against `$J/bundle_pooled.json`: top-level fields;
    `setups` ids and order; every row that is not a setup 6 bonus row with pitches is identical; the rows that differ do
    so only in the five named fields; the 21 kind-pair rows are identical [D4]. Writes `v14/job10f/bundle_diff.txt`.
59. **No pooling = the old bundle.** `$J/bundle_nopool.json` equals OLD in every field except `code_commit` and `hash`.
60. **The rows are what the formula says [D1].** For every setup 6 tag pair with pitches, the bundle row's `ratio` and
    `inplay_runs` equal the values worked out in the test from `$J/pool.json`'s pooled numbers and the lines of
    `setups.py:149-169` (count pull included; difference under 1e-12).

Serial against parallel: the pooling and the build run in one process in a few seconds, so there is nothing to compare
there. The only parallel work is job 10e's `games.js`, covered by its self-checks 4 and 5 on each new label.

## Run time

Guard: seconds. Engine tests: a few minutes a run (tests 51 and 52 alone make about 250,000-300,000 engine calls; two
full runs plus runs while you work). The two `setups.py` builds, the pooling and `test_pool.py`: seconds each.
`fixtures_job3` and `test_bundle` (they load HS 2022-2023 and id lists): a few minutes each. `compare.js` and
`threeball.js`: a minute or two each. Job 10e's scripts: games about 3 minutes on 22 workers (a serial task takes about
25 seconds; 108 tasks), the serial part of check 5 about 5 minutes, under 20 minutes for one label in all; they run three
times (old label in step 2 without the self-checks, `rev18_job10g` in step 3, `rev18_job10f` in step 8). Whole job: about
an hour and a half of wall time, more if the end-of-job rebuild is needed; no single step near an hour. **If any one step
runs past one hour of compute, stop and PARK.**

## The report: `v14/REPORT_job10f.md`

Plain words. Short. Answer first. Nothing is called done, checked or verified unless its command ran in this session and
its output is pasted. No number is called good or bad. A reader who knows baseball but not statistics should be able to
follow section 1.

First lines: START; old and new bundle hash; "the engine file is unchanged (hash 1f8d8e41…)"; "this is job 10d's engine
plus piece 6 (contract revision 18) on job 10c part 2's refit bundle with `p6_whiff`; only the setup 6 tag-pair rows
changed".

1. **The answer**, at most ten lines: what was pooled (how many tag pairs, how many had pitches); the six measured
   spreads in one small table (`seen`, `noise`, T, each as a plain number); in one sentence, how far a typical tag pair
   moved (the middle B per number) and how many numbers were pulled all the way; how many of the 42 read-through rows
   changed, by row number; the 3-0 / 3-1 run's counts; where Drew reads them; one line on job 10e's measures with a
   pointer to section 11 of `v14/REPORT_job10e.md`.
2. **What changed in the calls:** the table from `v14/READTHROUGH_job10f.md`, the 3-0 / 3-1 rows and paired-run table
   from `threeball.md`, and the rows side_by_side.js listed for the logs made again.
3. **How it was done**, short, with file and line: the formula as built, where each input comes from, which terms were
   left out of the spread and why, and how D1-D5 were ruled (quote the ruling, RULINGS.md line 36, and say what option a
   is for each). Say plainly which data the terms come from (pro 2021-2023, job 8) and that this job read no pitch data
   for the pooling; that the only HS reads were the fixtures and the bundle test (2022 and 2023 only; paste their season
   lines); nothing after 2023.
4. **Proof:** the guard output; `test_pool.txt`; `bundle_diff.txt`; `test_bundle.txt`'s last line; the last lines of
   `test_before.txt` and `test_after.txt` with tests 19 and 20 side by side and test 52's line; `hashes_before.txt`
   against `hashes_after.txt`; the fixtures diff; `old_label_rerun.diff`; the generator slice hashes; both new labels'
   `selfcheck.txt`; the four `ok` lines of `compare.js`, the two of `threeball.js` and the one of `side_by_side.js`.
5. **Existing files changed**, each with its reason: `v14/bundle/setups.py`; the `v14/job10e` scripts; test 52 and the
   header line of the engine test file (and any other test, with the reason, or "none"); the contract paragraph and
   change-log line; `SOURCES.md`; `v14/REPORT_job10e.md` section 11; the bundle, fixtures and bench page.
6. **Anything not done exactly as written, and lines now out of date elsewhere** (not edited by this job): for example
   the job 10g scripts and test 52's old wording that name job 10g's bundle; job 10e's report, which still says its
   read-through page is the only one.
7. **Decided by the loop:** the planner's list above, then your own choices of that kind (what was open, what you chose,
   why it is the closest to the existing code and contract, file and line).
8. **For Drew to look at:** plain facts he may not expect, no verdicts. At least: the terms with the largest raw size that
   were pulled the furthest; any number whose spread came out 0; the tag pairs with shifts at the ±5 wall; test 54's
   count of rows where one outcome's ratio moved further from 1 than before; that only pitchers with shape tags on both
   the pitch before and the call can be touched; anything in the changed rows that bears on one of his ideas, next to the
   idea.

## Output

Return to the loop manager: the commit hashes; the new bundle hash; the last line of the engine test run; the lines of
`test_pool.txt`; the six spreads; the list of changed read-through rows with old and new call (compare.js, and the rows
side_by_side.js listed); the 3-0 / 3-1 counts; the answer-table rows of job 10e for the three labels; the "Decided by the
loop" list; and anything for Drew. If the report file could not be written, the full report text. If you parked, return
only the PARK message (question, options, what each changes in the calls, evidence with file and line, your
recommendation marked as your own), and say which files are modified and uncommitted, which commits are local and not
pushed, and that the old state is back in place.

## Changes from the draft (planner, Dec 8, checked at f5f9bfcc)

1. D1-D5 are ruled ("option a on all five", RULINGS.md line 36): the DRAFT banner and the "open" marks are gone; each
   [D] mark now says what option a is.
2. Step 0's expected hashes are today's (engine `1f8d8e41…`, bundle `6a1727a7…` / file `af62688d…`, first stage
   `60252d8f…` / file `6e165c13…`, test file `b85676ab…`, contract `bf48fcea…`); the draft's (`f36b650d…`, `bf8e56d9…`,
   `1c1d1a16…`, `3f404d4d…`) were from before jobs 10d, 10c part 2 and 10g. The hash list adds `build.py`,
   `test_bundle.py`, job 10g's `readthrough.json`, job 10e's scripts, `cases.js`, `shells.json`, `value.json`, `main.json`.
3. Every line number re-checked: `setups.py` moved by one (`BASE_HASH` 29, count pull 155, the term block 149-169,
   zero-pitch 137-140, stored check 159/163/192, `code_commit` 204); `build.py` spread estimator 125-140 with the floor
   at 138, `canonical` 862-863, `code_commit` 884-892; `report.py` landed shifts 90, in-play 92, z 64; engine
   `setup_applies` 809-830, `setup_effects` 840-862, `lowest` 920-927; contract 3.2 step 5 at 168, tag line 179,
   "setups 5 and 6" line 289, section 5 at 393-413, change log at 489; test file hash checks 496 and 758, generator 60-160.
4. `BASE_HASH` named correctly (`60252d8f…`, not `1c1d1a16…`); the draft's "not rebuilt" stays.
5. Contract: still no revision bump (loop decision 1, job 10c part 2's precedent); the paragraph goes after line 413.
6. The pooling function moved to `v14/bundle/tagpool.py`, because `code_commit` does not cover `v14/job10f/` (loop
   decision 2).
7. `setups.py` gets only `--no-pool`; `--out` and `--no-app` dropped; the app's bundle is put back from the backup after
   each build (loop decision 3).
8. Test 52 (job 10g) would fail on the pooled bundle: it now builds `Z` from START's bundle (loop decision 10). The
   draft said no test would need an edit.
9. Tests renumbered 1-8 -> 53-60 (loop decision 9); the draft's test 9 became pass rules 8-10 on the scripts' own checks.
10. The read-through baseline is job 10g's page with job 10e's states made by `367c4b72`; sets A and C dropped (loop
    decision 4); check (b) now checks the generator; added check (d) on the 3-0 / 3-1 rows.
11. Added the 3-0 / 3-1 paired run (`threeball.js`, pass rule 9).
12. Job 10e's scripts: the OPEN_MINORS item 2 fixes stay as their own early step (step 2), now with the test-file hash
    and commit in every header, selfcheck and serial-vs-parallel headers, and no output path in headers (so self-checks
    4 and 5 still compare equal files); the old label is reproduced from `367c4b72`'s engine and bundle in a folder
    outside the repo; the generator hash's expected value is given.
13. The new label `pooled_pre10d_prerefit` is replaced by two labels on today's engine, `rev18_job10g` (step 3) and
    `rev18_job10f` (step 8) (loop decision 6); `side_by_side.js` compares those two, and also lists every changed row of
    job 10e's read-through made again; section 11 of job 10e's report has three column pairs.
14. Added the "Hard limits" section, the round-2 park rule, the "Decided by the loop" list and report section, "return
    the full report text if the report file cannot be written", and job 10g's git steps: pull before editing tracked
    files, local commits until the end, check incoming commits before the pull, rebuild after a rebase (restore the app
    bundle with `git checkout`), attribution lines as a second `-m`.
15. "Do not run" list updated (job 10g's, 10c part 2's and 10d's scripts, `v14.bundle.sources`, `v14.bundle.build`);
    the draft's statement that the engine reads `value_pulled` of the pooled rows corrected (it reads only `ratio` and
    `inplay_runs` of setup 6 rows); the facts about the terms (399, 23, 103, 5, 12 at the wall, 8 with no in-play
    estimate, aimed factor 1, value source "pro") re-checked on the file's counts and field names only.
