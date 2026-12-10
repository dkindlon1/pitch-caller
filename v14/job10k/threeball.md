# V1.4 job 10k: calls at 3-0 and 3-1, START's engine against job 10k's (same bundle)

Engines: START `af5657a43f8a9d1a856a43198076583dc0f6e991ca227e08bfe772efd14ff28d` (engine_v14 job10i (contract rev 19)); new `b3b1305663abb4b7f7eb7c4ba7c4853c355c94e4a97e5011b5fa037080e5655d` (engine_v14 job10k (contract rev 20)). Bundle own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266, sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3. Script commit 4ee2e857dddde65f1fa4bc28dea44691f0d02856.

The test file's own generator, seed 20261207, one stream: 27,992 situations drawn, 3,745 skipped (game over), 75 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and no coach choices. A call changes when pitch, intent or spot differs.

| Count | Situations | Calls changed | Draws changed | Other fields changed | Labels changed | Changed labels not the rewording | Chase calls (both engines) | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|
| 3-0 | 2000 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 3-1 | 2000 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Checks: (a) hard rules on 8,000 calls (intent strike, no spot, no chase pitch): ok; (b) 0 calls, 0 draws, 0 other fields changed, every changed label the rewording: ok.
