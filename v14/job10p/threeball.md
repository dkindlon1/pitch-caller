# V1.4 job 10p: calls at 3-0 and 3-1, START's engine (job 10o's) against job 10p's (same bundle)

Engines: START `46d60ac9d67d145780cad539d8dc393c51ccb3a34c4953492635ab78c46df05b` (engine_v14 job10o (contract rev 25)); new `e39fe60877e32e10003a1b13de930e4050c9b53b493d860444d14d804ed6d249` (engine_v14 job10p (contract rev 26)). Bundle own hash 7820f9fffbbd2e66618c5a596fb6faf11f5a45b00c0eb1168f10b5e08a848c1f, sha256 dca86f5bc47ca9144b3cf6c60662dea824be950b513518c5d1e4528efe624dc9. Script commit 74a5c62b37b263531ab358bf6029ae8ffbece312.

The test file's own generator, seed 20261207, one stream: 27,992 situations drawn, 3,745 skipped (game over), 75 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs.

| Count | Situations | With today's record | Calls changed | Pitch changed | Draws changed | Other fields changed | New call not a fastball (START) | NEW differs from DOUBLE | Changes outside touched states | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|
| 3-0 | 2,000 | 1,980 | 172 | 172 | 1,957 | 1,980 | 1,101 (1,073) | 0 | 0 | 0 |
| 3-1 | 2,000 | 1,973 | 190 | 190 | 1,955 | 1,973 | 1,132 (1,091) | 0 | 0 | 0 |

Pitch mix (app kind and intent), old -> new:
- 3-0: CB strike 347 -> 365; CH strike 360 -> 365; FB strike 303 -> 281; FC strike 322 -> 313; SI strike 302 -> 305; SL strike 366 -> 371
- 3-1: CB strike 373 -> 383; CH strike 365 -> 381; FB strike 290 -> 275; FC strike 311 -> 300; SI strike 308 -> 293; SL strike 353 -> 368

Checks: (a) hard rules on 8,000 calls (intent strike, no spot, no chase pitch, no chase call in the draw): ok; (b) the new result equals START's engine with piece 2 doubled (every field but code_version): ok; (c) every change in a state with today's record: ok.
