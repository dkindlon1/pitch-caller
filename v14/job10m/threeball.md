# V1.4 job 10m: calls at 3-0 and 3-1, START's engine against job 10m's (same bundle)

Engines: START `b8edccec9de971a3f6f47b43f062467e691cf8b81359017878d278b71248c31c` (engine_v14 job10l (contract rev 22)); new `cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee` (engine_v14 job10m (contract rev 23)). Bundle own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266, sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3. Script commit 47ec655efc63ea7800e6b5edaf75f949f1379c8e.

The test file's own generator, seed 20261207, one stream: 27,992 situations drawn, 3,745 skipped (game over), 75 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs. "BL3" = bases loaded with three balls.

| Count | Situations | Calls changed | Of them BL3 | Draws changed | Other fields changed | Changes outside BL3 | BL3 situations | START already the best strike pitch (BL3) | Rule check fails (BL3) | Chase calls (both engines) | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 3-0 | 2000 | 8 | 8 | 52 | 52 | 0 | 52 | 44 of 52 | 0 | 0 | 0 |
| 3-1 | 2000 | 6 | 6 | 58 | 58 | 0 | 58 | 52 of 58 | 0 | 0 | 0 |

Checks: (a) hard rules on 8,000 calls (intent strike, no spot, no chase pitch): ok; (b) every changed result is in a BL3 state: ok; (c) every BL3 call is the best strike pitch (recomputed from explain()): ok.
