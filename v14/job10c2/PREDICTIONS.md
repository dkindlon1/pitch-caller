# Job 10c part 2: forecast-check predictions (committed before any scored-season outcome is scored)

Computed by `python -m v14.job10c2.forecast predict` (commit 8c90b8f9 code) from each split's fit-season rows only, by the
formula in `v14/job10c2/PASS_RULES.md` rule 5 (Drew's A2: exact expected extra log loss of the refit table against the
pooled table, weighted by fit-season pitch counts, per pitch of the fit season). File:
`$PITCHIQ_DATA/fits/v14/job10c2/forecast_predicted.json`.

| Split | Fit season | Scored season | Predicted extra log loss per pitch | N (fit-season pitches) | Zero cells (A3) |
|---|---|---|---|---|---|
| 1 | 2022 | 2023 | 0.00029773528310288096 (2.977e-04) | 923,681 | none |
| 2 | 2023 | 2022 | 0.0003316641985273051 (3.317e-04) | 940,043 | none |

No one-season refit cell is at or below 0, at or above 1, not finite, or without a fit, in either split, so no pitch is
left out of either side.

The split fails only if the real out-of-season gap > predicted + 2 x its standard error.
