# V1.4 job 10g: late on the fastball (piece 6) in the engine at job 1's measured size

**Written down by the loop manager.** The builder's tool refused to write report files, so the builder returned
this text in its reply and the loop manager saved it here unchanged except for this note. Reviewers check every
figure against its file.

- START: `8d0f40f966f94689712e5a4c78a263da58dda7bf`
- First-stage bundle: old `606eb104a107c26537685bd2e2786e0803fe15e84e72eb773450ed8f2916d778`, new `60252d8ffe3f52c1ca4488dddff65012d91f031b613b12d942fe12c0f3a952e3`
- Final bundle (the file the engine reads): old `eb1b64ac1701b500cf26f6cd5e7d1f1a85e2a0cdac4370243edd5fceebab90ec`, new `6a1727a74805944c8101aea0fee0b159eab0b73bb1c6d5c298ceee4dd86efd2f`
- Engine file sha256: old `c9d050e1bcd4bdd2673db292aa6338e2c3e5af95b9b1bd8cc51028a3565560a2`, new `1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3`
- This is job 10d's engine (contract revision 17) on job 10c part 2's refit bundle, plus piece 6 (contract revision 18).

## 1. The answer

- What went in: after a fastball the hitter swung through or fouled, the next pitch of that at-bat, if it is a curveball, slider or changeup, gets a slightly lower chance of a swing and miss.
- The number in the bundle: `p6_whiff` = -0.12547720426040193 on the log-odds of a whiff, which is -0.99 points (-0.9912802466534407) at the typical whiff rate (10.18%). Job 1's one-season numbers: 2022 -0.130 / -1.03 points, 2023 -0.125 / -0.98 points.
- Read-through (job 10e's 42 states): the piece applied in 1 row (row 39), and 1 row changed (row 39: Curveball chase down -> Curveball strike, spot down from the setup; the label changed). Drew reads it in `v14/READTHROUGH_job10g.md`.
- 3-0 / 3-1 paired run (2,000 at each count): the trigger held in 83 at 3-0 and 91 at 3-1. Calls changed: 0 at 3-0, 2 at 3-1 (CB strike -> FC strike, CH strike -> SI strike). Hard rules hold on all 8,000 calls. See `v14/job10g/threeball.md`.
- Test 51: in 16,905 random situations the trigger held in 695; in 21 of those the call (pitch or intent) differs between the real number and zero.

## 2. What changed in the calls

The table of all 42 rows is in `v14/READTHROUGH_job10g.md`. Every row is "same" except:

| # | Count | Piece applied (this at-bat's last pitch) | Old call | New call | What changed |
|---|---|---|---|---|---|
| 39 | 1-2 | yes (Fastball (FB), foul) | Curveball, chase down, spot chase down (pro data) | Curveball, strike, spot down (setup) | call, spot, label, draw chances |

Row 39 ("Setup 7: two strikes, fastball high in the zone, then above it"):
- Both sides are in the "finishes" group, with the same members and marks and the same reason line.
- Label old: "Finishes the setup: fastball up, now the off-speed pitch just below the zone." Label new: "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."
- Draw chances old -> new: Fastball chase up 17.2% -> 20.4%, Curveball strike 24.9% -> 24.3%, Curveball chase down 28.4% -> 26.4%, Changeup strike 15.4% -> 15.3%, Changeup chase down 14.1% -> 13.6%.
- Whiff chance at intent strike: Curveball 16.9% -> 15.4%, Changeup 16.1% -> 14.7%.
- The same seed's draw now lands on Curveball strike instead of Curveball chase down.

Rows at 3-0 and 3-1 (4, 5, 6, 7, 19, 20, 31, 32): the call is the same old and new in all of them, and the piece applied in none. compare.js check (d) holds on both sides.

Paired run (`v14/job10g/threeball.md`):

| Count | Situations | Trigger held | Call changed | Pitch changed | Intent changed | Spot changed | Same call, close list or group changed |
|---|---|---|---|---|---|---|---|
| 3-0 | 2000 | 83 | 0 | 0 | 0 | 0 | 35 |
| 3-1 | 2000 | 91 | 2 | 2 | 0 | 0 | 20 |

| Count | Old -> new | Calls |
|---|---|---|
| 3-1 | CB strike -> FC strike | 1 |
| 3-1 | CH strike -> SI strike | 1 |

## 3. How it was done

- **Where the number comes from** (`v14/bundle/build.py`, `task_b12`): after the existing joint fit of x2 and x4 (unchanged), `beta6 = J.fit_beta(Bcf, d[["x6"]].to_numpy(float), [J.WHIFF], y)`. This is job 1's own `fit_beta`, piece 6 alone, on job 1's cross-fitted pooled model B over HS 2022 + 2023 together (not the refit table).
  - Drew, E1: "job 1's fit of the piece alone on 2022 and 2023 together. The sign is as measured."
  - Rows with x6 = 1: 101,908 (2022: 50,819; 2023: 51,089).
  - The build's existing stop rule is applied to it against -0.130 and -0.125; it did not stop the build.
- **How the engine knows from the log** (`app/engine_v14.js`, `piece_inputs`, lines 434-437): "this at-bat" is the run of log entries at the end of the log with the current hitter's id (contract 3.2 step 5, the same rule as `setup_context`). `late` is true when its last entry is a fastball (FB, SI, FC) with result whiff or foul, from any of our pitchers.
- **How it adds to piece 4** (`pitch_chances`, lines 484-486): x6 = 1 when `late` holds and this pitch's HS kind is Curveball, Slider or Change-Up. The whiff shift is `0 + p4_whiff * x4 + p6_whiff * x6`, before the single rescale (job 1's `shifted`).
- **HS reads, 2022 and 2023 only; nothing after 2023:**
  - First-stage build: `SEASON ASSERTION: seasons loaded = [2022, 2023]; rows by season = {2022: 923681, 2023: 940043}`; `SEASON ASSERTION (B4 hs_pa): seasons = [2022, 2023]`; `SEASON ASSERTION (B4 hs_pitch): seasons = [2022, 2023]`. Single-A Statcast is `[2021, 2022, 2023, 2024, 2025]`. The MLB wild-pitch file is read, not rebuilt.
  - Fixtures: the same `seasons loaded = [2022, 2023]` line.
  - check_size.py: the same line, then `HS seasons read: [2022, 2023]; rows 1,863,724`.
  - Bundle test: `SEASON ASSERTION (bundle test hs_pa ids): seasons = [2022, 2023]`.

