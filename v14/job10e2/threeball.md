# V1.4 job 10e2: the hard rules at 3-0 and 3-1 under the three versions

Run inputs: engine `app/engine_v14.js` sha256 1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3 (engine_v14 job10g (contract rev 18)); bundle `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; test file `app/engine_v14_test.js` sha256 a9cfbafa8bd218abdcfa21234352a3cb468371b6d8c1857c4b5c57bcb28ebdfc; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit 2e0fbcad3ebd1a74bb25e4890151111fab6acddf (test file modified: false).

Reported, not judged. (a) filter on, (b) filter off, (c) starts only label. Checks (pass rule 9):

- ok (a) generated situations: intent strike and spot null on 12000 calls (2,000 at 3-0 and 2,000 at 3-1, three versions)
- ok (b) the games: intent strike and spot null on every 3-0 / 3-1 call of the 108 part files, four paths (74877 calls)
- ok (c) the read-through rows at 3-0 / 3-1 (4, 5, 6, 7, 19, 20, 31, 32): test 1's rule holds under the three versions

## (a) Generated situations (job 10f's settings: the test file's generator, seed 20261207, 2,000 at each count, own seed, no coach choices)

27,992 situations drawn, 3,745 skipped (game over), 75 dropped (beyond 2,000 for their count).

| Count | Situations | (b) calls that differ from (a) (pitch or intent) | (c) calls that differ from (a) |
|---|---|---|---|
| 3-0 | 2000 | 14 | 0 |
| 3-1 | 2000 | 8 | 0 |

By (a) call -> other call (app kind and intent):

| Count | Version | Changes |
|---|---|---|
| 3-0 | (b) filter off | CH strike -> CB strike: 3; CH strike -> FB strike: 3; CH strike -> FC strike: 3; CH strike -> SL strike: 3; CH strike -> SI strike: 1; SI strike -> CH strike: 1 |
| 3-0 | (c) starts only label | none |
| 3-1 | (b) filter off | CH strike -> FB strike: 3; CH strike -> SI strike: 2; CH strike -> CB strike: 1; CH strike -> FC strike: 1; CH strike -> SL strike: 1 |
| 3-1 | (c) starts only label | none |

## (b) The games: 3-0 / 3-1 calls per path

| Path | 3-0 | 3-1 |
|---|---|---|
| `on` | 6841 | 11829 |
| `off` | 6857 | 11898 |
| `none` (reference) | 6832 | 11737 |
| `startlabel` | 6902 | 11981 |

## (c) The read-through rows at 3-0 / 3-1 (row's coach choices, seed 20261205)

| # | Situation | Count | Coach | (a) filter on | (b) filter off | (c) starts only label |
|---|---|---|---|---|---|---|
| 4 | 3-0, fastball landing | 3-0 | pitch-around false; spot none | Fastball strike, no spot (all; rule holds) | Fastball strike, no spot (all; rule holds) | Fastball strike, no spot (all; rule holds) |
| 5 | 3-0, breaking ball landing better today | 3-0 | pitch-around false; spot none | Slider strike, no spot (all; rule holds) | Slider strike, no spot (all; rule holds) | Slider strike, no spot (all; rule holds) |
| 6 | 3-1, fastball landing | 3-1 | pitch-around false; spot none | Fastball strike, no spot (all; rule holds) | Fastball strike, no spot (all; rule holds) | Fastball strike, no spot (all; rule holds) |
| 7 | 3-1, breaking ball landing better today | 3-1 | pitch-around false; spot none | Slider strike, no spot (all; rule holds) | Slider strike, no spot (all; rule holds) | Slider strike, no spot (all; rule holds) |
| 19 | 3-1, tie game in the 7th | 3-1 | pitch-around false; spot none | Curveball strike, no spot (all; rule holds) | Curveball strike, no spot (all; rule holds) | Curveball strike, no spot (all; rule holds) |
| 20 | The same 3-1, up 8 in the 2nd | 3-1 | pitch-around false; spot none | Changeup strike, no spot (finishes; rule holds) | Curveball strike, no spot (all; rule holds) | Changeup strike, no spot (finishes; rule holds) |
| 31 | Walk spot: tie, runner on third, bottom 7th | 3-0 | pitch-around false; spot none | Changeup strike, no spot (finishes; rule holds) | Curveball strike, no spot (all; rule holds) | Changeup strike, no spot (finishes; rule holds) |
| 32 | Walk spot: up 1, second and third, bottom 7th | 3-0 | pitch-around false; spot none | Curveball strike, no spot (all; rule holds) | Curveball strike, no spot (all; rule holds) | Curveball strike, no spot (all; rule holds) |
