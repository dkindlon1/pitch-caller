# V1.4 job 10i: calls that change in whole games (plain and real 2022-23 game situations)

Reported, not judged. Run inputs: engine `C:/dev/pitchiq-data-final/fits/v14/job10i/engine_old.js` sha256 1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3 (engine_v14 job10g (contract rev 18)); bundle `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; test file `app/engine_v14_test.js` sha256 9c767e9e4a08d26d50db89a991f474d527685b6db01df38f8d9a4c13cc32bc4f; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit 8a7289ebeae58b7969083ff91d65c8294d1a25db (test file modified: false).

Job 10e's games (`v14/job10e/games.js`: same games, seeds and shells), run on START's engine; on every pitch of the `on`
path (today's engine) the same state and seed were also called with variant `c2` (job 10i's group 3 and reason line,
applied to START's engine text) and with version (c) `startlabel` ("starting a setup only labels the call"). World P =
plain situations (inning 3, tie, empty bases, nine hitters three times); World R = real 2022-23 game situations.

Variant check: the new engine file `C:/dev/pc-v14/app/engine_v14.js` (sha256 af5657a43f8a9d1a856a43198076583dc0f6e991ca227e08bfe772efd14ff28d) called on the same 366,986 states and seeds gives a
result equal to `c2`'s (code_version taken out) in 366,986 of 366,986 (0 differ).

| | World P (plain) | World R (real) |
|---|---|---|
| Calls on the `on` path | 182,109 | 184,877 |
| Pitch or intent differs from today (job 10i against START) | 7049 (3.87%) | 12336 (6.67%) |
| Pitch kind differs from today | 6132 (3.37%) | 9624 (5.21%) |
| Of the changed calls, not a group-3 call whose pool keeps a better non-starter | 0 | 0 |
| Pitch or intent differs between job 10i and version (c) startlabel | 6227 (3.42%) | 6199 (3.35%) |
| Pitch kind differs between job 10i and version (c) | 5471 (3.00%) | 4840 (2.62%) |
| (reference) pitch or intent differs between today and version (c) | 12771 (7.01%) | 17144 (9.27%) |
| Fastball share (FB, SI, FC): today / job 10i / version (c) | 57.35% / 54.92% / 52.50% | 49.99% / 45.82% / 43.99% |
| Fastball chase-up share of calls: today / job 10i / version (c) | 1.13% / 0.50% / 0.49% | 3.67% / 1.72% / 1.66% |
| Group 3 decides: today / job 10i | 64848 (35.61%) / 64848 (35.61%) | 55844 (30.21%) / 55844 (30.21%) |
| Job 10i: group 3 decides and its pool keeps a better call that starts nothing | 10479 (5.75% of calls; 16.16% of group-3 calls) | 17988 (9.73% of calls; 32.21% of group-3 calls) |
| Calls breaking a hard rule (at 2-0, 3-0, 3-1: intent not strike, or a spot): today / job 10i | 0 / 0 | 0 / 0 |

Changed calls by today's call -> job 10i's call (app kind and intent):

| World | Today -> job 10i | Calls |
|---|---|---|
| P | FB strike -> SL strike | 1635 |
| P | FB strike -> CB strike | 812 |
| P | FB strike -> CH strike | 534 |
| P | CB strike -> FB strike | 444 |
| P | SI strike -> CH strike | 382 |
| P | CB strike -> CH strike | 276 |
| P | FB strike -> SL chase_down | 251 |
| P | FC chase_up -> FC strike | 237 |
| P | FB chase_up -> FB strike | 235 |
| P | FB strike -> CB chase_down | 225 |
| P | FC strike -> SL strike | 184 |
| P | SL strike -> FB strike | 158 |
| P | FB chase_down -> SL strike | 156 |
| P | FB strike -> FB chase_down | 152 |
| P | FB chase_up -> FB chase_down | 146 |
| P | FC strike -> CH strike | 145 |
| P | FB chase_up -> CH chase_down | 134 |
| P | CH strike -> FB strike | 108 |
| P | FB chase_down -> SL chase_down | 95 |
| P | FC chase_up -> SL chase_down | 90 |
| P | FC chase_up -> SL strike | 71 |
| P | FB chase_up -> CH strike | 67 |
| P | FC chase_up -> CH strike | 65 |
| P | FC strike -> FC chase_up | 62 |
| P | FB chase_down -> CH strike | 45 |
| P | FB strike -> CH chase_down | 45 |
| P | FB chase_up -> CB chase_down | 42 |
| P | FB chase_up -> SL strike | 31 |
| P | FB chase_up -> SL chase_down | 29 |
| P | FC strike -> SL chase_down | 25 |
| P | SI chase_up -> SI chase_down | 24 |
| P | FB chase_down -> CB chase_down | 22 |
| P | SI chase_up -> CH chase_down | 22 |
| P | CB chase_down -> CB strike | 12 |
| P | CH strike -> CB strike | 12 |
| P | FB strike -> FB chase_up | 11 |
| P | CH strike -> CB chase_down | 10 |
| P | FB chase_up -> FB chase_away | 10 |
| P | SI strike -> SI chase_down | 9 |
| P | FC chase_up -> CH chase_down | 8 |
| P | SI chase_up -> SI strike | 8 |
| P | CH chase_down -> CH strike | 6 |
| P | FB chase_up -> CB strike | 4 |
| P | SI chase_up -> SI chase_away | 3 |
| P | SI strike -> CH chase_down | 2 |
| P | SL strike -> CH strike | 2 |
| P | SI chase_up -> CH strike | 1 |
| P | SI strike -> SI chase_away | 1 |
| P | SI strike -> SI chase_up | 1 |
| R | FB strike -> SL strike | 1799 |
| R | FB strike -> CB strike | 1379 |
| R | FB chase_up -> FB strike | 887 |
| R | FB chase_up -> CH strike | 654 |
| R | FB strike -> FB chase_up | 540 |
| R | FB strike -> CH strike | 429 |
| R | SI strike -> CH strike | 424 |
| R | CB strike -> CH strike | 423 |
| R | FC strike -> SL strike | 405 |
| R | FC chase_up -> SL strike | 404 |
| R | CB strike -> FB strike | 383 |
| R | FB chase_up -> CB strike | 355 |
| R | FB chase_up -> SL strike | 345 |
| R | FC chase_up -> FC strike | 306 |
| R | SI chase_up -> CH strike | 272 |
| R | SI chase_up -> SI strike | 215 |
| R | SL strike -> FB strike | 204 |
| R | FB chase_up -> SL chase_down | 193 |
| R | FC strike -> CH strike | 192 |
| R | FC strike -> FC chase_up | 192 |
| R | FB chase_down -> CH strike | 189 |
| R | FB strike -> SL chase_down | 161 |
| R | FB strike -> CB chase_down | 151 |
| R | FB strike -> FB chase_down | 145 |
| R | FB chase_up -> FB chase_down | 115 |
| R | FC chase_up -> SL chase_down | 109 |
| R | FB chase_up -> CH chase_down | 95 |
| R | FC chase_up -> CH strike | 95 |
| R | FB chase_up -> CB chase_down | 82 |
| R | CH strike -> FB strike | 81 |
| R | FB chase_down -> SL chase_down | 77 |
| R | SI chase_up -> SI chase_down | 64 |
| R | SI strike -> SI chase_up | 63 |
| R | FB chase_down -> SL strike | 58 |
| R | FB chase_up -> FB chase_away | 58 |
| R | SI chase_down -> CH strike | 53 |
| R | FB chase_away -> CH strike | 42 |
| R | SI chase_up -> CH chase_down | 37 |
| R | FB chase_away -> CH chase_down | 36 |
| R | FB strike -> CH chase_down | 36 |
| R | CH strike -> CB strike | 31 |
| R | FB chase_up -> CB chase_up | 25 |
| R | FB strike -> FB chase_away | 25 |
| R | FB chase_up -> CB chase_away | 22 |
| R | FB chase_down -> CB chase_down | 21 |
| R | FB chase_down -> CB strike | 21 |
| R | FB chase_down -> CH chase_down | 21 |
| R | FB chase_up -> SL chase_away | 21 |
| R | SI strike -> SI chase_down | 21 |
| R | CB strike -> CH chase_down | 20 |
| R | CB strike -> FB chase_up | 20 |
| R | FC strike -> SL chase_down | 16 |
| R | SL strike -> CH strike | 16 |
| R | CB chase_down -> CB strike | 15 |
| R | FC chase_down -> SL chase_down | 15 |
| R | SI chase_up -> SI chase_away | 15 |
| R | SL chase_down -> CH strike | 15 |
| R | SI chase_down -> CH chase_down | 13 |
| R | SI chase_down -> CH chase_up | 13 |
| R | FB chase_down -> CH chase_up | 12 |
| R | FB chase_away -> CH chase_up | 11 |
| R | FB chase_up -> SL chase_up | 10 |
| R | FB chase_away -> SL chase_away | 9 |
| R | FC chase_up -> CH chase_down | 9 |
| R | SI chase_up -> CH chase_away | 9 |
| R | FB chase_away -> SL chase_down | 8 |
| R | FC strike -> FC chase_down | 8 |
| R | CB strike -> CB chase_down | 7 |
| R | FB chase_away -> CB chase_down | 7 |
| R | FB chase_away -> CB chase_away | 6 |
| R | FB chase_away -> CH chase_away | 6 |
| R | FB chase_up -> CH chase_away | 6 |
| R | SL strike -> FB chase_up | 6 |
| R | CB chase_up -> CB strike | 5 |
| R | FB chase_down -> CB chase_up | 5 |
| R | FC chase_away -> SL chase_away | 5 |
| R | SI chase_up -> CH chase_up | 5 |
| R | SL strike -> SL chase_down | 5 |
| R | CB strike -> CH chase_up | 4 |
| R | CH strike -> CB chase_down | 4 |
| R | FC chase_up -> CH chase_up | 4 |
| R | CB strike -> CH chase_away | 3 |
| R | CH chase_down -> CH strike | 3 |
| R | FB chase_away -> CB strike | 3 |
| R | FB chase_down -> CB chase_away | 3 |
| R | FB chase_up -> CH chase_up | 3 |
| R | FB strike -> SL chase_up | 3 |
| R | FC chase_up -> FC chase_down | 3 |
| R | SI chase_away -> CH chase_away | 3 |
| R | SL chase_down -> SL strike | 3 |
| R | CB chase_down -> CB chase_up | 2 |
| R | FB chase_down -> FB chase_away | 2 |
| R | FB chase_down -> SL chase_away | 2 |
| R | FC chase_away -> SL chase_down | 2 |
| R | FC chase_down -> SL strike | 2 |
| R | FC chase_up -> CH chase_away | 2 |
| R | FC chase_up -> SL chase_away | 2 |
| R | SI chase_away -> CH chase_down | 2 |
| R | SL chase_away -> CH chase_away | 2 |
| R | SL chase_away -> CH strike | 2 |
| R | SL chase_up -> SL chase_down | 2 |
| R | SL strike -> SL chase_up | 2 |
| R | CB chase_away -> CB chase_down | 1 |
| R | CB chase_away -> CB chase_up | 1 |
| R | CB strike -> CB chase_away | 1 |
| R | CB strike -> FB chase_away | 1 |
| R | CB strike -> FB chase_down | 1 |
| R | CH chase_away -> CH chase_down | 1 |
| R | CH chase_down -> CH chase_up | 1 |
| R | CH chase_up -> CH strike | 1 |
| R | CH strike -> CB chase_away | 1 |
| R | CH strike -> FB chase_down | 1 |
| R | CH strike -> FB chase_up | 1 |
| R | FB chase_away -> CB chase_up | 1 |
| R | FB strike -> CH chase_away | 1 |
| R | FB strike -> SL chase_away | 1 |
| R | FC chase_up -> FC chase_away | 1 |
| R | FC strike -> FC chase_away | 1 |
| R | SI chase_down -> CH chase_away | 1 |
| R | SI strike -> CH chase_up | 1 |
| R | SI strike -> SI chase_away | 1 |
| R | SL strike -> FB chase_down | 1 |