## 4. Proof

**Guard**, before and after (`v14/job10g/guard_before.txt`, `guard_after.txt`), last lines:
```
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
```

**Parallel against serial** (`v14/job10g/parallel_serial.txt`):
```
parallel 60252d8ffe3f52c1ca4488dddff65012d91f031b613b12d942fe12c0f3a952e3
serial   60252d8ffe3f52c1ca4488dddff65012d91f031b613b12d942fe12c0f3a952e3
ok
```

**`v14/job10g/bundle_diff_stage1.txt`** (old against new first stage): every field is `same` except `code_commit` and `hash`.
```
  pieces.p2_ball   same  old -0.3752315510018903  new -0.3752315510018903
  pieces.p4_whiff  same  old 0.2679126647121962  new 0.2679126647121962
  pieces.p6_whiff  differs  old '<missing>'  new -0.12547720426040193
  code_commit: old '8d1cb1749ef29e566e4be6f0314546f80102f202'  new '96a922ecd247b7fd2b7ac9cad77d3c0d51935d37'
ok
```

**`v14/job10g/bundle_diff.txt`** (old against new final bundle): every field is `same` except `code_commit` and `hash` (setups 436/436, profiles 198/198, doors 2/2). The same three `pieces` lines; code_commit 2409e467… -> fa3cc226…; last line `ok`. `cmp` of `app/engine_v14_bundle.json` and `bundle_v14_job9.json`: same file.

**`v14/job10g/check_size.txt`:**
```
rows with x6 == 1: all 101,908; 2022: 50,819; 2023: 51,089
fresh fit beta6 -0.12547720426040193
bundle p6_whiff -0.12547720426040193 (bundle hash 6a1727a74805944c8101aea0fee0b159eab0b73bb1c6d5c298ceee4dd86efd2f)
ok
points at the typical whiff rate (0.10182623607358171): -0.9912802466534407
job 1, one season each (results.json pieces -> split -> p6): split 1: beta -0.13005979619689878, points -1.0347395473282186; split 2: beta -0.12509557976045216, points -0.9800765838226172
```

