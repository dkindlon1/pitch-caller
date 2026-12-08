# V1.4 job 10g: calls at 3-0 and 3-1, old engine and bundle against new (piece 6)

Reported, not judged. Old engine `c9d050e1bcd4…` (engine_v14 job10d (contract rev 17)) on bundle `eb1b64ac1701…`;
new engine `1f8d8e417ff9…` (engine_v14 job10g (contract rev 18)) on bundle `6a1727a74805…`; `p6_whiff` -0.12547720426040193.

The test file's own generator, seed 20261207, one stream: 27,992 situations drawn, 3,745 skipped (game over),
75 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and no coach choices.

Checks: (a) hard rules (intent strike, no spot) on 8,000 calls: ok; (b) no trigger, no change: ok.

| Count | Situations | Trigger held | Call changed | Pitch changed | Intent changed | Spot changed | Same call, close list or group changed |
|---|---|---|---|---|---|---|---|
| 3-0 | 2000 | 83 | 0 | 0 | 0 | 0 | 35 |
| 3-1 | 2000 | 91 | 2 | 2 | 0 | 0 | 20 |

Changed calls by old call -> new call (app kind and intent):

| Count | Old -> new | Calls |
|---|---|---|
| 3-1 | CB strike -> FC strike | 1 |
| 3-1 | CH strike -> SI strike | 1 |

## Every changed call

| # | Count | Trigger | Arsenal kinds | Old call (group) | New call (group) |
|---|---|---|---|---|---|
| 783 | 3-1 | yes | FC,SL,SI,CB,CH | Two-seam (CH) strike (finishes) | Splitter (SI) strike (all) |
| 2709 | 3-1 | yes | FC,CB | Changeup (CB) strike (missed) | Slider (FC) strike (all) |
