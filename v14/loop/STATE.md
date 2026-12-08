# V1.4 loop state (round 2 started 2026-12-07 evening)

Branch feat/v14-partner, worktree C:/dev/pc-v14. Round 1 ended at f1a7c2c8. Round 2 order: B, A, E, D, then the
re-run of job C's scripts (three versions), then stop. Job F closed by Drew. G not started.

| Order | Job | What | Status | Step | Commits |
|---|---|---|---|---|---|
| 1 | B | Job 10d: engine fixes (contract rev 17) | RUNNING | FIX after review 2 (report blocker); then PARK for Drew (B4) | build 6b25da1f, 5adc6386 |
| 2 | A | Job 10c part 2: base refit | RUNNING | CHECK (build waits for B) | - |
| 3 | E | Job 10g: late on the fastball | TODO | - | - |
| 4 | D | Job 10f: tag pooling | TODO | - | - |
| 5 | C2 | Re-run job 10e's scripts on the final engine and bundle, three versions; then PARK the filter question | TODO | - | - |
| - | C | Job 10e (round 1, measuring) | DONE | - | f19789d4, 515bf5de, da14e1e1 |
| - | F | Hitter grades | CLOSED by Drew (2.1a as written; words only) | - | - |
| - | G | Blind set and app hookup | NOT STARTED - needs Drew | - | - |

Step values: RE-CHECK DRAFT, CHECK, BUILD, REVIEW (n clean in a row), FIX.
