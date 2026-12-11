# V1.4 job 10r: bases loaded with three balls, START's engine (job 10q's) against job 10r's (same bundle)

Engines: START `3a3c113d57ef41da56ccf8996d7a8b4d3fd227c03efba0f8a7433bd07ff7e6c0` (engine_v14 job10q (contract rev 27)); new `db308edfe375b4420271664559a3b2f85a865bca7d4cac1384b80d414ac48ca0` (engine_v14 job10r (contract rev 28)). Bundle own hash 09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d, sha256 cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705. Script commit 3056f08433506ec30645e12e62b3cc97830a0f96.

The test file's own generator, seed 20261210, one stream: 6,890 situations drawn, each given the bases loaded and the next count in turn; 890 skipped (game over). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs. The pitch mix is by app kind (FB, SI, FC, SL, CB, CH) and intent.

| Count | Situations | Exempt (none: no coach choices) | Calls changed | Pitch changed | Results changed (any field) | New call not a fastball (START) | NEW differs from NOFILTER (exempt states) | Changes outside exempt states | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|
| 3-0 | 2,000 | 0 | 0 | 0 | 0 | 1,049 (1,049) | 0 | 0 | 0 |
| 3-1 | 2,000 | 0 | 0 | 0 | 0 | 1,078 (1,078) | 0 | 0 | 0 |
| 3-2 | 2,000 | 0 | 0 | 0 | 0 | 1,035 (1,035) | 0 | 0 | 0 |

Pitch mix, old -> new:
- 3-0: CB strike 343 -> 343; CH strike 352 -> 352; FB strike 296 -> 296; FC strike 330 -> 330; SI strike 325 -> 325; SL strike 354 -> 354
- 3-1: CB strike 341 -> 341; CH strike 353 -> 353; FB strike 317 -> 317; FC strike 312 -> 312; SI strike 293 -> 293; SL strike 384 -> 384
- 3-2: CB strike 341 -> 341; CH strike 342 -> 342; FB strike 324 -> 324; FC strike 305 -> 305; SI strike 336 -> 336; SL strike 352 -> 352

Checks: (a) hard rules on 12,000 calls (no chase pitch or chase call in the draw with the bases loaded and three balls; at 3-0 and 3-1 intent strike, no spot): ok; (b) on exempt states the new result equals NOFILTER's (none here): ok; (c) every change in an exempt state (so none here): ok.
