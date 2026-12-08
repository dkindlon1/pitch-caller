# V1.4 job 10e2: B4's size under the three versions (job 10d's grid)

Run inputs: engine `app/engine_v14.js` sha256 1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3 (engine_v14 job10g (contract rev 18)); bundle `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; test file `app/engine_v14_test.js` sha256 a9cfbafa8bd218abdcfa21234352a3cb468371b6d8c1857c4b5c57bcb28ebdfc; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit 2e0fbcad3ebd1a74bb25e4890151111fab6acddf (test file modified: false).

Reported, not judged. Job 10d's grid (`v14/job10d/chaseup.js` part A, copied verbatim): 12 counts x 4 arsenals (FB+SL,
FB+CB, FB+CH, FB+SL+CH; no shape tags, blank grades), 720 situations per cell, seed 20261208 + cell number, no coach
choices, an at-bat log of plain fastballs (no swings: the missed group never steps in and piece 6 never fires). The
same situation and seed go to all three versions: (a) filter on, (b) filter off, (c) starts only label.

Columns: **CU** = calls that are Fastball, chase up; **WHOLE** = the chase-up is the whole pool while a better-valued
Fastball strike is close and left out (job 10d's definition, `chaseup.js:99-107`); **minW** = the smallest such
chase-up weight (1 - gap / margin); **OPEN** = drawn among all close calls with two or more of them; **OPEN, off-speed
called** = of those, the call's kind is not FB, SI or FC; **FS** = calls that are Fastball, strike; **Changed from (a)**
= pitch, intent or spot differs from version (a)'s call in the same situation; **Decided** = decided-game situations.
Totals: over the 12 counts, and over the 8 counts where setups can start (all but 2-0, 2-1, 3-0, 3-1;
`NO_START`, `app/engine_v14.js:675`).

Check (pass rule 8): ok version (a)'s CU and WHOLE equal the "new" side of v14/job10e2/chaseup_today.txt in 48 of 48 cells

## FB+SL

| Count | Version | CU | WHOLE | minW | OPEN | OPEN, off-speed called | FS | Changed from (a) | Decided |
|---|---|---|---|---|---|---|---|---|---|
| 0-0 | (a) filter on | 13 | 0 | - | 0 | 0 | 14 | — | 0 |
| 0-0 | (b) filter off | 10 | 0 | - | 696 | 296 | 402 | 401 | 0 |
| 0-0 | (c) starts only label | 10 | 0 | - | 696 | 296 | 402 | 401 | 0 |
| 0-1 | (a) filter on | 275 | 275 | 0.0133 | 310 | 73 | 372 | — | 2 |
| 0-1 | (b) filter off | 41 | 0 | - | 585 | 175 | 493 | 234 | 2 |
| 0-1 | (c) starts only label | 41 | 0 | - | 585 | 175 | 493 | 234 | 2 |
| 0-2 | (a) filter on | 44 | 31 | 0.0427 | 385 | 385 | 0 | — | 1 |
| 0-2 | (b) filter off | 3 | 0 | - | 429 | 414 | 8 | 41 | 1 |
| 0-2 | (c) starts only label | 3 | 0 | - | 429 | 414 | 8 | 41 | 1 |
| 1-0 | (a) filter on | 51 | 51 | 0.0077 | 317 | 77 | 592 | — | 3 |
| 1-0 | (b) filter off | 8 | 0 | - | 368 | 90 | 622 | 43 | 3 |
| 1-0 | (c) starts only label | 8 | 0 | - | 368 | 90 | 622 | 43 | 3 |
| 1-1 | (a) filter on | 76 | 76 | 0.0060 | 415 | 142 | 496 | — | 0 |
| 1-1 | (b) filter off | 13 | 0 | - | 491 | 168 | 533 | 63 | 0 |
| 1-1 | (c) starts only label | 13 | 0 | - | 491 | 168 | 533 | 63 | 0 |
| 1-2 | (a) filter on | 26 | 26 | 0.0186 | 488 | 483 | 5 | — | 0 |
| 1-2 | (b) filter off | 3 | 0 | - | 514 | 503 | 7 | 23 | 0 |
| 1-2 | (c) starts only label | 3 | 0 | - | 514 | 503 | 7 | 23 | 0 |
| 2-0 | (a) filter on | 0 | 0 | - | 289 | 73 | 647 | — | 2 |
| 2-0 | (b) filter off | 0 | 0 | - | 289 | 73 | 647 | 0 | 2 |
| 2-0 | (c) starts only label | 0 | 0 | - | 289 | 73 | 647 | 0 | 2 |
| 2-1 | (a) filter on | 0 | 0 | - | 421 | 149 | 563 | — | 2 |
| 2-1 | (b) filter off | 0 | 0 | - | 421 | 149 | 563 | 0 | 2 |
| 2-1 | (c) starts only label | 0 | 0 | - | 421 | 149 | 563 | 0 | 2 |
| 2-2 | (a) filter on | 25 | 25 | 0.0759 | 514 | 498 | 16 | — | 1 |
| 2-2 | (b) filter off | 3 | 0 | - | 539 | 511 | 24 | 22 | 1 |
| 2-2 | (c) starts only label | 3 | 0 | - | 539 | 511 | 24 | 22 | 1 |
| 3-0 | (a) filter on | 0 | 0 | - | 419 | 293 | 126 | — | 2 |
| 3-0 | (b) filter off | 0 | 0 | - | 419 | 293 | 126 | 0 | 2 |
| 3-0 | (c) starts only label | 0 | 0 | - | 419 | 293 | 126 | 0 | 2 |
| 3-1 | (a) filter on | 0 | 0 | - | 671 | 281 | 415 | — | 3 |
| 3-1 | (b) filter off | 0 | 0 | - | 671 | 281 | 415 | 0 | 3 |
| 3-1 | (c) starts only label | 0 | 0 | - | 671 | 281 | 415 | 0 | 3 |
| 3-2 | (a) filter on | 0 | 0 | - | 235 | 153 | 82 | — | 0 |
| 3-2 | (b) filter off | 0 | 0 | - | 235 | 153 | 82 | 0 | 0 |
| 3-2 | (c) starts only label | 0 | 0 | - | 235 | 153 | 82 | 0 | 0 |
| **8 counts where setups can start** | (a) filter on | 510 | 484 | 0.0060 | 2664 | 1811 | 1577 | — | 7 |
| **8 counts where setups can start** | (b) filter off | 81 | 0 | - | 3857 | 2310 | 2171 | 827 | 7 |
| **8 counts where setups can start** | (c) starts only label | 81 | 0 | - | 3857 | 2310 | 2171 | 827 | 7 |
| **all 12 counts** | (a) filter on | 510 | 484 | 0.0060 | 4464 | 2607 | 3328 | — | 16 |
| **all 12 counts** | (b) filter off | 81 | 0 | - | 5657 | 3106 | 3922 | 827 | 16 |
| **all 12 counts** | (c) starts only label | 81 | 0 | - | 5657 | 3106 | 3922 | 827 | 16 |

## FB+CB

| Count | Version | CU | WHOLE | minW | OPEN | OPEN, off-speed called | FS | Changed from (a) | Decided |
|---|---|---|---|---|---|---|---|---|---|
| 0-0 | (a) filter on | 14 | 0 | - | 1 | 0 | 206 | — | 1 |
| 0-0 | (b) filter off | 4 | 0 | - | 509 | 211 | 496 | 301 | 1 |
| 0-0 | (c) starts only label | 4 | 0 | - | 509 | 211 | 496 | 301 | 1 |
| 0-1 | (a) filter on | 255 | 255 | 0.0022 | 307 | 118 | 343 | — | 0 |
| 0-1 | (b) filter off | 41 | 0 | - | 562 | 217 | 450 | 214 | 0 |
| 0-1 | (c) starts only label | 41 | 0 | - | 562 | 217 | 450 | 214 | 0 |
| 0-2 | (a) filter on | 108 | 85 | 0.0065 | 231 | 227 | 3 | — | 0 |
| 0-2 | (b) filter off | 14 | 0 | - | 339 | 286 | 19 | 94 | 0 |
| 0-2 | (c) starts only label | 14 | 0 | - | 339 | 286 | 19 | 94 | 0 |
| 1-0 | (a) filter on | 32 | 32 | 0.0077 | 333 | 108 | 579 | — | 1 |
| 1-0 | (b) filter off | 2 | 0 | - | 365 | 121 | 594 | 30 | 1 |
| 1-0 | (c) starts only label | 2 | 0 | - | 365 | 121 | 594 | 30 | 1 |
| 1-1 | (a) filter on | 77 | 77 | 0.0030 | 461 | 170 | 450 | — | 1 |
| 1-1 | (b) filter off | 15 | 0 | - | 538 | 195 | 487 | 62 | 1 |
| 1-1 | (c) starts only label | 15 | 0 | - | 538 | 195 | 487 | 62 | 1 |
| 1-2 | (a) filter on | 32 | 32 | 0.0176 | 397 | 391 | 6 | — | 0 |
| 1-2 | (b) filter off | 4 | 0 | - | 429 | 409 | 13 | 28 | 0 |
| 1-2 | (c) starts only label | 4 | 0 | - | 429 | 409 | 13 | 28 | 0 |
| 2-0 | (a) filter on | 0 | 0 | - | 251 | 77 | 643 | — | 2 |
| 2-0 | (b) filter off | 0 | 0 | - | 251 | 77 | 643 | 0 | 2 |
| 2-0 | (c) starts only label | 0 | 0 | - | 251 | 77 | 643 | 0 | 2 |
| 2-1 | (a) filter on | 0 | 0 | - | 386 | 146 | 571 | — | 2 |
| 2-1 | (b) filter off | 0 | 0 | - | 386 | 146 | 571 | 0 | 2 |
| 2-1 | (c) starts only label | 0 | 0 | - | 386 | 146 | 571 | 0 | 2 |
| 2-2 | (a) filter on | 40 | 40 | 0.0398 | 483 | 448 | 35 | — | 0 |
| 2-2 | (b) filter off | 2 | 0 | - | 523 | 472 | 48 | 38 | 0 |
| 2-2 | (c) starts only label | 2 | 0 | - | 523 | 472 | 48 | 38 | 0 |
| 3-0 | (a) filter on | 0 | 0 | - | 192 | 147 | 45 | — | 2 |
| 3-0 | (b) filter off | 0 | 0 | - | 192 | 147 | 45 | 0 | 2 |
| 3-0 | (c) starts only label | 0 | 0 | - | 192 | 147 | 45 | 0 | 2 |
| 3-1 | (a) filter on | 0 | 0 | - | 206 | 160 | 46 | — | 1 |
| 3-1 | (b) filter off | 0 | 0 | - | 206 | 160 | 46 | 0 | 1 |
| 3-1 | (c) starts only label | 0 | 0 | - | 206 | 160 | 46 | 0 | 1 |
| 3-2 | (a) filter on | 0 | 0 | - | 56 | 46 | 10 | — | 0 |
| 3-2 | (b) filter off | 0 | 0 | - | 56 | 46 | 10 | 0 | 0 |
| 3-2 | (c) starts only label | 0 | 0 | - | 56 | 46 | 10 | 0 | 0 |
| **8 counts where setups can start** | (a) filter on | 558 | 521 | 0.0022 | 2269 | 1508 | 1632 | — | 3 |
| **8 counts where setups can start** | (b) filter off | 82 | 0 | - | 3321 | 1957 | 2117 | 767 | 3 |
| **8 counts where setups can start** | (c) starts only label | 82 | 0 | - | 3321 | 1957 | 2117 | 767 | 3 |
| **all 12 counts** | (a) filter on | 558 | 521 | 0.0022 | 3304 | 2038 | 2937 | — | 10 |
| **all 12 counts** | (b) filter off | 82 | 0 | - | 4356 | 2487 | 3422 | 767 | 10 |
| **all 12 counts** | (c) starts only label | 82 | 0 | - | 4356 | 2487 | 3422 | 767 | 10 |

## FB+CH

| Count | Version | CU | WHOLE | minW | OPEN | OPEN, off-speed called | FS | Changed from (a) | Decided |
|---|---|---|---|---|---|---|---|---|---|
| 0-0 | (a) filter on | 16 | 0 | - | 0 | 0 | 701 | — | 0 |
| 0-0 | (b) filter off | 12 | 0 | - | 585 | 175 | 530 | 190 | 0 |
| 0-0 | (c) starts only label | 12 | 0 | - | 585 | 175 | 530 | 190 | 0 |
| 0-1 | (a) filter on | 0 | 0 | - | 0 | 0 | 223 | — | 2 |
| 0-1 | (b) filter off | 55 | 0 | - | 497 | 134 | 520 | 376 | 2 |
| 0-1 | (c) starts only label | 0 | 0 | - | 0 | 0 | 223 | 0 | 2 |
| 0-2 | (a) filter on | 0 | 0 | - | 0 | 0 | 0 | — | 0 |
| 0-2 | (b) filter off | 38 | 0 | - | 461 | 326 | 55 | 201 | 0 |
| 0-2 | (c) starts only label | 0 | 0 | - | 0 | 0 | 0 | 0 | 0 |
| 1-0 | (a) filter on | 0 | 0 | - | 0 | 0 | 313 | — | 2 |
| 1-0 | (b) filter off | 4 | 0 | - | 407 | 122 | 594 | 285 | 2 |
| 1-0 | (c) starts only label | 0 | 0 | - | 0 | 0 | 313 | 0 | 2 |
| 1-1 | (a) filter on | 0 | 0 | - | 0 | 0 | 377 | — | 0 |
| 1-1 | (b) filter off | 11 | 0 | - | 343 | 99 | 608 | 247 | 0 |
| 1-1 | (c) starts only label | 0 | 0 | - | 0 | 0 | 377 | 0 | 0 |
| 1-2 | (a) filter on | 0 | 0 | - | 0 | 0 | 0 | — | 0 |
| 1-2 | (b) filter off | 4 | 0 | - | 584 | 537 | 38 | 72 | 0 |
| 1-2 | (c) starts only label | 0 | 0 | - | 0 | 0 | 0 | 0 | 0 |
| 2-0 | (a) filter on | 0 | 0 | - | 0 | 0 | 0 | — | 0 |
| 2-0 | (b) filter off | 0 | 0 | - | 714 | 292 | 422 | 422 | 0 |
| 2-0 | (c) starts only label | 0 | 0 | - | 0 | 0 | 0 | 0 | 0 |
| 2-1 | (a) filter on | 0 | 0 | - | 0 | 0 | 126 | — | 1 |
| 2-1 | (b) filter off | 0 | 0 | - | 587 | 212 | 501 | 375 | 1 |
| 2-1 | (c) starts only label | 0 | 0 | - | 0 | 0 | 126 | 0 | 1 |
| 2-2 | (a) filter on | 0 | 0 | - | 0 | 0 | 2 | — | 1 |
| 2-2 | (b) filter off | 5 | 0 | - | 675 | 478 | 194 | 226 | 1 |
| 2-2 | (c) starts only label | 0 | 0 | - | 0 | 0 | 2 | 0 | 1 |
| 3-0 | (a) filter on | 0 | 0 | - | 0 | 0 | 0 | — | 0 |
| 3-0 | (b) filter off | 0 | 0 | - | 593 | 359 | 234 | 234 | 0 |
| 3-0 | (c) starts only label | 0 | 0 | - | 0 | 0 | 0 | 0 | 0 |
| 3-1 | (a) filter on | 0 | 0 | - | 0 | 0 | 0 | — | 1 |
| 3-1 | (b) filter off | 0 | 0 | - | 249 | 192 | 57 | 57 | 1 |
| 3-1 | (c) starts only label | 0 | 0 | - | 0 | 0 | 0 | 0 | 1 |
| 3-2 | (a) filter on | 0 | 0 | - | 0 | 0 | 0 | — | 0 |
| 3-2 | (b) filter off | 0 | 0 | - | 43 | 31 | 12 | 12 | 0 |
| 3-2 | (c) starts only label | 0 | 0 | - | 0 | 0 | 0 | 0 | 0 |
| **8 counts where setups can start** | (a) filter on | 16 | 0 | - | 0 | 0 | 1616 | — | 5 |
| **8 counts where setups can start** | (b) filter off | 129 | 0 | - | 3595 | 1902 | 2551 | 1609 | 5 |
| **8 counts where setups can start** | (c) starts only label | 12 | 0 | - | 585 | 175 | 1445 | 190 | 5 |
| **all 12 counts** | (a) filter on | 16 | 0 | - | 0 | 0 | 1742 | — | 7 |
| **all 12 counts** | (b) filter off | 129 | 0 | - | 5738 | 2957 | 3765 | 2697 | 7 |
| **all 12 counts** | (c) starts only label | 12 | 0 | - | 585 | 175 | 1571 | 190 | 7 |

## FB+SL+CH

| Count | Version | CU | WHOLE | minW | OPEN | OPEN, off-speed called | FS | Changed from (a) | Decided |
|---|---|---|---|---|---|---|---|---|---|
| 0-0 | (a) filter on | 6 | 0 | - | 1 | 1 | 404 | — | 1 |
| 0-0 | (b) filter off | 7 | 0 | - | 693 | 355 | 347 | 175 | 1 |
| 0-0 | (c) starts only label | 7 | 0 | - | 693 | 355 | 347 | 175 | 1 |
| 0-1 | (a) filter on | 0 | 0 | - | 0 | 0 | 221 | — | 0 |
| 0-1 | (b) filter off | 33 | 0 | - | 580 | 222 | 451 | 424 | 0 |
| 0-1 | (c) starts only label | 0 | 0 | - | 81 | 7 | 214 | 7 | 0 |
| 0-2 | (a) filter on | 0 | 0 | - | 308 | 308 | 0 | — | 0 |
| 0-2 | (b) filter off | 3 | 0 | - | 466 | 454 | 4 | 127 | 0 |
| 0-2 | (c) starts only label | 0 | 0 | - | 308 | 308 | 0 | 0 | 0 |
| 1-0 | (a) filter on | 0 | 0 | - | 0 | 0 | 333 | — | 1 |
| 1-0 | (b) filter off | 3 | 0 | - | 387 | 152 | 564 | 306 | 1 |
| 1-0 | (c) starts only label | 0 | 0 | - | 0 | 0 | 333 | 0 | 1 |
| 1-1 | (a) filter on | 0 | 0 | - | 0 | 0 | 394 | — | 2 |
| 1-1 | (b) filter off | 8 | 0 | - | 495 | 200 | 511 | 294 | 2 |
| 1-1 | (c) starts only label | 0 | 0 | - | 170 | 18 | 376 | 18 | 2 |
| 1-2 | (a) filter on | 0 | 0 | - | 277 | 277 | 0 | — | 0 |
| 1-2 | (b) filter off | 4 | 0 | - | 560 | 551 | 5 | 243 | 0 |
| 1-2 | (c) starts only label | 0 | 0 | - | 277 | 277 | 0 | 0 | 0 |
| 2-0 | (a) filter on | 0 | 0 | - | 0 | 0 | 0 | — | 1 |
| 2-0 | (b) filter off | 0 | 0 | - | 720 | 338 | 382 | 418 | 1 |
| 2-0 | (c) starts only label | 0 | 0 | - | 0 | 0 | 0 | 0 | 1 |
| 2-1 | (a) filter on | 0 | 0 | - | 0 | 0 | 127 | — | 1 |
| 2-1 | (b) filter off | 0 | 0 | - | 593 | 263 | 457 | 417 | 1 |
| 2-1 | (c) starts only label | 0 | 0 | - | 0 | 0 | 127 | 0 | 1 |
| 2-2 | (a) filter on | 0 | 0 | - | 412 | 412 | 29 | — | 2 |
| 2-2 | (b) filter off | 1 | 0 | - | 558 | 536 | 21 | 135 | 2 |
| 2-2 | (c) starts only label | 0 | 0 | - | 441 | 440 | 1 | 28 | 2 |
| 3-0 | (a) filter on | 0 | 0 | - | 2 | 2 | 0 | — | 1 |
| 3-0 | (b) filter off | 0 | 0 | - | 572 | 489 | 83 | 398 | 1 |
| 3-0 | (c) starts only label | 0 | 0 | - | 2 | 2 | 0 | 0 | 1 |
| 3-1 | (a) filter on | 0 | 0 | - | 0 | 0 | 0 | — | 2 |
| 3-1 | (b) filter off | 0 | 0 | - | 299 | 256 | 43 | 85 | 2 |
| 3-1 | (c) starts only label | 0 | 0 | - | 0 | 0 | 0 | 0 | 2 |
| 3-2 | (a) filter on | 0 | 0 | - | 0 | 0 | 0 | — | 0 |
| 3-2 | (b) filter off | 0 | 0 | - | 111 | 102 | 9 | 32 | 0 |
| 3-2 | (c) starts only label | 0 | 0 | - | 0 | 0 | 0 | 0 | 0 |
| **8 counts where setups can start** | (a) filter on | 6 | 0 | - | 998 | 998 | 1381 | — | 6 |
| **8 counts where setups can start** | (b) filter off | 59 | 0 | - | 3850 | 2572 | 1912 | 1736 | 6 |
| **8 counts where setups can start** | (c) starts only label | 7 | 0 | - | 1970 | 1405 | 1271 | 228 | 6 |
| **all 12 counts** | (a) filter on | 6 | 0 | - | 1000 | 1000 | 1508 | — | 11 |
| **all 12 counts** | (b) filter off | 59 | 0 | - | 6034 | 3918 | 2877 | 3054 | 11 |
| **all 12 counts** | (c) starts only label | 7 | 0 | - | 1972 | 1407 | 1398 | 228 | 11 |

## Totals per arsenal (8 counts where setups can start / all 12 counts)

| Arsenal | Version | CU | WHOLE | OPEN | OPEN, off-speed called | FS | Changed from (a) |
|---|---|---|---|---|---|---|---|
| FB+SL | (a) filter on | 510 / 510 | 484 / 484 | 2664 / 4464 | 1811 / 2607 | 1577 / 3328 | — |
| FB+SL | (b) filter off | 81 / 81 | 0 / 0 | 3857 / 5657 | 2310 / 3106 | 2171 / 3922 | 827 / 827 |
| FB+SL | (c) starts only label | 81 / 81 | 0 / 0 | 3857 / 5657 | 2310 / 3106 | 2171 / 3922 | 827 / 827 |
| FB+CB | (a) filter on | 558 / 558 | 521 / 521 | 2269 / 3304 | 1508 / 2038 | 1632 / 2937 | — |
| FB+CB | (b) filter off | 82 / 82 | 0 / 0 | 3321 / 4356 | 1957 / 2487 | 2117 / 3422 | 767 / 767 |
| FB+CB | (c) starts only label | 82 / 82 | 0 / 0 | 3321 / 4356 | 1957 / 2487 | 2117 / 3422 | 767 / 767 |
| FB+CH | (a) filter on | 16 / 16 | 0 / 0 | 0 / 0 | 0 / 0 | 1616 / 1742 | — |
| FB+CH | (b) filter off | 129 / 129 | 0 / 0 | 3595 / 5738 | 1902 / 2957 | 2551 / 3765 | 1609 / 2697 |
| FB+CH | (c) starts only label | 12 / 12 | 0 / 0 | 585 / 585 | 175 / 175 | 1445 / 1571 | 190 / 190 |
| FB+SL+CH | (a) filter on | 6 / 6 | 0 / 0 | 998 / 1000 | 998 / 1000 | 1381 / 1508 | — |
| FB+SL+CH | (b) filter off | 59 / 59 | 0 / 0 | 3850 / 6034 | 2572 / 3918 | 1912 / 2877 | 1736 / 3054 |
| FB+SL+CH | (c) starts only label | 7 / 7 | 0 / 0 | 1970 / 1972 | 1405 / 1407 | 1271 / 1398 | 228 / 228 |
