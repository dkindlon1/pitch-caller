# V1.4 job 10f: calls at 3-0 and 3-1, today's engine on the old bundle against the new (setup 6 tag pairs pooled)

Reported, not judged. Engine `1f8d8e417ff9…` (engine_v14 job10g (contract rev 18)), the same file on both sides; old bundle
`6a1727a74805…`, new bundle `74ae666977c6…`.

The test file's own generator, seed 20261207, one stream: 27,992 situations drawn, 3,745 skipped (game over),
75 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and no coach choices.

Checks: (a) hard rules (intent strike, no spot) on 8,000 calls: ok; (b) no shape tag, no change: ok.

| Count | Situations | Arsenal has shape tags | Call changed | Pitch changed | Intent changed | Spot changed | Same call, close list or group changed |
|---|---|---|---|---|---|---|---|
| 3-0 | 2000 | 0 | 0 | 0 | 0 | 0 | 0 |
| 3-1 | 2000 | 0 | 0 | 0 | 0 | 0 | 0 |

Changed calls by old call -> new call (app kind and intent):

| Count | Old -> new | Calls |
|---|---|---|
| — | none | 0 |

## Every changed call

| # | Count | Arsenal (kind and shape tag) | Old call (group) | New call (group) |
|---|---|---|---|---|
| — | — | — | none | none |