**Bundle test** (`v14/job10g/test_bundle.txt`), last line: `0 failures`.

**Fixtures** (`v14/job10g/fixtures_counts.txt`): 5,400 cases; 297 with late_offspeed; expect changed in 297; expect changed without late_offspeed in 0; other fields changed in 0. The fixture build prints "piece 2 active in 5029, piece 4 in 1176, piece 6 in 297".

**Engine tests:** `test_before.txt` and `test_after.txt` both end `ALL TESTS PASSED`.
- Tests 19 and 20 print exactly the same lines before and after: 19.1-19.12 and `ok 19 … 3420 walk states (2 with the walk ahead …)`; 20.1, 20.2, 20.4 ("16902 situations compared … Walk option shown in 106 (33 in decided games) …") and `ok 20 …`.
- Tests 46-52:
```
ok   46 piece 6 applies on the next pitch after a fastball swing-and-miss or foul, same at-bat (24 cases (FB / SI / FC before; whiff / foul; p1 / p2; alone / after a ball and a called strike): x6 = 1 on SL, CB, CH and 0 on FB, SI, FC; hand formula within 1e-15; late_fastball true)
ok   47 piece 6 applies at no other time (10 cases: empty log; fastball called; fastball ball; fastball in play; slider whiff; curveball foul; changeup whiff; two pitches later; the next at-bat; another hitter)
     48 REPORT slider whiff then fastball foul, 0-2: real bundle: Slider chase_down, group missed, label "Back to the pitch he missed earlier."; p6_whiff = 0: Slider chase_down, group missed, label "Back to the pitch he missed earlier."
ok   48 piece 6 with the missed-pitch piece on the same pitch: the two whiff shifts add before the one rescale (slider x4 = 1 and x6 = 1 (hand formula within 1e-15); curveball x4 = 0, x6 = 1; fastball x6 = 0)
ok   49 piece 6's size is the bundle's number, and only the bundle's (shift on the whiff log-odds -0.125477204260402 = bundle -0.12547720426040193 (within 1e-12); doubled bundle gives -0.25095440852080375; removed or string refused)
ok   50 piece 6 adds no words, and the late-on-the-fastball tap still moves nothing (24 cases with the piece on: no words about it; tap on against off in 201 situations: only the tap's note differs)
     51 REPORT 16905 situations: the trigger held in 695; in 21 of those the call (pitch or intent) differs between the real bundle and p6_whiff = 0
ok   51 with p6_whiff = 0, piece 6 is gone (16905 situations, 59535 arsenal pitches: two-piece formula within 1e-15 at p6_whiff = 0; no trigger -> same result)
ok   52 with p6_whiff = 0, the engine is the engine before job 10g exactly (16902 test-1 situations and 16905 gen38 situations: same result as the engine at 8d0f40f9 on its bundle (bundle_hash, code_version, late_fastball taken out); explain of the call the same without x6)
ALL TESTS PASSED
```

**Printed counts in old tests that moved** (reported, not judged), before -> after:
- 5: shake-off came back as the call after in 209 -> 208.
- 11: strike calls 1402 -> 1404.
- 14: 852 -> 854 of 2,000 drawn.
- 28: finishers 2016 -> 1975, starters 831 -> 839; door spots 923 -> 935, setup spots 599 -> 586.
- 34: finishers 311 -> 306 (starters 963 both times).
- 38: finishers 318 -> 315, missed 5790 -> 5796, starters 990 -> 991, all 9807 -> 9803; spot sources null 8541 -> 8538, door 904 -> 910, pro data 4110 -> 4107 (coach 3042 and setup 308 both times).
- 40: close calls that start S1 650 -> 653, S3 1570 -> 1573, S7 241 -> 242; picked calls that start S3 740 -> 741; other close calls checked 9237 -> 9242.
- 41: labels 7843 -> 7847 (door 992 -> 994, finishes 332 -> 329, missed 5561 -> 5566, starts 958 both times).
- 44: "pro data" on 943 -> 941 chase calls.
- 45: "say starts" 88 -> 86.
- 13: timing only.

**Hashes** (`hashes_before.txt` against `hashes_after.txt`): `app/engine.js` (6ed771bb…), `v14/job1/run.py`, `v14/job10c2/refit.py` and `v14/job10c2/readthrough.json` are the same. The engine, bundle, test file, bench page, fixtures, contract, `build.py` and `setups.py` changed, as planned.

