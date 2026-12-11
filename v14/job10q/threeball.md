# V1.4 job 10q: calls at 3-0 and 3-1, START's engine (job 10p's) against job 10q's (same bundle)

Engines: START `e39fe60877e32e10003a1b13de930e4050c9b53b493d860444d14d804ed6d249` (engine_v14 job10p (contract rev 26)); new `3a3c113d57ef41da56ccf8996d7a8b4d3fd227c03efba0f8a7433bd07ff7e6c0` (engine_v14 job10q (contract rev 27)). Bundle own hash 09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d, sha256 cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705. Script commit 216c2b1d1e3d51a4548ddb662f2594a391c7634c.

The test file's own generator, seed 20261207, one stream: 27,992 situations drawn, 3,745 skipped (game over), 75 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs.

| Count | Situations | Rule states | Calls changed | Pitch changed | Draws changed | Other fields changed | New call not a fastball (START) | Rule fails (shared numbers, recomputed) | Changes outside rule states | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|
| 3-0 | 2,000 | 2,000 | 121 | 121 | 121 | 121 | 1,002 (1,101) | 0 | 0 | 0 |
| 3-1 | 2,000 | 2,000 | 109 | 109 | 109 | 109 | 1,037 (1,132) | 0 | 0 | 0 |

Pitch mix (app kind and intent), old -> new:
- 3-0: CB strike 365 -> 326; CH strike 365 -> 337; FB strike 281 -> 324; FC strike 313 -> 338; SI strike 305 -> 336; SL strike 371 -> 339
- 3-1: CB strike 383 -> 341; CH strike 381 -> 354; FB strike 275 -> 306; FC strike 300 -> 329; SI strike 293 -> 328; SL strike 368 -> 342

Exact ties on the shared strike measure among the best (settled by the tie rule): 3-0 146 (value 117, arsenal 24, hs_table 5); 3-1 120 (arsenal 10, value 105, hs_table 5).

Checks: (a) hard rules on 8,000 calls (intent strike, no spot, no chase pitch, no chase call in the draw): ok; (b) the rule holds with the shared numbers, recomputed: ok; (c) every change in a rule state: ok.
