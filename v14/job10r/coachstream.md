# V1.4 job 10r: a coach-choice stream at the five counts, START's engine (job 10q's) against job 10r's (same bundle)

Engines: START `3a3c113d57ef41da56ccf8996d7a8b4d3fd227c03efba0f8a7433bd07ff7e6c0` (engine_v14 job10q (contract rev 27)); new `db308edfe375b4420271664559a3b2f85a865bca7d4cac1384b80d414ac48ca0` (engine_v14 job10r (contract rev 28)); NOFILTER = START's text without job 10o's filter line. Bundle own hash 09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d, sha256 cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705. Script commit 3056f08433506ec30645e12e62b3cc97830a0f96.

The test file's own generator with its random coach choices, seed 20261212, one stream (job 10o's): 27,828 situations drawn, 3,799 skipped (game over), 208 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and its own coach choices. "Pitch-around" = pitch-around in force (first base open). "Exempt" = pitch-around in force or a coach chase spot. A call changes when pitch, intent or spot differs. "Given back" = chase calls in the new close list that START's close list did not hold.

| Count | Situations | Errors (same on all three) | Calls changed | Chase calls old -> new | Draws that became mixed | States with chase calls given back (calls) | Under pitch-around: changed of calls | Under a coach chase spot: changed of calls | Exempt (either): changed of calls | Neither: changed of calls | Pitch-around ignored (first occupied): changed of calls | Pitch-around + zone spot: changed of calls |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0-0 | 2,000 | 0 | 109 of 2,000 | 339 -> 339 | 172 | 209 (645) | 68 of 177 | 45 of 198 | 109 of 353 | 0 of 1,647 | 3 of 122 | 0 of 16 |
| 1-0 | 2,000 | 0 | 78 of 2,000 | 329 -> 329 | 148 | 183 (428) | 48 of 169 | 36 of 191 | 78 of 344 | 0 of 1,656 | 0 of 117 | 0 of 18 |
| 1-1 | 2,000 | 0 | 94 of 2,000 | 372 -> 372 | 150 | 186 (415) | 63 of 200 | 41 of 221 | 94 of 386 | 0 of 1,614 | 4 of 114 | 0 of 21 |
| 2-0 | 2,000 | 185 | 34 of 1,815 | 146 -> 146 | 78 | 87 (181) | 34 of 174 | 5 of 20 | 34 of 174 | 0 of 1,641 | 0 of 102 | 0 of 28 |
| 2-1 | 2,000 | 0 | 61 of 2,000 | 335 -> 335 | 123 | 153 (278) | 39 of 172 | 28 of 199 | 61 of 355 | 0 of 1,645 | 2 of 133 | 0 of 21 |
| all | 10,000 | 185 | 376 of 9,815 | 1,521 -> 1,521 | 671 | 818 (1,947) | 252 of 892 | 155 of 829 | 376 of 1,612 | 0 of 8,203 | 9 of 588 | 0 of 104 |

Results changed in any field (but code_version): all 818, exempt 818, neither 0.

Checks: (a) every error the same on all three engines: ok; (b) on every exempt state the new result equals NOFILTER's (every field but code_version): ok; (c) every change in an exempt state: ok; (d) hard rules on 19,630 calls: ok.
