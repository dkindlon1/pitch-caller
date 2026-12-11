# V1.4 job 10q: bases loaded with three balls, START's engine (job 10p's) against job 10q's (same bundle)

Engines: START `e39fe60877e32e10003a1b13de930e4050c9b53b493d860444d14d804ed6d249` (engine_v14 job10p (contract rev 26)); new `3a3c113d57ef41da56ccf8996d7a8b4d3fd227c03efba0f8a7433bd07ff7e6c0` (engine_v14 job10q (contract rev 27)). Bundle own hash 09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d, sha256 cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705. Script commit 216c2b1d1e3d51a4548ddb662f2594a391c7634c.

The test file's own generator, seed 20261210, one stream: 6,890 situations drawn, each given the bases loaded and the next count in turn; 890 skipped (game over). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs. The pitch mix is by app kind (FB, SI, FC, SL, CB, CH) and intent.

| Count | Situations | Rule states | Calls changed | Pitch changed | Results changed (any field) | New call not a fastball (START) | Rule fails (shared numbers, recomputed) | Changes outside rule states | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|
| 3-0 | 2,000 | 2,000 | 132 | 132 | 132 | 1,049 (1,162) | 0 | 0 | 0 |
| 3-1 | 2,000 | 2,000 | 124 | 124 | 124 | 1,078 (1,178) | 0 | 0 | 0 |
| 3-2 | 2,000 | 2,000 | 119 | 119 | 119 | 1,035 (1,131) | 0 | 0 | 0 |

Pitch mix, old -> new:
- 3-0: CB strike 386 -> 343; CH strike 386 -> 352; FB strike 252 -> 296; FC strike 290 -> 330; SI strike 296 -> 325; SL strike 390 -> 354
- 3-1: CB strike 386 -> 341; CH strike 382 -> 353; FB strike 281 -> 317; FC strike 275 -> 312; SI strike 266 -> 293; SL strike 410 -> 384
- 3-2: CB strike 382 -> 341; CH strike 370 -> 342; FB strike 287 -> 324; FC strike 280 -> 305; SI strike 302 -> 336; SL strike 379 -> 352

Exact ties on the shared strike measure among the best (settled by the tie rule): 3-0 134 (hs_table 6, value 112, arsenal 16); 3-1 123 (arsenal 17, value 103, hs_table 3); 3-2 121 (value 91, hs_table 9, arsenal 21).

Checks: (a) hard rules on 12,000 calls (no chase pitch or chase call in the draw with the bases loaded and three balls; at 3-0 and 3-1 intent strike, no spot): ok; (b) the rule holds with the shared numbers, recomputed: ok; (c) every change in a rule state: ok.
