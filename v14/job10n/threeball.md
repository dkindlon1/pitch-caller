# V1.4 job 10n: calls at 3-0 and 3-1, START's engine against job 10n's (same bundle)

Engines: START `cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee` (engine_v14 job10m (contract rev 23)); new `c45c6290ac456930028f0774de404d7b65d8f9c646cf12cda89c14d8b3585f95` (engine_v14 job10n (contract rev 24)). Bundle own hash 505f1228aa6bbbc149de73568e4c3c65194220155ac4e86c88c2fbd375d9a02a, sha256 c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717. Script commit 6eac296219628d6d96084b80c964c544521d1ab4.

The test file's own generator, seed 20261207, one stream: 27,992 situations drawn, 3,745 skipped (game over), 75 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and no coach choices (so each is a rule state). A call changes when pitch, intent or spot differs. "BL3" = bases loaded with three balls.

| Count | Situations | Calls changed | Of them BL3 | Draws changed | Other fields changed | Changes outside a rule state | BL3 situations | START already the best strike pitch | Rule check fails | New call not a fastball (START) | Chase calls (both engines) | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3-0 | 2,000 | 613 | 10 | 1,958 | 1,958 | 0 | 52 | 1,387 of 2,000 | 0 | 1,073 (1,043) | 0 | 0 |
| 3-1 | 2,000 | 475 | 9 | 1,951 | 1,951 | 0 | 58 | 1,525 of 2,000 | 0 | 1,091 (1,035) | 0 | 0 |

Pitch mix (app kind and intent), old -> new:
- 3-0: CB strike 415 -> 347; CH strike 251 -> 360; FB strike 315 -> 303; FC strike 321 -> 322; SI strike 321 -> 302; SL strike 377 -> 366
- 3-1: CB strike 372 -> 373; CH strike 395 -> 365; FB strike 296 -> 290; FC strike 358 -> 311; SI strike 311 -> 308; SL strike 268 -> 353

Checks: (a) hard rules on 8,000 calls (intent strike, no spot, no chase pitch): ok; (b) every changed result is in a rule state: ok; (c) every rule-state call is the best strike pitch (recomputed from the bundle): ok.
