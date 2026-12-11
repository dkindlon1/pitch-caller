# V1.4 job 10o: calls at 3-0 and 3-1, START's engine (job 10n's) against job 10o's (same bundle)

Engines: START `c45c6290ac456930028f0774de404d7b65d8f9c646cf12cda89c14d8b3585f95` (engine_v14 job10n (contract rev 24)); new `46d60ac9d67d145780cad539d8dc393c51ccb3a34c4953492635ab78c46df05b` (engine_v14 job10o (contract rev 25)). Bundle own hash 505f1228aa6bbbc149de73568e4c3c65194220155ac4e86c88c2fbd375d9a02a, sha256 c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717. Script commit 2713e2281284b33e015d92ebd688144cbca83141.

The test file's own generator, seed 20261207, one stream: 27,992 situations drawn, 3,745 skipped (game over), 75 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs.

| Count | Situations | Calls changed | Draws changed | Other fields changed | Pool check fails | Chase calls (both engines) | Draws holding a chase call (both engines) | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|
| 3-0 | 2,000 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 3-1 | 2,000 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Pitch mix (app kind and intent), old -> new:
- 3-0: CB strike 347 -> 347; CH strike 360 -> 360; FB strike 303 -> 303; FC strike 322 -> 322; SI strike 302 -> 302; SL strike 366 -> 366
- 3-1: CB strike 373 -> 373; CH strike 365 -> 365; FB strike 290 -> 290; FC strike 311 -> 311; SI strike 308 -> 308; SL strike 353 -> 353

Checks: (a) hard rules on 8,000 calls (intent strike, no spot, no chase pitch, no chase call in the draw): ok; (b) START's result exactly (every field but code_version): ok.
