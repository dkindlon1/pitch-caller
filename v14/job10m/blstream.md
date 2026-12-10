# V1.4 job 10m: bases loaded with three balls, START's engine against job 10m's (same bundle)

Engines: START `b8edccec9de971a3f6f47b43f062467e691cf8b81359017878d278b71248c31c` (engine_v14 job10l (contract rev 22)); new `cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee` (engine_v14 job10m (contract rev 23)). Bundle own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266, sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3. Script commit 47ec655efc63ea7800e6b5edaf75f949f1379c8e.

The test file's own generator, seed 20261210, one stream: 6,890 situations drawn, each given the bases loaded and the next count in turn; 890 skipped (game over). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs. The pitch mix is by app kind (FB, SI, FC, SL, CB, CH) and intent.

| Count | Situations | Calls changed | Results changed (any field) | START already the best strike pitch | Rule check fails | Chase calls (new) | Hard-rule breaks (both engines, 3-0 and 3-1) |
|---|---|---|---|---|---|---|---|
| 3-0 | 2,000 | 327 | 2,000 | 1,673 of 2,000 | 0 | 0 | 0 |
| 3-1 | 2,000 | 193 | 2,000 | 1,807 of 2,000 | 0 | 0 | 0 |
| 3-2 | 2,000 | 953 | 2,000 | 1,179 of 2,000 | 0 | 0 | - |

Pitch mix, old -> new:
- 3-0: CB strike 480 -> 503; CH strike 227 -> 345; FB strike 278 -> 221; FC strike 320 -> 263; SI strike 321 -> 255; SL strike 374 -> 413
- 3-1: CB strike 334 -> 397; CH strike 389 -> 394; FB strike 342 -> 299; FC strike 336 -> 303; SI strike 304 -> 282; SL strike 295 -> 325
- 3-2: CB chase_down 93 -> 0; CB strike 275 -> 189; CH chase_down 49 -> 0; CH strike 368 -> 320; FB strike 269 -> 413; FC strike 249 -> 414; SI strike 286 -> 443; SL chase_down 156 -> 0; SL strike 255 -> 221

Checks: (a) every new call is the best strike pitch (recomputed from explain()), no chase: ok; (b) hard rules at 3-0 and 3-1 on 8,000 calls: ok.
