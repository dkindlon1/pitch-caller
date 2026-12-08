# V1.4 loop state (round 2 started 2026-12-07 evening)

Branch feat/v14-partner, worktree C:/dev/pc-v14. Round 1 ended at f1a7c2c8. Round 2 order: B, A, E, D, then the
re-run of job C's scripts (three versions), then stop. Job F closed by Drew. G not started.

| Order | Job | What | Status | Step | Commits |
|---|---|---|---|---|---|
| 1 | B | Job 10d: engine fixes (contract rev 17) | PARKED (B4) | built and reviewed as ruled; clean reviews 7 and 8 on 9257637a; waits for Drew on B4 (step 5 numbers) | 6b25da1f, 5adc6386, 5341d224, ccd61c9c, 9257637a |
| 2 | A | Job 10c part 2: base refit | DONE | clean reviews 5 and 6 on a2cae1c9 | cf6a2780..bef1cd4f, report b095747a |
| 3 | E | Job 10g: late on the fastball | DONE | clean reviews 1 and 2 on f5f9bfcc | d8e4d861..4c92f8a3, report f5f9bfcc |
| 4 | D | Job 10f: tag pooling | RUNNING | FIX after reviews 1-2 (report labels; test gap) | fed558c1..c644c992, report 567faf44 |
| 5 | C2 | Re-run job 10e's scripts on the final engine and bundle, three versions; then PARK the filter question | RUNNING | prompt checked and fixed (efa8e388); BUILD after job D is done | prompt efa8e388 |
| - | C | Job 10e (round 1, measuring) | DONE | - | f19789d4, 515bf5de, da14e1e1 |
| - | F | Hitter grades | CLOSED by Drew (2.1a as written; words only) | - | - |
| - | G | Blind set and app hookup | NOT STARTED - needs Drew | - | - |

Step values: RE-CHECK DRAFT, CHECK, BUILD, REVIEW (n clean in a row), FIX.
