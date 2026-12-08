# V1.4 job 10i: calls at 3-0 and 3-1, START's engine against job 10i's (same bundle)

Reported, not judged. Run inputs: engine `app/engine_v14.js` sha256 a5d44dfece30befb6f6df888ca19d39e7d5f667e8bcd59b39f77fe25aa160025 (engine_v14 job10i (contract rev 19)); bundle `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; test file `app/engine_v14_test.js` sha256 42312c1605b4a0e3b8f51195260efeb84344083f603ab4b8d3fe38c72b645420; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit 0970ca3b5757a32aa5fe3614a131cf278269fd12 (test file modified: false).

Old engine `1f8d8e417ff9…` (engine_v14 job10g (contract rev 18)); new engine `a5d44dfece30…` (engine_v14 job10i (contract rev 19)); bundle `74ae666977c6…`.

The test file's own generator, seed 20261207, one stream: 27,992 situations drawn, 3,745 skipped (game over),
75 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and no coach choices.

Checks: (a) hard rules (intent strike, no spot) on 8,000 calls: ok; (b) only group-3 calls whose pool keeps a better call that starts nothing may change: ok.

| Count | Situations | Call changed (pitch, intent or spot) | Any part of the result changed | Group 3 decided (old / new) | New pool keeps a better non-starter |
|---|---|---|---|---|---|
| 3-0 | 2000 | 0 | 0 | 0 / 0 | 0 |
| 3-1 | 2000 | 0 | 0 | 0 / 0 | 0 |

Group 3 cannot apply at 3-0 or 3-1: no setup starts there (contract 4.2 step 4 (a)).
