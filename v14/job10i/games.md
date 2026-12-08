# V1.4 job 10i: calls that change in whole games (plain and real 2022-23 game situations)

Reported, not judged. Run inputs: engine `C:/dev/pitchiq-data-final/fits/v14/job10i/engine_old.js` sha256 1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3 (engine_v14 job10g (contract rev 18)); bundle `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; test file `app/engine_v14_test.js` sha256 42312c1605b4a0e3b8f51195260efeb84344083f603ab4b8d3fe38c72b645420; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit 0970ca3b5757a32aa5fe3614a131cf278269fd12 (test file modified: false).

Job 10e's games (`v14/job10e/games.js`: same games, seeds and shells), run on START's engine; on every pitch of the `on`
path (today's engine) the same state and seed were also called with variant `c2` (job 10i's group 3 and reason line,
applied to START's engine text) and with version (c) `startlabel` ("starting a setup only labels the call"). World P =
plain situations (inning 3, tie, empty bases, nine hitters three times); World R = real 2022-23 game situations.

Variant check: the new engine file `C:/dev/pc-v14/app/engine_v14.js` (sha256 a5d44dfece30befb6f6df888ca19d39e7d5f667e8bcd59b39f77fe25aa160025) called on the same 366,986 states and seeds gives a
result equal to `c2`'s (code_version taken out) in 366,986 of 366,986 (0 differ).

| | World P (plain) | World R (real) |
|---|---|---|
| Calls on the `on` path | 182,109 | 184,877 |
| Pitch or intent differs from today (job 10i against START) | 6206 (3.41%) | 9161 (4.96%) |
| Pitch kind differs from today | 5439 (2.99%) | 7222 (3.91%) |
| Of the changed calls, not a group-3 call whose pool keeps a better non-starter | 0 | 0 |
| Pitch or intent differs between job 10i and version (c) startlabel | 7160 (3.93%) | 9759 (5.28%) |
| Pitch kind differs between job 10i and version (c) | 6179 (3.39%) | 7388 (4.00%) |
| (reference) pitch or intent differs between today and version (c) | 12771 (7.01%) | 17144 (9.27%) |
| Fastball share (FB, SI, FC): today / job 10i / version (c) | 57.35% / 55.21% / 52.50% | 49.99% / 46.87% / 43.99% |
| Fastball chase-up share of calls: today / job 10i / version (c) | 1.13% / 0.51% / 0.49% | 3.67% / 1.95% / 1.66% |
| Group 3 decides: today / job 10i | 64848 (35.61%) / 64848 (35.61%) | 55844 (30.21%) / 55844 (30.21%) |
| Job 10i: group 3 decides and its pool keeps a better call that starts nothing | 8750 (4.80% of calls; 13.49% of group-3 calls) | 12626 (6.83% of calls; 22.61% of group-3 calls) |
| Calls breaking a hard rule (at 2-0, 3-0, 3-1: intent not strike, or a spot): today / job 10i | 0 / 0 | 0 / 0 |

Changed calls by today's call -> job 10i's call (app kind and intent):

| World | Today -> job 10i | Calls |
|---|---|---|
| P | FB strike -> SL strike | 1526 |
| P | FB strike -> CB strike | 745 |
| P | FB strike -> CH strike | 462 |
| P | CB strike -> FB strike | 420 |
| P | SI strike -> CH strike | 380 |
| P | FC chase_up -> FC strike | 237 |
| P | FB chase_up -> FB strike | 235 |
| P | FB strike -> SL chase_down | 215 |
| P | FB strike -> CB chase_down | 214 |
| P | CB strike -> CH strike | 168 |
| P | FC strike -> SL strike | 165 |
| P | SL strike -> FB strike | 158 |
| P | FB chase_up -> FB chase_down | 144 |
| P | FC strike -> CH strike | 144 |
| P | FB chase_up -> CH chase_down | 134 |
| P | CH strike -> FB strike | 102 |
| P | FB chase_down -> SL strike | 89 |
| P | FC chase_up -> SL chase_down | 77 |
| P | FB strike -> FB chase_down | 68 |
| P | FB chase_up -> CH strike | 66 |
| P | FC chase_up -> CH strike | 65 |
| P | FB chase_down -> SL chase_down | 48 |
| P | FB strike -> CH chase_down | 45 |
| P | FB chase_up -> CB chase_down | 40 |
| P | FC chase_up -> SL strike | 31 |
| P | FB chase_up -> SL strike | 26 |
| P | SI chase_up -> SI chase_down | 24 |
| P | FB chase_up -> SL chase_down | 23 |
| P | SI chase_up -> CH chase_down | 22 |
| P | FB chase_down -> CB chase_down | 18 |
| P | FC strike -> SL chase_down | 18 |
| P | FB chase_up -> FB chase_away | 10 |
| P | FC strike -> FC chase_up | 10 |
| P | SI strike -> SI chase_down | 10 |
| P | FB strike -> FB chase_up | 9 |
| P | CB chase_down -> CB strike | 8 |
| P | CH strike -> CB strike | 8 |
| P | FC chase_up -> CH chase_down | 8 |
| P | SI chase_up -> SI strike | 8 |
| P | FB chase_down -> CH strike | 7 |
| P | CH strike -> CB chase_down | 6 |
| P | FB chase_up -> CB strike | 4 |
| P | SI chase_up -> SI chase_away | 3 |
| P | SI strike -> CH chase_down | 2 |
| P | SL strike -> CH strike | 2 |
| P | SI chase_up -> CH strike | 1 |
| P | SI strike -> SI chase_up | 1 |
| R | FB strike -> SL strike | 1636 |
| R | FB strike -> CB strike | 1129 |
| R | FB chase_up -> FB strike | 877 |
| R | FB chase_up -> CH strike | 403 |
| R | SI strike -> CH strike | 374 |
| R | CB strike -> FB strike | 349 |
| R | FB chase_up -> SL strike | 337 |
| R | FC strike -> SL strike | 313 |
| R | FB strike -> CH strike | 309 |
| R | FC chase_up -> FC strike | 306 |
| R | FC chase_up -> SL strike | 272 |
| R | FB chase_up -> CB strike | 237 |
| R | SI chase_up -> SI strike | 215 |
| R | FB strike -> FB chase_up | 214 |
| R | SI chase_up -> CH strike | 214 |
| R | CB strike -> CH strike | 195 |
| R | SL strike -> FB strike | 165 |
| R | FB strike -> CB chase_down | 150 |
| R | FB strike -> SL chase_down | 139 |
| R | FB chase_up -> SL chase_down | 132 |
| R | FC strike -> CH strike | 115 |
| R | FB chase_up -> CH chase_down | 92 |
| R | FC strike -> FC chase_up | 90 |
| R | CH strike -> FB strike | 76 |
| R | FC chase_up -> SL chase_down | 72 |
| R | FB chase_down -> SL strike | 71 |
| R | FC chase_up -> CH strike | 66 |
| R | FB chase_up -> FB chase_down | 63 |
| R | FB chase_up -> CB chase_down | 54 |
| R | SI chase_up -> SI chase_down | 48 |
| R | FB strike -> FB chase_down | 38 |
| R | FB chase_up -> FB chase_away | 37 |
| R | SI chase_up -> CH chase_down | 37 |
| R | FB strike -> CH chase_down | 35 |
| R | FB chase_down -> SL chase_down | 31 |
| R | SI chase_down -> CH strike | 22 |
| R | CB strike -> FB chase_up | 17 |
| R | CH strike -> CB strike | 17 |
| R | FC strike -> SL chase_down | 16 |
| R | FB chase_down -> CB strike | 14 |
| R | FB chase_away -> SL chase_down | 13 |
| R | SI strike -> SI chase_up | 13 |
| R | SL strike -> CH strike | 13 |
| R | FB chase_away -> CH strike | 10 |
| R | FB chase_down -> CH strike | 10 |
| R | FB chase_up -> CB chase_away | 9 |
| R | SI chase_up -> CH chase_away | 9 |
| R | FB chase_away -> SL chase_away | 8 |
| R | SI chase_up -> SI chase_away | 8 |
| R | SI strike -> SI chase_down | 8 |
| R | FB chase_away -> SL strike | 7 |
| R | FB chase_up -> SL chase_away | 7 |
| R | FB chase_away -> CB chase_away | 6 |
| R | FB chase_up -> CH chase_away | 6 |
| R | CB chase_down -> CB strike | 5 |
| R | FB chase_away -> CB strike | 5 |
| R | FB chase_away -> CB chase_down | 4 |
| R | FB strike -> FB chase_away | 4 |
| R | FC chase_up -> CH chase_down | 4 |
| R | FC chase_down -> SL strike | 3 |
| R | FC chase_up -> FC chase_down | 3 |
| R | CH chase_down -> CH strike | 2 |
| R | CH strike -> FB chase_up | 2 |
| R | FB chase_away -> CH chase_down | 2 |
| R | FB chase_down -> CB chase_down | 2 |
| R | FC chase_away -> SL strike | 2 |
| R | FC chase_up -> FC chase_away | 2 |
| R | FC chase_up -> SL chase_away | 2 |
| R | CB chase_away -> CB chase_down | 1 |
| R | CB chase_up -> CB strike | 1 |
| R | CH chase_down -> CH chase_up | 1 |
| R | FB chase_away -> CH chase_away | 1 |
| R | FB chase_up -> CB chase_up | 1 |
| R | FB chase_up -> CH chase_up | 1 |
| R | FB chase_up -> SL chase_up | 1 |
| R | FB strike -> CH chase_away | 1 |
| R | FC chase_away -> SL chase_away | 1 |
| R | FC strike -> FC chase_down | 1 |
| R | SI chase_up -> CH chase_up | 1 |
| R | SL chase_away -> CH chase_away | 1 |
| R | SL chase_down -> CH strike | 1 |
| R | SL chase_down -> SL strike | 1 |
| R | SL chase_up -> SL strike | 1 |
