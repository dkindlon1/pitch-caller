# Job 10g pass rules (written and committed before any piece 6 number is fitted or read; never changed afterwards)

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
