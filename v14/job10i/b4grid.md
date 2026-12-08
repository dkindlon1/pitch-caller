# V1.4 job 10i: B4 on job 10d's grid, today against job 10i

Run inputs: engine `app/engine_v14.js` sha256 a5d44dfece30befb6f6df888ca19d39e7d5f667e8bcd59b39f77fe25aa160025 (engine_v14 job10i (contract rev 19)); bundle `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; test file `app/engine_v14_test.js` sha256 42312c1605b4a0e3b8f51195260efeb84344083f603ab4b8d3fe38c72b645420; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit 0970ca3b5757a32aa5fe3614a131cf278269fd12 (test file modified: false).

Today = START's engine `1f8d8e417ff9…` (engine_v14 job10g (contract rev 18)); job 10i = `a5d44dfece30…` (engine_v14 job10i (contract rev 19)); bundle `74ae666977c6…`.
Job 10d's grid (`v14/job10e2/b4grid.js`): 12 counts x 4 arsenals, 720 situations per cell, seed 20261208 + cell number.

**CU** = Fastball chase-up calls; **WHOLE** = the chase-up is the whole pool while a better Fastball strike is close and left
out; **LEFT** = a Fastball chase-up is called while a close call that starts no open setup and is better than the chase-up is
outside the pool; **FS** = Fastball strike calls; **Changed** = pitch, intent or spot differs from today's call.

Checks: ok the pool rules (lib.poolOf18 for today, lib.poolOf for job 10i) equal the engines' own pools on 69,120 calls (0 differ). ok today's CU and WHOLE equal v14/job10e2/b4grid.json's (a) in 48 of 48 cells. LEFT on job 10i over all 34,560 situations: 21 (FAIL; of them in group 3: 21). Hard rules at 2-0, 3-0, 3-1 (intent strike, no spot): ok.

## All 48 cells, both engines

| | CU | WHOLE | LEFT | FS | Group 3 | Keeps | Changed |
|---|---|---|---|---|---|---|---|
| **all cells, today (START)** | 1090 | 1005 | 1090 | 9515 | 5587 | 0 | — |
| **all cells, job 10i** | 216 | 0 | 21 | 10469 | 5587 | 1919 | 1468 |

## FB+SL

| Count | Engine | CU | WHOLE | LEFT | FS | Group 3 | Group 3 keeps a better non-starter | Changed from today |
|---|---|---|---|---|---|---|---|---|
| 0-0 | today (START) | 13 | 0 | 13 | 14 | 706 | 0 | — |
| 0-0 | job 10i | 9 | 0 | 1 | 323 | 706 | 454 | 318 |
| 0-1 | today (START) | 275 | 275 | 275 | 372 | 275 | 0 | — |
| 0-1 | job 10i | 52 | 0 | 0 | 509 | 275 | 275 | 223 |
| 0-2 | today (START) | 44 | 31 | 44 | 0 | 44 | 0 | — |
| 0-2 | job 10i | 6 | 0 | 0 | 7 | 44 | 44 | 38 |
| 1-0 | today (START) | 51 | 51 | 51 | 592 | 51 | 0 | — |
| 1-0 | job 10i | 8 | 0 | 0 | 622 | 51 | 51 | 43 |
| 1-1 | today (START) | 76 | 76 | 76 | 496 | 76 | 0 | — |
| 1-1 | job 10i | 14 | 0 | 0 | 539 | 76 | 76 | 62 |
| 1-2 | today (START) | 26 | 26 | 26 | 5 | 26 | 0 | — |
| 1-2 | job 10i | 3 | 0 | 0 | 8 | 26 | 26 | 23 |
| 2-0 | today (START) | 0 | 0 | 0 | 647 | 0 | 0 | — |
| 2-0 | job 10i | 0 | 0 | 0 | 647 | 0 | 0 | 0 |
| 2-1 | today (START) | 0 | 0 | 0 | 563 | 0 | 0 | — |
| 2-1 | job 10i | 0 | 0 | 0 | 563 | 0 | 0 | 0 |
| 2-2 | today (START) | 25 | 25 | 25 | 16 | 25 | 0 | — |
| 2-2 | job 10i | 3 | 0 | 0 | 24 | 25 | 25 | 22 |
| 3-0 | today (START) | 0 | 0 | 0 | 126 | 0 | 0 | — |
| 3-0 | job 10i | 0 | 0 | 0 | 126 | 0 | 0 | 0 |
| 3-1 | today (START) | 0 | 0 | 0 | 415 | 0 | 0 | — |
| 3-1 | job 10i | 0 | 0 | 0 | 415 | 0 | 0 | 0 |
| 3-2 | today (START) | 0 | 0 | 0 | 82 | 0 | 0 | — |
| 3-2 | job 10i | 0 | 0 | 0 | 82 | 0 | 0 | 0 |
| **8 counts where setups can start** | today (START) | 510 | 484 | 510 | 1577 | 1203 | 0 | — |
| **8 counts where setups can start** | job 10i | 95 | 0 | 1 | 2114 | 1203 | 951 | 729 |
| **all 12 counts** | today (START) | 510 | 484 | 510 | 3328 | 1203 | 0 | — |
| **all 12 counts** | job 10i | 95 | 0 | 1 | 3865 | 1203 | 951 | 729 |

## FB+CB

| Count | Engine | CU | WHOLE | LEFT | FS | Group 3 | Group 3 keeps a better non-starter | Changed from today |
|---|---|---|---|---|---|---|---|---|
| 0-0 | today (START) | 14 | 0 | 14 | 206 | 514 | 0 | — |
| 0-0 | job 10i | 9 | 0 | 1 | 442 | 514 | 368 | 244 |
| 0-1 | today (START) | 255 | 255 | 255 | 343 | 255 | 0 | — |
| 0-1 | job 10i | 46 | 0 | 0 | 467 | 255 | 255 | 209 |
| 0-2 | today (START) | 108 | 85 | 108 | 3 | 108 | 0 | — |
| 0-2 | job 10i | 25 | 0 | 0 | 24 | 108 | 108 | 83 |
| 1-0 | today (START) | 32 | 32 | 32 | 579 | 32 | 0 | — |
| 1-0 | job 10i | 3 | 0 | 0 | 594 | 32 | 32 | 29 |
| 1-1 | today (START) | 77 | 77 | 77 | 450 | 77 | 0 | — |
| 1-1 | job 10i | 10 | 0 | 0 | 492 | 77 | 77 | 67 |
| 1-2 | today (START) | 32 | 32 | 32 | 6 | 32 | 0 | — |
| 1-2 | job 10i | 6 | 0 | 0 | 13 | 32 | 32 | 26 |
| 2-0 | today (START) | 0 | 0 | 0 | 643 | 0 | 0 | — |
| 2-0 | job 10i | 0 | 0 | 0 | 643 | 0 | 0 | 0 |
| 2-1 | today (START) | 0 | 0 | 0 | 571 | 0 | 0 | — |
| 2-1 | job 10i | 0 | 0 | 0 | 571 | 0 | 0 | 0 |
| 2-2 | today (START) | 40 | 40 | 40 | 35 | 40 | 0 | — |
| 2-2 | job 10i | 3 | 0 | 0 | 48 | 40 | 40 | 37 |
| 3-0 | today (START) | 0 | 0 | 0 | 45 | 0 | 0 | — |
| 3-0 | job 10i | 0 | 0 | 0 | 45 | 0 | 0 | 0 |
| 3-1 | today (START) | 0 | 0 | 0 | 46 | 0 | 0 | — |
| 3-1 | job 10i | 0 | 0 | 0 | 46 | 0 | 0 | 0 |
| 3-2 | today (START) | 0 | 0 | 0 | 10 | 0 | 0 | — |
| 3-2 | job 10i | 0 | 0 | 0 | 10 | 0 | 0 | 0 |
| **8 counts where setups can start** | today (START) | 558 | 521 | 558 | 1632 | 1058 | 0 | — |
| **8 counts where setups can start** | job 10i | 102 | 0 | 1 | 2090 | 1058 | 912 | 695 |
| **all 12 counts** | today (START) | 558 | 521 | 558 | 2937 | 1058 | 0 | — |
| **all 12 counts** | job 10i | 102 | 0 | 1 | 3395 | 1058 | 912 | 695 |

## FB+CH

| Count | Engine | CU | WHOLE | LEFT | FS | Group 3 | Group 3 keeps a better non-starter | Changed from today |
|---|---|---|---|---|---|---|---|---|
| 0-0 | today (START) | 16 | 0 | 16 | 701 | 720 | 0 | — |
| 0-0 | job 10i | 13 | 0 | 13 | 688 | 720 | 27 | 16 |
| 0-1 | today (START) | 0 | 0 | 0 | 223 | 223 | 0 | — |
| 0-1 | job 10i | 0 | 0 | 0 | 223 | 223 | 0 | 0 |
| 0-2 | today (START) | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 0-2 | job 10i | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 1-0 | today (START) | 0 | 0 | 0 | 313 | 311 | 0 | — |
| 1-0 | job 10i | 0 | 0 | 0 | 313 | 311 | 0 | 0 |
| 1-1 | today (START) | 0 | 0 | 0 | 377 | 377 | 0 | — |
| 1-1 | job 10i | 0 | 0 | 0 | 377 | 377 | 0 | 0 |
| 1-2 | today (START) | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 1-2 | job 10i | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2-0 | today (START) | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 2-0 | job 10i | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2-1 | today (START) | 0 | 0 | 0 | 126 | 0 | 0 | — |
| 2-1 | job 10i | 0 | 0 | 0 | 126 | 0 | 0 | 0 |
| 2-2 | today (START) | 0 | 0 | 0 | 2 | 2 | 0 | — |
| 2-2 | job 10i | 0 | 0 | 0 | 2 | 2 | 0 | 0 |
| 3-0 | today (START) | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 3-0 | job 10i | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 3-1 | today (START) | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 3-1 | job 10i | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 3-2 | today (START) | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 3-2 | job 10i | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **8 counts where setups can start** | today (START) | 16 | 0 | 16 | 1616 | 1633 | 0 | — |
| **8 counts where setups can start** | job 10i | 13 | 0 | 13 | 1603 | 1633 | 27 | 16 |
| **all 12 counts** | today (START) | 16 | 0 | 16 | 1742 | 1633 | 0 | — |
| **all 12 counts** | job 10i | 13 | 0 | 13 | 1729 | 1633 | 27 | 16 |

## FB+SL+CH

| Count | Engine | CU | WHOLE | LEFT | FS | Group 3 | Group 3 keeps a better non-starter | Changed from today |
|---|---|---|---|---|---|---|---|---|
| 0-0 | today (START) | 6 | 0 | 6 | 404 | 719 | 0 | — |
| 0-0 | job 10i | 6 | 0 | 6 | 404 | 719 | 0 | 0 |
| 0-1 | today (START) | 0 | 0 | 0 | 221 | 221 | 0 | — |
| 0-1 | job 10i | 0 | 0 | 0 | 221 | 221 | 0 | 0 |
| 0-2 | today (START) | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 0-2 | job 10i | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 1-0 | today (START) | 0 | 0 | 0 | 333 | 332 | 0 | — |
| 1-0 | job 10i | 0 | 0 | 0 | 333 | 332 | 0 | 0 |
| 1-1 | today (START) | 0 | 0 | 0 | 394 | 392 | 0 | — |
| 1-1 | job 10i | 0 | 0 | 0 | 394 | 392 | 0 | 0 |
| 1-2 | today (START) | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 1-2 | job 10i | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2-0 | today (START) | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 2-0 | job 10i | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2-1 | today (START) | 0 | 0 | 0 | 127 | 0 | 0 | — |
| 2-1 | job 10i | 0 | 0 | 0 | 127 | 0 | 0 | 0 |
| 2-2 | today (START) | 0 | 0 | 0 | 29 | 29 | 0 | — |
| 2-2 | job 10i | 0 | 0 | 0 | 1 | 29 | 29 | 28 |
| 3-0 | today (START) | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 3-0 | job 10i | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 3-1 | today (START) | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 3-1 | job 10i | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 3-2 | today (START) | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 3-2 | job 10i | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **8 counts where setups can start** | today (START) | 6 | 0 | 6 | 1381 | 1693 | 0 | — |
| **8 counts where setups can start** | job 10i | 6 | 0 | 6 | 1353 | 1693 | 29 | 28 |
| **all 12 counts** | today (START) | 6 | 0 | 6 | 1508 | 1693 | 0 | — |
| **all 12 counts** | job 10i | 6 | 0 | 6 | 1480 | 1693 | 29 | 28 |