**compare.js** (`v14/job10g/compare.txt`):
```
(a) at-bat logs equal to v14/job10c2/readthrough.json 42 of 42; old side gives back its rows 42 of 42: ok
(b) generator sha256 now ba5f1aa01c83c407..., at START ba5f1aa01c83c407...: ok
(c) rows with no trigger whose result changed: none: ok
(d) test 1's rule at 3-0 / 3-1 (rows 4, 5, 6, 7, 19, 20, 31, 32), both sides: ok
```

**threeball.js** (`v14/job10g/threeball.txt`):
```
(a) hard rules on 8000 calls: ok
(b) no trigger, no change: ok
```

## 5. Existing files changed

- `v14/bundle/build.py` (reason: the new number, part A):
  - `JOB1.beta6 = {1: -0.130, 2: -0.125}`.
  - `task_b12` fits piece 6 alone and returns `beta6`, `typical_pp.p6_whiff` and `x6_rows`.
  - `assemble` adds `pieces.p6_whiff`.
  - `stop_rule_b2(beta, beta6)` runs the same two tests on it; `main` passes it in and prints it.
- `v14/bundle/setups.py` (reason: the first stage was rebuilt): `BASE_HASH` is the new first-stage hash; the docstring (hash 60252d8f…) and the assert message name the job 10g first-stage bundle.
- `v14/bundle/test_bundle.py:121` (reason: the new field): the `pieces` keys are p2_ball, p4_whiff, p6_whiff.
- `v14/bundle/fixtures_job3.py` (reason: test 8 must carry piece 6): three betas; x6 and `J.WHIFF` added to job 1's `shifted`; `late_offspeed` on each case; prints "piece 6 in N" and asserts N > 0.
- `v14/bundle/sources.py`: the `pieces` row. `v14/bundle/SOURCES.md`: the `pieces` row edited by hand, plus a new section "Job 10g".
- `app/engine_v14.js`:
  - line 1 says revision 18; `CODE_VERSION` is 'engine_v14 job10g (contract rev 18)';
  - `load_bundle` refuses a bundle without a finite `pieces.p6_whiff` (line 202);
  - `piece_inputs` returns `late` (lines 434-437);
  - `pitch_chances` adds x6 and the whiff shift (lines 484-486) and returns x6;
  - `why.pieces.late_fastball` (line 1271);
  - `explain` gains `x6` (line 1302);
  - the comment above `pitch_chances` says pieces 2, 4 and 6.
- `app/engine_v14_test.js`:
  - one header line added;
  - test 8 pushes `logEntry('p-other', 'h1', 'Q', 'FB', 'foul')` when a case has `late_offspeed`. Reason: the fixtures carry job 1's piece 6, and the engine can only see it through the log;
  - tests 46-52 added;
  - no other old test changed; tests 19 and 20 not edited; the generator text (lines 59-159) not edited.
- `docs/SPEC_v14_output_contract.md`: status line revision 18; 3.2 step 3 (pieces 2, 4 and 6, plus the piece 6 bullet); 4.5; section 5 `pieces`; section 6 `why.pieces`; a change log entry.
- Rebuilt: `app/engine_v14_bundle.json`, `app/fixtures/engine_v14_chances.json`, `app/engine_v14_bench.html`.

## 6. Not done exactly as written; lines now out of date elsewhere

- **Extra commit 96a922ec** between step 2 and the builds. It fixes my own `bundle_diff.py`, which printed ok for a new bundle with no `p6_whiff`; now it fails. Made before any build, on my own checking script only. As a result the first stage's `code_commit` is 96a922ec, not the step 2 commit ef822477.
- **threeball.js** was fixed once after its first run (a blank line broke the markdown table when 3-0 had no changed call) and re-run; the numbers are the same.
- **Extra small files** in `v14/job10g/`: guard_before.txt, guard_after.txt, parallel_serial.txt, fixtures.txt, fixtures_counts.txt, compare.txt, threeball.txt.
- **This report** could not be written by my tools; the loop manager writes it from this text.
- **Out of date, not edited by this job:**
  - the spec `docs/SPEC_v14_frozen_standard_2026-12-02.md`: section 2 bullet at line 63 ("Open for Drew: piece 6 …"), section 3 rows 6 and 7 (lines 98-99), section 7a (line 159);
  - the plan `docs/PLAN_v14_partner_engine_2026-12-02.md`, line 48 (the piece 6 question);
  - the draft prompts of jobs 10f and 10h: their starting hashes, engine line numbers and test numbers are from before this job;
  - job 10c part 2's and job 10d's scripts: they check the engine against their own START and would now refuse;
  - `SOURCES.md` header line 3 still names an older hash (left as job 10c part 2 left it).

