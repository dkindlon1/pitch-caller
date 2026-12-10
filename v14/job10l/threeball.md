# V1.4 job 10l: calls at 3-0 and 3-1, START's engine against job 10l's (same bundle)

Engines: START `539cc9cd0611eada1d18758f04e473f78d5149d95d837c63b77c2063bf6fc955` (engine_v14 job10j (contract rev 21)); new `b8edccec9de971a3f6f47b43f062467e691cf8b81359017878d278b71248c31c` (engine_v14 job10l (contract rev 22)). Bundle own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266, sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3. Script commit 3b56b088e3d9e46d89c610b9c06434d70a36a68a.

The test file's own generator, seed 20261207, one stream: 27,992 situations drawn, 3,745 skipped (game over), 75 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs.

| Count | Situations | Calls changed | Draws changed | Other fields changed | Labels changed | Changed labels not the rewording | Chase calls (both engines) | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|
| 3-0 | 2000 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 3-1 | 2000 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Checks: (a) hard rules on 8,000 calls (intent strike, no spot, no chase pitch): ok; (b) 0 calls, 0 draws, 0 other fields changed, every changed label the rewording: ok.
