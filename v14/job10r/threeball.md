# V1.4 job 10r: calls at 3-0 and 3-1, START's engine (job 10q's) against job 10r's (same bundle)

Engines: START `3a3c113d57ef41da56ccf8996d7a8b4d3fd227c03efba0f8a7433bd07ff7e6c0` (engine_v14 job10q (contract rev 27)); new `db308edfe375b4420271664559a3b2f85a865bca7d4cac1384b80d414ac48ca0` (engine_v14 job10r (contract rev 28)). Bundle own hash 09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d, sha256 cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705. Script commit 3056f08433506ec30645e12e62b3cc97830a0f96.

The test file's own generator, seed 20261207, one stream: 27,992 situations drawn, 3,745 skipped (game over), 75 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs.

| Count | Situations | Exempt (none: no coach choices) | Calls changed | Pitch changed | Draws changed | Other fields changed | New call not a fastball (START) | NEW differs from NOFILTER (exempt states) | Changes outside exempt states | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|
| 3-0 | 2,000 | 0 | 0 | 0 | 0 | 0 | 1,002 (1,002) | 0 | 0 | 0 |
| 3-1 | 2,000 | 0 | 0 | 0 | 0 | 0 | 1,037 (1,037) | 0 | 0 | 0 |

Pitch mix (app kind and intent), old -> new:
- 3-0: CB strike 326 -> 326; CH strike 337 -> 337; FB strike 324 -> 324; FC strike 338 -> 338; SI strike 336 -> 336; SL strike 339 -> 339
- 3-1: CB strike 341 -> 341; CH strike 354 -> 354; FB strike 306 -> 306; FC strike 329 -> 329; SI strike 328 -> 328; SL strike 342 -> 342

Checks: (a) hard rules on 8,000 calls (intent strike, no spot, no chase pitch, no chase call in the draw): ok; (b) on exempt states the new result equals NOFILTER's (none here): ok; (c) every change in an exempt state (so none here): ok.