## 7. Decided by the loop

The planner's list:
1. Contract revision 18.
2. No `--no-app` switch: the app's bundle was put back from the backup right after the parallel build.
3. The read-through baseline is job 10c part 2's page (`v14/job10c2/readthrough.json`); the 42 states are made by job 10e's engine 367c4b72 on its bundle bf8e56d9….
4. The 3-0 / 3-1 paired run uses job 10c part 2's settings: the test file's generator, seed 20261207, 2,000 at each count, no coach choices.
5. If the end-of-job rebase rewrites the bundle commits, rebuild. Not needed: there were no incoming commits.
6. `check_size.py` sets the four thread variables to 1 before importing numpy.
7. New tests are numbered 46-52; test 51 compares within 1e-15, test 52 is exact.
8. The build's stop rule is applied to `p6_whiff` against -0.130 and -0.125.

The builder's own choices:
- `stop_rule_b2` takes a second argument `beta6` instead of a new function (`build.py`, `stop_rule_b2`). The prompt says "main passes it the new number too", and one function keeps the rule in one place.
- `late` walks back from the end of the log while the hitter id matches (`app/engine_v14.js:434-437`). It is the same rule as `setup_context` and as `cases10e.atBatOf`.
- The load refusal checks `typeof === 'number'` and `isFinite` (line 202), as the existing history check at line 246 does.
- compare.js loads the log engine 367c4b72 with `lib.loadEngine(.., 'on')` from temp files outside the repo; job 10c part 2 used `require`. 'on' makes no edit, so the same code runs; check (a) at 42 of 42 confirms it.
- In compare.js's "what changed" column, "draw chances" is listed next to other changes, and "draw chances only" is used when nothing else changed.
- threeball.js counts "same call, close list or group changed" when close-list members, marks or weights differ (any weight change counts).
- Test counts and seeds: tests 46 and 47 use counts 0-1, 1-2 and 0-0; test 48 uses 0-2; single calls use seed 20261205.

## 8. For Drew to look at (facts, no verdicts)

- **The sign:** the piece lowers the off-speed pitch's swing-and-miss chance after a late fastball, so it leans toward staying hard, as he ruled (E1).
- **Swing-and-miss against foul:** after a fastball swing-and-miss, piece 4 raises the fastball's whiff chance on the next pitch while piece 6 lowers the off-speed pitches': both lean the same way, and job 1 measured each alone. After a fastball foul, only piece 6 acts, and the missed-pitch group is not involved.
- **Setups on the same pitch:** the setups for an off-speed pitch after a fastball (setups 1, 2, 3 and the setup 6 kind pairs) still apply on that pitch. Job 8 sized them with pieces 2 and 4 in its fit and without piece 6, so the two were not sized together. Row 39 is such a case: the piece moved the draw chances inside the group of calls that finish a setup.
- **3-0 and 3-1:** the piece can apply at 3-1 (after a fastball swing at 3-0, or a fastball foul at 3-1). When the log adds up to the count it can never apply at 3-0. In the paired run it held at 3-0 in 83 situations only because the generator's logs do not add up to the count, and no 3-0 call changed. At 3-1, 2 calls changed, both from an off-speed pitch to a fastball-kind pitch.
- **The coach's tap:** "late on the fastball" is still a note only (test 50).
- **Other pitchers:** a pitch from another of our pitchers counts as the pitch before, as in job 1's data.
- **"This at-bat":** it is the run of log entries with the same hitter id (contract 3.2 step 5). It differs from job 1's plate appearance only when a third out is made on the bases during his at-bat and he leads off the next inning. There the trigger can carry over to his first pitch of the new inning.
- **Row 39, next to his setup 7 idea (fastball up, then above it):** the call stays a curveball and stays in the group that finishes a setup. It moves from chase down to strike, spot down, because the same draw now lands on a different member of the group (proposed remark).
