# V1.4 job 10e2: pass rules (written and committed before any number of the three versions is read; never changed afterwards)

This job judges no number against a bar. The pass rules are checks that the runs are sound, not verdicts on the
versions. Every number about (a), (b) or (c) is reported, not judged.

1. `python tests_guard_2026.py` prints `0 failures`, before and after.
2. `node app/engine_v14_test.js` ends `ALL TESTS PASSED` before and after (tests 1-52; tests 19 and 20 included; no test
   edited).
3. These files have the same sha256 before and after: `app/engine_v14.js`, `app/engine_v14_bundle.json`,
   `app/engine_v14_test.js`, `app/engine_v14_bench.html`, `app/fixtures/engine_v14_chances.json`,
   `docs/SPEC_v14_output_contract.md`, `app/engine.js`; and `git status --short app docs/SPEC_v14_output_contract.md`
   prints nothing at the end.
4. `v14/job10e2/variants.js` prints `ok`: each of the four versions' in-memory text has the same sha256 as its scratch
   copy in `$J/engines/`, and `diff app/engine_v14.js <copy>` shows exactly the lines of the table "The three versions":
   `on` no difference; `off` lines 1172-1174; `none` lines 1172-1174; `startlabel` line 1174 only.
5. Job 10e's self-checks 1, 2, 3 (variants `off`, `none` and `startlabel`), 4, 5 and 7 print `ok` on label `c2_final`.
   Check 6 is reported, not required.
6. `v14/job10e2/repro.js` prints `ok`: on the same engine, bundle and test file, label `c2_final` gives back label
   `rev18_job10f`'s numbers for `on`, `off` and `none` (every field of `v14/job10e/rev18_job10f/summary.json` except
   `label` and `run`, at the same path, has the same value; the at-bat check's `on`, `off`, `none` cells are the same;
   every field of each of the 42 rows of `v14/job10e/rev18_job10f/readthrough.json` is the same).
7. Every output header of label `c2_final` (the 108 part files, `tables.md`, `summary.json`, `atbats.md`,
   `READTHROUGH.md`, `selfcheck.txt`, `serial_vs_parallel.txt`) carries the same run-input values; they equal step 0's
   engine sha256, bundle sha256 and own hash, test file sha256 and generator slice sha256; `test_file_modified` is
   false; the commit is SCRIPTS, the last pushed commit of this job's scripts (step 2's, or a later fix's).
8. `v14/job10e2/b4grid.js` prints `ok` on its check: version (a)'s CU and WHOLE in every cell equal the "new" column of
   `v14/job10d/chaseup.js` run on today's files.
9. `v14/job10e2/threeball.js` prints `ok` on its three checks (the hard rules at 3-0 and 3-1 under (a), (b), (c) on
   generated situations, on every 3-0/3-1 call in the games of all four paths, and on the read-through rows at 3-0/3-1).
10. `tables.js` prints `ok` on its section G check: on the `off` path, every call drawn among `missed` equals the
    missed-group pick worked out outside the engine; and section G's counts add up.
11. Nothing else is a pass rule. Every number about the versions, the fastball-then-changeup question, B4's grid and
    the read-through is shown to Drew, not judged.
