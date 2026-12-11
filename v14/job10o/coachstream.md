# V1.4 job 10o: a coach-choice stream at the five counts, START's engine (job 10n's) against job 10o's (same bundle)

Engines: START `c45c6290ac456930028f0774de404d7b65d8f9c646cf12cda89c14d8b3585f95` (engine_v14 job10n (contract rev 24)); new `46d60ac9d67d145780cad539d8dc393c51ccb3a34c4953492635ab78c46df05b` (engine_v14 job10o (contract rev 25)). Bundle own hash 505f1228aa6bbbc149de73568e4c3c65194220155ac4e86c88c2fbd375d9a02a, sha256 c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717. Script commit 2713e2281284b33e015d92ebd688144cbca83141.

The test file's own generator with its random coach choices, seed 20261212, one stream: 27,828 situations drawn, 3,799 skipped (game over), 208 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and its own coach choices. "Pitch-around" = pitch-around in force (first base open). A call changes when pitch, intent or spot differs.

| Count | Situations | Errors (same on both) | Calls changed | Chase calls old -> new | Mixed became unmixed | START's close list held a non-best chase call | Under pitch-around: changed of calls | Under a coach chase spot: changed of calls | Under either: changed of calls | Under neither: changed of calls |
|---|---|---|---|---|---|---|---|---|---|---|
| 0-0 | 2,000 | 0 | 218 of 2,000 | 430 -> 339 | 301 | 567 | 69 of 177 | 46 of 198 | 112 of 353 | 106 of 1,647 |
| 1-0 | 2,000 | 0 | 113 of 2,000 | 359 -> 329 | 216 | 379 | 47 of 169 | 35 of 191 | 77 of 344 | 36 of 1,656 |
| 1-1 | 2,000 | 0 | 192 of 2,000 | 457 -> 372 | 322 | 570 | 65 of 200 | 48 of 221 | 101 of 386 | 91 of 1,614 |
| 2-0 | 2,000 | 185 | 35 of 1,815 | 146 -> 146 | 79 | 90 | 35 of 174 | 6 of 20 | 35 of 174 | 0 of 1,641 |
| 2-1 | 2,000 | 0 | 79 of 2,000 | 347 -> 335 | 162 | 269 | 36 of 172 | 34 of 199 | 65 of 355 | 14 of 1,645 |

Checks: (a) every error the same on both engines: ok; (b) the new pool is START's minus its chase calls other than the best legal call, nothing else changes: ok; (c) hard rules on 19,630 calls: ok.
