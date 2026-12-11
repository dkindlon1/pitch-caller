# V1.4 job 10p: bases loaded with three balls, START's engine (job 10o's) against job 10p's (same bundle)

Engines: START `46d60ac9d67d145780cad539d8dc393c51ccb3a34c4953492635ab78c46df05b` (engine_v14 job10o (contract rev 25)); new `e39fe60877e32e10003a1b13de930e4050c9b53b493d860444d14d804ed6d249` (engine_v14 job10p (contract rev 26)). Bundle own hash 7820f9fffbbd2e66618c5a596fb6faf11f5a45b00c0eb1168f10b5e08a848c1f, sha256 dca86f5bc47ca9144b3cf6c60662dea824be950b513518c5d1e4528efe624dc9. Script commit 74a5c62b37b263531ab358bf6029ae8ffbece312.

The test file's own generator, seed 20261210, one stream: 6,890 situations drawn, each given the bases loaded and the next count in turn; 890 skipped (game over). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs. The pitch mix is by app kind (FB, SI, FC, SL, CB, CH) and intent.

| Count | Situations | With today's record | Calls changed | Pitch changed | Results changed (any field) | New call not a fastball (START) | NEW differs from DOUBLE | Changes outside touched states | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|
| 3-0 | 2,000 | 1,976 | 176 | 176 | 1,976 | 1,162 (1,117) | 0 | 0 | 0 |
| 3-1 | 2,000 | 1,976 | 183 | 183 | 1,976 | 1,178 (1,149) | 0 | 0 | 0 |
| 3-2 | 2,000 | 1,977 | 178 | 178 | 1,977 | 1,131 (1,106) | 0 | 0 | 0 |

Pitch mix, old -> new:
- 3-0: CB strike 354 -> 386; CH strike 387 -> 386; FB strike 275 -> 252; FC strike 307 -> 290; SI strike 301 -> 296; SL strike 376 -> 390
- 3-1: CB strike 374 -> 386; CH strike 368 -> 382; FB strike 286 -> 281; FC strike 287 -> 275; SI strike 278 -> 266; SL strike 407 -> 410
- 3-2: CB strike 360 -> 382; CH strike 363 -> 370; FB strike 292 -> 287; FC strike 287 -> 280; SI strike 315 -> 302; SL strike 383 -> 379

Checks: (a) hard rules on 12,000 calls (no chase pitch or chase call in the draw with the bases loaded and three balls; at 3-0 and 3-1 intent strike, no spot): ok; (b) the new result equals START's engine with piece 2 doubled: ok; (c) every change in a state with today's record: ok.
