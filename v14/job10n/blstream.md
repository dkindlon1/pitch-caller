# V1.4 job 10n: bases loaded with three balls, START's engine against job 10n's (same bundle)

Engines: START `cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee` (engine_v14 job10m (contract rev 23)); new `c45c6290ac456930028f0774de404d7b65d8f9c646cf12cda89c14d8b3585f95` (engine_v14 job10n (contract rev 24)). Bundle own hash 505f1228aa6bbbc149de73568e4c3c65194220155ac4e86c88c2fbd375d9a02a, sha256 c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717. Script commit 6eac296219628d6d96084b80c964c544521d1ab4.

The test file's own generator, seed 20261210, one stream: 6,890 situations drawn, each given the bases loaded and the next count in turn; 890 skipped (game over). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs. The pitch mix is by app kind (FB, SI, FC, SL, CB, CH) and intent.

| Count | Situations | Calls changed | Results changed (any field) | START already the best strike pitch | Rule check fails | New call not a fastball (START) | Chase calls (new) | Hard-rule breaks (both engines, 3-0 and 3-1) |
|---|---|---|---|---|---|---|---|---|
| 3-0 | 2,000 | 239 | 239 | 1,761 of 2,000 | 0 | 1,117 (1,261) | 0 | 0 |
| 3-1 | 2,000 | 315 | 315 | 1,685 of 2,000 | 0 | 1,149 (1,116) | 0 | 0 |
| 3-2 | 2,000 | 561 | 561 | 1,439 of 2,000 | 0 | 1,106 (730) | 0 | - |

Pitch mix, old -> new:
- 3-0: CB strike 503 -> 354; CH strike 345 -> 387; FB strike 221 -> 275; FC strike 263 -> 307; SI strike 255 -> 301; SL strike 413 -> 376
- 3-1: CB strike 397 -> 374; CH strike 394 -> 368; FB strike 299 -> 286; FC strike 303 -> 287; SI strike 282 -> 278; SL strike 325 -> 407
- 3-2: CB strike 189 -> 360; CH strike 320 -> 363; FB strike 413 -> 292; FC strike 414 -> 287; SI strike 443 -> 315; SL strike 221 -> 383

Checks: (a) every new call is the best strike pitch (recomputed from the bundle), no chase: ok; (b) hard rules at 3-0 and 3-1 on 8,000 calls: ok.
