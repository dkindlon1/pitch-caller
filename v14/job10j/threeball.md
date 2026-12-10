# V1.4 job 10j: calls at 3-0 and 3-1, START's engine against job 10j's (same bundle)

Reported, not judged (the checks below are pass rules). Engines: START `b3b1305663abb4b7f7eb7c4ba7c4853c355c94e4a97e5011b5fa037080e5655d` (engine_v14 job10k (contract rev 20)); new `539cc9cd0611eada1d18758f04e473f78d5149d95d837c63b77c2063bf6fc955` (engine_v14 job10j (contract rev 21)); OLD `1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3` (engine_v14 job10g (contract rev 18)). Bundle own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266, sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3. Script commit 75407744fa2b1732d5a2b8c7376e01253049c5bf.

The test file's own generator, seed 20261207, one stream: 27,992 situations drawn, 3,745 skipped (game over), 75 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs.

Checks: (a) hard rules (intent strike, no spot) on 32,000 calls of every engine: ok; (b) new = START + flip 5 on every situation: ok; (c) every changed result has different group-2 members: ok; (d) poolOf equals the engines' own pools: ok.

| Count | Situations | Calls changed (START -> new) | Situations with two fastball kinds (arsenal and log together, or two fastball pitches) | Changed among them | Group 2 decided (START / new) | Chase calls (new) |
|---|---|---|---|---|---|---|
| 3-0 | 2000 | 104 | 1898 | 104 | 668 / 697 | 0 |
| 3-1 | 2000 | 78 | 1891 | 78 | 673 / 666 | 0 |

No chase pitch is called at 3-0 or 3-1 by any engine (hard rule 1; check (a)).

Job B's flips on this stream (calls changed against the flip's own engine, pitch, intent or spot):

| Count | OLD+5 | START+5 | OLD+6 | START+6 | NEW+6 |
|---|---|---|---|---|---|
| 3-0 | 104 | 104 | 62 | 62 | 70 |
| 3-1 | 78 | 78 | 47 | 47 | 49 |
